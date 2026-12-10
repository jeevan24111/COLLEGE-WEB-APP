import { Link, useLocation } from "react-router-dom";
import { PanelLeftClose, PanelLeftOpen, X } from "lucide-react";
import { cn } from "@/lib/utils/cn";
import { Button } from "@/components/ui/button";
import { NAV_BY_ROLE, resolveActiveNavHref } from "@/components/layout/navigation";
import type { CollegeSettings, UserRole } from "@/types/domain";

interface SidebarProps {
  role: UserRole;
  collegeSettings: CollegeSettings;
  collapsed: boolean;
  mobileOpen: boolean;
  onToggleCollapse: () => void;
  onCloseMobile: () => void;
}

const ROLE_PORTAL_SUBTITLE: Record<UserRole, string> = {
  student: "Student Portal",
  teacher: "Faculty Console",
  admin: "Admin Console",
};

export function Sidebar({
  role,
  collegeSettings,
  collapsed,
  mobileOpen,
  onToggleCollapse,
  onCloseMobile,
}: SidebarProps) {
  const { pathname } = useLocation();
  const navItems = NAV_BY_ROLE[role];
  const activeHref = resolveActiveNavHref(pathname, navItems);

  const renderLinks = (isCollapsed: boolean, onNavigate?: () => void) => {
    let lastGroup: string | undefined;

    return (
      <nav aria-label="Portal navigation" className="flex-1 space-y-0.5 overflow-y-auto px-2.5 py-3">
        {navItems.map((item, idx) => {
          const Icon = item.icon;
          const active = item.href === activeHref;
          const showGroupHeader = Boolean(item.group && item.group !== lastGroup);
          lastGroup = item.group;

          return (
            <div key={item.href}>
              {showGroupHeader ? (
                isCollapsed ? (
                  idx > 0 ? <div className="my-2 mx-2 h-px bg-border/70" aria-hidden="true" /> : null
                ) : (
                  <p
                    className={cn(
                      "px-3 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground/65 select-none",
                      idx === 0 ? "pt-0.5 pb-1.5" : "pt-3.5 pb-1.5"
                    )}
                  >
                    {item.group}
                  </p>
                )
              ) : null}

              <Link
                to={item.href}
                onClick={onNavigate}
                title={isCollapsed ? item.label : undefined}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "group relative flex items-center gap-3 rounded-lg border px-3 py-2 text-[13.5px] font-medium transition-all duration-150 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring/60 focus-visible:ring-offset-0",
                  active
                    ? "border-primary/25 bg-primary/10 text-primary font-semibold shadow-sm dark:border-primary/30 dark:bg-primary/15 dark:text-sky-300"
                    : "border-transparent text-muted-foreground hover:bg-muted/75 hover:text-foreground",
                  isCollapsed && "justify-center px-2"
                )}
              >
                {active && !isCollapsed ? (
                  <span
                    aria-hidden="true"
                    className="absolute left-1 top-1/2 h-4 w-1 -translate-y-1/2 rounded-full bg-primary dark:bg-sky-400"
                  />
                ) : null}
                <Icon
                  className={cn(
                    "h-4 w-4 shrink-0 transition-transform duration-150",
                    active
                      ? "text-primary dark:text-sky-300"
                      : "text-muted-foreground/80 group-hover:text-foreground"
                  )}
                  aria-hidden="true"
                />
                {!isCollapsed && <span className="truncate">{item.label}</span>}
              </Link>
            </div>
          );
        })}
      </nav>
    );
  };

  return (
    <>
      <aside
        className={cn(
          "hidden border-r border-border/80 bg-card/95 backdrop-blur-sm lg:flex lg:flex-col no-print transition-all duration-200",
          collapsed ? "lg:w-16" : "lg:w-64"
        )}
      >
        <div className="flex h-16 items-center justify-between border-b border-border/80 px-3">
          {!collapsed ? (
            <Link
              to={`/${role}/dashboard`}
              className="flex items-center gap-2.5 overflow-hidden rounded-lg px-1 py-1 transition-colors hover:bg-muted/50 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring/60 focus-visible:ring-offset-0"
            >
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-primary to-blue-700 text-white shadow-sm font-bold text-xs tracking-wide">
                GEC
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm font-bold leading-tight text-foreground">
                  {collegeSettings.shortName}
                </p>
                <p className="truncate text-[11px] font-medium text-muted-foreground">
                  {ROLE_PORTAL_SUBTITLE[role]}
                </p>
              </div>
            </Link>
          ) : (
            <Link
              to={`/${role}/dashboard`}
              title={collegeSettings.shortName}
              className="mx-auto flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br from-primary to-blue-700 text-white shadow-sm font-bold text-xs"
            >
              GEC
            </Link>
          )}
        </div>

        {renderLinks(collapsed)}

        <div className="border-t border-border/80 p-2.5">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={onToggleCollapse}
            className="w-full justify-center text-muted-foreground hover:text-foreground"
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            {collapsed ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
            {!collapsed && <span className="ml-2">Collapse Sidebar</span>}
          </Button>
        </div>
      </aside>

      {mobileOpen ? (
        <div className="fixed inset-0 z-50 flex lg:hidden no-print">
          <div className="fixed inset-0 bg-black/60 backdrop-blur-[2px]" onClick={onCloseMobile} aria-hidden="true" />
          <aside className="relative z-10 flex w-72 max-w-[85vw] flex-col border-r border-border bg-card shadow-elevated">
            <div className="flex h-16 items-center justify-between border-b border-border/80 px-4">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br from-primary to-blue-700 text-white shadow-sm font-bold text-xs">
                  GEC
                </div>
                <div>
                  <p className="text-sm font-bold leading-tight">{collegeSettings.shortName}</p>
                  <p className="text-[11px] text-muted-foreground">{ROLE_PORTAL_SUBTITLE[role]}</p>
                </div>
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
