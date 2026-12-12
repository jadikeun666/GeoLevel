/* GeoLevel — Service Worker cache tile (docs/outdoor.md, bagian 21.4).
 *
 * Hanya men-cache tile basemap yang PERNAH DILIHAT (cache pasif, cache-first).
 * Tidak ada prefetch area / unduh massal. Halaman HTML dan aset build tidak disentuh.
 * Parameter dari URL pendaftaran: /sw.js?max=<MB>&ttl=<hari>&trim=<jumlah put>
 * (nilai berasal dari config('geolevel.outdoor.*'), bukan hardcode di sini).
 */

var CACHE_NAME = 'geolevel-tiles-v1';
var CARTO_SUFFIX = '.basemaps.cartocdn.com';
var ESRI_HOST = 'server.arcgisonline.com';
var DAY_MS = 86400000;
var MB = 1048576;

function isTileHost(hostname) {
  return hostname === ESRI_HOST || hostname.slice(-CARTO_SUFFIX.length) === CARTO_SUFFIX;
}

// CARTO: tanpa subdomain dan tanpa query (key API tidak masuk cache key).
// Esri: URL apa adanya. Host lain: null (tidak di-cache).
function cacheKey(urlString) {
  var u = new URL(urlString);
  if (u.hostname === ESRI_HOST) return u.origin + u.pathname + u.search;
  if (u.hostname.slice(-CARTO_SUFFIX.length) === CARTO_SUFFIX) {
    return 'https://basemaps.cartocdn.com' + u.pathname;
  }
  return null;
}

function isExpired(cachedAtMs, nowMs, ttlDays) {
  return nowMs - cachedAtMs > ttlDays * DAY_MS;
}

// entries: [{ key, cachedAt, size }]. Mengembalikan key yang harus dihapus:
// semua yang kedaluwarsa, lalu yang tertua sampai total <= maxBytes.
function pickEvictions(entries, nowMs, ttlDays, maxBytes) {
  var evict = [];
  var keep = [];
  entries.forEach(function (e) {
    if (isExpired(e.cachedAt, nowMs, ttlDays)) evict.push(e.key);
    else keep.push(e);
  });
  keep.sort(function (a, b) { return a.cachedAt - b.cachedAt; });
  var total = keep.reduce(function (s, e) { return s + e.size; }, 0);
  var i = 0;
  while (total > maxBytes && i < keep.length) {
    evict.push(keep[i].key);
    total -= keep[i].size;
    i++;
  }
  return evict;
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { cacheKey: cacheKey, isExpired: isExpired, pickEvictions: pickEvictions, isTileHost: isTileHost };
}

if (typeof self !== 'undefined' && typeof self.addEventListener === 'function' && self.location) {
  (function () {
    var params = new URL(self.location.href).searchParams;
    var maxMb = Number(params.get('max')) || 200;
    var ttlDays = Number(params.get('ttl')) || 30;
    var trimEvery = Number(params.get('trim')) || 100;
    var putCount = 0;

    async function trim() {
      var cache = await caches.open(CACHE_NAME);
      var requests = await cache.keys();
      var entries = [];
      for (var i = 0; i < requests.length; i++) {
        var res = await cache.match(requests[i]);
        if (!res) continue;
        entries.push({
          key: requests[i].url,
          cachedAt: Number(res.headers.get('x-cached-at')) || 0,
          size: Number(res.headers.get('x-size')) || 0,
        });
      }
      var toDelete = pickEvictions(entries, Date.now(), ttlDays, maxMb * MB);
      await Promise.all(toDelete.map(function (k) { return cache.delete(k); }));
    }

    async function handle(event, request, key) {
      var cache = await caches.open(CACHE_NAME);
      var cached = await cache.match(key);
      var fresh = cached && !isExpired(Number(cached.headers.get('x-cached-at')) || 0, Date.now(), ttlDays);
      if (fresh) return cached;

      try {
        var net = await fetch(request);
        if (net.status === 200 && net.type === 'cors') {
          var blob = await net.clone().blob();
          var headers = new Headers();
          headers.set('content-type', net.headers.get('content-type') || 'image/png');
          headers.set('x-cached-at', String(Date.now()));
          headers.set('x-size', String(blob.size));
          await cache.put(key, new Response(blob, { status: 200, headers: headers }));
          putCount++;
          if (putCount % trimEvery === 0) event.waitUntil(trim());
        }
        return net;
      } catch (err) {
        if (cached) return cached; // offline / gagal: pakai entri kedaluwarsa
        return Response.error();
      }
    }

    self.addEventListener('install', function () { self.skipWaiting(); });

    self.addEventListener('activate', function (event) {
      event.waitUntil(self.clients.claim().then(trim));
    });

    self.addEventListener('fetch', function (event) {
      var request = event.request;
      if (request.method !== 'GET') return;
      var key = cacheKey(request.url);
      if (key === null) return;
      event.respondWith(handle(event, request, key));
    });
  })();
}
