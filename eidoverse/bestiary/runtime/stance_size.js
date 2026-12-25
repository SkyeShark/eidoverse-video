// stance_size.js: THE LIGHTER LEVELS GO BY THE SIZE HE HAS AS HE STANDS NOW, not by the sphere of the stance he was built in.
// A bird is built with his wings spread. Perched he fills less than half of that sphere, and he drew all his triangles until he was some ninety points tall in the picture.
//     stanceSize(api, group, upto = 1)      after the levels are made (api.bodyCtl, body_lod.js)
// body_lod.js writes how large the built sphere is in the picture into ctl.screen, once for every view with all joints in their place, and reads it back to choose the level. What it reads back is that size times the share he fills of it as he
// stands: the sphere round his outermost points (one for every joint) over the one in the stance he was built in; 1 with the wings as they were built, less with the wings shut, by the joints alone: no wing program is asked and none has to be
// known. The largest share of the last half second of his own clock counts, so no beat of the wings changes the level. ctl.bias stays the caller's.
// upto: how many of his switches go by the stance. 1: the change from all his triangles to the first lighter level; the later ones stay where they were, for a level that takes over at twice the size shows its faults at twice the size (toes that
// became spikes, a black head). A bird whose lower levels have been looked at in the new size says so in his file: extras.bestiary.levels_by_stance = 3.
const THREE = globalThis.THREE;
const HOLD = 0.5, EVERY = 0.05, known = new WeakMap();

// of all points that hang on a joint the one farthest from it: a feather's tip, the bill's, a claw's
function farthest(o) {
    const g = o.geometry, pos = g.attributes.position, J = g.attributes.skinIndex, W = g.attributes.skinWeight, key = pos.array ?? pos.data?.array;
    if (known.has(key)) return known.get(key);
    const used = new Uint8Array(pos.count), best = new Map(), p = new THREE.Vector3(), to = o.skeleton.boneInverses.map((m) => m.clone().multiply(o.bindMatrix));
    for (const i of g.index.array) used[i] = 1;
    for (let i = 0; i < pos.count; i++) {
        if (!used[i]) continue;
        let k = 0;
        for (let c = 1; c < 4; c++) if (W.getComponent(i, c) > W.getComponent(i, k)) k = c;
        const j = J.getComponent(i, k), d = p.fromBufferAttribute(pos, i).applyMatrix4(to[j]).lengthSq();
        if (!(best.get(j)?.d >= d)) best.set(j, { d, i });
    }
    const out = [...best].map(([j, b]) => { const v = new THREE.Vector3().fromBufferAttribute(pos, b.i); return { j, d: b.d, built: v.clone().applyMatrix4(o.bindMatrix), at: v.applyMatrix4(to[j]) }; });
    known.set(key, out);
    return out;
}

export function stanceSize(api, group, upto = 1) {
    const ctl = api.bodyCtl, meshes = [];
    if (!ctl?.levels) return null;
    group.traverse((o) => { if (o.isSkinnedMesh && o.geometry.index && o.geometry.userData?.bestiary_levels?.length) meshes.push(o); });
    if (!meshes.length) return null;
    const one = new Map(), c = new THREE.Vector3(), box = new THREE.Box3();
    for (const o of meshes) for (const q of farthest(o)) { const b = o.skeleton.bones[q.j]; if (!(one.get(b)?.d >= q.d)) one.set(b, q); }
    const joints = [...one.keys()], pts = [...one.values()], now = pts.map((q) => q.built.clone());
    const round = () => { box.setFromPoints(now).getCenter(c); let r = 0; for (const p of now) r = Math.max(r, p.distanceToSquared(c)); return Math.sqrt(r); };
    const built = round() / meshes[0].bindMatrix.getMaxScaleOnAxis(), seen = [];
    const screens = meshes.reduce((a, o) => (o.geometry.boundingSphere.radius > a.geometry.boundingSphere.radius ? o : a)).geometry.userData.bestiary_levels.map((l) => l.screen);
    const from = upto < screens.length ? screens[upto] * 1.121 : 0;                       // (a hair more than body_lod.js's way back up, so nobody stands between two levels)
    let clock = 0, posed = true, views = 0, share = 1, size = ctl.screen;
    function measure() {
        for (let i = 0; i < pts.length; i++) now[i].copy(pts[i].at).applyMatrix4(joints[i].matrixWorld);
        return round() / Math.max(1e-9, built * meshes[0].matrixWorld.getMaxScaleOnAxis());
    }
    function look() {
        const at = seen.at(-1)?.[0];
        if (at !== undefined && !(posed && Math.abs(clock - at) >= EVERY) && ++views <= 12) return share;      // (twenty times a second of his clock; somebody who moves his joints by hand and never calls update: at every twelfth view)
        if (at !== undefined && (clock < at || clock - at > HOLD)) seen.length = 0;                          // (another moment altogether: a still, a film cut)
        seen.push([clock, measure()]);
        while (clock - seen[0][0] > HOLD || seen.length > 24) seen.shift();
        posed = false; views = 0;
        return share = Math.min(3, seen.reduce((m, s) => Math.max(m, s[1]), 0));
    }
    Object.defineProperty(ctl, 'screen', { enumerable: true, configurable: true, get: () => size, set(v) { size = Math.max(v * look(), Math.min(v, from)); } });
    ctl.stance = () => ({ share: look(), points: pts.length, upto: from ? upto : screens.length });
    const inner = api.update;
    api.update = (t) => { inner(t); if (typeof t === 'number') clock = t; posed = true; };
    return ctl;
}
