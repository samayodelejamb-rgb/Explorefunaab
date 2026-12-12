const CACHE_VERSION = "explore-funaab-sw-v5";
const STATIC_CACHE = `${CACHE_VERSION}-static`;
const IMAGES_CACHE = `${CACHE_VERSION}-images`;
const API_CACHE = `${CACHE_VERSION}-api`;
const PAGES_CACHE = `${CACHE_VERSION}-pages`;
const MAX_IMAGE_ENTRIES = 90;

const PRECACHE_ASSETS = [
  "/offline",
  "/",
  "/campus-guide",
  "/timetable-guide",
  "/funaab-seal.png",
  "/icon.png",
  "/apple-icon.png",
  "/icons/icon-192.png",
  "/icons/icon-512.png",
  "/icons/icon-maskable-512.png",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(STATIC_CACHE).then((cache) =>
      Promise.allSettled(PRECACHE_ASSETS.map((url) => cache.add(url)))
    )
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((k) => !k.startsWith(CACHE_VERSION)).map((k) => caches.delete(k)))
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener("message", (event) => {
  if (event.data?.type === "SKIP_WAITING") {
    self.skipWaiting();
  }
});

async function trimCache(cache, maxEntries) {
  try {
    const keys = await cache.keys();
    if (keys.length <= maxEntries) return;
    await Promise.all(keys.slice(0, keys.length - maxEntries).map((key) => cache.delete(key)));
  } catch {
    // Non-fatal cache pruning guard.
  }
}

async function cacheFirst(request, cacheName) {
  const cache = await caches.open(cacheName);
  const cached = await cache.match(request);
  if (cached) return cached;
  const fresh = await fetch(request);
  if (fresh && fresh.ok) {
    cache.put(request, fresh.clone());
  }
  return fresh;
}

async function staleWhileRevalidateImage(request, cacheName) {
  const cache = await caches.open(cacheName);
  const cached = await cache.match(request);

  const networkPromise = fetch(request)
    .then(async (fresh) => {
      if (fresh && (fresh.ok || fresh.type === "opaque")) {
        await cache.put(request, fresh.clone());
        await trimCache(cache, MAX_IMAGE_ENTRIES);
      }
      return fresh;
    })
    .catch(() => null);

  if (cached) return cached;
  const fresh = await networkPromise;
  return fresh || Response.error();
}

async function networkFirst(request, cacheName, timeoutMs = 5000, fallbackPath = null) {
  const cache = await caches.open(cacheName);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const fresh = await fetch(request, { signal: controller.signal });
    clearTimeout(timer);
    if (fresh && fresh.ok) {
      cache.put(request, fresh.clone());
      return fresh;
    }
    if (fresh && fresh.status < 500) {
      return fresh;
    }
    throw new Error(`Upstream ${fresh?.status || "error"}`);
  } catch {
    clearTimeout(timer);
    const cached = await cache.match(request);
    if (cached) return cached;
    if (fallbackPath) {
      const staticCache = await caches.open(STATIC_CACHE);
      const offlinePage = await staticCache.match(fallbackPath, { ignoreSearch: true });
      if (offlinePage) return offlinePage;
    }
    return Response.error();
  }
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);

  // Cache Neon Object Storage public photos locally so repeat views open instantaneously
  if (url.origin !== self.location.origin) {
    if (url.hostname.endsWith(".neon.tech") && request.destination === "image") {
      event.respondWith(staleWhileRevalidateImage(request, IMAGES_CACHE));
    }
    return;
  }

  // Never intercept auth, live chat streaming, warmups, release checks, or service worker updates
  if (
    url.pathname.startsWith("/api/auth/") ||
    url.pathname.startsWith("/api/assistant/") ||
    url.pathname.startsWith("/api/warmup") ||
    url.pathname === "/sw.js"
  ) {
    return;
  }

  // Immutable built chunks, fonts, and brand icons
  if (
    url.pathname.startsWith("/_next/static/") ||
    url.pathname.startsWith("/icons/") ||
    url.pathname === "/funaab-seal.png" ||
    url.pathname === "/icon.png" ||
    url.pathname === "/apple-icon.png"
  ) {
    event.respondWith(cacheFirst(request, STATIC_CACHE));
    return;
  }

  // Optimized card/event/marketplace images & bundled campus photos (instant on repeat view)
  if (url.pathname.startsWith("/_next/image") || url.pathname.startsWith("/images/")) {
    event.respondWith(staleWhileRevalidateImage(request, IMAGES_CACHE));
    return;
  }

  // Edge-proxied public JSON data (network-first with offline fallback)
  if (url.pathname.startsWith("/api/public/")) {
    event.respondWith(networkFirst(request, API_CACHE, 10000));
    return;
  }

  // Next.js App Router client RSC payloads & full page navigations (fast 4.5s timeout on mobile bars)
  const isRscRequest = url.searchParams.has("_rsc") || request.headers.get("rsc") === "1";
  if (isRscRequest) {
    event.respondWith(networkFirst(request, PAGES_CACHE, 4500));
    return;
  }

  if (request.mode === "navigate") {
    event.respondWith(networkFirst(request, PAGES_CACHE, 4500, "/offline"));
  }
});

self.addEventListener("push", (event) => {
  let payload = {};
  try {
    payload = event.data ? event.data.json() : {};
  } catch {
    payload = { body: event.data ? event.data.text() : "" };
  }

  const title = payload.title || "Explore FUNAAB";
  const options = {
    body: payload.body || "New campus update available.",
    icon: payload.icon || "/icons/icon-192.png",
    badge: payload.badge || "/icons/icon-192.png",
    tag: payload.tag || "explore-funaab-alert",
    renotify: true,
    vibrate: [120, 60, 120],
    data: {
      url: payload.url || "/academics",
    },
  };

  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const targetPath = event.notification?.data?.url || "/academics";
  const targetUrl = new URL(targetPath, self.location.origin).href;

  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((windowClients) => {
      for (const client of windowClients) {
        if (client.url.startsWith(self.location.origin) && "focus" in client) {
          if ("navigate" in client) {
            client.navigate(targetUrl).catch(() => {});
          }
          return client.focus();
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow(targetUrl);
      }
      return undefined;
    })
  );
});
