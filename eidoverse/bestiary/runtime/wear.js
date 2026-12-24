// wear.js: A PIECE OF ONE ANIMAL WORN BY ANOTHER, AT RUN TIME. The piece is a small glb of its own (extras.bestiary.kind 'worn'; none comes with the kit yet): one skinned mesh, one page, one draw call.
// Joints the wearer has are taken from it by name, the piece's own joints (own_joints) are set under the joint they name: so it follows every movement of the wearer, and nothing of the wearer is changed or loaded twice.
//
//     const g = await parseShared(fileBytes(path), 'yucca_parts');                     // (gltf_cache.js)
//     const w = wear(creature, g.scene, { dress: (mesh) => dressVelvet(mesh, U) });    // dress: puts the piece's material on (velvet_cuticle.js 'whole')
//     w.hold(ball);                                                                     // a load between the tentacles: any node; it sits on the piece's `pollen` place and rides on the wearer's joint (made rounder there: four triangles for each; opts.round false: as it is)
//     w.update(t);                                                                      // after creature.update(t): the tentacles live: a slow curling about the load, now and then they knead it
//     w.remove();
const THREE = globalThis.THREE;
const V3 = THREE.Vector3, Q4 = THREE.Quaternion, M4 = THREE.Matrix4, RAD = Math.PI / 180, TAU = Math.PI * 2;
const s5 = (x) => { const u = Math.min(1, Math.max(0, x)); return u * u * u * (u * (u * 6 - 15) + 10); }, mix = (a, b, t) => a + (b - a) * t;
const hash = (i, s) => { let x = (Math.imul(i | 0, 0x9E3779B1) ^ Math.imul(s | 0, 0x85EBCA77)) >>> 0; x ^= x >>> 16; x = Math.imul(x, 0x7FEB352D) >>> 0; x ^= x >>> 15; x = Math.imul(x, 0x846CA68B) >>> 0; x ^= x >>> 16; return (x >>> 8) / 16777216; };
const waver = (x, s) => { const i = Math.floor(x), f = x - i; return mix(hash(i, s), hash(i + 1, s), s5(f)) * 2 - 1; };
// how far each of the seven pieces of a tentacle is opened against the rolled one (degrees): round a load, and the most open moment of kneading it (the yucca moth's own numbers)
export const HOLD = [2.4, 4.0, 28.0, 63.0, 106.0, 159.0, 233.0], OPEN = [16, 42, 78, 116, 160, 214, 292];

// a small round thing shown many times larger shows its corners: every triangle in four, the new points where its normals say the surface bulges
function rounder(geometry) {
    const g = geometry.index ? geometry.toNonIndexed() : geometry, out = new THREE.BufferGeometry(), P = g.attributes.position, N = g.attributes.normal, n = P.count;
    const a = new V3(), b = new V3(), na = new V3(), nb = new V3(), e = new V3();
    for (const [name, at] of Object.entries(g.attributes)) {
        const w = at.itemSize, v = new Float32Array(n * 4 * w), get = (i, k) => at.array[i * w + k];
        const mid = (i, j) => { const m = Array.from({ length: w }, (_, k) => 0.5 * (get(i, k) + get(j, k)));
            if (name === 'position') { a.fromBufferAttribute(P, i); b.fromBufferAttribute(P, j); na.fromBufferAttribute(N, i); nb.fromBufferAttribute(N, j); e.subVectors(b, a); const x = e.dot(na) / 8, y = -e.dot(nb) / 8; m[0] -= x * na.x + y * nb.x; m[1] -= x * na.y + y * nb.y; m[2] -= x * na.z + y * nb.z; }
            else if (name !== 'uv') { const l = Math.hypot(m[0], m[1], m[2]) || 1; m[0] /= l; m[1] /= l; m[2] /= l; if (w > 3) m[3] = get(i, 3); }
            return m; };
        for (let t = 0, o = 0; t < n; t += 3) { const c = [0, 1, 2].map((q) => Array.from({ length: w }, (_, k) => get(t + q, k))), m = [mid(t, t + 1), mid(t + 1, t + 2), mid(t + 2, t)]; for (const q of [c[0], m[0], m[2], m[0], c[1], m[1], m[2], m[1], c[2], m[0], m[1], m[2]]) { v.set(q, o); o += w; } }
        out.setAttribute(name, new THREE.BufferAttribute(v, w));
    }
    return out;
}

export function wear(creature, piece, opts = {}) {
    let src = null, rec = null;
    piece.traverse((o) => { if (o.isSkinnedMesh && !src) src = o; if (o.userData?.bestiary?.kind === 'worn') rec = o.userData.bestiary; });
    if (!src || !rec) throw new Error('wear: this file holds no worn piece (extras.bestiary.kind)');
    const inv = src.skeleton.boneInverses, bind = new Map(src.skeleton.bones.map((b, i) => [b.name, inv[i].clone().invert()])), own = [], bones = [];
    for (const b of src.skeleton.bones) {
        const host = creature.bones.get(b.name);
        if (host && !rec.own_joints[b.name]) { bones.push(host); continue; }
        const up = rec.own_joints[b.name];
        if (!up) throw new Error(`wear: ${creature.species ?? 'the wearer'} has no joint '${b.name}'`);
        const n = new THREE.Bone(); n.name = b.name;
        new M4().copy(bind.get(up)).invert().multiply(bind.get(b.name)).decompose(n.position, n.quaternion, n.scale);
        (creature.bones.get(up) || own.find((q) => q.bone.name === up).bone).add(n);
        own.push({ bone: n, up, B: new Q4().setFromRotationMatrix(new M4().extractRotation(bind.get(b.name))), Bu: new Q4().setFromRotationMatrix(new M4().extractRotation(bind.get(up))) }); bones.push(n);
    }
    const mesh = new THREE.SkinnedMesh(src.geometry, src.material); mesh.name = rec.species;
    mesh.bind(new THREE.Skeleton(bones, inv.map((m) => m.clone())), new M4());
    mesh.frustumCulled = false; mesh.castShadow = mesh.receiveShadow = true;
    creature.group.add(mesh);
    opts.dress?.(mesh);
    const seat = new THREE.Group(), jb = rec.pollen ? bind.get(rec.pollen.joint) : null; seat.name = 'socket_pollen_worn';
    if (jb) { seat.position.fromArray(rec.pollen.at).applyMatrix4(jb.clone().invert()); seat.quaternion.setFromRotationMatrix(new M4().extractRotation(jb)).invert(); creature.bones.get(rec.pollen.joint)?.add(seat); }
    // a tentacle curls about one axis: that of its own first piece, square to the plane of its coil
    const chains = ['L', 'R'].map((s, k) => ({ k: k ? -1 : 1, joints: own.filter((q) => q.bone.name.startsWith('yucca_tentacle_') && q.bone.name.endsWith('_' + s)) })).filter((c) => c.joints.length);
    for (const c of chains) { const p = c.joints.map((q) => new V3().setFromMatrixPosition(bind.get(q.bone.name))); c.axis = p[1].clone().sub(p[0]).cross(p[2].clone().sub(p[1])).normalize(); if (c.axis.x < 0) c.axis.negate(); }
    const seed = opts.seed ?? 5, R = new Q4(), Ru = new Q4();
    let load = null;
    const api = {
        mesh, bones: own.map((q) => q.bone), record: rec, seat,
        hold(node) { if (load) seat.remove(load); load = node || null; if (load) { load.scale.setScalar(rec.pollen.radius_m / 0.025); if (opts.round !== false) load.traverse((o) => { if (o.isMesh && !o.userData.rounder) { o.geometry = rounder(o.geometry); o.userData.rounder = true; } }); seat.add(load); } return api; },          // (a load as the pollen ball: half a life millimetre round, times 0.05; the piece says how large its coil holds it)
        // angles: seven numbers a side, or a function (piece, side) -> degrees
        pose(angles) {
            for (const c of chains) c.joints.forEach((q, i) => {
                const a = (j) => (j < 0 ? 0 : typeof angles === 'function' ? angles(j, c.k) : angles[j]);
                R.setFromAxisAngle(c.axis, -a(i) * RAD); Ru.setFromAxisAngle(c.axis, -a(i - 1) * RAD);
                // (its turn against the piece before it: both turns are said against the bind)
                q.bone.quaternion.copy(q.Bu).premultiply(Ru).invert().multiply(R).multiply(q.B);
            });
            return api;
        },
        update(t) {
            const spell = s5((waver(t * 0.23, seed) - 0.05) / 0.35), ph = t / 1.05;                                  // (now and then a few strokes over the load, else they only breathe)
            return api.pose((i, k) => { const u = 0.5 + 0.5 * Math.sin(TAU * (ph + (k < 0 ? 0.5 : 0) - 0.05 * i)); return mix(HOLD[i], OPEN[i], spell * u * 0.55) + (i + 1) / 7 * (3.0 * waver(t * 0.8 + 0.3 * i, seed + 3 + k) + 1.5 * waver(t * 2.1 + 0.5 * i, seed + 9 + k)); });
        },
        remove() { creature.group.remove(mesh); for (const q of own) q.bone.removeFromParent(); seat.removeFromParent(); },
    };
    return api.pose(HOLD);
}
