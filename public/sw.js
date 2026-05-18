// Minimal Service Worker for notifications.
// Allows ServiceWorkerRegistration.showNotification() which is REQUIRED
// on mobile Chrome / Android (new Notification() throws there).

self.addEventListener("install", (event) => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

// When user taps a notification, focus or open the app.
self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  event.waitUntil((async () => {
    const allClients = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    for (const client of allClients) {
      if ("focus" in client) {
        return client.focus();
      }
    }
    if (self.clients.openWindow) {
      return self.clients.openWindow("/");
    }
  })());
});
