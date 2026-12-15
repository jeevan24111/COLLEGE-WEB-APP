import React, { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { Info } from "lucide-react";
import { toast } from "sonner";
import { useUiStore } from "@/stores/uiStore";
import { useAuth } from "@/features/auth/AuthContext";
import { useSeasonalTheme } from "@/hooks/useSeasonalTheme";
import { Sidebar } from "@/components/layout/Sidebar";
import { Topbar } from "@/components/layout/Topbar";
import { syncOfflineAttendanceQueue } from "@/lib/utils/offlineAttendanceQueue";
import { cn } from "@/lib/utils/cn";

export function AppShell({ children }: { children: React.ReactNode }) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user, collegeSettings, isDemoMode, signOut } = useAuth();
  const { theme } = useSeasonalTheme();
  const { sidebarCollapsed, mobileNavOpen, toggleSidebar, setMobileNavOpen } = useUiStore();

  useEffect(() => {
    if (!user || (user.role !== "teacher" && user.role !== "admin")) return;

    const runSync = async () => {
      if (typeof navigator !== "undefined" && !navigator.onLine) return;
      const res = await syncOfflineAttendanceQueue(user);
      if (res.syncedCount > 0) {
        await queryClient.invalidateQueries({ queryKey: ["attendanceSummaries"] });
        await queryClient.invalidateQueries({ queryKey: ["classSessions"] });
        await queryClient.invalidateQueries({ queryKey: ["attendanceRecords"] });
        toast.success(`Auto-synced ${res.syncedCount} offline attendance session(s) to database.`);
      }
    };

    void runSync();
    window.addEventListener("online", runSync);
    return () => window.removeEventListener("online", runSync);
  }, [user, queryClient]);

  if (!user) return null;

  const handleLogout = async () => {
    await signOut();
    navigate("/login", { replace: true });
  };

  return (
    <div className="flex min-h-screen bg-background text-foreground">
      <Sidebar
        role={user.role}
        collegeSettings={collegeSettings}
        collapsed={sidebarCollapsed}
        mobileOpen={mobileNavOpen}
        onToggleCollapse={toggleSidebar}
        onCloseMobile={() => setMobileNavOpen(false)}
      />

      <div className="relative flex min-w-0 flex-1 flex-col bg-[radial-gradient(ellipse_at_top_right,_hsl(var(--primary)/0.055),_transparent_55%)]">
        <div
          aria-hidden="true"
          className={cn(
            "h-0.5 w-full bg-gradient-to-r transition-all duration-700 no-print",
            theme.topRibbonClass
          )}
        />
        {isDemoMode ? (
          <div className="flex items-center justify-center gap-2 border-b bg-amber-50 px-4 py-1.5 text-xs font-medium text-amber-900 dark:bg-amber-950/50 dark:text-amber-200 no-print">
            <Info className="h-3.5 w-3.5 shrink-0" />
            <span>
              Local Preview Mode active (Supabase credentials not configured in <code>.env.local</code>). Changes persist in browser storage.
            </span>
          </div>
        ) : null}

        <Topbar
          user={user}
          collegeSettings={collegeSettings}
          onOpenMobileNav={() => setMobileNavOpen(true)}
          onLogout={handleLogout}
        />

        <main className="relative z-20 flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
