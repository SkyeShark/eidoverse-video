// insect_mouth.js: AN INSECT'S MOUTH THAT WORKS: jaws that open sideways, an upper lip that lifts, a tongue that unfolds from under the head, comes out of its
// sheath and laps. Any creature whose glb carries extras.bestiary.motion.mouth gets it by itself; everything else is left alone.
//
//   c.mouth(1); c.mouth(0);        the jaws open (0 shut .. 1 wide) and the lip lifts; c.mouth(0.4, 0.12): to 0.4 within 0.12 seconds
//   c.drink(1); c.drink(0);        the tongue unfolds, reaches out and laps until it is told to stop; c.drink(0.6): not so far down (a bee on flat ground: 0.6 touches it)
//   c.chew(true); c.chew(false);   the jaws work in short bites (wax, pollen, a wooden rail)
//   c.mouthParts                   { open, tongue } of the moment
//
// Every number is a smooth function of the time (c.update(t) stays pure in t): a command is an entry in a list, not a state. At rest nothing is touched. The turns are given in the body's own directions
// at rest about each joint's own place.
const THREE = globalThis.THREE;
const V3 = THREE.Vector3, Q = THREE.Quaternion, M4 = THREE.Matrix4;
const RAD = Math.PI / 180;
const S = (x) => { const u = Math.min(1, Math.max(0, x)); return u * u * (3 - 2 * u); };

export function attachInsectMouth(api, { record, bones, group } = {}) {
    if (!record || !bones) return null;
    const names = [...(record.jaws || []), record.lip, ...(record.tongue || [])].filter((n) => bones.has(n));
    if (!names.length) return null;
    // ---- the rest, read from the bind (the pose of the moment may be the walk's): each joint's own turn and place, and its parent's turn in the frame the glb was made in
    const bind = new Map();
    group.traverse((o) => { if (o.isSkinnedMesh) o.skeleton.bones.forEach((b, i) => { if (!bind.has(b)) bind.set(b, o.skeleton.boneInverses[i].clone().invert()); }); });
    const rest = new Map();
    for (const n of names) {
        const b = bones.get(n), m = bind.get(b), pm = bind.get(b.parent);
        if (!m) continue;
        const l = (pm ? pm.clone().invert() : new M4()).multiply(m), p = new V3(), q = new Q(), pq = new Q();
        l.decompose(p, q, new V3());
        if (pm) pm.decompose(new V3(), pq, new V3());
        rest.set(n, { b, p, q, pq, pi: pq.clone().invert() });
    }
    const v = (a) => new V3(a[0], a[1], a[2]);
    const jawAxis = v(record.jaw_axis || [0, 1, 0]), lipAxis = v(record.lip_axis || [1, 0, 0]), tongueAxis = v(record.tongue_axis || [1, 0, 0]), along = v(record.along || [0, 0, -1]);
    const turn = new Q(), shift = new V3();
    const set = (n, axis, deg, out = 0) => {
        const r = rest.get(n);
        if (!r) return;
        // (in the parent's own frame: its rest turned back, the turn, its rest again)
        turn.setFromAxisAngle(axis, deg * RAD);
        r.b.quaternion.copy(r.pi).multiply(turn).multiply(r.pq).multiply(r.q);
        r.b.position.copy(r.p);
        if (out) r.b.position.add(shift.copy(along).multiplyScalar(out).applyQuaternion(r.pi));
    };
    // ---- what was asked for, and when
    const lists = { open: [], tongue: [], chew: [] };
    let now = 0;
    const value = (k, t) => { let a = 0; for (const c of lists[k]) { if (c.t > t) break; a = c.from + (c.to - c.from) * S((t - c.t) / c.dur); } return a; };
    const ask = (k, to, dur) => { lists[k].push({ t: now, from: value(k, now), to, dur }); return api; };
    api.mouth = (open = 1, dur = 0.22) => ask('open', Math.min(1.1, Math.max(0, +open)), dur);
    api.drink = (k = 1, dur = 0.65) => ask('tongue', Math.min(1.1, Math.max(0, +k)), dur);
    api.chew = (on = true, dur = 0.25) => ask('chew', on ? 1 : 0, dur);
    const side = new V3();
    const inner = api.update;
    let touched = false;
    api.update = (t) => {
        inner(t);
        now = t;
        const chew = value('chew', t), k = value('tongue', t);
        // (a bite: quick shut, slower open, never quite the same)
        const bite = chew * 0.34 * (0.5 - 0.5 * Math.cos(2 * Math.PI * 2.7 * t + 0.7 * Math.sin(1.9 * t))) * (0.8 + 0.2 * Math.sin(0.83 * t));
        const open = Math.min(1.1, value('open', t) + bite);
        api.mouthParts = { open, tongue: k };
        if (open <= 0 && k <= 0 && !touched) return;
        touched = open > 0 || k > 0;                                         // (one last pass sets everything back to rest)
        const jaw = Math.max(open * (record.jaw_open ?? 45), S(k * 2.2) * (record.jaw_drink ?? 15));
        for (const n of record.jaws || []) set(n, side.copy(jawAxis).multiplyScalar(n.endsWith('_R') ? -1 : 1), jaw);
        if (record.lip) set(record.lip, lipAxis, Math.min(open * (record.lip_open ?? -30), S(k * 2.2) * (record.lip_drink ?? -8)));
        // the tongue: first the stem swings and the sheath unfolds, then the tongue itself comes out of it; once out it laps, four and a half strokes a second, the tip leading
        const un = S(k / 0.72), far = S((k - 0.38) / 0.62), lap = far * Math.sin(2 * Math.PI * 4.5 * t), lag = far * Math.sin(2 * Math.PI * 4.5 * t - 0.9);
        const T = record.tongue || [], D = record.drink || [], O = record.out || [];
        T.forEach((n, i) => {
            const deg = (D[i] ?? 0) * (i < 2 ? un : far) + (i === 1 ? 2.0 * lag : i === 2 ? 3.5 * lap : i === 3 ? 9.0 * lag : 0);
            set(n, tongueAxis, deg, (O[i] ?? 0) * far * (1 + 0.16 * lap));
        });
    };
    return { rest, record };
}
