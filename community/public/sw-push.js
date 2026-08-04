/* Syncpedia push service worker */
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));

self.addEventListener("push", (event) => {
  let data = { title: "Syncpedia", body: "You have a new update", url: "/messages" };
  try {
    if (event.data) data = { ...data, ...event.data.json() };
  } catch (_e) {}
  const title = data.title || "Syncpedia";
  const body = data.body || "You have a new update";
  const path = data.url || "/messages";
  const tag = data.tag || "syncpedia";
  const absUrl = new URL(path, self.location.origin).href;
  event.waitUntil(
    self.registration.showNotification(title, {
      body,
      tag,
      renotify: true,
      icon: "/favicon.ico",
      badge: "/favicon.ico",
      data: { url: absUrl },
    }),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const target =
    (event.notification.data && event.notification.data.url) ||
    new URL("/messages", self.location.origin).href;
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((wins) => {
      for (const w of wins) {
        try {
          if (w.url && new URL(w.url).origin === self.location.origin) {
            if ("navigate" in w && typeof w.navigate === "function") {
              w.navigate(target);
            }
            if ("focus" in w) return w.focus();
          }
        } catch (_e) {}
      }
      if (self.clients.openWindow) return self.clients.openWindow(target);
    }),
  );
});
