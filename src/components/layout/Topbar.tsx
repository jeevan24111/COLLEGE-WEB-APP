import { useEffect, useState } from "react";
import { CloudUpload, LogOut, Menu, Sparkles, WifiOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { RoleBadge } from "@/components/common/RoleBadge";
import { ThemeToggle } from "@/components/common/ThemeToggle";
import { NotificationBell } from "@/components/notifications/NotificationBell";
import { useSeasonalTheme } from "@/hooks/useSeasonalTheme";
import {
  OFFLINE_QUEUE_EVENT,
  getOfflineAttendanceQueue,
} from "@/lib/utils/offlineAttendanceQueue";
import { cn } from "@/lib/utils/cn";
import type { CollegeSettings, UserProfile } from "@/types/domain";

interface TopbarProps {
  user: UserProfile;
  collegeSettings: CollegeSettings;
  onOpenMobileNav: () => void;
  onLogout: () => void;
}

export function Topbar({ user, collegeSettings, onOpenMobileNav, onLogout }: TopbarProps) {
  const {
    theme,
    upcomingEvent,
    daysUntilEvent,
    festivalEffectsEnabled,
    toggleFestivalEffects,
  } = useSeasonalTheme();

  const [isOnline, setIsOnline] = useState(
    typeof navigator !== "undefined" ? navigator.onLine : true
  );
  const [pendingSyncCount, setPendingSyncCount] = useState(() =>
    getOfflineAttendanceQueue(user.uid).length
  );

  useEffect(() => {
    const updateNetwork = () => setIsOnline(navigator.onLine);
    const updateQueue = () => setPendingSyncCount(getOfflineAttendanceQueue(user.uid).length);
    window.addEventListener("online", updateNetwork);
    window.addEventListener("offline", updateNetwork);
    window.addEventListener(OFFLINE_QUEUE_EVENT, updateQueue);
    return () => {
      window.removeEventListener("online", updateNetwork);
      window.removeEventListener("offline", updateNetwork);
      window.removeEventListener(OFFLINE_QUEUE_EVENT, updateQueue);
    };
  }, [user.uid]);

  const initials = user.displayName
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-border/80 bg-card/85 px-4 backdrop-blur-md sm:px-6 no-print">
      <div className="flex items-center gap-3 min-w-0">
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="lg:hidden"
          aria-label="Open navigation menu"
          onClick={onOpenMobileNav}
        >
          <Menu className="h-5 w-5" />
        </Button>
        <div className="hidden sm:block min-w-0">
          <p className="truncate text-sm font-semibold tracking-tight text-foreground">
            {collegeSettings.collegeName}
          </p>
          <p className="truncate text-xs text-muted-foreground">
            {collegeSettings.city}, {collegeSettings.state}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2">
        {!isOnline ? (
          <span className="inline-flex items-center gap-1 rounded-full border border-destructive/40 bg-destructive/10 px-2.5 py-1 text-[11px] font-medium text-destructive">
            <WifiOff className="h-3 w-3" />
            Offline
          </span>
        ) : null}
        {pendingSyncCount > 0 ? (
          <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/40 bg-amber-500/10 px-2.5 py-1 text-[11px] font-medium text-amber-700 dark:text-amber-300">
            <CloudUpload className="h-3 w-3" />
            {pendingSyncCount} Pending Sync
          </span>
        ) : null}
        <span
          title={
            upcomingEvent
              ? `${theme.seasonTitle} · Next event: ${upcomingEvent.title}`
              : theme.seasonTitle
          }
          className={cn(
            "hidden xl:inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium max-w-[260px] truncate",
            theme.pillClass
          )}
        >
          <span>{theme.motif}</span>
          <span className="truncate">
            {theme.shortLabel}
            {upcomingEvent && daysUntilEvent !== null
              ? ` · ${upcomingEvent.title.split("—")[0]?.trim() ?? upcomingEvent.title}`
              : ""}
          </span>
        </span>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          onClick={toggleFestivalEffects}
          aria-label={festivalEffectsEnabled ? "Pause seasonal animations" : "Enable seasonal animations"}
          title={festivalEffectsEnabled ? "Pause seasonal animations" : "Enable seasonal animations"}
        >
          <Sparkles
            className={cn(
              "h-4 w-4 transition-colors",
              festivalEffectsEnabled ? "text-primary" : "text-muted-foreground opacity-50"
            )}
          />
        </Button>
        <ThemeToggle />
        <NotificationBell />
        <div className="hidden md:flex items-center gap-2.5 border-l border-border/80 pl-3">
          <div
            aria-hidden="true"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/12 text-xs font-semibold text-primary ring-1 ring-primary/20 dark:bg-primary/20 dark:text-sky-300"
          >
            {initials || "U"}
          </div>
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
          onClick={onLogout}
          aria-label="Log out"
          className="ml-1"
        >
          <LogOut className="h-4 w-4" />
          <span className="hidden sm:inline">Logout</span>
        </Button>
      </div>
    </header>
  );
}
