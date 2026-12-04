/* Tabify service worker.
 *
 * - Navigations: network first; offline -> cached copy of the page -> /offline.
 * - Static assets (/_next/static/, images, fonts, icons): cache first,
 *   refreshed in the background.
 * - Never cached: /api/ (HSN codes are live data), non-GET requests,
 *   other origins, and dev hot-reload files.
 *
 * Bump CACHE_VERSION to drop every old cache on the next activation.
 */
const CACHE_VERSION = "v2";
const PAGES_CACHE = `tabify-pages-${CACHE_VERSION}`;
const STATIC_CACHE = `tabify-static-${CACHE_VERSION}`;
const CURRENT_CACHES = [PAGES_CACHE, STATIC_CACHE];

const OFFLINE_URL = "/offline";
const PRECACHE_URLS = [
  OFFLINE_URL,
  "/favicon.ico",
  "/icon.svg",
  "/apple-icon.png",
  "/icons/icon-192.png",
  "/icons/icon-512.png",
  "/icons/maskable-192.png",
  "/icons/maskable-512.png",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const pages = await caches.open(PAGES_CACHE);
      const statics = await caches.open(STATIC_CACHE);
      // Cache each URL on its own: one 404 must not fail the whole install
      await Promise.all(
        PRECACHE_URLS.map((url) =>
          (url === OFFLINE_URL ? pages : statics)
            .add(new Request(url, { cache: "reload" }))
            .catch((err) => console.warn("[sw] precache failed:", url, err))
        )
      );
      await self.skipWaiting();
    })()
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys
          .filter((key) => key.startsWith("tabify-") && !CURRENT_CACHES.includes(key))
          .map((key) => caches.delete(key))
      );
      await self.clients.claim();
    })()
  );
});

// The page asks a waiting worker to take over right away (see ServiceWorkerRegister)
self.addEventListener("message", (event) => {
  if (event.data === "SKIP_WAITING") self.skipWaiting();
});

function isDevHotReload(url) {
  return (
    url.pathname.startsWith("/_next/static/webpack/") ||
    url.pathname.startsWith("/_next/static/development/") ||
    url.pathname.includes(".hot-update.") ||
    url.pathname.startsWith("/_next/webpack-hmr")
  );
}

function isStaticAsset(request, url) {
  return (
    url.pathname.startsWith("/_next/static/") ||
    url.pathname.startsWith("/icons/") ||
    ["image", "font", "style", "script"].includes(request.destination) ||
    /\.(?:png|jpe?g|gif|svg|webp|avif|ico|woff2?|ttf|otf)$/i.test(url.pathname)
  );
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith("/api/")) return; // live data: always network
  if (isDevHotReload(url)) return;

  if (request.mode === "navigate") {
    event.respondWith(networkFirstPage(request));
    return;
  }

  if (isStaticAsset(request, url)) {
    event.respondWith(cacheFirstWithRefresh(event, request));
  }
});

async function networkFirstPage(request) {
  const cache = await caches.open(PAGES_CACHE);
  try {
    const response = await fetch(request);
    if (response.ok) cache.put(request, response.clone());
    return response;
  } catch {
    return (
      (await cache.match(request)) ||
      (await cache.match(OFFLINE_URL)) ||
      new Response("You're offline.", {
        status: 503,
        headers: { "Content-Type": "text/plain; charset=utf-8" },
      })
    );
  }
}

async function cacheFirstWithRefresh(event, request) {
  const cache = await caches.open(STATIC_CACHE);
  const cached = await cache.match(request);

  const refresh = fetch(request)
    .then((response) => {
      if (response.ok) cache.put(request, response.clone());
      return response;
    })
    .catch(() => undefined);

  if (cached) {
    event.waitUntil(refresh); // refill in the background
    return cached;
  }
  return (await refresh) || Response.error();
}
