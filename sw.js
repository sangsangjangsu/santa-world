// 산타월드 오프라인 캐시: 첫 실행 때 앱·모델·음악을 받아 두고 이후 캐시 우선으로 엽니다.
const CACHE = 'santaworld-v11.5';   // 바꿀 때마다 숫자 올리기 (index.html 은 이제 늘 네트워크 우선)
const CORE = ['./', 'index.html', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png', 'lib/trystero-nostr.js',
  'models/santa.glb', 'models/sleigh_lead.glb', 'models/sleigh_car.glb', 'models/elf.glb', 'models/village.glb', 'models/heart.glb', 'models/fishes.glb', 'models/town.glb', 'models/shop2.glb', 'models/deer.glb', 'models/cat.glb', 'models/props.glb', 'models/strawcat.glb', 'models/xtree.glb', 'models/snowbus.glb', 'models/busstop.glb', 'models/igloo1.glb', 'models/igloo2.glb', 'models/bear.glb', 'models/key_hate.glb', 'models/key_bus.glb', 'models/key_bear.glb', 'audio/mermaid_song.mp3', 'audio/cloud_bgm2.mp3', 'textures/sky_pano.jpg', 'audio/santa_merry_christmas.mp3'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const req = e.request; if (req.method !== 'GET' || req.headers.has('range')) return;
  const u = new URL(req.url);
  if (/\.(mp4|webm)$/i.test(u.pathname)) return;   // 영상은 브라우저가 직접 (사파리 range 요청)
  // 앱 화면(index.html)·NFT 목록·작품 목록·정보 파일·전시장 그림은 늘 새로 받아요 (오프라인일 때만 캐시)
  //   → 새 버전을 배포하면 다음에 열 때 바로 새 화면이 떠요
  if (u.origin === location.origin && (req.mode === 'navigate' || u.pathname === '/' || u.pathname.endsWith('.html') || u.pathname.endsWith('.js') && !u.pathname.startsWith('/lib/') || u.pathname.endsWith('.webmanifest') || u.pathname.endsWith('.json') || u.pathname.startsWith('/api/') || /\/gallery\//.test(u.pathname))) {
    e.respondWith(fetch(req).then(res => { if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); } return res; }).catch(() => caches.match(req)));
    return;
  }
  e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(res => {
    if (res.ok && (res.type === 'basic' || res.type === 'cors')) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
    return res;
  })));
});
