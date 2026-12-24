// insect_eye.js: THE EYE OF A BEE, for any eye whose material says so (extras `deep`): thousands of lenses under one clear, nearly smooth skin. So it is three things at once, and none of them a dull shell:
//   the skin    a wet gloss of its own: the sky stands in its upper half with a soft edge, the sun as one small hard glint; the lenses only roughen it a little
//   the lenses  break a second, fainter shine into grains when one comes near
//   the depth   black where one looks straight into the lenses, deep brown toward the rim, where one looks between them, and a red brown glow where the sun comes in from behind
// Reads the eye's own pages (colour, normal, R occlusion). beetle_cuticle.js hands it the material.
const THREE = globalThis.THREE;

export function deepEye(src) {
    const { texture, uv, vec3, float, mix, normalMap, normalView, positionViewDirection, smoothstep } = THREE;
    for (const t of [src.normalMap, src.roughnessMap]) if (t) t.colorSpace = THREE.NoColorSpace;
    for (const t of [src.map, src.normalMap, src.roughnessMap]) if (t) { t.anisotropy = 16; t.needsUpdate = true; }
    const E = src.userData?.deep || {}, st = uv(), V = positionViewDirection, m = new THREE.MeshSSSNodeMaterial();
    const front = (n) => n.add(V.mul(float(0.02).sub(n.dot(V)).max(0.0))).normalize();                     // (never away from the eye that looks)
    const lens = normalMap(texture(src.normalMap, st)), calm = normalMap(texture(src.normalMap, st).bias(E.calm ?? 3.5));
    const skin = front(mix(calm, lens, E.pits ?? 0.10)).toVar('eyeSkin'), under = front(mix(calm, lens, E.lens ?? 0.60)).toVar('eyeLens');
    const bend = (n) => { const a = THREE.dFdx(n), b = THREE.dFdy(n); return a.dot(a).add(b.dot(b)).mul(0.5).min(0.18); }, wide = (r, n) => float(r * r * r * r).add(bend(n)).pow(0.25).min(1.0);
    const rim = float(1.0).sub(calm.dot(V).clamp(0.0, 1.0)).toVar('eyeRim');
    m.colorNode = texture(src.map, st).rgb.mul(E.dark ?? 0.55).add(vec3(...(E.brown ?? [0.155, 0.052, 0.020])).mul(smoothstep(0.12, 0.95, rim)));
    m.normalNode = under;
    m.roughnessNode = wide(E.rough ?? 0.34, under);
    m.metalnessNode = float(0.0);
    m.aoNode = texture(src.roughnessMap, st).r;
    m.ior = E.ior ?? 1.60;                                     // (at 1.85 the whole sky lies on it as a grey sheen; it is black with one hard bright window)
    m.specularIntensity = 1.0;
    m.clearcoatNode = float(1.0);
    m.clearcoatNormalNode = skin;
    m.clearcoatRoughnessNode = wide(E.gloss ?? 0.10, skin);
    m.thicknessColorNode = vec3(...(E.glow ?? [0.42, 0.105, 0.028])).mul(smoothstep(0.25, 1.0, rim).mul(0.85).add(0.05));
    m.thicknessDistortionNode = float(0.35);
    m.thicknessAmbientNode = float(0.0);
    m.thicknessAttenuationNode = float(1.0);
    m.thicknessPowerNode = float(2.2);
    m.thicknessScaleNode = float(1.6);
    m.name = (src.name || 'eye') + '_deep';
    return m;
}
