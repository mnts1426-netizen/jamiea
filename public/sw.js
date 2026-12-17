/* Offline support: pages are fetched from the network first and kept for when there is no connection;
   the site's built files are served from the cache. API calls and other sites are never cached. */
const CACHE = "jamiea-v3";
/* The pages a student needs most without a connection: their summaries, cards and subjects. */
const KEEP = ["/dashboard", "/review", "/subjects", "/my/summaries", "/my/quizzes", "/focus"];

self.addEventListener("install", (e) => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then((c) => Promise.all(KEEP.map((u) => c.add(u).catch(() => undefined)))));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  const url = new URL(req.url);
  if (req.method !== "GET" || url.origin !== self.location.origin || url.pathname.startsWith("/api/")) return;

  if (url.pathname.startsWith("/_next/static/") || /\.(png|svg|ico|woff2?)$/.test(url.pathname)) {
    e.respondWith(
      caches.match(req).then(
        (hit) =>
          hit ||
          fetch(req).then((res) => {
            const copy = res.clone();
            if (res.ok) caches.open(CACHE).then((c) => c.put(req, copy));
            return res;
          }),
      ),
    );
    return;
  }

  e.respondWith(
    fetch(req)
      .then((res) => {
        const copy = res.clone();
        if (res.ok) caches.open(CACHE).then((c) => c.put(req, copy));
        return res;
      })
      .catch(async () => {
        const hit = await caches.match(req);
        if (hit) return hit;
        // Page data for an in-app move: fail, so the app loads the page itself (from the cache below).
        if (req.headers.get("RSC") || url.searchParams.has("_rsc")) return Response.error();
        // A subject or notebook never opened before: any cached page of the same kind works, as they load their data in the browser.
        const kind = url.pathname.split("/")[1];
        const cache = await caches.open(CACHE);
        for (const r of await cache.keys()) {
          const u = new URL(r.url);
          if (u.pathname.split("/")[1] === kind && !u.searchParams.has("_rsc") && u.pathname !== `/${kind}`) return cache.match(r);
        }
        return (await caches.match("/dashboard")) || Response.error();
      }),
  );
});

/* Tapping a notification opens the page it is about, reusing an open tab when there is one. */
self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  const url = (e.notification.data && e.notification.data.url) || "/dashboard";
  e.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((list) => {
      for (const c of list) {
        if (new URL(c.url).origin === self.location.origin && "focus" in c) {
          c.navigate(url).catch(() => undefined);
          return c.focus();
        }
      }
      return self.clients.openWindow(url);
    }),
  );
});
