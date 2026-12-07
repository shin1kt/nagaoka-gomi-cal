// オフライン用の最小限の Service Worker。
// 常にネットワークを優先し（最新データを表示するため）、つながらない時だけ前回のキャッシュを返す。
const CACHE = 'nagaoka-gomi-cal-v1';

self.addEventListener('install', () => self.skipWaiting());

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  const url = new URL(req.url);
  // 同一オリジンの GET のみ（位置情報 API などの外部通信は触らない）。ics は購読アプリが直接取りに来るので対象外
  if (req.method !== 'GET' || url.origin !== self.location.origin || url.pathname.endsWith('.ics')) return;
  event.respondWith(
    fetch(req)
      .then((res) => {
        if (res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(req, copy));
        }
        return res;
      })
      .catch(() => caches.match(req).then((hit) => hit || Response.error())),
  );
});
