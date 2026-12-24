// stained_wing.js: A WING LIKE STAINED GLASS, kind 'stained' of insect_wing.js: a pigmented skin, rust orange with a smoky root and edge, that gives back its colour in
// the sun and glows when the sun stands behind it. For tarantula hawks, red paper wasps, any insect whose wings are dyed right through.
//   map            the pigment (sRGB)
//   normalMap      veins, the skin bellying between them, long fine wrinkles
//   thicknessMap   THE WING PACK (KHR_materials_volume's slot): R how much light the skin stops, G how much smoke is in it (0 clear dye .. 1 soot), B the wing's cover
//   extras.wing    { kind: 'stained', rough: [skin, vein] }
//
// THE TERMS. Light that falls on the near face is scattered back in the pigment's colour; what falls on the far face comes through in the same dye, but deeper and purer (it has crossed the whole
// skin): lightColor * (behind) * THROUGH, a broad part and a narrow one straight toward the lamp. The skin's upper face mirrors white, its lower face mirrors through the dye: together a golden gloss
// of the lamp that the wrinkles break up. What stands behind the wing shows as far as the skin lets light by. One draw; it writes depth, for four folded wings lie over one another and most of each is hidden.
const THREE = globalThis.THREE;
const ANISOTROPY = 16, TOKSVIG_DEAD = 0.0035;
const BEHIND = 0.35;                                                          // how much of the sky behind reaches the far face: a folded wing lies on a black body


// where the scene's strongest sun stands, seen from the world's middle
const a0 = new THREE.Vector3(), a1 = new THREE.Vector3();
function sunSide(scene, out) {
    let best = null;
    scene.traverse((o) => { if (o.isDirectionalLight && o.visible && o.intensity > (best?.intensity ?? 0)) best = o; });
    return best ? out.copy(best.getWorldPosition(a0)).sub(best.target.getWorldPosition(a1)).normalize() : out;
}

export function stainedWing(src, W) {
    const spec = src.userData?.wing || {};
    const { texture, uv, vec3, vec4, float, mix, normalMap, normalWorld, positionViewDirection, screenCoordinate, materialEnvIntensity } = THREE;
    const T = THREE.TSL || THREE;
    if (src.map) src.map.colorSpace = THREE.SRGBColorSpace;
    for (const t of [src.normalMap, src.thicknessMap]) if (t) t.colorSpace = THREE.NoColorSpace;
    for (const t of [src.map, src.normalMap, src.thicknessMap]) if (t) { t.anisotropy = ANISOTROPY; t.needsUpdate = true; }
    const st = uv(), pack = texture(src.thicknessMap, st), nt = texture(src.normalMap, st);
    const cover = pack.b, stop = mix(float(1.0), pack.r, W.clear).clamp(0.0, 1.0), smoke = pack.g;
    let dye = texture(src.map, st).rgb;
    // the wing's own dye may be changed as a whole: a tint over it, or another colour in its place (its light and dark stay)
    const lum0 = float(0.105);                                                 // (the orange's own luminance, linear)
    const lum = dye.dot(vec3(0.2126, 0.7152, 0.0722));
    dye = mix(dye, W.groundTo.mul(lum.div(lum0)), W.groundAmt.mul(smoke.oneMinus())).mul(W.tint);
    const m = new THREE.MeshStandardNodeMaterial();
    m.side = THREE.DoubleSide;
    m.forceSinglePass = true;
    m.transparent = true;
    m.depthWrite = true;
    // (the renderer's housekeeping takes depth writing away from every transparent material without an alpha test: then the far wing would be painted over the near one and four sheets would become one flat paper.
    // A test no texel ever fails keeps it; the second line keeps the test from being turned into sample coverage)
    m.alphaTest = 0.02;
    m.userData.noAutoAlphaToCoverage = true;
    m.blending = THREE.CustomBlending;
    m.blendEquation = THREE.AddEquation;
    m.blendSrc = THREE.OneFactor;
    m.blendDst = THREE.OneMinusSrcAlphaFactor;
    m.blendSrcAlpha = THREE.OneFactor;
    m.blendDstAlpha = THREE.OneMinusSrcAlphaFactor;
    // at life's speed no eye sees a wing but its blur (insect_flight.js): `there` 1 .. 0 lets the sheet itself go, grain by grain
    const there = (W.there ??= THREE.uniform(1.0)), px = screenCoordinate.xy.floor(), grain = px.x.mul(0.06711056).add(px.y.mul(0.00583715)).fract().mul(52.9829189).fract();
    m.maskNode = cover.greaterThan(0.35).and(grain.lessThan(there.mul(1.01)));
    const n0 = normalMap(nt);
    const n = n0.add(positionViewDirection.mul(float(1.0e-3).sub(n0.dot(positionViewDirection)).max(0.0))).normalize();
    m.normalNode = n;
    // seen at a slant the skin is as much thicker as the way through it is longer: a wing looked along is solid orange, one looked at squarely lets the ground through
    const slant = n.dot(positionViewDirection).clamp(0.22, 1.0).reciprocal(), stopV = stop.oneMinus().max(1.0e-4).pow(slant).oneMinus();
    m.colorNode = dye.mul(stopV);
    // through the whole skin the dye is purer: orange turns to amber fire, soot stays dark, and the veins, thick as they are, stand in it as dark lines
    const peak = dye.r.max(dye.g).max(dye.b).max(1.0e-3);
    const pure = dye.div(peak).max(0.0).pow(vec3(0.94)).mul(peak.pow(0.55));
    // only a dyed skin glows. Where it stops little light (the clear, smoky rim) nothing scatters: with the sun behind her it would stand round each wing as a white outline
    const body = THREE.smoothstep(0.30, 0.78, stop);
    const through = pure.mul(W.trans).mul(body).mul(smoke.mul(0.80).oneMinus()).mul(pack.r.sub(0.90).mul(10.0).clamp(0.0, 1.0).mul(0.75).oneMinus());
    const V = positionViewDirection, nv = n.dot(V).clamp(1.0e-3, 1.0);
    // TWO GLOSSES. The surroundings are mirrored by the clear upper face alone, one per cent: fine hairs stand on it (more would lay the sky's grey over the orange and turn it salmon). A LAMP is mirrored by both faces, the lower
    // one through the dye: gold, broken up by the wrinkles.
    // (the sky is mirrored by the lower face too, through the dye: in open shade the skin has a golden satin)
    const sky0 = float(0.012).mul(W.film), amber = vec3(0.110, 0.062, 0.004).mul(smoke.oneMinus()).mul(W.film), gold = vec3(0.030).add(vec3(0.200, 0.112, 0.006).mul(smoke.oneMinus())).mul(W.film);
    const edge = sky0.add(nv.oneMinus().pow(5.0).mul(0.25));
    m.opacityNode = stopV.oneMinus().mul(edge.oneMinus()).oneMinus().clamp(0.0, 1.0);
    const rl = nt.rgb.mul(2.0).sub(1.0).length().add(TOKSVIG_DEAD).min(1.0), r2 = rl.mul(rl), dx = THREE.dFdx(n), dy = THREE.dFdy(n);
    const varN = r2.oneMinus().mul(2.0).div(rl.mul(3.0).sub(r2.mul(rl)).max(1.0e-4)).min(0.5).add(dx.dot(dx).add(dy.dot(dy)).mul(0.3183).min(0.18));
    const [q0, q1] = spec.rough || [0.32, 0.42];
    const r = mix(float(q0), float(q1), smoke.max(pack.r.sub(0.9).mul(10.0).clamp(0.0, 1.0)));
    const a2 = r.mul(r).mul(r).mul(r).add(varN);
    m.roughnessNode = a2.pow(0.25).min(1.0);
    m.metalnessNode = float(0.0);
    m.setupSpecular = function () {
        T.specularColor.assign(vec3(sky0).add(amber));
        T.specularColorBlended.assign(T.specularColor);
        T.specularF90.assign(float(0.25));
    };
    const base = m.setupLightingModel.bind(m);
    m.setupLightingModel = (builder) => {
        const model = base(builder), ind = model.indirectDiffuse.bind(model);
        model.direct = ({ lightDirection: L, lightColor, reflectedLight }) => {
            const h = L.add(V).normalize(), dl = n.dot(L), nl = dl.clamp(0.0, 1.0), back = dl.negate().clamp(0.0, 1.0), nh = n.dot(h).clamp(0.0, 1.0);
            const k = nh.mul(nh).mul(a2.sub(1.0)).add(1.0), D = a2.div(k.mul(k).mul(Math.PI)), vis = nl.add(nv).sub(nl.mul(nv)).max(0.12).mul(4.0);
            const F = gold.add(gold.oneMinus().mul(L.dot(h).clamp(0.0, 1.0).oneMinus().pow(5.0)));
            const toward = V.negate().dot(L).clamp(0.0, 1.0);
            reflectedLight.directSpecular.addAssign(lightColor.mul(nl).mul(F).mul(D).div(vis));
            reflectedLight.directDiffuse.addAssign(lightColor.mul(1.0 / Math.PI).mul(T.diffuseColor.rgb.mul(nl).mul(body.mul(0.6).add(0.4)).add(through.mul(back.mul(0.75).add(toward.pow(6.0).mul(1.6).mul(back.mul(3.0).clamp(0.0, 1.0)))))));
        };
        model.indirectDiffuse = (b) => {
            ind(b);
            const env = builder.environmentNode;
            if (env) {
                const k = normalWorld.negate();
                const irr = env.context({ getUV: () => k, getTextureLevel: () => float(1.0) }).mul(materialEnvIntensity ?? 1.0);      // (radiance times pi, over pi)
                b.context.reflectedLight.indirectDiffuse.addAssign(irr.mul(through).mul(BEHIND));
            }
        };
        return model;
    };
    if (THREE.mrt && !globalThis.EANPA_NO_MRT) {
        const g = THREE.mrt({ normal: vec4(0.0), metalrough: vec4(0.0) });      // (as insect_wing.js's clear wing: what is behind keeps its own)
        const setup = Object.getPrototypeOf(Object.getPrototypeOf(g)).setup;
        g.setup = function (builder) { this.members = [vec4(THREE.output)]; return setup.call(this, builder); };
        m.mrtNode = g;
    }
    // FOUR SHEETS LIE STACKED within a millimetre and do not shade one another: the shadow is looked up six life millimetres off the skin on the side the sun is on (else the upper wing's outline lay on the
    // lower one with a hard edge; there is none in life)
    const sun = THREE.uniform(new THREE.Vector3(0, 1, 0)).onRenderUpdate((frame, self) => { if (frame.scene) sunSide(frame.scene, self.value); });
    const side = THREE.select(normalWorld.dot(sun).lessThan(0.0), float(-1.0), float(1.0));
    m.receivedShadowPositionNode = THREE.positionWorld.add(normalWorld.mul(side).mul(spec.lift ?? 0.060).mul(THREE.modelScale ? THREE.modelScale.y : float(1.0)));
    // its shadow is not black: the dye lets half by (a dither the shadow's filter smooths): a darker one drew the upper wing's outline on the lower
    if (screenCoordinate) {
        const p = screenCoordinate.xy.floor(), ign = p.x.mul(0.06711056).add(p.y.mul(0.00583715)).fract().mul(52.9829189).fract();
        m.maskShadowNode = ign.lessThan(stop.mul(0.40).add(0.14).mul(cover).mul(there));
    }
    m.name = (src.name || 'wing') + '_stained';
    return m;
}
