import { doc, getDoc, serverTimestamp, setDoc } from "firebase/firestore";
import { DEFAULT_COLLEGE_SETTINGS } from "@/config/college";
import { getDemoState, updateDemoState } from "@/lib/demo/demoStore";
import { getFirebaseServices } from "@/lib/firebase/client";
import {
  isUsingDemoAdapter,
  nowIso,
  randomId,
  readCollectionAll,
} from "@/services/shared/helpers";
import type {
  AcademicYear,
  CollegeSettings,
  Course,
  Department,
  Section,
  Semester,
  Subject,
  UserProfile,
} from "@/types/domain";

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
