/* CarpCare BD — offline-first service worker
 *
 * Farmers frequently have no signal, so every screen must open offline.
 *
 * What makes that safe here: the app's pages are statically prerendered
 * client components. The HTML shell contains NO farmer data — it boots and
 * then fetches /api/* for the actual records. So caching the shell is safe,
 * while caching /api/* is NOT (those responses are per-user and caching them
 * previously leaked one farmer's session into another's browser).
 *
 * Rules:
 *   1. /api/*  — never cached, never intercepted.
 *   2. page shells — cached, but only genuine 200 HTML responses. A redirect
 *      to /login must never be stored as if it were the page.
 *   3. static assets — cache-first.
 */
const VERSION = "v4";
const SHELL_CACHE = `carpcare-${VERSION}-shell`;
const ASSET_CACHE = `carpcare-${VERSION}-assets`;
const KEEP = [SHELL_CACHE, ASSET_CACHE];

/* Screens a farmer may open with no connection. */
const SHELL_ROUTES = [
  "/dashboard",
  "/my-farm",
  "/disease",
  "/water-quality",
  "/scanner",
  "/learning",
  "/economic",
  "/biosecurity",
  "/gov-resources",
  "/weather",
  "/helpline",
  "/emergency",
  "/notepad",
  "/voice-guidance",
  "/settings",
  "/login",
  "/offline.html",
];

const STATIC_ASSETS = ["/manifest.json", "/icon.svg", "/offline.html"];

/** Only store a real page: 200, not a redirect, and actually HTML. */
function isStorablePage(res) {
  return (
    res &&
    res.ok &&
    res.status === 200 &&
    !res.redirected &&
    res.type === "basic" &&
    (res.headers.get("content-type") || "").includes("text/html")
  );
}

/**
 * A cached page is useless without its JavaScript: the browser shows
 * "This page couldn't load" if a chunk is missing offline. So whenever we
 * store a page we also store every /_next/static asset it references.
 */
async function cacheAssetsFrom(html) {
  const urls = new Set();
  const re = /(?:src|href)="(\/_next\/static\/[^"]+)"/g;
  let m;
  while ((m = re.exec(html))) urls.add(m[1]);
  if (!urls.size) return;
  const cache = await caches.open(ASSET_CACHE);
  await Promise.allSettled(
    [...urls].map(async (u) => {
      if (await cache.match(u)) return;
      try {
        const res = await fetch(u, { credentials: "same-origin" });
        if (res && res.ok) await cache.put(u, res.clone());
      } catch {
        /* best effort */
      }
    })
  );
}

function isAsset(url) {
  return (
    url.pathname.startsWith("/_next/static/") ||
    url.pathname === "/manifest.json" ||
    url.pathname === "/icon.svg" ||
    /\.(?:css|js|woff2?|ttf|otf|png|jpe?g|svg|webp|ico)$/i.test(url.pathname)
  );
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const assets = await caches.open(ASSET_CACHE);
      await Promise.allSettled(STATIC_ASSETS.map((u) => assets.add(u)));

      // Warm the page shells. Redirects (i.e. signed-out) are skipped, so a
      // logged-out shell is never stored in place of the real screen.
      const shell = await caches.open(SHELL_CACHE);
      await Promise.allSettled(
        SHELL_ROUTES.map(async (route) => {
          try {
            const res = await fetch(route, { credentials: "same-origin" });
            if (isStorablePage(res)) {
              await shell.put(route, res.clone());
              await cacheAssetsFrom(await res.clone().text());
            }
          } catch {
            /* offline during install — will be filled in on first visit */
          }
        })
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
        keys.filter((k) => k.startsWith("carpcare") && !KEEP.includes(k)).map((k) => caches.delete(k))
      );
      await self.clients.claim();
    })()
  );
});

self.addEventListener("message", (event) => {
  if (event.data === "SKIP_WAITING") {
    self.skipWaiting();
    return;
  }
  // Sent by the app once the farmer is signed in: the routes now return real
  // pages instead of a redirect to /login, so they can be stored for offline.
  if (event.data === "WARM_SHELLS") {
    event.waitUntil(
      (async () => {
        const shell = await caches.open(SHELL_CACHE);
        await Promise.allSettled(
          SHELL_ROUTES.map(async (route) => {
            try {
              const res = await fetch(route, { credentials: "same-origin" });
              if (isStorablePage(res)) {
                await shell.put(route, res.clone());
                await cacheAssetsFrom(await res.clone().text());
              }
            } catch {
              /* still offline — the navigate handler will fill this in later */
            }
          })
        );
      })()
    );
  }
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;

  let url;
  try {
    url = new URL(req.url);
  } catch {
    return;
  }
  if (url.origin !== self.location.origin) return;

  // Rule 1: the API is always live. Offline reads/writes are handled in the
  // app by IndexedDB, not here.
  if (url.pathname.startsWith("/api/")) return;
  if (url.pathname === "/sw.js") return;

  // Rule 2: navigations — network first, cached shell as the fallback.
  if (req.mode === "navigate") {
    event.respondWith(
      (async () => {
        try {
          const fresh = await fetch(req);
          if (isStorablePage(fresh)) {
            const shell = await caches.open(SHELL_CACHE);
            await shell.put(url.pathname, fresh.clone());
            cacheAssetsFrom(await fresh.clone().text());
          }
          return fresh;
        } catch {
          const shell = await caches.open(SHELL_CACHE);
          const cached =
            (await shell.match(url.pathname)) ||
            (await shell.match("/dashboard")) ||
            (await caches.match("/offline.html"));
          return (
            cached ||
            new Response(
              "<!doctype html><meta charset='utf-8'><h1>ইন্টারনেট সংযোগ নেই</h1>" +
                "<p>একবার অনলাইনে অ্যাপটি খুললে পরে অফলাইনেও কাজ করবে।</p>",
              { status: 503, headers: { "Content-Type": "text/html; charset=utf-8" } }
            )
          );
        }
      })()
    );
    return;
  }

  // Rule 3: static assets — cache-first.
  if (isAsset(url)) {
    event.respondWith(
      (async () => {
        const cache = await caches.open(ASSET_CACHE);
        const hit = await cache.match(req);
        if (hit) return hit;
        try {
          const fresh = await fetch(req);
          if (fresh && fresh.ok && fresh.type === "basic") cache.put(req, fresh.clone());
          return fresh;
        } catch {
          return new Response("", { status: 504 });
        }
      })()
    );
  }
});
