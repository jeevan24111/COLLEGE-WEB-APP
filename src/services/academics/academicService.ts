import { DEFAULT_COLLEGE_SETTINGS } from "@/config/college";
import { getDemoState, updateDemoState } from "@/lib/demo/demoStore";
import { getSupabaseClient } from "@/lib/supabase/client";
import {
  isUsingDemoAdapter,
  mapRowToDomain,
  nowIso,
  randomId,
  readTableAll,
  upsertTableRow,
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
  const supabase = getSupabaseClient();
  if (!supabase) return DEFAULT_COLLEGE_SETTINGS;
  try {
    const { data, error } = await supabase
      .from("college_settings")
      .select("*")
      .eq("setting_id", "main")
      .maybeSingle();
    if (error || !data) return DEFAULT_COLLEGE_SETTINGS;
    return mapRowToDomain<CollegeSettings>(data as Record<string, unknown>);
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
        resourceType: "college_settings",
        resourceId: "main",
        afterSummary: updates as Record<string, unknown>,
        createdAt: nowIso(),
      });
      return state;
    });
    return updated;
  }

  return upsertTableRow<CollegeSettings>(
    "college_settings",
    {
      ...updates,
      settingId: "main",
      updatedAt: nowIso(),
      updatedBy: actor.uid,
    },
    "setting_id"
  );
}

export async function getDepartments(): Promise<Department[]> {
  if (isUsingDemoAdapter()) return getDemoState().departments;
  return readTableAll<Department>("departments");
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
  return upsertTableRow<Department>("departments", record as unknown as Record<string, unknown>, "department_id");
}

export async function getCourses(): Promise<Course[]> {
  if (isUsingDemoAdapter()) return getDemoState().courses;
  return readTableAll<Course>("courses");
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
  return upsertTableRow<Course>("courses", record as unknown as Record<string, unknown>, "course_id");
}

export async function getAcademicYears(): Promise<AcademicYear[]> {
  if (isUsingDemoAdapter()) return getDemoState().academicYears;
  return readTableAll<AcademicYear>("academic_years");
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
  if (input.isCurrent) {
    const supabase = getSupabaseClient();
    if (supabase) {
      await supabase.from("academic_years").update({ is_current: false }).neq("academic_year_id", id);
    }
  }
  return upsertTableRow<AcademicYear>("academic_years", record as unknown as Record<string, unknown>, "academic_year_id");
}

export async function getSemesters(): Promise<Semester[]> {
  if (isUsingDemoAdapter()) return getDemoState().semesters;
  return readTableAll<Semester>("semesters");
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
  return upsertTableRow<Semester>("semesters", record as unknown as Record<string, unknown>, "semester_id");
}

export async function getSections(): Promise<Section[]> {
  if (isUsingDemoAdapter()) return getDemoState().sections;
  return readTableAll<Section>("sections");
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
  return upsertTableRow<Section>("sections", record as unknown as Record<string, unknown>, "section_id");
}

export async function getSubjects(): Promise<Subject[]> {
  if (isUsingDemoAdapter()) return getDemoState().subjects;
  return readTableAll<Subject>("subjects");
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
  return upsertTableRow<Subject>("subjects", record as unknown as Record<string, unknown>, "subject_id");
}
