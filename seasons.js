// 🍃 대한민국 사계절 풍경 · 🎄 트리의 날 (2026-12-25)
//   ★ 산타월드는 일 년 내내 눈 풍경이에요 (2026-12-25 사용자 결정, 아래 BY_DATE = false). 봄은 새 월드 '사계절 정거장'에서 써요.
//     새 월드에 들어갈 때 SEASON.world('4-9') → 온 풍경이 봄(4월 9일)으로, 나올 때 SEASON.world(null) → 다시 눈 나라.
//     나무 심기: SEASON.plant([{ x, y, z, h, sp?, pine? }], 부모그룹, 'near'|'far') · 꽃덤불: SEASON.bush([{ x, y, z, h }], 부모그룹)   (sp 0~.42 벚나무 · ~.64 단풍 · ~.82 은행 · ~1 느티)
//     바닥을 풀밭으로: SEASON.dress(재질, 'floor')
//   한국시간 날짜마다의 풍경은 아래 YEAR 표가 전부라서, 때를 앞당기거나 색을 바꾸려면 표만 고치면 돼요.
//   - 봄: 눈이 얼룩덜룩 녹고 → 개나리·진달래 → 벚꽃, 꽃비   - 여름: 짙은 초록, 밤에는 반딧불이
//   - 가을: 단풍·은행·느티나무 물들고 낙엽   - 겨울: 앙상한 가지에 눈, 함박눈
//   - 크리스마스 트리는 해마다 12월 4일 0시 ~ 12월 25일 밤 12시(index.html 의 TREEDAY). 다른 날에는 그 자리에 소나무·활엽수가 서요.
//   - 눈 놀이터(썰매·스케이트·미로·눈조각·얼음낚시)는 KEEP 둥근 자리 안에서 사계절 내내 눈이 남아 있어요.
//   - 롤러코스터는 계절과 상관없이 늘 달려요 (여기서는 건드리지 않아요).
//   미리보기: ?season=spring|summer|autumn (봄·여름·가을 풍경) · ?day=2027-12-04 (그날의 산타월드) · 콘솔 seasonPreview('2027-04-08') 는 그날의 계절 풍경까지
(function () {
'use strict';
const T = window.TREEDAY, U = window.__ui; if (!T || !U || !U.eval || !window.THREE) return;
const g = n => { try { return U.eval(n); } catch (e) { return null; } };
const scene = g('scene'), camera = g('camera'), M = g('M'), VY = g('VY'), WINT = g('WINT'), GAL = g('GAL'), MZ = g('MZ'), FISH = g('ICEFISH'), SUN = window.__sea && window.__sea.SUN, SNOWFALL = g('SNOWFALL');
const isTouch = g('isTouch'), GLINT = g('SNOWGLINT'), ISL = g('SNOW') && g('SNOW').isl;

/* ---------- 한 해의 표 (월-일: 값) ---------- 사이 날은 부드럽게 이어져요
   snow 쌓인 눈 · fall 내리는 눈 · leaf 잎 · bloom 벚꽃 · bush 개나리·진달래 · red 단풍 · petal 꽃비 · drop 낙엽 · fire 반딧불이 · grass 풀밭 · green 나뭇잎 · cap 지붕·담장 위에 소복한 것 */
const YEAR = [
  ['1-1',   { snow: 1, fall: 1, leaf: 0, bloom: 0, bush: 0, red: 0, petal: 0, drop: 0, fire: 0, grass: 0x8f7a4c, green: 0x5f8a36, cap: 0x8a6a4a }],
  ['2-12',  { snow: 1, fall: .8 }],
  ['3-5',   { snow: .45, fall: .15, grass: 0x8a7c48 }],
  ['3-19',  { snow: 0, fall: 0, bush: .25, grass: 0x7d8440, cap: 0x9a8a5a }],
  ['3-31',  { bush: 1, bloom: .2, leaf: 0, grass: 0x6f8f3a, cap: 0xd8a0b0, green: 0x86b448 }],
  ['4-6',   { bloom: 1, petal: .35, leaf: .05, cap: 0xf0b8c8 }],
  ['4-14',  { bloom: .85, petal: 1, bush: .9, leaf: .3, cap: 0xf0b8c8 }],
  ['4-25',  { bloom: 0, petal: .12, bush: .35, leaf: .8, grass: 0x5f9434, cap: 0xc0b880 }],
  ['5-10',  { leaf: 1, petal: 0, bush: .1, green: 0x5f9c34, cap: 0x7a9a4a }],
  ['6-12',  { fire: .7, bush: 0, green: 0x3f7f2a, grass: 0x477f2c, cap: 0x5f8a40 }],
  ['7-20',  { fire: 1, green: 0x2c6a24, grass: 0x3a7428, cap: 0x4f7c38 }],
  ['8-28',  { fire: .15, green: 0x356c26, grass: 0x487a2c }],
  ['9-20',  { fire: 0, red: 0, green: 0x4f7a2a, grass: 0x788638, cap: 0x7a7a3c }],
  ['10-12', { red: .35, drop: .1, leaf: 1, grass: 0x8f8a3c, cap: 0xa8783a }],
  ['10-30', { red: 1, drop: .6, leaf: .95, grass: 0x9a8238, cap: 0xc0682c }],
  ['11-12', { red: 1, drop: 1, leaf: .55, grass: 0x967a42, cap: 0xb0602c }],
  ['11-27', { drop: .15, leaf: .06, snow: 0, fall: .1, grass: 0x8f7a4c, cap: 0x8a6a4a }],
  ['12-4',  { drop: 0, leaf: 0, snow: .9, fall: .8, red: .6 }],
  ['12-12', { snow: 1, fall: 1, red: 0 }],
].map(([d, v]) => { const [m, dd] = d.split('-').map(Number); return { t: Date.UTC(2026, m - 1, dd) / 864e5 - Date.UTC(2026, 0, 1) / 864e5, v }; });
{ const keys = Object.keys(YEAR[0].v); let last = {}; YEAR.forEach(k => { last = Object.assign({}, last, k.v); k.v = last; }); YEAR.push({ t: 365, v: YEAR[0].v }); YEAR.keys = keys; }
const cA = new THREE.Color(), cB = new THREE.Color(), COLK = { grass: 1, green: 1, cap: 1 }, tone = c => { c.r = Math.pow(c.r, 1.35); c.g = Math.pow(c.g, 1.35); c.b = Math.pow(c.b, 1.35); return c; };
function yearAt(kst) {   // kst: 한국 벽시계를 UTC 로 읽는 Date
  const y = kst.getUTCFullYear(), feb29 = new Date(Date.UTC(y, 1, 29)).getUTCMonth() === 1; let d = (kst.getTime() - Date.UTC(y, 0, 1)) / 864e5; if (feb29 && d >= 59) d -= 1;
  let i = 0; while (i < YEAR.length - 2 && YEAR[i + 1].t <= d) i++; const a = YEAR[i], b = YEAR[i + 1], k = Math.min(1, Math.max(0, (d - a.t) / (b.t - a.t))), o = {};
  YEAR.keys.forEach(n => { o[n] = COLK[n] ? tone(cA.setHex(a.v[n])).lerp(tone(cB.setHex(b.v[n])), k).clone() : a.v[n] + (b.v[n] - a.v[n]) * k; }); return o;
}

/* ---------- 셰이더에서 같이 쓰는 값 ---------- */
const KEEP = [[WINT.c.x, WINT.c.z, WINT.r + 6], [WINT.a.x, WINT.a.z, WINT.ar + 5], [WINT.b.x, WINT.b.z, WINT.br + 5], [WINT.c.x + 8, WINT.c.z - 45, 34], [WINT.c.x + 8, WINT.c.z - 95, 34], [WINT.c.x - 62, WINT.c.z - 132, 40], [GAL.c.x, GAL.c.z + 4, 31], [ISL ? ISL.x : 1e6, ISL ? ISL.z : 1e6, 24], [FISH && FISH.c ? FISH.c.x : 1e6, FISH && FISH.c ? FISH.c.z : 1e6, 7.5]];
const SU = { sSnow: { value: 1 }, sPetal: { value: 0 }, sDrop: { value: 0 }, sLeaf: { value: 0 }, sBloom: { value: 0 }, sBush: { value: 0 }, sRed: { value: 0 }, sGrass: { value: new THREE.Color() }, sGreen: { value: new THREE.Color() }, sCap: { value: new THREE.Color() },
  sKeep: { value: KEEP.map(k => new THREE.Vector3(...k)) } };
const NOISE = `
float sH(vec2 p){ p = fract(p * vec2(123.34, 345.45)); p += dot(p, p + 34.345); return fract(p.x * p.y); }
float sN(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(sH(i), sH(i + vec2(1., 0.)), f.x), mix(sH(i + vec2(0., 1.)), sH(i + vec2(1., 1.)), f.x), f.y); }
float sH3(vec3 p){ return sH(p.xy + p.z * 17.13); }
float sN3(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(mix(sH3(i), sH3(i + vec3(1,0,0)), f.x), mix(sH3(i + vec3(0,1,0)), sH3(i + vec3(1,1,0)), f.x), f.y), mix(mix(sH3(i + vec3(0,0,1)), sH3(i + vec3(1,0,1)), f.x), mix(sH3(i + vec3(0,1,1)), sH3(i + vec3(1,1,1)), f.x), f.y), f.z); }`;
const HEAD = `varying vec3 vSW; uniform float sSnow, sPetal, sDrop; uniform vec3 sGrass, sCap, sKeep[${KEEP.length}];` + NOISE + `
float sSnowAt(vec3 w){ float n = sN(w.xz * .09) * .65 + sN(w.xz * .55) * .35, s = smoothstep(n - .1, n + .1, sSnow * 1.2 - .1);
  for (int i = 0; i < ${KEEP.length}; i++) { vec3 k = sKeep[i]; s = max(s, 1. - smoothstep(k.z, k.z + 3., distance(w.xz, k.xy) + (n - .5) * 4.)); } return s; }`;
// 재질에 계절을 입혀요. kind: 'floor' 풀밭 · 'cap' 지붕·담장 위 · 'roof' 마을 지붕(기와) · 'tex' 그림이 있는 눈 마을
const done = new WeakSet();
function dress(mt, kind) {
  if (done.has(mt)) return; done.add(mt); const prev = mt.onBeforeCompile, had = Object.prototype.hasOwnProperty.call(mt, 'onBeforeCompile') ? prev : null, id = 'season-' + kind + (had ? had.toString().length : 0);
  mt.onBeforeCompile = function (sh, r) {
    if (had) had.call(this, sh, r); Object.assign(sh.uniforms, SU);
    sh.vertexShader = 'varying vec3 vSW;\n' + sh.vertexShader.replace('#include <project_vertex>', `vec4 sw4 = vec4(transformed, 1.);
#ifdef USE_INSTANCING
  sw4 = instanceMatrix * sw4;
#endif
  vSW = (modelMatrix * sw4).xyz;
#include <project_vertex>`);
    const body = {
      floor: `float sS = sSnowAt(vSW), far = smoothstep(90., 25., distance(cameraPosition, vSW));
  vec3 gr = sGrass * (.72 + .5 * sN(vSW.xz * .13)) * (1. + (sN(vSW.xz * 3.1) - .5) * .5 * far + (sN(vSW.xz * vec2(14., 11.)) - .5) * .5 * far);
  #ifdef S_SAND
  { float sx = 150. + 110. * smoothstep(-100., -150., vSW.z) + 7. * sin(vSW.z * .021) + 4. * sin(vSW.z * .053 + 1.); gr = mix(gr, vec3(.56, .44, .28) * (.92 + .16 * sN(vSW.xz * 2.)), smoothstep(-66., -46., vSW.x - sx + (sN(vSW.xz * .2) - .5) * 10.)); }
  #endif
  vec2 cq = vSW.xz * 2.6, ci = floor(cq); float ch = sH(ci), dt = smoothstep(.02, -.02, length((cq - ci - .3 - .4 * vec2(sH(ci + 7.), sH(ci + 3.))) * vec2(1., .7 + .6 * sH(ci + 5.))) - .1 - .1 * sH(ci + 2.)) * smoothstep(48., 12., distance(cameraPosition, vSW));
  gr = mix(gr, vec3(.92, .50, .62), dt * step(ch, sPetal * .4 * sN(vSW.xz * .3) * 1.6)); gr = mix(gr, mix(vec3(.62, .13, .04), vec3(.75, .4, .05), sH(ci + 11.)), dt * step(ch, sDrop * .5 * sN(vSW.xz * .3) * 1.6));`,
      cap: `float sS = sSnowAt(vSW); vec3 gr = sCap * (.8 + .4 * sN(vSW.xz * 2.3 + vSW.y));`,
      roof: `float sS = sSnowAt(vSW); vec3 gr = vec3(.12, .14, .17) * (.8 + .35 * step(.5, fract(vSW.y * 1.6)));`,
      tex: `float hi = max(diffuseColor.r, max(diffuseColor.g, diffuseColor.b)), lo = min(diffuseColor.r, min(diffuseColor.g, diffuseColor.b)), wh = smoothstep(.07, .17, lo) * smoothstep(.55, .25, (hi - lo) / max(hi, .01)); float sS = 1. - wh * (1. - sSnowAt(vSW)); vec3 gr = sGrass * (.7 + hi * .6);`,
    }[kind];
    sh.fragmentShader = (mt.userData.sand ? '#define S_SAND\n' : '') + HEAD + '\nfloat sKs; vec3 sGr;\n' + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
  { ${body} sKs = sS; sGr = gr; diffuseColor.rgb = mix(gr, diffuseColor.rgb, sS); }`).replace('#include <lights_physical_fragment>', `totalEmissiveRadiance = mix(sGr * .2, totalEmissiveRadiance, sKs);
#include <lights_physical_fragment>`);
    if (mt.userData.sand) { // 땅 그물: 창문 불빛(vGlow)은 풀밭에도 은은하게
      sh.fragmentShader = sh.fragmentShader.replace('totalEmissiveRadiance = mix(sGr * .2,', 'totalEmissiveRadiance = mix(sGr * .2 + vGlow * sGr * 2.,'); }
  };
  mt.customProgramCacheKey = () => id + (mt.userData.sand ? 's' : ''); mt.needsUpdate = true;
}

/* ---------- 자연 나무: 활엽수(벚나무·단풍·은행·느티) · 소나무 · 낮은 꽃덤불 ---------- */
function rng(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function merge(list) { let n = 0; list = list.map(q => q.index ? q.toNonIndexed() : q); list.forEach(q => n += q.attributes.position.count); const p = new Float32Array(n * 3), nr = new Float32Array(n * 3); let o = 0; list.forEach(q => { p.set(q.attributes.position.array, o); nr.set(q.attributes.normal.array, o); o += q.attributes.position.array.length; });
  const r = new THREE.BufferGeometry(); r.setAttribute('position', new THREE.BufferAttribute(p, 3)); r.setAttribute('normal', new THREE.BufferAttribute(nr, 3)); return r; }
const V = (x, y, z) => new THREE.Vector3(x, y, z);
function stick(a, b, r0, r1, seg) { const d = b.clone().sub(a), q = new THREE.CylinderGeometry(r1, r0, d.length(), seg, 1, true); q.translate(0, d.length() / 2, 0); q.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize())); q.translate(a.x, a.y, a.z); return q; }
function puff(c, rx, ry, det, R) { const q = new THREE.IcosahedronGeometry(1, det), p = q.attributes.position, n = q.attributes.normal, v = V(0, 0, 0), sd = R() * 9; for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).normalize(); const k = 1 + .13 * Math.sin(v.x * 5 + sd) * Math.sin(v.y * 6 + sd) + .1 * Math.sin(v.z * 7 + sd); n.setXYZ(i, v.x, v.y, v.z); p.setXYZ(i, c.x + v.x * rx * k, c.y + v.y * ry * k, c.z + v.z * rx * k); } q.deleteAttribute('uv'); return q; }
// 키 1 짜리 나무 모양. 자세한 것(가까운 놀이터)과 가벼운 것(먼 숲)
function leafTree(fine) {
  const R = rng(7), w = [], f = [], top = V(.02, .42, 0), sg = fine ? 6 : 3; w.push(stick(V(0, -.04, 0), top, .042, .028, fine ? 8 : 5)); w.push(stick(top, V(.0, .84, .02), .026, .006, sg));
  const N = fine ? 8 : 5; for (let i = 0; i < N; i++) { const a = i * 2.4 + .3, y0 = .34 + .34 * i / N, L = .3 - .13 * i / N, s = V(.015, y0, 0), e = V(Math.cos(a) * L, y0 + .17 + .08 * R(), Math.sin(a) * L); w.push(stick(s, e, .017, .006, sg));
    if (fine) for (let k = 0; k < 3; k++) { const u = .4 + .22 * k, m = s.clone().lerp(e, u), aa = a + (k % 2 ? .9 : -.9); w.push(stick(m, m.clone().add(V(Math.cos(aa) * .11, .09 + .04 * R(), Math.sin(aa) * .11)), .0065, .002, 3)); } }
  if (fine) { [[0, .8, 0, .2], [.2, .64, .04, .19], [-.17, .66, .12, .19], [-.05, .63, -.2, .2], [.1, .7, -.12, .17], [.05, .56, .19, .16]].forEach(([x, y, z, r]) => f.push(puff(V(x, y, z), r, r * .84, isTouch ? 1 : 2, R))); }
  else [[0, .76, 0, .23], [.15, .6, .08, .2], [-.13, .61, -.07, .21]].forEach(([x, y, z, r]) => f.push(puff(V(x, y, z), r, r * .86, 1, R)));
  return [merge(w), merge(f)];
}
function pineTree(fine) {   // 우리나라 소나무: 붉은 줄기가 살짝 휘고, 잎이 층층이 납작한 구름 모양
  const R = rng(21), w = [], f = [], P = [V(0, -.04, 0), V(.05, .24, .01), V(-.02, .5, .03), V(.04, .74, -.01), V(.02, .9, 0)], sg = fine ? 8 : 5; for (let i = 0; i < 4; i++) w.push(stick(P[i], P[i + 1], .04 - i * .008, .032 - i * .008, sg));
  const pads = [[.2, .48, .05, .19], [-.21, .56, -.04, .18], [.05, .64, -.17, .17], [.13, .74, .1, .16], [-.1, .8, .05, .15], [.03, .92, 0, .15]]; pads.forEach(([x, y, z, r], i) => { if (!fine && i === 2) return; w.push(stick(V(.02, y - .1, 0), V(x * .8, y - .02, z * .8), .013, .006, 3)); f.push(puff(V(x, y, z), r, r * .42, fine && !isTouch ? 2 : 1, R)); });
  return [merge(w), merge(f)];
}
function bushGeo() { const R = rng(5), f = []; [[0, .42, 0, .5], [.42, .3, .1, .36], [-.38, .32, .14, .38], [.05, .3, -.38, .36]].forEach(([x, y, z, r]) => f.push(puff(V(x, y, z), r, r * .85, 1, R))); return merge(f); }

const woodMat = c => { const m = new THREE.MeshStandardMaterial({ color: c, roughness: .95, emissive: c, emissiveIntensity: .12 }); m.onBeforeCompile = sh => { Object.assign(sh.uniforms, SU); sh.vertexShader = 'varying float vUp;\n' + sh.vertexShader.replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nvUp = objectNormal.y;'); sh.fragmentShader = 'varying float vUp; uniform float sSnow;\n' + sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\nfloat sk = smoothstep(.25, .6, vUp) * sSnow; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.86, .9, 1.), sk);').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance = mix(totalEmissiveRadiance, vec3(.1, .12, .17), sk);'); }; m.customProgramCacheKey = () => 'season-wood'; return m; };
const uT = { value: 0 };
// kind: 0 활엽수 · 1 소나무 · 2 덤불.  aK = (나무 종류 0~1, 나무마다 다른 때 0~1)
function leafMat(kind) {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .95, side: kind === 0 ? THREE.DoubleSide : THREE.FrontSide });
  m.onBeforeCompile = sh => { Object.assign(sh.uniforms, SU, { sT: uT });
    sh.vertexShader = 'attribute vec2 aK; varying vec2 vK; varying vec3 vO; varying vec3 vN2; uniform float sT, sSnow;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
  vK = aK; vO = position; vN2 = normal; float sway = sin(sT * 1.1 + aK.y * 40. + position.y * 3.) * .008 * position.y; transformed.x += sway; transformed.z += sway * .6;`);
    const col = [
      `float bl = step(vK.x, .42), th = vK.y * .3;                                     // 벚나무 42%
  float lf = clamp(sLeaf * 1.3 - th, 0., 1.), bm = bl * clamp(sBloom * 1.3 - th, 0., 1.), am = max(lf, bm); if (am < .01) discard;
  float n = sN3(vO * 17. + vK.y * 31.), n2 = sN3(vO * 34. + 5.); if (n * .65 + n2 * .35 > .28 + am * .5) discard;       // 잎이 성글게 돋고 성글게 져요
  vec3 fc = vK.x < .42 ? vec3(.62, .16, .04) : vK.x < .64 ? vec3(.60, .035, .02) : vK.x < .82 ? vec3(.86, .50, .03) : vec3(.55, .22, .05);
  vec3 c = mix(sGreen, fc, smoothstep(th, th + .5, sRed)); c = mix(c, mix(vec3(.90, .42, .56), vec3(1., .74, .82), n2), bm * (1. - lf * .55)); c *= .72 + .56 * n;`,
      `float n = sN3(vO * 26. + vK.y * 31.), n2 = sN3(vO * 50.); if (n * .6 + n2 * .4 > .8) discard; vec3 c = mix(vec3(.055, .16, .07), vec3(.10, .25, .09), n2) * mix(1., 1.25, sLeaf);`,
      `float n = sN3(vO * 7. + vK.y * 31.), n2 = sN3(vO * 15.); float lf = max(max(sLeaf, sBush), sSnow); if (n * .6 + n2 * .4 > .4 + lf * .5) discard;
  vec3 fl = vK.x < .55 ? vec3(.98, .72, .03) : vec3(.86, .22, .48); vec3 c = mix(vec3(.24, .17, .10), sGreen * .9, sLeaf); c = mix(c, vec3(.50, .12, .04), sRed * .7 * step(.4, vK.y)); c = mix(c, fl, step(n2, sBush * .85) * step(.01, sBush));`][kind];
    sh.fragmentShader = 'varying vec2 vK; varying vec3 vO; varying vec3 vN2; uniform float sSnow, sLeaf, sBloom, sBush, sRed; uniform vec3 sGreen;' + NOISE + '\nvec3 sC;\n' + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
  { ${col} c *= .62 + .38 * smoothstep(-.7, .8, vN2.y) + .3 * (n2 - .5); float sk = sSnow * smoothstep(${kind === 2 ? '-.2, .35' : '.12, .5'}, vN2.y + (n2 - .5) * .7); c = mix(c, vec3(.88, .92, 1.), sk); diffuseColor.rgb = c; sC = mix(c * .2, vec3(.12, .14, .19), sk); }`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance = sC;'); };
  m.customProgramCacheKey = () => 'season-leaf' + kind; return m;
}
const root = new THREE.Group(); root.name = 'seasonTrees'; scene.add(root);
const LM = [leafMat(0), leafMat(1), leafMat(2)], WM = [woodMat(0x6a4c38), woodMat(0x8a4a2c)];
const GEO = { far: [leafTree(false), pineTree(false)], near: [leafTree(true), pineTree(true)], bush: bushGeo() };
const dm = new THREE.Object3D(), RT = rng(1225);
//   화면 밖 나무는 그리지 않게 자리마다 묶어요 (휴대폰이 가볍게)
function fit(q, L) { const c = V(0, 0, 0); L.forEach(t => c.add(V(t.x, t.y, t.z))); c.multiplyScalar(1 / L.length); let r = 0; L.forEach(t => { r = Math.max(r, Math.hypot(t.x - c.x, t.y - c.y, t.z - c.z) + t.h * 1.4); }); q.boundingSphere = new THREE.Sphere(c, r); }
function forest(all, set, to = root) { const cell = set === 'far' ? 420 : 140, by = new Map(); all.forEach(t => { const k = Math.round(t.x / cell) + ',' + Math.round(t.z / cell); if (!by.has(k)) by.set(k, []); by.get(k).push(t); }); by.forEach(l => grove(l, set, to)); }
function grove(list, set, to) {   // list: {x,y,z,h,pine?}
  [0, 1].forEach(k => { const L = list.filter(t => (t.pine ? 1 : 0) === k); if (!L.length) return; const [wg, fg] = GEO[set][k].map(q => q.clone()), K = new Float32Array(L.length * 2); const a = new THREE.InstancedMesh(wg, WM[k], L.length), b = new THREE.InstancedMesh(fg, LM[k], L.length);
    L.forEach((t, i) => { dm.position.set(t.x, t.y, t.z); dm.rotation.set(0, RT() * 6.28, 0); const w = t.h * (.92 + RT() * .25); dm.scale.set(w, t.h, w); dm.updateMatrix(); a.setMatrixAt(i, dm.matrix); b.setMatrixAt(i, dm.matrix); K[i * 2] = t.sp != null ? t.sp : RT(); K[i * 2 + 1] = RT(); });
    fg.setAttribute('aK', new THREE.InstancedBufferAttribute(K, 2)); fit(wg, L); fit(fg, L); to.add(a, b); });
}
function bushes(L, to = root) { if (!L.length) return; const q = GEO.bush.clone(), K = new Float32Array(L.length * 2), b = new THREE.InstancedMesh(q, LM[2], L.length); L.forEach((t, i) => { dm.position.set(t.x, t.y, t.z); dm.rotation.set(0, RT() * 6.28, 0); dm.scale.setScalar(t.h); dm.updateMatrix(); b.setMatrixAt(i, dm.matrix); K[i * 2] = RT(); K[i * 2 + 1] = RT(); }); q.setAttribute('aK', new THREE.InstancedBufferAttribute(K, 2)); b.frustumCulled = false; to.add(b); }

/* ---------- 옛 전나무(원뿔) 자리에 자연 나무 심기 ---------- */
scene.updateMatrixWorld(true);
{
  const far = [], near = [], p = V(0, 0, 0), q = new THREE.Quaternion(), s = V(0, 0, 0), m4 = new THREE.Matrix4(), cones = [];
  const tagged = o => { for (let a = o; a; a = a.parent) if (a.userData.treeDay) return true; return false; };
  scene.traverse(o => { if (!o.isMesh || !o.geometry || o.geometry.type !== 'ConeGeometry' || tagged(o)) return; if (o.material === M.pine) cones.push(o); else if (o.material === M.snow && !o.isInstancedMesh) T.tag(o); });
  cones.forEach(o => { T.tag(o);
    if (o.isInstancedMesh) { const st = o.userData.natStep || 1; for (let i = 0; i < o.count; i += st) { o.getMatrixAt(i, m4); m4.premultiply(o.matrixWorld).decompose(p, q, s); if (s.x < .05) continue; (st === 2 ? far : near).push({ x: p.x, y: p.y, z: p.z, h: s.y * (st === 2 ? 1.12 : 1), pine: RT() < .4 }); } }
    else { const h = o.geometry.parameters.height; o.getWorldPosition(p); near.push({ x: p.x, y: p.y - h / 2, z: p.z, h: h * 1.05, pine: RT() < .38 }); } });
  forest(far, 'far'); forest(near, 'near');
  // 개나리·진달래 덤불: 광장 가장자리와 캠핑장 둘레 (겨울엔 눈 덮인 덤불)
  const L = [], HT = g('HUB_TOP'), C = g('CAMP'); for (let i = 0; i < 40; i++) { const a = i / 40 * 6.283 + RT() * .1; if (Math.abs(Math.atan2(Math.sin(a - Math.PI), Math.cos(a - Math.PI))) < .6 || Math.abs(Math.atan2(Math.sin(a + Math.PI / 2), Math.cos(a + Math.PI / 2))) < .4) continue; if (i % 3 === 2) continue; L.push({ x: Math.cos(a) * 24.3, y: HT, z: Math.sin(a) * 24.3, h: .55 + RT() * .35 }); }
  for (let i = 0; i < 60; i++) { const a = RT() * 6.283, r = C.r + .5 + RT() * 5; L.push({ x: C.c.x + Math.cos(a) * r, y: C.c.y - .1, z: C.c.z + Math.sin(a) * r, h: .7 + RT() * .8 }); }
  bushes(L);
}
// 나중에 불러오는 모델 트리 자리 (한 번에 모아서 심어요)
let wait = [], wt = 0;
function plantWait() { const L = wait; wait = []; wt = 0; const p = V(0, 0, 0), near = [], bs = [];
  L.forEach(({ o, rep }) => { if (!rep) return; o.updateWorldMatrix(true, false); o.getWorldPosition(p); const t = { x: p.x, y: p.y, z: p.z, h: rep.h, pine: rep.k === 'tree' && RT() < .3 }; if (rep.k === 'big') { t.sp = .9; near.push(t); } else (rep.k === 'bush' ? bs : near).push(t); });
  forest(near, 'near'); bushes(bs); }
T.hook = it => { if (it.rep) { wait.push(it); if (!wt) wt = setTimeout(plantWait, 400); } };
wait = T.list.filter(i => i.rep); plantWait();

/* ---------- 눈밭 재질 찾아서 계절 입히기 ---------- */
const FLOORC = [0xf1f5ff, 0xe8ecfa, 0xeef2ff], snowFloor = M.snowFloor; let gmesh = null;
function dressAll() {
  const vil = new Set(); const vm = g('MODELS') && g('MODELS').village; if (vm && vm.scene) vm.scene.traverse(o => { if (o.isMesh) vil.add(o.material); });
  const fl = new THREE.Color(), isC = (mt, h) => mt.color && mt.color.equals(fl.setHex(h));
  scene.traverse(o => { if (!o.isMesh || Array.isArray(o.material) || !o.material.isMeshStandardMaterial) return; const mt = o.material, q = o.geometry;
    if (vil.has(mt)) { dress(mt, 'tex'); return; }
    if (done.has(mt) && mt !== M.snow) return;
    if (mt === M.snow) { const pr = q.parameters || {}; if (q.type === 'CylinderGeometry' && pr.radiusTop > 9 || q.type === 'BoxGeometry' && pr.width > 9 && pr.depth > 20 || q.type === 'SphereGeometry' && o.scale.x > 20) o.material = snowFloor; return; }
    if (q.type === 'PlaneGeometry' && q.parameters.width === 1600) { mt.userData.sand = true; gmesh = o; dress(mt, 'floor'); return; }
    if (FLOORC.some(h => isC(mt, h)) && mt.roughness === 1 && !mt.transparent) dress(mt, mt.userData.cap ? 'cap' : 'floor'); else if (isC(mt, 0xfbf4ec) && o.isInstancedMesh) dress(mt, 'roof'); });
}
dress(M.snow, 'cap'); dress(snowFloor, 'floor'); dressAll(); let sweeps = 0;

/* ---------- 흩날리는 것: 꽃비 · 낙엽 · 반딧불이 ---------- */
const PRt = g('PR') || 1;
function drift(n, box, frag, blend, move, size) {
  const q = new THREE.BufferGeometry(), p = new Float32Array(n * 3), s = new Float32Array(n * 3); for (let i = 0; i < n * 3; i++) { p[i] = Math.random() * box; s[i] = Math.random(); } q.setAttribute('position', new THREE.BufferAttribute(p, 3)); q.setAttribute('aS', new THREE.BufferAttribute(s, 3));
  const u = { uT, uCam: { value: camera.position }, uK: { value: 0 }, uSz: { value: size * PRt } };
  const m = new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, blending: blend,
    vertexShader: `uniform float uT, uK, uSz; uniform vec3 uCam; attribute vec3 aS; varying vec3 vS; varying float vA;
void main(){ vec3 p = position; ${move} vec3 rel = mod(p - uCam + ${(box / 2).toFixed(1)}, ${box.toFixed(1)}) - ${(box / 2).toFixed(1)}; vec4 mv = viewMatrix * vec4(uCam + rel, 1.);
  gl_Position = projectionMatrix * mv; vS = aS; float on = step(aS.z, uK); gl_PointSize = on * min(26., uSz * (.6 + aS.x * .7) * 200. / max(1., -mv.z)); vA = on * smoothstep(${(box * .5).toFixed(1)}, ${(box * .3).toFixed(1)}, length(rel)) * smoothstep(1.2, 4., -mv.z); }`,
    fragmentShader: `uniform float uT; varying vec3 vS; varying float vA; void main(){ vec2 q = gl_PointCoord - .5; ${frag} }` });
  const o = new THREE.Points(q, m); o.frustumCulled = false; o.visible = false; scene.add(o); return { o, u };
}
const spin = `float a = uT * (1. + vS.x * 2.) + vS.y * 6.28, c = cos(a), s = sin(a); q = mat2(c, -s, s, c) * q; q.y /= .35 + .65 * abs(sin(uT * (1.3 + vS.y) + vS.x * 6.28)); `;
const fallMove = v => `p.y -= uT * (${v} + aS.x * .7); p.x += sin(uT * .7 + aS.y * 6.28) * 1.8 + uT * .7; p.z += cos(uT * .5 + aS.x * 6.28) * 1.6;`;
const nD = isTouch ? 500 : 1000;
const petals = drift(nD, 60, spin + `float d = length(q * vec2(1.5, 1.)) + max(0., q.y - .3) * smoothstep(.12, 0., abs(q.x)) * 2.; if (d > .46 || vA < .02) discard; gl_FragColor = vec4(mix(vec3(1., .62, .74), vec3(1., .82, .88), vS.x) * .95, vA);`, THREE.NormalBlending, fallMove('.55'), .75);
const leaves = drift(nD, 60, spin + `float d = length(q * vec2(1.7, 1.)); if (d > .47 || vA < .02) discard; vec3 k = vS.y < .4 ? vec3(.72, .13, .05) : vS.y < .75 ? vec3(.92, .60, .08) : vec3(.60, .30, .10); gl_FragColor = vec4(k * (abs(q.x) < .03 ? .7 : 1.), vA);`, THREE.NormalBlending, fallMove('.8'), 1.0);
const flies = drift(isTouch ? 90 : 160, 44, `float d = length(q), b = pow(.5 + .5 * sin(uT * (1. + vS.x) + vS.y * 60.), 3.); gl_FragColor = vec4(vec3(1.1, 1.6, .4) * smoothstep(.5, 0., d) * b * vA, 1.);`, THREE.AdditiveBlending, `p.x += sin(uT * .35 + aS.y * 6.28) * 3.; p.y += sin(uT * .5 + aS.x * 6.28) * 1.5; p.z += cos(uT * .3 + aS.z * 6.28) * 3.;`, .8);

/* ---------- 날짜대로 맞추기 ---------- */
const BY_DATE = false, WINTER = new Date(Date.UTC(2026, 0, 15)), inYear = md => { const [m, d] = String(md).split('-').map(Number); return new Date(Date.UTC(2026, m - 1, d, 12)); };
//   world: 지금 있는 월드의 계절 날짜 (null = 산타월드, 늘 한겨울)
let S = null, world = { spring: '4-9', summer: '7-20', autumn: '10-30' }[new URLSearchParams(location.search).get('season')] || null;
const when = () => world ? inYear(world) : BY_DATE ? T.kst() : WINTER, snowy0 = () => !world && T.on;   // 트리의 날엔 늘 하얀 눈밭
function apply() {
  const on = T.calc(); if (on !== T.on) { T.on = on; T.list.forEach(({ o }) => { o.visible = on; }); try { U.eval('heartsRehang()'); } catch (e) { console.error(e); } }
  S = yearAt(when()); if (snowy0()) S.snow = 1; SU.sSnow.value = S.snow;
  window.__seaPath && window.__seaPath.forEach(m => { m.visible = SU.sSnow.value > .05; m.material.opacity = Math.min(1, SU.sSnow.value * 1.3); }); root.visible = !on;
  SU.sSnow.value = S.snow; SU.sPetal.value = S.petal; SU.sDrop.value = S.drop; SU.sLeaf.value = S.leaf; SU.sBloom.value = S.bloom; SU.sBush.value = S.bush; SU.sRed.value = S.red; SU.sGrass.value.copy(S.grass); SU.sGreen.value.copy(S.green); SU.sCap.value.copy(S.cap); if (SNOWFALL) { SNOWFALL.value = S.fall; GLINT.value = .25 + .75 * S.snow; }
  petals.u.uK.value = S.petal; petals.o.visible = S.petal > .01; leaves.u.uK.value = S.drop; leaves.o.visible = S.drop > .01;
}
apply(); let tk = 0;
g('tickers').push((t, dt) => { uT.value = t; tk += dt; const fk = S.fire * (SUN ? Math.max(0, 1 - SUN.day * 2) : 1); flies.u.uK.value = fk; flies.o.visible = fk > .01;
  if (tk > 2) { tk = 0; apply(); if (sweeps < 40) { sweeps++; dressAll(); } } });   // 늦게 불러오는 구역도 입혀요
window.SEASON = { get now() { return S; }, yearAt, YEAR, SU, root, dress, plant: (list, to, set = 'near') => forest(list, set, to), bush: (list, to) => bushes(list, to),
  world(md) { world = md || null; apply(); return S; },
  // 이 자리에 눈이 남아 있나요? (발자국·뽀드득 소리)
  snowy: (x, z) => S.snow > .4 || KEEP.some(k => Math.hypot(x - k[0], z - k[1]) < k[2]) };
window.seasonPreview = day => { const m = /^(\d+)-(\d+)-(\d+)$/.exec(day || ''), k0 = new Date(Date.now() + 9 * 3600e3), off = m ? Date.UTC(+m[1], m[2] - 1, +m[3]) - Date.UTC(k0.getUTCFullYear(), k0.getUTCMonth(), k0.getUTCDate()) : 0; T.now = () => Date.now() + off; T.kst = () => new Date(Date.now() + off + 9 * 3600e3); world = m ? +m[2] + '-' + +m[3] : null; apply(); return S; };
})();
