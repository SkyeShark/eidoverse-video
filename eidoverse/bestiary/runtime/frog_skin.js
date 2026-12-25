// frog_skin.js: THE SKIN OF A LEOPARD FROG: thin, tight and WET: a film of water over fine warts and folds.      const m = frogHide(src, { film: 1, soft: 1 });   src: the material as the glTF loader gives it (base, normal, orm, coat: R how wet, G how thin, B the flesh of the mouth)
//   * the film follows every wart and fold: a lamp makes many small sharp lights on her and no broad sheen, the two ridges carry it like a wire;
//   * light goes a little round her corners and shines through webs, throat, lids and finger tips where the skin is thin;
//   * the eye lies on the same page: there the film is whole, the only true mirror.
const THREE = globalThis.THREE;

function softLight(m, { through, thin, soft }) {
    const base = m.setupLightingModel.bind(m), { vec3 } = THREE;
    m.setupLightingModel = (builder) => {
        const model = base(builder), direct = model.direct.bind(model);
        model.direct = (a, b) => {
            const out = a.reflectedLight, before = out.directDiffuse.toVar();
            direct(a, b);
            const n = THREE.normalView, l = a.lightDirection, nl = n.dot(l), w = vec3(0.30, 0.15, 0.10).mul(soft);
            const round = nl.add(w).div(w.add(1.0)).clamp(0.0, 1.0).pow(vec3(1.12)).div(w.mul(0.55).add(1.0));
            const into = THREE.positionViewDirection.negate().dot(l).clamp(0.0, 1.0), back = nl.negate().mul(0.5).add(0.5).clamp(0.0, 1.0), pass = thin.mul(back.mul(0.45).add(into.pow(5.0).mul(0.7)));
            out.directDiffuse.assign(before.add(a.lightColor.mul(1.0 / Math.PI).mul(THREE.diffuseColor.rgb.mul(round).add(through.mul(pass)))));
        };
        return model;
    };
}

export function frogHide(src, o = {}) {
    const { texture, uv, vec3, float, mix, normalMap, uniform } = THREE, m = new THREE.MeshPhysicalNodeMaterial(), st = uv(), U = { film: uniform(o.film ?? 1.0), soft: uniform(o.soft ?? 1.0) };
    src.map.colorSpace = THREE.SRGBColorSpace;
    for (const t of [src.map, src.normalMap, src.roughnessMap, src.clearcoatMap]) if (t) { t.anisotropy = 8; t.needsUpdate = true; }
    const orm = texture(src.roughnessMap, st), coat = texture(src.clearcoatMap, st), n = normalMap(texture(src.normalMap, st)), eye = coat.r.smoothstep(0.90, 0.98), wet = coat.b;
    m.colorNode = texture(src.map, st).rgb;
    m.normalNode = n;
    const dx = THREE.dFdx(n), dy = THREE.dFdy(n), spread = dx.dot(dx).add(dy.dot(dy)).mul(0.3183).min(0.18);                   // grain too small for the pixel becomes roughness, so nothing sparkles from afar
    m.roughnessNode = orm.g.pow(4.0).add(spread).pow(0.25).clamp(0.06, 1.0);
    m.metalnessNode = float(0.0);
    m.aoNode = orm.r;
    const gn = THREE.normalViewGeometry;
    m.clearcoatNode = mix(mix(coat.r.mul(1.35).min(0.95), float(0.85), wet), float(1.0), eye).mul(U.film).clamp(0.0, 1.0);
    m.clearcoatRoughnessNode = mix(mix(float(0.13), float(0.12), wet).pow(4.0).add(spread.mul(0.6)).pow(0.25), float(0.04), eye);
    m.clearcoatNormalNode = gn.add(n.sub(gn).mul(0.92)).normalize();
    softLight(m, { through: m.colorNode.sqrt().mul(vec3(0.92, 0.62, 0.36)).mul(0.8), thin: coat.g.mul(eye.oneMinus()).mul(0.65).mul(U.soft), soft: mix(float(0.80).add(coat.g.mul(0.9)), float(0.0), eye).mul(U.soft) });
    m.side = THREE.DoubleSide; m.shadowSide = THREE.BackSide;                                  // webs and folds are seen from both sides (shadows as with one)
    m.userData.U = U; m.name = 'frog_skin';
    return m;
}

/** the runtime's way in (bestiary.js, a material whose extras say bestiary: 'frog_skin'): one material for all her meshes; its numbers come back as api's */
export function dressFrog(o, have = null, opts = {}) { const u = have ?? { material: frogHide(o.material, opts || {}) }; o.material = u.material; o.castShadow = o.receiveShadow = true; o.frustumCulled = false; return u; }
