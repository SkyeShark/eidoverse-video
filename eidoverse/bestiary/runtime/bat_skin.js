// bat_skin.js: WHAT A BAT WEARS: thin dark skin that the sun shines through (veins, threads and fingers stand in it), short soft hair, a dark wet eye.
// Three materials, by the word in his glb's extras (bestiary): 'bat_hide' (body, head, ears), 'bat_wing', 'bat_hair' (the cards). Each page's third picture: r how open to the sky, g how rough, b how much hair, a how thin the skin.
//   * light that stands behind thin skin comes through it, dyed by the skin at large (a wide look at the page: its grain belongs to the surface, not to the light), red farther than blue; his own other side must not shade it: the shadow is asked a finger's breadth nearer to the sun;
//   * hair, painted or on cards, takes light softly round its corners and has no broad gloss; against the sun its edge burns pale;
//   * the eye lies on the same page and is the only mirror on him.
const THREE = globalThis.THREE;

const pages = (src) => { src.map.colorSpace = THREE.SRGBColorSpace; for (const t of [src.map, src.normalMap, src.roughnessMap]) if (t) { t.anisotropy = 8; t.needsUpdate = true; } };

/** U: { through, soft, rim } uniforms and `sun`, the way to the scene's sun, kept by follow() */
export function batUniforms(o = {}) { return { through: THREE.uniform(o.through ?? 1.0), soft: THREE.uniform(o.soft ?? 1.0), rim: THREE.uniform(o.rim ?? 1.0), sun: THREE.uniform(new THREE.Vector3(0.3, 0.9, 0.3).normalize()) }; }

function follow(o, U) { let sun = null; const before = o.onBeforeRender; o.onBeforeRender = function (r, scene, ...x) { if (!sun?.parent) scene.traverse((q) => { if (!sun?.parent && q.isDirectionalLight && q.castShadow) sun = q; }); if (sun) U.sun.value.copy(sun.position).sub(sun.target.position).normalize(); before?.call(this, r, scene, ...x); }; }

// THE NORMAL OF A SKIN THAT SHRINKS AND FOLDS. three carries a normal along by the joints' own matrix, as if it were a way along the skin; a place of the folded wing is drawn together to a tenth or lies turned over, and there that is
// another direction altogether (dark patches with hard edges on the open wing). Right is the cross product of two ways along the skin: the matrix's cofactors. Everything else of the skinning stays three's.
function skinNormals(m) {
    const { skinning, morphReference, normalLocal, tangentLocal, positionLocal, add } = THREE; if (!skinning || !morphReference) return;
    const own = m.setupPosition.bind(m);
    m.setupPosition = (builder) => {
        const { object, geometry } = builder; if (!object.isSkinnedMesh) return own(builder);
        if (geometry.morphAttributes.position || geometry.morphAttributes.normal) morphReference(object).toStack();
        const S = skinning(object);
        S.getSkinnedNormalAndTangent = function (bones = this.boneMatricesNode, normal = normalLocal, tangent = tangentLocal) {
            const I = this.skinIndexNode, W = this.skinWeightNode, B = this.bindMatrixInverseNode.mul(add(W.x.mul(bones.element(I.x)), W.y.mul(bones.element(I.y)), W.z.mul(bones.element(I.z)), W.w.mul(bones.element(I.w)))).mul(this.bindMatrixNode).toVar(), a = B.element(0).xyz, b = B.element(1).xyz, c = B.element(2).xyz;
            return { skinNormal: b.cross(c).mul(normal.x).add(c.cross(a).mul(normal.y)).add(a.cross(b).mul(normal.z)).normalize(), skinTangent: B.transformDirection(tangent).xyz };
        };
        S.toStack(); return positionLocal;
    };
}

function lit(m, { hair, through, base, U, edge = 0 }) {
    const own = m.setupLightingModel.bind(m), { vec3, float, normalView, positionViewDirection, normalWorld, materialEnvIntensity } = THREE;
    m.setupLightingModel = (builder) => {
        const model = own(builder), direct = model.direct.bind(model), ind = model.indirectDiffuse.bind(model);
        model.direct = (a, b) => {
            const out = a.reflectedLight, before = out.directDiffuse.toVar(), shine = out.directSpecular.toVar(); direct(a, b);
            const faces = THREE.normalViewGeometry.mul(THREE.faceDirection ?? float(1.0)).dot(a.lightDirection).smoothstep(-0.02, 0.14); out.directSpecular.assign(shine.add(out.directSpecular.sub(shine).mul(faces)));                       // (no gloss from a sun that stands behind the skin: the page's small folds caught it, white flecks on the wing's hanging edge)
            const n = normalView, l = a.lightDirection, nl = n.dot(l), w = hair.mul(0.42).add(0.10).mul(U.soft), round = nl.add(w).div(w.add(1.0)).clamp(0.0, 1.0).div(w.mul(0.5).add(1.0));
            const into = positionViewDirection.negate().dot(l).clamp(0.0, 1.0), back = nl.negate().clamp(0.0, 1.0);
            let sum = base.mul(round);
            if (through) sum = sum.mul(through.a.mul(0.25).oneMinus()).add(through.rgb.mul(through.a).mul(back.mul(into.pow(3.0).mul(0.55).add(0.85))).mul(U.through));                      // (only where the sun stands behind it)
            const nv = n.dot(positionViewDirection).abs(), burn = nv.mul(1.35).oneMinus().clamp(0.0, 1.0).pow(1.6).mul(into.pow(2.0)).mul(hair).mul(edge).mul(U.rim);
            sum = sum.add(base.mul(0.75).add(vec3(0.22, 0.19, 0.13)).mul(burn));
            out.directDiffuse.assign(before.add(a.lightColor.mul(1.0 / Math.PI).mul(sum)));
        };
        if (through) model.indirectDiffuse = (b) => { ind(b); const env = builder.environmentNode; if (env) { const nb = normalWorld.negate(); b.context.reflectedLight.indirectDiffuse.addAssign(env.context({ getUV: () => nb, getTextureLevel: () => float(1.0) }).rgb.mul(materialEnvIntensity ?? 1.0).mul(through.rgb.mul(through.a)).mul(0.06).mul(U.through)); } };
        return model;
    };
}

export function batHide(src, U, wing = false) {
    const { texture, uv, vec3, vec4, float, normalMap } = THREE; pages(src);
    const m = new THREE.MeshPhysicalNodeMaterial({ side: wing ? THREE.DoubleSide : THREE.FrontSide, metalness: 0 }), st = uv(), pk = texture(src.roughnessMap, st), c = texture(src.map, st).rgb, n = normalMap(texture(src.normalMap, st)), hair = wing ? float(0.0) : pk.b, eye = wing ? float(0.0) : pk.g.smoothstep(0.13, 0.09);
    m.colorNode = c; m.normalNode = n; m.metalnessNode = float(0.0); m.aoNode = pk.r; m.ior = 1.42;
    const dx = THREE.dFdx(n), dy = THREE.dFdy(n), grain = dx.dot(dx).add(dy.dot(dy)).mul(0.30).min(0.25); m.roughnessNode = pk.g.pow(4.0).add(grain).pow(0.25).clamp(0.05, 1.0);
    m.specularIntensityNode = wing ? float(0.42) : hair.mul(0.85).oneMinus();
    const wide = texture(src.map, st).bias(4.0).rgb.mul(0.8).add(c.mul(0.2)), through = vec4(vec3(wide.r.mul(5.0).add(0.016).min(1.0), wide.g.mul(3.8).add(0.006).min(0.60), wide.b.mul(3.2).add(0.003).min(0.40)), pk.a.mul(eye.oneMinus()));                       // (blood dyes it: pale skin too, the ears, glows rosy against the sun, never white)
    m.receivedShadowPositionNode = THREE.positionWorld.add(vec3(U.sun).mul(pk.a.mul(wing ? 0.0045 : 0.0035).add(hair.mul(0.0030)).add(0.0002)));                       // (painted hair asks above the locks that lie on it: else each of them throws its own dark spot)
    lit(m, { hair, through, base: c, U, edge: 0.6 }); skinNormals(m); m.name = wing ? 'bat_wing' : 'bat_hide'; m.userData = { ...src.userData, U }; return m;
}

export function batHair(src, U) {
    const { texture, uv, vec3, float, attribute, positionWorld } = THREE; src.map.colorSpace = THREE.SRGBColorSpace; src.map.anisotropy = 8; src.map.needsUpdate = true;
    const m = new THREE.MeshPhysicalNodeMaterial({ side: THREE.DoubleSide, metalness: 0, roughness: 0.78 }), t = texture(src.map, uv()), c = t.rgb.mul(attribute('color', 'vec3')).mul(1.08);
    m.colorNode = c; m.opacityNode = t.a; m.alphaTest = src.alphaTest || 0.34; const px = uv().mul(THREE.vec2(src.map.image?.width ?? 2048, src.map.image?.height ?? 1024)), lod = THREE.dFdx(px).dot(THREE.dFdx(px)).max(THREE.dFdy(px).dot(THREE.dFdy(px))).max(1.0).log2().mul(0.5);
    m.alphaTestNode = lod.sub(0.5).div(2.0).clamp(0.0, 1.0).mul(0.20).sub(lod.sub(3.2).div(1.5).clamp(0.0, 1.0).mul(0.10)).add(m.alphaTest);                       // (from a little farther off neighbouring hairs run together in the smaller pictures of the sheet: the cut rises with them, or every lock becomes a leaf)
    m.specularIntensityNode = float(0.12); m.normalNode = THREE.normalViewGeometry;                             // (both faces of a card take the light as the coat under it does)
    m.receivedShadowPositionNode = positionWorld.add(vec3(U.sun).mul(0.0028));
    lit(m, { hair: float(1.0), through: null, base: c, U, edge: 1.0 }); skinNormals(m); m.name = 'bat_hair'; m.userData = { ...src.userData, U }; return m;
}

/** the runtime's way in (bestiary.js, a material whose extras say bestiary: 'bat_hide' | 'bat_wing' | 'bat_hair') */
export function dressBat(o, U) {
    const k = o.material.userData.bestiary; o.material = k === 'bat_hair' ? batHair(o.material, U) : batHide(o.material, U, k === 'bat_wing'); if (k === 'bat_wing') o.material.shadowSide = THREE.DoubleSide;
    o.receiveShadow = true; o.castShadow = k !== 'bat_hair'; o.frustumCulled = false;                       // (the skin under the coat throws his shadow; single strands threw dark patches on bare skin, as coarse as the shadow's picture, and dark ticks on the rock)
    follow(o, U); return U;
}
