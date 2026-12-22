/* Service worker for emielhalim.github.io
   Bump CACHE_VERSION whenever any page, stylesheet, script, portrait or icon changes. */
var CACHE_VERSION = 'v2';
var CACHE = 'emiel-site-' + CACHE_VERSION;
var CV_CACHE = 'emiel-cv-' + CACHE_VERSION;
var FONT_CACHE = 'emiel-fonts-' + CACHE_VERSION;

var PRECACHE = [
  './',
  'index.html',
  'about.html',
  'projects.html',
  'project-employee-portal.html',
  'project-home-lab.html',
  'contact.html',
  'assets/styles.css',
  'assets/app.js',
  'assets/emiel.jpg',
  'manifest.webmanifest',
  'assets/icons/icon-192.png',
  'assets/icons/icon-512.png',
  'assets/icons/icon-maskable-512.png',
  'assets/icons/apple-touch-icon-180.png'
];

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(CACHE).then(function (cache) {
      return cache.addAll(PRECACHE);
    })
  );
});

self.addEventListener('activate', function (event) {
  var keep = [CACHE, CV_CACHE, FONT_CACHE];
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.map(function (key) {
        if (key.indexOf('emiel-') === 0 && keep.indexOf(key) === -1) return caches.delete(key);
      }));
    }).then(function () {
      return self.clients.claim();
    })
  );
});

self.addEventListener('message', function (event) {
  if (event.data && event.data.type === 'SKIP_WAITING') self.skipWaiting();
});

function fromCache(request) {
  return caches.match(request, { ignoreSearch: true });
}

function put(cacheName, request, response) {
  if (!response) return;
  var copy = response.clone();
  caches.open(cacheName).then(function (cache) { cache.put(request, copy); });
}

/* Network first: fresh copy when online, cached copy when not. */
function networkFirst(request, cacheName) {
  return fetch(request).then(function (response) {
    if (response && (response.ok || response.type === 'opaque')) put(cacheName, request, response);
    return response;
  }).catch(function () {
    return fromCache(request).then(function (hit) {
      if (hit) return hit;
      throw new Error('offline and not cached: ' + request.url);
    });
  });
}

/* Cache first for the site's own static files. */
function cacheFirst(request) {
  return fromCache(request).then(function (hit) {
    if (hit) return hit;
    return fetch(request).then(function (response) {
      if (response && response.ok) put(CACHE, request, response);
      return response;
    });
  });
}

/* Fonts: serve cached, refresh in the background. */
function staleWhileRevalidate(request, cacheName) {
  return fromCache(request).then(function (hit) {
    var refresh = fetch(request).then(function (response) {
      if (response && (response.ok || response.type === 'opaque')) put(cacheName, request, response);
      return response;
    }).catch(function () { return hit; });
    return hit || refresh;
  });
}

self.addEventListener('fetch', function (event) {
  var request = event.request;
  if (request.method !== 'GET') return;

  var url = new URL(request.url);

  if (url.origin === self.location.origin) {
    /* The CV is never served stale: try the network first and only fall back to cache offline. */
    if (url.pathname.indexOf('/assets/cv/') === 0) {
      event.respondWith(networkFirst(request, CV_CACHE));
      return;
    }
    /* Pages: network first so edits show up, cache when offline. */
    if (request.mode === 'navigate') {
      event.respondWith(
        fetch(request).then(function (response) {
          if (response && response.ok) put(CACHE, request, response);
          return response;
        }).catch(function () {
          return fromCache(request).then(function (hit) {
            return hit || caches.match('index.html');
          });
        })
      );
      return;
    }
    event.respondWith(cacheFirst(request));
    return;
  }

  if (/(^|\.)fonts\.googleapis\.com$/.test(url.hostname) || /(^|\.)fonts\.gstatic\.com$/.test(url.hostname)) {
    event.respondWith(staleWhileRevalidate(request, FONT_CACHE));
  }
});
