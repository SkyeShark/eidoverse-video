// hinge_legs.js: LEGS WHOSE KNEE AND SHIN ARE TRUE HINGES, and ACTIONS THAT ARE PLAYED over a walk (a sting, a grasp). locomotion.js hands both what it knows.
//
// A chain record with  anatomy: 'hinges'  and  ik: { knee: [lo, hi], shin: [lo, hi], foot: [lo, hi], follow }  (degrees from the bind, about the joint's own z) is stood on its foot by three numbers:
//     yaw and pitch at the hip (trochanter), one fold at the knee (patella); the shin (tibia) folds `follow` times as far (`stretch` times when the leg straightens), thigh and heel keep their bind, the foot (tarsus) keeps the slope it stands on.
// So no plate ever turns about an axis its joint does not have, and the leg's broad side goes wherever the leg bends. Newton's method on the way from the claw to its place, from the bind every frame: a pure function of the place.
const THREE = globalThis.THREE;
const RAD = Math.PI / 180;

export function hingeSolver({ ops, root0, rootInv0 }) {
    const V3 = THREE.Vector3, Q = THREE.Quaternion, UP = new V3(0, 1, 0);
    const rootQi = root0.q.clone().invert();
    const place = (b) => ops.inP(b).applyMatrix4(rootInv0), lie = (b) => ops.qInP(b).premultiply(rootQi);
    const clamp = (v, r) => Math.min(r[1], Math.max(r[0], v));
    const qa = new Q(), qT = new Q(), qK = new Q(), qP = new Q(), qA = new Q(), v = new V3();

    function hingesInit(L, c, js, group) {
        const of = (s) => js.find((b) => b.name.startsWith(s + '_'));
        const ik = c.ik || {}, r = (a, d) => (a || d).map((x) => x * RAD);
        L.joints = js;
        L.hip = of('trochanter'); L.knee_ = of('patella'); L.shin = of('tibia'); L.foot = of('tarsus');
        L.tipNode = (c.tip && group.getObjectByName(c.tip)) || js[js.length - 1];
        L.contact = L.tipNode;
        const T = place(L.hip), K = place(L.knee_), P = place(L.shin), A = place(L.foot), E = place(L.tipNode);
        L.q0 = [L.hip, L.knee_, L.shin, L.foot].map(lie);
        L.T = T; L.TK = K.clone().sub(T); L.KP = P.clone().sub(K); L.PA = A.clone().sub(P); L.AE = E.clone().sub(A);
        L.N = E.clone();
        const out = E.clone().sub(T).setY(0).normalize();
        L.az = Math.atan2(out.x, out.z);
        L.s = new V3().crossVectors(UP, out).normalize();                                     // the axis the whole leg is lifted and lowered about
        L.h = [1, 2, 3].map((i) => new V3(0, 0, 1).applyQuaternion(L.q0[i]));                 // the hinges of knee, shin, foot, in the root's frame
        L.c = L.h.map((h) => h.dot(L.s));                                                     // how much of a hinge's turn tilts the leg in its own plane
        L.range = { knee: r(ik.knee, [-35, 60]), shin: r(ik.shin, [-45, 30]), foot: r(ik.foot, [-25, 45]) };
        L.follow = ik.follow ?? 0.55; L.stretch = ik.stretch ?? 0.9;
        L.turns = { yaw: 0, pitch: 0, knee: 0, shin: 0, foot: 0 };
        return L;
    }
    // the claw's place for (yaw, pitch, knee); leaves the four turns in qT qK qP qA
    function reach(L, y, p, k, tilt, to) {
        const kn = clamp(k, L.range.knee), sh = clamp(kn * (kn < 0 ? L.stretch : L.follow), L.range.shin);
        const ft = clamp((tilt - p - kn * L.c[0] - sh * L.c[1]) / (Math.abs(L.c[2]) > 0.3 ? L.c[2] : 1), L.range.foot);
        qT.setFromAxisAngle(UP, y).multiply(qa.setFromAxisAngle(L.s, p));
        to.copy(L.TK).applyQuaternion(qT).add(L.T);
        qK.copy(qT).multiply(qa.setFromAxisAngle(L.h[0], kn));
        to.add(v.copy(L.KP).applyQuaternion(qK));
        qP.copy(qK).multiply(qa.setFromAxisAngle(L.h[1], sh));
        to.add(v.copy(L.PA).applyQuaternion(qP));
        qA.copy(qP).multiply(qa.setFromAxisAngle(L.h[2], ft));
        to.add(v.copy(L.AE).applyQuaternion(qA));
        const t = L.turns;
        t.yaw = y; t.pitch = p; t.knee = kn; t.shin = sh; t.foot = ft;
        return to;
    }
    const E = new V3(), Ey = new V3(), Ep = new V3(), Ek = new V3(), want = new V3(), miss = new V3(), x = new V3();
    function hinges(L, foot, th, up, body) {
        want.copy(foot).sub(body.p).applyQuaternion(qa.copy(body.q).invert());               // in the body's own frame
        want.applyQuaternion(root0.q);
        const d = want.x - L.T.x, f = want.z - L.T.z;
        let y = Math.atan2(d, f) - L.az;
        y = Math.atan2(Math.sin(y), Math.cos(y));
        let p = 0, k = 0;
        const tilt = -0.22 * up, e = 1e-3;
        for (let i = 0; i < 7; i++) {
            reach(L, y, p, k, tilt, E);
            miss.copy(want).sub(E);
            if (miss.lengthSq() < 1e-12) break;
            Ey.copy(reach(L, y + e, p, k, tilt, x)).sub(E).divideScalar(e);
            Ep.copy(reach(L, y, p + e, k, tilt, x)).sub(E).divideScalar(e);
            Ek.copy(reach(L, y, p, k + e, tilt, x)).sub(E).divideScalar(e);
            const det = Ey.dot(x.crossVectors(Ep, Ek));
            if (Math.abs(det) < 1e-12) break;                                                // (a knee at its stop: the last answer stands)
            const dy = miss.dot(x.crossVectors(Ep, Ek)) / det, dp = miss.dot(x.crossVectors(Ek, Ey)) / det, dk = miss.dot(x.crossVectors(Ey, Ep)) / det;
            const big = Math.max(Math.abs(dy), Math.abs(dp), Math.abs(dk)), g = big > 0.5 ? 0.5 / big : 1;
            y += dy * g; p += dp * g; k = clamp(k + dk * g, L.range.knee);
        }
        reach(L, y, p, k, tilt, E);
        const set = (b, q, i) => ops.setWorldQ(b, body.q.clone().multiply(q).multiply(L.q0[i]));
        set(L.hip, qT, 0); set(L.knee_, qK, 1); set(L.shin, qP, 2); set(L.foot, qA, 3);
        L.err = ops.inP(L.tipNode).distanceTo(foot);
        L.knee = L.turns.knee / RAD;
    }
    return { hingesInit, hinges };
}

// ACTIONS: { name: { seconds, keys: [[second, { joint: [x, y, z] degrees from the bind about its own axes }], ...], lag: { joint: seconds } } }. Between two keys a joint goes over with a soft start and stop; `lag` lets a whip run
// along a tail. play(name, t) starts one at t, over whatever the body does; it ends by itself. rate stretches it. A joint called _body is the whole animal: [nose down (degrees), up, ahead (metres of the file)] about
// table.pivot [height, forward]: it is laid on before the legs are solved, so the claws stay where they stand.
export function actionLayer(bones, given) {
    if (!given || !Object.keys(given).length) return null;
    const { pivot = [0, 0], ...table } = given;
    const Q = THREE.Quaternion, V3 = THREE.Vector3, X = new V3(1, 0, 0), Y = new V3(0, 1, 0), Z = new V3(0, 0, 1), q = new Q(), FADE = 0.28;
    const tracks = {}, all = new Set();
    for (const [name, a] of Object.entries(table)) {
        const rows = new Map();
        for (const j of new Set(a.keys.flatMap(([, k]) => Object.keys(k)))) {
            if (j !== '_body' && !bones.get(j)) continue;
            rows.set(j, { lag: a.lag?.[j] ?? 0, keys: a.keys.filter(([, k]) => k[j]).map(([s, k]) => [s, ...k[j]]) });
            all.add(j);
        }
        tracks[name] = { name, seconds: a.seconds, rows };
    }
    const joints = [...all].filter((j) => j !== '_body').map((j) => [j, bones.get(j)]);
    const at = (keys, s, i) => {
        if (s <= keys[0][0]) return keys[0][i];
        for (let n = 1; n < keys.length; n++) {
            if (s > keys[n][0]) continue;
            const w = (s - keys[n - 1][0]) / Math.max(1e-6, keys[n][0] - keys[n - 1][0]);
            return keys[n - 1][i] + (keys[n][i] - keys[n - 1][i]) * w * w * (3 - 2 * w);
        }
        return keys[keys.length - 1][i];
    };
    let now = null, was = null;                                         // the action that plays, the one it took over from
    const one = (p, j, t, i) => { const r = p?.a.rows.get(j), s = p ? (t - p.t) * p.rate : -1; return r && s >= 0 ? at(r.keys, s - r.lag, i) : 0; };
    const value = (j, t, i) => {
        if (!now) return 0;
        const w = Math.min(1, Math.max(0, (t - now.t) / FADE)), e = w * w * (3 - 2 * w);
        return e < 1 && was ? one(was, j, t, i) * (1 - e) + one(now, j, t, i) * e : one(now, j, t, i);
    };
    return {
        names: Object.keys(tracks),
        play(name, t, rate = 1) {
            if (!tracks[name]) throw new Error(`no action called ${name}: ${Object.keys(tracks).join(', ')}`);
            was = now;                                                  // (an action begun in another one's pose goes over from it, no jump)
            now = { a: tracks[name], t, rate };
            return t + tracks[name].seconds / rate;
        },
        carry(t, body) {
            if (!now || !all.has('_body')) return;
            const a = value('_body', t, 1), up = value('_body', t, 2), ahead = value('_body', t, 3);
            if (!a && !up && !ahead) return;
            const c = new V3(0, pivot[0], pivot[1]), lean = new Q().setFromAxisAngle(X, a * RAD);
            const off = c.clone().sub(c.clone().applyQuaternion(lean)).add(new V3(0, up, ahead));
            body.p.add(off.applyQuaternion(body.q));
            body.q.multiply(lean);
        },
        apply(t) {
            if (!now) return;
            for (const [j, b] of joints) {
                const y = value(j, t, 2), z = value(j, t, 3), x = value(j, t, 1);
                if (y) b.quaternion.multiply(q.setFromAxisAngle(Y, y * RAD));
                if (z) b.quaternion.multiply(q.setFromAxisAngle(Z, z * RAD));
                if (x) b.quaternion.multiply(q.setFromAxisAngle(X, x * RAD));
            }
        },
    };
}
