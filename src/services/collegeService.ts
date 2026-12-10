import {
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
  sendPasswordResetEmail,
  onAuthStateChanged,
  type User as FirebaseUser,
} from "firebase/auth";
import {
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  setDoc,
  updateDoc,
  deleteDoc,
  where,
  orderBy,
  limit,
  serverTimestamp,
} from "firebase/firestore";
import { httpsCallable } from "firebase/functions";
import { ref, uploadBytes, getDownloadURL } from "firebase/storage";
import { DEFAULT_COLLEGE_SETTINGS, getFirebaseConfigStatus } from "@/config/college";
import { getFirebaseServices } from "@/lib/firebase/client";
import { DEMO_ACCOUNTS } from "@/lib/demo/demoData";
import { getDemoState, updateDemoState } from "@/lib/demo/demoStore";
import { detectTimetableConflicts } from "@/lib/utils/timetable";
import type {
  AcademicYear,
  Assignment,
  AssignmentSubmission,
  AttachmentRef,
  AttendanceRecord,
  AttendanceSummary,
  AuditLog,
  ClassSession,
  CollegeEvent,
  CollegeSettings,
  Course,
  Department,
  Examination,
  FeeRecord,
  FeeTransaction,
  Notice,
  NotificationItem,
  NotificationPreferences,
  ResultRecord,
  Section,
  Semester,
  StudentRecord,
  Subject,
  TeacherAssignment,
  TeacherRecord,
  TimetableSlot,
  UserProfile,
  UserRole,
} from "@/types/domain";

const DEMO_SESSION_UID_KEY = "gecmh_demo_session_uid";

export function isUsingDemoAdapter(): boolean {
  const status = getFirebaseConfigStatus();
  return !status.isConfigured && !status.useEmulators && status.isDemoModeEnabled;
}

function nowIso(): string {
  return new Date().toISOString();
}

function randomId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

// =============================================================================
// Authentication & Session
// =============================================================================

export async function signInUser(email: string, password: string): Promise<UserProfile> {
  if (isUsingDemoAdapter()) {
    const state = getDemoState();
    const user = state.users.find((u) => u.email.toLowerCase() === email.trim().toLowerCase());
    const matchingDemo = DEMO_ACCOUNTS.find((a) => a.email.toLowerCase() === email.trim().toLowerCase());
    if (!user) {
      throw new Error("Invalid email or password.");
    }
    if (matchingDemo && password !== matchingDemo.password) {
      throw new Error("Invalid email or password.");
    }
    if (!matchingDemo && password.length < 6) {
      throw new Error("Invalid email or password.");
    }
    if (!user.isActive) {
      throw new Error("ACCOUNT_DISABLED");
    }
    if (typeof window !== "undefined") {
      window.localStorage.setItem(DEMO_SESSION_UID_KEY, user.uid);
    }
    return user;
  }

  const services = getFirebaseServices();
  if (!services) {
    throw new Error("Firebase is not configured. Check .env.local or enable local preview mode.");
  }

  const cred = await signInWithEmailAndPassword(services.auth, email.trim(), password);
  const profile = await fetchUserProfile(cred.user.uid);
  if (!profile) {
    await firebaseSignOut(services.auth);
    throw new Error("User profile record not found in Firestore.");
  }
  if (!profile.isActive) {
    await firebaseSignOut(services.auth);
    throw new Error("ACCOUNT_DISABLED");
  }
  return profile;
}

export async function signOutUser(): Promise<void> {
  if (isUsingDemoAdapter()) {
    if (typeof window !== "undefined") {
      window.localStorage.removeItem(DEMO_SESSION_UID_KEY);
    }
    return;
  }
  const services = getFirebaseServices();
  if (services) {
    await firebaseSignOut(services.auth);
  }
}

export async function requestPasswordReset(email: string): Promise<void> {
  if (isUsingDemoAdapter()) {
    const exists = getDemoState().users.some(
      (u) => u.email.toLowerCase() === email.trim().toLowerCase()
    );
    if (!exists) {
      // Do not leak account existence in UI, just resolve cleanly
      return;
    }
    return;
  }
  const services = getFirebaseServices();
  if (!services) {
    throw new Error("Firebase Authentication is not configured.");
  }
  await sendPasswordResetEmail(services.auth, email.trim());
}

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

export function getDemoSessionUid(): string | null {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem(DEMO_SESSION_UID_KEY);
}

export function subscribeAuthUser(
  callback: (firebaseUser: FirebaseUser | null, profile: UserProfile | null) => void
): () => void {
  if (isUsingDemoAdapter()) {
    const uid = getDemoSessionUid();
    const profile = uid ? getDemoState().users.find((u) => u.uid === uid) ?? null : null;
    callback(null, profile);
    return () => {};
  }

  const services = getFirebaseServices();
  if (!services) {
    callback(null, null);
    return () => {};
  }

  return onAuthStateChanged(services.auth, async (fbUser) => {
    if (!fbUser) {
      callback(null, null);
      return;
    }
    try {
      const profile = await fetchUserProfile(fbUser.uid);
      callback(fbUser, profile);
    } catch {
      callback(fbUser, null);
    }
  });
}

// =============================================================================
// College Settings
// =============================================================================

export async function getCollegeSettings(): Promise<CollegeSettings> {
  if (isUsingDemoAdapter()) {
    return getDemoState().collegeSettings;
  }
  const services = getFirebaseServices();
  if (!services) return DEFAULT_COLLEGE_SETTINGS;
  try {
    const snap = await getDoc(doc(services.db, "collegeSettings", "main"));
    if (!snap.exists()) return DEFAULT_COLLEGE_SETTINGS;
    return snap.data() as CollegeSettings;
  } catch {
    return DEFAULT_COLLEGE_SETTINGS;
  }
}

export async function updateCollegeSettings(
  updates: Partial<CollegeSettings>,
  actor: UserProfile
): Promise<CollegeSettings> {
  if (isUsingDemoAdapter()) {
    let updated!: CollegeSettings;
    updateDemoState((state) => {
      updated = {
        ...state.collegeSettings,
        ...updates,
        updatedAt: nowIso(),
        updatedBy: actor.uid,
      };
      state.collegeSettings = updated;
      state.auditLogs.unshift({
        logId: randomId("audit"),
        actorUid: actor.uid,
        actorEmail: actor.email,
        actorRole: actor.role,
        action: "UPDATE_COLLEGE_SETTINGS",
        resourceType: "collegeSettings",
        resourceId: "main",
        afterSummary: updates as Record<string, unknown>,
        createdAt: nowIso(),
      });
      return state;
    });
    return updated;
  }

  const services = getFirebaseServices()!;
  await setDoc(
    doc(services.db, "collegeSettings", "main"),
    {
      ...updates,
      settingId: "main",
      updatedAt: serverTimestamp(),
      updatedBy: actor.uid,
    },
    { merge: true }
  );
  return getCollegeSettings();
}

// =============================================================================
// Profile & Preferences
// =============================================================================

export async function updateOwnProfile(
  uid: string,
  updates: { displayName: string; phone?: string }
): Promise<UserProfile> {
  if (isUsingDemoAdapter()) {
    let updated!: UserProfile;
    updateDemoState((state) => {
      state.users = state.users.map((u) => {
        if (u.uid !== uid) return u;
        updated = { ...u, displayName: updates.displayName, phone: updates.phone ?? "", updatedAt: nowIso() };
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

// =============================================================================
// Academic Structure (Departments, Courses, Years, Semesters, Sections, Subjects)
// =============================================================================

async function readCollectionAll<T>(collectionName: string): Promise<T[]> {
  const services = getFirebaseServices()!;
  const snap = await getDocs(collection(services.db, collectionName));
  return snap.docs.map((d) => d.data() as T);
}

export async function getDepartments(): Promise<Department[]> {
  if (isUsingDemoAdapter()) return getDemoState().departments;
  return readCollectionAll<Department>("departments");
}

export async function saveDepartment(input: {
  departmentId?: string;
  name: string;
  code: string;
  hodName?: string;
  status?: "active" | "inactive";
}): Promise<Department> {
  const id = input.departmentId ?? `dept-${input.code.toLowerCase().replace(/[^a-z0-9]/g, "")}`;
  const record: Department = {
    departmentId: id,
    name: input.name,
    code: input.code.toUpperCase(),
    hodName: input.hodName ?? "",
    status: input.status ?? "active",
    createdAt: nowIso(),
    updatedAt: nowIso(),
  };
  if (isUsingDemoAdapter()) {
    updateDemoState((s) => {
      const exists = s.departments.some((d) => d.departmentId === id);
      s.departments = exists
        ? s.departments.map((d) => (d.departmentId === id ? { ...d, ...record } : d))
        : [...s.departments, record];
      return s;
    });
    return record;
  }
  const services = getFirebaseServices()!;
  await setDoc(doc(services.db, "departments", id), record, { merge: true });
  return record;
}

export async function getCourses(): Promise<Course[]> {
  if (isUsingDemoAdapter()) return getDemoState().courses;
  return readCollectionAll<Course>("courses");
}

export async function saveCourse(input: {
  courseId?: string;
  name: string;
  code: string;
  departmentId: string;
  durationYears: number;
}): Promise<Course> {
  const id = input.courseId ?? randomId("course");
  const record: Course = {
    courseId: id,
    name: input.name,
    code: input.code.toUpperCase(),
    departmentId: input.departmentId,
    durationYears: input.durationYears,
    status: "active",
    createdAt: nowIso(),
    updatedAt: nowIso(),
  };
  if (isUsingDemoAdapter()) {
    updateDemoState((s) => {
      const exists = s.courses.some((c) => c.courseId === id);
      s.courses = exists
        ? s.courses.map((c) => (c.courseId === id ? { ...c, ...record } : c))
        : [...s.courses, record];
      return s;
    });
    return record;
  }
  const services = getFirebaseServices()!;
  await setDoc(doc(services.db, "courses", id), record, { merge: true });
  return record;
}

export async function getAcademicYears(): Promise<AcademicYear[]> {
  if (isUsingDemoAdapter()) return getDemoState().academicYears;
  return readCollectionAll<AcademicYear>("academicYears");
}

export async function saveAcademicYear(input: {
  academicYearId?: string;
  label: string;
  startDate: string;
  endDate: string;
  isCurrent: boolean;
}): Promise<AcademicYear> {
  const id = input.academicYearId ?? randomId("ay");
  const record: AcademicYear = {
    academicYearId: id,
    label: input.label,
    startDate: input.startDate,
    endDate: input.endDate,
    isCurrent: input.isCurrent,
    status: input.isCurrent ? "active" : "archived",
    createdAt: nowIso(),
    updatedAt: nowIso(),
  };
  if (isUsingDemoAdapter()) {
    updateDemoState((s) => {
      if (input.isCurrent) {
        s.academicYears = s.academicYears.map((y) => ({ ...y, isCurrent: false }));
      }
      const exists = s.academicYears.some((y) => y.academicYearId === id);
      s.academicYears = exists
        ? s.academicYears.map((y) => (y.academicYearId === id ? { ...y, ...record } : y))
        : [...s.academicYears, record];
      return s;
    });
    return record;
  }
  const services = getFirebaseServices()!;
  await setDoc(doc(services.db, "academicYears", id), record, { merge: true });
  return record;
}

export async function getSemesters(): Promise<Semester[]> {
  if (isUsingDemoAdapter()) return getDemoState().semesters;
  return readCollectionAll<Semester>("semesters");
}

export async function saveSemester(input: {
  semesterId?: string;
  number: number;
  label: string;
  academicYearId: string;
  courseId: string;
  isCurrent: boolean;
}): Promise<Semester> {
  const id = input.semesterId ?? randomId("sem");
  const record: Semester = {
    semesterId: id,
    number: input.number,
    label: input.label,
    academicYearId: input.academicYearId,
    courseId: input.courseId,
    isCurrent: input.isCurrent,
    status: "active",
    createdAt: nowIso(),
    updatedAt: nowIso(),
  };
  if (isUsingDemoAdapter()) {
    updateDemoState((s) => {
      const exists = s.semesters.some((sem) => sem.semesterId === id);
      s.semesters = exists
        ? s.semesters.map((sem) => (sem.semesterId === id ? { ...sem, ...record } : sem))
        : [...s.semesters, record];
      return s;
    });
    return record;
  }
  const services = getFirebaseServices()!;
  await setDoc(doc(services.db, "semesters", id), record, { merge: true });
  return record;
}

export async function getSections(): Promise<Section[]> {
  if (isUsingDemoAdapter()) return getDemoState().sections;
  return readCollectionAll<Section>("sections");
}

export async function saveSection(input: {
  sectionId?: string;
  name: string;
  departmentId: string;
  courseId: string;
  semesterId: string;
  academicYearId: string;
  capacity?: number;
}): Promise<Section> {
  const id = input.sectionId ?? randomId("sec");
  const record: Section = {
    sectionId: id,
    name: input.name,
    departmentId: input.departmentId,
    courseId: input.courseId,
    semesterId: input.semesterId,
    academicYearId: input.academicYearId,
    capacity: input.capacity ?? 60,
    status: "active",
    createdAt: nowIso(),
    updatedAt: nowIso(),
  };
  if (isUsingDemoAdapter()) {
    updateDemoState((s) => {
      const exists = s.sections.some((sec) => sec.sectionId === id);
      s.sections = exists
        ? s.sections.map((sec) => (sec.sectionId === id ? { ...sec, ...record } : sec))
        : [...s.sections, record];
      return s;
    });
    return record;
  }
  const services = getFirebaseServices()!;
  await setDoc(doc(services.db, "sections", id), record, { merge: true });
  return record;
}

export async function getSubjects(): Promise<Subject[]> {
  if (isUsingDemoAdapter()) return getDemoState().subjects;
  return readCollectionAll<Subject>("subjects");
}

export async function saveSubject(input: {
  subjectId?: string;
  subjectCode: string;
  subjectName: string;
  departmentId: string;
  courseId: string;
  semesterId: string;
  credits: number;
}): Promise<Subject> {
  const id = input.subjectId ?? `sub-${input.subjectCode.toLowerCase().replace(/[^a-z0-9]/g, "")}`;
  const record: Subject = {
    subjectId: id,
    subjectCode: input.subjectCode.toUpperCase(),
    subjectName: input.subjectName,
    departmentId: input.departmentId,
    courseId: input.courseId,
    semesterId: input.semesterId,
    credits: input.credits,
    status: "active",
    createdAt: nowIso(),
    updatedAt: nowIso(),
  };
  if (isUsingDemoAdapter()) {
    updateDemoState((s) => {
      const exists = s.subjects.some((sub) => sub.subjectId === id);
      s.subjects = exists
        ? s.subjects.map((sub) => (sub.subjectId === id ? { ...sub, ...record } : sub))
        : [...s.subjects, record];
      return s;
    });
    return record;
  }
  const services = getFirebaseServices()!;
  await setDoc(doc(services.db, "subjects", id), record, { merge: true });
  return record;
}

// =============================================================================
// Users, Students, Teachers, Teacher Assignments
// =============================================================================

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

// =============================================================================
// Timetables
// =============================================================================

export async function getTimetables(filter?: {
  sectionId?: string;
  teacherId?: string;
}): Promise<TimetableSlot[]> {
  if (isUsingDemoAdapter()) {
    let list = getDemoState().timetables;
    if (filter?.sectionId) list = list.filter((t) => t.sectionId === filter.sectionId);
    if (filter?.teacherId) list = list.filter((t) => t.teacherId === filter.teacherId);
    return list;
  }
  const services = getFirebaseServices()!;
  const constraints = [];
  if (filter?.sectionId) constraints.push(where("sectionId", "==", filter.sectionId));
  if (filter?.teacherId) constraints.push(where("teacherId", "==", filter.teacherId));
  const q = constraints.length
    ? query(collection(services.db, "timetables"), ...constraints)
    : collection(services.db, "timetables");
  const snap = await getDocs(q);
  return snap.docs.map((d) => d.data() as TimetableSlot);
}

export async function createTimetableSlot(
  input: Omit<TimetableSlot, "slotId" | "status" | "createdAt" | "updatedAt">
): Promise<TimetableSlot> {
  const existing = await getTimetables();
  const conflicts = detectTimetableConflicts(input, existing);
  if (conflicts.length > 0) {
    throw new Error(conflicts.map((c) => c.message).join(" "));
  }

  const slotId = randomId("slot");
  const record: TimetableSlot = {
    ...input,
    slotId,
    status: "active",
    createdAt: nowIso(),
    updatedAt: nowIso(),
  };

  if (isUsingDemoAdapter()) {
    updateDemoState((s) => {
      s.timetables.push(record);
      return s;
    });
    return record;
  }

  const services = getFirebaseServices()!;
  await setDoc(doc(services.db, "timetables", slotId), record);
  return record;
}

export async function toggleTimetableSlotCancellation(
  slotId: string,
  isCancelled: boolean,
  cancellationReason?: string
): Promise<void> {
  if (isUsingDemoAdapter()) {
    updateDemoState((s) => {
      s.timetables = s.timetables.map((slot) =>
        slot.slotId === slotId
          ? {
              ...slot,
              isCancelled,
              cancellationReason: isCancelled ? cancellationReason ?? "Cancelled by administration" : "",
              status: isCancelled ? "cancelled" : "active",
              updatedAt: nowIso(),
            }
          : slot
      );
      return s;
    });
    return;
  }
  const services = getFirebaseServices()!;
  await updateDoc(doc(services.db, "timetables", slotId), {
    isCancelled,
    cancellationReason: isCancelled ? cancellationReason ?? "Cancelled" : "",
    status: isCancelled ? "cancelled" : "active",
    updatedAt: serverTimestamp(),
  });
}

export async function deleteTimetableSlot(slotId: string): Promise<void> {
  if (isUsingDemoAdapter()) {
    updateDemoState((s) => {
      s.timetables = s.timetables.filter((slot) => slot.slotId !== slotId);
      return s;
    });
    return;
  }
  const services = getFirebaseServices()!;
  await deleteDoc(doc(services.db, "timetables", slotId));
}

// =============================================================================
// Attendance
// =============================================================================

export async function getAttendanceSummaries(filter?: {
  studentUid?: string;
  sectionId?: string;
  subjectId?: string;
}): Promise<AttendanceSummary[]> {
  if (isUsingDemoAdapter()) {
    let list = getDemoState().attendanceSummaries;
    if (filter?.studentUid) list = list.filter((a) => a.studentUid === filter.studentUid);
    if (filter?.sectionId) list = list.filter((a) => a.sectionId === filter.sectionId);
    if (filter?.subjectId) list = list.filter((a) => a.subjectId === filter.subjectId);
    return list;
  }
  const services = getFirebaseServices()!;
  const constraints = [];
  if (filter?.studentUid) constraints.push(where("studentUid", "==", filter.studentUid));
  if (filter?.sectionId) constraints.push(where("sectionId", "==", filter.sectionId));
  if (filter?.subjectId) constraints.push(where("subjectId", "==", filter.subjectId));
  const q = constraints.length
    ? query(collection(services.db, "attendanceSummaries"), ...constraints)
    : collection(services.db, "attendanceSummaries");
  const snap = await getDocs(q);
  return snap.docs.map((d) => d.data() as AttendanceSummary);
}

export async function getAttendanceRecords(filter?: {
  studentUid?: string;
  subjectId?: string;
  sectionId?: string;
}): Promise<AttendanceRecord[]> {
  if (isUsingDemoAdapter()) {
    let list = getDemoState().attendance;
    if (filter?.studentUid) list = list.filter((a) => a.studentUid === filter.studentUid);
    if (filter?.subjectId) list = list.filter((a) => a.subjectId === filter.subjectId);
    if (filter?.sectionId) list = list.filter((a) => a.sectionId === filter.sectionId);
    return [...list].sort((a, b) => b.date.localeCompare(a.date));
  }
  const services = getFirebaseServices()!;
  const constraints = [];
  if (filter?.studentUid) constraints.push(where("studentUid", "==", filter.studentUid));
  if (filter?.subjectId) constraints.push(where("subjectId", "==", filter.subjectId));
  if (filter?.sectionId) constraints.push(where("sectionId", "==", filter.sectionId));
  constraints.push(orderBy("date", "desc"));
  const snap = await getDocs(query(collection(services.db, "attendance"), ...constraints));
  return snap.docs.map((d) => d.data() as AttendanceRecord);
}

export async function getClassSessions(filter?: {
  teacherUid?: string;
  sectionId?: string;
}): Promise<ClassSession[]> {
  if (isUsingDemoAdapter()) {
    let list = getDemoState().classSessions;
    if (filter?.teacherUid) list = list.filter((c) => c.teacherUid === filter.teacherUid);
    if (filter?.sectionId) list = list.filter((c) => c.sectionId === filter.sectionId);
    return [...list].sort((a, b) => b.date.localeCompare(a.date));
  }
  const services = getFirebaseServices()!;
  const constraints = [];
  if (filter?.teacherUid) constraints.push(where("teacherUid", "==", filter.teacherUid));
  if (filter?.sectionId) constraints.push(where("sectionId", "==", filter.sectionId));
  const q = constraints.length
    ? query(collection(services.db, "classSessions"), ...constraints)
    : collection(services.db, "classSessions");
  const snap = await getDocs(q);
  return snap.docs.map((d) => d.data() as ClassSession);
}

export async function submitAttendanceSession(
  input: {
    subjectId: string;
    sectionId: string;
    date: string;
    startTime: string;
    endTime: string;
    topic?: string;
    records: Array<{
      studentId: string;
      studentUid: string;
      usn?: string;
      studentName?: string;
      status: "present" | "absent";
    }>;
  },
  actor: UserProfile
): Promise<{ sessionId: string; recordedCount: number }> {
  if (isUsingDemoAdapter()) {
    const sessionId = `${input.sectionId}_${input.subjectId}_${input.date}_${input.startTime.replace(":", "")}`;
    updateDemoState((s) => {
      if (s.classSessions.some((cs) => cs.sessionId === sessionId)) {
        throw new Error(
          "Attendance has already been recorded for this class session. Use the correction workflow to update records."
        );
      }
      if (actor.role === "teacher") {
        const assigned = s.teacherAssignments.some(
          (a) =>
            a.teacherUid === actor.uid &&
            a.sectionId === input.sectionId &&
            a.subjectId === input.subjectId
        );
        if (!assigned) {
          throw new Error("You are not assigned to this subject and section.");
        }
      }

      const threshold = s.collegeSettings.attendanceThreshold;
      const subject = s.subjects.find((sub) => sub.subjectId === input.subjectId);
      const now = nowIso();

      s.classSessions.unshift({
        sessionId,
        subjectId: input.subjectId,
        sectionId: input.sectionId,
        teacherId: actor.uid,
        teacherUid: actor.uid,
        date: input.date,
        startTime: input.startTime,
        endTime: input.endTime,
        topic: input.topic ?? "",
        totalStudents: input.records.length,
        presentCount: input.records.filter((r) => r.status === "present").length,
        absentCount: input.records.filter((r) => r.status === "absent").length,
        status: "completed",
        createdAt: now,
        updatedAt: now,
      });

      for (const rec of input.records) {
        s.attendance.unshift({
          attendanceId: `${sessionId}_${rec.studentId}`,
          sessionId,
          studentId: rec.studentId,
          studentUid: rec.studentUid,
          usn: rec.usn,
          studentName: rec.studentName,
          subjectId: input.subjectId,
          sectionId: input.sectionId,
          date: input.date,
          status: rec.status,
          markedBy: actor.uid,
          markedAt: now,
          updatedAt: now,
        });

        const sumId = `${rec.studentId}_${input.subjectId}`;
        const existingSum = s.attendanceSummaries.find((sm) => sm.summaryId === sumId);
        const prevAttended = existingSum?.attendedClasses ?? 0;
        const prevTotal = existingSum?.totalClasses ?? 0;
        const newAttended = prevAttended + (rec.status === "present" ? 1 : 0);
        const newTotal = prevTotal + 1;
        const pct = Number(((newAttended / newTotal) * 100).toFixed(2));
        const isShortage = pct < threshold;

        const nextSummary: AttendanceSummary = {
          summaryId: sumId,
          studentId: rec.studentId,
          studentUid: rec.studentUid,
          subjectId: input.subjectId,
          subjectCode: subject?.subjectCode,
          subjectName: subject?.subjectName,
          sectionId: input.sectionId,
          attendedClasses: newAttended,
          totalClasses: newTotal,
          percentage: pct,
          threshold,
          isShortage,
          updatedAt: now,
        };

        if (existingSum) {
          s.attendanceSummaries = s.attendanceSummaries.map((sm) =>
            sm.summaryId === sumId ? nextSummary : sm
          );
        } else {
          s.attendanceSummaries.push(nextSummary);
        }

        if (isShortage) {
          s.notifications.unshift({
            notificationId: randomId("notif"),
            recipientUid: rec.studentUid,
            title: "Attendance Shortage Warning",
            message: `Your attendance in ${subject?.subjectCode ?? input.subjectId} is ${pct}%, below the required ${threshold}% threshold.`,
            type: "attendance",
            targetRoute: `/student/attendance/${input.subjectId}`,
            sourceEventId: `shortage_${sessionId}_${rec.studentUid}`,
            createdAt: now,
            isRead: false,
          });
        }
      }

      s.auditLogs.unshift({
        logId: randomId("audit"),
        actorUid: actor.uid,
        actorEmail: actor.email,
        actorRole: actor.role,
        action: "MARK_ATTENDANCE_SESSION",
        resourceType: "classSessions",
        resourceId: sessionId,
        afterSummary: {
          subjectId: input.subjectId,
          sectionId: input.sectionId,
          date: input.date,
          presentCount: input.records.filter((r) => r.status === "present").length,
        },
        createdAt: now,
      });
      return s;
    });
    return { sessionId, recordedCount: input.records.length };
  }

  const services = getFirebaseServices()!;
  const fn = httpsCallable(services.functions, "submitAttendanceSession");
  const res = await fn(input);
  return res.data as { sessionId: string; recordedCount: number };
}

export async function correctAttendanceRecord(
  input: { attendanceId: string; newStatus: "present" | "absent"; reason: string },
  actor: UserProfile
): Promise<void> {
  if (isUsingDemoAdapter()) {
    updateDemoState((s) => {
      const target = s.attendance.find((a) => a.attendanceId === input.attendanceId);
      if (!target) throw new Error("Attendance record not found.");
      if (target.status === input.newStatus) {
        throw new Error("Attendance status is already set to this value.");
      }

      const oldStatus = target.status;
      const now = nowIso();
      s.attendance = s.attendance.map((a) =>
        a.attendanceId === input.attendanceId
          ? { ...a, status: input.newStatus, correctionReason: input.reason, correctedBy: actor.uid, updatedAt: now }
          : a
      );

      const threshold = s.collegeSettings.attendanceThreshold;
      const delta = input.newStatus === "present" ? 1 : -1;
      s.attendanceSummaries = s.attendanceSummaries.map((sm) => {
        if (sm.studentId !== target.studentId || sm.subjectId !== target.subjectId) return sm;
        const newAttended = Math.max(0, sm.attendedClasses + delta);
        const pct = sm.totalClasses > 0 ? Number(((newAttended / sm.totalClasses) * 100).toFixed(2)) : 0;
        return {
          ...sm,
          attendedClasses: newAttended,
          percentage: pct,
          isShortage: sm.totalClasses > 0 && pct < threshold,
          updatedAt: now,
        };
      });

      s.auditLogs.unshift({
        logId: randomId("audit"),
        actorUid: actor.uid,
        actorEmail: actor.email,
        actorRole: actor.role,
        action: "CORRECT_ATTENDANCE",
        resourceType: "attendance",
        resourceId: input.attendanceId,
        beforeSummary: { status: oldStatus },
        afterSummary: { status: input.newStatus },
        reason: input.reason,
        createdAt: now,
      });
      return s;
    });
    return;
  }

  const services = getFirebaseServices()!;
  const fn = httpsCallable(services.functions, "correctAttendanceRecord");
  await fn(input);
}

// =============================================================================
// Examinations & Results
// =============================================================================

export async function getExaminations(semesterId?: string): Promise<Examination[]> {
  if (isUsingDemoAdapter()) {
    const list = getDemoState().examinations;
    return semesterId ? list.filter((e) => e.semesterId === semesterId) : list;
  }
  const services = getFirebaseServices()!;
  const q = semesterId
    ? query(collection(services.db, "examinations"), where("semesterId", "==", semesterId))
    : collection(services.db, "examinations");
  const snap = await getDocs(q);
  return snap.docs.map((d) => d.data() as Examination);
}

export async function createExamination(
  input: Omit<Examination, "examId" | "status" | "createdAt" | "updatedAt">,
  actor: UserProfile
): Promise<Examination> {
  const examId = randomId("exam");
  const record: Examination = {
    ...input,
    examId,
    status: "scheduled",
    createdAt: nowIso(),
    updatedAt: nowIso(),
  };

  if (isUsingDemoAdapter()) {
    updateDemoState((s) => {
      s.examinations.unshift(record);
      const targetStudents = s.students.filter((st) => st.semesterId === input.semesterId);
      for (const st of targetStudents) {
        s.notifications.unshift({
          notificationId: randomId("notif"),
          recipientUid: st.uid,
          title: "Examination Schedule Added",
          message: `${input.title} scheduled on ${input.examDate}`,
          type: "exam",
          targetRoute: "/student/examinations",
          createdAt: nowIso(),
          isRead: false,
        });
      }
      s.auditLogs.unshift({
        logId: randomId("audit"),
        actorUid: actor.uid,
        actorEmail: actor.email,
        actorRole: actor.role,
        action: "CREATE_EXAMINATION",
        resourceType: "examinations",
        resourceId: examId,
        afterSummary: { title: input.title, examDate: input.examDate },
        createdAt: nowIso(),
      });
      return s;
    });
    return record;
  }

  const services = getFirebaseServices()!;
  await setDoc(doc(services.db, "examinations", examId), record);
  return record;
}

export async function updateExaminationStatus(
  examId: string,
  status: Examination["status"]
): Promise<void> {
  if (isUsingDemoAdapter()) {
    updateDemoState((s) => {
      s.examinations = s.examinations.map((e) =>
        e.examId === examId ? { ...e, status, updatedAt: nowIso() } : e
      );
      return s;
    });
    return;
  }
  const services = getFirebaseServices()!;
  await updateDoc(doc(services.db, "examinations", examId), { status, updatedAt: serverTimestamp() });
}

export async function getResults(filter?: {
  studentUid?: string;
  publishedOnly?: boolean;
}): Promise<ResultRecord[]> {
  if (isUsingDemoAdapter()) {
    let list = getDemoState().results;
    if (filter?.studentUid) list = list.filter((r) => r.studentUid === filter.studentUid);
    if (filter?.publishedOnly) list = list.filter((r) => r.isPublished);
    return list;
  }
  const services = getFirebaseServices()!;
  const constraints = [];
  if (filter?.studentUid) constraints.push(where("studentUid", "==", filter.studentUid));
  if (filter?.publishedOnly) constraints.push(where("isPublished", "==", true));
  const q = constraints.length
    ? query(collection(services.db, "results"), ...constraints)
    : collection(services.db, "results");
  const snap = await getDocs(q);
  return snap.docs.map((d) => d.data() as ResultRecord);
}

export async function saveResultRecord(
  input: Omit<ResultRecord, "resultId" | "createdAt" | "updatedAt">,
  actor: UserProfile
): Promise<ResultRecord> {
  const resultId = randomId("res");
  const now = nowIso();
  const record: ResultRecord = {
    ...input,
    resultId,
    publishedAt: input.isPublished ? now : null,
    publishedBy: input.isPublished ? actor.uid : null,
    createdAt: now,
    updatedAt: now,
  };

  if (isUsingDemoAdapter()) {
    updateDemoState((s) => {
      s.results.unshift(record);
      if (record.isPublished) {
        s.notifications.unshift({
          notificationId: randomId("notif"),
          recipientUid: record.studentUid,
          title: "Semester Result Published",
          message: `Result published for ${record.subjectName ?? record.subjectId}: ${record.marksObtained}/${record.maxMarks} (${record.grade})`,
          type: "result",
          targetRoute: "/student/results",
          createdAt: now,
          isRead: false,
        });
      }
      return s;
    });
    return record;
  }
  const services = getFirebaseServices()!;
  await setDoc(doc(services.db, "results", resultId), record);
  return record;
}

export async function publishResultRecord(resultId: string, actor: UserProfile): Promise<void> {
  if (isUsingDemoAdapter()) {
    updateDemoState((s) => {
      const now = nowIso();
      s.results = s.results.map((r) => {
        if (r.resultId !== resultId) return r;
        const updated = { ...r, isPublished: true, publishedAt: now, publishedBy: actor.uid, updatedAt: now };
        s.notifications.unshift({
          notificationId: randomId("notif"),
          recipientUid: r.studentUid,
          title: "Semester Result Published",
          message: `Your result for ${r.subjectName ?? r.subjectId} has been published.`,
          type: "result",
          targetRoute: "/student/results",
          createdAt: now,
          isRead: false,
        });
        return updated;
      });
      return s;
    });
    return;
  }
  const services = getFirebaseServices()!;
  await updateDoc(doc(services.db, "results", resultId), {
    isPublished: true,
    publishedAt: serverTimestamp(),
    publishedBy: actor.uid,
    updatedAt: serverTimestamp(),
  });
}

// =============================================================================
// Notices & Events
// =============================================================================

export async function getNotices(): Promise<Notice[]> {
  if (isUsingDemoAdapter()) {
    return [...getDemoState().notices].sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
  }
  const services = getFirebaseServices()!;
  const snap = await getDocs(
    query(collection(services.db, "notices"), orderBy("publishedAt", "desc"))
  );
  return snap.docs.map((d) => d.data() as Notice);
}

export async function createNotice(
  input: {
    title: string;
    description: string;
    category: Notice["category"];
    targetType: Notice["targetType"];
    targetIds: string[];
    expiresAt?: string;
    attachmentRefs?: AttachmentRef[];
  },
  actor: UserProfile
): Promise<Notice> {
  const noticeId = randomId("notice");
  const now = nowIso();
  const record: Notice = {
    noticeId,
    title: input.title,
    description: input.description,
    category: input.category,
    targetType: input.targetType,
    targetIds: input.targetIds,
    postedBy: actor.uid,
    postedByName: actor.displayName,
    postedByRole: actor.role,
    publishedAt: now,
    expiresAt: input.expiresAt || null,
    attachmentRefs: input.attachmentRefs ?? [],
    status: "published",
    createdAt: now,
    updatedAt: now,
  };

  if (isUsingDemoAdapter()) {
    updateDemoState((s) => {
      s.notices.unshift(record);
      const recipientUids =
        input.targetType === "college"
          ? s.users.filter((u) => u.isActive).map((u) => u.uid)
          : s.students
              .filter((st) =>
                input.targetIds.includes(st.sectionId) ||
                input.targetIds.includes(st.departmentId) ||
                input.targetIds.includes(st.semesterId)
              )
              .map((st) => st.uid);
      for (const uid of recipientUids) {
        if (uid === actor.uid) continue;
        s.notifications.unshift({
          notificationId: randomId("notif"),
          recipientUid: uid,
          title: "New Notice Published",
          message: input.title,
          type: "notice",
          targetRoute: "/student/notices",
          createdAt: now,
          isRead: false,
        });
      }
      return s;
    });
    return record;
  }

  const services = getFirebaseServices()!;
  await setDoc(doc(services.db, "notices", noticeId), record);
  return record;
}

export async function archiveNotice(noticeId: string): Promise<void> {
  if (isUsingDemoAdapter()) {
    updateDemoState((s) => {
      s.notices = s.notices.map((n) =>
        n.noticeId === noticeId ? { ...n, status: "archived", updatedAt: nowIso() } : n
      );
      return s;
    });
    return;
  }
  const services = getFirebaseServices()!;
  await updateDoc(doc(services.db, "notices", noticeId), { status: "archived", updatedAt: serverTimestamp() });
}

export async function getEvents(): Promise<CollegeEvent[]> {
  if (isUsingDemoAdapter()) return getDemoState().events;
  return readCollectionAll<CollegeEvent>("events");
}

export async function createEvent(
  input: Omit<CollegeEvent, "eventId" | "status" | "createdBy" | "createdAt" | "updatedAt">,
  actor: UserProfile
): Promise<CollegeEvent> {
  const eventId = randomId("evt");
  const now = nowIso();
  const record: CollegeEvent = {
    ...input,
    eventId,
    status: "published",
    createdBy: actor.uid,
    createdAt: now,
    updatedAt: now,
  };
  if (isUsingDemoAdapter()) {
    updateDemoState((s) => {
      s.events.unshift(record);
      for (const u of s.users.filter((usr) => usr.isActive && usr.uid !== actor.uid)) {
        s.notifications.unshift({
          notificationId: randomId("notif"),
          recipientUid: u.uid,
          title: "Upcoming College Event",
          message: `${input.title} at ${input.venue}`,
          type: "event",
          targetRoute: "/student/notices",
          createdAt: now,
          isRead: false,
        });
      }
      return s;
    });
    return record;
  }
  const services = getFirebaseServices()!;
  await setDoc(doc(services.db, "events", eventId), record);
  return record;
}

// =============================================================================
// Assignments & Submissions + Storage Upload Helper
// =============================================================================

export async function uploadAttachment(
  path: string,
  file: File
): Promise<AttachmentRef> {
  if (isUsingDemoAdapter()) {
    return {
      name: file.name,
      url: URL.createObjectURL(file),
      storagePath: path,
      sizeBytes: file.size,
      mimeType: file.type,
    };
  }
  const services = getFirebaseServices()!;
  const storageRef = ref(services.storage, path);
  await uploadBytes(storageRef, file);
  const url = await getDownloadURL(storageRef);
  return {
    name: file.name,
    url,
    storagePath: path,
    sizeBytes: file.size,
    mimeType: file.type,
  };
}

export async function getAssignments(filter?: {
  sectionId?: string;
  teacherUid?: string;
}): Promise<Assignment[]> {
  if (isUsingDemoAdapter()) {
    let list = getDemoState().assignments;
    if (filter?.sectionId) list = list.filter((a) => a.sectionId === filter.sectionId);
    if (filter?.teacherUid) list = list.filter((a) => a.teacherUid === filter.teacherUid);
    return list;
  }
  const services = getFirebaseServices()!;
  const constraints = [];
  if (filter?.sectionId) constraints.push(where("sectionId", "==", filter.sectionId));
  if (filter?.teacherUid) constraints.push(where("teacherUid", "==", filter.teacherUid));
  const q = constraints.length
    ? query(collection(services.db, "assignments"), ...constraints)
    : collection(services.db, "assignments");
  const snap = await getDocs(q);
  return snap.docs.map((d) => d.data() as Assignment);
}

export async function createAssignment(
  input: Omit<Assignment, "assignmentId" | "teacherId" | "teacherUid" | "teacherName" | "createdAt" | "updatedAt" | "status">,
  actor: UserProfile
): Promise<Assignment> {
  const assignmentId = randomId("asg");
  const now = nowIso();
  const record: Assignment = {
    ...input,
    assignmentId,
    teacherId: actor.uid,
    teacherUid: actor.uid,
    teacherName: actor.displayName,
    status: "active",
    createdAt: now,
    updatedAt: now,
  };
  if (isUsingDemoAdapter()) {
    updateDemoState((s) => {
      s.assignments.unshift(record);
      for (const st of s.students.filter((stu) => stu.sectionId === input.sectionId)) {
        s.notifications.unshift({
          notificationId: randomId("notif"),
          recipientUid: st.uid,
          title: "New Assignment Posted",
          message: `${input.title} (Due: ${input.dueDate})`,
          type: "assignment",
          targetRoute: `/student/assignments/${assignmentId}`,
          createdAt: now,
          isRead: false,
        });
      }
      return s;
    });
    return record;
  }
  const services = getFirebaseServices()!;
  await setDoc(doc(services.db, "assignments", assignmentId), record);
  return record;
}

export async function getSubmissions(filter?: {
  assignmentId?: string;
  studentUid?: string;
}): Promise<AssignmentSubmission[]> {
  if (isUsingDemoAdapter()) {
    let list = getDemoState().assignmentSubmissions;
    if (filter?.assignmentId) list = list.filter((s) => s.assignmentId === filter.assignmentId);
    if (filter?.studentUid) list = list.filter((s) => s.studentUid === filter.studentUid);
    return list;
  }
  const services = getFirebaseServices()!;
  const constraints = [];
  if (filter?.assignmentId) constraints.push(where("assignmentId", "==", filter.assignmentId));
  if (filter?.studentUid) constraints.push(where("studentUid", "==", filter.studentUid));
  const q = constraints.length
    ? query(collection(services.db, "assignmentSubmissions"), ...constraints)
    : collection(services.db, "assignmentSubmissions");
  const snap = await getDocs(q);
  return snap.docs.map((d) => d.data() as AssignmentSubmission);
}

export async function submitAssignment(input: {
  assignment: Assignment;
  student: StudentRecord;
  textResponse: string;
  fileRefs: AttachmentRef[];
}): Promise<AssignmentSubmission> {
  const submissionId = `${input.assignment.assignmentId}_${input.student.studentId}`;
  const today = new Date().toISOString().slice(0, 10);
  const isLate = today > input.assignment.dueDate;
  const record: AssignmentSubmission = {
    submissionId,
    assignmentId: input.assignment.assignmentId,
    studentId: input.student.studentId,
    studentUid: input.student.uid,
    studentName: input.student.displayName,
    usn: input.student.usn,
    submittedAt: nowIso(),
    fileRefs: input.fileRefs,
    textResponse: input.textResponse,
    status: isLate ? "late" : "submitted",
    feedback: null,
    marks: null,
    marksReleased: false,
  };
  if (isUsingDemoAdapter()) {
    updateDemoState((s) => {
      const exists = s.assignmentSubmissions.some((sub) => sub.submissionId === submissionId);
      s.assignmentSubmissions = exists
        ? s.assignmentSubmissions.map((sub) => (sub.submissionId === submissionId ? record : sub))
        : [record, ...s.assignmentSubmissions];
      return s;
    });
    return record;
  }
  const services = getFirebaseServices()!;
  await setDoc(doc(services.db, "assignmentSubmissions", submissionId), record, { merge: true });
  return record;
}

export async function reviewSubmission(
  submissionId: string,
  input: { marks: number; feedback: string; marksReleased: boolean },
  actor: UserProfile
): Promise<void> {
  if (isUsingDemoAdapter()) {
    updateDemoState((s) => {
      s.assignmentSubmissions = s.assignmentSubmissions.map((sub) =>
        sub.submissionId === submissionId
          ? {
              ...sub,
              marks: input.marks,
              feedback: input.feedback,
              marksReleased: input.marksReleased,
              status: "reviewed",
              reviewedBy: actor.uid,
              reviewedAt: nowIso(),
            }
          : sub
      );
      return s;
    });
    return;
  }
  const services = getFirebaseServices()!;
  await updateDoc(doc(services.db, "assignmentSubmissions", submissionId), {
    marks: input.marks,
    feedback: input.feedback,
    marksReleased: input.marksReleased,
    status: "reviewed",
    reviewedBy: actor.uid,
    reviewedAt: serverTimestamp(),
  });
}

// =============================================================================
// Fees & Offline Fee Payments
// =============================================================================

export async function getFees(studentUid?: string): Promise<FeeRecord[]> {
  if (isUsingDemoAdapter()) {
    const list = getDemoState().fees;
    return studentUid ? list.filter((f) => f.studentUid === studentUid) : list;
  }
  const services = getFirebaseServices()!;
  const q = studentUid
    ? query(collection(services.db, "fees"), where("studentUid", "==", studentUid))
    : collection(services.db, "fees");
  const snap = await getDocs(q);
  return snap.docs.map((d) => d.data() as FeeRecord);
}

export async function getFeeTransactions(studentUid?: string): Promise<FeeTransaction[]> {
  if (isUsingDemoAdapter()) {
    const list = getDemoState().feeTransactions;
    return studentUid ? list.filter((t) => t.studentUid === studentUid) : list;
  }
  const services = getFirebaseServices()!;
  const q = studentUid
    ? query(collection(services.db, "feeTransactions"), where("studentUid", "==", studentUid))
    : collection(services.db, "feeTransactions");
  const snap = await getDocs(q);
  return snap.docs.map((d) => d.data() as FeeTransaction);
}

export async function createFeeRecord(
  input: {
    student: StudentRecord;
    academicYearId: string;
    description: string;
    totalAmount: number;
    dueDate: string;
  },
  actor: UserProfile
): Promise<FeeRecord> {
  const feeId = randomId("fee");
  const now = nowIso();
  const record: FeeRecord = {
    feeId,
    studentId: input.student.studentId,
    studentUid: input.student.uid,
    usn: input.student.usn,
    studentName: input.student.displayName,
    academicYearId: input.academicYearId,
    semesterId: input.student.semesterId,
    description: input.description,
    totalAmount: input.totalAmount,
    paidAmount: 0,
    balanceAmount: input.totalAmount,
    dueDate: input.dueDate,
    status: "pending",
    createdAt: now,
    updatedAt: now,
  };
  if (isUsingDemoAdapter()) {
    updateDemoState((s) => {
      s.fees.unshift(record);
      s.auditLogs.unshift({
        logId: randomId("audit"),
        actorUid: actor.uid,
        actorEmail: actor.email,
        actorRole: actor.role,
        action: "CREATE_FEE_RECORD",
        resourceType: "fees",
        resourceId: feeId,
        afterSummary: { usn: input.student.usn, totalAmount: input.totalAmount },
        createdAt: now,
      });
      return s;
    });
    return record;
  }
  const services = getFirebaseServices()!;
  await setDoc(doc(services.db, "fees", feeId), record);
  return record;
}

export async function recordOfflineFeePayment(
  input: {
    feeId: string;
    amount: number;
    paymentMode: FeeTransaction["paymentMode"];
    receiptReference: string;
    notes?: string;
  },
  actor: UserProfile
): Promise<void> {
  if (isUsingDemoAdapter()) {
    updateDemoState((s) => {
      const fee = s.fees.find((f) => f.feeId === input.feeId);
      if (!fee) throw new Error("Fee record not found.");
      if (input.amount > fee.balanceAmount) {
        throw new Error("Payment amount exceeds remaining fee balance.");
      }

      const now = nowIso();
      const newPaid = Number((fee.paidAmount + input.amount).toFixed(2));
      const newBalance = Number(Math.max(0, fee.totalAmount - newPaid).toFixed(2));
      const newStatus = newBalance === 0 ? "paid" : newPaid > 0 ? "partial" : "pending";

      s.fees = s.fees.map((f) =>
        f.feeId === input.feeId
          ? { ...f, paidAmount: newPaid, balanceAmount: newBalance, status: newStatus, updatedAt: now }
          : f
      );
      s.feeTransactions.unshift({
        transactionId: randomId("ftx"),
        feeId: fee.feeId,
        studentId: fee.studentId,
        studentUid: fee.studentUid,
        amount: input.amount,
        paymentMode: input.paymentMode,
        recordedAt: now,
        recordedBy: actor.uid,
        receiptReference: input.receiptReference,
        notes: input.notes ?? "",
      });
      s.notifications.unshift({
        notificationId: randomId("notif"),
        recipientUid: fee.studentUid,
        title: "Fee Payment Recorded",
        message: `Offline payment of ₹${input.amount.toLocaleString("en-IN")} recorded (Ref: ${input.receiptReference}).`,
        type: "fee",
        targetRoute: "/student/fees",
        createdAt: now,
        isRead: false,
      });
      s.auditLogs.unshift({
        logId: randomId("audit"),
        actorUid: actor.uid,
        actorEmail: actor.email,
        actorRole: actor.role,
        action: "RECORD_FEE_PAYMENT",
        resourceType: "fees",
        resourceId: fee.feeId,
        beforeSummary: { paidAmount: fee.paidAmount, balanceAmount: fee.balanceAmount },
        afterSummary: { paidAmount: newPaid, balanceAmount: newBalance },
        reason: `Receipt: ${input.receiptReference}`,
        createdAt: now,
      });
      return s;
    });
    return;
  }

  const services = getFirebaseServices()!;
  const fn = httpsCallable(services.functions, "recordOfflineFeePayment");
  await fn(input);
}

// =============================================================================
// Notifications & Audit Logs
// =============================================================================

export async function getNotifications(recipientUid: string): Promise<NotificationItem[]> {
  if (isUsingDemoAdapter()) {
    return getDemoState()
      .notifications.filter((n) => n.recipientUid === recipientUid)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }
  const services = getFirebaseServices()!;
  const snap = await getDocs(
    query(
      collection(services.db, "notifications"),
      where("recipientUid", "==", recipientUid),
      orderBy("createdAt", "desc"),
      limit(50)
    )
  );
  return snap.docs.map((d) => d.data() as NotificationItem);
}

export async function markNotificationRead(notificationId: string, isRead = true): Promise<void> {
  if (isUsingDemoAdapter()) {
    updateDemoState((s) => {
      s.notifications = s.notifications.map((n) =>
        n.notificationId === notificationId
          ? { ...n, isRead, readAt: isRead ? nowIso() : null }
          : n
      );
      return s;
    });
    return;
  }
  const services = getFirebaseServices()!;
  await updateDoc(doc(services.db, "notifications", notificationId), {
    isRead,
    readAt: isRead ? serverTimestamp() : null,
  });
}

export async function markAllNotificationsRead(recipientUid: string): Promise<void> {
  if (isUsingDemoAdapter()) {
    updateDemoState((s) => {
      const now = nowIso();
      s.notifications = s.notifications.map((n) =>
        n.recipientUid === recipientUid ? { ...n, isRead: true, readAt: n.readAt ?? now } : n
      );
      return s;
    });
    return;
  }
  const list = await getNotifications(recipientUid);
  await Promise.all(
    list.filter((n) => !n.isRead).map((n) => markNotificationRead(n.notificationId, true))
  );
}

export async function getAuditLogs(): Promise<AuditLog[]> {
  if (isUsingDemoAdapter()) {
    return [...getDemoState().auditLogs].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }
  const services = getFirebaseServices()!;
  const snap = await getDocs(
    query(collection(services.db, "auditLogs"), orderBy("createdAt", "desc"), limit(100))
  );
  return snap.docs.map((d) => d.data() as AuditLog);
}

