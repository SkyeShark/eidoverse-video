// skin_glide.js: SKIN THAT GLIDES. A joint that goes part of the way with a place on another bone, and does not turn; and THE TAUT NAPE, joints on the crest of a neck that lie on the line from the withers to the skull.
//
// Between a leg and the trunk the skin is fastened to neither: when a forearm folds up before the breast, a hand and a half of the breast's skin slides up with it. A share of the forearm cannot say that, for the forearm turns.
// A glb with such joints says so itself:
//     extras.bestiary.glide = [{ joint, parent, of, share, of_at: [x, y, z], parent_at: [x, y, z] }]
// joint is a child of parent and stands at rest where parent_at says (parent's own frame); of_at is the same place in the frame of the bone it goes with. After the creature's motion each joint is carried `share` of the way that
// place has gone as seen from the parent. A glb without the record: nothing is made, nothing runs.
//
// THE NAPE: the joints of a neck lie low, near the throat. When a grazing animal lets its neck down by a hundred degrees, the skin of the crest keeps its distance from them and swells into one round arch from the back to the
// skull: a trunk. In life the ligament of the nape is drawn taut and the neck grows thinner at its foot. The record:
//     extras.bestiary.nape = { joints: [{ joint, u, way }], from, to, a: [x, y, z], b: [x, y, z], arch, give, slack }
// a and b are the crest at the withers and behind the skull, each in the frame of its own bone (from: the chest, to: the neck's top joint); u: how far along that line a joint belongs; way: how the crest runs there at rest, in the chest's frame. At rest, and with the head up, the joints go with the
// neck's own bones they hang on. Once the line is longer than it was built, they pass over to it (fully at 1 + slack), half way `arch` of its length above it (a deer's crest is straight, a horse's is not), each turning its own piece of the crest onto it.
//
// arch is one number (highest half way), or rows [stretch, height, where along the line, 1: its lower side begins flat] between which it goes: a horse's crest is nearly straight while his neck is level, only its upper third arched.
// It may be a list of such cords. One with a negative slack takes hold when its line grows shorter (the breast under a lowered neck, which else is folded into the chest); one with `turn: [from, to]` takes hold by how far it has turned (degrees against the
// way it runs at rest: the throat of a deer, from the breastbone to the jaw, which grows a little shorter and then longer again while the head goes down). A joint may have a `give` of its own (the uppermost one of the throat slides all the way with the neck, or the skin gathers under the jaw).
//
// BETWEEN TWO BONES. Skin that lies between chest and neck wants two things: a wide soft passage while the neck is level, and, when it hangs down, to change hands within a hand's breadth, breast
// and throat skin on skin (what is half and half then hangs in the hollow between the two). So a joint goes a share of the way from one bone to the other, and the share goes with how far the two are turned against each other:
//     extras.bestiary.between = [{ joint, a, b, k: [[degrees, share], ...] }]          b hangs somewhere below a
//
//     const glide = glidesOf(gltf, group);      null, or a function to call after the motion of every frame
export function glidesOf(gltf, group) {
    const rows = gltf.userData?.bestiary?.glide, cords = [].concat(gltf.userData?.bestiary?.nape || []), pairs = gltf.userData?.bestiary?.between || [];
    if (!rows?.length && !cords.length && !pairs.length) return null;
    const by = new Map();
    group.traverse((o) => { if (o.isBone && !by.has(o.name)) by.set(o.name, o); });
    const set = (rows || []).map((r) => ({ bone: by.get(r.joint), parent: by.get(r.parent), of: by.get(r.of), share: r.share, a: new THREE.Vector3(...r.of_at), b: new THREE.Vector3(...r.parent_at) })).filter((r) => r.bone && r.parent && r.of);
    const above = (o) => { const u = []; for (; o; o = o.parent) u.push(o); return u; };
    for (const r of set) {
        // both bones hang somewhere from one: the way goes up from the one and down to the other (a shoulder blade and the breast's skin sit on different vertebrae)
        const a = above(r.of), b = above(r.parent), at = a.findIndex((o) => b.includes(o));
        r.up = a.slice(0, at);
        r.down = b.slice(0, b.indexOf(a[at])).reverse();
        r.rest = r.bone.position.clone();
    }
    const napes = cords.map((c) => napeOf(c, by)).concat(pairs.length ? [betweenOf(pairs, by)] : []).filter(Boolean);
    if (!set.length && !napes.length) return null;
    const v = new THREE.Vector3(), m = new THREE.Matrix4();
    return () => {
        for (const r of set) {
            v.copy(r.a);                                                      // (by the bones' own places: nothing here waits for a world matrix)
            for (const o of r.up) v.applyMatrix4(m.compose(o.position, o.quaternion, o.scale));
            for (const o of r.down) v.applyMatrix4(m.compose(o.position, o.quaternion, o.scale).invert());
            r.bone.position.copy(v.sub(r.b).multiplyScalar(r.share).add(r.rest));
        }
        for (const nape of napes) nape();
    };
}

function betweenOf(pairs, by) {
    const V = THREE.Vector3, Q = THREE.Quaternion, M = THREE.Matrix4, one = new V(1, 1, 1), local = new M(), set = [], ways = new Map();
    // how one bone stands as another above it sees it
    const seen = (o, a, m) => { m.identity(); for (; o && o !== a; o = o.parent) m.premultiply(local.compose(o.position, o.quaternion, o.scale)); return o ? m : null; };
    for (const r of pairs) {
        const j = by.get(r.joint), a = by.get(r.a), b = by.get(r.b), m = new M();
        if (!j || !a || !b || !seen(b, a, m)) continue;
        const key = r.a + '>' + r.b;
        if (!ways.has(key)) ways.set(key, { a, b, back: m.clone().invert(), m: new M(), p: new V(), q: new Q(), turned: 0 });
        const up = new M(); if (!seen(j.parent, a, up)) continue;
        const at = up.clone().multiply(local.compose(j.position, j.quaternion, j.scale)), p0 = new V(), q0 = new Q(); at.decompose(p0, q0, new V());
        set.push({ j, a, w: ways.get(key), k: r.k, p0, q0, up });
    }
    if (!set.length) return null;
    const p = new V(), q = new Q(), s = new V(), I = new Q();
    return () => {
        for (const w of ways.values()) { seen(w.b, w.a, w.m).multiply(w.back).decompose(w.p, w.q, s); w.turned = 2 * Math.acos(Math.min(Math.abs(w.q.w), 1)) * 180 / Math.PI; }
        for (const r of set) {
            const K = r.k; let i = 0; while (i < K.length - 1 && r.w.turned >= K[i + 1][0]) i++;
            let x = K[i][1]; if (i < K.length - 1 && r.w.turned > K[i][0]) { const u = (r.w.turned - K[i][0]) / (K[i + 1][0] - K[i][0]); x += (K[i + 1][1] - x) * u * u * (3 - 2 * u); }
            p.copy(r.p0).applyQuaternion(r.w.q).add(r.w.p); p.lerpVectors(r.p0, p, x);          // under the one bone it stays, the other takes it there
            q.copy(I).slerp(r.w.q, x).multiply(r.q0);
            seen(r.j.parent, r.a, r.up).invert();
            local.compose(p, q, one).premultiply(r.up).decompose(r.j.position, r.j.quaternion, s);
        }
    };
}

function napeOf(N, by) {
    const V = THREE.Vector3, Q = THREE.Quaternion, from = by.get(N.from), to = by.get(N.to);
    if (!from || !to) return null;
    // the bones from the neck's foot up to `to`, each as the chest sees it
    const line = [];
    for (let o = to; o && o !== from; o = o.parent) line.unshift({ o, m: new THREE.Matrix4() });
    if (!line.length || line[0].o.parent !== from) return null;
    const local = new THREE.Matrix4(), one = new THREE.Vector3(1, 1, 1);
    const look = () => { line.forEach((e, i) => { local.compose(e.o.position, e.o.quaternion, e.o.scale); if (i) e.m.multiplyMatrices(line[i - 1].m, local); else e.m.copy(local); }); };
    look();
    const a = new V(...N.a), bt = new V(...N.b), b = bt.clone().applyMatrix4(line.at(-1).m), d0 = b.clone().sub(a), l0 = d0.length();
    d0.divideScalar(l0);
    // outward from that line, away from the throat: across it, in the plane it makes with the neck's foot
    const o0 = a.clone().sub(new V().setFromMatrixPosition(line.at(-1).m)); o0.addScaledVector(d0, -o0.dot(d0)).normalize();
    const set = N.joints.map((r) => {
        const bone = by.get(r.joint), i = bone ? line.findIndex((e) => e.o === bone.parent) : -1;
        return bone && (i >= 0 || bone.parent === from) ? { bone, i, u: r.u, give: r.give ?? N.give, way: new V(...r.way), p0: bone.position.clone(), q0: bone.quaternion.clone(), s0: bone.scale.clone(), qr: new Q() } : null;
    }).filter(Boolean);
    if (!set.length) return null;
    const p = new V(), s = new V(), q = new Q(), qp = new Q(), sc = new V(), d = new V(), o = new V(), turn = new Q(), m = new THREE.Matrix4(), I = new THREE.Matrix4();
    for (const r of set) (r.i < 0 ? I : line[r.i].m).decompose(p, qp, sc), r.qr.copy(qp).multiply(r.q0);          // (how it lies at rest, as the chest sees it)
    const lerp = (x, y, k) => x + (y - x) * k, soft = (x) => x * x * (3 - 2 * x), rows = typeof N.arch === 'number' ? [[1, N.arch, 0.5, 0]] : N.arch;
    const archAt = (x) => { let i = 0; while (i < rows.length - 1 && x >= rows[i + 1][0]) i++; const p = rows[i], q = rows[i + 1]; if (!q || x <= p[0]) return p; const k = soft((x - p[0]) / (q[0] - p[0])); return p.map((v, j) => lerp(v, q[j], k)); };
    // the hill over the line: its height at u and how it slopes there
    const hill = (u, [, h, c, flat]) => { const low = u < c, x = low ? u / c : (1 - u) / (1 - c), k = low ? flat : 0; return [h * lerp(x * (2 - x), soft(x), k), h * lerp(2 - 2 * x, 6 * x * (1 - x), k) * (low ? 1 / c : -1 / (1 - c))]; };
    return () => {
        look();
        b.copy(bt).applyMatrix4(line.at(-1).m);
        const l = d.subVectors(b, a).length();
        d.divideScalar(l);
        let g = Math.min(Math.max(N.turn ? (Math.acos(Math.min(Math.max(d.dot(d0), -1), 1)) * 180 / Math.PI - N.turn[0]) / (N.turn[1] - N.turn[0]) : (l / l0 - 1) / N.slack, 0), 1);
        g = g * g * (3 - 2 * g);
        turn.setFromUnitVectors(d0, d);
        o.copy(o0).applyQuaternion(turn);
        const now = archAt(l / l0);
        for (const r of set) {
            if (!g) { r.bone.position.copy(r.p0); r.bone.quaternion.copy(r.q0); continue; }
            const up = r.i < 0 ? I : line[r.i].m;
            up.decompose(s, qp, sc);
            p.copy(r.p0).applyMatrix4(up);                                    // where the neck's own bone takes it
            const own = Math.min(Math.max(s.subVectors(p, a).dot(d) / l, 0), 1), u = lerp(r.u, own, r.give), [high, slope] = hill(u, now);
            s.copy(a).addScaledVector(d, u * l).addScaledVector(o, high * l);
            p.lerp(s, g);
            s.copy(d).addScaledVector(o, slope).normalize();
            q.copy(qp).multiply(r.q0).slerp(turn.setFromUnitVectors(r.way, s).multiply(r.qr), g);
            r.bone.position.copy(p).applyMatrix4(m.copy(up).invert());
            r.bone.quaternion.copy(qp.invert()).multiply(q);
            r.bone.scale.copy(r.s0);
        }
    };
}
