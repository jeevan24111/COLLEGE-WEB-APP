import { getMessaging, getToken, isSupported, onMessage } from "firebase/messaging";
import { doc, serverTimestamp, setDoc } from "firebase/firestore";
import { firebaseConfig, getFirebaseServices } from "./client";

export interface PushSupportStatus {
  supported: boolean;
  permission: NotificationPermission | "unsupported";
  reason?: string;
}

export async function getWebPushSupportStatus(): Promise<PushSupportStatus> {
  if (typeof window === "undefined" || !("Notification" in window) || !("serviceWorker" in navigator)) {
    return {
      supported: false,
      permission: "unsupported",
      reason: "Browser does not support Web Notifications or Service Workers.",
    };
  }

  const fcmSupported = await isSupported().catch(() => false);
  if (!fcmSupported) {
    return {
      supported: false,
      permission: Notification.permission,
      reason: "Firebase Cloud Messaging requires HTTPS (or localhost) and a supported browser.",
    };
  }

  return {
    supported: true,
    permission: Notification.permission,
  };
}

export async function registerWebPushToken(uid: string): Promise<{
  ok: boolean;
  token?: string;
  message: string;
}> {
  const support = await getWebPushSupportStatus();
  if (!support.supported) {
    return { ok: false, message: support.reason ?? "Web push is not supported in this browser." };
  }

  // Never repeatedly prompt users who explicitly declined browser notifications
  if (Notification.permission === "denied") {
    return {
      ok: false,
      message: "Browser notifications are blocked in browser settings. Enable them manually if desired.",
    };
  }

  const services = getFirebaseServices();
  const vapidKey = process.env.NEXT_PUBLIC_FIREBASE_VAPID_KEY;
  if (!services || !vapidKey) {
    return {
      ok: false,
      message: "FCM VAPID key or Firebase configuration is not set. In-app notifications remain active.",
    };
  }

  const permission =
    Notification.permission === "granted"
      ? "granted"
      : await Notification.requestPermission();

  if (permission !== "granted") {
    return { ok: false, message: "Notification permission was not granted." };
  }

  const registration = await navigator.serviceWorker.register("/firebase-messaging-sw.js");
  registration.active?.postMessage({
    type: "INIT_FIREBASE_MESSAGING",
    config: firebaseConfig,
  });

  const messaging = getMessaging(services.app);
  const token = await getToken(messaging, {
    vapidKey,
    serviceWorkerRegistration: registration,
  });

  if (!token) {
    return { ok: false, message: "Could not obtain an FCM browser token." };
  }

  const tokenId = `${uid}_${token.slice(-16)}`;
  await setDoc(
    doc(services.db, "deviceTokens", tokenId),
    {
      tokenId,
      uid,
      token,
      platform: "web",
      userAgent: navigator.userAgent.slice(0, 120),
      isActive: true,
      updatedAt: serverTimestamp(),
    },
    { merge: true }
  );

  return { ok: true, token, message: "Browser push notifications enabled." };
}

export function subscribeForegroundPush(
  onPayload: (title: string, body: string, route?: string) => void
): () => void {
  const services = getFirebaseServices();
  if (!services || typeof window === "undefined") return () => {};

  let unsub: (() => void) | undefined;
  isSupported()
    .then((supported) => {
      if (!supported) return;
      const messaging = getMessaging(services.app);
      unsub = onMessage(messaging, (payload) => {
        const title = payload.notification?.title ?? "College Update";
        const body = payload.notification?.body ?? "";
        const route = payload.data?.route;
        onPayload(title, body, route);
      });
    })
    .catch(() => {});

  return () => {
    if (unsub) unsub();
  };
}

