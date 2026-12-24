// steel_pile.js: A FINE FLAT PILE OVER METAL, for any creature whose glb material says extras { bestiary: 'steel_pile' }: a tarantula hawk's body, a
// blue-black mud wasp's, a carpenter bee's back, a morpho's thorax. One material for the whole body, bare parts and pile alike: one draw call.
//   map            sRGB. Where the pile grows: the colour it mirrors (as a metal's base colour); elsewhere the bare shell's pigment
//   normalMap      plates, seams, ridges and the lie of the hairs
//   roughnessMap   the PACK: R openness, G roughness, B how much of the place is pile (glTF's metal channel, so a plain viewer already shows a blue steel wasp)
//   _ZONE          (a point attribute, may be absent) 1 on the feelers' links: recoloured by numbers (U.feeler, U.feelerAmt); below 0: how much the polished shell glints through the pile (abdomen, thighs)
//
// WHAT THE EYE SEES ON HER, and the term for it:
//   * BLACK, until a lamp is mirrored toward the eye: the pile has no colour of its own, its hairs are tiny flat mirrors lying one way;
//   * the hairs' tilts end somewhere, so their light does too: a Gaussian of slopes (Dp), not the usual lobe whose long tails and white rim wash her blue all over. What stands off gives a faint violet (STRAY);
//   * the mirror's colour turns with the angle, as a thin film's does: green-blue looked at squarely, steel blue, then violet at a low angle (U.shift);
//   * the sky is mirrored at a sixth of its strength (SKY: hairs shade one another) and hardly at the edge (EDGE): in the shade she is nearly black, a breath of blue in it (14, 14, 19 of 255);
//   * WHERE THE PILE IS RUBBED OFF its stubs swallow light still: a rough bare place mirrors under one per cent (a plain shell's four per cent would hang a veil of the ground's colour over her: brown before a
//     brown field, blue before a blue one). Only what is smooth (eyes, jaws, claws: roughness under 0.3) shines like a shell;
//   * the hairs do not lie flat: each rises about 15 degrees toward its tip, so the blue mirror stands beside the shell's own small white glint, a little farther back (LAY; a ball shows both at once);
//   * relief finer than a pixel goes into the lobe's width (Toksvig and the shading normal's own spread), so a running wasp does not glitter.
const THREE = globalThis.THREE;
const ANISOTROPY = 16, NV_MIN = 1.0e-3, TOKSVIG_DEAD = 0.0035;
const EDGE = 0.05, LAY = 0.27, SKY = 0.16, STRAY = 0.05, GLINT = 0.27;

export function steelPileUniforms(opts = {}, U = {}) {
    return {
        tint: U.tint ?? THREE.uniform(new THREE.Color(opts.tint ?? 0xffffff)),
        shine: THREE.uniform(opts.pileShine ?? 1.0),
        shift: THREE.uniform(opts.pileShift ?? 1.0),
        velvet: THREE.uniform(opts.pileVelvet ?? 1.0),
        feeler: THREE.uniform(new THREE.Color(opts.feeler ?? 0xd9701e)),            // the feelers' links: their own black, or this colour
        feelerAmt: THREE.uniform(opts.feelerAmt ?? (opts.feeler != null ? 1.0 : 0.0)),
    };
}

export function steelPileMaterial(src, U, zoned = false) {
    const { texture, uv, vec3, float, mix, normalMap, positionViewDirection, attribute, varying, smoothstep } = THREE;
    const T = THREE.TSL || THREE;
    if (src.map) src.map.colorSpace = THREE.SRGBColorSpace;
    for (const t of [src.normalMap, src.roughnessMap]) if (t) t.colorSpace = THREE.NoColorSpace;
    for (const t of [src.map, src.normalMap, src.roughnessMap]) if (t) { t.anisotropy = ANISOTROPY; t.needsUpdate = true; }
    const st = uv();
    const pk = texture(src.roughnessMap, st);
    const pile = pk.b, open = pk.r.mul(0.75).add(0.25);
    let col = texture(src.map, st).rgb, gloss = null;
    if (zoned) {
        const z0 = varying(attribute('_zone', 'float')), z = z0.mul(U.feelerAmt).clamp(0.0, 1.0);
        gloss = z0.negate().clamp(0.0, 1.0);
        const lum = col.dot(vec3(0.33)).mul(60.0).clamp(0.35, 1.5);
        col = mix(col, U.feeler.mul(lum), z.mul(pile.oneMinus()));
    }
    const nt = texture(src.normalMap, st), V = positionViewDirection;
    const m = new THREE.MeshStandardNodeMaterial();
    const face = (q) => q.add(V.mul(float(NV_MIN).sub(q.dot(V)).max(0.0))).normalize();
    const n = face(normalMap(vec3(nt.x, nt.y.sub(pile.mul(LAY * 0.5)), nt.z)));      // (the way the hairs lie runs up the page on every chart)
    m.normalNode = n;
    // the film's walk: (r, g, b) factors from squarely seen to a low angle
    const graze = n.dot(V).clamp(0.0, 1.0).oneMinus(), g2 = graze.mul(graze).mul(U.shift).clamp(0.0, 1.0);
    // THE PAGE SEEN SMALL holds hairs and dust in one texel. Her mirror's colours have hardly any red, dust is grey: the red above the mirror's own is dust, and what is left belongs to the hairs that stand there
    const grown = pile.mul(4.0).clamp(0.0, 1.0), dust = vec3(1.0, 0.87, 0.95).mul(col.r.sub(pile.mul(0.045)).max(0.0)).mul(grown);
    const mirror = mix(col, col.sub(dust).max(0.0).div(pile.max(0.30)), grown);
    const f0 = mirror.mul(U.tint).mul(mix(vec3(1.0), vec3(1.9, 0.42, 1.15), g2)).mul(U.shine);
    // the map's colour is the MIRROR's wherever a pile grows, thin or thick: between its hairs lies black shell with a little dust (given back as a pigment it would paint her blue all over)
    m.colorNode = mix(col.mul(U.tint), vec3(0.0085, 0.0080, 0.0088).mul(pile).add(dust), grown);
    const rl = nt.rgb.mul(2.0).sub(1.0).length().add(TOKSVIG_DEAD).min(1.0), r2 = rl.mul(rl), dx = THREE.dFdx(n), dy = THREE.dFdy(n);
    const varN = r2.oneMinus().mul(2.0).div(rl.mul(3.0).sub(r2.mul(rl)).max(1.0e-4)).min(0.5).add(dx.dot(dx).add(dy.dot(dy)).mul(0.3183).min(0.18));
    const a2 = pk.g.mul(pk.g).mul(pk.g).mul(pk.g).add(varN);
    m.roughnessNode = a2.pow(0.25).min(1.0);
    m.metalnessNode = float(0.0);
    m.aoNode = pk.r;
    const slick = smoothstep(0.30, 0.50, pk.g).oneMinus(), bare0 = slick.mul(0.037).add(0.008), bare90 = slick.mul(0.94).add(0.06);
    m.setupSpecular = function () {
        T.specularColor.assign(mix(vec3(bare0), f0.mul(SKY), pile).add(gloss ? vec3(0.007, 0.010, 0.017).mul(gloss) : vec3(0.0)).mul(open));          // (the polished shell takes the sky as one long soft light)
        T.specularColorBlended.assign(T.specularColor);
        T.specularF90.assign(mix(bare90, float(EDGE), pile).mul(open));
    };
    const base = m.setupLightingModel.bind(m);
    m.setupLightingModel = (builder) => {
        const model = base(builder);
        model.direct = ({ lightDirection: L, lightColor, reflectedLight }) => {
            const h = L.add(V).normalize(), nl = n.dot(L).clamp(0.0, 1.0), nv = n.dot(V).clamp(1.0e-3, 1.0), nh = n.dot(h).clamp(0.0, 1.0), nh2 = nh.mul(nh).max(1.0e-4);
            const E = lightColor.mul(nl), lh5 = L.dot(h).clamp(0.0, 1.0).oneMinus().pow(5.0), t2 = nh2.oneMinus().div(nh2);
            const vis = nl.add(nv).sub(nl.mul(nv)).max(0.12).mul(4.0);
            const Dp = t2.div(a2).negate().exp().div(a2.mul(nh2).mul(nh2).mul(Math.PI));
            const pileLobe = f0.mul(Dp).add(vec3(0.030, 0.026, 0.105).mul(U.velvet).mul(STRAY / (0.30 * Math.PI)).mul(t2.div(0.30).negate().exp()));
            const q = nh2.mul(a2.sub(1.0)).add(1.0), bare = bare0.add(bare90.sub(bare0).mul(lh5)).mul(a2.div(q.mul(q).mul(Math.PI)));
            reflectedLight.directDiffuse.addAssign(E.mul(T.diffuseColor.rgb).mul(1.0 / Math.PI));
            reflectedLight.directSpecular.addAssign(E.mul(mix(vec3(bare), pileLobe, pile)).mul(open).div(vis));
            if (gloss) {                                                            // the polished shell under the pile: one small white glint of the lamp, nothing of the surroundings
                const c = face(normalMap(vec3(nt.xy.sub(0.5).mul(0.45).add(0.5), nt.z))), a = GLINT * GLINT * GLINT * GLINT;
                const cl = c.dot(L).clamp(0.0, 1.0), cv = c.dot(V).clamp(1.0e-3, 1.0), ch = c.dot(h).clamp(0.0, 1.0), k = ch.mul(ch).mul(a - 1.0).add(1.0);
                reflectedLight.directSpecular.addAssign(lightColor.mul(cl).mul(gloss.mul(open).mul(0.030)).mul(float(a / Math.PI).div(k.mul(k))).div(cl.add(cv).sub(cl.mul(cv)).max(0.12).mul(4.0)));
            }
        };
        return model;
    };
    m.name = (src.name || 'steel_pile') + '_pile';
    return m;
}

// the few stiff hairs that stand off her (extras bestiary 'steel_pile_hairs'): cards of separate hairs, alpha tested, with a dry gloss
export function stiffHairs(src, U) {
    const { texture, uv, float, positionViewDirection, normalView } = THREE;
    if (src.map) { src.map.colorSpace = THREE.SRGBColorSpace; src.map.anisotropy = 8; src.map.needsUpdate = true; }
    const tx = texture(src.map, uv()), a = tx.a, m = new THREE.MeshStandardNodeMaterial();
    m.side = THREE.DoubleSide;
    m.colorNode = tx.rgb;                                                            // (one flat colour a tile: long fine hairs are dusty and catch the sun, bristles are black)
    // the coverage keeps its hair's width when the tile is seen small: the edge is drawn one pixel wide
    m.opacityNode = a.sub(0.38).div(THREE.fwidth(a).max(0.02)).add(0.5).clamp(0.0, 1.0);
    m.alphaTest = 0.5;
    // a hair is round: some of it always faces the lamp and the eye
    m.normalNode = normalView.mul(normalView.dot(positionViewDirection).sign()).add(positionViewDirection.mul(0.8)).normalize();
    m.roughnessNode = float(0.42);
    m.metalnessNode = float(0.0);
    m.name = (src.name || 'stiff_hairs') + '_hairs';
    return m;
}

export function dressSteelPile(o, U) {
    if (o.material?.userData?.bestiary === 'steel_pile_hairs') {
        o.material = stiffHairs(o.material, U);
        o.castShadow = false;
        o.receiveShadow = true;
        o.frustumCulled = false;
        return;
    }
    o.material = steelPileMaterial(o.material, U, !!o.geometry.attributes._zone);
    o.castShadow = true;
    o.receiveShadow = true;
    o.frustumCulled = false;
    o.userData.bestiarySteelPile = true;
}

// THE TARANTULA HAWK'S BLUE AS A LOOK OTHERS CAN WEAR: a second mirror laid over whatever skin a creature has. Its own map, relief and gloss stay; over them the fine flat pile's narrow lobe that is black until a lamp is
// mirrored toward the eye, and walks from green-blue over steel blue to violet as the angle gets low; the skin under it goes darker, as black velvet does.
//     create({ species: 'tarantula', sheen: true })      or      sheen: { colour: 0x0a5cff, amount: 0 .. 1.5, dark: 0 .. 1, spread: 0.30, shift: 0 .. 1 }      each a uniform: c.sheen.amount.value = 0.5
// colour: what is mirrored looked at squarely; spread: how wide the glint is (a wing's 0.2, her body's 0.3, dull velvet 0.45). Eyes, wings, hair cards and what is transparent stay as they are.
export function wearSheen(group, opts = {}) {
    const { uniform, vec3, float, mix, normalView, positionViewDirection } = THREE, T = THREE.TSL || THREE, o0 = opts === true ? {} : opts;
    const U = { colour: uniform(new THREE.Color(o0.colour ?? 0x0a5cff)), amount: uniform(o0.amount ?? 1.0), dark: uniform(o0.dark ?? 0.72), spread: uniform(o0.spread ?? 0.30), shift: uniform(o0.shift ?? 1.0) };
    const skip = o0.skip ?? /eye|wing|hair|coat|card|cornea|lens/i;
    let worn = 0;
    group.traverse((o) => {
        const m = o.material;
        if (!o.isMesh || Array.isArray(m) || !m?.isNodeMaterial || typeof m.setupLightingModel !== 'function' || m.transparent || m.userData.sheen || skip.test(`${o.name} ${m.name} ${m.userData?.bestiary || ''}`)) return;
        m.userData.sheen = U;
        const own = m.colorNode ?? T.materialColor;
        m.colorNode = own.mul(float(1.0).sub(U.dark.mul(U.amount.clamp(0.0, 1.0))));
        const base = m.setupLightingModel.bind(m);
        m.setupLightingModel = (builder) => {
            const model = base(builder), inner = model.direct;
            model.direct = function (input, ...rest) {
                inner.call(this, input, ...rest);
                const { lightDirection: L, lightColor, reflectedLight } = input, V = positionViewDirection, n = normalView;
                const h = L.add(V).normalize(), nl = n.dot(L).clamp(0.0, 1.0), nv = n.dot(V).clamp(1.0e-3, 1.0), nh2 = n.dot(h).clamp(0.0, 1.0).pow(2.0).max(1.0e-4);
                const a = U.spread.mul(U.spread), a2 = a.mul(a), t2 = nh2.oneMinus().div(nh2), graze = nv.oneMinus(), g2 = graze.mul(graze).mul(U.shift).clamp(0.0, 1.0);
                const lobe = t2.div(a2).negate().exp().div(a2.mul(nh2).mul(nh2).mul(Math.PI)), vis = nl.add(nv).sub(nl.mul(nv)).max(0.12).mul(4.0);
                const f0 = U.colour.mul(mix(vec3(1.0), vec3(1.9, 0.42, 1.15), g2)).mul(0.62);
                reflectedLight.directSpecular.addAssign(lightColor.mul(nl).mul(f0.mul(lobe).add(vec3(0.0016, 0.0014, 0.0056).mul(t2.div(0.30).negate().exp()))).mul(U.amount).div(vis));
            };
            return model;
        };
        m.needsUpdate = true;
        worn++;
    });
    if (!worn) console.warn('[steel_pile] sheen: nothing here that could wear it');
    return U;
}
