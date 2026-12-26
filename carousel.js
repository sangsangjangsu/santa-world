// 🎠 반짝 회전목마 (2026-12-26)
//   광장 북동쪽(CC)에 있어요. 말 대신 루돌프(deer) · 모닥냥(cat) · 순둥하트곰(bear) 이 세 마리씩, 모두 아홉 자리예요.
//   - 도는 각도는 시계(Date.now)로 정해요 → 친구 화면에서도 똑같이 돌아서 같은 자리에 앉아 보여요 (presence mg = 자리 번호)
//   - 동물은 달리는 모습 한 장면을 굳혀서(bake) 종류마다 한 번에 그려요 → 휴대폰에서도 가벼워요
//   - 움직이지 않는 물건은 색을 넣어 한 덩어리로 합쳐요 (Bake)
//   - 미리 보기: 주소 뒤 ?carousel (앞으로 바로) · ?carousel=ride (바로 타기) · 훅 window.__mgr
(function () {
'use strict';
const U = window.__ui; if (!U || !U.eval || !window.THREE) return;
const X = U.eval(`({ scene, camera, P, player, tickers, MODELS, xWhen, instModel, PET_KIND, envTex, glowTex, canvasTex, HUB_TOP, PROP_BLK, SPAWNS, teleport, ACT_EXTRA, ACT_FN, ACT_PROBES, npcs, COMP, peers, tracks,
  makeAvatar, avPlay, elfSeat, showBubble, sfx, say, toast, bell, NOTES, emitDust, MOUNT, dismount, dropItem, SK, skateOff, canvas,
  get musicOn() { return musicOn; }, get soundOn() { return soundOn; }, get AC() { return AC; }, get dragging() { return dragging; }, get roll() { return roll; },
  get yaw() { return camYaw; }, set yaw(v) { camYaw = v; }, get pitch() { return camPitch; }, set pitch(v) { camPitch = v; }, set dist(v) { camDist = v; } })`);
const { scene, camera, P, player, HUB_TOP } = X, PI = Math.PI, TAU = PI * 2;
const V = (x, y, z) => new THREE.Vector3(x, y, z), RV = (a, b) => a + Math.random() * (b - a), sm = k => k * k * (3 - 2 * k);
const $ = s => document.querySelector(s);

/* ---------- 조절값 ---------- */
const CC = V(12, HUB_TOP, -8.6);          // 자리
const RD = 6.0, DECK = .45, EAVE = 5.05;  // 바닥 반지름 · 바닥 높이 · 지붕 처마 높이
const RM = 4.55, N = 9;                   // 동물이 도는 반지름 · 마릿수
const SPIN = .34, BOB = .3;               // 도는 빠르기(라디안/초) · 오르내리는 폭
const KINDS = [
  { k: 'deer', nm: '루돌프', em: '🦌', h: 2.0, lift: .5, seat: [1.0, -.36], pole: .1, hi: '루돌프 코가 반짝! 하늘까지 달려요~' },
  { k: 'cat', nm: '모닥냥', em: '🐱', h: 1.85, lift: .5, seat: [.86, -.36], pole: .04, hi: '냐옹~ 꼭 잡아요, 출발한다냥!' },
  { k: 'bear', nm: '순둥하트곰', em: '🐻‍❄️', h: 2.35, lift: .42, seat: [.98, -.66], pole: 0, hi: '포근포근 어부바~ 천천히 돌아요 💗' },
];
const NPC_AT = [5, 7];                    // 먼저 타고 있는 요정 친구 자리 (순둥하트곰 · 모닥냥)
const GOLD = 0xf0bd58, ROSE = 0xe8708f, CREAM = 0xffeedb, MINT = 0x8fd8c0, SKY = 0x9cc6f0, RED = 0xd23f52;

/* ---------- 색 넣어 한 덩어리로 합치기 ---------- */
function Bake() {
  const pos = [], nor = [], col = [], idx = [], m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), n3 = new THREE.Matrix3(), v = V(0, 0, 0), c = new THREE.Color();
  return {
    add(g, color, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx, order = 'XYZ') {
      m.compose(V(x, y, z), q.setFromEuler(e.set(rx, ry, rz, order)), V(sx, sy, sz)); n3.getNormalMatrix(m); const base = pos.length / 3, p = g.attributes.position, n = g.attributes.normal, gc = g.attributes.color; c.set(color);
      for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(m); pos.push(v.x, v.y, v.z); v.fromBufferAttribute(n, i).applyMatrix3(n3).normalize(); nor.push(v.x, v.y, v.z); if (gc) col.push(gc.getX(i), gc.getY(i), gc.getZ(i)); else col.push(c.r, c.g, c.b); }
      if (g.index) for (let i = 0; i < g.index.count; i++) idx.push(base + g.index.getX(i)); else for (let i = 0; i < p.count; i++) idx.push(base + i); g.dispose(); return this;
    },
    geo() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeBoundingSphere(); return g; },
  };
}
// 색이 스스로 은은하게 빛나는 재질 (밤에도 예쁘게 보이도록)
function glowMat(o, k) { const m = new THREE.MeshStandardMaterial(Object.assign({ vertexColors: true, roughness: .55 }, o)); m.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\ntotalEmissiveRadiance += vColor.rgb * ${k.toFixed(2)};`); }; m.customProgramCacheKey = () => 'mgr' + k; return m; }
const PAINT = glowMat({ side: THREE.DoubleSide }, .2), METAL = glowMat({ metalness: .55, roughness: .3, envMap: X.envTex || null, envMapIntensity: .9 }, .26);
const cyl = (a, b, h, s = 16) => new THREE.CylinderGeometry(a, b, h, s), sph = (r, s = 14) => new THREE.SphereGeometry(r, s, Math.ceil(s * .7)), tor = (r, t, s = 48, a = TAU) => new THREE.TorusGeometry(r, t, 8, s, a);
const heartS = s => { const h = new THREE.Shape(); h.moveTo(0, -.9 * s); h.bezierCurveTo(-1.5 * s, .1 * s, -.8 * s, 1.15 * s, 0, .45 * s); h.bezierCurveTo(.8 * s, 1.15 * s, 1.5 * s, .1 * s, 0, -.9 * s); return h; };
const heartG = (s, d = .12) => { const g = new THREE.ExtrudeGeometry(heartS(s), { depth: d, bevelEnabled: true, bevelSize: d * .5, bevelThickness: d * .5, bevelSegments: 3, curveSegments: 12 }); g.translate(0, 0, -d / 2); return g; };
const dirX = a => Math.sin(a), dirZ = a => Math.cos(a);

/* ---------- 몸체 ---------- */
const root = new THREE.Group(); root.name = 'carousel'; root.position.copy(CC); scene.add(root);
const rot = new THREE.Group(); root.add(rot);
const mesh = (parent, g, m) => { const o = new THREE.Mesh(g, m); parent.add(o); return o; };
{ // 땅에 붙은 받침 (안 돌아요)
  const b = Bake(), g = Bake(); b.add(cyl(6.42, 6.5, .22, 72), CREAM, 0, .09, 0); b.add(cyl(6.12, 6.12, .3, 72), ROSE, 0, .24, 0); g.add(tor(6.42, .06, 96), GOLD, 0, .2, 0, PI / 2);
  mesh(root, b.geo(), PAINT); mesh(root, g.geo(), METAL);
  const gl = mesh(root, new THREE.CircleGeometry(10, 48), new THREE.MeshBasicMaterial({ map: X.glowTex, color: 0xffb27a, transparent: true, opacity: .3, depthWrite: false })); gl.rotation.x = -PI / 2; gl.position.y = .02;
}
// 지붕 옆모습 (0 꼭대기 → 1 처마): 가운데가 살짝 꺼진 천막
const TOPH = 3.35, RE = 6.35, tentR = u => .28 + (RE - .28) * u, tentY = u => EAVE + .82 + TOPH * Math.pow(1 - u, 1.55);
{
  const b = Bake(), g = Bake();
  // 바닥 널: 크림 · 분홍 부챗살
  const fan = (r0, r1, y, n, cols, up) => { const p = [], no = [], c = [], q = new THREE.Color(), S = 4; for (let i = 0; i < n; i++) { q.set(cols[i % cols.length]); for (let s = 0; s < S; s++) { const a = (i + s / S) / n * TAU, e = (i + (s + 1) / S) / n * TAU, t = [[r0, a], [r1, a], [r1, e], [r0, a], [r1, e], [r0, e]]; if (!up) t.reverse(); t.forEach(([r, w]) => { p.push(dirX(w) * r, y, dirZ(w) * r); no.push(0, up ? 1 : -1, 0); c.push(q.r, q.g, q.b); }); } }
    const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); o.setAttribute('normal', new THREE.Float32BufferAttribute(no, 3)); o.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); return o; };
  b.add(cyl(RD, RD, .14, 72), 0xb8705a, 0, DECK - .08, 0); b.add(fan(1.4, RD - .5, DECK, 18, [0xf3c9a6, 0xe9b08c], true), 0); b.add(fan(RD - .5, RD, DECK, 36, [ROSE, CREAM], true), 0);
  g.add(tor(RD, .07, 96), GOLD, 0, DECK, 0, PI / 2); g.add(tor(RD - .5, .025, 96), GOLD, 0, DECK + .01, 0, PI / 2);
  // 천장
  { const cb = Bake(); cb.add(fan(.5, RE - .1, EAVE + .3, 18, [0xffa9a0, 0xffd29a], false), 0); mesh(rot, cb.geo(), glowMat({ side: THREE.DoubleSide }, .62)); }   // 전구 불빛을 받은 따뜻한 천장
  for (let i = 0; i < 18; i++) { const a = i / 18 * TAU; g.add(new THREE.BoxGeometry(.05, .05, RE - .6), GOLD, dirX(a) * RE / 2, EAVE + .27, dirZ(a) * RE / 2, 0, a, 0); }
  // 줄무늬 천막 지붕 + 금빛 살
  const G = 18, S = 4, H = 14, p = [], no = [], c = [], q = new THREE.Color();
  const pt = (u, a, gore) => { const r = tentR(u), w = 1 + .025 * Math.sin(gore * PI) * u; return V(dirX(a) * r * w, tentY(u), dirZ(a) * r * w); };
  for (let i = 0; i < G; i++) { q.set([ROSE, CREAM][i % 2]); for (let s = 0; s < S; s++) for (let h = 0; h < H; h++) { const a = (i + s / S) / G * TAU, e = (i + (s + 1) / S) / G * TAU, u = h / H, w = (h + 1) / H, A = pt(u, a, s / S), B = pt(w, a, s / S), C = pt(w, e, (s + 1) / S), D = pt(u, e, (s + 1) / S), n = B.clone().sub(A).cross(C.clone().sub(A)).normalize(); [A, B, C, A, C, D].forEach(v => { p.push(v.x, v.y, v.z); no.push(n.x, n.y, n.z); c.push(q.r, q.g, q.b); }); } }
  { const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); o.setAttribute('normal', new THREE.Float32BufferAttribute(no, 3)); o.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); b.add(o, 0); }
  for (let i = 0; i < G; i++) { const a = i / G * TAU, k = []; for (let h = 0; h <= 10; h++) k.push(pt(h / 10, a, 0).add(V(0, .03, 0))); g.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(k), 14, .035, 5), GOLD); }
  // 꼭대기: 금빛 구슬 + 큰 하트
  const ty = tentY(0); g.add(cyl(.34, .42, .3, 20), GOLD, 0, ty + .02, 0); g.add(sph(.3, 18), GOLD, 0, ty + .38, 0); g.add(cyl(.06, .08, .6, 10), GOLD, 0, ty + .8, 0); b.add(heartG(.52, .26), 0xff6f92, 0, ty + 1.5, 0);
  // 가운데 기둥
  b.add(cyl(1.5, 1.62, .5, 36), ROSE, 0, DECK + .25, 0); g.add(tor(1.56, .06, 48), GOLD, 0, DECK + .5, 0, PI / 2); g.add(tor(1.5, .07, 48), GOLD, 0, EAVE - .35, 0, PI / 2); b.add(cyl(2.3, 1.46, .65, 36), CREAM, 0, EAVE - .02, 0); g.add(tor(2.3, .05, 48), GOLD, 0, EAVE + .28, 0, PI / 2);
  // 처마 고리
  g.add(tor(RE + .03, .075, 108), GOLD, 0, EAVE + .86, 0, PI / 2); g.add(tor(RE + .03, .04, 108), GOLD, 0, EAVE + .2, 0, PI / 2);
  // 동물 기둥: 꽈배기 금 기둥
  for (let i = 0; i < N; i++) { const K = KINDS[i % 3], a = i / N * TAU, f = a + PI / 2, x = dirX(a) * RM + dirX(f) * K.pole, z = dirZ(a) * RM + dirZ(f) * K.pole, h = EAVE + .28 - DECK; g.add(cyl(.05, .05, h, 10), GOLD, x, DECK + h / 2, z); g.add(cyl(.12, .2, .1, 14), GOLD, x, DECK + .05, z); g.add(cyl(.2, .1, .14, 14), GOLD, x, EAVE + .2, z);
    const tw = []; for (let k = 0; k <= 60; k++) { const u = k / 60, w = u * TAU * 7; tw.push(V(x + Math.cos(w) * .05, DECK + .1 + u * (h - .2), z + Math.sin(w) * .05)); } g.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(tw), 110, .02, 4), CREAM); }
  mesh(rot, b.geo(), PAINT); mesh(rot, g.geo(), METAL);
}
/* 그림판: 처마 장식 띠 (물결 모양) · 가운데 기둥 거울 */
const SN = (c, R) => { for (let i = 0; i < 6; i++) { c.save(); c.rotate(i * PI / 3); c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -R); c.moveTo(0, -R * .52); c.lineTo(-R * .26, -R * .8); c.moveTo(0, -R * .52); c.lineTo(R * .26, -R * .8); c.stroke(); c.restore(); } };
const HT = (c, s) => { c.beginPath(); c.moveTo(0, s * .9); c.bezierCurveTo(-s * 1.5, -s * .1, -s * .8, -s * 1.15, 0, -s * .45); c.bezierCurveTo(s * .8, -s * 1.15, s * 1.5, -s * .1, 0, s * .9); c.fill(); };
const PAW = (c, s) => { c.beginPath(); c.ellipse(0, s * .3, s * .55, s * .45, 0, 0, 7); c.fill(); [[-.62, -.15], [-.24, -.55], [.24, -.55], [.62, -.15]].forEach(([x, y]) => { c.beginPath(); c.ellipse(x * s, y * s, s * .19, s * .26, 0, 0, 7); c.fill(); }); };
{
  const W = 512, H = 256, band = X.canvasTex(W * 3, H, c => { c.clearRect(0, 0, W * 3, H); for (let i = 0; i < 6; i++) { const w = W / 2, x = i * w; c.save(); c.beginPath(); c.moveTo(x, 0); c.lineTo(x + w, 0); c.lineTo(x + w, 170); c.quadraticCurveTo(x + w * .96, 240, x + w / 2, 248); c.quadraticCurveTo(x + w * .04, 240, x, 170); c.closePath(); c.fillStyle = ['#d95f80', '#fff0de'][i % 2]; c.fill(); c.lineWidth = 12; c.strokeStyle = '#eebb55'; c.stroke(); c.clip();
      c.translate(x + w / 2, 122); c.fillStyle = i % 2 ? '#f7cdd6' : '#c84d70'; c.beginPath(); c.arc(0, 0, 74, 0, 7); c.fill(); c.strokeStyle = '#eebb55'; c.lineWidth = 6; c.stroke(); c.lineCap = 'round'; const m = i % 3; c.fillStyle = i % 2 ? '#d8506f' : '#fff0de'; if (m === 0) { c.translate(0, 5); HT(c, 40); } if (m === 1) { c.strokeStyle = c.fillStyle; c.lineWidth = 9; SN(c, 54); } if (m === 2) PAW(c, 58); c.restore(); } });
  band.wrapS = THREE.RepeatWrapping; band.repeat.set(4, 1); band.anisotropy = 4;
  const o = mesh(rot, new THREE.CylinderGeometry(RE, RE, 1.0, 96, 1, true), new THREE.MeshStandardMaterial({ map: band, alphaTest: .5, side: THREE.DoubleSide, roughness: .6, emissive: 0xffffff, emissiveMap: band, emissiveIntensity: .24 })); o.position.y = EAVE + .37;
  const mir = X.canvasTex(1024, 512, c => { for (let i = 0; i < 4; i++) { const x = i * 256; c.fillStyle = i % 2 ? '#fff0de' : '#f3b7c5'; c.fillRect(x, 0, 256, 512); c.fillStyle = '#e8b54f'; c.fillRect(x - 5, 0, 10, 512); c.beginPath(); c.moveTo(x + 40, 470); c.lineTo(x + 40, 170); c.arc(x + 128, 170, 88, PI, 0); c.lineTo(x + 216, 470); c.closePath(); const g = c.createLinearGradient(x, 80, x + 200, 470); g.addColorStop(0, '#ffe9c8'); g.addColorStop(.45, '#f6b8cf'); g.addColorStop(1, '#8f9fe0'); c.fillStyle = g; c.fill(); c.lineWidth = 13; c.strokeStyle = '#e8b54f'; c.stroke();
      c.save(); c.clip(); c.fillStyle = 'rgba(255,255,255,.35)'; c.beginPath(); c.moveTo(x + 60, 470); c.lineTo(x + 170, 90); c.lineTo(x + 205, 90); c.lineTo(x + 95, 470); c.fill(); c.restore(); c.save(); c.translate(x + 128, 46); c.fillStyle = '#d8506f'; HT(c, 21); c.restore(); } });
  mir.wrapS = THREE.RepeatWrapping; mir.repeat.set(2, 1);
  const m = mesh(rot, new THREE.CylinderGeometry(1.42, 1.42, EAVE - .85 - DECK, 48, 1, true), new THREE.MeshStandardMaterial({ map: mir, roughness: .3, metalness: .1, envMap: X.envTex || null, envMapIntensity: .5, emissive: 0xffffff, emissiveMap: mir, emissiveIntensity: .3 })); m.position.y = (DECK + .5 + EAVE - .35) / 2;
}
/* ---------- 반짝이는 전구 (한 번에 그려요). ph 불빛이 달려가는 순서, sp 빠르기, s 크기 ---------- */
const uT = { value: 0 };
function bulbs(list) {
  const n = list.length, p = new Float32Array(n * 3), c = new Float32Array(n * 3), a = new Float32Array(n * 3), q = new THREE.Color(); list.forEach((b, i) => { p.set([b.x, b.y, b.z], i * 3); q.set(b.c); c.set([q.r, q.g, q.b], i * 3); a.set([b.ph, b.sp, b.s], i * 3); });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.setAttribute('aB', new THREE.BufferAttribute(a, 3));
  const m = new THREE.PointsMaterial({ size: 1, map: X.glowTex, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
  m.onBeforeCompile = sh => { sh.uniforms.uT = uT; sh.vertexShader = 'attribute vec3 aB; uniform float uT;\n' + sh.vertexShader.replace('#include <color_vertex>', '#include <color_vertex>\nfloat tw = pow(.5 + .5 * sin(aB.x - uT * aB.y), 2.5); vColor.rgb *= .5 + 1.1 * tw;').replace('gl_PointSize = size;', 'gl_PointSize = size * aB.z * (.8 + .45 * tw);'); }; m.customProgramCacheKey = () => 'mgrBulb';
  return new THREE.Points(g, m);
}
{
  const WARM = 0xffc26a, L = [], put = (x, y, z, c, ph, sp, s) => L.push({ x, y, z, c, ph, sp, s }), JEWEL = [0xffb84e, 0xff4f8a, 0xffd070, 0x3fdcae, 0xffb84e, 0x5aa2ff];
  for (let i = 0; i < 96; i++) { const a = i / 96 * TAU; put(dirX(a) * (RE + .12), EAVE + .88, dirZ(a) * (RE + .12), JEWEL[i % 6], i * TAU / 6, 5, .62); }                       // 처마 위: 색색 전구가 달려가요
  for (let i = 0; i < 72; i++) { const a = i / 72 * TAU, w = Math.abs(Math.sin(a * 12)); put(dirX(a) * (RE + .1), EAVE - .1 + .24 * (1 - w), dirZ(a) * (RE + .1), WARM, i * TAU / 4, -4, .36); }   // 물결 아래
  for (let i = 0; i < 18; i++) { const a = i / 18 * TAU; for (let k = 1; k < 10; k++) { const u = k / 10; put(dirX(a) * tentR(u), tentY(u) + .09, dirZ(a) * tentR(u), i % 2 ? 0xff6f9c : WARM, k * .8, -3.2, .46); } for (let k = 1; k < 7; k++) { const r = 2.2 + k * .58; put(dirX(a) * r, EAVE + .18, dirZ(a) * r, k % 2 ? WARM : 0xff8fae, k * .9, 3.4, .42); } }   // 지붕 살 · 천장
  for (let i = 0; i < 60; i++) { const a = i / 60 * TAU; put(dirX(a) * (RD + .06), DECK - .02, dirZ(a) * (RD + .06), i % 3 ? WARM : 0xff5f90, i * TAU / 5, 4.4, .42); }        // 바닥 둘레
  for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; for (let k = 0; k < 9; k++) put(dirX(a) * 1.5, DECK + .7 + k * .42, dirZ(a) * 1.5, k % 2 ? 0xffe0a0 : 0xff9ab8, k * .8 + i, 3.6, .3); }      // 가운데 기둥
  { const ty = tentY(0) + 1.5, s = .66; for (let i = 0; i < 26; i++) { const t = i / 26 * TAU; put(s * 1.02 * Math.pow(Math.sin(t), 3), ty + s * (.8 * Math.cos(t) - .3 * Math.cos(2 * t) - .12 * Math.cos(3 * t)), 0, 0xffa0ba, i * TAU / 13, 5, .4); } }        // 꼭대기 하트
  rot.add(bulbs(L));
  const D = []; for (let i = 0; i < 90; i++) { const a = RV(0, TAU), r = RV(2, 7.6); D.push({ x: dirX(a) * r, y: RV(.8, 9.6), z: dirZ(a) * r, c: JEWEL[i % 6], ph: RV(0, 40), sp: RV(1.2, 3), s: RV(.08, .2) }); } root.add(bulbs(D));   // 둘레에 떠 있는 반짝이
}

/* ---------- 동물 ---------- */
// 움직이는 모델의 한 장면을 굳혀요 (키 K.h 로 맞추고, 발이 y=0)
function bakePose(K) {
  const o = X.instModel(K.k); if (!o) return null; o.scale.setScalar(K.h); const clip = X.MODELS[K.k].animations.find(a => a.name === 'Run'); if (clip) { const mx = new THREE.AnimationMixer(o); mx.clipAction(clip).play(); mx.setTime(clip.duration * .3); } o.updateMatrixWorld(true); let out = null;
  o.traverse(m => { if (!m.isSkinnedMesh || out) return; m.skeleton.update(); const src = m.geometry, n = src.attributes.position.count, p = new Float32Array(n * 3), v = V(0, 0, 0); for (let i = 0; i < n; i++) { m.boneTransform(i, v.fromBufferAttribute(src.attributes.position, i)); v.applyMatrix4(m.matrixWorld); p.set([v.x, v.y, v.z], i * 3); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('uv', src.attributes.uv); g.setIndex(src.index); smoothN(g); const mt = m.material.clone(); mt.normalMap = null; out = { g, m: mt }; }); return out;
}
// 이음새(uv가 갈라진 곳)에서도 매끈하게: 같은 자리 점끼리 법선을 더해요
function smoothN(g) { g.computeVertexNormals(); const p = g.attributes.position, n = g.attributes.normal, M = new Map(), key = i => Math.round(p.getX(i) * 2e3) + ',' + Math.round(p.getY(i) * 2e3) + ',' + Math.round(p.getZ(i) * 2e3); for (let i = 0; i < p.count; i++) { const k = key(i), a = M.get(k) || [0, 0, 0]; a[0] += n.getX(i); a[1] += n.getY(i); a[2] += n.getZ(i); M.set(k, a); } for (let i = 0; i < p.count; i++) { const a = M.get(key(i)), l = Math.hypot(...a) || 1; n.setXYZ(i, a[0] / l, a[1] / l, a[2] / l); } }
function bakeBear(K, src) { let out = null; const o = src.clone(true); o.scale.setScalar(K.h / src.userData.h); o.rotation.x = .2; o.updateMatrixWorld(true); o.traverse(m => { if (!m.isMesh || out) return; const s = m.geometry, n = s.attributes.position.count, p = new Float32Array(n * 3), v = V(0, 0, 0); for (let i = 0; i < n; i++) { v.fromBufferAttribute(s.attributes.position, i).applyMatrix4(m.matrixWorld); p.set([v.x, v.y, v.z], i * 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('uv', s.attributes.uv); g.setIndex(s.index); smoothN(g); const mt = m.material.clone(); mt.normalMap = null; mt.color.setRGB(.72, .7, .77); mt.emissiveIntensity = .13; out = { g, m: mt }; }); return out; }
// 안장과 장식 (동물마다 다르게). 담요는 등에 광선을 쏘아 몸 모양에 꼭 맞게 덮어요
function drape(body, K, z0, z1, y0, A, b, g, color) {
  const probe = new THREE.Mesh(body.g, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })), rc = new THREE.Raycaster(), nz = 8, na = 18, pts = []; let last = .4;
  for (let i = 0; i <= nz; i++) for (let j = 0; j <= na; j++) { const z = z0 + (z1 - z0) * i / nz, a = -A + 2 * A * j / na, d = V(Math.sin(a), Math.cos(a), 0); rc.set(V(0, y0, z), d); const h = rc.intersectObject(probe)[0], r = h ? Math.max(.12, h.distance) : last;   /* 몸 안에서 밖으로 쏴서 꼬리·뿔에는 안 걸려요 */ last = r; pts.push(V(0, y0, z).addScaledVector(d, r + .03)); }
  const p = [], ix = []; pts.forEach(v => p.push(v.x, v.y, v.z)); for (let i = 0; i < nz; i++) for (let j = 0; j < na; j++) { const k = i * (na + 1) + j; ix.push(k, k + na + 1, k + 1, k + 1, k + na + 1, k + na + 2); }
  const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); o.setIndex(ix); o.computeVertexNormals(); b.add(o, color);
  const at = (i, j) => pts[i * (na + 1) + j], e = []; for (let j = 0; j <= na; j++) e.push(at(0, j)); for (let i = 1; i <= nz; i++) e.push(at(i, na)); for (let j = na - 1; j >= 0; j--) e.push(at(nz, j)); for (let i = nz - 1; i > 0; i--) e.push(at(i, 0));
  g.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(e, true), 120, .024, 6, true), GOLD); [at(0, 0), at(nz, 0), at(0, na), at(nz, na)].forEach(v => g.add(sph(.055, 10), GOLD, v.x, v.y - .05, v.z)); return pts[Math.round(nz / 2) * (na + 1) + na / 2].y;
}
function dress(K, body) {
  const b = Bake(), g = Bake(), [sy, sz] = K.seat;
  if (K.k === 'bear') { b.add(sph(.42, 18), ROSE, 0, sy - .1, sz, 0, 0, 0, 1, .3, .8); g.add(tor(.41, .035, 32), GOLD, 0, sy - .1, sz, PI / 2, 0, 0, 1, .8, 1); g.add(cyl(.05, .05, .55, 8), GOLD, 0, sy - .24, sz + .3, PI / 2 - .3); }
  else { const top = drape(body, K, sz - .26, sz + .3, K.h * .3, 1.35, b, g, K.k === 'deer' ? RED : 0x4f93d6); K.seat[0] = top + .06; b.add(sph(.3, 18), CREAM, 0, top + .02, sz, 0, 0, 0, 1, .3, .95); g.add(tor(.29, .025, 28), GOLD, 0, top + .03, sz, PI / 2, 0, 0, 1, .95, 1); }
  return { b: b.geo(), g: g.geo() };
}
const HERD = [];   // { K, list: InstancedMesh[], at: 자리 번호[] }
function herd(j, body) {
  if (!body) return; const K = KINDS[j], at = []; for (let i = j; i < N; i += 3) at.push(i); const d = dress(K, body), list = [[body.g, body.m], [d.b, PAINT], [d.g, METAL]].map(([g, m]) => { const o = new THREE.InstancedMesh(g, m, at.length); o.frustumCulled = false; rot.add(o); return o; });
  if (K.k === 'deer') { const ng = sph(.1, 16), q = K.h / 2; ng.translate(.16 * q, 1.03 * q, .872 * q);   // 빨간 코 (모델의 갈색 코 자리)
    const o = new THREE.InstancedMesh(ng, new THREE.MeshStandardMaterial({ color: 0xff2020, emissive: 0xff1010, emissiveIntensity: .9, roughness: .25 }), at.length); o.frustumCulled = false; rot.add(o); list.push(o); K.nose = o.material; }
  HERD.push({ K, list, at });
}
(function wait() { if (X.MODELS.deer && X.MODELS.cat) { try { herd(0, bakePose(KINDS[0])); herd(1, bakePose(KINDS[1])); } catch (e) { console.error('회전목마 동물', e); } } else setTimeout(wait, 400); })();
X.xWhen('bear', src => herd(2, bakeBear(KINDS[2], src)));

/* ---------- 자리 계산 ---------- */
let T = 0, theta = 0;
const clock = () => { T = Date.now() / 1000 % 1e5; theta = T * SPIN % TAU; };
const lift = i => DECK + KINDS[i % 3].lift + Math.sin(T * 1.55 + i * 2.2) * BOB;
const NAMES = i => KINDS[i % 3].nm;
function seatPos(i, out) { const K = KINDS[i % 3], a = i / N * TAU + theta, f = a + PI / 2; return out.set(CC.x + dirX(a) * RM + dirX(f) * K.seat[1], CC.y + lift(i) + K.seat[0], CC.z + dirZ(a) * RM + dirZ(f) * K.seat[1]); }
const seatYaw = i => i / N * TAU + theta + PI / 2;
const riders = NPC_AT.map((i, k) => { const a = X.makeAvatar([0x6fc6a8, 0xf0a94e][k], { seated: true }); scene.add(a); X.elfSeat(a, true); X.avPlay(a, 'SitHold', 0); return { a, i, cheer: RV(4, 12) }; });
const taken = i => NPC_AT.includes(i) || [...X.peers.values()].some(e => e.mg === i);

/* ---------- 타기 · 내리기 ---------- */
const R = { on: false, i: -1, k: 0, from: V(0, 0, 0), cheer: 0, tm: 0 }; let near = -1;
const inHub = () => Math.abs(P.pos.y - HUB_TOP) < 1.2, dC = () => Math.hypot(P.pos.x - CC.x, P.pos.z - CC.z), _p = V(0, 0, 0), _c = V(0, 0, 0), _t = V(0, 0, 0);
document.head.insertAdjacentHTML('beforeend', `<style>#mgrBar{position:fixed;z-index:7;left:50%;transform:translateX(-50%);bottom:calc(env(safe-area-inset-bottom,0px) + 64px);display:flex;gap:10px}#mgrBar[hidden]{display:none}#mgrBar .btn{white-space:nowrap}
body.onMgr #joy,body.onMgr #jumpBtn,body.onMgr #act,body.onMgr #restBtn{display:none!important}@media (max-width:520px){#mgrBar .btn{font-size:14px;padding:9px 14px}}</style>`);
document.body.insertAdjacentHTML('beforeend', '<div id="mgrBar" hidden><button id="mgrYay" class="btn">🙌 야호!</button><button id="mgrOff" class="btn">내리기</button></div>');
function pick() { let b = -1, bd = 1e9; for (let i = 0; i < N; i++) { if (taken(i)) continue; seatPos(i, _p); const d = Math.hypot(_p.x - P.pos.x, _p.z - P.pos.z); if (d < bd) { bd = d; b = i; } } return b; }
function song() { if (!X.tracks.mgr) { const a = new Audio(); a.loop = true; a.preload = 'auto'; a.src = 'audio/carousel_waltz.mp3'; a.volume = 0; X.tracks.mgr = { a, v: 0 }; } if (X.musicOn) { const pr = X.tracks.mgr.a.play(); if (pr) pr.catch(() => {}); } }
function board(i = near) {
  if (R.on || P.mode !== 'walk' || X.roll) return; clock(); if (i < 0 || taken(i)) i = pick(); if (i < 0) { X.toast('지금은 빈자리가 없어요. 조금만 기다려 주세요!'); return; }
  if (X.MOUNT.on) X.dismount(true); if (X.SK.on) X.skateOff(); X.dropItem(); song();
  R.on = true; R.i = i; R.k = 0; R.tm = 0; R.cheer = 0; R.from.copy(P.pos); P.mode = 'mgr'; P.vy = 0; player.userData.seatedPose = true; X.elfSeat(player, true); X.avPlay(player, 'SitHold', .25); X.yaw = 0; X.pitch = .14;
  document.body.classList.add('onMgr'); $('#mgrBar').hidden = false; $('#act').hidden = true; X.sfx('portal'); X.say(KINDS[i % 3].hi, 4.5, NAMES(i)); X.canvas.focus();
}
function clean() { R.on = false; player.userData.seatedPose = false; X.elfSeat(player, false); player.rotation.x = 0; X.avPlay(player, 'Idle', .15); window.__camO = null; document.body.classList.remove('onMgr'); $('#mgrBar').hidden = true; }
function off() {
  if (!R.on) return; const a = R.i / N * TAU + theta; clean(); P.mode = 'walk'; P.pos.set(CC.x + dirX(a) * 7.3, HUB_TOP, CC.z + dirZ(a) * 7.3); P.vy = 0; P.onGround = true; P.surf = null; P.facing = a + PI; X.yaw = a; X.pitch = .2; X.dist = 9.5; X.sfx('jump'); X.toast(`${KINDS[R.i % 3].em} ${NAMES(R.i)}, 태워 줘서 고마워!`); X.canvas.focus();
}
function yay() { if (!R.on || R.cheer > 0) return; R.cheer = 2.2; X.avPlay(player, 'SitCheer', .15); X.showBubble(player, ['야호~! 신난다!', '반짝반짝 예뻐요!', '한 바퀴 더!'][Math.floor(Math.random() * 3)], '', 2.5); const c = X.AC; if (X.soundOn && c) [0, 2, 4, 7].forEach((n, i) => X.bell(X.NOTES[n], c.currentTime + i * .09, .1, 1.2)); for (let i = 0; i < 16; i++) X.emitDust(P.pos.clone().add(V(RV(-.6, .6), RV(.6, 1.6), RV(-.6, .6))), V(RV(-1, 1), RV(.8, 2), RV(-1, 1)), 1.6, .3); }
$('#mgrOff').addEventListener('click', off); $('#mgrYay').addEventListener('click', yay);
addEventListener('keydown', e => { if (!R.on || /INPUT|TEXTAREA/.test(e.target.tagName)) return; if (e.code === 'KeyE' || e.code === 'Escape') { if (R.tm < .5 || e.repeat) return; e.preventDefault(); e.stopImmediatePropagation(); off(); } if (e.code === 'Space') { e.preventDefault(); if (e.target.tagName !== 'BUTTON') yay(); } }, true);
X.ACT_EXTRA.mgr = '🎠 회전목마 타기'; X.ACT_FN.mgr = () => board();
X.ACT_PROBES.unshift(() => { if (!P.onGround || R.on || !inHub() || dC() > 8.9) return null; near = pick(); if (near < 0) return null; X.ACT_EXTRA.mgr = `🎠 ${NAMES(near)} 타기`; return 'mgr'; });
X.PROP_BLK.push({ x: CC.x, z: CC.z, r: 6.75, y: HUB_TOP });
X.SPAWNS.mgr = () => { const p = V(CC.x - 6.6, HUB_TOP, CC.z + 4.9), y = Math.atan2(p.x - CC.x, p.z - CC.z); X.teleport(p, y, () => { P.facing = y + PI; X.pitch = .16; X.dist = 10; }); };

/* ---------- 매 프레임 ---------- */
function rideTick(dt) {
  if (P.mode !== 'mgr') { clean(); return; }   // 바로가기나 공연 버튼으로 떠났어요
  R.tm += dt; R.k = Math.min(1, R.k + dt / .75); seatPos(R.i, _p); const e = sm(R.k); if (R.k < 1) { _p.lerpVectors(R.from, _p, e); _p.y += Math.sin(R.k * PI) * 1.1; }
  P.pos.copy(_p); P.facing = seatYaw(R.i); player.position.copy(_p); player.rotation.set(0, P.facing, 0); if (R.cheer > 0) { R.cheer -= dt; if (R.cheer <= 0) X.avPlay(player, 'SitHold', .3); }
  // 바깥쪽 비스듬히 뒤에서 따라가요. 화면을 끌면 둘러볼 수 있어요
  if (!X.dragging && Math.abs(X.yaw) > 3.2) X.yaw = Math.atan2(Math.sin(X.yaw), Math.cos(X.yaw)); const port = camera.aspect < .8, D = port ? 5.8 : 5.4, y = P.facing - PI / 2 - .65 + X.yaw, pt = Math.max(-.1, Math.min(.75, X.pitch));
  _t.set(_p.x, _p.y + .75, _p.z); _c.set(_t.x + Math.sin(y) * Math.cos(pt) * D, Math.max(HUB_TOP + .6, _t.y + .2 + Math.sin(pt) * D), _t.z + Math.cos(y) * Math.cos(pt) * D);
  if (R.k < 1 && R.tm < 1) { _c.lerpVectors(R.cam || (R.cam = camera.position.clone()), _c, e); } else R.cam = null; camera.position.copy(_c); camera.lookAt(_t); window.__camO = { p: _c, t: _t };
}
const im = new THREE.Matrix4(), iq = new THREE.Quaternion(), UP = V(0, 1, 0), one = V(1, 1, 1);
function keepOut(a, tgt, c, dt) { // 산책하는 친구들은 회전목마를 돌아서 지나가요
  const LIM = 7.2; if (Math.abs(a.position.y - HUB_TOP) > 1.5) return; if (tgt) { const d = Math.hypot(tgt.x - CC.x, tgt.z - CC.z); if (d < LIM + .3) { const s = (LIM + .8) / (d || 1); tgt.x = CC.x + (tgt.x - CC.x || .1) * s; tgt.z = CC.z + (tgt.z - CC.z || .1) * s; } }
  const x = a.position.x - CC.x, z = a.position.z - CC.z, d = Math.hypot(x, z); if (d >= LIM) return; const k = LIM / (d || 1), w = tgt && x * (tgt.z - CC.z) - z * (tgt.x - CC.x) > 0 ? 1 : -1; a.position.x = CC.x + (x || .1) * k - z / (d || 1) * w * 1.6 * dt; a.position.z = CC.z + (z || .1) * k + x / (d || 1) * w * 1.6 * dt;
}
X.tickers.push((t, dt) => {
  clock(); if (R.on) rideTick(dt);
  X.npcs.forEach(n => { if (n.c.x === 0 && n.c.z === 0) keepOut(n.a, n.target, n, dt); }); X.COMP.forEach(c => keepOut(c.a, c.goal, c, dt));
  const v = camera.position.distanceTo(CC) < 150; if (root.visible !== v) { root.visible = v; riders.forEach(r => { r.a.visible = v; }); } if (!v) return;
  uT.value = T % 2000; rot.rotation.y = theta;
  HERD.forEach(h => { h.at.forEach((i, n) => { const a = i / N * TAU; im.compose(_p.set(dirX(a) * RM, lift(i), dirZ(a) * RM), iq.setFromAxisAngle(UP, a + PI / 2), one); h.list.forEach(o => o.setMatrixAt(n, im)); }); h.list.forEach(o => { o.instanceMatrix.needsUpdate = true; }); });
  if (KINDS[0].nose) KINDS[0].nose.emissiveIntensity = .75 + .5 * Math.sin(T * 3.2);   // 루돌프 코 반짝
  riders.forEach(r => { seatPos(r.i, r.a.position); r.a.rotation.y = seatYaw(r.i); r.cheer -= dt; if (r.cheer < 0) { r.cheer = RV(9, 18); X.avPlay(r.a, 'SitCheer', .2); r.back = 2.4; if (P.mode === 'walk' && dC() < 14) X.showBubble(r.a, ['같이 타요~!', '빙글빙글 재밌다!', '우와, 반짝반짝!'][Math.floor(Math.random() * 3)], '', 3); } if (r.back > 0 && (r.back -= dt) <= 0) X.avPlay(r.a, 'SitHold', .3); });
});
clock();
window.__mgr = { CC, R, board, off, yay, taken, HERD, KINDS, rot, root, riders,
  pres: () => R.on ? R.i : -1, music: () => R.on ? 'mgr' : null, zone: () => R.on || inHub() && dC() < 9.5 ? 'mgr' : null,
  put(a, i) { seatPos(i, a.position); a.rotation.set(0, seatYaw(i), 0); X.avPlay(a, 'SitHold', .25); } };
{ const m = /[?&]carousel(?:=(\w+))?/.exec(location.search); if (m) { const go = () => { if (P.mode === 'intro') { setTimeout(go, 400); return; } X.SPAWNS.mgr(); if (m[1] === 'ride') setTimeout(() => board(), 900); }; go(); } }
})();
