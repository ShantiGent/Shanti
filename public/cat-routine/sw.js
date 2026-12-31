/* The Cat Routine app service worker. Cache names include the build string. */
'use strict';

var BUILD = '20261231install2';
var SHELL_CACHE = 'cat-routine-shell-' + BUILD;
var RUNTIME_CACHE = 'cat-routine-runtime-' + BUILD;
var PREFIX = 'cat-routine-';

var SHELL = [
  './live/',
  './live/index.html',
  './live/live.js?v=20261231adtext2',
  './live/media/lea-flow-poster.jpg?v=20261231poster',
  './app.js?v=20261231install2',
  './manifest.webmanifest',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png',
  './icons/apple-touch-icon.png',
  './assets/logo.png',
  '../fonts/fonts.css?v=20261220j',
  '../fonts/cinzel.woff2',
  '../fonts/quicksand.woff2',
  '../assets/top-menu.css?v=20261231catwelcome'
];

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(SHELL_CACHE).then(function (cache) {
      return Promise.all(SHELL.map(function (url) {
        return cache.add(new Request(url, { cache: 'reload' })).catch(function () {});
      }));
    }).then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (key) {
        return key.indexOf(PREFIX) === 0 && key !== SHELL_CACHE && key !== RUNTIME_CACHE;
      }).map(function (key) { return caches.delete(key); }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('message', function (event) {
  if (event.data === 'skipWaiting') self.skipWaiting();
});

function isPrivatePath(url) {
  var p = url.pathname;
  return p.indexOf('/api/') === 0 ||
    /\/(?:login|personal|profile|hub|admin|lists|mail)(?:\/|$)/i.test(p);
}

function isHtml(request, url) {
  if (request.mode === 'navigate') return true;
  var accept = request.headers.get('accept') || '';
  if (accept.indexOf('text/html') !== -1) return true;
  return /\/$/.test(url.pathname) || /\.html$/i.test(url.pathname);
}

function isMedia(url) {
  return /\.(?:mp4|m4v|webm|mov|png|jpe?g|webp|gif|svg|woff2?|ttf)$/i.test(url.pathname);
}

function networkFirst(request) {
  return fetch(request).then(function (response) {
    if (response && response.ok && request.method === 'GET' && !request.headers.has('range')) {
      var copy = response.clone();
      caches.open(SHELL_CACHE).then(function (cache) { cache.put(request, copy); }).catch(function () {});
    }
    return response;
  }).catch(function () {
    return caches.match(request, { ignoreSearch: false }).then(function (cached) {
      return cached || caches.match('./live/');
    });
  });
}

function parseRange(header, size) {
  var m = /^bytes=(\d*)-(\d*)$/i.exec(String(header || '').trim());
  if (!m) return null;
  var start, end;
  if (m[1] === '' && m[2] !== '') {
    var suffix = Number(m[2]);
    if (!suffix) return null;
    start = Math.max(0, size - suffix);
    end = size - 1;
  } else {
    start = m[1] === '' ? 0 : Number(m[1]);
    end = m[2] === '' ? size - 1 : Math.min(Number(m[2]), size - 1);
  }
  if (!isFinite(start) || !isFinite(end) || start < 0 || start >= size || end < start) return null;
  return { start: start, end: end };
}

function sliceCached(cached, rangeHeader) {
  return cached.arrayBuffer().then(function (buf) {
    var size = buf.byteLength;
    var range = parseRange(rangeHeader, size);
    if (!range) {
      return new Response(null, { status: 416, headers: { 'Content-Range': 'bytes */' + size } });
    }
    var chunk = buf.slice(range.start, range.end + 1);
    var headers = new Headers(cached.headers);
    headers.set('Content-Range', 'bytes ' + range.start + '-' + range.end + '/' + size);
    headers.set('Content-Length', String(chunk.byteLength));
    headers.set('Accept-Ranges', 'bytes');
    return new Response(chunk, { status: 206, statusText: 'Partial Content', headers: headers });
  });
}

function cacheFirstMedia(request) {
  var url = new URL(request.url);
  var cacheKey = url.origin + url.pathname + url.search;
  return caches.open(RUNTIME_CACHE).then(function (cache) {
    return cache.match(cacheKey).then(function (cached) {
      if (cached) {
        if (request.headers.has('range')) return sliceCached(cached, request.headers.get('range'));
        return cached;
      }
      // Store the full file, never a 206 partial response.
      return fetch(cacheKey, { credentials: 'same-origin' }).then(function (response) {
        if (response && response.ok && response.status === 200) {
          cache.put(cacheKey, response.clone()).catch(function () {});
        }
        if (request.headers.has('range') && response && response.status === 200) {
          return sliceCached(response, request.headers.get('range'));
        }
        return response;
      });
    });
  }).catch(function () {
    return fetch(request);
  });
}

self.addEventListener('fetch', function (event) {
  var request = event.request;
  if (request.method !== 'GET') return;
  var url;
  try { url = new URL(request.url); } catch (e) { return; }
  if (url.origin !== self.location.origin) return;
  if (isPrivatePath(url)) return;

  if (isHtml(request, url)) {
    event.respondWith(networkFirst(request));
    return;
  }
  if (isMedia(url)) {
    event.respondWith(cacheFirstMedia(request));
    return;
  }
  // Scripts and styles: cache-first from the shell, then network.
  event.respondWith(
    caches.match(request).then(function (cached) {
      return cached || fetch(request).then(function (response) {
        if (response && response.ok && response.status === 200) {
          var copy = response.clone();
          caches.open(SHELL_CACHE).then(function (cache) { cache.put(request, copy); }).catch(function () {});
        }
        return response;
      });
    })
  );
});
