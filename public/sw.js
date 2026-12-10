const CACHE_VERSION = "explore-funaab-sw-v1";
const STATIC_CACHE = `${CACHE_VERSION}-static`;
const API_CACHE = `${CACHE_VERSION}-api`;
const PAGES_CACHE = `${CACHE_VERSION}-pages`;

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(STATIC_CACHE).then((cache) => cache.addAll(["/funaab-seal.png", "/icon.png", "/apple-icon.png"]))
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

async function networkFirst(request, cacheName, timeoutMs = 8000) {
  const cache = await caches.open(cacheName);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const fresh = await fetch(request, { signal: controller.signal });
    clearTimeout(timer);
    if (fresh && fresh.ok) {
      cache.put(request, fresh.clone());
    }
    return fresh;
  } catch {
    clearTimeout(timer);
    const cached = await cache.match(request);
    if (cached) return cached;
    return Response.error();
  }
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // Never intercept auth, live chat streaming, or service worker updates
  if (
    url.pathname.startsWith("/api/auth/") ||
    url.pathname.startsWith("/api/assistant/") ||
    url.pathname === "/sw.js"
  ) {
    return;
  }

  // Immutable built chunks, fonts, and brand icons
  if (
    url.pathname.startsWith("/_next/static/") ||
    url.pathname === "/funaab-seal.png" ||
    url.pathname === "/icon.png" ||
    url.pathname === "/apple-icon.png"
  ) {
    event.respondWith(cacheFirst(request, STATIC_CACHE));
    return;
  }

  // Edge-proxied public JSON data (network-first with offline fallback)
  if (url.pathname.startsWith("/api/public/")) {
    event.respondWith(networkFirst(request, API_CACHE, 10000));
    return;
  }

  // App navigation routes (cache visited app shells for zero-signal lecture halls)
  if (request.mode === "navigate") {
    event.respondWith(networkFirst(request, PAGES_CACHE, 8000));
  }
});
