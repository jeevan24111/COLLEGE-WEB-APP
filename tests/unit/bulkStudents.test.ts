import { describe, it, expect } from "vitest";
import { parseCsvContent } from "@/lib/utils/csv";
import { resolveBulkStudentRows } from "@/lib/utils/bulkStudents";
import type {
  AcademicYear,
  Course,
  Department,
  Section,
  Semester,
  StudentRecord,
} from "@/types/domain";

const ts = "2026-08-01T09:00:00.000Z";

const departments: Department[] = [
  { departmentId: "dept-cse", name: "Computer Science & Engineering", code: "CSE", status: "active", createdAt: ts, updatedAt: ts },
];
const courses: Course[] = [
  { courseId: "course-be-cse", name: "B.E. CSE", code: "BECSE", departmentId: "dept-cse", durationYears: 4, status: "active", createdAt: ts, updatedAt: ts },
];
const academicYears: AcademicYear[] = [
  { academicYearId: "ay-2026-27", label: "2026-27", startDate: "2026-08-01", endDate: "2027-06-30", isCurrent: true, status: "active", createdAt: ts, updatedAt: ts },
];
const semesters: Semester[] = [
  { semesterId: "sem-5", number: 5, label: "Semester 5", academicYearId: "ay-2026-27", courseId: "course-be-cse", isCurrent: true, status: "active", createdAt: ts, updatedAt: ts },
];
const sections: Section[] = [
  { sectionId: "sec-cse-5a", name: "CSE 5A", departmentId: "dept-cse", courseId: "course-be-cse", semesterId: "sem-5", academicYearId: "ay-2026-27", capacity: 60, status: "active", createdAt: ts, updatedAt: ts },
];
const existingStudents: StudentRecord[] = [
  {
    studentId: "stu-uid-1",
    uid: "stu-uid-1",
    displayName: "Aarav Gowda",
    email: "aarav.4ge23cs001@gecmh.ac.in",
    usn: "4GE23CS001",
    departmentId: "dept-cse",
    courseId: "course-be-cse",
    academicYearId: "ay-2026-27",
    semesterId: "sem-5",
    sectionId: "sec-cse-5a",
    admissionYear: 2023,
    status: "active",
    createdAt: ts,
    updatedAt: ts,
  },
];

describe("bulk student CSV import parsing and validation", () => {
  it("parses RFC-4180 CSV with BOM, quoted fields, and spaces", () => {
    const csv = '\uFEFFusn,name,email,department\r\n4GE24CS010,"Kulkarni, Ananya",ananya@gecmh.ac.in,CSE\r\n';
    const parsed = parseCsvContent(csv);
    expect(parsed.headers).toEqual(["usn", "name", "email", "department"]);
    expect(parsed.rows).toHaveLength(1);
    expect(parsed.rows[0]?.name).toBe("Kulkarni, Ananya");
  });

  it("resolves department/section names and detects duplicate USNs or emails", () => {
    const { rows } = parseCsvContent(
      [
        "usn,name,email,department,section",
        "4GE24CS010,Ananya Kulkarni,ananya.4ge24cs010@gecmh.ac.in,CSE,CSE 5A",
        "4GE23CS001,Duplicate USN,dup@gecmh.ac.in,CSE,CSE 5A",
        "4GE24CS011,Duplicate Email,ananya.4ge24cs010@gecmh.ac.in,CSE,CSE 5A",
      ].join("\n")
    );

    const validated = resolveBulkStudentRows(
      rows,
      {
        defaultPassword: "Password@123",
        departmentId: "dept-cse",
        courseId: "course-be-cse",
        academicYearId: "ay-2026-27",
        semesterId: "sem-5",
        sectionId: "sec-cse-5a",
        admissionYear: 2024,
      },
      {
        departments,
        courses,
        academicYears,
        semesters,
        sections,
        existingStudents,
      }
    );

    expect(validated[0]?.error).toBeNull();
    expect(validated[0]?.payload.departmentId).toBe("dept-cse");
    expect(validated[1]?.error).toContain("Duplicate USN");
    expect(validated[2]?.error).toContain("Duplicate email");
  });
});
