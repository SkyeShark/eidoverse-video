// horn_hide.js: HORN PLATES AND DRY HIDE for any creature whose glb material says extras { bestiary: 'horn_hide' }. One material a page: shell, scales, skin, claws, eyes and the inside of the
// mouth lie on it together (their roughness tells them apart).
//   map            his colour WITHOUT dust (sRGB)
//   normalMap      years on the plates, scales, folds
//   roughnessMap   the PACK: R openness, G roughness, B how much dust lies there on an ordinary day
//
// His numbers (opts of create, or live: U.dust.value = ..):
//   dust   0 washed clean .. 1 as he walks about .. 2 straight out of his burrow
//   tone   -1 pale, ochre .. 0 .. 1 dark slate
//   wear   0 as built .. 1 an old one: the years rubbed flat, the back dull and grey
//   wet    0 dry .. 1 rained on: darker, smoother, the dust gone to mud in the grooves
//   dustColor, tint
const THREE = globalThis.THREE;

export function hornUniforms(o = {}) {
    const u = THREE.uniform;
    return { dust: u(o.dust ?? 1.0), tone: u(o.tone ?? 0.0), wear: u(o.wear ?? 0.0), wet: u(o.wet ?? 0.0), tint: u(new THREE.Color(o.tint ?? 0xffffff)), dustColor: u(new THREE.Color(o.dustColor ?? 0xae987c)) };
}

export function hornMaterial(src, U) {
    const { texture, uv, vec3, float, mix, normalMap } = THREE;
    if (src.map) src.map.colorSpace = THREE.SRGBColorSpace;
    for (const t of [src.normalMap, src.roughnessMap]) if (t) t.colorSpace = THREE.NoColorSpace;
    for (const t of [src.map, src.normalMap, src.roughnessMap]) if (t) { t.anisotropy = 16; t.needsUpdate = true; }
    const st = uv(), pk = texture(src.roughnessMap, st), nt = texture(src.normalMap, st).rgb.mul(2.0).sub(1.0), m = new THREE.MeshPhysicalNodeMaterial();
    const eye = pk.g.smoothstep(0.24, 0.17), moist = pk.g.smoothstep(0.42, 0.34), dry = moist.oneMinus();                         // eye; eye, tongue and mouth together; everything else
    const up = THREE.normalWorldGeometry.y.smoothstep(0.15, 0.9), body = src.userData?.page === 'body' ? float(1.0) : float(0.0);
    // ---- his colour, blended as the eye sees it (as painted), then back to light
    const eyeSee = (c) => c.max(0.0).pow(vec3(1 / 2.2)), light = (c) => c.max(0.0).pow(vec3(2.2));
    let c = eyeSee(texture(src.map, st).rgb.mul(U.tint));
    const grey = c.dot(vec3(0.33, 0.45, 0.22)), t = U.tone;
    c = mix(c, c.mul(mix(vec3(1.0), mix(vec3(1.24, 1.13, 0.96), vec3(0.74, 0.77, 0.83), t.mul(0.5).add(0.5)), t.abs())), dry);
    // an old one: rubbed grey on the back, scratched
    const rub = U.wear.mul(up).mul(body);
    c = mix(c, vec3(grey.mul(0.55).add(0.20)).mul(vec3(1.02, 1.0, 0.97)), rub.mul(0.62));
    // dust where it lies; more of it also covers what looks up; rain takes it from the ridges and leaves it dark in the grooves
    const lies = pk.b.mul(U.dust.min(1.0)).add(pk.b.mul(0.5).add(up.mul(0.42)).mul(U.dust.sub(1.0).clamp(0.0, 1.0))).mul(mix(float(1.0), pk.r.oneMinus().mul(1.2).clamp(0.0, 1.0), U.wet)).mul(dry).clamp(0.0, 0.92);
    c = mix(c, eyeSee(vec3(U.dustColor)).mul(mix(float(1.0), float(0.62), U.wet)), lies);
    const wet = U.wet.mul(dry);
    c = c.mul(mix(float(1.0), float(0.66), wet));
    m.colorNode = light(c);
    // ---- the relief: flatter where he is rubbed, filled a little where the dust lies thick
    const flat = rub.mul(0.6).add(lies.mul(U.dust.sub(1.0).clamp(0.0, 1.0)).mul(0.35)).clamp(0.0, 0.8), slope = vec3(nt.xy.mul(flat.oneMinus()), nt.z).normalize(), n = normalMap(slope.mul(0.5).add(0.5));
    m.normalNode = n;
    // slopes finer than a picture point become roughness, so that far plates do not sparkle
    const rl = nt.length().min(1.0), dx = THREE.dFdx(n), dy = THREE.dFdy(n), v = rl.oneMinus().mul(0.9).add(dx.dot(dx).add(dy.dot(dy)).mul(0.25).min(0.16)).mul(eye.oneMinus());
    let r = pk.g.add(U.dust.sub(1.0).mul(pk.b).mul(0.22)).add(rub.mul(0.05));
    r = mix(r, mix(float(0.16), float(0.34), pk.g), wet.mul(0.8));
    r = mix(r, float(0.07), eye);
    m.roughnessNode = r.clamp(0.05, 1.0).pow(4.0).add(v).pow(0.25).clamp(0.05, 1.0);
    m.metalnessNode = float(0.0);
    m.aoNode = pk.r;
    m.ior = 1.50;                                                  // horn, dry skin
    m.name = (src.name || 'horn') + '_hide';
    m.side = THREE.FrontSide;
    return m;
}

export function dressHorn(o, U) {
    o.material = hornMaterial(o.material, U);
    o.castShadow = o.receiveShadow = true;
    o.frustumCulled = false;
    o.userData.bestiaryHorn = true;
    return U;
}

// (one set of numbers for everybody, for a scene that dresses its meshes itself)
let one = null;
export const dress = (o) => (o.material?.userData?.bestiary === 'horn_hide' ? dressHorn(o, (one ??= hornUniforms())) : null);
