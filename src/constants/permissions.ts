import type { UserRole } from "@/types/domain";

export type PermissionAction = "read" | "create" | "update" | "delete";

export type ResourceName =
  | "users"
  | "students"
  | "teachers"
  | "academics"
  | "timetables"
  | "attendance"
  | "examinations"
  | "results"
  | "notices"
  | "assignments"
  | "submissions"
  | "fees"
  | "events"
  | "notifications"
  | "auditLogs"
  | "collegeSettings";

export const PERMISSION_MATRIX: Record<
  UserRole,
  Record<ResourceName, PermissionAction[]>
> = {
  student: {
    users: ["read", "update"], // own profile permitted fields only
    students: ["read"],        // own student record only
    teachers: ["read"],
    academics: ["read"],
    timetables: ["read"],
    attendance: ["read"],      // own attendance only
    examinations: ["read"],
    results: ["read"],         // own published results only
    notices: ["read"],
    assignments: ["read"],
    submissions: ["read", "create", "update"], // own submissions only
    fees: ["read"],            // own fees only
    events: ["read"],
    notifications: ["read", "update"], // own read status
    auditLogs: [],
    collegeSettings: ["read"],
  },
  teacher: {
    users: ["read", "update"],
    students: ["read"],        // assigned sections only
    teachers: ["read"],
    academics: ["read"],
    timetables: ["read"],
    attendance: ["read", "create", "update"], // assigned subjects/sections only
    examinations: ["read"],
    results: ["read"],
    notices: ["read", "create", "update"], // section/subject scope only
    assignments: ["read", "create", "update"], // assigned classes only
    submissions: ["read", "update"], // review/grade assigned assignments
    fees: [],
    events: ["read"],
    notifications: ["read", "update"],
    auditLogs: [],
    collegeSettings: ["read"],
  },
  admin: {
    users: ["read", "create", "update"],
    students: ["read", "create", "update", "delete"],
    teachers: ["read", "create", "update", "delete"],
    academics: ["read", "create", "update", "delete"],
    timetables: ["read", "create", "update", "delete"],
    attendance: ["read", "create", "update"],
    examinations: ["read", "create", "update", "delete"],
    results: ["read", "create", "update", "delete"],
    notices: ["read", "create", "update", "delete"],
    assignments: ["read", "create", "update", "delete"],
    submissions: ["read", "update"],
    fees: ["read", "create", "update"],
    events: ["read", "create", "update", "delete"],
    notifications: ["read", "update"],
    auditLogs: ["read"],
    collegeSettings: ["read", "update"],
  },
};

export function hasPermission(
  role: UserRole | null | undefined,
  resource: ResourceName,
  action: PermissionAction
): boolean {
  if (!role) return false;
  return PERMISSION_MATRIX[role]?.[resource]?.includes(action) ?? false;
}

export function getDefaultDashboardRoute(role: UserRole): string {
  switch (role) {
    case "student":
      return "/student/dashboard";
    case "teacher":
      return "/teacher/dashboard";
    case "admin":
      return "/admin/dashboard";
  }
}

export function canAccessRoutePrefix(role: UserRole, pathname: string): boolean {
  if (pathname.startsWith("/student")) return role === "student";
  if (pathname.startsWith("/teacher")) return role === "teacher";
  if (pathname.startsWith("/admin")) return role === "admin";
  return true;
}

