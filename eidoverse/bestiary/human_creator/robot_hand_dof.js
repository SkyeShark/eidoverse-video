const D = Math.PI / 180;
function twistAbout(q, a, out) {

    const p = q.x * a[0] + q.y * a[1] + q.z * a[2];
    out.set(a[0] * p, a[1] * p, a[2] * p, q.w);
    const n = Math.hypot(out.x, out.y, out.z, out.w);
    if (n < 1e-9) out.set(0, 0, 0, 1); else out.set(out.x / n, out.y / n, out.z / n, out.w / n);
    return out;
}
const vdot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const vcross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const vunit = (a) => { const n = Math.hypot(a[0], a[1], a[2]); return [a[0] / n, a[1] / n, a[2] / n]; };
const vrot = (v, k, t) => {
    const c = Math.cos(t), s = Math.sin(t), kv = vcross(k, v), kd = vdot(k, v) * (1 - c);
    return [v[0] * c + kv[0] * s + k[0] * kd, v[1] * c + kv[1] * s + k[1] * kd, v[2] * c + kv[2] * s + k[2] * kd];
};
const smooth = (e0, e1, x) => { const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0))); return t * t * (3 - 2 * t); };
const wrapPi = (a) => a - 2 * Math.PI * Math.floor((a + Math.PI) / (2 * Math.PI));

const FINGER_PINS = ['Index', 'Middle', 'Ring', 'Little'].flatMap((f) => ['Proximal', 'Intermediate', 'Distal'].map((s) => f + s))
    .concat(['ThumbProximal', 'ThumbDistal']);
const _hands = new WeakMap();

export function initHandDOF(vrm, hinges, names = null) {
    const THREE = globalThis.THREE;
    vrm.scene.updateMatrixWorld(true);
    const H = vrm.humanoid, mgr = vrm.nodeConstraintManager, st = { hinges, side: {} };
    const meta = hinges.leftThumbMetacarpal, rot = hinges.leftThumbRotor;
    for (const side of ['left', 'right']) {
        const m = side === 'left' ? 1 : -1;
        const helper = vrm.scene.getObjectByName((names && names[side + 'ThumbRotor']) || (side + 'ThumbRotor')) || null;
        let removed = 0;
        if (helper && mgr) {
            for (const c of [...mgr.constraints]) {
                if (c.destination !== helper) continue;
                if (mgr.deleteConstraint) mgr.deleteConstraint(c); else mgr.constraints.delete(c);
                removed++;
            }
        }

        const mc = H.getNormalizedBoneNode(side + 'ThumbMetacarpal'), px = H.getNormalizedBoneNode(side + 'ThumbProximal');
        let m0 = rot ? rot.axis : [1, 0, 0];
        if (mc && px) {
            const a = mc.getWorldPosition(new THREE.Vector3()), b = px.getWorldPosition(new THREE.Vector3());
            m0 = vunit([m * (b.x - a.x), b.y - a.y, b.z - a.z]);
        }

        const di = H.getNormalizedBoneNode(side + 'ThumbDistal');
        let s0 = m0;
        if (px && di) {
            const b = px.getWorldPosition(new THREE.Vector3()), c = di.getWorldPosition(new THREE.Vector3());
            s0 = vunit([m * (c.x - b.x), c.y - b.y, c.z - b.z]);
        }
        const P = helper ? helper.parent.getWorldQuaternion(new THREE.Quaternion()) : null;
        st.side[side] = { helper, removed, m0, s0, alpha: 0, beta: 0, Lrest: helper ? helper.quaternion.clone() : null, P,
                          Pinv: P ? P.clone().invert() : null };
    }
    st.ok = !!(meta && rot);
    _hands.set(vrm, st);
    return st;
}

export function handDebug(vrm) {
    const st = _hands.get(vrm);
    return st ? { left: st.side.left.dbg, right: st.side.right.dbg } : null;
}

export function applyHandDOF(vrm, stats) {
    const THREE = globalThis.THREE;
    const st = _hands.get(vrm);
    if (!st) return;
    const H = vrm.humanoid, T = st.hinges;
    const q = new THREE.Quaternion(), r = new THREE.Quaternion(), tw = new THREE.Quaternion(), v = new THREE.Vector3();
    const ax = (a) => v.set(a[0], a[1], a[2]);
    const mirror = (src, m, out) => (m > 0 ? out.copy(src) : out.set(src.x, -src.y, -src.z, src.w));
    const angleAbout = (qq, a) => {
        twistAbout(qq, a, tw);
        return wrapPi(2 * Math.atan2(tw.x * a[0] + tw.y * a[1] + tw.z * a[2], tw.w));
    };

    const range = (j) => [(j.deg[0] - j.flex_at_rest) * D, (j.deg[1] - j.flex_at_rest) * D];
    const clampR = (x, rr) => Math.min(rr[1], Math.max(rr[0], x));
    const note = (k, before, after) => {
        if (stats) stats[k] = Math.max(stats[k] || 0, 2 * Math.acos(Math.min(1, Math.abs(before.dot(after)))) / D);
    };
    for (const side of ['left', 'right']) {
        const m = side === 'left' ? 1 : -1, s = st.side[side];

        const turned = {};
        for (const b of FINGER_PINS) {
            if (st.ok && b.startsWith('Thumb')) continue;
            const j = T['left' + b], node = H.getNormalizedBoneNode(side + b);
            if (!j || !node) continue;
            mirror(node.quaternion, m, q);
            const before = q.clone();
            turned[b] = { j, node, before, g: clampR(angleAbout(q, j.axis), range(j)) };
            q.setFromAxisAngle(ax(j.axis), turned[b].g);
            mirror(q, m, node.quaternion);
            note(side + b, before, q);
        }

        const lp = turned.LittleProximal, li = turned.LittleIntermediate;
        if (lp && li) {
            const over = (lp.g / D + lp.j.flex_at_rest) + (li.g / D + li.j.flex_at_rest) - 93;
            if (over > 0) {
                const room = (t) => Math.max(0, t.g - range(t.j)[0]), tot = over * D;
                let d1 = Math.min(0.5 * tot, room(lp));
                const d2 = Math.min(tot - d1, room(li));
                d1 = Math.min(tot - d2, room(lp));
                lp.g -= d1; li.g -= d2;
                for (const t of [lp, li]) {
                    q.setFromAxisAngle(ax(t.j.axis), t.g);
                    mirror(q, m, t.node.quaternion);
                    note(side + (t === lp ? 'LittleProximal' : 'LittleIntermediate'), t.before, q);
                }
            }
        }

        const mc = H.getNormalizedBoneNode(side + 'ThumbMetacarpal');
        if (!st.ok || !mc) continue;
        const Yr = vunit(T.leftThumbRotor.axis), m0 = s.m0;
        const P0 = vunit(vcross(vcross(Yr, T.leftThumbMetacarpal.axis), Yr));
        mirror(mc.quaternion, m, q);
        const before = q.clone(), qmClip = q.clone();
        const dv = new THREE.Vector3(m0[0], m0[1], m0[2]).applyQuaternion(q), d = [dv.x, dv.y, dv.z];

        const A = vdot(Yr, m0), Bs = vdot(Yr, vcross(P0, m0)), Rn = Math.hypot(A, Bs), ph = Math.atan2(Bs, A);
        const bR = range(T.leftThumbMetacarpal), aR = range(T.leftThumbRotor);
        const c = Math.acos(Math.max(-1, Math.min(1, vdot(Yr, d) / Math.max(Rn, 1e-9))));
        let beta = null;
        for (const cand of [wrapPi(ph + c), wrapPi(ph - c)]) {
            const b = clampR(cand, bR), cost = Math.abs(b - cand) + 1e-3 * Math.abs(b - s.beta);
            if (beta === null || cost < beta.cost) beta = { b, cost };
        }
        beta = beta.b;

        const mb = vrot(m0, P0, beta);
        const off = (w) => { const k = vdot(w, Yr); return [w[0] - k * Yr[0], w[1] - k * Yr[1], w[2] - k * Yr[2]]; };
        const p1 = off(mb), p2 = off(d), n1 = Math.hypot(...p1), n2 = Math.hypot(...p2);
        const aDir = n1 > 1e-6 && n2 > 1e-6 ? Math.atan2(vdot(vcross(p1, p2), Yr), vdot(p1, p2)) : 0;
        const aTw = angleAbout(q, Yr);
        const w = smooth(4 * D, 12 * D, Math.asin(Math.min(1, Math.min(n1, n2))));
        let alpha = clampR(aTw + w * wrapPi(aDir - aTw), aR);

        const dirOf = (a, b) => vrot(vrot(m0, P0, b), Yr, a);
        const miss = (a, b) => 1 - vdot(dirOf(a, b), d);

        const bMax = (a) => {
            const o = a / D + T.leftThumbRotor.flex_at_rest;
            const lim = o <= 40 ? 87 : o <= 50 ? 87 - 0.1 * (o - 40) : 86 - 0.7 * (o - 50);
            return Math.min(bR[1], (lim - T.leftThumbMetacarpal.flex_at_rest) * D);
        };
        if (miss(alpha, beta) > 1e-6 || beta > bMax(alpha)) {
            const cost = (a, b) => miss(a, b) + (1 - w) * 0.05 * (a - aTw) ** 2
                + 0.002 * (Math.abs(a - s.alpha) + Math.abs(b - s.beta));
            const b0 = Math.min(beta, bMax(alpha));
            let best = { a: alpha, b: b0, e: cost(alpha, b0) };
            for (let a = aR[0]; a <= aR[1] + 1e-9; a += 5 * D) {
                for (let b = bR[0]; b <= bMax(a) + 1e-9; b += 5 * D) {
                    const e = cost(a, b);
                    if (e < best.e) best = { a, b, e };
                }
            }
            for (let step = 2.5 * D; step > 0.02 * D; step /= 2) {
                for (let moved = true; moved;) {
                    moved = false;
                    for (const [da, db] of [[step, 0], [-step, 0], [0, step], [0, -step]]) {
                        const a = clampR(best.a + da, aR), b = clampR(best.b + db, [bR[0], bMax(a)]), e = cost(a, b);
                        if (e < best.e - 1e-12) { best = { a, b, e }; moved = true; }
                    }
                }
            }
            alpha = best.a; beta = best.b;
        }
        s.alpha = alpha; s.beta = beta;
        s.dbg = { alpha: alpha / D, beta: beta / D, aDir: aDir / D, aTw: aTw / D, w, d };
        const qr = new THREE.Quaternion().setFromAxisAngle(ax(Yr), alpha);
        q.copy(qr).multiply(r.setFromAxisAngle(ax(P0), beta));
        mirror(q, m, mc.quaternion);
        note(side + 'ThumbMetacarpal', before, q);

        const ourChain = q.clone(), clipChain = qmClip;
        for (const b of ['ThumbProximal', 'ThumbDistal']) {
            const j = T['left' + b], node = H.getNormalizedBoneNode(side + b);
            if (!j || !node) continue;
            mirror(node.quaternion, m, q);
            const before2 = q.clone();
            clipChain.multiply(q);
            const u = new THREE.Vector3(s.s0[0], s.s0[1], s.s0[2]).applyQuaternion(clipChain)
                .applyQuaternion(ourChain.clone().invert());
            const a = vunit(j.axis), off = (w) => { const k = vdot(w, a); return [w[0] - k * a[0], w[1] - k * a[1], w[2] - k * a[2]]; };
            const p1 = off(s.s0), p2 = off([u.x, u.y, u.z]);
            const g = Math.hypot(...p1) > 1e-6 && Math.hypot(...p2) > 1e-6
                ? Math.atan2(vdot(vcross(p1, p2), a), vdot(p1, p2)) : angleAbout(q, j.axis);
            q.setFromAxisAngle(ax(a), clampR(g, range(j)));
            ourChain.multiply(q);
            mirror(q, m, node.quaternion);
            note(side + b, before2, q);
        }

        if (s.helper) {
            mirror(qr, m, r);
            s.helper.quaternion.copy(s.Pinv).multiply(r).multiply(s.P).multiply(s.Lrest);
        }
    }
}

export const ARM = {
    wristRoll: [-90, 90],

    wristFlex: [-70, 70], wristDev: [-12, 12],

    wristCoupled: [
        { flexion: -70, dev_min: -3, dev_max: 12 }, { flexion: -68, dev_min: -5, dev_max: 12 },
        { flexion: -66, dev_min: -5, dev_max: 12 }, { flexion: -65, dev_min: -7, dev_max: 12 },
        { flexion: -64, dev_min: -7, dev_max: 12 }, { flexion: -62, dev_min: -9, dev_max: 12 },
        { flexion: -61, dev_min: -12, dev_max: 12 }, { flexion: -60, dev_min: -12, dev_max: 12 },
    ],

    wristLimit: { turn: 25, jump: 90 },
};

const _arms = new WeakMap();

function initWrist(vrm, side, names = null, hinges = null) {
    const THREE = globalThis.THREE;
    const nm = (k) => (names && names[side + k]) || (side + k);
    const roll = vrm.scene.getObjectByName(nm('WristRoll')) || null, flex = vrm.scene.getObjectByName(nm('WristFlex')) || null;
    if (!roll || !flex || flex.parent !== roll || !roll.parent) return null;
    const mgr = vrm.nodeConstraintManager;
    let removed = 0;
    const cAxis = {};
    if (mgr) {
        for (const c of [...mgr.constraints]) {
            if (c.destination !== roll && c.destination !== flex) continue;
            if (c.rollAxis) cAxis[c.destination === roll ? 'roll' : 'flex'] = c.rollAxis;
            if (mgr.deleteConstraint) mgr.deleteConstraint(c); else mgr.constraints.delete(c);
            removed++;
        }
    }
    const S = vrm.scene.getWorldQuaternion(new THREE.Quaternion()).invert();
    const inVrm = (o) => S.clone().multiply(o.getWorldQuaternion(new THREE.Quaternion()));
    const m = side === 'left' ? 1 : -1, mir = (u) => (m > 0 ? [u.x, u.y, u.z] : [u.x, -u.y, -u.z]);
    const Pr = inVrm(roll.parent), Pd = inVrm(roll), Wd = inVrm(flex);

    const unitAxis = (k) => new THREE.Vector3(k === 'X' ? 1 : 0, k === 'Y' ? 1 : 0, k === 'Z' ? 1 : 0);
    const graft = !!(hinges && hinges.leftWristFlex && cAxis.roll && cAxis.flex);
    const EL = vunit(mir((graft ? unitAxis(cAxis.roll) : new THREE.Vector3(0, 1, 0)).applyQuaternion(Pd)));
    const ea = graft ? vunit(hinges.leftWristFlex.axis) : mir(new THREE.Vector3(1, 0, 0).applyQuaternion(Wd)), k = vdot(ea, EL);
    const EA = vunit([ea[0] - k * EL[0], ea[1] - k * EL[1], ea[2] - k * EL[2]]);
    const ED = vcross(EL, EA);

    const drumOff = graft ? Math.acos(Math.min(1, Math.abs(vdot(vunit(mir(unitAxis(cAxis.flex).applyQuaternion(Wd))), EA)))) / D : null;

    const B = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(
        new THREE.Vector3(...EL), new THREE.Vector3(...EA), new THREE.Vector3(...ED)));

    const hand = vrm.humanoid?.getRawBoneNode?.(side + 'Hand');
    const hd = hand ? Wd.clone().invert().multiply(inVrm(hand)) : null;
    const restDeg = hd ? 2 * Math.atan2(Math.hypot(hd.x, hd.y, hd.z), Math.abs(hd.w)) / D : null;
    return { roll, flex, removed, EL, EA, ED, B, Bi: B.clone().invert(), squareDeg: Math.asin(Math.min(1, Math.abs(k))) / D, restDeg,
             Lr: roll.quaternion.clone(), Pr, PrI: Pr.clone().invert(), Ld: flex.quaternion.clone(), Pd, PdI: Pd.clone().invert(),
             a: 0, b: 0, c: 0, asked: [0, 0, 0], graft, drumOff };
}

export function wristDevRange(bDeg) {
    const R = ARM.wristCoupled, box = ARM.wristDev;
    if (!R || !R.length || bDeg < R[0].flexion || bDeg > R[R.length - 1].flexion) return box;
    let i = 1;
    while (i < R.length - 1 && bDeg > R[i].flexion) i++;
    const r0 = R[i - 1], r1 = R[i], t = (bDeg - r0.flexion) / ((r1.flexion - r0.flexion) || 1);
    return [Math.max(box[0], r0.dev_min + t * (r1.dev_min - r0.dev_min)),
            Math.min(box[1], r0.dev_max + t * (r1.dev_max - r0.dev_max))];
}

const qAngle = (p, q) => 2 * Math.acos(Math.min(1, Math.abs(p.dot(q))));
function wristSolve(q, W) {
    const THREE = globalThis.THREE;
    const e = new THREE.Euler(), qb = W.Bi.clone().multiply(q).multiply(W.B);
    const M = W.memo || null, L = ARM.wristLimit;
    if (M && Math.abs(qb.dot(M.out)) > 1 - 1e-12) {
        W.a = M.a; W.b = M.b; W.c = M.c; W.asked = M.asked;
        q.copy(M.out).premultiply(W.B).multiply(W.Bi);
        return M;
    }
    e.setFromQuaternion(qb, 'XYZ');
    const lim = (x, r) => Math.min(r[1] * D, Math.max(r[0] * D, x));

    const a0 = e.x, b0 = e.y, c0 = e.z;

    const sA = W.sgnA ?? 1, sD = W.sgnD ?? 1;
    const a = lim(a0, ARM.wristRoll), b = lim(b0, ARM.wristFlex), dl = wristDevRange(sA * b / D);
    const c = lim(c0, sD > 0 ? dl : [-dl[1], -dl[0]]);
    let s = { a, b, c, asked: [a0, b0, c0] };
    const qo = new THREE.Quaternion().setFromEuler(e.set(a, b, c, 'XYZ'));
    if (M && L && qAngle(qb, M.in) <= L.jump * D) {
        const allow = qAngle(qb, M.in) + L.turn * D;
        if (qAngle(qo, M.out) > allow) {

            const at = (u) => {
                const bu = M.b + u * (b - M.b), du = wristDevRange(sA * bu / D);
                return [M.a + u * (a - M.a), bu, lim(M.c + u * (c - M.c), sD > 0 ? du : [-du[1], -du[0]])];
            };
            let lo = 0, hi = 1;
            for (let i = 0; i < 30; i++) {
                const m = (lo + hi) / 2, v = at(m);
                if (qAngle(qo.setFromEuler(e.set(v[0], v[1], v[2], 'XYZ')), M.out) <= allow) lo = m; else hi = m;
            }
            const v = at(lo);
            s = { a: v[0], b: v[1], c: v[2], asked: [a0, b0, c0], limited: true };
            qo.setFromEuler(e.set(v[0], v[1], v[2], 'XYZ'));
        }
    }
    W.a = s.a; W.b = s.b; W.c = s.c; W.asked = s.asked;
    W.memo = { in: qb.clone(), out: qo.clone(), a: s.a, b: s.b, c: s.c, asked: s.asked };
    q.copy(qo).premultiply(W.B).multiply(W.Bi);
    return s;
}

export const ARM_POSE_BONES = ['Shoulder', 'UpperArm', 'LowerArm', 'Hand'].flatMap((b) => ['left' + b, 'right' + b]);
const _armPose = new WeakMap();
export function keepArmPose(vrm) {
    let k = _armPose.get(vrm);
    if (!k) {
        const nodes = ARM_POSE_BONES.map((n) => vrm.humanoid.getNormalizedBoneNode(n)).filter(Boolean);
        _armPose.set(vrm, (k = { nodes, qs: nodes.map((o) => o.quaternion.clone()) }));
    }
    k.nodes.forEach((o, i) => k.qs[i].copy(o.quaternion));
}
export function restoreArmPose(vrm) {
    const k = _armPose.get(vrm);
    if (k) k.nodes.forEach((o, i) => o.quaternion.copy(k.qs[i]));
}

export function resetArmDOF(vrm, side) {
    const st = _arms.get(vrm);
    if (!st) return;
    for (const s of side ? [side] : ['left', 'right']) if (st[s]?.wrist) delete st[s].wrist.memo;
}

export function initGraftDOF(vrm, c3) {
    if (_arms.has(vrm)) return _arms.get(vrm);
    const names = Object.assign({}, c3?.sides?.L?.names, c3?.sides?.R?.names);
    const hinges = c3?.hinges_left_frame || null;
    vrm.scene.updateMatrixWorld(true);
    const st = { names };
    for (const side of ['left', 'right']) st[side] = { wrist: initWrist(vrm, side, names, hinges) };
    if (hinges) st.hand = initHandDOF(vrm, hinges, names);
    const WL = st.left && st.left.wrist, WR = st.right && st.right.wrist;
    if (WL) { WL.sgnA = 1; WL.sgnD = 1; }
    if (WR) {
        WR.sgnA = WL && vdot(WL.EA, WR.EA) < 0 ? -1 : 1;
        WR.sgnD = WL && vdot(WL.ED, WR.ED) < 0 ? -1 : 1;
    }
    const w = (W) => W && { graft: W.graft, removed: W.removed, EL: W.EL.map((x) => +x.toFixed(5)), EA: W.EA.map((x) => +x.toFixed(5)),
        squareDeg: +W.squareDeg.toFixed(4), restDeg: W.restDeg == null ? null : +W.restDeg.toFixed(4),
        drumOff: W.drumOff == null ? null : +W.drumOff.toFixed(4), sgnA: W.sgnA, sgnD: W.sgnD };
    st.summary = { left: w(WL), right: w(WR), hand: !!(st.hand && st.hand.ok),
        rotorConstraintsRemoved: st.hand ? ['left', 'right'].map((s) => st.hand.side[s].removed) : null };
    _arms.set(vrm, st);
    st.summary.contact = initGraftContact(vrm, st);
    return st;
}

export function applyGraftWrist(vrm, stats) {
    const THREE = globalThis.THREE;
    const st = _arms.get(vrm);
    if (!st) return;
    const H = vrm.humanoid;
    const q = new THREE.Quaternion(), r = new THREE.Quaternion(), qs = new THREE.Quaternion();
    const v = new THREE.Vector3(), ax = (a) => v.set(a[0], a[1], a[2]);

    const mirror = (src, m, out) => (m > 0 ? out.copy(src) : out.set(src.x, -src.y, -src.z, src.w));
    const note = (k, before, after) => {
        if (stats) stats[k] = Math.max(stats[k] || 0, 2 * Math.acos(Math.min(1, Math.abs(before.dot(after)))) / D);
    };
    for (const side of ['left', 'right']) {
        const m = side === 'left' ? 1 : -1, W = st[side] && st[side].wrist;
        const hand = H.getNormalizedBoneNode(side + 'Hand');
        if (!hand || !W) continue;
        mirror(hand.quaternion, m, q);
        const hb = q.clone();

        wristSolve(q, W);
        mirror(q, m, hand.quaternion);
        note(side + 'Hand', hb, q);

        mirror(r.setFromAxisAngle(ax(W.EL), W.a), m, qs);
        W.roll.quaternion.copy(W.PrI).multiply(qs).multiply(W.Pr).multiply(W.Lr);
        mirror(r.setFromAxisAngle(ax(W.EA), W.b), m, qs);
        W.flex.quaternion.copy(W.PdI).multiply(qs).multiply(W.Pd).multiply(W.Ld);
    }
}

export const ROTOR = { turn: 10 };
const _rotor = new WeakMap();
function thumbAsks(vrm) {
    const THREE = globalThis.THREE;
    const out = {};
    for (const [side, m] of [['left', 1], ['right', -1]]) {
        const n = vrm.humanoid.getNormalizedBoneNode(side + 'ThumbMetacarpal');
        if (!n) continue;
        const q = n.quaternion;
        out[side] = m > 0 ? q.clone() : new THREE.Quaternion(q.x, -q.y, -q.z, q.w);
    }
    return out;
}
function rotorContinuity(vrm, asks, stats) {
    const THREE = globalThis.THREE;
    const st = _hands.get(vrm);
    if (!st || !st.ok) return;
    const H = vrm.humanoid, T = st.hinges;
    let mem = _rotor.get(vrm);
    if (!mem) _rotor.set(vrm, (mem = {}));
    const Yr = vunit(T.leftThumbRotor.axis);
    const P0 = vunit(vcross(vcross(Yr, T.leftThumbMetacarpal.axis), Yr));
    const range = (j) => [(j.deg[0] - j.flex_at_rest) * D, (j.deg[1] - j.flex_at_rest) * D];
    const bR = range(T.leftThumbMetacarpal);

    const bMax = (a) => {
        const o = a / D + T.leftThumbRotor.flex_at_rest;
        const lim = o <= 40 ? 87 : o <= 50 ? 87 - 0.1 * (o - 40) : 86 - 0.7 * (o - 50);
        return Math.min(bR[1], (lim - T.leftThumbMetacarpal.flex_at_rest) * D);
    };
    const v = new THREE.Vector3(), ax = (a) => v.set(a[0], a[1], a[2]);
    const mirror = (src, m, out) => (m > 0 ? out.copy(src) : out.set(src.x, -src.y, -src.z, src.w));
    const q = new THREE.Quaternion(), qr = new THREE.Quaternion(), r = new THREE.Quaternion();
    for (const side of ['left', 'right']) {
        const m = side === 'left' ? 1 : -1, s = st.side[side];
        const mc = H.getNormalizedBoneNode(side + 'ThumbMetacarpal'), qa = asks[side];
        if (!mc || !qa) continue;
        const M = mem[side];
        if (!M) { mem[side] = { a: s.alpha, b: s.beta, ask: qa.clone() }; continue; }
        const dv = new THREE.Vector3(s.m0[0], s.m0[1], s.m0[2]).applyQuaternion(qa), d = [dv.x, dv.y, dv.z];
        const dirOf = (a, b) => vrot(vrot(s.m0, P0, b), Yr, a), miss = (a, b) => 1 - vdot(dirOf(a, b), d);
        const bestB = (a) => {
            let best = { b: bR[0], e: miss(a, bR[0]) };
            const hi = bMax(a);
            for (let b = bR[0]; b <= hi + 1e-9; b += D) { const e = miss(a, b); if (e < best.e) best = { b, e }; }
            for (let step = 0.5 * D; step > 0.01 * D; step /= 2) {
                for (const b of [best.b - step, best.b + step]) {
                    if (b < bR[0] || b > hi) continue;
                    const e = miss(a, b);
                    if (e < best.e) best = { b, e };
                }
            }
            return best.b;
        };
        const askTurn = 2 * Math.acos(Math.min(1, Math.abs(qa.dot(M.ask))));

        let a = s.alpha, b = s.beta, limited = false;
        const allow = askTurn + ROTOR.turn * D;
        if (Math.abs(a - M.a) > allow + 1e-9) { a = M.a + Math.sign(a - M.a) * allow; b = bestB(a); limited = true; }
        if (limited) {
            const before = new THREE.Quaternion();
            mirror(mc.quaternion, m, before);
            qr.setFromAxisAngle(ax(Yr), a);
            q.copy(qr).multiply(r.setFromAxisAngle(ax(P0), b));
            mirror(q, m, mc.quaternion);
            if (s.helper) {
                mirror(qr, m, r);
                s.helper.quaternion.copy(s.Pinv).multiply(r).multiply(s.P).multiply(s.Lrest);
            }
            if (stats) {
                stats[side + 'RotorLimited'] = (stats[side + 'RotorLimited'] || 0) + 1;
                stats[side + 'RotorMoved'] = Math.max(stats[side + 'RotorMoved'] || 0, 2 * Math.acos(Math.min(1, Math.abs(before.dot(q)))) / D);
            }
        }
        mem[side] = { a, b, ask: qa.clone(), limited };
    }
}

export const TIP_LIMIT = {
    step: 5, margin: 2.5, from: { Index: 60, Middle: 60, Ring: 60, Little: 55 },
    rows: {
        Index: [[95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 94.8], [95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 82.8], [95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 89.9, 71.2], [95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 75.1, 59.8], [95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 78.3, 62.1, 48.2], [95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 80.4, 63.5, 48.6, 34.4], [95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 81.3, 63.9, 47.8, 34.2, 21.5], [95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 80.4, 61.2, 46.9, 33.7, 21.2, 9.6]],
        Middle: [[95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 94.8], [95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 78.9], [95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 84.5, 68.1], [95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 90.5, 71.5, 57.2], [95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 94.8, 74.3, 59.3, 45.7], [95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 76.1, 60.6, 46.9, 33.7], [95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 76.7, 61, 47.7, 34.8, 22.3], [95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 76.1, 61.2, 48.1, 34.2, 21.8, 9.7]],
        Ring: [[95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 94.8], [95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 78.9], [95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 84.5, 68.1], [95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 90.5, 71.5, 57.2], [95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 94.8, 74.3, 59.3, 45.7], [95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 76.1, 60.6, 46.9, 33.7], [95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 76.7, 61, 47.3, 34, 23], [95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 76.1, 60.6, 46.9, 36.7, 24.5, 11.3]],
        Little: [[95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 91.8], [95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 80.3], [95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 86.2, 69.6], [95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 92.6, 73.7, 59.5], [95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 77.3, 62.5, 48.7], [95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 80.2, 64.7, 50.7, 37], [95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 82.1, 66, 52, 38.1, 25.3], [95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 82.8, 66.4, 52.3, 38.6, 25.7, 14.1], [95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 82.1, 66, 52, 38.1, 26.1, 14.4, 1.9]],
    },
};

function tipLimit(f, p, i) {
    const T = TIP_LIMIT, R = T.rows[f], s = T.step, p0 = T.from[f];
    if (!R || p <= p0 - s) return Infinity;
    const col = (row) => {
        const c = Math.max(0, i / s), c0 = Math.min(row.length - 2, Math.floor(c)), t = c - c0;
        return row[c0] + t * (row[c0 + 1] - row[c0]);
    };
    const r = (p - p0) / s;
    let v;
    if (r < 0) v = 95 + (1 + r) * (col(R[0]) - 95);
    else {
        const r0 = Math.min(R.length - 2, Math.floor(r)), t = r - r0;
        v = col(R[r0]) + t * (col(R[r0 + 1]) - col(R[r0]));
    }
    return v >= 95 - 1e-9 ? Infinity : v - T.margin;
}
function applyFingerTips(vrm, stats) {
    const THREE = globalThis.THREE;
    const st = _hands.get(vrm);
    if (!st) return;
    const H = vrm.humanoid, T = st.hinges;
    const q = new THREE.Quaternion(), tw = new THREE.Quaternion(), v = new THREE.Vector3(), ax = (a) => v.set(a[0], a[1], a[2]);
    const mirror = (src, m, out) => (m > 0 ? out.copy(src) : out.set(src.x, -src.y, -src.z, src.w));
    const angleAbout = (qq, a) => {
        twistAbout(qq, a, tw);
        return wrapPi(2 * Math.atan2(tw.x * a[0] + tw.y * a[1] + tw.z * a[2], tw.w));
    };
    for (const [side, m] of [['left', 1], ['right', -1]]) {
        for (const f of ['Index', 'Middle', 'Ring', 'Little']) {
            const segs = ['Proximal', 'Intermediate', 'Distal'];
            const js = segs.map((sg) => T['left' + f + sg]), nodes = segs.map((sg) => H.getNormalizedBoneNode(side + f + sg));
            if (js.some((j) => !j) || nodes.some((n) => !n)) continue;

            const hw = nodes.map((n, k) => { mirror(n.quaternion, m, q); return angleAbout(q, js[k].axis) / D + js[k].flex_at_rest; });
            if (hw[2] <= tipLimit(f, hw[0], hw[1])) continue;
            const lo = js.map((j) => j.deg[0]);
            const at = (t) => hw.map((x, k) => Math.max(lo[k], x - t));
            let a = 0, b = Math.max(...hw);
            for (let it = 0; it < 32; it++) {
                const mid = 0.5 * (a + b), w = at(mid);
                if (w[2] <= tipLimit(f, w[0], w[1])) b = mid; else a = mid;
            }
            const w = at(b);
            nodes.forEach((n, k) => { q.setFromAxisAngle(ax(js[k].axis), (w[k] - js[k].flex_at_rest) * D); mirror(q, m, n.quaternion); });
            if (stats) {
                stats[side + f + 'Tip'] = Math.max(stats[side + f + 'Tip'] || 0, b);
                stats.tipFrames = (stats.tipFrames || 0) + 1;
            }
        }
    }
}

function contactDue(vrm) {
    const rec = _contact.get(vrm);
    if (!rec || !Object.keys(rec.sides).length) return;
    if (rec.due && !rec.told) {
        rec.told = true;
        console.warn('[robot_hand_dof] applyGraftContact(vrm, stats) did not run after the last frame\'s applyGraftDOF: the thumb is not '
            + 'kept off the fingers, nor the hand off the creature\'s skin. Call it LAST in each frame, once the pose is final '
            + '(after vrm.update, the foot lock and the twist joints).');
    }
    rec.due = true;
}

export function applyGraftDOF(vrm, stats, dt) {
    contactDue(vrm);
    applyGraftWrist(vrm, stats);
    const asks = thumbAsks(vrm);
    applyHandDOF(vrm, stats);
    rotorContinuity(vrm, asks, stats);
    applyFingerTips(vrm, stats);
}

export function resetGraftDOF(vrm, side) {
    resetArmDOF(vrm, side);
    const mem = _rotor.get(vrm);
    if (mem) for (const s of side ? [side] : ['left', 'right']) delete mem[s];
    const cm = _contact.get(vrm);
    if (cm) {
        for (const s of side ? [side] : ['left', 'right']) {
            if (!cm.sides[s]) continue;
            cm.sides[s].off = null;
            cm.sides[s].fresh = true;
            if (cm.sides[s].clear) cm.sides[s].clear.off = null;
        }
    }
}

export function graftDebug(vrm) {
    const st = _arms.get(vrm);
    if (!st) return null;
    const one = (W) => W && { a: +(W.a / D).toFixed(3), b: +(W.b / D).toFixed(3), c: +(W.c / D).toFixed(3),
        asked: W.asked.map((x) => +(x / D).toFixed(3)), limited: !!(W.memo && W.memo.limited) };
    return { L: one(st.left && st.left.wrist), R: one(st.right && st.right.wrist) };
}

export function graftTwists(twists, vrm, c3) {
    if (!twists || !c3 || !vrm) return twists;
    const hands = new Set();
    for (const [s, side] of [['L', 'left'], ['R', 'right']]) {
        const n = c3.sides && c3.sides[s] && vrm.humanoid.getRawBoneNode(side + 'Hand');
        if (n) hands.add(n.name);
    }
    const out = {};
    for (const [k, d] of Object.entries(twists)) if (!hands.has(d.source)) out[k] = d;
    return out;
}

export const CONTACT = { margin: 0.002, cap: 25, attack: 10, release: 4, coherence: 1, bodies: ['skin_BODY'], cell: 0.025,
    around: 0.08, wristSkip: 0.06, neckSkip: 0.12 };
const _contact = new WeakMap();

function nearestOnTri(px, py, pz, ax, ay, az, bx, by, bz, cx, cy, cz, out) {
    const abx = bx - ax, aby = by - ay, abz = bz - az, acx = cx - ax, acy = cy - ay, acz = cz - az;
    const apx = px - ax, apy = py - ay, apz = pz - az;
    const d1 = abx * apx + aby * apy + abz * apz, d2 = acx * apx + acy * apy + acz * apz;
    if (d1 <= 0 && d2 <= 0) { out[0] = ax; out[1] = ay; out[2] = az; return 4; }
    const bpx = px - bx, bpy = py - by, bpz = pz - bz;
    const d3 = abx * bpx + aby * bpy + abz * bpz, d4 = acx * bpx + acy * bpy + acz * bpz;
    if (d3 >= 0 && d4 <= d3) { out[0] = bx; out[1] = by; out[2] = bz; return 5; }
    const vc = d1 * d4 - d3 * d2;
    if (vc <= 0 && d1 >= 0 && d3 <= 0) { const t = d1 / (d1 - d3); out[0] = ax + t * abx; out[1] = ay + t * aby; out[2] = az + t * abz; return 1; }
    const cpx = px - cx, cpy = py - cy, cpz = pz - cz;
    const d5 = abx * cpx + aby * cpy + abz * cpz, d6 = acx * cpx + acy * cpy + acz * cpz;
    if (d6 >= 0 && d5 <= d6) { out[0] = cx; out[1] = cy; out[2] = cz; return 6; }
    const vb = d5 * d2 - d1 * d6;
    if (vb <= 0 && d2 >= 0 && d6 <= 0) { const t = d2 / (d2 - d6); out[0] = ax + t * acx; out[1] = ay + t * acy; out[2] = az + t * acz; return 3; }
    const va = d3 * d6 - d5 * d4;
    if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) {
        const t = (d4 - d3) / ((d4 - d3) + (d5 - d6));
        out[0] = bx + t * (cx - bx); out[1] = by + t * (cy - by); out[2] = bz + t * (cz - bz); return 2;
    }
    const dn = 1 / (va + vb + vc), v = vb * dn, w = vc * dn;
    out[0] = ax + abx * v + acx * w; out[1] = ay + aby * v + acy * w; out[2] = az + abz * v + acz * w; return 0;
}

function initGraftContact(vrm, st) {
    const THREE = globalThis.THREE;
    const H = vrm.humanoid, rec = { bodies: [], sides: {}, last: {} };
    vrm.scene.updateMatrixWorld(true);
    const meshes = [];
    const asked = (n) => CONTACT.bodies.some((b) => (b.endsWith('*') ? n.startsWith(b.slice(0, -1)) : n === b));
    vrm.scene.traverse((o) => {
        if (o.isSkinnedMesh && (asked(o.name) || (o.parent && asked(o.parent.name)))) meshes.push(o);
    });
    const v = new THREE.Vector3();
    for (const mesh of meshes) {
        const g = mesh.geometry, P = g.attributes.position, SI = g.attributes.skinIndex, SW = g.attributes.skinWeight;
        if (!P || !SI || !SW || !g.index) continue;
        const key = new Map(), weld = new Int32Array(P.count), rep = [];
        for (let i = 0; i < P.count; i++) {
            const k = Math.round(P.getX(i) * 1e6) + ',' + Math.round(P.getY(i) * 1e6) + ',' + Math.round(P.getZ(i) * 1e6);
            let w = key.get(k);
            if (w === undefined) { w = rep.length; key.set(k, w); rep.push(i); }
            weld[i] = w;
        }
        const nv = rep.length, src = g.index.array, tri = [];
        for (let t = 0; t < src.length; t += 3) {
            const a = weld[src[t]], b = weld[src[t + 1]], c = weld[src[t + 2]];
            if (a !== b && b !== c && c !== a) tri.push(a, b, c);
        }
        const T = Int32Array.from(tri), nt = T.length / 3;
        const edges = new Map(), nb = new Int32Array(3 * nt).fill(-1);
        for (let t = 0; t < nt; t++) {
            for (let k = 0; k < 3; k++) {
                const a = T[3 * t + k], b = T[3 * t + (k + 1) % 3], id = Math.min(a, b) * nv + Math.max(a, b);
                const o = edges.get(id);
                if (o === undefined) edges.set(id, 3 * t + k);
                else { nb[3 * t + k] = Math.floor(o / 3); nb[o] = t; }
            }
        }

        const border = new Uint8Array(nv);
        for (let t = 0; t < nt; t++) {
            for (let k = 0; k < 3; k++) if (nb[3 * t + k] < 0) { border[T[3 * t + k]] = 1; border[T[3 * t + (k + 1) % 3]] = 1; }
        }
        const VB = new Int32Array(4 * nv), VW = new Float32Array(4 * nv), VP = new Float32Array(3 * nv), dom = new Int32Array(nv);
        for (let w = 0; w < nv; w++) {
            const i = rep[w];
            v.fromBufferAttribute(P, i).applyMatrix4(mesh.bindMatrix);
            VP[3 * w] = v.x; VP[3 * w + 1] = v.y; VP[3 * w + 2] = v.z;
            let best = -1;
            for (let k = 0; k < 4; k++) {
                VB[4 * w + k] = SI.getComponent(i, k); VW[4 * w + k] = SW.getComponent(i, k);
                if (VW[4 * w + k] > best) { best = VW[4 * w + k]; dom[w] = VB[4 * w + k]; }
            }
        }
        const bones = mesh.skeleton.bones, invs = mesh.skeleton.boneInverses, reach = new Float32Array(bones.length);
        const bpos = invs.map((M) => new THREE.Vector3().setFromMatrixPosition(M.clone().invert()));
        const byBone = bones.map(() => []);
        for (let w = 0; w < nv; w++) {
            const b = dom[w], d = Math.hypot(VP[3 * w] - bpos[b].x, VP[3 * w + 1] - bpos[b].y, VP[3 * w + 2] - bpos[b].z);
            if (d > reach[b]) reach[b] = d;
            byBone[b].push(w);
        }
        rec.bodies.push({ mesh, nv, nt, T, nb, border, VB, VW, VP, reach, byBone: byBone.map((a) => Int32Array.from(a)),
            X: new Float32Array(3 * nv), VN: new Float32Array(3 * nv), FN: new Float32Array(3 * nt),
            stamp: new Int32Array(nv), tstamp: new Int32Array(nt), SM: new Float32Array(16 * bones.length), frame: 0 });
    }
    rec.wrists = ['left', 'right'].map((s) => H.getRawBoneNode(s + 'Hand')).filter(Boolean);
    rec.neck = vrm.scene.getObjectByName('neck_02') || H.getRawBoneNode('neck') || null;
    for (const [s, side] of [['L', 'left'], ['R', 'right']]) {
        const W = st[side] && st[side].wrist, hand = H.getRawBoneNode(side + 'Hand'), fore = H.getRawBoneNode(side + 'LowerArm');
        const obj = vrm.scene.getObjectByName('c3_hand_' + s);
        if (!W || !hand || !obj) continue;
        const hm = [];
        obj.traverse((o) => { if (o.isSkinnedMesh) hm.push(o); });
        const kindOf = (b) => {
            if (b === W.roll) return 'roll';
            if (b === W.flex) return 'flex';
            for (let o = b; o; o = o.parent) if (o === hand) return 'hand';
            return 'fixed';
        };
        const groups = new Map();
        for (const mesh of hm) {
            const g = mesh.geometry, P = g.attributes.position, SI = g.attributes.skinIndex, SW = g.attributes.skinWeight;
            const bones = mesh.skeleton.bones, invs = mesh.skeleton.boneInverses, own = new Array(P.count), at = new Int32Array(P.count);
            for (let i = 0; i < P.count; i++) {
                let bi = 0, bw = -1;
                for (let k = 0; k < 4; k++) { const w = SW.getComponent(i, k); if (w > bw) { bw = w; bi = SI.getComponent(i, k); } }
                const bone = bones[bi];
                if (bone === fore) continue;
                let gr = groups.get(bone);
                if (!gr) { gr = { bone, inv: invs[bi], mesh, kind: kindOf(bone), p: [], t: [] }; groups.set(bone, gr); }
                v.fromBufferAttribute(P, i).applyMatrix4(mesh.bindMatrix);
                at[i] = gr.p.length / 3;
                own[i] = gr;
                gr.p.push(v.x, v.y, v.z);
            }

            if (g.index) {
                const ix = g.index.array;
                for (let t = 0; t < ix.length; t += 3) {
                    const gr = own[ix[t]];
                    if (gr && own[ix[t + 1]] === gr && own[ix[t + 2]] === gr) gr.t.push(at[ix[t]], at[ix[t + 1]], at[ix[t + 2]]);
                }
            }
        }
        const G = [...groups.values()].filter((gr) => gr.kind !== 'fixed').map((gr) => {
            const p = Float32Array.from(gr.p), n = p.length / 3;
            let cx = 0, cy = 0, cz = 0, r = 0;
            for (let i = 0; i < n; i++) { cx += p[3 * i]; cy += p[3 * i + 1]; cz += p[3 * i + 2]; }
            cx /= n; cy /= n; cz /= n;
            for (let i = 0; i < n; i++) r = Math.max(r, Math.hypot(p[3 * i] - cx, p[3 * i + 1] - cy, p[3 * i + 2] - cz));
            return { bone: gr.bone, name: gr.bone.name, inv: gr.inv, mesh: gr.mesh, kind: gr.kind, p, n, t: Int32Array.from(gr.t),
                     c: new THREE.Vector3(cx, cy, cz), r, M: new THREE.Matrix4(), Mc: new THREE.Matrix4() };
        });

        const bn = (b) => H.getRawBoneNode(side + b);
        const pick = (b) => G.find((g) => g.bone === bn(b)) || null;
        const thumb = ['ThumbMetacarpal', 'ThumbProximal', 'ThumbDistal'].map(pick);
        const fingers = ['Index', 'Middle', 'Ring', 'Little'].flatMap((f) => ['Proximal', 'Intermediate', 'Distal'].map((s2) => pick(f + s2)));
        let clear = null;
        if (thumb.every(Boolean) && fingers.every(Boolean)) {
            for (const g of thumb.concat(fingers)) g.shape = linkShape(g.p, g.t);
            clear = { thumb, fingers, mc: bn('ThumbMetacarpal'), off: null };
        }
        rec.sides[side] = { W, hand, G, off: null, fresh: true, clear };
    }
    _contact.set(vrm, rec);
    return { bodies: rec.bodies.map((b) => ({ name: b.mesh.name, verts: b.nv, tris: b.nt })),
        hands: Object.fromEntries(Object.entries(rec.sides).map(([k, S]) => [k, { groups: S.G.length, points: S.G.reduce((a, g) => a + g.n, 0) }])) };
}

function skinNear(rec, hc, RR) {
    const THREE = globalThis.THREE;
    const cell = CONTACT.cell, ic = 1 / cell, hash = new Map(), tb = [], tt = [];
    const bm = new THREE.Matrix4(), MB = new THREE.Matrix4(), v = new THREE.Vector3();
    const box = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity];
    let maxEdge = 0;
    rec.bodies.forEach((B, bi) => {
        const f = ++B.frame, bones = B.mesh.skeleton.bones, invs = B.mesh.skeleton.boneInverses, SM = B.SM;
        MB.multiplyMatrices(B.mesh.matrixWorld, B.mesh.bindMatrixInverse);
        for (let b = 0; b < bones.length; b++) { bm.multiplyMatrices(MB, bones[b].matrixWorld).multiply(invs[b]); SM.set(bm.elements, 16 * b); }
        const X = B.X, VP = B.VP, VB = B.VB, VW = B.VW, VN = B.VN, far2 = (RR + 0.06) ** 2;
        for (let b = 0; b < bones.length; b++) {
            const list = B.byBone[b];
            if (!list.length) continue;
            bones[b].getWorldPosition(v);
            if (v.distanceTo(hc) > B.reach[b] + RR + 0.05) continue;
            const o = 16 * b;
            for (let k = 0; k < list.length; k++) {
                const w = list[k], px = VP[3 * w], py = VP[3 * w + 1], pz = VP[3 * w + 2];

                const rx = SM[o] * px + SM[o + 4] * py + SM[o + 8] * pz + SM[o + 12] - hc.x;
                const ry = SM[o + 1] * px + SM[o + 5] * py + SM[o + 9] * pz + SM[o + 13] - hc.y;
                const rz = SM[o + 2] * px + SM[o + 6] * py + SM[o + 10] * pz + SM[o + 14] - hc.z;
                if (rx * rx + ry * ry + rz * rz > far2) continue;
                let x = 0, y = 0, z = 0;
                for (let j = 0; j < 4; j++) {
                    const wt = VW[4 * w + j];
                    if (wt === 0) continue;
                    const s = 16 * VB[4 * w + j];
                    x += wt * (SM[s] * px + SM[s + 4] * py + SM[s + 8] * pz + SM[s + 12]);
                    y += wt * (SM[s + 1] * px + SM[s + 5] * py + SM[s + 9] * pz + SM[s + 13]);
                    z += wt * (SM[s + 2] * px + SM[s + 6] * py + SM[s + 10] * pz + SM[s + 14]);
                }
                X[3 * w] = x; X[3 * w + 1] = y; X[3 * w + 2] = z;
                VN[3 * w] = 0; VN[3 * w + 1] = 0; VN[3 * w + 2] = 0;
                B.stamp[w] = f;
            }
        }
        const T = B.T, FN = B.FN;
        const ang = (a, b, c) => {
            const ux = X[3 * b] - X[3 * a], uy = X[3 * b + 1] - X[3 * a + 1], uz = X[3 * b + 2] - X[3 * a + 2];
            const wx = X[3 * c] - X[3 * a], wy = X[3 * c + 1] - X[3 * a + 1], wz = X[3 * c + 2] - X[3 * a + 2];
            const d = (ux * wx + uy * wy + uz * wz) / (Math.hypot(ux, uy, uz) * Math.hypot(wx, wy, wz) || 1);
            return Math.acos(Math.max(-1, Math.min(1, d)));
        };
        for (let t = 0; t < B.nt; t++) {
            const a = T[3 * t], b = T[3 * t + 1], c = T[3 * t + 2];
            if (B.stamp[a] !== f || B.stamp[b] !== f || B.stamp[c] !== f) continue;
            B.tstamp[t] = f;
            const ux = X[3 * b] - X[3 * a], uy = X[3 * b + 1] - X[3 * a + 1], uz = X[3 * b + 2] - X[3 * a + 2];
            const wx = X[3 * c] - X[3 * a], wy = X[3 * c + 1] - X[3 * a + 1], wz = X[3 * c + 2] - X[3 * a + 2];
            let nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx;
            const nn = Math.hypot(nx, ny, nz) || 1;
            nx /= nn; ny /= nn; nz /= nn;
            FN[3 * t] = nx; FN[3 * t + 1] = ny; FN[3 * t + 2] = nz;
            for (const [p, q2, r2] of [[a, b, c], [b, c, a], [c, a, b]]) {
                const g = ang(p, q2, r2);
                B.VN[3 * p] += g * nx; B.VN[3 * p + 1] += g * ny; B.VN[3 * p + 2] += g * nz;
            }
            const x0 = Math.min(X[3 * a], X[3 * b], X[3 * c]), x1 = Math.max(X[3 * a], X[3 * b], X[3 * c]);
            const y0 = Math.min(X[3 * a + 1], X[3 * b + 1], X[3 * c + 1]), y1 = Math.max(X[3 * a + 1], X[3 * b + 1], X[3 * c + 1]);
            const z0 = Math.min(X[3 * a + 2], X[3 * b + 2], X[3 * c + 2]), z1 = Math.max(X[3 * a + 2], X[3 * b + 2], X[3 * c + 2]);
            const dx = Math.max(x0 - hc.x, 0, hc.x - x1), dy = Math.max(y0 - hc.y, 0, hc.y - y1), dz = Math.max(z0 - hc.z, 0, hc.z - z1);
            if (dx * dx + dy * dy + dz * dz > RR * RR) continue;
            const id = tb.length;
            tb.push(bi); tt.push(t);
            maxEdge = Math.max(maxEdge, x1 - x0, y1 - y0, z1 - z0);
            box[0] = Math.min(box[0], x0); box[1] = Math.min(box[1], y0); box[2] = Math.min(box[2], z0);
            box[3] = Math.max(box[3], x1); box[4] = Math.max(box[4], y1); box[5] = Math.max(box[5], z1);
            for (let ix = Math.floor(x0 * ic); ix <= Math.floor(x1 * ic); ix++) {
                for (let iy = Math.floor(y0 * ic); iy <= Math.floor(y1 * ic); iy++) {
                    for (let iz = Math.floor(z0 * ic); iz <= Math.floor(z1 * ic); iz++) {
                        const k = ((ix + 4096) * 8192 + (iy + 4096)) * 8192 + (iz + 4096);
                        const l = hash.get(k);
                        if (l) l.push(id); else hash.set(k, [id]);
                    }
                }
            }
        }
        for (let w = 0; w < B.nv; w++) {
            if (B.stamp[w] !== f) continue;
            const n = Math.hypot(B.VN[3 * w], B.VN[3 * w + 1], B.VN[3 * w + 2]) || 1;
            B.VN[3 * w] /= n; B.VN[3 * w + 1] /= n; B.VN[3 * w + 2] /= n;
        }
    });

    const near = new Set();
    for (const k of hash.keys()) {
        const iz = (k % 8192) - 4096, iy = (Math.floor(k / 8192) % 8192) - 4096, ix = Math.floor(k / (8192 * 8192)) - 4096;
        for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) for (let dz = -1; dz <= 1; dz++) {
            near.add(((ix + dx + 4096) * 8192 + (iy + dy + 4096)) * 8192 + (iz + dz + 4096));
        }
    }
    const nB = rec.bodies.length;
    return { rec, hash, near, tb: Int32Array.from(tb), tt: Int32Array.from(tt), seen: new Int32Array(tb.length), q: 0, box, maxEdge,
             cp: [0, 0, 0], best: new Float64Array(nB), bt: new Int32Array(nB), bf: new Int8Array(nB), bc: new Float64Array(3 * nB) };
}

function skinDistance(L, x, y, z, out) {
    const ic = 1 / CONTACT.cell, ix = Math.floor(x * ic), iy = Math.floor(y * ic), iz = Math.floor(z * ic);
    if (!L.near.has(((ix + 4096) * 8192 + (iy + 4096)) * 8192 + (iz + 4096))) return null;
    const bodies = L.rec.bodies, nB = bodies.length, best = L.best, bt = L.bt, bf = L.bf, bc = L.bc;
    for (let b = 0; b < nB; b++) { best[b] = Infinity; bt[b] = -1; }
    const q = ++L.q, cp = L.cp;
    for (let dx = -1; dx <= 1; dx++) {
        for (let dy = -1; dy <= 1; dy++) {
            for (let dz = -1; dz <= 1; dz++) {
                const l = L.hash.get(((ix + dx + 4096) * 8192 + (iy + dy + 4096)) * 8192 + (iz + dz + 4096));
                if (!l) continue;
                for (let k = 0; k < l.length; k++) {
                    const id = l[k];
                    if (L.seen[id] === q) continue;
                    L.seen[id] = q;
                    const bi = L.tb[id], B = bodies[bi], t = L.tt[id], T = B.T, X = B.X;
                    const a = 3 * T[3 * t], b = 3 * T[3 * t + 1], c = 3 * T[3 * t + 2];
                    const fe = nearestOnTri(x, y, z, X[a], X[a + 1], X[a + 2], X[b], X[b + 1], X[b + 2], X[c], X[c + 1], X[c + 2], cp);
                    const d2 = (x - cp[0]) ** 2 + (y - cp[1]) ** 2 + (z - cp[2]) ** 2;
                    if (d2 < best[bi]) { best[bi] = d2; bt[bi] = t; bf[bi] = fe; bc[3 * bi] = cp[0]; bc[3 * bi + 1] = cp[1]; bc[3 * bi + 2] = cp[2]; }
                }
            }
        }
    }
    let got = false;
    for (let bi = 0; bi < nB; bi++) {
        const t = bt[bi];
        if (t < 0) continue;
        const B = bodies[bi], FN = B.FN, feat = bf[bi];
        let nx, ny, nz;
        if (feat === 0) { nx = FN[3 * t]; ny = FN[3 * t + 1]; nz = FN[3 * t + 2]; }
        else if (feat <= 3) {
            const o = B.nb[3 * t + feat - 1];
            if (o < 0) continue;
            const oo = B.tstamp[o] === B.frame ? o : t;
            nx = FN[3 * t] + FN[3 * oo]; ny = FN[3 * t + 1] + FN[3 * oo + 1]; nz = FN[3 * t + 2] + FN[3 * oo + 2];
        } else {
            const w = B.T[3 * t + feat - 4];
            if (B.border[w]) continue;
            nx = B.VN[3 * w]; ny = B.VN[3 * w + 1]; nz = B.VN[3 * w + 2];
        }
        const d = Math.sqrt(best[bi]), s = (x - bc[3 * bi]) * nx + (y - bc[3 * bi + 1]) * ny + (z - bc[3 * bi + 2]) * nz;
        const sd = s >= 0 ? d : -d;
        if (got && sd >= out.d) continue;
        const nn = Math.hypot(nx, ny, nz) || 1;
        out.d = sd; out.nx = nx / nn; out.ny = ny / nn; out.nz = nz / nn; out.b = bi;
        got = true;
    }
    return got ? out : null;
}

function handPenetration(S, L, Ms, skip, early) {
    const C = CONTACT, b = L.box, out = { d: 0, nx: 0, ny: 0, nz: 0, b: -1 };
    const res = { pen: -Infinity, p: null, n: null, g: -1, b: -1 };
    const v = new globalThis.THREE.Vector3();
    for (let gi = 0; gi < S.G.length; gi++) {
        const g = S.G[gi], M = Ms ? Ms[gi] : g.M, e = M.elements;
        v.copy(g.c).applyMatrix4(M);
        const r = g.r + C.margin + C.cell;
        if (v.x < b[0] - r || v.y < b[1] - r || v.z < b[2] - r || v.x > b[3] + r || v.y > b[4] + r || v.z > b[5] + r) continue;
        const p = g.p;
        for (let i = 0; i < g.n; i++) {
            const px = p[3 * i], py = p[3 * i + 1], pz = p[3 * i + 2];
            const x = e[0] * px + e[4] * py + e[8] * pz + e[12], y = e[1] * px + e[5] * py + e[9] * pz + e[13], z = e[2] * px + e[6] * py + e[10] * pz + e[14];
            if (skip(x, y, z)) continue;
            if (!skinDistance(L, x, y, z, out)) continue;
            const pen = C.margin - out.d;
            if (pen > res.pen) { res.pen = pen; res.p = [x, y, z]; res.n = [out.nx, out.ny, out.nz]; res.g = gi; res.b = out.b; }
            if (early && pen > 0) return res;
        }
    }
    return res;
}

export const THUMB_CLEAR = { margin: 0.0004, cap: 40, release: 6, coherence: 1, cell: 0.004 };

function linkShape(p, t) {
    const n = p.length / 3, key = new Map(), weld = new Int32Array(n), rep = [];
    for (let i = 0; i < n; i++) {
        const k = Math.round(p[3 * i] * 1e7) + ',' + Math.round(p[3 * i + 1] * 1e7) + ',' + Math.round(p[3 * i + 2] * 1e7);
        let w = key.get(k);
        if (w === undefined) { w = rep.length; key.set(k, w); rep.push(i); }
        weld[i] = w;
    }
    const nv = rep.length, X = new Float32Array(3 * nv);
    for (let w = 0; w < nv; w++) { X[3 * w] = p[3 * rep[w]]; X[3 * w + 1] = p[3 * rep[w] + 1]; X[3 * w + 2] = p[3 * rep[w] + 2]; }
    const tri = [];
    for (let k = 0; k < t.length; k += 3) {
        const a = weld[t[k]], b = weld[t[k + 1]], c = weld[t[k + 2]];
        if (a !== b && b !== c && c !== a) tri.push(a, b, c);
    }
    const T = Int32Array.from(tri), nt = T.length / 3, nb = new Int32Array(3 * nt).fill(-1), edges = new Map();
    for (let tt = 0; tt < nt; tt++) {
        for (let k = 0; k < 3; k++) {
            const a = T[3 * tt + k], b = T[3 * tt + (k + 1) % 3], id = Math.min(a, b) * nv + Math.max(a, b), o = edges.get(id);
            if (o === undefined) edges.set(id, 3 * tt + k); else { nb[3 * tt + k] = Math.floor(o / 3); nb[o] = tt; }
        }
    }
    const FN = new Float32Array(3 * nt), VN = new Float32Array(3 * nv), hash = new Map(), ic = 1 / THUMB_CLEAR.cell;
    const ang = (a, b, c) => {
        const ux = X[3 * b] - X[3 * a], uy = X[3 * b + 1] - X[3 * a + 1], uz = X[3 * b + 2] - X[3 * a + 2];
        const wx = X[3 * c] - X[3 * a], wy = X[3 * c + 1] - X[3 * a + 1], wz = X[3 * c + 2] - X[3 * a + 2];
        const d = (ux * wx + uy * wy + uz * wz) / (Math.hypot(ux, uy, uz) * Math.hypot(wx, wy, wz) || 1);
        return Math.acos(Math.max(-1, Math.min(1, d)));
    };
    for (let tt = 0; tt < nt; tt++) {
        const a = T[3 * tt], b = T[3 * tt + 1], c = T[3 * tt + 2];
        const ux = X[3 * b] - X[3 * a], uy = X[3 * b + 1] - X[3 * a + 1], uz = X[3 * b + 2] - X[3 * a + 2];
        const wx = X[3 * c] - X[3 * a], wy = X[3 * c + 1] - X[3 * a + 1], wz = X[3 * c + 2] - X[3 * a + 2];
        let nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx;
        const nn = Math.hypot(nx, ny, nz) || 1;
        nx /= nn; ny /= nn; nz /= nn;
        FN[3 * tt] = nx; FN[3 * tt + 1] = ny; FN[3 * tt + 2] = nz;
        for (const [q1, q2, q3] of [[a, b, c], [b, c, a], [c, a, b]]) {
            const g = ang(q1, q2, q3);
            VN[3 * q1] += g * nx; VN[3 * q1 + 1] += g * ny; VN[3 * q1 + 2] += g * nz;
        }
        const x0 = Math.min(X[3 * a], X[3 * b], X[3 * c]), x1 = Math.max(X[3 * a], X[3 * b], X[3 * c]);
        const y0 = Math.min(X[3 * a + 1], X[3 * b + 1], X[3 * c + 1]), y1 = Math.max(X[3 * a + 1], X[3 * b + 1], X[3 * c + 1]);
        const z0 = Math.min(X[3 * a + 2], X[3 * b + 2], X[3 * c + 2]), z1 = Math.max(X[3 * a + 2], X[3 * b + 2], X[3 * c + 2]);
        for (let ix = Math.floor(x0 * ic); ix <= Math.floor(x1 * ic); ix++) {
            for (let iy = Math.floor(y0 * ic); iy <= Math.floor(y1 * ic); iy++) {
                for (let iz = Math.floor(z0 * ic); iz <= Math.floor(z1 * ic); iz++) {
                    const k = ((ix + 4096) * 8192 + (iy + 4096)) * 8192 + (iz + 4096), l = hash.get(k);
                    if (l) l.push(tt); else hash.set(k, [tt]);
                }
            }
        }
    }
    for (let w = 0; w < nv; w++) {
        const nn = Math.hypot(VN[3 * w], VN[3 * w + 1], VN[3 * w + 2]) || 1;
        VN[3 * w] /= nn; VN[3 * w + 1] /= nn; VN[3 * w + 2] /= nn;
    }
    const near = new Set();
    for (const k of hash.keys()) {
        const iz = (k % 8192) - 4096, iy = (Math.floor(k / 8192) % 8192) - 4096, ix = Math.floor(k / (8192 * 8192)) - 4096;
        for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) for (let dz = -1; dz <= 1; dz++) {
            near.add(((ix + dx + 4096) * 8192 + (iy + dy + 4096)) * 8192 + (iz + dz + 4096));
        }
    }
    return { X, T, nb, FN, VN, hash, near, seen: new Int32Array(nt), q: 0, cp: [0, 0, 0], bc: [0, 0, 0] };
}

function shapeDistance(L, x, y, z) {
    const ic = 1 / THUMB_CLEAR.cell, ix = Math.floor(x * ic), iy = Math.floor(y * ic), iz = Math.floor(z * ic);
    if (!L.near.has(((ix + 4096) * 8192 + (iy + 4096)) * 8192 + (iz + 4096))) return null;
    let best = Infinity, bt = -1, feat = 0;
    const q = ++L.q, cp = L.cp, bc = L.bc, T = L.T, X = L.X;
    for (let dx = -1; dx <= 1; dx++) {
        for (let dy = -1; dy <= 1; dy++) {
            for (let dz = -1; dz <= 1; dz++) {
                const l = L.hash.get(((ix + dx + 4096) * 8192 + (iy + dy + 4096)) * 8192 + (iz + dz + 4096));
                if (!l) continue;
                for (let k = 0; k < l.length; k++) {
                    const t = l[k];
                    if (L.seen[t] === q) continue;
                    L.seen[t] = q;
                    const a = 3 * T[3 * t], b = 3 * T[3 * t + 1], c = 3 * T[3 * t + 2];
                    const fe = nearestOnTri(x, y, z, X[a], X[a + 1], X[a + 2], X[b], X[b + 1], X[b + 2], X[c], X[c + 1], X[c + 2], cp);
                    const d2 = (x - cp[0]) ** 2 + (y - cp[1]) ** 2 + (z - cp[2]) ** 2;
                    if (d2 < best) { best = d2; bt = t; feat = fe; bc[0] = cp[0]; bc[1] = cp[1]; bc[2] = cp[2]; }
                }
            }
        }
    }
    if (bt < 0) return null;
    let nx, ny, nz;
    if (feat === 0) { nx = L.FN[3 * bt]; ny = L.FN[3 * bt + 1]; nz = L.FN[3 * bt + 2]; }
    else if (feat <= 3) {
        const o = L.nb[3 * bt + feat - 1], oo = o >= 0 ? o : bt;
        nx = L.FN[3 * bt] + L.FN[3 * oo]; ny = L.FN[3 * bt + 1] + L.FN[3 * oo + 1]; nz = L.FN[3 * bt + 2] + L.FN[3 * oo + 2];
    } else {
        const w = T[3 * bt + feat - 4];
        nx = L.VN[3 * w]; ny = L.VN[3 * w + 1]; nz = L.VN[3 * w + 2];
    }
    const d = Math.sqrt(best);
    return (x - bc[0]) * nx + (y - bc[1]) * ny + (z - bc[2]) * nz >= 0 ? d : -d;
}

function thumbOffFingers(vrm, side, S, stats) {
    const THREE = globalThis.THREE;
    const Cc = S.clear, TC = THUMB_CLEAR, hs = _hands.get(vrm), rm = _rotor.get(vrm);
    if (!Cc || !hs || !hs.ok || !rm || !rm[side]) return null;
    const s = hs.side[side], T = hs.hinges, m = side === 'left' ? 1 : -1, H = vrm.humanoid;
    const Yr = vunit(T.leftThumbRotor.axis), P0 = vunit(vcross(vcross(Yr, T.leftThumbMetacarpal.axis), Yr));
    const range = (j) => [(j.deg[0] - j.flex_at_rest) * D, (j.deg[1] - j.flex_at_rest) * D];
    const aR = range(T.leftThumbRotor), bR = range(T.leftThumbMetacarpal);
    const bMax = (a) => {
        const o = a / D + T.leftThumbRotor.flex_at_rest;
        const lim = o <= 40 ? 87 : o <= 50 ? 87 - 0.1 * (o - 40) : 86 - 0.7 * (o - 50);
        return Math.min(bR[1], (lim - T.leftThumbMetacarpal.flex_at_rest) * D);
    };
    const clampAB = (a, b) => { a = Math.min(aR[1], Math.max(aR[0], a)); return [a, Math.min(bMax(a), Math.max(bR[0], b))]; };
    const a0 = rm[side].a, b0 = rm[side].b;
    const V3 = (u) => new THREE.Vector3(u[0], u[1], u[2]);
    const mir = (q) => (m > 0 ? q : q.set(q.x, -q.y, -q.z, q.w));
    const qOf = (a, b) => new THREE.Quaternion().setFromAxisAngle(V3(Yr), a).multiply(new THREE.Quaternion().setFromAxisAngle(V3(P0), b));
    const q0inv = mir(qOf(a0, b0)).invert();
    const Qh = H.getNormalizedBoneNode(side + 'Hand').getWorldQuaternion(new THREE.Quaternion()), QhI = Qh.clone().invert();
    const piv = Cc.mc.getWorldPosition(new THREE.Vector3());
    const fInv = Cc.fingers.map((g) => g.M.clone().invert());
    const fC = Cc.fingers.map((g) => g.c.clone().applyMatrix4(g.M));
    const thumbMs = (a, b) => {
        const dR = Qh.clone().multiply(mir(qOf(a, b)).multiply(q0inv)).multiply(QhI);
        const D4 = new THREE.Matrix4().makeTranslation(piv.x, piv.y, piv.z).multiply(new THREE.Matrix4().makeRotationFromQuaternion(dR))
            .multiply(new THREE.Matrix4().makeTranslation(-piv.x, -piv.y, -piv.z));
        return { dR, Ms: Cc.thumb.map((g) => {
            const MB = new THREE.Matrix4().multiplyMatrices(g.mesh.matrixWorld, g.mesh.bindMatrixInverse);
            return MB.clone().multiply(D4).multiply(MB.invert()).multiply(g.M);
        }) };
    };
    const side1 = (pts, n, A, shape, res, early, tag) => {
        const e = A.elements;
        for (let i = 0; i < n; i++) {
            const px = pts[3 * i], py = pts[3 * i + 1], pz = pts[3 * i + 2];
            const d = shapeDistance(shape, e[0] * px + e[4] * py + e[8] * pz + e[12], e[1] * px + e[5] * py + e[9] * pz + e[13],
                e[2] * px + e[6] * py + e[10] * pz + e[14]);
            if (d === null) continue;
            const pen = TC.margin - d;
            if (pen > res.pen) { res.pen = pen; res.pair = tag; }
            if (early && pen > 0) return true;
        }
        return false;
    };
    const pen = (Ms, early) => {
        const res = { pen: -Infinity, pair: null };
        for (let i = 0; i < 3; i++) {
            const gt = Cc.thumb[i], Mt = Ms[i], ct = gt.c.clone().applyMatrix4(Mt), MtI = Mt.clone().invert();
            for (let j = 0; j < Cc.fingers.length; j++) {
                const gf = Cc.fingers[j];
                if (ct.distanceTo(fC[j]) > gt.r + gf.r + TC.margin) continue;
                if (side1(gt.p, gt.n, fInv[j].clone().multiply(Mt), gf.shape, res, early, gt.name + '>' + gf.name) && early) return res;
                if (side1(gf.p, gf.n, MtI.clone().multiply(gf.M), gt.shape, res, early, gf.name + '>' + gt.name) && early) return res;
            }
        }
        return res;
    };
    const own = pen(Cc.thumb.map((g) => g.M), false);
    const dbg = { pen: own.pen > -Infinity ? +(own.pen * 1e3).toFixed(3) : null, pair: own.pair, turn: 0, cleared: true };
    const at = (off) => clampAB(a0 + off[0] * D, b0 + off[1] * D);
    const clearAt = (ab) => pen(thumbMs(ab[0], ab[1]).Ms, true).pen <= 0;
    const size = (ab) => Math.hypot(ab[0] - a0, ab[1] - b0) / D;
    let best = null;
    if (own.pen > 0) {

        const dirs = [], g = [];
        for (const off of [[0.5, 0], [0, 0.5]]) g.push((pen(thumbMs(...at(off)).Ms, false).pen - own.pen) / 0.5);
        const gn = Math.hypot(...g);
        if (gn > 1e-12) dirs.push([-g[0] / gn, -g[1] / gn]);
        const lastN = Cc.off ? Math.hypot(...Cc.off) : 0;
        if (lastN > 1e-6) dirs.push(Cc.off.map((x) => x / lastN));
        const ways = [[1, 0], [-1, 0], [0, 1], [0, -1], [0.7071, 0.7071], [0.7071, -0.7071], [-0.7071, 0.7071], [-0.7071, -0.7071]];
        const cost = (ab) => size(ab) + TC.coherence * (Cc.off ? Math.hypot((ab[0] - a0) / D - Cc.off[0], (ab[1] - b0) / D - Cc.off[1]) : size(ab));
        for (const list of [dirs, ways]) {
            for (const u of list) {
                if (!clearAt(at([u[0] * TC.cap, u[1] * TC.cap]))) continue;
                let lo = 0, hi = TC.cap;
                for (let it = 0; it < 9; it++) {
                    const mid = 0.5 * (lo + hi);
                    if (clearAt(at([u[0] * mid, u[1] * mid]))) hi = mid; else lo = mid;
                }
                const ab = at([u[0] * hi, u[1] * hi]);
                if (!best || cost(ab) < cost(best)) best = ab;
            }
            if (best) break;
        }
        if (!best) { dbg.cleared = false; if (stats) stats[side + 'ThumbUncleared'] = (stats[side + 'ThumbUncleared'] || 0) + 1; }
    }
    if (Cc.off) {
        const n = Math.hypot(...Cc.off), k = Math.max(0, n - TC.release) / (n || 1);
        const eased = at(Cc.off.map((x) => x * k));
        if (!best || (size(eased) > size(best) + 1e-9 && clearAt(eased))) best = eased;
    }
    if (best && size(best) > 1e-6) {
        const { dR } = thumbMs(best[0], best[1]);
        const Pw = Cc.mc.parent.getWorldQuaternion(new THREE.Quaternion());
        Cc.mc.quaternion.premultiply(Pw.clone().invert().multiply(dR).multiply(Pw));
        if (s.helper) {
            const r = mir(new THREE.Quaternion().setFromAxisAngle(V3(Yr), best[0]));
            s.helper.quaternion.copy(s.Pinv).multiply(r).multiply(s.P).multiply(s.Lrest);
        }
        S.hand.updateMatrixWorld(true);
        Cc.off = [(best[0] - a0) / D, (best[1] - b0) / D];
        dbg.turn = +size(best).toFixed(3);
        dbg.off = Cc.off.map((x) => +x.toFixed(3));
        if (stats) {
            stats[side + 'ThumbFrames'] = (stats[side + 'ThumbFrames'] || 0) + 1;
            stats[side + 'ThumbTurnMax'] = Math.max(stats[side + 'ThumbTurnMax'] || 0, size(best));
        }
    } else Cc.off = null;
    if (stats && own.pen > 0) stats[side + 'ThumbPenMax'] = Math.max(stats[side + 'ThumbPenMax'] || 0, own.pen * 1e3);
    return dbg;
}

function wristCandidate(S, base, a, b, c) {
    const THREE = globalThis.THREE;
    const W = S.W, m = base.m, e = new THREE.Euler();
    const mir = (q) => (m > 0 ? q : q.set(q.x, -q.y, -q.z, q.w));
    const q1 = new THREE.Quaternion().setFromEuler(e.set(a, b, c, 'XYZ')).premultiply(W.B).multiply(W.Bi);
    const dq = mir(q1.multiply(base.q0inv));
    const dR = base.Qn.clone().multiply(dq).multiply(base.QnI);
    const piv = base.piv, D4 = new THREE.Matrix4().makeTranslation(piv.x, piv.y, piv.z)
        .multiply(new THREE.Matrix4().makeRotationFromQuaternion(dR)).multiply(new THREE.Matrix4().makeTranslation(-piv.x, -piv.y, -piv.z));
    const rollL = W.PrI.clone().multiply(mir(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(...W.EL), a))).multiply(W.Pr).multiply(W.Lr);
    const flexL = W.PdI.clone().multiply(mir(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(...W.EA), b))).multiply(W.Pd).multiply(W.Ld);
    const rollW = W.roll.parent.matrixWorld.clone().multiply(new THREE.Matrix4().compose(W.roll.position, rollL, W.roll.scale));
    const flexW = rollW.clone().multiply(new THREE.Matrix4().compose(W.flex.position, flexL, W.flex.scale));
    const Ms = S.G.map((g) => {
        const MB = new THREE.Matrix4().multiplyMatrices(g.mesh.matrixWorld, g.mesh.bindMatrixInverse);

        if (g.kind === 'hand') return MB.clone().multiply(D4).multiply(MB.clone().invert()).multiply(g.M);
        return MB.multiply(g.kind === 'roll' ? rollW : flexW).multiply(g.inv);
    });
    return { Ms, dR, rollL, flexL, abc: [a, b, c] };
}

export function applyGraftContact(vrm, stats) {
    const THREE = globalThis.THREE;
    const rec = _contact.get(vrm);
    if (!rec) return;
    rec.due = false;
    const C = CONTACT, H = vrm.humanoid;
    const wp = rec.wrists.map((o) => o.getWorldPosition(new THREE.Vector3()));
    const np = rec.neck ? rec.neck.getWorldPosition(new THREE.Vector3()) : null;
    const skip = (x, y, z) => {
        for (const w of wp) if ((x - w.x) ** 2 + (y - w.y) ** 2 + (z - w.z) ** 2 < C.wristSkip ** 2) return true;
        return !!np && (x - np.x) ** 2 + (y - np.y) ** 2 + (z - np.z) ** 2 < C.neckSkip ** 2;
    };
    const lim = (x, r) => Math.min(r[1] * D, Math.max(r[0] * D, x));
    rec.last = {};
    for (const side of ['left', 'right']) {
        const S = rec.sides[side];
        if (!S) continue;
        const W = S.W, m = side === 'left' ? 1 : -1, sA = W.sgnA ?? 1, sD = W.sgnD ?? 1;

        const mats = () => { for (const g of S.G) g.M.multiplyMatrices(g.mesh.matrixWorld, g.mesh.bindMatrixInverse).multiply(g.bone.matrixWorld).multiply(g.inv); };
        mats();
        const tdbg = thumbOffFingers(vrm, side, S, stats);
        if (tdbg && tdbg.turn) mats();
        const hc = new THREE.Vector3();
        for (const g of S.G) hc.add(g.c.clone().applyMatrix4(g.M));
        hc.multiplyScalar(1 / S.G.length);
        let R = 0;
        for (const g of S.G) R = Math.max(R, g.c.clone().applyMatrix4(g.M).distanceTo(hc) + g.r);

        if (!rec.bodies.length) { if (tdbg) rec.last[side] = { pen: null, turn: 0, cleared: true, thumb: tdbg }; continue; }
        const L = skinNear(rec, hc, R + C.around);
        const own = handPenetration(S, L, null, skip, false);
        const dbg = { pen: own.pen > -Infinity ? +(own.pen * 1e3).toFixed(3) : null, turn: 0, cleared: true };
        if (own.pen > 0) { dbg.link = S.G[own.g].name; dbg.surface = rec.bodies[own.b].mesh.name; }

        const clampABC = (a, b, c) => {
            a = lim(a, ARM.wristRoll); b = lim(b, ARM.wristFlex);
            const dl = wristDevRange(sA * b / D);
            return [a, b, lim(c, sD > 0 ? dl : [-dl[1], -dl[0]])];
        };
        const cur = [W.a, W.b, W.c];
        const Qn = H.getNormalizedBoneNode(side + 'LowerArm').getWorldQuaternion(new THREE.Quaternion());
        const q0 = new THREE.Quaternion().setFromEuler(new THREE.Euler(W.a, W.b, W.c, 'XYZ')).premultiply(W.B).multiply(W.Bi);
        const base = { m, Qn, QnI: Qn.clone().invert(), q0inv: q0.clone().invert(), piv: S.hand.getWorldPosition(new THREE.Vector3()) };
        const at = (off) => clampABC(cur[0] + off[0] * D, cur[1] + off[1] * D, cur[2] + off[2] * D);
        const clearAt = (abc) => {
            const cand = wristCandidate(S, base, abc[0], abc[1], abc[2]);
            return handPenetration(S, L, cand.Ms, skip, true).pen <= 0;
        };
        const size = (abc) => Math.hypot(abc[0] - cur[0], abc[1] - cur[1], abc[2] - cur[2]) / D;
        let pick = null;
        if (own.pen > 0) {

            const dirs = [];
            const gi = own.g, p0 = own.p, n0 = own.n, J = [];
            for (let k = 0; k < 3; k++) {
                const off = [0, 0, 0];
                off[k] = 0.5;
                const abc = at(off), cand = wristCandidate(S, base, abc[0], abc[1], abc[2]);
                const pl = new THREE.Vector3(...p0).applyMatrix4(S.G[gi].M.clone().invert()).applyMatrix4(cand.Ms[gi]);
                J.push(((pl.x - p0[0]) * n0[0] + (pl.y - p0[1]) * n0[1] + (pl.z - p0[2]) * n0[2]) / 0.5);
            }
            const jn = Math.hypot(...J);
            if (jn > 1e-9) dirs.push(J.map((x) => x / jn));

            const lastN = S.off ? Math.hypot(...S.off) : 0;
            if (lastN > 1e-6) dirs.push(S.off.map((x) => x / lastN));
            const axes = [];
            for (let k = 0; k < 3; k++) for (const s of [1, -1]) { const u = [0, 0, 0]; u[k] = s; axes.push(u); }
            const cost = (abc) => size(abc) + C.coherence * (S.off ? Math.hypot((abc[0] - cur[0]) / D - S.off[0],
                (abc[1] - cur[1]) / D - S.off[1], (abc[2] - cur[2]) / D - S.off[2]) : size(abc));

            for (const list of [dirs, axes]) {
                for (const u of list) {
                    if (!clearAt(at(u.map((x) => x * C.cap)))) continue;
                    let lo = 0, hi = C.cap;
                    for (let it = 0; it < 8; it++) {
                        const mid = 0.5 * (lo + hi);
                        if (clearAt(at(u.map((x) => x * mid)))) hi = mid; else lo = mid;
                    }
                    const abc = at(u.map((x) => x * hi));
                    if (!pick || cost(abc) < cost(pick)) pick = abc;
                }
                if (pick) break;
            }
            if (!pick) { dbg.cleared = false; if (stats) stats[side + 'ContactUncleared'] = (stats[side + 'ContactUncleared'] || 0) + 1; }
        }

        if (S.off) {
            const n = Math.hypot(...S.off), k = Math.max(0, n - C.release) / (n || 1);
            const eased = at(S.off.map((x) => x * k));
            if (!pick || (size(eased) > size(pick) + 1e-9 && clearAt(eased))) pick = eased;
        }

        if (pick && !S.fresh) {
            const prev = S.off || [0, 0, 0];
            const want = [0, 1, 2].map((i) => (pick[i] - cur[i]) / D - prev[i]), wn = Math.hypot(...want);
            if (wn > C.attack) {
                pick = at(prev.map((x, i) => x + want[i] * C.attack / wn));
                dbg.limited = true;
                if (stats) stats[side + 'ContactLimited'] = (stats[side + 'ContactLimited'] || 0) + 1;
            }
        }
        S.fresh = false;
        if (pick && size(pick) > 1e-6) {
            const cand = wristCandidate(S, base, pick[0], pick[1], pick[2]);

            const Pw = S.hand.parent.getWorldQuaternion(new THREE.Quaternion());
            S.hand.quaternion.premultiply(Pw.clone().invert().multiply(cand.dR).multiply(Pw));
            W.roll.quaternion.copy(cand.rollL);
            W.flex.quaternion.copy(cand.flexL);
            S.hand.updateMatrixWorld(true);
            W.roll.updateMatrixWorld(true);
            S.off = [(pick[0] - cur[0]) / D, (pick[1] - cur[1]) / D, (pick[2] - cur[2]) / D];
            dbg.turn = +size(pick).toFixed(3);
            dbg.off = S.off.map((x) => +x.toFixed(3));
            if (stats) {
                stats[side + 'ContactFrames'] = (stats[side + 'ContactFrames'] || 0) + 1;
                stats[side + 'ContactTurnMax'] = Math.max(stats[side + 'ContactTurnMax'] || 0, size(pick));
            }
        } else S.off = null;
        if (stats && own.pen > 0) stats[side + 'ContactPenMax'] = Math.max(stats[side + 'ContactPenMax'] || 0, own.pen * 1e3);
        if (tdbg) dbg.thumb = tdbg;
        rec.last[side] = dbg;
    }
}

export function contactDebug(vrm) {
    const rec = _contact.get(vrm);
    return rec ? rec.last : null;
}
