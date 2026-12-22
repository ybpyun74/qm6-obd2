// QM6 OBD2 v5.12 — 네트워크 우선(network-first) 캐시 · 구버전 캐시 자동 정리
const CACHE = 'qm6-obd2-v5.12';
const CORE = ['./', './index.html', './manifest.json', './icon.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE)
      .then((c) => Promise.all(CORE.map((url) =>
        // HTTP 캐시에 묶인 구버전 파일이 아닌 배포본을 받도록 reload 로 요청
        c.add(new Request(url, { cache: 'reload' })).catch(() => {})
      )))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  const req = e.request;
  // 네트워크 우선: 항상 최신 HTML/JS를 받고(HTTP 캐시도 건너뜀), 성공 시 캐시에 백업
  e.respondWith(
    fetch(req, { cache: 'no-store' })
      .then((res) => {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(req, copy)).catch(() => {});
        }
        return res;
      })
      .catch(() =>
        // 오프라인/네트워크 실패 시에만 캐시 폴백 (쿼리스트링 무시, 없으면 index.html)
        caches.match(req, { ignoreSearch: true })
          .then((r) => r || caches.match('./index.html'))
          .then((r) => r || caches.match('./'))
      )
  );
});
