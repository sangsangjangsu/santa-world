// 🐱 모자를 벗은 모닥냥 (2027-01-02) — 봄·여름·가을 나라에서 맞아 주는 친구. 사용자 요청: 다이노걸은 무대와 광장에서만, 계절 나라에는 모자 없는 모닥냥
//   const cat = SEASON_CAT(X, { root, BX, at, way: [[x, z], …], h, say: […], greet })
//   cat.tick(t, dt) 매 프레임 · cat.near() 인사할 만큼 가까운가 · cat.hello() 인사하기 · cat.g 그룹(로컬 좌표) · cat.ready
//   모델(models/cat.glb)의 산타 모자를 머리 모양으로 눌러 붙이고 털색으로 칠해요. 원본 모델은 바꾸지 않아요.
(() => {
'use strict';
const DOME = .075;                        // 정수리 봉긋한 높이
let cache = null;
function bare(src) {                     // 모자 꼭짓점 → 둥근 정수리 + 털색
  if (cache) return cache; let mesh = null; src.scene.traverse(o => { if (o.isMesh && !mesh) mesh = o; });
  const g0 = mesh.geometry, p = g0.attributes.position, u = g0.attributes.uv, N = p.count, im = mesh.material.map.image, c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0); const px = x.getImageData(0, 0, c.width, c.height).data;
  const pos = new Float32Array(N * 3), nor = new Float32Array(N * 3), cl = new Float32Array(N * 3), hat = new Float32Array(N), fur = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) { const X = p.getX(i), Y = p.getY(i), Z = p.getZ(i), k = (Math.min(c.height - 1, Math.max(0, u.getY(i) * c.height | 0)) * c.width + Math.min(c.width - 1, Math.max(0, u.getX(i) * c.width | 0))) * 4, r = px[k], q = px[k + 1]; pos.set([X, Y, Z], i * 3); nor.set([g0.attributes.normal.getX(i), g0.attributes.normal.getY(i), g0.attributes.normal.getZ(i)], i * 3); fur.set([r / 255, q / 255, px[k + 2] / 255], i * 3);
    if (Y > .26 && Z > -.36 && Math.hypot(X + .02, (Z - .3) * .9) < .62 && (q / r > .7 || q / r < .36) && r > 60 && !(Z > .76)) hat[i] = 1; }
  // 같은 자리 꼭짓점 묶기 + 이웃
  const key = new Map(), id = new Int32Array(N), rep = []; for (let i = 0; i < N; i++) { const k = [0, 1, 2].map(j => Math.round(pos[i * 3 + j] * 2e4)).join(); if (!key.has(k)) { key.set(k, rep.length); rep.push(i); } id[i] = key.get(k); }
  const M = rep.length, nb = Array.from({ length: M }, () => new Set()), ix = g0.index.array; for (let i = 0; i < ix.length; i += 3) for (let k = 0; k < 3; k++) { const a = id[ix[i + k]], b = id[ix[i + (k + 1) % 3]]; nb[a].add(b); nb[b].add(a); }
  const H = new Uint8Array(M); for (let i = 0; i < N; i++) if (hat[i]) H[id[i]] = 1;
  const q = new Float32Array(M * 3); rep.forEach((i, a) => { for (let j = 0; j < 3; j++) q[a * 3 + j] = pos[i * 3 + j]; });
  const ear = a => Math.abs(q[a * 3]) > .36 && q[a * 3 + 1] > .36;
  // 눈에 보이는 색이 섞인 자리까지 모자로: 정수리 면보다 위에 있거나 이웃이 거의 모자면 모자
  const CX = -.02, CZ = .31, RX = .42, RZ = .41, rho = a => Math.hypot((q[a * 3] - CX) / RX, (q[a * 3 + 2] - CZ) / RZ);
  for (let a = 0; a < M; a++) { const X = q[a * 3], Y = q[a * 3 + 1], Z = q[a * 3 + 2]; if (rho(a) < .93 && Y > .42 + .27 * (Z + .06) + .12 * (1 - rho(a)) && !(Math.abs(X) > .33) || Z < -.02 && Z > -.36 && Y > .46 && Math.abs(X - .04) < .2) H[a] = 1; }
  for (let it = 0; it < 4; it++) for (let a = 0; a < M; a++) { if (ear(a) && it) continue; let n = 0, h = 0; nb[a].forEach(b => { n++; h += H[b]; }); if (!H[a] && h > n * .62) H[a] = 1; else if (H[a] && h < n * .25) H[a] = 0; }
  const E = new Uint8Array(M); for (let a = 0; a < M; a++) if (!H[a] && !ear(a) && [...nb[a]].some(b => H[b])) E[a] = 1;   // 칠만 하는 테두리
  // 테두리에 꼭 맞는 막을 씌우고(라플라스) 그 위를 봉긋하게. 머리에 안 이어진 조각(방울)은 머릿속으로
  const L = [], seen = new Uint8Array(M); for (let a = 0; a < M; a++) { if (!H[a] || seen[a]) continue; const st = [a], co = []; let tied = false; seen[a] = 1; while (st.length) { const b = st.pop(); co.push(b); nb[b].forEach(d => { if (!H[d]) tied = true; else if (!seen[d]) { seen[d] = 1; st.push(d); } }); } if (tied && co.length > 20) L.push(...co); else if (co.length > 20) co.forEach(b => { q[b * 3] = CX; q[b * 3 + 1] = .2; q[b * 3 + 2] = CZ; }); }
  const nl = L.map(a => [...nb[a]]); for (let it = 0; it < 420; it++) L.forEach((a, i) => { const n = nl[i], w = it < 400 ? 1.75 : 1; let X = 0, Y = 0, Z = 0; for (const b of n) { X += q[b * 3]; Y += q[b * 3 + 1]; Z += q[b * 3 + 2]; } const k = 1 / n.length; q[a * 3] += (X * k - q[a * 3]) * w; q[a * 3 + 1] += (Y * k - q[a * 3 + 1]) * w; q[a * 3 + 2] += (Z * k - q[a * 3 + 2]) * w; });
  L.forEach(a => { const r = Math.min(1, rho(a)); q[a * 3 + 1] += DOME * (1 - r * r); });
  // 법선 다시 계산 (모자 자리와 테두리만)
  const nn = new Float32Array(M * 3), A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(); for (let i = 0; i < ix.length; i += 3) { const a = id[ix[i]], b = id[ix[i + 1]], d = id[ix[i + 2]]; A.fromArray(q, a * 3); B.fromArray(q, b * 3).sub(A); C.fromArray(q, d * 3).sub(A); B.cross(C); if (H[a] && H[b] && H[d] && B.y < 0) B.negate(); [a, b, d].forEach(k => { nn[k * 3] += B.x; nn[k * 3 + 1] += B.y; nn[k * 3 + 2] += B.z; }); }
  // 털색: 가까운 털 꼭짓점 색을 거리로 섞기
  const src_ = []; for (let i = 0; i < N; i++) { const a = id[i]; if (H[a] || E[a] || ear(a)) continue; const X = pos[i * 3], Y = pos[i * 3 + 1], Z = pos[i * 3 + 2]; if (Y < .1 || Z < -.3 || Z > .84) continue; const r = fur[i * 3], gg = fur[i * 3 + 1]; if (r < .35 || gg / r > .66 || gg / r < .3) continue; src_.push(i); }
  const paint = new Float32Array(M * 3); for (let a = 0; a < M; a++) { if (!H[a] && !E[a]) continue; let w = 0, s = [0, 0, 0]; for (const i of src_) { const d = (pos[i * 3] - q[a * 3]) ** 2 + (pos[i * 3 + 1] - q[a * 3 + 1]) ** 2 + (pos[i * 3 + 2] - q[a * 3 + 2]) ** 2, k = 1 / (d * d + 1e-5); w += k; for (let j = 0; j < 3; j++) s[j] += fur[i * 3 + j] * k; } for (let j = 0; j < 3; j++) paint[a * 3 + j] = s[j] / w; }
  const g = new THREE.BufferGeometry(); for (const k in g0.attributes) g.setAttribute(k, g0.attributes[k]); g.setIndex(g0.index);
  const sc = new THREE.Vector3(); for (let i = 0; i < N; i++) { const a = id[i]; if (H[a]) { for (let j = 0; j < 3; j++) pos[i * 3 + j] = q[a * 3 + j]; } if (H[a] || E[a]) { sc.fromArray(nn, a * 3).normalize().toArray(nor, i * 3); hat[i] = 1; for (let j = 0; j < 3; j++) cl[i * 3 + j] = paint[a * 3 + j]; } else hat[i] = 0; }
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('aFur', new THREE.BufferAttribute(cl, 3)); g.setAttribute('aHat', new THREE.BufferAttribute(hat, 1)); g.computeBoundingSphere();
  const m = new THREE.MeshLambertMaterial({ map: mesh.material.map, emissive: 0xffffff, emissiveMap: mesh.material.map, emissiveIntensity: .26 });
  m.onBeforeCompile = sh => { sh.vertexShader = 'attribute vec3 aFur; attribute float aHat; varying vec3 vFur; varying float vHat; varying vec3 vCp;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvFur = aFur; vHat = aHat; vCp = position;');
    sh.fragmentShader = 'varying vec3 vFur; varying float vHat; varying vec3 vCp; vec3 gFur;\n' + sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
 { float k = smoothstep(.0, .45, vHat); vec3 f = vFur / max(vHat, .05); f = f * f * (.305306011 * f + .682171111) + .012522878 * f; float st = smoothstep(-.1, .9, cos((vCp.x + .01) * 52.)) * smoothstep(.20, .14, abs(vCp.x + .01)) * smoothstep(.10, .42, vCp.z + .04 * sin(vCp.x * 40.)) ; f *= 1. - .34 * st; diffuseColor.rgb = mix(diffuseColor.rgb, f, k); gFur = diffuseColor.rgb; }`).replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance *= gFur;'); }; m.customProgramCacheKey = () => 'bareCat';
  return cache = { g, m };
}
window.SEASON_CAT_BARE = bare;
window.SEASON_CAT = function (X, o) {
  const P = X.P, root = o.root, BX = o.BX || 0, H = o.h || 1.25, way = o.way, ry0 = o.ry || 0, SAY = o.say || ['어서 와라냥~ 오늘은 모자를 벗었다냥!', '여기 바람 냄새가 정말 좋다냥', '같이 걸을래냥?'];
  const g = new THREE.Group(); g.name = 'seasonCat'; g.position.set(way[0][0], 0, way[0][1]); g.rotation.y = ry0; root.add(g);
  const C = { g, ready: false, hi: 0 }; let mx = null, cur = null, acts = {}, i = 0, w = 3, say = 0;
  const play = (n, f = .35, sp = 1) => { const a = acts[n]; if (!a) return; a.timeScale = sp; if (a === cur) return; a.reset().fadeIn(f).play(); if (cur) cur.fadeOut(f); cur = a; };
  function build() { const src = window.__ui.eval('MODELS').cat; if (!src) return; C.ready = true; try { const k = bare(src), m = THREE.SkeletonUtils.clone(src.scene); m.traverse(q => { if (q.isMesh) { q.geometry = k.g; q.material = k.m; q.frustumCulled = false; } }); m.scale.setScalar(H / 2); m.position.y = H / 2; g.add(m); mx = new THREE.AnimationMixer(m); src.animations.forEach(a => { acts[a.name] = mx.clipAction(a); }); play('Idle', 0); } catch (e) { console.warn('모닥냥', e); } }
  const dP = () => Math.hypot(P.pos.x - BX - g.position.x, P.pos.z - g.position.z);
  C.near = (r = 2.3) => !!mx && Math.abs(P.pos.y - g.position.y) < 2 && dP() < r;
  C.hello = () => { C.hi = 3.4; X.avPlay(X.player, 'Wave', .1); P.animLock = 1.6; P.animName = 'Wave'; X.showBubble(g, SAY[say++ % SAY.length], '모닥냥', 5); if (X.soundOn && X.AC) [4, 5, 7].forEach((n, k) => X.bell(X.NOTES[n % 8] * 1.5, X.AC.currentTime + k * .1, .1, 1)); };
  C.tick = (t, dt) => { if (!C.ready) build(); if (!mx) return; mx.update(dt); const p = g.position, d = dP(), walk = P.mode === 'walk', look = Math.atan2(P.pos.x - BX - p.x, P.pos.z - p.z); let want = g.rotation.y, go = false;
    if (C.hi > 0) { C.hi -= dt; want = look; play('Ask', .25); } else if (d < 3.4 && walk) { want = look; play('Idle'); } else if (way.length < 2) { want = d < 12 && walk ? look : ry0; play('Idle'); } else if (w > 0) { w -= dt; if (d < 12 && walk) want = look; if (w <= 0) i = (i + 1) % way.length; play('Idle'); }
    else { const dx = way[i][0] - p.x, dz = way[i][1] - p.z, l = Math.hypot(dx, dz); if (l < .2) w = 4 + Math.random() * 5; else { want = Math.atan2(dx, dz); let a = want - g.rotation.y; a = Math.atan2(Math.sin(a), Math.cos(a)); const s = Math.min(l, 1.25 * dt * Math.max(0, Math.cos(a))); p.x += Math.sin(want) * s; p.z += Math.cos(want) * s; go = true; play('Walk', .3); } }
    let a = want - g.rotation.y; a = Math.atan2(Math.sin(a), Math.cos(a)); g.rotation.y += a * Math.min(1, dt * (go ? 4 : 5)); const y = o.at(BX + p.x, p.z); if (y != null) p.y = y; };
  return C;
};
})();
