// 🦕 다이노걸의 집 (2026-12-25)
//   광장 서남쪽(공룡소녀 무대 옆)에 붙은 작은 눈마당 + 아기 공룡 얼굴을 한 민트색 집.
//   - 안: 벽난로(불멍) · 폭신한 소파와 방석 두 개 · 다이노걸 침대 · 알껍데기 속 아기 공룡 잠자리 · 간식 테이블 · 책장 · 트리
//   - 앉으면 카메라가 벽난로와 내 뒷모습을 같이 비춰요. '장작 넣기'를 누르면 불이 활활 커져요. 침대에 누우면 천장의 야광 별이 보여요.
//   - 들어가면 둥근 나무 천장(WALL.ceil)과 벽 네 면이 그대로 있고, 카메라가 방 안에 머물러요 (cam·clampIn). 하늘은 안 보여요. 모닥불 소리는 벽난로에 가까울수록 커요.
//   - 좌표: 마당 로컬 +z = 광장 쪽(현관). 집 안 좌표는 집 가운데 기준(I).
//   - 다른 코드에서: window.__dinoHome { spots(다이노걸이 들를 자리), petHome()(아기 공룡이 집에서 자는 중), near(), inside, seat(i) }
//   - 미리 보기: 주소 뒤 ?dinohome
(function () {
'use strict';
const U = window.__ui; if (!U || !U.eval || !window.THREE) return;
const X = U.eval(`({ scene, camera, P, player, surfaces, tickers, timeUniforms, M, add, lightPoints, canvasTex, texR, rr, glowTex, flameMat, heartTex, PROP_BLK, SPAWNS, teleport, ACT_EXTRA, ACT_FN, ACT_PROBES, steamAdd, emitDust, toast, say, sfx, HUB_TOP, avPlay, isTouch, goSpace, peers,
  get seatOn() { return seatOn; }, set chair(c) { actionChair = c; }, get soundOn() { return soundOn; }, get AC() { return AC; }, get master() { return master; },
  get yaw() { return camYaw; }, set yaw(v) { camYaw = v; }, get pitch() { return camPitch; }, set pitch(v) { camPitch = v; }, get dist() { return camDist; }, set dist(v) { camDist = v; } })`);
const { scene, camera, P, player, M, add, lightPoints, canvasTex, texR, rr, glowTex, PROP_BLK, emitDust, HUB_TOP } = X;
const V = (x, y, z) => new THREE.Vector3(x, y, z), PI = Math.PI, RV = (a, b) => a + Math.random() * (b - a);
const HC = V(-24.5, 0, 25.5), HR = 15;                       // 마당 가운데 · 반지름 (index.html 의 광장 울타리 틈과 짝)
const HW = 5.4, HD = 4.6, WH = 3, HZ = -3.6, FL = .12;       // 집 반폭 · 반깊이 · 벽 높이 · 집 가운데 z · 마루 높이
const toHub = HC.clone().negate().normalize(), RY = Math.atan2(toHub.x, toHub.z);
const root = new THREE.Group(); root.position.set(HC.x, HUB_TOP, HC.z); root.rotation.y = RY; scene.add(root); root.updateMatrixWorld(true);
const house = new THREE.Group(); house.position.z = HZ; root.add(house); root.updateMatrixWorld(true);
const W = (x, y, z) => root.localToWorld(V(x, y, z)), I = (x, y, z) => house.localToWorld(V(x, y, z));
const mat = (c, o) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: .75 }, o));
const soft = (c, e = .16) => mat(c, { roughness: 1, emissive: c, emissiveIntensity: e });     // 천·니트
const MINT = soft(0x9fe3cc, .2), MINTD = soft(0x6cc9ac, .2), PINK = soft(0xffa3c4, .22), PINKD = soft(0xf47aa6, .22), CREAM = soft(0xfff3e2, .2), WHITE = soft(0xffffff, .22), DARK = mat(0x2b2230, { roughness: .35 });
const WOOD = mat(0xc98d58, { emissive: 0x4a2408, emissiveIntensity: .35 }), WOODD = mat(0x8a5630, { emissive: 0x2a1206, emissiveIntensity: .35 });

/* ---------- 모양 도우미 ---------- */
function rbox(w, h, d, r = .08) {   // 모서리가 둥근 폭신한 상자
  r = Math.min(r, w / 2.01, h / 2.01, d / 2.01); const a = w / 2 - r, b = h / 2 - r, c = Math.max(.001, Math.min(r, a, b)), s = new THREE.Shape();
  s.moveTo(-a + c, -b); s.lineTo(a - c, -b); s.quadraticCurveTo(a, -b, a, -b + c); s.lineTo(a, b - c); s.quadraticCurveTo(a, b, a - c, b); s.lineTo(-a + c, b); s.quadraticCurveTo(-a, b, -a, b - c); s.lineTo(-a, -b + c); s.quadraticCurveTo(-a, -b, -a + c, -b);
  const g = new THREE.ExtrudeGeometry(s, { depth: d - 2 * r, bevelEnabled: true, bevelSize: r, bevelThickness: r, bevelSegments: 4, curveSegments: 4 }); g.translate(0, 0, -(d / 2 - r)); return g; }
function heartShape(k = 1) { const s = new THREE.Shape(); s.moveTo(0, -.9 * k); s.bezierCurveTo(-.25 * k, -.65 * k, -1.15 * k, -.15 * k, -1.1 * k, .4 * k); s.bezierCurveTo(-1.05 * k, .98 * k, -.3 * k, 1.05 * k, 0, .5 * k); s.bezierCurveTo(.3 * k, 1.05 * k, 1.05 * k, .98 * k, 1.1 * k, .4 * k); s.bezierCurveTo(1.15 * k, -.15 * k, .25 * k, -.65 * k, 0, -.9 * k); return s; }
const ball = (p, r, m, x, y, z, sx = 1, sy = 1, sz = 1) => add(p, new THREE.SphereGeometry(r, 18, 12), m, x, y, z, sx, sy, sz);
const G = (p, x, y, z, ry = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; p.add(g); return g; };
const picM = (tx, e = .4) => new THREE.MeshStandardMaterial({ map: tx, roughness: .7, emissive: 0xffffff, emissiveMap: tx, emissiveIntensity: e });
function block(p, x, z, r) { const w = p === house ? I(x, 0, z) : W(x, 0, z); PROP_BLK.push({ x: w.x, z: w.z, r, r0: r, y: HUB_TOP }); }

/* ---------- 걷는 바닥 ---------- */
const inBox = (x, z, pad = 0) => { const v = house.worldToLocal(V(x, 0, z)); return Math.abs(v.x) < HW + pad && v.z > -HD - pad && v.z < HD + pad; };
X.surfaces.push({ kind: 'disc', c: HC.clone(), r: HR, top: HUB_TOP, clampR: HR - .8, zone: 'hub', dhome: true });
const FLOOR = { kind: 'fn', zone: 'hub', dhome: true, home: true, c: HC.clone(), top: HUB_TOP + FL, at: (x, z) => { const v = house.worldToLocal(V(x, 0, z)); return Math.abs(v.x) < HW && v.z > -HD && v.z < HD || Math.abs(v.x) < 1.7 && v.z >= HD && v.z < HD + 1.5 ? HUB_TOP + FL : null; } };
X.surfaces.push(FLOOR);

/* ---------- 마당 ---------- */
{
  const sn = M.snow; add(root, new THREE.CylinderGeometry(HR, HR, 1.5, 72), M.wood, 0, -.93, 0); add(root, new THREE.CylinderGeometry(HR - .4, HR - .25, .3, 72), M.snowFloor, 0, -.17, 0);   // 눈 윗면 = 광장보다 2cm 아래 (겹친 곳이 깜빡이지 않게)
  [-.2, -1.65].forEach(y => { add(root, new THREE.TorusGeometry(HR + .05, .2, 8, 120), M.gold, 0, y, 0).rotation.x = PI / 2; });
  add(root, new THREE.ConeGeometry(HR - .4, 24, 40, 4), M.rock, 0, -13.7, 0).rotation.x = PI;
  const hang = []; for (let i = 0; i < 360; i++) { const t = i / 360, a = t * PI * 20, r = (HR - .3) * (1 - t * .96) + .3; hang.push(V(Math.cos(a) * r, -1.9 - t * 22, Math.sin(a) * r)); } root.add(lightPoints(hang, 'mixed', .8));
  // 하얀 울타리 (광장 쪽은 열어 둬요)
  const posts = [], nearHub = (x, z) => { const w = W(x, 0, z); return Math.hypot(w.x, w.z) < 26; };
  for (let i = 0; i < 74; i++) { const a = i / 74 * PI * 2, x = Math.sin(a) * (HR - .7), z = Math.cos(a) * (HR - .7); if (!nearHub(x, z)) posts.push([x, z, a]); }
  const pg = new THREE.CylinderGeometry(.1, .1, .95, 8), im = new THREE.InstancedMesh(pg, CREAM, posts.length), im2 = new THREE.InstancedMesh(new THREE.ConeGeometry(.15, .24, 8), PINK, posts.length), m4 = new THREE.Matrix4();
  posts.forEach(([x, z], i) => { im.setMatrixAt(i, m4.makeTranslation(x, .46, z)); im2.setMatrixAt(i, m4.makeTranslation(x, 1.04, z)); }); root.add(im, im2);
  const rails = []; posts.forEach((p, i) => { const n = posts[(i + 1) % posts.length]; if (Math.hypot(n[0] - p[0], n[1] - p[1]) < 1.6) [.32, .7].forEach(y => rails.push([p, n, y])); });
  const rm = new THREE.InstancedMesh(new THREE.BoxGeometry(1, .09, .05), CREAM, rails.length); rails.forEach(([p, n, y], i) => { const dx = n[0] - p[0], dz = n[1] - p[1]; rm.setMatrixAt(i, m4.compose(V((p[0] + n[0]) / 2, y, (p[1] + n[1]) / 2), new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), Math.atan2(-dz, dx)), V(Math.hypot(dx, dz), 1, 1))); }); root.add(rm);
  const rl = []; posts.forEach(p => rl.push(V(p[0], 1.24, p[1]))); root.add(lightPoints(rl, 'warmPink', .5));
  // 공룡 발자국 모양 징검다리 (현관까지)
  const stM = mat(0xd9b9a4, { roughness: .95, emissive: 0x5a3a30, emissiveIntensity: .3 });
  for (let i = 0; i < 6; i++) { const g = G(root, (i % 2 ? .55 : -.55), .0, 3.6 + i * 1.75, i % 2 ? .18 : -.18); add(g, new THREE.CylinderGeometry(.42, .46, .07, 18), stM, 0, 0, .1); [-.36, 0, .36].forEach(x => add(g, new THREE.CylinderGeometry(.17, .19, .07, 12), stM, x, 0, -.44 + Math.abs(x) * .5, 1, 1, 1.35)); }
  // 눈 덮인 나무
  [[-11, -5, 1.1], [-9.6, 2.6, .8], [10.8, -5.6, 1.15], [11.6, .6, .85], [-7.6, -11, .95], [6.8, -11.4, .8]].forEach(([x, z, s], k) => { const t = G(root, x, 0, z); t.scale.setScalar(s); TREEDAY.tag(t, { k: 'tree', h: 4.4 * s });   // 🎄 트리의 날(12/4~12/25)에만, 다른 날은 seasons.js 의 자연 나무
    add(t, new THREE.CylinderGeometry(.2, .26, .9, 8), WOODD, 0, .4, 0); [[1.6, 1.8, 1.5], [1.25, 1.6, 2.5], [.8, 1.4, 3.4]].forEach(([r, h, y]) => { add(t, new THREE.ConeGeometry(r, h, 12), MINTD, 0, y, 0); add(t, new THREE.ConeGeometry(r * .74, h * .42, 12), sn, 0, y + h * .3, 0); });
    const lp = []; for (let i = 0; i < 24; i++) { const u = i / 24; lp.push(V(Math.cos(u * 24) * (1.55 - u * 1.15), 1 + u * 2.8, Math.sin(u * 24) * (1.55 - u * 1.15))); } t.add(lightPoints(lp, k % 2 ? 'warmPink' : 'mixed', .36)); block(root, x, z, .6 * s); });
  // 눈으로 만든 공룡 (분홍 목도리)
  { const g = G(root, 6.9, 0, 5.4, -.45); ball(g, .85, sn, 0, .62, 0, 1, .95, 1); ball(g, .56, sn, 0, 1.62, .12); ball(g, .33, sn, 0, 1.5, .55, 1.1, .75, 1);
    ball(g, .34, sn, 0, .32, -.85, .9, .8, 1.5); ball(g, .2, sn, .05, .22, -1.4, .9, .8, 1.6); [-.5, .5].forEach(x => ball(g, .27, sn, x, .16, .62, 1, .6, 1.3));
    [-.2, .2].forEach(x => { ball(g, .065, DARK, x, 1.76, .6); ball(g, .03, DARK, x * .5, 1.6, .85); ball(g, .09, PINK, x * 1.9, 1.55, .55, 1, .7, .5); });
    for (let i = 0; i < 6; i++) { const u = i / 5, y = 2.22 - u * 1.7, z = -.1 - Math.sin(u * 2.1) * .95; add(g, new THREE.ConeGeometry(.13 + (i === 2 ? .04 : 0), .32, 8), MINT, 0, y, z).rotation.x = -.3 - u * 1.2; }
    add(g, new THREE.TorusGeometry(.5, .13, 10, 24), PINKD, 0, 1.2, .05).rotation.x = PI / 2 - .15; add(g, rbox(.24, .62, .1, .05), PINKD, .36, .92, .48).rotation.z = .2; block(root, 6.9, 5.4, 1.15); }
  // 알 모양 우체통
  { const g = G(root, -3.1, 0, 4.4, .25); add(g, new THREE.CylinderGeometry(.08, .1, 1, 8), WOODD, 0, .5, 0); ball(g, .44, CREAM, 0, 1.36, 0, .9, 1.12, .9); [[.2, 1.6, .28], [-.24, 1.32, .3], [.12, 1.12, .34]].forEach(([x, y, z]) => ball(g, .09, PINK, x, y, z, 1, 1, .5)); add(g, rbox(.34, .06, .04, .02), DARK, 0, 1.42, .4); add(g, new THREE.ConeGeometry(.28, .2, 12), sn, 0, 1.86, 0); block(root, -3.1, 4.4, .5); }
}

/* ---------- 집: 벽 · 지붕 · 공룡 얼굴 ---------- */
const WALL = {}; ['back', 'left', 'right', 'front', 'roof', 'ceil'].forEach(k => { WALL[k] = new THREE.Group(); house.add(WALL[k]); });
const inner = new THREE.Group(); house.add(inner);           // 집 안 물건 (멀면 안 그려요)
const paper = canvasTex(256, 256, c => { c.fillStyle = '#ffe9e4'; c.fillRect(0, 0, 256, 256); c.fillStyle = 'rgba(255,206,214,.55)'; for (let x = 0; x < 256; x += 64) c.fillRect(x, 0, 32, 256);
  const foot = (x, y, r, col) => { c.save(); c.translate(x, y); c.rotate(r); c.fillStyle = col; c.beginPath(); c.ellipse(0, 5, 11, 9, 0, 0, 7); c.fill(); [-9, 0, 9].forEach(d => { c.beginPath(); c.ellipse(d, -9 + Math.abs(d) * .4, 4.5, 7, d * .03, 0, 7); c.fill(); }); c.restore(); };
  foot(48, 52, -.3, '#9fdcc8'); foot(176, 180, .3, '#9fdcc8'); c.fillStyle = '#ffd07a'; [[176, 52], [48, 180]].forEach(([x, y]) => { c.beginPath(); for (let i = 0; i < 10; i++) { const a = i * PI / 5 - PI / 2, r = i % 2 ? 5 : 11; c.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } c.fill(); }); });
paper.wrapS = paper.wrapT = THREE.RepeatWrapping;
const plank = canvasTex(256, 256, c => { for (let i = 0; i < 6; i++) { c.fillStyle = ['#d8a06c', '#cf9561', '#e0ab78', '#d29a66', '#dba573', '#c98f5c'][i]; c.fillRect(i * 43, 0, 43, 256); c.fillStyle = 'rgba(90,45,18,.4)'; c.fillRect(i * 43, 0, 2, 256); c.fillRect(i * 43, (i * 97) % 256, 43, 2); c.strokeStyle = 'rgba(120,66,30,.16)'; for (let k = 0; k < 4; k++) { c.beginPath(); c.moveTo(i * 43 + 7 + k * 9, 0); c.bezierCurveTo(i * 43 + 12 + k * 9, 90, i * 43 + 3 + k * 9, 170, i * 43 + 8 + k * 9, 256); c.stroke(); } } });
plank.wrapS = plank.wrapT = THREE.RepeatWrapping; plank.repeat.set(3, 2.4);
const floorM = new THREE.MeshStandardMaterial({ map: plank, color: 0xdcb89a, roughness: .7, emissive: 0xffb070, emissiveMap: plank, emissiveIntensity: .1 });
const paperM = (w, h) => { const t = paper.clone(); t.needsUpdate = true; t.repeat.set(w / 2.2, h / 2.2); return new THREE.MeshStandardMaterial({ map: t, color: 0xf0c4a8, roughness: .95, emissive: 0xffa070, emissiveMap: t, emissiveIntensity: .16 }); };
const outM = soft(0xb9ecd9, .2), GLOWW = new THREE.MeshBasicMaterial({ color: 0xffcf8a });
{
  add(house, new THREE.BoxGeometry(HW * 2 + .5, .3, HD * 2 + .5), WOODD, 0, FL - .17, 0); add(house, new THREE.BoxGeometry(HW * 2 - .1, .04, HD * 2 - .1), floorM, 0, FL, 0);
  add(house, rbox(3.5, .16, 1.6, .06), WOOD, 0, FL - .07, HD + .8);                                                   // 현관 마루
  const T = .3, base = soft(0xc79c80, .06);
  const wall = (g, w, x, z, ry, y0 = 0, h = WH) => { const q = G(g, x, FL + y0, z, ry);   // 안쪽 면 = 로컬 +z
    add(q, new THREE.BoxGeometry(w, h, T), outM, 0, h / 2, 0); add(q, new THREE.PlaneGeometry(w - (ry === PI ? 0 : T), h), paperM(w, h), 0, h / 2, T / 2 + .006);
    if (!y0) { add(q, new THREE.BoxGeometry(w - .02, .72, .05), base, 0, .36, T / 2 + .02); add(q, new THREE.BoxGeometry(w - .02, .07, .1), MINT, 0, .75, T / 2 + .04); } return q; };
  wall(WALL.back, HW * 2, 0, -HD, 0); wall(WALL.left, HD * 2, -HW, 0, PI / 2); wall(WALL.right, HD * 2, HW, 0, -PI / 2);
  // 앞벽: 가운데 문(±.95) + 양쪽 창문
  const F = WALL.front; [-1, 1].forEach(s => { wall(F, .75, s * 1.32, HD, PI); wall(F, HW - 3.5, s * (HW + 3.5) / 2, HD, PI); wall(F, 1.8, s * 2.6, HD, PI, 0, .95); wall(F, 1.8, s * 2.6, HD, PI, 2.2, WH - 2.2); }); wall(F, 1.9, 0, HD, PI, 2.35, WH - 2.35);
  const win = (g, x, y, z, ry, w, h) => { const q = G(g, x, y, z, ry); add(q, new THREE.PlaneGeometry(w, h), GLOWW, 0, 0, .02); add(q, new THREE.PlaneGeometry(w, h), GLOWW, 0, 0, -.02).rotation.y = PI;
    [.17, -.17].forEach(d => { [[0, h / 2, w + .2, .12], [0, -h / 2, w + .2, .12], [-w / 2, 0, .12, h], [w / 2, 0, .12, h], [0, 0, .06, h], [0, 0, w, .06]].forEach(([a, b, ww, hh]) => add(q, new THREE.BoxGeometry(ww, hh, .06), WHITE, a, b, d)); });
    add(q, rbox(w + .34, .16, .34, .07), M.snow, 0, -h / 2 - .03, .3);                                                 // 바깥 창턱 눈
    [-1, 1].forEach(s => { const cu = add(q, new THREE.PlaneGeometry(.42, h + .25, 8, 1), PINK, s * (w / 2 - .06), .02, -.24); const p = cu.geometry.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 34) * .035); cu.geometry.computeVertexNormals(); cu.material = PINK.clone(); cu.material.side = THREE.DoubleSide; }); add(q, new THREE.CylinderGeometry(.03, .03, w + .6, 8), M.gold, 0, h / 2 + .16, -.24).rotation.z = PI / 2; };
  [-1, 1].forEach(s => win(F, s * 2.6, FL + 1.57, HD, 0, 1.8, 1.25)); win(WALL.left, -HW, FL + 1.75, .9, -PI / 2, 1.7, 1.2); win(WALL.right, HW, FL + 1.75, .9, PI / 2, 1.7, 1.2);
  // 문틀 + 활짝 열린 분홍 문
  [-1, 1].forEach(s => add(F, rbox(.18, 2.4, .46, .06), WHITE, s * .98, FL + 1.18, HD)); add(F, rbox(2.14, .2, .46, .06), WHITE, 0, FL + 2.38, HD);
  { const d = G(F, .98, FL, HD + .24, -1.95 + PI); d.rotation.y = 1.95; const dd = G(d, 0, 0, 0); add(dd, rbox(1.72, 2.26, .1, .04), PINKD, -.86, 1.14, 0); [.55, 1.6].forEach(y => [.05, -.05].forEach(z => add(dd, rbox(1.2, .78, .04, .02), PINK, -.86, y, z))); [.12, -.12].forEach(z => { ball(dd, .07, M.gold, -1.55, 1.1, z); });
    add(dd, new THREE.TorusGeometry(.27, .09, 8, 20), M.pine, -.86, 1.62, -.1); ball(dd, .07, M.red, -.86, 1.35, -.17); d.rotation.y = -1.95; dd.scale.x = -1; }
  { const t = texR(512, 160, c => { c.fillStyle = '#fff4e0'; rr(c, 4, 4, 504, 152, 46); c.fill(); c.lineWidth = 9; c.strokeStyle = '#f47aa6'; c.stroke(); c.fillStyle = '#7a3a2a'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = "700 74px 'Gaegu','Jua',sans-serif"; c.fillText('다이노걸의 집', 256, 84); });
    add(F, rbox(1.86, .58, .07, .03), WOODD, 0, FL + 2.74, HD + .36); add(F, new THREE.PlaneGeometry(1.76, .52), picM(t, .4), 0, FL + 2.74, HD + .405); }
  // 지붕: 둥근 민트 등 + 폭신한 눈 + 분홍 뿔
  const R_ = WALL.roof, RW = HW + .55, RH = 3.5, y0 = FL + WH - .05, L = HD * 2 + 1.3; R_.position.y = y0;
  const sh = new THREE.Shape(); for (let i = 0; i <= 32; i++) { const a = i / 32 * PI; sh[i ? 'lineTo' : 'moveTo'](Math.cos(a) * RW, Math.sin(a) * RH); } for (let i = 32; i >= 0; i--) { const a = i / 32 * PI; sh.lineTo(Math.cos(a) * (RW - .32), Math.sin(a) * (RH - .32)); }
  const rg = new THREE.ExtrudeGeometry(sh, { depth: L - .3, bevelEnabled: true, bevelSize: .13, bevelThickness: .15, bevelSegments: 4 }); rg.translate(0, 0, -(L - .3) / 2 + .25); add(R_, rg, MINT);
  const gab = new THREE.Shape(); gab.moveTo(RW - .3, 0); for (let i = 1; i <= 32; i++) { const a = i / 32 * PI; gab.lineTo(Math.cos(a) * (RW - .3), Math.sin(a) * (RH - .3)); } gab.closePath(); const gm = MINT.clone(); gm.side = THREE.DoubleSide; gm.color.set(0xb4efdc);
  add(R_, new THREE.ShapeGeometry(gab, 32), gm, 0, 0, HD + .12); add(R_, new THREE.ShapeGeometry(gab, 32), gm, 0, 0, -HD - .1);
  { const nu = 36, nv = 44, ps = [], ix = []; for (let j = 0; j <= nv; j++) { const v = j / nv, z = (v - .5) * (L - .15) + .25, wob = .5 + .09 * Math.sin(v * 21) + .05 * Math.sin(v * 47 + 1), ed = Math.min(1, Math.min(v, 1 - v) * 14); for (let i = 0; i <= nu; i++) { const u = i / nu, a = wob + u * (PI - wob * 2 + .06 * Math.sin(v * 33)), k = Math.pow(Math.sin(u * PI), .35) * Math.sqrt(ed) * .42 - .03; ps.push(Math.cos(a) * (RW + k), Math.sin(a) * (RH + k), z); if (i < nu && j < nv) { const q = j * (nu + 1) + i; ix.push(q, q + 1, q + nu + 1, q + 1, q + nu + 2, q + nu + 1); } } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(ps, 3)); g.setIndex(ix); g.computeVertexNormals(); const m = M.snow.clone(); m.side = THREE.DoubleSide; m.userData.cap = 1; add(R_, g, m); }
  for (let i = 0; i < 6; i++) { const u = i / 5, s = [.75, 1, 1.15, 1.1, .95, .7][i]; const c = add(R_, new THREE.ConeGeometry(.62, 1.35, 14), PINKD, 0, RH + .75 * s, L * .42 - u * L * .84, s * .62, s, s); c.rotation.x = -.16; }
  // 얼굴: 반짝 눈 · 볼 · 콧구멍 · 문 위로 하얀 이빨
  const fz = HD + .14; [-1, 1].forEach(s => { ball(R_, .56, WHITE, s * 1.62, 1.55, fz, 1, 1.1, .34); ball(R_, .42, DARK, s * 1.56, 1.5, fz + .13, 1, 1.15, .3); ball(R_, .14, GLOWS(), s * 1.56 - .12, 1.72, fz + .27, 1, 1, .4); ball(R_, .07, GLOWS(), s * 1.56 + .14, 1.34, fz + .26, 1, 1, .4); ball(R_, .4, PINKD, s * 2.75, .78, fz, 1.1, .62, .16); ball(R_, .09, MINTD, s * .36, 1.0, fz + .02, 1, 1.4, .4); });
  for (let i = 0; i < 13; i++) { const x = -HW + .1 + i * (HW * 2 - .2) / 12; if (Math.abs(x) < 1) continue; const c = add(WALL.front, new THREE.ConeGeometry(.3, .5, 12), WHITE, x, FL + WH - .24, HD + .34, 1, 1, .45); c.rotation.x = PI; } add(WALL.front, rbox(HW * 2 + .5, .2, .5, .09), MINTD, 0, FL + WH + .06, HD + .32);
  // 앞발 두 개 · 꼬리 · 굴뚝
  [-1, 1].forEach(s => { ball(WALL.front, .8, MINT, s * (HW - .1), .2, HD + .75, 1, .72, 1.25); [-.4, 0, .4].forEach(d => ball(WALL.front, .15, WHITE, s * (HW - .1) + d, .14, HD + 1.7, 1, .9, 1.3)); block(house, s * (HW - .1), HD + .8, .95); });
  { let x = 0, z = -HD - 1.0; for (let i = 0; i < 11; i++) { const u = i / 10, r = 1.1 * (1 - u) + .2; x += Math.sin(u * 2.2) * .62; z -= Math.cos(u * 2.2) * .5; const q = V(x, r * .72, z); if (Math.hypot(q.x, q.z + HZ) > HR - 1.4) break; ball(house, r, MINT, q.x, q.y, q.z, 1, .86, 1); if (i % 2 === 1) add(house, new THREE.ConeGeometry(r * .32, r * .8 + .15, 10), PINKD, q.x, q.y + r * .98, q.z); block(house, q.x, q.z, r * .9); } }
  { const g = G(R_, -2.6, 0, -2.6); add(g, new THREE.CylinderGeometry(.5, .56, 2.4, 16), CREAM, 0, 3.4, 0); [2.9, 3.6, 4.2].forEach((y, i) => { for (let k = 0; k < 5; k++) { const a = k * 1.256 + i * .6; add(g, rbox(.36, .22, .1, .05), i % 2 ? PINK : MINTD, Math.sin(a) * .5, y, Math.cos(a) * .5).rotation.y = a; } }); add(g, new THREE.TorusGeometry(.52, .14, 10, 24), M.snow, 0, 4.62, 0).rotation.x = PI / 2; }
  { const ep = []; for (let i = 0; i <= 40; i++) { const a = i / 40 * PI; ep.push(V(Math.cos(a) * (RW - .12), Math.sin(a) * (RH - .12), L / 2 + .3)); } R_.add(lightPoints(ep, 'warmPink', .55)); }
  const wb = (x1, z1, x2, z2) => { const n = Math.max(1, Math.round(Math.hypot(x2 - x1, z2 - z1) / .6)); for (let i = 0; i <= n; i++) block(house, x1 + (x2 - x1) * i / n, z1 + (z2 - z1) * i / n, .42); };
  wb(-HW, -HD, HW, -HD); wb(-HW, -HD, -HW, HD); wb(HW, -HD, HW, HD); wb(-HW, HD, -1.35, HD); wb(1.35, HD, HW, HD);
}
/* ---------- 둥근 나무 천장 (집 안에서 하늘이 안 보이게) ---------- */
const CA = HW - .05, CH = 2.45, CY = FL + WH - .06;           // 천장 반폭 · 가운데 높이 · 시작 높이
const ceilY = x => CY + CH * Math.sqrt(Math.max(0, 1 - (x / CA) ** 2));
{
  const C = WALL.ceil, arc = (a, b, n = 40) => { const o = []; for (let i = 0; i <= n; i++) { const t = i / n * PI; o.push([Math.cos(t) * a, Math.sin(t) * b]); } return o; };
  const pl = plank.clone(); pl.needsUpdate = true; pl.repeat.set(4, 1.6);
  { const ar = arc(CA, CH), ps = [], uv = [], ix = []; ar.forEach(([x, y], i) => [-1, 1].forEach((k, j) => { ps.push(x, CY + y, k * (HD - .05)); uv.push(i / 40, j); if (i < 40 && !j) { const q = i * 2; ix.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); } }));
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(ps, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals();
    add(C, g, new THREE.MeshStandardMaterial({ map: pl, color: 0xdcc8b4, roughness: .85, side: THREE.DoubleSide, emissive: 0xffd0a0, emissiveMap: pl, emissiveIntensity: .16 })); }
  // 벽 위 반달 모양 (앞·뒤)
  { const sh = new THREE.Shape(); arc(CA, CH).forEach(([x, y], i) => sh[i ? 'lineTo' : 'moveTo'](x, y)); sh.closePath(); const g = new THREE.ShapeGeometry(sh, 4), m = paperM(2.2, 2.2); m.map.repeat.set(1 / 2.2, 1 / 2.2); [-1, 1].forEach(k => { const q = add(k > 0 ? WALL.front : C, g, m, 0, CY, k * (HD - .156)); if (k > 0) q.rotation.y = PI; }); }
  // 들보 · 가장자리 몰딩
  const beam = mat(0xa47c5c, { emissive: 0x4a3020, emissiveIntensity: .35 }), F = WALL.front;   // 앞벽 쪽 것들은 앞벽과 같이 숨겨요
  [-HD + .3, -1.55, 1.45, HD - .3].forEach(z => add(z > 3 ? F : C, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(arc(CA - .06, CH - .06, 20).map(([x, y]) => V(x, CY + y, z))), 40, .13, 8), beam));
  add(C, new THREE.BoxGeometry(.3, .2, HD * 2 - .3), beam, 0, CY + CH - .08, 0); [-1, 1].forEach(k => { add(C, new THREE.BoxGeometry(.16, .16, HD * 2 - .3), beam, k * (HW - .22), CY + .02, 0); add(k > 0 ? F : C, new THREE.BoxGeometry(HW * 2 - .4, .16, .12), beam, 0, CY + .02, k * (HD - .2)); });
  // 들보를 따라 늘어진 꼬마전구
  [-1.55, 1.45].forEach(z => { const o = []; arc(CA - .3, CH - .32, 30).forEach(([x, y], i) => o.push(V(x, CY + y - Math.abs(Math.sin(i / 30 * PI * 5)) * .14, z))); C.add(lightPoints(o, 'warm', .24)); });
  // 공룡 알 등 (가운데) — 껍데기 아래로 따뜻한 불빛
  { const y = CY + CH - .18, g = G(C, 0, y, 1.45); add(g, new THREE.CylinderGeometry(.018, .018, .7, 6), M.gold, 0, -.35, 0); const eg = add(g, new THREE.SphereGeometry(.42, 22, 12, 0, PI * 2, 0, PI * .56), new THREE.MeshStandardMaterial({ color: 0xffe9cf, roughness: .8, side: THREE.DoubleSide, emissive: 0xffb070, emissiveIntensity: .45 }), 0, -1.12, 0); eg.scale.y = 1.2; ball(g, .17, new THREE.MeshBasicMaterial({ color: 0xffdf9c }), 0, -1.2, 0); [[.3, -.98, .24], [-.32, -1.06, .18], [.02, -.86, .34], [-.1, -1.0, -.4]].forEach(([x, yy, z]) => ball(g, .075, PINK, x, yy, z, 1, 1, .6)); }
  // 침대 위 천장: 은은한 야광 별과 초승달
  { const gm = new THREE.MeshBasicMaterial({ color: 0xffdc6a, side: THREE.DoubleSide }), st = r => { const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i * PI / 5 + PI / 2, q = i % 2 ? r * .48 : r; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); } s.closePath(); return new THREE.ShapeGeometry(s); };
    const mo = new THREE.Shape(); for (let i = 0; i <= 24; i++) { const a = .75 + i / 24 * (PI * 2 - 1.5); mo[i ? 'lineTo' : 'moveTo'](Math.cos(a) * .36, Math.sin(a) * .36); } { const y = Math.sin(.75) * .36, x = Math.cos(.75) * .36, b = Math.atan2(y, x - .14), q = Math.hypot(y, x - .14); for (let i = 1; i < 20; i++) { const a = -b - i / 20 * (PI * 2 - b * 2); mo.lineTo(.14 + Math.cos(a) * q, Math.sin(a) * q); } }   // 초승달
    const stick = (g, x, z, rz) => { const q = add(C, g, gm, x, ceilY(x), z), n = V(-x / CA ** 2, -(ceilY(x) - CY) / CH ** 2, 0).normalize(); q.quaternion.setFromUnitVectors(V(0, 0, 1), n).multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), rz)); q.position.addScaledVector(n, .04); };
    stick(new THREE.ShapeGeometry(mo, 16), -3.5, -.55, .6); [[-4.3, -.2, .13], [-4.6, -1.1, .17], [-3.9, .5, .16], [-3.1, .1, .12], [-2.7, -.8, .18], [-4.75, .3, .11], [-3.3, .95, .14], [-2.3, .5, .13], [-1.9, -.4, .16], [-4.2, 1.0, .12], [-2.6, -2.2, .15], [-3.8, -2.0, .12], [-1.4, -2.3, .12], [-1.2, .9, .11]].forEach(([x, z, r], i) => stick(st(r), x, z, i)); }
}
function GLOWS() { return GLOWS.m || (GLOWS.m = new THREE.MeshBasicMaterial({ color: 0xffffff })); }

/* ---------- 벽난로 (불멍) ---------- */
const FIRE = { p: V(0, .62, -HD + .62), flare: 0, fl: [], logs: null }; let fireLight, fireGlow, coals;
{
  const g = G(inner, 0, FL, -HD + .15);
  const st = canvasTex(256, 256, c => { c.fillStyle = '#b9a096'; c.fillRect(0, 0, 256, 256); let k = 0; for (let y = 0; y < 256; y += 43) for (let x = (y / 43 | 0) % 2 ? -36 : 0; x < 256; x += 72) { c.fillStyle = ['#e6d2c4', '#dcc3b4', '#f0ded0', '#d8bcae', '#ead6cc'][k++ % 5]; rr(c, x + 3, y + 3, 66, 37, 13); c.fill(); } }); st.wrapS = st.wrapT = THREE.RepeatWrapping; st.repeat.set(.42, .42);
  const sm = new THREE.MeshStandardMaterial({ map: st, roughness: .95, emissive: 0xffffff, emissiveMap: st, emissiveIntensity: .1 });
  const sh = new THREE.Shape(); sh.moveTo(-1.6, 0); sh.lineTo(1.6, 0); sh.lineTo(1.6, 2); sh.lineTo(-1.6, 2); sh.closePath(); const h = new THREE.Path(); h.moveTo(-.95, .14); h.lineTo(.95, .14); h.lineTo(.95, .85); h.absellipse(0, .85, .95, .72, 0, PI, false); h.lineTo(-.95, .14); sh.holes.push(h);
  add(g, new THREE.ExtrudeGeometry(sh, { depth: .85, bevelEnabled: true, bevelSize: .05, bevelThickness: .05, bevelSegments: 2, curveSegments: 20 }), sm, 0, 0, .05);
  add(g, new THREE.PlaneGeometry(2.2, 1.7), new THREE.MeshBasicMaterial({ color: 0x2c0f07 }), 0, .85, .1); add(g, new THREE.BoxGeometry(1.95, .06, .8), mat(0x2a1814, { roughness: 1 }), 0, .16, .5);
  { const arch = []; for (let i = 0; i <= 8; i++) { const a = PI * i / 8, q = add(g, rbox(.34, .3, .14, .06), i % 2 ? PINK : CREAM, Math.cos(a) * 1.12, .85 + Math.sin(a) * .9, .98); q.rotation.z = a - PI / 2; arch.push(q); } }
  add(g, rbox(3.7, .2, 1.2, .08), WOOD, 0, 2.1, .52); add(g, new THREE.BoxGeometry(2.2, CH + 1.25, .6), sm, 0, 2.1 + (CH + 1.25) / 2, .3);
  add(g, rbox(3.5, .12, .7, .05), sm, 0, .03, 1.2);                                                                   // 난로 앞 돌판
  FIRE.logs = G(g, 0, .2, .52); [[-.3, .1, .1, .12], [.3, .1, -.05, -.16], [0, .3, .04, .06]].forEach(([x, y, z, r]) => { const l = add(FIRE.logs, new THREE.CylinderGeometry(.11, .12, 1.15, 10), M.woodDark, x * .5, y, z); l.rotation.set(0, r * 2, PI / 2 + r); [-1, 1].forEach(s => { const e = add(l, new THREE.CircleGeometry(.1, 12), WOOD, 0, s * .578, 0); e.rotation.x = -s * PI / 2; }); });
  coals = new THREE.MeshStandardMaterial({ color: 0x3a1408, emissive: 0xff4a10, emissiveIntensity: 1.6, roughness: 1 }); for (let i = 0; i < 16; i++) ball(FIRE.logs, RV(.06, .11), coals, RV(-.65, .65), .03, RV(-.18, .3), 1.2, .7, 1);
  [[0, 1.25, 1.35, .02, 1], [-.36, .85, .95, .12, 1.3], [.36, .95, 1.05, .1, .85], [.1, .8, .85, .22, 1.7], [-.14, .6, .65, .28, 2.1]].forEach(([x, w, hh, z, sp]) => { const f = add(g, new THREE.PlaneGeometry(w, hh).translate(0, hh / 2, 0), X.flameMat, x, .22, .5 + z); f.renderOrder = 3; FIRE.fl.push({ f, sp, x }); });
  fireGlow = add(g, new THREE.PlaneGeometry(4.4, 3.6), new THREE.MeshBasicMaterial({ map: glowTex, color: 0xff8a3a, transparent: true, opacity: .3, depthWrite: false, blending: THREE.AdditiveBlending }), 0, .8, 1.05);
  fireGlow.userData.fl = add(g, new THREE.PlaneGeometry(6.4, 6), new THREE.MeshBasicMaterial({ map: glowTex, color: 0xff7a30, transparent: true, opacity: .1, depthWrite: false, blending: THREE.AdditiveBlending }), 0, .06, 2.5); fireGlow.userData.fl.rotation.x = -PI / 2;
  fireLight = new THREE.PointLight(0xffb27a, 0, 16, 1.3); fireLight.position.copy(I(0, 2.1, -HD + 2.9)); scene.add(fireLight);
  // 선반: 촛불 · 작은 액자 · 양말
  [[-1.55, .3], [-1.32, .2], [1.52, .26]].forEach(([x, hh]) => { add(g, new THREE.CylinderGeometry(.075, .075, hh, 12), CREAM, x, 2.2 + hh / 2, .7); ball(g, .045, M.lamp, x, 2.25 + hh, .7, .8, 1.5, .8); });
  [[-1.15, PINKD], [-.4, MINTD], [.4, PINKD], [1.15, MINTD]].forEach(([x, m], i) => { const s = G(g, x, 1.98, 1.14); s.rotation.z = (i % 2 ? 1 : -1) * .05; add(s, rbox(.2, .36, .1, .05), m, 0, -.2, 0); add(s, rbox(.3, .16, .1, .05), m, .05, -.4, 0); add(s, rbox(.26, .11, .14, .05), WHITE, 0, -.02, 0); });
  { const gl = []; for (let i = 0; i <= 26; i++) { const u = i / 26; gl.push(V(-1.75 + u * 3.5, 2.24 + .05 * Math.sin(u * 25), 1.05)); } g.add(lightPoints(gl, 'warmPink', .2)); }
  // 장작 바구니
  { const b = G(inner, -2.15, FL, -HD + 1.0); add(b, new THREE.CylinderGeometry(.38, .3, .42, 16, 1, true), Object.assign(WOOD.clone(), { side: THREE.DoubleSide }), 0, .21, 0); [[-.12, .3, .1], [.12, .3, -.08], [0, .44, .02], [.05, .34, .16]].forEach(([x, y, z], i) => { const l = add(b, new THREE.CylinderGeometry(.09, .09, .6, 8), M.woodDark, x, y, z); l.rotation.set(.3 * (i - 1), i, .5); }); }
  [-1.3, 0, 1.3].forEach(x => block(house, x, -HD + .7, .85));
  X.steamAdd({ p: I(-2.6, FL + WH + 4.8, -2.6), rate: 3, size: .9, on: () => near < 90 });
}
// 불씨
const EN = 46, EM = { p: new Float32Array(EN * 3).fill(-999), v: [], life: new Float32Array(EN), i: 0 };
{ const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(EM.p, 3)); EM.pts = new THREE.Points(g, new THREE.PointsMaterial({ size: .1, map: glowTex, color: new THREE.Color(2.6, 1.2, .35), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); EM.pts.frustumCulled = false; inner.add(EM.pts); for (let i = 0; i < EN; i++) EM.v.push(V(0, 0, 0)); }
function ember(k = 1) { const i = EM.i = (EM.i + 1) % EN; EM.p.set([RV(-.5, .5), FL + RV(.4, .8), -HD + RV(.6, .95)], i * 3); EM.v[i].set(RV(-.25, .25) * k, RV(.5, 1.1) * k, RV(0, .35) * k); EM.life[i] = 1; }

/* ---------- 앉는 자리 ---------- */
const SEATS = [];
function seat(x, y, z, ry, kind, lab, at, out) { const s = { pos: I(x, y, z), ry: ry + RY, kind, npc: null, dhome: SEATS.length, hlab: lab, at: I(at[0], 0, at[1]), out: I(out[0], FL, out[1]), side: Math.sign(x) || 1 }; SEATS.push(s); return s; }
const toFire = (x, z) => Math.atan2(-x, -HD + .6 - z);

/* ---------- 거실: 러그 · 소파 · 방석 ---------- */
{
  const s1 = new THREE.Shape(); for (let i = 0; i <= 120; i++) { const a = i / 120 * PI * 2, r = 1 + .045 * Math.cos(a * 18); s1[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r * 2.5, Math.sin(a) * r * 1.75); }
  add(inner, new THREE.ShapeGeometry(s1, 4), CREAM, 0, FL + .035, -1.25).rotation.x = -PI / 2; const h2 = add(inner, new THREE.ShapeGeometry(heartShape(1.15), 24), PINK, 0, FL + .045, -1.3); h2.rotation.x = -PI / 2;
  const s = G(inner, 0, FL, .55, PI);                                                                               // 민트 공룡 소파 (등받이 위에 뿔)
  add(s, rbox(2.7, .34, 1.05, .12), MINT, 0, .26, 0); add(s, rbox(2.7, .8, .32, .15), MINT, 0, .62, -.42); [-1, 1].forEach(k => { add(s, rbox(.36, .62, 1.1, .16), MINTD, k * 1.35, .42, .02); add(s, rbox(1.12, .2, .8, .09), CREAM, k * .58, .46, .1); });
  [-1, -.5, 0, .5, 1].forEach(x => add(s, new THREE.ConeGeometry(.13, .26, 10), PINKD, x, 1.12, -.42)); { const c = add(s, rbox(.46, .42, .18, .09), PINK, -1.0, .76, -.12); c.rotation.set(-.25, .3, .1); const c2 = add(s, rbox(.46, .42, .18, .09), soft(0xffe08a, .2), 1.0, .76, -.12); c2.rotation.set(-.25, -.3, -.1); }
  [-1.1, 1.1].forEach(x => [-.38, .38].forEach(z => add(s, new THREE.CylinderGeometry(.06, .05, .12, 8), WOODD, x, .06, z)));
  { const bl = add(s, rbox(.95, .06, .5, .03), soft(0xffd7e6, .2), .66, 1.04, -.42); bl.rotation.x = 0; add(s, rbox(.95, .55, .05, .02), soft(0xffd7e6, .2), .66, .78, -.6); }
  [-.95, 0, .95].forEach(x => block(house, x, .62, .62));
  [-1, 1].forEach(k => { const x = k * 1.75, z = -1.35, b = G(inner, x, FL, z, toFire(x, z)); const m = k < 0 ? PINKD : soft(0xb9a3f0, .22); ball(b, .58, m, 0, .2, 0, 1, .42, 1); add(b, new THREE.TorusGeometry(.5, .035, 6, 30), WHITE, 0, .26, 0).rotation.x = PI / 2; ball(b, .07, M.gold, 0, .44, 0, 1, .5, 1); ball(b, .5, m, 0, .5, -.42, 1, .85, .42); block(house, x, z, .55); });
  const c0 = '🔥 불멍하며 쉬기';
  seat(-.58, .2, .44, PI, 'sit', c0, [-.9, -.35], [-.5, -.45]); seat(.58, .2, .44, PI, 'sit', c0, [.9, -.35], [.5, -.45]);
  [-1, 1].forEach(k => seat(k * 1.75, .08, -1.35, toFire(k * 1.75, -1.35), 'sit', c0, [k * 1.9, -.7], [k * 2.5, -.75]));
  X.surfaces.length;
}
/* ---------- 다이노걸 침대 ---------- */
{
  const b = G(inner, -4.05, FL, -2.65);
  add(b, rbox(2.1, .4, 3.2, .1), WOOD, 0, .26, 0); add(b, rbox(1.96, .32, 3.02, .13), WHITE, 0, .56, 0);
  const quilt = canvasTex(256, 256, c => { const q = ['#ffc4d9', '#c9f1e4', '#fff0dc', '#ffdce9']; for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { c.fillStyle = q[(x + y * 3) % 4]; c.fillRect(x * 64, y * 64, 64, 64); c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = 3; c.setLineDash([7, 5]); c.strokeRect(x * 64 + 5, y * 64 + 5, 54, 54); if ((x + y) % 2) { c.fillStyle = 'rgba(244,122,166,.8)'; c.beginPath(); const X0 = x * 64 + 32, Y0 = y * 64 + 32; c.moveTo(X0, Y0 + 13); c.bezierCurveTo(X0 - 24, Y0 - 3, X0 - 11, Y0 - 19, X0, Y0 - 6); c.bezierCurveTo(X0 + 11, Y0 - 19, X0 + 24, Y0 - 3, X0, Y0 + 13); c.fill(); } } });
  quilt.wrapS = quilt.wrapT = THREE.RepeatWrapping; quilt.repeat.set(.5, .5); const qm = new THREE.MeshStandardMaterial({ map: quilt, roughness: 1, emissive: 0xffffff, emissiveMap: quilt, emissiveIntensity: .16 });
  add(b, rbox(2.16, .34, 1.95, .15), qm, 0, .68, .58); add(b, rbox(2.18, .36, .34, .15), WHITE, 0, .7, -.42);
  [-.48, .48].forEach((x, i) => { const p = add(b, rbox(.86, .28, .56, .13), i ? CREAM : PINK, x, .82, -1.08); p.rotation.x = .3; });
  // 머리판: 새근새근 자는 공룡 얼굴
  { const h = G(b, 0, .35, -1.6); const s = new THREE.Shape(); s.moveTo(-1.12, 0); s.lineTo(1.12, 0); s.lineTo(1.12, .75); s.absellipse(0, .75, 1.12, .85, 0, PI, false); s.closePath(); add(h, new THREE.ExtrudeGeometry(s, { depth: .14, bevelEnabled: true, bevelSize: .05, bevelThickness: .05, bevelSegments: 3, curveSegments: 24 }), MINT, 0, 0, -.1);
    [-1, 1].forEach(k => { const e = add(h, new THREE.TorusGeometry(.16, .028, 8, 16, PI), DARK, k * .42, 1.12, .1); e.rotation.z = PI; ball(h, .15, PINKD, k * .72, .9, .09, 1.1, .65, .25); }); [-.8, -.42, 0, .42, .8].forEach(x => { const c = add(h, new THREE.ConeGeometry(.14, .32, 10), PINKD, x * 1.02, .8 + .85 * Math.sqrt(1 - Math.min(1, (x / 1.12) ** 2)) + .12, -.03); c.rotation.z = -x * .8; }); }
  // 침대 위 하트곰 인형
  { const t = G(b, .62, .86, -.62, -.3); ball(t, .17, WHITE, 0, .14, 0, 1, 1, .9); ball(t, .15, WHITE, 0, .38, .02); [-1, 1].forEach(k => { ball(t, .055, WHITE, k * .11, .5, .02); ball(t, .018, DARK, k * .055, .4, .16); ball(t, .06, WHITE, k * .16, .18, .08); ball(t, .07, WHITE, k * .1, .04, .14); ball(t, .03, PINK, k * .1, .35, .14, 1, .7, .4); }); const ht = add(t, new THREE.ShapeGeometry(heartShape(.065), 10), PINKD, 0, .17, .165); ht.material = PINKD; }
  // 별 모빌
  const mb = G(b, 0, 2.55, -.5); [[-.6, .1], [-.2, .4], [.25, .15], [.62, .45]].forEach(([x, l], i) => { add(mb, new THREE.CylinderGeometry(.008, .008, l + .3, 4), M.gold, x, -(l + .3) / 2 + .3, 0); const st = add(mb, new THREE.OctahedronGeometry(.12), i % 2 ? M.lamp : PINKD, x, -l - .05, 0, 1, 1.25, .6); st.userData.dyn = 1; st.userData.spin = .6 + i * .2; }); add(mb, rbox(1.6, .05, .05, .02), WOOD, 0, .3, 0);
  // 협탁 + 버섯 등
  { const n = G(inner, -2.62, FL, -3.95); add(n, new THREE.CylinderGeometry(.3, .3, .05, 20), WOOD, 0, .52, 0); add(n, new THREE.CylinderGeometry(.05, .16, .5, 10), WOOD, 0, .25, 0); add(n, new THREE.CylinderGeometry(.06, .09, .2, 10), CREAM, 0, .64, 0); const c = add(n, new THREE.SphereGeometry(.2, 18, 10, 0, PI * 2, 0, PI / 2), new THREE.MeshStandardMaterial({ color: 0xff9ab8, emissive: 0xff7a8a, emissiveIntensity: 1.1 }), 0, .72, 0); c.scale.y = .8; }
  [[-4.05, -3.7], [-4.05, -2.65], [-4.05, -1.75]].forEach(([x, z]) => block(house, x, z, 1.12));
  seat(-4.05, .5, -1.35, 0, 'lie', '🛏 침대에 눕기', [-2.7, -2.1], [-2.55, -1.9]);
}
/* ---------- 아기 공룡 잠자리: 알껍데기 침대 ---------- */
const NEST = { x: 3.75, z: -2.85, g: null, pet: null, B: {}, love: 0, zz: [] };
{
  const g = NEST.g = G(inner, NEST.x, FL, NEST.z, -.62);
  const shell = canvasTex(256, 128, c => { c.fillStyle = '#fff3df'; c.fillRect(0, 0, 256, 128); [[30, 40, 15, '#ffb3cd'], [84, 86, 19, '#aee6d3'], [140, 46, 16, '#ffd58a'], [190, 90, 18, '#ffb3cd'], [232, 36, 13, '#aee6d3'], [60, 116, 9, '#ffd58a'], [116, 112, 9, '#ffb3cd']].forEach(([x, y, r, k]) => { c.fillStyle = k; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); }); });
  const sm = new THREE.MeshStandardMaterial({ map: shell, roughness: .55, side: THREE.DoubleSide, emissive: 0xffffff, emissiveMap: shell, emissiveIntensity: .16 });
  const egg = (R, y1, zig, up) => { const na = 56, nt = 14, ps = [], uv = [], ix = []; for (let j = 0; j <= nt; j++) for (let i = 0; i <= na; i++) { const a = i / na * PI * 2, z = Math.abs((i / na * 9) % 1 - .5) * 2, lim = y1 + zig * (z - .5), th = (up ? j / nt * lim : PI - j / nt * (PI - lim)); ps.push(Math.sin(th) * Math.cos(a) * R, Math.cos(th) * R * (up ? 1.15 : .82), Math.sin(th) * Math.sin(a) * R); uv.push(i / na * 2, j / nt); if (i < na && j < nt) { const q = j * (na + 1) + i; ix.push(q, q + 1, q + na + 1, q + 1, q + na + 2, q + na + 1); } } const G_ = new THREE.BufferGeometry(); G_.setAttribute('position', new THREE.Float32BufferAttribute(ps, 3)); G_.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); G_.setIndex(ix); G_.computeVertexNormals(); return G_; };
  add(g, egg(1.28, 1.62, .26, false), sm, 0, 1.03, 0);                                                               // 아래 껍데기 (침대)
  { const t = add(g, egg(.82, 1.3, .26, true), sm, 0, 1.0, -.78); t.rotation.set(-.5, 0, .08); }                  // 뒤에 기대 둔 위 껍데기
  ball(g, 1.13, PINK, 0, .62, 0, 1, .3, 1); ball(g, .36, WHITE, .1, .8, .74, 1.35, .4, .7);                          // 폭신 방석 · 베개
  { const h = []; for (let i = 0; i < 20; i++) { const a = i / 20 * PI * 2; h.push(V(Math.cos(a) * 1.33, .98, Math.sin(a) * 1.33)); } g.add(lightPoints(h, 'warmPink', .26)); }
  add(inner, new THREE.CircleGeometry(1.75, 40), MINT, NEST.x, FL + .03, NEST.z).rotation.x = -PI / 2;
  { const b = G(inner, 2.55, FL, -1.5); add(b, new THREE.CylinderGeometry(.24, .2, .14, 20), PINKD, 0, .1, 0); ball(b, .19, mat(0xc0703a), 0, .16, 0, 1, .35, 1); [[-.05, .03], [.07, -.02]].forEach(([x, z]) => ball(b, .05, M.red, x, .22, z)); }   // 밥그릇
  { const b = G(inner, 4.75, FL, -1.35); ball(b, .24, soft(0xffd87a, .25), 0, .24, 0); add(b, new THREE.TorusGeometry(.235, .03, 6, 24), PINKD, 0, .24, 0).rotation.y = .6; }                                 // 공
  block(house, NEST.x, NEST.z, 1.5);
  const zt = texR(64, 64, c => { c.font = "700 54px 'Gaegu','Jua',sans-serif"; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = 8; c.strokeStyle = '#f47aa6'; c.lineJoin = 'round'; c.strokeText('Z', 32, 34); c.fillStyle = '#fff'; c.fillText('Z', 32, 34); });
  for (let i = 0; i < 3; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: zt, transparent: true, depthWrite: false })); s.userData.dyn = 1; g.add(s); NEST.zz.push(s); }
}
/* ---------- 아기자기한 소품 ---------- */
let decoLoaded = false; const FRAMES = [];
{
  // 간식 테이블 (왼쪽 앞 창가)
  const t = G(inner, -3.7, FL, 2.4); add(t, new THREE.CylinderGeometry(.72, .72, .08, 28), WOOD, 0, .66, 0); add(t, new THREE.CylinderGeometry(.09, .3, .64, 12), WOOD, 0, .32, 0); add(t, new THREE.CylinderGeometry(.5, .5, .015, 28), PINK, 0, .71, 0);
  [[-.3, .2], [.32, -.12]].forEach(([x, z], i) => { const m = i ? MINTD : PINKD; add(t, new THREE.CylinderGeometry(.1, .085, .17, 16), m, x, .8, z); add(t, new THREE.TorusGeometry(.055, .017, 6, 14), m, x + .11, .8, z); add(t, new THREE.CylinderGeometry(.085, .085, .01, 16), mat(0x6a3418), x, .88, z); ball(t, .03, WHITE, x - .02, .895, z); ball(t, .026, WHITE, x + .035, .895, z + .02); X.steamAdd({ p: t.localToWorld(V(x, 1.0, z)).clone(), rate: 1.6, size: .16, on: () => near < 16 }); });
  add(t, new THREE.CylinderGeometry(.22, .18, .03, 20), WHITE, .02, .73, .02); [0, 1, 2, 3, 4].forEach(i => { const c = add(t, new THREE.CylinderGeometry(.075, .075, .025, 12), mat(0xd99a52, { emissive: 0x4a2408, emissiveIntensity: .3 }), .02 + Math.cos(i * 1.3) * .09, .76 + (i > 3 ? .03 : 0), .02 + Math.sin(i * 1.3) * .09); ball(c, .014, WOODD, .02, .016, .02); });
  [[-3.7, 3.55, MINT], [-3.7, 1.25, PINK]].forEach(([x, z, m]) => { add(inner, new THREE.CylinderGeometry(.33, .3, .12, 20), m, x, FL + .44, z); add(inner, new THREE.CylinderGeometry(.07, .16, .4, 10), WOOD, x, FL + .2, z); block(house, x, z, .42); }); block(house, -3.7, 2.4, .85);
  // 책장 (오른쪽 벽) — 책 · 알 · 인형
  const b = G(inner, HW - .5, FL, 1.0 + 1.9, -PI / 2); add(b, rbox(1.7, .07, .46, .02), WOOD, 0, 1.92, 0); [0, .62, 1.25].forEach(y => add(b, new THREE.BoxGeometry(1.6, .06, .42), WOOD, 0, .06 + y, 0)); [-1, 1].forEach(s => add(b, new THREE.BoxGeometry(.07, 1.9, .44), WOOD, s * .82, .97, 0)); add(b, new THREE.BoxGeometry(1.6, 1.86, .03), CREAM, 0, .97, -.2);
  const cols = [PINKD, MINTD, CREAM, soft(0xffd87a, .2), soft(0xb9a3f0, .2), PINK]; [0, .62, 1.25].forEach((y, r) => { let x = -.72; for (let i = 0; i < 6 + r; i++) { const w = .07 + ((i * 7 + r * 3) % 4) * .015, h = .34 + ((i * 5 + r) % 4) * .04; const k = add(b, new THREE.BoxGeometry(w, h, .28), cols[(i + r * 2) % 6], x + w / 2, .1 + y + h / 2, .02); if (i === 5) k.rotation.z = -.16; x += w + .012; } });
  ball(b, .16, CREAM, .5, .3, .04, .85, 1.1, .85); ball(b, .05, PINK, .52, .34, .17, 1, 1, .4); ball(b, .16, MINT, .5, .88, .04); ball(b, .1, MINT, .5, 1.04, .12); [-1, 1].forEach(s => ball(b, .015, DARK, .5 + s * .045, 1.07, .21)); [0, 1, 2].forEach(i => add(b, new THREE.ConeGeometry(.03, .07, 6), PINKD, .5, 1.13 - i * .09, .02 - i * .06)); add(b, new THREE.TorusGeometry(.13, .035, 8, 20), M.gold, .52, 1.48, .04);
  [2.3, 3.0, 3.6].forEach(z => block(house, HW - .4, z, .5));
  // 트리 (오른쪽 창 앞)
  { const g = TREEDAY.tag(G(inner, 4.35, FL, .55)); add(g, new THREE.CylinderGeometry(.24, .2, .28, 16), PINKD, 0, .14, 0); [[.72, .85, .68], [.56, .75, 1.12], [.38, .65, 1.54]].forEach(([r, h, y]) => add(g, new THREE.ConeGeometry(r, h, 16), MINTD, 0, y, 0)); const st = add(g, new THREE.OctahedronGeometry(.15), M.lamp, 0, 1.98, 0, 1, 1.25, .6); st.userData.dyn = 1; st.userData.spin = 1; const lp = []; for (let i = 0; i < 34; i++) { const u = i / 34; lp.push(V(Math.cos(u * 26) * (.7 - u * .56), .4 + u * 1.4, Math.sin(u * 26) * (.7 - u * .56))); } g.add(lightPoints(lp, 'mixed', .2));
    [[-.62, .5, .34, PINK, M.gold], [-.3, .82, .26, MINT, WHITE], [.35, .72, .3, soft(0xffd87a, .2), PINKD]].forEach(([x, z, s, m, r]) => { add(g, rbox(s, s, s, .03), m, x, s / 2, z); add(g, new THREE.BoxGeometry(s + .02, s + .02, .06), r, x, s / 2, z); add(g, new THREE.BoxGeometry(.06, s + .02, s + .02), r, x, s / 2, z); }); block(house, 4.35, .55, .75); block(house, 4.1, 1.2, .45); PROP_BLK.slice(-2).forEach(b => { b.treeDay = 1; }); }
  // 다이노걸 기타와 마이크 (왼쪽 벽)
  { const g = G(inner, -HW + .42, FL, .2, PI / 2); g.rotation.x = 0; const q = G(g, 0, 0, 0); q.rotation.x = -.16; ball(q, .32, PINKD, 0, .36, .1, 1, 1, .28); ball(q, .24, PINKD, 0, .74, .1, 1, 1, .36); ball(q, .1, DARK, 0, .6, .19, 1, 1, .15); add(q, rbox(.1, 1, .06, .02), WOODD, 0, 1.3, .12); add(q, rbox(.17, .24, .06, .03), WOOD, 0, 1.86, .12); block(house, -HW + .45, .2, .5); }
  // 꼬마전구 · 가랜드
  const gl = [], y = FL + WH - .22, line = (x1, z1, x2, z2, n) => { for (let i = 0; i <= n; i++) { const u = i / n; gl.push(V(x1 + (x2 - x1) * u, y - Math.abs(Math.sin(u * PI * 4)) * .2, z1 + (z2 - z1) * u)); } }; line(-HW + .25, -HD + .25, HW - .25, -HD + .25, 34); inner.add(lightPoints(gl.splice(0), 'warm', .26)); line(-HW + .25, -HD + .25, -HW + .25, HD - .25, 28); WALL.left.add(lightPoints(gl.splice(0), 'warm', .26)); line(HW - .25, -HD + .25, HW - .25, HD - .25, 28); WALL.right.add(lightPoints(gl.splice(0), 'warm', .26));
  // 액자 (벽난로 위 = 다이노걸 로고, 오른쪽 벽 = 커버 그림)
  const frame = (g, src, x, yy, z, ry, w, h) => { const q = G(g, x, yy, z, ry); add(q, rbox(w + .16, h + .16, .07, .03), M.gold, 0, 0, 0); const m = add(q, new THREE.PlaneGeometry(w, h), CREAM, 0, 0, .045); FRAMES.push([m, src]); };
  frame(inner, 'textures/dinogirl_face.jpg', 0, FL + 2.68, -HD + .82, 0, .8, .8); frame(WALL.right, 'textures/dino_cover.jpg', HW - .2, FL + 1.95, -1.25, -PI / 2, 1, 1);
}
function loadDeco() { if (decoLoaded) return; decoLoaded = true;
  const L = new THREE.TextureLoader(); FRAMES.forEach(([m, src]) => L.load(src, t => { t.encoding = THREE.sRGBEncoding; m.material = new THREE.MeshStandardMaterial({ map: t, color: 0xb09080, roughness: .8, emissive: 0xffe0c8, emissiveMap: t, emissiveIntensity: .22 }); }));
  const ld = new THREE.GLTFLoader(); if (window.MeshoptDecoder) ld.setMeshoptDecoder(window.MeshoptDecoder);
  ld.load('models/pinkdino_rig.glb', g => { const r = g.scene; r.traverse(o => { if (o.isMesh) { o.frustumCulled = false; [].concat(o.material).forEach(m => { m.metalness = 0; m.roughness = .75; m.envMapIntensity = .5; if (m.map) { m.emissiveMap = m.map; m.emissive = new THREE.Color(0xffffff); m.emissiveIntensity = .3; } m.needsUpdate = true; }); } if (o.isBone) NEST.B[o.name] = o; });
    // 감은 눈: 모델 눈 자리에 눈꺼풀과 웃는 속눈썹 (머리 뼈 기준)
    if (NEST.B.Head) [-1, 1].forEach(k => { const e = new THREE.Group(); e.position.set(k * .068, .074, .044); e.quaternion.setFromUnitVectors(V(0, 0, 1), V(k * .72, .16, .68).normalize()); NEST.B.Head.add(e); ball(e, .027, mat(0xd96a86, { roughness: .8, emissive: 0xd96a86, emissiveIntensity: .12 }), 0, 0, 0, 1.15, .95, .42); const a = add(e, new THREE.TorusGeometry(.017, .0034, 6, 14, PI), DARK, 0, .006, .0105); a.rotation.z = PI; });
    const box = new THREE.Box3().setFromObject(r), s = 2.5 / box.getSize(V(0, 0, 0)).y; r.scale.setScalar(s); r.position.y = -box.min.y * s; const w = new THREE.Group(); w.add(r); NEST.g.add(w); NEST.pet = w; w.position.set(0, -.12, .12); w.traverse(o => { o.userData.dyn = 1; }); }, undefined, () => {}); }
// 집 안은 벽난로 불빛에 물든 것처럼 한 톤 따뜻하고 어둡게 (하얀 물건이 번쩍이지 않게)
{ const memo = new Map(), keep = new Set([M.lamp, M.gold, M.snow, coals]); inner.traverse(o => { const m = o.material; if (!o.isMesh || !m || !m.isMeshStandardMaterial || keep.has(m) || m === CREAM && FRAMES.some(f => f[0] === o)) return;
    if (!memo.has(m)) { const c = m.clone(); c.color.multiply(new THREE.Color(.72, .6, .5)); c.emissive.multiply(new THREE.Color(1, .72, .55)); c.emissiveIntensity *= .55; memo.set(m, c); } o.material = memo.get(m); }); }
root.traverse(o => { if (o.userData.treeDay) o.traverse(c => { c.userData.dyn = 1; }); });   // 트리는 날짜에 따라 숨겨야 해서 합치지 않아요
// 움직이지 않는 물건은 재질끼리 한 덩어리로 합쳐요 (휴대폰에서 그리는 횟수를 크게 줄여요). 벽·지붕·집 안은 따로 숨겨야 해서 따로 합쳐요
{ const boxes = [inner, ...Object.values(WALL), house, root], skip = new Set([fireGlow, fireGlow.userData.fl, ...FIRE.fl.map(o => o.f), ...FRAMES.map(f => f[0])]); root.updateMatrixWorld(true);
  const still = o => o.isMesh && !o.isInstancedMesh && !o.userData.dyn && !skip.has(o) && !o.renderOrder && !Array.isArray(o.material) && o.children.every(still);
  boxes.forEach(box => { const by = new Map(), inv = box.matrixWorld.clone().invert(), m4 = new THREE.Matrix4();
    (function walk(o) { o.children.forEach(c => { if (boxes.includes(c)) return; if (still(c)) { if (!by.has(c.material)) by.set(c.material, []); by.get(c.material).push(c); } walk(c); }); })(box);
    by.forEach((list, m) => { if (list.length < 2) return;
      const gs = list.map(o => { const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(); m4.multiplyMatrices(inv, o.matrixWorld); g.applyMatrix4(m4);
        if (m4.determinant() < 0) Object.values(g.attributes).forEach(a => { for (let i = 0; i < a.count; i += 3) for (let k = 0; k < a.itemSize; k++) { const x = (i + 1) * a.itemSize + k, y = x + a.itemSize, t = a.array[x]; a.array[x] = a.array[y]; a.array[y] = t; } });   // 뒤집힌 물건은 면 방향 바로잡기
        return g; });
      const n = gs.reduce((a, g) => a + g.attributes.position.count, 0), G_ = new THREE.BufferGeometry();
      [['position', 3], ['normal', 3], ['uv', 2]].forEach(([k, z]) => { const arr = new Float32Array(n * z); let at = 0; gs.forEach(g => { if (g.attributes[k]) arr.set(g.attributes[k].array, at); at += g.attributes.position.count * z; }); G_.setAttribute(k, new THREE.BufferAttribute(arr, z)); });
      gs.forEach(g => g.dispose()); const one = new THREE.Mesh(G_, m); box.add(one); });
    by.forEach(list => { if (list.length > 1) list.forEach(o => { o.userData.gone = true; }); });
    by.forEach(list => list.forEach(o => { if (!o.userData.gone) return; const keep = o.children.filter(c => !c.userData.gone); keep.forEach(c => o.parent.attach(c)); o.parent && o.parent.remove(o); })); }); }
root.traverse(o => { if (o !== root && !o.userData.dyn && !o.isPoints) { o.updateMatrix(); o.matrixAutoUpdate = false; } });
FIRE.fl.forEach(o => { o.f.matrixAutoUpdate = true; });

/* ---------- 불멍: 장작 넣기 · 모닥불 소리 ---------- */
let near = 1e9, inside = false, was = false;
function addLog() { FIRE.flare = 1; for (let i = 0; i < 26; i++) ember(1.7); X.sfx('gift'); X.toast('🔥 장작을 넣었어요. 불이 활활!'); }
let snd = null, popT = 0;
function fireSound(dt) {
  const AC = X.AC; if (!AC || !X.master) return;
  if (!snd) { const n = AC.sampleRate * 3, b = AC.createBuffer(1, n, AC.sampleRate), d = b.getChannelData(0); let l = 0; for (let i = 0; i < n; i++) { l = l * .985 + (Math.random() * 2 - 1) * .1; d[i] = l; } for (let i = 0; i < 2000; i++) { const k = i / 2000; d[i] = d[i] * k + d[n - 2000 + i] * (1 - k); } const s = AC.createBufferSource(); s.buffer = b; s.loop = true; s.loopEnd = (n - 2000) / AC.sampleRate; const f = AC.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 520; const g = AC.createGain(); g.gain.value = 0; s.connect(f).connect(g).connect(X.master); s.start(); snd = { g }; }
  const d = P.pos.distanceTo(FIRE.w), k = X.soundOn && P.mode !== 'intro' && near < 30 ? Math.max(0, 1 - d / (inside ? 11 : 7)) : 0; snd.g.gain.setTargetAtTime(k * (.5 + FIRE.flare * .4), AC.currentTime, .3);
  popT -= dt; if (k > .05 && popT <= 0) { popT = Math.random() < .3 ? RV(.03, .1) : RV(.12, .7) / (1 + FIRE.flare * 2);   // 타닥타닥
    const t = AC.currentTime + .01, len = RV(.012, .05), n = Math.ceil(AC.sampleRate * len), b = AC.createBuffer(1, n, AC.sampleRate), q = b.getChannelData(0); for (let i = 0; i < n; i++) q[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 4); const s = AC.createBufferSource(); s.buffer = b; const f = AC.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = RV(900, 3200); f.Q.value = 1.2; const g = AC.createGain(); g.gain.value = k * RV(.12, .5); s.connect(f).connect(g).connect(X.master); s.start(t); }
}
FIRE.w = I(0, .8, -HD + .6);
const btn = document.createElement('button'); btn.className = 'btn'; btn.id = 'dhLog'; btn.type = 'button'; btn.textContent = '🪵 장작 넣기'; btn.hidden = true; btn.addEventListener('click', addLog);
{ const rb = document.getElementById('restBtn'); rb.parentNode.insertBefore(btn, rb); const st = document.createElement('style'); st.textContent = '#dhLog{position:fixed;z-index:7;left:50%;transform:translateX(-50%);bottom:calc(env(safe-area-inset-bottom,0px) + 122px)}#dhLog[hidden]{display:none}'; document.head.appendChild(st); }

/* ---------- 아기 공룡 쓰다듬기 ---------- */
const HTS = [];
function petLove() { NEST.love = 4; X.avPlay(player, 'Push', .15); P.animLock = .9; P.animName = 'Push'; X.sfx('jump'); const c = NEST.g.getWorldPosition(V(0, 0, 0)); for (let i = 0; i < 6; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: X.heartTex, transparent: true, depthWrite: false, fog: false })); s.position.set(c.x + RV(-.7, .7), c.y + RV(1.5, 2), c.z + RV(-.7, .7)); s.scale.setScalar(RV(.22, .4)); scene.add(s); HTS.push({ s, l: 1.6 + i * .12 }); }
  X.toast(['🦕 새근새근… 꼬리를 살랑거려요', '🦕 아기 공룡이 좋은 꿈을 꾸나 봐요', '🦕 크앙… 음냐음냐…'][Math.floor(Math.random() * 3)]); }
// 공연 중이면 아기 공룡은 무대에 있고, 아니면 내가 집에 놀러 왔을 때 여기서 자요 (무대 쪽 아기 공룡과 둘이 되지 않게 index.html 이 petHome() 을 봐요)
const petHome = () => { const L = window.__stage && window.__stage.LV; return !!NEST.pet && !(L && L.on) && near < 14; };

/* ---------- 상호작용 ---------- */
X.ACT_EXTRA.dhLog = '🪵 장작 넣기'; X.ACT_FN.dhLog = addLog; X.ACT_EXTRA.dhPet = '🦕 아기 공룡 쓰다듬기'; X.ACT_FN.dhPet = petLove;
const taken = i => { for (const e of X.peers.values()) if (e.dh === i) return true; return false; };
X.ACT_PROBES.unshift(() => { if (!P.onGround || P.surf !== FLOOR) return null;
  let b = null, bd = 1.05; SEATS.forEach(s => { if (taken(s.dhome)) return; const d = Math.min(Math.hypot(P.pos.x - s.at.x, P.pos.z - s.at.z), Math.hypot(P.pos.x - s.pos.x, P.pos.z - s.pos.z)); if (d < bd) { bd = d; b = s; } });
  if (b) { X.chair = b; return b.kind; } const v = house.worldToLocal(P.pos.clone());
  if (petHome() && Math.hypot(v.x - NEST.x, v.z - NEST.z) < 2.3) return 'dhPet'; if (Math.abs(v.x) < 1.6 && v.z < -HD + 2.6) return 'dhLog'; return null; });
const portrait = () => innerWidth < innerHeight;
function sat(c) {   // sitDown() 이 불러요
  if (c.kind === 'lie') { X.yaw = c.ry + PI; X.pitch = .95; X.say('포근한 다이노걸 침대란다. 천장에 붙인 야광 별을 세다 보면 스르르 잠이 올 거야. 푹 쉬렴!', 5); return; }
  X.yaw = RY + c.side * (portrait() ? .22 : .42); X.pitch = .27; X.dist = portrait() ? 6.6 : 5.6; X.say('타닥타닥… 벽난로 앞에서 불멍하며 푹 쉬어 가렴. 장작을 넣으면 불이 활활 커진단다.', 5); }
const piv = V(0, 0, 0), want = V(0, 0, 0);
const cl = V(0, 0, 0), PAD = .42;
function clampIn(w) {   // 카메라를 방 안에 머물게 해요. 벽난로 쪽을 똑바로 볼 때만 현관 뒤로 조금 물러날 수 있고(그땐 앞벽이 비켜요), 그래도 방 안만 보이게 좌우를 좁혀요
  const back = (portrait() ? 2.4 + PAD : 1.1 + PAD) * Math.max(0, Math.min(1, (Math.cos(X.yaw - RY) - .86) / .12)); house.worldToLocal(cl.copy(w)); cl.z = Math.max(-HD + 1.55, Math.min(HD - PAD + back, cl.z)); const o = Math.max(0, cl.z - HD + PAD), mx = Math.max(.6, HW - PAD - o * (portrait() ? 1.2 : 2)); cl.x = Math.max(-mx, Math.min(mx, cl.x)); cl.y = Math.max(FL + .5, Math.min(ceilY(cl.x) - .45 - o * .45, cl.y)); return w.copy(house.localToWorld(cl)); }
let snap = false;
function cam(dt) { const c = X.seatOn;
  if (P.mode === 'sit' && c && c.dhome != null) {   // 불멍 카메라: 내 뒷모습과 벽난로 사이를 바라봐요
    piv.copy(P.pos); piv.y += 1; piv.lerp(FIRE.w, .55); piv.y = HUB_TOP + 1.25; const p = Math.max(.05, Math.min(1.3, X.pitch)); want.set(Math.sin(X.yaw) * Math.cos(p), Math.sin(p), Math.cos(X.yaw) * Math.cos(p)).multiplyScalar(X.dist).add(piv); clampIn(want); camera.position.lerp(want, Math.min(1, dt * 6)); clampIn(camera.position); camera.lookAt(piv); return true; }
  if (P.mode !== 'walk' || !inside) { snap = true; return false; }   // 집 안 걷기: 바라보는 곳을 방 가운데로 살짝 당기고, 벽에 가까우면 높이도 낮춰요
  house.worldToLocal(piv.copy(P.pos)); piv.x *= .72; piv.z = piv.z * .72 - .45; piv.y += 1.35; house.localToWorld(piv);
  const p = Math.max(.05, Math.min(1.3, X.pitch)), py = piv.y; want.set(Math.sin(X.yaw) * Math.cos(p), Math.sin(p), Math.cos(X.yaw) * Math.cos(p)).multiplyScalar(X.dist).add(piv); clampIn(want);
  want.y = Math.min(want.y, py + 1 + Math.hypot(want.x - piv.x, want.z - piv.z) * Math.max(.35, Math.tan(p)));
  if (snap) camera.position.copy(want); else camera.position.lerp(want, Math.min(1, dt * 8)); snap = false; clampIn(camera.position); camera.lookAt(piv); return true; }
X.SPAWNS.dinohome = () => X.teleport(W(0, 0, 9.4), RY, () => { P.facing = RY + PI; X.pitch = .16; X.dist = 9; });

/* ---------- 매 프레임 ---------- */
const tmp = V(0, 0, 0), Z3 = ['x', 'y', 'z']; let hi = false, fireI = 0; const FOV = camera.fov;
X.tickers.push((t, dt) => {
  near = Math.hypot(P.pos.x - HC.x, P.pos.z - HC.z) + Math.abs(P.pos.y - HUB_TOP) * .5; if (P.mode === 'ride' || P.mode === 'bus' || P.mode === 'intro') near = 1e9;
  const cd = camera.position.distanceTo(root.position); root.visible = cd < 230; if (cd < 70 && P.mode !== 'intro') loadDeco();
  inside = P.mode !== 'intro' && near < 20 && Math.abs(P.pos.y - HUB_TOP) < 4 && inBox(P.pos.x, P.pos.z, -.1);
  const cv = house.worldToLocal(tmp.copy(camera.position)); inner.visible = inside || cd < 34;
  // 안에서는 천장과 벽이 늘 그대로. 막 밖으로 나와서 카메라가 아직 집 속에 있을 때만 앞을 비켜 줘요
  const inCam = !inside && Math.abs(cv.x) < HW + .6 && Math.abs(cv.z) < HD + .7 && cv.y < 7.2 && cv.y > -1; WALL.roof.visible = !inside && !inCam; WALL.front.visible = !inCam && !(inside && cv.z > HD - PAD + .06); WALL.ceil.visible = inner.visible && !inCam;
  const fv = inside ? portrait() ? 80 : 66 : FOV; if (Math.abs(camera.fov - fv) > .05) { camera.fov += (fv - camera.fov) * Math.min(1, dt * 6); if (Math.abs(camera.fov - fv) <= .05) camera.fov = fv; camera.updateProjectionMatrix(); }   // 방이 한눈에 들어오게 조금 넓게
  if (inside && !was && P.mode === 'walk') { X.dist = 7; X.pitch = .3; if (!hi) { hi = true; X.say('여기가 다이노걸의 집이란다! 벽난로 앞에 앉아 불멍하며 쉬어 가렴. 아기 공룡이 자고 있으니 살금살금~', 6); } } else if (!inside && was && P.mode === 'walk') { X.dist = 9.5; X.pitch = .3; }
  was = inside; const so = X.seatOn; btn.hidden = !(so && so.dhome != null && so.kind === 'sit');
  fireSound(dt); FIRE.flare = Math.max(0, FIRE.flare - dt * .16);
  const wantI = cd < 60 ? 1.5 + FIRE.flare * .8 : 0; fireI += (wantI - fireI) * Math.min(1, dt * 3); const fk = 1 + Math.sin(t * 8.3) * .06 + Math.sin(t * 13.7 + 1) * .05 + Math.sin(t * 3.1) * .04; fireLight.intensity = fireI * fk;
  if (inner.visible) {
    fireGlow.material.opacity = (.17 + FIRE.flare * .13) * fk; coals.emissiveIntensity = 1.4 + Math.sin(t * 2.3) * .35 + FIRE.flare;
    FIRE.fl.forEach(({ f, sp }, i) => { const k = 1.22 + FIRE.flare * .3; f.scale.set((1 + Math.sin(t * 5 * sp + i) * .07) * k, (1 + Math.sin(t * 7 * sp + i * 2) * .1) * k, 1); f.rotation.z = Math.sin(t * 2.4 * sp + i * 1.7) * .05; });
    if (Math.random() < dt * (5 + FIRE.flare * 25)) ember();
    for (let i = 0; i < EN; i++) { if (EM.life[i] <= 0) continue; EM.life[i] -= dt * .7; const v = EM.v[i]; EM.p[i * 3] += (v.x + Math.sin(t * 5 + i) * .15) * dt; EM.p[i * 3 + 1] += v.y * dt; EM.p[i * 3 + 2] += v.z * dt; if (EM.life[i] <= 0) EM.p[i * 3 + 1] = -999; } EM.pts.geometry.attributes.position.needsUpdate = true;
    NEST.love = Math.max(0, NEST.love - dt); const home = petHome(), lv = Math.min(1, NEST.love);
    if (NEST.pet) { NEST.pet.visible = home; if (home) sleep(t, lv); }
    NEST.zz.forEach((s, i) => { const u = (t * .32 + i / 3) % 1; s.visible = home; s.position.set(.35 + u * .5 + Math.sin(t * 2 + i) * .06, 1.45 + u * 1.1, .55); s.scale.setScalar(.16 + u * .24); s.material.opacity = Math.sin(u * PI); });
  }
  for (let i = HTS.length - 1; i >= 0; i--) { const h = HTS[i]; h.l -= dt; h.s.position.y += dt * .5; h.s.material.opacity = Math.min(1, h.l); if (h.l <= 0) { scene.remove(h.s); h.s.material.dispose(); HTS.splice(i, 1); } }
});
const SPIN = []; root.traverse(o => { if (o.userData.spin) SPIN.push(o); }); X.tickers.push((t, dt) => { if (inner.visible) SPIN.forEach(o => { o.rotation.y += dt * o.userData.spin; }); });
function sleep(t, lv) {   // 다리를 접고 엎드려 새근새근
  const B = NEST.B, br = Math.sin(t * 1.5), r = (n, x, y = 0, z = 0) => { if (B[n]) B[n].rotation.set(x, y, z); };
  ['FL', 'FR'].forEach(k => { r(k + 'Up', -1.15); r(k + 'Knee', .3); r(k + 'Foot', .5); }); ['RL', 'RR'].forEach(k => { r(k + 'Up', -.95); r(k + 'Knee', .5); r(k + 'Foot', .3); });
  r('Spine', .06 + br * .025, .1); r('Neck', .3 + br * .02 - lv * .12, .16); r('Head', .22 - lv * .16, .14, .1 + lv * Math.sin(t * 5) * .06); [1, 2, 3].forEach(i => r('Tail' + i, -.04, -.42 + (.05 + lv * .28) * Math.sin(t * (1.2 + lv * 5) - i * .7)));
  NEST.pet.scale.set(1 + br * .012, 1 + br * .022, 1); }

window.__dinoHome = { HC, HR, RY, SEATS, FIRE, NEST, W, I, X, cam, sat, petHome, addLog, petLove, near: () => near < 13, get inside() { return inside; }, seat: i => SEATS[i],
  // 다이노걸이 들를 때 쓸 자리 (월드 좌표 · 바라보는 방향). door 마당 → in 문 안 → 나머지
  spots: { yard: { p: W(0, 0, 9), ry: RY }, door: { p: W(0, 0, 3), ry: RY + PI }, in: { p: I(0, FL, 3.2), ry: RY + PI }, fire: { p: I(2.45, FL, -.6), ry: toFire(2.45, -.6) + RY }, pet: { p: I(2.2, FL, -2.2), ry: RY + PI / 2 }, table: { p: I(-2.5, FL, 2.4), ry: RY - PI / 2 }, bed: { p: I(-2.6, FL, -1.6), ry: RY - PI / 2 } } };
if (/[?&]dinohome\b/.test(location.search)) { const go = () => { if (P.mode === 'intro') return setTimeout(go, 500); X.goSpace('dinohome'); }; setTimeout(go, 800); }
})();
