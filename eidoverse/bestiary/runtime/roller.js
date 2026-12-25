// roller.js: HOW AN ANIMAL MOVES THAT WALKS ON ITS HIND LEGS AND ROLLS INTO A BALL. A coat of stiff plates over a back of many joints: the flanks have joints of their own that answer to the bend of the back, so that the plates
// fan round the ball's axis and never cut; breast and belly draw in. First worn by the ground pangolin; another one brings its own numbers (the glb's extras.bestiary.motion.roller) and the same joint names.
//
//   const c = await Bestiary.create({ species: 'ground_pangolin' });
//   c.speed(0.22);                               // m/s of the living animal (he walks at 0.1 .. 0.35), on his hind legs, forepaws folded under the breast, now and then one touches the ground
//   c.animal.look(30, -10, { in: .8 });           // degrees: + left, + down
//   c.animal.sniff(1);   c.animal.dig(3);         // nose at the ground, 0 .. 1; scratches with both forepaws for so many seconds
//   c.animal.tongue(1, { in: .3 });               // the long tongue: 0 in, 1 out as far as it goes (12 cm beyond the lips);   c.animal.jaw(3) (a small slit: 3 degrees, 4 mm, at most);   c.animal.blink();   c.animal.lids(1)
//   c.animal.roll();   c.animal.open();           // a start, the head between the hind legs, the tail over the face, down on his side; open again slowly, with a look before he trusts it.   roll({ to: .5 }) only half
//   create({ life: { schedule: [[0, { look: [20, 0], in: 1 }], [3, { roll: 1 }], [9, { open: 1 }]] }, walk: { schedule: [[0, 0, 0], [1, 0.22, 0]] } })
//
// EVERYTHING IS A FUNCTION OF TIME: the clock and the feet are worked out on one fixed grid from 0 and kept, so a picture reached by a jump is the picture reached step by step; a command changes only what comes after it.
// THE FRAME: millimetres of the living animal, x his left, y up, z forward, the ground y 0. A turn about x is + when the nose goes down, about y + to his left, about z + when his left side rises.
//   PARTS OF THE FILE: 1 small tools  2 the pose from its numbers  3 the clock and the feet  4 a leg on its foot  5 his life  6 all of it at a time t  7 the engine's case
import { gaitScheduler, hash01 } from './locomotion.js';
import { keptRows } from './kept_rows.js';

// ================================================================================================================================ 1 SMALL TOOLS (3 x 3 turns as nine numbers, rows first)
const RAD = Math.PI / 180, TAU = 2 * Math.PI;
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a + (b - a) * t;
const I3 = () => [1, 0, 0, 0, 1, 0, 0, 0, 1];
const mul = (a, b) => [a[0] * b[0] + a[1] * b[3] + a[2] * b[6], a[0] * b[1] + a[1] * b[4] + a[2] * b[7], a[0] * b[2] + a[1] * b[5] + a[2] * b[8],
    a[3] * b[0] + a[4] * b[3] + a[5] * b[6], a[3] * b[1] + a[4] * b[4] + a[5] * b[7], a[3] * b[2] + a[4] * b[5] + a[5] * b[8],
    a[6] * b[0] + a[7] * b[3] + a[8] * b[6], a[6] * b[1] + a[7] * b[4] + a[8] * b[7], a[6] * b[2] + a[7] * b[5] + a[8] * b[8]];
const tr = (a) => [a[0], a[3], a[6], a[1], a[4], a[7], a[2], a[5], a[8]];
const app = (a, v) => [a[0] * v[0] + a[1] * v[1] + a[2] * v[2], a[3] * v[0] + a[4] * v[1] + a[5] * v[2], a[6] * v[0] + a[7] * v[1] + a[8] * v[2]];
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], sc = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len = (a) => Math.sqrt(dot(a, a)), unit = (a) => sc(a, 1 / Math.max(len(a), 1e-12));
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const rot = (ax, deg) => {
    const [x, y, z] = unit(ax), a = deg * RAD, c = Math.cos(a), s = Math.sin(a), C = 1 - c;
    return [c + x * x * C, x * y * C - z * s, x * z * C + y * s, y * x * C + z * s, c + y * y * C, y * z * C - x * s, z * x * C - y * s, z * y * C + x * s, c + z * z * C];
};
const quat = (m) => {
    const t = m[0] + m[4] + m[8];
    if (t > 0) { const s = Math.sqrt(t + 1) * 2; return [(m[7] - m[5]) / s, (m[2] - m[6]) / s, (m[3] - m[1]) / s, 0.25 * s]; }
    if (m[0] > m[4] && m[0] > m[8]) { const s = Math.sqrt(1 + m[0] - m[4] - m[8]) * 2; return [0.25 * s, (m[1] + m[3]) / s, (m[2] + m[6]) / s, (m[7] - m[5]) / s]; }
    if (m[4] > m[8]) { const s = Math.sqrt(1 + m[4] - m[0] - m[8]) * 2; return [(m[1] + m[3]) / s, 0.25 * s, (m[5] + m[7]) / s, (m[2] - m[6]) / s]; }
    const s = Math.sqrt(1 + m[8] - m[0] - m[4]) * 2; return [(m[2] + m[6]) / s, (m[5] + m[7]) / s, 0.25 * s, (m[3] - m[1]) / s];
};
const mat = ([x, y, z, w]) => [1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w), 2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w), 2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)];
// two turns blended (the short way)
const blend = (A, B, k) => {
    if (k <= 0) return A;
    if (k >= 1) return B;
    const a = quat(A), b = quat(B); let d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3];
    if (d < 0) { d = -d; for (let i = 0; i < 4; i++) b[i] = -b[i]; }
    let p = 1 - k, q = k;
    if (d < 0.9995) { const o = Math.acos(d), s = Math.sin(o); p = Math.sin((1 - k) * o) / s; q = Math.sin(k * o) / s; }
    const r = a.map((v, i) => p * v + q * b[i]), n = Math.hypot(...r);
    return mat(r.map((v) => v / n));
};
// a smooth line through a few points that never overshoots, rows of numbers over x
function through(X, Y) {
    const n = X.length, D = Y[0].map((_, c) => {
        const h = [], g = [], m = [];
        for (let i = 0; i < n - 1; i++) { h.push(X[i + 1] - X[i]); g.push((Y[i + 1][c] - Y[i][c]) / h[i]); }
        for (let i = 1; i < n - 1; i++) { const a = 2 * h[i] + h[i - 1], b = h[i] + 2 * h[i - 1]; m[i] = g[i - 1] * g[i] <= 0 ? 0 : (a + b) / (a / g[i - 1] + b / g[i]); }
        const end = (h0, h1, g0, g1) => { let v = ((2 * h0 + h1) * g0 - h0 * g1) / (h0 + h1); if (Math.sign(v) !== Math.sign(g0)) v = 0; else if (Math.sign(g0) !== Math.sign(g1) && Math.abs(v) > 3 * Math.abs(g0)) v = 3 * g0; return v; };
        if (n > 2) { m[0] = end(h[0], h[1], g[0], g[1]); m[n - 1] = end(h[n - 2], h[n - 3], g[n - 2], g[n - 3]); } else m[0] = m[1] = g[0];
        return m;
    });
    return (x) => {
        x = clamp(x, X[0], X[n - 1]);
        let i = 0;
        while (i < n - 2 && x > X[i + 1]) i++;
        const h = X[i + 1] - X[i], t = (x - X[i]) / h, t2 = t * t, t3 = t2 * t;
        return Y[0].map((_, c) => (2 * t3 - 3 * t2 + 1) * Y[i][c] + (t3 - 2 * t2 + t) * h * D[c][i] + (3 * t2 - 2 * t3) * Y[i + 1][c] + (t3 - t2) * h * D[c][i + 1]);
    };
}
const line = (X, Y) => (x) => { let i = 0; while (i < X.length - 2 && x > X[i + 1]) i++; const t = clamp((x - X[i]) / (X[i + 1] - X[i]), 0, 1); return Y[i] + (Y[i + 1] - Y[i]) * t; };

// ================================================================================================================================ 2 THE POSE FROM ITS NUMBERS
// N.joints [[name, parent's number, x, y, z], ...] parents first; pose(q) -> { R, O, K, S } of every joint in the frame of the root (K how large it stands, S what a breast or belly joint draws in)
export function rollerRig(N) {
    const names = N.joints.map((j) => j[0]), parent = N.joints.map((j) => j[1]), rest = N.joints.map((j) => j.slice(2)), ix = new Map(names.map((n, i) => [n, i])), kids = names.map(() => []);
    parent.forEach((p, i) => { if (p >= 0) kids[p].push(i); });
    const SD = [['L', 1], ['R', -1]], many = (v, m) => (Array.isArray(v) ? v : Array(m).fill((v ?? 0) / m));
    const X = (d) => rot([1, 0, 0], d), Y = (d) => rot([0, 1, 0], d), Z = (d) => rot([0, 0, 1], d);
    const LIMB = {};
    for (const [sd] of SD) for (const [kind, js] of [['arm', ['humerus', 'radius', 'carpus']], ['leg', ['femur', 'tibia', 'tarsus']]]) {
        const [A, B, C] = js.map((n) => rest[ix.get(`${n}_${sd}`)]), u = unit(sub(B, A)), l = unit(sub(C, B));
        LIMB[kind + sd] = { js: js.map((n) => `${n}_${sd}`), u, l, hinge: unit(cross(u, l)), curl: unit(cross(sub(C, B), [0, 1, 0])) };
    }
    // the tongue: drawn in it lies down the throat; put out, every joint goes along its own way, past the lips forward and down
    const TW = N.tongue, TJ = TW ? TW.joints.map((n) => ix.get(n)) : [], TP = TW ? TW.way : [], TS = [0];
    for (let i = 1; i < TP.length; i++) TS.push(TS[i - 1] + len(sub(TP[i], TP[i - 1])));
    const lips = TS.at(-1), out = TW ? unit(sub(TP.at(-1), TP.at(-2))) : [0, 0, 1], side = [1, 0, 0], low = TW ? unit(cross(side, out)) : [0, -1, 0];
    // (put out it must pass under the upper lip: the front of its way lies lower than the tongue at rest; drop: mm for each point of the way)
    const DR = TW?.drop ?? TP.map(() => 0);
    const way = (s, bend, swing, k) => {
        if (s <= lips) { let i = 0; while (i < TS.length - 2 && s > TS[i + 1]) i++; const t = (s - TS[i]) / (TS[i + 1] - TS[i]); return add(add(TP[i], sc(sub(TP[i + 1], TP[i]), t)), sc(low, k * mix(DR[i], DR[i + 1], t))); }
        // past the lips it hangs in a bow: bend = degrees it has turned down 100 mm out, swing = to his left
        const x = s - lips, b = bend * RAD / 100, a = b * x, fw = Math.abs(b) < 1e-6 ? x : Math.sin(a) / b, dn = Math.abs(b) < 1e-6 ? 0 : (1 - Math.cos(a)) / b, w = swing * RAD * x * x / 200;
        return add(TP.at(-1), add(add(sc(out, fw), sc(low, dn + k * DR.at(-1))), sc(side, w)));
    };
    function pose(q) {
        const own = new Map(), bk = many(q.back, 6), bs = many(q.back_side, 6), br = many(q.back_roll, 6), nk = many(q.neck, 3), ns = many(q.neck_side, 3), h = q.head ?? {}, tl = many(q.tail, 10), ts = many(q.tail_side, 10), tr_ = many(q.tail_roll, 10);
        N.back.forEach((n, i) => own.set(n, [mul(mul(Y(bs[i]), X(bk[i])), Z(br[i])), null]));
        N.neck.forEach((n, i) => own.set(n, [mul(Y(ns[i]), X(nk[i])), null]));
        own.set('head', [mul(mul(Y(h.yaw ?? 0), X(h.pitch ?? 0)), Z(h.roll ?? 0)), null]);
        own.set('jaw', [X(q.jaw ?? 0), null]);
        N.tail.forEach((n, i) => own.set(n, [mul(mul(Y(-ts[i]), X(-tl[i])), Z(tr_[i])), null]));
        const size = new Map();
        for (const [sd, k] of SD) {
            for (const kind of ['arm', 'leg']) {
                const v = q[`${kind}_${sd}`] ?? {}, L = LIMB[kind + sd], [a, b, c] = L.js, shift = [-k * (v.in ?? 0), v.up ?? 0, v.fore ?? 0];
                if (kind === 'arm') own.set(`scapula_${sd}`, [mul(Z(k * (v.blade ?? 0)), X(-(v.girdle ?? 0))), shift]);
                own.set(a, [mul(mul(X(-(v.swing ?? 0)), Z(k * (v.lift ?? 0))), rot(L.u, (v.spin ?? 0) * k)), kind === 'leg' ? shift : null]);
                own.set(b, [rot(L.hinge, v.bend ?? 0), null]);
                own.set(c, [mul(rot(L.hinge, v.hand ?? 0), rot(L.l, (v.turn ?? 0) * k)), null]);
                if (kind === 'arm') for (const d of '234') own.set(`f_digit${d}_0_${sd}`, [rot(L.curl, -(v.claws ?? 0)), null]);
                size.set(a, v.size ?? 1);
            }
            const [lu, ll] = q.lids ?? [0, 0], e = q.eye ?? [0, 0], ax = [N.eye[0] * k, N.eye[1], N.eye[2]];
            own.set(`lid_up_${sd}`, [rot(ax, -lu * k), null]); own.set(`lid_lo_${sd}`, [rot(ax, ll * k), null]);
            own.set(`eye_${sd}`, [mul(Y(e[0]), X(-e[1])), null]);
        }
        // the flanks answer to the bend of their piece of the back
        const turn = new Map([...N.back.map((n, i) => [n, bk[i]]), ...N.neck.map((n, i) => [n, nk[i]]), ['head', h.pitch ?? 0], ['tail_0', tl[0]]]), fl = q.flank ?? 1;
        for (const f of N.flanks) {
            const a = fl * clamp(0.5 * (turn.get(f.front) + turn.get(f.rear)) / f.bend, 0, 1.15), [o, st, x, y, sp] = f.on;
            for (const [sd, k] of SD) own.set(`flank_${f.piece}_${sd}`, [mul(mul(Z(k * o * a), Y(-k * st * a)), X(sp * a)), [k * x * a, y * a, 0]]);
        }
        const S = names.map(() => null), breath = q.breath ?? 0;
        for (const [n, v, b] of [['breath_chest', q.chest ?? 0, breath], ['breath_belly', q.belly ?? 0, 0.8 * breath]]) {
            const D = N.drawn[n];
            own.set(n, [I3(), [0, D[0] * v, D[1] * v]]); S[ix.get(n)] = [(1 - D[2] * v) * (1 + 0.035 * b), (1 - 0.35 * v) * (1 + 0.05 * b), 1];
        }
        const base = mul(mul(Y(q.yaw ?? 0), X(q.pitch ?? 0)), Z(q.roll ?? 0)), at = q.at ?? [0, 0, 0];
        const R = names.map(I3), O = rest.map((p) => p.slice()), K = names.map(() => 1);
        names.forEach((n, i) => {
            const p = parent[i];
            if (p < 0) return;
            if (n === 'pelvis') { R[i] = base; O[i] = add(rest[i], at); return; }
            const o = own.get(n);
            K[i] = K[p] * (size.get(n) ?? 1);
            O[i] = add(O[p], sc(app(R[p], o && o[1] ? add(sub(rest[i], rest[p]), o[1]) : sub(rest[i], rest[p])), K[p]));
            R[i] = o ? mul(R[p], o[0]) : R[p];
        });
        if (TJ.length && (q.tongue ?? 0) > 0) {
            const hd = ix.get('head'), e = q.tongue * TW.reach, bend = TW.bend + (q.tongueBend ?? 0), sw = q.tongueSwing ?? 0, dk = ss(0, 0.10, q.tongue), S_ = [...TJ.map((_, i) => TS[i] + e), TS[TJ.length] + e], world = (p) => add(O[hd], app(R[hd], sub(p, rest[hd])));
            let pts = S_.map((s) => world(way(s, bend, sw, dk)));
            // where it would go into the ground it turns forward and slides along it
            const L0 = world(add(TP.at(-1), sc(low, dk * DR.at(-1)))), dir = app(R[hd], out), dip = Math.asin(clamp(-dir[1], -1, 1)), tip = pts.at(-1)[1], k = 1 - ss(-4, 10, tip);
            if (k > 0 && dip > 0.05) {
                const Rr = clamp((L0[1] - 3.0) / Math.max(1 - Math.cos(dip), 1e-3), 6, 300), flat = unit([dir[0], 0, dir[2]]), left = [flat[2], 0, -flat[0]];
                const along = (s) => { if (s <= lips) return world(way(s, bend, sw, dk)); const x = s - lips, a = Math.min(x / Rr, dip), over = Math.max(x - Rr * dip, 0), fw = Rr * (Math.sin(dip) - Math.sin(dip - a)), dn = Rr * (Math.cos(dip - a) - Math.cos(dip)); return add(add(add(L0, sc(flat, fw + over)), [0, -dn, 0]), sc(left, sw * RAD * x * x / 200)); };
                pts = pts.map((p, i) => { const g = along(S_[i]); return add(sc(p, 1 - k), sc(g, k)); });
            }
            TJ.forEach((j, i) => {
                const d0 = app(R[hd], unit(sub(TP[i + 1], TP[i]))), d1 = unit(sub(pts[i + 1], pts[i])), ax = cross(d0, d1), s = len(ax);
                O[j] = pts[i]; R[j] = mul(s < 1e-7 ? I3() : rot(ax, Math.atan2(s, dot(d0, d1)) / RAD), R[hd]);
            });
        }
        return { R, O, K, S };
    }
    // a joint and all that hangs on it set anew: turn and place in the root's frame
    function set(P, i, Ri, Oi) {
        P.R[i] = Ri; if (Oi) P.O[i] = Oi;
        for (const c of kids[i]) { P.O[c] = add(P.O[i], sc(app(Ri, sub(rest[c], rest[i])), P.K[i])); set(P, c, Ri, null); }
    }
    return { names, parent, rest, ix, pose, set, N };
}

// ================================================================================================================================ 3 THE CLOCK AND THE FEET
// path: { DT, integrate(t) -> { X, Z, TH, n } } in the file's own metres; mm: millimetres of the animal in one of those
export function stepsOf(path, legs, G, mm, seed = 1) {
    const DT = path.DT, rows = keptRows(() => first(), (i, p) => step(i, p));          // one row a step: { c, f, v, om, omv, owe, feet: [{ x, z, th, y, s, from, to, lo, sw }] }. (the last seconds of them; an hour of all of them was half a gigabyte)
    let S = null;
    // (the way: sample i in its page (locomotion.js, way()), or in one long row)
    const along = path.way ?? path.integrate, rowOf = (i) => (S.page ? S.page(i) : S), inRow = (i) => (S.page ? i & 1023 : i);
    const bodyAt = (t) => { const u = clamp(t / DT, 0, S.n - 1), i = Math.min(S.n - 2, Math.floor(u)), f = u - i, P = rowOf(i), j = inRow(i), a = (A) => A[j] + (A[j + 1] - A[j]) * f; return { x: a(P.X) * mm, z: a(P.Z) * mm, th: a(P.TH) }; };
    const speedAt = (t) => { const i = clamp(Math.floor(t / DT), 0, S.n - 2), P = rowOf(i), j = inRow(i); return { v: Math.hypot(P.X[j + 1] - P.X[j], P.Z[j + 1] - P.Z[j]) * mm / DT, w: Math.abs(P.TH[j + 1] - P.TH[j]) / DT }; };
    const put = (b, x, z) => { const c = Math.cos(b.th), s = Math.sin(b.th); return { x: b.x + x * c + z * s, z: b.z - x * s + z * c, th: b.th }; };
    // where a foot comes down: the body stands over it when half its time on the ground has gone; standing still it stands at home
    const ground = (L, td, f, k) => {
        const tm = td + 0.5 * G.duty / Math.max(f, 0.05), m = ss(2, 14, speedAt(tm).v + 60 * speedAt(tm).w), a = put(bodyAt(tm), mix(L.home[0], L.walk[0], m), mix(L.home[1], L.walk[1], m)), b0 = bodyAt(td), h = put(b0, mix(L.home[0], L.walk[0], m), mix(L.home[1], L.walk[1], m));
        const s = Math.sin(b0.th), c = Math.cos(b0.th), over = (a.x - h.x) * s + (a.z - h.z) * c - L.ahead;                           // never farther ahead than the leg reaches
        if (over > 0) { a.x -= over * s; a.z -= over * c; }
        const e = hash01(k * 13 + 5 * L.i + 1, seed) - 0.5, g = hash01(k * 29 + 7 * L.i + 3, seed) - 0.5;                              // no two steps are quite alike
        a.x += m * (2 * e * G.wander[0] * c + 2 * g * G.wander[1] * s); a.z += m * (-2 * e * G.wander[0] * s + 2 * g * G.wander[1] * c); a.th += m * e * G.wander[2] * RAD;
        return a;
    };
    const first = () => ({ c: 0, f: 0, v: 0, om: 0, omv: 0, owe: 0, on: 0, fs: G.settle, feet: legs.map((L) => { const p = put(bodyAt(0), L.home[0], L.home[1]); return { x: p.x, z: p.z, th: p.th, y: 0, s: 0.4, from: null, to: null, u: 0, n: 0 }; }) });
    function step(i, p) {
        const t = i * DT, { v, w } = speedAt(t), go = v + G.radius * w, r = { feet: null };
        let f = go / (G.stride[0] + G.stride[1] * go / 1000), c0 = p.c;
        r.on = p.on;
        if (go > 1) {
            // from a stand he starts just before a lift, and his first steps are short and quick: all four feet stood at home, none may be left behind
            if (p.f === 0) { c0 = Math.floor(p.c) + G.begin; r.on = 0; }
            f *= 1 + G.quick * (1 - ss(0.45, 1.0, r.on));
            r.owe = 1.02; r.fs = Math.max(f, G.settle);
        } else { r.owe = p.owe; r.fs = p.fs; f = 0; if (p.owe > 0) { f = Math.min(Math.max(r.fs, G.settle), p.owe / DT); r.owe = p.owe - f * DT; } }
        r.f = f; r.v = go; r.c = c0 + f * DT; r.on += f * DT;
        const goal = go > 1 ? clamp(0.45 + 0.55 * go / G.easy, 0, 1) : 0, k = 3.2;
        r.omv = p.omv + DT * (k * k * (goal - p.om) - 2 * k * p.omv); r.om = p.om + DT * r.omv;
        r.feet = legs.map((L, j) => {
            const a = p.feet[j], b0 = c0 - L.td, b1 = r.c - L.td, ph = b1 - Math.floor(b1), q = { ...a };
            if (!a.from) {
                q.s = clamp(ph / G.duty, 0, 1); q.y = 0;
                const lifts = f > 0 && ph >= G.duty && b0 - Math.floor(b0) < G.duty;
                if (lifts) {
                    q.n = a.n + 1;
                    const g = ground(L, t + (1 - ph) / f, f, q.n), far = Math.hypot(g.x - a.x, g.z - a.z) + 40 * Math.abs(g.th - a.th);
                    if (go > 1 || far > 5) { q.from = [a.x, a.z, a.th]; q.to = [g.x, g.z, g.th]; q.u = 0; }
                }
            } else if (f > 0 && ph >= G.duty) {
                const u = (ph - G.duty) / (1 - G.duty), g = ground(L, t + (1 - ph) / f, f, a.n), h = 1 - Math.exp(-DT / Math.max(0.05, 0.35 * (1 - ph) / f)), to = [mix(a.to[0], g.x, h), mix(a.to[1], g.z, h), mix(a.to[2], g.th, h)];
                const e = ss(0, 1, 0.12 * u + 0.88 * Math.pow(u, 1.12));                                       // it leaves softly and comes down softly
                q.to = to; q.u = u; q.x = mix(a.from[0], to[0], e); q.z = mix(a.from[1], to[1], e); q.th = mix(a.from[2], to[2], e); q.s = 1 + u;
            } else { q.x = a.to[0]; q.z = a.to[1]; q.th = a.to[2]; q.from = q.to = null; q.u = 0; q.s = 0; }
            return q;
        });
        return r;
    }
    return {
        upTo(t) { S = along(t + 8); rows.upTo(Math.ceil(t / DT) + 2); },
        cut(t) { if (rows.length) { rows.cut(Math.floor(t / DT) + 1); S = along(t + 8); } },
        at(t) {
            const u = clamp(t / DT, 0, rows.length - 1), i = Math.min(rows.length - 2, Math.floor(u)), g = u - i, a = rows.at(i), b = rows.at(i + 1), m = (k) => mix(a[k], b[k], g);
            return { c: m('c'), f: m('f'), v: m('v'), om: m('om'), body: bodyAt(t), feet: a.feet.map((p, j) => { const q = b.feet[j]; return { x: mix(p.x, q.x, g), z: mix(p.z, q.z, g), th: mix(p.th, q.th, g), s: q.s < p.s - 0.5 ? (g < 0.5 ? p.s : q.s) : mix(p.s, q.s, g), up: !!(p.from && q.from) }; }) };
        },
    };
}

// ================================================================================================================================ 4 A LEG ON ITS FOOT
// S where the limb hangs, W where the wrist must be; rest: the three places as built; pole: where elbow or knee points (the shell's frame). The limb may be drawn out of the shell a little (its skin gives way)
function onFoot(S, W, L, base) {
    const a = L.a, b = L.b, full = 0.985 * (a + b);
    let v = sub(W, S), d = len(v);
    if (d > full) { const k = Math.min(L.give * Math.tanh((d - full) / L.give), d - full); S = add(S, sc(v, k / d)); v = sub(W, S); d = len(v); }
    d = clamp(d, Math.abs(a - b) + 2, 0.9985 * (a + b));
    const n = unit(v), pl = app(base, L.pole), p = unit(sub(pl, sc(n, dot(n, pl)))), co = clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1), si = Math.sqrt(1 - co * co);
    const E = add(S, add(sc(n, a * co), sc(p, a * si))), W1 = add(S, sc(n, d)), u = unit(sub(E, S)), l = unit(sub(W1, E)), h = unit(cross(u, l));
    const fr = (x, y) => { const z = cross(x, y); return [x[0], y[0], z[0], x[1], y[1], z[1], x[2], y[2], z[2]]; };
    return { S, E, W: W1, D1: mul(fr(u, h), tr(fr(L.u0, L.h0))), D2: mul(fr(l, h), tr(fr(L.l0, L.h0))), miss: len(sub(W, W1)) };
}

// ================================================================================================================================ 5 HIS LIFE
// commands: [t, { look: [yaw, pitch] | sniff: 0..1 | dig: seconds | tongue: 0..1 | touch: 'L' | 'R' | jaw | lids | blink | roll: 0..1 | open, in: seconds }]
const smoother = (x) => { x = clamp(x, 0, 1); return x * x * x * (x * (6 * x - 15) + 10); };
function lifeOf(N, seed) {
    const C = { yaw: [], pitch: [], sniff: [], jaw: [], lids: [], tongue: [], w: [], still: [], opening: [] }, digs = [], blinks = [], touches = [], falls = [];
    const put = (k, t, v, T, f) => { C[k].push({ t, v, T, f }); C[k].sort((a, b) => a.t - b.t); };
    const told = (k, t, v0 = 0) => { let v = v0; for (const e of C[k]) { if (e.t >= t) break; const x = (t - e.t) / Math.max(e.T, 1e-3); v = v + (e.v - v) * (e.f ? e.f(clamp(x, 0, 1)) : smoother(x)); } return v; };
    const quick = (x) => { const u = Math.pow(x, 0.72); return u * u * (3 - 2 * u); };                      // off at once, slower at the end: muscles that pull a coat of plates tight
    function tell(t, o) {
        if (o.look) { put('yaw', t, o.look[0], o.in ?? 0.9); put('pitch', t, o.look[1] ?? 0, o.in ?? 0.9); }
        if (o.sniff != null) put('sniff', t, +o.sniff, o.in ?? 0.7);
        if (o.dig) { digs.push({ t, T: o.dig === true ? 3 : o.dig }); }
        if (o.tongue != null) put('tongue', t, +o.tongue, o.in ?? (o.tongue > 0 ? 0.28 : 0.20));
        if (o.touch) touches.push({ t, sd: o.touch === 'R' ? 'R' : 'L' });
        if (o.roll) {
            // the start: a flinch of a tenth of a second, then the head goes down between the hind legs and the tail comes round; over on his side at the end
            const to = o.roll === true ? 1 : o.roll, T = (o.in ?? 1.05) * (0.45 + 0.55 * to);
            put('opening', t, 0, 0); put('w', t + 0.10, to, T, quick); put('yaw', t, 0, 0.2); put('pitch', t, 0, 0.2); put('sniff', t, 0, 0.15); put('tongue', t, 0, 0.12); put('lids', t + 0.02, 1, 0.09); put('still', t, 1, 0.10);
            if (to > 0.95) falls.push(t + 0.10 + T);
        }
        if (o.opening != null) put('opening', t, +o.opening, 0);                     // (for measuring the way back over the ground)
        if (o.open) {
            const T = o.in ?? 7.5;
            if (N.opens && told('w', t) > 0.97) {
                // he listens; the tail loosens, and while it slides off him the whole ball turns over on to its feet, head and legs still inside: one flowing move; a moment later the nose comes out, a long look, and slowly all of him
                put('opening', t, 1, 0); put('w', t + 0.01 * T, 0.44, 0.47 * T); put('lids', t + 0.44 * T, 0, 0.08 * T); put('w', t + 0.455 * T, 0.22, 0.19 * T); put('sniff', t + 0.56 * T, 0.7, 0.08 * T); put('yaw', t + 0.60 * T, 20, 0.10 * T); put('w', t + 0.72 * T, 0, 0.28 * T);
            } else { put('w', t, 0.80, 0.24 * T); put('lids', t + 0.10 * T, 0, 0.08 * T); put('sniff', t + 0.24 * T, 0.6, 0.10 * T); put('w', t + 0.42 * T, 0.40, 0.26 * T); put('yaw', t + 0.62 * T, 16, 0.12 * T); put('w', t + 0.68 * T, 0, 0.32 * T); }
            put('yaw', t + 0.80 * T, -12, 0.16 * T); put('sniff', t + 0.96 * T, 0, 0.3 * T); put('yaw', t + 1.06 * T, 0, 0.2 * T); put('still', t + 0.9 * T, 0, 0.3 * T);
        }
        if (o.jaw != null) put('jaw', t, o.jaw, o.in ?? 0.4);
        if (o.lids != null) put('lids', t, o.lids, o.in ?? 0.4);
        if (o.blink) blinks.push(t);
    }
    const blinkAt = (t) => {
        const one = (s) => { const x = t - s; return x <= 0 || x > 0.42 ? 0 : x < 0.09 ? ss(0, 0.09, x) : x < 0.15 ? 1 : 1 - ss(0.15, 0.42, x); };
        let m = 0;
        for (const s of blinks) m = Math.max(m, one(s));
        for (let k = 0, s = 1.4 + 2 * hash01(3, seed); k < 400 && s < t; k++, s += 2.2 + 5.2 * hash01(k * 7 + 5, seed)) m = Math.max(m, one(s));
        return m;
    };
    // how far he is into digging, and since when
    const digAt = (t) => { let g = 0, x = 0; for (const d of digs) { const a = t - d.t; if (a <= 0 || a > d.T + 0.9) continue; const k = smoother(a / 0.55) * (1 - smoother((a - d.T) / 0.8)); if (k > g) { g = k; x = a; } } return { g, x }; };
    // a forepaw that comes down to the ground for a moment: told, or by itself every few strides
    const own = [];
    for (let k = 0, s = 2.0 + 3 * hash01(11, seed); k < 200; k++, s += 3.2 + 5.5 * hash01(k * 5 + 17, seed)) own.push({ t: s, sd: hash01(k * 3 + 2, seed) < 0.5 ? 'L' : 'R', own: true });
    const touchAt = (t, sd, walks) => { let m = null; for (const e of [...touches, ...own]) { if (e.sd !== sd || (e.own && !walks)) continue; const x = (t - e.t) / N.touch.long; if (x > 0 && x < 1) m = x; } return m; };
    const rock = (t) => { let r = 0; for (const s of falls) { const x = t - s; if (x > 0 && x < 3) r += Math.exp(-2.6 * x) * Math.sin(TAU * 1.35 * x); } return r; };
    return { tell, told, blinkAt, digAt, touchAt, rock };
}

// ways of the limbs while he rolls (N.ball.ways: { arm | leg | arm_R ..: [[w, { swing .. }], ..] }): the stances they pass through between standing and the closed ball, so that head and neck find room between the hind legs;
// N.ball.waysOpen: the same for the way back, when he opens (N.opens)
const limbWay = (N, ways = N.ball.ways) => {
    const out = {};
    for (const kind of ['arm_L', 'arm_R', 'leg_L', 'leg_R']) {
        const W = ways?.[kind] ?? ways?.[kind.slice(0, 3)];
        if (!W) continue;
        const names = [...new Set([...W.flatMap(([, v]) => Object.keys(v)), ...Object.keys(N.ball[kind])])], none = (n) => (n === 'size' ? 1 : 0), rows = [...W, [1, N.ball[kind]]];
        const f = through(rows.map(([w]) => w), rows.map(([, v]) => names.map((n) => v[n] ?? none(n))));
        out[kind] = { from: rows[0][0], at: (w) => { const y = f(w), o = {}; names.forEach((n, i) => { o[n] = y[i]; }); return o; } };
    }
    return out;
};
// one number w 0 .. 1 rolls him up; each part has its own share of it: head and neck first, then the back, the legs, the tail last; and over on his side. Opening he takes another way back (N.opens: its own shares): the tail first, then he turns
// over on to his feet, still a ball, and only then neck, head and legs come out
export function rolled(N, w, opening = 0) {
    const Z = opening > 0.5 && N.opens ? { ...N.shares, ...N.opens } : N.shares, f = (k) => ss(Z[k][0], Z[k][1], w), s = { neck: f('neck'), back: f('back'), tail: f('tail'), arm: f('arm'), leg: f('leg'), over: f('over'), soft: f('soft') }, v = (a, k) => a.map((x) => x * k), B = N.ball, up = ss(0.0, 0.17, w) * (1 - ss(0.22, 0.46, w));     // while the head goes under he lifts his front, so that the nose clears the ground (and holds the tail up meanwhile)
    return { s, back: v(B.back, s.back), neck: v(B.neck, s.neck), head: { pitch: B.head.pitch * s.neck }, tail: B.tail.map((x, i) => x * s.tail - (i < 3 ? 0.42 * N.tuck * up : 0)), tail_side: B.tail_side.map((x, i) => x * s.tail + (i < 5 ? (N.tailUp ?? 0) / 5 * ss(0.40, 0.60, w) * (1 - ss(0.72, 0.92, w)) : 0)), tail_roll: v(B.tail_roll, s.tail), chest: s.soft, belly: s.soft, roll: N.over * s.over,
        pitch: -N.tuck * up };
}
const limbMix = (a, b, w) => { const o = {}; for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) { const n = k === 'size' ? 1 : 0; o[k] = mix(a[k] ?? n, b[k] ?? n, w); } return o; };
// the whole stance at w, his feet not yet on the ground (for measuring the way of the ball over it)
export function rolledWhole(N, w) {
    const r = rolled(N, w), q = { ...r }, way = limbWay(N);
    for (const sd of 'LR') for (const kind of ['arm', 'leg']) { const W = way[`${kind}_${sd}`]; q[`${kind}_${sd}`] = W ? limbMix({}, W.at(w), ss(0, W.from, w)) : limbMix({}, N.ball[`${kind}_${sd}`], r.s[kind]); }
    return q;
}

// ================================================================================================================================ 6 ALL OF IT AT A TIME t
export function roller(N, path, { seed = 1, mm = 1000, life = [] } = {}) {
    const rig = rollerRig(N), { rest, ix } = rig, G = N.gait, legs = [];
    for (const [key, side, sd] of [['HL', 1, 'L'], ['HR', -1, 'R']]) {
        const J = ['femur', 'tibia', 'tarsus', 'metatarsus'].map((n) => ix.get(`${n}_${sd}`)), [A, B, C] = J.map((i) => rest[i]), n0 = unit(sub(C, A)), e = sub(B, A), g = N.foot;
        const L = { key, side, sd, J, i: legs.length, td: G.td[key], a: len(sub(B, A)), b: len(sub(C, B)), u0: unit(e), l0: unit(sub(C, B)), pole: unit(sub(e, sc(n0, dot(n0, e)))), give: g.give, ahead: g.ahead,
            home: [g.home[0] * side, g.home[1]], walk: [g.walk[0] * side, g.walk[1]], sole: [g.sole[0] * side, 0, g.sole[1]], C, roll: g.roll, tip: g.tip, lift: g.lift };
        L.h0 = unit(cross(L.u0, L.l0));
        legs.push(L);
    }
    const steps = stepsOf(path, legs, G, mm, seed), H = lifeOf(N, seed), B = N.ball;
    for (const [t, o] of life) H.tell(t, o);
    const down = limbWay(N), up_ = N.opens && N.ball.waysOpen ? limbWay(N, N.ball.waysOpen) : down;
    const wob = (k, hz) => { const p = [0, 1, 2].map((i) => TAU * hash01(k * 17 + i, seed)), f = [1, 0.618, 1.483].map((q) => q * hz * TAU); return (t) => 0.5 * Math.sin(f[0] * t + p[0]) + 0.32 * Math.sin(f[1] * t + p[1]) + 0.18 * Math.sin(f[2] * t + p[2]); };
    const W = [0.10, 0.13, 0.07, 0.11, 0.21].map((hz, k) => wob(k, hz)), arm = (v, w) => limbMix(v[0], v[1], w);
    const table = (g) => through(g.w, g.w.map((_, i) => [g.x[i], g.y[i], g.z[i]])), ground = table(N.ground), groundOpen = N.groundOpen ? table(N.groundOpen) : ground;
    function at(t) {
        steps.upTo(t);
        const s = steps.at(t), w = clamp(H.told('w', t), 0, 1), op = H.told('opening', t), out = op > 0.5 && N.opens ? 1 - ss(0.10, 0.34, w) : 1 - ss(0, 0.25, w), om = s.om * out, c = s.c, Y = G.sway, wv = (n, a, top) => a * Math.cos(TAU * n * (c - top)), dg = H.digAt(t), dig = dg.g * out * (1 - ss(0.1, 0.6, s.om));
        const sn = H.told('sniff', t) * out * (1 - 0.75 * dig), br = 0.5 - 0.5 * Math.cos(TAU * N.breath * (1 + 0.5 * om) * t), r = rolled(N, w, op), way = op > 0.5 ? up_ : down, g = (op > 0.5 ? groundOpen : ground)(w), rock = H.rock(t) * ss(0.9, 1, w);
        // ---- the trunk: carried level on the hind legs; it leans over the foot that stands, twice a stride it rises, it turns a little with each step
        const roll = om * wv(1, Y.roll, 0.32), yaw = om * wv(1, Y.yaw, 0.02), pitch = r.pitch + om * (Y.lean + wv(2, Y.pitch, 0.10)) + N.dig.pitch * dig, flinch = H.told('still', t) * (1 - ss(0, 0.2, w)) * out;
        const at_ = [g[0] + om * wv(1, Y.side, 0.32), g[1] + om * (Y.high + wv(2, Y.up, 0.32)) - 5 * flinch + 0.6 * br * out, g[2] + om * wv(2, Y.surge, 0.55)];
        const ly = H.told('yaw', t) * out + (5.5 * W[0](t) + 7 * om * W[3](t)) * out + sn * 9 * W[4](1.6 * t), lp = H.told('pitch', t) * out + 2.2 * W[1](t) * out, hold = 0.8 * out;
        const bob = sn * Math.sin(TAU * 2.6 * t) * (0.6 + 0.4 * W[4](t)), dn = N.sniff, digs = Math.sin(TAU * N.dig.hz * dg.x);
        const q = { roll: r.roll + roll + 5 * rock, yaw, pitch, at: at_, back: r.back.map((v, i) => v + (N.dig.back[i] ?? 0) * dig + (N.sniff.back[i] ?? 0) * sn), back_side: r.back.map((_, i) => (-yaw * 1.1 + om * wv(1, Y.back, 0.10)) / 6 + 0.10 * ly * out / 6 * (i > 2 ? 2 : 0)), back_roll: r.back.map(() => -hold * roll / 9),
            neck: r.neck.map((v) => v + (dn.neck * sn + 0.55 * lp + N.dig.neck * dig - hold * pitch * 0.6) / 3 + 3.5 * flinch), neck_side: r.neck.map(() => (0.50 * ly - hold * yaw * 0.6) / 3),
            head: { yaw: 0.38 * ly - 0.2 * yaw, pitch: r.head.pitch + 0.45 * lp + dn.head * sn + 1.8 * bob + N.dig.head * dig + 1.4 * dig * digs - hold * pitch * 0.4 + 5 * flinch, roll: -hold * roll * 0.7 + 0.05 * ly },
            tail: r.tail.map((v, i) => v + (1 - r.s.tail) * (om * (N.walkTail[i] ?? 0) + 0.35 * W[2](t) + om * wv(2, 0.35, 0.3 + 0.05 * i) - 1.2 * flinch * (i > 3 ? 1 : 0))),
            tail_side: r.tail_side.map((v, i) => v + (1 - r.s.tail) * (om * wv(1, Y.tail * (0.5 + 0.09 * i), 0.10 + 0.045 * i) + 0.9 * W[2](0.7 * t + 2) + 0.4 * W[1](t))), tail_roll: r.tail_roll.map((v) => v - (1 - r.s.tail) * roll * 0.05),
            chest: Math.max(r.chest, 0), belly: r.belly, breath: br * (1 - 0.7 * w), jaw: clamp(H.told('jaw', t), 0, N.jaw ?? 8) };
        const tg = H.told('tongue', t) * out;
        if (tg > 0) { q.tongue = tg; q.jaw = Math.max(q.jaw, N.tongue.jaw * ss(0, 0.12, tg)); q.tongueSwing = 9 * W[4](2.2 * t) * tg; q.tongueBend = 10 * W[3](2 * t); }
        const lid = clamp(Math.max(H.told('lids', t), H.blinkAt(t) * (1 - 0.999 * w)), 0, 1);
        q.lids = [N.lids[0] * lid, N.lids[1] * lid];
        q.eye = [clamp((H.told('yaw', t + 0.10) - H.told('yaw', t)) * 0.6, -10, 10) + 1.2 * W[3](1.7 * t), 0];
        // ---- the forepaws: on the ground while he stands, folded under the breast when he walks; one comes down now and then; they scratch
        for (const [sd, k, ph] of [['L', 1, 0], ['R', -1, 0.5]]) {
            const x = H.touchAt(t, sd, om > 0.8), dwn = x == null ? 0 : ss(0, 0.36, x) * (1 - ss(0.62, 1, x)), fold = om * (1 - dwn), a = { ...arm([N.paw.down, N.paw.fold], fold) };
            a.swing = (a.swing ?? 0) + om * wv(1, 2.2 * k, 0.55) + (x == null ? 0 : om * mix(9, -13, x) * ss(0, 0.2, x) * (1 - ss(0.8, 1, x)));
            if (dig > 0) {
                const p = N.dig.hz * dg.x + ph, u = p - Math.floor(p), d = N.dig.ways, n = d.length, i = Math.floor(u * n), f = smoother(u * n - i), z = arm([d[i], d[(i + 1) % n]], f), m = arm([a, z], dig);
                Object.assign(a, m);
            }
            const wa = way[`arm_${sd}`], wl = way[`leg_${sd}`];
            q[`arm_${sd}`] = w > 0 ? (wa ? arm([a, wa.at(w)], ss(0, wa.from, w)) : arm([a, B[`arm_${sd}`]], r.s.arm)) : a;
            q[`leg_${sd}`] = w > 0 ? (wl ? arm([{}, wl.at(w)], ss(0, wl.from, w)) : arm([{}, B[`leg_${sd}`]], r.s.leg)) : {};
            q.chest = Math.max(q.chest, 0.7 * fold, 0.75 * dig);
        }
        // the nose may come down to the ground, never into it: what is missing the neck gives back
        let P = rig.pose(q);
        const own_ = op > 0.5 && N.opens ? 1 - ss(0.12, 0.26, w) : 1 - ss(0, 0.09, w);          // (opening he sniffs while his neck is still half bent: there, too, the ground holds the nose)
        const tips = Array.isArray(N.nose[0]) ? N.nose : [N.nose], hd = ix.get('head'), nk = N.neck.map((n) => ix.get(n));
        if (own_ > 0) for (let i = 0; i < 3; i++) {
            let low = null;
            for (const p of tips) { const u = add(P.O[hd], app(P.R[hd], sub(p, rest[hd]))); if (!low || u[1] < low[1]) low = u; }
            const y = low[1], want = 0.5 * (y + N.clear + Math.sqrt((y - N.clear) ** 2 + 16));      // (a soft floor: no jerk when it is reached)
            if (want - y < 0.3) break;
            const reach = Math.max(45, nk.reduce((a, n) => a + Math.hypot(low[0] - P.O[n][0], low[2] - P.O[n][2]), 0) / nk.length), d = own_ * (want - y) / reach / RAD;      // (how far the snout lies out from the neck's joints: little when he looks straight down)
            // (bent up further than a few degrees a joint the plates of his nape would pierce one another: what the neck cannot give the head lifts)
            const most = N.neckUp ?? 90, was = q.neck.reduce((a, v) => a + v, 0); q.neck = q.neck.map((v) => Math.max(v - d / 3, Math.min(v, -most)));
            const left = d - (was - q.neck.reduce((a, v) => a + v, 0));
            if (left > 0.01) q.head.pitch -= left * reach / Math.max(40, Math.hypot(low[0] - P.O[hd][0], low[2] - P.O[hd][2]));
            P = rig.pose(q);
        }
        const hips = P.R[ix.get('pelvis')], th0 = s.body.th, cs = Math.cos(th0), si = Math.sin(th0), feet = [], k = ss(N.shares.lift[0], N.shares.lift[1], w);
        if (k < 1) for (const L of legs) {
            const f = s.feet[L.i], dx = f.x - s.body.x, dz = f.z - s.body.z, x = dx * cs - dz * si, z = dx * si + dz * cs, turn = f.th - th0, on = f.s <= 1, u = on ? 0 : f.s - 1;
            // a broad round sole: the heel lifts first and it rolls over the nails, hangs a little, comes down flat
            const rl = on ? L.roll[0] * Math.pow(ss(0.60, 1, f.s), 1.3) * ss(0, 0.25, om) : mix(L.roll[0] * ss(0, 0.25, om), L.roll[1], ss(0, 0.6, u)) * (1 - ss(0.66, 1, u)), y = on ? 0 : L.lift * Math.pow(Math.sin(Math.PI * Math.pow(u, 0.85)), 1.1);
            const Ry = rot([0, 1, 0], turn / RAD), Rf = mul(Ry, rot([1, 0, 0], rl)), foot = [x + L.side * (on ? 0 : 3 * Math.sin(Math.PI * u)), y, z], piv = [0, 0, L.tip], ank = sub(L.C, L.sole);
            const Wr = add(foot, add(app(Ry, piv), app(Rf, sub(ank, piv)))), A = onFoot(P.O[L.J[0]], Wr, L, hips), i = L.J;
            const D1 = blend(A.D1, P.R[i[0]], k), D2 = blend(A.D2, P.R[i[1]], k), D3 = blend(Rf, P.R[i[2]], k), S0 = add(sc(A.S, 1 - k), sc(P.O[i[0]], k));
            rig.set(P, i[0], D1, S0); rig.set(P, i[1], D2, null); rig.set(P, i[2], D3, null);
            feet.push({ key: L.key, on, s: f.s, x: f.x, z: f.z, miss: A.miss });
        }
        return { ...P, body: s.body, q, w, om, c, feet };
    }
    return { rig, at, steps, tell: H.tell, legs };
}

// ================================================================================================================================ 7 THE ENGINE'S CASE
export function rollerMotion(bones, seed, group, sp, opts = {}, record = null) {
    const N = record ?? sp.roller, root = bones.get('root');
    if (!N || !root) return null;
    const P0 = root.parent, r0 = { p: root.position.clone(), q: root.quaternion.clone() };
    const path = gaitScheduler(group, r0, [], { duty: 0.7, stride: 1, fMin: 0, fMax: 9, lift: 0, walkSpeed: N.gait.usual ?? 0.22, turnRate: N.gait.turn ?? 0.6 }, opts);
    path.setFrameNode?.(P0);
    const ctl = path.controls, A = roller(N, path, { seed, mm: 1 / N.unit, life: opts.life?.schedule ?? [] }), { names, parent } = A.rig, B = names.map((n) => bones.get(n)), U = N.unit;
    for (const n of ['speed', 'turn', 'walkTo', 'setHeading']) { const f = ctl[n]; if (f) ctl[n] = (...a) => { const r = f(...a); A.steps.cut(ctl.now); return r; }; }
    let last = null;
    function motion(t) {
        ctl.now = t;
        const p = last = A.at(t), b = p.body, cs = Math.cos(b.th / 2), sn = Math.sin(b.th / 2);
        names.forEach((n, i) => {
            const j = B[i], u = parent[i], s = p.S[i];
            if (!j) return;
            if (u < 0) { j.position.set(b.x * U, r0.p.y, b.z * U); j.quaternion.set(0, sn, 0, cs); return; }
            const T = tr(p.R[u]), v = app(T, sub(p.O[i], p.O[u])), q = quat(mul(T, p.R[i])), k = p.K[u], g = p.K[i] / k;
            j.position.set(v[0] * U / k, v[1] * U / k, v[2] * U / k); j.quaternion.set(q[0], q[1], q[2], q[3]);
            if (s) j.scale.set(s[0], s[1], s[2]); else j.scale.set(g, g, g);
        });
        group.updateMatrixWorld(true);
        return last;
    }
    const at = (o) => o?.at ?? ctl.now ?? 0, say = (o, c) => A.tell(at(o), { ...c, ...(o?.in != null ? { in: o.in } : {}) });
    const animal = {
        look: (y, p = 0, o) => say(o, { look: [y, p] }), sniff: (x = 1, o) => say(o, { sniff: x }), dig: (s = 3, o) => { ctl.speed?.(0); say(o, { dig: s }); }, tongue: (x = 1, o) => say(o, { tongue: x }), touch: (sd = 'L', o) => say(o, { touch: sd }),
        roll: (o) => { ctl.speed?.(0); say(o, { roll: o?.to ?? 1 }); }, open: (o) => say(o, { open: 1 }), hide: (o) => { ctl.speed?.(0); say(o, { roll: o?.to ?? 1 }); }, come: (o) => say(o, { open: 1 }),
        blink: (o) => say(o, { blink: 1 }), jaw: (x, o) => say(o, { jaw: x }), lids: (x, o) => say(o, { lids: x }), record: N,
    };
    return { motion, controls: ctl, animal, legs: A.legs, probe: () => last?.feet ?? [], case: 'roller', record: N, root };
}
