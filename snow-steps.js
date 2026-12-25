// 👣 눈 위 발자국 · 보송한 새 눈 밟는 소리 (2026-12-25)
//   눈 바닥에서 걸으면 발자국이 번갈아 찍히고(약 40초 뒤 서서히 사라져요), 내 걸음마다 새 눈이 포옥 눌리는 소리가 나요.
//   - 나무 바닥·얼음·미술관 안·솜사탕·피자·하트곰 배 위에서는 찍히지도, 소리 나지도 않아요 (snowAt).
//   - 발자국은 모두 한 덩어리(InstancedMesh, 260개)로 그리고 오래된 것부터 다시 써서 휴대폰에서도 가벼워요.
//   - 소리는 처음 한 번 6가지를 만들어 두고 골라 틀어요. 소리 끄기·크기 설정(master)을 그대로 따라요.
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
const tex = (() => { const c = document.createElement('canvas'); c.width = 64; c.height = 96; const x = c.getContext('2d');
  const sole = (dx, dy, k) => { x.beginPath(); x.ellipse(32 + dx, 33 + dy, 19 * k, 25 * k, 0, 0, 7); x.ellipse(32 + dx, 73 + dy, 15 * k, 15 * k, 0, 0, 7); x.fill(); };
  x.fillStyle = 'rgba(255,255,255,.5)'; sole(0, 0, 1.24); x.globalCompositeOperation = 'destination-out'; x.fillStyle = '#000'; sole(0, 0, 1.02); x.globalCompositeOperation = 'source-over';   // 밀려난 눈 테두리
  x.fillStyle = 'rgba(112,136,190,.85)'; sole(0, 0, 1); x.fillStyle = 'rgba(66,88,146,.6)'; sole(-2.5, -2.5, .92); x.fillStyle = 'rgba(132,156,206,.75)'; sole(1.5, 2, .82);
  x.strokeStyle = 'rgba(70,92,150,.45)'; x.lineWidth = 3; for (let y = 18; y < 52; y += 9) { x.beginPath(); x.moveTo(20, y + 2); x.lineTo(44, y + 2); x.stroke(); }
  const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 4; return t; })();
const geo = new THREE.PlaneGeometry(.36, .54); geo.rotateX(Math.PI / 2); geo.rotateZ(Math.PI);   // 발끝 = +z, 앞면 = 위
const born = new THREE.InstancedBufferAttribute(new Float32Array(N).fill(-1e4), 1); born.setUsage(THREE.DynamicDrawUsage); geo.setAttribute('aBorn', born);
const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 });
mat.onBeforeCompile = sh => { sh.uniforms.uT = uT;
  sh.vertexShader = 'attribute float aBorn; uniform float uT; varying float vAge;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvAge = uT - aBorn;');
  sh.fragmentShader = 'varying float vAge;\n' + sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>\nif (vAge > ${LIFE}.0) discard; diffuseColor.a *= 1.0 - smoothstep(${LIFE * .45}, ${LIFE}.0, vAge);`); };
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

/* ---------- 보송보송한 새 눈 밟는 소리 ---------- */
let bufs = null, last = 0, li = -1;
function make(AC) {   // 갓 쌓인 눈이 '포옥' 눌리는 낮고 둥근 소리 + 고운 눈가루가 '사박' 뭉치는 소리. 삑 하는 음이나 딱딱 끊기는 알갱이(언 눈 소리)는 넣지 않아요
  const sr = AC.sampleRate, k = hz => 1 - Math.exp(-2 * Math.PI * hz / sr); return Array.from({ length: 6 }, () => {
    const len = .34 + Math.random() * .08, n = Math.floor(sr * len), b = AC.createBuffer(1, n, sr), d = b.getChannelData(0), fine = new Float32Array(n);
    const peak = .2 + Math.random() * .06, kb = k(480 + Math.random() * 140), kl = k(230), kt = k(1500 + Math.random() * 300), kh = k(500);
    const press = u => u < peak ? Math.pow(Math.sin(u / peak * Math.PI / 2), 2) : Math.pow(Math.cos((u - peak) / (1 - peak) * Math.PI / 2), 2.4);   // 천천히 눌렸다가 스르르
    for (let i = 0; i < n;) { const w = Math.floor(sr * (.012 + Math.random() * .016)), v = .3 + Math.random() * .7;   // 앞뒤가 둥근 눈가루 알갱이를 겹쳐서
      for (let j = 0; j < w && i + j < n; j++) fine[i + j] += v * Math.pow(Math.sin(Math.PI * j / w), 2); i += Math.floor(w * (.4 + Math.random() * .35)); }
    let b1 = 0, b2 = 0, bl = 0, t1 = 0, t2 = 0, th = 0;
    for (let i = 0; i < n; i++) { const w = Math.random() * 2 - 1, e = press(i / n);
      b1 += (w - b1) * kb; b2 += (b1 - b2) * kb; bl += (b2 - bl) * kl;                 // 포옥
      t1 += (w - t1) * kt; t2 += (t1 - t2) * kt; th += (t2 - th) * kh;                 // 사박
      d[i] = ((b2 - bl) * 1.4 + (t2 - th) * 1.35 * fine[i]) * e; }
    let q = 0, m = 0; for (let i = 0; i < n; i++) q += d[i] * d[i]; q = .12 / Math.sqrt(q / n); for (let i = 0; i < n; i++) m = Math.max(m, Math.abs(d[i] * q)); q *= Math.min(1, .95 / m); for (let i = 0; i < n; i++) d[i] *= q; return b; });
}
function crunch(vol = 1, rate = 1) {
  const AC = g('AC'), master = g('master'); if (!AC || !master || !g('soundOn')) return false; if (!bufs) bufs = make(AC);
  let i = Math.floor(Math.random() * bufs.length); if (i === li) i = (i + 1) % bufs.length; li = i;
  const s = AC.createBufferSource(), a = AC.createGain(); s.buffer = bufs[i]; s.playbackRate.value = rate * (.9 + Math.random() * .2); a.gain.value = .2 * vol * (.8 + Math.random() * .35); s.connect(a).connect(master); s.start(); return true;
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
  uT.value = t; const cp = camera.position, ride = g('MOUNT');
  if (P.mode === 'walk' && P.onGround && !(ride && ride.on) && !g('wishOpen')) walk('me', P.pos.x, P.pos.y, P.pos.z, P.surf, 1.15, true); else W.delete('me');
  COMP.forEach((c, i) => { const p = c.a.position; if (c.a.visible && c.mode !== 'seat' && p.distanceToSquared(cp) < 1600) walk('c' + i, p.x, p.y, p.z, null, .95); else W.delete('c' + i); });
  if (peers) peers.forEach((e, id) => { const p = e.a.position; if (e.walk && e.a.visible && p.distanceToSquared(cp) < 1600) walk('p' + id, p.x, p.y, p.z, null, 1.15); else W.delete('p' + id); });
  if (W.size > 60) W.clear();
} catch (e) { console.error('발자국', e); } });
window.__snowSteps = { snowAt, crunch, make, im, born, get steps() { return steps; }, get bufs() { return bufs; } };
})();
