// shelled.js: HOW A SHELLED ANIMAL MOVES. A body that is one stiff box, legs that sprawl beside it, a neck whose skin rolls in like a sleeve, and a door of two forelegs. First worn by the desert tortoise;
// another one brings its own numbers (the glb's extras.bestiary.motion.shelled) and the same joint names. The path and the controls (speed, turn, walkTo, setHeading) are locomotion.js's scheduler.
//
//   const c = await Bestiary.create({ species: 'desert_tortoise' });
//   c.speed(0.06);                              // m/s of the living animal: clean from 0.03 to 0.12; faster ones brush the shell in single frames (0.2: up to 8 mm deep)
//   c.animal.look(30, -10, { in: 1.2 });         // degrees from straight ahead: + left, + down
//   c.animal.hide();   c.animal.come();          // a start: head first, legs after it, the shell sinks and shuts; out again slowly, with a look before he trusts it.  hide({ to: .45 }) only half
//   c.animal.bite();   c.animal.blink();   c.animal.jaw(20, { in: .5 });   c.animal.lids(1, { in: .6 });
//   create({ life: { schedule: [[0, { look: [20, 0], in: 1 }], [3, { hide: 1 }], [7, { come: 1 }], [14, { bite: 1 }]] }, walk: { schedule: [[0, 0, 0], [1, 0.06, 0]] } })
//
// EVERYTHING IS A FUNCTION OF TIME: the clock and the feet are worked out on one fixed grid from 0 and kept, so a picture reached by a jump is the picture reached step by step; a command changes only what comes after it.
// THE FRAME: millimetres of the living animal, x his left, y up, z forward. A turn about x is + when the nose goes down, about y + to his left, about z + when his left side rises.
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
// N.joints [[name, parent's number, x, y, z], ...] parents first; pose(q) -> { R, O, S } of every joint in the frame of the root (S only where a ring of skin is wider or narrower)
export function shelledRig(N) {
    const names = N.joints.map((j) => j[0]), parent = N.joints.map((j) => j[1]), rest = N.joints.map((j) => j.slice(2)), ix = new Map(names.map((n, i) => [n, i]));
    const K = N.neck, chain = K.chain.map((n) => ix.get(n)), CZ = chain.map((i) => rest[i][2]);
    const sleeve = through(K.keys, K.keys.map((_, i) => [...K.z[i], ...K.r[i], ...K.h[i]]));
    const core = line(K.core.map((c) => c[0]), K.core.map((c) => c[1])), top = line(K.core.map((c) => c[0]), K.core.map((c) => c[2])), low = line(K.core.map((c) => c[0]), K.core.map((c) => c[3]));
    const kids = names.map(() => []);
    parent.forEach((p, i) => { if (p >= 0) kids[p].push(i); });
    const SH = [0.18, 0.24, 0.24, 0.20, 0.14], MV = [0.10, 0.30, 0.30, 0.20, 0.10], DN = [0, 0.06, 0.24, 0.40, 0.30];     // how the neck's joints share a turn and a way; and the curl over the horn down to the ground
    const SD = [['L', 1], ['R', -1]];
    // the limb's own turns from the numbers a search found (fold, tuck): degrees
    const limb = (kind, sd, k, v) => {
        const j = (kind === 'arm' ? ['humerus', 'radius', 'carpus'] : ['femur', 'tibia', 'tarsus']).map((n) => `${n}_${sd}`), [A, B, C] = j.map((n) => rest[ix.get(n)]);
        const u = unit(sub(B, A)), l = unit(sub(C, B)), hinge = unit(cross(u, l)), sw = rot([0, 1, 0], -(v.swing ?? 0) * k), fwd = unit(cross([0, 1, 0], u)), li = rot(fwd, -(v.lift ?? 0)), sp = rot(u, (v.spin ?? 0) * k);
        return [[j[0], mul(mul(sw, li), sp), sc(app(mul(sw, li), u), v.reach ?? 0)], [j[1], rot(hinge, v.bend ?? 0), null], [j[2], mul(rot(hinge, v.hand ?? 0), rot(l, (v.turn ?? 0) * k)), null]];
    };
    function pose(q) {
        const own = new Map(), nk = q.neck ?? {}, hd = q.head ?? {}, reach = nk.reach ?? 0, sink = nk.sink ?? 0;
        K.chain.forEach((n, i) => own.set(n, [mul(mul(rot([0, 1, 0], (nk.yaw ?? 0) * SH[i]), rot([1, 0, 0], (nk.pitch ?? 0) * SH[i] + (nk.down ?? 0) * DN[i])), rot([0, 0, 1], (nk.roll ?? 0) * SH[i])), [0, sink * MV[i], reach * MV[i]]]));
        { const h = own.get('head'); h[0] = mul(mul(mul(h[0], rot([0, 1, 0], hd.yaw ?? 0)), rot([1, 0, 0], hd.pitch ?? 0)), rot([0, 0, 1], hd.roll ?? 0)); }
        own.set('jaw', [rot([1, 0, 0], q.jaw ?? 0), null]);
        (q.tongue ?? [0, 0, 0]).forEach((v, i) => own.set(`tongue_${i}`, [rot([1, 0, 0], -v), null]));
        const [lu, ll] = q.lids ?? [0, 0], e = q.eye ?? [0, 0];
        for (const [sd, k] of SD) {
            const ax = [N.eye[0] * k, N.eye[1], N.eye[2]];
            own.set(`lid_up_${sd}`, [rot(ax, -lu * k), null]); own.set(`lid_lo_${sd}`, [rot(ax, ll * k), null]);
            own.set(`eye_${sd}`, [mul(rot([0, 1, 0], e[0]), rot([1, 0, 0], -e[1])), null]);
            for (const kind of ['arm', 'leg']) if (q[`${kind}_${sd}`]) for (const [n, R, s] of limb(kind, sd, k, q[`${kind}_${sd}`])) own.set(n, [R, s]);
        }
        const tl = q.tail ?? {};
        for (const n of N.tail) own.set(n, [mul(rot([0, 1, 0], (tl.yaw ?? 0) / N.tail.length), rot([1, 0, 0], (tl.pitch ?? 0) / N.tail.length)), null]);
        const base = mul(mul(rot([0, 1, 0], q.yaw ?? 0), rot([1, 0, 0], q.pitch ?? 0)), rot([0, 0, 1], q.roll ?? 0)), at = q.at ?? [0, 0, 0], mid = N.middle;
        const R = names.map(I3), O = rest.map((p) => p.slice()), S = names.map(() => null);
        names.forEach((n, i) => {
            const p = parent[i];
            if (p < 0) return;
            if (n === N.shell) { R[i] = base; O[i] = add(add(mid, at), app(base, sub(rest[i], mid))); return; }                       // the shell turns about its own middle
            const o = own.get(n);
            O[i] = add(O[p], app(R[p], o && o[1] ? add(sub(rest[i], rest[p]), o[1]) : sub(rest[i], rest[p])));
            R[i] = o ? mul(R[p], o[0]) : R[p];
        });
        // the neck's skin: rings that follow the bent neck, and roll in over the head when it is drawn in
        const d = clamp(-reach, 0, K.keys.at(-1)), T = sleeve(d), w = Math.min(d / 72, 1), thin = 1 - 0.0035 * Math.max(reach, 0), h = ix.get('head');
        const cum = MV.map((_, i) => MV.slice(0, i + 1).reduce((a, b) => a + b, 0));
        for (let i = 0; i < 6; i++) {
            // (stretched out, a ring rides between its two joints, which have moved; drawn in, the table says how far it has gone)
            const j = ix.get(`neck_skin_${i}`), [, cy, r0, up, lo] = K.rings[i], z = T[i];
            const y = (cy + K.heady) * (1 - w) + w * (4 - 2.6 * i) + sink * K.share[i], u = [0, y, z];
            let k = 0;
            while (k < 3 && z >= CZ[k + 1]) k++;
            const f = clamp((z - CZ[k]) / (CZ[k + 1] - CZ[k]), 0, 1), back = (q_) => sub(O[chain[q_]], app(base, [0, sink * cum[q_], Math.min(reach, 0) * cum[q_]]));
            let Rj = blend(R[chain[k]], R[chain[k + 1]], f);
            let Oj = add(sc(add(back(k), app(R[chain[k]], sub(u, rest[chain[k]]))), 1 - f), sc(add(back(k + 1), app(R[chain[k + 1]], sub(u, rest[chain[k + 1]]))), f));
            // the skin by the shell stays behind while the neck slides out through it: back along the neck itself
            if (reach > 0) Oj = sub(Oj, app(Rj, [0, 0, reach * (mix(cum[k], cum[k + 1], f) - K.ahead[i])]));
            let sx = T[6 + i] / K.r[0][i] * thin, sy = T[12 + i] / K.r[0][i] * thin;
            const s = ss(3, 20, d) * K.hug[i];
            if (s > 0) {
                const hz = clamp(z + d, 118, 197), g = K.loose[i], hw = core(hz), tp = top(hz), lw = low(hz), qx = (hw + g) / r0, qy = (tp - lw + 2 * g) / (up + lo);
                const p = add(O[h], app(R[h], sub([0, 0.5 * (tp + lw) - 0.5 * (up - lo) * qy, hz], rest[h])));
                Rj = blend(Rj, R[h], s); Oj = add(sc(Oj, 1 - s), sc(p, s)); sx = mix(sx, qx, s); sy = mix(sy, qy, s);
            }
            R[j] = Rj; O[j] = Oj; S[j] = [sx, sy, 1];
        }
        return { R, O, S };
    }
    // a joint and all that hangs on it set anew: turn and place in the root's frame
    function set(P, i, Ri, Oi) {
        P.R[i] = Ri; if (Oi) P.O[i] = Oi;
        for (const c of kids[i]) { P.O[c] = add(P.O[i], app(Ri, sub(rest[c], rest[i]))); set(P, c, Ri, null); }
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
    // steps a second at a time t; on: how many he has made since he stood (his first ones are quick)
    const cadence = (t, on) => { const { v, w } = speedAt(t), go = v + G.radius * w; return go > 1 ? go / (G.stride[0] + G.stride[1] * go / 1000) * (1 + G.quick * (1 - ss(0.45, 1.0, on))) : 0; };
    // where a foot comes down: the body stands over it when half its time on the ground has gone; standing still it stands at home.
    // Half its time is counted along his way with the cadence he will have there, not with the one of this moment (a first step is quick, a start gets faster): a foot laid too near is left behind and draws the forearm into the shell
    const half = (td, on) => {
        let t = td, left = 0.5 * G.duty;
        for (let n = 0; n < 200 && left > 0; n++) { const q = cadence(t, on); if (!q) break; const d = Math.min(Math.max(1 / 60, left / q / 40), left / q); t += d; left -= d * q; on += d * q; }
        return t;
    };
    const ground = (L, td, k, on) => {
        const tm = half(td, on), m = ss(2, 14, speedAt(tm).v + 60 * speedAt(tm).w), a = put(bodyAt(tm), mix(L.home[0], L.walk[0], m), mix(L.home[1], L.walk[1], m)), b0 = bodyAt(td), h = put(b0, mix(L.home[0], L.walk[0], m), mix(L.home[1], L.walk[1], m));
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
                    const g = ground(L, t + (1 - ph) / f, q.n, r.on + 1 - ph), far =Math.hypot(g.x - a.x, g.z - a.z) + 40 * Math.abs(g.th - a.th);
                    if (go > 1 || far > 5) { q.from = [a.x, a.z, a.th]; q.to = [g.x, g.z, g.th]; q.u = 0; }
                }
            } else if (f > 0 && ph >= G.duty) {
                const u = (ph - G.duty) / (1 - G.duty), g = ground(L, t + (1 - ph) / f, a.n, r.on + 1 - ph), h = 1 - Math.exp(-DT / Math.max(0.05, 0.35 * (1 - ph) / f)), to = [mix(a.to[0], g.x, h), mix(a.to[1], g.z, h), mix(a.to[2], g.th, h)];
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
// commands: [t, { look: [yaw, pitch] | hide: 0..1 | come | bite | blink | jaw | lids | in: seconds }]
const smoother = (x) => { x = clamp(x, 0, 1); return x * x * x * (x * (6 * x - 15) + 10); };
function lifeOf(N, seed) {
    const C = { yaw: [], pitch: [], hide: [], jaw: [], lids: [] }, bites = [], blinks = [];
    const put = (k, t, v, T) => { C[k].push({ t, v, T }); C[k].sort((a, b) => a.t - b.t); };
    const told = (k, t, v0 = 0) => { let v = v0; for (const e of C[k]) { if (e.t >= t) break; v = v + (e.v - v) * smoother((t - e.t) / Math.max(e.T, 1e-3)); } return v; };
    function tell(t, o) {
        if (o.look) { put('yaw', t, o.look[0], o.in ?? 1.1); put('pitch', t, o.look[1] ?? 0, o.in ?? 1.1); }
        if (o.hide) {
            // the start: head and shell in a fifth of a second, then the door shuts
            const to = o.hide === true ? 1 : o.hide;
            put('hide', t, 0.62 * to, o.in ?? 0.20); put('hide', t + (o.in ?? 0.20) * 0.9, to, (o.in ?? 0.20) * 2.6);
            put('yaw', t, 0, 0.25); put('pitch', t, 0, 0.25); put('lids', t, 0.9, 0.10); put('lids', t + 0.6, 0.35, 0.8);
        }
        if (o.come) {
            // first a crack, a look, then slowly all of him
            const T = o.in ?? 5.5;
            put('hide', t, 0.62, 0.26 * T); put('lids', t + 0.05 * T, 0, 0.12 * T); put('hide', t + 0.46 * T, 0.30, 0.22 * T); put('hide', t + 0.70 * T, 0, 0.42 * T);
            put('yaw', t + 0.72 * T, 14, 0.22 * T); put('yaw', t + 1.05 * T, 0, 0.3 * T);
        }
        if (o.jaw != null) put('jaw', t, o.jaw, o.in ?? 0.5);
        if (o.lids != null) put('lids', t, o.lids, o.in ?? 0.4);
        if (o.bite) { bites.push(t); bites.sort((a, b) => a - b); }
        if (o.blink) { blinks.push(t); }
    }
    const blinkAt = (t) => {
        const one = (s) => { const x = t - s; return x <= 0 || x > 0.5 ? 0 : x < 0.10 ? ss(0, 0.10, x) : x < 0.17 ? 1 : 1 - ss(0.17, 0.5, x); };
        let m = 0;
        for (const s of blinks) m = Math.max(m, one(s));
        for (let k = 0, s = 1.6 + 2 * hash01(3, seed); k < 400 && s < t; k++, s += 2.6 + 4.8 * hash01(k * 7 + 5, seed)) m = Math.max(m, one(s));
        return m;
    };
    // a bite: down over the horn to the ground, open, shut, a tug, up again chewing.   g how far down, o jaw open (degrees), p a push forward (mm), k chewing
    const biteAt = (t) => {
        const B = N.bite;
        for (let i = bites.length - 1; i >= 0; i--) {
            const x = t - bites[i];
            if (x < 0) continue;
            if (x > B.long) return null;
            const g = smoother(x / B.down) * (1 - smoother((x - B.down - 1.0) / B.up)), o = B.open * (smoother((x - B.down * 0.72) / 0.45) - smoother((x - B.down - 0.10) / 0.13));
            const tug = smoother((x - B.down - 0.22) / 0.16) * (1 - smoother((x - B.down - 0.55) / 0.5)), ch = smoother((x - B.down - 1.1) / 0.5) * (1 - smoother((x - B.long + 0.8) / 0.7));
            return { g, o: o + ch * B.chew * Math.pow(0.5 - 0.5 * Math.cos(TAU * 1.25 * (x - B.down - 1.1)), 1.4), p: B.push * (smoother((x - B.down * 0.85) / 0.25) - smoother((x - B.down - 0.16) / 0.2)), tug };
        }
        return null;
    };
    return { tell, told, blinkAt, biteAt };
}

// ================================================================================================================================ 6 ALL OF IT AT A TIME t
export function shelled(N, path, { seed = 1, mm = 250, life = [] } = {}) {
    const rig = shelledRig(N), { rest, ix } = rig, G = N.gait, legs = [];
    for (const [key, side, sd, kind] of [['HL', 1, 'L', 'leg'], ['FL', 1, 'L', 'arm'], ['HR', -1, 'R', 'leg'], ['FR', -1, 'R', 'arm']]) {
        const J = (kind === 'arm' ? ['humerus', 'radius', 'carpus', 'metacarpus'] : ['femur', 'tibia', 'tarsus', 'metatarsus']).map((n) => ix.get(`${n}_${sd}`)), [A, B, C] = J.map((i) => rest[i]), n0 = unit(sub(C, A)), e = sub(B, A), g = N.feet[kind];
        const L = { key, side, kind, sd, J, i: legs.length, td: G.td[key], a: len(sub(B, A)), b: len(sub(C, B)), u0: unit(e), l0: unit(sub(C, B)), pole: g.pole ? unit([g.pole[0] * side, g.pole[1], g.pole[2]]) : unit(sub(e, sc(n0, dot(n0, e)))), give: g.give, ahead: g.ahead,
            home: [g.home[0] * side, g.home[1]], walk: [g.walk[0] * side, g.walk[1]], foot: [g.sole[0] * side, N.ground, g.sole[1]], C, roll: g.roll, tip: g.tip, lift: g.lift, dip: g.dip ?? 0, up: g.up ?? 0 };
        L.h0 = unit(cross(L.u0, L.l0));
        legs.push(L);
    }
    const steps = stepsOf(path, legs, G, mm, seed), H = lifeOf(N, seed), sinkOf = line(N.sink[0], N.sink[1]);
    const keys = (end, m) => { const ks = [...new Set([...Object.keys(end), ...Object.keys(m ?? {})])], f = through([0, 0.5, 1], [ks.map(() => 0), ks.map((k) => (m ? m[k] ?? 0 : (end[k] ?? 0) / 2)), ks.map((k) => end[k] ?? 0)]); return (w) => { const v = f(w); return Object.fromEntries(ks.map((k, i) => [k, v[i]])); }; };
    const fold = keys(N.fold, N.midFold), tuck = keys(N.tuck, N.midTuck);
    for (const [t, o] of life) H.tell(t, o);
    const wob = (k, hz) => { const p = [0, 1, 2].map((i) => TAU * hash01(k * 17 + i, seed)), f = [1, 0.618, 1.483].map((q) => q * hz * TAU); return (t) => 0.5 * Math.sin(f[0] * t + p[0]) + 0.32 * Math.sin(f[1] * t + p[1]) + 0.18 * Math.sin(f[2] * t + p[2]); };
    const W = [0.07, 0.09, 0.05, 0.11].map((hz, k) => wob(k, hz));
    function at(t) {
        steps.upTo(t);
        const s = steps.at(t), w = clamp(H.told('hide', t), 0, 1), out = 1 - ss(0, 0.3, w), om = s.om * out, c = s.c, bi = H.biteAt(t), g = bi ? bi.g * out : 0, B = N.bite, Y = G.sway;
        const wv = (n, a, top) => a * Math.cos(TAU * n * (c - top));
        // ---- the shell: it dips toward the corner whose foot is in the air, twice a stride it nods, it swings a little with the reaching foreleg
        const roll = om * wv(1, Y.roll, 0.79), pitch = om * wv(2, Y.pitch, 0.33) + N.prop * w * w + B.pitch * g, yaw = om * wv(1, Y.yaw, 0.92);
        const at_ = [om * wv(1, Y.side, 0.80), sinkOf(w) + om * (Y.high - Y.up) + wv(2, Y.up, 0.08) * om + B.lower * g + 0.35 * Math.sin(TAU * 0.23 * t) * (1 - om), om * wv(2, Y.surge, 0.60)];
        // ---- the head stays level and looks where it wants; the neck takes up what the shell does
        const clear = 1 - ss(0.01, 0.13, w);                       // it turns and lifts only when the temples are out from under the rim
        const ly = H.told('yaw', t) * clear + 2.2 * W[0](t) * clear, lp = H.told('pitch', t) * clear + 1.3 * W[1](t) * clear, hold = 0.85 * out;
        const q = { yaw, pitch, roll, at: at_,
            neck: { yaw: 0.62 * ly - hold * yaw, pitch: 0.55 * Math.max(lp, 0) - 0.5 * hold * pitch * (1 - g), down: B.neck * g - (bi ? 7 * bi.tug : 0) + (N.carry[0] * clear + 0.55 * Math.min(lp, 0)) * (1 - g), roll: 0, reach: mix(G.nod * om * Math.cos(TAU * 2 * (c - 0.12)) + (B.reach * g + (bi ? bi.p : 0)), -N.reach, w), sink: 0 },
            head: { yaw: 0.38 * ly, pitch: 0.45 * lp + N.carry[1] * clear * (1 - g) + B.head * g - 0.5 * hold * pitch * (1 - g) + (bi ? 9 * bi.tug : 0), roll: -hold * roll + 0.06 * ly },
            jaw: Math.max(H.told('jaw', t), bi ? bi.o * out : 0), tail: { yaw: 40 * w + om * wv(1, 7, 0.2) + 3 * W[2](t) * out, pitch: -12 * w } };
        // under the rim it ducks: raised or turned, the neck first goes down and out, then up
        q.neck.sink = -N.duck * ss(0, 0.5, w) - out * (N.under[0] * Math.max(0, -q.neck.pitch - 0.4 * q.neck.down - q.pitch) + N.under[1] * Math.abs(q.neck.yaw));
        const lid = clamp(Math.max(H.told('lids', t), H.blinkAt(t)), 0, 1);
        q.lids = [N.lids[0] * lid, N.lids[1] * lid];
        q.eye = [clamp((H.told('yaw', t + 0.12) - H.told('yaw', t)) * 0.7, -12, 12) + 1.4 * W[3](1.7 * t), 0];
        q.tongue = [0.10 * q.jaw, 0.06 * q.jaw, 0];
        const P = rig.pose(w > 0 ? { ...q, arm_L: fold(w), arm_R: fold(w), leg_L: tuck(w), leg_R: tuck(w) } : q);
        // ---- the legs: on their feet as long as he is out; the way into the shell is the one the search found
        const k = ss(0, 0.30, w), th0 = s.body.th, cs = Math.cos(th0), sn = Math.sin(th0), feet = [];
        const shell = P.R[ix.get(N.shell)];
        if (k < 1) for (const L of legs) {
            const f = s.feet[L.i], dx = f.x - s.body.x, dz = f.z - s.body.z, x = dx * cs - dz * sn, z = dx * sn + dz * cs, turn = f.th - th0, on = f.s <= 1, u = on ? 0 : f.s - 1;
            // the foot rolls over its claws before it leaves, hangs in the air, and comes down flat
            const r = on ? L.roll[0] * Math.pow(ss(0.62, 1, f.s), 1.4) * ss(0, 0.25, om) : mix(L.roll[0], L.roll[1], ss(0, 0.55, u)) * (1 - ss(0.62, 1, u)), y = on ? 0 : L.lift * Math.pow(Math.sin(Math.PI * Math.pow(u, 0.85)), 1.15);
            const Ry = rot([0, 1, 0], turn / RAD), Rf = mul(Ry, rot([1, 0, 0], r)), foot = [x + L.side * (on ? 0 : 5 * Math.sin(Math.PI * u)), N.ground + y, z];
            // it turns about the line of its claws: heel up, the claws stay on the ground
            const piv = [0, 0, L.tip], ank = sub(L.C, L.foot), Wr = add(foot, add(app(Ry, piv), app(Rf, sub(ank, piv))));
            // under the rim there is no room above the limb: with the foot in the air elbow and knee dip outward
            const dip = L.dip * (on ? Math.max(0.6 * ss(0.62, 1, f.s), 0.5 * (1 - ss(0, 0.12, f.s))) : u < 0.5 ? 0.6 + 0.4 * ss(0, 0.25, u) : 1 - 0.5 * ss(0.78, 1, u));
            // reaching forward the shoulder rises (the blade slides up inside the shell), so the arm clears the breast plate's border
            const S1 = add(P.O[L.J[0]], app(shell, [0, L.up * ss(4, 44, (Wr[2] - P.O[L.J[0]][2])), 0]));
            const A = onFoot(S1, Wr, { ...L, pole: unit([L.pole[0], L.pole[1] - dip, L.pole[2]]) }, shell), i = L.J;
            const D1 = blend(A.D1, P.R[i[0]], k), D2 = blend(A.D2, P.R[i[1]], k), D3 = blend(Rf, P.R[i[2]], k), S0 = add(sc(A.S, 1 - k), sc(P.O[i[0]], k));
            rig.set(P, i[0], D1, S0);
            rig.set(P, i[1], D2, null); rig.set(P, i[2], D3, null);
            feet.push({ key: L.key, on, s: f.s, x: f.x, z: f.z, miss: A.miss, wrist: P.O[i[2]] });
        }
        return { ...P, body: s.body, q, w, om, c, feet };
    }
    return { rig, at, steps, tell: H.tell, legs };
}

// ================================================================================================================================ 7 THE ENGINE'S CASE
export function shelledMotion(bones, seed, group, sp, opts = {}, record = null) {
    const N = record ?? sp.shelled, root = bones.get('root');
    if (!N || !root) return null;
    const P0 = root.parent, r0 = { p: root.position.clone(), q: root.quaternion.clone() };
    const path = gaitScheduler(group, r0, [], { duty: 0.8, stride: 1, fMin: 0, fMax: 9, lift: 0, walkSpeed: N.gait.usual ?? 0.06, turnRate: N.gait.turn ?? 0.25 }, opts);
    path.setFrameNode?.(P0);
    const ctl = path.controls, A = shelled(N, path, { seed, mm: 1 / N.unit, life: opts.life?.schedule ?? [] }), { names, parent } = A.rig, B = names.map((n) => bones.get(n)), U = N.unit;
    for (const n of ['speed', 'turn', 'walkTo', 'setHeading']) { const f = ctl[n]; if (f) ctl[n] = (...a) => { const r = f(...a); A.steps.cut(ctl.now); return r; }; }
    let last = null;
    function motion(t) {
        ctl.now = t;
        const p = last = A.at(t), b = p.body, cs = Math.cos(b.th / 2), sn = Math.sin(b.th / 2);
        names.forEach((n, i) => {
            const j = B[i], u = parent[i], s = p.S[i];
            if (!j) return;
            if (u < 0) { j.position.set(b.x * U, r0.p.y, b.z * U); j.quaternion.set(0, sn, 0, cs); return; }
            const T = tr(p.R[u]), v = app(T, sub(p.O[i], p.O[u])), q = quat(mul(T, p.R[i]));
            j.position.set(v[0] * U, v[1] * U, v[2] * U); j.quaternion.set(q[0], q[1], q[2], q[3]);
            if (s) j.scale.set(s[0], s[1], s[2]);
        });
        group.updateMatrixWorld(true);
        return last;
    }
    const at = (o) => o?.at ?? ctl.now ?? 0, say = (o, c) => A.tell(at(o), { ...c, ...(o?.in != null ? { in: o.in } : {}) });
    const animal = {
        look: (y, p = 0, o) => say(o, { look: [y, p] }), hide: (o) => { ctl.speed?.(0); say(o, { hide: o?.to ?? 1 }); }, come: (o) => say(o, { come: 1 }), bite: (o) => { ctl.speed?.(0); say(o, { bite: 1 }); },
        blink: (o) => say(o, { blink: 1 }), jaw: (x, o) => say(o, { jaw: x }), lids: (x, o) => say(o, { lids: x }), record: N,
    };
    return { motion, controls: ctl, animal, legs: A.legs, probe: () => last?.feet ?? [], case: 'shelled', record: N, root };
}
