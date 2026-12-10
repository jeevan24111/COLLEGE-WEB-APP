import { collection, doc, getDocs, limit, orderBy, query, serverTimestamp, updateDoc, where } from "firebase/firestore";
import { getDemoState, updateDemoState } from "@/lib/demo/demoStore";
import { getFirebaseServices } from "@/lib/firebase/client";
import { isUsingDemoAdapter, nowIso } from "@/services/shared/helpers";
import type { NotificationItem } from "@/types/domain";

export async function getNotifications(recipientUid: string): Promise<NotificationItem[]> {
  if (isUsingDemoAdapter()) {
    return getDemoState()
      .notifications.filter((n) => n.recipientUid === recipientUid)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }
  const services = getFirebaseServices()!;
  const snap = await getDocs(
    query(
      collection(services.db, "notifications"),
      where("recipientUid", "==", recipientUid),
      orderBy("createdAt", "desc"),
      limit(50)
    )
  );
  return snap.docs.map((d) => d.data() as NotificationItem);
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
  const services = getFirebaseServices()!;
  await updateDoc(doc(services.db, "notifications", notificationId), {
    isRead,
    readAt: isRead ? serverTimestamp() : null,
  });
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
  const list = await getNotifications(recipientUid);
  await Promise.all(
    list.filter((n) => !n.isRead).map((n) => markNotificationRead(n.notificationId, true))
  );
}
