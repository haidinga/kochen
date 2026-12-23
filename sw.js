/* Damit die App auch ohne Empfang im Geschäft aufgeht: zuerst Netz, sonst die zuletzt geladene Fassung */
const LAGER = "kochen-1";
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));
self.addEventListener("fetch", (e) => {
    if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin) return;
    e.respondWith(caches.open(LAGER).then(async (l) => { try { const r = await fetch(e.request, { cache: "no-cache" }); if (r.ok) l.put(e.request, r.clone()); return r; } catch (f) { const a = await l.match(e.request, { ignoreSearch: true }); if (a) return a; throw f; } }));
});
