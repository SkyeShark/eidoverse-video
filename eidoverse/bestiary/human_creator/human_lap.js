import { STANCE } from './human_age.js';
import { PALM } from './human_hands.js'; import { BODY, LEGS, ARMS } from './human_touch.js';
const D = Math.PI / 180, clamp = (x, a, b) => (x < a ? a : x > b ? b : x), NT = 14, NA = 20, TH = 22, TA = 16, LAP = { FROM: 20, FULL: 45, PRESS: 0.005, MOST: 0.13, SOFT: 0.004, PALM: 0.017, UNDER: 0.08, KNEE: 0.012, EASE: 0.035, CLOTH: 0.045 };
const smooth = (u) => (u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u));

export function* lapSteps(THREE, body, due = () => false, worn = []) {
    const B = body.skeleton.bones, inv = body.skeleton.boneInverses, m = new THREE.Matrix4(), at = (n) => { const j = B.findIndex((b) => b.name === n); if (j < 0) return null; const e = m.copy(inv[j]).invert().elements; return [e[12], e[13], e[14]]; }, J = [at('thigh_L'), at('calf_L')]; if (J.some((q) => !q)) return null;
    const P = body.geometry.attributes.position.array, N = body.geometry.attributes.position.count, legs = [];
    for (let g = 0; g < 1; g++) {
        const S = J[g], a = J[g + 1].map((v, i) => v - S[i]), L = Math.hypot(...a), R = new Float32Array(NT * NA); a.forEach((v, i) => { a[i] = v / L; }); const front = [-a[0] * a[2], -a[1] * a[2], 1 - a[2] * a[2]], fl = Math.hypot(...front); front.forEach((v, i) => { front[i] = v / fl; }); const out = [a[1] * front[2] - a[2] * front[1], a[2] * front[0] - a[0] * front[2], a[0] * front[1] - a[1] * front[0]], sg = Math.sign(out[0]) || 1; out.forEach((v, i) => { out[i] = v * sg; });
        for (let i = 0; i < N; i++) {
            if (!(i & 2047) && due()) yield; if (P[3 * i] < 0.004) continue; const x = P[3 * i] - S[0], y = P[3 * i + 1] - S[1], z = P[3 * i + 2] - S[2], t = (x * a[0] + y * a[1] + z * a[2]) / L; if (t < 0 || t > 1) continue; const u = x * out[0] + y * out[1] + z * out[2], v = x * front[0] + y * front[1] + z * front[2], r = Math.hypot(u, v); if (r > 0.45 * L) continue;
            const k = Math.min(NT - 1, Math.floor(t * NT)) * NA + Math.floor((Math.atan2(u, v) / (2 * Math.PI) + 1) * NA) % NA; if (r > R[k]) R[k] = r;
        }
        for (let k = 0; k < NT; k++) { let q = 0, c = 0; for (let n = 0; n < NA; n++) if (R[k * NA + n]) { q += R[k * NA + n]; c++; } for (let n = 0; n < NA; n++) if (!R[k * NA + n]) R[k * NA + n] = c ? q / c : 0; }

        const C = R.slice(); for (const o of worn) { const Q = o.geometry.attributes.position.array, M = o.geometry.attributes.position.count; for (let i = 0; i < M; i++) { if (!(i & 2047) && due()) yield; if (Q[3 * i] < 0.004) continue; const x = Q[3 * i] - S[0], y = Q[3 * i + 1] - S[1], z = Q[3 * i + 2] - S[2], t = (x * a[0] + y * a[1] + z * a[2]) / L; if (t < 0 || t > 1) continue; const u = x * out[0] + y * out[1] + z * out[2], v = x * front[0] + y * front[1] + z * front[2], r = Math.hypot(u, v); if (r > 0.45 * L) continue; const k = Math.min(NT - 1, Math.floor(t * NT)) * NA + Math.floor((Math.atan2(u, v) / (2 * Math.PI) + 1) * NA) % NA; if (r > C[k]) C[k] = Math.min(r, R[k] + LAP.CLOTH); } } R.set(C);
        legs.push({ R, L, a, out, front });
    }

    const e = at('lowerarm_L'), w = at('hand_L'), fore = [0, 0]; if (e && w) { const l = Math.hypot(w[0] - e[0], w[1] - e[1], w[2] - e[2]), b = w.map((v, i) => (v - e[i]) / l), got = [[], []]; for (const o of worn) { const Q = o.geometry.attributes.position.array, M = o.geometry.attributes.position.count; for (let i = 0; i < M; i++) { if (!(i & 2047) && due()) yield; const x = Q[3 * i] - e[0], y = Q[3 * i + 1] - e[1], z = Q[3 * i + 2] - e[2], t = x * b[0] + y * b[1] + z * b[2]; if (t < 0.45 * l || t > 0.9 * l) continue; const r = Math.sqrt(Math.max(0, x * x + y * y + z * z - t * t)); if (r < 0.12) got[t < 0.68 * l ? 0 : 1].push(r); } } got.forEach((q, i) => { if (q.length > 12) fore[i] = q.sort((x, y) => x - y)[Math.floor(0.7 * q.length)]; }); }
    return Object.assign(legs[0], { trunk: yield* trunkSteps(body, J[0], at('pelvis'), at('spine_05') ?? at('spine_04'), at('neck_01'), due, worn), fore });
}

function* trunkSteps(body, thigh, pelvis, chest, neck, due, worn = []) {
    if (!thigh || !pelvis || !chest || !neck) return null; const g = body.geometry.attributes, P = g.position.array, N = g.position.count, SI = g.skinIndex, SW = g.skinWeight, y0 = thigh[1] - 0.04, H = (neck[1] - 0.02 - y0) / TH, lo = new Float32Array(TH).fill(1), hi = new Float32Array(TH).fill(-1), R = new Float32Array(TH * TA), mid = new Float32Array(TH), slice = new Int8Array(N).fill(-1);
    const ARM = /^(upperarm|lowerarm|hand|thumb|index|middle|ring|pinky|helper_(shoulder|elbow|wrist))/, ofArm = body.skeleton.bones.map((b) => ARM.test(b.name));
    for (let i = 0; i < N; i++) {
        if (!(i & 1023) && due()) yield; const k = Math.floor((P[3 * i + 1] - y0) / H); if (!(k >= 0 && k < TH) || Math.abs(P[3 * i]) > 0.30) continue; let a = 0, all = 0; for (let c = 0; c < 4; c++) { const w = SW.getComponent(i, c); all += w; if (ofArm[SI.getComponent(i, c)]) a += w; } if (a > 0.25 * all) continue; slice[i] = k;
        if (Math.abs(P[3 * i]) < 0.05) { const z = P[3 * i + 2]; if (z < lo[k]) lo[k] = z; if (z > hi[k]) hi[k] = z; }
    }
    for (let k = 0; k < TH; k++) mid[k] = lo[k] < hi[k] ? (lo[k] + hi[k]) / 2 : k ? mid[k - 1] : 0; for (let t = 0; t < 2; t++) for (let k = 1; k < TH - 1; k++) mid[k] = (mid[k - 1] + 2 * mid[k] + mid[k + 1]) / 4;
    if (due()) yield; for (let i = 0; i < N; i++) { const k = slice[i]; if (k < 0) continue; const x = Math.abs(P[3 * i]), z = P[3 * i + 2] - mid[k], r = Math.hypot(x, z), c = k * TA + Math.min(TA - 1, Math.floor(Math.atan2(x, z) / Math.PI * TA)); if (r > R[c]) R[c] = r; }
    for (let k = 0; k < TH; k++) for (let c = 0; c < TA; c++) if (!R[k * TA + c]) { let a = 0, b = 0; for (let e = 1; e < TA && !(a && b); e++) { if (!a && c - e >= 0) a = R[k * TA + c - e]; if (!b && c + e < TA) b = R[k * TA + c + e]; } R[k * TA + c] = a && b ? (a + b) / 2 : a || b || 0.1; }
    if (worn.length) { const C = R.slice(); for (const o of worn) { const A = o.geometry.attributes, Q = A.position.array, M = A.position.count, own = o.skeleton.bones.map((b) => ARM.test(b.name)); for (let i = 0; i < M; i++) {
        if (!(i & 1023) && due()) yield; const k = Math.floor((Q[3 * i + 1] - y0) / H); if (!(k >= 0 && k < TH) || Math.abs(Q[3 * i]) > 0.34) continue; let a = 0, all = 0; for (let c = 0; c < 4; c++) { const w = A.skinWeight.getComponent(i, c); all += w; if (own[A.skinIndex.getComponent(i, c)]) a += w; } if (a > 0.25 * all) continue; const x = Math.abs(Q[3 * i]), z = Q[3 * i + 2] - mid[k], r = Math.hypot(x, z), c = k * TA + Math.min(TA - 1, Math.floor(Math.atan2(x, z) / Math.PI * TA)); if (r > C[c]) C[c] = Math.min(r, R[c] + LAP.CLOTH);
    } } R.set(C); }
    return { R, mid, y0, H, waist: 0.45 * pelvis[1] + 0.55 * chest[1], pelvis };
}

export function installLap(THREE, { bone, chains, uppers, lowers, hands, back = null }) {
    const V = () => new THREE.Vector3(), Q = () => new THREE.Quaternion(), legs = ['left', 'right'].map((s) => ({ b: bone(s + 'UpperLeg'), at: V(), q: Q(), w: 0, at0: V(), q0: Q() })), hips = bone('hips'), P = Q(), U = Q(), F = Q(), G = Q(), q = Q(), z = Q(), S = V(), E = V(), W = V(), W0 = V(), d = V(), v = V(), x = V(), n = V(); if (!hips || legs.some((l) => !l.b)) return Object.assign(() => {}, { holds: () => 0, lying: () => false, brow() {}, keep() {} });
    const KNOTS = [['MiddleProximal', 0.011], ['IndexProximal', 0.011], ['LittleProximal', 0.010], ['MiddleIntermediate', 0.009], ['IndexIntermediate', 0.009], ['LittleIntermediate', 0.008], ['MiddleDistal', 0.008], ['IndexDistal', 0.008], ['LittleDistal', 0.007], ['ThumbDistal', 0.009], ['ThumbProximal', 0.012], ['ThumbMetacarpal', 0.014]];
    const arms = ['left', 'right'].map((s, i) => ({ chain: chains[i], u: uppers[i], l: lowers[i], h: hands[i], ends: KNOTS.map(([k, r]) => { const path = []; for (let b = bone(s + k); b && b !== hands[i]; b = b.parent) path.unshift(b); return path.length ? { path, r } : null; }).filter(Boolean), to: V(), way: V(), palm: V(), turn: Q(), slow: Q(), mid: (() => { const m = bone(s + 'MiddleProximal'); return m ? m.position.clone().multiplyScalar(0.62) : V(); })(), lies: 0, sink: 0, left: null, fresh: false, lost: 0, low0: null, fing: 0, hu: 0, ha: 0, near: 0, knots: 3, el: V(), base: V(), f: 0, fAt: -1, push: V(), due: 0, g0: null, high: null, highF: null, rode: 0, tries: 0, off: 0, T: null, rel: Q(), hold: 0, seen: 0, still: 0, on: null, cW: V(), cG: Q(), cG0: Q(), cE: V(), swing: 0, f0: 0.4, els: 0, elw: 0, brow: V(), hw: 0, hq: Q(), hh: Q(), hs: 0, h0: Q(), W: V(), E: V(), S: V(), G: Q(), c0: Q(), known: false })), pts = Array.from({ length: 26 }, () => ({ v: V(), r: 0, f: 0 }));

    const deep = (T, p, r) => {
        let most = 0; for (let j = 0; j < 2; j++) {
            const l = legs[j], G = T; if (l.w <= 0) continue; const k = j ? -1 : 1; x.copy(p).sub(l.at).applyQuaternion(q.copy(l.q).invert()); const X = k * x.x, t = (X * G.a[0] + x.y * G.a[1] + x.z * G.a[2]) / G.L; if (t < 0.1 || t > 1.5) continue;
            const u = X * G.out[0] + x.y * G.out[1] + x.z * G.out[2], w = X * G.front[0] + x.y * G.front[1] + x.z * G.front[2], past = Math.max(0, t - 1) * G.L; if (w < -0.09 || Math.abs(u) > 0.16) continue; const f = Math.hypot(u, w + LAP.UNDER, past), du = u / f, dw = (w + LAP.UNDER) / f, dp = past / f;
            const a = clamp(t * NT - 0.5, 0, NT - 1.001), i0 = Math.floor(a), fa = a - i0, b = (Math.atan2(du, dw) / (2 * Math.PI) + 1) * NA - 0.5, j0 = Math.floor(b), fb = b - j0, R = (i, c) => G.R[i * NA + ((c % NA) + NA) % NA], s = (R(i0, j0) * (1 - fb) + R(i0, j0 + 1) * fb) * (1 - fa) + (R(i0 + 1, j0) * (1 - fb) + R(i0 + 1, j0 + 1) * fb) * fa + r - LAP.PRESS + LAP.KNEE * smooth((t - 0.7) / 0.25);

            const e2 = u * u + w * w + past * past, ed = u * du + w * dw + past * dp, in2 = ed * ed + s * s - e2; if (in2 <= 0) continue; const go = (Math.sqrt(in2) - ed) * smooth((t - 0.1) / 0.12) * smooth((1.5 - t) / 0.2) * smooth((w + 0.09) / 0.05) * smooth((0.16 - Math.abs(u)) / 0.03) * l.w; if (go > most) { most = go; n.set(k * (G.out[0] * du + G.front[0] * dw + G.a[0] * dp), G.out[1] * du + G.front[1] * dw + G.a[1] * dp, G.out[2] * du + G.front[2] * dw + G.a[2] * dp).applyQuaternion(l.q); }
        }
        return most;
    };

    const QT = Q(), TT = V(), TP = V(), TC = V(), QC = Q(), a1 = V(), n1 = V(), n2 = V(), CR = [0, 0, 0], w1 = V(), w2 = V(), w3 = V(), w4 = V(), nearest = V(), n3 = V(), b1 = V(), b2 = V(), b3 = V(), QA = Q(), QB = Q(), QC2 = Q(), M1 = new THREE.Matrix4();
    const inTrunk = (G, p, r) => {
        let most = 0, sum = 0; n1.set(0, 0, 0); a1.copy(p).sub(TT).applyQuaternion(q.copy(QT).invert()); const above = smooth((a1.y + CR[1] - G.waist + 0.05) / 0.10);
        for (let g = 0; g < 2; g++) {
            const w = g ? 1 - above : above; if (w <= 0) continue; if (g) a1.copy(p).sub(TP).applyQuaternion(q.copy(hips.quaternion).invert()); const O = g ? G.pelvis : CR, X = a1.x + O[0], Y = (a1.y + O[1] - G.y0) / G.H - 0.5; if (Y < -0.5 || Y > TH - 0.5) continue; const k0 = clamp(Math.floor(Y), 0, TH - 2), f = clamp(Y - k0, 0, 1), Z = a1.z + O[2] - (G.mid[k0] * (1 - f) + G.mid[k0 + 1] * f), d = Math.hypot(X, Z); if (d < 0.02) continue;
            const c = clamp(Math.atan2(Math.abs(X), Z) / Math.PI * TA - 0.5, 0, TA - 1.001), c0 = Math.floor(c), e = c - c0, R = (k) => G.R[k * TA + c0] * (1 - e) + G.R[k * TA + c0 + 1] * e, s = R(k0) * (1 - f) + R(k0 + 1) * f, h = s + r - LAP.PRESS - d; if (h <= 0) continue; const m = h * w * smooth((TH - 0.5 - Y) / 1.5) * smooth((Y + 0.5) / 1.5); sum += m; n2.set(X / d, 0, Z / d).applyQuaternion(g ? hips.quaternion : QT); n1.addScaledVector(n2, m);
        }
        if (sum > 1e-5) { most = sum; n.copy(n1).normalize(); } return most;
    };
    const n5 = V(), TIPS = [[6, 3], [7, 4], [8, 5], [9, 10]];
    const C = V(), GK = Q(), B4 = Q();

    const Wn = V(), keepU = Q(), keepL = Q(), keepH = Q(), keepR = Q(), GP = Q(), GH = Q(), Wh = V(), h9 = Q(), neck = bone('neck'), head = bone('head'), HQ = Q(), HP = V(), Wg = V(), Gg = Q(), ga = V(), gn = V(), gm = V(), gp = V(), g1 = V(), gx = V(), t1 = V(), t2 = V(), Mg = new THREE.Matrix4(), Mr = new THREE.Matrix4(), qr = Q(), GOAL = { crook: [0.020, 0.045, 0.2], trunk: [-0.004, -0.055, 0, 34], ribs: [0.085, -0.225, 42, 6], hip: [-0.10, 0.105, -78, 0], BOW: { ribs: [0.25, 1, 0.23], crook: [0.25, 1, 0.22], hip: [1, 0.35, 0.05], trunk: [0.25, 1, 0.11] }, FAR: 0.46, NEAR: 0.24, SALUTE: [0.62, 0.30] };

    const turnTo = (i, a, n, to) => { const s = i ? -1 : 1; gx.crossVectors(a, n); Mg.makeBasis(t1.copy(a), t2.copy(n), gx); Mr.makeBasis(t1.set(s, 0, 0), t2.set(0, -1, 0), gx.set(0, 0, -s)); return to.setFromRotationMatrix(Mg).multiply(qr.setFromRotationMatrix(Mr).invert()); };

    const e1 = V(), e2 = V(), e3 = V(), Cs = V(), elbowAt = (A, i, w, f, lu, lf, to) => { const s = i ? -1 : 1; e1.copy(w).sub(S); const l = clamp(e1.length(), 1e-4, lu + lf - 1e-5), a = (l * l + lu * lu - lf * lf) / (2 * l), h = Math.sqrt(Math.max(0, lu * lu - a * a)); e1.normalize(); e2.set(0.12 * s, -1, 0).applyQuaternion(QC); e2.addScaledVector(e1, -e2.dot(e1)).normalize(); e3.set(s, 0.25, 0.10).applyQuaternion(QC); e3.addScaledVector(e1, -e3.dot(e1)).addScaledVector(e2, -e3.dot(e2)).normalize(); A.el.copy(e2).multiplyScalar(Math.cos(f)).addScaledVector(e3, Math.sin(f)); return to.copy(S).addScaledVector(e1, a).addScaledVector(A.el, h); };

    const clears = (T, e, w, size) => { let g = 9; for (const [t, r] of FORE) g = Math.min(g, real.gap(v.copy(e).lerp(w, t), n5) - Math.max(r * size, 0.8 * (T.fore?.[t > 0.6 ? 1 : 0] ?? 0))); return g; }, FORE = [[0.2, 0.040], [0.42, 0.037], [0.64, 0.031], [0.84, 0.022]];

    const onTrunk = (s, B, up, reach, size, hip) => { gm.set(0, 1, 0).applyQuaternion(QC); gp.set(-s * B[0] * reach, 0, 0).applyQuaternion(QC); const y = hip ? hips.position.y + B[1] * reach - TC.y : gm.dot(gp.copy(S).sub(TC)) + (B[1] + up) * reach; gp.set(-s * B[0] * reach, 0, 0).applyQuaternion(QC); C.copy(TC).add(gp).addScaledVector(gm, y).addScaledVector(gn, B[2] ? 0.20 : 0.16); if (!real.near(Tt, C, 0.24, 1, 4 + (s < 0 ? 1 : 0))) return false; for (let it = 0; it < 9; it++) { const g = real.gap(C, n5); if (g > 8) return false; C.addScaledVector(gn, -(g - LAP.PALM * size) * 0.9); } gm.copy(n5); return true; };

    const GIVES = [0.004, 0.002, 0.002, 0.002, 0.008, 0.006];

    const e5 = V(), e6 = V(), REACH = [[1.45, 0, 1, 1], [2.25, 0, 1, 4], [1.35, 0.026, 0, 1], [2.05, 0.024, 0, 4], [1.25, -0.030, 3, 1], [1.80, -0.032, 3, 4]], bed = (A, size, arch = 0, most = 32, stretched = true) => { const th = A === arms[1] ? -1 : 1, FL = flesh?.[A === arms[1] ? 1 : 0]?.flesh, deep = PALM.map((b, k) => (FL?.palm[k] ?? b[2] * size) - GIVES[k] * size), fin = REACH.map((q) => FL?.fingers[q[2]][q[3]] ?? (q[3] > 1 ? 0.0105 : 0.0130) * size);
        const l = A.mid.length(), at = [0, 0, 0, 0, 0, 0]; let lean = 0, tilt = 0; real.focus(e6.copy(C).addScaledVector(ga, 0.03 * size), 0.15 * size); ga.addScaledVector(gm, -ga.dot(gm)).normalize();

        const look = () => { e5.crossVectors(ga, gm); for (let k = 0; k < 6; k++) { const b = PALM[k], g = real.gap(e6.copy(C).addScaledVector(ga, b[0] * l).addScaledVector(e5, th * b[1] * size).addScaledVector(gm, -0.75 * deep[k]), n5); at[k] = g > 8 ? 0.03 : g - 0.25 * deep[k] - (k > 0 && k < 4 ? arch : 0) * size; } };
        for (let r = 0; r < 4; r++) { look(); let a = Math.atan2(Math.min(at[1], at[2], at[3]) - Math.min(at[0], at[4], at[5]), 1.05 * l) * 0.75, b = th * Math.atan2(Math.min(at[2], at[4]) - Math.min(at[3], at[5]), 0.050 * size) * 0.6; for (let k = 0; stretched && k < 6; k++) { const q = REACH[k], g = real.gap(e6.copy(C).addScaledVector(ga, q[0] * l).addScaledVector(e5, th * q[1] * size), n5); if (g < 8) a = Math.min(a, 0.9 * (g - fin[k]) / ((q[0] + 0.8) * l)); } a = clamp(lean + a, -most * D, most * D) - lean; b = clamp(tilt + b, -most * D, most * D) - tilt; lean += a; tilt += b; e6.copy(ga); ga.multiplyScalar(Math.cos(a)).addScaledVector(gm, -Math.sin(a)); gm.multiplyScalar(Math.cos(a)).addScaledVector(e6, Math.sin(a)); e5.crossVectors(ga, gm); gm.multiplyScalar(Math.cos(b)).addScaledVector(e5, Math.sin(b)); gm.normalize(); ga.normalize(); C.addScaledVector(gm, -0.8 * Math.min(...at)); }

        look(); let a = 9, b = 9, c = 9; for (const x of at) { if (x < a) { c = b; b = a; a = x; } else if (x < b) { c = b; b = x; } else if (x < c) c = x; } A.sink = arch < 0.005 ? clamp(0.5 * (b + c), 0, (0.008 + 0.006 * real.thick) * size) : 0; C.addScaledVector(gm, -A.sink);
    };

    const along = (A, i, B, f, lu, lf, rounds = 3) => { const s = i ? -1 : 1; ga.set(-s, 0, 0).applyQuaternion(QC).multiplyScalar(Math.cos(B[3] * D)).addScaledVector(g1.set(0, 1, 0).applyQuaternion(QC), Math.sin(B[3] * D)); for (let it = 0; it < Math.min(4, rounds); it++) { ga.addScaledVector(gm, -ga.dot(gm)).normalize(); turnTo(i, ga, gp.copy(gm).negate(), Gg); Wg.copy(C).sub(gp.copy(A.mid).applyQuaternion(Gg)); elbowAt(A, i, Wg, f, lu, lf, Cs); gp.copy(Wg).sub(Cs).normalize(); ga.multiplyScalar(0.25).addScaledVector(gp, 0.75); } if (rounds > 3) { ga.addScaledVector(gm, -ga.dot(gm)).normalize(); (rounds > 4 ? hipBed : bed)(A, A.h.position.length() / 0.245); turnTo(i, ga, gp.copy(gm).negate(), Gg); Wg.copy(C).sub(gp.copy(A.mid).applyQuaternion(Gg)); } };

    const placeOf = (A, i, T, B, on, size, reach, lu, lf) => {
        const book = (Tt.places ??= {}), key = on + i; if (book[key]) return book[key]; let best = null; gn.set(-(i ? -1 : 1) * Math.sin(B[2] * D), 0, Math.cos(B[2] * D)).applyQuaternion(QC);
        const s = i ? -1 : 1, side = g3.set(s, 0, 0).applyQuaternion(QC).dot(gp.copy(S).sub(TC));
        for (const over of on === 'trunk' ? [0] : [0, -0.025, -0.05, -0.075, -0.10, -0.125]) { const B1 = [B[0] + over, B[1], B[2], B[3]]; for (const up of on === 'trunk' ? [0, 0.012, 0.024, 0.036, 0.048] : [0, -0.015, -0.03]) { if (!onTrunk(s, B1, up, reach, size)) continue; Cs.copy(C); for (const f of [0.25, 0.45, 0.65, 0.85, 1.05, 1.25]) { along(A, i, B1, f, lu, lf); elbowAt(A, i, Wg, f, lu, lf, e4); const g = clears(T, e4, Wg, size), out = g3.set(s, 0, 0).applyQuaternion(QC).dot(gp.copy(e4).sub(TC)), cost = 12 * Math.abs(up) + 0.55 * f * f + (on === 'trunk' ? 36 : 90) * Math.max(0, -0.010 - g) + 3 * Math.abs(over) + (on === 'trunk' ? 0 : 40 * Math.max(0, 0.47 * side - out)); if (!best || cost < best.cost) best = { cost, up, f, g, over }; } } }
        return (book[key] = best ?? { up: 0, f: 0.6, g: 0, over: 0 });
    }, e4 = V(), g3 = V();

    const hipBed = (A, size) => { const wool = real.thick > 0.5; if (wool) real.way(C, 0.085, gm); ga.addScaledVector(gm, -ga.dot(gm)).normalize(); bed(A, size, 0, wool ? 10 : 32); const up = stands(A, size, C, ga, gm) - PRESSED[wool ? 1 : 0]; if (up > 0) C.addScaledVector(gm, Math.min(up, 0.035)); };

    const PRESSED = [0.010, 0.007], stands = (A, size, c, a, o) => { const l = A.mid.length(), FL = flesh?.[A === arms[1] ? 1 : 0]?.flesh; return real.rise(c, a, e5.crossVectors(a, o), o, -1.15 * l, 0.75 * l, 0.036 * size) + (FL?.palm[1] ?? 0.0175 * size); };

    const seek = (key, w, late, places, ready, weigh, near, none, slide) => {
        const book = (Tt.places ??= {}), jobs = (Tt.jobs ??= {}); let job = jobs[key]; if (job?.sure && w < late) job = jobs[key] = null; if (!job && (!book[key] || (!book[key].sure && w > late))) job = jobs[key] = { k: 0, marks: [], sure: w > late };
        if (job) { ready(); for (let n = job.sure ? 10 : 5; n > 0 && job.k < places.length; n--) { const m = weigh(places[7 * job.k++ % places.length]); if (m) job.marks.push(m); } if (job.k >= places.length) {

            let best = null; for (const m of job.marks) { let c = 0, k = 0; for (const o of job.marks) if (near(m, o)) { c += o.cost; k++; } const cost = m.cost + (k ? 0.5 * c / k : 0.5 * m.cost) + (job.sure && book[key] ? slide(m, book[key]) : 0); if (!best || cost < best.cost) best = { ...m, cost }; }
            book[key] = { ...(best ?? none), sure: job.sure }; jobs[key] = null; } }
        return book[key] ?? none;
    }, HIPS = [0, 0.016, 0.032, 0.048, 0.064, 0.08, 0.096, -0.016].flatMap((up) => [0, 12, -12].map((to) => ({ up, to }))), RIBS = [0, -0.04, -0.08, -0.12].flatMap((over) => [0.032, 0.008, -0.016, -0.040].map((up) => ({ over, up })));
    let step = 1 / 30; const hipOf = (A, i, T, B, size, reach, w, lu, lf) => {
        const s = i ? -1 : 1, l = A.mid.length(), FL = flesh?.[i]?.flesh, nt = A.ends.length === KNOTS.length ? 4 : 0, ready = () => { if (nt) { for (let k = 0; k < 3; k++) { z.identity(); thumbs[k].set(0, 0, 0); for (const b of A.ends[11 - k].path) { thumbs[k].add(e9.copy(b.position).applyQuaternion(z)); z.multiply(b.quaternion); } } thumbs[3].copy(thumbs[2]).multiplyScalar(1.95).addScaledVector(thumbs[1], -0.95); } };
        const b = seek('hip' + i, w, 0.8, HIPS, ready, ({ up, to }) => {
                gn.set(-s * Math.sin((B[2] + to) * D), 0, Math.cos((B[2] + to) * D)).applyQuaternion(QC); if (!onTrunk(s, [B[0], B[1] + up, B[2] + to, B[3]], 0, reach, size, true)) return null; ga.set(-s * 0.30, -0.42, 0.86).applyQuaternion(QC); hipBed(A, size); e5.crossVectors(ga, gm); const th = i ? -1 : 1; gp.copy(gm).applyQuaternion(q.copy(QC).invert()); let cost = 0.20 * Math.abs(up) + 0.00012 * Math.abs(to) + 0.12 * Math.max(0, -0.10 - gp.z) + 0.05 * Math.max(0, Math.abs(gp.y) - 0.35) + 0.05 * Math.max(0, gp.z - 0.45);
                for (let k = 0; k < 6; k++) { const b = PALM[k], deep = FL?.palm[k] ?? b[2] * size, g = real.gap(e6.copy(C).addScaledVector(ga, b[0] * l).addScaledVector(e5, th * b[1] * size).addScaledVector(gm, -deep), n5); cost += Math.min(0.03, Math.abs(g)) / 6; }
                for (let k = 0; k < 6; k++) { const q = REACH[k], fin = FL?.fingers[q[2]][q[3]] ?? 0.012 * size, g = real.gap(e6.copy(C).addScaledVector(ga, q[0] * l).addScaledVector(e5, th * q[1] * size).addScaledVector(gm, -fin), n5); cost += (g < 0 ? Math.min(0.04, -g) * 1.6 : Math.max(0, Math.min(0.04, g) - 0.008)) / 6; }

                if (nt) { turnTo(i, ga, gp.copy(gm).negate(), Gg); Wg.copy(C).sub(gp.copy(A.mid).applyQuaternion(Gg)); for (let k = 0; k < 4; k++) { const g = real.gap(e6.copy(thumbs[k]).applyQuaternion(Gg).add(Wg), n5) - 0.0095 * size; if (g < 0) cost += Math.min(0.04, -g) * 1.6 / 4; } }

                { e5.crossVectors(ga, gm); cost += 0.7 * Math.max(0, real.rise(C, ga, e5, gm, 0.75 * l, 2.1 * l, 0.036 * size) + 0.011 * size - 0.016); }
                { turnTo(i, ga, gp.copy(gm).negate(), Gg); Wg.copy(C).sub(gp.copy(A.mid).applyQuaternion(Gg)); e7.copy(Wg).sub(S); const L = clamp(e7.length(), 1e-4, lu + lf - 1e-5), x0 = (L * L + lu * lu - lf * lf) / (2 * L); e7.normalize(); e8.set(0.9 * s, 0.10, -0.62).applyQuaternion(QC); e8.addScaledVector(e7, -e8.dot(e7)).normalize(); e9.copy(S).addScaledVector(e7, x0).addScaledVector(e8, Math.sqrt(Math.max(0, lu * lu - x0 * x0))); real.focus(C, 9); cost += 1.2 * Math.max(0, -0.010 - clears(T, e9, Wg, size)); }
                return { cost, up, to };
            }, (m, o) => o.to === m.to && Math.abs(Math.abs(o.up - m.up) - 0.016) < 1e-6, { cost: 0, up: 0, to: 0 }, (m, o) => 0.12 * Math.abs(m.up - o.up) + 0.00025 * Math.abs(m.to - o.to));
        if (w < 0.08) { A.hu = b.up; A.ha = b.to; } else { const f = 1 - Math.exp(-step / 0.12); A.hu += (b.up - A.hu) * f; A.ha += (b.to - A.ha) * f; } return b;
    };

    const six = [0, 0, 0, 0, 0, 0], lower = (A, i, size, c, a, o) => { const l = A.mid.length(), FL = flesh?.[i]?.flesh, room = PRESSED[real.thick > 0.5 ? 1 : 0] - stands(A, size, c, a, o); e5.crossVectors(a, o); for (let k = 0; k < 6; k++) { const b = PALM[k]; six[k] = real.gap(e6.copy(c).addScaledVector(a, b[0] * l).addScaledVector(e5, (i ? -1 : 1) * b[1] * size).addScaledVector(o, -(FL?.palm[k] ?? b[2] * size)), n5); } six.sort((x, y) => x - y); return clamp(Math.min(six[2], room), 0, 0.03); };
    const k7 = V(), c7 = V(), a7 = V(), o7 = V(), x7 = V(), w7 = V(), q7 = Q(), wool = () => 0.016 + 0.010 * real.thick, ribsOf = (A, i, T, B, size, reach, w, lu, lf) => {
        const book = (Tt.places ??= {}), key = 'ribsAt' + i; if (book['thin' + i] === undefined) { gn.set(-(i ? -1 : 1) * Math.sin(B[2] * D), 0, Math.cos(B[2] * D)).applyQuaternion(QC); book['thin' + i] = !(onTrunk(i ? -1 : 1, B, 0, reach, size) && real.thick > 0.5); } if (book['thin' + i]) return placeOf(A, i, T, B, 'ribs', size, reach, lu, lf);
            const s = i ? -1 : 1, l = A.mid.length(), FL = flesh?.[i]?.flesh, side = g3.set(s, 0, 0).applyQuaternion(QC).dot(gp.copy(S).sub(TC));
            const b = seek(key, w, 0.92, RIBS, () => {}, ({ over, up }) => {
                const B1 = [B[0] + over, B[1], B[2], B[3]]; gn.set(-s * Math.sin(B[2] * D), 0, Math.cos(B[2] * D)).applyQuaternion(QC); if (!onTrunk(s, B1, up, reach, size)) return null; let bf = null;
                for (const f of [0.25, 0.45, 0.65, 0.85, 1.05, 1.25]) { along(A, i, B1, f, lu, lf); elbowAt(A, i, Wg, f, lu, lf, e4); const g = clears(T, e4, Wg, size), out = g3.set(s, 0, 0).applyQuaternion(QC).dot(gp.copy(e4).sub(TC)), own = 0.55 * f * f + 40 * Math.max(0, 0.47 * side - out), cost = own + 200 * Math.max(0, -0.010 - g); if (!bf || cost < bf.cost) bf = { cost, own, f, g }; }
                along(A, i, B1, bf.f, lu, lf); hipBed(A, size); const th = i ? -1 : 1, hand = l / 0.62, lift = Math.min(0.055, Math.max(0, -wool() - bf.g)); let lies = 0;

                k7.copy(C).addScaledVector(ga, hand - l); a7.copy(ga).multiplyScalar(hand).addScaledVector(g3.set(0, 0, 1).applyQuaternion(QC), -lift).normalize(); o7.copy(gm).applyQuaternion(q7.setFromUnitVectors(ga, a7)); x7.crossVectors(a7, o7); c7.copy(k7).addScaledVector(a7, l - hand); const down = lift > 0 ? lower(A, i, size, c7, a7, o7) : 0; c7.addScaledVector(o7, -down); C.addScaledVector(o7, -down); w7.copy(c7).addScaledVector(a7, -l); e5.crossVectors(ga, gm);
                for (let k = 0; k < 6; k++) { const b = PALM[k], deep = FL?.palm[k] ?? b[2] * size, g = real.gap(e6.copy(c7).addScaledVector(a7, b[0] * l).addScaledVector(x7, th * b[1] * size).addScaledVector(o7, -deep), n5); lies += Math.min(0.03, Math.abs(g)) / 6; }
                for (let k = 0; k < 6; k++) { const q = REACH[k], fin = FL?.fingers[q[2]][q[3]] ?? 0.012 * size, g = real.gap(e6.copy(C).addScaledVector(ga, q[0] * l).addScaledVector(e5, th * q[1] * size).addScaledVector(gm, -fin), n5); lies += (g < 0 ? Math.min(0.04, -g) * 1.6 : Math.max(0, Math.min(0.04, g) - 0.008)) / 6; }
                lies += 0.7 * Math.max(0, real.rise(C, ga, e5, gm, 0.75 * l, 2.1 * l, 0.036 * size) + 0.011 * size - 0.016); real.focus(C, 9); const left = clears(T, elbowAt(A, i, w7, bf.f, lu, lf, e4), w7, size);
                return { cost: bf.own + 30 * Math.max(0, -wool() - left) + 60 * lies + 6 * Math.abs(up) + 3 * Math.abs(over), up, over, f: bf.f, g: left };
            }, (m, o) => o.over === m.over && Math.abs(Math.abs(o.up - m.up) - 0.024) < 1e-6, { up: -0.016, f: 1.05, g: 0, over: -0.08 }, () => 0);
        if (w < 0.08) { A.hu = b.up; A.ha = b.over; } else { const f = 1 - Math.exp(-step / 0.12); A.hu += (b.up - A.hu) * f; A.ha += (b.over - A.ha) * f; } return { ...b, up: A.hu, over: A.ha };
    };

    const byClip = (A, x) => { A.seen += (x - A.seen) * (1 - Math.exp(-step / (x > A.seen ? 0.08 : 0.19))); if (x <= 0 && A.seen < 0.002) A.seen = 0; return A.seen; };
    const goal = (A, i, T, ask, size, reach) => {
        const s = i ? -1 : 1; A.els = 0; A.hw = 0; let w = 0;

        if (A.left && ask.on !== A.left) A.left = null;
        if (A.left) { carrier(ask.on, i); w = ask.w; Wg.copy(A.cW).applyQuaternion(cq).add(cp); Gg.copy(cq).multiply(A.cG); A.el.copy(A.cE).applyQuaternion(cq); A.els = ask.on === 'crook' ? Math.pow(w, 0.33) : w; }
        else if ((ask.on === 'trunk' || ask.on === 'ribs' || ask.on === 'hip') && T.trunk) {

            if (!real) return 0; let B = GOAL[ask.on]; const lu = A.l.position.length(), lf = A.h.position.length(), hip = ask.on === 'hip', own = hip ? hipOf(A, i, T, B, size, reach, ask.w, lu, lf) : ask.on === 'ribs' ? ribsOf(A, i, T, B, size, reach, ask.w, lu, lf) : placeOf(A, i, T, B, ask.on, size, reach, lu, lf); if (hip) B = [B[0], B[1] + A.hu, B[2] + A.ha, B[3]]; if (own?.over) B = [B[0] + own.over, B[1], B[2], B[3]]; gn.set(-s * Math.sin(B[2] * D), 0, Math.cos(B[2] * D)).applyQuaternion(QC); if (!onTrunk(s, B, own?.up ?? 0, reach, size, hip)) return 0;
            gp.copy(A.mid).applyQuaternion(G).add(W); w = ask.w * (ask.sure ? 1 : byClip(A, smooth((GOAL.FAR - gp.distanceTo(C)) / (GOAL.FAR - GOAL.NEAR)))); if (w <= 0) return 0;
            if (hip) { ga.set(-s * 0.30, -0.42, 0.86).applyQuaternion(QC); hipBed(A, size); turnTo(i, ga, gp.copy(gm).negate(), Gg); Wg.copy(C).sub(gp.copy(A.mid).applyQuaternion(Gg)); A.el.set(0.9 * s, 0.10, -0.62).applyQuaternion(QC); } else { A.f0 = own.f; if (A.elw < 0.02) A.swing = own.f; along(A, i, B, A.swing, lu, lf, ask.on === 'ribs' ? 5 : 4); }
            A.els = w;
        } else if (ask.on === 'crook') {

            const o = i ? 'L' : 'R'; if (!real || !real.joint(Tt, `lowerarm_${o}`, o1) || !real.joint(Tt, `upperarm_${o}`, o2) || !(real.joint(Tt, `lowerarm_twist_02_${o}`, o3) ?? real.joint(Tt, `lowerarm_twist_01_${o}`, o3))) return 0; w = ask.w; g1.copy(o3).sub(o1).normalize(); gp.copy(o2).sub(o1).normalize(); const K = GOAL.crook; C.copy(o1).addScaledVector(g1, K[0] * reach).addScaledVector(gp, K[1] * reach); gn.set((K[2] - 0.10) * s, 0.20, 1).applyQuaternion(QC); gn.addScaledVector(gp, -0.8 * gn.dot(gp)).normalize(); C.addScaledVector(gn, 0.11);
            if (!real.near(Tt, C, 0.20, ARMS[1 - i], 4 + i)) return 0; for (let it = 0; it < 8; it++) { const g = real.gap(C, n5); if (g > 8) return 0; C.addScaledVector(gn, -(g - LAP.PALM * size) * 0.9); } gm.copy(n5); if (real.thick > 0.5) real.way(C, 0.085, gm);
            const lu = A.l.position.length(); gp.copy(lean0(s)).multiplyScalar(lu).add(S); ga.copy(C).sub(gp).normalize(); bed(A, size, 0.003, 22, false); turnTo(i, ga, gp.copy(gm).negate(), Gg); Wg.copy(C).sub(gp.copy(A.mid).applyQuaternion(Gg)); A.el.copy(lean0(s)); A.els = Math.pow(w, 0.33);
        } else if (ask.on === 'leg' && (legs[i].w > 0.3 || A.seen > 0)) {

            if (!real) return 0; const l = legs[i], m = (v, x) => v.set(s * x[0], x[1], x[2]).applyQuaternion(l.q); m(ga, T.a); m(gn, T.front); m(gp, T.out); { const t = clamp(gp.copy(A.mid).applyQuaternion(G).add(W).sub(l.at).dot(ga) / T.L, 0.66, 0.99) - (i ? 0.03 : 0.08); m(gp, T.out); C.copy(l.at).addScaledVector(ga, t * T.L); } C.addScaledVector(gp, (i ? 0.004 : 0.014) * size).addScaledVector(gn, 0.13);
            if (!real.near(Tt, C, 0.24, LEGS, 4 + i)) return 0; for (let it = 0; it < 8; it++) { const g = real.gap(C, n5); if (g > 8) return 0; C.addScaledVector(gn, -(g - LAP.PALM * size) * 0.9); } gm.copy(n5);
            const near = gp.copy(A.mid).applyQuaternion(G).add(W).distanceTo(C); w = ask.w * byClip(A, smooth((l.w - 0.3) / 0.6) * smooth((0.40 - near) / 0.20)); if (w <= 0) return 0;
            m(gp, T.out); ga.multiplyScalar(Math.cos((i ? 7 : 12) * D)).addScaledVector(gp, -Math.sin((i ? 7 : 12) * D)); bed(A, size, 0.007); turnTo(i, ga, gp.copy(gm).negate(), Gg); Wg.copy(C).sub(gp.copy(A.mid).applyQuaternion(Gg)); A.el.set((i ? 0.42 : 0.50) * s, -0.35, -0.80).applyQuaternion(hips.quaternion); A.els = w;

        } else if (ask.on === 'brow' && head && neck) {

            const lu = A.l.position.length(), lf = A.h.position.length(), hand = A.mid.length() / 0.62 * 2.06; HQ.copy(QC); if (round) HQ.multiply(RX(STANCE.NECK * round, half)); HQ.multiply(neck.quaternion); HP.copy(neck.position).applyQuaternion(QC).add(TC).add(gp.copy(head.position).applyQuaternion(HQ)); if (round) HQ.multiply(RX(-(STANCE.NECK + STANCE.BACK.spine_03 + STANCE.BACK.spine_04 + STANCE.BACK.spine_05) * round, half)); HQ.multiply(head.quaternion);
            C.set(s * A.brow.x, A.brow.y, A.brow.z).applyQuaternion(HQ).add(HP); gp.copy(A.mid).multiplyScalar(3.3).applyQuaternion(G).add(W); w = ask.w * byClip(A, smooth((GOAL.SALUTE[0] - gp.distanceTo(C)) / (GOAL.SALUTE[0] - GOAL.SALUTE[1]))); if (w <= 0) return 0;
            gn.copy(C).sub(S); const far = clamp(gn.length(), 0.05, lu + lf + hand - 1e-3), a = clamp((far * far + lu * lu - (lf + hand) ** 2) / (2 * far), -0.98 * lu, 0.98 * lu); gn.normalize(); gx.set(0.88 * s, 0.05, 0.47).applyQuaternion(QC); gx.addScaledVector(gn, -gx.dot(gn)).normalize(); gp.copy(S).addScaledVector(gn, a).addScaledVector(gx, Math.sqrt(lu * lu - a * a)); gn.copy(gx); ga.copy(C).sub(gp).normalize(); Wg.copy(C).addScaledVector(ga, -hand); gm.set(0.10 * s, -1, 0.40).applyQuaternion(QC); gm.addScaledVector(ga, -gm.dot(ga)).normalize(); turnTo(i, ga, gm, Gg); A.el.copy(gn); A.els = w * w;
        }

        if (w > 0) { A.hw = w; GH.copy(Gg); Wh.copy(Wg); W.lerp(Wg, w); if (ask.sure && GOAL.BOW[ask.on]) { const B = GOAL.BOW[ask.on]; W.addScaledVector(gn.set(B[0] * s, 0, B[1]).applyQuaternion(QC), B[2] * Math.sin(Math.PI * Math.pow(w, 1.1))); }

            { const L = 0.505 * reach, most = 0.93 * L, l = gn.copy(W).sub(S).length(); if (l > most) W.copy(S).addScaledVector(gn, (most + 0.045 * L * (1 - Math.exp((most - l) / (0.045 * L)))) / l); } G.slerp(Gg, w); } return w;
    };
    const o1 = V(), o2 = V(), o3 = V(), l0 = V(), l1 = V(), lean0 = (s) => l0.set(0.30 * s, -0.86, 0.46).normalize().applyQuaternion(QC);

    const e7 = V(), e8 = V(), e9 = V(), thumbs = [V(), V(), V(), V()], over = (A, i, lu, lf, size, dt, T) => {
        const O = arms[1 - i], s = i ? -1 : 1, el = (f) => { l1.set(0.66 * s, -0.22, 0.95).normalize().applyQuaternion(QC); A.el.copy(lean0(s)).lerp(l1, f).normalize(); e7.copy(W).sub(S); const l = clamp(e7.length(), 1e-4, lu + lf - 1e-5), a = (l * l + lu * lu - lf * lf) / (2 * l); e7.normalize(); e8.copy(A.el).addScaledVector(e7, -A.el.dot(e7)).normalize(); return E.copy(S).addScaledVector(e7, a).addScaledVector(e8, Math.sqrt(Math.max(0, lu * lu - a * a))); };
        const nt = O.ends.length === KNOTS.length ? 4 : 0; if (nt) { for (let k = 0; k < 3; k++) { z.copy(O.G); thumbs[k].copy(O.W); for (const b of O.ends[11 - k].path) { thumbs[k].add(e9.copy(b.position).applyQuaternion(z)); z.multiply(b.quaternion); } } thumbs[3].copy(thumbs[2]).multiplyScalar(1.95).addScaledVector(thumbs[1], -0.95); }
        const fore = T?.fore?.[0] ? T.fore : null; el(0.5); const chest = !!real && !!Tt && real.near(Tt, C.copy(E).lerp(W, 0.55), 0.26, 1, 2 + i) > 0, soft = chest ? wool() + 0.012 * real.thick : 0; let best = 0, most = -9, g0 = -9; for (let f = 0; f <= 1.001; f += 0.125) { el(f);
             e8.copy(W).sub(E); const L2 = e8.lengthSq(); let g = 9; for (let k = 0; k < 6 + nt; k++) { if (k < 6) e9.copy(O.mid).multiplyScalar(0.62 * k).applyQuaternion(O.G).add(O.W); else e9.copy(thumbs[k - 6]); const thick = (k < 6 ? 0.0135 : 0.006) * size, t = clamp(e7.copy(e9).sub(E).dot(e8) / L2, 0, 1); g = Math.min(g, e9.distanceTo(e7.copy(E).addScaledVector(e8, t)) - Math.max((0.043 - 0.017 * t) * size, (0.052 - 0.06 * t) * size, fore ? fore[0] + (fore[1] - fore[0]) * clamp((t - 0.55) / 0.25, -0.6, 1) : 0) - thick); const u = clamp(e7.copy(e9).sub(S).dot(e2.copy(E).sub(S)) / (lu * lu), 0, 1); g = Math.min(g, e9.distanceTo(e7.copy(S).addScaledVector(e2, u)) - Math.max(0.050 * size, fore ? 1.25 * fore[0] : 0) - thick); }
            if (chest) g = Math.min(g, clears(T, E, W, size) + soft);
             if (g > most) { most = g; best = f; } if (g > -0.002) { best = f > 0 ? f - 0.125 * clamp((g + 0.002) / (g - g0), 0, 1) : 0; break; } g0 = g; }
        A.swing += (best - A.swing) * (A.elw < 0.05 ? 1 : 1 - Math.exp(-dt / 0.10)); A.off = Math.abs(best - A.swing); el(A.swing);
    };

    let real = null, Tt = null, flesh = null; const LAID = { over: { reach: [16, 36, 14, 16], step: [7, 9, 7] }, round: { reach: [30, 44, 22, 14], step: [20, 26, 18], curl: [14, 16, 6] }, flat: { reach: [15, 16, 8, 12], step: [4, 5, 4] }, side: { reach: [18, 34, 20, 14], step: [11, 22, 15], back: 20, curl: [6, 8, 3], lift: true }, ribs: { reach: [18, 34, 20, 14], step: [11, 22, 15], back: 20, curl: [6, 8, 3] } };

    let turns = 0; const cq = Q(), cp = V(), QRB = Q(), TRB = V(), carrier = (on, i) => { if (on === 'leg') { cq.copy(legs[i].q); cp.copy(legs[i].at); } else if (on === 'hip') { cq.copy(hips.quaternion); cp.copy(hips.position); } else if (on === 'ribs') { cq.copy(QRB); cp.copy(TRB); } else { cq.copy(QC); cp.copy(TC); } }, again = (A) => { W.copy(A.cW).applyQuaternion(cq).add(cp); G.copy(cq).multiply(A.cG); A.el.copy(A.cE).applyQuaternion(cq); A.els = 1; A.hw = 1; GH.copy(G); Wh.copy(W); return 1; };
    const REST = { AFTER: 0.35, PATIENCE: 1.6, ASKS: 0.25, STILL: 0.0015, SHARE: 0.6, GONE: 0.012, RIDES: 0.045, TILTS: 13, LOST: 0.014, leg: 6, hip: 35 }, r1 = V(), r2 = V(), r3 = V(), rq = Q(), g6 = [0, 0, 0, 0, 0, 0];

    const FIT = (() => { let a = 0, x = 0, y = 0, xx = 0, xy = 0, yy = 0; for (const [u, w] of PALM) { a++; x += u; y -= w; xx += u * u; xy -= u * w; yy += w * w; } const A0 = xx * yy - xy * xy, A1 = xy * y - x * yy, A2 = x * xy - xx * y, d = a * A0 + x * A1 + y * A2; return [A0 / d, A1 / d, A2 / d, (a * yy - y * y) / d, (x * y - a * xy) / d, (a * xx - x * x) / d]; })();

    const meant = (A, i, ask) => { const on = ask.on; if (on === 'leg' || on === 'hip') { rq.copy(on === 'leg' ? legs[i].q : hips.quaternion).invert().multiply(on === 'leg' ? QC : legs[i].q); if (2 * Math.acos(Math.min(1, Math.abs(rq.dot(A.rel)))) > REST[on] * D) return false; } if (on === 'crook' || (ask.sure && on !== 'leg')) return true; carrier(on, i); r1.copy(A.mid).applyQuaternion(A.cG).add(A.cW).applyQuaternion(cq).add(cp); const far = r2.copy(A.mid).applyQuaternion(G).add(W).distanceTo(r1); return (on === 'leg' ? smooth((legs[i].w - 0.3) / 0.6) * smooth((0.40 - far) / 0.20) : smooth((GOAL.FAR - far) / (GOAL.FAR - GOAL.NEAR))) > 0.999; };
    const stays = (A, i, on, dt, size) => {
        A.due -= dt; if (A.due > 0) { if (A.due < 1.5 * dt) real.soon(); return true; } const r = flesh?.[i]?.r, deep = flesh?.[i]?.flesh?.palm; A.due = REST.ASKS; if (!r) return true; A.fresh = true;
        carrier(on, i); rq.copy(cq).multiply(A.cG); r1.copy(A.cW).applyQuaternion(cq).add(cp); real.near(Tt, r2.copy(A.mid).applyQuaternion(rq).add(r1), 0.17, on === 'ribs' ? BODY : BODY | ARMS[1 - i], i); if (!real.count) return false;
        for (let k = 0; k < 6; k++) { const b = PALM[k]; g6[k] = real.gap(r2.copy(A.mid).multiplyScalar(1 + b[0]).addScaledVector(r.across, -b[1] * size).addScaledVector(r.facing, deep ? deep[k] : b[2] * size).applyQuaternion(rq).add(r1), n5, true); } if (!A.g0) { A.g0 = g6.slice(); A.high = A.highF = null; A.cG0.copy(A.cG); }
        let s0 = 0, s1 = 0, s2 = 0, far = 0, odd = 0; for (let k = 0; k < 6; k++) { const e = (g6[k] -= A.g0[k]); s0 += e; s1 += e * PALM[k][0]; s2 -= e * PALM[k][1]; far = Math.max(far, Math.abs(e)); }

        let room = 9, tips = 9; if (on === 'hip') { const high = stands(A, size, r2.copy(A.mid).applyQuaternion(rq).add(r1), r3.copy(r.along).applyQuaternion(rq), ga.copy(r.facing).applyQuaternion(rq).negate()); if (A.high === null) A.high = Math.max(high, PRESSED[real.thick > 0.5 ? 1 : 0]); room = A.high - high; const under = real.rise(r2, r3, e5, ga, 0.75 * A.mid.length(), 2.1 * A.mid.length(), 0.036 * size) + 0.0105 * size; if (A.highF === null) A.highF = Math.max(under, 0.004); tips = (A.highF - under) / 2.4; }
        const a = FIT[0] * s0 + FIT[1] * s1 + FIT[2] * s2, b = FIT[1] * s0 + FIT[3] * s1 + FIT[4] * s2, c = FIT[2] * s0 + FIT[4] * s1 + FIT[5] * s2; for (let k = 0; k < 6; k++) odd = Math.max(odd, Math.abs(g6[k] - a - b * PALM[k][0] + c * PALM[k][1]));
        const go = Math.min(a, room, tips), bt = Math.min(b, tips); if (odd > REST.GONE || Math.abs(A.rode += REST.SHARE * go) > REST.RIDES) return false; if (far < REST.STILL && room > -REST.STILL && tips > -REST.STILL) return true;

        A.lost = far > REST.LOST ? A.lost + Math.min(dt, 0.1) : 0; if (A.lost > 0.2) { A.lost = 0; for (const k of [on + i, on + 'At' + i]) if (Tt.places?.[k]?.sure) Tt.places[k].sure = false; return false; }

        A.due = 0;
        r2.copy(A.mid).applyQuaternion(rq).add(r1).addScaledVector(r3.copy(r.facing).applyQuaternion(rq), REST.SHARE * go); r1.crossVectors(r.along, r.facing).multiplyScalar(bt / A.mid.length()).addScaledVector(r3.crossVectors(r.across, r.facing), c / size); const turn = r1.length(); if (turn > 1e-6) rq.multiply(z.setFromAxisAngle(r1.multiplyScalar(1 / turn), Math.min(REST.SHARE * turn, 4 * D)));

        cq.invert(); A.cG.copy(cq).multiply(rq); { const off = A.cG.angleTo(A.cG0); if (off > REST.TILTS * D) { z.copy(A.cG0).slerp(A.cG, REST.TILTS * D / off); A.cG.copy(z); } } rq.copy(cq).invert().multiply(A.cG); r2.sub(r3.copy(A.mid).applyQuaternion(rq)); A.cW.copy(r2).sub(cp).applyQuaternion(cq); return true;
    };

    const bones5 = back?.bones?.every(Boolean) ? back.bones : null, half = Q(), RX = (deg, to) => to.setFromAxisAngle(t1.set(1, 0, 0), deg * D), RY = (deg, to) => to.setFromAxisAngle(t1.set(0, 1, 0), deg * D), ONE = Q(); let round = 0;
    const asDrawn = () => {
        const [h0, s1, s3, s5] = chains[0], sp = back.split() ?? {}, a = sp.spine_02 ?? 0, b = sp.spine_04 ?? 0, on = (k, turn, share, deg) => { TC.add(v.copy(bones5[k].position).applyQuaternion(QC)); if (deg) QC.multiply(RX(deg, half)); QC.multiply(share === 1 ? turn : half.copy(ONE).slerp(turn, share)); }; round = clamp(back.round() || 0, 0, 1); const R = STANCE.BACK;
        QC.copy(h0.quaternion); TC.copy(h0.position); on(0, s1.quaternion, 1, 0); on(1, s3.quaternion, a, 0); on(2, s3.quaternion, 1 - a, R.spine_03 * round); QRB.copy(QC); TRB.copy(TC); on(3, s5.quaternion, b, R.spine_04 * round); on(4, s5.quaternion, 1 - b, R.spine_05 * round);
    };

    const place = (A, k, g, to) => { z.copy(g); to.set(0, 0, 0); for (const b of A.ends[k].path) { to.add(v.copy(b.position).applyQuaternion(z)); z.multiply(b.quaternion); } return to; };
    const run = (T, dt = 1 / 30, hangs = null, asks = null, hands = null, touch = null, surface = null) => {
        turns++; step = dt; real = touch && surface ? touch : null; Tt = surface; const far = !!touch?.far; flesh = hands?.hands ?? null;
        if (!T) return; let lap = false; const body = T.trunk; if (body) { const c = chains[0]; QC.identity(); TC.copy(c[0].position); for (let j = 0; j < c.length - 1; j++) { QC.multiply(c[j].quaternion); if (j === Math.max(0, c.length - 3)) { QRB.copy(QC); TRB.copy(TC); } if (j + 1 < c.length - 1) TC.add(v.copy(c[j + 1].position).applyQuaternion(QC)); } QT.copy(QC); TT.copy(TC); round = 0; if (bones5 && c.length === 5) asDrawn(); TP.copy(hips.position); CR[0] = body.pelvis[0]; CR[1] = body.pelvis[1]; CR[2] = body.pelvis[2]; for (let j = 1; j < c.length - 1; j++) { CR[0] += c[j].position.x; CR[1] += c[j].position.y; CR[2] += c[j].position.z; } } const k = 1 - Math.exp(-dt / LAP.EASE); for (const l of legs) { l.q.copy(hips.quaternion).multiply(l.b.quaternion); l.at.copy(l.b.position).applyQuaternion(hips.quaternion).add(hips.position); v.set(0, -1, 0).applyQuaternion(l.q); l.w = smooth((Math.acos(clamp(-v.y, -1, 1)) / D - LAP.FROM) / (LAP.FULL - LAP.FROM)); if (l.w > 0) lap = true; if (real) { real.moved(l === legs[0] ? 1 : 5, q.copy(l.q).multiply(z.copy(l.q0).invert()), l.at0, l.at); l.q0.copy(l.q); l.at0.copy(l.at); } } if (!asks && !lap && !body && arms.every((A) => A.way.lengthSq() < 1e-9)) { for (const A of arms) { A.way.set(0, 0, 0); A.to.set(0, 0, 0); } return; }
        for (let i = 0; i < 2; i++) {
            const A = arms[i], own = 1 - clamp(hangs?.[i] ?? 0, 0, 1), free = own < 2e-3 ? 0 : own; if (!A.u || !A.l || !A.h || A.chain.length < 2) continue; if (!lap && free <= 0 && A.way.lengthSq() < 1e-9 && A.push.lengthSq() < 1e-8 && !(asks?.[i]?.w > 0)) { A.way.set(0, 0, 0); A.to.set(0, 0, 0); A.push.set(0, 0, 0); A.hold = A.lies = A.still = 0; continue; }
            P.identity(); S.copy(A.chain[0].position); for (let j = 0; j < A.chain.length; j++) { P.multiply(A.chain[j].quaternion); S.add(v.copy((j + 1 < A.chain.length ? A.chain[j + 1] : A.u).position).applyQuaternion(P)); }
            if (body && bones5 && A.chain.length === 5) { const k = i ? 1 : -1, c = A.chain[4]; S.copy(TC).add(v.copy(c.position).applyQuaternion(QC)); P.copy(QC); if (round) P.multiply(RY(k * STANCE.SHOULDER * round, half)); P.multiply(c.quaternion); S.add(v.copy(A.u.position).applyQuaternion(P)); if (round) P.multiply(RX(-(STANCE.BACK.spine_03 + STANCE.BACK.spine_04 + STANCE.BACK.spine_05) * round, half)).multiply(RY(-k * STANCE.SHOULDER * round, half)); }
            U.copy(P).multiply(A.u.quaternion); E.copy(A.l.position).applyQuaternion(U); const lu = E.length(); E.add(S); F.copy(U).multiply(A.l.quaternion); W.copy(A.h.position).applyQuaternion(F); const lf = W.length(); W.add(E); G.copy(F).multiply(A.h.quaternion); W0.copy(W); v.copy(W).sub(S).normalize(); A.base.copy(E).sub(S); A.base.addScaledVector(v, -A.base.dot(v)); if (A.base.lengthSq() < 1e-6) { A.base.set(0, 0, -1).applyQuaternion(QC); A.base.addScaledVector(v, -A.base.dot(v)); } A.base.normalize();

            let c = 0; const size = lf / 0.245; for (const e of A.ends) { z.copy(G); d.set(0, 0, 0); for (const b of e.path) { d.add(v.copy(b.position).applyQuaternion(z)); z.multiply(b.quaternion); } pts[c].v.copy(d); pts[c].r = e.r * size; pts[c].f = c < A.knots ? 0 : 1; c++; } const FL = flesh?.[i];
            if (FL?.flesh && real) { const l = A.mid.length(); for (let k = 0; k < 6; k++) { const b = PALM[k], deep = FL.flesh.palm[k] - (GIVES[k] * size + A.sink) * A.lies, ball = 0.5 * (deep + 0.004); pts[c].v.copy(A.mid).multiplyScalar(1 + b[0]).addScaledVector(FL.r.across, -b[1] * size).addScaledVector(FL.r.facing, deep - ball).applyQuaternion(G); pts[c].r = ball + LAP.PRESS; pts[c].f = 0; c++; } for (const [k, q] of c > 17 ? TIPS : []) { pts[c].v.copy(pts[k].v).multiplyScalar(1.95).addScaledVector(pts[q].v, -0.95); pts[c].r = 0.0105 * size; pts[c].f = 1; c++; } }
            else for (const [k, f, r] of c > 2 ? [[0, 0.55, 0.014], [1, 0.45, 0.014], [2, 0.42, 0.017], [2, 0.12, 0.020]] : []) { pts[c].v.copy(pts[k].v).multiplyScalar(f); pts[c].r = r * size; pts[c].f = 0; c++; }
            A.h0.copy(A.h.quaternion); const ask = asks?.[i], G0 = GK.copy(G); A.els = 0; if (!ask || !(ask.w > 0)) A.seen = 0; const rests = !!real && !!ask && ask.w > 0.999 && A.still > REST.AFTER && A.on === ask.on && A.T === Tt && meant(A, i, ask) && (far || stays(A, i, ask.on, dt, size)); if (!ask || ask.go || !(ask.w > 0)) A.left = null; else if (!rests && ask.sure && ask.on !== 'brow' && A.still > REST.AFTER && A.on === ask.on && A.T === Tt) A.left = ask.on; if (!rests) { A.due = i ? 0.12 : 0; A.g0 = A.low0 = null; A.rode = A.lost = 0; if (A.still > REST.AFTER) A.still = 0; } if (rests) carrier(ask.on, i); const aimed = rests ? again(A, i) : ask && ask.w > 0 ? goal(A, i, T, ask, size, (lu + lf) / 0.505) : 0; const about = (c, r) => real.near(Tt, c, r, ask?.on === 'ribs' ? BODY : BODY | ARMS[1 - i], i); if (!rests) A.near = real && (free > 0 && !far || ask?.w > 0) ? about(C.copy(A.mid).applyQuaternion(G).add(W), 0.17) : 0; A.lies += ((ask && ask.on !== 'brow' ? aimed : 0) - A.lies) * k; if (aimed > 0) { B4.copy(G).multiply(G0.invert()); for (let j = 0; j < c; j++) pts[j].v.applyQuaternion(B4); } else B4.identity(); A.elw += (A.els - A.elw) * k;
            const out = (p, r) => { if (A.near > 0) { const g = real.gap(p, n); if (g < 8) return r - LAP.PRESS * 0.6 - g; } let h = lap ? deep(T, p, r) : 0; if (body && free > 0) { if (h > 0) x.copy(n); const g = free * inTrunk(body, p, r); if (g > h) h = g; else if (h > 0) n.copy(x); } return h; };
            if (!rests) for (let it = 0; it < 6; it++) {
                let most = 0; d.set(0, 0, 0); for (let k = 0; k < c; k++) { const h = out(v.copy(W).add(pts[k].v), pts[k].r) * (pts[k].f && A.near > 0 ? 1 - A.lies : 1); if (h > 0) { d.addScaledVector(n, h * h); if (h > most) most = h; } }

                const ly = ask?.on === 'leg' ? A.lies : ask && ask.on !== 'brow' ? 1 : 0; if (ly < 0.98) for (const [f, r0, r1] of [[0.55, 0.036, T.fore?.[0]], [0.8, 0.029, T.fore?.[1]]]) { const h = (out(v.copy(E).lerp(W, f), Math.max(r0 * size, r1 ?? 0)) - 0.02 * ly) / f * (1 - ly); if (h > 0) { d.addScaledVector(n, h * h); if (h > most) most = h; } }
                if (most < 2e-4 || d.lengthSq() < 1e-16) break; d.normalize(); const go = it ? most : most * most / (most + LAP.SOFT); W.addScaledVector(d, go); v.copy(W).sub(W0); if (!aimed && v.length() > LAP.MOST) W.copy(W0).add(v.setLength(LAP.MOST)); v.copy(W).sub(S); const l = v.length(), top = 0.998 * (lu + lf); if (l > top) W.copy(S).add(v.multiplyScalar(top / l));

                bend(A, lu, lf, false);
            }

            if ((ask?.on === 'trunk' || ask?.on === 'ribs') && aimed > 0 && real && !rests) {
                elbowAt(A, i, W, A.f0, lu, lf, E); real.near(Tt, C.copy(E).lerp(W, 0.55), 0.26, 1, 2 + i); let best = 1.3, most = -9;
                for (let f = A.f0; f < 1.36; f += 0.18) { const g = clears(T, elbowAt(A, i, W, f, lu, lf, E), W, size); if (g > most) { most = g; best = f; } if (g > -0.012) { best = f; break; } }
                A.swing += (best - A.swing) * (A.els > 0 && A.elw < 0.05 ? 1 : 1 - Math.exp(-dt / 0.12)); A.off = Math.abs(best - A.swing); elbowAt(A, i, W, A.swing, lu, lf, E); const soft = ask.on === 'ribs' ? wool() : 0.016; if (most < -soft) { const g = Math.min(ask.on === 'ribs' ? 0.055 : 0.02, -soft - most);

                    gp.copy(A.mid).multiplyScalar(1 / 0.62).applyQuaternion(G); e6.copy(gp).normalize(); gp.addScaledVector(gn.set(0, 0, 1).applyQuaternion(QC), -g * aimed); e5.copy(gp).normalize(); QC2.setFromUnitVectors(e6, e5); const far0 = A.mid.length() / 0.62; W.addScaledVector(e6, far0).addScaledVector(e5, -far0); G.premultiply(QC2); B4.premultiply(QC2); for (let j = 0; j < c; j++) pts[j].v.applyQuaternion(QC2);

                    const r = flesh?.[i]?.r; if (ask.on === 'ribs' && r) { gx.copy(r.facing).applyQuaternion(G).negate(); W.addScaledVector(gx, -aimed * lower(A, i, size, e7.copy(A.mid).applyQuaternion(G).add(W), g1.copy(r.along).applyQuaternion(G), gx)); } }
            }
            if (ask?.on === 'crook' && aimed > 0 && !rests) over(A, i, lu, lf, size, dt, T);
            if (!rests && !A.left) { const lies = aimed > 0.999 && A.lies > 0.99 && ask.on !== 'brow'; A.tries = lies ? A.tries + dt : 0; A.still = lies && (!(A.off > 0.03) && (!hands || hands.calm(i)) || A.tries > REST.PATIENCE) ? A.still + dt : 0; A.off = 0; A.on = ask?.on ?? null; if (A.still > 0) { A.T = Tt; carrier(ask.on, i); QC2.copy(cq).invert(); A.cW.copy(W).sub(cp).applyQuaternion(QC2); A.cG.copy(QC2).multiply(G); A.cE.copy(A.el).applyQuaternion(QC2); if (A.on === 'leg') A.rel.copy(legs[i].q).invert().multiply(QC); else if (A.on === 'hip') A.rel.copy(hips.quaternion).invert().multiply(legs[i].q); } }

            GP.copy(aimed > 0 ? G : GK.copy(F).multiply(A.h.quaternion)); v.copy(W).sub(W0); A.to.lerp(v, k); A.way.lerp(A.to, k); A.slow.slerp(B4, k); A.turn.slerp(A.slow, k); G.copy(F).multiply(A.h.quaternion).premultiply(A.turn); const moved = A.way.lengthSq() > 1e-9 || A.turn.w < 0.9999999 || A.elw > 1e-4; W.copy(W0).add(A.way); if (moved) bend(A, lu, lf, true);

            { const hw = aimed > 0 ? A.hw : 0; A.hs += (hw - A.hs) * k; if (hw > 0) { Wn.copy(W); W.copy(Wh); const e0 = A.elw; A.elw = Math.max(A.elw, 0.999); G.copy(GH); A.hh.copy(turnAt(A, lu, lf)); A.elw = e0; W.copy(Wn); G.copy(P).multiply(A.u.quaternion).multiply(A.l.quaternion).multiply(A.h.quaternion); bend(A, lu, lf, false); if (A.hs < 0.05) A.hq.copy(A.hh); else A.hq.slerp(A.hh, k); } const firm = Math.max(smooth((A.lies - 0.4) / 0.55), smooth((A.hs - 0.45) / 0.53), 1 - smooth(A.hs / 0.3)); if (A.hs > 1e-3 && firm < 1) { h9.copy(A.h0).slerp(A.hq, A.hs).slerp(A.h.quaternion, firm); A.h.quaternion.copy(h9); G.copy(P).multiply(A.u.quaternion).multiply(A.l.quaternion).multiply(h9); } }

            e9.set(0, 0, 0); if (!rests && moved && A.near > 0 && (aimed > 0 || free > 0.5) && about(C.copy(A.mid).applyQuaternion(G).add(W), 0.17)) { GP.invert().premultiply(G); for (let j = 0; j < c; j++) pts[j].v.applyQuaternion(GP); for (let it = 0; it < 5; it++) { let most = 0; for (let j = 0; j < c; j++) { const g = real.gap(v.copy(W).add(e9).add(pts[j].v), n5), h = g < 8 ? (pts[j].r - LAP.PRESS - g) * (pts[j].f ? 1 - A.lies : 1) : 0; if (h > most) { most = h; e6.copy(n5); } } if (most < 5e-4) break; e9.addScaledVector(e6, most); } }
            if (!rests) A.push.lerp(e9, 1 - Math.exp(-dt / (e9.lengthSq() > A.push.lengthSq() ? 0.025 : 0.10))); if (A.push.lengthSq() > 1e-9) { W.add(A.push); bend(A, lu, lf, true); }
            A.W.copy(W);
            A.hold += (smooth(Math.max(A.lies, Math.sqrt(Math.max(A.way.lengthSq(), A.push.lengthSq())) / 0.008)) - A.hold) * (1 - Math.exp(-dt / 0.08)); if (A.hold < 0.004) A.hold = 0;
            A.E.copy(E); A.S.copy(S); A.G.copy(G); A.known = true; A.c0.copy(A.chain.at(-1).quaternion);

            const fresh = A.fresh; A.fresh = false; if (hands && rests && !(A.fing > 0)) { hands.again(i); if (fresh && !far && real.count && (ask.on === 'hip' || ask.on === 'trunk' || ask.on === 'ribs') && A.ends.length === KNOTS.length) { let low = 9; for (const [a, b] of TIPS) { place(A, a, G, e6); place(A, b, G, e5); low = Math.min(low, real.gap(e6.multiplyScalar(1.95).addScaledVector(e5, -0.95).add(W), n5) - 0.0055 * size); } if (A.low0 === null) A.low0 = Math.min(low, 0.006); else if (low < A.low0 - 0.002) { A.fing = 0.5; A.low0 = null; } } }
            else if (hands && (rests || A.near > 0)) { A.fing = rests ? A.fing - dt : 0; about(C.copy(A.mid).multiplyScalar(1.5).applyQuaternion(G).add(W), 0.17); const fold = 0.0015 * real.cloth + 0.0045 * real.thick;
                hands.settle(i, W, G, (p) => real.gap(p, n5) - fold, (c, r) => real.focus(c, r), A.lies, ask?.on === 'leg' ? LAID.over : ask?.on === 'crook' ? LAID.round : ask?.on === 'hip' ? LAID.side : ask?.on === 'ribs' ? LAID.ribs : LAID.flat);  }
        }
    };

    const kS = [V(), V()], kP = [Q(), Q()], kq = Q(), kv = V(), frames = (A, i, turn) => { const c = A.chain[4], k = i ? 1 : -1, R = STANCE.BACK; kP[0].copy(QT).multiply(turn); kS[0].copy(c.position).applyQuaternion(QT).add(TT).add(kv.copy(A.u.position).applyQuaternion(kP[0])); kP[1].copy(QC).multiply(RY(k * STANCE.SHOULDER * round, half)).multiply(turn); kS[1].copy(c.position).applyQuaternion(QC).add(TC).add(kv.copy(A.u.position).applyQuaternion(kP[1])); kP[1].multiply(RX(-(R.spine_03 + R.spine_04 + R.spine_05) * round, half)).multiply(RY(-k * STANCE.SHOULDER * round, half)); };
    run.keep = (i, W, G, root) => { const A = arms[i]; if (!round || !A.known || A.chain.length !== 5) return; const M = root.matrixWorld, go = (a, b) => { W.sub(kS[a]).applyQuaternion(q.copy(kP[a]).invert()).applyQuaternion(kP[b]).add(kS[b]); G.premultiply(q).premultiply(kP[b]); }; W.applyMatrix4(M1.copy(M).invert()); G.premultiply(kq.setFromRotationMatrix(M1)); frames(A, i, A.c0); go(0, 1); frames(A, i, A.chain[4].quaternion); go(1, 0); W.applyMatrix4(M); G.premultiply(kq.invert()); };
    run.brow = (x, y, z) => { for (const A of arms) A.brow.set(x, y, z); };
    run.lying = (i) => arms[i].lies > 0.02;
    run.holds = (i) => (arms[i].hold > 0.996 ? 1 : arms[i].hold);
    return run;

    function byOutside(A, x) { const s = A === arms[1] ? -1 : 1; w4.set(0.86 * s, -0.42, -0.28).applyQuaternion(QC); w4.addScaledVector(w1, -w4.dot(w1)).normalize(); const c = x.dot(w4); return Math.atan2(e1.crossVectors(w1, w4).dot(x), c); }

    function bend(A, lu, lf, write) {
        const U1 = q.copy(P).multiply(A.u.quaternion), e = x.copy(A.l.position).applyQuaternion(U1), F1 = z.copy(U1).multiply(A.l.quaternion), f = v.copy(A.h.position).applyQuaternion(F1); n.crossVectors(e, f); if (n.lengthSq() < 1e-8) n.set(0, 1, 0).applyQuaternion(F1); n.normalize();
        w1.copy(W).sub(S); const d_ = clamp(w1.length(), Math.abs(lu - lf) + 1e-4, lu + lf - 1e-5); w1.normalize(); const a = (d_ * d_ + lu * lu - lf * lf) / (2 * d_), h = Math.sqrt(Math.max(0, lu * lu - a * a)); w2.copy(e).addScaledVector(w1, -e.dot(w1)); if (w2.lengthSq() < 1e-8) w2.crossVectors(w1, n); w2.normalize(); if (A.elw > 1e-4) { nearest.copy(w2); w2.copy(A.base).applyQuaternion(QC2.setFromUnitVectors(w4.copy(W0).sub(S).normalize(), w1)); w2.addScaledVector(w1, -w2.dot(w1)).normalize(); { const g = smooth(A.elw / 0.2); if (g < 1) w2.multiplyScalar(g).addScaledVector(nearest, 1 - g).normalize(); } w3.copy(A.el).addScaledVector(w1, -A.el.dot(w1)); const far = w3.length(); if (far > 1e-3) { let f = byOutside(A, w3) - byOutside(A, w2); w4.crossVectors(w1, w2); f *= A.elw * smooth(far / 0.35); if (A.asked) {} else if (write && A.fAt !== turns) { A.fAt = turns; A.f += (f - A.f) * (1 - Math.exp(-step / 0.05)); } if (A.fAt === turns && !A.asked) f = A.f; w2.multiplyScalar(Math.cos(f)).addScaledVector(w4, Math.sin(f)); } } else if (write) A.f = 0;
        w3.copy(w1).multiplyScalar(a).addScaledVector(w2, h); E.copy(S).add(w3); if (!write) return;
        w4.copy(w1).multiplyScalar(d_).sub(w3); n3.crossVectors(w3, w4); { const st = n3.length() / (lu * lf); if (st < 0.05) { n3.normalize(); if (n3.dot(n) < 0) n3.negate(); n3.lerp(n, 1 - st / 0.05); } } n3.normalize();
        const U2 = about(e, n, w3, n3, QA).multiply(U1), F2 = about(f, n, w4, n3, QB).multiply(F1); A.u.quaternion.copy(P).invert().multiply(U2); A.l.quaternion.copy(U2).invert().multiply(F2); A.h.quaternion.copy(F2).invert().multiply(G);
    }

    function turnAt(A, lu, lf) { const f0 = A.f, at0 = A.fAt; keepU.copy(A.u.quaternion); keepL.copy(A.l.quaternion); keepH.copy(A.h.quaternion); A.asked = true; bend(A, lu, lf, true); A.asked = false; A.f = f0; A.fAt = at0; keepR.copy(A.h.quaternion); A.u.quaternion.copy(keepU); A.l.quaternion.copy(keepL); A.h.quaternion.copy(keepH); return keepR; }

    function about(l0, h0, l1, h1, to) { b1.copy(l0).normalize(); b2.crossVectors(b1, h0).normalize(); M1.makeBasis(b1, b2, b3.crossVectors(b1, b2)); QC2.setFromRotationMatrix(M1); b1.copy(l1).normalize(); b2.crossVectors(b1, h1).normalize(); M1.makeBasis(b1, b2, b3.crossVectors(b1, b2)); return to.setFromRotationMatrix(M1).multiply(QC2.invert()); }
}
