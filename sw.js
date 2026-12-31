self.addEventListener('install', function (e) { self.skipWaiting(); });
self.addEventListener('activate', function (e) { e.waitUntil(self.clients.claim()); });
self.addEventListener('fetch', function (e) {
  // Network first: videos and data always come from the live feed.
  e.respondWith(fetch(e.request).catch(function () { return caches.match(e.request); }));
});
