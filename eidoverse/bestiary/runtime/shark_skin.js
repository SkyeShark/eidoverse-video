// shark_skin.js: A SKIN OF TINY TEETH for any creature whose glb material says extras { bestiary: 'shark_skin' }. One material, one draw call: skin, eyes, gums and teeth
// share a page (their roughness tells them apart).
//   map            the skin's colour (sRGB) with its bars at the age the file names (extras.age)
//   normalMap      gill slits, furrows, folds, pores, muscle under the skin
//   roughnessMap   the PACK: R openness, G roughness, B the bars alone
//   uv1            centimetres along and round the animal: the fine tile of the skin's teeth lies on them, the same size everywhere, its rows from head to tail
//
// WHAT MAKES IT A SHARK AND NOT PLASTIC
//   * under water the skin hardly shines: light passes from water into skin, not from air (F0 0.0036 instead of 0.04). U.air 0 (in the sea) .. 1 (lifted out, wet: a broad shine);
//   * her head is peppered with fine dark pores (organs that feel weak currents) from the snout to behind the eyes: they are too small for any page, so they live in the tile's fourth channel, asked twice at two sizes and angles (U.pores 0 .. 1);
//   * the teeth are a grain, not a gloss: a tile made here (no file) gives pepper to the colour, a little slope and, seen from afar, only roughness;
//   * U.age 0 young, bars black .. 1 old, bars almost gone;
//   * thin rear edges of fins let light through (U.thin), a cheap wrap, nothing elsewhere;
//   * U.shine: the slime on the teeth gives her a broad, dull light along the back even under water: 0 none, 1 much;
//   * U.gape: a mouth nearly shut is a dark slit in which one guesses a few teeth: 0 shut (gums, teeth and lining lie in the shade of the lips) .. 1 wide open. uv1.x is negative there and says how deep. swim.js tells it;
//   * U.contrast: seen through water a shark is a dark back over a pale belly, more than her skin is in the hand: 1 as painted, 1.3 as the living ones look in the sea (the belly keeps its light, the back and the bars sink).
const THREE = globalThis.THREE;
const BAR_DARK = [0.40, 0.43, 0.46], TILE_CM = 6.4;

function grain(S = 256, seed = 7) {
    // staggered rows of small pointed scales, 1.6 mm apart, uneven; xy slope, z the pepper of light and dark, w how rough
    let a = seed;
    const rnd = () => { a = (a * 1664525 + 1013904223) >>> 0; return a / 4294967296; };
    const n = 40, h = new Float32Array(S * S), tone = new Float32Array(S * S), c = S / n;
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
        const x0 = (i + 0.5 * (j % 2) + 0.5 + 0.95 * (rnd() - 0.5)) * c, y0 = (j + 0.5 + 0.95 * (rnd() - 0.5)) * c, r = c * (0.38 + 0.34 * rnd()), k = 0.35 + 0.65 * rnd(), t = rnd() - 0.5;      // (uneven: rows that are too even read as cloth)
        for (let v = Math.floor(y0 - c); v <= y0 + c; v++) for (let u = Math.floor(x0 - c); u <= x0 + c * 1.3; u++) {
            const dx = (u + 0.5 - x0) / (r * (u + 0.5 > x0 ? 1.25 : 0.85)), dy = (v + 0.5 - y0) / r, d = dx * dx + dy * dy;
            if (d >= 1) continue;
            const q = ((v + S) % S) * S + ((u + S) % S), e = k * (1 - d) * (0.75 + 0.35 * dx) * (1 + 0.18 * Math.cos(dy * 9));
            if (e > h[q]) { h[q] = e; tone[q] = t; }
        }
    }
    // the pores: about a millimetre across, a pencil's thickness apart, never two that touch (fourth channel)
    const pore = new Float32Array(S * S), put = [];
    for (let i = 0; i < 4000 && put.length < 172; i++) {
        const x0 = rnd() * S, y0 = rnd() * S, r = 1.35 + 1.35 * rnd() ** 2, k = 0.55 + 0.45 * rnd(), wrap = (d) => { const q = Math.abs(d); return Math.min(q, S - q); };
        if (put.some((p) => Math.hypot(wrap(p[0] - x0), wrap(p[1] - y0)) < 12.5)) continue;
        put.push([x0, y0]);
        for (let v = Math.floor(y0 - r - 1); v <= y0 + r + 1; v++) for (let u = Math.floor(x0 - r - 1); u <= x0 + r + 1; u++) {
            const d = Math.hypot(u + 0.5 - x0, v + 0.5 - y0), e = k * Math.min(1, Math.max(0, r + 0.5 - d)), q = ((v + S) % S) * S + ((u + S) % S);
            if (e > pore[q]) pore[q] = e;
        }
    }
    const o = new Uint8Array(S * S * 4);
    for (let v = 0; v < S; v++) for (let u = 0; u < S; u++) {
        const q = v * S + u, at = (x, y) => h[((y + S) % S) * S + ((x + S) % S)];
        const gx = (at(u + 1, v) - at(u - 1, v)) * 0.9, gy = (at(u, v + 1) - at(u, v - 1)) * 0.9, l = Math.hypot(gx, gy, 1);
        o[4 * q] = 127.5 - 127.5 * gx / l;
        o[4 * q + 1] = 127.5 - 127.5 * gy / l;
        o[4 * q + 2] = Math.max(0, Math.min(255, 128 + 150 * (h[q] - 0.36) + 46 * tone[q]));
        o[4 * q + 3] = 255 * pore[q];
    }
    const t = new THREE.DataTexture(o, S, S, THREE.RGBAFormat);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.minFilter = THREE.LinearMipmapLinearFilter;
    t.magFilter = THREE.LinearFilter;
    t.generateMipmaps = true;
    t.anisotropy = 8;
    t.needsUpdate = true;
    return t;
}
let GRAIN = null;

export function sharkUniforms(opts = {}) {
    return { age: THREE.uniform(opts.age ?? 0.18), air: THREE.uniform(opts.air ?? 0.0), grain: THREE.uniform(opts.grain ?? 1.0), thin: THREE.uniform(opts.thin ?? 0.0), shine: THREE.uniform(opts.shine ?? 0.6), contrast: THREE.uniform(opts.contrast ?? 1.3), gape: THREE.uniform(opts.gape ?? 1.0), pores: THREE.uniform(opts.pores ?? 1.0), tint: THREE.uniform(new THREE.Color(opts.tint ?? 0xffffff)) };
}

export function sharkMaterial(src, U, opts = {}) {
    const { texture, uv, vec3, vec2, float, mix, normalMap, positionViewDirection } = THREE;
    GRAIN ??= grain();
    if (src.map) src.map.colorSpace = THREE.SRGBColorSpace;
    for (const t of [src.normalMap, src.roughnessMap]) if (t) t.colorSpace = THREE.NoColorSpace;
    for (const t of [src.map, src.normalMap, src.roughnessMap]) if (t) { t.anisotropy = 16; t.needsUpdate = true; }
    const st = uv(), pk = texture(src.roughnessMap, st), nt = texture(src.normalMap, st);
    const m = new THREE.MeshPhysicalNodeMaterial();
    // only the skin has teeth: eyes, gums and teeth are smooth
    const dry = pk.g.smoothstep(0.40, 0.50);
    const g = texture(GRAIN, uv(1).mul(1.0 / TILE_CM));
    const k0 = float(1.12 - (src.userData?.age ?? opts.fileAge ?? 0.18)), D = vec3(...BAR_DARK);
    const lay = (k) => mix(vec3(1.0), D, pk.b.mul(k).clamp(0.0, 1.0));
    let col = texture(src.map, st).rgb.mul(U.tint).mul(lay(float(1.12).sub(U.age))).div(lay(k0));
    // (the pale belly, about 0.45, stays where it is; eyes, gums and teeth too)
    col = mix(col, col.max(1e-4).div(0.45).pow(vec3(U.contrast)).mul(0.45), dry);
    // the back is peppered, the white belly is smooth (with the same pepper it looked like paper)
    const white = col.g.smoothstep(0.16, 0.42), rough = white.mul(-0.86).add(1.0);          // (the pores, too, are few on the white of the lower jaw)
    col = col.mul(g.b.sub(0.5).mul(0.72).mul(rough).mul(dry).mul(U.grain).add(1.0));
    const c1 = uv(1), turned = vec2(c1.x.mul(0.819).sub(c1.y.mul(0.574)), c1.x.mul(0.574).add(c1.y.mul(0.819)));
    const pit = g.a.add(texture(GRAIN, turned.mul(1.0 / (TILE_CM * 1.37))).a).min(1.0).mul(c1.x.smoothstep(26.0, 62.0).oneMinus()).mul(c1.x.smoothstep(1.0, 5.0)).mul(white.mul(c1.x.smoothstep(11.0, 19.0)).mul(-0.65).add(1.0)).mul(dry).mul(U.pores);
    col = col.mul(pit.mul(0.74).oneMinus());
    const shade = uv(1).x.mul(-0.01).clamp(0.0, 1.0).mul(U.gape.oneMinus()).mul(0.965).oneMinus();
    m.colorNode = col.mul(shade);
    const gn = vec2(g.x.mul(2.0).sub(1.0), g.y.mul(2.0).sub(1.0)).mul(dry).mul(U.grain).mul(rough.mul(0.18).add(0.08));
    const nn = nt.rgb.mul(2.0).sub(1.0);
    const n = normalMap(vec3(nn.xy.add(vec2(gn.x, gn.y.negate())), nn.z).normalize().mul(0.5).add(0.5));
    m.normalNode = n;
    // slopes finer than a picture point become roughness
    const rl = nn.length().min(1.0), dx = THREE.dFdx(n), dy = THREE.dFdy(n);
    const varN = rl.oneMinus().mul(0.8).add(dx.dot(dx).add(dy.dot(dy)).mul(0.3183).min(0.18));
    const wet = mix(pk.g.mul(U.shine.mul(-0.22).add(1.0)), pk.g.mul(0.62), U.air.mul(dry));
    m.roughnessNode = wet.pow(4.0).add(varN).pow(0.25).min(1.0);
    m.metalnessNode = float(0.0);
    m.aoNode = pk.r.mul(shade);
    // out of the water 0.04; in it 0.0036, gums and teeth more, the eye's clear dome next to nothing (it is as dense as the sea: one looks into a dark eye, not at a mirror)
    const eye = pk.g.smoothstep(0.09, 0.18).oneMinus();
    m.iorNode = mix(mix(mix(float(1.27), float(1.09), eye), U.shine.mul(0.17).add(1.128), dry), float(1.5), U.air);
    m.name = (src.name || 'shark') + '_shark_skin';
    m.side = THREE.FrontSide;
    return m;
}

// how well fed: the file holds a grown female (1); 0 a slim one, 2 a very heavy one. Once, when she is made: nothing of it is left to do in a frame
export function feed(o, weight) {
    const g = o.geometry, d = g?.attributes._heavier, p = g?.attributes.position;
    if (!d || weight == null || weight === 1) return;
    for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) + (weight - 1) * d.getX(i), p.getY(i) + (weight - 1) * d.getY(i), p.getZ(i) + (weight - 1) * d.getZ(i));
    p.needsUpdate = true;
}

export function dressShark(o, U, opts = {}) {
    feed(o, opts.weight);
    o.material = sharkMaterial(o.material, U, opts);
    o.castShadow = o.receiveShadow = true;
    o.frustumCulled = false;
    o.userData.bestiaryShark = true;
}
