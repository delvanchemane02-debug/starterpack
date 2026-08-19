// Service worker simples: cache do shell da app (network-first com fallback).
// Os dados do Supabase vão sempre à rede — nunca são servidos de cache.
const CACHE = "sp-nampula-v1";
const SHELL = ["/", "/manifest.json", "/icon-192.png", "/icon-512.png"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)));
  self.skipWaiting();
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
  );
  self.clients.claim();
});

self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  // nunca cachear chamadas ao Supabase nem métodos que não sejam GET
  if (e.request.method !== "GET" || url.hostname.endsWith("supabase.co")) return;

  e.respondWith(
    fetch(e.request)
      .then((resp) => {
        const clone = resp.clone();
        caches.open(CACHE).then((c) => c.put(e.request, clone));
        return resp;
      })
      .catch(() => caches.match(e.request).then((m) => m || caches.match("/")))
  );
});
