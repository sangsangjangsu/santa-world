// 📒 산타월드 수첩 (v5.8, 2026-12-16)
//   1) 📝 오늘의 작은 할 일: 매일 3가지가 바뀌어요. 하나에 별사탕 1개, 셋 다 하면 별사탕 5개 + 도장
//   2) 💌 편지 우체국: 이름 없이 따뜻한 한마디를 보내면, 다른 친구가 다음에 들어올 때 우체통에 도착해요
//      (서버 없이 Nostr 공개 릴레이에 'santaworld-letter' 꼬리표로 저장 · 거친 말·주소·전화번호는 못 보내요)
//   3) 📅 이벤트 달력: 날마다 작은 이벤트(오늘의 장소 · 하늘쇼 · 오로라 · 라이브 · 해돋이)와 출석 선물
// 게임 안 일(하트곰 쓰다듬기 등)은 index.html 의 dEvt('이름') 이 window.dailyEvt 로 알려 줘요.
(function () {
'use strict';
const U = window.__ui; if (!U || !U.eval) return;
const g = name => { try { return U.eval(name); } catch (e) { return null; } };
const starAdd = (k, why) => { const f = g('starAdd'); if (f) f(k, why); };
const toast = t => { const f = g('toast'); if (f) f(t); };
const say = (t, s) => { const f = g('say'); if (f) f(t, s); };
const sfx = n => { const f = g('sfx'); if (f) try { f(n); } catch (e) {} };
const burst = () => { const f = g('heartBurst'), P = U.P; if (f && P && window.THREE) try { f(P.pos.clone().add(new THREE.Vector3(0, 2, 0))); } catch (e) {} };
const goSpace = k => { const f = g('goSpace'); if (f) f(k); };
const zoneNow = () => { const f = g('zoneOf'); try { return f && U.P ? f(U.P.pos) : ''; } catch (e) { return ''; } };
const LS = {
  get(k, d) { try { const v = localStorage.getItem('santaworld.' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem('santaworld.' + k, JSON.stringify(v)); } catch (e) {} },
};
const pad = n => String(n).padStart(2, '0');
const dk = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const today = () => dk(new Date());
const qs = new URLSearchParams(location.search);
function rng(seed) { let h = 2166136261; for (const c of seed) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return () => { h += 0x6D2B79F5; let t = h; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/* ===================================================================== */
/*  📝 오늘의 작은 할 일                                                    */
/* ===================================================================== */
const TASKS = [
  { id: 'bear', ic: '🐻‍❄️', t: '순둥하트곰 쓰다듬기', go: 'bear', ev: 'bear' },
  { id: 'coffee', ic: '☕', t: '캠핑장 커피숍에서 따뜻한 한 모금', go: 'camp', ev: 'drink' },
  { id: 'eat', ic: '🍢', t: '가게 거리에서 간식 한 입', go: 'winter', ev: 'eat' },
  { id: 'boat', ic: '⛵', t: '눈꽃바다에 소망 종이배 띄우기', go: 'sea', ev: 'boat' },
  { id: 'fish', ic: '🎣', t: '얼음 낚시로 물고기 한 마리 낚기', go: 'camp', ev: 'fish' },
  { id: 'sculpt', ic: '⛄', t: '눈조각 하나 완성하기', go: 'gallery', ev: 'sculpt' },
  { id: 'hate', ic: '🗑️', t: '미움 쓰레기통에 미운 마음 던지기', go: 'winter', ev: 'hate' },
  { id: 'ride', ic: '🎢', t: '산타 썰매 롤러코스터 한 바퀴', go: 'dock', star: /썰매 한 바퀴/ },
  { id: 'sled', ic: '🛷', t: '겨울 놀이터 썰매 언덕 내려오기', go: 'winter', star: /썰매 언덕/ },
  { id: 'maze', ic: '❄️', t: '눈꽃 미로 탈출하기', go: 'maze', star: /미로/ },
  { id: 'spa', ic: '💗', t: '눈꽃하트탕에 놀러 가기', go: 'spa', zone: 'spa' },
  { id: 'museum', ic: '🖼️', t: '눈꽃미술관 구경하기', go: 'snowgal', zone: 'snowgal' },
  { id: 'cinema', ic: '🎬', t: '별빛 야외 상영관 들르기', go: 'cinema', zone: 'cinema' },
  { id: 'stage', ic: '🎤', t: '공룡소녀 무대 구경하기', go: 'stage', zone: 'stage' },
  { id: 'candy', ic: '🍭', t: '솜사탕 점핑장에서 통통 뛰기', go: 'candy', zone: 'candy' },
  { id: 'letter', ic: '💌', t: '우체국에서 따뜻한 한마디 보내기', ev: 'letter', tab: 'post' },
  { id: 'garden', ic: '🌱', t: '오두막 텃밭에 씨앗 심거나 물 주기', go: 'home', ev: 'garden' },
];
const TASK_N = 3, TASK_STAR = 1, ALL_STAR = 5;
function todayTasks(day = today()) {
  const r = rng('todo-' + day), pool = TASKS.slice(), out = [], gos = new Set();
  while (out.length < TASK_N && pool.length) { const t = pool.splice(Math.floor(r() * pool.length), 1)[0]; if (t.go && gos.has(t.go)) continue; if (t.id === 'garden' && !window.__home) continue; /* 오두막이 꺼져 있으면 빼요 */ out.push(t); if (t.go) gos.add(t.go); }
  return out;
}
let TD = LS.get('daily.todo', null);
function tdFresh() { const d = today(); if (!TD || TD.day !== d) { TD = { day: d, done: {}, all: false, place: false }; LS.set('daily.todo', TD); } return TD; }
const stamps = () => LS.get('daily.stamps', []);
let busy = false;
function taskDone(t) {
  tdFresh(); if (TD.done[t.id]) return; TD.done[t.id] = 1; LS.set('daily.todo', TD);
  busy = true; try { starAdd(TASK_STAR, `📝 오늘의 할 일 · ${t.t}`); } finally { busy = false; }
  const list = todayTasks(), n = list.filter(x => TD.done[x.id]).length;
  if (n >= list.length && !TD.all) {
    TD.all = true; LS.set('daily.todo', TD); const s = stamps(); if (!s.includes(TD.day)) { s.push(TD.day); LS.set('daily.stamps', s.slice(-400)); }
    setTimeout(() => { busy = true; try { starAdd(ALL_STAR, '오늘의 할 일 다 했어요! 🐾 도장 쾅'); } finally { busy = false; } burst(); sfx('portal'); say('오늘의 작은 할 일을 모두 해냈구나! 수첩에 도장을 쾅 찍어 줄게. 호호호!', 4.5); }, 1300);
  } else setTimeout(() => toast(`📝 오늘의 할 일 ${n}/${list.length} · ${t.ic} ${t.t} 완료!`), 2800);
  refresh();
}
function onEvt(name, x) {
  if (busy) return; tdFresh();
  for (const t of todayTasks()) {
    if (TD.done[t.id]) continue;
    if ((t.ev && t.ev === name) || (t.zone && name === 'zone' && x === t.zone) || (t.star && name === 'star' && t.star.test(String(x || '')))) taskDone(t);
  }
  if (name === 'zone' && x) placeCheck(x);
}
window.dailyEvt = onEvt;

/* ===================================================================== */
/*  📅 이벤트 달력 · 출석 선물 · 오늘의 장소                                 */
/* ===================================================================== */
const PLACES = [
  { go: 'bear', z: 'bear', ic: '🐻‍❄️', nm: '순둥하트곰 숲', why: '하트곰이 오늘따라 새근새근 깊이 자요' },
  { go: 'camp', z: 'camp', ic: '🏕️', nm: '별빛 캠핑장', why: '모닥불이 유난히 따뜻한 날이에요' },
  { go: 'sea', z: 'sea', ic: '🌊', nm: '눈꽃바다', why: '파도 소리가 포근한 날이에요' },
  { go: 'kite', z: 'kite', ic: '🪁', nm: '연날리기 언덕', why: '바람이 연 날리기 딱 좋아요' },
  { go: 'spa', z: 'spa', ic: '💗', nm: '눈꽃하트탕', why: '하트탕 물이 딱 알맞게 따뜻해요' },
  { go: 'snowgal', z: 'snowgal', ic: '🖼️', nm: '눈꽃미술관', why: '그림들이 반짝반짝 빛나는 날이에요' },
  { go: 'candy', z: 'candy', ic: '🍭', nm: '솜사탕 점핑장', why: '솜사탕이 더 폭신폭신해요' },
  { go: 'winter', z: 'winter', ic: '⛸️', nm: '겨울 놀이터', why: '썰매 언덕 눈이 매끈매끈해요' },
  { go: 'cinema', z: 'cinema', ic: '🎬', nm: '별빛 야외 상영관', why: '친구랑 영화 보기 좋은 날이에요' },
  { go: 'maze', z: 'maze', ic: '❄️', nm: '눈꽃 미로', why: '미로 구석에 반짝이는 게 숨어 있을지도' },
  { go: 'gallery', z: 'gallery', ic: '⛄', nm: '눈조각 체험장', why: '눈이 뭉치기 딱 좋은 날이에요' },
  { go: 'stage', z: 'stage', ic: '🎤', nm: '공룡소녀 무대', why: '공룡소녀가 무대 옆에서 꾸벅꾸벅 졸아요' },
];
const PLACE_STAR = 2;
function placeOf(d) { // 특별한 날은 장소가 정해져 있어요
  const m = d.getMonth() + 1, dd = d.getDate(), P = k => PLACES.find(p => p.go === k);
  if (m === 12 && dd === 17) return Object.assign({}, P('bear'), { why: '오후 3시에 하트곰이 오로라 사이로 선물을 들고 와요' });
  if (m === 12 && dd === 24) return Object.assign({}, P('stage'), { why: '밤 10시 공룡소녀 크리스마스 라이브!' });
  if (m === 12 && dd === 25) return Object.assign({}, P('stage'), { why: '낮 12시 25분 공룡소녀 앵콜 공연! 친구들도 다 같이 노래해요' });
  if (m === 1 && dd === 1) return Object.assign({}, P('sea'), { why: '새해 첫 해가 눈꽃바다에서 떠올라요' });
  const r = rng('place-' + dk(d)); return PLACES[Math.floor(r() * PLACES.length)];
}
function placeCheck(z) {
  const p = placeOf(new Date()); if (z !== p.z || TD.place) return;
  TD.place = true; LS.set('daily.todo', TD);
  busy = true; try { starAdd(PLACE_STAR, `📅 오늘의 장소 ${p.nm}`); } finally { busy = false; } refresh();
}
const SPECIAL = { '12-24': [10, '🎄 크리스마스 이브 선물'], '12-25': [10, '🎅 메리 크리스마스 선물'], '12-31': [7, '🔔 올해 마지막 날 선물'], '1-1': [10, '🌅 새해 첫날 선물'] };
const GIFTS = ['따끈한 코코아 한 잔', '산타 할아버지 쿠키', '반짝이 별사탕 주머니', '폭신한 털장갑', '눈송이 스티커', '딸기 솜사탕', '루돌프 코 사탕', '하트곰 꿀 한 스푼', '모닥냥 발바닥 도장', '눈꽃 리본'];
function giftOf(d) {
  const sp = SPECIAL[`${d.getMonth() + 1}-${d.getDate()}`]; const r = rng('gift-' + dk(d));
  return sp ? { n: sp[0], nm: sp[1] } : { n: 3, nm: GIFTS[Math.floor(r() * GIFTS.length)] };
}
const attend = () => LS.get('daily.attend', []);
function streakNow() { const a = new Set(attend()); let n = 0; const d = new Date(); while (a.has(dk(d))) { n++; d.setDate(d.getDate() - 1); } return n; }
function claimGift() {
  const d = new Date(), k = dk(d), a = attend(); if (a.includes(k)) return;
  a.push(k); LS.set('daily.attend', a.slice(-400));
  const gft = giftOf(d), st = streakNow(), bonus = st > 0 && st % 7 === 0 ? 5 : 0;
  busy = true; try { starAdd(gft.n + bonus, `🎁 출석 선물 · ${gft.nm}${bonus ? ` · ${st}일 연속 +${bonus}` : ''}`); } finally { busy = false; }
  burst(); sfx('portal'); refresh();
}
// 그날 열리는 일 (한국 시간 기준)
function eventsOn(d) {
  const m = d.getMonth() + 1, dd = d.getDate(), y = d.getFullYear(), out = [];
  const after = (mm, ddd) => (y > 2026) || (y === 2026 && (m > mm || (m === mm && dd >= ddd)));
  if (m === 12 && dd === 17 && y === 2026) out.push(['🌌', '오후 3:00', '핑크 오로라 · 하트곰 선물 인사']);
  if (m === 12 && dd === 24) out.push(['🦖', '밤 10:00', '공룡소녀 크리스마스 라이브']);
  if (m === 12 && dd === 25) out.push(['🦖', '낮 12:25', '공룡소녀 앵콜 공연 · 친구들과 다 같이 「산타할아버지는 모르신대」']);
  if (after(12, 25)) out.push(['🦖', '밤 7:00', '공룡소녀 공연 · Tiny Infinity + 친구들과 다 같이 「산타할아버지는 모르신대」']);
  out.push(['🎆', '밤 11:00', '하늘쇼 (폭죽 · 드론 · 썰매 홀로그램)']);
  if (after(12, 18)) out.push(['🌌', '밤 11:05', '핑크 오로라 · 하트곰 인사']);
  if (m === 12 && dd === 25) out.push(['🎄', '하루 종일', '메리 크리스마스! 출석 선물 별사탕 10개']);
  if (m === 12 && dd === 31) out.push(['🔔', '하루 종일', '올해 마지막 날 · 소망 종이배 띄우기']);
  if (m === 1 && dd === 1) out.push(['🌅', '해 뜰 때', '새해 첫 해돋이 (눈꽃바다)']);
  return out;
}
const dayMark = d => { const m = d.getMonth() + 1, dd = d.getDate(); return m === 12 && dd === 24 ? '🦖' : m === 12 && dd === 25 ? '🎄' : m === 12 && dd === 31 ? '🔔' : m === 1 && dd === 1 ? '🌅' : m === 12 && dd === 17 ? '🌌' : ''; };

/* ===================================================================== */
/*  💌 편지 우체국 (Nostr 공개 릴레이)                                      */
/* ===================================================================== */
const RELAYS = ['wss://nos.lol', 'wss://relay.damus.io', 'wss://relay.primal.net', 'wss://nostr.mom'];
const LTAG = 'santaworld-letter', LMAX = 60, SEND_PER_DAY = 3, GET_PER_DAY = 3;
const PAPERS = [['#fff1f4', '#e0608f', '💗'], ['#eef8ff', '#4a90d0', '❄️'], ['#fff8e0', '#c8902a', '⭐'], ['#effbef', '#3f9a5c', '🎄']];
const BAD = /(바\s*보|멍\s*청|못\s*생|돼\s*지|찌\s*질|짜\s*증|저\s*리\s*가|ㄲ\s*ㅈ|ㅗ|씨\s*발|시\s*발|ㅅ\s*ㅂ|ㅆ\s*ㅂ|병\s*신|ㅂ\s*ㅅ|개\s*새|개\s*색|좆|존\s*나|졸\s*라|미친|ㅁ\s*ㅊ|꺼\s*져|닥\s*쳐|죽\s*어|죽\s*을|뒤\s*져|자\s*살|섹\s*스|야\s*동|변\s*태|찐\s*따|한\s*남|김\s*치\s*녀|fuck|shit|bitch|sex|porn|kill|nigg|dick|pussy|asshole)/i;
const LINK = /(https?:|www\.|\.(com|net|org|kr|io|me|gg|ly|xyz)\b|@\w|t\.me|카톡|오픈채팅|텔레그램|\d[\d\s-]{6,}\d)/i;
const okText = t => t && t.length <= LMAX + 10 && !BAD.test(t) && !LINK.test(t);
const SANTA_LETTERS = [
  '오늘도 여기까지 와 줘서 고마워. 너는 생각보다 훨씬 잘하고 있어 🎄',
  '따뜻한 코코아처럼 오늘 밤 마음이 포근하길 바라 ☕',
  '힘든 날엔 하트곰 배 위에 누워서 눈 구경 하자. 괜찮아질 거야 🐻‍❄️',
  '너의 웃음이 누군가의 크리스마스 선물이 된대 🎁',
  '천천히 가도 괜찮아. 눈사람도 한 번에 굴려지지 않잖아 ⛄',
  '올해 정말 수고 많았어. 새해엔 더 행복하길 바랄게 🌅',
  '반짝이는 별처럼, 너도 누군가에게 길잡이야 ⭐',
  '오늘 하루 중 좋았던 일 하나만 떠올려 봐. 그거면 충분해 💗',
];
let post = { sk: LS.get('post.sk', ''), inbox: LS.get('post.inbox', []), seen: LS.get('post.seen', []), sent: LS.get('post.sent', []), block: LS.get('post.block', []), got: LS.get('post.got', { day: '', n: 0 }), paper: 0, fresh: 0 };
let nlib = null;
async function lib() { if (!nlib) nlib = await import('./lib/nostr-sign.js'); return nlib; }
async function keys() {
  const L = await lib();
  if (!/^[0-9a-f]{64}$/.test(post.sk)) { post.sk = L.bytesToHex(L.schnorr.utils.randomPrivateKey()); LS.set('post.sk', post.sk); }
  return { sk: post.sk, pk: L.bytesToHex(L.schnorr.getPublicKey(post.sk)) };
}
async function signEv(ev) {
  const L = await lib(), k = await keys(); ev.pubkey = k.pk;
  const ser = JSON.stringify([0, ev.pubkey, ev.created_at, ev.kind, ev.tags, ev.content]);
  ev.id = L.bytesToHex(L.sha256(new TextEncoder().encode(ser)));
  ev.sig = L.bytesToHex(L.schnorr.sign(ev.id, k.sk)); return ev;
}
async function verifyEv(ev) {
  try { const L = await lib(); const ser = JSON.stringify([0, ev.pubkey, ev.created_at, ev.kind, ev.tags, ev.content]);
    if (L.bytesToHex(L.sha256(new TextEncoder().encode(ser))) !== ev.id) return false; return L.schnorr.verify(ev.sig, ev.id, ev.pubkey); } catch (e) { return false; }
}
const relayList = () => { const r = qs.get('postRelay'); return r && /^wss?:\/\//.test(r) ? [r] : RELAYS; };
function relaySend(ev) {
  return Promise.all(relayList().map(url => new Promise(res => {
    let ws, done = false; const fin = ok => { if (done) return; done = true; try { ws && ws.close(); } catch (e) {} res(ok); };
    try { ws = new WebSocket(url); } catch (e) { return res(false); }
    ws.onopen = () => ws.send(JSON.stringify(['EVENT', ev]));
    ws.onmessage = m => { try { const d = JSON.parse(m.data); if (d[0] === 'OK' && d[1] === ev.id) fin(!!d[2]); } catch (e) {} };
    ws.onerror = () => fin(false); setTimeout(() => fin(false), 7000);
  }))).then(a => a.some(Boolean));
}
function relayFetch() {
  const since = Math.floor(Date.now() / 1000) - 45 * 86400, got = new Map();
  return Promise.all(relayList().map(url => new Promise(res => {
    let ws, done = false; const sub = 'sw' + Math.random().toString(36).slice(2, 8); const fin = () => { if (done) return; done = true; try { ws.send(JSON.stringify(['CLOSE', sub])); ws.close(); } catch (e) {} res(); };
    try { ws = new WebSocket(url); } catch (e) { return res(); }
    ws.onopen = () => ws.send(JSON.stringify(['REQ', sub, { kinds: [1], '#t': [LTAG], since, limit: 150 }]));
    ws.onmessage = m => { try { const d = JSON.parse(m.data); if (d[0] === 'EVENT' && d[1] === sub && d[2] && d[2].id) got.set(d[2].id, d[2]); else if (d[0] === 'EOSE' && d[1] === sub) fin(); } catch (e) {} };
    ws.onerror = fin; setTimeout(fin, 8000);
  }))).then(() => [...got.values()]);
}
function lsPost() { LS.set('post.inbox', post.inbox.slice(0, 60)); LS.set('post.seen', post.seen.slice(-600)); LS.set('post.sent', post.sent.slice(0, 40)); LS.set('post.block', post.block.slice(-200)); LS.set('post.got', post.got); }
function deliver(list) { // 하루 GET_PER_DAY 통까지 우체통에 도착
  const d = today(); if (post.got.day !== d) post.got = { day: d, n: 0 };
  let n = 0;
  for (const L of list) { if (post.got.n >= GET_PER_DAY) break; post.inbox.unshift(L); post.seen.push(L.id); post.got.n++; n++; }
  if (n) { post.fresh += n; lsPost(); refresh(); }
  return n;
}
let fetching = null;
async function checkMail(quiet) {
  if (fetching) return fetching;
  fetching = (async () => {
    let fresh = [];
    try {
      const me = (await keys()).pk, seen = new Set(post.seen), blk = new Set(post.block);
      const evs = await relayFetch();
      for (const ev of evs.sort(() => Math.random() - .5)) {
        if (seen.has(ev.id) || ev.pubkey === me || blk.has(ev.pubkey) || ev.kind !== 1) continue;
        if (!(ev.tags || []).some(t => t[0] === 't' && t[1] === LTAG) || !(ev.tags || []).some(t => t[0] === 'client' && t[1] === 'santaworld')) continue;
        const text = String(ev.content || '').trim(); if (!okText(text)) continue;
        if (!(await verifyEv(ev))) continue;
        const pp = (ev.tags.find(t => t[0] === 'paper') || [])[1] | 0;
        fresh.push({ id: ev.id, pk: ev.pubkey, text, p: Math.max(0, Math.min(PAPERS.length - 1, pp)), t: ev.created_at * 1000, from: 'friend' });
        if (fresh.length >= 12) break;
      }
    } catch (e) { console.warn('편지 우체국', e); }
    let n = deliver(fresh);
    // 친구 편지가 없는 날엔 산타 우체부가 한 통 (우체통이 비지 않게)
    const d = today();
    if (!n && post.got.n === 0 && LS.get('post.santaDay', '') !== d) {
      LS.set('post.santaDay', d); const r = rng('santa-' + d); const text = SANTA_LETTERS[Math.floor(r() * SANTA_LETTERS.length)];
      n = deliver([{ id: 'santa-' + d, text, p: Math.floor(r() * PAPERS.length), t: Date.now(), from: 'santa' }]);
    }
    if (n && !quiet) toast(`💌 우체통에 편지 ${n}통이 도착했어요 · 📒 수첩 → 우체국`);
    fetching = null; return n;
  })();
  return fetching;
}
async function sendLetter(text) {
  text = text.replace(/\s+/g, ' ').trim().slice(0, LMAX);
  if (!text) return '한마디를 적어 주세요 ✍️';
  if (!okText(text)) return '따뜻한 말만 보낼 수 있어요 (거친 말 · 주소 · 전화번호는 안 돼요) 💗';
  const d = today(), sentToday = post.sent.filter(s => dk(new Date(s.t)) === d).length;
  if (sentToday >= SEND_PER_DAY) return `편지는 하루에 ${SEND_PER_DAY}통까지 보낼 수 있어요. 내일 또 써 주세요 💌`;
  const ev = await signEv({ kind: 1, created_at: Math.floor(Date.now() / 1000), tags: [['t', LTAG], ['client', 'santaworld'], ['paper', String(post.paper)]], content: text });
  const ok = await relaySend(ev);
  if (!ok) return '앗, 우체국 연결이 잠깐 끊겼어요. 조금 뒤에 다시 보내 주세요';
  post.sent.unshift({ id: ev.id, text, p: post.paper, t: Date.now() }); post.seen.push(ev.id); lsPost();
  onEvt('letter'); return '';
}

/* ===================================================================== */
/*  화면: 오른쪽 위 📒 수첩 버튼 + 수첩 창 (할 일 · 우체국 · 달력)              */
/* ===================================================================== */
const css = document.createElement('style');
css.textContent = `
#noteBtn{position:relative}
#noteBtn .ndot{position:absolute;top:-3px;right:-3px;width:11px;height:11px;border-radius:50%;background:#ff2e4d;box-shadow:0 0 0 2px #fff,0 0 6px rgba(255,46,77,.8);display:none;pointer-events:none}
#noteBtn.has .ndot{display:block}
#noteDlg{position:fixed;inset:0;z-index:60;display:grid;place-items:center;background:rgba(20,8,10,.45);padding:calc(env(safe-area-inset-top,0px) + 10px) 10px calc(env(safe-area-inset-bottom,0px) + 10px)}
#noteDlg[hidden]{display:none}
#noteDlg .nb{width:min(440px,100%);max-height:min(640px,100%);display:flex;flex-direction:column;background:#fff6ea;color:#4a2326;font-family:var(--body);box-shadow:0 -4px 0 #2b1416,0 4px 0 #2b1416,-4px 0 0 #2b1416,4px 0 0 #2b1416,0 12px 30px rgba(0,0,0,.45);border-radius:2px;overflow:hidden}
#noteDlg .nbHead{display:flex;align-items:center;gap:8px;padding:12px 12px 8px;background:#f2584a;color:#fff}
#noteDlg .nbHead h2{margin:0;flex:1;font:700 22px/1 'Gaegu',var(--display);letter-spacing:.02em}
#noteDlg .nbX{width:32px;height:32px;border:0;background:#fff;color:#2b1416;font:700 16px/1 var(--body);cursor:pointer;box-shadow:0 -2px 0 #2b1416,0 2px 0 #2b1416,-2px 0 0 #2b1416,2px 0 0 #2b1416}
#noteDlg .nbTabs{display:flex;gap:6px;padding:8px 10px 0;background:#f2584a}
#noteDlg .nbTabs button{flex:1;border:0;padding:8px 4px 9px;font:700 14px/1.1 var(--body);background:#ffd8cf;color:#7a2a22;cursor:pointer;position:relative}
#noteDlg .nbTabs button.on{background:#fff6ea;color:#2b1416}
#noteDlg .nbTabs button i{position:absolute;top:3px;right:5px;width:8px;height:8px;border-radius:50%;background:#ff2e4d;display:none}
#noteDlg .nbTabs button.has i{display:block}
#noteDlg .nbBody{overflow:auto;padding:12px 14px 16px;-webkit-overflow-scrolling:touch}
#noteDlg h3{margin:4px 0 8px;font:700 19px/1.15 'Gaegu',var(--display);color:#c8434f}
#noteDlg p.sub{margin:0 0 10px;font-size:13px;color:#8a5a50;line-height:1.45}
#noteDlg .task{display:flex;align-items:center;gap:10px;padding:10px;margin:0 0 8px;background:#fff;box-shadow:0 0 0 2px #f1d6c8}
#noteDlg .task .ic{font-size:24px;width:30px;text-align:center}
#noteDlg .task .tx{flex:1;font-size:14px;line-height:1.35}
#noteDlg .task .tx small{display:block;color:#a07a6a;font-size:11.5px}
#noteDlg .task.done{background:#f3fff4;box-shadow:0 0 0 2px #bfe8c8}
#noteDlg .task.done .tx{color:#3f7a4c;text-decoration:line-through;text-decoration-color:rgba(63,122,76,.5)}
#noteDlg .go{border:0;padding:7px 10px;font:700 12px/1 var(--body);background:#ffe1cc;color:#2b1416;cursor:pointer;white-space:nowrap;box-shadow:0 -2px 0 #2b1416,0 2px 0 #2b1416,-2px 0 0 #2b1416,2px 0 0 #2b1416}
#noteDlg .go.red{background:#f2584a;color:#fff}
#noteDlg .go:disabled{opacity:.5;cursor:default}
#noteDlg .ok{font-size:20px}
#noteDlg .bar{height:12px;background:#f1d6c8;margin:4px 0 12px;position:relative}
#noteDlg .bar i{position:absolute;inset:0 auto 0 0;background:repeating-linear-gradient(90deg,#f2584a 0 10px,#ff7a6a 10px 12px)}
#noteDlg .stampBig{float:right;margin:-4px 0 0 8px;width:62px;height:62px;border-radius:50%;border:3px solid #e03a4a;color:#e03a4a;display:grid;place-items:center;font:700 15px/1.05 'Gaegu',var(--display);text-align:center;transform:rotate(-12deg);opacity:.9}
#noteDlg .ncard{padding:10px 12px;margin:0 0 10px;background:#fff;box-shadow:0 0 0 2px #f1d6c8}
#noteDlg .letter{padding:12px 14px 10px;margin:0 0 10px;position:relative;font-family:'Gaegu','Nanum Pen Script',var(--body);font-size:19px;line-height:1.35;box-shadow:0 0 0 2px var(--lc),0 3px 0 2px rgba(0,0,0,.06)}
#noteDlg .letter .meta{display:flex;align-items:center;gap:6px;margin-top:6px;font:12px/1.2 var(--body);color:#8a6a60}
#noteDlg .letter .meta span{flex:1}
#noteDlg .letter .meta button{border:0;background:none;cursor:pointer;font:12px/1 var(--body);color:#8a6a60;padding:4px}
#noteDlg .letter.new::after{content:"NEW";position:absolute;top:-7px;right:8px;background:#ff2e4d;color:#fff;font:700 10px/1 var(--body);padding:3px 5px}
#noteDlg textarea{width:100%;box-sizing:border-box;min-height:76px;resize:none;border:0;padding:10px 12px;font:19px/1.35 'Gaegu','Nanum Pen Script',var(--body);color:#4a2326;box-shadow:0 0 0 2px var(--lc,#e0608f);background:var(--lb,#fff1f4)}
#noteDlg .papers{display:flex;gap:8px;margin:8px 0}
#noteDlg .papers button{width:34px;height:34px;border:0;cursor:pointer;font-size:16px;box-shadow:0 0 0 2px #ddd}
#noteDlg .papers button.on{box-shadow:0 0 0 3px #2b1416}
#noteDlg .row{display:flex;align-items:center;gap:8px}
#noteDlg .row .cnt{flex:1;font-size:12px;color:#a07a6a}
#noteDlg .msg{min-height:18px;font-size:12.5px;color:#c8434f;margin:6px 0 0}
#noteDlg .cal{display:grid;grid-template-columns:repeat(7,1fr);gap:4px;margin:6px 0 10px}
#noteDlg .cal b{font-size:11px;text-align:center;color:#a07a6a;font-weight:700}
#noteDlg .cal b:first-child{color:#e0608f}
#noteDlg .cal button{aspect-ratio:1/1.05;border:0;padding:3px 0 0;background:#fff;color:#4a2326;font:700 12px/1 var(--body);cursor:pointer;position:relative;display:flex;flex-direction:column;align-items:center;gap:1px;box-shadow:0 0 0 1px #f1d6c8;min-width:0}
#noteDlg .cal button.out{visibility:hidden}
#noteDlg .cal button.today{box-shadow:0 0 0 3px #f2584a}
#noteDlg .cal button.sel{background:#ffe9e2}
#noteDlg .cal button .e{font-size:13px;line-height:1.1;min-height:14px}
#noteDlg .cal button .s{font-size:10px;line-height:1;min-height:10px;letter-spacing:-1px}
#noteDlg .calHead{display:flex;align-items:center;gap:8px}
#noteDlg .calHead h3{flex:1;margin:0;text-align:center}
#noteDlg .ev{display:flex;gap:8px;padding:5px 0;font-size:13.5px;border-bottom:1px dashed #f1d6c8}
#noteDlg .ev:last-child{border-bottom:0}
#noteDlg .ev .t{min-width:62px;color:#c8434f;font-weight:700}
#noteDlg .legend{font-size:11.5px;color:#a07a6a;margin:-4px 0 10px}
@media (max-width:700px) and (orientation:portrait), (max-width:520px){
  #noteBtn::after{content:"수첩"}
  #noteDlg .nb{max-height:100%}
  #noteDlg .nbHead h2{font-size:20px}
}`;
document.head.appendChild(css);

const btn = document.createElement('button'); btn.className = 'btn'; btn.id = 'noteBtn'; btn.type = 'button'; btn.dataset.ic = '📒'; btn.setAttribute('aria-label', '수첩: 오늘의 할 일 · 우체국 · 달력'); btn.textContent = '📒 수첩';
try { const PXI = g('PXI'); if (PXI && !PXI.note) PXI.note = { p: { k: '#2b1416', r: '#f2584a', R: '#c8434f', w: '#fff6ea', y: '#ffd400', p: '#ff7aa8' }, r: [
  '............',
  '.kkkkkkkkkk.',
  '.kRrrrrrrrk.',
  '.kRrwwwwwrk.',
  '.kRrwkkkwrk.',
  '.kRrwwwwwrk.',
  '.kRrrrrrrrk.',
  '.kRrrpprprk.',
  '.kRrrpppprk.',
  '.kRrrrpprrk.',
  '.kkkkkkkkkk.',
  '............'] }; const pl = g('pxLabel'); if (pl) pl(btn, 'note', '수첩'); } catch (e) {}
const dot = document.createElement('span'); dot.className = 'ndot'; btn.appendChild(dot);
{ const ref = document.getElementById('nftBtn'), tr = document.getElementById('tr'); if (ref && ref.parentNode) ref.parentNode.insertBefore(btn, ref); else if (tr) tr.appendChild(btn); }

const dlg = document.createElement('section'); dlg.id = 'noteDlg'; dlg.hidden = true; dlg.setAttribute('role', 'dialog'); dlg.setAttribute('aria-label', '산타월드 수첩');
dlg.innerHTML = `<div class="nb"><div class="nbHead"><h2>📒 산타월드 수첩</h2><button class="nbX" type="button" aria-label="닫기">✕</button></div>
<div class="nbTabs"><button type="button" data-t="todo">📝 할 일<i></i></button><button type="button" data-t="post">💌 우체국<i></i></button><button type="button" data-t="cal">📅 달력<i></i></button></div>
<div class="nbBody"></div></div>`;
document.body.appendChild(dlg);
const body = dlg.querySelector('.nbBody');
let tab = 'todo', calM = null, calSel = null, draft = '';
dlg.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Escape') close(); });
dlg.addEventListener('click', e => { if (e.target === dlg) close(); });
dlg.querySelector('.nbX').addEventListener('click', () => close());
dlg.querySelectorAll('.nbTabs button').forEach(b => b.addEventListener('click', () => { tab = b.dataset.t; if (tab === 'post') checkMail(true); render(); }));
btn.addEventListener('click', () => (dlg.hidden ? open() : close()));
function open(t) { if (t) tab = t; dlg.hidden = false; render(); sfx('jump'); }
function close() { if (tab === 'post' && post.fresh) { post.fresh = 0; } dlg.hidden = true; const c = document.querySelector('canvas'); if (c) c.focus(); refresh(); }
window.openNote = open;

function badge() {
  tdFresh(); const gift = !attend().includes(today()), mail = post.fresh > 0;
  const todo = todayTasks().some(t => !TD.done[t.id]);
  btn.classList.toggle('has', gift || mail);
  const tb = k => dlg.querySelector(`.nbTabs [data-t="${k}"]`);
  tb('cal').classList.toggle('has', gift); tb('post').classList.toggle('has', mail); tb('todo').classList.toggle('has', todo && false);
}
function refresh() { badge(); if (!dlg.hidden) render(); }
function render() {
  dlg.querySelectorAll('.nbTabs button').forEach(b => b.classList.toggle('on', b.dataset.t === tab));
  if (tab === 'todo') renderTodo(); else if (tab === 'post') renderPost(); else renderCal();
  badge();
}
function renderTodo() {
  tdFresh(); const list = todayTasks(), n = list.filter(t => TD.done[t.id]).length, d = new Date(), pl = placeOf(d);
  body.innerHTML = `${TD.all ? '<div class="stampBig">참<br>잘했어요</div>' : ''}<h3>오늘의 작은 할 일 · ${d.getMonth() + 1}월 ${d.getDate()}일</h3>
  <p class="sub">매일 3가지가 바뀌어요. 하나에 별사탕 ${TASK_STAR}개, 셋 다 하면 별사탕 ${ALL_STAR}개와 🐾 도장!</p>
  <div class="bar" aria-label="${n}/${list.length}"><i style="width:${n / list.length * 100}%"></i></div>
  ${list.map(t => `<div class="task ${TD.done[t.id] ? 'done' : ''}"><span class="ic">${t.ic}</span><span class="tx">${esc(t.t)}<small>${TD.done[t.id] ? '했어요! 별사탕 +' + TASK_STAR : '별사탕 +' + TASK_STAR}</small></span>${TD.done[t.id] ? '<span class="ok">✅</span>' : t.tab ? `<button class="go" data-tab="${t.tab}">쓰러 가기</button>` : t.go ? `<button class="go" data-go="${t.go}">가 보기</button>` : ''}</div>`).join('')}
  <h3 style="margin-top:14px">📅 오늘의 장소</h3>
  <div class="task ${TD.place ? 'done' : ''}"><span class="ic">${pl.ic}</span><span class="tx">${esc(pl.nm)}에 들르기<small>${esc(pl.why)} · 별사탕 +${PLACE_STAR}</small></span>${TD.place ? '<span class="ok">✅</span>' : `<button class="go" data-go="${pl.go}">가 보기</button>`}</div>
  <p class="sub">모은 도장: 🐾 ${stamps().length}개 · 출석 ${attend().length}일 (연속 ${streakNow()}일)</p>`;
  wireGo();
}
function wireGo() {
  body.querySelectorAll('[data-go]').forEach(b => b.addEventListener('click', () => { close(); goSpace(b.dataset.go); }));
  body.querySelectorAll('[data-tab]').forEach(b => b.addEventListener('click', () => { tab = b.dataset.tab; render(); }));
}
const ago = t => { const s = (Date.now() - t) / 1000; return s < 3600 ? `${Math.max(1, Math.round(s / 60))}분 전` : s < 86400 ? `${Math.round(s / 3600)}시간 전` : `${Math.round(s / 86400)}일 전`; };
function renderPost() {
  const [lb, lc] = PAPERS[post.paper]; const sentToday = post.sent.filter(s => dk(new Date(s.t)) === today()).length;
  const fresh = post.fresh;
  body.innerHTML = `<h3>💌 편지 우체국</h3>
  <p class="sub">이름 없이 따뜻한 한마디를 보내요. 산타월드에 놀러 온 다른 친구의 우체통에 다음에 들어올 때 도착해요.</p>
  <div style="--lc:${lc};--lb:${lb}"><textarea maxlength="${LMAX}" placeholder="오늘도 수고했어. 따뜻한 밤 보내 🎄" aria-label="보낼 한마디"></textarea></div>
  <div class="papers">${PAPERS.map((p, i) => `<button type="button" data-p="${i}" class="${i === post.paper ? 'on' : ''}" style="background:${p[0]}" aria-label="편지지 ${i + 1}">${p[2]}</button>`).join('')}</div>
  <div class="row"><span class="cnt"><b class="len">0</b>/${LMAX} · 오늘 ${sentToday}/${SEND_PER_DAY}통</span><button class="go red send" type="button">💌 이름 없이 보내기</button></div>
  <p class="msg" aria-live="polite"></p>
  <h3 style="margin-top:12px">📮 내 우체통 (${post.inbox.length})</h3>
  ${post.inbox.length ? post.inbox.map((L, i) => { const [b, c] = PAPERS[L.p | 0] || PAPERS[0]; return `<div class="letter ${i < fresh ? 'new' : ''}" style="--lc:${c};background:${b}">${esc(L.text)}<div class="meta"><span>${L.from === 'santa' ? '🎅 산타 우체부가 전해 준 편지' : '💌 이름 모를 친구'} · ${ago(L.t)}</span>${L.from === 'santa' ? '' : `<button type="button" data-hide="${i}" title="안 보이게 하기">🚫 숨기기</button>`}<button type="button" data-like="${i}">${L.like ? '💗' : '🤍'}</button></div></div>`; }).join('') : '<p class="sub">아직 도착한 편지가 없어요. 내일 다시 열어 보세요!</p>'}
  ${post.sent.length ? `<h3 style="margin-top:12px">✉️ 내가 보낸 편지 (${post.sent.length})</h3>${post.sent.slice(0, 6).map(L => { const [b, c] = PAPERS[L.p | 0] || PAPERS[0]; return `<div class="letter" style="--lc:${c};background:${b};opacity:.85">${esc(L.text)}<div class="meta"><span>${ago(L.t)} 보냄</span></div></div>`; }).join('')}` : ''}`;
  const ta = body.querySelector('textarea'), len = body.querySelector('.len'), msg = body.querySelector('.msg'), send = body.querySelector('.send');
  ta.value = draft; len.textContent = ta.value.length;
  ta.addEventListener('input', () => { draft = ta.value; len.textContent = ta.value.length; msg.textContent = ''; });
  body.querySelectorAll('[data-p]').forEach(b => b.addEventListener('click', () => { post.paper = +b.dataset.p; render(); }));
  send.addEventListener('click', async () => {
    send.disabled = true; msg.style.color = '#8a5a50'; msg.textContent = '우체부가 편지를 들고 가는 중… 🛷';
    let err; try { err = await sendLetter(ta.value); } catch (e) { console.warn(e); err = '앗, 보내지 못했어요. 조금 뒤에 다시 해 주세요'; }
    if (err) { msg.style.color = '#c8434f'; msg.textContent = err; send.disabled = false; return; }
    draft = ''; sfx('portal'); burst(); toast('💌 편지를 보냈어요! 다른 친구의 우체통에 곧 도착해요'); render();
    const m2 = body.querySelector('.msg'); if (m2) { m2.style.color = '#3f9a5c'; m2.textContent = '보냈어요! 누군가 오늘 밤 이 편지를 읽고 웃을 거예요 💗'; }
  });
  body.querySelectorAll('[data-like]').forEach(b => b.addEventListener('click', () => { const L = post.inbox[+b.dataset.like]; L.like = !L.like; lsPost(); render(); }));
  body.querySelectorAll('[data-hide]').forEach(b => b.addEventListener('click', () => { const i = +b.dataset.hide, L = post.inbox[i]; if (L.pk) post.block.push(L.pk); post.inbox.splice(i, 1); lsPost(); toast('🚫 이 친구의 편지는 이제 안 보여요'); render(); }));
  if (fresh) { post.fresh = 0; setTimeout(badge, 0); }
}
function renderCal() {
  const now = new Date(); if (!calM) calM = new Date(now.getFullYear(), now.getMonth(), 1); if (!calSel) calSel = dk(now);
  const y = calM.getFullYear(), m = calM.getMonth(), first = new Date(y, m, 1).getDay(), days = new Date(y, m + 1, 0).getDate();
  const att = new Set(attend()), stp = new Set(stamps()), tdk = dk(now), claimed = att.has(tdk), gft = giftOf(now), st = streakNow();
  let cells = '';
  for (let i = 0; i < first; i++) cells += '<button class="out" tabindex="-1"></button>';
  for (let dd = 1; dd <= days; dd++) { const d = new Date(y, m, dd), k = dk(d);
    cells += `<button type="button" data-d="${k}" class="${k === tdk ? 'today' : ''} ${k === calSel ? 'sel' : ''}"><span>${dd}</span><span class="e">${dayMark(d)}</span><span class="s">${att.has(k) ? '🎁' : ''}${stp.has(k) ? '🐾' : ''}</span></button>`; }
  const sd = new Date(calSel + 'T12:00:00'), evs = eventsOn(sd), pl = placeOf(sd), sg = giftOf(sd);
  body.innerHTML = `<div class="ncard" style="text-align:center">${claimed ? `<b>🎁 오늘 출석 선물 받았어요!</b><p class="sub" style="margin:4px 0 0">연속 ${st}일째 · 내일 또 만나요</p>` : `<b>오늘의 출석 선물: ${esc(gft.nm)}</b><p class="sub" style="margin:4px 0 8px">별사탕 ${gft.n}개${(st + 1) % 7 === 0 ? ' + 7일 연속 보너스 5개' : ''} · 지금 연속 ${st}일</p><button class="go red claim" type="button">🎁 선물 받기</button>`}</div>
  <div class="calHead"><button class="go prev" type="button" aria-label="이전 달">◀</button><h3>${y}년 ${m + 1}월</h3><button class="go next" type="button" aria-label="다음 달">▶</button></div>
  <div class="cal">${['일', '월', '화', '수', '목', '금', '토'].map(w => `<b>${w}</b>`).join('')}${cells}</div>
  <p class="legend">🎁 출석 · 🐾 할 일 도장 · 🦖🎄🔔🌅🌌 특별한 날</p>
  <div class="ncard"><h3 style="margin:0 0 4px">${sd.getMonth() + 1}월 ${sd.getDate()}일 이벤트</h3>
  <div class="ev"><span class="t">${pl.ic} 하루 종일</span><span>오늘의 장소: ${esc(pl.nm)} — ${esc(pl.why)} (들르면 별사탕 ${PLACE_STAR}개)</span></div>
  ${evs.map(e => `<div class="ev"><span class="t">${e[0]} ${e[1]}</span><span>${esc(e[2])}</span></div>`).join('')}
  <div class="ev"><span class="t">🎁 출석</span><span>${esc(sg.nm)} · 별사탕 ${sg.n}개</span></div>
  ${calSel === tdk && !TD.place ? `<div style="text-align:right;margin-top:8px"><button class="go" data-go="${pl.go}">${pl.ic} 오늘의 장소 가 보기</button></div>` : ''}
  <p class="sub" style="margin:6px 0 0">시간은 한국 시간이에요.</p></div>`;
  const cb = body.querySelector('.claim'); if (cb) cb.addEventListener('click', claimGift);
  body.querySelector('.prev').addEventListener('click', () => { calM = new Date(y, m - 1, 1); render(); });
  body.querySelector('.next').addEventListener('click', () => { calM = new Date(y, m + 1, 1); render(); });
  body.querySelectorAll('[data-d]').forEach(b => b.addEventListener('click', () => { calSel = b.dataset.d; render(); }));
  wireGo();
}

/* ===================================================================== */
/*  시작: 장소 살피기 · 하루 첫 입장 때 달력 열기 · 우체통 확인                 */
/* ===================================================================== */
let lastZone = '', started = false;
setInterval(() => {
  const P = U.P; if (!P || P.mode === 'intro') return;
  if (!started) { started = true; onStart(); }
  const z = zoneNow(); if (z && z !== lastZone) { lastZone = z; onEvt('zone', z); }
  if (TD && TD.day !== today()) { tdFresh(); refresh(); }
}, 1000);
function onStart() {
  badge();
  const preview = qs.has('note');
  setTimeout(() => {
    if (preview) { open(qs.get('note') || 'todo'); return; }
    if (!qs.has('snow') && !attend().includes(today()) && LS.get('daily.autoOpen', '') !== today() && U.P.mode === 'walk' && dlg.hidden) { LS.set('daily.autoOpen', today()); open('cal'); }
  }, 2600);
  setTimeout(() => checkMail(false), 6000);
  setInterval(() => checkMail(false), 15 * 60 * 1000);
}
badge();
window.__note = { TASKS, todayTasks, placeOf, eventsOn, giftOf, checkMail, sendLetter, post, get TD() { return TD; }, open, close, onEvt, okText };
})();
