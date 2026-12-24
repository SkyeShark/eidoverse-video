// main.js: loads the venue, dresses it, and lets one stand in it. Everything adjustable from the address: ?level=desktop|pcvr|vr  &view=couple  &sky=night  &gl=1 (WebGL 2)  &num=1 (figures)  &scale=1 (pixels per screen pixel)
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { KTX2Loader } from 'three/addons/loaders/KTX2Loader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { DIM, START, VIEWS, WALK } from './place.js';
import * as K from './look.js';
import { Lake } from './water.js';
import { SKIES, dome, setSky, now as skyNow } from './sky.js';
import { Ground, Walker } from './walk.js';
import { forest } from './trees.js';
import { fireflies, mist, petals, steam } from './life.js';
const Q = new URLSearchParams(location.search), $ = s => document.querySelector(s), canvas = $('#view'), T0 = performance.now();
const headset = /OculusBrowser|Quest|Pico|Wolvic/i.test(navigator.userAgent), touch = matchMedia('(pointer: coarse)').matches && !headset, xrHere = !Q.has('noxr') && !!navigator.xr && await navigator.xr.isSessionSupported('immersive-vr').catch(() => false);
export const LEVEL = Q.get('level') || (headset || touch ? 'vr' : 'desktop'), LIGHTEST = LEVEL === 'vr';
const renderer = new THREE.WebGPURenderer({ canvas, antialias: true, forceWebGL: Q.has('gl') || headset || xrHere, multiview: true, powerPreference: 'high-performance' });
renderer.toneMapping = THREE.NoToneMapping; renderer.outputColorSpace = THREE.LinearSRGBColorSpace;      // our own surfaces write finished screen colours (look.js: develop)
const ratio = () => Q.has('scale') ? +Q.get('scale') : Math.min(devicePixelRatio, LIGHTEST ? 1.25 : 2); renderer.setPixelRatio(ratio()); renderer.setSize(innerWidth, innerHeight, false); await renderer.init();
const scene = new THREE.Scene(), rig = new THREE.Group(), camera = new THREE.PerspectiveCamera(58, innerWidth / innerHeight, .04, 3000); rig.add(camera); scene.add(rig); scene.matrixWorldAutoUpdate = true;
const bar = $('#bar i'), say = t => $('#say').textContent = t;
// ---- the lamps: lanterns first (they glow in the air), then the candles in two groups that never flicker together
const base = Q.get('models') || './models/', file = { desktop: 'venue_desktop', pcvr: 'venue_desktop', vr: 'venue_vr' }[LEVEL];
const info = await (await fetch(base + file + '.json')).json(), candleGroup = n => { const m = /candle_(\d+)/.exec(n); return m ? 1 + (((m[1] >> 1) + (m[1] & 1)) & 1) : 1; };
const L = info.lamps.map(l => ({ ...l, group: /candle/.test(l.name) ? candleGroup(l.name) : 0 })).sort((a, b) => a.group - b.group); K.mode.lite = Q.has('lite') ? Q.get('lite') !== '0' : LEVEL !== 'desktop'; K.lamps(L); setSky(SKIES[Q.get('sky')] ? Q.get('sky') : 'blue hour');
// ---- the hall as gilt and lacquer mirror it: one small picture all round from the middle of the stage, taken when everything hangs, and again when the sky changes
const cube = () => new THREE.CubeRenderTarget(128, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }), roundRT = cube(), dark = cube(), roundCam = new THREE.CubeCamera(.15, 3000, roundRT); roundCam.position.set(0, DIM.F + 1.7, 2.6); K.env.map = dark.texture;
const lookRound = () => { K.U.film.value = 0; const xr = renderer.xr.enabled; renderer.xr.enabled = false; K.env.use(dark.texture); roundCam.update(renderer, scene); K.env.use(roundRT.texture); renderer.xr.enabled = xr; K.U.film.value = 1; };
// ---- the models
const ktx = new KTX2Loader().setTranscoderPath('./lib/addons/libs/basis/').detectSupport(renderer), loader = new GLTFLoader().setKTX2Loader(ktx).setMeshoptDecoder(MeshoptDecoder); const progress = {}; const load = u => loader.loadAsync(u, e => { progress[u] = e.loaded / (e.total || 1); const v = Object.values(progress); bar.style.width = 100 * v.reduce((a, b) => a + b, 0) / v.length * .9 + '%'; });
const gltf = await load(base + file + '.glb'), place = gltf.scene, t1 = performance.now(); say('hanging the silk');
const glows = [], stat = { textures: new Set() };
const light = await fetch(base + file + '.light.bin').then(r => r.ok ? r.arrayBuffer() : null).catch(() => null), sheetTex = await ktx.loadAsync(base + file + '.sheet.ktx2').catch(() => null);
if (sheetTex) { sheetTex.channel = 1; sheetTex.colorSpace = THREE.NoColorSpace; }
const floorTex = info.floor ? await ktx.loadAsync(base + file + '.floor.ktx2').catch(() => null) : null; if (floorTex) { floorTex.colorSpace = THREE.NoColorSpace; floorTex.anisotropy = 4; }
const decode = v => v.mul(v).mul(K.LIGHT_SCALE), cache = new Map();
/** the baked light of things that are set many times: one texel a point and copy, in rows of 2048 */
const copyLight = (buf, row) => { const n = row.copies * row.points, h = Math.ceil(n / 2048), px = new Uint8Array(2048 * h * 4); px.set(new Uint8Array(buf, row.at, n * 4)); const t = new THREE.DataTexture(px, 2048, h, THREE.RGBAFormat); t.needsUpdate = true; stat.textures.add(t); const i = K.int(K.instanceIndex).mul(row.points).add(K.int(K.vertexIndex)); return K.textureLoad(t, K.ivec2(i.bitAnd(K.int(2047)), i.shiftRight(K.int(11)))); };
const shore = /^(lights__(pillar|silk|carved_stone|lantern_silk|old_brass)|boat__|land__)/;      // from the stage a headset sees only these mirrored
const small = /fallen|tail|knot|turn|nail|iron|cord|tea|glaze|table|stool|drip|wax/;      // not worth drawing a second time in the mirror
const dress = (root, info, light, sheetTex) => root.traverse(o => {
  if (!o.isMesh) return; const g = o.geometry, src = o.material, name = o.name; if (/^flame/.test(src.name)) { o.visible = false; return; } [src.map, src.normalMap, src.roughnessMap, src.emissiveMap].forEach(t => t && stat.textures.add(t)); const copies = o.isInstancedMesh; o.frustumCulled = true; o.matrixAutoUpdate = false; if (!small.test(name) && !/__(boards|joint|hall_floor|forged|candle|wick|tassel|fringe|jade|spill)/.test(name) && (!LIGHTEST || shore.test(name))) o.layers.enable(1);
  const kind = /^lantern_silk/.test(src.name) ? 'silk' : null, names = o.userData.things || o.parent.userData.things;
  if (kind && names) {      // lanterns: each has its own fire
    const list = Array.from({ length: Math.ceil(names.length / 4) }, () => new THREE.Vector4(1, 1, 1, 1)), id = copies ? K.varying(K.float(K.instanceIndex)) : K.varying(K.attribute('_id', 'float')); o.material = K.silk(src, K.pick(K.fires(list), id)); glows.push({ list, names }); return;
  }
  if (src.name === 'boat_light' && g.attributes.color) { o.material = cache.get('ember') || K.ember(src); cache.set('ember', o.material); return; }
  let baked = null; const row = copies && light && info.copies.find(q => q.name === name);
  if (row) { baked = decode(K.varying(copyLight(light, row))); }
  else if (g.attributes._light) { baked = K.varying(decode(K.attribute('_light', 'vec4'))); if (sheetTex && g.attributes.uv1) baked = baked.add(decode(K.texture(sheetTex, K.attribute('uv1', 'vec2')))); }
  if (src.name === 'hall_floor' && floorTex) src.userData.floor = { map: floorTex, at: info.floor };
  if (sheetTex) stat.textures.add(sheetTex); if (floorTex) stat.textures.add(floorTex);
  const vary = (o.userData.vary ?? o.parent.userData.vary ?? 0); const tone = copies ? (vary ? K.varying(K.hash(K.vec3(K.instanceIndex, 3, 7))).mul(2 * vary).add(1 - vary) : null) : g.attributes.color ? K.varying(K.attribute('color', 'vec4').x).mul(1) : null;
  const key = copies || baked ? null : src.name + !!tone; o.material = key && cache.get(key) || K.surface(src, { baked, copies, tone }); if (key) cache.set(key, o.material);
});
dress(place, info, light, sheetTex); scene.add(place);
// ---- levels by distance (?level=pcvr): the fine part while one is near it, the light one beyond; the mirror always takes the light one
let levels = null; if (LEVEL === 'pcvr') {
  const f2 = 'venue_vr', [g2, i2, l2, s2] = await Promise.all([load(base + f2 + '.glb'), fetch(base + f2 + '.json').then(r => r.json()), fetch(base + f2 + '.light.bin').then(r => r.arrayBuffer()), ktx.loadAsync(base + f2 + '.sheet.ktx2')]); s2.colorSpace = THREE.NoColorSpace; dress(g2.scene, i2, l2, s2); scene.add(g2.scene); const root = r => r.children.length === 1 && r.children[0].name === 'cafe_duet_venue' ? r.children[0] : r, far = Object.fromEntries(root(g2.scene).children.map(c => [c.name, c]));
  levels = root(place).children.filter(n => far[n.name]).map(near => { near.name += '_LOD0'; const f = far[near.name.slice(0, -5)]; f.name += '_LOD1'; const box = new THREE.Box3().setFromObject(near); near.traverse(o => { if (o.isMesh) o.layers.disable(1); }); f.traverse(o => { if (o.isMesh && o.layers.isEnabled(1)) o.userData.mirror = 1; }); return { near, far: f, box, on: null }; });
}
const REACH = { hall: 7, roof: 5, table: 5, clock: 6, lights: 4, boat: 9 }; const choose = p => { if (levels) for (const l of levels) { const d = l.box.distanceToPoint(p), r = REACH[l.near.name.slice(0, -5)] ?? 6, on = d < r * (l.on ? 1.15 : 1); if (on !== l.on) { l.on = on; l.near.visible = on; l.far.traverse(o => { if (o.isMesh) { if (on) o.layers.disable(0); else o.layers.enable(0); } }); } } };
// ---- flames
const fl = info.things.filter(t => t.base.endsWith('_flame')); if (fl.length) {
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('at', new THREE.InstancedBufferAttribute(new Float32Array(fl.flatMap((f, i) => [...f.at, (i * .61803) % 1])), 4)); g.instanceCount = fl.length;
  const m = new THREE.Mesh(g, K.flame()); m.name = 'flames'; m.frustumCulled = false; m.renderOrder = 9; m.layers.enable(1); scene.add(m);
}
// ---- the mountains, the trees on them
const lf = LIGHTEST ? 'vr' : 'game', landG = Q.has('noland') ? null : await load(base + 'land_' + lf + '.glb').catch(() => null); if (landG) {
  const landL = await fetch(base + 'land_' + lf + '.light.bin').then(r => r.arrayBuffer()), landI = await (await fetch(base + 'land_' + lf + '.json')).json(), rocks = {};
  landG.scene.traverse(o => { if (!o.isMesh) return; const src = o.material; o.layers.enable(1); o.matrixAutoUpdate = false; [src.map, src.normalMap].forEach(t => t && stat.textures.add(t)); if (/^(granite|ridge)/.test(src.name)) { o.material = rocks[src.name] ||= K.rock(src); return; } const row = landI.copies.find(q => q.name === o.name); let baked = null; if (row) { baked = decode(K.varying(copyLight(landL, row))); } o.material = K.plant(src, baked); }); scene.add(landG.scene);
  const F = await (await fetch(base + 'forest_' + lf + '.json')).json(); await Promise.all(Object.entries(F).map(async ([k, f]) => { const [a, b] = await Promise.all([ktx.loadAsync(base + f.a), ktx.loadAsync(base + f.n)]); a.colorSpace = THREE.SRGBColorSpace; b.colorSpace = THREE.NoColorSpace; a.anisotropy = 2; stat.textures.add(a).add(b); scene.add(forest(k, f.sheet, f.at, a, b, LIGHTEST ? 1 : 3)); }));
}
const sky = dome(), lake = new Lake({ scale: LIGHTEST ? .3 : .42, taps: LIGHTEST ? 4 : 7 }); scene.add(sky, lake.mesh);
scene.add(K.halos(L.filter(l => !l.group)));
const cups = ['rose_cup', 'jade_cup'].map((n, i) => { const t = info.things.find(t => t.base === n); return t ? [t.at[0], DIM.ZTOP + .062, t.at[2]] : [DIM.tx + (i ? .225 : -.235), DIM.ZTOP + .062, -DIM.ty + (i ? .02 : .10)]; });
scene.add(petals(LIGHTEST ? 90 : 180), mist(LIGHTEST ? 12 : 22), steam(cups), fireflies(LIGHTEST ? 16 : 26));
// ---- the fire's own life: every candle and lantern breathes by itself; the baked light follows its group
const wob = (t, s) => Math.sin(t * 2.1 + s * 9) * .35 + Math.sin(t * 5.3 + s * 23) * .28 + Math.sin(t * 11.7 + s * 41) * .2 + Math.sin(t * .67 + s * 5) * .5;
const full = L.map(l => l.watts / (4 * Math.PI ** 2)), lv = L.map(() => 1), seedOf = {}, big = L.findIndex(l => l.group) < 0 ? L.length : L.findIndex(l => l.group), eyeAt = new THREE.Vector3(); L.forEach((l, i) => seedOf[l.name.replace(/_light$/, '')] = i);
/** lanterns always give their gloss; of the candles only those within a few steps of the eye (their light on the walls is baked and stays) */
function burn(t) {
  const A = K.lampNodes(), g = [0, 0, 0], w = [0, 0, 0]; L.forEach((l, i) => { const s = l.group ? 1 + .075 * wob(t, i) : 1 + .012 * wob(t * .7, i); lv[i] = s; g[l.group] += s * l.watts; w[l.group] += l.watts; });
  if (K.mode.lite) L.forEach((l, i) => { A.at.array[i].w = full[i] * lv[i]; }); else {
    eyeAt.setFromMatrixPosition(camera.matrixWorld); let n = big; for (let i = 0; i < big; i++) A.at.array[i].w = full[i] * lv[i];
    L.slice(big).map((l, i) => [Math.hypot(l.at[0] - eyeAt.x, l.at[1] - eyeAt.y, l.at[2] - eyeAt.z), i + big]).filter(q => q[0] < 7.5).sort((a, b) => a[0] - b[0]).slice(0, 8).forEach(([d, i]) => { const l = L[i], x = Math.min(1, Math.max(0, (7.5 - d) / 2)); A.at.array[n].set(...l.at, full[i] * lv[i] * x * x * (3 - 2 * x)); A.col.array[n].set(...l.color, l.radius); n++; }); K.lampCount(n);
  }
  K.U.level.value.x = w[0] ? g[0] / w[0] : 1; K.U.level.value.y = 1 + .05 * wob(t, 3.1); K.U.level.value.z = 1 + .05 * wob(t, 8.7);
  for (const q of glows) q.names.forEach((n, i) => { const k = seedOf[n.split('.')[0].replace(/_silk$/, '')]; q.list[i >> 2].setComponent(i & 3, k === undefined ? 1 : lv[k]); });
}
const walker = new Walker({ rig, camera, canvas, renderer, scene, touch }); walker.ground = await fetch(base + file + '.nav').then(r => r.ok ? r.arrayBuffer() : null).then(b => b && new Ground(b)).catch(() => null);
const look = (name) => { const v = VIEWS[name]; walker.set(v.from, v.to); camera.fov = 2 * Math.atan(18 / v.lens * Math.min(1, innerHeight / innerWidth)) * 180 / Math.PI; camera.updateProjectionMatrix(); };
const free = () => { camera.fov = innerWidth < innerHeight ? 74 : 58; camera.updateProjectionMatrix(); }; if (VIEWS[Q.get('view')]) look(Q.get('view')); else { walker.set(START.at.map((c, i) => c + (i === 1 ? 1.62 : 0)), START.look); walker.free = false; free(); }
const headAt = new THREE.Vector3(); let clock = 0, last = 0, still = Q.has('still'), frames = 0;
function frame(ms) { const dt = Math.min(.1, (ms - last) / 1000 || 0); last = ms; if (!still) clock += dt; K.U.time.value = clock; burn(clock); if (!still) walker.step(dt); camera.updateMatrixWorld(true); if (levels) choose(headAt.setFromMatrixPosition(renderer.xr.isPresenting ? renderer.xr.getCamera().matrixWorld : camera.matrixWorld)); const vr = renderer.xr.isPresenting; if (lake.mesh.visible && (!LIGHTEST || frames % 2 === 0 || !vr)) lake.draw(renderer, scene, vr ? renderer.xr.getCamera() : camera, vr ? 112 : 0); renderer.render(scene, camera); frames++; }
addEventListener('resize', () => { renderer.setPixelRatio(ratio()); renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); });
say('letting the water settle'); await renderer.compileAsync(scene, camera).catch(e => console.warn(e)); lookRound(); lookRound(); frame(performance.now()); frame(performance.now()); bar.style.width = '100%';
$('#sky').onclick = () => { const n = Object.keys(SKIES); setSky(n[(n.indexOf(skyNow) + 1) % n.length]); lookRound(); };
if (Q.has('bare')) for (const e of ['#veil', '#tools', '#hint']) $(e).remove(); else { $('#veil').style.opacity = 0; setTimeout(() => $('#veil').remove(), 1700); $('#tools').classList.add('on'); } let told = 0; renderer.setAnimationLoop(t => { try { frame(t); } catch (e) { if (told++ < 3) console.error('frame: ' + (e.stack || e)); } });
// ---- how one moves here: said once, and again when asked
const hint = $('#hint'); if (hint) { hint.innerHTML = (touch ? 'Left side of the picture: walk. Right side: look round.' : 'W A S D or arrows: walk &middot; drag: look round &middot; Shift: faster &middot; Q, E: turn') + '<br>' + (xrHere ? 'Headset: press &ldquo;enter VR&rdquo;; push the stick forward (or pinch), aim, let go to step there; stick left or right turns.' : 'With a headset: open this page in its own browser and press &ldquo;enter VR&rdquo;.'); const show = s => { hint.style.opacity = 1; clearTimeout(show.t); show.t = setTimeout(() => { hint.style.opacity = 0; }, s * 1000); }; setTimeout(() => show(14), 1800); $('#how').onclick = () => show(14); }
// ---- a headset: stand on the stage, true to size
if (xrHere) { const b = $('#vr'); renderer.xr.enabled = true; renderer.xr.setReferenceSpaceType('local-floor'); renderer.xr.setFoveation(1); if (b) { b.hidden = false; b.onclick = async () => { const s = renderer.xr.getSession(); if (s) return s.end(); try { const n = await navigator.xr.requestSession('immersive-vr', { requiredFeatures: ['local-floor'], optionalFeatures: ['hand-tracking', 'layers', 'bounded-floor'] }); n.addEventListener('end', () => { b.textContent = 'enter VR'; }); await renderer.xr.setSession(n); b.textContent = 'leave VR'; } catch (e) { const h = $('#hint'); if (h) { h.textContent = 'The headset did not answer: ' + e.message; h.style.opacity = 1; } } }; } }
// ---- for measuring and for the curious
const count = () => { const i = renderer.info.render; return { triangles: i.triangles, draws: i.drawCalls, frame: i.frame }; };
/** what the pictures and pages take on the card, in megabytes */
const memory = () => { const seen = new Set(); let b = 0, n = 0; for (const t of stat.textures) { if (!t || seen.has(t)) continue; seen.add(t); n++; if (t.isCompressedTexture) b += t.mipmaps.reduce((a, m) => a + m.data.byteLength, 0); else if (t.image?.data) b += t.image.data.byteLength * (t.generateMipmaps ? 4 / 3 : 1); } let geo = 0; const gs = new Set(); scene.traverse(o => { if (!o.isMesh || gs.has(o.geometry)) return; gs.add(o.geometry); const q = new Set(); for (const a of Object.values(o.geometry.attributes)) { const arr = (a.isInterleavedBufferAttribute ? a.data.array : a.array); if (!q.has(arr.buffer)) { q.add(arr.buffer); geo += arr.byteLength; } } if (o.geometry.index) geo += o.geometry.index.array.byteLength; if (o.isInstancedMesh) geo += o.instanceMatrix.array.byteLength; }); const s = new THREE.Vector2(); renderer.getDrawingBufferSize(s); return { textures: b / 1e6, pictures: n, geometry: geo / 1e6, targets: (lake.rt.width * lake.rt.height * 12 + s.x * s.y * (4 + 8) * 4 + 128 * 128 * 6 * 8 * 4 / 3) / 1e6 }; };
/** one place, n frames: what the card needs for each (its own clock), what the processor needs, what is drawn */
async function measure(name, n = 160) { look(name); still = true; const g = [], c = [], I = renderer.info, timer = new THREE.GPUTimer(renderer); const wait = []; for (let i = -40; i < n; i++) { walker.yaw += Math.sin(i * .12) * .0016; walker.aim(); clock += 1 / 60; const t = performance.now(); timer.begin(); frame(t); const e = performance.now(); wait.push([i, timer.end()]); if (i >= 0) c.push(e - t); renderer.render(scene, camera); renderer.render(scene, camera);      /* two more, not counted: a card that idles between frames slows its clock and would look slower than it is */ if (wait.length > 2) { const [k, p] = wait.shift(), r = await p; if (k >= 0) g.push(r ? r.delta : NaN); } } for (const [k, p] of wait) { const r = await p; if (k >= 0) g.push(r ? r.delta : NaN); } const q = (a, p) => a.slice().sort((x, y) => x - y)[Math.min(a.length - 1, Math.floor(a.length * p))]; I.autoReset = false; I.reset(); lake.draw(renderer, scene, camera); const m = { draws: I.render.drawCalls, triangles: I.render.triangles }; I.reset(); renderer.render(scene, camera); const v = { draws: I.render.drawCalls, triangles: I.render.triangles }; I.reset(); I.autoReset = true; return { place: name, gpu_quiet: q(g, .1), gpu_median: q(g, .5), gpu_worst1: q(g, .99), cpu_median: q(c, .5), cpu_worst1: q(c, .99), view: v, mirror: m }; }
/** two eyes of a headset, one after the other, each its own picture w x h with 4 samples, and the lake's mirror once: what one frame costs this card */
async function stereo(name, w = 2064, h = 2208, n = 90) { look(name); still = true; const rt = [0, 1].map(() => new THREE.RenderTarget(w, h, { samples: 4, depthBuffer: true })), eye = [0, 1].map(i => { const c = new THREE.PerspectiveCamera(98, w / h, .05, 3000); return c; }), timer = new THREE.GPUTimer(renderer), g = [], I = renderer.info; for (let i = -10; i < n; i++) { clock += 1 / 72; K.U.time.value = clock; burn(clock); camera.updateMatrixWorld(true); eye.forEach((c, k) => { c.position.setFromMatrixPosition(camera.matrixWorld); c.quaternion.setFromRotationMatrix(camera.matrixWorld); c.translateX(k ? .032 : -.032); c.updateMatrixWorld(true); }); timer.begin(); if (i % 2 === 0) lake.draw(renderer, scene, camera, 112); eye.forEach((c, k) => { renderer.setRenderTarget(rt[k]); renderer.render(scene, c); }); renderer.setRenderTarget(null); const r = await timer.end(); if (i >= 0) g.push(r ? r.delta : NaN); } I.autoReset = false; I.reset(); renderer.setRenderTarget(rt[0]); renderer.render(scene, eye[0]); renderer.setRenderTarget(null); const v = { draws: I.render.drawCalls, triangles: I.render.triangles }; I.reset(); I.autoReset = true; rt.forEach(r => r.dispose()); g.sort((a, b) => a - b); return { median: g[g.length >> 1], worst: g[Math.floor(g.length * .99)], view: v }; }
const mirrorView = () => { lake.draw(renderer, scene, camera); renderer.render(scene, lake.cam); };
if (Q.has('num')) { const n = $('#num'); n.style.display = 'block'; let f0 = frames, t0 = performance.now(); setInterval(() => { const t = performance.now(), i = renderer.info.render, m = memory(); n.textContent = `${((frames - f0) / (t - t0) * 1000).toFixed(0)} frames a second\n${i.drawCalls} draws, ${(i.triangles / 1000).toFixed(0)}k triangles\n${m.textures.toFixed(0)} MB pages, ${m.geometry.toFixed(0)} MB meshes\n${LEVEL}, ${renderer.backend.isWebGPUBackend ? 'WebGPU' : 'WebGL 2'}`; f0 = frames; t0 = t; }, 1000); }
window.venue = { mirrorView, measure, stereo, memory, THREE, scene, camera, renderer, lake, look, lookRound, free, walker, frame, count, SKIES, setSky, WALK, VIEWS, info: { level: LEVEL, backend: renderer.backend.isWebGPUBackend ? 'WebGPU' : 'WebGL 2', load: performance.now() - T0, models: t1 - T0 }, still: v => { still = v; }, time: v => { clock = v; } , U: K.U, renderOnce: async (t = clock) => { clock = t; still = true; frame(performance.now()); } };
document.title = 'The pavilion on the lake'; window.ready = true;
