/* Official Firebase Cloud Messaging Service Worker for JajaRent Web Push */
self.addEventListener("push", (event) => {
  if (!event.data) return;
  let data = {};
  try {
    data = event.data.json();
  } catch {
    return;
  }
  const notification = data.notification || {};
  const title = notification.title || "JajaRent Notification";
  const body = notification.body || "";
  const targetRoute = (data.data && data.data.target_route) || "/";
  event.waitUntil(
    self.registration.showNotification(title, {
      body,
      icon: "/favicon.svg",
      data: { targetRoute },
    }),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const targetRoute = (event.notification.data && event.notification.data.targetRoute) || "/";
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((clients) => {
      for (const client of clients) {
        if ("focus" in client) {
          client.navigate(targetRoute);
          return client.focus();
        }
      }
      return self.clients.openWindow(targetRoute);
    }),
  );
});
