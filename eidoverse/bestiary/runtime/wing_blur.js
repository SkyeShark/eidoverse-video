// wing_blur.js: WINGS TOO QUICK FOR THE SHUTTER. A moth 10 mm long beats 33 times a second: while one picture is taken her wings go through half a beat or more. Drawn as one sharp pose a frame
// they flicker; in life one sees a pale fan, dense where the wing turns, thin where it is quick, and a sharp body in the middle. Here the wings of a lighter level are drawn at K moments of the open shutter, each as a thin
// veil: one more draw call, K x its triangles, points moved on the processor (about 110 points x K), no history, no second pass. The sharp wings are folded away while the fan stands.
//
//     const blur = wingBlur(creature, life, { parts, level: 2, moments: 9 });  scene.add(blur.mesh);
//     blur.update(t, exposure);          // after life.update(t); t: life seconds, exposure: how long the shutter is open, life seconds (slowed down a hundred times it is next to nothing: then the sharp wings stay)
// parts: extras.bestiary.parts of the glb (wing_fore_L ...: runs of points); life: flower_life.js or anything with .air.wingsAt(t, call) (wing_life.js) and now.act / now.open.
const THREE = globalThis.THREE;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), s3 = (x) => { const u = clamp(x, 0, 1); return u * u * (3 - 2 * u); };

export function wingBlur(creature, life, opts = {}) {
    const K = opts.moments ?? 9, air = life.air || life, rec = air.record, hz = rec.flight.hz;
    let src = null; creature.group.traverse((o) => { if (o.isSkinnedMesh && !src) src = o; });
    const g = src.geometry, A = g.attributes, names = src.skeleton.bones.map((b) => b.name), at = g.userData?.bestiary_levels, idx = g.index.array;
    // the wings' triangles of the lighter level: the level lists stand one after the other in the index (body_lod.js), the nearest first
    const runs = Object.entries(opts.parts).filter(([k]) => /^wing_/.test(k)).map(([, v]) => v.vertices), isWing = (i) => runs.some(([s, n]) => i >= s && i < s + n);
    const L = at ? at.map((l) => l.triangles * 3) : [], total = idx.length, first = total - L.reduce((a, b) => a + b, 0), lv = Math.min(opts.level ?? 2, L.length), from = lv ? first + L.slice(0, lv - 1).reduce((a, b) => a + b, 0) : 0, count = lv ? L[lv - 1] : first;
    const tri = [], map = new Map(), pts = [];
    for (let i = from; i < from + count; i += 3) if (isWing(idx[i]) && isWing(idx[i + 1]) && isWing(idx[i + 2])) for (let k = 0; k < 3; k++) { const v = idx[i + k]; if (!map.has(v)) { map.set(v, pts.length); pts.push(v); } tri.push(map.get(v)); }
    const n = pts.length, P = new Float32Array(n * 3), N = new Float32Array(n * 3), J = [], W = [], uv = new Float32Array(K * n * 2), tint = new Float32Array(K * n * 4), veil = new Float32Array(K * n), reach = rec.sheet.R * 1e-3 / rec.life;
    pts.forEach((v, i) => {
        P.set([A.position.getX(v), A.position.getY(v), A.position.getZ(v)], i * 3); N.set([A.normal.getX(v), A.normal.getY(v), A.normal.getZ(v)], i * 3);
        J.push([0, 1, 2, 3].map((k) => names[A.skinIndex.getComponent(v, k)])); W.push([0, 1, 2, 3].map((k) => A.skinWeight.getComponent(v, k)));
        // near the root every moment lies on the last one: there the veils are thick, so that wing and body hold together; out at the tip each has its own share of the time
        const r = s3((Math.abs(P[i * 3]) - 0.10 * reach) / (0.62 * reach)), a = 1 - (1 - (0.97 * (1 - r) + 0.80 * r)) ** ((1.0 + 1.15 * r) / K);
        for (let k = 0; k < K; k++) { const q = k * n + i; uv.set([A.uv.getX(v), A.uv.getY(v)], q * 2); if (A._tint) tint.set([A._tint.getX(v), A._tint.getY(v), A._tint.getZ(v), A._tint.getW(v)], q * 4); else tint.set([1, 1, 1, 0.5], q * 4); veil[q] = a; }
    });
    // every triangle turned to where its points' normals look: a wing is two sheets, white above, brown below, and each is seen from its own side only (drawn from both, the brown veils lay over the white ones: she was a dark shadow at night)
    for (let i = 0; i < tri.length; i += 3) {
        const [a, b, c] = [tri[i] * 3, tri[i + 1] * 3, tri[i + 2] * 3], u = [0, 1, 2].map((k) => P[b + k] - P[a + k]), v = [0, 1, 2].map((k) => P[c + k] - P[a + k]);
        if ((u[1] * v[2] - u[2] * v[1]) * (N[a] + N[b] + N[c]) + (u[2] * v[0] - u[0] * v[2]) * (N[a + 1] + N[b + 1] + N[c + 1]) + (u[0] * v[1] - u[1] * v[0]) * (N[a + 2] + N[b + 2] + N[c + 2]) < 0) [tri[i + 1], tri[i + 2]] = [tri[i + 2], tri[i + 1]];
    }
    const geo = new THREE.BufferGeometry(), pos = new THREE.BufferAttribute(new Float32Array(K * n * 3), 3), nor = new THREE.BufferAttribute(new Float32Array(K * n * 3), 3), all = new Uint16Array(K * tri.length);
    pos.setUsage(THREE.DynamicDrawUsage); nor.setUsage(THREE.DynamicDrawUsage);
    for (let k = 0; k < K; k++) for (let i = 0; i < tri.length; i++) all[k * tri.length + i] = tri[i] + k * n;
    geo.setAttribute('position', pos); geo.setAttribute('normal', nor); geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); geo.setAttribute('_tint', new THREE.BufferAttribute(tint, 4)); geo.setAttribute('_veil', new THREE.BufferAttribute(veil, 1));
    geo.setIndex(new THREE.BufferAttribute(all, 1)); geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6);
    const { texture, attribute, uv: UV, float, smoothstep, normalView } = THREE, m0 = src.material, map0 = opts.map ?? textureOf(m0.colorNode) ?? m0.map, pack = opts.pack ?? textureOf(m0.aoNode) ?? m0.roughnessMap;
    const m = new THREE.MeshStandardNodeMaterial({ transparent: true, depthWrite: false, side: THREE.FrontSide });
    const tn = attribute('_tint', 'vec4'), st = UV();
    m.colorNode = (map0 ? texture(map0, st).rgb : THREE.vec3(0.9, 0.87, 0.8)).mul(tn.rgb);
    m.opacityNode = attribute('_veil', 'float').mul(pack ? smoothstep(0.30, 0.62, texture(pack, st).b) : float(1.0)).mul(m0.userData?.fade ?? 1.0);
    m.roughnessNode = float(0.58); m.metalnessNode = float(0.0);
    m.normalNode = normalView.normalize();
    m.name = 'wings_in_motion';
    const mesh = new THREE.Mesh(geo, m); mesh.name = 'wings_in_motion'; mesh.frustumCulled = false; mesh.castShadow = false; mesh.receiveShadow = true; mesh.visible = false; mesh.renderOrder = 5;
    // opts.solid: for a picture with a lens (lens.js): the fan leaves its depth behind, drawn once more without colour after the veils, so that it is as sharp as she is and not as soft as the ground seen through it
    if (opts.solid) {
        const d = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: true, side: THREE.DoubleSide }); d.colorWrite = false; d.name = 'wings_in_motion_depth';
        if (pack) { d.opacityNode = texture(pack, UV()).b; d.alphaTest = 0.45; }
        const still = new THREE.Mesh(geo, d); still.frustumCulled = still.castShadow = still.receiveShadow = false; still.renderOrder = 6; mesh.add(still);
    }
    let calls = 0;
    const E = new Map(), hinges = ['hinge_0_L', 'hinge_0_R', 'hinge_1_L', 'hinge_1_R'].map((x) => creature.bones.get(x)).filter(Boolean);
    const api = {
        mesh, moments: K, triangles: K * tri.length / 3, on: false,
        update(t, exposure) {
            const now = life.now || {}, go = now.act === 'fly' && (now.open ?? 1) >= 1 && exposure * hz > (opts.least ?? 0.10);
            api.on = mesh.visible = go;
            if (!go) return;
            const tt = life.airTime ? life.airTime(t) : t, slip = ((++calls * 0.618034) % 1) - 0.5;          // (every picture takes its moments between those of the last one: no stripes stand still in the fan)
            for (let k = 0; k < K; k++) {
                air.wingsAt(tt + exposure * ((k + 0.5 + slip) / K - 0.5), (name, M) => { const e = E.get(name) || E.set(name, new Float32Array(16)).get(name); e.set(M.elements); });
                for (let i = 0; i < n; i++) {
                    const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2], u = N[i * 3], v = N[i * 3 + 1], w = N[i * 3 + 2]; let X = 0, Y = 0, Z = 0, U = 0, V = 0, Q = 0;
                    for (let q = 0; q < 4; q++) { const s = W[i][q]; if (!s) continue; const e = E.get(J[i][q]); if (!e) continue; X += s * (e[0] * x + e[4] * y + e[8] * z + e[12]); Y += s * (e[1] * x + e[5] * y + e[9] * z + e[13]); Z += s * (e[2] * x + e[6] * y + e[10] * z + e[14]); U += s * (e[0] * u + e[4] * v + e[8] * w); V += s * (e[1] * u + e[5] * v + e[9] * w); Q += s * (e[2] * u + e[6] * v + e[10] * w); }
                    const o = (k * n + i) * 3; pos.array[o] = X; pos.array[o + 1] = Y; pos.array[o + 2] = Z; nor.array[o] = U; nor.array[o + 1] = V; nor.array[o + 2] = Q;
                }
            }
            pos.needsUpdate = nor.needsUpdate = true;
            for (const h of hinges) h.scale.setScalar(1e-4);                               // (the sharp wings fold away to a point at their hinges; the next pose stands them up again)
        },
    };
    return api;
}
// the picture a node material reads (the moth's own page is bound in nodes, not in .map)
function textureOf(node) {
    let hit = null; const seen = new Set();
    const walk = (x, d) => { if (!x || typeof x !== 'object' || seen.has(x) || d > 12 || hit) return; seen.add(x); if (x.isTextureNode && x.value?.isTexture) { hit = x.value; return; } for (const k of ['node', 'aNode', 'bNode', 'cNode', 'params', 'nodes', 'value', 'callNode', 'inputNodes']) { const y = x[k]; if (Array.isArray(y)) y.forEach((z) => walk(z, d + 1)); else walk(y, d + 1); } };
    walk(node, 0); return hit;
}
