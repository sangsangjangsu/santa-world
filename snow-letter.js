// 💌 눈꽃바다 눈편지 (v7.5, 2026-12-25)
//   바닷가 눈밭에 손가락으로 쓴 것처럼 파인 글씨를 남겨요. 사랑하는 사람에게!
//   1) 쓰기: 눈꽃바다에서 '눈에 글씨 쓰기' 버튼(PC 는 Q) → 눈밭 위를 손가락·마우스로 바로 그으면 눈이 파여요 (INK)
//      '글자로 쓰기'를 누르면 창에서 타자로 적을 수도 있어요
//   2) 보기: 글씨가 한 획씩 파이고, 밤에는 홈 속이 촛불처럼 은은하게 빛나요
//   3) 보내기: 사진으로 저장하거나 링크(?snow=…)로 보내요. 링크를 열면 바닷가에서 같은 글씨가 다시 써져요
//   같은 광장 친구에게는 room chat { sl: … } 로 보여 줘요 (끄고 쓸 수 있어요). 내 글씨는 이 기기에 2개까지 저장돼요.
(function () {
'use strict';
const U = window.__ui, SEA_ = window.__sea; if (!U || !U.eval || !SEA_ || !window.THREE) return;
const g = name => { try { return U.eval(name); } catch (e) { return null; } };
const call = (name, ...a) => { const f = g(name); if (typeof f === 'function') try { return f(...a); } catch (e) { console.warn(name, e); } };
const P = U.P, player = U.player, scene = g('scene'), camera = g('camera'), canvas = g('canvas'), VY = g('VY'), BZ = g('SEA').bz, isTouch = g('isTouch');
const seaShoreX = g('seaShoreX'), lerp = (a, b, k) => a + (b - a) * k, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const toast = t => call('toast', t);
const FONT = '"Gaegu","Nanum Pen Script",cursive';

/* ---------- 자리: 바닷가 눈밭 12칸 (부두 양옆) ---------- */
const W = 10, H = 8, CW = 800, CH = 640;          // 글씨 한 장의 크기(m) · 그림 크기(px)
const SLOTS = [-19, 14, -31, 26, -43, 38, -55, 50, -67, 62, 74, 86].map(d => { const z = BZ + d; return { x: seaShoreX(z) - 42, z, L: null }; });
const MAX_TEXT = 40, MAX_PTS = 1100, PER_PEER = 2;

/* ---------- 땅 높이: 화면에 그려진 땅 그물(1600m, 120칸)에서 그대로 읽어요 ---------- */
const ground = scene.children.find(o => o.geometry && o.geometry.parameters && o.geometry.parameters.width === 1600 && o.geometry.parameters.widthSegments === 120);
function groundY(x, z) {
  if (!ground) return SEA_.BEACH_SURF.at(x, z) || VY;
  const n = 120, c = 1600 / n, a = ground.geometry.attributes.position, fx = (x + 800) / c, fz = (z + 800) / c;
  const i = clamp(Math.floor(fx), 0, n - 1), j = clamp(Math.floor(fz), 0, n - 1), u = fx - i, v = fz - j, y = (q, r) => a.getY((j + r) * (n + 1) + i + q);
  const h = u + v <= 1 ? y(0, 0) + (y(1, 0) - y(0, 0)) * u + (y(0, 1) - y(0, 0)) * v : y(1, 1) + (y(0, 1) - y(1, 1)) * (1 - u) + (y(1, 0) - y(1, 1)) * (1 - v);
  return ground.position.y + h;
}
const patchGeo = s => {   // 그림 위쪽 = 바다 쪽(+x), 오른쪽 = +z
  const nx = 20, ny = 16, pos = [], uv = [], nor = [], idx = [];
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const u = i / nx, v = j / ny, x = s.x + (v - .5) * H, z = s.z + (u - .5) * W; pos.push(x, groundY(x, z) + .03, z); uv.push(u, v); nor.push(0, 1, 0); }
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1; idx.push(a, b, c, b, d, c); }
  const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); q.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); q.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); q.setIndex(idx); q.computeVertexNormals(); return q;
};

/* ---------- 글씨 모양 (흰 글씨 그림) ---------- */
function wrap(c, text, maxW) {
  const out = [];
  text.split('\n').forEach(par => { let line = '';
    par.split(/( )/).forEach(w => { if (c.measureText(line + w).width <= maxW) { line += w; return; } if (line.trim()) out.push(line.trim()); line = '';
      for (const ch of w) { if (c.measureText(line + ch).width > maxW && line) { out.push(line); line = ''; } line += ch; } });
    if (line.trim()) out.push(line.trim()); });
  return out;
}
// 손가락 획: 점 사이를 둥글게 잇고, 천천히 그은 곳은 굵게·빠른 곳은 가늘게
const ix = v => 40 + v / 255 * 720, iy = v => 32 + v / 255 * 576;
const inkW = (st, i) => { const n = st.length / 2; if (n < 2) return 31; const a = clamp(i, 1, n - 1), f = q => { q = clamp(q, 1, n - 1); return Math.hypot((st[q * 2] - st[q * 2 - 2]) * 2.82, (st[q * 2 + 1] - st[q * 2 - 1]) * 2.26); }; return lerp(32, 21, clamp(((f(a - 1) + f(a) + f(a + 1)) / 3 - 14) / 60, 0, 1)) + Math.sin(i * 1.7 + st[0]) * 1.1; };
function inkStroke(c, st, from, end) {   // from 번째 점부터 그리고, 바뀐 네모를 돌려줘요
  const n = st.length / 2, X = i => ix(st[i * 2]), Y = i => iy(st[i * 2 + 1]), box = [1e9, 1e9, -1e9, -1e9], dot = (x, y, w) => { c.beginPath(); c.arc(x, y, w / 2, 0, 7); c.fill(); box[0] = Math.min(box[0], x - w); box[1] = Math.min(box[1], y - w); box[2] = Math.max(box[2], x + w); box[3] = Math.max(box[3], y + w); };
  const run = (x0, y0, cx, cy, x1, y1, w0, w1) => { const k = Math.max(1, Math.ceil((Math.hypot(cx - x0, cy - y0) + Math.hypot(x1 - cx, y1 - cy)) / 4)); for (let q = 1; q <= k; q++) { const u = q / k, v = 1 - u; dot(v * v * x0 + 2 * u * v * cx + u * u * x1, v * v * y0 + 2 * u * v * cy + u * u * y1, lerp(w0, w1, u)); } };
  if (from <= 0) dot(X(0), Y(0), inkW(st, 0));
  for (let i = Math.max(1, from); i < n - 1; i++) { const a = i === 1 ? [X(0), Y(0)] : [(X(i - 1) + X(i)) / 2, (Y(i - 1) + Y(i)) / 2]; run(a[0], a[1], X(i), Y(i), (X(i) + X(i + 1)) / 2, (Y(i) + Y(i + 1)) / 2, inkW(st, i - 1), inkW(st, i)); }
  if (end && n > 1) { const a = n === 2 ? [X(0), Y(0)] : [(X(n - 2) + X(n - 1)) / 2, (Y(n - 2) + Y(n - 1)) / 2]; run(a[0], a[1], (a[0] + X(n - 1)) / 2, (a[1] + Y(n - 1)) / 2, X(n - 1), Y(n - 1), inkW(st, n - 2), inkW(st, n - 1)); }
  return box;
}
function drawMask(L) {   // → { c: 캔버스, rows: [[위, 아래]…] } (rows 는 써지는 순서)
  const cv = document.createElement('canvas'); cv.width = CW; cv.height = CH; const c = cv.getContext('2d', { willReadFrequently: true });
  c.fillStyle = c.strokeStyle = '#fff'; c.lineJoin = c.lineCap = 'round'; c.textBaseline = 'middle';
  if (L.d) {
    if (!L.ink) L.d.forEach(st => inkStroke(c, st, 0, true));
    return { c: cv, rows: [[0, CH]] };
  }
  const put = (t, x, y, size, align) => { c.font = `700 ${size}px ${FONT}`; c.textAlign = align; c.lineWidth = Math.max(4, size * .075); c.fillText(t, x, y); c.strokeText(t, x, y); };
  const rows = [], top = L.t ? 128 : 40, bot = L.n ? CH - 100 : CH - 40;
  const small = (t, max) => { let s = 74; do { c.font = `700 ${s}px ${FONT}`; if (c.measureText(t).width <= max) break; s -= 4; } while (s > 34); return s; };
  if (L.t) { put(L.t, 52, 74, small(L.t, 690), 'left'); rows.push([0, 122]); }
  let size = 210, lines = [];
  for (; size > 60; size -= 6) { c.font = `700 ${size}px ${FONT}`; lines = wrap(c, L.x, 690); if (lines.length * size * .98 <= bot - top && lines.length <= 5) break; }
  const lh = size * .98, y0 = (top + bot) / 2 - lines.length * lh / 2;
  lines.forEach((t, i) => { put(t, CW / 2, y0 + lh * (i + .5), size, 'center'); rows.push([y0 + lh * i, y0 + lh * (i + 1)]); });
  if (L.n) { const t = '- ' + L.n; put(t, CW - 52, CH - 54, small(t, 560), 'right'); rows.push([CH - 100, CH]); }
  return { c: cv, rows };
}
function blur(src, r, w, h) {   // 상자 흐림 두 번 (사파리에는 ctx.filter 가 없어요)
  let a = src, b = new Float32Array(src.length); const k = 1 / (2 * r + 1);
  for (let pass = 0; pass < 2; pass++) {
    for (let y = 0; y < h; y++) { const o = y * w; let s = 0; for (let x = -r; x <= r; x++) s += a[o + clamp(x, 0, w - 1)]; for (let x = 0; x < w; x++) { b[o + x] = s * k; s += a[o + Math.min(w - 1, x + r + 1)] - a[o + Math.max(0, x - r)]; } }
    const d = pass ? a : new Float32Array(src.length);
    for (let x = 0; x < w; x++) { let s = 0; for (let y = -r; y <= r; y++) s += b[clamp(y, 0, h - 1) * w + x]; for (let y = 0; y < h; y++) { d[y * w + x] = s * k; s += b[Math.min(h - 1, y + r + 1) * w + x] - b[Math.max(0, y - r) * w + x]; } }
    a = d;
  }
  return a;
}
// 눈 결: 부드러운 울퉁불퉁(두 크기) + 고운 알갱이. 한 번만 만들어 두고 자리마다 같은 결을 써요
let GRAIN = null;
function grain() {
  if (GRAIN) return GRAIN; let q = 7; const rnd = () => (q = (q * 16807) % 2147483647) / 2147483647, out = new Float32Array(CW * CH);
  [[7, .5], [23, .5]].forEach(([s, k]) => { const gw = Math.ceil(CW / s) + 2, gr = Float32Array.from({ length: gw * (Math.ceil(CH / s) + 2) }, rnd);
    for (let y = 0; y < CH; y++) for (let x = 0; x < CW; x++) { const fx = x / s, fy = y / s, i = fx | 0, j = fy | 0; let u = fx - i, v = fy - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); const a = j * gw + i; out[y * CW + x] += k * lerp(lerp(gr[a], gr[a + 1], u), lerp(gr[a + gw], gr[a + gw + 1], u), v); } });
  const fine = new Float32Array(CW * CH); for (let i = 0; i < fine.length; i++) fine[i] = rnd(); return GRAIN = { soft: out, fine };
}
const PADB = 28;
function carve(S, bx0, by0, bx1, by1) {   // 그림의 한 네모만 다시 파요: 홈 바닥은 푸른 그늘, 가장자리에는 밀려 올라온 눈 둔덕·부스러기
  const X0 = clamp(Math.floor(bx0) - PADB, 0, CW) & ~1, Y0 = clamp(Math.floor(by0) - PADB, 0, CH) & ~1, X1 = clamp(Math.ceil(bx1) + PADB, 0, CW), Y1 = clamp(Math.ceil(by1) + PADB, 0, CH); if (X1 - X0 < 4 || Y1 - Y0 < 4) return;
  const ax0 = Math.max(0, X0 - PADB), ay0 = Math.max(0, Y0 - PADB), w = Math.min(CW, X1 + PADB) - ax0, h = Math.min(CH, Y1 + PADB) - ay0, N = w * h, G = grain();
  const px = S.mc.getImageData(ax0, ay0, w, h).data, m = new Float32Array(N); for (let i = 0; i < N; i++) m[i] = px[i * 4 + 3] / 255;
  const near = blur(m, 3, w, h), wide = blur(m, 11, w, h), hgt = new Float32Array(N);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x, wd = wide[i], nr = near[i]; if (wd < .003) continue; const k = (y + ay0) * CW + x + ax0, sf = G.soft[k], fn = G.fine[k], rim = Math.max(0, wd - nr * .55);
    hgt[i] = rim * (.75 + sf * 1.7) + (fn > .93 ? rim * .55 : 0) - nr * (1.35 + sf * .5) + (fn - .5) * .07 * Math.min(1, wd * 5); }
  const iw = X1 - X0, ih = Y1 - Y0, im = S.c.createImageData(iw, ih), o = im.data;
  for (let y = 0; y < ih; y++) for (let x = 0; x < iw; x++) { const qx = x + X0 - ax0, qy = y + Y0 - ay0; if (qx < 1 || qy < 1 || qx > w - 2 || qy > h - 2) continue; const i = qy * w + qx, wd = wide[i]; if (wd < .004) continue;
    const lit = ((hgt[i + 1] - hgt[i - 1]) * .8 + (hgt[i + w] - hgt[i - w])) * -4.2;       // 왼쪽 위에서 비치는 빛
    const deep = near[i], sh = clamp(-lit, 0, 1), hi = clamp(lit, 0, 1), sf = G.soft[(y + Y0) * CW + x + X0], j = (y * iw + x) * 4;
    let r = lerp(248, 78 + sf * 26, deep), gg = lerp(250, 104 + sf * 26, deep), b = lerp(255, 172 + sf * 20, deep);
    r = lerp(r, 40, sh * .85); gg = lerp(gg, 60, sh * .85); b = lerp(b, 122, sh * .85); r = lerp(r, 255, hi * .75); gg = lerp(gg, 255, hi * .75); b = lerp(b, 255, hi * .75);
    o[j] = r; o[j + 1] = gg; o[j + 2] = b; o[j + 3] = 255 * clamp(Math.max(deep * .97, sh * .85, hi * .85, wd * .7), 0, 1); }
  S.c.putImageData(im, X0, Y0);
  const gw = iw >> 1, gh = ih >> 1, gi = S.gc.createImageData(gw, gh);
  for (let y = 0; y < gh; y++) for (let x = 0; x < gw; x++) { const v = near[(y * 2 + Y0 - ay0) * w + x * 2 + X0 - ax0], i = (y * gw + x) * 4; gi.data[i] = 255 * v; gi.data[i + 1] = 168 * v * v; gi.data[i + 2] = 84 * v * v; gi.data[i + 3] = 255; }
  S.gc.putImageData(gi, X0 >> 1, Y0 >> 1);
}
function sheet(mask) {
  const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }, a = mk(CW, CH), b = mk(CW / 2, CH / 2);
  const S = { mc: mask.getContext('2d', { willReadFrequently: true }), c: a.getContext('2d'), gc: b.getContext('2d') }; S.gc.fillStyle = '#000'; S.gc.fillRect(0, 0, CW, CH); return S;
}
function bake(L) {
  const { c: mc, rows } = drawMask(L), px = mc.getContext('2d').getImageData(0, 0, CW, CH).data; let any = false; for (let i = 3; i < px.length; i += 4) if (px[i] > 127) { any = true; break; }
  if (!any && !L.ink) return null; const S = sheet(mc); if (any) carve(S, 0, 0, CW, CH);
  const tex = k => { const t = new THREE.CanvasTexture(k); t.encoding = THREE.sRGBEncoding; t.anisotropy = 8; if (L.ink) { t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; } return t; };
  return { map: tex(S.c.canvas), glow: tex(S.gc.canvas), rows, S };
}

/* ---------- 눈밭에 놓기 ---------- */
const LETTERS = [];   // { id, t(받는 이), x(글), d(그림), n(쓴 이), slot, mine, peer, share, mesh, u, rev, rows }
const MAXR = 8;
function build(L) {
  if (L.mesh || L.bad) return; if (L.d && L.rev < 1) { L.ink = true; L.play = [0, 0]; }   // 손글씨는 쓴 순서 그대로 다시 써져요
  const b = bake(L); if (!b) { L.bad = true; return; }
  const u = L.u = { uRev: { value: L.ink ? 1 : L.rev }, uN: { value: Math.min(MAXR, b.rows.length) }, uRow: { value: Array.from({ length: MAXR }, (_, i) => new THREE.Vector2(...(b.rows[i] || [CH, CH]).map(y => y / CH))) } };
  const mat = new THREE.MeshStandardMaterial({ map: b.map, emissiveMap: b.glow, emissive: 0xffffff, emissiveIntensity: 0, roughness: 1, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 });
  mat.onBeforeCompile = sh => { Object.assign(sh.uniforms, u);
    sh.fragmentShader = `uniform float uRev, uN; uniform vec2 uRow[${MAXR}];\n` + sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
      { float v = 1.0 - vUv.y, at = uN; for (int i = 0; i < ${MAXR}; i++) if (float(i) < uN && v >= uRow[i].x && v < uRow[i].y) { at = float(i) + vUv.x; break; }
        if (v < uRow[0].x) at = vUv.x; diffuseColor.a *= 1.0 - smoothstep(uRev * (uN + 0.06) - 0.06, uRev * (uN + 0.06), at); }`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance *= 0.86 + 0.14 * sin(vUv.x * 9.0 + vUv.y * 5.0);'); };
  L.rows = b.rows; if (L.ink) L.S = b.S; L.mesh = new THREE.Mesh(patchGeo(L.slot), mat); L.mesh.renderOrder = -.5; scene.add(L.mesh);
}
function undress(L) { if (!L.mesh) return; scene.remove(L.mesh); L.mesh.geometry.dispose(); L.mesh.material.map.dispose(); L.mesh.material.emissiveMap.dispose(); L.mesh.material.dispose(); L.mesh = L.S = null; }
function drop(L) { const i = LETTERS.indexOf(L); if (i >= 0) LETTERS.splice(i, 1); if (L.slot && L.slot.L === L) L.slot.L = null; undress(L); }
function place(L, want, nearZ) {   // 원하는 자리 → 빈 자리(가까운 곳) → 견본 → 가장 오래된 친구 글씨
  const ref = nearZ != null ? nearZ : SLOTS[want] ? SLOTS[want].z : BZ - 19, by = f => SLOTS.filter(f).sort((a, b) => Math.abs(a.z - ref) - Math.abs(b.z - ref))[0];
  let s = SLOTS[want] && (!SLOTS[want].L || SLOTS[want].L.demo) ? SLOTS[want] : by(q => !q.L || q.L.demo);
  if (!s) { const old = LETTERS.find(q => !q.mine && q !== VIEW.L) || LETTERS.find(q => q !== VIEW.L); if (!old) return null; s = old.slot; }
  if (s.L) drop(s.L); s.L = L; L.slot = s; if (L.rev == null) L.rev = 1; LETTERS.push(L); return L;
}

/* ---------- 주고받는 모양 확인 (친구·링크에서 온 것은 꼭 여기를 거쳐요) ---------- */
const line = (s, n) => String(s == null ? '' : s).replace(/[\u0000-\u0009\u000b-\u001f\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, ' ').replace(/ {2,}/g, ' ').trim().slice(0, n);
function clean(o) {
  if (!o || typeof o !== 'object') return null; const L = { id: line(o.id, 16), t: line(o.t, 14).replace(/\n/g, ' '), n: line(o.n, 10).replace(/\n/g, ' '), x: line(o.x, MAX_TEXT), d: null };
  if (typeof o.d === 'string' && o.d) { L.d = unpack(o.d); L.x = ''; if (!L.d) return null; }
  return L.x || L.d ? L : null;
}
function pack(d) { let s = ''; d.forEach(st => { s += String.fromCharCode(st.length / 2) + String.fromCharCode(...st); }); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
function unpack(b) { try { if (b.length > 3200) return null; const s = atob(b.replace(/-/g, '+').replace(/_/g, '/')), out = []; let i = 0, n = 0; while (i < s.length) { const k = s.charCodeAt(i++); if (!k || i + k * 2 > s.length || (n += k) > MAX_PTS) return null; const st = []; for (let j = 0; j < k * 2; j++) st.push(s.charCodeAt(i++)); out.push(st); } return out.length ? out : null; } catch (e) { return null; } }
const wire = L => { const o = {}; if (L.d) o.d = pack(L.d); else { o.x = L.x; if (L.t) o.t = L.t; if (L.n) o.n = L.n; } return o; };
function toCode(L) { if (L.d) return '~' + pack(L.d); const b = new TextEncoder().encode(JSON.stringify(wire(L))); let s = ''; b.forEach(v => { s += String.fromCharCode(v); }); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
function fromCode(c) { try { if (c.length > 4000) return null; if (c[0] === '~') return clean({ d: c.slice(1) }); const s = atob(c.replace(/-/g, '+').replace(/_/g, '/')); return clean(JSON.parse(new TextDecoder().decode(Uint8Array.from(s, q => q.charCodeAt(0))))); } catch (e) { return null; } }

/* ---------- 저장 (내 글씨 2개) ---------- */
const KEY = 'santaworld.snowLetters', mineAll = () => LETTERS.filter(L => L.mine && !L.draft);
function save() { try { localStorage.setItem(KEY, JSON.stringify(mineAll().map(L => Object.assign(wire(L), { id: L.id, s: SLOTS.indexOf(L.slot), h: L.share ? 1 : 0 })))); } catch (e) {} }
try { const a = JSON.parse(localStorage.getItem(KEY) || '[]'); if (Array.isArray(a)) a.slice(-PER_PEER).forEach(o => { const L = clean(o); if (L) place(Object.assign(L, { mine: true, share: !!o.h }), o.s | 0); }); } catch (e) {}
const demo = () => place({ id: 'demo', t: '', x: '사랑해 ♥', d: null, n: '순둥하트곰', demo: true }, 0);
if (!SLOTS[0].L) demo();

/* ---------- 친구에게 보여 주기 ---------- */
let hooked = false, seen = new Set(), resend = 0;
function emit(d) { const room = g('room'); try { if (room) room.emit('chat', { sl: d }).catch(() => {}); } catch (e) {} }
const share = L => emit(Object.assign(wire(L), { id: L.id, s: SLOTS.indexOf(L.slot) }));
function net(o, peer) {
  if (!o || typeof o !== 'object') return;
  if (o.del) { const L = LETTERS.find(q => q.peer === peer && q.id === String(o.del)); if (L && L !== VIEW.L) drop(L); return; }
  const L = clean(o); if (!L || !L.id) return; const ok = window.__note && window.__note.okText; if (!L.d && ok && !ok([L.t, L.x, L.n].join(' '))) return; if (LETTERS.some(q => q.peer === peer && q.id === L.id)) return;
  const its = LETTERS.filter(q => q.peer === peer && q !== VIEW.L); while (its.length >= PER_PEER) drop(its.shift());
  L.peer = peer; const live = !!o.w && nearSea(); L.rev = live ? 0 : 1; L.auto = live; place(L, Number.isInteger(o.s) ? o.s : -1);
  if (live) toast(`💌 ${L.n || '친구'}님이 눈밭에 글씨를 쓰고 있어요`);
}
function roomTick() {
  const room = g('room'); if (!room) return;
  if (!hooked) { hooked = true; try { room.on('chat', m => { if (!m.sameTab && m.data && m.data.sl) net(m.data.sl, m.peer); }, () => {}); } catch (e) {} }
  const ps = g('peers'); let fresh = false; if (ps) { ps.forEach((v, k) => { if (!seen.has(k)) fresh = true; }); seen = new Set(ps.keys()); }
  if (fresh) resend = 2;                                   // 새 친구가 오면 내 글씨를 보여 줘요
  if (resend > 0 && --resend === 0) mineAll().filter(L => L.share).forEach(share);
}

/* ---------- 쓰기 창 ---------- */
const st = document.createElement('style'); st.textContent = `
#snowBtnW{position:fixed;z-index:7;left:50%;transform:translateX(-50%);bottom:calc(env(safe-area-inset-bottom,0px) + 232px);white-space:nowrap;font-size:17px;padding:10px 18px}
body.touch #snowBtnW{bottom:calc(env(safe-area-inset-bottom,0px) + 262px);font-size:15px}
#slDlg{position:fixed;inset:0;z-index:20;display:flex;align-items:center;justify-content:center;background:rgba(10,24,48,.6);padding:12px;box-sizing:border-box}
#slDlg[hidden],#slBar[hidden],#slInk[hidden],#snowBtnW[hidden]{display:none!important}
#slDlg .bd{position:relative;width:min(440px,100%);max-height:100%;overflow:auto;box-sizing:border-box;padding:12px 14px;background:linear-gradient(180deg,#fff7f4,#ffe3ea 55%,#d8ebff);border:3px solid #2b1416;box-shadow:6px 6px 0 #2b1416;color:#2b2a4a;text-align:center;font-family:'Gaegu',var(--display);font-size:17px}
#slDlg h2{margin:2px 30px 8px;font-size:25px}
#slDlg .gx{position:absolute;right:4px;top:2px;width:44px;height:44px;border:0;background:none;font-size:22px;color:#2b4a6a;cursor:pointer}
#slDlg .tabs{display:flex;gap:8px;margin-bottom:8px}#slDlg .tabs button{flex:1;min-height:44px;border:3px solid #2b1416;background:#fff;font:700 18px 'Gaegu',var(--display);color:#5a2418;cursor:pointer}#slDlg .tabs button[aria-pressed=true]{background:#ffb3c4}
#slDlg input[type=text],#slDlg textarea{display:block;width:100%;box-sizing:border-box;border:3px solid #2b1416;padding:7px 10px;font:20px/1.35 'Gaegu',var(--display);background:#fffdf6;color:#2b1416;resize:none;margin-bottom:7px;-webkit-user-select:text;user-select:text}
#slDlg .qk{display:flex;flex-wrap:wrap;gap:6px;justify-content:center;margin-bottom:7px}#slDlg .qk button{min-height:38px;border:2px solid #2b1416;background:#fff;padding:3px 11px;font:700 17px 'Gaegu',var(--display);color:#a3123f;cursor:pointer}
#slDlg .sh,#slInk .sh{display:flex;align-items:center;justify-content:center;gap:6px;min-height:34px;margin-bottom:6px}
#slDlg .go{font-size:19px;padding:10px 22px}#slDlg .lk{min-height:40px;border:0;background:none;color:#2a6ad0;font:700 16px 'Gaegu',var(--display);text-decoration:underline;cursor:pointer}
#slInk{position:fixed;inset:0;z-index:12;touch-action:none;cursor:crosshair;user-select:none;-webkit-user-select:none;font-family:'Gaegu',var(--display)}
#slInk .tip{position:absolute;left:50%;top:calc(env(safe-area-inset-top,0px) + 12px);transform:translateX(-50%);width:max-content;max-width:calc(100% - 24px);box-sizing:border-box;padding:7px 14px;background:rgba(255,253,246,.9);border:3px solid #2b1416;color:#5a2418;font-weight:700;font-size:19px;line-height:1.25;text-align:center;word-break:keep-all}#slInk .sh{font-size:16px;min-height:32px;margin:0;color:#2b2a4a}
#slInk .row{position:absolute;left:0;right:0;bottom:calc(env(safe-area-inset-bottom,0px) + 18px);display:flex;flex-wrap:wrap;gap:12px;justify-content:center;padding:0 10px;pointer-events:none}#slInk .btn{pointer-events:auto;font-size:16px;padding:11px 13px;white-space:nowrap}body.touch #slInk .row{gap:10px}body.touch #slInk .btn{font-size:14px;padding:12px 9px}
#slBar{position:fixed;z-index:12;left:0;right:0;bottom:calc(env(safe-area-inset-bottom,0px) + 18px);display:flex;flex-wrap:wrap;gap:12px;justify-content:center;padding:0 12px}#slBar .btn{font-size:17px;padding:11px 16px;white-space:nowrap}body.touch #slBar{gap:10px}body.touch #slBar .btn{font-size:15px;padding:11px 11px}
body.snowView #toast{top:calc(env(safe-area-inset-top,0px) + 146px)!important;bottom:auto!important;font-size:15px!important;line-height:1.3!important;pointer-events:none}
.selfieOn #snowBtnW{display:none!important}`; document.head.appendChild(st);
const dlg = document.createElement('div'); dlg.id = 'slDlg'; dlg.hidden = true;
dlg.innerHTML = `<div class="bd" role="dialog" aria-label="눈에 글씨 쓰기"><button class="gx" type="button" aria-label="닫기">✕</button><h2>💌 사랑하는 사람에게</h2>
<div class="tabs"><button type="button" id="slT" aria-pressed="true">✍️ 글자로 쓰기</button><button type="button" id="slD" aria-pressed="false">👆 눈밭에 바로 쓰기</button></div>
<div id="slText"><input type="text" id="slTo" maxlength="14" placeholder="받는 사람 (예: 사랑하는 엄마에게)" autocomplete="off">
<textarea id="slMsg" rows="2" maxlength="${MAX_TEXT}" placeholder="눈 위에 남길 말"></textarea>
<div class="qk"></div><input type="text" id="slFrom" maxlength="10" placeholder="보내는 사람 (안 써도 돼요)" autocomplete="off"></div>
<label class="sh"><input type="checkbox" id="slShare" checked> 바닷가에 온 친구들에게도 보여 주기</label>
<button type="button" class="btn primary go" id="slGo">❄ 눈밭에 쓰기</button>
<div><button type="button" class="lk" id="slSee">내 글씨 보기</button><button type="button" class="lk" id="slDel">내 글씨 지우기</button></div></div>`;
document.body.appendChild(dlg);
const $ = id => document.getElementById(id), btn = document.createElement('button');
btn.id = 'snowBtnW'; btn.className = 'btn primary'; btn.type = 'button'; btn.hidden = true; btn.textContent = (isTouch ? '' : 'Q · ') + '💌 눈에 글씨 쓰기'; document.body.appendChild(btn);
['사랑해 ♥', '보고 싶어', '고마워', '메리 크리스마스', '늘 행복하자'].forEach(t => { const b = document.createElement('button'); b.type = 'button'; b.textContent = t; b.onclick = () => { $('slMsg').value = t; }; dlg.querySelector('.qk').appendChild(b); });
const lock = on => { U.eval('wishOpen = ' + (on ? 'true' : 'false')); if (on) U.eval('Object.keys(keys).forEach(k => { keys[k] = false; }); joyX = joyY = 0'); };
function openText() { if (P.mode !== 'walk' || VIEW.L) return; lock(true); dlg.hidden = false; btn.hidden = true; const has = mineAll().length > 0; $('slSee').hidden = $('slDel').hidden = !has; if (!$('slFrom').value) $('slFrom').value = line(g('myName'), 10); if (!isTouch) setTimeout(() => $('slMsg').focus(), 50); }
function close() { if (dlg.hidden) return; dlg.hidden = true; lock(false); canvas.focus(); }
$('slD').onclick = () => { close(); inkOpen(); };
dlg.querySelector('.gx').onclick = close; dlg.addEventListener('click', e => { if (e.target === dlg) close(); });
dlg.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Escape') close(); });
btn.addEventListener('click', e => { e.stopPropagation(); inkOpen(); });
addEventListener('keydown', e => { if (/INPUT|TEXTAREA/.test(e.target.tagName)) return; if (e.code === 'Escape' && INK.L) { inkCancel(); return; } if (e.code === 'Escape' && VIEW.L) { viewEnd(); return; } if (e.code === 'KeyQ' && !btn.hidden && !e.repeat) { e.preventDefault(); inkOpen(); } });
$('slSee').onclick = () => { const L = mineAll().pop(); close(); if (L) view(L, false); };
$('slDel').onclick = () => { mineAll().forEach(L => { if (L.share) emit({ del: L.id }); drop(L); }); save(); $('slSee').hidden = $('slDel').hidden = true; toast('❄ 눈이 소복이 내려 글씨를 덮었어요'); };
const trim = keep => { const old = mineAll().filter(L => L !== keep); while (old.length >= PER_PEER) { const o = old.shift(); if (o.share) emit({ del: o.id }); drop(o); } };
$('slGo').onclick = async () => {
  const L = clean({ t: $('slTo').value, x: $('slMsg').value, n: $('slFrom').value });
  if (!L) { toast('눈 위에 남길 말을 적어 주세요 ✍️'); return; }
  const sh = $('slShare').checked, ok = window.__note && window.__note.okText;
  if (sh && ok && !ok([L.t, L.x, L.n].join(' '))) { toast('친구들에게 보이는 글엔 거친 말·주소·전화번호를 쓸 수 없어요. 나만 보려면 체크를 꺼 주세요 💗'); return; }
  $('slGo').disabled = true; await fonts(L); $('slGo').disabled = false; if (dlg.hidden) return; close();
  trim();
  Object.assign(L, { id: Math.random().toString(36).slice(2, 10), mine: true, share: sh, rev: 0 });
  if (!place(L, -1, P.pos.z)) return; save(); if (sh) emit(Object.assign(wire(L), { id: L.id, s: SLOTS.indexOf(L.slot), w: 1 }));
  $('slMsg').value = ''; call('dEvt', 'snowletter'); view(L, true);
};
const fonts = L => Promise.race([Promise.resolve(document.fonts && document.fonts.load(`700 100px "Gaegu"`, `${L.t}${L.x}${L.n}-` || '가')).catch(() => {}), new Promise(r => setTimeout(r, 2500))]);

/* ---------- 눈밭에 바로 쓰기: 화면을 그으면 그 자리 눈이 파여요 ---------- */
const INK = { L: null, cur: null, n: 0 };
const ink = document.createElement('div'); ink.id = 'slInk'; ink.hidden = true;
ink.innerHTML = `<div class="tip">👆 ${isTouch ? '손가락으로' : '마우스로'} 눈 위에 바로 써 보세요<label class="sh"><input type="checkbox" id="inShare" checked> 친구들에게도 보여 주기</label></div>
<div class="row"><button type="button" class="btn" id="inX">✕</button><button type="button" class="btn" id="inText">✍️ 글자로</button><button type="button" class="btn" id="inUndo">↩ 한 획</button><button type="button" class="btn primary" id="inOk">❄ 다 썼어요</button></div>`; document.body.appendChild(ink);
const upload = L => { L.mesh.material.map.needsUpdate = L.mesh.material.emissiveMap.needsUpdate = true; };
const addInk = (L, st, from, end) => { L.S.mc.fillStyle = '#fff'; const b = inkStroke(L.S.mc, st, from, end); if (b[2] > b[0]) { carve(L.S, b[0], b[1], b[2], b[3]); upload(L); } };
function inkOpen() {
  if (P.mode !== 'walk' || VIEW.L || INK.L) return; const L = { id: Math.random().toString(36).slice(2, 10), t: '', x: '', n: '', d: [], ink: true, mine: true, draft: true, rev: 1 };
  if (!place(L, -1, P.pos.z)) return; build(L); INK.L = L; INK.cur = null; INK.n = 0; btn.hidden = true; ink.hidden = false; view(L, false, true);
}
function inkClose() { INK.L = INK.cur = null; ink.hidden = true; }
function inkCancel() { const L = INK.L; if (!L) return; inkClose(); viewEnd(); drop(L); if (!SLOTS.some(q => q.L)) demo(); }
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
function snowPt(e, L) { ndc.set(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2); ray.setFromCamera(ndc, camera); const h = ray.intersectObject(L.mesh)[0]; if (!h) return null;
  const x = (h.uv.x * CW - 40) / 720, y = ((1 - h.uv.y) * CH - 32) / 576; if (x < -.03 || x > 1.03 || y < -.03 || y > 1.03) return null; return { q: [Math.round(clamp(x, 0, 1) * 255), Math.round(clamp(y, 0, 1) * 255)], p: h.point }; }
let scr = 0;
const scratch = (p, n) => { const t = performance.now(); if (t - scr > 95) { scr = t; const K = window.__snowSteps; if (K) K.brush(.5); } if (Math.random() < .5 * n) { vel.set((Math.random() - .5) * 1.3, .7 + Math.random(), (Math.random() - .5) * 1.3); tmp.copy(p); tmp.y += .1; call('emitDust', tmp.clone(), vel.clone(), .7, .12); } };
function inkStart(e, h) { const L = INK.L; if (INK.n >= MAX_PTS) { toast('눈밭이 가득 찼어요! 다 썼으면 ❄ 다 썼어요를 눌러요'); return; } const st = h.q.slice(); L.d.push(st); INK.n++; INK.cur = { id: e.pointerId, st }; addInk(L, st, 0, false); scratch(h.p, 1); }
function inkEnd() { const c = INK.cur; if (!c || !INK.L) return; INK.cur = null; if (c.st.length > 2) addInk(INK.L, c.st, 1e9, true); }
ink.addEventListener('pointerdown', e => { if (e.target !== ink || !INK.L || INK.cur) return; e.preventDefault(); const h = snowPt(e, INK.L); if (!h) return; try { ink.setPointerCapture(e.pointerId); } catch (er) {} inkStart(e, h); });
ink.addEventListener('pointermove', e => { if (!INK.cur || e.pointerId !== INK.cur.id) return; const L = INK.L;
  (e.getCoalescedEvents && e.getCoalescedEvents().length ? e.getCoalescedEvents() : [e]).forEach(v => { if (!INK.cur) return; const st = INK.cur.st, h = snowPt(v, L); if (!h) { inkEnd(); return; } const n = st.length; if (Math.hypot(h.q[0] - st[n - 2], (h.q[1] - st[n - 1]) * .8) < 4) return;
    if (INK.n >= MAX_PTS) { inkEnd(); toast('눈밭이 가득 찼어요! 다 썼으면 ❄ 다 썼어요를 눌러요'); return; }
    st.push(...h.q); INK.n++; addInk(L, st, st.length / 2 - 2 || 1e9, false); scratch(h.p, .6);
    if (st.length >= 480) { const id = INK.cur.id; inkEnd(); inkStart({ pointerId: id }, h); } }); });
['pointerup', 'pointercancel'].forEach(k => ink.addEventListener(k, e => { if (INK.cur && e.pointerId === INK.cur.id) inkEnd(); }));
$('inUndo').onclick = () => { const L = INK.L; if (!L || !L.d.length) return; inkEnd(); INK.n -= L.d.pop().length / 2; const m = L.S.mc; m.clearRect(0, 0, CW, CH); m.fillStyle = '#fff'; L.d.forEach(st => inkStroke(m, st, 0, true)); carve(L.S, 0, 0, CW, CH); upload(L); };
$('inX').onclick = inkCancel; $('inText').onclick = () => { inkCancel(); openText(); };
$('inOk').onclick = () => {
  const L = INK.L; if (!L) return; inkEnd(); if (!L.d.length) { toast('눈 위를 그어서 글씨를 써 주세요 👆'); return; }
  inkClose(); trim(L); L.ink = L.draft = false; L.share = $('inShare').checked; undress(L); build(L); save();
  if (L.share) emit(Object.assign(wire(L), { id: L.id, s: SLOTS.indexOf(L.slot), w: 1 })); call('dEvt', 'snowletter'); view(L, false); cheer(L);
};

/* ---------- 써지는 모습 · 감상 ---------- */
const VIEW = { L: null, cam: null, write: false };
const bar = document.createElement('div'); bar.id = 'slBar'; bar.hidden = true;
bar.innerHTML = '<button type="button" class="btn primary" id="slSend">💌 링크로 보내기</button><button type="button" class="btn" id="slShot">📸 사진 저장</button><button type="button" class="btn" id="slBye">닫기</button>'; document.body.appendChild(bar);
function replay(L) {   // 쓴 순서대로 rev 만큼 파기
  if (!L.play) return; const all = L.d.reduce((n, st) => n + st.length / 2, 0); let done = L.play[1]; for (let i = 0; i < L.play[0]; i++) done += L.d[i].length / 2; let left = Math.floor(L.rev * all) - done;
  while (left > 0 && L.play[0] < L.d.length) { const st = L.d[L.play[0]], n = st.length / 2, k = Math.min(n, L.play[1] + left), end = k === n; addInk(L, end ? st : st.slice(0, k * 2), L.play[1] ? L.play[1] - 1 : 0, end); left -= k - L.play[1]; L.play[1] = k; L.at = st.slice(k * 2 - 2, k * 2); if (end) { L.play[0]++; L.play[1] = 0; } }
  if (L.rev >= 1) { L.play = null; L.ink = false; undress(L); build(L); }
}
const front = (L, k, out) => {   // 지금 써지는 곳 (세계 좌표)
  if (L.d && L.at) { const x = L.slot.x + (.5 - iy(L.at[1]) / CH) * H, z = L.slot.z + (ix(L.at[0]) / CW - .5) * W; return out.set(x, groundY(x, z), z); }
  const R = L.rows, n = R.length, f = clamp(k, 0, .9999) * n, i = Math.floor(f), v = (R[i][0] + R[i][1]) / 2 / CH; const x = L.slot.x + (.5 - v) * H, z = L.slot.z + (f - i - .5) * W; return out.set(x, groundY(x, z), z);
};
function view(L, write, inking) {
  if (write) { L.rev = 0; if (L.d) undress(L); } build(L); if (!L.mesh) return; VIEW.L = L; VIEW.write = write; L.auto = false; if (!write && L.play) { L.rev = 1; replay(L); } L.rev = write ? 0 : 1; lock(true); document.body.classList.add('selfieOn', 'snowView'); bar.hidden = write || !!inking;
  const s = L.slot, t = Math.tan(camera.fov * Math.PI / 360), el = inking ? 1.2 : .84, D = Math.max((W / 2 + .7) / (t * camera.aspect), (inking ? 5.9 : 5) / t), cy = groundY(s.x, s.z);
  VIEW.cam = { p: V3(s.x - Math.cos(el) * D, cy + Math.sin(el) * D, s.z), t: V3(s.x + .2, cy, s.z) };
  window.__camO = { p: camera.position.clone(), t: camera.position.clone().add(camera.getWorldDirection(V3()).multiplyScalar(12)) };
  P.vy = 0; P.onGround = true; if (!write) stand(L);
}
function stand(L) { const s = L.slot, wide = camera.aspect > 1; P.pos.set(s.x - (wide ? 1.6 : H / 2 + .4), 0, s.z - W / 2 + (wide ? -1.3 : 2.4)); P.pos.y = groundY(P.pos.x, P.pos.z); P.facing = Math.PI * .62; }
function viewEnd() {
  if (!VIEW.L) return; const L = VIEW.L; L.rev = 1; replay(L); VIEW.L = null; window.__camO = null; bar.hidden = true; document.body.classList.remove('selfieOn', 'snowView'); P.pos.set(L.slot.x - H / 2 - 1.2, 0, L.slot.z); P.pos.y = SEA_.BEACH_SURF.at(P.pos.x, P.pos.z) || groundY(P.pos.x, P.pos.z); P.facing = Math.PI / 2; P.surf = SEA_.BEACH_SURF; lock(false);
  U.eval(`camYaw = ${-Math.PI / 2}; camPitch = .5; camDist = 9`); canvas.focus();
}
$('slBye').onclick = viewEnd;
$('slSend').onclick = async () => {
  const L = VIEW.L; if (!L) return; const base = /(^|\.)(itch\.(zone|io)|hwcdn\.net)$/.test(location.hostname) ? 'https://santa-world.vercel.app/' : location.origin + location.pathname, url = `${base}?snow=${toCode(L)}`;
  const msg = '💌 눈 내린 바닷가에 너에게 편지를 썼어. 링크를 열고 들어와 봐!';
  if (navigator.share && isTouch) { try { await navigator.share({ title: '다이노걸의 산타월드 눈편지', text: msg, url }); return; } catch (e) { if (e && e.name === 'AbortError') return; } }
  try { await navigator.clipboard.writeText(msg + '\n' + url); toast('💌 링크를 복사했어요! 사랑하는 사람에게 붙여 넣어 보내요'); } catch (e) { window.prompt('이 링크를 복사해서 보내요', url); }
};
$('slShot').onclick = () => {
  const comp = g('composer'), rd = g('renderer'); if (!comp || !VIEW.L) return; comp.render();
  const src = rd.domElement, c = document.createElement('canvas'); c.width = src.width; c.height = src.height; const x = c.getContext('2d'); x.drawImage(src, 0, 0);
  const s = Math.min(c.width, c.height) / 720; x.strokeStyle = '#fff4e0'; x.lineWidth = 14 * s; x.strokeRect(7 * s, 7 * s, c.width - 14 * s, c.height - 14 * s);
  const d = new Date(); x.textAlign = 'center'; x.font = `700 ${Math.round(30 * s)}px ${FONT}`; x.lineWidth = 6 * s; x.lineJoin = 'round'; x.strokeStyle = 'rgba(30,40,80,.75)'; x.fillStyle = '#fff'; const cap = `다이노걸의 산타월드 눈꽃바다 · ${d.getFullYear()}.${d.getMonth() + 1}.${d.getDate()}`; x.strokeText(cap, c.width / 2, c.height - 36 * s); x.fillText(cap, c.width / 2, c.height - 36 * s);
  c.toBlob(async b => { if (!b) return; const f = new File([b], 'santaworld-snow-letter.png', { type: 'image/png' });
    if (isTouch) try { if (navigator.canShare && navigator.canShare({ files: [f] })) { await navigator.share({ files: [f], title: '다이노걸의 산타월드 눈편지' }); return; } } catch (e) { if (e && e.name === 'AbortError') return; }
    const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = f.name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 20000); toast('📸 사진을 저장했어요'); }, 'image/png');
};

/* ---------- 매 프레임 ---------- */
const nearSea = () => { const p = camera.position; return p.x > 20 && Math.abs(p.z - BZ) < 190; };
const tmp = V3(), vel = V3(); let slow = 0, sndT = 0;
const dust = (L, dt) => { if (Math.random() < dt * 26) { front(L, L.rev, tmp); tmp.y += .15; vel.set((Math.random() - .5) * 1.6, 1 + Math.random() * 1.2, (Math.random() - .5) * 1.6); call('emitDust', tmp.clone(), vel.clone(), 1, .22); } };
function tick(t, dt) {
  slow -= dt; if (slow <= 0) { slow = .5; roomTick(); if (nearSea() && dlg.hidden) { const L = LETTERS.find(q => !q.mesh && !q.bad); if (L) fonts(L).then(() => { if (LETTERS.includes(L)) build(L); }); } }
  const night = 1 - clamp(SEA_.SUN.day, 0, 1), far = !nearSea();
  LETTERS.forEach(L => { if (L.auto && L.mesh) { L.rev = Math.min(1, L.rev + dt / (L.d ? clamp(L.d.length * .45, 3.5, 9) : 1.2 + L.rows.length * 1.1)); replay(L); dust(L, dt); if (L.rev >= 1) L.auto = false; }
    if (!L.mesh) return; L.u.uRev.value = L.ink ? 1 : L.rev; L.mesh.visible = !far; L.mesh.material.emissiveIntensity = night * (.13 + .03 * Math.sin(t * 2.1 + L.slot.z)); });
  const here = P.mode === 'walk' && P.onGround && P.surf === SEA_.BEACH_SURF && dlg.hidden && !VIEW.L && !INK.L && !g('wishOpen'); if (btn.hidden === here) btn.hidden = !here;
  const L = VIEW.L; if (!L) return;
  const O = window.__camO; if (O) { const k = Math.min(1, dt * 2.6); O.p.lerp(VIEW.cam.p, k); O.t.lerp(VIEW.cam.t, k); }
  // 친구들은 글씨를 밟지 않게 위쪽에 나란히 서서 같이 읽어요
  (g('COMP') || []).forEach((c, i) => { if (c.mode === 'seat' || c.a.position.distanceTo(P.pos) > 60) return; c.a.position.set(L.slot.x + H / 2 + 1.1 + (i % 2) * .7, 0, L.slot.z + (i - 2) * 2.05); c.a.position.y = SEA_.BEACH_SURF.at(c.a.position.x, c.a.position.z) || groundY(c.a.position.x, c.a.position.z); c.a.rotation.y = -Math.PI / 2; c.goal.copy(c.a.position); c.wait = 2; call('avPlay', c.a, 'Idle', .25); });
  if (!VIEW.write) return;
  L.rev = Math.min(1, L.rev + dt / (L.d ? clamp(L.d.length * .45, 3.5, 9) : 1.4 + L.rows.length * 1.3)); replay(L); dust(L, dt);
  front(L, L.rev, tmp); P.pos.set(tmp.x - 1.5, 0, tmp.z); P.pos.y = groundY(P.pos.x, P.pos.z); P.facing = Math.PI / 4;   // 글씨를 따라 옆으로 걸어요
  sndT -= dt; if (sndT <= 0 && L.rev < 1) { sndT = .17; if (window.__snowSteps) window.__snowSteps.brush(.55); }
  if (L.rev >= 1) { VIEW.write = false; bar.hidden = false; cheer(L); }
}
function cheer(L) { stand(L); call('avPlay', player, 'Wave', .15); P.animLock = 1.6; P.animName = 'Wave'; call('sfx', 'portal'); if (L.mine) reward(); }
g('tickers').push((t, dt) => { try { tick(t, dt); } catch (e) { console.error('눈편지', e); } });
function reward() { const d = new Date(), k = `santaworld.snowLetter.${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; try { if (localStorage.getItem(k)) return; localStorage.setItem(k, '1'); } catch (e) { return; } call('starAdd', 2, '눈밭에 쓴 편지'); }

/* ---------- 링크로 온 편지 (?snow=…) ---------- */
{ const c = new URLSearchParams(location.search).get('snow'), L = c && fromCode(c);
  if (L) { const go = async () => { if (P.mode === 'intro') return setTimeout(go, 400); await fonts(L); await new Promise(r => setTimeout(r, 900)); L.id = 'link'; L.rev = 0; if (!place(L, 1)) return; call('goSpace', 'sea'); call('toast', '💌 눈밭에 편지가 도착했어요!'); setTimeout(() => { if (P.mode === 'walk') view(L, true); }, 1500); }; go(); } }
window.__snowLetter = { LETTERS, SLOTS, VIEW, view, viewEnd, open: inkOpen, openText, INK, toCode, fromCode, clean, net, place, build };
})();
