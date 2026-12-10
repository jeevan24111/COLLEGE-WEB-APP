import { describe, it, expect } from "vitest";
import { NAV_BY_ROLE, resolveActiveNavHref } from "@/components/layout/navigation";

describe("sidebar single-selection route resolver", () => {
  it("highlights only Mark Attendance on /teacher/attendance/mark", () => {
    const teacherNav = NAV_BY_ROLE.teacher;
    const active = resolveActiveNavHref("/teacher/attendance/mark", teacherNav);
    expect(active).toBe("/teacher/attendance/mark");

    const matchingCount = teacherNav.filter((item) => item.href === active).length;
    expect(matchingCount).toBe(1);
  });

  it("highlights only Attendance Reports on /teacher/attendance/reports", () => {
    const teacherNav = NAV_BY_ROLE.teacher;
    expect(resolveActiveNavHref("/teacher/attendance/reports", teacherNav)).toBe(
      "/teacher/attendance/reports"
    );
  });

  it("highlights Attendance History only on /teacher/attendance", () => {
    const teacherNav = NAV_BY_ROLE.teacher;
    expect(resolveActiveNavHref("/teacher/attendance", teacherNav)).toBe("/teacher/attendance");
  });

  it("maps nested detail routes and alias routes to exactly one parent nav item", () => {
    expect(resolveActiveNavHref("/student/attendance/sub-cs501", NAV_BY_ROLE.student)).toBe(
      "/student/attendance"
    );
    expect(resolveActiveNavHref("/teacher/assignments/asg-101/", NAV_BY_ROLE.teacher)).toBe(
      "/teacher/assignments"
    );
    expect(resolveActiveNavHref("/admin/students/new", NAV_BY_ROLE.admin)).toBe("/admin/students");
    expect(resolveActiveNavHref("/admin/teacher-assignments", NAV_BY_ROLE.admin)).toBe(
      "/admin/teachers"
    );
  });
});
