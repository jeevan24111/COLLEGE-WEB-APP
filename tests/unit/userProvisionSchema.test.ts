import { describe, it, expect } from "vitest";
import { userProvisionSchema } from "@/lib/validation/schemas";

describe("userProvisionSchema validation", () => {
  it("requires employeeId and departmentId when provisioning a single teacher", () => {
    const missingEmp = userProvisionSchema.safeParse({
      role: "teacher",
      displayName: "Prof. Test",
      email: "prof.test@gecmh.ac.in",
      password: "Password@123",
      employeeId: "",
      departmentId: "dept-eee",
    });
    expect(missingEmp.success).toBe(false);

    const validTeacher = userProvisionSchema.safeParse({
      role: "teacher",
      displayName: "Prof. Test",
      email: "prof.test@gecmh.ac.in",
      password: "Password@123",
      employeeId: "FAC-EEE-001",
      departmentId: "dept-eee",
    });
    expect(validTeacher.success).toBe(true);
  });

  it("requires USN and academic mapping when provisioning a single student in AI&DS/EEE", () => {
    const missingUsn = userProvisionSchema.safeParse({
      role: "student",
      displayName: "Student One",
      email: "stu1@gecmh.ac.in",
      password: "Password@123",
      usn: "",
      departmentId: "dept-aids",
      courseId: "course-be-aids",
      academicYearId: "ay-2026-27",
      semesterId: "sem-aids-5",
      sectionId: "sec-aids-5a",
    });
    expect(missingUsn.success).toBe(false);

    const validStudent = userProvisionSchema.safeParse({
      role: "student",
      displayName: "Student One",
      email: "stu1@gecmh.ac.in",
      password: "Password@123",
      usn: "4GE24AD001",
      departmentId: "dept-aids",
      courseId: "course-be-aids",
      academicYearId: "ay-2026-27",
      semesterId: "sem-aids-5",
      sectionId: "sec-aids-5a",
    });
    expect(validStudent.success).toBe(true);
  });
});
