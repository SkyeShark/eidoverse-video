// velvet_cuticle.js: A SHORT, DENSE COAT PAINTED INTO A BODY'S OWN MAPS, for any creature whose glb material says
// extras { bestiary: 'velvet' } (a tarantula's shell; a bee's or a moth's thorax can wear it). One material for the hairy and the bare parts of a body, so
// the whole animal is one draw call.
//   map            the painted coat (sRGB)
//   normalMap      the clay's forms, the hairs' lie and round sections, the bare skin's creases
//   roughnessMap   the PACK: R occlusion, G roughness, B the pile (1 hair, 0 bare: fangs, eyes, joints' skin, bare lines)
//
// WHAT MAKES IT VELVET, and what it leaves out:
//   * no shine of its own where hair grows: the skin's one dielectric lobe (F0 0.04) fades with the pile to PILE_SPEC of itself: light that enters a pile is
//     caught between the hairs. Bare parts keep the whole lobe at their baked roughness (an eye 0.07, a fang 0.2): glossy without a clear coat;
//   * a SHEEN toward the edge: seen aslant one looks along the sides and tips of many hairs. three's Charlie lobe, its colour the coat's own (the square root
//     of the painted colour, so a black thigh gets a dim grey rim and a flame a warm one), times U.sheen;
//   * light THROUGH the tips at the rim, against the sun: a cheap wrap of the hairs' colour (U.glow), nothing on bare parts;
//   * the hairs' relief finer than a pixel becomes roughness (Toksvig over the mips and the shading normal's own spread, as beetle_cuticle.js does), so a
//     walking animal does not glitter.
const THREE = globalThis.THREE;
const ANISOTROPY = 16;
const PILE_SPEC = 0.12;
const NV_MIN = 1.0e-3;                          // (the sheen lobe has no floor at N.V = N.L = 0: beetle_cuticle.js, SHEEN_NV_MIN)
const TOKSVIG_DEAD = 0.0035;

export function velvetUniforms(opts = {}, U = {}) {
    return {
        tint: U.tint ?? THREE.uniform(new THREE.Color(opts.tint ?? 0xffffff)),
        sheen: THREE.uniform(opts.velvetSheen ?? 0.16),
        glow: THREE.uniform(opts.velvetGlow ?? 0.08),
    };
}

export function velvetMaterial(src, U) {
    const { texture, uv, vec3, float, mix, normalMap, positionViewDirection } = THREE;
    const T = THREE.TSL || THREE;
    if (src.map) src.map.colorSpace = THREE.SRGBColorSpace;
    for (const t of [src.normalMap, src.roughnessMap]) if (t) t.colorSpace = THREE.NoColorSpace;
    for (const t of [src.map, src.normalMap, src.roughnessMap]) if (t) { t.anisotropy = ANISOTROPY; t.needsUpdate = true; }
    const st = uv();
    const col = texture(src.map, st).rgb.mul(U.tint);
    const pk = texture(src.roughnessMap, st);
    const pile = pk.b;
    const nt = texture(src.normalMap, st);
    const m = new THREE.MeshPhysicalNodeMaterial();
    m.colorNode = col;
    const n0 = normalMap(nt);
    const n = n0.add(positionViewDirection.mul(float(NV_MIN).sub(n0.dot(positionViewDirection)).max(0.0))).normalize();
    m.normalNode = n;
    const rl = nt.rgb.mul(2.0).sub(1.0).length().add(TOKSVIG_DEAD).min(1.0);
    const r2 = rl.mul(rl);
    const dx = THREE.dFdx(n), dy = THREE.dFdy(n);
    const varN = r2.oneMinus().mul(2.0).div(rl.mul(3.0).sub(r2.mul(rl)).max(1.0e-4)).min(0.5).add(dx.dot(dx).add(dy.dot(dy)).mul(0.3183).min(0.18));
    m.roughnessNode = pk.g.mul(pk.g).mul(pk.g).mul(pk.g).add(varN).pow(0.25).min(1.0);
    m.metalnessNode = float(0.0);
    m.aoNode = pk.r;
    m.sheenNode = col.max(0.0).sqrt().mul(vec3(0.97, 0.96, 1.0)).mul(U.sheen).mul(pile);
    m.sheenRoughnessNode = float(0.42);
    // the one dielectric lobe, dimmed where the pile stands (three reads only the material's property for this: setupSpecular replaced, as
    // beetle_cuticle.js's flatBaseFresnel does)
    const k = mix(float(1.0), float(PILE_SPEC), pile);
    m.setupSpecular = function () {
        T.ior.assign(float(1.5));
        T.specularColor.assign(vec3(k.mul(0.04)));
        T.specularColorBlended.assign(mix(T.specularColor, T.diffuseColor.rgb, T.metalness));
        T.specularF90.assign(k);
    };
    // light through the tips: each light's share behind the surface, at the limb only
    const base = m.setupLightingModel.bind(m);
    m.setupLightingModel = (builder) => {
        const model = base(builder);
        const direct = model.direct.bind(model);
        model.direct = (args, b) => {
            direct(args, b);
            const nl = n.dot(args.lightDirection), rim = n.dot(positionViewDirection).oneMinus().clamp(0.0, 1.0).pow(3.0);
            const back = nl.add(0.45).div(1.45).clamp(0.0, 1.0).sub(nl.clamp(0.0, 1.0)).max(0.0);
            args.reflectedLight.directDiffuse.addAssign(args.lightColor.mul(col.max(0.0).sqrt()).mul(back.mul(rim)).mul(pile).mul(U.glow));
        };
        return model;
    };
    m.name = (src.name || 'velvet') + '_velvet';
    return m;
}

// dress a mesh whose material carries the key (bestiary.js's mesh walk, before every family's own route)
export function dressVelvet(o, U) {
    o.material = velvetMaterial(o.material, U);
    o.castShadow = true;
    o.receiveShadow = true;
    o.frustumCulled = false;                       // (skinned: the bind pose's bounds would cull a stretched leg)
    o.userData.bestiaryVelvet = true;
}
