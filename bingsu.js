// 🍧 바닷가 눈꽃 팥빙수 카페 (2026-12-25)
//   눈꽃바다 부두 옆 나무 데크. 바다를 보면서 직접 만들어 먹어요 (무료).
//   1) ❄ 하얀 눈 담기 → 2) 🫘 팥 얹기 → 3) 🍓 토핑 골라 톡톡 올리기(빙수의 원하는 자리를 누르면 거기에 올라가요) → 4) 바다 자리에 앉아 한 입씩
//   - 자리·크기는 index.html 의 BSC (바닷가 바위·불빛도 이 네모를 비켜 가요). 토핑을 더하려면 TOPS 에 한 줄 추가.
//   - 앉아서 먹는 모습은 친구 화면에도 보여요: presence cf = 9 + 자리 번호, bs = 빙수 모양(encode).
(function () {
'use strict';
const U = window.__ui; if (!U || !U.eval || !window.THREE) return;
const g = name => { try { return U.eval(name); } catch (e) { return null; } };
const call = (name, ...a) => { const f = g(name); if (typeof f === 'function') try { return f(...a); } catch (e) { console.warn(name, e); } };
const C = g('BSC'); if (!C) return;
const P = U.P, player = U.player, scene = g('scene'), camera = g('camera'), canvas = g('canvas'), renderer = g('renderer'), VY = g('VY'), M = g('M'), isTouch = g('isTouch'), HAND = g('HAND');
const add = g('add'), canvasTex = g('canvasTex'), texR = g('texR'), glowTex = g('glowTex'), PROP_BLK = g('PROP_BLK'), surfaces = g('surfaces'), groundMeshY = g('groundMeshY'), peers = g('peers');
const V3 = (x, y, z) => new THREE.Vector3(x, y, z), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, k) => a + (b - a) * k, RV = (a, b) => a + Math.random() * (b - a), any = a => a[Math.floor(Math.random() * a.length)];
const toast = t => call('toast', t), say = (t, s) => call('say', t, s);
const std = (color, o = {}) => new THREE.MeshStandardMaterial(Object.assign({ color, roughness: .6, emissive: color, emissiveIntensity: .16 }, o));

/* ===================================================================== */
/*  빙수 한 그릇 (그릇 반지름 = 1, 앞쪽 +z 가 먹는 사람)                      */
/* ===================================================================== */
const SCOOPS = 5, BEANS = 3, MAXT = 20, BITES = 9;
const DENT = [[0, .5], [.44, .3], [-.44, .3], [0, .08], [.52, -.18], [-.52, -.18], [.2, -.5], [-.22, -.46], [0, 0]];
const hash = (i, j) => { const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return s - Math.floor(s); };
const newRecipe = () => ({ snow: 0, beans: [], tops: [], drz: [], bites: 0 });
function snowY(B, x, z) {   // 눈 높이: 소복한 언덕 - 떠먹은 자리
  const r = Math.min(.95, Math.hypot(x, z)), s = B.vis, e = B.r.bites / BITES, low = .16 + .5 * r * r;
  let y = lerp(.2, .56, Math.min(1, s * 1.8)) - .3 * e + 1.02 * s * (1 - .45 * e) * Math.pow(1 - Math.pow(r / .95, 2.1), .85);
  for (let i = 0; i < B.r.bites; i++) { const q = DENT[i], d = ((x - q[0]) ** 2 + (z - q[1]) ** 2) / .1; y -= .36 * Math.exp(-d); }
  return Math.max(low, y);
}

/* ---------- 토핑 ---------- */
const S1 = new THREE.SphereGeometry(1, 18, 12), CY = new THREE.CylinderGeometry(1, 1, 1, 20), BX = new THREE.BoxGeometry(1, 1, 1);
const leafM = std(0x3f9a4a), black = std(0x2a1a1a, { emissiveIntensity: 0 }), white = std(0xfffaf4, { emissiveIntensity: .22, roughness: .8 });
function roundBox(w, h, d, mat) { const s = new THREE.Shape(), r = Math.min(w, d) * .24, a = w / 2 - r, b = d / 2 - r; s.absarc(a, b, r, 0, Math.PI / 2); s.absarc(-a, b, r, Math.PI / 2, Math.PI); s.absarc(-a, -b, r, Math.PI, Math.PI * 1.5); s.absarc(a, -b, r, Math.PI * 1.5, Math.PI * 2);
  const q = new THREE.ExtrudeGeometry(s, { depth: h * .6, bevelEnabled: true, bevelThickness: h * .2, bevelSize: h * .16, bevelSegments: 2, curveSegments: 4 }); q.rotateX(-Math.PI / 2); q.translate(0, h * .2, 0); return new THREE.Mesh(q, mat); }
function heartGeo(sz, dep) { const h = new THREE.Shape(); h.moveTo(0, -.95); h.bezierCurveTo(-1.5, .1, -.85, 1.15, 0, .45); h.bezierCurveTo(.85, 1.15, 1.5, .1, 0, -.95); const q = new THREE.ExtrudeGeometry(h, { depth: dep / sz, bevelEnabled: true, bevelThickness: .16, bevelSize: .12, bevelSegments: 3, curveSegments: 10 }); q.scale(sz, sz, sz); q.center(); return q; }
const slice = (draw) => canvasTex(128, 128, c => { c.translate(64, 64); draw(c); });
const kiwiT = slice(c => { c.fillStyle = '#7a5a30'; c.beginPath(); c.arc(0, 0, 64, 0, 7); c.fill(); c.fillStyle = '#8fd23c'; c.beginPath(); c.arc(0, 0, 58, 0, 7); c.fill(); c.fillStyle = '#b6e66a'; c.beginPath(); c.arc(0, 0, 40, 0, 7); c.fill(); c.fillStyle = '#f6fbd8'; c.beginPath(); c.arc(0, 0, 17, 0, 7); c.fill(); c.fillStyle = '#1d1a12'; for (let i = 0; i < 18; i++) { c.save(); c.rotate(i / 18 * 6.283); c.beginPath(); c.ellipse(27 + (i % 2) * 6, 0, 5, 2.6, 0, 0, 7); c.fill(); c.restore(); } });
const lolT = slice(c => { ['#ff7aa8', '#fff4fa', '#7ad0ff', '#fff4fa', '#ffd65a', '#fff4fa'].forEach((k, i) => { c.fillStyle = k; c.beginPath(); c.moveTo(0, 0); for (let u = 0; u <= 20; u++) { const r = u / 20 * 66, a = i / 6 * 6.283 + u * .16; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } for (let u = 20; u >= 0; u--) { const r = u / 20 * 66, a = (i + 1) / 6 * 6.283 + u * .16; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.fill(); }); });
const TOPS = [   // [이름, 한마디, 꾸밈말, 만들기(o 에 담기), 반지름]
  ['딸기', '새콤달콤 딸기! 볼이 발그레해져요', '새콤달콤 딸기', o => { const pts = [[0, 0], [.07, .02], [.15, .1], [.18, .2], [.14, .29], [0, .31]].map(p => new THREE.Vector2(p[0], p[1])); const b = add(o, new THREE.LatheGeometry(new THREE.SplineCurve(pts).getPoints(14), 20), std(0xe8203a, { roughness: .35, side: THREE.DoubleSide }), 0, .3, 0); b.rotation.x = Math.PI;
    const sd = std(0xffe08a); for (let i = 0; i < 20; i++) { const y = .05 + (i % 5) * .045, r = [.17, .183, .165, .13, .09][i % 5], a = i * 1.35; add(o, S1, sd, Math.cos(a) * r, y + .02, Math.sin(a) * r, .011, .016, .011); } o.children.forEach(m => { if (m !== b) m.position.y = .06 + (m.position.y - .02) * .95; }); }, .17],
  ['귤', '제주 바닷바람 맞은 귤! 톡톡 터져요', '햇살 가득 귤', o => { const m = std(0xff9a1e, { roughness: .4 }), w = std(0xffd08a); for (let i = 0; i < 3; i++) { const q = new THREE.Group(); q.position.set((i - 1) * .09, .08, 0); q.rotation.set(.25, (i - 1) * .3, 0); o.add(q); add(q, S1, m, 0, .02, 0, .055, .1, .17); add(q, S1, w, 0, .09, 0, .02, .035, .13); } }, .18],
  ['키위', '초록 키위가 상큼하게 윙크해요', '상큼 키위', o => { const t = new THREE.MeshStandardMaterial({ map: kiwiT, roughness: .4, emissive: 0xffffff, emissiveMap: kiwiT, emissiveIntensity: .18 }), sk = std(0x8a6a3a); const m = add(o, CY, [sk, t, t], 0, .13, 0, .19, .05, .19); m.rotation.x = 1.05; }, .17],
  ['블루베리', '동글동글 블루베리 세 알, 데구르르!', '동글동글 블루베리', o => { const m = std(0x3b4fa8, { roughness: .5 }), d = std(0x22306e); [[-.08, .07, .04], [.08, .07, .05], [0, .08, -.08]].forEach(([x, y, z]) => { add(o, S1, m, x, y, z, .085, .08, .085); add(o, CY, d, x, y + .076, z, .032, .012, .032); }); }, .16],
  ['망고', '노랑 망고가 사르르 녹아요', '말랑 망고', o => { const m = std(0xffb81f, { roughness: .35 }); [[-.09, 0, .05, .2], [.09, .01, .04, .7], [0, .02, -.09, 1.2], [.01, .13, .01, .4]].forEach(([x, y, z, a]) => { const b = roundBox(.13, .13, .13, m); b.position.set(x, y, z); b.rotation.y = a; o.add(b); }); }, .18],
  ['체리', '꼭대기에 콕! 빙수의 마침표예요', '콕 찍은 체리', o => { add(o, S1, std(0xc4102e, { roughness: .2 }), 0, .12, 0, .125, .12, .125); const c = new THREE.QuadraticBezierCurve3(V3(0, .22, 0), V3(.02, .38, 0), V3(.13, .46, .02)); add(o, new THREE.TubeGeometry(c, 8, .012, 5), leafM); }, .13],
  ['인절미', '고소한 콩가루 솔솔~ 쫀득쫀득!', '고소한 인절미', o => { const m = std(0xe0b878, { roughness: 1 }), p = std(0xc99a56, { roughness: 1 }); [[-.09, 0, .03, .2], [.1, 0, .03, -.3], [.01, .13, 0, .6]].forEach(([x, y, z, a]) => { const b = roundBox(.17, .13, .17, m); b.position.set(x, y, z); b.rotation.y = a; o.add(b); }); for (let i = 0; i < 16; i++) add(o, S1, p, RV(-.17, .17), RV(.13, .26), RV(-.08, .12), .012, .01, .012); }, .2],
  ['무지개 떡', '알록달록 무지개 떡! 무슨 색부터 먹을까요?', '알록달록 무지개', o => { [[0xff9ec4, -.1, .05], [0x9ee6a8, .08, .08], [0xffe27a, .02, -.1], [0x9ad4ff, .16, -.05], [0xcdb0ff, -.13, -.08], [0xffb48a, 0, .02, .1]].forEach(([c, x, z, y], i) => { const b = roundBox(.105, .1, .105, std(c, { roughness: .75, emissiveIntensity: .2 })); b.position.set(x, y || 0, z); b.rotation.y = i; o.add(b); }); }, .19],
  ['젤리곰', '말랑 젤리곰이 만세를 불러요!', '말랑말랑 젤리곰', o => { const q = new THREE.Group(); o.add(q); const m = std(any([0xff5a7a, 0xffb02e, 0x5ad06a, 0x5aa8ff]), { roughness: .18, transparent: true, opacity: .9, emissiveIntensity: .35 }); add(q, S1, m, 0, .13, 0, .1, .12, .08); add(q, S1, m, 0, .29, 0, .085, .08, .075); [-1, 1].forEach(s => { add(q, S1, m, s * .065, .36, 0, .032, .034, .025); add(q, S1, m, s * .1, .2, .03, .035, .065, .035).rotation.z = s * -.9; add(q, S1, m, s * .06, .04, .05, .045, .045, .06); add(q, S1, black, s * .032, .3, .071, .011, .013, .008); }); add(q, S1, m, 0, .27, .075, .03, .024, .02); }, .14],
  ['눈사람 떡', '꼬마 눈사람이 빙수 언덕에 놀러 왔어요', '꼬마 눈사람', o => { add(o, S1, white, 0, .11, 0, .14, .125, .14); add(o, S1, white, 0, .29, 0, .1, .095, .1); [-1, 1].forEach(s => { add(o, S1, black, s * .035, .31, .09, .012, .015, .008); add(o, S1, std(0xff9ab0), s * .06, .28, .083, .017, .011, .008); }); const n = add(o, new THREE.ConeGeometry(.016, .06, 8), std(0xff8a2a), 0, .288, .12); n.rotation.x = Math.PI / 2; const sc = add(o, new THREE.TorusGeometry(.085, .025, 8, 18), std(0xe03048), 0, .215, 0); sc.rotation.x = Math.PI / 2; add(o, new THREE.ConeGeometry(.075, .13, 14), std(0xe03048), 0, .425, 0); add(o, S1, white, 0, .5, 0, .028, .028, .028); }, .16],
  ['마시멜로', '폭신폭신 마시멜로 구름이에요', '폭신폭신 마시멜로', o => { [[0xffffff, -.09, .05, 0], [0xffc4dc, .09, .04, .5], [0xffffff, 0, -.09, 1], [0xc4e4ff, .01, .02, .2, .12]].forEach(([c, x, z, a, y]) => { const m = add(o, CY, std(c, { roughness: .95, emissiveIntensity: .22 }), x, .065 + (y || 0), z, .072, .12, .072); m.rotation.set(a * .4, 0, a * .3); }); }, .17],
  ['별사탕', '별사탕이 반짝! 밤하늘이 내려왔어요', '반짝반짝 별사탕', o => { const mk = g('makeStarCandy'), cs = g('STAR_COLS') || [0xffc2dc]; for (let i = 0; i < 6; i++) { const s = mk ? mk(cs[i % cs.length], .05) : new THREE.Mesh(S1, std(cs[i])); s.position.set(Math.cos(i * 1.05) * (i ? .12 : 0), .06 + (i === 0 ? .06 : 0), Math.sin(i * 1.05) * (i ? .12 : 0)); o.add(s); } }, .17],
  ['하트 초코', '사랑하는 마음 한 조각, 콩닥콩닥', '두근두근 하트', o => { const a = add(o, heartGeo(.15, .05), std(0xff6a92, { roughness: .35 }), 0, .16, 0); a.rotation.x = -.25; const b = add(o, heartGeo(.09, .04), std(0x6a3420, { roughness: .3 }), .13, .1, .08); b.rotation.set(-.3, .3, -.3); }, .17],
  ['딸기 아이스', '차가운 데 차가운 거 더! 딸기 아이스크림', '차가운 구름', o => { const m = std(0xffa8c4, { roughness: .8 }); add(o, S1, m, 0, .17, 0, .22, .2, .22); for (let i = 0; i < 11; i++) { const a = i / 11 * 6.283; add(o, S1, m, Math.cos(a) * .19, .06, Math.sin(a) * .19, .065, .045, .065); } [0x7ad0ff, 0xffe27a, 0x8ae6a0, 0xffffff, 0xff5a7a, 0xc8a0ff].forEach((c, i) => { const k = add(o, CY, std(c), Math.cos(i * 2.4) * .11, .335 - (i % 3) * .015, Math.sin(i * 2.4) * .11, .012, .06, .012); k.rotation.set(i, i * 2, 1.2); }); }, .24],
  ['막대사탕', '빙글빙글 막대사탕 깃발을 꽂았어요', '빙글빙글 사탕', o => { const t = new THREE.MeshStandardMaterial({ map: lolT, roughness: .3, emissive: 0xffffff, emissiveMap: lolT, emissiveIntensity: .2 }); add(o, CY, white, 0, .18, 0, .015, .4, .015); const d = add(o, CY, [std(0xff7aa8), t, t], 0, .47, 0, .15, .05, .15); d.rotation.x = Math.PI / 2; }, .12],
  ['고래 과자', '바다에서 고래가 놀러 왔어요, 푸우~', '바다 친구 고래', o => { const m = std(0x5aa6e8, { roughness: .6 }); add(o, S1, m, 0, .13, 0, .19, .13, .13); add(o, S1, white, .03, .09, 0, .165, .09, .115); const t1 = add(o, S1, m, -.21, .2, .05, .075, .025, .05), t2 = add(o, S1, m, -.21, .2, -.05, .075, .025, .05); t1.rotation.y = .5; t2.rotation.y = -.5; add(o, S1, m, -.17, .16, 0, .06, .05, .04); [-1, 1].forEach(s => { add(o, S1, black, .12, .15, s * .098, .014, .017, .01); add(o, S1, std(0xff9ab0), .085, .115, s * .112, .02, .012, .008); }); [[0, .29], [-.035, .33], [.035, .33]].forEach(([x, y]) => add(o, S1, std(0xbfe8ff, { emissiveIntensity: .4 }), .02 + x, y, 0, .019, .026, .019)); }, .2],
];
const DRZ = [['연유', '연유가 주르륵~ 달콤함이 두 배!', 0xfff3d6], ['딸기 시럽', '분홍 시럽으로 그림을 그려요', 0xf03a68], ['초코 시럽', '초코 시럽 주르륵~ 못 참지!', 0x5a2a18]];
const KIND = TOPS.concat(DRZ), NT = TOPS.length;
const protos = [];
function topMesh(i) { if (!protos[i] || i === 8) { const o = new THREE.Group(); TOPS[i][3](o); if (i === 8) return o; protos[i] = o; } return protos[i].clone(true); }

/* ---------- 그릇 · 눈 · 팥 ---------- */
const bowlGeo = new THREE.LatheGeometry([[.0, 0], [.46, 0], [.48, .05], [.3, .1], [.34, .15], [.66, .27], [.9, .46], [1.0, .68], [1.03, .72], [1.0, .74], [.95, .68], [.84, .46], [.6, .3], [0, .2]].map(p => new THREE.Vector2(...p)), 48);
const bowlT = canvasTex(1024, 128, c => { const l = c.createLinearGradient(0, 128, 0, 0); l.addColorStop(0, '#5fa8e0'); l.addColorStop(1, '#a8dcff'); c.fillStyle = l; c.fillRect(0, 0, 1024, 128); });
const bowlM = new THREE.MeshStandardMaterial({ map: bowlT, roughness: .22, emissive: 0x3a78b0, emissiveIntensity: .25, side: THREE.DoubleSide });
const flakeT = canvasTex(64, 64, c => { c.strokeStyle = '#fff'; c.lineWidth = 5; c.lineCap = 'round'; c.translate(32, 32); for (let i = 0; i < 6; i++) { c.rotate(Math.PI / 3); c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -27); c.moveTo(0, -16); c.lineTo(-8, -24); c.moveTo(0, -16); c.lineTo(8, -24); c.stroke(); } });
const flakeM = new THREE.MeshBasicMaterial({ map: flakeT, transparent: true, depthWrite: false, side: THREE.DoubleSide }), rimM = std(0xffe6a8, { roughness: .3 });
const snowM = new THREE.MeshStandardMaterial({ color: 0xdfe9f7, roughness: .95, emissive: 0x9ab4dc, emissiveIntensity: .16 }), shaveM = new THREE.MeshStandardMaterial({ color: 0xf0f6ff, roughness: .85, emissive: 0xa8c4ec, emissiveIntensity: .2, side: THREE.DoubleSide });
const beanM = new THREE.MeshStandardMaterial({ color: 0x6a1d22, roughness: .28, emissive: 0x3a0c10, emissiveIntensity: .35 }), pasteM = new THREE.MeshStandardMaterial({ color: 0x4a1418, roughness: .4, emissive: 0x2a080a, emissiveIntensity: .3 });
const shaveGeo = new THREE.PlaneGeometry(.12, .05, 3, 1); { const p = shaveGeo.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.cos(p.getX(i) * 26) * .022); shaveGeo.computeVertexNormals(); }
const beanGeo = new THREE.SphereGeometry(1, 8, 6), RN = 20, SN = 44, FL = 300, BN = 30;
const drzM = DRZ.map(d => new THREE.MeshStandardMaterial({ color: d[2], roughness: .2, emissive: d[2], emissiveIntensity: .15 }));
const _o = new THREE.Object3D(), _n = V3(), _up = V3(0, 1, 0), _q = new THREE.Quaternion(), ZERO = new THREE.Matrix4().makeScale(0, 0, 0);
function makeBowl(r) {
  const B = { r: r || newRecipe(), g: new THREE.Group(), tops: [], drz: {}, vis: 0, dead: 0 }; B.vis = B.r.snow / SCOOPS;
  add(B.g, bowlGeo, bowlM); const rim = add(B.g, new THREE.TorusGeometry(1.015, .022, 6, 48), rimM, 0, .725, 0); rim.rotation.x = Math.PI / 2;
  for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283, f = add(B.g, B.fg || (B.fg = new THREE.PlaneGeometry(.2, .2)), flakeM, Math.sin(a) * .845, .39, Math.cos(a) * .845); f.rotation.order = 'YXZ'; f.rotation.set(.86, a, i); }
  const pos = new Float32Array((RN * SN + 1) * 3), idx = []; for (let j = 0; j < SN; j++) { idx.push(0, 1 + j, 1 + (j + 1) % SN); for (let i = 0; i < RN - 1; i++) { const a = 1 + i * SN + j, b = 1 + i * SN + (j + 1) % SN, c = a + SN, d = b + SN; idx.push(a, c, b, b, c, d); } }
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); sg.setIndex(idx); B.snow = add(B.g, sg, snowM); B.snow.frustumCulled = false;
  B.fl = new THREE.InstancedMesh(shaveGeo, shaveM, FL); B.fl.frustumCulled = false; B.g.add(B.fl);
  B.bn = new THREE.InstancedMesh(beanGeo, beanM, BN * BEANS); B.bn.frustumCulled = false; B.g.add(B.bn); B.paste = Array.from({ length: BEANS }, () => { const p = add(B.g, beanGeo, pasteM); p.visible = false; return p; });
  B.r.tops.forEach(t => addTop(B, t)); shape(B); return B;
}
function norm(B, x, z) { const e = .07; return _n.set(snowY(B, x - e, z) - snowY(B, x + e, z), 2 * e, snowY(B, x, z - e) - snowY(B, x, z + e)).normalize(); }
function shape(B) {   // 눈 높이가 바뀔 때마다 눈·눈가루·팥·토핑·시럽을 다시 앉혀요
  const p = B.snow.geometry.attributes.position, has = B.vis > .01 && B.r.bites < BITES; B.snow.visible = B.fl.visible = has;
  p.setXYZ(0, 0, snowY(B, 0, 0), 0); for (let i = 0; i < RN; i++) for (let j = 0; j < SN; j++) { const rr = (i + 1) / RN * .945, a = j / SN * 6.283, x = Math.sin(a) * rr, z = Math.cos(a) * rr; p.setXYZ(1 + i * SN + j, x, snowY(B, x, z) + (hash(i, j) - .5) * .055 * (i < RN - 1 ? 1 : 0), z); }
  p.needsUpdate = true; B.snow.geometry.computeVertexNormals();
  for (let i = 0; i < FL; i++) { const rr = Math.sqrt(hash(i, 1)) * .9, a = hash(i, 2) * 6.283, x = Math.sin(a) * rr, z = Math.cos(a) * rr; _o.position.set(x, snowY(B, x, z) + .012, z); _o.rotation.set(-Math.PI / 2 + (hash(i, 3) - .5) * 1.3, (hash(i, 4) - .5) * 1.3, hash(i, 5) * 6.283); _o.scale.setScalar(.6 + hash(i, 6) * .8); _o.updateMatrix(); B.fl.setMatrixAt(i, _o.matrix); }
  B.fl.instanceMatrix.needsUpdate = true;
  for (let k = 0; k < BEANS; k++) { const b = B.r.beans[k], pm = B.paste[k], fade = b ? clamp(1 - DENT.slice(0, B.r.bites).filter(q => Math.hypot(q[0] - b[0], q[1] - b[1]) < .5).length * .34, 0, 1) : 0; pm.visible = fade > .05 && has; if (pm.visible) { pm.position.set(b[0], snowY(B, b[0], b[1]) - .01, b[1]); pm.quaternion.setFromUnitVectors(_up, norm(B, b[0], b[1])); pm.scale.set(.31 * fade, .1, .31 * fade); }
    for (let i = 0; i < BN; i++) { const id = k * BN + i, on = b && has && hash(i, 9) < fade; if (!on) { B.bn.setMatrixAt(id, ZERO); continue; } const d = Math.sqrt(hash(i, 7 + k)), a = i * 2.4 + k, x = b[0] + Math.cos(a) * d * .34, z = b[1] + Math.sin(a) * d * .34; _o.position.set(x, snowY(B, x, z) + .04 + .075 * (1 - d * d), z); _o.rotation.set(hash(i, 3) * 3, a, hash(i, 4) * 3); _o.scale.set(.062, .043, .045); _o.updateMatrix(); B.bn.setMatrixAt(id, _o.matrix); } }
  B.bn.instanceMatrix.needsUpdate = true;
  B.tops.forEach(t => seat(B, t));
  Object.keys(B.drz).forEach(k => { B.g.remove(B.drz[k]); B.drz[k].geometry.dispose(); delete B.drz[k]; });
  if (has && B.r.bites < BITES * .6) B.r.drz.forEach((d, n) => { const pts = [], ph = n * 1.1; for (let i = 0; i <= 90; i++) { const u = i / 90, w = -.68 + u * 1.36, v = Math.sin(u * Math.PI * 9 + ph) * Math.sqrt(Math.max(0, .5 - w * w)) * .98, c = Math.cos(ph), s = Math.sin(ph), x = w * c - v * s, z = w * s + v * c; if (B.r.bites && DENT.slice(0, B.r.bites).some(q => Math.hypot(q[0] - x, q[1] - z) < .2)) { if (pts.length > 3) break; pts.length = 0; continue; } let y = snowY(B, x, z) + .03; B.r.beans.forEach(b => { const e = Math.hypot(b[0] - x, b[1] - z) / .36; if (e < 1) y = Math.max(y, snowY(B, x, z) + .03 + .15 * (1 - e * e)); }); pts.push(V3(x, y, z)); } if (pts.length > 3) { B.drz[d] = add(B.g, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), pts.length * 2, .027, 6), drzM[d]); } });
}
function addTop(B, t, fall) { const o = topMesh(t[0]), T = { t, o, y: fall ? .9 : 0, v: 0 }; B.g.add(o); B.tops.push(T); seat(B, T); return T; }
function seat(B, T) {   // 겹치면 위로 조금씩 쌓여요
  const [k, x, z] = T.t, i = B.tops.indexOf(T); let y = snowY(B, x, z) - .025, on = 0; B.r.beans.forEach(b => { if (Math.hypot(b[0] - x, b[1] - z) < .32) on = Math.max(on, .07); });
  B.tops.forEach((q, j) => { if (j < i) { const d = Math.hypot(q.t[1] - x, q.t[2] - z), m = (TOPS[q.t[0]][4] + TOPS[k][4]) * .72; if (d < m) on += .13 * (1 - d / m); } });
  T.o.position.set(x, y + on + T.y, z); _q.setFromUnitVectors(_up, norm(B, x, z).lerp(_up, k === 9 || k === 14 || k === 8 ? .85 : .45).normalize()); T.o.quaternion.setFromAxisAngle(_up, k === 1 || k === 6 ? x * 9 + z * 7 : (x * 5 + z * 3) * .22).premultiply(_q);
}
function disposeBowl(B) { if (B.g.parent) B.g.parent.remove(B.g); B.snow.geometry.dispose(); B.fl.dispose(); B.bn.dispose(); B.fg.dispose(); Object.values(B.drz).forEach(m => m.geometry.dispose()); }

/* ---------- 친구에게 보내는 짧은 모양 ---------- */
const D36 = '0123456789abcdefghijklmnopqrstuvwxyz', c36 = v => D36[clamp(Math.round((v + 1) * 17.5), 0, 35)], u36 = c => D36.indexOf(c) / 17.5 - 1;
const encode = r => `${r.bites}${r.snow}` + r.beans.map(b => 'B' + c36(b[0]) + c36(b[1])).join('') + r.tops.map(t => String.fromCharCode(97 + t[0]) + c36(t[1]) + c36(t[2])).join('') + r.drz.map(d => 'D' + d + '0').join('');
function decode(s) { if (typeof s !== 'string' || !/^\d[0-5](?:[a-zBD][0-9a-z]{2}){0,26}$/.test(s)) return null; const r = newRecipe(); r.bites = Math.min(BITES, +s[0]); r.snow = +s[1];
  for (let i = 2; i < s.length; i += 3) { const k = s[i], x = u36(s[i + 1]), z = u36(s[i + 2]); if (k === 'B') { if (r.beans.length < BEANS) r.beans.push([x, z]); } else if (k === 'D') { const d = +s[i + 1]; if (d >= 0 && d < DRZ.length && !r.drz.includes(d)) r.drz.push(d); } else { const t = k.charCodeAt(0) - 97; if (t < NT && r.tops.length < MAXT) r.tops.push([t, x, z]); } } return r; }

/* ===================================================================== */
/*  카페 짓기: C.x, C.z 가운데 · x+ 가 바다 쪽 · z- 가 부두 쪽                 */
/* ===================================================================== */
const TOP = VY + .6, root = new THREE.Group(); root.position.set(C.x, TOP, C.z); scene.add(root);
const W = (x, z, y = 0) => V3(C.x + x, TOP + y, C.z + z), HX = C.hx, HZ = C.hz;
const DECK = { kind: 'obox', zone: 'sea', bingsu: true, c: W(0, 0), t: V3(1, 0, 0), hl: HX, hw: HZ }, STEP = { kind: 'obox', zone: 'sea', bingsu: true, c: W(-HX - .6, 0, -.3), t: V3(1, 0, 0), hl: .7, hw: HZ };
surfaces.push(DECK, STEP);
const plankT = canvasTex(256, 256, c => { for (let i = 0; i < 6; i++) { const y = i * 256 / 6; c.fillStyle = ['#d8b48c', '#cfa97f', '#dfbd96', '#d2ac84', '#dbb68e', '#caa379'][i]; c.fillRect(0, y, 256, 43); c.fillStyle = 'rgba(90,55,30,.5)'; c.fillRect(0, y + 41, 256, 2); c.strokeStyle = 'rgba(120,80,45,.22)'; for (let k = 0; k < 3; k++) { c.beginPath(); c.moveTo(0, y + 9 + k * 11); c.bezierCurveTo(80, y + 5 + k * 11, 170, y + 14 + k * 11, 256, y + 9 + k * 11); c.stroke(); } } });
plankT.wrapS = plankT.wrapT = THREE.RepeatWrapping; plankT.repeat.set(5, 6);
const deckM = new THREE.MeshStandardMaterial({ map: plankT, roughness: .85, emissive: 0x5a3a20, emissiveIntensity: .25 }), woodL = std(0xe2bd92, { roughness: .75 }), woodW = std(0xfff4ea, { roughness: .75 }), pink = std(0xffb7cb), mint = std(0xa9e2d6), sky = std(0x9ed4f5), postM = std(0x9a6e48, { roughness: .9, emissiveIntensity: .1 });
add(root, BX, deckM, 0, -.08, 0, HX * 2, .16, HZ * 2); add(root, BX, deckM, -HX - .6, -.38, 0, 1.4, .14, HZ * 2);
add(root, BX, woodW, 0, -.2, -HZ, HX * 2, .24, .1); add(root, BX, woodW, 0, -.2, HZ, HX * 2, .24, .1); add(root, BX, woodW, HX, -.2, 0, .1, .24, HZ * 2);
for (let x = -HX + .5; x <= HX; x += 3.4) [-HZ + .3, 0, HZ - .3].forEach(z => { const gy = groundMeshY(C.x + x, C.z + z) - TOP - .6, h = -.1 - gy; if (h > .3) add(root, CY, postM, x, gy + h / 2, z, .14, h, .14); });
// 난간: 하얀 기둥 + 밧줄 + 눈 모자 · 데크 옆으로 떨어지거나 밑으로 들어가지 않게
const snowCap = new THREE.MeshStandardMaterial({ color: 0xeaf2ff, roughness: .95, emissive: 0x9ab4dc, emissiveIntensity: .18 }), ropeM = std(0xf2dcb4), lamps = [];
function rail(x0, z0, x1, z1) { const L = Math.hypot(x1 - x0, z1 - z0), n = Math.round(L / 2), pt = i => [lerp(x0, x1, i / n), lerp(z0, z1, i / n)];
  for (let i = 0; i <= n; i++) { const [x, z] = pt(i); add(root, CY, woodW, x, .4, z, .07, .84, .07); add(root, S1, snowCap, x, .84, z, .12, .07, .12); if (i < n) { const [a, b] = pt(i + 1), c = new THREE.QuadraticBezierCurve3(V3(x, .7, z), V3((x + a) / 2, .5, (z + b) / 2), V3(a, .7, b)); add(root, new THREE.TubeGeometry(c, 8, .022, 5), ropeM); for (let k = 1; k < 5; k++) lamps.push(c.getPoint(k / 5).add(W(0, 0))); } }
  for (let k = 0; k <= L / .7; k++) { const u = k / (L / .7); PROP_BLK.push({ x: C.x + lerp(x0, x1, Math.min(1, u)), z: C.z + lerp(z0, z1, Math.min(1, u)), r: .5, y: VY - 1.4 }); } }
rail(-HX + .1, -HZ + .1, HX - .1, -HZ + .1); rail(-HX + .1, HZ - .1, HX - .1, HZ - .1); rail(HX - .1, -HZ + .1, HX - .1, HZ - .1);

// 가게: 하얀 판자 벽 + 분홍 지붕 + 지붕 위 커다란 팥빙수 (앞 = -z, 부두 쪽)
const HUT = { x: -3.4, z: 5, w: 3, d: 1.5, h: 2.9 };
{ const h = new THREE.Group(); h.position.set(HUT.x, 0, HUT.z); h.rotation.y = Math.PI; root.add(h); const w = HUT.w, d = HUT.d, H = HUT.h;   // 안에서는 +z 가 앞
  const wt = canvasTex(256, 256, c => { c.fillStyle = '#fff8f0'; c.fillRect(0, 0, 256, 256); for (let x = 0; x < 256; x += 32) { c.fillStyle = 'rgba(190,150,130,.35)'; c.fillRect(x, 0, 2, 256); c.fillStyle = 'rgba(255,255,255,.7)'; c.fillRect(x + 2, 0, 3, 256); } }), wallM = new THREE.MeshStandardMaterial({ map: wt, roughness: .8, emissive: 0x806050, emissiveIntensity: .2 });
  add(h, BX, wallM, 0, H / 2, -d, w * 2, H, .16); [-1, 1].forEach(s => add(h, BX, wallM, s * w, H / 2, 0, .16, H, d * 2)); add(h, BX, wallM, 0, .5, d, w * 2, 1, .16); add(h, BX, wallM, 0, H - .22, d, w * 2, .44, .16); [-1, 1].forEach(s => add(h, BX, wallM, s * (w - .3), H / 2, d, .6, H, .16));
  add(h, BX, new THREE.MeshBasicMaterial({ color: 0xffd9a8 }), 0, H / 2, -d + .1, w * 2 - .2, H, .02);
  add(h, BX, woodL, 0, 1.04, d + .12, w * 2 - .9, .1, .7);
  // 선반: 알록달록 토핑 병
  const jar = new THREE.MeshStandardMaterial({ color: 0xeaf8ff, transparent: true, opacity: .4, roughness: .08 }); [1.35, 2.0].forEach((y, r) => { add(h, BX, woodL, 0, y, -d + .32, w * 2 - .6, .07, .4); for (let i = 0; i < 9; i++) { const x = -2.3 + i * .575, c = [0xe8203a, 0xff9a1e, 0x8fd23c, 0x3b4fa8, 0xffb81f, 0xff9ec4, 0x9ad4ff, 0xcdb0ff, 0x6a1d22][(i + r * 4) % 9]; add(h, CY, std(c), x, y + .16, -d + .32, .14, .22, .14); add(h, CY, jar, x, y + .19, -d + .32, .165, .32, .165); add(h, CY, r ? pink : mint, x, y + .37, -d + .32, .15, .05, .15); } });
  // 차양 (분홍·하양 물결)
  const st = canvasTex(256, 64, c => { for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? '#fffaf4' : '#ff9ab8'; c.fillRect(i * 32, 0, 32, 64); } }), aw = add(h, new THREE.PlaneGeometry(w * 2 - .2, 1.15), new THREE.MeshStandardMaterial({ map: st, side: THREE.DoubleSide, roughness: .85, emissive: 0x603040, emissiveIntensity: .3 }), 0, H - .12, d + .56); aw.rotation.x = -1.1;
  const scal = new THREE.CircleGeometry((w * 2 - .2) / 16 * 1.04, 12, Math.PI, Math.PI); for (let i = 0; i < 8; i++) add(h, scal, i % 2 ? std(0xfffaf4, { side: THREE.DoubleSide }) : std(0xff9ab8, { side: THREE.DoubleSide }), -(w - .1) + (i + .5) * (w * 2 - .2) / 8, H - .37, d + 1.07, 2, 1, 1);
  // 지붕 + 눈
  add(h, BX, pink, 0, H + .08, .05, w * 2 + .7, .2, d * 2 + .7); add(h, BX, snowCap, 0, H + .22, .05, w * 2 + .6, .14, d * 2 + .6); for (let i = 0; i < 12; i++) add(h, S1, snowCap, -w - .1 + i * (w * 2 + .2) / 11, H + .17, d + .36, .34, .17 + (i % 3) * .05, .16);
  // 간판
  const sg = texR(1024, 256, c => { const rr = (x, y, a, b, r) => { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + a, y, x + a, y + b, r); c.arcTo(x + a, y + b, x, y + b, r); c.arcTo(x, y + b, x, y, r); c.arcTo(x, y, x + a, y, r); c.closePath(); }; rr(10, 10, 1004, 236, 90); c.fillStyle = '#7a3b2a'; c.fill(); rr(26, 26, 972, 204, 78); c.fillStyle = '#fff6ea'; c.fill(); c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '700 150px "Gaegu","Jua",sans-serif'; c.lineWidth = 10; c.strokeStyle = '#ff9ab8'; c.strokeText('눈꽃 팥빙수', 512, 138); c.fillStyle = '#7a2a34'; c.fillText('눈꽃 팥빙수', 512, 138); });
  const sm = new THREE.MeshStandardMaterial({ map: sg, transparent: true, roughness: .7, emissive: 0xffffff, emissiveMap: sg, emissiveIntensity: .3, alphaTest: .3 }); add(h, new THREE.PlaneGeometry(3.9, .98), sm, 0, H + .78, d + .42); [-1.3, 1.3].forEach(x => add(h, CY, postM, x, H + .3, d + .38, .04, .5, .04));
  // 지붕 위 커다란 빙수
  const big = makeBowl(decode('05Bi9Bbn' + 'a' + 'ln' + 'a' + '9p' + 'c' + 's' + 'j' + 'h' + 'pp' + 'j' + 'ih' + 'f' + 'hi' + 'l' + 'fs' + 'm' + 'oq' + 'e' + '8h' + 'D00') || newRecipe()); big.g.scale.setScalar(1.35); big.g.position.set(0, H + .28, -.35); h.add(big.g);
  for (let i = -3; i <= 3; i++) [-1, 0, 1].forEach(k => PROP_BLK.push({ x: C.x + HUT.x + i * .95, z: C.z + HUT.z + k * 1.15, r: .85, y: TOP })); }

// 만들기 탁자: 가운데 빈 그릇 · 왼쪽 눈통 · 오른쪽 팥 냄비
const TB = { x: -3.4, z: -1.6, y: .84, s: .36 }, SEATX = 5.6, BARX = 6.75;
const stripe = canvasTex(256, 256, c => { c.fillStyle = '#fffaf2'; c.fillRect(0, 0, 256, 256); c.fillStyle = 'rgba(255,154,184,.55)'; for (let i = 0; i < 8; i++) { c.fillRect(i * 32, 0, 16, 256); c.fillRect(0, i * 32, 256, 16); } }), clothM = new THREE.MeshStandardMaterial({ map: stripe, roughness: .9, emissive: 0x604048, emissiveIntensity: .2 });
add(root, BX, clothM, TB.x, TB.y - .04, TB.z, 1.15, .08, 2.7); [[-.45, -1.2], [.45, -1.2], [-.45, 1.2], [.45, 1.2]].forEach(([x, z]) => add(root, CY, woodW, TB.x + x, TB.y / 2 - .04, TB.z + z, .05, TB.y - .08, .05));
for (let i = -2; i <= 2; i++) PROP_BLK.push({ x: C.x + TB.x, z: C.z + TB.z + i * .55, r: .72, y: TOP });
const tub = new THREE.Group(); tub.position.set(TB.x + .05, TB.y, TB.z - .82); root.add(tub);
add(tub, new THREE.CylinderGeometry(.31, .25, .28, 24, 1, true), std(0x8cc8f0, { side: THREE.DoubleSide }), 0, .14, 0); add(tub, new THREE.TorusGeometry(.31, .02, 6, 28), woodW, 0, .28, 0).rotation.x = Math.PI / 2; add(tub, S1, snowCap, 0, .26, 0, .29, .17, .29); [[.12, .38, .08], [-.12, .37, .02], [.02, .41, -.09]].forEach(([x, y, z]) => add(tub, S1, snowCap, x, y, z, .1, .08, .1));
const pot = new THREE.Group(); pot.position.set(TB.x + .05, TB.y, TB.z + .82); root.add(pot);
add(pot, new THREE.CylinderGeometry(.29, .26, .24, 24, 1, true), std(0xf0a640, { side: THREE.DoubleSide, roughness: .35 }), 0, .12, 0); add(pot, CY, pasteM, 0, .19, 0, .275, .04, .275); { const im = new THREE.InstancedMesh(beanGeo, beanM, 90); for (let i = 0; i < 90; i++) { const d = Math.sqrt(hash(i, 1)) * .26, a = i * 2.4; _o.position.set(Math.cos(a) * d, .215 + .03 * (1 - d * 3), Math.sin(a) * d); _o.rotation.set(i, i * 2, 0); _o.scale.set(.026, .018, .019); _o.updateMatrix(); im.setMatrixAt(i, _o.matrix); } pot.add(im); }
[-1, 1].forEach(s => add(pot, new THREE.TorusGeometry(.06, .016, 6, 14), rimM, 0, .17, s * .31).rotation.x = Math.PI / 2);
const bowlAt = V3(TB.x, TB.y, TB.z), wait = makeBowl(); wait.g.scale.setScalar(TB.s); wait.g.position.copy(bowlAt); wait.g.rotation.y = -Math.PI / 2; root.add(wait.g);   // 앞(+z)이 만드는 사람(-x)
// 주걱: 눈·팥을 떠서 그릇에 담아요
const scoop = new THREE.Group(); { const hd = add(scoop, new THREE.SphereGeometry(.13, 18, 10, 0, 6.3, Math.PI / 2, Math.PI / 2), std(0xe2bd92, { side: THREE.DoubleSide }), 0, 0, 0); hd.scale.y = .8; const st = add(scoop, CY, woodL, -.26, .08, 0, .022, .34, .022); st.rotation.z = 1.2; scoop.userData.s = add(scoop, S1, snowCap, 0, .015, 0, .12, .09, .12); scoop.userData.b = add(scoop, S1, pasteM, 0, .01, 0, .115, .06, .115); for (let i = 0; i < 12; i++) { const b = add(scoop.userData.b, beanGeo, beanM, Math.cos(i * 2.4) * .7 * Math.sqrt(i / 12), .85, Math.sin(i * 2.4) * .7 * Math.sqrt(i / 12), .2, .27, .16); b.rotation.y = i; } } scoop.visible = false; root.add(scoop);

// 바다 자리: 긴 탁자 + 동그란 의자 6개 + 파라솔 2개
add(root, BX, woodL, BARX, .8, 0, .95, .09, 11.4); [-5.2, -1.75, 1.75, 5.2].forEach(z => add(root, BX, woodW, BARX + .1, .38, z, .6, .76, .1));
for (let z = -5.5; z <= 5.5; z += .75) PROP_BLK.push({ x: C.x + BARX, z: C.z + z, r: .55, y: TOP });
const SEATS = [-4.6, -2.8, -.95, .95, 2.8, 4.6].map((z, i) => { const ch = new THREE.Group(); ch.position.set(SEATX, 0, z); root.add(ch); add(ch, CY, woodW, 0, .4, 0, .31, .07, .31); add(ch, CY, [pink, mint, sky][i % 3], 0, .47, 0, .3, .08, .3); [[1, 1], [-1, 1], [1, -1], [-1, -1]].forEach(([a, b]) => add(ch, CY, woodW, a * .19, .2, b * .19, .03, .4, .03));
  const pos = W(SEATX, z); PROP_BLK.push({ x: pos.x, z: pos.z, r: .32, y: TOP }); return { pos, ry: Math.PI / 2, kind: 'sit', bs: i, cafeSlot: 9 + i, npc: null, out: W(SEATX - 1.15, z), bowl: V3(BARX - .2, .845, z), B: null }; });
[[-3.7, 0xff8fb0], [3.7, 0x6fd0bd]].forEach(([z, col]) => { const u = new THREE.Group(); u.position.set(BARX + .25, 0, z); root.add(u); add(u, CY, woodW, 0, 1.4, 0, .045, 2.8, .045); const pc = canvasTex(256, 32, c => { for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? '#fffaf4' : '#' + col.toString(16); c.fillRect(i * 32, 0, 32, 32); } }); add(u, new THREE.ConeGeometry(1.75, .62, 32, 1, true), new THREE.MeshStandardMaterial({ map: pc, side: THREE.DoubleSide, roughness: .85, emissive: 0x604850, emissiveIntensity: .25 }), 0, 2.75, 0); add(u, new THREE.ConeGeometry(1.12, .42, 32), snowCap, 0, 2.9, 0); add(u, S1, rimM, 0, 3.13, 0, .08, .08, .08); });
// 전구 줄 · 등불 기둥
{ const hang = (a, b, sag) => { const n = Math.round(a.distanceTo(b) / .55); for (let i = 0; i <= n; i++) { const u = i / n; lamps.push(a.clone().lerp(b, u).add(V3(0, -Math.sin(u * Math.PI) * sag, 0))); } }, pol = [[HX - .3, -HZ + .3], [HX - .3, HZ - .3], [-HX + .3, -HZ + .3]]; pol.forEach(([x, z]) => { add(root, CY, woodW, x, 1.8, z, .06, 3.6, .06); add(root, S1, M.lamp, x, 3.7, z, .17, .17, .17); });
  const hl = W(HUT.x - HUT.w, HUT.z - HUT.d - .4, HUT.h + .2), hr = W(HUT.x + HUT.w, HUT.z - HUT.d - .4, HUT.h + .2), p = pol.map(([x, z]) => W(x, z, 3.55)); hang(hl, p[2], .9); hang(hr, p[0], 1); hang(hr, p[1], .5); hang(p[2], p[0], 1); hang(p[0], p[1], .9); }
const bulbs = call('lightPoints', lamps, 'warmPink', .3); if (bulbs) scene.add(bulbs);
// 요정 · 먼저 와 있는 손님
const fairy = call('makeAvatar', 0xff9ab8), guest = call('makeAvatar', 0x7ac0f0, { seated: true }), tag = call('makeNameTag', '빙수 요정', '', 2.4);
fairy.position.copy(W(HUT.x, HUT.z - HUT.d + .62, .4)); fairy.rotation.y = Math.PI; scene.add(fairy); if (tag) { tag.position.set(0, 2.1, 0); fairy.add(tag); } add(root, BX, woodL, HUT.x, .2, HUT.z - HUT.d + .62, .9, .4, .7);
{ const s = SEATS[5]; guest.position.copy(s.pos).add(V3(.05, .42, 0)); guest.rotation.y = s.ry; scene.add(guest); s.npc = guest; putBowl(s, decode('25Bi9alaa9sakpcljijhhfh')); }
function putBowl(s, r) { if (s.B) disposeBowl(s.B); s.B = null; if (!r) return null; const B = s.B = makeBowl(r); B.g.scale.setScalar(.33); B.g.position.copy(s.bowl); B.g.rotation.y = -Math.PI / 2; root.add(B.g); return B; }

/* ---------- 하얀 눈가루 (만들 때) ---------- */
const PW_N = 160, pw = { p: new Float32Array(PW_N * 3).fill(-999), v: new Float32Array(PW_N * 3), l: new Float32Array(PW_N), i: 0 }, pwG = new THREE.BufferGeometry(); pwG.setAttribute('position', new THREE.BufferAttribute(pw.p, 3));
const pwM = new THREE.Points(pwG, new THREE.PointsMaterial({ size: .05, map: glowTex, color: 0xf4f9ff, transparent: true, opacity: .95, depthWrite: false })); pwM.frustumCulled = false; pwM.visible = false; root.add(pwM);
function powder(p, n, sp, up) { pwM.visible = true; for (let k = 0; k < n; k++) { const i = pw.i = (pw.i + 1) % PW_N; pw.p[i * 3] = p.x + RV(-.1, .1); pw.p[i * 3 + 1] = p.y + RV(-.05, .05); pw.p[i * 3 + 2] = p.z + RV(-.1, .1); pw.v[i * 3] = RV(-sp, sp); pw.v[i * 3 + 1] = RV(up * .3, up); pw.v[i * 3 + 2] = RV(-sp, sp); pw.l[i] = RV(.5, 1); } }

/* ---------- 소리 ---------- */
const ring = (i, v = .1, d = .5) => { const AC = g('AC'); if (g('soundOn') && AC) call('bell', g('NOTES')[i % 8], AC.currentTime, v, d); };
const crunch = (v, r) => { const K = window.__snowSteps; if (K) K.crunch(v, r); };
function pop(f0 = 420, vol = .16) { const AC = g('AC'); if (!g('soundOn') || !AC) return; const t = AC.currentTime, o = AC.createOscillator(), a = AC.createGain(); o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f0 * .45, t + .09); a.gain.setValueAtTime(vol, t); a.gain.exponentialRampToValueAtTime(.001, t + .12); o.connect(a).connect(g('master')); o.start(t); o.stop(t + .13); }

/* ===================================================================== */
/*  만들기 화면                                                             */
/* ===================================================================== */
const css = document.createElement('style'); css.textContent = `
#bsDlg{position:fixed;inset:0;z-index:12;touch-action:none;user-select:none;-webkit-user-select:none;font-family:'Gaegu',var(--display);color:#5a2418}
#bsDlg[hidden],#bsEat[hidden],#bsDlg [hidden]{display:none!important}
#bsDlg .hd{position:absolute;left:50%;top:calc(env(safe-area-inset-top,0px) + 10px);transform:translateX(-50%);width:max-content;max-width:calc(100% - 20px);box-sizing:border-box;padding:7px 14px 8px;background:rgba(255,253,246,.92);border:3px solid #2b1416;text-align:center;pointer-events:none;word-break:keep-all}
#bsDlg .st{display:flex;gap:6px;justify-content:center;font-weight:700;font-size:16px;color:#b89a90}#bsDlg .st span{padding:0 7px 1px;white-space:nowrap}#bsDlg .st .on{background:#ff9ab8;color:#3a1016}#bsDlg .st .ok{color:#3f8a5a}
#bsDlg .tip{font-weight:700;font-size:20px;line-height:1.2;margin-top:3px}
#bsDlg .ft{position:absolute;left:0;right:0;bottom:calc(env(safe-area-inset-bottom,0px) + 14px);display:flex;flex-direction:column;align-items:center;gap:10px;pointer-events:none;padding:0 8px}#bsDlg .ft>*{pointer-events:auto}
#bsDlg .pal{display:grid;grid-template-columns:repeat(10,1fr);gap:5px;padding:7px;background:rgba(255,253,246,.92);border:3px solid #2b1416;width:min(660px,100%);box-sizing:border-box}
#bsDlg .pal button{min-width:0;padding:1px 0 3px;border:2px solid transparent;border-radius:10px;background:none;font:700 12.5px/1.05 'Gaegu',var(--display);color:#5a2418;cursor:pointer;white-space:nowrap;overflow:hidden;letter-spacing:-.04em}#bsDlg .pal img{display:block;width:100%;max-width:52px;aspect-ratio:1;margin:0 auto -1px;pointer-events:none}
#bsDlg .pal .lg{font-size:11.5px}#bsDlg .pal button[aria-pressed=true]{background:#ffd9e5;border-color:#ff7aa0}#bsDlg .pal button:active{transform:scale(.92)}
#bsDlg .row{display:flex;gap:12px;justify-content:center}#bsDlg .btn{font-size:17px;padding:10px 14px;white-space:nowrap}#bsDlg .big{font-size:20px;padding:12px 20px}
#bsEat{position:fixed;z-index:7;left:50%;transform:translateX(-50%);bottom:calc(env(safe-area-inset-bottom,0px) + 132px);white-space:nowrap;font-size:17px;padding:10px 16px}#bsEat s{text-decoration:none;letter-spacing:1px;margin-left:6px;color:#d8406a;font-size:.8em}
@media (max-width:700px) and (orientation:portrait),(max-width:520px){#bsDlg .pal{grid-template-columns:repeat(7,1fr);gap:1px 2px;padding:5px 4px;width:min(380px,100%)}#bsDlg .pal button{font-size:12px;border-radius:8px}#bsDlg .pal img{max-width:38px}#bsDlg .pal .lg{font-size:10.5px}#bsDlg .tip{font-size:17px}#bsDlg .st{font-size:14px;gap:2px}#bsDlg .btn{font-size:14px;padding:10px 10px}#bsDlg .big{font-size:16px;padding:11px 15px}#bsDlg .row{gap:9px}#bsEat{font-size:14px;padding:8px 13px}body.touch #bsEat{bottom:calc(env(safe-area-inset-bottom,0px) + 138px)}}
body.bsSit #joy,body.bsSit #jumpBtn{display:none!important}
@media (max-height:480px){#bsDlg .pal img{max-width:32px}#bsDlg .tip{font-size:16px}#bsDlg .ft{gap:6px;bottom:6px}#bsDlg .btn{padding:6px 12px;font-size:15px}}
body.bsMake #toast{top:calc(env(safe-area-inset-top,0px) + 104px)!important;bottom:auto!important;pointer-events:none}
.selfieOn #bsEat{display:none!important}`; document.head.appendChild(css);
const dlg = document.createElement('div'); dlg.id = 'bsDlg'; dlg.hidden = true; dlg.setAttribute('role', 'dialog'); dlg.setAttribute('aria-label', '눈꽃 팥빙수 만들기');
dlg.innerHTML = '<div class="hd"><div class="st"><span>❄ 눈</span><span>🫘 팥</span><span>🍓 토핑</span></div><div class="tip" aria-live="polite"></div></div><div class="ft"><div class="pal" hidden></div><div class="row"><button type="button" class="btn" data-a="x" aria-label="그만 만들기">✕</button><button type="button" class="btn" data-a="undo">↩ 빼기</button><button type="button" class="btn" data-a="rnd">🎲 깜짝</button><button type="button" class="btn primary big" data-a="do"></button><button type="button" class="btn primary" data-a="next"></button></div></div>'; document.body.appendChild(dlg);
const q = s => dlg.querySelector(s), bt = a => q(`[data-a="${a}"]`), tip = t => { q('.tip').textContent = t; };
const eatB = document.createElement('button'); eatB.id = 'bsEat'; eatB.className = 'btn primary'; eatB.type = 'button'; eatB.hidden = true; document.body.appendChild(eatB);
const MK = { on: false, step: 0, sel: -1, anim: null, want: 0, last: [], cam: null }, lock = on => { U.eval('wishOpen = ' + (on ? 'true' : 'false')); if (on) U.eval('Object.keys(keys).forEach(k => { keys[k] = false; }); joyX = joyY = 0'); };
let B = wait;
function thumbs() {   // 토핑 그림은 진짜 3D 토핑을 한 번 찍어서 써요
  const pal = q('.pal'); if (pal.childElementCount) return; const N = 104, rt = new THREE.WebGLRenderTarget(N, N); rt.texture.encoding = THREE.sRGBEncoding; const s = new THREE.Scene(), cm = new THREE.PerspectiveCamera(26, 1, .05, 20), px = new Uint8Array(N * N * 4), oldT = renderer.getRenderTarget(), oldC = renderer.getClearColor(new THREE.Color()).clone(), oldA = renderer.getClearAlpha();
  s.add(new THREE.HemisphereLight(0xffffff, 0xd8c0b0, .85)); const dl = new THREE.DirectionalLight(0xffffff, .75); dl.position.set(-1, 2, 2); s.add(dl);
  KIND.forEach((k, i) => { let url = ''; try { const o = new THREE.Group(); if (i < NT) o.add(topMesh(i)); else { const pts = []; for (let u = 0; u <= 30; u++) pts.push(V3(Math.sin(u * .75) * .2 * (1 - u / 60), .02 + u * .013, .04 * Math.cos(u * .75))); add(o, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 90, .038, 8), drzM[i - NT]); } s.add(o); o.updateMatrixWorld(true); const sp = new THREE.Box3().setFromObject(o).getBoundingSphere(new THREE.Sphere()), D = sp.radius / Math.sin(13 * Math.PI / 180) * .96; cm.position.set(sp.center.x + D * .22, sp.center.y + D * .42, sp.center.z + D * .88); cm.lookAt(sp.center);
      renderer.setRenderTarget(rt); renderer.setClearColor(0, 0); renderer.clear(); renderer.render(s, cm); renderer.readRenderTargetPixels(rt, 0, 0, N, N, px); s.remove(o); const c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d'), im = x.createImageData(N, N); for (let y = 0; y < N; y++) im.data.set(px.subarray((N - 1 - y) * N * 4, (N - y) * N * 4), y * N * 4); x.putImageData(im, 0, 0); url = c.toDataURL(); } catch (e) { console.warn('토핑 그림', e); }
    const b = document.createElement('button'); b.type = 'button'; b.setAttribute('aria-pressed', 'false'); b.setAttribute('aria-label', k[0] + ' 올리기'); b.innerHTML = url ? `<img alt="" src="${url}">` : ''; b.appendChild(document.createTextNode(k[0])); if (k[0].length > 4) b.className = 'lg'; b.onclick = () => { pick(i); drop(); }; pal.appendChild(b); });
  renderer.setRenderTarget(oldT); renderer.setClearColor(oldC, oldA); rt.dispose();
}
function pick(i) { MK.sel = i; [...q('.pal').children].forEach((b, k) => b.setAttribute('aria-pressed', String(k === i))); }
function ui() {
  const r = B.r, s = MK.step; [...q('.st').children].forEach((e, i) => { e.className = i === s ? 'on' : i < s ? 'ok' : ''; }); q('.pal').hidden = s !== 2; bt('undo').hidden = bt('rnd').hidden = s !== 2; bt('do').hidden = s === 2;
  const full = s === 0 ? r.snow >= SCOOPS : r.beans.length >= BEANS; bt('do').textContent = s === 0 ? `❄ 눈 담기 ${r.snow}/${SCOOPS}` : `🫘 팥 얹기 ${r.beans.length}/${BEANS}`; bt('do').disabled = full; bt('do').classList.toggle('primary', !full);
  bt('next').textContent = s === 2 ? '🌊 바다 보며 먹기' : '다음 ▸'; bt('next').hidden = s === 0 ? r.snow < 2 : false; bt('undo').disabled = !r.tops.length && !r.drz.length;
}
const STEP_TIP = [isTouch ? '통에서 하얀 눈을 떠 담아요. 톡톡 눌러요!' : '통에서 하얀 눈을 떠 담아요. 톡톡 클릭!', '달콤한 팥을 얹어요. 원하는 자리를 눌러도 돼요', '토핑을 고르고, 빙수의 원하는 자리를 톡!'];
function setStep(s) { MK.step = s; if (s === 2) thumbs(); tip(STEP_TIP[s]); ui(); if (s) ring(s * 2, .1); }
function open() {
  if (MK.on || P.mode !== 'walk') return; if (g('handItem')) call('dropItem'); wait.r = newRecipe(); wait.tops.forEach(t => wait.g.remove(t.o)); wait.tops = []; wait.vis = 0; shape(wait); wait.g.visible = true; B = wait;
  MK.on = true; MK.anim = null; MK.want = 0; MK.last = []; MK.sel = -1; lock(true); document.body.classList.add('selfieOn', 'bsMake'); dlg.hidden = false; pick(-1); setStep(0);
  window.__camO = { p: camera.position.clone(), t: camera.position.clone().add(camera.getWorldDirection(V3(0, 0, 0)).multiplyScalar(6)) };
  P.pos.copy(W(TB.x + 1.0, TB.z - 1.75)); P.facing = -.55; P.vy = 0; P.onGround = true; P.surf = DECK; frame();
}
function frame() {   // 화면 모양에 맞춰 그릇이 위쪽 가운데 오게 (아래는 토핑 판)
  const t = Math.tan(camera.fov * Math.PI / 360), port = camera.aspect < .8, s2 = MK.step === 2, D = Math.max(s2 ? 1.55 : 1.8, (s2 ? .56 : 1.02) / (t * camera.aspect)), dn = (port ? .13 : s2 ? .13 : .05) * D * 2 * t, c = W(TB.x, TB.z, TB.y + .3); MK.cam = { p: V3(c.x - D * .96, c.y + D * .3, c.z), t: V3(c.x, c.y - dn, c.z) };
}
function shut() { MK.on = false; dlg.hidden = true; scoop.visible = false; MK.anim = null; document.body.classList.remove('selfieOn', 'bsMake'); window.__camO = null; lock(false); canvas.focus(); }
function cancel() { shut(); P.pos.copy(W(TB.x - 1.5, TB.z)); P.facing = Math.PI / 2; U.eval(`camYaw = ${-Math.PI / 2}; camPitch = .3; camDist = 8`); wait.r = newRecipe(); wait.tops.forEach(t => wait.g.remove(t.o)); wait.tops = []; wait.vis = 0; shape(wait); }
const free = (r, spots, lim) => { let best = null, bd = -1; for (let i = 0; i < 26; i++) { const a = Math.random() * 6.283, d = Math.sqrt(Math.random()) * lim, x = Math.sin(a) * d, z = Math.cos(a) * d + .08, m = spots.length ? Math.min(...spots.map(s => Math.hypot(s[0] - x, s[1] - z))) : .5 - d; if (m > bd) { bd = m; best = [x, z]; } } return best; };
function scoopIt(at) { const r = B.r, s = MK.step; if (s === 0) { if (r.snow + MK.want + (MK.anim ? 1 : 0) >= SCOOPS) return; } else if (r.beans.length + MK.want + (MK.anim ? 1 : 0) >= BEANS) return; if (at) MK.at = at; MK.want++; }
function drop(at) {
  const r = B.r, k = MK.sel; if (k < 0) { tip('먼저 아래에서 토핑을 골라 보세요!'); return; }
  if (k >= NT) { const d = k - NT; if (r.drz.includes(d)) { tip('벌써 듬뿍 뿌렸어요! 다른 것도 골라 봐요'); return; } r.drz.push(d); MK.last.push('d'); shape(B); pop(260, .12); ring(5, .07, .8); tip(KIND[k][1]); ui(); return; }
  if (r.tops.length >= MAXT) { tip('와, 토핑 산이 됐어요! 더 올리면 무너질지도 몰라요'); return; }
  const p = at || free(r, r.tops.map(t => [t[1], t[2]]), .66), t = [k, p[0], p[1]]; r.tops.push(t); MK.last.push('t'); addTop(B, t, true); tip(KIND[k][1]); ui();
}
function undo() { const k = MK.last.pop(); if (k === 'd') { B.r.drz.pop(); shape(B); } else if (k === 't') { B.r.tops.pop(); const T = B.tops.pop(); if (T) B.g.remove(T.o); } pop(300, .1); tip('하나 뺐어요. 다른 토핑도 골라 봐요'); ui(); }
function title(r) { const n = {}; r.tops.forEach(t => { n[t[0]] = (n[t[0]] || 0) + 1; }); const o = Object.keys(n).sort((a, b) => n[b] - n[a]); return !o.length ? (r.beans.length ? '클래식 옛날 팥빙수' : '새하얀 눈꽃빙수') : `${o.length > 6 ? '알록달록 토핑 파티' : TOPS[o[0]][2]} ${o.length > 6 ? '' : n[o[0]] > 4 ? '산더미 ' : o[1] ? '& ' + TOPS[o[1]][0] + ' ' : ''}${r.beans.length ? '팥빙수' : '눈꽃빙수'}`; }
const taken = s => !!s.npc || !!call('cafeSeatTaken', s.cafeSlot);
function done() {
  const r = B.r, s = [2, 3, 1, 4, 0].map(i => SEATS[i]).find(x => !taken(x)); if (!s) { tip('바다 자리가 꽉 찼어요! 조금만 기다려 주세요'); return; }
  SEATS.forEach(x => { if (x.mine) { putBowl(x, null); x.mine = false; } }); shut(); wait.r = newRecipe(); wait.tops.forEach(t => wait.g.remove(t.o)); wait.tops = []; wait.vis = 0; shape(wait);
  putBowl(s, r); s.mine = true; s.name = title(r); P.pos.copy(s.out); call('sitDown', s); call('sfx', 'portal'); toast(`🍧 '${s.name}' 완성!`); call('dEvt', 'bingsu');
}
bt('do').onclick = () => scoopIt(); bt('x').onclick = cancel; bt('undo').onclick = undo; bt('rnd').onclick = () => { const o = KIND.map((_, i) => i).filter(i => i < NT || !B.r.drz.includes(i - NT)); pick(any(o)); drop(); };
bt('next').onclick = () => { if (MK.anim || MK.want) return; if (MK.step < 2) setStep(MK.step + 1); else done(); };
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), sph = new THREE.Sphere();
function hit(e) {   // 누른 자리 → 그릇 안 자리
  ndc.set(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2); ray.setFromCamera(ndc, camera); let p = B.snow.visible && ray.intersectObject(B.snow)[0]; if (p) p = B.g.worldToLocal(p.point.clone()); else { sph.set(W(TB.x, TB.z, TB.y + .28), TB.s * 1.15); const v = ray.ray.intersectSphere(sph, V3(0, 0, 0)); if (!v) return null; p = B.g.worldToLocal(v); }
  const d = Math.hypot(p.x, p.z), k = d > .78 ? .78 / d : 1; return [p.x * k, p.z * k]; }
dlg.addEventListener('pointerdown', e => { if (e.target !== dlg || !MK.on) return; e.preventDefault(); const h = hit(e); if (MK.step === 2) { if (h) drop(h); } else scoopIt(MK.step === 1 ? h : null); });
addEventListener('keydown', e => {
  if (/INPUT|TEXTAREA/.test(e.target.tagName)) return;
  if (MK.on) { if (e.code === 'Escape') { e.stopImmediatePropagation(); cancel(); } else if ((e.code === 'Space' || e.code === 'KeyE') && e.target.tagName !== 'BUTTON') { e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat) { if (MK.step === 2) drop(); else scoopIt(); } } return; }
  if (eating() && (e.code === 'Space' || e.code === 'KeyE')) { e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat) bite(); }
}, true);

/* ===================================================================== */
/*  앉아서 먹기                                                             */
/* ===================================================================== */
const seatOn = () => g('seatOn'), mySeat = () => { const s = seatOn(); return s && s.bs != null && P.mode === 'sit' ? s : null; };
function eating() { const s = mySeat(); return s && s.mine && s.B && s.B.r.bites < BITES && !g('wishOpen') ? s : null; }
const EATS = { t: -1, hit: false, seat: null }, spoon = new THREE.Group(); add(spoon, S1, std(0xffe6a8, { roughness: .25 }), 0, 0, .3, .055, .02, .075); add(spoon, CY, std(0xffe6a8, { roughness: .25 }), 0, 0, .12, .011, .3, .011).rotation.x = Math.PI / 2; const mouthful = add(spoon, S1, snowCap, 0, .03, .3, .05, .04, .06); mouthful.visible = false; spoon.visible = false; scene.add(spoon);
function bite() { const s = eating(); if (!s || EATS.t >= 0) return; EATS.t = 0; EATS.hit = false; EATS.seat = s; }
function takeBite(s) {
  const B2 = s.B, r = B2.r, k = r.bites, d = DENT[k], left = BITES - k, n = Math.ceil(B2.tops.length / left); r.bites++;
  const got = B2.tops.slice().sort((a, b) => Math.hypot(a.t[1] - d[0], a.t[2] - d[1]) - Math.hypot(b.t[1] - d[0], b.t[2] - d[1])).slice(0, n); got.forEach(T => { B2.g.remove(T.o); B2.tops.splice(B2.tops.indexOf(T), 1); r.tops.splice(r.tops.indexOf(T.t), 1); }); EATS.got = got.length ? TOPS[got[got.length - 1].t[0]][0] : null; if (r.bites >= BITES) r.beans = []; shape(B2); crunch(.5, 1.5); mouthful.visible = true;
}
function swallow(s) {
  mouthful.visible = false; const k = s.B.r.bites, end = k >= BITES; call('nyam', end ? '다 먹었다!' : EATS.got ? `${EATS.got} 냠!` : any(['사르르~', '앗 차가워!', '달콤해~', '냠냠'])); ring(k, .09, .5); const E = g('ENERGY'); if (E) call('energySet', E.v + 4); call('dEvt', 'eat');
  if (!end) return; call('avPlay', player, 'SitCheer', .2); s.cheer = 1.8; s.mine = false; setTimeout(() => { if (!s.mine) putBowl(s, null); }, 4500);
  const d = new Date(), key = `santaworld.bingsu.${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; let first = false; try { first = !localStorage.getItem(key); localStorage.setItem(key, '1'); } catch (e) {} if (first) call('starAdd', 2, '눈꽃 팥빙수 한 그릇'); else toast('🍧 시원하고 달콤했어요! 또 만들어 볼까요?');
}
eatB.addEventListener('click', e => { e.stopPropagation(); if (eating()) bite(); else { call('standUp'); open(); } canvas.focus(); });
let tapS = null; canvas.addEventListener('pointerdown', e => { tapS = eating() ? [e.clientX, e.clientY, performance.now()] : null; }); canvas.addEventListener('pointerup', e => { if (tapS && Math.hypot(e.clientX - tapS[0], e.clientY - tapS[1]) < 9 && performance.now() - tapS[2] < 450) bite(); tapS = null; });
function sat(s) { U.eval(`camYaw = ${s.ry + Math.PI + 1.12}; camPitch = .36; camDist = 3.9`); const has = s.mine && s.B; say(has ? `'${s.name}'이구나! 파도 소리 들으면서 한 입씩 떠먹어 보렴. 호호호` : '파도가 철썩철썩~ 바다를 보며 쉬어 가렴. 팥빙수도 직접 만들 수 있단다!', 4.5); }
// 팔: 숟가락으로 떠서 입으로 (애니메이션 뒤에 불려요)
const bone = n => call('plBone', n), _a = V3(), _b = V3(), _c = V3(), _d = V3(), q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), q3 = new THREE.Quaternion(), sm = k => k * k * (3 - 2 * k), Z = V3(0, 0, 1);
function arm() {
  const s = mySeat(), on = !!(s && s.B && (s.mine || EATS.t >= 0) && !(s.cheer > 0)); if (spoon.visible !== on) spoon.visible = on; if (!on) return; const ua = bone('upperArm.R'), hd = bone('hand.R'); if (!ua || !hd) { spoon.visible = false; return; }
  const t = EATS.t, dn = DENT[clamp(t >= 0 && EATS.hit ? s.B.r.bites - 1 : s.B.r.bites, 0, BITES - 1)]; s.B.g.localToWorld(_a.set(dn[0], snowY(s.B, dn[0], dn[1]) + .1, dn[1])); player.updateMatrixWorld(true); player.localToWorld(_b.set(0, .8, .5)); player.localToWorld(_c.set(-.34, .68, .66));   // 그릇 · 입 · 쉬는 자리
  if (t < 0) _d.copy(_c); else if (t < .3) _d.copy(_c).lerp(_a, sm(t / .3)); else if (t < .42) _d.copy(_a); else if (t < .72) { const k = sm((t - .42) / .3); _d.copy(_a).lerp(_b, k); _d.y += Math.sin(k * Math.PI) * .08; } else if (t < .84) _d.copy(_b); else _d.copy(_b).lerp(_c, sm((t - .84) / .16));
  const sh = ua.getWorldPosition(_a), v1 = hd.getWorldPosition(_b).sub(sh).normalize(), v2 = _c.copy(_d).sub(sh).normalize(); q1.setFromUnitVectors(v1, v2); ua.parent.getWorldQuaternion(q2); q3.copy(q2).invert(); ua.quaternion.premultiply(q2).premultiply(q1).premultiply(q3); ua.updateMatrixWorld(true);
  hd.getWorldPosition(_b); _c.copy(_d).sub(_b); const L = _c.length(); spoon.position.copy(_d).addScaledVector(_c.normalize(), -Math.min(.32, Math.max(.2, L))); spoon.quaternion.setFromUnitVectors(Z, _c);
}

/* ---------- 다가가면 뜨는 버튼 ---------- */
const AX = g('ACT_EXTRA'), AF = g('ACT_FN'); let near = null;
AX.bingsu = '🍧 눈꽃 팥빙수 만들기'; AF.bingsu = open; AX.bingsuSit = '🌊 바다 보며 앉기'; AF.bingsuSit = () => { if (near && !taken(near)) call('sitDown', near); };
g('ACT_PROBES').unshift(() => { if (!P.onGround || !P.surf || !P.surf.bingsu) return null; near = null; let bd = 1.5; SEATS.forEach(s => { if (taken(s)) return; const d = Math.hypot(P.pos.x - s.pos.x, P.pos.z - s.pos.z); if (d < bd) { bd = d; near = s; } }); if (near) { AX.bingsuSit = near.mine ? '🥄 앉아서 마저 먹기' : '🌊 바다 보며 앉기'; return 'bingsuSit'; } return 'bingsu'; });
g('SPAWNS').bingsu = () => call('teleport', W(-HX + 1.2, TB.z), -Math.PI / 2, () => { P.facing = Math.PI / 2; P.surf = DECK; U.eval('camPitch = .3; camDist = 8.5'); setTimeout(() => say('눈꽃 팥빙수 카페란다! 하얀 눈을 담고, 팥을 얹고, 좋아하는 토핑을 듬뿍 올려 보렴. 호호호!', 5.5), 600); });

/* ---------- 매 프레임 ---------- */
let talk = 4, chk = 0; const TALK = ['눈 한 그릇 듬뿍 담아 가세요~', '토핑은 마음껏 올려도 돼요!', '고래 과자는 꼭 올려 보세요. 푸우~', '바다 보면서 먹으면 더 달콤해요']; const GT = ['사르르 녹는다~', '파도 소리 들으면서 먹으니까 최고야', '나는 눈사람 떡부터 먹을래!'];
const _s = V3(), _t = V3();
function makeTick(dt) {
  frame(); const O = window.__camO, k = Math.min(1, dt * 3.2); if (O) { O.p.lerp(MK.cam.p, k); O.t.lerp(MK.cam.t, k); }
  if (!MK.anim && MK.want > 0) { MK.want--; MK.anim = { t: 0, put: false, bean: MK.step === 1, at: MK.step === 1 ? MK.at || (B.r.beans.length ? free(B.r, B.r.beans, .4) : [0, .2]) : null }; MK.at = null; }
  const A = MK.anim; if (A) { A.t += dt / .72; const src = A.bean ? pot : tub, u = Math.min(1, A.t), gx = A.at ? A.at : [0, 0]; scoop.visible = true;
    _s.copy(src.position).add(V3(0, .3, 0)); _t.set(TB.x - gx[1] * TB.s, TB.y + (snowY(B, gx[0], gx[1])) * TB.s + .26, TB.z + gx[0] * TB.s);   // 그릇 앞(+z) = -x
    const m = u < .2 ? 0 : u < .6 ? sm((u - .2) / .4) : 1; scoop.position.lerpVectors(_s, _t, m); scoop.position.y += Math.sin(m * Math.PI) * .16 - (u < .2 ? Math.sin(u / .2 * Math.PI) * .14 : 0); scoop.rotation.set(u > .6 ? sm(Math.min(1, (u - .6) / .2)) * (A.bean ? -1.9 : 1.9) : 0, 0, 0);
    scoop.userData.s.visible = !A.bean && u > .1 && u < .72; scoop.userData.b.visible = A.bean && u > .1 && u < .72;
    if (!A.dug && u > .08) { A.dug = true; if (!A.bean) { crunch(.6, 1.15); powder(_s, 10, .3, .5); } else pop(180, .1); }
    if (!A.put && u > .68) { A.put = true; if (A.bean) { B.r.beans.push(A.at); shape(B); pop(150, .18); tip(['달콤한 팥이 소복~', '팥을 더 듬뿍!', '우와, 팥 부자예요!'][B.r.beans.length - 1]); } else { B.r.snow++; powder(_t, 34, .35, .25); crunch(.7, .95); ring(B.r.snow, .07, .5); tip(['사박사박~ 고운 눈이에요', '조금 더 담아 볼까요?', '소복소복 쌓여요', '우와, 눈 언덕이다!', '눈이 가득! 이제 팥을 얹어요'][B.r.snow - 1]); } ui(); }
    if (A.t >= 1) { MK.anim = null; scoop.visible = false; } }
  const v = B.r.snow / SCOOPS; if (Math.abs(B.vis - v) > .002) { B.vis += (v - B.vis) * Math.min(1, dt * 9); if (Math.abs(B.vis - v) <= .002) B.vis = v; shape(B); }
  B.tops.forEach(T => { if (T.y <= 0 && !T.v) return; T.v -= 9 * dt; T.y += T.v * dt; if (T.y <= 0) { T.y = 0; if (!T.hit) { T.hit = true; pop(RV(420, 640), .15); ring(Math.floor(RV(2, 8)), .06, .5); powder(_t.set(TB.x - T.t[2] * TB.s, T.o.position.y * TB.s + TB.y, TB.z + T.t[1] * TB.s), 7, .22, .3); T.v = 1.3; } else T.v = 0; } seat(B, T); });
  (g('COMP') || []).forEach((c, i) => { if (c.mode === 'seat' || c.a.position.distanceTo(P.pos) > 40) return; c.a.position.copy(W(-HX + .9, -4 + i * 1.5)); c.a.rotation.y = Math.PI / 2; c.goal.copy(c.a.position); c.wait = 1; });
}
g('tickers').push((t, dt) => { try {
  chk -= dt; if (chk <= 0) { chk = .3; const far = camera.position.distanceTo(root.position) > 210, v = !far; if (root.visible !== v) { root.visible = fairy.visible = guest.visible = v; if (bulbs) bulbs.visible = v; }
    if (v) SEATS.forEach((s, i) => { if (s.npc || s.mine || s.cheer > 0) return; let e = null; if (peers) for (const p of peers.values()) if (p.cf === 9 + i && p.bs) { e = p; break; } const key = e ? e.bs : ''; if ((s.key || '') !== key) { s.key = key; putBowl(s, key ? decode(key) : null); } }); }
  if (!root.visible) return;
  if (MK.on) makeTick(dt);
  if (EATS.t >= 0) { const s = EATS.seat; if (mySeat() !== s || !s.B) { EATS.t = -1; mouthful.visible = false; } else { EATS.t += dt / 1.05; if (!EATS.hit && EATS.t > .36) { EATS.hit = true; takeBite(s); } if (mouthful.visible && EATS.t > .78) swallow(s); if (EATS.t >= 1) EATS.t = -1; } }
  SEATS.forEach(s => { if (s.cheer > 0) { s.cheer -= dt; if (s.cheer <= 0 && mySeat() === s) call('avPlay', player, 'Sit', .3); } });
  { const s = mySeat(), show = !!s && !g('wishOpen'); if (eatB.hidden === show) { eatB.hidden = !show; document.body.classList.toggle('bsSit', show); } if (show) { const e = eating(), key = e ? 'e' + e.B.r.bites : 'm'; if (eatB._k !== key) { eatB._k = key; eatB.innerHTML = e ? `${isTouch ? '' : 'E · '}🥄 한 입 떠먹기<s>${'●'.repeat(BITES - e.B.r.bites)}${'○'.repeat(e.B.r.bites)}</s>` : '🍧 팥빙수 만들기'; } } }
  if (pwM.visible) { let live = 0; for (let i = 0; i < PW_N; i++) { if (pw.l[i] <= 0) continue; pw.l[i] -= dt; live++; pw.v[i * 3 + 1] -= 1.6 * dt; for (let k = 0; k < 3; k++) pw.p[i * 3 + k] += pw.v[i * 3 + k] * dt; if (pw.l[i] <= 0) pw.p[i * 3 + 1] = -999; } pwG.attributes.position.needsUpdate = true; if (!live) pwM.visible = false; }
  talk -= dt; if (talk <= 0) { talk = 11 + Math.random() * 8; if (!MK.on && P.surf && P.surf.bingsu) { const f = Math.random() < .6; call('showBubble', f ? fairy : guest, any(f ? TALK : GT), f ? '빙수 요정' : '눈송이', 3.6); } }
} catch (e) { console.error('팥빙수 카페', e); } });
window.__bingsu = { arm, sat, open, done, cancel, bite, drop, pick, scoopIt, setStep, encode, decode, MK, EATS, SEATS, W, root, KIND, title, makeBowl, get B() { return B; }, seat: i => SEATS[i] || null, pres: () => { const s = mySeat(); return s && s.mine && s.B ? encode(s.B.r) : 0; } };
})();
