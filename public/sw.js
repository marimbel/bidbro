// BidBro Crew service worker: caches the app shell for offline use. Data writes are queued by the app
// (localStorage drafts + idempotent client_ref) and replayed when back online — never silently overwritten.
const CACHE = "bidbro-crew-v2";
// Base path is wherever this file is served from ("/" on Vercel, "/bidbro/" on GitHub Pages).
const BASE = new URL("./", self.location.href).pathname;
const SHELL = ["crew/", "crew/tasks/", "crew/report/", "crew/messages/", "crew/more/", "brand/app-icon.svg", "brand/bro-head.svg"].map((p) => BASE + p);

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => Promise.allSettled(SHELL.map((u) => c.add(u)))).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", (e) => {
  const { request } = e;
  if (request.method !== "GET" || new URL(request.url).origin !== location.origin) return;
  if (new URL(request.url).pathname.startsWith(BASE + "api/")) return; // never cache API responses
  // Network-first for pages (fresh data when online), cache fallback when offline.
  e.respondWith(
    fetch(request).then((res) => {
      if (res.ok && (request.mode === "navigate" || request.destination === "script" || request.destination === "style" || request.destination === "image")) {
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put(request, copy));
      }
      return res;
    }).catch(() => caches.match(request).then((r) => r || caches.match(BASE + "crew/")))
  );
});
