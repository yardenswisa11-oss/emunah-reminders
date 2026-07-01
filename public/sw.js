// Service Worker for browser notifications + Web Push.

const NOTIFICATION_TARGETS = {
  "לימוד יומי": "/#daily-learning",
  "חיזוק יומי מסיפורי צדיקים": "/#daily-strengthening",
};

const resolveNotificationUrl = (notification) => {
  const titleTarget = NOTIFICATION_TARGETS[notification?.title];
  const dataUrl = notification?.data?.url;
  const path = titleTarget && (!dataUrl || dataUrl === "/") ? titleTarget : dataUrl || titleTarget || "/";
  return new URL(path, self.location.origin).href;
};

self.addEventListener("install", (event) => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

// Push event — fires even when the app is closed
self.addEventListener("push", (event) => {
  let payload = { title: "באמונה שלמה", body: "תזכורת חדשה", url: "/" };
  try {
    if (event.data) payload = { ...payload, ...event.data.json() };
  } catch (_) {
    try { payload.body = event.data?.text() || payload.body; } catch (_) {}
  }
  event.waitUntil(
    self.registration.showNotification(payload.title, {
      body: payload.body,
      icon: payload.icon || "/favicon.png",
      badge: payload.badge || "/favicon.png",
      tag: payload.tag,
      data: { url: payload.url || "/" },
      dir: "rtl",
      lang: "he",
      requireInteraction: true,
      renotify: true,
    })
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const targetUrl = resolveNotificationUrl(event.notification);
  event.waitUntil((async () => {
    const allClients = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    for (const client of allClients) {
      if ("focus" in client) {
        try { await client.navigate(targetUrl); } catch (_) {}
        return client.focus();
      }
    }
    if (self.clients.openWindow) {
      return self.clients.openWindow(targetUrl);
    }
  })());
});
