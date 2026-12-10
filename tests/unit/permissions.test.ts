import { describe, it, expect } from "vitest";
import { canAccessRoutePrefix, hasPermission } from "@/constants/permissions";

describe("role-based permission model", () => {
  it("blocks students from modifying attendance, results, fees, or admin resources", () => {
    expect(hasPermission("student", "attendance", "read")).toBe(true);
    expect(hasPermission("student", "attendance", "create")).toBe(false);
    expect(hasPermission("student", "fees", "update")).toBe(false);
    expect(hasPermission("student", "users", "create")).toBe(false);
    expect(canAccessRoutePrefix("student", "/admin/dashboard")).toBe(false);
    expect(canAccessRoutePrefix("student", "/teacher/dashboard")).toBe(false);
  });

  it("allows teachers to mark attendance and manage assignments but not fees or settings", () => {
    expect(hasPermission("teacher", "attendance", "create")).toBe(true);
    expect(hasPermission("teacher", "assignments", "create")).toBe(true);
    expect(hasPermission("teacher", "fees", "read")).toBe(false);
    expect(hasPermission("teacher", "collegeSettings", "update")).toBe(false);
    expect(canAccessRoutePrefix("teacher", "/admin/users")).toBe(false);
  });

  it("grants administrators institutional management permissions", () => {
    expect(hasPermission("admin", "users", "create")).toBe(true);
    expect(hasPermission("admin", "fees", "update")).toBe(true);
    expect(hasPermission("admin", "collegeSettings", "update")).toBe(true);
    expect(canAccessRoutePrefix("admin", "/admin/dashboard")).toBe(true);
  });
});

