"use client";

import { LogOut, Menu } from "lucide-react";
import { Button } from "@/components/ui/button";
import { RoleBadge } from "@/components/common/RoleBadge";
import { ThemeToggle } from "@/components/common/ThemeToggle";
import { NotificationBell } from "@/components/notifications/NotificationBell";
import type { CollegeSettings, UserProfile } from "@/types/domain";

interface TopbarProps {
  user: UserProfile;
  collegeSettings: CollegeSettings;
  onOpenMobileNav: () => void;
  onLogout: () => void;
}

export function Topbar({ user, collegeSettings, onOpenMobileNav, onLogout }: TopbarProps) {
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
