import { z } from "zod";
import type {
  AcademicYear,
  Course,
  Department,
  Section,
  Semester,
  StudentRecord,
} from "@/types/domain";

export interface BulkStudentDefaults {
  defaultPassword: string;
  departmentId: string;
  courseId: string;
  academicYearId: string;
  semesterId: string;
  sectionId: string;
  admissionYear: number;
}

export interface BulkStudentPayloadItem {
  rowNumber: number;
  displayName: string;
  email: string;
  password: string;
  phone: string;
  usn: string;
  departmentId: string;
  courseId: string;
  academicYearId: string;
  semesterId: string;
  sectionId: string;
  admissionYear: number;
}

export interface ParsedBulkStudentRow {
  rowNumber: number;
  payload: BulkStudentPayloadItem;
  error: string | null;
}

const rowSchema = z.object({
  displayName: z.string().min(2, "Name is required"),
  email: z.string().email("Invalid email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
  usn: z.string().min(4, "USN is required"),
  admissionYear: z.number().int().min(2000).max(2100),
});

function pick(row: Record<string, string>, keys: string[]): string {
  for (const key of keys) {
    const val = row[key];
    if (val && val.trim().length > 0) return val.trim();
  }
  return "";
}

export function resolveBulkStudentRows(
  rawRows: Array<Record<string, string>>,
  defaults: BulkStudentDefaults,
  refs: {
    departments: Department[];
    courses: Course[];
    academicYears: AcademicYear[];
    semesters: Semester[];
    sections: Section[];
    existingStudents: StudentRecord[];
  }
): ParsedBulkStudentRow[] {
  const existing = refs.existingStudents ?? [];
  const seenEmails = new Set(existing.map((s) => s.email.toLowerCase()));
  const seenUsns = new Set(existing.map((s) => s.usn.toUpperCase()));

  return rawRows.map((row, idx) => {
    const rowNumber = idx + 2; // 1-based line number accounting for CSV header
    const displayName = pick(row, ["name", "full_name", "display_name", "displayname", "student_name"]);
    const email = pick(row, ["email", "institutional_email", "email_id"]).toLowerCase();
    const password = pick(row, ["password", "initial_password", "temp_password"]) || defaults.defaultPassword;
    const phone = pick(row, ["phone", "mobile", "phone_number"]);
    const usn = pick(row, ["usn", "registration_no", "reg_no", "roll_no"]).toUpperCase();

    const deptInput = pick(row, ["department", "department_id", "dept", "dept_code"]);
    const normalizedDeptInput = deptInput.replace(/[^a-z0-9]/gi, "").toLowerCase();
    const normalizedDeptAlias = normalizedDeptInput === "ce" ? "cv" : normalizedDeptInput;
    const deptMatch = deptInput
      ? refs.departments.find(
          (d) =>
            d.departmentId.toLowerCase() === deptInput.toLowerCase() ||
            d.code.replace(/[^a-z0-9]/gi, "").toLowerCase() === normalizedDeptAlias ||
            d.name.toLowerCase() === deptInput.toLowerCase()
        )
      : undefined;

    const courseInput = pick(row, ["course", "course_id", "course_code"]);
    const courseMatch = courseInput
      ? refs.courses.find(
          (c) =>
            c.courseId.toLowerCase() === courseInput.toLowerCase() ||
            c.code.toLowerCase() === courseInput.toLowerCase() ||
            c.name.toLowerCase() === courseInput.toLowerCase()
        )
      : undefined;

    const ayInput = pick(row, ["academic_year", "academic_year_id", "year"]);
    const ayMatch = ayInput
      ? refs.academicYears.find(
          (y) =>
            y.academicYearId.toLowerCase() === ayInput.toLowerCase() ||
            y.label.toLowerCase() === ayInput.toLowerCase()
        )
      : undefined;

    const semInput = pick(row, ["semester", "semester_id", "sem"]);
    const semMatch = semInput
      ? refs.semesters.find(
          (s) =>
            s.semesterId.toLowerCase() === semInput.toLowerCase() ||
            s.label.toLowerCase() === semInput.toLowerCase() ||
            String(s.number) === semInput
        )
      : undefined;

    const secInput = pick(row, ["section", "section_id", "section_name"]);
    const secMatch = secInput
      ? refs.sections.find(
          (s) =>
            s.sectionId.toLowerCase() === secInput.toLowerCase() ||
            s.name.toLowerCase() === secInput.toLowerCase()
        )
      : undefined;

    const admYearRaw = pick(row, ["admission_year", "admissionyear"]);
    const admissionYear = admYearRaw ? Number(admYearRaw) : defaults.admissionYear;

    const payload: BulkStudentPayloadItem = {
      rowNumber,
      displayName,
      email,
      password,
      phone,
      usn,
      departmentId: deptMatch?.departmentId ?? defaults.departmentId,
      courseId: courseMatch?.courseId ?? defaults.courseId,
      academicYearId: ayMatch?.academicYearId ?? defaults.academicYearId,
      semesterId: semMatch?.semesterId ?? defaults.semesterId,
      sectionId: secMatch?.sectionId ?? defaults.sectionId,
      admissionYear: Number.isFinite(admissionYear) ? admissionYear : defaults.admissionYear,
    };

    const parsed = rowSchema.safeParse(payload);
    let error: string | null = null;

    if (!parsed.success) {
      error = parsed.error.errors.map((e) => e.message).join("; ");
    } else if (deptInput && !deptMatch) {
      error = `Unknown department "${deptInput}"`;
    } else if (courseInput && !courseMatch) {
      error = `Unknown course "${courseInput}"`;
    } else if (ayInput && !ayMatch) {
      error = `Unknown academic year "${ayInput}"`;
    } else if (semInput && !semMatch) {
      error = `Unknown semester "${semInput}"`;
    } else if (secInput && !secMatch) {
      error = `Unknown section "${secInput}"`;
    } else if (seenEmails.has(email)) {
      error = "Duplicate email (already exists or repeated in CSV)";
    } else if (seenUsns.has(usn)) {
      error = "Duplicate USN (already exists or repeated in CSV)";
    }

    if (!error) {
      seenEmails.add(email);
      seenUsns.add(usn);
    }

    return { rowNumber, payload, error };
  });
}
