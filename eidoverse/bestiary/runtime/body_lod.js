// body_lod.js: A BODY'S LIGHTER LEVELS, for any creature whose glb carries them.
//
// THE GLB: a skinned primitive whose extras say
//     bestiary_levels: [{ indices: <accessor>, triangles, screen }, ...]          (level 1, 2, ...: fewer triangles each)
// holds one set of points for every level: a level is only its own list of triangles over them (whole loops of the mesh left out). The same uvs, bones, maps, material and pipeline: the change is a draw range, as a coat's is (coat.js coatLOD), so
// nothing is compiled, uploaded or skinned anew when the animal walks away. A loader that does not know the key draws level 0.
//
// `screen` is where the level takes over: the body's bounding sphere over the picture's height. It goes back up at 1.12 times that size,
// so an animal standing at the border does not flicker between two outlines. A shadow map keeps the level of the view that is drawn.
//
// A PRIMITIVE A LEVEL DOES WITHOUT says triangles: 0 there (its list holds one triangle of no size, for
// loaders that do not know the key): it is hidden, no draw at all. ONE THAT ONLY THE FAR LEVELS HAVE (extras bestiary_far_only: his head, web
// and arms in one draw with a small map set of their own) is not drawn near. Such a map knows nothing of a coat's layer on the skin (coat.js
// coatSkinLayer) and shows the arm a machine has replaced (bestiary.js dropRanges hides that in the nearest level's list), so such an animal
// keeps its nearest level while it wears a coat or a machine part, unless force() names another.
const THREE = globalThis.THREE;
const BACK = 1.12;

export async function bodyLevels(gltf, group, opts = {}) {
    const meshes = [];
    let coated = false, machine = false;
    group.traverse((o) => {
        if (o.isMesh && o.geometry?.userData?.bestiary_levels?.length) meshes.push(o);
        if (o.userData?.bestiaryCoat) coated = true;
        if (o.userData?.cyborgPart) machine = true;
    });
    if (!meshes.length) return null;
    const own = (machine || coated) && meshes.some((o) => o.geometry.userData.bestiary_far_only) ? 0 : null;
    const parts = [];
    const show = (q) => { if (q.hid) { q.o.visible = true; q.hid = false; } };
    const ctl = { level: 0, screen: 0, drawn: 0, levels: 0, bias: opts.bias ?? 1.0, forced: opts.force ?? own,
        force(l) { ctl.forced = l ?? own; parts.forEach(show); } };         // (called between two frames: whatever the level needs is in the next one's list)
    for (const o of meshes) {
        const g = o.geometry, L = g.userData.bestiary_levels;
        const lists = [g.index, ...(await Promise.all(L.map((l) => gltf.parser.getDependency('accessor', l.indices))))];
        // points a mounted part has taken away (bestiary.js, x.seat): their triangles leave the lighter lists too
        const gone = g.userData.gone;
        if (gone) {
            for (let i = 1; i < lists.length; i++) {
                const a = lists[i].array, keep = [];
                for (let t = 0; t < a.length; t += 3) if (!(gone[a[t]] && gone[a[t + 1]] && gone[a[t + 2]])) keep.push(a[t], a[t + 1], a[t + 2]);
                lists[i] = { array: keep, count: keep.length };
            }
        }
        const total = lists.reduce((n, a) => n + a.count, 0);
        const all = new (g.attributes.position.count > 65535 ? Uint32Array : Uint16Array)(total);
        const at = [];
        let n = 0;
        lists.forEach((a, i) => {
            all.set(a.array, n);
            at.push([n, (i ? L[i - 1].triangles === 0 : g.userData.bestiary_far_only) ? 0 : a.count]);
            n += a.count;
        });
        g.setIndex(new THREE.BufferAttribute(all, 1));
        g.setDrawRange(0, at[0][1]);
        if (!g.boundingSphere) g.computeBoundingSphere();
        parts.push({ o, g, at, screen: L.map((l) => l.screen) });
        ctl.levels = Math.max(ctl.levels, L.length);
    }
    const main = parts.reduce((a, b) => (b.g.boundingSphere.radius > a.g.boundingSphere.radius ? b : a));
    const p = new THREE.Vector3(), c = new THREE.Vector3();
    let seen = -1, cam = -1;
    function update(renderer, camera) {
        const frame = renderer?.info?.frame ?? 0;
        if (!camera.isPerspectiveCamera || (seen === frame && cam === camera.id)) return;       // (a shadow's camera: the view's level stays)
        seen = frame;
        cam = camera.id;
        const s = main.o.matrixWorld.getMaxScaleOnAxis();
        // (where the animal IS. A walker or a swimmer is carried by its first joint; the mesh itself never leaves the place its file stood at)
        const sk = main.o.skeleton;
        p.copy(main.g.boundingSphere.center);
        if (sk?.bones[0]) p.applyMatrix4(main.o.bindMatrix).applyMatrix4(sk.boneInverses[0]).applyMatrix4(sk.bones[0].matrixWorld);
        else p.applyMatrix4(main.o.matrixWorld);
        const half = Math.max(1e-4, p.distanceTo(c.setFromMatrixPosition(camera.matrixWorld))) * Math.tan(THREE.MathUtils.degToRad(camera.fov) * 0.5) / (camera.zoom || 1);
        ctl.screen = main.g.boundingSphere.radius * s / half * ctl.bias;
        let lv = 0;
        if (ctl.forced != null) lv = Math.max(0, Math.min(ctl.levels, ctl.forced | 0));
        else main.screen.forEach((x, i) => { if (ctl.screen < x * (ctl.level > i ? BACK : 1.0)) lv = i + 1; });
        // (what is hidden when a frame's list is made is not in it: a level that needs a hidden part waits one frame until it is in, or an
        // animal whose head changes its material with the level would stand there without it for that frame)
        const back = parts.filter((q) => q.hid && q.at[Math.min(lv, q.at.length - 1)][1]);
        if (back.length) return back.forEach(show);
        ctl.level = lv;
        ctl.drawn = 0;
        for (const q of parts) {
            const r = q.at[Math.min(lv, q.at.length - 1)];
            if (q.g.drawRange.start !== r[0] || q.g.drawRange.count !== r[1]) q.g.setDrawRange(r[0], r[1]);
            // a part without triangles at this level is no draw at all; for a refracting one (the axolotl's glass droplets) the whole
            // frame would else still be copied. Only what was hidden here is shown again here
            if (!r[1] && q.o.visible) { q.o.visible = false; q.hid = true; } else if (r[1] && q.hid) { q.o.visible = true; q.hid = false; }
            ctl.drawn += r[1] / 3;
        }
    }
    for (const { o } of parts) {
        const prev = o.onBeforeRender;
        o.onBeforeRender = function (renderer, scene, camera, ...rest) {
            update(renderer, camera);
            if (prev) prev.call(this, renderer, scene, camera, ...rest);
        };
    }
    return ctl;
}
