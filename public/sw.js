const STATIC_CACHE = "qryte-static-v5";
const RUNTIME_CACHE = "qryte-runtime-v5";
const ALERT_ICON = "/branding/namasqr-logo.png";

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(STATIC_CACHE).then((cache) => {
      return cache.addAll(["/", "/manifest.webmanifest"]);
    }),
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key !== STATIC_CACHE && key !== RUNTIME_CACHE)
          .map((key) => caches.delete(key)),
      ),
    ),
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith("/api/")) return;
  // Never cache or intercept Next.js assets/HMR — avoids ChunkLoadError and malformed /_next/ URLs.
  if (url.pathname.startsWith("/_next/")) return;

  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request).catch(async () => {
        const cached = (await caches.match(request)) || (await caches.match("/"));
        return cached || new Response("Offline", { status: 503, headers: { "Content-Type": "text/plain" } });
      }),
    );
  }
});

/** Web Push while the PWA is backgrounded or closed. */
self.addEventListener("push", (event) => {
  let payload = {
    title: "NamasQr",
    body: "You have a new notification",
    url: "/orders",
    tag: "qryte-push",
    icon: ALERT_ICON,
    badge: ALERT_ICON,
  };
  if (event.data) {
    try {
      const json = event.data.json();
      if (json && typeof json === "object") {
        payload = { ...payload, ...json };
      }
    } catch {
      const text = event.data.text();
      if (text) payload = { ...payload, body: text };
    }
  }

  const targetUrl = new URL(payload.url || "/orders", self.location.origin).href;
  const tag = String(payload.tag || `qryte-push-${Date.now()}`);

  event.waitUntil(
    (async () => {
      await showLoudNotification(payload.title || "NamasQr", {
        body: payload.body || "",
        icon: payload.icon || ALERT_ICON,
        badge: payload.badge || ALERT_ICON,
        tag,
        data: { url: targetUrl },
      });
      const windows = await self.clients.matchAll({
        type: "window",
        includeUncontrolled: true,
      });
      for (const client of windows) {
        client.postMessage({ type: "qryte-alert", tag });
      }
      await new Promise((resolve) => setTimeout(resolve, 1400));
      await showLoudNotification(payload.title || "NamasQr", {
        body: payload.body || "",
        icon: payload.icon || ALERT_ICON,
        badge: payload.badge || ALERT_ICON,
        tag: `${tag}-again`,
        data: { url: targetUrl },
      });
    })(),
  );
});

function showLoudNotification(title, options) {
  return self.registration.showNotification(title, {
    ...options,
    renotify: true,
    requireInteraction: true,
    silent: false,
    timestamp: Date.now(),
    vibrate: [320, 80, 320, 80, 320, 80, 520],
  });
}

self.addEventListener("notificationclick", (event) => {
  event.notification.close();

  const data = event.notification.data || {};
  let raw = typeof data.url === "string" ? data.url : "";
  if (!raw) raw = "/dashboard";
  let target;
  try {
    target = new URL(raw, self.location.origin).href;
  } catch {
    target = new URL("/dashboard", self.location.origin).href;
  }

  event.waitUntil(
    (async () => {
      const clientList = await self.clients.matchAll({
        type: "window",
        includeUncontrolled: true,
      });

      for (const client of clientList) {
        if (typeof client.url !== "string" || !client.url.startsWith(self.location.origin)) {
          continue;
        }

        try {
          if ("navigate" in client && typeof client.navigate === "function") {
            const navResult = client.navigate(target);
            if (navResult != null && typeof navResult.then === "function") {
              await navResult.catch(() => {});
            }
          }
          if ("focus" in client && typeof client.focus === "function") {
            return await client.focus();
          }
        } catch {
          /* try next client */
        }
      }

      if (self.clients.openWindow) {
        const w = await self.clients.openWindow(target);
        if (w) return w;
      }
    })(),
  );
});
