// 🚂 사계절 정거장 (2026-12-25)
//   광장 남쪽 승강장에서 사계절 열차를 타면 → 눈산 터널 → 긴 터널 → 봄봄월드(bombom.js)에 도착해요.
//   - 봄봄월드는 따로 떨어진 장면(THREE.Scene)이에요. 산타월드 좌표에서 동쪽으로 6000m 떨어진 곳(BX)을 쓰고,
//     내 자리 x 가 3000 을 넘으면 그 장면만 그려요 → 휴대폰에서 두 월드를 한꺼번에 그리지 않아요.
//   - 봄봄월드 파일(bombom.js)과 봄 음악은 승강장 가까이 오거나 표를 끊을 때 처음 불러와요.
//   - 나라는 모두 LANDS 표에 있어요 (봄 bom · 여름 sum · 가을 aut). 새 나라 = 표 한 줄 + bombom.js 처럼 { scene, curve, S, at, blocked, tick … } 을 돌려주는 파일.
//     어느 역에서든 '열차 타기'를 누르면 행선지를 골라요. 나라마다 x = 6000 · 12000 · 18000 에 떨어져 있고, 내 자리 x 로 어느 나라인지 정해요.
//     나라 파일이 더 돌려줘도 되는 것: look {strength, threshold, exposure} 빛 · offYaw 내릴 때 바라보는 쪽 · press() 앉아서 스페이스 · enter()/leave() 들어올 때/떠날 때
//   - 미리 보기: 주소 뒤 ?station (승강장) · ?bombom ?summer ?autumn (나라로 바로) · ?bombom=ride (열차 타고 가기)
(function () {
'use strict';
const U = window.__ui; if (!U || !U.eval || !window.THREE) return;
const X = U.eval(`({ scene, camera, composer, bloom, renderer, canvas, P, player, surfaces, tickers, M, add, lightPoints, canvasTex, texR, rr, glowTex, PROP_BLK, SPAWNS, teleport, ACT_EXTRA, ACT_FN, ACT_PROBES, HUB_TOP, isTouch, PR,
  makeAvatar, avPlay, elfSeat, showBubble, sfx, say, toast, starAdd, nyam, energySet, ENERGY, dEvt, sitDown, standUp, peers, tracks, floaters, bell, NOTES, keys, plBone, COATS, emitDust, MOUNT, dismount, dropItem, SK, skateOff,
  get seatOn() { return seatOn; }, get soundOn() { return soundOn; }, get AC() { return AC; }, get master() { return master; }, get dragging() { return dragging; }, get wishOpen() { return wishOpen; }, get roll() { return roll; }, get smb() { return smb; },
  get yaw() { return camYaw; }, set yaw(v) { camYaw = v; }, get pitch() { return camPitch; }, set pitch(v) { camPitch = v; }, get dist() { return camDist; }, set dist(v) { camDist = v; } })`);
const { scene, camera, P, player, M, add, lightPoints, canvasTex, texR, glowTex, HUB_TOP } = X;
const V = (x, y, z) => new THREE.Vector3(x, y, z), PI = Math.PI, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, k) => a + (b - a) * k, RV = (a, b) => a + Math.random() * (b - a), sm = (a, b, v) => { const k = clamp((v - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };
const std = (c, o = {}) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: .6, emissive: c, emissiveIntensity: .16 }, o));
const $ = s => document.querySelector(s);
function rng(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

/* ===================================================================== */
/*  모두 같이 쓰는 도구: 철길 · 산 · 터널 입구                                  */
/* ===================================================================== */
const RAIL_G = .62;                                             // 레일 사이 반폭
function railway(curve, parent, o = {}) {                         // 침목 + 레일 (곡선 따라)
  const L = curve.getLength(), n = Math.floor(L / .8), im = new THREE.InstancedMesh(new THREE.BoxGeometry(2.1, .12, .3), o.tie || M.woodDark, n), d = new THREE.Object3D(), p = V(0, 0, 0), t = V(0, 0, 0);
  for (let i = 0; i < n; i++) { const u = (i + .5) / n; curve.getPointAt(u, p); curve.getTangentAt(u, t); d.position.copy(p); d.position.y -= .12; d.rotation.set(0, Math.atan2(t.x, t.z), 0); d.updateMatrix(); im.setMatrixAt(i, d.matrix); }
  im.frustumCulled = false; parent.add(im);
  const m = o.rail || new THREE.MeshStandardMaterial({ color: 0xb9a38a, roughness: .35, metalness: .6, emissive: 0x3a2c20, emissiveIntensity: .5 }), N = Math.ceil(L / 2);
  [-1, 1].forEach(s => { const pos = [], idx = []; for (let i = 0; i <= N; i++) { curve.getPointAt(i / N, p); curve.getTangentAt(i / N, t); const nx = t.z, nz = -t.x, l = Math.hypot(nx, nz) || 1; [[-.06, -.06], [-.06, .06], [.06, .06], [.06, -.06]].forEach(([a, y]) => { const w = s * RAIL_G + a; pos.push(p.x + nx / l * w, p.y + y, p.z + nz / l * w); }); }
    for (let i = 0; i < N; i++) for (let k = 0; k < 3; k++) { const a = i * 4 + k, b = a + 1, c = a + 4, e = b + 4; idx.push(a, b, c, b, e, c); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); const r = new THREE.Mesh(g, m); m.side = THREE.DoubleSide; r.frustumCulled = false; parent.add(r); });
}
// 터널이 뚫린 산. (x, z) 산 가운데, 반지름 R, 높이 H. 색은 높이에 따라 colFn 이 정해요
function mountain(R, H, seed, colFn, seg = 56) {
  const q = new THREE.CircleGeometry(1, seg, 0, PI * 2), pos = [], col = [], idx = [], rings = 22, r = rng(seed), ph = [r() * 9, r() * 9, r() * 9, r() * 9], c = new THREE.Color(); q.dispose();
  const f = (a, u) => { const n = Math.sin(a * 3 + ph[0]) * .5 + Math.sin(a * 5 + ph[1]) * .3 + Math.sin(a * 9 + ph[2] + u * 5) * .2; return H * Math.pow(1 - Math.pow(u, 3.2), 1.15) * (1 + n * .16 * Math.sin(u * PI)) * (.86 + .14 * Math.cos(a * 2 + ph[3]) * (1 - u)); };
  for (let i = 0; i <= rings; i++) for (let j = 0; j <= seg; j++) { const u = i / rings, a = j / seg * PI * 2, y = f(a, u), rr = u * R * (1 + .05 * Math.sin(a * 7 + ph[1]) * u); pos.push(Math.cos(a) * rr, y, Math.sin(a) * rr); colFn(c, y / H, a, u, r); col.push(c.r, c.g, c.b); }
  for (let i = 0; i < rings; i++) for (let j = 0; j < seg; j++) { const a = i * (seg + 1) + j, b = a + 1, d = a + seg + 1, e = d + 1; idx.push(a, b, d, b, e, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
const TW = 3.1, TS = 3.0;                                          // 터널 안쪽 반폭 · 곧은 벽 높이 (위는 반원)
function archShape(w, s, pad = 0) { const a = new THREE.Shape(); a.moveTo(-w - pad, -1.2); a.lineTo(w + pad, -1.2); a.lineTo(w + pad, s); a.absarc(0, s, w + pad, 0, PI, false); a.lineTo(-w - pad, -1.2); return a; }
// 산에서 터널이 지나가는 자리를 파내요 (p 입구 자리, dx·dz 산 밖을 보는 방향)
function carve(m, p, dx, dz) { m.onBeforeCompile = sh => { sh.uniforms.cP = { value: p.clone() }; sh.uniforms.cD = { value: new THREE.Vector2(dx, dz) }; sh.vertexShader = 'varying vec3 vCw;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nvCw = (modelMatrix * vec4(transformed, 1.)).xyz;');
  sh.fragmentShader = 'varying vec3 vCw; uniform vec3 cP; uniform vec2 cD;\n' + sh.fragmentShader.replace('#include <clipping_planes_fragment>', `{ vec2 cq = vCw.xz - cP.xz; float ca = dot(cq, cD), cl = abs(cq.x * cD.y - cq.y * cD.x); if (ca > -9. && cl < ${(TW + .5).toFixed(2)} && vCw.y < cP.y + ${(TS + TW + .3).toFixed(2)}) discard; }\n#include <clipping_planes_fragment>`); }; m.customProgramCacheKey = () => 'carve'; return m; }
// 터널 입구: 돌 아치 (앞쪽 = 로컬 +z). mat 돌, dark 안쪽 어둠 막 (열차가 드나들 땐 숨겨요)
function portal(mat, trim) {
  const g = new THREE.Group(), out = new THREE.Shape(); out.moveTo(-6.4, -2.5); out.lineTo(6.4, -2.5); out.lineTo(6.4, 6); out.quadraticCurveTo(6, 8.4, 3, 8.6); out.lineTo(-3, 8.6); out.quadraticCurveTo(-6, 8.4, -6.4, 6); out.lineTo(-6.4, -2.5);
  const h = new THREE.Path(); h.moveTo(-TW, -1.2); h.lineTo(-TW, TS); h.absarc(0, TS, TW, PI, 0, true); h.lineTo(TW, -1.2); h.lineTo(-TW, -1.2); out.holes.push(h);
  const w = add(g, new THREE.ExtrudeGeometry(out, { depth: 7, bevelEnabled: true, bevelSize: .15, bevelThickness: .15, bevelSegments: 2, curveSegments: 18 }), mat, 0, 0, -6.6); w.material = mat;
  for (let i = 0; i <= 12; i++) { const a = PI * i / 12, b = add(g, new THREE.BoxGeometry(.85, .8, .7), trim, Math.cos(a) * (TW + .55), TS + Math.sin(a) * (TW + .55), .5); b.rotation.z = a - PI / 2; }
  [0, 1, 2, 3].forEach(i => [-1, 1].forEach(s => add(g, new THREE.BoxGeometry(i % 2 ? .8 : 1.1, .78, .7), trim, s * (TW + .5), TS - .55 - i * .82, .5)));
  // 안쪽으로 이어지는 어두운 굴 (밖에서도, 열차 안에서도 보여요)
  const dg = new THREE.ExtrudeGeometry(archShape(TW + .04, TS), { depth: 24, bevelEnabled: false, curveSegments: 18 }), dp = dg.attributes.position, dc = new Float32Array(dp.count * 3); for (let i = 0; i < dp.count; i++) { const k = Math.pow(clamp(dp.getZ(i) / 24, 0, 1), 1.6); dc[i * 3] = .05 + .3 * k; dc[i * 3 + 1] = .045 + .26 * k; dc[i * 3 + 2] = .08 + .32 * k; }
  { const ix = []; for (let i = 0; i < dp.count; i += 3) if (!(dp.getZ(i) > 23.9 && dp.getZ(i + 1) > 23.9 && dp.getZ(i + 2) > 23.9)) ix.push(i, i + 1, i + 2); dg.clearGroups(); dg.setIndex(ix); }   // 들어가는 쪽 뚜껑은 빼요
  dg.setAttribute('color', new THREE.BufferAttribute(dc, 3));
  g.userData.dark = add(g, dg, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false }), 0, 0, -24.4); return g;
}

/* ===================================================================== */
/*  사계절 열차: 기관차(겨울) + 봄·여름·가을 객차                                */
/* ===================================================================== */
const train = new THREE.Group(); train.name = 'seasonTrain'; scene.add(train);
const OFF = [0, 5.35, 10.35, 15.35], cars = [], wheels = [], rods = [];
const FL = .95;                                                    // 객차 바닥 높이 (레일 위)
const GOLD = std(0xf2c14e, { metalness: .6, roughness: .3, emissiveIntensity: .3 }), CREAM = std(0xfff3df, { roughness: .7 }), IRON = std(0x4a3a4e, { roughness: .5, metalness: .3 }), REDW = std(0xd8485e, { roughness: .5 });
const rbox = (w, h, d, r = .12) => { const s = new THREE.Shape(), a = w / 2 - r, b = h / 2 - r; s.absarc(a, b, r, 0, PI / 2); s.absarc(-a, b, r, PI / 2, PI); s.absarc(-a, -b, r, PI, PI * 1.5); s.absarc(a, -b, r, PI * 1.5, PI * 2); const q = new THREE.ExtrudeGeometry(s, { depth: d - r, bevelEnabled: true, bevelSize: r * .5, bevelThickness: r * .5, bevelSegments: 2, curveSegments: 5 }); q.translate(0, 0, -(d - r) / 2); return q; };
function wheel(g, x, y, z, r) { const w = new THREE.Group(); w.position.set(x, y, z); g.add(w); const t = add(w, new THREE.CylinderGeometry(r, r, .16, 20), REDW, 0, 0, 0); t.rotation.z = PI / 2; const h = add(w, new THREE.CylinderGeometry(r * .3, r * .3, .2, 12), GOLD, 0, 0, 0); h.rotation.z = PI / 2; for (let i = 0; i < 3; i++) { const s = add(w, new THREE.BoxGeometry(.18, r * 1.7, .06), GOLD, 0, 0, 0); s.rotation.x = i * PI / 3; } w.userData.r = r; wheels.push(w); return w; }
// 네 계절 문양 (꽃 · 해바라기 · 단풍 · 눈송이)
function emblem(c, k, R) {
  c.lineCap = 'round';
  if (k === 0) { for (let i = 0; i < 5; i++) { c.save(); c.rotate(i * PI * .4); c.fillStyle = '#ff9fc0'; c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(-R * .62, -R * .35, -R * .45, -R * 1.05, -R * .1, -R * .95); c.lineTo(0, -R * .8); c.lineTo(R * .1, -R * .95); c.bezierCurveTo(R * .45, -R * 1.05, R * .62, -R * .35, 0, 0); c.fill(); c.restore(); } c.fillStyle = '#ffe07a'; c.beginPath(); c.arc(0, 0, R * .2, 0, 7); c.fill(); }
  if (k === 1) { for (let i = 0; i < 14; i++) { c.save(); c.rotate(i * PI / 7); c.fillStyle = i % 2 ? '#ffc928' : '#ffdb58'; c.beginPath(); c.ellipse(0, -R * .66, R * .17, R * .36, 0, 0, 7); c.fill(); c.restore(); } c.fillStyle = '#7a4a22'; c.beginPath(); c.arc(0, 0, R * .4, 0, 7); c.fill(); }
  if (k === 2) { c.fillStyle = '#e8542a'; c.beginPath(); const p = [[0, -1], [.18, -.5], [.55, -.72], [.46, -.28], [.98, -.25], [.6, .1], [.72, .4], [.2, .3], [.05, .42], [.05, .95], [-.05, .95], [-.05, .42], [-.2, .3], [-.72, .4], [-.6, .1], [-.98, -.25], [-.46, -.28], [-.55, -.72], [-.18, -.5]]; p.forEach(([x, y], i) => c[i ? 'lineTo' : 'moveTo'](x * R, y * R)); c.fill(); }
  if (k === 3) { c.strokeStyle = '#7ec4f2'; c.lineWidth = R * .13; for (let i = 0; i < 6; i++) { c.save(); c.rotate(i * PI / 3); c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -R * .95); c.moveTo(0, -R * .5); c.lineTo(-R * .24, -R * .76); c.moveTo(0, -R * .5); c.lineTo(R * .24, -R * .76); c.stroke(); c.restore(); } }
}
const badgeTex = k => canvasTex(128, 128, c => { c.translate(64, 64); c.fillStyle = '#fff8ea'; c.beginPath(); c.arc(0, 0, 62, 0, 7); c.fill(); emblem(c, k, 46); }, false);
const badge = (g, k, r, x, y, z, ry) => { const m = add(g, new THREE.CircleGeometry(r, 24), new THREE.MeshBasicMaterial({ map: badgeTex(k), transparent: true }), x, y, z); m.rotation.y = ry; return m; };
{ // 기관차 (겨울: 하얀 눈과 빨간 바퀴)
  const g = new THREE.Group(); train.add(g); cars.push(g); const RED = std(0xe2566b, { roughness: .4 });
  add(g, rbox(1.9, .35, 5, .1), RED, 0, .95, 0);
  const bo = add(g, new THREE.CylinderGeometry(.86, .86, 3, 28), CREAM, 0, 1.95, .75); bo.rotation.x = PI / 2;
  [-.4, .5, 1.4].forEach(z => { const r = add(g, new THREE.TorusGeometry(.87, .05, 8, 32), GOLD, 0, 1.95, z + .3); r.rotation.y = 0; });
  const sb = add(g, new THREE.CylinderGeometry(.92, .92, .35, 28), RED, 0, 1.95, 2.35); sb.rotation.x = PI / 2;
  const face = canvasTex(256, 256, c => { c.fillStyle = '#fff3df'; c.fillRect(0, 0, 256, 256); [-1, 1].forEach(s => { c.fillStyle = '#4a2a34'; c.beginPath(); c.ellipse(128 + s * 48, 118, 15, 21, 0, 0, 7); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(128 + s * 48 + 5, 110, 6, 0, 7); c.fill(); c.fillStyle = '#ffabb8'; c.beginPath(); c.ellipse(128 + s * 74, 154, 17, 11, 0, 0, 7); c.fill(); }); c.strokeStyle = '#4a2a34'; c.lineWidth = 6; c.lineCap = 'round'; c.beginPath(); c.arc(128, 148, 20, .25, PI - .25); c.stroke(); }, false);
  add(g, new THREE.CircleGeometry(.84, 28), new THREE.MeshBasicMaterial({ map: face }), 0, 1.95, 2.54);
  add(g, new THREE.CylinderGeometry(.2, .2, .22, 16), GOLD, 0, 2.98, 2.2).rotation.x = PI / 2; const hl = add(g, new THREE.CircleGeometry(.17, 16), new THREE.MeshBasicMaterial({ color: 0xfff6d0 }), 0, 2.98, 2.32); g.userData.lamp = hl;
  add(g, new THREE.CylinderGeometry(.24, .17, .8, 16), RED, 0, 3.1, 1.6); add(g, new THREE.CylinderGeometry(.36, .26, .3, 18), GOLD, 0, 3.6, 1.6);
  add(g, new THREE.SphereGeometry(.36, 18, 12), GOLD, 0, 2.8, .5, 1, .9, 1); add(g, new THREE.CylinderGeometry(.05, .05, .3, 8), GOLD, 0, 3.0, -.15);
  add(g, rbox(2.0, 1.1, 1.5, .1), RED, 0, 1.62, -1.6); [[-.9, -.95], [.9, -.95], [-.9, -2.25], [.9, -2.25]].forEach(([x, z]) => add(g, new THREE.BoxGeometry(.12, 1.1, .12), RED, x, 2.6, z));
  add(g, rbox(2.35, .16, 1.95, .06), CREAM, 0, 3.2, -1.6); add(g, new THREE.SphereGeometry(1, 20, 8, 0, 7, 0, PI / 2), M.snow, 0, 3.25, -1.6, 1.12, .16, .92); add(g, new THREE.SphereGeometry(.5, 14, 8), M.snow, 0, 2.6, 1.05, .9, .5, 1.1);
  [-1, 1].forEach(s => { [1.75, .55, -.65].forEach(z => wheel(g, s * .82, .5, z, .5)); wheel(g, s * .82, .34, -1.9, .34); const r = add(g, new THREE.BoxGeometry(.07, .12, 2.7), GOLD, s * .96, .5, .55); rods.push(r); badge(g, 3, .34, s * 1.09, 1.72, -1.6, s * PI / 2); });
  { const cc = add(g, new THREE.ConeGeometry(1.05, .75, 4, 1, false, PI / 4), GOLD, 0, .45, 2.45, 1, 1, .7); cc.rotation.x = 0; }
  g.userData.stack = V(0, 3.9, 1.6);
}
const COACH = [[0xffa9c6, 0xfff2f5, 0xff86ae], [0x8ed9b4, 0xfffbe6, 0x5dbf94], [0xf5ab5c, 0xfff4e0, 0xe07f3c]];
COACH.forEach(([c1, c2, c3], k) => {
  const g = new THREE.Group(); train.add(g); cars.push(g); const A = std(c1), B = std(c2, { roughness: .8 }), C = std(c3);
  add(g, rbox(2.3, .22, 4.5, .08), C, 0, .82, 0); add(g, new THREE.BoxGeometry(.4, .16, 1.2), IRON, 0, .6, 0);
  [-1, 1].forEach(s => { // 옆판: 낮게 열려서 바깥이 잘 보여요 (가운데는 타는 문)
    [[-1.35, 1.7], [1.35, 1.7]].forEach(([z, l]) => { const p = add(g, rbox(.13, .72, l, .06), A, s * 1.12, 1.28, z); add(g, rbox(.17, .1, l + .06, .04), GOLD, s * 1.12, 1.68, z); });
    badge(g, k, .27, s * 1.2, 1.28, -1.35, s * PI / 2); badge(g, k, .27, s * 1.2, 1.28, 1.35, s * PI / 2); [1.45, -1.45].forEach(z => wheel(g, s * .82, .36, z, .36)); });
  [-1, 1].forEach(s => { add(g, rbox(2.3, .72, .13, .06), A, 0, 1.28, s * 2.2); add(g, rbox(2.36, .1, .17, .04), GOLD, 0, 1.68, s * 2.2); });
  [.55, -1.25].forEach(z => { add(g, rbox(1.95, .16, .62, .07), B, 0, FL + .4, z); const b = add(g, rbox(1.95, .62, .14, .07), B, 0, FL + .72, z - .36); b.rotation.x = -.12; [-.8, .8].forEach(x => add(g, new THREE.BoxGeometry(.1, .36, .4), C, x, FL + .18, z)); });
  add(g, new THREE.BoxGeometry(.12, .12, 1), IRON, 0, .7, 2.6);
});
const riders = [[2, -.5, .55, 0x5fd08c], [2, .5, .55, 0xffb347], [3, .4, .55, 0x7ab8ff]].map(([c, x, z, coat]) => { const a = X.makeAvatar(coat, { seated: true }); a.position.set(x, FL + .42, z + .02); cars[c].add(a); return a; });
const SEATP = V(-.42, FL + .42, .57);
// 연기: 산타월드에선 하얀 눈구름, 봄에선 분홍 꽃구름
const smokeT = canvasTex(64, 64, c => { [[32, 34, 20], [20, 38, 13], [44, 38, 13], [28, 24, 13], [40, 25, 12]].forEach(([x, y, r]) => { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, 'rgba(255,255,255,.9)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 64, 64); }); }, false);
const smoke = []; for (let i = 0; i < 22; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: smokeT, transparent: true, opacity: 0, depthWrite: false })); s.visible = false; train.add(s); smoke.push({ s, l: 0, v: V(0, 0, 0) }); } let smokeI = 0, smokeA = 0;

/* 열차를 곡선 위에 놓기: s 기관차 자리, dir 가는 쪽(+1/-1) */
const _a = V(0, 0, 0), _b = V(0, 0, 0);
const headYaw = (C, s) => { const L = C.len; C.getPointAt(clamp((s + 2 * TR.dir) / L, 0, 1), _a); C.getPointAt(clamp((s - 2 * TR.dir) / L, 0, 1), _b); return Math.atan2(_a.x - _b.x, _a.z - _b.z); };
function place(C, s) {
  const L = C.len; cars.forEach((g, i) => { const c = s - TR.dir * OFF[i], a = clamp((c + 1.6 * TR.dir) / L, 0, 1), b = clamp((c - 1.6 * TR.dir) / L, 0, 1); C.getPointAt(a, _a); C.getPointAt(b, _b); g.position.addVectors(_a, _b).multiplyScalar(.5); g.position.y += .06; const h = Math.hypot(_a.x - _b.x, _a.z - _b.z); g.rotation.set(-Math.atan2(_a.y - _b.y, h), Math.atan2(_a.x - _b.x, _a.z - _b.z), 0, 'YXZ'); });
}

/* ===================================================================== */
/*  산타월드 쪽: 승강장 + 눈산 터널                                            */
/* ===================================================================== */
const PF = { x0: -7, x1: 19, z0: 24.2, z1: 33.6, y: HUB_TOP }, RY = HUB_TOP - FL + .02;
const mkCurve = p => { const c = new THREE.CatmullRomCurve3(p.map(q => V(...q)), false, 'centripetal'); c.arcLengthDivisions = 600; c.len = c.getLength(); return c; };
const SC = mkCurve([[-12, RY, 35.1], [4, RY, 35.1], [22, RY, 35.1], [37, RY, 38.6], [49, RY + .4, 48], [56, RY + 1, 62], [58, RY + 1, 78], [58, RY + 1, 104]]);
const sNear = (C, x, z) => { let b = 1e9, bs = 0; const p = V(0, 0, 0); for (let i = 0; i <= 400; i++) { C.getPointAt(i / 400, p); const d = Math.hypot(p.x - x, p.z - z); if (d < b) { b = d; bs = i / 400 * C.len; } } return bs; };
const S0 = sNear(SC, 16, 35.1), SPORT = sNear(SC, 58, 74), SEND = SC.len - 2;
const snowG = new THREE.Group(); snowG.name = 'seasonStation'; scene.add(snowG); let sPortal, clockH, clockM;
{
  const cx = (PF.x0 + PF.x1) / 2, cz = (PF.z0 + PF.z1) / 2, w = PF.x1 - PF.x0, d = PF.z1 - PF.z0 + 2.4;
  add(snowG, new THREE.BoxGeometry(w, 1.2, d), M.wood, cx, HUB_TOP - .62, cz - 1.2); add(snowG, new THREE.BoxGeometry(w - .3, .1, d - .3), M.snow, cx, HUB_TOP - .05, cz - 1.2);
  add(snowG, new THREE.BoxGeometry(w, .14, .5), std(0xffd45e), cx, HUB_TOP - .02, PF.z1 - .55); add(snowG, new THREE.BoxGeometry(w + .1, .16, .16), M.gold, cx, HUB_TOP - .06, PF.z1 + .02);
  { const u = add(snowG, new THREE.ConeGeometry(11, 15, 24, 2), M.rock, cx, HUB_TOP - 8.7, cz, 1.05, 1, .5); u.rotation.x = PI; }
  // 지붕: 빨간 박공 + 눈
  const RW = 15, RX = 4.5, RZ = 29.2, RH = 4.5; const roofM = std(0xcf4356, { roughness: .7 });
  [-1, 1].forEach(s => { const r = add(snowG, new THREE.BoxGeometry(RW, .16, 3.5), roofM, RX, RH + .8, RZ + s * 1.55); r.rotation.x = s * .5; const n = add(snowG, rbox(RW + .2, .28, 3.1, .13), M.snow, RX, RH + 1.0, RZ + s * 1.42); n.rotation.x = s * .5; });
  [-1, 1].forEach(s => { const t = new THREE.Shape(); t.moveTo(-2.9, 0); t.lineTo(2.9, 0); t.lineTo(0, 1.6); t.closePath(); const m = add(snowG, new THREE.ExtrudeGeometry(t, { depth: .12, bevelEnabled: false }), CREAM, RX + s * (RW / 2 - .25), RH, RZ); m.rotation.y = PI / 2; });
  [-6.6, -2.2, 2.2, 6.6].forEach(x => [-2.2, 2.2].forEach(z => { add(snowG, new THREE.CylinderGeometry(.13, .16, RH, 12), CREAM, RX + x, HUB_TOP + RH / 2, RZ + z); add(snowG, new THREE.CylinderGeometry(.24, .28, .3, 12), GOLD, RX + x, HUB_TOP + .15, RZ + z); X.PROP_BLK.push({ x: RX + x, z: RZ + z, r: .42, y: HUB_TOP }); }));
  { const l = []; [-1, 1].forEach(s => { for (let i = 0; i <= 44; i++) l.push(V(RX - RW / 2 + RW * i / 44, RH - .1 - .16 * Math.abs(Math.sin(i / 44 * PI * 6)), RZ + s * 2.95)); }); snowG.add(lightPoints(l, 'warm', .5)); }
  // 역 이름판 (앞뒤로 보여요)
  const board = texR(1024, 256, c => { const g = c.createLinearGradient(0, 0, 1024, 0); ['#ffd3e2', '#cdeecb', '#ffdcae', '#d6ecff'].forEach((k, i) => g.addColorStop(i / 3, k)); c.fillStyle = g; c.fillRect(0, 0, 1024, 256); c.fillStyle = '#fffaf0'; c.beginPath(); c.roundRect ? c.roundRect(20, 20, 984, 216, 40) : c.rect(20, 20, 984, 216); c.fill(); c.fillStyle = '#5a3040'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '112px Jua, "Gowun Dodum", sans-serif'; c.fillText('사계절 정거장', 512, 104); c.font = '44px Jua, "Gowun Dodum", sans-serif'; c.fillStyle = '#c0607f'; c.fillText('봄 · 여름 · 가을 나라로 떠나요', 512, 194); [[96, 0], [212, 1], [812, 2], [928, 3]].forEach(([x, k]) => { c.save(); c.translate(x, 190); emblem(c, k, 32); c.restore(); }); });
  board.encoding = THREE.LinearEncoding; const bm = new THREE.MeshBasicMaterial({ map: board });
  [-1, 1].forEach(s => { const m = add(snowG, new THREE.PlaneGeometry(7.2, 1.8), bm, RX, RH + .35, RZ + s * 3.2); m.rotation.y = s > 0 ? 0 : PI; const f = add(snowG, rbox(7.5, 2.1, .16, .1), roofM, RX, RH + .35, RZ + s * 3.09); });
  // 네 계절 시계
  { const ck = canvasTex(256, 256, c => { c.translate(128, 128); ['#ffc2d6', '#b8e8c0', '#ffd09a', '#cfe8ff'].forEach((k, i) => { c.fillStyle = k; c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, 126, i * PI / 2 - PI / 2, i * PI / 2); c.fill(); }); [0, 1, 2, 3].forEach(i => { const a = i * PI / 2 - PI / 4; c.save(); c.translate(Math.cos(a) * 78, Math.sin(a) * 78); emblem(c, i, 28); c.restore(); }); c.strokeStyle = '#b27716'; c.lineWidth = 9; c.beginPath(); c.arc(0, 0, 121, 0, 7); c.stroke(); }, false);
    const px = -4.9, pz = 26.6; add(snowG, new THREE.CylinderGeometry(.1, .15, 3.4, 12), M.black, px, HUB_TOP + 1.7, pz); X.PROP_BLK.push({ x: px, z: pz, r: .45, y: HUB_TOP });
    const cg = new THREE.Group(); cg.position.set(px, HUB_TOP + 4, pz); snowG.add(cg); add(cg, new THREE.CylinderGeometry(.92, .92, .3, 28), GOLD, 0, 0, 0).rotation.x = PI / 2; [-1, 1].forEach(s => { const f = add(cg, new THREE.CircleGeometry(.82, 28), new THREE.MeshBasicMaterial({ map: ck }), 0, 0, s * .17); f.rotation.y = s > 0 ? 0 : PI; });
    clockH = []; clockM = []; [-1, 1].forEach(s => { const h = new THREE.Group(), m = new THREE.Group(); [h, m].forEach(q => { q.position.z = s * .2; q.rotation.y = s > 0 ? 0 : PI; cg.add(q); }); add(h, new THREE.BoxGeometry(.09, .42, .03), IRON, 0, .19, 0); add(m, new THREE.BoxGeometry(.06, .62, .03), IRON, 0, .28, .02); clockH.push(h); clockM.push(m); }); add(cg, new THREE.SphereGeometry(.5, 16, 8, 0, 7, 0, PI / 2), M.snow, 0, .82, 0, 1.1, .4, .5); }
  // 긴 의자 두 개 · 짐 가방 · 난간
  [0.8, 8.2].forEach(x => { add(snowG, rbox(2.6, .14, .7, .06), M.wood, x, HUB_TOP + .5, 27.1); const b = add(snowG, rbox(2.6, .6, .12, .06), M.wood, x, HUB_TOP + .92, 26.78); b.rotation.x = -.12; [-1, 1].forEach(s => add(snowG, new THREE.BoxGeometry(.12, .5, .6), M.gold, x + s * 1.1, HUB_TOP + .25, 27.1)); [-.8, 0, .8].forEach(q => X.PROP_BLK.push({ x: x + q, z: 27, r: .55, y: HUB_TOP })); });
  [[14.6, 27.2, 0xffa9c6, .62], [15.5, 27.6, 0x8ed9b4, .46], [14.9, 28.0, 0xf5ab5c, .36]].forEach(([x, z, c, s]) => { add(snowG, rbox(s * 1.5, s, s * .7, .08), std(c), x, HUB_TOP + s / 2, z); add(snowG, new THREE.TorusGeometry(s * .18, .03, 6, 14, PI), M.gold, x, HUB_TOP + s, z); }); X.PROP_BLK.push({ x: 15, z: 27.5, r: .95, y: HUB_TOP });
  const post = (x, z) => add(snowG, new THREE.CylinderGeometry(.07, .07, 1.1, 6), M.gold, x, .7, z), bar = (x1, z1, x2, z2) => { const l = Math.hypot(x2 - x1, z2 - z1), m = add(snowG, new THREE.CylinderGeometry(.06, .06, l, 6), M.gold, (x1 + x2) / 2, 1.25, (z1 + z2) / 2); m.rotation.set(PI / 2, 0, 0); m.rotation.z = Math.abs(z2 - z1) < .01 ? PI / 2 : 0; if (Math.abs(z2 - z1) < .01) m.rotation.x = 0; };
  [[PF.x0 + .2, 25.6], [PF.x1 - .2, 18.6]].forEach(([x, z0]) => { for (let z = z0; z <= PF.z1 + .1; z += (PF.z1 - z0) / 5) post(x, z); bar(x, z0, x, PF.z1); });
  // 하늘 철길 + 눈산
  railway(SC, snowG); { const l = [], p = V(0, 0, 0), n = 130; for (let i = 0; i < n; i++) { SC.getPointAt(i / n * SPORT / SC.len, p); const t = SC.getTangentAt(i / n * SPORT / SC.len); [-1, 1].forEach(s => l.push(V(p.x + t.z * 1.15 * s, p.y - .2, p.z - t.x * 1.15 * s))); } snowG.add(lightPoints(l, 'mixed', .5)); }
  const mt = new THREE.Group(), pp = SC.getPointAt(SPORT / SC.len), pt = SC.getTangentAt(SPORT / SC.len); mt.position.set(pp.x + pt.x * 35.5, RY - 1.4, pp.z + pt.z * 35.5); snowG.add(mt); const snowC = new THREE.Color(0xeef3ff), rockC = new THREE.Color(0x8d7f92);
  add(mt, mountain(37, 31, 12, (c, y, a, u, r) => { c.copy(snowC); const k = sm(.55, .8, Math.sin(a * 6 + u * 9) * .5 + .5) * sm(.15, .4, u) * (1 - sm(.8, .95, u)); c.lerp(rockC, k * .75 + r() * .04); }), carve(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, emissive: 0x8090b0, emissiveIntensity: .2 }), pp, -pt.x, -pt.z), 0, 0, 0);
  { const u = add(mt, new THREE.ConeGeometry(36, 34, 40, 3), M.rock, 0, -18.2, 0); u.rotation.x = PI; const l = []; for (let i = 0; i < 150; i++) { const a = i / 150 * PI * 2; l.push(V(Math.cos(a) * 37, .1, Math.sin(a) * 37)); } mt.add(lightPoints(l, 'warm', .7)); }
  sPortal = portal(new THREE.MeshStandardMaterial({ color: 0x9a8b9c, roughness: .95, emissive: 0x5a4c62, emissiveIntensity: .25 }), M.snow); sPortal.position.copy(pp); sPortal.position.y -= .1; sPortal.rotation.y = Math.atan2(-pt.x, -pt.z); snowG.add(sPortal);
  { const l = []; for (let i = 0; i <= 40; i++) { const a = PI * i / 40; l.push(V(Math.cos(a) * 4.3, TS + Math.sin(a) * 4.3, 1)); } sPortal.add(lightPoints(l, 'warm', .7)); }
  X.floaters.forEach(f => { const b = f.base; if (b.z > 20 && b.x > -14 && b.x < 100 && b.y > -26) b.y = -36; });   // 철길·눈산과 겹치는 큰 선물은 아래로
}
// 역장님
const master = X.makeAvatar(0x4a7ad0); master.position.set(11.6, HUB_TOP, 31.4); master.rotation.y = PI; scene.add(master); X.PROP_BLK.push({ x: 11.6, z: 31.4, r: .5, y: HUB_TOP });
const RSURF = { kind: 'fn', zone: 'hub', rail: true, c: V((PF.x0 + PF.x1) / 2, 0, 29), top: HUB_TOP, at: (x, z) => x > PF.x0 && x < PF.x1 && z > PF.z0 - 2 && z < PF.z1 ? HUB_TOP : null };
X.surfaces.push(RSURF, { kind: 'disc', c: V(6, 0, 27), r: -1, top: HUB_TOP, clampR: 16, zone: 'hub' });    // 두 번째 것은 광장 울타리를 이 앞에서만 열어 줘요
const DH = V(-24.5, 0, 25.5);
function snowBlocked(x, z, y) {   // 승강장 옆·뒤로 떨어지지 않게
  if (y < HUB_TOP - .6 || y > 2.4 || z < 15 || z > 42 || x < -13 || x > 24) return false; const r = Math.hypot(x, z); if (r < 24.7) return false; if (Math.hypot(x - DH.x, z - DH.z) < 14.6) return false;
  return !(x > PF.x0 + .45 && x < PF.x1 - .45 && z > 17 && z < PF.z1 - .95);
}

/* ===================================================================== */
/*  봄봄월드 불러오기 · 장면 바꾸기                                             */
/* ===================================================================== */
const LANDS = {
  bom: { on: true, file: 'bombom.js', build: 'BOMBOM_BUILD', x: 6000, ic: '🌸', nm: '봄봄월드', st: '봄봄역', q: 'bombom', mu: 'audio/bombom_spring.mp3', c: ['#fff', '#fff6fa', '#ffe3ee'], tx: '#d8557f', sub: '긴 터널을 지나, 봄이에요', smoke: 0xffc3d8, note: '벚꽃길 · 딸기밭 · 꽃그네',
    t1: '봄으로 가는 긴~ 꽃터널이에요. 나비들이 마중 나왔어요!', t2: '분홍 꽃잎이 날아들어요! 이제 곧 봄이에요!', wow: '우와아~ 봄이에요!', hi: '봄봄월드에 도착했어요! 벚꽃길을 따라 걸어 보세요. 딸기밭이랑 소풍 돗자리, 꽃그네도 있어요.' },
  sum: { on: true, file: 'summer.js', build: 'SUMMER_BUILD', x: 12000, ic: '🏖️', nm: '여름여름월드', st: '여름여름역', q: 'summer', mu: 'audio/summer_beach.mp3', c: ['#fff', '#f2fffb', '#c8f6ee'], tx: '#0f9aa0', sub: '긴 터널을 지나, 여름이에요', smoke: 0xffffff, note: '옥빛 바다 · 파라솔 · 시원한 음료',
    t1: '터널이 점점 파래져요…', t2: '우와, 바닷속이에요! 물고기가 창밖을 지나가요!', wow: '우와아~ 바다다! 여름이에요!', hi: '여름여름월드에 도착했어요! 시원한 음료를 들고 파라솔 아래에 누워 보세요.' },
  aut: { on: true, file: 'autumn.js', build: 'AUTUMN_BUILD', x: 18000, ic: '🍁', nm: '가을가을월드', st: '가을가을역', q: 'autumn', mu: 'audio/autumn_wind.mp3', c: ['#fff', '#fffaf0', '#ffe6c4'], tx: '#c8602a', sub: '긴 터널을 지나, 가을이에요', smoke: 0xffd9a8, note: '하늘 그네 · 단풍길 자전거',
    t1: '깜깜하고 긴~ 터널이에요…', t2: '어? 낙엽이 바스락바스락 날아와요!', wow: '우와아~ 가을이에요!', hi: '가을가을월드에 도착했어요! 왼쪽 하늘 그네를 타고 단풍 숲을 내려다본 다음, 자전거로 그 단풍길을 달려 보세요.' },
};
for (const k in LANDS) { const l = LANDS[k]; l.k = k; l.W = null; l.loading = null; }
const landAt = x => x > 15000 ? 'aut' : x > 9000 ? 'sum' : x > 3000 ? 'bom' : null, here = () => { const k = landAt(P.pos.x); return k && LANDS[k].W ? k : null; };
let W = null, curK = null;                                         // W: 지금(열차가 달리는) 나라, curK: 지금 그리는 나라 (null = SnowBlossomVillage)
const pass = X.composer.passes[0], save = { s: 0, t: 0, r: 0 };
function load(k = 'bom') {
  const l = LANDS[k]; if (l.loading) return l.loading;
  l.loading = new Promise((ok, no) => { const s = document.createElement('script'); s.src = l.file; s.onload = () => ok(); s.onerror = () => { l.loading = null; s.remove(); no(new Error(l.file)); }; document.body.appendChild(s); });
  if (!X.tracks[k]) { const a = new Audio(); a.loop = true; a.preload = 'auto'; a.src = l.mu; a.volume = 0; X.tracks[k] = { a, v: 0 }; }
  return l.loading;
}
async function ready(k = 'bom') { const l = LANDS[k]; await load(k); if (!l.W) { const w = l.W = window[l.build](X, { V, PI, clamp, lerp, RV, sm, std, rng, rbox, emblem, railway, mountain, carve, portal, mkCurve, sNear, archShape, TW, TS, FL, BX: l.x, GOLD, CREAM, IRON, TR }); X.surfaces.push(w.surf); const was = curK; swap(k, true); try { X.renderer.compile(w.scene, camera); } catch (e) {} swap(was, true); if (!W) W = w; } return l.W; }
function swap(k, quiet) {   // 그리는 장면 바꾸기 (k 나라, null 은 산타월드)
  if (k === true) k = 'bom'; k = k || null; if (curK === k) return; const old = curK; curK = k; const to = k ? LANDS[k].W.scene : scene; pass.scene = to; to.add(player);
  if (!old) { save.s = X.bloom.strength; save.t = X.bloom.threshold; }
  if (k) { const q = LANDS[k].W.look || {}; X.bloom.strength = q.strength == null ? .16 : q.strength; X.bloom.threshold = q.threshold == null ? .97 : q.threshold; X.renderer.toneMapping = THREE.LinearToneMapping; X.renderer.toneMappingExposure = q.exposure || 1; } else { X.bloom.strength = $('#lowGlow') && $('#lowGlow').checked ? .35 : Math.max(save.s, .85); X.bloom.threshold = save.t; X.renderer.toneMapping = THREE.ACESFilmicToneMapping; }
  document.body.classList.toggle('inBom', !!k); for (const q in LANDS) document.body.classList.toggle('land-' + q, q === k); if (!k) $('#bomCard').classList.remove('on');
  if (quiet) return; if (old && LANDS[old].W.leave) LANDS[old].W.leave(); if (k && LANDS[k].W.enter) LANDS[k].W.enter();
}
const inBom = () => !!here();

/* ===================================================================== */
/*  타고 가기                                                               */
/* ===================================================================== */
// leg: 'out1' 역→눈산 · 'out2' 긴 터널→나라(TR.to) · 'back1' 나라(TR.from)→터널 · 'back2' 눈산→역.  나라에서 나라로 갈 땐 back1 → out2
const TR = { dir: 1, on: false, leg: '', from: null, to: 'bom', s: S0, v: 0, C: SC, tk: 0, said: {}, yaw0: 0, pitch0: 0, hy: 0, busy: false };
document.head.insertAdjacentHTML('beforeend', `<style>#bomFlash{position:fixed;inset:0;z-index:6;pointer-events:none;opacity:0;background:radial-gradient(circle at 50% 45%,var(--f0,#fff) 0,var(--f1,#fff6fa) 45%,var(--f2,#ffe3ee) 100%)}
#bomSkip{position:fixed;z-index:8;right:calc(env(safe-area-inset-right,0px) + 14px);bottom:calc(env(safe-area-inset-bottom,0px) + 20px);font-size:14px;padding:8px 14px}
body.onTrain #restBtn,body.onTrain #joy,body.onTrain #jumpBtn,body.onTrain #act,body.onTrain #rideBtn{display:none!important}
#bomCard{position:fixed;z-index:7;left:50%;top:27%;transform:translate(-50%,-50%) scale(.94);opacity:0;pointer-events:none;text-align:center;transition:opacity .8s,transform 1.2s;color:#fff;font-family:Jua,"Gowun Dodum",sans-serif;--tx:#d8557f;text-shadow:0 0 4px var(--tx),0 3px 0 var(--tx),0 2px 14px var(--tx),0 0 40px var(--tx)}
#bomCard.on{opacity:1;transform:translate(-50%,-50%) scale(1)}#bomCard b{display:block;white-space:nowrap;font-size:clamp(40px,9vw,84px);font-weight:400;line-height:1.1;letter-spacing:.02em}#bomCard span{font-size:clamp(16px,3.2vw,26px)}
body.onTrain #fade{background:radial-gradient(circle,#1d1830,#07050e)!important}body.inBom #queueChip,body.inBom #auroraChip,body.inBom #nftBtn{display:none!important}
#goDlg{position:fixed;inset:0;z-index:30;display:grid;place-items:center;background:rgba(40,20,50,.38);padding:16px}#goDlg[hidden]{display:none}
#goDlg>div{box-sizing:border-box;width:min(420px,100%);max-height:88vh;overflow:auto;background:#fffaf2;border-radius:28px;padding:18px 16px 16px;box-shadow:0 6px 0 #e2b9a0,0 18px 40px rgba(40,10,40,.35);text-align:center;color:#5a3040;font-family:Jua,"Gowun Dodum",sans-serif}
#goDlg h3{margin:0 0 12px;font-size:22px;font-weight:400}#goDlg .go{display:flex;align-items:center;gap:12px;width:100%;margin:0 0 10px;padding:11px 14px;border:0;border-radius:20px;cursor:pointer;text-align:left;font-family:inherit;color:#5a3040;box-shadow:0 4px 0 rgba(120,60,70,.22);font-size:19px}#goDlg .go i{font-style:normal;font-size:30px;line-height:1}#goDlg .go small{display:block;font-size:13.5px;opacity:.8;margin-top:2px}#goDlg .go:active{transform:translateY(3px);box-shadow:0 1px 0 rgba(120,60,70,.22)}#goDlg .x{border:0;background:none;font-family:inherit;font-size:16px;color:#9a6a78;padding:8px 20px;cursor:pointer}</style>`);
document.body.insertAdjacentHTML('beforeend', '<div id="bomFlash"></div><div id="bomCard"><b>봄봄월드</b><span>긴 터널을 지나, 봄이에요</span></div><button id="bomSkip" class="btn" hidden>도착역으로 바로 가기</button><div id="goDlg" role="dialog" aria-label="행선지 고르기" hidden><div><h3>🚂 어디로 떠날까요?</h3><div class="ls"></div><button class="x">다음에 탈래요</button></div></div>');
const flash = $('#bomFlash'), card = $('#bomCard'), skipB = $('#bomSkip'), fade = v => { $('#fade').style.opacity = v; }; let flashK = 0;
const wait = ms => new Promise(r => setTimeout(r, ms));
const sayT = (k, txt, d = 4) => { if (TR.said[k]) return; TR.said[k] = 1; X.say(txt, d, '역장님'); };
// 행선지 고르기: 어느 역에서든 같은 창
const goDlg = $('#goDlg'), GOC = { bom: '#ffd9e6', sum: '#c4f1ec', aut: '#ffdfb8', snow: '#dcecff' };
function pick() {
  const h = here(), L = Object.keys(LANDS).filter(k => LANDS[k].on && k !== h); if (h) L.push('snow'); if (L.length === 1) return board(L[0]);
  const ls = goDlg.querySelector('.ls'); ls.textContent = ''; L.forEach(k => { const l = LANDS[k], b = document.createElement('button'); b.className = 'go'; b.style.background = GOC[k]; b.innerHTML = k === 'snow' ? '<i>❄️</i><span>SnowBlossomVillage<small>하얀 눈 나라로 돌아가요</small></span>' : `<i>${l.ic}</i><span>${l.nm}<small>${l.note}</small></span>`; b.addEventListener('click', () => { goDlg.hidden = true; X.canvas.focus(); board(k); }); ls.appendChild(b); });
  goDlg.hidden = false; ls.firstChild.focus({ preventScroll: true });
}
goDlg.addEventListener('click', e => { if (e.target === goDlg || e.target.classList.contains('x')) { goDlg.hidden = true; X.canvas.focus(); } }); addEventListener('keydown', e => { if (!goDlg.hidden) { if (e.code === 'Escape') { goDlg.hidden = true; X.canvas.focus(); } e.stopImmediatePropagation(); } }, true);
// 나라의 의자(c.bom)에 앉아 있을 때 스페이스·E 는 그 나라가 받아요 (봄은 bombom.js 가 직접 받아요)
addEventListener('keydown', e => { const s = X.seatOn, k = here(); if (!s || s.bom == null || !k || k === 'bom' || X.wishOpen || /INPUT|TEXTAREA/.test(e.target.tagName)) return; if (e.code === 'Space' || e.code === 'KeyE') { const w = LANDS[k].W; e.stopImmediatePropagation(); if (w.press) { e.preventDefault(); if (!e.repeat) w.press(); } } }, true);
function setTrain(leg) {
  if (leg === 'out2') W = LANDS[TR.to].W; else if (leg === 'back1') W = LANDS[TR.from].W;
  const par = leg === 'out2' || leg === 'back1' ? W.scene : scene; par.add(train); TR.leg = leg; TR.C = par === scene ? SC : W.curve; TR.dir = leg === 'back2' ? -1 : 1;
  TR.s = leg === 'out1' ? S0 : leg === 'out2' ? 24 : leg === 'back1' ? W.S.stop : SEND - 1; place(TR.C, TR.s); TR.hy = headYaw(TR.C, TR.s); if (W) W.riding(leg);
}
function park() { // 다음 손님을 위해 역에 세워 두기
  if (TR.on) return; const k = here(); if (k) W = LANDS[k].W; if (k) { W.scene.add(train); TR.C = W.curve; TR.s = W.S.stop; TR.dir = 1; } else { scene.add(train); TR.C = SC; TR.s = S0; TR.dir = 1; } TR.v = 0; place(TR.C, TR.s); if (W) W.riding('');
}
// to: 'bom' · 'sum' · 'aut' · 'snow'
async function board(to) {
  if (TR.on || TR.busy || P.mode !== 'walk') return; const from = here(); to = to === true ? 'snow' : to || 'bom'; if (to === from || to === 'snow' && !from) return; const land = LANDS[to] || null, back = !!from; TR.busy = true; whistle(); X.toast(land ? `🚂 ${land.nm}행 열차에 타는 중…` : '🚂 SnowBlossomVillage로 돌아가요'); fade(1);
  try { await wait(430); if (land) { await Promise.race([ready(to), wait(20000).then(() => { throw new Error('시간 초과'); })]); await wait(60); } } catch (e) { console.warn('사계절 열차', e); TR.busy = false; fade(0); X.toast(`${land.nm}를 불러오지 못했어요. 인터넷을 확인하고 다시 타 주세요`); return; }
  if (P.mode !== 'walk') { TR.busy = false; fade(0); return; }
  if (X.MOUNT.on) X.dismount(true); if (X.SK.on) X.skateOff(); X.dropItem();
  P.mode = 'train'; TR.on = true; TR.v = 0; TR.said = {}; TR.busy = false; TR.from = from; TR.to = land ? to : null; setTrain(back ? 'back1' : 'out1'); X.yaw = 0; X.pitch = .2; $('#act').hidden = true; $('#bubble').hidden = true; document.body.classList.add('onTrain'); skipB.hidden = false; skipB.textContent = land ? land.st + '으로 바로 가기' : 'SnowBlossomVillage 역으로 바로 가기'; if (land) dress(land);
  player.userData.seatedPose = true; X.elfSeat(player, true); X.avPlay(player, 'Sit', 0); seat(0); X.dEvt('bom');
  setTimeout(() => fade(0), 150); whistle(.5); sayT('go', land ? land.nm + '행 사계절 열차, 출발합니다~ 뿌우! 긴 터널을 지나갈 거예요.' : 'SnowBlossomVillage행 사계절 열차, 출발합니다~ 뿌우!', 5);
}
function dress(l) { ['--f0', '--f1', '--f2'].forEach((v, i) => flash.style.setProperty(v, l.c[i])); card.style.setProperty('--tx', l.tx); card.querySelector('b').textContent = l.nm; card.querySelector('span').textContent = l.sub; }
function off(jump) { // 내리기
  const land = TR.leg === 'out2' ? LANDS[TR.to] : null; TR.on = false; P.mode = 'walk'; player.userData.seatedPose = false; X.elfSeat(player, false); X.avPlay(player, 'Idle', .1); window.__camO = null; document.body.classList.remove('onTrain'); skipB.hidden = true; flashK = 0; flash.style.opacity = 0; P.vy = 0; player.rotation.x = 0;
  if (W) W.dark(0); if (jump) return;
  if (land) { P.pos.copy(W.off); P.facing = W.offYaw == null ? PI : W.offYaw; X.yaw = P.facing + PI; X.pitch = .16; X.dist = 6.6; X.say(land.hi, 6.5, '역장님'); }
  else { P.pos.set(4.5, HUB_TOP, 28.1); P.facing = PI; X.yaw = 0; X.pitch = .16; X.dist = 6.6; X.say('SnowBlossomVillage에 돌아왔어요! 다른 계절이 보고 싶으면 언제든 또 타러 오세요.', 5, '역장님'); setTimeout(park, 200); }
  P.surf = null; P.onGround = true; X.canvas.focus(); X.sfx('gift');
}
async function skip() { if (!TR.on || TR.busy) return; TR.busy = true; fade(1); await wait(430); if (!TR.on) { TR.busy = false; fade(0); return; } if (TR.leg === 'out1') setTrain('out2'); else if (TR.leg === 'back1') setTrain(TR.to ? 'out2' : 'back2'); TR.v = 0; TR.s = TR.leg === 'out2' ? W.S.stop : S0 + 10; place(TR.C, TR.s); const sp = TR.leg === 'out2'; off(); if (sp) { hello(); bomStar(); } TR.busy = false; setTimeout(() => fade(0), 150); }
skipB.addEventListener('click', skip);
function hello() { card.classList.add('on'); setTimeout(() => card.classList.remove('on'), 3600); }
// 다른 버튼으로 떠날 때 (바로가기·공연 칩)
function abort() { if (TR.on) { off(true); setTimeout(park, 700); } }

const camP = V(0, 0, 0), camT = V(0, 0, 0), sw = V(0, 0, 0); let bump = 0;
function seat(dt) {
  const c = cars[1]; c.updateMatrixWorld(true); c.localToWorld(sw.copy(SEATP)); P.pos.copy(sw); P.facing = c.rotation.y; player.position.copy(sw); player.rotation.set(0, P.facing, 0);
  let d = c.rotation.y - TR.hy; d = Math.atan2(Math.sin(d), Math.cos(d)); TR.hy += d * (dt ? Math.min(1, dt * 2.6) : 1);
  if (!X.dragging) { X.yaw *= 1 - Math.min(1, dt * .5); X.pitch += (.2 - X.pitch) * Math.min(1, dt * .5); }
  const port = camera.aspect < .8, D = port ? 4.7 : 4.3, y = TR.hy + PI + X.yaw, pt = clamp(X.pitch, -.12, .7); camT.copy(sw); camT.y += port ? 2.35 : 1.55; camT.x += Math.sin(TR.hy) * .5; camT.z += Math.cos(TR.hy) * .5;
  camP.set(sw.x + Math.sin(y) * Math.cos(pt) * D, sw.y + (port ? 2.4 : 1.9) + Math.sin(pt) * D, sw.z + Math.cos(y) * Math.cos(pt) * D); camera.position.copy(camP); camera.lookAt(camT); window.__camO = { p: camP, t: camT };
}
const VMAX = { out1: 9, out2: 17, back1: 9, back2: 9 };
function rideTick(t, dt) {
  const leg = TR.leg, end = leg === 'out1' ? SEND : leg === 'out2' ? W.S.stop : leg === 'back1' ? W.S.end : S0, left = Math.abs(end - TR.s);
  let vm = VMAX[leg]; if (leg === 'out2') vm = lerp(17, 8.5, sm(W.S.exit - 40, W.S.exit + 14, TR.s));
  if (leg === 'out2' || leg === 'back2') vm = Math.min(vm, Math.sqrt(2 * 2.1 * left) + .25);
  TR.v += (vm - TR.v) * Math.min(1, dt * (TR.v < vm ? .55 : 2.2)); if (TR.v < 1.2 && left > 4) TR.v = Math.min(1.2, TR.v + dt * .8);
  TR.s += TR.dir * TR.v * dt; place(TR.C, TR.s); seat(dt);
  if (leg === 'out1') { if (TR.s > SPORT - 26) sayT('tn', TR.to === 'bom' ? '어? 눈산 터널에서 꽃향기가 솔솔 나요!' : '눈산 터널로 들어가요. 꼬옥 잡으세요!', 3.5); fade(sm(SPORT + 9, SPORT + 17, TR.s)); if (left < .6 || TR.s > SPORT + 18) { setTrain('out2'); TR.v = 13; seat(0); setTimeout(() => fade(0), 80); } }
  else if (leg === 'out2') { const e = W.S.exit, k = (TR.s - 24) / (e - 24); W.dark(1 - sm(e - 34, e + 6, TR.s));
    if (k > .1) sayT('long', LANDS[TR.to].t1, 3.5); if (k > .52) sayT('smell', LANDS[TR.to].t2, 4);
    const out = TR.s - e - 3; flashK = out < 0 ? sm(-26, 0, out) * .92 : Math.max(0, .92 * Math.exp(-out / 9) - .01); flash.style.opacity = flashK.toFixed(3);
    if (out > 0 && !TR.said.wow) { TR.said.wow = 1; X.say(LANDS[TR.to].wow, 4, '모두 함께'); hello(); X.avPlay(player, 'SitCheer', .2); riders.forEach(r => X.avPlay(r, 'SitCheer', .2)); setTimeout(() => { if (TR.on) X.avPlay(player, 'Sit', .5); riders.forEach(r => X.avPlay(r, 'Sit', .5)); }, 4200); whistle(.4); chime(); }
    if (left < .12 || TR.v < .32 && left < 1) { off(); bomStar(); } }
  else if (leg === 'back1') { fade(sm(W.S.ret + 4, W.S.end - 3, TR.s)); W.dark(0); if (left < 1 && TR.to) { setTrain('out2'); TR.v = 13; seat(0); setTimeout(() => fade(0), 80); } else if (left < 1) { setTrain('back2'); TR.v = 9; seat(0); setTimeout(() => fade(0), 120); sayT('snow', '하얀 눈 나라, SnowBlossomVillage로 돌아왔어요!', 4); } }
  else if (left < .15 || TR.v < .32 && left < 1) off();
}
function bomStar() { const nm = LANDS[TR.to].nm; let first = false; try { first = !localStorage.getItem('santaworld.' + TR.to); localStorage.setItem('santaworld.' + TR.to, '1'); } catch (e) {} if (first) setTimeout(() => X.starAdd(5, nm + '에 처음 도착'), 1800); }

/* ---------- 소리 ---------- */
function whistle(vol = 1) { const c = X.AC; if (!X.soundOn || !c) return; const t = c.currentTime; [[0, .28], [.42, .85]].forEach(([o, d]) => [523, 659, 784].forEach((f, i) => { const q = c.createOscillator(), g = c.createGain(), l = c.createBiquadFilter(); l.type = 'lowpass'; l.frequency.value = 1500; q.type = 'triangle'; q.frequency.setValueAtTime(f * .94, t + o); q.frequency.linearRampToValueAtTime(f, t + o + .08); q.frequency.linearRampToValueAtTime(f * .97, t + o + d); g.gain.setValueAtTime(0, t + o); g.gain.linearRampToValueAtTime(.055 * vol, t + o + .05); g.gain.setValueAtTime(.055 * vol, t + o + d - .1); g.gain.linearRampToValueAtTime(0, t + o + d); q.connect(l).connect(g).connect(X.master); q.start(t + o); q.stop(t + o + d + .05); })); }
function chime() { const c = X.AC; if (!X.soundOn || !c) return; [0, 2, 4, 5, 7].forEach((n, i) => X.bell(X.NOTES[n % 8] * (i > 3 ? 2 : 1), c.currentTime + i * .11, .13, 2)); }
let chT = 0, chI = 0; function chug(dt) {
  const c = X.AC; if (!X.soundOn || !c || TR.v < .4) return; chT -= dt * TR.v; if (chT > 0) return; chT = 1.9; const t = c.currentTime + .01, tn = TR.leg === 'out2' && TR.s < W.S.exit, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = noiseB(c); f.type = 'bandpass'; f.frequency.value = (chI % 4 ? 420 : 620) * (tn ? .6 : 1); f.Q.value = .8; const v = (chI++ % 4 ? .05 : .085) * (tn ? TR.to === 'bom' ? .55 : 1.5 : 1), d = tn ? .3 : .13; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0005, t + d); s.connect(f).connect(g).connect(X.master); s.start(t, Math.random(), d + .02);
}
let nb = null; function noiseB(c) { if (!nb) { nb = c.createBuffer(1, c.sampleRate * 1.5, c.sampleRate); const d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } return nb; }

/* ===================================================================== */
/*  다가가면 뜨는 버튼 · 바로가기 · 매 프레임                                    */
/* ===================================================================== */
X.ACT_EXTRA.bomRide = X.ACT_EXTRA.bomBack = '🚂 사계절 열차 타기'; X.ACT_FN.bomRide = X.ACT_FN.bomBack = pick;
X.ACT_PROBES.unshift(() => { if (!P.onGround || TR.on || TR.busy) return null; if (P.surf === RSURF && P.pos.z > 28.6) return 'bomRide'; const k = here(); return k ? LANDS[k].W.probe() : null; });
const sYaw = w => w.offYaw == null ? PI : w.offYaw, arrive = w => X.teleport(w.spawn.clone(), sYaw(w) + PI, () => { P.facing = sYaw(w); X.pitch = .2; X.dist = 9; });
// 나라로 바로 가기 (바로가기 단추 · 주소 ?summer)
async function visit(k, quiet) { const l = LANDS[k]; if (!l.on || TR.busy) return; TR.busy = true; fade(1); try { await ready(k); arrive(l.W); dress(l); setTimeout(() => { hello(); if (!quiet) X.say(l.hi, 5.5, '역장님'); }, 700); } catch (e) { console.warn(l.nm, e); fade(0); X.toast(`${l.nm}를 불러오지 못했어요. 인터넷을 확인해 주세요`); } TR.busy = false; }
for (const k in LANDS) if (k !== 'bom') X.SPAWNS[k] = () => visit(k);
X.SPAWNS.season = () => { const k = here(); if (k) { const w = LANDS[k].W; if (w.leave) w.leave(); arrive(w); } else { load().catch(() => {}); X.teleport(V(4.5, HUB_TOP, 21.5), PI, () => { P.facing = 0; X.pitch = .2; X.dist = 10; setTimeout(() => X.say('사계절 정거장이에요! 승강장에서 열차를 타면 긴 터널을 지나 다른 계절 나라로 가요.', 5.5, '역장님'), 600); }); } };
let near = 0, mT = 5, ck = 0; const MT = ['사계절 열차, 언제든 출발해요!', '긴 터널을 지나면 무엇이 보일까요?', '창밖으로 손 내밀면 안 돼요~', '봄에는 벚꽃이 활짝 피어 있대요', '여름 나라엔 옥빛 바다가 있대요', '가을 나라엔 단풍 숲 위를 나는 그네가 있대요'];
X.tickers.push((t, dt) => {
  try {
    if (TR.on) { rideTick(t, dt); chug(dt); }
    const lk = here(), b = !!lk; if (lk !== curK) { swap(lk); if (!TR.on) { if (lk) W = LANDS[lk].W; park(); } }
    if (b) { X.peers.forEach(e => { const pk = landAt(e.a.position.x), p = pk ? LANDS[pk].W ? LANDS[pk].W.scene : W.scene : scene; if (e.a.parent !== p) p.add(e.a); }); LANDS[lk].W.tick(t, dt, TR); }
    else { X.peers.forEach(e => { if (e.a.parent !== scene && e.a.position.x < 3000) scene.add(e.a); });
      near -= dt; if (near <= 0) { near = .4; const d = Math.hypot(camera.position.x - 20, camera.position.z - 45), v = d < 420 && camera.position.y > -66; if (snowG.visible !== v) { snowG.visible = v; } master.visible = v && d < 160; if (Math.hypot(P.pos.x - 6, P.pos.z - 29) < 13 && P.mode === 'walk') load().catch(() => {}); ck -= .4; if (ck <= 0) { ck = 20; const n = new Date(), m = n.getMinutes(), h = n.getHours(); clockH.forEach(q => { q.rotation.z = -(h + m / 60) / 6 * PI * (Math.abs(q.rotation.y) > 1 ? 1 : 1); }); clockM.forEach(q => { q.rotation.z = -m / 30 * PI; }); } }
      if (master.visible) { mT -= dt; const d = Math.hypot(P.pos.x - master.position.x, P.pos.z - master.position.z); if (d < 12 && !TR.on) { let a = Math.atan2(P.pos.x - master.position.x, P.pos.z - master.position.z) - master.rotation.y; a = Math.atan2(Math.sin(a), Math.cos(a)); master.rotation.y += a * Math.min(1, dt * 3); if (mT <= 0) { mT = 11; X.showBubble(master, MT[Math.floor(Math.random() * MT.length)], '역장님', 4); } } }
      if (!TR.on) train.visible = snowG.visible; }
    if (TR.on) train.visible = true; else if (b) train.visible = true;
    // 바퀴 · 연기
    const v = TR.on ? TR.v : 0; if (v > .01) { wheels.forEach(w => { w.rotation.x += v * dt / w.userData.r; }); const a = wheels[0].rotation.x; rods.forEach(r => { r.position.y = .5 + Math.cos(a) * .2; r.position.z = .55 + Math.sin(a) * .2; }); }
    if (train.visible) { smokeA -= dt * (v > .3 ? 5.5 : 1.1); if (smokeA <= 0) { smokeA = 1; const q = smoke[smokeI++ % smoke.length], pk = b && Math.random() < .55; cars[0].updateMatrixWorld(true); q.s.position.copy(cars[0].localToWorld(_a.copy(cars[0].userData.stack))); q.l = 1; q.v.set(RV(-.2, .2), RV(1.1, 1.7), RV(-.2, .2)); q.s.material.color.setHex(pk ? LANDS[lk].smoke : 0xffffff); q.s.visible = true; }
      smoke.forEach(q => { if (q.l <= 0) return; q.l -= dt / 2.6; q.s.position.addScaledVector(q.v, dt); q.s.scale.setScalar(.6 + (1 - q.l) * 2.4); q.s.material.opacity = Math.max(0, q.l) * .5 * (b && W.darkK > .5 ? .3 : 1); if (q.l <= 0) q.s.visible = false; }); }
  } catch (e) { console.error('사계절 정거장', e); if (TR.on) { off(true); fade(0); X.SPAWNS.hub(); } }
});
TR.s = S0; place(SC, S0);
window.__bom = { TR, LANDS, get W() { return W; }, here, pick, visit, board, skip, off, abort, ready, park, swap, blocked: (x, z, y) => x > 3000 ? !!here() && LANDS[here()].W.blocked(x, z, y) : snowBlocked(x, z, y), sat: c => here() && LANDS[here()].W.sat(c), surf: RSURF, inBom, S: { S0, SPORT, SEND }, SC, cars,
  zone: () => here() || (TR.on || P.surf === RSURF ? 'season' : null),
  music: () => TR.on && TR.leg === 'out1' && TR.s > SPORT - 14 ? TR.to + 'q' : TR.on && TR.leg === 'out2' && TR.s < W.S.exit - 4 ? TR.to + 'q' : here() };
{ const m = /[?&](station|bombom|summer|autumn)(?:=(\w+))?/.exec(location.search); if (m) { const k = Object.keys(LANDS).find(q => LANDS[q].q === m[1]), go = () => { if (P.mode === 'intro') { setTimeout(go, 400); return; } if (!k) X.SPAWNS.season(); else if (m[2] === 'ride') { P.pos.set(7, HUB_TOP, 31); board(k); } else visit(k, true); }; go(); } }
})();
