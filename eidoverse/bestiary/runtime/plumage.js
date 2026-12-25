// plumage.js: A FEATHERED CREATURE'S MATERIALS, by the glb's extras key:
//   bestiary 'plumage'     the maps as they are (albedo with coverage, normal, page: occlusion, roughness, blue = how much light comes through). `part: 'plume'`: every feather, one leaf seen from both sides, alpha tested, with a tone of its own (COLOR_0); `under` (share of the page): a flight feather's face
//                          seen from below lies so much lower on the page. In the open wing the sun behind a thin feather shines through it in the feather's own colour. `air` says how open the wings are: 0 closed (they lie in a pile, nothing shines through) .. 1 in the air.
//   bestiary 'raptor_eye'  an iris behind a clear cornea. The mesh carries the eye's axis as its normal and the eye's own x as its tangent (w: the hand); the dome's shape lies in the normal map. The view ray bends at the surface
//                          (extras.eye.ior) and is followed to the iris' disc `iris_at` mm from the globe's middle: round and awake from the front and from the side. `gaze` shifts it (radians), `pupil` opens it (1 as painted).
// create({ ... }) hands U in; setAir(U, k) also drives the morph target 'sleek' of the meshes that have one.
import { stanceSize } from './stance_size.js';
const THREE = globalThis.THREE;

export function plumageUniforms(opts = {}) {
    const U = {
        air: THREE.uniform(opts.air ?? 0.0), glow: THREE.uniform(opts.glow ?? 0.32),
        sun: THREE.uniform(new THREE.Vector3(0.4, 0.8, 0.45).normalize()), sunColor: THREE.uniform(new THREE.Color(2.2, 2.1, 1.9)),
        pupil: THREE.uniform(opts.pupil ?? 1.0), meshes: [],
    };
    U.sun.onRenderUpdate((frame) => { if (frame.scene) seeSun(frame.scene, U); });
    return U;
}

export function dressPlumage(o, U) {
    const x = o.material.userData || {};
    if (x.bestiary === 'raptor_eye') o.material = raptorEye(o.material, U);
    else {
        const m = o.material;
        for (const t of [m.map, m.normalMap, m.roughnessMap, m.aoMap]) if (t) t.anisotropy = 8;
        if (x.part === 'plume' || x.part === 'quills') {                       // single leaves seen from both sides, alpha tested, a tone of its own for every feather (COLOR_0)
            const { uv, texture, float, vec2, vec4, max, dot, normalize, normalViewGeometry, faceDirection, cameraViewMatrix, frontFacing, select, normalMap, attribute } = THREE;
            const u = uv(), under = x.under ?? 0;
            // a flight feather has two faces of its own on the page: from below it wears the tile `under` lower
            const at = under ? vec2(u.x, u.y.add(select(frontFacing.not().and(u.y.lessThan(under)), float(under), float(0)))) : u;
            const c = texture(m.map, at), page = texture(m.roughnessMap, at), tone = o.geometry.hasAttribute('color') ? attribute('color', 'vec3') : null;
            m.alphaTest = 0.5; m.transparent = false; m.side = x.part === 'quills' ? THREE.FrontSide : THREE.DoubleSide; m.shadowSide = THREE.DoubleSide;
            // (a small feather seen from behind shows its pale under side, near the colour of the wing's lining: an end that peeps through the lining is lost in it; the engine multiplies the tone in by itself)
            const back = under ? frontFacing.not().and(u.y.greaterThanEqual(2 * under)) : null, rgb = back ? select(back, c.rgb.mul(0.10).add(THREE.vec3(0.45, 0.415, 0.36)), c.rgb) : c.rgb;
            m.colorNode = vec4(rgb, c.a);
            m.normalNode = normalMap(texture(m.normalMap, at));
            m.roughnessNode = page.g; m.aoNode = page.r;
            // THE SUN THROUGH THE FEATHERS: by the angle of the WING'S OWN bent surface (not of the fine relief), so it comes and goes with the turn of the wing and never by feathers; how many feathers lie over each other is on the page (blue).
            // (and always a little of the whole sky's light from the other side: a wing or a fanned tail in its own shade is pale, not brown.)
            // What comes through has passed the pigment on its way: a pale under side glows in the feather's deep colour, a tail of pale rust burns orange
            const L = normalize(cameraViewMatrix.mul(vec4(U.sun, 0)).xyz), N = normalize(normalViewGeometry).mul(m.side === THREE.DoubleSide ? faceDirection : float(1)), k = tone ? rgb.mul(tone) : rgb;
            m.emissiveNode = k.mul(k).mul(1.15).add(k.mul(0.12)).mul(U.sunColor).mul(max(dot(N, L).negate(), float(0)).add(0.28)).mul(page.b).mul(U.air).mul(U.glow);
        }
        if (x.part === 'body' && x.thin) {                                    // the few thin places of the body page: the long feathers under the tail, the arm's rear edge
            const { uv, texture, float, vec4, max, dot, normalize, normalViewGeometry, cameraViewMatrix } = THREE, k = texture(m.map, uv()).rgb, L = normalize(cameraViewMatrix.mul(vec4(U.sun, 0)).xyz);
            m.emissiveNode = k.mul(k).mul(1.15).add(k.mul(0.12)).mul(U.sunColor).mul(max(dot(normalize(normalViewGeometry), L).negate(), float(0)).add(0.28)).mul(texture(m.roughnessMap, uv()).b).mul(U.air).mul(U.glow);
        }
        m.metalness = 0; m.metalnessMap = null;
        // barbs and their hooks scatter the light: half the glint of a smooth skin, and hardly more at a flat angle (else the whole wing turns silver when the sun stands low over it)
        const { specularColor, specularColorBlended, specularF90, vec3: v3 } = THREE;
        if (specularColor && specularF90) m.setupSpecular = () => { specularColor.assign(v3(0.022)); specularColorBlended?.assign(v3(0.022)); specularF90.assign(0.12); };
    }
    // feathers lie millimetres apart: a layer throws no hard edge on the next one, only what stands further off the plumage does (the head on the breast, the wing on the flank)
    if (x.bestiary === 'plumage') {
        const near = THREE.float(0.006), far = THREE.float(0.045);
        let reach = x.part === 'quills' ? near : x.part === 'plume' && x.under ? THREE.select(THREE.uv().y.lessThan(2 * x.under), near, far) : far, aside = null;
        // a breast that is painted as one soft skin (extras.soft: its rectangle on the body's page, the first row of its loose down on the feathers') takes the wing's shadow as it falls: with the long reach it ended in a straight line where the
        // wing comes nearer than that. The shadow's edge runs out along the fibres (the page's fine roughness)
        if (x.soft && x.part === 'plume') reach = THREE.select(THREE.uv().y.greaterThan(x.soft), THREE.float(0.012), reach);
        else if (x.soft) {
            const { smoothstep: ss, uv: at, float, mix, texture, vec3 } = THREE, [a, b, c, d] = x.soft, e = 0.02, k = ss(float(a), float(a + e), at().x).mul(ss(float(c), float(c - e), at().x)).mul(ss(float(b), float(b + e), at().y)).mul(ss(float(d), float(d - e), at().y));
            reach = mix(far, float(0.009), k);
            if (o.material.roughnessMap) aside = vec3(U.sun.z.negate(), 0, U.sun.x).mul(texture(o.material.roughnessMap, at()).g.sub(0.74).mul(0.11).mul(k));
        }
        const lit = THREE.positionWorld.add(THREE.vec3(U.sun).mul(reach));
        o.material.receivedShadowPositionNode = aside ? lit.add(aside) : lit;
    }
    o.castShadow = o.receiveShadow = true;
    o.frustumCulled = false;
    o.userData.bestiaryPlumage = true;
    o.userData.bestiaryPart = x.part ?? x.bestiary;
    U.meshes.push(o);
    setAir(U, U.air.value);
}

export function setAir(U, k) {
    U.air.value = k;
    for (const o of U.meshes) {
        const D = o.morphTargetDictionary;
        if (D?.sleek !== undefined) o.morphTargetInfluences[D.sleek] = k;
        if (D?.legs !== undefined) o.morphTargetInfluences[D.legs] = k;
        if (D?.open !== undefined) o.morphTargetInfluences[D.open] = k;        // (a bird that flies sets this one by the wing's fold: bird_flight.js)
    }
}

// THE SUN of the scene that is being drawn (its strongest directional light, looked for again now and then), asked at every render and never by the creature's own update: a scene that moves the creature first and places its sun afterwards
// had it straight overhead for the first second, and in a row of stills for good (grey patches in white wings, a jagged shadow on the breast); and wings worn by an animal without feathers of its own were never told at all. It is a direction
// in the world: the same for every camera. A scene without such a light keeps the value it has.
const suns = new WeakMap(), aim = new THREE.Vector3();
function seeSun(scene, U) {
    let r = suns.get(scene);
    if (!r || --r.wait < 0 || (r.light && !r.light.parent)) {
        let best = null;
        scene.traverse((l) => { if (l.isDirectionalLight && l.visible && (!best || l.intensity > best.intensity)) best = l; });
        suns.set(scene, r = { light: best, wait: best ? 90 : 10 });
    }
    const l = r.light;
    if (!l) return;
    l.updateWorldMatrix(true, false); l.target.updateWorldMatrix(true, false);
    U.sun.value.setFromMatrixPosition(l.matrixWorld).sub(aim.setFromMatrixPosition(l.target.matrixWorld)).normalize();
    U.sunColor.value.copy(l.color).multiplyScalar(l.intensity);
}

export function raptorEye(src, U = null) {
    const { uv, texture, vec2, float, normalView, positionViewDirection, normalize, cross, dot, refract, clamp, max, mix, smoothstep, tangentView, tangentGeometry, length } = THREE;
    const m = new THREE.MeshPhysicalNodeMaterial(), E = src.userData.eye, map = src.map, nmap = src.normalMap;
    const c0 = vec2(E.cx, E.cy), xy = uv().sub(c0).div(E.k), x = xy.x, y = xy.y.negate();                       // mm off the axis (x toward the bill, y up)
    const X = normalize(tangentView), A = normalize(normalView), Y = cross(A, X).mul(tangentGeometry.w);
    const n = texture(nmap, uv()).xyz.mul(2).sub(1);
    const N = normalize(X.mul(n.x).add(Y.mul(n.y)).add(A.mul(n.z)));
    const rho2 = x.mul(x).add(y.mul(y));
    const z = max(float(E.globe * E.globe).sub(rho2), 1).sqrt().add(float(E.cornea - E.globe).mul(smoothstep(8.0, 1.0, rho2.sqrt())));       // the surface's height over the globe's middle
    const r = refract(positionViewDirection.negate(), N, float(1 / E.ior));
    const t = clamp(z.sub(E.iris_at).div(max(dot(r, A).negate(), 0.2)), 0, 9);
    let h = vec2(x.add(dot(r, X).mul(t)), y.add(dot(r, Y).mul(t)));
    if (U) {                                                                                                     // the pupil: the iris drawn in or let out round it, its rim stays
        const R = float(6.15), q = length(h), k = clamp(q.div(R), 0, 1);
        h = h.mul(mix(float(1).div(U.pupil), float(1), smoothstep(0.35, 1.0, k)));
    }
    const c = texture(map, c0.add(vec2(h.x, h.y.negate()).mul(E.k)));
    m.colorNode = c.rgb.mul(mix(float(0.55), float(1.15), smoothstep(5.5, -5.5, h.y)));                          // light that falls in from above lights the iris' lower half
    m.normalNode = N;
    m.roughness = 0.5; m.metalness = 0; m.clearcoat = E.coat ?? 1.0; if (E.coat !== undefined) m.specularIntensity = E.coat; m.clearcoatRoughness = 0.02; m.clearcoatNormalNode = N; m.ior = E.ior;
    if (U) {                                                                                                     // the wet glint: sun and bright sky mirrored in the cornea, brow or no brow
        const { cameraViewMatrix, vec4 } = THREE;
        const L = normalize(cameraViewMatrix.mul(vec4(U.sun, 0)).xyz), up = normalize(cameraViewMatrix.mul(vec4(0, 1, 0, 0)).xyz), V = positionViewDirection, R = V.negate().add(N.mul(dot(V, N).mul(2)));
        const sky = smoothstep(0.30, 0.62, dot(R, up)).mul(smoothstep(0.98, 0.80, dot(R, up)));
        m.emissiveNode = U.sunColor.mul(smoothstep(0.9905, 0.9965, dot(R, L)).mul(1.5)).add(sky.mul(E.sky ?? 0.085));
    }
    m.name = src.name;
    return m;
}

// the poses that lie in the glb as clips of one key (perch, soar): takePose(name, k = 1) turns every joint a clip names toward it (k 0..1 from where the joint stands), a joint it does not name toward its rest; `air` and the
// sleek form follow: soar 1, all others 0
export function mountPlumage(api, gltf, U, bones, group, opts = {}) {
    const rest = new Map(), clips = {};
    for (const [n, b] of bones) rest.set(n, { q: b.quaternion.clone(), p: b.position.clone() });
    const POSES = gltf.userData?.bestiary?.poses;                                                            // (the other clips move: blink, close_wings: for a mixer)
    for (const c of gltf.animations || []) {
        if (POSES && !POSES.includes(c.name)) continue;
        const at = (clips[c.name] = new Map());
        for (const tr of c.tracks) {
            const cut = tr.name.lastIndexOf('.'), n = tr.name.slice(0, cut), kind = tr.name.slice(cut + 1);
            if (!rest.has(n)) continue;
            const e = at.get(n) || {};
            if (kind === 'quaternion') e.q = new THREE.Quaternion().fromArray(tr.values, 0);
            if (kind === 'position') e.p = new THREE.Vector3().fromArray(tr.values, 0);
            at.set(n, e);
        }
    }
    api.poses = Object.keys(clips);
    api.setAir = (k) => setAir(U, k);
    api.takePose = (name, k = 1) => {
        const at = clips[name];
        if (!at) throw new Error(`[Bestiary] no pose '${name}' (have: ${api.poses.join(', ')})`);
        for (const [n, r] of rest) {
            const b = bones.get(n), e = at.get(n) || {};
            if (k >= 1) { b.quaternion.copy(e.q || r.q); b.position.copy(e.p || r.p); }
            else { b.quaternion.slerp(e.q || r.q, k); b.position.lerp(e.p || r.p, k); }
        }
        const air = name === 'soar' ? 1 : 0;
        setAir(U, k >= 1 ? air : U.air.value + (air - U.air.value) * k);
        group.updateMatrixWorld(true);
    };
    if (opts.pose !== false && clips[opts.pose ?? 'perch']) api.takePose(opts.pose ?? 'perch');
    stanceSize(api, group, gltf.userData?.bestiary?.levels_by_stance);                                                                                   // his lighter levels go by the size he has as he stands: wings shut, he is half of what he was built
}
