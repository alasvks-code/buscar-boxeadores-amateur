// Service worker mínimo: caché de la app para que funcione sin conexión.
// Los anuncios, con backend configurado, viven en el servidor (ver BACKEND.md);
// sin backend, viven en localStorage de este dispositivo.
const CACHE = "buscar-boxeadores-amateur-v4";
const ASSETS = ["./", "./index.html", "./styles.css", "./app.js", "./logic.js", "./config.js", "./manifest.webmanifest", "./icons/logo.png", "./icons/icon-192.png", "./icons/icon-512.png"];
self.addEventListener("install", (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS)).then(() => self.skipWaiting())); });
self.addEventListener("activate", (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k))))); });
self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET") return;
  // La API nunca se cachea: el tablón compartido debe leerse siempre del
  // servidor, o se servirían anuncios viejos (y pendientes que ya se aprobaron).
  if (new URL(e.request.url).pathname.startsWith("/api/")) return;
  e.respondWith(caches.match(e.request).then((r) => r || fetch(e.request).then((res) => {
    const copy = res.clone();
    caches.open(CACHE).then((c) => c.put(e.request, copy)).catch(() => {});
    return res;
  }).catch(() => caches.match("./index.html"))));
});
