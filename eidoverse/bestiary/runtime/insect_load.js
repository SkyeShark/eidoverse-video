// insect_load.js: WHAT A BEE CARRIES HOME: a lump of pollen, moistened with honey and pressed flat, on the outer side of each hind shin. For any creature whose glb says where it sits (extras.bestiary.motion.load);
// nothing is built until it is asked for.
//     c.pollen(0.8);  c.pollen(0.8, 0xd98a10);  c.pollen(0);        how full (0 .. 1), of which flower's colour (cosmos and dandelion orange gold, clover brown, poppy black)
// 514 triangles a side, one draw each, no picture: the outline (smooth toward the head, scalloped and cleft toward the tail) and the lumps are the mesh's, crumbs and grains the shader's.
const THREE = globalThis.THREE;
const V3 = THREE.Vector3, M4 = THREE.Matrix4;
// the direction to the scene's sun (its strongest directional light), looked for again now and then
const suns = new WeakMap();
function toSun(scene, out) {
    let r = suns.get(scene);
    if (!r || --r.wait < 0 || (r.light && !r.light.parent)) { let best = null; scene.traverse((o) => { if (o.isDirectionalLight && o.visible && (!best || o.intensity > best.intensity)) best = o; }); suns.set(scene, r = { light: best, wait: 90 }); }
    return r.light ? out.setFromMatrixPosition(r.light.matrixWorld).sub(new V3().setFromMatrixPosition(r.light.target.matrixWorld)).normalize() : out.set(0, 0, 0);
}
const sm = (x) => { const u = Math.min(1, Math.max(0, x)); return u * u * (3 - 2 * u); };
const hash = (a, b, c) => { const v = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return v - Math.floor(v); };
const noise = (x, y, z) => { const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), f = (t) => t * t * (3 - 2 * t), u = f(x - i), v = f(y - j), w = f(z - k), L = (a, b, t) => a + (b - a) * t; return L(L(L(hash(i, j, k), hash(i + 1, j, k), u), L(hash(i, j + 1, k), hash(i + 1, j + 1, k), u), v), L(L(hash(i, j, k + 1), hash(i + 1, j, k + 1), u), L(hash(i, j + 1, k + 1), hash(i + 1, j + 1, k + 1), u), v), w) * 2 - 1; };

export function attachLoad(api, { record: R, bones, group } = {}) {
    if (!R?.joint || !bones?.get(`${R.joint}_L`)) return null;
    let made = null, full = 0;
    const colour = new THREE.Color(R.colour?.[0] ?? 0.72, R.colour?.[1] ?? 0.33, R.colour?.[2] ?? 0.028);
    const build = () => {
        const T = THREE.TSL || THREE, { vec3, float, positionGeometry, positionView, normalView, dFdx, dFdy, cross, dot, abs, sign, smoothstep, uniform } = T, mm = R.mm, tint = uniform(colour);
        const m = new THREE.MeshSSSNodeMaterial({ metalness: 0 }), p = positionGeometry.div(mm), dry = T.attribute('dry', 'float');
        // moist and waxy where it was pressed on first, dry pale crumbs where the last ones were patted on: crumbs of a third, a seventh and a fifteenth of a millimetre, single grains in a paler yellow; what is too small to be seen fades out
        const { mx_worley_noise_float: cell, mx_noise_float: clouds } = T, wide = dFdx(p).length().add(dFdy(p).length());
        const fade = (perMm) => smoothstep(float(0.80), float(0.26), wide.mul(perMm)), crumb = (perMm) => float(1.0).sub(cell(p.mul(perMm))).mul(fade(perMm)).toVar(), c1 = crumb(3.1), c2 = crumb(6.9), c3 = crumb(15.0);
        const soft = clouds(p.mul(1.9)).toVar(), loose = smoothstep(float(0.25), float(0.85), dry.add(soft.mul(0.55))).toVar(), grain = smoothstep(float(0.80), float(0.92), float(1.0).sub(cell(p.mul(9.0).add(7.0)))).mul(fade(9.0));
        const gap = float(1.0).sub(c1.mul(0.55).add(c2.mul(0.30)).add(c3.mul(0.15))).clamp(0.0, 1.0), wet = tint.pow(vec3(gap.mul(0.35).add(0.90))), pale = T.mix(tint, vec3(1.0, 0.68, 0.03), 0.42).mul(1.06);
        m.colorNode = T.mix(wet, pale, loose.mul(0.80).add(grain.mul(0.45)).min(1.0)).mul(float(1.10).sub(gap.mul(float(0.34).add(loose.mul(0.26))))).mul(soft.mul(0.10).add(1.0));
        const h = c1.mul(0.075).add(c2.mul(0.038)).add(c3.mul(0.014)).mul(loose.mul(0.72).add(0.28)).add(grain.mul(0.010)).mul(mm), sx = dFdx(positionView), sy = dFdy(positionView), r1 = cross(sy, normalView), r2 = cross(normalView, sx), det = dot(sx, r1), lean = r1.mul(dFdx(h)).add(r2.mul(dFdy(h))).mul(sign(det)).div(abs(det).max(1e-14));
        m.normalNode = normalView.sub(lean.div(lean.length().mul(0.75).max(1.0))).normalize();
        m.roughnessNode = float(0.52).add(loose.mul(0.34)).add(gap.mul(0.08)); m.name = 'pollen_load';
        // moist pollen lets light through: against the sun the whole lump glows from inside. (It must not stand in its own shadow for that: the shadow is asked for on the side the light goes in.)
        const sun = uniform(new V3()).onRenderUpdate((frame, self) => { if (frame.scene) toSun(frame.scene, self.value); }), size = T.modelWorldMatrix.mul(T.vec4(1.0, 0.0, 0.0, 0.0)).xyz.length();
        m.receivedShadowPositionNode = T.positionWorld.add(sun.mul(size.mul(1.5 * R.size[0])));
        m.thicknessColorNode = tint.pow(vec3(1.25)).mul(float(1.0).sub(gap.mul(0.45))).mul(0.95); m.thicknessDistortionNode = float(0.45); m.thicknessAmbientNode = float(0.03); m.thicknessAttenuationNode = float(1.0); m.thicknessPowerNode = float(1.5); m.thicknessScaleNode = float(1.3);
        const bind = new Map(); group.traverse((o) => { if (o.isSkinnedMesh) o.skeleton.bones.forEach((b, i) => { if (!bind.has(b)) bind.set(b, o.skeleton.boneInverses[i]); }); });
        return ['L', 'R'].map((sd) => {
            const s = sd === 'L' ? 1 : -1, v = (a) => new V3(a[0] * s, a[1], a[2]), A = v(R.along), B = v(R.wide), C = v(R.out), at = v(R.at), pos = [], idx = [], dry = [], NA = 16, NB = 11, ahead = B.z >= 0 ? 1 : -1;
            const put = (u, v, under) => {                       // a grid of quads over a round slab (no middle where spokes meet: they drew a star): u along the shin, v toward the head; under: the side that lies on the leg
                const a0 = u * Math.sqrt(1 - v * v / 2), f0 = v * Math.sqrt(1 - u * u / 2), q = Math.min(1, Math.hypot(a0, f0)), ph = Math.atan2(f0, a0), a = Math.cos(ph), f = Math.sin(ph), back = Math.max(0, -f), n1 = noise(2.1 * a + 5 * s, 2.1 * f + 3, 1.7);
                const r0 = Math.pow(Math.abs(a) ** 2.5 + Math.abs(f) ** 2.5, -0.4) * (1 + 0.05 * n1), cleft = Math.atan2(Math.sin(ph - 4.95 - 0.25 * s), Math.cos(ph - 4.95 - 0.25 * s));                   // a blunt slab
                let r = r0 * (1 + back * (0.13 * Math.abs(Math.sin(4.1 * ph + 0.9 * s)) - 0.05 + 0.10 * n1)) * (1 - 0.20 * Math.exp(-((cleft / 0.17) ** 2)));                                                          // scalloped behind, and cleft once, between two wads
                r = r0 + (r - r0) * q * q; const px = a * r * q, py = f * r * q, n2 = noise(2.2 * px + 9, 2.2 * py, 2.2 * s + 6), n3 = noise(4.6 * px, 4.6 * py + 4, 3 + s), dome = Math.pow(Math.max(0, 1 - q ** 2.9), 0.60);
                let up = dome * (0.86 + 0.20 * py + 0.23 * n2 + 0.17 * n3) - 0.24 * Math.exp(-(((px - 0.22 * s) / 0.13) ** 2)) * sm((-py - 0.12) / 0.45) * dome;                                                        // thickest toward the head; the cleft runs in from behind
                up -= 0.11 * Math.exp(-(((px + 0.25) / 0.42) ** 2 + ((py - 0.18) / 0.34) ** 2)) * dome; if (under) up = -0.16;                                                                                                 // the dent where the middle leg pats it
                const w = under ? 0.86 : 1, p = new V3().addScaledVector(A, px * w * R.size[0]).addScaledVector(B, py * w * ahead * R.size[1] * (1 + 0.16 * px)).addScaledVector(C, up * R.size[2]);
                pos.push(p.x, p.y, p.z); dry.push(Math.min(1, Math.max(0, 0.42 + 0.50 * back * q - 0.42 * Math.max(0, f) * q + 0.55 * (n2 - 0.35))));
            };
            for (let j = 0; j <= NB; j++) for (let i = 0; i <= NA; i++) put(2 * i / NA - 1, 2 * j / NB - 1, false);
            const at_ = (i, j) => j * (NA + 1) + i, rim = []; for (let i = 0; i < NA; i++) rim.push([i, 0]); for (let j = 0; j < NB; j++) rim.push([NA, j]); for (let i = NA; i > 0; i--) rim.push([i, NB]); for (let j = NB; j > 0; j--) rim.push([0, j]);
            for (let j = 0; j < NB; j++) for (let i = 0; i < NA; i++) { const k = at_(i, j); idx.push(k, k + 1, k + NA + 2, k, k + NA + 2, k + NA + 1); }
            const low = pos.length / 3; for (const [i, j] of rim) put(2 * i / NA - 1, 2 * j / NB - 1, true); put(0, 0, true); const mid = pos.length / 3 - 1;
            for (let k = 0; k < rim.length; k++) { const n = (k + 1) % rim.length, a = at_(...rim[k]), b = at_(...rim[n]); idx.push(a, low + k, low + n, a, low + n, b, low + k, mid, low + n); }
            const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); G.setAttribute('dry', new THREE.Float32BufferAttribute(dry, 1)); G.setIndex(idx); G.computeVertexNormals();
            { const n = G.attributes.normal, q = G.attributes.position; let good = 0; for (let i = 0; i < n.count; i++) good += n.getX(i) * q.getX(i) + n.getY(i) * q.getY(i) + n.getZ(i) * q.getZ(i); if (good < 0) { for (let i = 0; i < idx.length; i += 3) [idx[i + 1], idx[i + 2]] = [idx[i + 2], idx[i + 1]]; G.setIndex(idx); G.computeVertexNormals(); } }
            const o = new THREE.Mesh(G, m), bone = bones.get(`${R.joint}_${sd}`), M = new M4().copy(bind.get(bone)).multiply(new M4().makeTranslation(at.x, at.y, at.z));
            M.decompose(o.position, o.quaternion, o.scale); o.name = 'pollen_load_' + sd; o.castShadow = o.receiveShadow = true; o.userData.turn = [o.position.clone(), new V3(...R.out.map((x, i) => (i ? x : x * s))).multiplyScalar(-R.size[2] * 0.30)];
            bone.add(o); return o;
        });
    };
    api.pollen = (amount = 1, c = null) => {
        full = Math.min(1, Math.max(0, amount)); if (c != null) colour.set(c);
        if (full > 0) made ||= build();
        for (const o of made || []) { const k = 0.35 + 0.65 * Math.cbrt(full); o.visible = full > 0; o.scale.setScalar(k); }
        return api;
    };
    return { get full() { return full; }, get meshes() { return made; }, record: R };
}
