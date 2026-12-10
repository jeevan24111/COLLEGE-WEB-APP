"use client";

import Link from "next/link";
import { Bell } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { getNotifications } from "@/services/collegeService";
import { useAuth } from "@/features/auth/AuthContext";

export function NotificationBell() {
  const { user } = useAuth();
  const { data: notifications = [] } = useQuery({
    queryKey: ["notifications", user?.uid],
    queryFn: () => getNotifications(user!.uid),
    enabled: Boolean(user?.uid),
  });

  const unreadCount = notifications.filter((n) => !n.isRead).length;
  const href =
    user?.role === "student"
      ? "/student/notifications"
      : user?.role === "teacher"
      ? "/teacher/notices"
      : "/admin/notices";

  return (
    <Button
      asChild
      variant="ghost"
      size="icon"
      className="relative no-print"
      aria-label={`Notifications (${unreadCount} unread)`}
    >
      <Link href={href}>
        <Bell className="h-4 w-4" />
        {unreadCount > 0 ? (
          <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-destructive px-1 text-[10px] font-bold text-destructive-foreground">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        ) : null}
      </Link>
    </Button>
  );
}

export { NotificationList } from "@/components/notifications/NotificationList";
