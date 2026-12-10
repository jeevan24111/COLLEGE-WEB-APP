/* eslint-disable no-undef */
/**
 * Firebase Cloud Messaging Service Worker for Web Push Notifications.
 * Note: Web Push requires HTTPS (or localhost during development) and user permission.
 * Configure NEXT_PUBLIC_FIREBASE_* values or update the runtime config message below.
 */
importScripts("https://www.gstatic.com/firebasejs/11.6.0/firebase-app-compat.js");
importScripts("https://www.gstatic.com/firebasejs/11.6.0/firebase-messaging-compat.js");

let messagingInitialized = false;

self.addEventListener("message", (event) => {
  if (event.data && event.data.type === "INIT_FIREBASE_MESSAGING" && !messagingInitialized) {
    const config = event.data.config;
    if (config && config.apiKey && config.projectId && config.messagingSenderId && config.appId) {
      firebase.initializeApp(config);
      const messaging = firebase.messaging();
      messaging.onBackgroundMessage((payload) => {
        const title = payload.notification?.title || "College Portal Notification";
        const options = {
          body: payload.notification?.body || "You have a new update.",
          icon: "/icons/icon-192.svg",
          data: payload.data || {},
        };
        self.registration.showNotification(title, options);
      });
      messagingInitialized = true;
    }
  }
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const targetRoute = event.notification.data?.route || "/";
  event.waitUntil(
    clients.matchAll({ type: "window", includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if ("focus" in client) {
          client.navigate(targetRoute);
          return client.focus();
        }
      }
      if (clients.openWindow) {
        return clients.openWindow(targetRoute);
      }
      return undefined;
    })
  );
});

