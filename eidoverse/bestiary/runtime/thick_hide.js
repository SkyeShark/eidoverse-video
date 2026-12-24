// thick_hide.js: A THICK BARE HIDE, dry and creased, for any creature whose glb material says extras { bestiary: 'hide', hide: { tile: metres } }.
// One material for the whole animal (hide, ears, horn, ivory, eyes): one draw call.
//   map            colour (sRGB): soft things only: dust, mud, damp, stains, veins; 2048
//   normalMap      R, G the tangent normal's x and y; B = 0.75 + 0.25 x how open a place is (1 on a crown, 0 deep in a crease); 4096. A plain viewer reads a normal that is
//                  nearly right; here the third component is worked out and the openness taken for the dark of the creases, so that the finest thing on the animal lies on the finest page
//   roughnessMap   the PACK: R wide occlusion, G roughness, B thin (1: light comes through, the ears), 2048
//   thicknessMap   the TILE: one small square of the hide's own net (cells of 5 to 9 mm, hair cracks, pores): R, G its normal, B its height; laid over everything by the second uv
//                  (metres / tile). It carries the closest look and fades out before its cells are smaller than a pixel
//
//   hide.micro (in the material's extras; left out: 1): how strong the tile's relief is on this animal
//   hide.fold (0..1; left out: 0): how much a fold shuts out a low sun. A relief drawn as directions throws no shadow: where a place sees little of the sky (B above) the sun reaches it only when it stands over the fold's edge
//
// WHAT MAKES IT HIDE: no shine but a dull one on the crowns, none in a crease; the creases keep their dark under any light; light through the ears against the sun, warm, from the sky too.
const THREE = globalThis.THREE;
const ANISOTROPY = 16;
const NV_MIN = 1.0e-3;

export function hideUniforms(opts = {}, U = {}) {
    return {
        tint: U.tint ?? THREE.uniform(new THREE.Color(opts.tint ?? 0xffffff)),
        micro: THREE.uniform(opts.hideMicro ?? 1.0),                    // the tile's relief
        cracks: THREE.uniform(opts.hideCracks ?? 1.0),                  // how dark a crease is (1: as drawn)
        through: THREE.uniform(opts.hideThrough ?? 0.30),               // light through thin places: an ear against the sun is a dull warm brown, bright only at the hem
        // A SECOND STATE IN NUMBERS, no second set of maps: how wet he is and how high the water stood (metres over the ground in the pose he was built in), how thick the mud and how high he stood in it
        wet: THREE.uniform(opts.hideWet ?? 0.0),
        wetLine: THREE.uniform(opts.hideWetLine ?? 9.0),
        mud: THREE.uniform(opts.hideMud ?? 0.0),
        mudLine: THREE.uniform(opts.hideMudLine ?? 0.9),
        mudColour: THREE.uniform(new THREE.Color().setRGB(...(opts.hideMudColour ?? [0.200, 0.128, 0.078]))),
        // DRY EARTH THROWN OVER THE BACK (0: as painted, 1: a bull fresh from his dust bath): thick on crown, neck, back and rump, thinner down the sides, on the crowns of the folds more than between them
        dust: THREE.uniform(opts.hideDust ?? 0.0),
        dustColour: THREE.uniform(new THREE.Color().setRGB(...(opts.hideDustColour ?? [0.262, 0.101, 0.058]))),   // (linear: red earth)
        throughColour: THREE.uniform(new THREE.Color().setRGB(...(opts.hideThroughColour ?? [0.56, 0.235, 0.115]))),
    };
}

export function hideMaterial(src, U) {
    const { texture, uv, vec2, vec3, float, mix, normalMap, normalWorld, positionViewDirection, positionGeometry, smoothstep, fwidth, max, materialEnvIntensity } = THREE;
    const T = THREE.TSL || THREE;
    const X = src.userData.hide || {};
    if (src.map) src.map.colorSpace = THREE.SRGBColorSpace;
    for (const t of [src.normalMap, src.roughnessMap, src.thicknessMap]) if (t) t.colorSpace = THREE.NoColorSpace;
    for (const t of [src.map, src.normalMap, src.roughnessMap, src.thicknessMap]) if (t) { t.anisotropy = ANISOTROPY; t.needsUpdate = true; }
    const st = uv();
    const pk = texture(src.roughnessMap, st);
    const nt = texture(src.normalMap, st);
    const open = nt.b.sub(0.75).mul(4.0).clamp(0.0, 1.0);
    const thin = pk.b;
    // ---- the tile: only where the page has hide (its alpha-free mask: horn, ivory and eyes lie under 0.02 in the second uv's v < 0)
    let micro = vec2(0.0, 0.0), pit = float(1.0), near = float(0.0);
    if (src.thicknessMap) {
        const tl = src.thicknessMap;
        tl.wrapS = tl.wrapT = THREE.RepeatWrapping;
        const w = uv(1);                                                 // metres / tile
        const px = max(fwidth(w.x), fwidth(w.y)).mul(X.tile ?? 0.25);     // metres a pixel
        near = float(1.0).sub(smoothstep(0.0011, 0.0042, px)).mul(smoothstep(-0.5, 0.0, w.y));
        const q = texture(tl, w);
        const soft = open.mul(open).mul(near);                           // no net at the bottom of a crease
        micro = q.rg.mul(2.0).sub(1.0).mul(soft).mul(U.micro.mul(X.micro ?? 1.0));
        pit = mix(float(1.0), q.b.mul(1.45).add(0.22).min(1.10), soft.mul(U.micro.mul(X.micro ?? 1.0)));
    }
    const xy = nt.rg.mul(2.0).sub(1.0).add(micro).toVar();
    const z = float(1.0).sub(xy.dot(xy)).max(0.03).sqrt();
    const m = new THREE.MeshPhysicalNodeMaterial();
    const dark = mix(float(1.0), open.mul(0.74).add(0.26), U.cracks);
    // ---- mud and water: their edge is ragged (two slow waves, the creases, the net); mud fills the creases, water runs into them and shines
    const g = positionGeometry || THREE.positionLocal, wob = g.x.mul(9.0).add(g.z.mul(6.0)).sin().mul(0.050).add(g.z.mul(17.0).sub(g.x.mul(13.0)).add(g.y.mul(5.0)).sin().mul(0.030)).add(open.mul(0.05)).add(pit.mul(0.06));
    const isHide = smoothstep(-0.5, 0.0, uv(1).y);                       // (not on ivory, horn and eyes)
    const muddy = float(1.0).sub(smoothstep(U.mudLine.sub(0.10), U.mudLine.add(0.05), g.y.add(wob))).mul(U.mud).mul(isHide).clamp(0.0, 1.0).toVar('hideMud');
    const damp = float(1.0).sub(smoothstep(U.wetLine.sub(0.05), U.wetLine.add(0.12), g.y.add(wob))).mul(U.wet).mul(isHide).clamp(0.0, 1.0).toVar('hideDamp');
    const clean = texture(src.map, st).rgb.mul(U.tint);
    // dust: by the hide's own up in the pose he was built in, in soft patches (four slow waves) whose borders follow the folds. The hide's own light and dark goes on under it
    const patch = g.x.mul(5.3).add(g.y.mul(3.1)).add(g.z.mul(2.3)).sin().mul(0.5).add(g.z.mul(7.9).sub(g.y.mul(4.7)).add(g.x.mul(3.0)).add(1.7).sin().mul(0.35)).add(g.z.mul(19.0).add(g.y.mul(23.0)).sub(g.x.mul(11.0)).sin().mul(0.18));
    const high = (THREE.normalGeometry || THREE.normalLocal).y.mul(smoothstep(0.2, 1.8, g.y).mul(0.42).add(0.13)).add(smoothstep(0.55, 2.55, g.y).mul(0.62)).add(0.16);
    const earth = smoothstep(0.02, 0.62, high.add(patch.mul(0.16)).add(open.sub(0.6).mul(0.45)).sub(float(1.0).sub(U.dust).mul(0.92))).mul(U.dust.min(1.0)).mul(isHide).mul(float(1.0).sub(thin.mul(0.45))).clamp(0.0, 1.0).toVar('hideDust');
    const grey = clean.dot(vec3(0.2126, 0.7152, 0.0722));
    const dry = mix(clean, U.dustColour.mul(grey.div(0.16).clamp(0.45, 1.5).mul(0.55).add(0.45)), earth.mul(0.86));
    const cake = U.mudColour.mul(pit.mul(0.45).add(0.62));
    const col = mix(dry.mul(mix(dark, float(1.0), muddy.mul(0.65))).mul(pit), cake, muddy.mul(0.90)).mul(mix(float(1.0), float(0.40), damp)).toVar('hideColour');
    m.colorNode = col;
    const lie = float(1.0).sub(muddy.mul(0.55));                         // a cake of mud smooths the relief under it
    const n0 = normalMap(vec3(xy.mul(lie).mul(0.5).add(0.5), z.mul(0.5).add(0.5)));
    const n = n0.add(positionViewDirection.mul(float(NV_MIN).sub(n0.dot(positionViewDirection)).max(0.0))).normalize();
    m.normalNode = n;
    // relief finer than a pixel is roughness
    const dx = THREE.dFdx(n), dy = THREE.dFdy(n);
    const spread = dx.dot(dx).add(dy.dot(dy)).mul(0.3183).min(0.18);
    const rough = mix(mix(mix(pk.g, float(0.95), earth.mul(0.8)), float(0.88), muddy), float(0.30).add(pit.mul(0.10)), damp.mul(0.85));
    const a = rough.mul(rough);
    m.roughnessNode = a.mul(a).add(spread).pow(0.25).clamp(0.03, 1.0);
    m.metalnessNode = float(0.0);
    m.aoNode = pk.r.mul(open.mul(0.55).add(0.45));
    // the one dull lobe: none of it from the bottom of a crease (three reads only the material's property for this: setupSpecular replaced, as velvet_cuticle.js does)
    const k = max(open.mul(open).mul(float(1.0).sub(earth.mul(0.75))), damp.mul(0.8));      // (water shines in the creases too; dust does not shine)
    m.setupSpecular = function () {
        T.ior.assign(float(1.5));
        T.specularColor.assign(vec3(k.mul(0.04)));
        T.specularColorBlended.assign(mix(T.specularColor, T.diffuseColor.rgb, T.metalness));
        T.specularF90.assign(k);
    };
    // ---- light through the ears: what falls on the far side comes out warm on this one. Veins and the thick root stop it (they are painted into `thin`)
    const through = U.throughColour.mul(col.max(0.0).sqrt()).mul(thin).mul(U.through);
    const base = m.setupLightingModel.bind(m);
    m.setupLightingModel = (builder) => {
        const model = base(builder);
        const direct = model.direct.bind(model);
        model.direct = (args, b) => {
            if (X.fold) {
                const edge = float(1.0).sub(open).max(0.0).sqrt(), over = THREE.normalViewGeometry.dot(args.lightDirection).clamp(0.0, 1.0).sub(edge).add(0.30).div(0.60).clamp(0.0, 1.0);
                direct({ ...args, lightColor: args.lightColor.mul(mix(float(1.0), over.mul(over).mul(float(3.0).sub(over.mul(2.0))), float(X.fold))) }, b);
            } else direct(args, b);
            const back = n.dot(args.lightDirection).negate().add(0.12).div(1.12).clamp(0.0, 1.0);
            const ahead = positionViewDirection.negate().dot(args.lightDirection).clamp(0.0, 1.0).pow(4.0).mul(0.8).add(0.85);
            args.reflectedLight.directDiffuse.addAssign(args.lightColor.mul(back.mul(ahead)).mul(through).mul(1.0 / Math.PI));
        };
        const ind = model.indirectDiffuse.bind(model);
        model.indirectDiffuse = (b) => {
            ind(b);
            const env = builder.environmentNode;
            if (env) {
                const back = normalWorld.negate();
                const irr = env.context({ getUV: () => back, getTextureLevel: () => float(1.0) }).mul(Math.PI).mul(materialEnvIntensity ?? 1.0);
                b.context.reflectedLight.indirectDiffuse.addAssign(irr.mul(through).mul(0.35 / Math.PI));
            }
        };
        return model;
    };
    m.name = (src.name || 'hide') + '_hide';
    return m;
}

// A FEW HAIR CARDS IN HIS OWN MESH (tail tuft, lashes, bristles; the glb's material says { bestiary: 'hair_cards' }): the plain cut-out of the glb, but a hair thinner than a pixel stays a hair. In a smaller mip its coverage sinks
// under the cut and it breaks into dots; here what is read is lifted by as much as the mip has thinned it, and the edge is one pixel soft
export function dressHairs(o) {
    const { texture, uv, float, vec2, fwidth, max, log2, dFdx, dFdy, vec3 } = THREE, src = o.material, map = src.map;
    if (map && !o.userData.bestiaryHairs) {
        map.anisotropy = 8; map.needsUpdate = true;
        const m = new THREE.MeshPhysicalNodeMaterial({ roughness: src.roughness ?? 0.55, metalness: 0.0, specularIntensity: 0.22, side: THREE.DoubleSide, vertexColors: src.vertexColors, alphaTest: 0.5 });        // (black hair with a full shine turned the blue of the sky)
        m.color.copy(src.color);
        const size = vec2(map.image.width, map.image.height), px = uv().mul(size), rate = max(dFdx(px).dot(dFdx(px)), dFdy(px).dot(dFdy(px))), mip = log2(rate.max(1.0)).mul(0.5);
        const a = texture(map).a.mul(mip.mul(0.62).add(1.0)).clamp(0.0, 1.0);
        m.opacityNode = a.sub(0.42).div(max(fwidth(a), float(0.08))).add(0.5).clamp(0.0, 1.0);
        m.maskShadowNode = texture(map).a.greaterThan(0.42);                             // (the shadow pass reads neither opacityNode nor a map that sits inside a node: without this every card throws the shadow of its whole square, a hard dark patch under the eye)
        m.alphaToCoverage = true;
        m.name = src.name; m.userData = src.userData;
        o.material = m;
        o.userData.bestiaryHairs = true;
    }
    o.castShadow = o.receiveShadow = true;
    o.frustumCulled = false;
}

// dress a mesh whose material carries the key (bestiary.js's mesh walk, before every family's own route)
export function dressHide(o, U) {
    o.material = hideMaterial(o.material, U);
    o.castShadow = true;
    o.receiveShadow = true;
    o.frustumCulled = false;                       // (skinned: the bind pose's bounds would cull a raised trunk)
    o.userData.bestiaryHide = true;
}
