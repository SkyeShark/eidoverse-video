// wet_coat.js: A SHORT DENSE COAT THAT CAN BE DRY, WET OR BOTH AT ONCE, AND THE BARE SKIN BESIDE IT, for any creature whose glb material says extras { bestiary: 'wet_coat' }.
//   map            the painted coat and skin (sRGB), dry
//   normalMap      hairs and skin, dry
//   roughnessMap   the PACK: R how open a place lies, G roughness, B the pile: 0 .. 0.18 bare skin (more = thinner: a web the sun shines through), 0.25 .. 1 hair, and in it how high a place stands on a WET LOCK:
//                  0.25 in the gap between two locks, 1 on a lock's crest. So the wet coat needs no maps of its own: its relief is this one channel.
//                  On bare skin the roughness also says where water stays when she is wet: over .46 leather, matt even when wet; under .34 (the eye, the lips' inside, a puddle at the bill's tip) a closed film that mirrors
//
// NUMBERS, all live (U.<name>.value):
//   wet      0 dry .. 1 just out of the water. Between: she is both at once. What dries first dries here first (the back's ridge, tufts, the cheeks), belly, limbs and tail last, with soft uneven borders
//   lamp     where the ultraviolet lamp stands (a direction in the world): the side turned to it glows most
//   ultraviolet   0 .. 1: under ultraviolet light brown fur glows blue-green; bill, feet and claws stay dark
//   air      1 in air; 0 under water, where neither fur nor skin mirrors (light passes from water into them, not from air)
//   waterline   the height of the water's surface in the world (metres): what lies under it is under water, what lies over it is not; -1000 none. Under water the hairs float apart again: no locks there
//   film     0 .. 1: how much of a wet coat lies under a sheet of water that mirrors as one smooth field (she swims: .85; on the bank 0); there no lock stands out
//   velvet   where the coat turns short (two places along the animal at rest, metres: from here on locks grow, from there on it is short pile that stays smooth when wet), or 0, 0: nowhere (the material's extras velvet)
//   drops    0 .. 1: beads of water that stand on wet leather and on the short hair of the head (opts.drops the share of places, by the material's page)
//   silver   0 .. 1: air her coat has carried down with it: under water it lies as a thin skin over the fur that throws all light back where one looks at it aslant (silver on neck, shoulder and every lock's flank), and small beads of it shine like metal
//   shut     0 .. 1: the nostrils' valves are closed: the holes in the bill are leather
//   leather  how dark this one's bill, webs and claws' beds are: they run from nearly black (.45) over slate (.62, hers) to pale mauve grey (1.6)
//   fleck    how much single tufts of the cards differ: golden ends, dark ones (the page underneath carries the same flecks painted)
//   through  the sun through thin skin; sheen, glow: the dry pile's edge light
// THE SAME NUMBERS DRIVE THE FUR CARDS (coat.js, opts.wetCoat): wet cards draw together to a point, lie close, sink into the dark and shine.
const THREE = globalThis.THREE;
const PILE_SPEC = 0.10, NV_MIN = 1.0e-3;

export function wetCoatUniforms(opts = {}, U = {}) {
    const u = (v) => THREE.uniform(v);
    return {
        tint: U.tint ?? THREE.uniform(new THREE.Color(opts.tint ?? 0xffffff)),
        wet: u(opts.wet ?? 0.0), ultraviolet: u(opts.ultraviolet ?? 0.0), lamp: THREE.uniform(new THREE.Vector3(...(opts.lamp ?? [0.25, 0.75, 0.60]))), air: u(opts.air ?? 1.0), waterline: u(opts.waterline ?? -1000.0), velvet: THREE.uniform(new THREE.Vector2(...(opts.velvet ?? [0, 0]))), through: u(opts.through ?? 1.0),
        fleck: u(opts.fleck ?? 1.0), sheen: u(opts.coatSheen ?? 0.10), glow: u(opts.coatGlow ?? 0.07), relief: u(opts.wetRelief ?? 1.0), drops: u(opts.drops ?? 1.0), leather: u(opts.leather ?? 0.62), silver: u(opts.silver ?? 0.6), shut: u(opts.shut ?? 0.0), film: u(opts.film ?? 0.0),
    };
}

// how wet a place is (0 .. 1). p: where it lies on the animal at rest, metres (y from the belly up)
export function wetAt(U, p) {
    const { float, vec3, smoothstep, mx_noise_float } = THREE;
    const high = smoothstep(0.012, 0.072, p.y).max(smoothstep(-0.120, -0.165, p.z).mul(0.72));                    // (coarse hair sheds water: the tail dries with the back, not with the belly)
    const n = mx_noise_float(p.mul(vec3(46.0, 60.0, 38.0))).mul(0.5).add(mx_noise_float(p.mul(vec3(150.0, 150.0, 90.0)).add(7.3)).mul(0.26));
    const order = high.mul(0.52).add(n.mul(0.36)).add(0.26).clamp(0.02, 0.98);                          // 0 the last to dry, 1 the first
    // (a broad passage from one to the other: there she is only damp, the fur stands in feathered tufts whose single hairs one still sees)
    return smoothstep(order.sub(0.21), order.add(0.21), U.wet.mul(1.42).sub(0.21)).mul(smoothstep(0.0, 0.02, U.wet));
}

// where the sheet of water lies on a wet coat (0 .. 1), in fields a thumb wide
export function filmAt(U, p) {
    const { vec3, smoothstep, mx_noise_float } = THREE;
    const n = mx_noise_float(p.mul(vec3(34.0, 34.0, 21.0)).add(3.7)).mul(0.62).add(mx_noise_float(p.mul(vec3(95.0, 95.0, 60.0)).add(1.1)).mul(0.22)).add(0.5);
    return smoothstep(U.film.oneMinus().sub(0.10), U.film.oneMinus().add(0.14), n.clamp(0.0, 1.0)).mul(smoothstep(0.0, 0.05, U.film));
}

// water does not lie evenly on drained fur either: whole fields of locks shine together, others hardly (a factor on their mirror)
export function shineAt(p) {
    const { vec3, float, mix, smoothstep, mx_noise_float } = THREE;
    const n = mx_noise_float(p.mul(vec3(31.0, 31.0, 17.0)).add(9.1)).mul(0.62).add(mx_noise_float(p.mul(vec3(84.0, 84.0, 47.0)).add(5.3)).mul(0.25)).add(0.5);
    return mix(float(0.45), float(1.55), smoothstep(0.34, 0.74, n));
}

// 1 where hair is long enough to gather into locks, .35 on short velvet
export function lockAt(U, p) {
    const { smoothstep, mix, float } = THREE;
    return mix(float(1.0), float(0.35), smoothstep(U.velvet.x, U.velvet.y, p.z).mul(THREE.step(1e-5, U.velvet.y)));
}

// 1 where the place itself is in the air, 0 where it is under water
export function airAt(U) {
    const { smoothstep, positionWorld } = THREE;
    return U.air.mul(smoothstep(U.waterline.sub(0.0010), U.waterline.add(0.0010), positionWorld.y));
}

// wet hair: light goes deeper into it before it comes back: darker (pale hair most) and more of its own colour
const soaked = (c) => { const { dot, vec3, float } = THREE; return c.max(1e-4).div(float(1.0).add(dot(c, vec3(0.30, 0.55, 0.15)).mul(2.2))).pow(vec3(1.45)).mul(vec3(1.40, 1.35, 1.20)); };

const cyan = () => THREE.vec3(0.045, 0.56, 0.47);
export function ultravioletGlow(col) {
    // the pale underfur and the hairs' tips glow most; a hint of green where the hair is brown
    const { dot, vec3, mix, float } = THREE;
    // (the coat's own pattern shows in it: brown glows dim green, the pale underside three times as strong and bluer)
    const l = dot(col.max(0.0), vec3(0.30, 0.55, 0.15)).div(0.045).clamp(0.02, 8.0).pow(1.15);          // 1 = the back's own brown
    return mix(vec3(0.022, 0.40, 0.20), cyan(), l.mul(0.16).clamp(0.0, 1.0)).mul(l.min(7.0).mul(0.080));
}

function lampOn(U, n) {
    const { vec4, cameraViewMatrix } = THREE;
    return n.dot(cameraViewMatrix.mul(vec4(U.lamp, 0.0)).xyz.normalize()).mul(0.86).add(0.20).clamp(0.05, 1.0);
}

export function wetCoatMaterial(src, U, opts = {}) {
    const { texture, uv, vec2, vec3, vec4, float, mix, normalMap, smoothstep, positionViewDirection } = THREE;
    const T = THREE.TSL || THREE;
    if (src.map) src.map.colorSpace = THREE.SRGBColorSpace;
    for (const t of [src.normalMap, src.roughnessMap]) if (t) t.colorSpace = THREE.NoColorSpace;
    for (const t of [src.map, src.normalMap, src.roughnessMap]) if (t) { t.anisotropy = 16; t.needsUpdate = true; }
    const st = uv();
    const map0 = texture(src.map, st).rgb.mul(U.tint), pk = texture(src.roughnessMap, st), nt = texture(src.normalMap, st).rgb.mul(2.0).sub(1.0);
    const hair = smoothstep(0.195, 0.245, pk.b), crest = pk.b.sub(0.25).div(0.75).clamp(0.0, 1.0), thin = pk.b.div(0.18).clamp(0.0, 1.0).mul(hair.oneMinus());
    // (the leather's own number leaves hair, horn and the mouth's pale skin as they are)
    const col1 = map0.mul(mix(float(1.0), U.leather, hair.oneMinus().mul(smoothstep(0.16, 0.10, map0.dot(vec3(0.30, 0.55, 0.15))))));
    const col0 = (src.userData?.page === 'head' ? mix(col1, vec3(0.068, 0.068, 0.082).mul(U.leather), U.shut.mul(hair.oneMinus()).mul(smoothstep(0.46, 0.24, pk.r)).mul(smoothstep(0.040, 0.016, map0.dot(vec3(0.30, 0.55, 0.15))))) : col1).toVar();
    // (what changes slowly over her is worked out at the points of the mesh, not at every point of the picture)
    const wetV = THREE.varying(wetAt(U, THREE.positionGeometry)), filmV = THREE.varying(filmAt(U, THREE.positionGeometry)), shineV = THREE.varying(shineAt(THREE.positionGeometry)), lockV = THREE.varying(lockAt(U, THREE.positionGeometry));
    const air = airAt(U), w0 = wetV.mul(mix(float(0.12), float(1.0), air)), w = w0.mul(hair);
    // a little over the waterline the water climbs her: there the sheet is closed
    const climb = smoothstep(0.016, 0.002, THREE.positionWorld.y.sub(U.waterline)).mul(THREE.step(-999.0, U.waterline));
    const film = filmV.max(climb.mul(0.45)).mul(smoothstep(0.3, 0.9, w0)).mul(smoothstep(0.86, 0.68, pk.g)).mul(air).toVar();                       // (rough places, the groove of eye and ear, never close over)
    // the wet locks' relief: slopes of the one channel, two texels apart; mm: how many millimetres a texel is, high: how high a lock stands
    const N = src.roughnessMap?.image?.width || 1024, e = 1.0 / N, mm = src.userData?.pack_mm || 0.36;
    // (read a lock at a time, a level softer than the page: with every strand's own slope a soaked back glittered in a thousand fine scratches. In life it is dark, with few broad lights that run along whole locks)
    const SOFT = Math.max(0.0, Math.log2(0.36 / mm)), WIDE = Math.max(1, Math.round(0.42 / mm)), hAt = (dx, dy) => texture(src.roughnessMap, st.add(vec2(dx * e, dy * e).mul(WIDE))).bias(float(SOFT)).b.sub(0.25).div(0.75).clamp(0.0, 1.0);
    const h0 = hAt(0, 0).toVar(), ridge = smoothstep(0.46, 0.84, h0).toVar(), edge = smoothstep(0.60, 0.88, h0).toVar();                       // ridge: 1 on a lock's back, 0 between two; edge: the narrow top of it, where the sky stands as one thin bright line
    // (the slopes are read from a steeper height: a bundle with a sharp back and a broad dark gap beside it, not a round roll of wax)
    const hP = (dx, dy) => hAt(dx, dy).pow(1.8), nA = hAt(1, 0.5).toVar(), nB = hAt(-1, -0.5).toVar(), nC = hAt(0.5, 1).toVar(), nD = hAt(-0.5, -1).toVar();
    // the strands of a lock: light on their backs, dark in the fine grooves between them, on the whole neither brighter nor darker (as slopes they glittered; without them the locks were poured metal)
    const strand = h0.sub(nA.add(nB).add(nC).add(nD).mul(0.25)).mul(4.8).clamp(-0.55, 0.55).mul(w).add(1.0).toVar();
    // (slopes over four such steps, two readings a side: light runs along a lock; over two it broke into rows of dots)
    const k = float(2.32 / (6 * mm * WIDE)).mul(U.relief).mul(w).mul(lockV.sub(0.22).div(0.78).clamp(0.0, 1.0)).mul(film.mul(0.86).oneMinus());
    const sx = nA.pow(1.8).add(hP(2, -0.5)).sub(nB.pow(1.8)).sub(hP(-2, 0.5)).mul(k), sy = nC.pow(1.8).add(hP(-0.5, 2)).sub(nD.pow(1.8)).sub(hP(0.5, -2)).mul(k);                 // (v runs down the page: the map's green runs up)
    const skinWet = w0.mul(hair.oneMinus()).mul(smoothstep(0.30, 0.92, U.wet).mul(0.72).add(0.28)), open = smoothstep(0.34, 0.86, pk.r);          // (open: inside the mouth and the nostrils no sky is mirrored)
    const hide = hair.oneMinus().mul(smoothstep(0.34, 0.46, pk.g)).toVar();                             // leather drinks the water: a broad dull sheen, never a mirror (as a mirror bill and hands were polished metal)
    // but for the first minute out of the water a film still stands on it: black, the sky in clear broken patches; once she has shaken herself (wet under .55) it is matt slate again
    const black = hide.mul(smoothstep(0.55, 0.86, U.wet)).mul(air).mul(open).mul(smoothstep(0.52, 0.98, shineV).mul(0.25).add(0.75)).mul(smoothstep(0.79, 0.74, pk.g)).toVar();          // (not on the lids, the roughest skin she has: there the sky ran round the eye as a white ring)
    const groove = smoothstep(0.66, 0.86, pk.g).mul(hair);                                                // (round the groove of eye and ear fur stands loose over damp skin: no varnish)
    const flat = mix(float(1.0), mix(float(0.66), float(0.24), smoothstep(0.38, 0.95, lockV)), w)          // (short velvet keeps its fine hairs when it is wet, or a face near by is clay)
        .mul(mix(float(1.0), mix(float(0.42), float(0.92), hide), skinWet));          // water fills pores and creases where it stands, and lays the single hairs down
    // beads of water, one at most in a cell of 1.7 mm: round, clear, each with its own sky in it
    const cell = 1.7, dq = st.mul((N * mm) / cell), id = dq.floor(), rnd = (o) => THREE.mx_cell_noise_float(vec3(id, o));
    const edgeOn = smoothstep(0.66, 0.22, THREE.normalView.dot(positionViewDirection)), many = src.userData?.page === 'head' ? 1.0 : 0.5, share = edgeOn.mul(0.095).add(0.012).mul(many), rad = mix(float(0.16), float(0.40), rnd(1.5).pow(2.0));
    const off = dq.sub(id).sub(0.5).sub(vec2(rnd(2.5), rnd(3.5)).sub(0.5).mul(0.5)).mul(cell);
    const bead = smoothstep(rad, rad.mul(0.72), off.length()).mul(share.sub(rnd(4.5)).mul(60.0).clamp(0.0, 1.0)).mul(smoothstep(0.35, 0.8, w0)).mul(air).mul(U.drops).mul(film.oneMinus()).mul(hair.oneMinus()).toVar();
    const sunk = smoothstep(rad, rad.mul(0.72), off.length()).mul(THREE.step(rnd(4.5), U.silver.mul(0.42).mul(smoothstep(0.30, 0.62, shineV.mul(0.45))))).mul(air.oneMinus()).mul(hair).toVar();          // (air under water: the same beads, in fields)
    const ball = bead.max(sunk);
    const n = normalMap(vec3(nt.x.mul(flat).sub(sx).mul(ball.oneMinus()).add(off.x.div(rad).mul(0.36).mul(ball)), nt.y.mul(flat).add(sy).mul(ball.oneMinus()).sub(off.y.div(rad).mul(0.36).mul(ball)), nt.z).normalize().mul(0.5).add(0.5));
    const nn = n.add(positionViewDirection.mul(float(NV_MIN).sub(n.dot(positionViewDirection)).max(0.0))).normalize();
    // wet hair is darker and richer, darkest in the gaps, where one looks between the locks
    // (the head's short velvet drinks less: wet it stays a rich brown, and the pale patch at the eye stays pale)
    const deep = mix(mix(col0.mul(0.80), soaked(col0), 0.55), soaked(col0).mul(mix(float(0.055), float(1.50), smoothstep(0.26, 0.82, crest)).mul(strand)), smoothstep(0.38, 0.95, lockV));
    const below = hair.mul(wetV).mul(air.oneMinus()).mul(0.72);                                         // (under water no lock, no mirror, but the hair is soaked and dark all the same)
    const col = mix(mix(col0, soaked(col0).mul(0.92), below), deep, w).mul(mix(vec3(1.0), mix(mix(mix(vec3(0.42, 0.40, 0.405), vec3(0.66, 0.64, 0.645), hide), vec3(0.200, 0.172, 0.158), black), vec3(0.78), smoothstep(0.10, 0.20, col0.dot(vec3(0.30, 0.55, 0.15)))), skinWet));          // (dark leather soaks, horn and the mouth's pale skin hardly)
    const m = new THREE.MeshPhysicalNodeMaterial();
    m.colorNode = mix(col, col.mul(0.45), U.ultraviolet.mul(hair));
    m.normalNode = nn;
    // the skin of air under water: light from the water cannot pass into it beyond half a right angle, there it is a mirror; it lies in fields, thickest on the locks' crests
    const veil = U.silver.mul(air.oneMinus()).mul(hair).mul(smoothstep(0.35, 1.25, shineV).mul(0.75).add(0.25)).mul(smoothstep(0.90, 0.38, nn.dot(positionViewDirection))).mul(mix(float(0.30), float(1.0), smoothstep(0.35, 0.85, crest))).toVar();
    const dx = THREE.dFdx(nn), dy = THREE.dFdy(nn), rl = nt.length().min(1.0);
    const varN = rl.oneMinus().mul(0.7).add(dx.dot(dx).add(dy.dot(dy)).mul(0.3183).min(0.16));
    const rough = mix(mix(pk.g, mix(float(0.78), float(0.38), ridge).sub(edge.mul(0.10)).add(groove.mul(0.20)).min(0.95), w), pk.g.mul(mix(mix(float(0.36), float(0.94), hide), float(0.62), black)), skinWet);
    m.roughnessNode = mix(mix(rough.pow(4.0).add(varN).pow(0.25).min(1.0), float(0.36), veil.mul(0.9)), float(0.07), ball);
    m.metalnessNode = float(0.0);
    // THE FILM ON SOAKED LEATHER IS TORN: it stands in islands as broad as a fingertip and swells and dips over grain and creases, so the sky lies in it in a few hard bright pieces, and all between them is black (a sixth of the bill is lit, half of that nearly white). As one even sheen the bill looked dry and grey; a closed sheet, just risen from the water, lies smoother. xyz: how it tilts, w: where it stands
    const torn = THREE.Fn(() => {
        const r = vec4(0.0).toVar();
        THREE.If(black.greaterThan(0.01), () => { const q = THREE.positionGeometry, n = THREE.mx_noise_vec3(q.mul(vec3(150.0, 150.0, 105.0)).add(2.3)).toVar(), g = THREE.mx_noise_vec3(q.mul(430.0).add(6.1)).toVar(); r.assign(vec4(n.mul(0.42).add(g.mul(0.13)), smoothstep(-0.08, 0.34, n.z.add(g.z.mul(0.35))).pow(1.6))); });
        return r;
    })().toVar();
    // the sheet of water itself: a second, smooth mirror over hair and leather
    m.clearcoatNode = film.mul(hair).add(skinWet.mul(air).mul(open).mul(thin.mul(0.60).oneMinus()).mul(hide.oneMinus().max(black.mul(mix(float(0.16), float(14.0), smoothstep(0.20, 0.64, nn.dot(positionViewDirection)))).mul(mix(torn.w, float(1.0), U.film.mul(0.75)).mul(0.93).add(0.07)))).mul(0.62));          // (seen flat across it the leather's grain breaks the film: a whole mirror there made the bill cream white against a low sun)
    m.clearcoatRoughnessNode = mix(mix(float(0.15), float(0.12), black), float(0.11), hair);          // (on leather the sky stands in clear broken patches)
    // it is never still: slow waves run over it
    const P = THREE.positionWorld, wx = P.x.mul(74.0).add(P.z.mul(47.0).add(1.3).sin().mul(1.9)).sin(), wz = P.z.mul(81.0).add(P.x.mul(53.0).add(0.7).sin().mul(1.9)).sin(), wf = P.x.add(P.z).mul(190.0).add(P.x.sub(P.z).mul(120.0).sin().mul(1.5)).sin();
    const wave = vec3(wx.add(wf.mul(0.45)), wz.mul(0.4), wz.sub(wf.mul(0.45))).mul(hair).mul(0.055);
    const nf = mix(THREE.normalView, nn, mix(mix(float(0.75), float(0.45), black), float(0.38), hair)).add(wave).add(torn.xyz.mul(black).mul(U.film.mul(0.75).oneMinus())).toVar();
    m.clearcoatNormalNode = nf.add(positionViewDirection.mul(float(0.06).sub(nf.dot(positionViewDirection)).max(0.0))).normalize();          // (over fur the sheet is thin: the hair under it breaks every glare)
    m.aoNode = pk.r.mul(mix(float(1.0), crest.mul(0.45).add(0.55), w));
    const pile = hair.mul(w.oneMinus());
    m.sheenNode = col.max(0.0).sqrt().mul(vec3(0.97, 0.97, 1.0)).mul(U.sheen).mul(pile).mul(air);
    m.sheenRoughnessNode = float(0.45);
    // one mirror lobe: a dry pile catches its own light, a wet lock has a film of water, skin its own; under water next to nothing
    const f = mix(float(1.0), float(PILE_SPEC), pile.mul(sunk.oneMinus())), F0 = mix(float(0.0036), mix(float(0.04), float(0.045).mul(shineV).mul(mix(ridge.mul(1.2).add(edge.mul(4.6)).add(0.10).mul(strand), float(0.25), film)).mul(groove.mul(0.7).oneMinus()), w).mul(mix(float(1.0), mix(float(0.35), float(0.85), hide), skinWet)).mul(black.mul(0.72).oneMinus()).mul(mix(open, float(1.0), hair)), air).add(sunk.mul(0.55));
    m.setupSpecular = function () {
        T.ior.assign(float(1.5));
        T.specularColor.assign(vec3(f.mul(F0)).add(vec3(0.86, 0.90, 0.88).mul(veil).mul(0.62)));
        T.specularColorBlended.assign(T.specularColor);
        T.specularF90.assign(f.mul(mix(float(0.10), float(1.0), air)).mul(mix(float(1.0), float(0.36), hide)).mul(black.mul(0.6).oneMinus()).max(veil));          // (leather is too rough a skin to become a mirror at flat angles)
    };
    const glowUV = ultravioletGlow(col0).mul(hair).mul(U.ultraviolet).mul(pk.r.mul(0.85).add(0.15));
    m.emissiveNode = glowUV.mul(lampOn(U, nn)).mul(mix(float(1.0), crest.mul(0.6).add(0.4), w));
    // thin skin lets the shadow of its own other side through
    m.receivedShadowNode = THREE.Fn(([s]) => mix(s, vec3(1.0), thin.mul(0.85)));
    const red = vec3(1.30, 0.90, 0.72);
    const base = m.setupLightingModel.bind(m);
    m.setupLightingModel = (builder) => {
        const model = base(builder), direct = model.direct.bind(model);
        model.direct = (args, b) => {
            direct(args, b);
            const nl = nn.dot(args.lightDirection), rim = nn.dot(positionViewDirection).oneMinus().clamp(0.0, 1.0).pow(3.0);
            const back = nl.add(0.45).div(1.45).clamp(0.0, 1.0).sub(nl.clamp(0.0, 1.0)).max(0.0);
            // leather is soft: light goes round its edges a little, warmer than it came
            args.reflectedLight.directDiffuse.addAssign(args.lightColor.mul(col).mul(vec3(1.10, 0.84, 0.78)).mul(nl.add(0.38).div(1.38).clamp(0.0, 1.0).sub(nl.clamp(0.0, 1.0)).max(0.0)).mul(hide).mul(0.16));
            args.reflectedLight.directDiffuse.addAssign(args.lightColor.mul(col.max(0.0).sqrt()).mul(back.mul(rim)).mul(pile.add(w.mul(0.70)).add(hide.mul(0.35))).mul(U.glow));          // (the sun behind her comes through the last hairs of her outline, wet ones too, and round the bill's edge)
            args.reflectedLight.directDiffuse.addAssign(args.lightColor.mul(col.mul(red)).mul(nl.negate().clamp(0.0, 1.0)).mul(thin).mul(U.through).mul(0.19));
        };
        return model;
    };
    if (src.side === THREE.DoubleSide) { m.side = THREE.DoubleSide; m.shadowSide = THREE.BackSide; }              // (loose skin that folds in an armpit; its shadow is thrown as before)
    m.name = (src.name || 'coat') + '_wet_coat';
    return m;
}

export function dressWetCoat(o, U, opts = {}) {
    const v = o.material?.userData?.velvet;
    if (v) U.velvet.value.set(v[0], v[1]);
    o.material = wetCoatMaterial(o.material, U, opts);
    o.castShadow = o.receiveShadow = true;
    o.frustumCulled = false;
    o.userData.bestiaryWetCoat = true;
}

// what coat.js asks of a coat that can be wet (attachCoat's opts.wetCoat = wetCards(U)): p the card's middle line at rest, h foot 0 .. tip 1
export function wetCards(U) {
    const { float, vec3, mix, smoothstep } = THREE;
    return {
        at: (p) => wetAt(U, p),
        // tufts of one card are not alike: some end golden, some stay dark (id: the tuft's number on the tile, 0 .. 1; r: the card's own)
        tufts: (c, id, r, h, w) => {
            const own = U.fleck.mul(w.mul(0.72).oneMinus());          // (soaked, all hair is nearly one tone)
            const k = THREE.fract(id.mul(1.0).add(r.mul(7.31))), pale = smoothstep(0.10, 0.26, c.dot(vec3(0.30, 0.55, 0.15)));
            const gold = smoothstep(0.66, 0.80, k).mul(smoothstep(0.22, 0.80, h)), dark = smoothstep(0.26, 0.14, k);
            return c.mul(mix(vec3(1.0), mix(vec3(1.95, 1.62, 1.14), vec3(1.22, 1.22, 1.20), pale), gold.mul(own))).mul(mix(float(1.0), mix(float(0.58), float(0.80), pale), dark.mul(own)));
        },
        locks: (p) => lockAt(U, p),
        // light falls on a soaked card as on the body under it: rounded one by one they were flakes with white lights
        bend: (b, w) => mix(b, float(0.08), w),
        // which cards are soaked bundles: each at its own wetness
        soaked: (w, r) => w.greaterThan(THREE.fract(r.mul(31.7)).mul(0.34).add(0.34)),
        // (seen from the front the painted locks carry a soaked coat, flat bundles over them look like splinters: there the cards give way, they stand where the body turns away from the eye and make its ragged outline. nv: how squarely the skin under the card faces the eye)
        root: (h, flex, side, w, nv) => { const edge = smoothstep(0.0, mix(float(0.42), float(0.16), smoothstep(0.18, 0.45, flex)), h).mul(smoothstep(1.0, 0.80, side)); return nv ? edge.mul(mix(mix(float(1.0), float(0.62), smoothstep(0.50, 0.85, nv)), smoothstep(0.62, 0.30, nv), smoothstep(0.26, 0.52, w))) : edge; },          // (dry ones let the painted wisps through a little where one looks straight at them)
        width: (w, h, p) => mix(float(1.0), float(0.80), smoothstep(0.28, 0.70, w.mul(p ? lockAt(U, p) : 1.0))),                        // (a soaked bundle is narrower than the loose tuft it was)
        sink: (w, h, p) => (p ? w.mul(h.mul(0.0012).add(filmAt(U, p).mul(h.mul(0.0016).add(0.0010)))) : w.mul(h).mul(-0.0006)),                                                       // metres nearer to the skin at the tip (standing off as when they are dry, wet locks made a hedgehog of her outline)
        colour: (c, w, h) => mix(mix(c, soaked(c).mul(mix(float(0.20), float(0.62), smoothstep(0.05, 0.60, h))).mul(mix(vec3(1.0), vec3(1.42, 1.16, 0.84), smoothstep(0.50, 1.0, h))), w), c.mul(0.45), U.ultraviolet),        // (a wet lock is dark at its foot, where it lies under the one before it, and lets the light through at its thin end)
        glow: (c, n, h, id) => ultravioletGlow(c).mul(h ? mix(float(1.20), float(0.22), smoothstep(0.30, 0.95, h)) : float(1.0)).mul(id ? mix(float(0.55), float(1.7), THREE.fract(id.mul(5.7)).pow(2.0)) : float(1.0)).mul(U.ultraviolet).mul(n ? lampOn(U, n) : float(1.0)),          // (hair ends dark, single hairs catch it)
        rough: (r, w) => mix(r, float(0.36), w),
        // (at the outline every wet card stands edge on to the sky: with a lock's full mirror they are frost)
        shine: (s, w, p) => { const a = airAt(U), v = p ? THREE.varying(shineAt(p)) : float(1.0); return mix(s, v.mul(0.13), w).mul(mix(float(0.08), float(1.0), a)).add(a.oneMinus().mul(U.silver).mul(v).mul(0.13)); },          // (under water: the silver of the air between the hairs)
        mirror: (s, w, p) => { const a = airAt(U), v = p ? THREE.varying(shineAt(p)) : float(1.0); return mix(s, v.mul(0.20), w).mul(mix(float(0.08), float(1.0), a)).add(a.oneMinus().mul(U.silver).mul(v).mul(0.20)); },
    };
}
