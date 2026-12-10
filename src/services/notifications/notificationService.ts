import { getDemoState, updateDemoState } from "@/lib/demo/demoStore";
import { getSupabaseClient } from "@/lib/supabase/client";
import { isUsingDemoAdapter, mapRowToDomain, nowIso } from "@/services/shared/helpers";
import type { NotificationItem } from "@/types/domain";

export async function getNotifications(recipientUid: string): Promise<NotificationItem[]> {
  if (isUsingDemoAdapter()) {
    return getDemoState()
      .notifications.filter((n) => n.recipientUid === recipientUid)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }
  const supabase = getSupabaseClient()!;
  const { data, error } = await supabase
    .from("notifications")
    .select("*")
    .eq("recipient_uid", recipientUid)
    .order("created_at", { ascending: false })
    .limit(50);
  if (error) throw new Error(error.message);
  return (data ?? []).map((row) => mapRowToDomain<NotificationItem>(row as Record<string, unknown>));
}

export async function markNotificationRead(notificationId: string, isRead = true): Promise<void> {
  if (isUsingDemoAdapter()) {
    updateDemoState((s) => {
      s.notifications = s.notifications.map((n) =>
        n.notificationId === notificationId
          ? { ...n, isRead, readAt: isRead ? nowIso() : null }
          : n
      );
      return s;
    });
    return;
  }
  const supabase = getSupabaseClient()!;
  const { error } = await supabase
    .from("notifications")
    .update({
      is_read: isRead,
      read_at: isRead ? nowIso() : null,
    })
    .eq("notification_id", notificationId);
  if (error) throw new Error(error.message);
}

export async function markAllNotificationsRead(recipientUid: string): Promise<void> {
  if (isUsingDemoAdapter()) {
    updateDemoState((s) => {
      const now = nowIso();
      s.notifications = s.notifications.map((n) =>
        n.recipientUid === recipientUid ? { ...n, isRead: true, readAt: n.readAt ?? now } : n
      );
      return s;
    });
    return;
  }
  const supabase = getSupabaseClient()!;
  const { error } = await supabase
    .from("notifications")
    .update({ is_read: true, read_at: nowIso() })
    .eq("recipient_uid", recipientUid)
    .eq("is_read", false);
  if (error) throw new Error(error.message);
}
