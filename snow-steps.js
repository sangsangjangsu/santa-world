// 👣 눈 위 발자국 · 뽀드득 소리 (2026-12-25)
//   눈 바닥에서 걸으면 발자국이 번갈아 찍히고(약 40초 뒤 서서히 사라져요), 내 걸음마다 뽀드득 소리가 나요.
//   - 나무 바닥·얼음·미술관 안·솜사탕·피자·하트곰 배 위에서는 찍히지도, 소리 나지도 않아요 (snowAt).
//   - 발자국은 모두 한 덩어리(InstancedMesh, 260개)로 그리고 오래된 것부터 다시 써서 휴대폰에서도 가벼워요.
//   - 소리는 처음 걸을 때 한 번 받아 두고 8가지 중에 골라 틀어요. 소리 끄기·크기 설정(master)을 그대로 따라요.
(function () {
'use strict';
const U = window.__ui; if (!U || !U.eval || !window.THREE) return;
const g = name => { try { return U.eval(name); } catch (e) { return null; } };
const P = U.P, player = U.player, scene = g('scene'), camera = g('camera'), groundAt = g('groundAt'), groundMeshY = g('groundMeshY');
const SG = g('SG'), sgD = g('sgD'), onIce = g('onIce'), spaPoolAt = g('spaPoolAt'), FISH = g('ICEFISH'), CAFE = g('CAFE'), CIN = g('CIN'), seaShoreX = g('seaShoreX');
const COMP = g('COMP') || [], peers = g('peers');

/* ---------- 여기가 눈 바닥인가요? ---------- */
const inBox = (x, z, c, yaw, x0, x1, z0, z1) => { const dx = x - c.x, dz = z - c.z, s = Math.sin(yaw), k = Math.cos(yaw), lx = dx * k - dz * s, lz = dx * s + dz * k; return lx > x0 && lx < x1 && lz > z0 && lz < z1; };
function snowAt(s, x, z) {
  if (!s || s.belly || s.home || s.end) return false;
  if (window.SEASON && !(s.zone === 'sea' && s.kind === 'fn') && !window.SEASON.snowy(x, z)) return false;   // 🍃 눈이 녹은 계절엔 풀밭
  switch (s.zone) {
    case 'hub': return !(s.stage && s.kind === 'fn');                                     // 무대 위는 나무, 앞 광장은 눈
    case 'sea': return s.kind === 'fn' && x - seaShoreX(z) < -16;                          // 부두·젖은 모래 빼고
    case 'winter': return s.kind !== 'sgrid' && !onIce(x, z);
    case 'snowgal': return sgD(x, z) > .3 && z > SG.c.z;                                   // 미술관 안은 얼음 바닥
    case 'spa': return !spaPoolAt(x, z);
    case 'camp':
      if (s.cin) return !inBox(x, z, CIN.c, Math.atan2(-CIN.dir.x, -CIN.dir.z), -6.3, 6.3, -3.8, 6);
      if (FISH && FISH.c && Math.hypot(x - FISH.c.x, z - FISH.c.z) < 5.7) return false;
      return !(CAFE && CAFE.c && inBox(x, z, CAFE.c, CAFE.ry, -3.9, 3.9, -2.7, 3.5));
    case 'bear': case 'maze': case 'gallery': case 'seawalk': case 'snowIsland': return true;
  }
  return false;
}

/* ---------- 발자국 그림 ---------- */
const N = 260, LIFE = 42, uT = { value: 0 };
//   발자국은 색을 칠하지 않고, 아래 눈의 밝기에 곱해서(×2 블렌딩, 0.5 = 그대로) 눌린 자리만 살짝 푸르게 해요 → 낮·밤·노을 눈빛을 그대로 따라가요
const FW = .46, FH = .66;
const tex = (() => { const w = 92, h = 132, d = new Uint8Array(w * h * 4), H = new Float32Array(w * h), ss = (a, b, v) => { v = Math.min(1, Math.max(0, (v - a) / (b - a))); return v * v * (3 - 2 * v); };
  let sd = 7; const rnd = () => (sd = sd * 16807 % 2147483647) / 2147483647, no = Array.from({ length: 5 }, (_, k) => { const m = [7, 13, 25, 47, 91][k]; return { m, v: Array.from({ length: m * m }, rnd) }; });
  const noise = (k, u, v) => { const { m, v: a } = no[k], x = u * (m - 1), y = v * (m - 1), i = Math.min(m - 2, x | 0), j = Math.min(m - 2, y | 0), fx = ss(0, 1, x - i), fy = ss(0, 1, y - j); return (a[j * m + i] * (1 - fx) + a[j * m + i + 1] * fx) * (1 - fy) + (a[(j + 1) * m + i] * (1 - fx) + a[(j + 1) * m + i + 1] * fx) * fy - .5; };
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const u = i / (w - 1), v = j / (h - 1), x = (u - .5) * FW, z = (v - .5) * FH, wob = noise(1, u, v) * .022 + noise(2, u, v) * .012;
    const e = (cz, rx, rz) => (Math.hypot(x / rx, (z - cz) / rz) - 1) * Math.min(rx, rz), a = e(.085, .102, .15), b = e(-.135, .082, .092), k = .045, q = Math.max(0, k - Math.abs(a - b)) / k, s = Math.min(a, b) - q * q * k * .25 + wob;   // 앞꿈치 + 뒤꿈치
    const deep = 1 - ss(-.05, .014, s), rim = Math.exp(-Math.pow((s - .026) / .02, 2)), edge = 1 - ss(.05, .078, s), grain = noise(3, u, v) * .6 + noise(4, u, v) * .5;
    H[j * w + i] = .62 - deep * .42 + rim * .15 + deep * .035 * Math.sin(z * 165) * (z > -.02 ? 1 : .4) + grain * (.05 + .07 * deep + .06 * rim) * edge;
    const o = (j * w + i) * 4; d[o] = Math.max(0, Math.min(255, H[j * w + i] * 255)); d[o + 1] = deep * 255; d[o + 2] = edge * 255; d[o + 3] = 255; }
  const t = new THREE.DataTexture(d, w, h, THREE.RGBAFormat); t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t; })();
const geo = new THREE.PlaneGeometry(FW, FH); geo.rotateX(Math.PI / 2); geo.rotateZ(Math.PI);   // 발끝 = +z, 앞면 = 위 (u 는 -x 쪽으로 자라요)
const born = new THREE.InstancedBufferAttribute(new Float32Array(N).fill(-1e4), 1); born.setUsage(THREE.DynamicDrawUsage); geo.setAttribute('aBorn', born);
const mat = new THREE.ShaderMaterial({ uniforms: { uT, map: { value: tex } }, transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6, toneMapped: false,
  blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.DstColorFactor, blendDst: THREE.SrcColorFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
  vertexShader: `attribute float aBorn; uniform float uT; varying float vK; varying vec2 vUv, vX, vZ;
#include <common>
#include <logdepthbuf_pars_vertex>
void main() { vUv = uv; float age = uT - aBorn; vX = -instanceMatrix[0].xz; vZ = instanceMatrix[2].xz;   // 텍스처 u·v 방향이 땅에서 어느 쪽인지
  vec4 mv = modelViewMatrix * instanceMatrix * vec4(position, 1.); vK = age > ${LIFE}. || age < 0. ? 0. : (1. - smoothstep(${LIFE * .45}, ${LIFE}., age)) * (1. - smoothstep(16., 38., -mv.z));
  gl_Position = projectionMatrix * mv;
  #include <logdepthbuf_vertex>
}`,
  fragmentShader: `uniform sampler2D map; varying float vK; varying vec2 vUv, vX, vZ;
#include <common>
#include <logdepthbuf_pars_fragment>
void main() {
  #include <logdepthbuf_fragment>
  if (vK < .01) discard; vec2 p = vec2(1. / 92., 0.), q = vec2(0., 1. / 132.); vec4 m = texture2D(map, vUv);
  float gu = texture2D(map, vUv + p).r - texture2D(map, vUv - p).r, gv = texture2D(map, vUv + q).r - texture2D(map, vUv - q).r;
  float sh = clamp(-dot(gu * vX + gv * vZ, vec2(-.66, .75)) * 1.45, -.2, .15);   // 늘 같은 쪽에서 비치는 빛 → 파인 턱이 부드럽게
  vec3 c = mix(vec3(1.), vec3(.76, .865, 1.015), m.g) + sh * vec3(1., .94, .82) + (m.r - .62) * .1 * (1. - m.g);
  gl_FragColor = vec4(mix(vec3(1.), c, m.b * vK) * .5, 1.); }` });
const im = new THREE.InstancedMesh(geo, mat, N), zero = new THREE.Matrix4().makeScale(0, 0, 0); for (let i = 0; i < N; i++) im.setMatrixAt(i, zero);
im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); im.frustumCulled = false; im.renderOrder = -.75; scene.add(im);   // 눈편지(-.5)보다 먼저 그려서 글씨를 가리지 않아요
let head = 0; const o = new THREE.Object3D(), up = new THREE.Vector3(0, 1, 0), nn = new THREE.Vector3(), qa = new THREE.Quaternion(), qb = new THREE.Quaternion();
function stamp(s, x, z, y, yaw, side) {
  const lx = Math.cos(yaw) * side * .17, lz = -Math.sin(yaw) * side * .17; x += lx; z += lz; if (!snowAt(s, x, z)) return false;
  const hAt = (a, b) => { let h = s.kind === 'fn' && s.at ? s.at(a, b) : null; if (h == null) h = y; return s.zone === 'sea' || s.zone === 'seawalk' ? Math.max(h, groundMeshY(a, b)) : h; }, e = .3;
  if (s.kind === 'fn') nn.set(hAt(x - e, z) - hAt(x + e, z), 2 * e, hAt(x, z - e) - hAt(x, z + e)).normalize(); else nn.copy(up);
  qa.setFromUnitVectors(up, nn); qb.setFromAxisAngle(up, yaw + side * .1 + (Math.random() - .5) * .12); o.quaternion.copy(qa).multiply(qb);
  o.position.set(x, hAt(x, z) + .045, z); const k = .94 + Math.random() * .12; o.scale.set(side * k, k, k); o.updateMatrix();
  im.setMatrixAt(head, o.matrix); born.array[head] = uT.value; head = (head + 1) % N; im.instanceMatrix.needsUpdate = born.needsUpdate = true; return true;
}

/* ---------- 뽀드득 소리 ---------- */
//   audio/snow-steps.wav = 0.42초짜리 걸음 8개를 이어 붙인 것. 실제 눈 밟는 녹음(Kenney, CC0)을 둥글게 다듬고, 고운 눈이 눌리는 '뽀·드·득'을 매끈하게 겹쳤어요
const STEP = { src: 'audio/snow-steps.wav', len: .42, n: 8 };
let buf = null, loading = false, bufs = null, last = 0, li = -1;
function load(AC) { if (buf || loading) return; loading = true;
  fetch(STEP.src).then(r => { if (!r.ok) throw r.status; return r.arrayBuffer(); }).then(ab => new Promise((ok, no) => AC.decodeAudioData(ab, ok, no))).then(b => { buf = b; }).catch(e => { console.warn('눈 밟는 소리', e); setTimeout(() => { loading = false; }, 20000); }); }
function make(AC) {   // 손가락으로 눈을 쓸 때: 걸음 소리와 달리 아주 낮고 고운 '사르륵'
  const sr = AC.sampleRate, k = hz => 1 - Math.exp(-2 * Math.PI * hz / sr); return Array.from({ length: 4 }, () => {
    const n = Math.floor(sr * .3), b = AC.createBuffer(1, n, sr), d = b.getChannelData(0), kb = k(620 + Math.random() * 160), kl = k(220); let b1 = 0, b2 = 0, b3 = 0, bl = 0, q = 0;
    for (let i = 0; i < n; i++) { b1 += (Math.random() * 2 - 1 - b1) * kb; b2 += (b1 - b2) * kb; b3 += (b2 - b3) * kb; bl += (b3 - bl) * kl; d[i] = (b3 - bl) * Math.pow(Math.sin(Math.PI * i / n), 2); q += d[i] * d[i]; }
    q = .1 / Math.sqrt(q / n); for (let i = 0; i < n; i++) d[i] *= q; return b; });
}
function out(AC, master, b, vol, rate, off, dur) { const s = AC.createBufferSource(), a = AC.createGain(); s.buffer = b; s.playbackRate.value = rate; a.gain.value = vol; s.connect(a).connect(master); if (dur) s.start(0, off, dur); else s.start(); return true; }
function crunch(vol = 1) {
  const AC = g('AC'), master = g('master'); if (!AC || !master || !g('soundOn')) return false; if (!buf) { load(AC); return false; }
  let i = Math.floor(Math.random() * STEP.n); if (i === li) i = (i + 1) % STEP.n; li = i;
  return out(AC, master, buf, .24 * vol * (.8 + Math.random() * .3), .93 + Math.random() * .14, i * STEP.len, STEP.len);
}
function brush(vol = 1) {
  const AC = g('AC'), master = g('master'); if (!AC || !master || !g('soundOn')) return false; if (!bufs) bufs = make(AC);
  return out(AC, master, bufs[Math.floor(Math.random() * bufs.length)], .2 * vol, .9 + Math.random() * .25);
}

/* ---------- 걷는 이들 따라가기 ---------- */
const W = new Map(); let steps = 0;
function walk(key, x, y, z, s0, stride, me) {
  let w = W.get(key); if (!w) { W.set(key, { x, z, d: 0, side: 1 }); return; }
  const dx = x - w.x, dz = z - w.z, d = Math.hypot(dx, dz); w.x = x; w.z = z; if (d > 3) { w.d = 0; return; } if (d < 1e-4) return;
  w.d += d; if (w.d < stride) return; w.d %= stride;
  const s = s0 || groundAt(x, z, y + .3).surf; if (!s) return; const top = s.kind === 'fn' ? y : (s.top != null ? s.top + (s.kind === 'disc' ? s.c.y : 0) : s.c.y); if (Math.abs(top - y) > .6 && s.kind !== 'obox') return;
  w.side = -w.side; const ok = stamp(s, x, z, s.kind === 'obox' ? y : top, Math.atan2(dx, dz), w.side);
  if (ok && me) { steps++; const n = performance.now(); if (n - last > 250) { last = n; crunch(); } }
}
g('tickers').push((t, dt) => { try {
  uT.value = t; if (!buf && !loading && g('AC') && g('soundOn')) load(g('AC')); const cp = camera.position, ride = g('MOUNT');
  if (P.mode === 'walk' && P.onGround && !(ride && ride.on) && !g('wishOpen')) walk('me', P.pos.x, P.pos.y, P.pos.z, P.surf, 1.15, true); else W.delete('me');
  COMP.forEach((c, i) => { const p = c.a.position; if (c.a.visible && c.mode !== 'seat' && p.distanceToSquared(cp) < 1600) walk('c' + i, p.x, p.y, p.z, null, .95); else W.delete('c' + i); });
  if (peers) peers.forEach((e, id) => { const p = e.a.position; if (e.walk && e.a.visible && p.distanceToSquared(cp) < 1600) walk('p' + id, p.x, p.y, p.z, null, 1.15); else W.delete('p' + id); });
  if (W.size > 60) W.clear();
} catch (e) { console.error('발자국', e); } });
window.__snowSteps = { snowAt, crunch, brush, make, im, born, mat, get steps() { return steps; }, get buf() { return buf; } };
})();
