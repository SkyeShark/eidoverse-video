// lizard_skin.js: AN ARMOUR OF SMALL PLATES for any creature whose glb material says extras { bestiary: 'lizard_skin' }. One material, one draw call: plates, soft skin, claws,
// eyes and the inside of the mouth share a page (their roughness tells them apart).
//   map            colour (sRGB), decided plate by plate
//   normalMap      plates, keels, beads, shields, and the grain of horn itself
//   roughnessMap   the PACK: R openness, G roughness, B height (0.5 = the plain skin, a millimetre of life = 1.0)
//   uv1            centimetres of life along the animal (0 at the snout) and round it (0 on the back's middle, + her left); under -5: no trunk; under -15: the inside of the mouth, and the second number says how much light tongue and jaw throw back onto it
//
// opts / U
//   gloss   0 dusty .. 1 as painted .. 1.5 freshly shed
//   dust    0 none .. 1: pale dust in the grooves and on whatever looks up
//   shed    0 none .. 1: old skin that still hangs on flank and tail in torn grey patches (made only when it is asked for: opts.shed)
//   regrown the place (centimetres of life behind the snout) from which the tail is one that grew again: plain grey brown, no bands (runtime/tail_off.js sets it; 1000: her own to the tip)
//   tint, dustColor
// opts only: coat false, micro false leave the clear layer or the grain for very near views out; microSize (metres of the file), microDepth
const THREE = globalThis.THREE;

export function lizardUniforms(o = {}) {
    return { gloss: THREE.uniform(o.gloss ?? 1.0), dust: THREE.uniform(o.dust ?? 0.0), shed: THREE.uniform(o.shed ?? 0.0), regrown: THREE.uniform(1000.0), tint: THREE.uniform(new THREE.Color(o.tint ?? 0xffffff)), dustColor: THREE.uniform(new THREE.Color(o.dustColor ?? 0xb9a58c)) };
}

export function lizardMaterial(src, U, opts = {}) {
    const { texture, uv, vec2, vec3, float, mix, normalMap, mx_noise_float } = THREE;
    if (src.map) src.map.colorSpace = THREE.SRGBColorSpace;
    for (const t of [src.normalMap, src.roughnessMap]) if (t) t.colorSpace = THREE.NoColorSpace;
    for (const t of [src.map, src.normalMap, src.roughnessMap]) if (t) { t.anisotropy = 16; t.needsUpdate = true; }
    const st = uv(), pk = texture(src.roughnessMap, st), nt = texture(src.normalMap, st).rgb.mul(2.0).sub(1.0);
    const m = new THREE.MeshPhysicalNodeMaterial();
    const eye = pk.g.smoothstep(0.16, 0.10);
    let slope = nt.normalize(), col = texture(src.map, st).rgb.mul(U.tint), rough = mix(mix(float(0.66), pk.g, U.gloss.clamp(0.0, 1.0)), pk.g.mul(0.78), U.gloss.sub(1.0).clamp(0.0, 1.0).mul(2.0)), ao = pk.r;
    {
        // a tail that grew again has no bands and no marks: one dull grey brown, a little darker above, every small scale only a shade lighter or darker than the next
        const q = uv(1), n0 = (k) => mx_noise_float(vec3(q.x.mul(k * 0.5), q.y.mul(k * 1.6), 3.0)), on = q.x.sub(n0(6.0).mul(0.22)).smoothstep(U.regrown, U.regrown.add(0.55)), print = pk.b.sub(0.5), n = (k, o) => mx_noise_float(vec3(q.x.mul(k), q.y.mul(k), o));
        const along = mx_noise_float(vec3(q.x.mul(1.3), q.y.mul(9.0), 17.0)).mul(0.6).add(mx_noise_float(vec3(q.x.mul(3.1), q.y.mul(21.0), 19.0)).mul(0.4)), side = q.y.abs().smoothstep(0.15, 1.45);      // fine dark streaks along it, where the old one had bands across
        const plain = mix(vec3(0.172, 0.142, 0.108), vec3(0.285, 0.248, 0.200), side).mul(along.mul(0.85).clamp(-0.55, 0.30).mul(side.mul(0.6).oneMinus())
            .add(print.mul(2.6)).add(n(9.0, 5.0).mul(0.12)).add(n(1.1, 8.0).mul(0.12)).add(1.0));
        col = mix(col, plain.mul(U.tint), on);
        rough = mix(rough, rough.mul(0.75).add(0.16), on);
        slope = mix(slope, vec3(slope.xy.mul(0.72), slope.z), on).normalize();
    }
    if (opts.shed) {
        // the old skin comes off in torn pieces, latest on the flanks and the tail: a thin milky film that still holds every plate's print; it tears along the grooves between the plates; a narrow bright edge, a line of shadow round it
        const q = uv(1), n = (k, o) => mx_noise_float(vec3(q.x.mul(k), q.y.mul(k), o)), print = pk.b.sub(0.5);
        const f = n(0.62, 3.1).mul(0.75).add(n(2.3, 7.7).mul(0.22)).add(print.mul(3.4)).add(q.y.abs().sub(0.75).mul(0.35)).add(q.x.sub(9.0).mul(0.012));
        const on = q.x.smoothstep(3.6, 4.6).mul(U.shed.smoothstep(0.0, 0.03)), e = f.sub(float(0.86).sub(U.shed.mul(1.1)));
        const old = e.smoothstep(0.0, 0.05).mul(on), edge = e.smoothstep(0.0, 0.03).sub(e.smoothstep(0.03, 0.10)).mul(on), under = e.smoothstep(-0.10, 0.0).sub(e.smoothstep(0.0, 0.02)).mul(on);
        const milk = print.smoothstep(-0.02, 0.09).mul(0.55).add(0.45).mul(n(5.0, 2.2).mul(0.35).add(1.0));       // thicker, so whiter, on the plates' high rear edges
        col = mix(col, col.mul(0.62).add(vec3(0.27, 0.262, 0.238).mul(milk)), old.mul(0.86)).add(edge.mul(0.07)).mul(under.mul(0.40).oneMinus());
        slope = mix(slope, vec3(slope.xy.mul(0.85), slope.z), old).normalize();
        rough = mix(rough, rough.mul(0.5).add(0.30), old);
    }
    const n = normalMap(slope.mul(0.5).add(0.5));
    let nn = n, coatN = n;
    if (opts.micro !== false) {
        // from very near the page's texels grow soft: there the horn's own grain takes over, pits and growth lines a sixth and a sixteenth of a millimetre wide, worked out from where a point lies on him at rest (so it goes with him);
        // it is gone long before it would be finer than a picture point. No texture.
        const size = opts.microSize ?? 0.00085, at = THREE.positionGeometry.div(size), px = THREE.fwidth(at).length();
        const near = px.smoothstep(0.13, 0.36).oneMinus().mul(eye.oneMinus());
        const g = mx_noise_float(at.mul(vec3(1.0, 1.0, 0.55))).mul(0.65).add(mx_noise_float(at.mul(2.7)).mul(0.35));                   // (longer along the body than across, as horn grows)
        const P = THREE.positionView, px1 = THREE.dFdx(P), py1 = THREE.dFdy(P), r1 = py1.cross(n), r2 = n.cross(px1), det = px1.dot(r1);
        const grad = r1.mul(THREE.dFdx(g)).add(r2.mul(THREE.dFdy(g))).mul(det.sign());
        const fine = det.abs().mul(n).sub(grad.mul(size * (opts.microDepth ?? 0.040))).normalize();
        nn = mix(n, fine, near).normalize();
        coatN = mix(n, fine, near.mul(0.30)).normalize();                                                                          // (the clear light stays whole: broken up by the grain it glittered like salt)
        col = col.mul(g.mul(0.08).mul(near).add(1.0));
    }
    m.normalNode = nn;
    // dust: in the low places, and a breath of it on whatever looks up
    const low = pk.b.smoothstep(0.545, 0.485), upw = THREE.normalWorldGeometry.y.smoothstep(-0.1, 0.8);
    const du = low.mul(0.75).add(0.25).mul(upw.mul(0.7).add(0.3)).mul(U.dust).mul(eye.oneMinus()).clamp(0.0, 1.0);
    m.colorNode = mix(col, vec3(U.dustColor), du.mul(0.62));
    // slopes finer than a picture point become roughness, so that far plates do not sparkle
    const rl = nt.length().min(1.0), dx = THREE.dFdx(n), dy = THREE.dFdy(n);
    const v = rl.oneMinus().mul(0.9).add(dx.dot(dx).add(dy.dot(dy)).mul(0.25).min(0.16)).mul(eye.oneMinus());
    m.roughnessNode = mix(rough.mul(1.18).add(du.mul(0.3)), pk.g, eye).pow(4.0).add(v).pow(0.25).clamp(0.04, 1.0);
    // a thin clear layer of horn over the satin: one small sharp light on every scale; none on soft skin, dust, old skin (all rougher in the pack), and the eye has its own gloss
    if (opts.coat !== false) {
        m.clearcoatNode = rough.smoothstep(0.26, 0.44).oneMinus().mul(eye.oneMinus()).mul(du.mul(0.85).oneMinus()).mul(U.gloss.clamp(0.0, 1.5).mul(0.72)).min(1.0);
        m.clearcoatRoughnessNode = pk.g.mul(0.50).pow(4.0).add(v.mul(0.8)).pow(0.25).clamp(0.07, 1.0);
        m.clearcoatNormalNode = coatN;
    }
    m.metalnessNode = float(0.0);
    // an open mouth in the sun is full of its own pink light, thrown back and forth: the engine has no such light, and the palate was a dark plate. So what reaches it from all round counts for more there (it goes with the scene's light: no glow at night)
    const q1 = uv(1), inside = q1.x.lessThan(-15.0).select(1.0, 0.0);
    m.aoNode = ao.mul(inside.mul(q1.y).mul(opts.mouthLight ?? 2.3).add(1.0));
    m.ior = 1.52;                                                  // horn
    m.name = (src.name || 'lizard') + '_plates';
    m.side = THREE.FrontSide;
    return m;
}

export function dressLizard(o, U, opts = {}) {
    o.material = lizardMaterial(o.material, U, opts);
    Object.defineProperty(o.material.userData, 'lizard', { value: U, enumerable: false });                       // (whoever changes her later finds the skin's numbers here)
    o.castShadow = o.receiveShadow = true;
    o.frustumCulled = false;
    o.userData.bestiaryLizard = true;
}
