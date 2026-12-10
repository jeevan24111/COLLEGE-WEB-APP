"use client";

import React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  CalendarCheck,
  CalendarDays,
  FileSpreadsheet,
  Award,
  Megaphone,
  ClipboardList,
  CreditCard,
  Bell,
  User,
  Settings,
  Users,
  GraduationCap,
  BookOpen,
  Building2,
  ClipboardCheck,
  ShieldCheck,
  PartyPopper,
  BarChart3,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  LogOut,
  X,
  Info,
} from "lucide-react";
import { cn } from "@/lib/utils/cn";
import { useUiStore } from "@/stores/uiStore";
import { useAuth } from "@/features/auth/AuthContext";
import { Button } from "@/components/ui/button";
import { RoleBadge } from "@/components/common/RoleBadge";
import { ThemeToggle } from "@/components/common/ThemeToggle";
import { NotificationBell } from "@/components/notifications/NotificationBell";
import type { UserRole } from "@/types/domain";

interface NavItem {
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
}

const NAV_BY_ROLE: Record<UserRole, NavItem[]> = {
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

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, collegeSettings, isDemoMode, signOut } = useAuth();
  const { sidebarCollapsed, mobileNavOpen, toggleSidebar, setMobileNavOpen } = useUiStore();

  if (!user) return null;
  const navItems = NAV_BY_ROLE[user.role];

  const handleLogout = async () => {
    await signOut();
    router.replace("/login");
  };

  const renderLinks = (onNavigate?: () => void) => (
    <nav aria-label="Portal navigation" className="flex-1 space-y-1 overflow-y-auto px-2.5 py-3">
      {navItems.map((item) => {
        const Icon = item.icon;
        const active = pathname === item.href || (item.href !== `/${user.role}/dashboard` && pathname.startsWith(item.href + "/"));
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            title={sidebarCollapsed ? item.label : undefined}
            className={cn(
              "flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors",
              active
                ? "bg-primary text-primary-foreground shadow-sm"
                : "text-muted-foreground hover:bg-accent hover:text-accent-foreground",
              sidebarCollapsed && "justify-center px-2"
            )}
          >
            <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
            {!sidebarCollapsed && <span className="truncate">{item.label}</span>}
          </Link>
        );
      })}
    </nav>
  );

  return (
    <div className="flex min-h-screen bg-background text-foreground">
      {/* Desktop Sidebar */}
      <aside
        className={cn(
          "hidden border-r bg-card lg:flex lg:flex-col no-print transition-all duration-200",
          sidebarCollapsed ? "lg:w-16" : "lg:w-64"
        )}
      >
        <div className="flex h-16 items-center justify-between border-b px-3">
          {!sidebarCollapsed ? (
            <Link href={`/${user.role}/dashboard`} className="flex items-center gap-2.5 overflow-hidden">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-primary text-primary-foreground font-bold text-xs">
                GEC
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm font-bold leading-tight">{collegeSettings.shortName}</p>
                <p className="truncate text-[11px] text-muted-foreground">Unified College Portal</p>
              </div>
            </Link>
          ) : (
            <div className="mx-auto flex h-8 w-8 items-center justify-center rounded-md bg-primary text-primary-foreground font-bold text-xs">
              GEC
            </div>
          )}
        </div>

        {renderLinks()}

        <div className="border-t p-2.5">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={toggleSidebar}
            className="w-full justify-center"
            aria-label={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            {sidebarCollapsed ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
            {!sidebarCollapsed && <span className="ml-2">Collapse</span>}
          </Button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileNavOpen ? (
        <div className="fixed inset-0 z-50 flex lg:hidden no-print">
          <div
            className="fixed inset-0 bg-black/50"
            onClick={() => setMobileNavOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 flex w-72 max-w-[85vw] flex-col bg-card shadow-elevated">
            <div className="flex h-16 items-center justify-between border-b px-4">
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 items-center justify-center rounded-md bg-primary text-primary-foreground font-bold text-xs">
                  GEC
                </div>
                <span className="text-sm font-bold">{collegeSettings.shortName}</span>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label="Close menu"
                onClick={() => setMobileNavOpen(false)}
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
            {renderLinks(() => setMobileNavOpen(false))}
          </aside>
        </div>
      ) : null}

      {/* Main Content Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {isDemoMode ? (
          <div className="flex items-center justify-center gap-2 border-b bg-amber-50 px-4 py-1.5 text-xs font-medium text-amber-900 dark:bg-amber-950/50 dark:text-amber-200 no-print">
            <Info className="h-3.5 w-3.5 shrink-0" />
            <span>
              Local Preview Mode active (Firebase Web credentials not configured in <code>.env.local</code>). Changes persist in browser storage.
            </span>
          </div>
        ) : null}

        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b bg-card/95 px-4 backdrop-blur sm:px-6 no-print">
          <div className="flex items-center gap-3 min-w-0">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="lg:hidden"
              aria-label="Open navigation menu"
              onClick={() => setMobileNavOpen(true)}
            >
              <Menu className="h-5 w-5" />
            </Button>
            <div className="hidden sm:block min-w-0">
              <p className="truncate text-sm font-semibold text-foreground">
                {collegeSettings.collegeName}
              </p>
              <p className="truncate text-xs text-muted-foreground">
                {collegeSettings.city}, {collegeSettings.state}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <ThemeToggle />
            <NotificationBell />
            <div className="hidden md:flex items-center gap-2 border-l pl-3">
              <div className="text-right">
                <p className="text-xs font-semibold leading-none">{user.displayName}</p>
                <p className="mt-1 text-[11px] text-muted-foreground leading-none">{user.email}</p>
              </div>
              <RoleBadge role={user.role} />
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleLogout}
              aria-label="Log out"
            >
              <LogOut className="h-4 w-4" />
              <span className="hidden sm:inline">Logout</span>
            </Button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}

