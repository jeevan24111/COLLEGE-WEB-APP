"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { PanelLeftClose, PanelLeftOpen, X } from "lucide-react";
import { cn } from "@/lib/utils/cn";
import { Button } from "@/components/ui/button";
import { NAV_BY_ROLE } from "@/components/layout/navigation";
import type { CollegeSettings, UserRole } from "@/types/domain";

interface SidebarProps {
  role: UserRole;
  collegeSettings: CollegeSettings;
  collapsed: boolean;
  mobileOpen: boolean;
  onToggleCollapse: () => void;
  onCloseMobile: () => void;
}

export function Sidebar({
  role,
  collegeSettings,
  collapsed,
  mobileOpen,
  onToggleCollapse,
  onCloseMobile,
}: SidebarProps) {
  const pathname = usePathname();
  const navItems = NAV_BY_ROLE[role];

  const renderLinks = (isCollapsed: boolean, onNavigate?: () => void) => (
    <nav aria-label="Portal navigation" className="flex-1 space-y-1 overflow-y-auto px-2.5 py-3">
      {navItems.map((item) => {
        const Icon = item.icon;
        const active =
          pathname === item.href ||
          (item.href !== `/${role}/dashboard` && pathname.startsWith(item.href + "/"));
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            title={isCollapsed ? item.label : undefined}
            className={cn(
              "flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors",
              active
                ? "bg-primary text-primary-foreground shadow-sm"
                : "text-muted-foreground hover:bg-accent hover:text-accent-foreground",
              isCollapsed && "justify-center px-2"
            )}
          >
            <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
            {!isCollapsed && <span className="truncate">{item.label}</span>}
          </Link>
        );
      })}
    </nav>
  );

  return (
    <>
      <aside
        className={cn(
          "hidden border-r bg-card lg:flex lg:flex-col no-print transition-all duration-200",
          collapsed ? "lg:w-16" : "lg:w-64"
        )}
      >
        <div className="flex h-16 items-center justify-between border-b px-3">
          {!collapsed ? (
            <Link href={`/${role}/dashboard`} className="flex items-center gap-2.5 overflow-hidden">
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

        {renderLinks(collapsed)}

        <div className="border-t p-2.5">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={onToggleCollapse}
            className="w-full justify-center"
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            {collapsed ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
            {!collapsed && <span className="ml-2">Collapse</span>}
          </Button>
        </div>
      </aside>

      {mobileOpen ? (
        <div className="fixed inset-0 z-50 flex lg:hidden no-print">
          <div className="fixed inset-0 bg-black/50" onClick={onCloseMobile} aria-hidden="true" />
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
                onClick={onCloseMobile}
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
            {renderLinks(false, onCloseMobile)}
          </aside>
        </div>
      ) : null}
    </>
  );
}
