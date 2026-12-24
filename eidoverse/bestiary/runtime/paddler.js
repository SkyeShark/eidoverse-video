// paddler.js: HOW A PLATYPUS LIVES. She rests and breathes, walks on her knuckles, rows at the surface with her forefeet, dives and sweeps her bill over the ground. No clip and no baked curve:
// functions of her own time and of the orders given, for any animal whose glb says extras.bestiary.motion.case 'paddler' and whose joints have these names (rest turns none, x to its left, y up, z forward).
//
//     const her = await Bestiary.create({ species: 'platypus' });          at rest where the group stands; heading 0 looks along +z
//     her.walk();  her.swim();  her.dive(0.35);  her.rest()               what she does next (dive: so many metres under the surface); she passes softly from one to the other
//     her.speed(0.12);  her.turn(0.6)                                     m/s (null: each gait's own), rad/s (+ to her left); they hold until the next order
//     her.water(0.25)                                                     height of the water's surface over the group's zero (null: none); her coat knows it too: under it matt and loose, over it wet and shining
//     her.mouth(0 .. 1);  her.setHeading(a);  her.pose()                  -> { x, y, z, heading }
//     create({ paddler: { schedule: [[0, { do: 'rest' }], [3, { do: 'walk' }], [9, { do: 'swim', turn: 0.3 }]] } })       the same orders written down beforehand
// In the water she is wet at once; on land she dries within a minute and a half (dries: seconds, 0: her wetness is yours, her.wet()).
//
// THE WALK plants each foot: where it is set down it stays until the body has gone over it; shoulder and elbow are solved for that place in every picture, never farther than the limb is long.
const THREE = globalThis.THREE;
const { Quaternion: Q, Vector3: V3, Matrix4: M4 } = THREE;
const RAD = Math.PI / 180, TAU = Math.PI * 2, DT = 1 / 120;
const clamp = (x, a, b) => (x < a ? a : x > b ? b : x), frac = (x) => x - Math.floor(x);
const ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const X = new V3(1, 0, 0), Y = new V3(0, 1, 0), Z = new V3(0, 0, 1), SIN = Math.sin, COS = Math.cos;
const ax = (v, deg) => new Q().setFromAxisAngle(v, deg * RAD);
const eul = (x, y, z) => ax(Y, y).multiply(ax(X, x)).multiply(ax(Z, z));                  // first the roll, then the lift, then the swing
const mir = (q) => new Q(q.x, -q.y, -q.z, q.w);                                             // her left side's turn on her right side

export const PADDLER = {
    // own speed (m/s) and beats a second at it
    walk: { speed: 0.060, beat: 1.0, duty: 0.66, chest: 13, hips: 9, up: 0.0084, fore: { x: 0.058, y: 0.0167, z: 0.062, lift: 0.011, out: -12, toes: 0, at: 0 }, hind: { x: 0.052, y: 0.0165, z: -0.084, lift: 0.009, out: 24, toes: 8, at: -0.25 } },
    swim: { speed: 0.34, beat: 0.952, line: 0.0425 },
    dive: { speed: 0.42, beat: 1.163, depth: 0.30, steepest: 26 },
    row: { fw: -36, bk: 50, low: -26, back_low: 7, hand: 0.10, hind: 47, hindfoot: 27, hind_low: -16 },
    // the soft trunk: so much broader, higher, longer at each joint (bunched on land, flat in the water)
    loaf: { pelvis: [1.08, 1.03, 0.93], spine_1: [1.12, 1.13, 0.90], spine_2: [1.13, 1.22, 0.89], chest: [1.11, 1.22, 0.91], neck: [1.04, 1.07, 0.96], tail_1: [1.03, 1, 1] },
    low: { pelvis: [0.96, 0.74, 1.02], spine_1: [0.95, 0.71, 1.04], spine_2: [0.95, 0.71, 1.04], chest: [0.95, 0.78, 1.03], neck: [0.98, 0.92, 1.02], tail_1: [0.97, 0.90, 1] },
    long: { pelvis: [0.90, 0.83, 1.03], spine_1: [0.88, 0.80, 1.05], spine_2: [0.88, 0.80, 1.05], chest: [0.91, 0.85, 1.04], neck: [0.97, 0.95, 1.02], tail_1: [0.96, 0.95, 1] },
    going: { pelvis: [1.02, 1, 0.98], spine_1: [1.04, 1.04, 0.97], spine_2: [1.05, 1.07, 0.96], chest: [1.03, 1.06, 0.97], neck: [1.01, 1.02, 0.98] },
    // each finger's own axis to bend about, which way it closes, how far it stands from the hand's middle (degrees)
    fingers: {
        fore: { up: [0.0603, 0.99813, 0.00955], bend: [[0.89728, -0.05001, -0.43861], [0.58695, -0.02772, -0.80915], [0.15643, 0, -0.98769], [-0.30818, 0.02772, -0.95092], [-0.70562, 0.04939, -0.70687]], close: [1, 1, -1, -1, -1], angles: [-55, -27, 0, 27, 54], joint: 'd', web: 'w', end: 'hand', fold: [[0.97414, -0.06093, 0.21759], [0.81318, -0.04357, -0.58038], [0.1843, -0.00173, -0.98287], [-0.55676, 0.04157, -0.82964], [-0.98976, 0.06103, -0.12901]], turn: 156 },          // (fold: the line round the foot on which the web turns under, its way at each finger; turn: how far)
        hind: { up: [0.04124, 0.99863, -0.03222], bend: [[0.05163, -0.03434, -0.99808], [-0.32592, -0.01704, -0.94524], [-0.6293, 0.00091, -0.77716], [-0.84768, 0.0179, -0.53021], [-0.97369, 0.03294, -0.22548]], close: [1, 1, -1, -1, -1], angles: [-41, -19, 1, 20, 39], joint: 't', web: null, end: 'foot' },
    },
    soft: 0.8, gain: 0.35, dries: 90,                              // seconds from one gait to the next; m/s more in a second; seconds until she is dry
};

export function paddlerMotion(bones, seed = 1, group = null, sp = {}, opts = {}) {
    const own = { ...(sp.paddler || {}), ...(opts.paddler || {}) }, N = {};
    for (const k of Object.keys(PADDLER)) N[k] = own[k] && typeof PADDLER[k] === 'object' ? { ...PADDLER[k], ...own[k] } : own[k] ?? PADDLER[k];
    const name = [], parent = [], rest = [], node = [];
    const order = (b, up) => { if (b.isBone || bones.get?.(b.name) === b) { up = name.push(b.name) - 1; parent.push(name.indexOf(b.parent?.name)); rest.push(b.position.clone()); node.push(b); } for (const c of b.children) order(c, up); };
    let top = bones.get('pelvis'); while (top.parent && bones.get(top.parent.name) === top.parent) top = top.parent;
    order(top, -1);
    const ix = Object.fromEntries(name.map((n, i) => [n, i])), WM = name.map(() => new M4()), ONE = [1, 1, 1];
    const F3 = Object.fromEntries(Object.entries(N.fingers).map(([k, f]) => [k, { ...f, up: new V3(...f.up).normalize(), bend: f.bend.map((v) => new V3(...v).normalize()), fold: f.fold?.map((v) => new V3(...v).normalize()) }]));

    // ---------------------------------------------------------------- a pose: { turns: { joint: quaternion }, girth, root: { y, e: [lift, swing, roll] } }
    const feet = (T, k, sd, bend, web, spread) => {
        const f = F3[k];
        for (let i = 0; i < 5; i++) {
            const q = ax(f.bend[i], bend).multiply(ax(f.up, f.close[i] * Math.abs(f.angles[i] * (1 - spread))));
            T[`${k}_${sd}_${f.joint}${i + 1}`] = sd === 'L' ? q : mir(q);
            if (f.web && web) { const w = ax((f.fold || f.bend)[i], (f.turn ?? 142) * web); T[`${k}_${sd}_${f.web}${i + 1}`] = sd === 'L' ? w : mir(w); }
        }
    };
    const pulse = (p, a, b, c, d) => { p = frac(p); const q = p > 0.5 * (d + 1 + a) ? p - 1 : p; return ss(a, b, q) * (1 - ss(c, d, q)); };
    function stroke(T, sd, p, reach) {                             // 0 .. .42 the stroke with the web open and the palm turned back, then edge on and folded forward again
        p = frac(p);
        const R = N.row, w = 0.42, fw = R.fw * reach, bk = R.bk, s = p < w ? p / w : (p - w) / (1 - w), e = 0.5 - 0.5 * COS(Math.PI * s);
        const y = p < w ? fw + (bk - fw) * (0.35 * s + 0.65 * e) : bk + (fw - bk) * e, o = pulse(p, -0.06, 0.05, 0.36, 0.47);
        const down = p < w ? -17 * SIN(Math.PI * s) * (1 - 0.6 * s) + R.low * ss(0, 1, s) : R.low * (1 - ss(0.35, 1, s)) + R.back_low * SIN(Math.PI * s);
        const put = (n, q) => { T[`fore_${sd}_${n}`] = sd === 'L' ? q : mir(q); };
        put('1', ax(Y, y * 0.72).multiply(ax(Z, down)).multiply(ax(X, 30 * o))); put('2', ax(Y, y * 0.10)); put('hand', ax(Y, y * R.hand - 10 * (1 - o)).multiply(ax(X, 46 * o)));
        feet(T, 'fore', sd, -5 * o + 22 * (1 - o), 0.62 * (1 - o), o + 0.48 * (1 - o));
    }
    function trail(T, sd, p, a) {                                  // the hindfeet lie back beside the tail and steer
        const k = SIN(TAU * p), R = N.row, put = (n, q) => { T[`hind_${sd}_${n}`] = sd === 'L' ? q : mir(q); };
        put('1', ax(Y, R.hind + 7 * a * k).multiply(ax(Z, R.hind_low + 4 * a * COS(TAU * p)))); put('foot', ax(Y, R.hindfoot + 5 * a * k).multiply(ax(X, 10 * a * Math.max(k, 0))));
        feet(T, 'hind', sd, 8 + 6 * a * k, 0, 0.62);
    }
    function trunk(p, sway, L, sweep, nod, turn) {                 // each part a little later than the one before it; in a turn she bends into it
        const s = (q, a) => a * SIN(TAU * (p - q)), b = 7 * turn;
        return {
            pelvis: eul(0, s(0.10, -0.5 * sway) - 0.3 * b, s(0.05, 2.2)), spine_1: eul(L[0], s(0.06, 0.5 * sway) + 0.5 * b, 0), spine_2: eul(L[1], s(0.02, 0.6 * sway) + 0.7 * b, s(0, -1.2)), chest: eul(L[2], s(-0.03, 0.8 * sway) + 0.8 * b, s(0, -1.6)),
            neck: eul(L[3], s(-0.03, -1.1 * sway) + 0.45 * sweep + b, s(0, 1)), head: eul(L[4] + nod, s(-0.05, -1.2 * sway) + 0.75 * sweep + b, 0),
            tail_1: eul(L[5], s(0.18, 1.6 * sway) + 0.8 * b, s(0.1, -1.5)), tail_2: eul(L[6], s(0.26, 1.8 * sway) + 0.8 * b, 0), tail_3: eul(L[7], s(0.34, 1.9 * sway) + 0.8 * b, 0), tail_4: eul(L[8], s(0.42, 1.8 * sway) + 0.6 * b, 0),
        };
    }
    const GAITS = {
        rest(s) {
            const t = s.t, b = SIN(TAU * 0.55 * t), look = SIN(0.9 * t + 0.4) + 0.4 * SIN(2.1 * t), nod = SIN(1.3 * t + 1), T = {
                spine_1: eul(0, 3, 0), spine_2: eul(0, 4, 0), chest: eul(0, 5, 0), neck: eul(2 + 1.6 * nod, 8 + 3 * look, 0), head: eul(3 + 2.2 * nod, 9 + 5 * look, 1.5 * SIN(0.7 * t)),
                tail_1: eul(2, -5, 0), tail_2: eul(0, -7 + 1.5 * SIN(0.8 * t), 0), tail_3: eul(-1, -7 + 2 * SIN(0.8 * t - 0.5), 0), tail_4: eul(-2, -5, 0),
                fore_L_1: eul(0, -24, -6.1), fore_R_1: eul(0, 23, 6.6), fore_L_hand: eul(0, -52, 4), fore_R_hand: eul(0, 52, -4), hind_L_1: eul(0, 22, -8), hind_R_1: eul(0, -23, 8), hind_L_foot: eul(0, 14, 0), hind_R_foot: eul(0, -14, 0),
            };
            for (const sd of ['L', 'R']) { feet(T, 'fore', sd, 12, 1, 0.28); feet(T, 'hind', sd, 4, 0, 0.8); }
            const g = {}; for (const [k, v] of Object.entries(N.loaf)) g[k] = /spine|chest/.test(k) ? [v[0] * (1 + 0.012 * b), v[1] * (1 + 0.010 * b), v[2]] : v;
            return { T, girth: g, y: 0.0066, e: [0, 0, 0] };
        },
        swim(s) {
            const p = s.F.swim, T = trunk(p, 4.6, [0.5, 0.5, -5.2, -8.6, -1.8, 7, 3.5, -2, -2], 0, 1.2 * SIN(2 * TAU * p + 0.6) + 0.8 * SIN(1.7 * s.t), s.bend);
            stroke(T, 'L', p, 1); stroke(T, 'R', p + 0.5, 1); trail(T, 'L', 0.5 * p + 0.1, 0.7); trail(T, 'R', 0.5 * p + 0.62, 0.7);
            return { T, girth: N.low, y: -N.swim.line + 0.0022 * SIN(2 * TAU * p + 1) + 0.0012 * SIN(2.3 * s.t), e: [1.2 * SIN(2 * TAU * p + 1.4), 3 * SIN(0.55 * s.t), 5.5 * SIN(TAU * p + 0.5) - 14 * s.bend] };
        },
        dive(s) {
            const p = s.F.dive, sweep = 11 * SIN(TAU * 2.1 * s.t) * (0.8 + 0.2 * SIN(1.1 * s.t)), T = trunk(p, 3.2, [0, 0, 1, 2, 5, -2, -1.5, -1, 0], sweep, 0, s.bend);
            stroke(T, 'L', p, 1.12); stroke(T, 'R', p + 0.5, 1.12); trail(T, 'L', 0.5 * p + 0.1, 1); trail(T, 'R', 0.5 * p + 0.62, 1);
            return { T, girth: N.long, y: -0.030 + 0.004 * SIN(2 * TAU * p), e: [s.pitch + 1.5 * SIN(2 * TAU * p), 5 * SIN(0.7 * s.t), 4 * SIN(TAU * p + 0.5) - 18 * s.bend] };
        },
        walk(s) {
            const G = N.walk, p = s.F.walk, c = (q, a) => -a * COS(TAU * (p - q)), hips = c(G.hind.at, G.hips) - 4 * s.bend, chest = c(G.fore.at, G.chest) + 7 * s.bend, d = chest - hips, r = SIN(TAU * (p + 0.10)), n2 = SIN(2 * TAU * p);
            const T = {
                pelvis: eul(1, hips, 2.2 * r), spine_1: eul(-0.5, 0.34 * d, 0), spine_2: eul(-0.5, 0.36 * d, -1.6 * r), chest: eul(0, 0.30 * d, -1.6 * r), neck: eul(3 + 1.2 * n2, -0.42 * chest + 9 * s.bend, 0), head: eul(3.5 - 1.2 * n2, -0.46 * chest + 4 * SIN(1.3 * s.t) + 9 * s.bend, 0),
                tail_1: eul(-11.5, 0.8 * c(0.12, 11), 0), tail_2: eul(1.5, 0.8 * c(0.22, 10), 0), tail_3: eul(4, 0.8 * c(0.32, 10), 0), tail_4: eul(3.5, 0.8 * c(0.40, 9), 0),
            };
            const P = { T, girth: N.going, y: G.up + 0.0013 * COS(2 * TAU * p + 0.6), e: [0, 0, 0], x: 0 };
            frames(P, s);
            // the trunk bends about its own line: shoulders and hips keep to the path, one on each side of it
            const aside = (n) => tv.setFromMatrixPosition(WM[ix[n]]).sub(ta.set(s.x, 0, s.z)).dot(tb.set(COS(s.H), 0, -SIN(s.H)));
            P.x = -0.5 * (aside('chest') + aside('pelvis')); frames(P, s);
            for (const k of ['fore', 'hind']) for (const sd of ['L', 'R']) reach(P, s, k, sd);
            return P;
        },
    };

    // ---------------------------------------------------------------- frames: every joint's place without the trunk's girth, in the group
    const ROOT = new M4(), tm = new M4(), tq = new Q(), tv = new V3(), ta = new V3(), tb = new V3();
    const rootOf = (P, s) => ROOT.makeRotationY(s.H).setPosition(s.x + (P.x || 0) * COS(s.H), s.y + P.y, s.z - (P.x || 0) * SIN(s.H)).multiply(tm.makeRotationFromQuaternion(eul(...P.e)));
    function frames(P, s, W = WM) {
        rootOf(P, s);
        for (let i = 0; i < name.length; i++) {
            const g = parent[i] >= 0 ? P.girth[name[parent[i]]] || ONE : ONE, r = rest[i];
            tm.makeRotationFromQuaternion(P.T[name[i]] || tq.identity()).setPosition(r.x * g[0], r.y * g[1], r.z * g[2]);
            W[i].multiplyMatrices(parent[i] >= 0 ? W[parent[i]] : ROOT, tm);
        }
    }
    // shoulder's swing and drop and the elbow's swing, so that the wrist comes to its place
    const guess = {};
    function reach(P, s, k, sd) {
        const g = N.walk[k], m = sd === 'L' ? 1 : -1, up = k === 'fore' ? 'chest' : 'pelvis', f = F3[k], i1 = ix[`${k}_${sd}_1`], i2 = ix[`${k}_${sd}_2`], i3 = ix[`${k}_${sd}_${f.end}`], gg = P.girth[up] || ONE;
        const A = WM[ix[up]], o1 = rest[i1].clone().multiply(new V3(...gg)).applyMatrix4(A), base = new Q().setFromRotationMatrix(A), far = 0.99 * (rest[i2].length() + rest[i3].length());
        const foot = s.feet[k + sd], goal = foot.at.clone().sub(o1), near = goal.length();
        if (near > 0.97 * far) goal.multiplyScalar(Math.min(1, far * (1 - 0.03 * Math.exp(-Math.max(near - far, 0) / 0.004)) / near));          // never farther than the limb is long, and gently so
        goal.applyQuaternion(base.clone().invert());                // in the shoulder's own frame
        const turnsOf = (x) => [ax(Y, x[0]).multiply(ax(Z, x[1])), ax(Y, x[2]).multiply(ax(Z, 0.5 * x[1]))];
        const miss = (x) => { const [a, b] = turnsOf(x), v = rest[i3].clone().applyQuaternion(b).add(rest[i2]).applyQuaternion(a).sub(goal).multiplyScalar(1000); return [v.x, v.y, v.z, 0.05 * (x[2] - 0.25 * x[0])]; };
        const x = guess[k + sd] || (k === 'fore' ? [22 * m, -8 * m, -45 * m] : [-28 * m, -8 * m, 45 * m]);
        for (let n = 0; n < 9; n++) {
            const f0 = miss(x), J = [0, 1, 2].map((j) => { const y = x.slice(); y[j] += 0.5; return miss(y).map((v, i) => (v - f0[i]) / 0.5); });
            // least squares in three unknowns: the normal equations
            const a = [0, 1, 2].map((i) => [0, 1, 2].map((j) => J[i].reduce((t, v, q) => t + v * J[j][q], i === j ? 0.03 : 0))), b = [0, 1, 2].map((i) => -J[i].reduce((t, v, q) => t + v * f0[q], 0));
            const det = (q) => q[0][0] * (q[1][1] * q[2][2] - q[1][2] * q[2][1]) - q[0][1] * (q[1][0] * q[2][2] - q[1][2] * q[2][0]) + q[0][2] * (q[1][0] * q[2][1] - q[1][1] * q[2][0]), D = det(a);
            for (let i = 0; i < 3; i++) x[i] += clamp(det(a.map((row, r) => row.map((v, j) => (j === i ? b[r] : v)))) / D, -14, 14);
            // the elbow points back, the knee forward; a shoulder drops farther than it lifts
            const c = k === 'fore' ? 1 : -1; x[0] = m * c * clamp(m * c * x[0], -50, 100); x[1] = m * clamp(m * x[1], -70, 28); x[2] = m * c * clamp(m * c * x[2], -118, -2);
        }
        guess[k + sd] = x;
        const [a, b] = turnsOf(x), h = foot.lift;
        P.T[`${k}_${sd}_1`] = a; P.T[`${k}_${sd}_2`] = b;
        // the foot lies level and keeps its heading while it stands
        const level = ax(Y, s.H / RAD).multiply(ax(Y, m * g.out * (1 - (k === 'fore' ? 0.62 : 0.1) * h))).multiply(ax(X, (k === 'fore' ? 26 : 34) * h)).multiply(ax(Z, -m * (g.toes || 0)));          // (toes: the heel stands off the ground, the toes come down to it)
        P.T[`${k}_${sd}_${f.end}`] = base.clone().multiply(a).multiply(b).invert().multiply(level);
        if (k === 'fore') feet(P.T, k, sd, 25 + 16 * h, 1, 0.28 - 0.08 * h); else feet(P.T, k, sd, 17 + 20 * h, 0, 0.80 - 0.08 * h);
    }

    // ---------------------------------------------------------------- her state, a hundred and twenty small steps a second
    const log = [...(own.schedule || [])].map(([t, o]) => [t, o]).sort((a, b) => a[0] - b[0]);
    // where a foot belongs beside her body `dt` seconds from now, along the bow she is walking
    const footAt = (s, k, sd, dt = 0) => { const g = N.walk[k], m = sd === 'L' ? 1 : -1, h = s.H + 0.5 * s.w * dt; return new V3(m * g.x, g.y, g.z).applyAxisAngle(Y, s.H + s.w * dt).add(tv.set(s.x + SIN(h) * s.v * dt, s.y, s.z + COS(h) * s.v * dt)); };
    const fresh = () => {
        const s = { t: 0, x: 0, y: 0, z: 0, H: own.heading ?? 0, v: 0, w: 0, bend: 0, pitch: 0, vy: 0, wet: own.wet ?? 0, gape: 0, mode: own.do ?? 'rest', F: { walk: 0, swim: 0, dive: 0 }, W: { rest: 0, walk: 0, swim: 0, dive: 0 }, told: { speed: null, turn: 0, gape: 0, water: own.water ?? null, depth: N.dive.depth }, next: 0, feet: {} };
        s.W[s.mode] = 1; if (/swim|dive/.test(s.mode)) s.y = (s.told.water ?? 0) - (s.mode === 'dive' ? s.told.depth : 0);
        for (const k of ['fore', 'hind']) for (const sd of ['L', 'R']) s.feet[k + sd] = { at: footAt(s, k, sd, 0), from: null, lift: 0, n: null };
        return s;
    };
    function take(s, o) {
        if (o.do) { s.mode = o.do; if (o.do === 'dive' && o.depth != null) s.told.depth = o.depth; }
        for (const k of ['speed', 'turn', 'water']) if (k in o) s.told[k] = o[k];
        if (o.do) s.told.halt = false; if ('to' in o) s.told.to = o.to; else if (o.do || 'turn' in o || 'heading' in o) { if (s.told.to && !('turn' in o)) s.told.turn = 0; s.told.to = null; }          // (any other order ends the way to a place)
        if ('mouth' in o) s.told.gape = o.mouth; if ('heading' in o) s.H = o.heading;
    }
    function step(s) {
        while (s.next < log.length && log[s.next][0] <= s.t + 1e-9) take(s, log[s.next++][1]);
        s.t += DT;
        const inWater = s.mode === 'swim' || s.mode === 'dive', G = N[s.mode], goV = s.mode === 'rest' || s.told.halt ? 0 : s.told.speed ?? G.speed;
        if (s.told.to) {                                             // on her way to a place: she steers toward it and stops there (on land she rests, in the water she floats)
            const dx = s.told.to[0] - s.x, dz = s.told.to[1] - s.z;
            if (Math.hypot(dx, dz) < 0.05) { s.told.to = null; s.told.turn = 0; if (inWater) s.told.halt = true; else s.mode = 'rest'; }
            else { let e = Math.atan2(dx, dz) - s.H; e -= TAU * Math.round(e / TAU); s.told.turn = clamp(1.6 * e, -1.6, 1.6); }
        }
        for (const k in s.W) s.W[k] = clamp(s.W[k] + (k === s.mode ? 1 : -1) * DT / N.soft, 0, 1);
        s.v += clamp(goV - s.v, -N.gain * DT, N.gain * DT); s.w += (clamp(s.told.turn, -(s.mode === 'walk' ? 0.55 : 1.6), s.mode === 'walk' ? 0.55 : 1.6) * Math.min(1, s.v / 0.03) - s.w) * Math.min(1, 3 * DT); s.bend += (clamp(s.w / 0.9, -1, 1) - s.bend) * Math.min(1, 4 * DT);
        s.H += s.w * DT; s.x += SIN(s.H) * s.v * DT; s.z += COS(s.H) * s.v * DT;
        s.F.walk += inWater ? 0 : DT * N.walk.beat * clamp(s.v / N.walk.speed, 0, 1.7);                   // (in the water her step stands still where it was)
        s.F.swim += DT * N.swim.beat * clamp(Math.sqrt(s.v / N.swim.speed), 0.45, 1.6); s.F.dive += DT * N.dive.beat * clamp(Math.sqrt(s.v / N.dive.speed), 0.45, 1.6);
        const top = s.told.water ?? 0, goY = s.mode === 'swim' ? top : s.mode === 'dive' ? top - s.told.depth : 0, was = s.vy;
        s.vy += ((goY - s.y) * 5.0 - s.vy * 4.2) * DT; s.vy = clamp(s.vy, -0.22, 0.22); s.y += s.vy * DT;                            // (sinks and rises like something heavy)
        s.pitch += (clamp(Math.atan2(-s.vy, Math.max(s.v, 0.12)) / RAD, -N.dive.steepest, N.dive.steepest) - s.pitch) * Math.min(1, 5 * DT);
        s.gape += clamp(s.told.gape - s.gape, -5 * DT, 5 * DT);
        s.wet = inWater ? Math.min(1, s.wet + DT / 0.4) : N.dries > 0 ? Math.max(0, s.wet - DT / N.dries) : s.wet;
        // the four feet
        const P = N.walk, T = 1 / Math.max(P.beat * clamp(s.v / P.speed, 0.05, 1.7), 1e-3);
        for (const k of ['fore', 'hind']) for (const sd of ['L', 'R']) {
            const f = s.feet[k + sd], a = s.F.walk - P[k].at - (sd === 'R' ? 0.5 : 0), n = Math.floor(a), q = a - n;
            // she leaves the ground, or comes too fast for her steps: the feet let go of their places and go along beside her
            if (s.W.walk < 0.02 || inWater || s.v > 1.7 * P.speed || (f.free && q >= P.duty)) { const free = footAt(s, k, sd, 0); if (s.W.walk < 0.02) f.at.copy(free); else { f.at.x += SIN(s.H) * s.v * DT; f.at.z += COS(s.H) * s.v * DT; f.at.y += s.vy * DT; f.at.lerp(free, 1 - Math.exp(-DT / 0.10)); } f.from = null; f.lift *= Math.exp(-DT / 0.06); f.free = true; continue; }
            f.free = false;                                               // (and take hold again when the next step would set them down)
            if (q < P.duty) { f.lift = 0; f.from = null; } else {        // in the air: from where it stood to where the body will want it
                const u = (q - P.duty) / (1 - P.duty), e = u * u * u * (u * (u * 6 - 15) + 10); f.from ??= f.at.clone();
                const goal = footAt(s, k, sd, T * (P.duty / 2 + (1 - q))); f.lift = SIN(Math.PI * u) ** 1.2;
                f.at.lerpVectors(f.from, goal, e); f.at.y = s.y + P[k].y + P[k].lift * f.lift;
            }
        }
        if (!isFinite(was)) s.vy = 0;
    }
    let S = fresh(), last = 0;
    const to = (t) => { if (t < S.t - 1e-6) { S = fresh(); for (const k in guess) delete guess[k]; } while (S.t < t - 1e-6) step(S); return S; };

    // ---------------------------------------------------------------- a picture
    const jaw = { q: ax(X, 0) }, I1 = new M4(), I2 = new M4(), sum = new Q(), W2 = name.map(() => new M4());
    let coat = null;
    function motion(t) {
        last = t; const s = to(Math.max(0, t));
        const on = Object.keys(s.W).filter((k) => s.W[k] > 0.001), w = on.map((k) => ss(0, 1, s.W[k])), all = w.reduce((a, b) => a + b, 0), poses = on.map((k) => GAITS[k](s));
        const P = { T: {}, girth: {}, x: 0, y: 0, e: [0, 0, 0] };
        for (let i = 0; i < name.length; i++) {                       // the gaits laid together joint by joint
            const n = name[i]; sum.set(0, 0, 0, 0); let r0 = null; const g = [0, 0, 0];
            poses.forEach((p, j) => { const q = p.T[n], k = w[j] / all, x = q ? q.x : 0, y = q ? q.y : 0, z = q ? q.z : 0, c = q ? q.w : 1, sg = r0 && r0[0] * x + r0[1] * y + r0[2] * z + r0[3] * c < 0 ? -1 : 1; r0 ??= [x, y, z, c]; sum.x += k * sg * x; sum.y += k * sg * y; sum.z += k * sg * z; sum.w += k * sg * c; const h = p.girth[n] || ONE; g[0] += k * h[0]; g[1] += k * h[1]; g[2] += k * h[2]; });
            P.T[n] = sum.clone().normalize(); P.girth[n] = g;
        }
        poses.forEach((p, j) => { const k = w[j] / all; P.x += k * (p.x || 0); P.y += k * p.y; for (let c = 0; c < 3; c++) P.e[c] += k * p.e[c]; });
        if (s.gape > 0.001) { const g = ss(0, 1, s.gape); P.T.jaw = ax(X, 17.5 * g); P.T.bill = ax(X, -3 * g); for (const [n, a] of [['tongue_0', -5], ['tongue_1', -7], ['tongue_2', -6]]) if (n in ix) P.T[n] = ax(X, a * g); }
        frames(P, s, W2);
        for (let i = 0; i < name.length; i++) {                       // each joint wears its own girth, its children do not
            const b = node[i], g = P.girth[name[i]], pi = parent[i];
            I2.copy(W2[i]).scale(tv.set(g[0], g[1], g[2]));
            if (pi >= 0) { const h = P.girth[name[pi]]; I1.copy(W2[pi]).scale(tv.set(h[0], h[1], h[2])).invert(); I2.premultiply(I1); }
            b.matrixAutoUpdate = false; b.matrix.copy(I2); b.matrix.decompose(b.position, b.quaternion, b.scale); b.matrix.copy(I2); b.matrixWorldNeedsUpdate = true;
        }
        if (coat) { if (N.dries > 0) coat.wet.value = s.wet; coat.film.value = 0.35 * s.W.swim * ss(0.3, 1, s.wet); if (s.told.water != null) { tv.set(0, s.told.water, 0); if (group) { group.updateWorldMatrix(true, false); tv.applyMatrix4(group.matrixWorld); } coat.waterline.value = tv.y; } else coat.waterline.value = -1000; }
    }

    const say = (o) => { log.splice(log.findIndex((e) => e[0] > S.t) < 0 ? log.length : log.findIndex((e) => e[0] > S.t), 0, [S.t, o]); };
    const controls = {
        now: 0, order: say,
        speed(v) { say({ speed: v }); }, turn(w) { say({ turn: w }); }, setHeading(a) { say({ heading: a }); }, rest() { say({ do: 'rest' }); }, walk() { say({ do: 'walk' }); }, swim() { say({ do: 'swim' }); }, dive(d) { say({ do: 'dive', ...(d != null ? { depth: d } : {}) }); },
        // x, z: a place of the group's own parent, metres
        walkTo(x, z, o = {}) { const p = new V3(x, 0, z); if (group) { group.updateMatrix(); p.applyMatrix4(group.matrix.clone().invert()); } say({ do: S.mode === 'swim' || S.mode === 'dive' ? S.mode : 'walk', to: [p.x, p.z], ...(o.speed != null ? { speed: o.speed } : {}) }); },
        water(y) { say({ water: y }); }, mouth(k) { say({ mouth: k }); },
        pose(t = last) { const s = to(Math.max(0, t)); return { x: s.x, y: s.y, z: s.z, heading: s.H, speed: s.v, does: s.mode }; }, moving() { return S.v > 0.01; },
    };
    return {
        case: 'paddler', motion, controls, numbers: N, probe: () => ({ ...S, feet: Object.fromEntries(Object.entries(S.feet).map(([k, f]) => [k, [...f.at.toArray(), f.lift]])) }),
        extend(api, U) { coat = U?.wetCoat || null; for (const k of ['rest', 'walk', 'swim', 'dive', 'water', 'mouth']) api[k] = controls[k]; },
    };
}
