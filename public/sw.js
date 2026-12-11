const CACHE_NAME = "mapeia-focos-shell-v2";
const AGENT_PAGES_CACHE = "mapeia-agent-pages-v1";
const NEXT_ASSETS_CACHE = "mapeia-next-assets-v1";

const PRECACHE_URLS = [
  "/offline.html",
  "/manifest.json",
  "/icons/icon-32x32.png",
  "/icons/icon-192x192.png",
  "/icons/icon-512x512.png",
  "/icons/apple-touch-icon.png",
  "/brand/logo-horizontal.svg",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(PRECACHE_URLS))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((cacheNames) =>
        Promise.all(
          cacheNames
            .filter((cacheName) =>
              cacheName.startsWith("mapeia-") &&
              ![CACHE_NAME, AGENT_PAGES_CACHE, NEXT_ASSETS_CACHE].includes(cacheName),
            )
            .map((cacheName) => caches.delete(cacheName)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

function isStaticBrandAsset(pathname) {
  return (
    PRECACHE_URLS.includes(pathname) ||
    pathname.startsWith("/icons/") ||
    pathname.startsWith("/brand/")
  );
}

self.addEventListener("fetch", (event) => {
  const { request } = event;

  if (request.method !== "GET") {
    return;
  }

  const requestUrl = new URL(request.url);

  if (requestUrl.origin !== self.location.origin) {
    return;
  }

  if (requestUrl.pathname.startsWith("/api/")) {
    return;
  }

  if (request.mode === "navigate") {
    const agentPage = requestUrl.pathname === "/dia-em-campo" ||
      requestUrl.pathname.startsWith("/dia-em-campo/") ||
      requestUrl.pathname.startsWith("/agente/");
    event.respondWith((async () => {
      try {
        const response = await fetch(request);
        // Cache only actual agent pages (not redirects to login).
        if (agentPage && response.ok && !response.redirected &&
            new URL(response.url).pathname === requestUrl.pathname) {
          const cache = await caches.open(AGENT_PAGES_CACHE);
          await cache.put(request, response.clone());
        }
        return response;
      } catch {
        if (agentPage) {
          const cached = await caches.match(request);
          if (cached) return cached;
        }
        return (await caches.match("/offline.html")) || Response.error();
      }
    })());
    return;
  }

  if (requestUrl.pathname.startsWith("/_next/static/")) {
    event.respondWith((async () => {
      const cached = await caches.match(request);
      if (cached) return cached;
      const response = await fetch(request);
      if (response.ok) {
        const cache = await caches.open(NEXT_ASSETS_CACHE);
        await cache.put(request, response.clone());
      }
      return response;
    })());
    return;
  }

  if (isStaticBrandAsset(requestUrl.pathname)) {
    event.respondWith(
      caches.match(request).then((cachedResponse) => {
        const networkResponsePromise = fetch(request)
          .then((networkResponse) => {
            if (
              networkResponse &&
              networkResponse.ok &&
              networkResponse.status === 200 &&
              networkResponse.type === "basic"
            ) {
              const responseClone = networkResponse.clone();
              caches.open(CACHE_NAME).then((cache) => {
                cache.put(request, responseClone);
              });
            }
            return networkResponse;
          })
          .catch(() => cachedResponse || Response.error());

        return cachedResponse || networkResponsePromise;
      }),
    );
  }
});


// Warm the authenticated agent shell and its Next.js scripts while connected.
// Only same-origin agent URLs are accepted; never cache API responses or auth pages.
async function warmAgentPages(paths) {
  const pageCache = await caches.open(AGENT_PAGES_CACHE);
  const assetsCache = await caches.open(NEXT_ASSETS_CACHE);
  for (const path of paths.slice(0, 45)) {
    try {
      const url = new URL(path, self.location.origin);
      if (url.origin !== self.location.origin ||
          !(url.pathname === "/dia-em-campo" ||
            url.pathname.startsWith("/dia-em-campo/") ||
            url.pathname.startsWith("/agente/"))) continue;
      const response = await fetch(url.href, {
        credentials: "include",
        headers: { Accept: "text/html" },
      });
      if (!response.ok || response.redirected ||
          new URL(response.url).pathname !== url.pathname ||
          !response.headers.get("content-type")?.includes("text/html")) continue;

      await pageCache.put(url.href, response.clone());
      const html = await response.text();
      const assets = [...html.matchAll(/(?:src|href)="(\/_next\/static\/[^"]+)"/g)]
        .map((match) => match[1].replaceAll("&amp;", "&"));
      for (const assetPath of [...new Set(assets)].slice(0, 65)) {
        try {
          if (await assetsCache.match(assetPath)) continue;
          const asset = await fetch(assetPath);
          if (asset.ok) await assetsCache.put(assetPath, asset.clone());
        } catch { /* This asset can be fetched on the next online visit. */ }
      }
    } catch { /* Continue warming any other available pages. */ }
  }
}

self.addEventListener("message", (event) => {
  if (event.data?.type !== "CACHE_AGENT_ROUTES" ||
      !Array.isArray(event.data.paths)) return;
  event.waitUntil(warmAgentPages(event.data.paths.filter(
    (path) => typeof path === "string" && path.length < 300,
  )));
});

// Background Sync cannot access tab-scoped sessionStorage credentials.
// Ask an open authenticated agent client to process its durable queue.
self.addEventListener("sync", (event) => {
  if (event.tag !== "mapeia-agent-inspections") return;
  event.waitUntil((async () => {
    const clients = await self.clients.matchAll({type:"window",includeUncontrolled:true});
    for (const client of clients) client.postMessage({type:"MAPEIA_SYNC_REQUEST"});
  })());
});
