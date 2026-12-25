// toad_skin.js: THE HIDE OF A DESERT TOAD: leather with a thin wet film, not rubber and not glaze.      const m = toadHide(src, { film: 1, soft: 1 });   src: the material as the glTF loader gives it (base, normal, orm, coat: R how wet, G how thin)
//   * light goes a little round its corners, red farther than blue (a third of what an axolotl lets through), and through throat, lids and finger tips where they are thin;
//   * the film is a second, smooth surface: where the hide is wet it stands in the hollows and on the crowns of the grains, so a lamp makes many small glints and no broad gloss;
//   * the eye lies on the same page: there the film is whole and smooth, the only true mirror on him.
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

export function toadHide(src, o = {}) {
    const { texture, uv, vec3, float, mix, normalMap, uniform } = THREE, m = new THREE.MeshPhysicalNodeMaterial(), st = uv(), U = { film: uniform(o.film ?? 1.0), soft: uniform(o.soft ?? 1.0) };
    src.map.colorSpace = THREE.SRGBColorSpace;
    for (const t of [src.map, src.normalMap, src.roughnessMap, src.clearcoatMap]) if (t) { t.anisotropy = 8; t.needsUpdate = true; }
    const orm = texture(src.roughnessMap, st), coat = texture(src.clearcoatMap, st), n = normalMap(texture(src.normalMap, st)), eye = coat.r.smoothstep(0.90, 0.98), wet = coat.b;                                 // (wet: the flesh inside his mouth)
    m.colorNode = texture(src.map, st).rgb;
    m.normalNode = n;
    const dx = THREE.dFdx(n), dy = THREE.dFdy(n), spread = dx.dot(dx).add(dy.dot(dy)).mul(0.3183).min(0.18);                   // grain too small for the pixel becomes roughness, so nothing sparkles from afar
    m.roughnessNode = orm.g.pow(4.0).add(spread).pow(0.25).clamp(0.06, 1.0);
    m.metalnessNode = float(0.0);
    m.aoNode = orm.r;
    const gn = THREE.normalViewGeometry;
    m.clearcoatNode = mix(mix(coat.r.mul(0.40), float(0.75), wet), float(1.0), eye).mul(U.film).clamp(0.0, 1.0);
    m.clearcoatRoughnessNode = mix(mix(float(0.30), float(0.16), wet).pow(4.0).add(spread.mul(0.8)).pow(0.25), float(0.045), eye);
    m.clearcoatNormalNode = gn.add(n.sub(gn).mul(0.62)).normalize();
    softLight(m, { through: m.colorNode.sqrt().mul(vec3(0.90, 0.36, 0.26)).mul(0.7), thin: coat.g.mul(eye.oneMinus()).mul(0.55).mul(U.soft), soft: mix(float(0.85).add(coat.g.mul(0.8)), float(0.0), eye).mul(U.soft) });
    m.userData.U = U; m.name = 'toad_hide';
    return m;
}

/** the runtime's way in (bestiary.js, a material whose extras say bestiary: 'toad_hide'): one material for all his meshes; its numbers come back as api's */
export function dressToad(o, have = null, opts = {}) { const u = have ?? { material: toadHide(o.material, opts || {}) }; o.material = u.material; o.castShadow = o.receiveShadow = true; o.frustumCulled = false; return u; }
