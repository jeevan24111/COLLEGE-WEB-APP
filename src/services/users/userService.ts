import {
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from "firebase/firestore";
import { httpsCallable } from "firebase/functions";
import { getDemoState, updateDemoState } from "@/lib/demo/demoStore";
import { getFirebaseServices } from "@/lib/firebase/client";
import {
  isUsingDemoAdapter,
  nowIso,
  randomId,
  readCollectionAll,
} from "@/services/shared/helpers";
import type {
  NotificationPreferences,
  StudentRecord,
  TeacherAssignment,
  TeacherRecord,
  UserProfile,
  UserRole,
} from "@/types/domain";

export async function fetchUserProfile(uid: string): Promise<UserProfile | null> {
  if (isUsingDemoAdapter()) {
    return getDemoState().users.find((u) => u.uid === uid) ?? null;
  }
  const services = getFirebaseServices();
  if (!services) return null;
  const snap = await getDoc(doc(services.db, "users", uid));
  if (!snap.exists()) return null;
  return snap.data() as UserProfile;
}

export async function updateOwnProfile(
  uid: string,
  updates: { displayName: string; phone?: string }
): Promise<UserProfile> {
  if (isUsingDemoAdapter()) {
    let updated!: UserProfile;
    updateDemoState((state) => {
      state.users = state.users.map((u) => {
        if (u.uid !== uid) return u;
        updated = {
          ...u,
          displayName: updates.displayName,
          phone: updates.phone ?? "",
          updatedAt: nowIso(),
        };
        return updated;
      });
      state.students = state.students.map((s) =>
        s.uid === uid ? { ...s, displayName: updates.displayName, updatedAt: nowIso() } : s
      );
      state.teachers = state.teachers.map((t) =>
        t.uid === uid ? { ...t, displayName: updates.displayName, updatedAt: nowIso() } : t
      );
      return state;
    });
    return updated;
  }
  const services = getFirebaseServices()!;
  await updateDoc(doc(services.db, "users", uid), {
    displayName: updates.displayName,
    phone: updates.phone ?? "",
    updatedAt: serverTimestamp(),
  });
  const profile = await fetchUserProfile(uid);
  if (!profile) throw new Error("Failed to reload profile.");
  return profile;
}

export async function updateNotificationPreferences(
  uid: string,
  prefs: NotificationPreferences
): Promise<UserProfile> {
  if (isUsingDemoAdapter()) {
    let updated!: UserProfile;
    updateDemoState((state) => {
      state.users = state.users.map((u) => {
        if (u.uid !== uid) return u;
        updated = { ...u, notificationPreferences: prefs, updatedAt: nowIso() };
        return updated;
      });
      return state;
    });
    return updated;
  }
  const services = getFirebaseServices()!;
  await updateDoc(doc(services.db, "users", uid), {
    notificationPreferences: prefs,
    updatedAt: serverTimestamp(),
  });
  const profile = await fetchUserProfile(uid);
  if (!profile) throw new Error("Failed to reload profile.");
  return profile;
}

export async function getUsers(): Promise<UserProfile[]> {
  if (isUsingDemoAdapter()) return getDemoState().users;
  return readCollectionAll<UserProfile>("users");
}

export async function provisionUser(
  input: {
    displayName: string;
    email: string;
    password: string;
    role: UserRole;
    phone?: string;
    usn?: string;
    employeeId?: string;
    departmentId?: string;
    courseId?: string;
    academicYearId?: string;
    semesterId?: string;
    sectionId?: string;
    admissionYear?: number;
  },
  actor: UserProfile
): Promise<UserProfile> {
  if (isUsingDemoAdapter()) {
    const uid = randomId(input.role === "student" ? "stu" : input.role === "teacher" ? "tch" : "adm");
    const user: UserProfile = {
      uid,
      displayName: input.displayName,
      email: input.email,
      role: input.role,
      phone: input.phone ?? "",
      isActive: true,
      notificationPreferences: {
        inApp: true,
        push: false,
        attendanceAlerts: true,
        feeReminders: true,
      },
      createdAt: nowIso(),
      updatedAt: nowIso(),
    };
    updateDemoState((s) => {
      if (s.users.some((u) => u.email.toLowerCase() === input.email.toLowerCase())) {
        throw new Error("A user with this email already exists.");
      }
      s.users.unshift(user);
      if (input.role === "student") {
        s.students.unshift({
          studentId: uid,
          uid,
          displayName: input.displayName,
          email: input.email,
          usn: (input.usn || `4GE24CS${Math.floor(100 + Math.random() * 899)}`).toUpperCase(),
          departmentId: input.departmentId || "dept-cse",
          courseId: input.courseId || "course-be-cse",
          academicYearId: input.academicYearId || "ay-2026-27",
          semesterId: input.semesterId || "sem-5",
          sectionId: input.sectionId || "sec-cse-5a",
          admissionYear: input.admissionYear || 2024,
          status: "active",
          createdAt: nowIso(),
          updatedAt: nowIso(),
        });
      }
      if (input.role === "teacher") {
        s.teachers.unshift({
          teacherId: uid,
          uid,
          displayName: input.displayName,
          email: input.email,
          employeeId: (input.employeeId || `FAC-${Math.floor(100 + Math.random() * 899)}`).toUpperCase(),
          departmentId: input.departmentId || "dept-cse",
          assignedSubjectIds: [],
          status: "active",
          createdAt: nowIso(),
          updatedAt: nowIso(),
        });
      }
      s.auditLogs.unshift({
        logId: randomId("audit"),
        actorUid: actor.uid,
        actorEmail: actor.email,
        actorRole: actor.role,
        action: "PROVISION_USER",
        resourceType: "users",
        resourceId: uid,
        afterSummary: { email: input.email, role: input.role, displayName: input.displayName },
        createdAt: nowIso(),
      });
      return s;
    });
    return user;
  }

  const services = getFirebaseServices()!;
  const fn = httpsCallable(services.functions, "provisionUserAccount");
  const res = await fn({
    email: input.email,
    password: input.password,
    displayName: input.displayName,
    role: input.role,
    phone: input.phone,
    studentProfile:
      input.role === "student"
        ? {
            usn: input.usn,
            departmentId: input.departmentId,
            courseId: input.courseId,
            academicYearId: input.academicYearId,
            semesterId: input.semesterId,
            sectionId: input.sectionId,
            admissionYear: input.admissionYear ?? new Date().getFullYear(),
          }
        : undefined,
    teacherProfile:
      input.role === "teacher"
        ? {
            employeeId: input.employeeId,
            departmentId: input.departmentId,
          }
        : undefined,
  });
  const data = res.data as { uid: string };
  const loaded = await fetchUserProfile(data.uid);
  if (!loaded) throw new Error("User provisioned, but failed to load profile.");
  return loaded;
}

export async function toggleUserActiveStatus(
  targetUid: string,
  isActive: boolean,
  actor: UserProfile
): Promise<void> {
  if (isUsingDemoAdapter()) {
    updateDemoState((s) => {
      s.users = s.users.map((u) =>
        u.uid === targetUid ? { ...u, isActive, updatedAt: nowIso() } : u
      );
      s.students = s.students.map((st) =>
        st.uid === targetUid ? { ...st, status: isActive ? "active" : "inactive" } : st
      );
      s.teachers = s.teachers.map((t) =>
        t.uid === targetUid ? { ...t, status: isActive ? "active" : "inactive" } : t
      );
      s.auditLogs.unshift({
        logId: randomId("audit"),
        actorUid: actor.uid,
        actorEmail: actor.email,
        actorRole: actor.role,
        action: isActive ? "ACTIVATE_USER" : "DEACTIVATE_USER",
        resourceType: "users",
        resourceId: targetUid,
        afterSummary: { isActive },
        createdAt: nowIso(),
      });
      return s;
    });
    return;
  }

  const services = getFirebaseServices()!;
  const fn = httpsCallable(services.functions, "updateUserStatusOrRole");
  await fn({ targetUid, isActive });
}

export async function getStudents(filter?: {
  sectionId?: string;
  departmentId?: string;
}): Promise<StudentRecord[]> {
  if (isUsingDemoAdapter()) {
    let list = getDemoState().students;
    if (filter?.sectionId) list = list.filter((s) => s.sectionId === filter.sectionId);
    if (filter?.departmentId) list = list.filter((s) => s.departmentId === filter.departmentId);
    return list;
  }
  const services = getFirebaseServices()!;
  const constraints = [];
  if (filter?.sectionId) constraints.push(where("sectionId", "==", filter.sectionId));
  if (filter?.departmentId) constraints.push(where("departmentId", "==", filter.departmentId));
  const q = constraints.length
    ? query(collection(services.db, "students"), ...constraints)
    : collection(services.db, "students");
  const snap = await getDocs(q);
  return snap.docs.map((d) => d.data() as StudentRecord);
}

export async function getStudentByUid(uid: string): Promise<StudentRecord | null> {
  if (isUsingDemoAdapter()) {
    return getDemoState().students.find((s) => s.uid === uid) ?? null;
  }
  const services = getFirebaseServices()!;
  const snap = await getDoc(doc(services.db, "students", uid));
  return snap.exists() ? (snap.data() as StudentRecord) : null;
}

export async function getTeachers(): Promise<TeacherRecord[]> {
  if (isUsingDemoAdapter()) return getDemoState().teachers;
  return readCollectionAll<TeacherRecord>("teachers");
}

export async function getTeacherByUid(uid: string): Promise<TeacherRecord | null> {
  if (isUsingDemoAdapter()) {
    return getDemoState().teachers.find((t) => t.uid === uid) ?? null;
  }
  const services = getFirebaseServices()!;
  const snap = await getDoc(doc(services.db, "teachers", uid));
  return snap.exists() ? (snap.data() as TeacherRecord) : null;
}

export async function getTeacherAssignments(teacherUid?: string): Promise<TeacherAssignment[]> {
  if (isUsingDemoAdapter()) {
    const list = getDemoState().teacherAssignments;
    return teacherUid ? list.filter((a) => a.teacherUid === teacherUid) : list;
  }
  const services = getFirebaseServices()!;
  const q = teacherUid
    ? query(collection(services.db, "teacherAssignments"), where("teacherUid", "==", teacherUid))
    : collection(services.db, "teacherAssignments");
  const snap = await getDocs(q);
  return snap.docs.map((d) => d.data() as TeacherAssignment);
}

export async function saveTeacherAssignment(input: {
  teacherId: string;
  teacherUid: string;
  teacherName: string;
  subjectId: string;
  subjectCode: string;
  subjectName: string;
  academicYearId: string;
  semesterId: string;
  sectionId: string;
  sectionName: string;
}): Promise<TeacherAssignment> {
  const assignmentId = `${input.teacherUid}_${input.sectionId}_${input.subjectId}`;
  const record: TeacherAssignment = {
    assignmentId,
    ...input,
    status: "active",
    createdAt: nowIso(),
    updatedAt: nowIso(),
  };

  if (isUsingDemoAdapter()) {
    updateDemoState((s) => {
      const exists = s.teacherAssignments.some((a) => a.assignmentId === assignmentId);
      s.teacherAssignments = exists
        ? s.teacherAssignments.map((a) => (a.assignmentId === assignmentId ? record : a))
        : [...s.teacherAssignments, record];
      s.teachers = s.teachers.map((t) =>
        t.uid === input.teacherUid && !t.assignedSubjectIds.includes(input.subjectId)
          ? { ...t, assignedSubjectIds: [...t.assignedSubjectIds, input.subjectId] }
          : t
      );
      return s;
    });
    return record;
  }

  const services = getFirebaseServices()!;
  await setDoc(doc(services.db, "teacherAssignments", assignmentId), record);
  await setDoc(doc(services.db, "teacherSections", `${input.teacherUid}_${input.sectionId}`), {
    teacherUid: input.teacherUid,
    sectionId: input.sectionId,
    updatedAt: serverTimestamp(),
  });
  return record;
}
