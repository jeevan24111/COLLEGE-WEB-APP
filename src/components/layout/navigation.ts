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
}

export const NAV_BY_ROLE: Record<UserRole, NavItem[]> = {
  student: [
    { label: "Dashboard", href: "/student/dashboard", icon: LayoutDashboard },
    { label: "Attendance", href: "/student/attendance", icon: CalendarCheck },
    { label: "Timetable", href: "/student/timetable", icon: CalendarDays },
    { label: "Examinations", href: "/student/examinations", icon: FileSpreadsheet },
    { label: "Results", href: "/student/results", icon: Award },
    { label: "Notices & Events", href: "/student/notices", icon: Megaphone },
    { label: "Assignments", href: "/student/assignments", icon: ClipboardList },
    { label: "Fees", href: "/student/fees", icon: CreditCard },
    { label: "Notifications", href: "/student/notifications", icon: Bell },
    { label: "Profile", href: "/student/profile", icon: User },
    { label: "Settings", href: "/student/settings", icon: Settings },
  ],
  teacher: [
    { label: "Dashboard", href: "/teacher/dashboard", icon: LayoutDashboard },
    { label: "Assigned Subjects", href: "/teacher/subjects", icon: BookOpen },
    { label: "My Classes", href: "/teacher/classes", icon: GraduationCap },
    { label: "Mark Attendance", href: "/teacher/attendance/mark", icon: ClipboardCheck },
    { label: "Attendance History", href: "/teacher/attendance", icon: CalendarCheck },
    { label: "Attendance Reports", href: "/teacher/attendance/reports", icon: BarChart3 },
    { label: "Assignments", href: "/teacher/assignments", icon: ClipboardList },
    { label: "Class Notices", href: "/teacher/notices", icon: Megaphone },
    { label: "Timetable", href: "/teacher/timetable", icon: CalendarDays },
    { label: "Profile", href: "/teacher/profile", icon: User },
    { label: "Settings", href: "/teacher/settings", icon: Settings },
  ],
  admin: [
    { label: "Dashboard", href: "/admin/dashboard", icon: LayoutDashboard },
    { label: "Users & Provisioning", href: "/admin/users", icon: Users },
    { label: "Students", href: "/admin/students", icon: GraduationCap },
    { label: "Teachers", href: "/admin/teachers", icon: User },
    { label: "Departments", href: "/admin/departments", icon: Building2 },
    { label: "Courses & Years", href: "/admin/courses", icon: BookOpen },
    { label: "Semesters & Sections", href: "/admin/sections", icon: CalendarDays },
    { label: "Subjects & Mapping", href: "/admin/subjects", icon: ClipboardList },
    { label: "Timetable", href: "/admin/timetable", icon: CalendarDays },
    { label: "Attendance", href: "/admin/attendance", icon: CalendarCheck },
    { label: "Examinations", href: "/admin/examinations", icon: FileSpreadsheet },
    { label: "Results", href: "/admin/results", icon: Award },
    { label: "Notices", href: "/admin/notices", icon: Megaphone },
    { label: "Assignments", href: "/admin/assignments", icon: ClipboardCheck },
    { label: "Fees", href: "/admin/fees", icon: CreditCard },
    { label: "Events", href: "/admin/events", icon: PartyPopper },
    { label: "Reports", href: "/admin/reports", icon: BarChart3 },
    { label: "Audit Logs", href: "/admin/audit-logs", icon: ShieldCheck },
    { label: "College Settings", href: "/admin/settings", icon: Settings },
  ],
};
