// body_lod.js: A BODY'S LIGHTER LEVELS, for any creature whose glb carries them.
//
// THE GLB: a skinned primitive whose extras say
//     bestiary_levels: [{ indices: <accessor>, triangles, screen }, ...]          (level 1, 2, ...: fewer triangles each)
// holds one set of points for every level: a level is only its own list of triangles over them (whole loops of the mesh left out). The same uvs, bones, maps, material and pipeline: the change is a draw range, as a coat's is (coat.js coatLOD), so
// nothing is compiled, uploaded or skinned anew when the animal walks away. A loader that does not know the key draws level 0.
//
// `screen` is where the level takes over: the body's bounding sphere over the picture's height. It goes back up at 1.12 times that size,
// so an animal standing at the border does not flicker between two outlines. A shadow map keeps the level of the view that is drawn.
const THREE = globalThis.THREE;
const BACK = 1.12;

export async function bodyLevels(gltf, group, opts = {}) {
    const meshes = [];
    group.traverse((o) => { if (o.isMesh && o.geometry?.userData?.bestiary_levels?.length) meshes.push(o); });
    if (!meshes.length) return null;
    const ctl = { level: 0, screen: 0, drawn: 0, levels: 0, bias: opts.bias ?? 1.0, forced: opts.force ?? null,
        force(l) { ctl.forced = l ?? null; } };
    const parts = [];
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
        for (const a of lists) {
            all.set(a.array, n);
            at.push([n, a.count]);
            n += a.count;
        }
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
        p.copy(main.g.boundingSphere.center).applyMatrix4(main.o.matrixWorld);
        const half = Math.max(1e-4, p.distanceTo(c.setFromMatrixPosition(camera.matrixWorld))) * Math.tan(THREE.MathUtils.degToRad(camera.fov) * 0.5) / (camera.zoom || 1);
        ctl.screen = main.g.boundingSphere.radius * s / half * ctl.bias;
        let lv = 0;
        if (ctl.forced != null) lv = Math.max(0, Math.min(ctl.levels, ctl.forced | 0));
        else main.screen.forEach((x, i) => { if (ctl.screen < x * (ctl.level > i ? BACK : 1.0)) lv = i + 1; });
        ctl.level = lv;
        ctl.drawn = 0;
        for (const q of parts) {
            const r = q.at[Math.min(lv, q.at.length - 1)];
            if (q.g.drawRange.start !== r[0] || q.g.drawRange.count !== r[1]) q.g.setDrawRange(r[0], r[1]);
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
