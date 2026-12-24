// look.js: how light meets the venue. Every surface is shaded by hand here (no three.js lights): the baked light of lanterns, candles and sky, sharpened by the true lamps (relief, gloss), damp air, and a tone curve like the film's.
import * as THREE from 'three';
import { cubeTexture, Fn, Loop, Discard, abs, agxToneMapping, atan, attribute, cameraPosition, clamp, cross, dFdx, dFdy, dot, exp, float, fract, frontFacing, instanceIndex, inverseSqrt, int, ivec2, length, max, min, mix, normalWorld, normalize, positionWorld, pow, reflect, sRGBTransferOETF, select, sin, cos, smoothstep, sqrt, step, texture, textureLoad, uniform, uniformArray, uv, varying, vec2, vec3, vec4, vertexIndex } from 'three/tsl';

export const LIGHT_SCALE = 4;                     // baked light is stored as sqrt(light / 4) in 8 bits
export const U = {
  time: uniform(0), film: uniform(1), exposure: uniform(1.27),
  level: uniform(new THREE.Vector4(1, 1, 1, 1)),                      // lanterns, candles A, candles B, sky: how strongly each burns now
  zenith: uniform(new THREE.Vector3(.012, .028, .075)), horizon: uniform(new THREE.Vector3(.16, .15, .20)), glow: uniform(new THREE.Vector3(.36, .20, .15)), glowAt: uniform(new THREE.Vector3(-.559, 0, -.829)), ground: uniform(new THREE.Vector3(.02, .022, .026)),
  moon: uniform(new THREE.Vector3(.55, .62, .75)), moonAt: uniform(new THREE.Vector3(0, .182, -.983)), stars: uniform(.5), haze: uniform(.0045), mist: uniform(.03), airglow: uniform(1), lumpWatts: uniform(50)
};
let LAMPS = null;
export function lamps(list) {                     // [{at, color, watts, radius, group}], lanterns first
  U.lumpWatts.value = list.reduce((a, l) => a + l.watts, 0) / (4 * Math.PI ** 2);
  LAMPS = { n: list.length, count: uniform(list.length, 'int'), at: uniformArray(list.map(l => new THREE.Vector4(...l.at, l.watts / (4 * Math.PI ** 2)))), col: uniformArray(list.map(l => new THREE.Vector4(...l.color, l.radius))), list };
  return LAMPS;
}
const PI = Math.PI;
// ---- the last step: from light to screen. In the mirror's own picture (film = 0) light stays light
export const develop = c => { const v = sRGBTransferOETF(clamp(agxToneMapping(c, U.exposure), 0, 1)), k = dot(v, vec3(.2126, .7152, .0722)), w = mix(vec3(k), v, 1.18); return mix(c, clamp(pow(max(w, 0), vec3(1.32)).mul(1.10), 0, 1), U.film); };
export const hash = p => fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))).mul(43758.5453));
/** one small picture of noise that repeats: r, g = soft clouds at two seeds, b = fine grain, a = streaks. Cheaper and steadier than noise worked out for every pixel */
const grain = (() => {
  const n = 256, out = new Uint8Array(n * n * 4), rnd = s => { let v = s; return () => (v = (v * 48271) % 2147483647) / 2147483647; };
  const layer = (seed, base, oct, rough, sx = 1) => { const a = new Float32Array(n * n); let amp = 1, sum = 0; for (let o = 0; o < oct; o++) { const q = base << o, qx = Math.max(1, q * sx | 0), r = rnd(seed + o * 101), g = Float32Array.from({ length: q * qx }, r); for (let y = 0, i = 0; y < n; y++) { const fy = y * q / n, y0 = fy | 0, ty = fy - y0, wy = ty * ty * (3 - 2 * ty), y1 = (y0 + 1) % q; for (let x = 0; x < n; x++, i++) { const fx = x * qx / n, x0 = fx | 0, tx = fx - x0, wx = tx * tx * (3 - 2 * tx), x1 = (x0 + 1) % qx; a[i] += amp * ((g[y0 * qx + x0] * (1 - wx) + g[y0 * qx + x1] * wx) * (1 - wy) + (g[y1 * qx + x0] * (1 - wx) + g[y1 * qx + x1] * wx) * wy); } } sum += amp; amp *= rough; } let lo = 9, hi = -9; for (const v of a) { lo = Math.min(lo, v); hi = Math.max(hi, v); } return a.map(v => (v - lo) / (hi - lo)); };
  [layer(11, 4, 6, .55), layer(77, 4, 6, .5), layer(5, 32, 3, .7), layer(31, 4, 5, .55, .25)].forEach((l, c) => l.forEach((v, i) => { out[4 * i + c] = 255 * v; }));
  const t = new THREE.DataTexture(out, n, n, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
})();
export const cloud = p => texture(grain, p);        // p in repeats of the picture
// ---- the sky: a blue hour of our own (three colours and a glow where the sun went), stars, a moon
export const skyLight = d => {                    // without stars and moon: what lights and what is mirrored in rough things
  const h = max(d.y, 0), g = max(dot(normalize(vec3(d.x, 0, d.z).add(1e-5)), U.glowAt), 0);
  const base = mix(U.horizon, U.zenith, pow(smoothstep(0, .62, h), float(.7))); return base.add(U.glow.mul(pow(g, 5)).mul(exp(h.mul(-8)))).mul(mix(.35, 1, smoothstep(-.12, .02, d.y)));
};
/** the light a surface gets from the whole sky it looks into (soft) */
export const skyDiffuse = N => { const u = N.y.mul(.5).add(.5), g = max(dot(N, U.glowAt).mul(.5).add(.5), 0); return U.zenith.mul(u.mul(.95)).add(U.horizon.mul(u.mul(.55).add(.10))).add(U.glow.mul(g.mul(g).mul(.20))).add(U.ground.mul(u.oneMinus().mul(.6))); };
/** all lanterns as one far fire: for rock and trees */
export const lump = (P, N) => { const v = vec3(0, 5, 0).sub(P), d2 = dot(v, v); return vec3(1, .42, .16).mul(U.lumpWatts.div(d2.add(60)).mul(max(dot(N, v.mul(inverseSqrt(d2))), 0).mul(.85).add(.15)).mul(U.level.x)); };
// ---- damp air between the eye and a point: thin haze, thicker over the water, and the lanterns' glow in it is drawn by halos()
export const air = (c, P) => {
  const O = cameraPosition, v = P.sub(O), s = length(v), d = v.div(max(s, 1e-3));
  const y0 = O.y, y1 = P.y, dy = y1.sub(y0), k = float(.22), low = select(abs(dy).lessThan(.02), exp(y0.mul(k).negate()), exp(y0.mul(k).negate()).sub(exp(y1.mul(k).negate())).div(dy.mul(k).add(select(dy.lessThan(0), -1e-4, 1e-4)))).toVar();
  const thick = U.haze.mul(s).add(U.mist.mul(max(low, 0)).mul(s).mul(.35)), a = exp(thick.negate()); const far = skyLight(normalize(vec3(d.x, max(d.y, .06), d.z))).mul(.42);
  return c.mul(a).add(far.mul(a.oneMinus()));
};
const bend = (t, N, k = 1) => {                   // relief from a picture, without stored tangents
  const st = uv(), q0 = dFdx(positionWorld), q1 = dFdy(positionWorld), a = dFdx(st), b = dFdy(st), n = texture(t, st).xyz.mul(2).sub(1); const p1 = cross(q1, N), p0 = cross(N, q0), T = p1.mul(a.x).add(p0.mul(b.x)), B = p1.mul(a.y).add(p0.mul(b.y)); const m = max(dot(T, T), dot(B, B)), s = select(m.equal(0), float(0), inverseSqrt(max(m, 1e-20)));
  return normalize(T.mul(n.x.mul(s).mul(k)).add(B.mul(n.y.negate().mul(s).mul(k))).add(N.mul(n.z)));
};
export const env = { map: null, nodes: [], look(R) { const q = cubeTexture(this.map, R); this.nodes.push(q); return q; }, use(t) { this.nodes.forEach(q => { q.value = t; }); } };    // the hall as it is mirrored in gilt and lacquer: filled by main.js once the place stands
export const mode = { lite: false };              // lite: for headsets and telephones: the lamps are gathered in the points of a mesh, a pixel sees one direction; no sums along the look
/** o as in shade(). The baked light says how much, the gathered lamps say from where */
function shadeLite(o) {
  const P = positionWorld, N = o.N, M = o.M, V = normalize(cameraPosition.sub(P)), n0 = normalize(normalWorld);
  const from = varying(Fn(() => { const s = vec4(0).toVar(); Loop({ start: int(0), end: int(LAMPS.n), type: 'int', condition: '<' }, ({ i }) => { const L = LAMPS.at.element(i), v = L.xyz.sub(P), d2 = max(dot(v, v), .01), l = v.mul(inverseSqrt(d2)), e = L.w.div(d2.add(.04)), g = max(dot(n0, l), 0); s.addAssign(vec4(l.mul(g.add(.05)), g).mul(e)); }); return s; })());
  const l = normalize(from.xyz.add(1e-5)), a0 = clamp(o.rough, .14, 1), al = a0.mul(a0), F0 = mix(vec3(.04), o.albedo, o.metal), nv = clamp(dot(M, V), .05, 1), nl = max(dot(M, l), 0), ng = max(dot(N, l), 0), h = normalize(l.add(V)), nh = max(dot(M, h), 0), q = nh.mul(nh).mul(al.mul(al).sub(1)).add(1);
  let lampLight, skyVis; if (o.baked) { const b = o.baked, lv = U.level; lampLight = vec3(1, .40, .15).mul(b.x.mul(lv.x)).add(vec3(1, .47, .165).mul(b.y.mul(lv.y).add(b.z.mul(lv.z)).mul(.74))); skyVis = b.w.mul(.92).add(.085); } else { lampLight = vec3(1, .43, .16).mul(from.w.mul(.6)); skyVis = float(.55); }
  const r = o.through ? float(1) : clamp(nl.add(.35).div(ng.add(.35)), .4, 2), gl = al.mul(al).div(q.mul(q)).mul(.25).div(nl.mul(nv).mul(.8).add(.2)).mul(nl), F = F0.add(max(vec3(a0.oneMinus()), F0).sub(F0).mul(pow(nv.oneMinus(), 5))), R = reflect(V.negate(), M), mirror = env.map ? env.look(R).level(a0.sqrt().mul(6.9)).rgb : vec3(.05, .016, .008), open = smoothstep(.35, .85, skyVis).mul(smoothstep(.22, .70, R.y));
  return o.albedo.mul(o.metal).mul(lampLight).mul(a0.mul(.55).add(.12)).add(o.albedo.mul(o.metal.oneMinus()).mul(lampLight.mul(r).mul(o.through ? 5 : 1).add(skyDiffuse(M).mul(skyVis).mul(U.level.w).mul(o.through ? 2.4 : 1)))).add(lampLight.mul(F).mul(min(gl.div(ng.mul(.7).add(.3)), 14))).add(mix(mirror, skyDiffuse(R).mul(U.level.w.mul(1.5)), open).mul(F).mul(clamp(skyVis.mul(1.4).add(.12), 0, 1)));
}
/** the shading of a solid surface.  o: {albedo, rough, metal, N (true), M (with relief), baked (vec4: lanterns, candles A, candles B, sky) or null, through (light passes: petals, silk), wax} */
export function shade(o) {
  if (mode.lite) return shadeLite(o);
  const P = positionWorld, V = normalize(cameraPosition.sub(P)), N = o.N, M = o.M, a0 = clamp(o.rough, .06, 1), al = a0.mul(a0), F0 = mix(vec3(.04), o.albedo, o.metal), nv = clamp(dot(M, V), .02, 1);
  const sum = vec3(0).toVar(), spec = vec3(0).toVar();      // sum: the lamps' light on the bare form, on the relief, and from everywhere
  Loop({ start: int(0), end: LAMPS.count, type: 'int', condition: '<' }, ({ i }) => {
    const L = LAMPS.at.element(i), C = LAMPS.col.element(i), v = L.xyz.sub(P), d2 = max(dot(v, v), .0004), l = v.mul(inverseSqrt(d2)), e = L.w.div(d2.add(C.w.mul(C.w))), nl = dot(M, l), g = max(dot(N, l), 0), m = o.through ? abs(nl).mul(.6).add(.1) : max(nl, 0);
    sum.addAssign(vec3(o.through ? max(g, .25) : g, m, 1).mul(e));
    const h = normalize(l.add(V)), nh = max(dot(M, h), 0), vh = max(dot(V, h), 0), w = clamp(al.add(C.w.div(sqrt(d2)).mul(.35)), 0, 1), q = nh.mul(nh).mul(w.mul(w).sub(1)).add(1), D = al.mul(al).div(q.mul(q)), k = al.mul(.5).add(1e-4), G = float(.25).div(max(nl, 0).mul(k.oneMinus()).add(k).mul(nv.mul(k.oneMinus()).add(k)).add(1e-4)), Fr = F0.add(F0.oneMinus().mul(pow(vh.oneMinus(), 5)));
    spec.addAssign(C.xyz.mul(Fr).mul(D.mul(G).mul(max(nl, 0)).mul(e).mul(clamp(g.mul(9), 0, 1))));      // e = light / pi and D lacks its 1 / pi: together the light of a lamp
  });
  const up = o.through ? skyDiffuse(M).add(skyDiffuse(M.negate()).mul(.7)) : skyDiffuse(M); let lampLight, vis, skyVis;
  if (o.baked) {
    const b = o.baked, lv = U.level, warm = vec3(1, .40, .15).mul(b.x.mul(lv.x)).add(vec3(1, .47, .165).mul(b.y.mul(lv.y).add(b.z.mul(lv.z)).mul(.74))), A = sum.z.mul(.16).add(1e-3), r = clamp(sum.y.add(A).div(sum.x.add(A)), .3, 2.4);
    lampLight = warm.mul(r); vis = clamp(b.x.add(b.y).add(b.z).div(sum.x.add(.004)), 0, 1); skyVis = b.w.mul(.92).add(.085);
  } else { lampLight = vec3(1, .43, .16).mul(sum.y.mul(.6)); vis = float(.6); skyVis = float(.55); }
  const F = F0.add(max(vec3(a0.oneMinus()), F0).sub(F0).mul(pow(nv.oneMinus(), 5))), R = reflect(V.negate(), M); const mirror = env.map ? mix(env.look(R).level(a0.sqrt().mul(1.15).mul(6)).rgb, skyLight(R).mul(U.level.w.mul(1.5)), smoothstep(.35, .85, skyVis).mul(smoothstep(.22, .70, R.y))) : skyLight(R).mul(.3).add(vec3(.05, .016, .008)); const occ = clamp(skyVis.mul(1.4).add(vis.mul(.35)).add(.05), 0, 1);
  const diff = o.albedo.mul(o.metal.oneMinus()); const wax = o.wax ? vec3(1, .23, .045).mul(clamp(sum.z.mul(.0016), 0, .85)) : vec3(0); const leafgold = o.albedo.mul(o.metal).mul(lampLight).mul(a0.mul(.55).add(.12));      // rough metal gives back some of the light from everywhere
  return wax.add(leafgold).add(diff.mul(lampLight.mul(o.through && !o.wax ? 3.7 : 1).add(up.mul(skyVis).mul(U.level.w).mul(o.through ? 2 : 1)))).add(spec.mul(vis)).add(mirror.mul(F).mul(occ));
}
const plainN = two => { const n = normalize(normalWorld); return two ? select(frontFacing, n, n.negate()) : n; };
const finish = (m, c, alpha) => { m.fragmentNode = Fn(() => { if (alpha) Discard(alpha.lessThan(.5)); return vec4(develop(air(c(), positionWorld)), 1); })(); m.fog = false; m.lights = false; m.toneMapped = false; return m; };
/** the material of a mesh of the venue: src = what the GLB says, x = {baked: node or null, copies, tone} */
export function surface(src, x = {}) {
  const m = new THREE.NodeMaterial(); m.name = src.name; const two = src.side === THREE.DoubleSide; m.side = src.side; const ex = src.userData || {}, col = new THREE.Vector3(src.color.r, src.color.g, src.color.b), through = !!ex.through || /^(petal|blossom|leaf|candle_wax)/.test(src.name);
  const map = src.map && texture(src.map, uv()), orm = src.roughnessMap && texture(src.roughnessMap, uv()), alpha = map && src.alphaTest > 0 ? map.a : null;
  return finish(m, () => {
    let c = uniform(col); c = map ? map.rgb.mul(c) : vec3(c); if (x.tone) c = c.mul(x.tone); const N = plainN(two); const M = src.normalMap ? bend(src.normalMap, N) : N; let rough = orm ? orm.g.mul(src.roughness) : float(src.roughness); const metal = orm ? orm.b.mul(src.metalness) : float(src.metalness);
    if (ex.kind === 'page' && !through && !/boards|boat/.test(src.name)) { const d = smoothstep(.55, 1, N.y).mul(cloud(positionWorld.xz.mul(.9)).r.mul(.6).add(cloud(positionWorld.xz.mul(3.1)).b.mul(.4))).mul(.5); c = mix(c, vec3(.20, .165, .125), d); rough = clamp(rough.add(d.mul(.8)), 0, 1); }
    if (/terrace_stone|joint_moss/.test(src.name)) { const w = smoothstep(.62, .28, positionWorld.y.add(cloud(positionWorld.xz.add(positionWorld.y).mul(.17)).r.mul(.35))); c = c.mul(mix(vec3(1), vec3(.30, .34, .30), w)); rough = mix(rough, float(.16), w); }
    if (ex.floor) {      // the walked boards: pale where feet went, dark where damp stood, and a golden dance figure, half rubbed away
      const [x0, y0, w0, h0] = ex.floor.at, P = positionWorld, q = texture(ex.floor.map, vec2(P.x.sub(x0).div(w0), P.z.negate().sub(y0).div(h0).oneMinus())).rgb, on = smoothstep(1.88, 1.84, P.y), walk = mix(float(.3), q.r, on), fig = q.g.mul(on), damp = mix(float(.22), q.b, on), g = dot(c, vec3(.33)), w = smoothstep(.10, .85, walk.add(g.sub(.05).mul(1.5))), n = cloud(P.xz.mul(.21)).r;
      c = mix(c.mul(vec3(.60, .55, .50)), mix(c, vec3(.40, .30, .21).mul(g.mul(8).add(.25)).mul(.50), .30).mul(vec3(.84, .90, .88)), w); c = mix(c, c.mul(vec3(.42, .38, .36)), clamp(damp.sub(.10).mul(.75), 0, 1)); rough = clamp(rough.add(float(.5).sub(w).mul(.10)), .2, 1); const line = smoothstep(.47, .53, fig).mul(smoothstep(.20, .46, walk.oneMinus().mul(.55).add(n.mul(.55)))); c = mix(c, vec3(.50, .315, .095), line.mul(.30)); rough = mix(rough, float(.42), line.mul(.6));
    }
    const lit = shade({ albedo: c, rough, metal, N, M, baked: x.baked, through, wax: /wax/.test(src.name) && !/wood/.test(src.name) }); return src.emissiveMap ? lit.add(texture(src.emissiveMap, uv()).rgb.mul(src.emissiveIntensity * .6)) : lit;
  }, alpha);
}
/** bark and boughs of the near trees */
export function plant(src, baked) {
  const m = new THREE.NodeMaterial(); m.name = src.name; m.side = src.side; const leaf = src.alphaTest > 0, map = texture(src.map, uv()); if (leaf) m.alphaToCoverage = true;
  m.fragmentNode = Fn(() => { if (leaf) Discard(map.a.lessThan(.35)); const N = plainN(leaf), M = src.normalMap ? bend(src.normalMap, N) : N, k = baked ? baked.w : float(.6); return vec4(develop(air(map.rgb.mul(skyDiffuse(M).mul(leaf ? 1.25 : 1).mul(k).mul(U.level.w).add(lump(positionWorld, M))), positionWorld)), leaf ? clamp(map.a.mul(1.6).sub(.3), 0, 1) : float(1)); })(); m.fog = false; m.lights = false; m.toneMapped = false; return m;
}
/** granite: the baked page for the whole wall, a tiling scan for what the page is too coarse for */
export function rock(src, detail) {
  const m = new THREE.NodeMaterial(); m.name = src.name;
  return finish(m, () => { const P = positionWorld, N = plainN(false), M = src.normalMap ? bend(src.normalMap, N, 1.15) : N, a = src.map ? texture(src.map, uv()).rgb : attribute('color', 'vec4').rgb, sky = attribute('_light', 'vec4').w; let c = a, k = sky.mul(sky).mul(LIGHT_SCALE);
    if (src.map) { const w = pow(abs(N), vec3(4)), t = w.div(w.x.add(w.y).add(w.z)), g = (s, ch) => cloud(P.zy.mul(s))[ch].mul(t.x).add(cloud(P.xz.mul(s))[ch].mul(t.y)).add(cloud(P.xy.mul(s))[ch].mul(t.z)); c = c.mul(g(.31, 'b').sub(.5).mul(.55).add(g(1.7, 'r').sub(.5).mul(.35)).add(1)); }
    return c.mul(skyDiffuse(M).mul(k).mul(U.level.w).add(lump(P, M))); });
}
/** silk lit from inside: the picture holds ribs, weave and the place of the flame */
export function silk(src, glow) {
  const m = new THREE.NodeMaterial(); m.name = src.name; m.side = src.side; const lanterns = LAMPS.list.filter(l => !l.group).length;
  const heart = varying(Fn(() => { const c = vec3(0).toVar(), d = float(1e6).toVar(); Loop({ start: int(0), end: int(lanterns), type: 'int', condition: '<' }, ({ i }) => { const L = LAMPS.at.element(i).xyz, v = L.sub(positionWorld), q = dot(v, v), n = step(q, d); c.assign(mix(c, L, n)); d.assign(min(d, q)); }); return c; })());      // the flame inside: every lantern's own lamp is the nearest one
  return finish(m, () => { const N0 = plainN(false), N = src.normalMap ? bend(src.normalMap, N0, .6) : N0, V = normalize(cameraPosition.sub(positionWorld)), f = max(dot(N0, V), 0), t = uv(), skin = src.map ? texture(src.map, t).rgb : vec3(.42, .022, .010), e = src.emissiveMap ? texture(src.emissiveMap, t).rgb : vec3(1, .3, .1);
    const lum = dot(e, vec3(.4, .4, .2)), thin = pow(f, 1.5), rib = clamp(dot(N, N0).sub(.90).mul(9), .25, 1).mul(clamp(skin.r.div(.40), .30, 1.15)), near = length(cross(heart.sub(vec3(0, .05, 0)).sub(positionWorld), V)), spot = exp(near.mul(near).mul(-55)).mul(.62).add(exp(near.mul(near).mul(-420)).mul(1.1));
    const fire = mix(vec3(.42, .016, .004), vec3(.95, .105, .020), thin).mul(lum.mul(1.2).add(.28)).mul(thin.mul(1.05).add(.30)).mul(rib); return fire.add(vec3(1, .36, .10).mul(spot).mul(rib.mul(.6).add(.4))).mul(glow).add(skin.mul(skyDiffuse(N).mul(U.level.w).add(vec3(.05, .016, .006)))); });
}
/** paper with a light in it: the mesh carries its glow in its points */
export function ember(src) { const m = new THREE.NodeMaterial(); m.name = src.name; m.side = THREE.DoubleSide; return finish(m, () => attribute('color', 'vec4').rgb.mul(1.9).mul(sin(U.time.mul(5.3).add(positionWorld.x.mul(7))).mul(.05).add(1))); }
/** a flame: a small sheet that turns about its own upright axis to whoever looks; corner = its place on the sheet, seed = its own life */
export function flame() {
  const m = new THREE.NodeMaterial(); m.name = 'flame'; m.transparent = true; m.depthWrite = false; m.blending = THREE.AdditiveBlending; m.side = THREE.DoubleSide; const at = attribute('at', 'vec4'), q = attribute('position', 'vec3').xy;
  const seed = at.w, t = U.time, lean = sin(t.mul(2.3).add(seed.mul(41))).mul(.5).add(sin(t.mul(5.9).add(seed.mul(17))).mul(.28)).add(sin(t.mul(13.1).add(seed.mul(7))).mul(.12));
  m.positionNode = Fn(() => { const to = cameraPosition.sub(at.xyz), s = normalize(vec3(to.z, 0, to.x.negate())), h = q.y; return at.xyz.add(s.mul(q.x.mul(.017).add(lean.mul(h.mul(h)).mul(.004)))).add(vec3(0, h.mul(.062).mul(lean.mul(.06).add(1)).sub(.004), 0)); })();
  const p = varying(q); m.fragmentNode = Fn(() => {
    const y = p.y, w = pow(sin(clamp(y, 0, 1).pow(.62).mul(PI)), .85).mul(.62).add(.02), r = abs(p.x).div(w), body = smoothstep(1, .25, r).mul(smoothstep(0, .06, y)).mul(smoothstep(1, .86, y)), dark = smoothstep(.36, .10, y).mul(smoothstep(.55, .0, r)), blue = smoothstep(.22, .02, y).mul(smoothstep(1.05, .7, r));
    const c = mix(vec3(1, .36, .06), vec3(1, .72, .34), smoothstep(.1, .85, body)).mul(body.mul(5.2)).mul(dark.mul(.72).oneMinus()).add(vec3(.05, .12, .9).mul(blue).mul(.35)); return vec4(develop(c), 1);
  })(); m.fog = false; m.lights = false; m.toneMapped = false; return m;
}
/** the lanterns' glow in the damp air: soft round sheets that turn to the eye */
export function halos(list) {
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('at', new THREE.InstancedBufferAttribute(new Float32Array(list.flatMap(l => [...l.at, .75 + l.radius * 4.2])), 4)); g.instanceCount = list.length;
  const m = new THREE.NodeMaterial(); m.name = 'halo'; m.transparent = true; m.depthWrite = false; m.blending = THREE.AdditiveBlending; const at = attribute('at', 'vec4'), q = attribute('position', 'vec3').xy, to = normalize(cameraPosition.sub(at.xyz)), s = normalize(vec3(to.z, 0, to.x.negate())), u = cross(to, s); m.positionNode = at.xyz.add(to.mul(at.w.mul(.42))).add(s.mul(q.x.mul(at.w))).add(u.mul(q.y.mul(at.w))); const p = varying(q);
  m.fragmentNode = Fn(() => { const r = clamp(length(p), 0, 1), k = pow(r.oneMinus(), 2.4).mul(smoothstep(.10, .42, r)).mul(1.25); const near = smoothstep(.8, 3.2, length(cameraPosition.sub(at.xyz))); return vec4(vec3(.42, .13, .035).mul(k).mul(U.level.x).mul(U.airglow).mul(varying(near)).mul(U.film), 1); })(); m.fog = false; m.lights = false; const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = 8; o.name = 'halos'; return o;
}
export { texture, textureLoad, attribute, vertexIndex, instanceIndex, ivec2, int, varying, vec2, vec3, vec4, float, mix, uv, positionWorld, normalize, uniform, max, dot };
export const lampNodes = () => LAMPS;
/** how many of the lamps a pixel asks for gloss and relief (0 in the lake's mirror); returns the former number */
export const lampCount = n => { const v = LAMPS.count.value; if (!mode.lite) LAMPS.count.value = n; return v; };
/** a list of numbers, four to a vector, that main.js changes every frame; pick() reads the one with the given number */
export const fires = list => uniformArray(list);
export const pick = (node, id) => { const i = int(id.add(.5)), v = node.element(i.shiftRight(int(2))), k = i.bitAnd(int(3)); return select(k.equal(0), v.x, select(k.equal(1), v.y, select(k.equal(2), v.z, v.w))); };
