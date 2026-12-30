/* Bump this on every release: the cache is read first, so an old name keeps old files. */
var CACHE = 'nlr-v2';
var SHELL = [
  './',
  './index.html',
  './manifest.json',
  './css/styles.css',
  './js/boot.js',
  './js/main.js',
  './js/game.js',
  './js/scene.js',
  './js/audio.js',
  './js/ads.js',
  './js/draw.js',
  './js/legends.js',
  './js/storage.js',
  './icons/icon-192.png',
  './icons/icon-512.png'
];

self.addEventListener('install', function (event) {
  event.waitUntil(caches.open(CACHE).then(function (cache) {
    return cache.addAll(SHELL);
  }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener('activate', function (event) {
  event.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.map(function (key) {
      return key === CACHE ? null : caches.delete(key);
    }));
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener('fetch', function (event) {
  var url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;
  /* Ad slots and the legend model list change between releases: network first. */
  if (url.pathname.indexOf('/ads/') !== -1 || url.pathname.indexOf('/legends/manifest.json') !== -1) {
    event.respondWith(fetch(event.request).catch(function () {
      return caches.match(event.request);
    }));
    return;
  }
  event.respondWith(caches.match(event.request).then(function (hit) {
    return hit || fetch(event.request).then(function (res) {
      var copy = res.clone();
      caches.open(CACHE).then(function (cache) { cache.put(event.request, copy); });
      return res;
    });
  }));
});
