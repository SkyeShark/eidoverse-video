// skin_glide.js: SKIN THAT GLIDES. A joint that goes part of the way with a place on another bone, and does not turn.
//
// Between a leg and the trunk the skin is fastened to neither: when a forearm folds up before the breast, a hand and a half of the breast's skin slides up with it. A share of the forearm cannot say that, for the forearm turns.
// A glb with such joints says so itself:
//     extras.bestiary.glide = [{ joint, parent, of, share, of_at: [x, y, z], parent_at: [x, y, z] }]
// joint is a child of parent and stands at rest where parent_at says (parent's own frame); of_at is the same place in the frame of the bone it goes with. After the creature's motion each joint is carried `share` of the way that
// place has gone as seen from the parent. A glb without the record: nothing is made, nothing runs.
//
//     const glide = glidesOf(gltf, group);      null, or a function to call after the motion of every frame
export function glidesOf(gltf, group) {
    const rows = gltf.userData?.bestiary?.glide;
    if (!rows?.length) return null;
    const by = new Map();
    group.traverse((o) => { if (o.isBone && !by.has(o.name)) by.set(o.name, o); });
    const set = rows.map((r) => ({ bone: by.get(r.joint), parent: by.get(r.parent), of: by.get(r.of), share: r.share, a: new THREE.Vector3(...r.of_at), b: new THREE.Vector3(...r.parent_at) })).filter((r) => r.bone && r.parent && r.of);
    const above = (o) => { const u = []; for (; o; o = o.parent) u.push(o); return u; };
    for (const r of set) {
        // both bones hang somewhere from one: the way goes up from the one and down to the other (a shoulder blade and the breast's skin sit on different vertebrae)
        const a = above(r.of), b = above(r.parent), at = a.findIndex((o) => b.includes(o));
        r.up = a.slice(0, at);
        r.down = b.slice(0, b.indexOf(a[at])).reverse();
        r.rest = r.bone.position.clone();
    }
    const v = new THREE.Vector3(), m = new THREE.Matrix4();
    return () => {
        for (const r of set) {
            v.copy(r.a);                                                      // (by the bones' own places: nothing here waits for a world matrix)
            for (const o of r.up) v.applyMatrix4(m.compose(o.position, o.quaternion, o.scale));
            for (const o of r.down) v.applyMatrix4(m.compose(o.position, o.quaternion, o.scale).invert());
            r.bone.position.copy(v.sub(r.b).multiplyScalar(r.share).add(r.rest));
        }
    };
}
