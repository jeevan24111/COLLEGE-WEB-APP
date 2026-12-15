import {
  Award,
  BarChart3,
  Bell,
  BookOpen,
  Building2,
  CalendarCheck,
  CalendarDays,
  ClipboardCheck,
  ClipboardList,
  CreditCard,
  FileSpreadsheet,
  GraduationCap,
  LayoutDashboard,
  Megaphone,
  PartyPopper,
  Settings,
  ShieldCheck,
  User,
  Users,
} from "lucide-react";
import type { UserRole } from "@/types/domain";

export interface NavItem {
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  group?: string;
}

const ROUTE_ALIASES: Record<string, string> = {
  "/admin/teacher-assignments": "/admin/teachers",
  "/admin/academic-years": "/admin/courses",
  "/admin/semesters": "/admin/sections",
};

function normalizePath(path: string): string {
  if (path.length > 1 && path.endsWith("/")) {
    return path.slice(0, -1);
  }
  return path;
}

/**
 * Resolves at most one active sidebar link for the current pathname using longest-prefix matching
 * so nested routes (e.g. /teacher/attendance/mark) never highlight parent items (/teacher/attendance).
 */
export function resolveActiveNavHref(pathname: string, navItems: NavItem[]): string | null {
  const normalized = normalizePath(pathname);
  const aliased = ROUTE_ALIASES[normalized] ?? normalized;

  const matches = navItems.filter(
    (item) => aliased === item.href || aliased.startsWith(`${item.href}/`)
  );

  if (matches.length === 0) return null;

  matches.sort((a, b) => {
    if (a.href === aliased && b.href !== aliased) return -1;
    if (b.href === aliased && a.href !== aliased) return 1;
    return b.href.length - a.href.length;
  });

  return matches[0]?.href ?? null;
}

export const NAV_BY_ROLE: Record<UserRole, NavItem[]> = {
  student: [
    { label: "Dashboard", href: "/student/dashboard", icon: LayoutDashboard, group: "Overview" },
    { label: "Attendance", href: "/student/attendance", icon: CalendarCheck, group: "Academics" },
    { label: "Timetable", href: "/student/timetable", icon: CalendarDays, group: "Academics" },
    { label: "Examinations", href: "/student/examinations", icon: FileSpreadsheet, group: "Academics" },
    { label: "Results", href: "/student/results", icon: Award, group: "Academics" },
    { label: "Assignments", href: "/student/assignments", icon: ClipboardList, group: "Coursework" },
    { label: "Notices & Events", href: "/student/notices", icon: Megaphone, group: "Campus & Fees" },
    { label: "Fees", href: "/student/fees", icon: CreditCard, group: "Campus & Fees" },
    { label: "Notifications", href: "/student/notifications", icon: Bell, group: "Campus & Fees" },
    { label: "Profile", href: "/student/profile", icon: User, group: "Account" },
    { label: "Settings", href: "/student/settings", icon: Settings, group: "Account" },
  ],
  teacher: [
    { label: "Dashboard", href: "/teacher/dashboard", icon: LayoutDashboard, group: "Overview" },
    { label: "Assigned Subjects", href: "/teacher/subjects", icon: BookOpen, group: "Teaching" },
    { label: "My Classes", href: "/teacher/classes", icon: GraduationCap, group: "Teaching" },
    { label: "Timetable", href: "/teacher/timetable", icon: CalendarDays, group: "Teaching" },
    { label: "Mark Attendance", href: "/teacher/attendance/mark", icon: ClipboardCheck, group: "Attendance" },
    { label: "Attendance History", href: "/teacher/attendance", icon: CalendarCheck, group: "Attendance" },
    { label: "Attendance Reports", href: "/teacher/attendance/reports", icon: BarChart3, group: "Attendance" },
    { label: "Assignments", href: "/teacher/assignments", icon: ClipboardList, group: "Coursework" },
    { label: "Internal Marks & Grades", href: "/teacher/results", icon: Award, group: "Coursework" },
    { label: "Class Notices", href: "/teacher/notices", icon: Megaphone, group: "Coursework" },
    { label: "Profile", href: "/teacher/profile", icon: User, group: "Account" },
    { label: "Settings", href: "/teacher/settings", icon: Settings, group: "Account" },
  ],
  admin: [
    { label: "Dashboard", href: "/admin/dashboard", icon: LayoutDashboard, group: "Overview" },
    { label: "Users & Provisioning", href: "/admin/users", icon: Users, group: "People & Access" },
    { label: "Students", href: "/admin/students", icon: GraduationCap, group: "People & Access" },
    { label: "Teachers", href: "/admin/teachers", icon: User, group: "People & Access" },
    { label: "Departments", href: "/admin/departments", icon: Building2, group: "Academic Setup" },
    { label: "Courses & Years", href: "/admin/courses", icon: BookOpen, group: "Academic Setup" },
    { label: "Semesters & Sections", href: "/admin/sections", icon: CalendarDays, group: "Academic Setup" },
    { label: "Subjects & Mapping", href: "/admin/subjects", icon: ClipboardList, group: "Academic Setup" },
    { label: "Timetable", href: "/admin/timetable", icon: CalendarDays, group: "Operations" },
    { label: "Attendance", href: "/admin/attendance", icon: CalendarCheck, group: "Operations" },
    { label: "Examinations", href: "/admin/examinations", icon: FileSpreadsheet, group: "Operations" },
    { label: "Results", href: "/admin/results", icon: Award, group: "Operations" },
    { label: "Assignments", href: "/admin/assignments", icon: ClipboardCheck, group: "Operations" },
    { label: "Notices", href: "/admin/notices", icon: Megaphone, group: "Finance & Campus" },
    { label: "Fees", href: "/admin/fees", icon: CreditCard, group: "Finance & Campus" },
    { label: "Events", href: "/admin/events", icon: PartyPopper, group: "Finance & Campus" },
    { label: "Reports", href: "/admin/reports", icon: BarChart3, group: "Governance" },
    { label: "Audit Logs", href: "/admin/audit-logs", icon: ShieldCheck, group: "Governance" },
    { label: "College Settings", href: "/admin/settings", icon: Settings, group: "Governance" },
  ],
};
