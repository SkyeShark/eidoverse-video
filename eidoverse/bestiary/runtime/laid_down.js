// laid_down.js: A STANCE LAID DOWN JOINT BY JOINT, for what no rule of the walking program finds by itself: an animal curled up asleep, the back a bow, the head round at the hind paws, the tail over the nose.
// quadruped.js calls it when his table has `laid`; an animal without it never comes here.
// HOW LONG A STANCE TAKES CAN BE READ, so that a film or a game can wait for it: const s = c.animal.pose('lie', { in: 1.2 }) gives back the seconds until he is there, c.animal.takes('stand') says them without telling him. Who lies on folded legs (getting_up.js) needs what his size needs, whatever `in` says.
//   rec.laid = { keys: [{ at: 0.5, pelvis: [x, y, z], D: { spine_0: [x, y, z, w], ... } }, { at: 1, pelvis, D }],      the way down, step by step: each joint's turn against the rest stance and the place of the hips, in the animal's own frame (x left, y up, z ahead)
//                wake: { neck_0: [x, y, z, w], ... },                                                                  the same for the joints that change when he lifts his head and looks
//                breathes: { joint: [aside, up, ahead] } }                                                             how far a joint goes with one breath, metres, in the rest frame (here for lying; standing: rec.breathes)
//                paws: [{ top: 'humerus_L', mid: 'radius_L', end: 'carpus_L', low: ['f_digit5_1_L', ..], high: 0.017 }, ..]   a leg whose paw would go under the ground on the way down or up folds so far that none of `low` lies lower than `high` (metres; as they lie at rest)
//                takes: [4.8, 4.2],                                                                                    the seconds the whole way takes him at least, down and up (quadruped.js keeps them when he is told less, or nothing)
//                combs: 0.85,                                                                                          hair joints among the told ones lie where the keys say (0.85 of the way; the rest is the pendulum's); without it they only hang
//                flow: true }                                                                                          he goes THROUGH the keys in one motion and does not stop at each: for a way of many steps, a paw lifted, set down, the next (the lion: down on his haunch at 0.5, then his forefeet walk ahead till he lies)
//   rec.poses.curl = { laid: 1, lids: 1, ears: {...} }      rec.poses.curl_look = { laid: 1, wake: 1 }
// WHAT IS TOLD, LIES; WHAT IS NOT TOLD GOES WITH ITS PARENT as it did a moment ago: jaw, lids, eyes, ears, twist joints keep their own small life on the moved head.
const THREE = globalThis.THREE, V3 = THREE.Vector3, Q = THREE.Quaternion, R = Math.PI / 180;
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const qx = (a) => new Q().setFromAxisAngle(new V3(1, 0, 0), a), qy = (a) => new Q().setFromAxisAngle(new V3(0, 1, 0), a), qz = (a) => new Q().setFromAxisAngle(new V3(0, 0, 1), a);

export function laidDown(K, J, rec, { D_, told2 }) {
    const L = rec.laid, q4 = (a) => new Q(a[0], a[1], a[2], a[3]).normalize();
    const keys = L.keys.map((k) => ({ at: k.at, pelvis: new V3(...k.pelvis), D: new Map(Object.entries(k.D).map(([n, a]) => [n, q4(a)])) }));
    const wake = new Map(Object.entries(L.wake || {}).map(([n, a]) => [n, q4(a)])), hips = rec.pelvis ?? 'pelvis', neck = rec.neck.joints;
    const inv = new Q(), was = K.list.map(() => new Q());
    // (between two stances every joint turns by itself: the ends are right, half way a forepaw would stand four centimetres deep)
    const at_ = new Map(K.list.map((j, k) => [j.name, k])), below = (n) => { const a = at_.get(n), out = [a]; for (let k = a + 1; k < K.list.length; k++) if (out.includes(K.list[k].parent)) out.push(k); return out; };
    const paws = (L.paws ?? []).filter((q) => at_.has(q.top) && at_.has(q.mid) && at_.has(q.end)).map((q) => { const all = below(q.top), low = below(q.mid), end = below(q.end); return { top: at_.get(q.top), mid: at_.get(q.mid), end: at_.get(q.end), low: q.low.map((n) => at_.get(n)).filter((k) => k != null), high: q.high, all, of: (k) => (end.includes(k) ? 2 : low.includes(k) ? 1 : 0) }; });
    // (it FOLDS: the upper joint stays, the wrist goes straight up, the elbow stays on its side, the paw keeps the way it lies. Swung as a whole about the shoulder it had no way to go when it stood right under it, and leapt)
    const lift = (q, w) => {
        let deep = 1e9;
        for (const k of q.low) deep = Math.min(deep, K.list[k].p.y);
        const d = q.high - deep, need = 0.5 * (d + Math.sqrt(d * d + 9e-6)) * w;                     // (softly: nothing far above the ground, all of it far below)
        if (need < 2e-4) return;
        const S = K.list[q.top].p.clone(), E = K.list[q.mid].p.clone(), C = K.list[q.end].p.clone(), C1 = C.clone().add(new V3(0, need, 0));
        const u = E.clone().sub(S), v = C.clone().sub(E), l1 = u.length(), l2 = v.length(), n = C1.clone().sub(S), full = Math.min(n.length(), (l1 + l2) * 0.999), far = Math.max(full, Math.abs(l1 - l2) * 1.02 + 1e-4);
        n.normalize();
        const out = u.clone().addScaledVector(n, -u.dot(n)); if (out.lengthSq() < 1e-8) return; out.normalize();
        const x = (l1 * l1 - l2 * l2 + far * far) / (2 * far), h = Math.sqrt(Math.max(0, l1 * l1 - x * x)), E1 = S.clone().addScaledVector(n, x).addScaledVector(out, h), to = S.clone().addScaledVector(n, far);
        const r = [new Q().setFromUnitVectors(u.normalize(), E1.clone().sub(S).normalize()), new Q().setFromUnitVectors(v.normalize(), to.clone().sub(E1).normalize()), null];
        for (const k of q.all) { const j = K.list[k], t = r[q.of(k)]; j.own = t ? t.clone().multiply(j.D) : j.D.clone(); K.place(k); }
    };
    // where the way down stands at w (0 he stands, 1 he lies): between which two keys, and how far. Every piece begins and ends softly
    const at = (w) => {
        let i = 0;
        while (i < keys.length - 1 && w > keys[i].at) i++;
        const a = i ? keys[i - 1].at : 0;
        return { i, u: ss(0, 1, clamp((w - a) / (keys[i].at - a), 0, 1)) };
    };
    // (flow) what the keys before and after give to a place between them: shares of the last but one, the last, the next and the one after it (key -1: he stands). A curve through all of them, whose speed at a key is that of the way from its neighbour to its neighbour; at both ends he rests
    const shares = (w, i) => {
        const a = i ? keys[i - 1].at : 0, d = keys[i].at - a, u = clamp((w - a) / d, 0, 1), h0 = u * u * (2 * u - 3) + 1, h1 = u * (u * (u - 2) + 1), h3 = u * u * (u - 1), c = [0, h0, 1 - h0, 0];
        if (i > 0) { const s = h1 * d / (keys[i].at - (i > 1 ? keys[i - 2].at : 0)); c[2] += s; c[0] -= s; }
        if (i < keys.length - 1) { const s = h3 * d / (keys[i + 1].at - a); c[3] += s; c[1] -= s; }
        return c;
    };
    return {
        tells: new Set(keys.flatMap((k) => [...k.D.keys()])),                                          // (the joints it lays: quadruped.js asks for the hair among them)
        // t: his time; po: the stance now (laid, wake: 0 to 1); b: where he is and which way he looks; breath -1 to 1
        lay(t, po, { b, th, breath }) {
            const { i, u } = at(clamp(po.laid, 0, 1)), A = i ? keys[i - 1] : null, B = keys[i], root = J('root').D.clone(), wk = po.wake ?? 0, lk = told2('look', t);
            for (let k = 0; k < K.list.length; k++) K.place(k);
            K.list.forEach((j, k) => was[k].copy(j.D));
            const slow = breath * (L.deep ?? 1.0), c = L.flow ? shares(clamp(po.laid, 0, 1), i) : null, calm = c ? Math.min(1, 2 * po.laid) : 1, back = c ? root.clone().invert() : null;
            K.list.forEach((j, k) => {
                if (k === 0) return;
                const pa = K.list[j.parent], n = j.name, to = B.D.get(n);
                if (!to) {                                                                          // not told: it goes with its parent as it went before
                    if (!j.own) { K.place(k); return; }
                    const rel = inv.copy(was[j.parent]).invert().multiply(was[k]);
                    j.own = pa.D.clone().multiply(rel);
                    if (j.shift) j.shift = j.shift.clone().applyQuaternion(was[j.parent].clone().invert()).applyQuaternion(pa.D);
                    K.place(k);
                    return;
                }
                const goal = to.clone(), up = wake.get(n);
                if (c) {
                    const st = back.clone().multiply(was[k]); let x = 0, y = 0, z = 0, w = 0;
                    for (let m = 0; m < 4; m++) if (c[m]) { const v = i - 2 + m < 0 ? st : keys[i - 2 + m].D.get(n) ?? to, s = v.dot(to) < 0 ? -c[m] : c[m]; x += s * v.x; y += s * v.y; z += s * v.z; w += s * v.w; }
                    goal.set(x, y, z, w).normalize();
                }
                if (up && wk > 0) goal.slerp(up, wk);
                const m = neck.indexOf(n);
                if (m >= 0) {                                                                       // a sleeping head is never quite still; awake it looks where it is told
                    const f = (m + 1) / neck.length;
                    goal.premultiply(qy(calm * (wk * f * lk[0] + (0.25 + wk) * f * 1.2 * D_[5](0.5 * t)) * R)).multiply(qx(calm * (wk * f * lk[1] + (0.15 + 0.8 * wk) * D_[3](0.6 * t)) * R));
                }
                goal.premultiply(root);
                const from = A ? root.clone().multiply(A.D.get(n) ?? to) : was[k];
                j.own = c ? goal.clone() : from.clone().slerp(goal, u);
                if (n === hips) {
                    const p = j.off.clone().applyQuaternion(pa.D).add(pa.p), low = B.pelvis.clone(), a = A ? A.pelvis.clone() : null;
                    const world = (v) => v.applyQuaternion(root).add(new V3(b.x, 0, b.z));
                    const now = a ? world(a) : p.clone().add(j.shift ?? new V3());
                    if (c) {
                        const st = p.clone().add(j.shift ?? new V3()).sub(new V3(b.x, 0, b.z)).applyQuaternion(back), v = new V3();
                        for (let m = 0; m < 4; m++) if (c[m]) v.addScaledVector(i - 2 + m < 0 ? st : keys[i - 2 + m].pelvis, c[m]);
                        j.shift = world(v).sub(p);
                    } else j.shift = now.lerp(world(low), u).sub(p);
                } else if (j.shift) j.shift = A ? null : j.shift.clone().multiplyScalar(1 - u);
                const br = L.breathes?.[n];
                if (br) j.shift = (j.shift ?? new V3()).add(new V3(...br).multiplyScalar(slow * po.laid).applyQuaternion(pa.D));
                K.place(k);
            });
            for (const q of paws) lift(q, ss(0.02, 0.12, po.laid));
        },
    };
}
