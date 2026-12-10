import { LogOut, Menu, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { RoleBadge } from "@/components/common/RoleBadge";
import { ThemeToggle } from "@/components/common/ThemeToggle";
import { NotificationBell } from "@/components/notifications/NotificationBell";
import { useSeasonalTheme } from "@/hooks/useSeasonalTheme";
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

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b bg-card/95 px-4 backdrop-blur sm:px-6 no-print">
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
          <p className="truncate text-sm font-semibold text-foreground">
            {collegeSettings.collegeName}
          </p>
          <p className="truncate text-xs text-muted-foreground">
            {collegeSettings.city}, {collegeSettings.state}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2">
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
          onClick={onLogout}
          aria-label="Log out"
        >
          <LogOut className="h-4 w-4" />
          <span className="hidden sm:inline">Logout</span>
        </Button>
      </div>
    </header>
  );
}
