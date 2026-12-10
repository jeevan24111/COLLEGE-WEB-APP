"use client";

import Link from "next/link";
import { Bell, CheckCheck, ExternalLink } from "lucide-react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { EmptyState } from "@/components/common/EmptyState";
import {
  getNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from "@/services/collegeService";
import { useAuth } from "@/features/auth/AuthContext";
import { formatDistanceToNow } from "date-fns";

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
    <Button asChild variant="ghost" size="icon" className="relative no-print" aria-label={`Notifications (${unreadCount} unread)`}>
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

export function NotificationList() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const { data: notifications = [], isLoading } = useQuery({
    queryKey: ["notifications", user?.uid],
    queryFn: () => getNotifications(user!.uid),
    enabled: Boolean(user?.uid),
  });

  if (isLoading) {
    return <p className="text-sm text-muted-foreground">Loading notifications…</p>;
  }

  if (notifications.length === 0) {
    return (
      <EmptyState
        title="You are all caught up"
        description="No notifications have been delivered to your account yet."
        icon={Bell}
      />
    );
  }

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  const handleMarkRead = async (id: string, isRead: boolean) => {
    await markNotificationRead(id, isRead);
    await queryClient.invalidateQueries({ queryKey: ["notifications", user?.uid] });
  };

  const handleMarkAll = async () => {
    if (!user) return;
    await markAllNotificationsRead(user.uid);
    await queryClient.invalidateQueries({ queryKey: ["notifications", user.uid] });
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">
          {unreadCount} unread notification{unreadCount === 1 ? "" : "s"}
        </p>
        {unreadCount > 0 ? (
          <Button type="button" variant="outline" size="sm" onClick={handleMarkAll}>
            <CheckCheck className="h-4 w-4" />
            Mark all as read
          </Button>
        ) : null}
      </div>

      <div className="space-y-2.5">
        {notifications.map((item) => (
          <Card
            key={item.notificationId}
            className={item.isRead ? "opacity-80" : "border-primary/40 bg-accent/25"}
          >
            <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant={item.isRead ? "secondary" : "default"}>{item.type}</Badge>
                  <span className="font-semibold text-sm">{item.title}</span>
                  {!item.isRead ? (
                    <span className="h-2 w-2 rounded-full bg-primary" aria-label="Unread" />
                  ) : null}
                </div>
                <p className="text-sm text-muted-foreground">{item.message}</p>
                <p className="text-xs text-muted-foreground">
                  {formatDistanceToNow(new Date(item.createdAt), { addSuffix: true })}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => handleMarkRead(item.notificationId, !item.isRead)}
                >
                  {item.isRead ? "Mark unread" : "Mark read"}
                </Button>
                {item.targetRoute ? (
                  <Button asChild variant="outline" size="sm">
                    <Link href={item.targetRoute} onClick={() => !item.isRead && handleMarkRead(item.notificationId, true)}>
                      Open
                      <ExternalLink className="h-3.5 w-3.5" />
                    </Link>
                  </Button>
                ) : null}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}

