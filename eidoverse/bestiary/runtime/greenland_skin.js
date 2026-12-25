// greenland_skin.js: A SKIN LIKE A RASP for a glb material that says extras { bestiary: 'greenland_skin' }. One material, one draw call: skin, eyes, gums, teeth and the crustacean share a page
// (their roughness tells them apart). After runtime/shark_skin.js, with her own tile, her own eyes and no bars.
//   map            colour (sRGB), painted as a lamp shows it: grey brown; the water makes the blue
//   normalMap      ripples, folds, scratches, scars, pores
//   roughnessMap   the PACK: R openness, G roughness, B free
//   uv1            centimetres along and round her: the rasp lies on them, the same size everywhere; inside the mouth minus (how deep)
//
// WHAT MAKES IT THIS ANIMAL
//   * single thorns, 2 to 3 mm apart and no two alike, each a hook whose point looks to the tail, dark on paler skin: a tile made here, no file. Near by one sees each of them, from a step away they are grain, farther off only roughness: she never shines like plastic;
//   * between them a frost of pale specks and dark ones, too small for any page (the tile's fourth channel, asked at two sizes);
//   * U.wet 0 (in the sea: light passes from water into skin, hardly a mirror) .. 1 (lifted out: every thorn carries its own point of light);
//   * the clear skin of an eye with a guest is clouded and scarred: U.hurt (x her left eye, y her right one) turns each from the healthy picture to the hurt one, both lie on the page;
//   * where she bends, her ripples stand up deeper on the inner side and smooth out on the outer one (U.curve, set from her joints by setBend: a dozen numbers a frame, no page of its own);
//   * a green shine deep in the pupil when a lamp stands near the eye that looks (U.glint 0 .. 1).
const THREE = globalThis.THREE;
const BEND = { from: 0.55, step: 0.25, n: 12 };                 // places along her, metres behind the snout, at which the bend is told
const LINE = [['head', 0.58], ['spine_2', 0.86], ['spine_1', 1.13], ['body', 1.40], ['tail_1', 1.657], ['tail_2', 1.925], ['tail_3', 2.182], ['tail_4', 2.415], ['tail_5', 2.637], ['tail_6', 2.855], ['tail_7', 3.07], ['fluke_1', 3.33], ['fluke_2', 3.57]];
const TILE_CM = 6.1, EYE = { x: 1580 / 2048, y: 1222 / 2048, w: 168 / 2048, step: 188 / 2048 };      // (where her eyes lie on the page: eye_L, eye_R below it)

function rasp(S = 256, n = 26, seed = 5) {
    let a = seed;
    const rnd = () => { a = (a * 1664525 + 1013904223) >>> 0; return a / 4294967296; };
    const c = S / n, h = new Float32Array(S * S), tone = new Float32Array(S * S);
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
        const x0 = (i + 0.5 * (j % 2) + 0.5 + 0.72 * (rnd() - 0.5)) * c, y0 = (j + 0.5 + 0.72 * (rnd() - 0.5)) * c, r = c * (0.14 + 0.20 * rnd() ** 1.6), k = 0.18 + 0.82 * rnd() ** 1.3;
        for (let v = Math.floor(y0 - c); v <= y0 + c; v++) for (let u = Math.floor(x0 - c); u <= x0 + 1.4 * c; u++) {
            const dx = u + 0.5 - x0, dy = v + 0.5 - y0, e = dx > 0 ? dx / (1.7 * r) : dx / (0.8 * r), w = r * Math.min(1.2, Math.max(0.25, 1 - 0.55 * dx / (1.7 * r))), d = e * e + (dy / w) ** 2;
            if (d >= 1) continue;
            const q = ((v + S) % S) * S + ((u + S) % S), b = 1 - d, z = k * b ** 0.8 * (0.55 + 0.55 * Math.max(-1, Math.min(1, e))) * r;
            if (z > h[q]) h[q] = z;
            tone[q] = Math.max(tone[q], k * Math.sqrt(b));
        }
    }
    // frost and pepper: soft uneven specks of one to three millimetres
    const speck = new Float32Array(S * S);
    for (let i = 0; i < 520; i++) {
        const x0 = rnd() * S, y0 = rnd() * S, r = 1.6 + 5.2 * rnd() ** 2, k = (rnd() < 0.62 ? 1 : -0.9) * (0.35 + 0.65 * rnd()), t = rnd() * 6.283, sx = 0.65 + 0.7 * rnd();
        for (let v = Math.floor(y0 - 2 * r); v <= y0 + 2 * r; v++) for (let u = Math.floor(x0 - 2 * r); u <= x0 + 2 * r; u++) {
            const dx = u + 0.5 - x0, dy = v + 0.5 - y0, p = (dx * Math.cos(t) + dy * Math.sin(t)) * sx, q = (-dx * Math.sin(t) + dy * Math.cos(t)) / sx, d = (p * p + q * q) / (r * r);
            if (d < 4) speck[((v + S) % S) * S + ((u + S) % S)] += k * Math.exp(-d * 1.6);
        }
    }
    const o = new Uint8Array(S * S * 4), at = (x, y) => h[((y + S) % S) * S + ((x + S) % S)];
    for (let v = 0; v < S; v++) for (let u = 0; u < S; u++) {
        const q = v * S + u, gx = (at(u + 1, v) - at(u - 1, v)) * 0.55, gy = (at(u, v + 1) - at(u, v - 1)) * 0.55, l = Math.hypot(gx, gy, 1);
        o[4 * q] = 127.5 - 127.5 * gx / l;
        o[4 * q + 1] = 127.5 - 127.5 * gy / l;
        o[4 * q + 2] = 255 * Math.min(1, tone[q]);
        o[4 * q + 3] = Math.max(0, Math.min(255, 127.5 + 105 * speck[q]));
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
let RASP = null;

export function greenlandUniforms(opts = {}) {
    const h = whoHasOne(opts);
    return { wet: THREE.uniform(opts.wet ?? 0.0), rasp: THREE.uniform(opts.rasp ?? 1.0), gape: THREE.uniform(opts.gape ?? 1.0), glint: THREE.uniform(opts.glint ?? 0.35), hurt: THREE.uniform(new THREE.Vector2(...h)), tint: THREE.uniform(new THREE.Color(opts.tint ?? 0xffffff)), curve: THREE.uniformArray(new Array(BEND.n).fill(0), 'float'), parasite: h };
}

// the crustacean on the eye: opts.guest false (nobody there, both eyes clear), opts.parasite 'left' | 'right' | 'both' | 'none', or by the individual's seed: most on one eye, some on both, few on none -> [her left eye, her right eye] 0 or 1
export function whoHasOne(opts = {}) {
    if (opts.guest === false) return [0, 0];
    const w = { left: [1, 0], right: [0, 1], both: [1, 1], none: [0, 0] }[opts.parasite];
    if (w) return w;
    let s = ((opts.seed ?? 1) * 2654435761) >>> 0;
    s ^= s >>> 15;
    s = Math.imul(s, 2246822519) >>> 0;
    s ^= s >>> 13;
    const r = (s >>> 0) / 4294967296;
    return r < 0.34 ? [1, 0] : r < 0.68 ? [0, 1] : r < 0.92 ? [1, 1] : [0, 0];
}

export function greenlandMaterial(src, U) {
    const { texture, uv, vec3, vec2, float, mix, normalMap, step } = THREE;
    RASP ??= rasp();
    if (src.map) src.map.colorSpace = THREE.SRGBColorSpace;
    for (const t of [src.normalMap, src.roughnessMap]) if (t) t.colorSpace = THREE.NoColorSpace;
    for (const t of [src.map, src.normalMap, src.roughnessMap]) if (t) { t.anisotropy = 16; t.needsUpdate = true; }
    const m = new THREE.MeshPhysicalNodeMaterial();
    // each eye: the healthy picture or the hurt one
    const raw = uv(), inX = step(EYE.x, raw.x).mul(step(raw.x, EYE.x + EYE.w)), inL = step(EYE.y, raw.y).mul(step(raw.y, EYE.y + EYE.w)), inR = step(EYE.y + EYE.step, raw.y).mul(step(raw.y, EYE.y + EYE.step + EYE.w));
    const st = vec2(raw.x, raw.y.add(inX.mul(inL.mul(U.hurt.x).sub(inR.mul(U.hurt.y.oneMinus()))).mul(EYE.step)));
    const pk = texture(src.roughnessMap, st), nt = texture(src.normalMap, st);
    const skin = pk.g.smoothstep(0.48, 0.54), c1 = uv(1);
    const g = texture(RASP, c1.mul(1.0 / TILE_CM));
    const turned = vec2(c1.x.mul(0.819).sub(c1.y.mul(0.574)), c1.x.mul(0.574).add(c1.y.mul(0.819)));
    const g2 = texture(RASP, turned.mul(1.0 / (TILE_CM * 2.3)));
    let col = texture(src.map, st).rgb.mul(U.tint);
    // the nose is rubbed bare: no whole thorn there; fewer round the eye and on the lips (the page is smoother there)
    const bare = pk.g.smoothstep(0.60, 0.68).mul(c1.x.smoothstep(3.0, 16.0).mul(0.85).add(0.15)).mul(skin).mul(U.rasp);
    const speck = g.a.sub(0.5).add(g2.a.sub(0.5).mul(1.3));
    col = col.mul(speck.mul(0.62).mul(skin).mul(U.rasp).add(1.0).max(0.25)).mul(g.b.mul(-0.40).add(0.05).mul(bare).add(1.0));
    const shade = c1.x.mul(-0.01).clamp(0.0, 1.0).mul(U.gape.oneMinus()).mul(0.965).oneMinus();
    m.colorNode = col.mul(shade);
    const gn = vec2(g.x.mul(2.0).sub(1.0), g.y.mul(2.0).sub(1.0)).mul(bare).mul(1.05);
    const nn = nt.rgb.mul(2.0).sub(1.0);
    // pressed on the inner side of a bend (its share of shortening: curvature times the way from her middle), stretched on the outer one
    const at = c1.x.mul(0.01).sub(BEND.from).div(BEND.step).clamp(0.0, BEND.n - 1.001), i0 = at.floor(), kv = mix(U.curve.element(THREE.int(i0)), U.curve.element(THREE.int(i0.add(1.0))), at.fract());
    const press = THREE.positionGeometry.x.mul(kv), fold = press.mul(9.0).add(1.0).clamp(0.35, 2.8).mul(skin).add(skin.oneMinus());
    const n = normalMap(vec3(nn.xy.mul(fold).add(vec2(gn.x, gn.y.negate())), nn.z).normalize().mul(0.5).add(0.5));
    m.normalNode = n;
    // slopes finer than a picture point become roughness
    const rl = nn.length().min(1.0), dx = THREE.dFdx(n), dy = THREE.dFdy(n);
    const varN = rl.oneMinus().mul(0.8).add(dx.dot(dx).add(dy.dot(dy)).mul(0.3183).min(0.18));
    const wet = mix(pk.g, pk.g.mul(g.b.mul(-0.28).add(0.62)), U.wet.mul(skin));
    m.roughnessNode = wet.pow(4.0).add(varN).pow(0.25).min(1.0);
    m.metalnessNode = float(0.0);
    m.aoNode = pk.r.mul(shade);
    // out of the water 0.04; in it next to nothing, the eye's clear dome least of all
    const eye = pk.g.smoothstep(0.09, 0.18).oneMinus();
    m.iorNode = mix(mix(mix(float(1.27), float(1.10), eye), float(1.16), skin), float(1.5), U.wet);
    // the pupil answers a lamp that stands beside the one who looks
    const mid = vec2(EYE.x + EYE.w * 0.5, EYE.y + EYE.w * 0.5), q = vec2(raw.x, raw.y.sub(inR.mul(EYE.step))).sub(mid).div(EYE.w * 0.5), pupil = q.length().smoothstep(0.10, 0.19).oneMinus().mul(inX).mul(inL.add(inR).min(1.0));
    const facing = THREE.normalView.dot(THREE.positionViewDirection).max(0.0).pow(5.0), hurt = inL.mul(U.hurt.x).add(inR.mul(U.hurt.y));
    m.emissiveNode = vec3(0.05, 0.42, 0.27).mul(pupil).mul(facing).mul(U.glint).mul(hurt.mul(-0.75).add(1.0));
    m.name = (src.name || 'greenland') + '_greenland_skin';
    m.side = THREE.FrontSide;
    return m;
}

// dress the mesh; her own joints tell the guests (scale 0: gone) and, once a frame, how she bends
export function dressGreenland(o, U, bones = null) {
    o.material = greenlandMaterial(o.material, U);
    o.castShadow = o.receiveShadow = true;
    o.frustumCulled = false;
    o.userData.bestiaryShark = true;
    const own = bones ?? Object.fromEntries((o.skeleton?.bones ?? []).map((b) => [b.name, b]));
    setGuests(U, own);
    const before = o.onBeforeRender;
    o.onBeforeRender = function (...a) { before?.apply(this, a); setBend(U, own); };
}

export function setGuests(U, bones, which = null) {
    if (which) U.parasite = Array.isArray(which) ? which : whoHasOne({ parasite: which });
    U.hurt.value.set(...U.parasite);
    for (const [k, v] of [['guest_L', U.parasite[0]], ['guest_R', U.parasite[1]]]) if (bones[k]) bones[k].scale.setScalar(v ? 1 : 1e-4);
}

// how far she bends at every place, out of her joints as they stand: once a frame. + where her left side is the inner one
export function setBend(U, bones) {
    const P = LINE.map(([n]) => bones[n]).map((b) => b && new THREE.Vector3().setFromMatrixPosition(b.matrixWorld));
    if (P.some((p) => !p)) return;
    const up = new THREE.Vector3(0, 1, 0).transformDirection(bones.body.matrixWorld), K = [];
    for (let i = 1; i + 1 < P.length; i++) {
        const a = P[i].clone().sub(P[i - 1]), b = P[i + 1].clone().sub(P[i]), l = 0.5 * (a.length() + b.length());
        a.normalize(), b.normalize();
        K.push([LINE[i][1], Math.asin(Math.max(-1, Math.min(1, a.clone().cross(b).dot(up)))) / l]);
    }
    for (let q = 0; q < BEND.n; q++) {
        const s = BEND.from + BEND.step * q;
        let i = 0;
        while (i + 2 < K.length && K[i + 1][0] < s) i++;
        const [s0, k0] = K[i], [s1, k1] = K[i + 1], f = Math.max(0, Math.min(1, (s - s0) / (s1 - s0)));
        U.curve.array[q] = -(k0 + (k1 - k0) * f);
    }
}
