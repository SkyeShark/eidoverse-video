// paddler.js: HOW A PLATYPUS LIVES. She rests and breathes, waddles on her knuckles, digs, shakes herself dry; in the water she floats flat and chews, rows with her forefeet, bends over like a duck and is gone,
// hunts along the bed with eyes, ears and nostrils shut, the bill sweeping to and fro, and comes up again like a cork. No clip and no baked curve: functions of her own time and of the orders given, for any animal whose glb says
// extras.bestiary.motion.case 'paddler' and whose joints have these names (rest turns none, x to its left, y up, z forward).
//
//     const her = await Bestiary.create({ species: 'platypus' });          at rest where the group stands; heading 0 looks along +z
//     her.walk();  her.stand();  her.rest();  her.dig(2);  her.shake();     on land (seconds for dig; a shake lasts 1.4 s and throws half the water off her)
//     her.swim();  her.float();  her.dive(0.35);  her.forage()              in the water: along the surface, flat on it, so many metres under it, along the bed with her bill in the gravel
//     her.groom('L')                                                        she rakes her flank with that hindfoot (afloat or at rest)
//     her.look(yaw, pitch, tilt) | her.lookAt(x, y, z, tilt) | her.look(null)     degrees from straight ahead (+ to her left, + up), or a place of the group's parent; tilt: the head laid on one side
//     her.speed(0.12);  her.turn(0.6)                                       m/s (null: each gait's own), rad/s (+ to her left); they hold until the next order
//     her.water(0.25)                                                       height of the water's surface over the group's zero (null: none); her coat knows it too: under it matt and loose, over it wet and shining
//     her.mouth(0 .. 1);  her.walkTo(x, z);  her.setHeading(a);  her.pose()   -> { x, y, z, heading, speed, does }
//     her.live({ home: [x, z], radius: 1.5 })  or create({ paddler: { live: { ... } } })          she lives by herself: about ten seconds afloat, half a minute below, now and then a scratch; without water she walks, digs, rests
//     her.traces()                                                          what she leaves behind her: rings, bubbles, drops, silt (runtime/water_life.js draws them)
//     create({ paddler: { ground: (x, z) => y, schedule: [[0, { do: 'rest' }], [3, { do: 'walk' }], [9, { do: 'swim', turn: 0.3 }]] } })       ground: the height of land and bed under her, in the group; the same orders written down beforehand
// In the water she is wet at once; on land she dries within a minute and a half (dries: seconds, 0: her wetness is yours, her.wet()).
//
// THE TRUNK FOLLOWS HER HEAD: the head turns first to where she wants to go, the chest after it, and every joint behind takes the way of the one before it, as late as the water carries it there (s.P lift, s.Y swing): so she goes over like a duck, tail last.
// In the water she has weight: thrust in strokes, drag along and across the body, air in her fur that lifts her.
// THE WALK plants each foot: where it is set down it stays until the body has gone over it; shoulder and elbow are solved for that place in every picture, never farther than the limb is long.
const THREE = globalThis.THREE;
const { Quaternion: Q, Vector3: V3, Matrix4: M4 } = THREE;
const RAD = Math.PI / 180, TAU = Math.PI * 2, DT = 1 / 120;
const clamp = (x, a, b) => (x < a ? a : x > b ? b : x), frac = (x) => x - Math.floor(x), mix = (a, b, k) => a + (b - a) * k;
const ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const X = new V3(1, 0, 0), Y = new V3(0, 1, 0), Z = new V3(0, 0, 1), SIN = Math.sin, COS = Math.cos;
const ax = (v, deg) => new Q().setFromAxisAngle(v, deg * RAD);
const eul = (x, y, z) => ax(Y, y).multiply(ax(X, x)).multiply(ax(Z, z));                  // first the roll, then the lift, then the swing
const mir = (q) => new Q(q.x, -q.y, -q.z, q.w);                                             // her left side's turn on her right side
const chance = (i, k = 0) => frac(SIN(i * 127.1 + k * 311.7 + 0.37) * 43758.5453);           // the same number for the same question
const LINE = ['head', 'neck', 'chest', 'spine_2', 'spine_1', 'pelvis', 'tail_1', 'tail_2', 'tail_3', 'tail_4'];          // from the head backward: each follows the one before it
const WATER = /^(swim|float|dive|forage)$/, NECK = 0.76;          // (NECK: the share of a turn of her head that the neck does; the bill and the skull are one stiff piece)

export const PADDLER = {
    // own speed (m/s) and beats a second at it
    walk: { speed: 0.060, beat: 1.0, fastest: 2.5, duty: 0.66, chest: 13, hips: 9, up: 0.0084, fore: { x: 0.0565, y: 0.0138, z: 0.0555, lift: 0.011, out: -12, toes: 0, at: 0, flat: [22.0, 1.7, -2.8, 0.4, 18.9] }, hind: { x: 0.052, y: 0.0152, z: -0.084, lift: 0.009, out: 24, toes: 8, at: -0.25, flat: [20.0, 4.9, 4.9, 11.1, 20.0] } },
    swim: { speed: 0.34, beat: 1.12, line: 0.0365 },          // (line: how deep the water stands on her; the bill lies level on it, the eye a little over it)
    float: { beat: 0.46 },
    dive: { speed: 0.44, beat: 1.55, depth: 0.30, steepest: 84 },
    forage: { speed: 0.13, beat: 1.75, hover: 0.066, sweep: 34, sweeps: 2.0, tip: [0, 0.001, 0.059] },          // (sweep: degrees to each side; sweeps: to and fro a second; tip: the bill's end from its joint)
    rise: 0.50,                                                      // m/s when she comes up
    row: { fw: -36, bk: 50, low: -26, back_low: 7, hand: 0.10, hind: 47, hindfoot: 27, hind_low: -16 },
    // how water carries and holds her: strokes push so hard (m/s2), drag across the body below and at the surface, a spring to her floating height and how far over and under it it reaches (m; `below` while she dives)
    drag: { push: 1.7, across: 5.0, awash: 3.6, lift: 60, crest: 0.066, sunk: 0.042, below: 0.0025 },
    // under water her fur moves in waves (coat.js: metres at the hairs' ends, waves a second, how close they follow each other)
    wave: { wind: 0.0020, sway: 0.0016, windFreq: 1.5, windK: 46, windSpeed: 1.6 },
    // a shake: beats a second at its height (a shaker of her weight: about eleven), degrees each joint of the line is thrown to both sides, how late each begins and ends (s), how far each lags in the beat (rad)
    shake: { beat: 10.5, long: 1.05, turn: [34, 38, 42, 46, 46, 42, 46, 52, 58, 62], late: [0, 0.02, 0.05, 0.09, 0.13, 0.17, 0.21, 0.25, 0.29, 0.33], lag: [0, 0.25, 0.55, 0.90, 1.25, 1.60, 1.95, 2.35, 2.75, 3.15] },
    // the soft trunk: so much broader, higher, longer at each joint (bunched on land, flat in the water)
    loaf: { pelvis: [1.08, 1.03, 0.93], spine_1: [1.12, 1.13, 0.90], spine_2: [1.13, 1.22, 0.89], chest: [1.11, 1.22, 0.91], neck: [1.04, 1.07, 0.96], tail_1: [1.03, 1, 1] },
    low: { pelvis: [0.96, 0.74, 1.02], spine_1: [0.95, 0.71, 1.04], spine_2: [0.95, 0.71, 1.04], chest: [0.95, 0.78, 1.03], neck: [0.98, 0.92, 1.02], tail_1: [0.97, 0.90, 1] },
    flat: { pelvis: [1.02, 0.76, 1.0], spine_1: [1.04, 0.73, 1.0], spine_2: [1.05, 0.73, 1.0], chest: [1.02, 0.79, 1.0], neck: [1.0, 0.93, 1.0], tail_1: [1.0, 0.90, 1] },
    long: { pelvis: [0.90, 0.83, 1.03], spine_1: [0.88, 0.80, 1.05], spine_2: [0.88, 0.80, 1.05], chest: [0.91, 0.85, 1.04], neck: [0.97, 0.95, 1.02], tail_1: [0.96, 0.95, 1] },
    arch: { pelvis: [0.95, 0.90, 1.0], spine_1: [0.95, 0.91, 1.0], spine_2: [0.95, 0.91, 1.0], chest: [0.95, 0.91, 1.01], neck: [0.98, 0.97, 1.0], tail_1: [0.97, 0.96, 1] },
    going: { pelvis: [1.02, 1, 0.98], spine_1: [1.04, 1.04, 0.97], spine_2: [1.05, 1.07, 0.96], chest: [1.03, 1.06, 0.97], neck: [1.01, 1.02, 0.98] },
    // each finger's own axis to bend about, which way it closes, how far it stands from the hand's middle (degrees)
    fingers: {
        fore: { up: [0.0603, 0.99813, 0.00955], bend: [[0.89728, -0.05001, -0.43861], [0.58695, -0.02772, -0.80915], [0.15643, 0, -0.98769], [-0.30818, 0.02772, -0.95092], [-0.70562, 0.04939, -0.70687]], close: [1, 1, -1, -1, -1], angles: [-55, -27, 0, 27, 54], joint: 'd', web: 'w', end: 'hand', fold: [[0.97414, -0.06093, 0.21759], [0.81318, -0.04357, -0.58038], [0.1843, -0.00173, -0.98287], [-0.55676, 0.04157, -0.82964], [-0.98976, 0.06103, -0.12901]], turn: 156 },          // (fold: the line round the foot on which the web turns under, its way at each finger; turn: how far)
        hind: { up: [0.04124, 0.99863, -0.03222], bend: [[0.05163, -0.03434, -0.99808], [-0.32592, -0.01704, -0.94524], [-0.6293, 0.00091, -0.77716], [-0.84768, 0.0179, -0.53021], [-0.97369, 0.03294, -0.22548]], close: [1, 1, -1, -1, -1], angles: [-41, -19, 1, 20, 39], joint: 't', web: null, end: 'foot' },
    },
    soft: 0.8, quick: 0.36, gain: 0.45, dries: 90,                 // seconds from one gait to the next, and between those of the water; m/s more in a second on land; seconds until she is dry
};

export function paddlerMotion(bones, seed = 1, group = null, sp = {}, opts = {}) {
    const own = { ...(sp.paddler || {}), ...(opts.paddler || {}) }, N = {};
    for (const k of Object.keys(PADDLER)) N[k] = own[k] && typeof PADDLER[k] === 'object' ? { ...PADDLER[k], ...own[k] } : own[k] ?? PADDLER[k];
    const ground = own.ground || (() => 0);
    const name = [], parent = [], rest = [], node = [];
    const order = (b, up) => { if (b.isBone || bones.get?.(b.name) === b) { up = name.push(b.name) - 1; parent.push(name.indexOf(b.parent?.name)); rest.push(b.position.clone()); node.push(b); } for (const c of b.children) order(c, up); };
    let top = bones.get('pelvis'); while (top.parent && bones.get(top.parent.name) === top.parent) top = top.parent;
    order(top, -1);
    const ix = Object.fromEntries(name.map((n, i) => [n, i])), WM = name.map(() => new M4()), ONE = [1, 1, 1];
    const F3 = Object.fromEntries(Object.entries(N.fingers).map(([k, f]) => [k, { ...f, up: new V3(...f.up).normalize(), bend: f.bend.map((v) => new V3(...v).normalize()), fold: f.fold?.map((v) => new V3(...v).normalize()) }]));
    // the line from head to tail: how far each joint lies from the one before it; and for every joint which one of the line carries it
    const line = LINE.map((n) => ix[n]), gap = line.map((i, k) => (k ? Math.max(0.02, (LINE[k].startsWith('tail') ? rest[i] : rest[line[k - 1]]).length()) : 0)), carried = name.map((n, i) => { let j = i; while (j >= 0 && !LINE.includes(name[j])) j = parent[j]; return LINE.indexOf(name[j]); });
    const limbOf = (k, sd) => { const a = ix[`${k}_${sd}_1`], out = []; for (let i = a; i < name.length; i++) { let j = i; while (j >= 0 && j !== a) j = parent[j]; if (j === a) out.push(i); } return out; };
    const LIMB = {}; for (const k of ['fore', 'hind']) for (const sd of ['L', 'R']) LIMB[k + sd] = limbOf(k, sd);
    const inLimb = new Set(Object.values(LIMB).flat());

    // ---------------------------------------------------------------- a pose: { turns: { joint: quaternion }, girth, y, e: [lift, swing, roll] }
    const feet = (T, k, sd, bend, web, spread, own = null, share = 1) => {          // (own: what each finger bends beyond that, degrees: on the ground the hand's arch comes down until all of them lie on it)
        const f = F3[k];
        for (let i = 0; i < 5; i++) {
            const q = ax(f.bend[i], bend + (own ? own[i] * share : 0)).multiply(ax(f.up, f.close[i] * Math.abs(f.angles[i] * (1 - spread))));
            T[`${k}_${sd}_${f.joint}${i + 1}`] = sd === 'L' ? q : mir(q);
            if (f.web) { const w = ax((f.fold || f.bend)[i], (f.turn ?? 142) * web); T[`${k}_${sd}_${f.web}${i + 1}`] = sd === 'L' ? w : mir(w); }
        }
    };
    const pulse = (p, a, b, c, d) => { p = frac(p); const q = p > 0.5 * (d + 1 + a) ? p - 1 : p; return ss(a, b, q) * (1 - ss(c, d, q)); };
    // a stroke's time: the pull takes three tenths of a beat, then the hand lies folded along the flank while she glides, then it comes forward again
    const KNOT = [[0, 0, 1.30], [0.30, 0.42, 0.95], [0.56, 0.57, 0.75], [1, 1, 1.30]];
    const beatOf = (p) => { p = frac(p); let i = 0; while (p > KNOT[i + 1][0]) i++; const [a, u, m] = KNOT[i], [b, v, n] = KNOT[i + 1], h = b - a, t = (p - a) / h, t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * u + (t3 - 2 * t2 + t) * h * m + (3 * t2 - 2 * t3) * v + (t3 - t2) * h * n; };
    const pullOf = (p) => pulse(p, -0.02, 0.10, 0.20, 0.34);          // how hard a hand pushes at the share p of its beat
    function stroke(T, sd, p, reach) {                             // 0 .. .42 the stroke with the web open and the palm turned back, then edge on and folded forward again
        p = beatOf(p);
        const R = N.row, w = 0.42, fw = R.fw * reach, bk = R.bk, s = p < w ? p / w : (p - w) / (1 - w), e = 0.5 - 0.5 * COS(Math.PI * s);
        const y = p < w ? fw + (bk - fw) * (0.35 * s + 0.65 * e) : bk + (fw - bk) * e, o = pulse(p, -0.06, 0.05, 0.36, 0.47);
        const down = p < w ? -17 * SIN(Math.PI * s) * (1 - 0.6 * s) + R.low * ss(0, 1, s) : R.low * (1 - ss(0.35, 1, s)) + R.back_low * SIN(Math.PI * s);
        const put = (n, q) => { T[`fore_${sd}_${n}`] = sd === 'L' ? q : mir(q); };
        put('1', ax(Y, y * 0.72).multiply(ax(Z, down)).multiply(ax(X, 30 * o))); put('2', ax(Y, y * 0.10)); put('hand', ax(Y, y * R.hand - 10 * (1 - o)).multiply(ax(X, 46 * o)));
        feet(T, 'fore', sd, -5 * o + 22 * (1 - o), 0.62 * (1 - o), o + 0.48 * (1 - o));
    }
    function trail(T, sd, p, a, steer = 0) {                       // the hindfeet lie back beside the tail and steer (steer: -1 .. 1, the foot on that side stands out)
        const k = SIN(TAU * p), R = N.row, m = sd === 'L' ? 1 : -1, out = clamp(m * steer, 0, 1), put = (n, q) => { T[`hind_${sd}_${n}`] = sd === 'L' ? q : mir(q); };
        put('1', ax(Y, R.hind + 7 * a * k - 26 * out).multiply(ax(Z, R.hind_low + 4 * a * COS(TAU * p) - 6 * out))); put('foot', ax(Y, R.hindfoot + 5 * a * k - 22 * out).multiply(ax(X, 10 * a * Math.max(k, 0) + 14 * out)));
        feet(T, 'hind', sd, 8 + 6 * a * k, 0, 0.62 + 0.33 * out);
    }
    function trunk(p, sway, L, nod = 0) {                          // each part a little later than the one before it
        const s = (q, a) => a * SIN(TAU * (p - q));
        return {
            pelvis: eul(0, s(0.10, -0.5 * sway), s(0.05, 2.2)), spine_1: eul(L[0], s(0.06, 0.5 * sway), 0), spine_2: eul(L[1], s(0.02, 0.6 * sway), s(0, -1.2)), chest: eul(L[2], s(-0.03, 0.8 * sway), s(0, -1.6)),
            neck: eul(L[3], s(-0.03, -1.1 * sway), s(0, 1)), head: eul(L[4] + nod, s(-0.05, -1.2 * sway), 0),
            tail_1: eul(L[5], s(0.18, 1.6 * sway), s(0.1, -1.5)), tail_2: eul(L[6], s(0.26, 1.8 * sway), 0), tail_3: eul(L[7], s(0.34, 1.9 * sway), 0), tail_4: eul(L[8], s(0.42, 1.8 * sway), 0),
        };
    }
    const GAITS = {
        rest(s) {
            const t = s.t, b = SIN(TAU * 0.55 * t), look = SIN(0.9 * t + 0.4) + 0.4 * SIN(2.1 * t), nod = SIN(1.3 * t + 1), T = {
                spine_1: eul(0, 3, 0), spine_2: eul(0, 4, 0), chest: eul(0, 5, 0), neck: eul(5 + 1.6 * nod, 8 + 3 * look, 0), head: eul(7 + 2.2 * nod, 9 + 5 * look, 1.5 * SIN(0.7 * t)),
                tail_1: eul(2, -5, 0), tail_2: eul(0, -7 + 1.5 * SIN(0.8 * t), 0), tail_3: eul(-1, -7 + 2 * SIN(0.8 * t - 0.5), 0), tail_4: eul(-2, -5, 0),
                fore_L_1: eul(0, -24, -6.1), fore_R_1: eul(0, 23, 6.6), fore_L_hand: eul(0, -52, 4), fore_R_hand: eul(0, 52, -4), hind_L_1: eul(0, 22, -8), hind_R_1: eul(0, -23, 8), hind_L_foot: eul(0, 14, 0), hind_R_foot: eul(0, -14, 0),
            };
            for (const sd of ['L', 'R']) { feet(T, 'fore', sd, 12, 1, 0.28); feet(T, 'hind', sd, 4, 0, 0.8); }
            const g = {}; for (const [k, v] of Object.entries(N.loaf)) g[k] = /spine|chest/.test(k) ? [v[0] * (1 + 0.012 * b), v[1] * (1 + 0.010 * b), v[2]] : v;
            return { T, girth: g, y: 0.0066, e: [0, 0, 0] };
        },
        swim(s) {
            const p = s.F.swim, T = trunk(p, 4.6, [0.5, 0.5, -4.0, -5.2, 2.0, 7, 3.5, -2, -2], 1.2 * SIN(2 * TAU * p + 0.6) + 0.8 * SIN(1.7 * s.t));
            stroke(T, 'L', p, 1); stroke(T, 'R', p + 0.5, 1); trail(T, 'L', 0.5 * p + 0.1, 0.7, s.bend); trail(T, 'R', 0.5 * p + 0.62, 0.7, s.bend);
            return { T, girth: N.low, y: 0.0022 * SIN(2 * TAU * p + 1) + 0.0012 * SIN(2.3 * s.t), e: [1.2 * SIN(2 * TAU * p + 1.4), 3 * SIN(0.55 * s.t), 5.5 * SIN(TAU * p + 0.5) - 14 * s.bend] };
        },
        float(s) {                                                  // flat on the water, all four webs spread out to the sides, a slow scull to keep her place
            const a = s.F.float, b = SIN(TAU * 0.42 * s.t), T = trunk(0.5 * a, 1.8, [0.5, 0, -3.4, -5.0, 1.8, 5, 3, 0, -1], 0.7 * SIN(1.7 * s.t));
            for (const sd of ['L', 'R']) {
                const q = a + (sd === 'R' ? 0.42 : 0), k = SIN(TAU * q), c = COS(TAU * q), l = SIN(TAU * (0.6 * q + 0.3)), put = (n, v) => { T[n] = sd === 'L' ? v : mir(v); };
                put(`fore_${sd}_1`, ax(Y, 4 + 17 * k).multiply(ax(Z, -13 + 8 * c)).multiply(ax(X, 12 + 9 * k))); put(`fore_${sd}_2`, ax(Y, 5 * k)); put(`fore_${sd}_hand`, ax(Y, 7 * k).multiply(ax(X, 10 + 17 * Math.max(k, 0))));
                feet(T, 'fore', sd, 4 - 7 * k, 0.05 + 0.20 * Math.max(-c, 0) ** 2, 0.98 - 0.25 * Math.max(-c, 0));
                put(`hind_${sd}_1`, ax(Y, 24 + 7 * l).multiply(ax(Z, -13 + 3 * l))); put(`hind_${sd}_foot`, ax(Y, 12 + 6 * l).multiply(ax(X, 8))); feet(T, 'hind', sd, 9 + 4 * l, 0, 0.95);
            }
            const g = {}; for (const [k, v] of Object.entries(N.flat)) g[k] = /spine|chest/.test(k) ? [v[0] * (1 + 0.014 * b), v[1] * (1 + 0.012 * b), v[2]] : v;
            return { T, girth: g, y: 0.0010 * SIN(2.1 * s.t) + 0.0012 * b, e: [0.8 * SIN(1.5 * s.t), 2.4 * SIN(0.5 * s.t), 2.2 * SIN(TAU * a + 0.5) - 10 * s.bend] };
        },
        dive(s) {
            const p = s.F.dive, T = trunk(p, 3.4, [0, 0, 1, 2, 5, -2, -1.5, -1, 0]);
            stroke(T, 'L', p, 1.12); stroke(T, 'R', p + 0.5 * (1 - s.both), 1.12); trail(T, 'L', 0.5 * p + 0.1, 1, s.bend); trail(T, 'R', 0.5 * p + 0.62, 1, s.bend);
            return { T, girth: N.long, y: 0.003 * SIN(2 * TAU * p), e: [1.5 * SIN(2 * TAU * p), 3 * SIN(0.7 * s.t), 5 * SIN(TAU * p + 0.5) - 20 * s.bend] };
        },
        forage(s) {                                                 // humped over the bed, bill down, the tail held up behind her
            const p = s.F.dive, T = trunk(p, 2.4, [9, 9, 7, 7, 7, 14, 10, 6, 2]);
            stroke(T, 'L', p, 0.9); stroke(T, 'R', p + 0.5, 0.9); trail(T, 'L', p + 0.1, 1.5, s.bend); trail(T, 'R', p + 0.6, 1.5, s.bend);
            return { T, girth: N.arch, y: 0.002 * SIN(2 * TAU * p), e: [-9 + 1.5 * SIN(2 * TAU * p), 2 * SIN(0.9 * s.t), 4 * SIN(TAU * p + 0.5) - 16 * s.bend] };
        },
        walk(s) {                                                   // (her limbs come from the feet that stand: reach)
            const G = N.walk, p = s.F.walk, a = ss(0, 0.6, s.v / G.speed), c = (q, k) => -k * a * COS(TAU * (p - q)), hips = c(G.hind.at, G.hips) - 4 * s.bend, chest = c(G.fore.at, G.chest) + 7 * s.bend, d = chest - hips, r = a * SIN(TAU * (p + 0.10)), n2 = a * SIN(2 * TAU * p);
            const T = {
                pelvis: eul(1, hips, 2.2 * r), spine_1: eul(-0.5, 0.34 * d, 0), spine_2: eul(-0.5, 0.36 * d, -1.6 * r), chest: eul(0, 0.30 * d, -1.6 * r), neck: eul(6 + 1.2 * n2, -0.42 * chest + 9 * s.bend, 0), head: eul(7 - 1.2 * n2, -0.46 * chest + 4 * SIN(1.3 * s.t) + 9 * s.bend, 0),
                tail_1: eul(-11.5, 0.8 * c(0.12, 11), 0), tail_2: eul(1.5, 0.8 * c(0.22, 10), 0), tail_3: eul(4, 0.8 * c(0.32, 10), 0), tail_4: eul(3.5, 0.8 * c(0.40, 9), 0),
            };
            return { T, girth: N.going, y: G.up + 0.0013 * a * COS(2 * TAU * p + 0.6) - 0.0036 - 0.0024 * ss(0, 1, s.down), e: [0, 0, 0], own: true };          // (down: where she stops she lets herself down on her belly)
        },
    };

    // ---------------------------------------------------------------- frames: every joint's place without the trunk's girth, in the group
    const ROOT = new M4(), tm = new M4(), tv = new V3(), ta = new V3(), tb = new V3(), QI = new Q();
    const rootOf = (P, s) => ROOT.makeRotationY(s.H).setPosition(s.x + (P.x || 0) * COS(s.H), s.y + P.y, s.z - (P.x || 0) * SIN(s.H)).multiply(tm.makeRotationFromQuaternion(eul(...P.e)));
    const jointOn = (i, P, W, A) => { const g = parent[i] >= 0 ? P.girth[name[parent[i]]] || ONE : ONE, r = rest[i]; tm.makeRotationFromQuaternion(P.T[name[i]] || QI).setPosition(r.x * g[0], r.y * g[1], r.z * g[2]); W[i].multiplyMatrices(A, tm); };
    function frames(P, s, W = WM) { rootOf(P, s); for (let i = 0; i < name.length; i++) jointOn(i, P, W, parent[i] >= 0 ? W[parent[i]] : ROOT); }
    // the line's own bends laid over a pose: every joint of it is turned by its own lift, swing and roll, what hangs on it goes along; `hold` keeps the chest where it was (she swims by her shoulders), else she turns about the ground under her
    const TURN = LINE.map(() => new Q()), BONE = LINE.map(() => new Q()), AIM = LINE.map(() => new Q()), P0 = name.map(() => new V3());
    function bendLine(s, W, over, hold) {
        const back = ax(Y, -s.H / RAD);
        LINE.forEach((n, k) => { const e = over(k); AIM[k].copy(ax(Y, s.Y[k] / RAD + e[1])).multiply(ax(X, s.P[k] + e[0])); TURN[k].copy(AIM[k]).multiply(ax(Z, e[2])).multiply(back); BONE[k].copy(AIM[k]).multiply(ax(Z, 0.5 * e[2])).multiply(back); AIM[k].multiply(back); });          // (a roll turns her about her own middle, not about the ground)
        const o = new V3(s.x, s.y, s.z), chest0 = new V3().setFromMatrixPosition(W[ix.chest]);
        for (let i = 0; i < name.length; i++) {
            const p = P0[i].setFromMatrixPosition(W[i]).clone(), pi = parent[i], q = new Q().setFromRotationMatrix(W[i]).premultiply(TURN[carried[i]]);
            W[i].makeRotationFromQuaternion(q).setPosition(pi < 0 ? p.sub(o).applyQuaternion(AIM[carried[i]]).add(o) : p.sub(P0[pi]).applyQuaternion(TURN[carried[pi]]).add(tb.setFromMatrixPosition(W[pi])));
        }
        if (hold > 0) { const d = chest0.sub(tb.setFromMatrixPosition(W[ix.chest])).multiplyScalar(hold); for (const m of W) { m.elements[12] += d.x; m.elements[13] += d.y; m.elements[14] += d.z; } }
    }
    // the ground's own slant at a place (a turn that lays a level thing on it)
    const slant = (x, z) => { const e = 0.02, gx = (ground(x + e, z) - ground(x - e, z)) / (2 * e), gz = (ground(x, z + e) - ground(x, z - e)) / (2 * e); return new Q().setFromUnitVectors(Y, tv.set(-gx, 1, -gz).normalize()); };
    // shoulder's swing and drop and the elbow's swing, so that the wrist comes to its place; A the frame the limb hangs on, at the place in the group
    const guess = {};
    function solve(P, k, sd, A, at) {
        const m = sd === 'L' ? 1 : -1, up = k === 'fore' ? 'chest' : 'pelvis', f = F3[k], i1 = ix[`${k}_${sd}_1`], i2 = ix[`${k}_${sd}_2`], i3 = ix[`${k}_${sd}_${f.end}`], gg = P.girth[up] || ONE;
        const o1 = rest[i1].clone().multiply(new V3(...gg)).applyMatrix4(A), base = new Q().setFromRotationMatrix(A), far = 0.99 * (rest[i2].length() + rest[i3].length());
        const goal = at.clone().sub(o1), near = goal.length();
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
        const [a, b] = turnsOf(x); return { a, b, base };
    }
    function reach(P, s, k, sd, W, share) {
        const g = N.walk[k], m = sd === 'L' ? 1 : -1, f = F3[k], foot = s.feet[k + sd], n1 = `${k}_${sd}_1`, n2 = `${k}_${sd}_2`, n3 = `${k}_${sd}_${f.end}`, h = foot.lift, up = parent[ix[n1]];
        const { a, b, base } = solve(P, k, sd, W[up], foot.at);
        // the foot lies on the ground and keeps its heading while it stands (toes: the heel stands off the ground, the toes come down to it)
        const level = slant(foot.at.x, foot.at.z).multiply(ax(Y, foot.H / RAD)).multiply(ax(Y, m * g.out * (1 - (k === 'fore' ? 0.62 : 0.1) * h))).multiply(ax(X, (k === 'fore' ? 26 : 34) * h)).multiply(ax(Z, -m * (g.toes || 0)));
        const T = {}; T[n1] = a; T[n2] = b; T[n3] = base.clone().multiply(a).multiply(b).invert().multiply(level);
        if (k === 'fore') feet(T, k, sd, 25 + 16 * h, 1, 0.28 - 0.08 * h, g.flat, 1 - h); else feet(T, k, sd, 17 + 20 * h, 0, 0.80 - 0.08 * h, g.flat, 1 - h);
        for (const [n, q] of Object.entries(T)) P.T[n] = share > 0.999 || !P.T[n] ? q : P.T[n].clone().slerp(q, share);
        for (const i of LIMB[k + sd]) jointOn(i, P, W, W[parent[i]]);
    }

    // ---------------------------------------------------------------- her state, a hundred and twenty small steps a second
    const log = [...(own.schedule || [])].map(([t, o]) => [t, o]).sort((a, b) => a[0] - b[0]);
    // where a foot belongs beside her body `dt` seconds from now, along the bow she is walking (the hindfeet beside the hips, which come after the shoulders in a bend: way)
    const way = (s, k) => (k === 'hind' ? s.Y[5] - 4 * RAD * s.bend : s.H + 9 * RAD * s.bend);          // (as far as breast and hips themselves turn into it: GAITS.walk)
    const footAt = (s, k, sd, dt = 0) => { const g = N.walk[k], m = sd === 'L' ? 1 : -1, h = s.H + 0.5 * s.w * dt, p = new V3(m * g.x, 0, g.z).applyAxisAngle(Y, way(s, k) + s.w * dt).add(tv.set(s.x + SIN(h) * s.v * dt, 0, s.z + COS(h) * s.v * dt)); p.y = (s.deep ? s.y : ground(p.x, p.z)) + g.y; return p; };
    const fresh = () => {
        const mode = own.do ?? 'rest', top = own.water ?? null, x = own.at?.[0] ?? 0, z = own.at?.[1] ?? 0, H = own.heading ?? 0, wet = WATER.test(mode);
        const s = {
            t: 0, x, y: mode === 'forage' ? ground(x, z) + N.forage.hover : wet ? (top ?? 0) - (mode === 'dive' ? own.depth ?? N.dive.depth : N.swim.line) : ground(x, z), z, H, v: 0, w: 0, V: [0, 0, 0], bend: 0, P: LINE.map(() => 0), Y: LINE.map(() => H), dP: [0, 0], rock: [0, 0], wet: own.wet ?? (wet ? 1 : 0), gape: 0, mode, does: mode,
            F: { walk: 0, swim: 0, float: 0, dive: 0 }, W: Object.fromEntries(Object.keys(GAITS).map((k) => [k, 0])), told: { speed: null, turn: 0, gape: 0, water: top, depth: own.depth ?? N.dive.depth }, next: 0, feet: {}, deep: wet, duck: null, act: null,
            both: 0, lid: 0, wink: -9, nose: 0, down: mode === 'walk' ? 0 : 1, cheek: own.cheek ?? 0, side: 0.5, chew: 0, look: [0, 0, 0], dl: [0, 0, 0], bite: -9, bites: 0, air: own.air ?? 0, under: mode === 'forage' || mode === 'dive', upAt: -9, lastRing: -9, rumpOut: false, count: 0, born: [], rings: [], plan: own.live ? { ...(own.live === true ? {} : own.live), next: 0, n: 0, does: null } : null,
        };
        s.W[mode in GAITS ? mode : 'rest'] = 1;
        for (const k of ['fore', 'hind']) for (const sd of ['L', 'R']) s.feet[k + sd] = { at: footAt(s, k, sd, 0), H, from: null, lift: 0, u: 1 };
        return s;
    };
    function take(s, o) {
        const act = /^(shake|dig|groom)$/.test(o.do || '');
        if (act) s.act = { do: o.do, t0: s.t + (o.do === 'groom' && WATER.test(s.does) ? 0 : s.W.rest > 0.3 ? 0.30 : 0.16), long: o.seconds ?? { shake: N.shake.long, dig: 2.0, groom: 2.4 }[o.do], side: o.side === 'R' ? -1 : 1 };
        else if (o.do === 'stand') { s.mode = 'walk'; s.told.speed = 0; }
        else if (o.do) { if (/dive|forage/.test(o.do) && s.does !== 'dive' && s.does !== 'forage') s.duck = s.t; s.mode = o.do; if (o.do === 'dive' && o.depth != null) s.told.depth = o.depth; if (s.told.speed === 0) s.told.speed = null; }
        for (const k of ['speed', 'turn', 'water']) if (k in o) s.told[k] = o[k];
        if (o.do && !act) s.told.halt = false; if ('to' in o) s.told.to = o.to; else if ((o.do && !act) || 'turn' in o || 'heading' in o) { if (s.told.to && !('turn' in o)) s.told.turn = 0; s.told.to = null; }          // (any other order ends the way to a place)
        if ('mouth' in o) s.told.gape = o.mouth; if ('heading' in o) { for (let i = 0; i < s.Y.length; i++) s.Y[i] += o.heading - s.H; s.H = o.heading; }
        if ('look' in o) { s.told.look = o.look; s.told.eye = null; } if ('eye' in o) { s.told.eye = o.eye; s.told.look = null; } if ('tilt' in o) s.told.tilt = o.tilt; if ('lids' in o) s.told.lids = o.lids; if (o.blink) s.wink = s.t; if ('cheek' in o) s.cheek = o.cheek; if ('wet' in o) s.wet = o.wet; if ('live' in o) s.plan = o.live ? { ...o.live, next: s.t, n: 0, does: null } : null;
    }
    const wayOf = (s, k) => { const c = COS(s.P[k] * RAD); return tv.set(SIN(s.Y[k]) * c, -SIN(s.P[k] * RAD), COS(s.Y[k]) * c); };
    // about where a joint of the line stands (for what she leaves behind her; the picture's own places are worked out in motion())
    function placeOf(s, k) { const p = new V3(s.x + SIN(s.H) * 0.033, s.y + 0.031, s.z + COS(s.H) * 0.033); for (let i = 2; i > k; i--) p.addScaledVector(wayOf(s, i), gap[i]); for (let i = 3; i <= k; i++) p.addScaledVector(wayOf(s, i <= 5 ? i : i - 1), -gap[i]); return p; }
    const leave = (s, k, p, v, size, long) => { if (s.born.length > 1100) s.born = s.born.filter((b) => s.t - b.t < b.long); s.born.push({ k, t: s.t, x: p.x, y: p.y, z: p.z, vx: v[0], vy: v[1], vz: v[2], size, long, n: s.count }); s.count++; };
    const soft = (s, i, goal, w, most) => { const j = i ? 2 : 0; s.dP[i] = clamp(s.dP[i] + (w * w * (goal - s.P[j]) - 2 * w * s.dP[i]) * DT, -most, most); s.P[j] += s.dP[i] * DT; };          // (a turn that begins and ends softly)

    function step(s) {
        while (s.next < log.length && log[s.next][0] <= s.t + 1e-9) take(s, log[s.next++][1]);
        s.t += DT;
        if (s.plan) live(s);
        const has = s.told.water != null, floor = ground(s.x, s.z), top = s.told.water ?? 0, eq = top - N.swim.line;
        if (s.act && s.t > s.act.t0 + s.act.long + 0.45) s.act = null;
        const A = s.act;
        // what she does now: an order for the land is swum as long as the water is too deep to stand in; a shake and a dig are done standing
        const deep = has && !!own.ground && floor < eq - 0.012, does = s.mode === 'forage' ? (s.y - floor - N.forage.hover > (s.does === 'forage' ? 0.14 : 0.075) ? 'dive' : 'forage') : WATER.test(s.mode) ? s.mode : deep ? (s.mode === 'walk' && s.told.speed !== 0 ? 'swim' : 'float') : A ? 'walk' : s.mode, wet = WATER.test(does), busy = !!A && !wet;
        s.does = does; s.deep = wet;
        if (s.told.to) {                                             // on her way to a place: she steers toward it and stops there (on land she rests, in the water she floats)
            const dx = s.told.to[0] - s.x, dz = s.told.to[1] - s.z;
            if (Math.hypot(dx, dz) < 0.05) { s.told.to = null; s.told.turn = 0; if (WATER.test(s.mode)) s.told.halt = true; else s.mode = 'rest'; }
            else { let e = Math.atan2(dx, dz) - s.H; e -= TAU * Math.round(e / TAU); s.told.turn = clamp(1.6 * e, -1.6, 1.6); }
        }
        const fast = wet || busy || (does === 'walk' && s.wet > 0.98);
        for (const k in s.W) s.W[k] = clamp(s.W[k] + (k === does ? 1 : -1) * DT / (fast ? N.quick : N.soft), 0, 1);
        const own_ = (does === s.mode || (s.mode === 'forage' && does === 'dive') ? s.told.speed : null) ?? N[does]?.speed ?? 0; let goV = does === 'rest' || does === 'float' || s.told.halt || busy ? 0 : own_;          // (a pace told for the land is not her pace in the water before it)
        const most = does === 'walk' ? 0.55 : 2.6, y0 = s.y;
        s.w += (clamp(s.told.turn, -most, most) * (wet ? 1 : Math.min(1, s.v / 0.03)) - s.w) * Math.min(1, (wet ? 5 : 3) * DT); s.bend += (clamp(s.w / (wet ? 1.5 : 0.9), -1, 1) - s.bend) * Math.min(1, 4 * DT);

        if (wet) {
            // the lift she wants: level afloat; down over her own head; along the bed or at her depth
            const low = eq - s.y; let goal = 0, w0 = 11, w2 = 8.5, turns = 330, breath = 0, rises = 0;
            if (does === 'swim' || does === 'float') {
                // up without a splash: she levels out by where she will be a fifth of a second from now, glides the last hand's breadth flat, and bill, head and back come out in one line; the arch belongs to the dive
                if (low > 0.05) { goal = -clamp(Math.atan((low - 0.030 - 0.20 * Math.max(0, s.V[1])) / 0.15) / RAD, 0, 50); goV = Math.max(goV, N.rise * mix(0.60, 1, ss(0.08, 0.26, low))); }
                if (s.V[1] > 0) { rises = ss(0.13, 0.05, low); breath = 7 * ss(0.125, 0.075, low) * ss(-0.004, 0.030, low); }          // (the water brakes her broad flat trunk; the bill's tip, where the nostrils are, comes first)
            }
            else {
                const beds = s.mode === 'forage', want = beds ? floor + N.forage.hover : Math.max(top - s.told.depth, own.ground ? floor + 0.045 : -1e3), e = s.y - want, ahead = Math.max(0, e) - 0.085 * SIN(clamp(s.P[2], 0, 90) * RAD);          // (her bill is there long before her chest)
                goal = e > 0 ? clamp(Math.atan(ahead / 0.17) / RAD, beds ? -4 : -20, N.dive.steepest) : clamp(Math.atan(e / 0.24) / RAD, -55, 0); goV = e > 0.12 ? Math.max(goV, N.dive.speed * 1.25) : beds && does === 'dive' ? N.dive.speed * 0.8 : goV;
                const near = ss(0.12, 0.05, Math.abs(e)); s.V[1] += near * (-e * 16 - s.V[1] * 5) * DT;          // (at her height she holds it with her hands, whichever way she points)
                if (s.duck != null) { const d = s.t - s.duck; if (low > 0.13 || d > 1.6) s.duck = null; else { goal = d < 0.20 ? -13 : 88; goV = d < 0.2 ? 0.25 : 0.85; w0 = d < 0.2 ? 13 : 15; w2 = d < 0.24 ? 6 : 11; turns = 420; } }          // (she draws breath and lifts her head a little, then goes over it)
            }
            soft(s, 0, clamp(goal - breath, s.P[2] - 58, s.P[2] + 64), w0, 620); soft(s, 1, 0.55 * clamp(goal, s.P[0] - 70, s.P[0] + 70) + 0.45 * s.P[0], w2, turns);
            // she moves: the hands' pull along her chest, the water's drag along and across, the air in her coat
            s.H += s.w * DT;
            const f = wayOf(s, 2).clone(), vp = s.V[0] * f.x + s.V[1] * f.y + s.V[2] * f.z, ph = s.F[does === 'swim' ? 'swim' : 'dive'], pull = does === 'float' ? 1 : 0.30 + 1.9 * (pullOf(ph) + pullOf(ph + 0.5));
            const a = clamp((goV - vp) * 5.0, -1.7, N.drag.push * (s.duck != null ? 2.2 : 1)), nv = vp + (a > 0 ? a * pull : a) * DT, near = ss(0.075, 0.03, Math.abs(low)), hold = Math.exp(-(mix(N.drag.across, N.drag.awash, near) + 8 * rises) * DT);
            for (const [i, c] of [[0, f.x], [1, f.y], [2, f.z]]) s.V[i] = c * nv + (s.V[i] - c * vp) * hold;
            s.V[1] += N.drag.lift * clamp(low, -N.drag.crest, does === 'swim' || does === 'float' ? mix(0.006, N.drag.sunk, ss(0.10, 0.05, low)) : N.drag.below) * DT;
            const over = floor + 0.016 - s.y; if (own.ground && over > 0) s.V[1] += (over * 420 - Math.min(0, s.V[1]) * 24) * DT;
            s.x += s.V[0] * DT; s.y += s.V[1] * DT; s.z += s.V[2] * DT; s.v = Math.max(0, nv);
        } else {
            s.v = Math.max(0, s.v + clamp(goV - s.v, -(busy ? 3 : 1.4) * N.gain * DT, N.gain * DT));
            s.H += s.w * DT; s.x += SIN(s.H) * s.v * DT; s.z += COS(s.H) * s.v * DT;
            s.V[1] += ((floor - s.y) * 230 - s.V[1] * 30) * DT; s.y += s.V[1] * DT; s.V[0] = SIN(s.H) * s.v; s.V[2] = COS(s.H) * s.v;
            // she lies along the ground: every joint by the slope under it
            const h = (d) => ground(s.x + SIN(s.H) * d, s.z + COS(s.H) * d), fw = h(0.08), bk = h(-0.09), up = (a, b, d) => -Math.atan2(a - b, d) / RAD, sf = up(fw, floor, 0.08), sb = up(floor, bk, 0.09), sn = up(h(0.17), fw, 0.09), st = up(bk, h(-0.20), 0.11);
            [sn, 0.6 * sf + 0.4 * sn, sf, 0.7 * sf + 0.3 * sb, 0.3 * sf + 0.7 * sb, sb, 0.6 * sb + 0.4 * st, st, st, st].forEach((g, i) => { s.P[i] += (g - s.P[i]) * Math.min(1, 9 * DT); });
            s.dP[0] = s.dP[1] = 0; s.duck = null;
        }
        // she rocks when she has come up fast
        s.rock[1] += (-64 * s.rock[0] - 3.4 * s.rock[1]) * DT; s.rock[0] += s.rock[1] * DT;
        // the way she looks: before a turn, at what she is told to see, never farther than her neck gives
        let ly = s.w * (wet ? 0.30 : 0.16) / RAD, lp = 0; const lt = s.told.tilt ?? 0;
        if (s.told.look) { ly = s.told.look[0]; lp = -s.told.look[1]; }
        else if (s.told.eye) { const p = placeOf(s, 0), e = s.told.eye; let y = Math.atan2(e[0] - p.x, e[2] - p.z) - s.H; y -= TAU * Math.round(y / TAU); ly = y / RAD; lp = -Math.atan2(e[1] - p.y, Math.hypot(e[0] - p.x, e[2] - p.z)) / RAD - s.P[2]; }
        ly = clamp(ly, -72, 72); lp = clamp(lp, -38, 40);
        for (const [i, g] of [[0, ly], [1, lp], [2, lt]]) { s.dl[i] += ((g - s.look[i]) * 42 - s.dl[i] * 11.5) * DT; s.look[i] += s.dl[i] * DT; }
        // the line: chest first, every joint behind it takes the way of the one before it
        s.Y[2] = s.H; s.Y[1] = s.H + NECK * s.look[0] * RAD; s.Y[0] = s.H + s.look[0] * RAD; if (wet) s.P[1] = 0.5 * (s.P[0] + s.P[2]);
        for (let k = 3; k < 10; k++) {
            const r = 1 - Math.exp(-((wet ? Math.max(s.v, 0.6 * Math.abs(s.V[1])) : s.v) / gap[k] + (wet ? mix(k > 5 ? 2.6 : 3.2, 13, ss(0.07, 0.02, Math.abs(eq - s.y))) : 3)) * DT), limit = k > 5 ? 0.62 : 0.50;
            s.Y[k] = clamp(s.Y[k] + (s.Y[k - 1] - s.Y[k]) * r, s.Y[k - 1] - limit, s.Y[k - 1] + limit);
            if (wet) s.P[k] = clamp(s.P[k] + (s.P[k - 1] - s.P[k]) * r, s.P[k - 1] - 34, s.P[k - 1] + 34);
        }
        // beats
        const pace = clamp(s.v / N.walk.speed, 0, N.walk.fastest); s.F.walk += wet ? 0 : DT * N.walk.beat * pace;                     // (in the water her step stands still where it was)
        s.F.swim += DT * N.swim.beat * clamp(Math.sqrt(s.v / N.swim.speed), 0.45, 1.6); s.F.float += DT * N.float.beat; s.F.dive += DT * (does === 'forage' ? N.forage.beat : N.dive.beat * clamp(Math.sqrt(s.v / N.dive.speed), 0.6, 1.5));
        senses(s, does, top, has);
        s.both += ((s.duck != null && s.t - s.duck > 0.12 ? 1 : 0) - s.both) * Math.min(1, (s.duck != null ? 8 : 2.5) * DT);          // (over the edge she pushes with both hands at once)
        s.gape += clamp(s.told.gape - s.gape, -5 * DT, 5 * DT);
        const thrown = A && A.do === 'shake' && !wet ? 0.50 * DT / N.shake.long * ss(0, 0.1, s.t - A.t0) * ss(A.long + 0.1, A.long - 0.1, s.t - A.t0) : 0;
        s.wet = wet ? Math.min(1, s.wet + DT / 0.4) : Math.max(0, s.wet - (N.dries > 0 ? DT / N.dries : 0) - thrown);
        // the four feet
        const P = N.walk, T = 1 / Math.max(P.beat * Math.max(pace, 0.05), 1e-3);
        for (const k of ['fore', 'hind']) for (const sd of ['L', 'R']) {
            const f = s.feet[k + sd], a = s.F.walk - P[k].at - (sd === 'R' ? 0.5 : 0), q = a - Math.floor(a);
            // she leaves the ground, or comes too fast for her steps: the feet let go of their places and go along beside her
            if (s.W.walk < 0.02 || wet || s.v > P.fastest * 1.05 * P.speed) { const free = footAt(s, k, sd, 0); if (s.W.walk < 0.02) f.at.copy(free); else { f.at.x += s.V[0] * DT; f.at.z += s.V[2] * DT; f.at.y += s.V[1] * DT; f.at.lerp(free, 1 - Math.exp(-DT / 0.10)); } f.H = way(s, k); f.from = null; f.lift *= Math.exp(-DT / 0.06); f.u = 1; continue; }
            const moving = s.v > 0.012, going = moving && q >= P.duty && q < 1 - 0.6 * DT * pace;
            if (!going && f.u >= 1) { f.lift = 0; f.from = null; continue; }                              // it stands
            if (f.u >= 1) { f.u = 0; f.from = f.at.clone(); f.goal = null; }
            // in the air: from where it stood to where the body will want it (a step begun late catches up, one she breaks off is ended where she is)
            f.u = going ? Math.min(f.u + 1.7 * DT * P.beat * pace / (1 - P.duty), Math.max(f.u, (q - P.duty) / (1 - P.duty))) : Math.min(1, f.u + DT * 5.5);
            // (the place it aims at glides, 40 cm a second at most: when she stops it lies beneath her instead of a stride ahead, and the arm swung by 60 degrees in one step)
            const u = f.u, e = u * u * u * (u * (u * 6 - 15) + 10), goal = footAt(s, k, sd, !moving ? 0 : T * (going ? P.duty / 2 + 1 - q : P.duty / 2 - (q > P.duty ? q - 1 : q))), way_ = f.goal ? goal.distanceTo(f.goal) : 0;
            if (way_ > 0.40 * DT) { goal.lerpVectors(f.goal, goal, 0.40 * DT / way_); goal.y = (s.deep ? s.y : ground(goal.x, goal.z)) + P[k].y; } f.goal = goal; f.lift = SIN(Math.PI * u) ** 1.2; f.H += (way(s, k) - f.H) * Math.min(1, 14 * DT);
            const up = mix(f.from.y, goal.y, e); f.at.lerpVectors(f.from, goal, e); f.at.y = up + P[k].lift * f.lift;
            if (u >= 1) {
                f.at.copy(goal); f.from = null; f.lift = 0;
                if (moving) for (let j = 0; j < (k === 'fore' ? 4 : 2); j++) { const r = (i) => chance(s.count, i), c = TAU * r(1), v = 0.03 + 0.11 * r(2), x = f.at.x + 0.024 * COS(c), z = f.at.z + 0.024 * SIN(c); leave(s, 'clod', { x, y: ground(x, z) + 0.002, z }, [COS(c) * v, 0.05 + 0.11 * r(3), SIN(c) * v], 0.0006 + 0.0014 * r(4) ** 2, 0.9); }          // (where a hand comes down a little earth gives way)
            }
        }
        if (!isFinite(s.y)) { s.V = [0, 0, 0]; s.y = y0; }
    }
    // eyes, nostrils and cheeks; what she leaves in the water and in the air
    function senses(s, does, top, has) {
        const wet = WATER.test(does), A = s.act, head = s.y + 0.052 - 0.10 * SIN(s.P[0] * RAD), under = has && head < top + (s.under ? 0.010 : -0.010), shaking = A && A.do === 'shake' ? ss(0, 0.05, s.t - A.t0) * ss(A.long + 0.30, A.long + 0.12, s.t - A.t0) : 0;
        // shut under water and in a shake; else she blinks now and then
        const n = Math.floor(s.t / 3.1), d = s.t - (n + 0.25 + 0.6 * chance(n, seed)) * 3.1, pulse_ = (x) => (x > 0 && x < 0.17 ? SIN(Math.PI * x / 0.17) : 0), blink = Math.max(pulse_(d), pulse_(s.t - s.wink));          // (a sixth of a second, at uneven times, and when she is asked)
        s.down += clamp((!wet && s.v < 0.012 && !s.act ? 1 : 0) - s.down, -DT / 0.24, DT / 0.75);
        s.lid += clamp((s.told.lids ?? Math.max(under ? 1 : 0, shaking, Math.min(1, 1.3 * blink), 0.30 * s.chew, s.act?.do === 'groom' ? 0.42 * scratch(s.t - s.act.t0, s.act.long).on : 0)) - s.lid, -DT / 0.09, DT / 0.05); s.nose += clamp(Math.max(under ? 1 : 0, shaking) - s.nose, -DT / 0.12, DT / 0.08);
        // the bill in the gravel: a bite a second or so, and what is found goes into the cheeks
        if (does === 'forage' && s.W.forage > 0.8 && s.t > s.bite + 0.95 + 0.7 * chance(s.bites, 3)) { s.bite = s.t; s.bites++; }
        const b = s.t - s.bite; if (does === 'forage' && b > 0.10 && b < 0.42) {
            const y = s.H + 0.7 * N.forage.sweep * RAD * SIN(TAU * N.forage.sweeps * s.t), p = new V3(s.x + SIN(s.H) * 0.105 + SIN(y) * 0.085, 0, s.z + COS(s.H) * 0.105 + COS(y) * 0.085); p.y = ground(p.x, p.z) + 0.004; const r = (k) => chance(s.count, k);          // (where the bill's end is)
            for (let q = 0; q < 2; q++) { const a = TAU * r(1), u = 0.02 + 0.07 * r(2); leave(s, 'silt', { x: p.x + 0.022 * (r(6) - 0.5), y: p.y, z: p.z + 0.022 * (r(7) - 0.5) }, [COS(a) * u, 0.03 + 0.07 * r(3), SIN(a) * u], 0.006 + 0.012 * r(4), 1.0 + 1.0 * r(8)); }
            if (r(9) < 0.22) { const a = TAU * r(1), u = 0.16 * r(2); leave(s, 'grit', p, [COS(a) * u, 0.16 + 0.20 * r(3), SIN(a) * u], 0.0010 + 0.0022 * r(4) ** 2, 1.1); }
            s.cheek = Math.min(1, s.cheek + 0.75 * DT);
        }
        // up again she chews what she has found, first on one side, then on the other
        const eat = (does === 'float' || (does === 'swim' && s.v < 0.2) || does === 'rest') && !under && s.cheek > 0.02 && s.t > s.upAt + 0.55;
        s.chew += clamp((eat ? 1 : 0) - s.chew, -DT / 0.25, DT / 0.25); if (s.chew > 0.5) s.cheek = Math.max(0, s.cheek - DT * 0.16); s.side += ((SIN(TAU * 0.42 * s.t) > 0 ? 0.92 : 0.08) - s.side) * Math.min(1, 6 * DT);
        // drops off a shake: along the skin as it is thrown over, and outward
        // (j 5: a puff of fine spray, hundreds of specks that hang round her a moment; the drops themselves: many fine ones, a few large)
        if (shaking > 0.2 && s.wet > 0.05 && !wet) for (let j = 0; j < 6; j++) {
            if (chance(s.t * 911.0 + j, 13) > 0.92 * shaking * ss(0.02, 0.35, s.wet)) continue;
            const c = s.count, r = (k) => chance(c, k), k = Math.floor(9.99 * r(1)), p = placeOf(s, k), a = Math.PI * (r(2) - 0.5) * 1.5, sd = SIN(a), up = COS(a), R = k > 5 ? 0.022 : k < 2 ? 0.026 : 0.044, u = 0.55 + 1.35 * r(3), turn = r(4) < 0.5 ? -1 : 1, lx = COS(s.H), lz = -SIN(s.H);
            const across = sd * u * 0.75 + turn * up * u, rise = up * u * 0.75 - turn * sd * u * 0.8 + 0.25, along = 0.35 * (r(5) - 0.5); leave(s, j < 5 ? 'drop' : 'mist', { x: p.x + lx * sd * R, y: p.y + up * R, z: p.z + lz * sd * R }, [lx * across + SIN(s.H) * along, rise, lz * across + COS(s.H) * along], j < 5 ? 0.00024 + 0.00090 * r(6) ** 5 : 0.00023, j < 5 ? 0.9 : 0.50);
        }
        // digging throws earth out behind her
        if (A && A.do === 'dig' && !wet && s.t > A.t0 + 0.1 && s.t < A.t0 + A.long && chance(s.t * 733.0, 17) < 26 * DT) for (let j = 0; j < 2; j++) { const r = (k) => chance(s.count, k), m = r(1) < 0.5 ? -1 : 1, x = m * (0.045 + 0.02 * r(2)), z = 0.045 + 0.03 * r(3), c = COS(s.H), i = SIN(s.H), px = s.x + x * c + z * i, pz = s.z - x * i + z * c, b = -(0.25 + 0.55 * r(4)), o = m * (0.10 + 0.25 * r(5)); leave(s, 'clod', { x: px, y: ground(px, pz) + 0.006, z: pz }, [o * c + b * i, 0.35 + 0.75 * r(6), -o * i + b * c], 0.0011 + 0.0034 * r(7) ** 2.2, 1.6); }
        if (!has) { s.under = false; return; }
        // going under and coming up (quietly a few drops run off her bill, in haste they fly)
        if (under !== s.under) {
            const p = placeOf(s, 0).addScaledVector(wayOf(s, 0), 0.05), v = Math.abs(s.V[1]); s.under = under;
            if (under) s.air = 1; else {
                s.upAt = s.t; s.rock[1] -= 150 * v; const hard = ss(0.30, 0.85, v), few = Math.round(5 + 39 * hard); for (let i = 0; i < few; i++) { const c = s.count, a = TAU * chance(c, 1), r = (0.10 + 0.42 * chance(c, 2)) * mix(0.35, 1, hard); leave(s, 'drop', { x: p.x + 0.02 * COS(a), y: top + 0.004, z: p.z + 0.02 * SIN(a) }, [COS(a) * r, (0.35 + 0.85 * chance(c, 3)) * mix(0.45, 1, hard), SIN(a) * r], 0.00045 + 0.0012 * chance(c, 4) ** 2.6, 0.7); }
            }
            if (wet && !(s.rings.length && s.t - s.rings[s.rings.length - 1].t < 0.25)) s.rings.push({ t: s.t, x: p.x, z: p.z, a: clamp(0.35 + v * 1.6, 0.3, 1) });
        }
        // the rump goes under last, and that is the ring that stays; now and then a small one where she lies and chews
        const rump = placeOf(s, 6), out = rump.y > top - 0.012; if (s.rumpOut && !out && under) s.rings.push({ t: s.t, x: rump.x, z: rump.z, a: 0.85 }); s.rumpOut = out;
        if (s.chew > 0.6 && s.t > s.lastRing + 0.62) { s.lastRing = s.t; const p = placeOf(s, 0).addScaledVector(wayOf(s, 0), 0.05); s.rings.push({ t: s.t, x: p.x, z: p.z, a: 0.16 }); }
        // air out of her coat: a dense string right after the dive, then a bead now and then
        if (under) {
            s.air *= Math.exp(-DT / 1.7); const rate = 88 * s.air ** 1.6 + 2.2;
            if (chance(s.t * 977.0, 11) < rate * DT) { const r = (k) => chance(s.count, k), k = 2 + Math.floor(7.99 * r(1) ** 0.75), p = placeOf(s, k); leave(s, 'bubble', { x: p.x + 0.035 * (r(2) - 0.5), y: p.y + 0.012, z: p.z + 0.035 * (r(3) - 0.5) }, [0.25 * s.V[0], 0.05, 0.25 * s.V[2]], 0.0009 + 0.0034 * r(4) ** 2.2 * (0.35 + 0.65 * s.air), 4); }
        }
        while (s.rings.length > 12) s.rings.shift();
    }
    // her own day: what comes next when nothing is ordered (dives of half a minute, ten seconds afloat between them; a scratch now and then)
    const homeward = (s, p) => { const h = p.home || [0, 0], dx = h[0] - s.x, dz = h[1] - s.z, far = Math.hypot(dx, dz) / (p.radius ?? 1.2); if (far < 0.7) return 0; let e = Math.atan2(dx, dz) - s.H; e -= TAU * Math.round(e / TAU); return clamp(2 * e, -1.8, 1.8) * ss(0.7, 1.0, far); };
    function live(s) {
        const p = s.plan; if (s.t < p.next) { if (s.does === 'dive' || s.does === 'forage') s.told.turn = p.turn * SIN(0.9 * s.t + p.n) + homeward(s, p); return; }
        const r = (k) => chance(p.n * 7.3 + seed, k), next = (o, long) => { take(s, o); p.next = s.t + long; }, was = p.does; p.n++; p.turn = 0.9 * (r(1) - 0.2);
        if (s.told.water == null) { if (was === 'walk') { p.does = 'rest'; next(r(2) < 0.4 ? { do: 'dig', seconds: 2.2 } : { do: 'rest' }, 3 + 5 * r(3)); } else { p.does = 'walk'; next({ do: 'walk', turn: 0.8 * (r(4) - 0.5) }, 3 + 4 * r(5)); } return; }
        if (was === 'below') { p.does = 'afloat'; next({ do: 'float', turn: 0 }, 5 + 6 * r(3)); } else if (was === 'afloat' && r(6) < 0.45) { p.does = 'grooms'; next({ do: 'groom', side: r(7) < 0.5 ? 'L' : 'R', seconds: 3.0 }, 3.8); }
        else { p.does = 'below'; next({ do: 'forage' }, 14 + 18 * r(8)); }
    }

    // HER STATE AT ANY MOMENT. A step is a hundred and twentieth of a second, a picture falls between two of them: the state before the last step is kept, and all the picture reads is laid between the two; what jumps (a stride that begins anew), stamps and commands are the later one's.
    // (without it her pose stood still for two of three exposures of a film's frame and stuttered on a fast screen, and whoever asked twice for one moment, as the water does, made her live her whole life again: 20 ms after half a minute, more with every minute)
    let S = fresh(), B = null, mid = null, last = 0;
    const LINES = ['x', 'y', 'z', 'H', 'v', 'w', 'bend', 'wet', 'gape', 'both', 'lid', 'nose', 'down', 'cheek', 'side', 'chew', 'air'], LISTS = ['V', 'P', 'Y', 'dP', 'rock', 'look', 'dl'], SETS = ['F', 'W'];
    const keep = (s) => { const o = { t: s.t, feet: {} }; for (const k of LINES) o[k] = s[k]; for (const k of LISTS) o[k] = s[k].slice(); for (const k of SETS) o[k] = { ...s[k] }; for (const k in s.feet) { const q = s.feet[k]; o.feet[k] = { at: q.at.clone(), H: q.H, lift: q.lift, u: q.u }; } return o; };
    const lay = (a, b, f) => (Math.abs(b - a) < 0.5 ? a + (b - a) * f : b);
    const between = (t, f) => {
        const s = { ...S, t, feet: {} }; for (const k of LINES) s[k] = lay(B[k], S[k], f); for (const k of LISTS) s[k] = S[k].map((v, i) => lay(B[k][i], v, f)); for (const k of SETS) { const q = {}; for (const n in S[k]) q[n] = lay(B[k][n] ?? S[k][n], S[k][n], f); s[k] = q; }
        for (const k in S.feet) { const a = B.feet[k], b = S.feet[k]; s.feet[k] = { ...b, at: a.at.clone().lerp(b.at, f), H: lay(a.H, b.H, f), lift: lay(a.lift, b.lift, f), u: lay(a.u, b.u, f) }; }
        return s;
    };
    // a whole copy of her state, all that a later step changes, every quarter of a second, the last eight: a view a little behind goes on from there and not from her birth (90 ms after five minutes)
    const whole = (s) => { const o = { ...s, told: { ...s.told }, act: s.act && { ...s.act }, plan: s.plan && { ...s.plan }, born: s.born.slice(), rings: s.rings.slice(), feet: {} }; for (const k of LISTS) o[k] = s[k].slice(); for (const k of SETS) o[k] = { ...s[k] }; for (const k in s.feet) { const q = s.feet[k]; o.feet[k] = { ...q, at: q.at.clone(), from: q.from && q.from.clone(), goal: q.goal && q.goal.clone() }; } return o; };
    let pages = [], due = 0;
    const to = (t) => {
        if (t < (B ? B.t : S.t) - 1e-6) {                             // a moment before that: from the nearest copy, or from the beginning
            const i = pages.findLastIndex((p) => p.t <= t + 1e-6); if (i < 0) { S = fresh(); pages = []; due = 0; for (const k in guess) delete guess[k]; } else { S = whole(pages[i]); pages.length = i + 1; due = S.t + 0.25; } B = mid = null;
        }
        while (S.t < t - 1e-6) { B = S.t + DT >= t - 1e-6 ? keep(S) : null; step(S); mid = null; if (S.t >= due && S.t > t - 2.5) { pages.push(whole(S)); if (pages.length > 8) pages.shift(); due = S.t + 0.25; } }
        const f = B ? (t - B.t) / (S.t - B.t) : 1; if (f > 1 - 1e-4) return S;
        return mid?.t === t ? mid : (mid = between(t, f));
    };

    // ---------------------------------------------------------------- a picture
    const I1 = new M4(), I2 = new M4(), sum = new Q(), W2 = name.map(() => new M4());
    // the slit of a shut eye lies along her groove, from the bill's corner to the ear: the lids are pressed flat onto that line
    const EYE = {}; for (const sd of ['L', 'R']) { const m = sd === 'L' ? 1 : -1, out = new V3(m * 0.57, 0.663, 0.485).normalize(), along = new V3(m * 0.321, 0.117, -0.940); along.addScaledVector(out, -along.dot(out)).normalize(); EYE[sd] = new M4().makeBasis(out, along, new V3().crossVectors(out, along)); }
    const squash = (B, a, b, c) => new M4().multiplyMatrices(B, new M4().makeScale(a, b, c)).multiply(B.clone().invert());
    // A SCRATCH: bouts of four strokes, four a second. The foot rakes back through the fur (r 1 .. -1, toes bent: press), comes forward again lifted off it, and rests a moment before the next bout
    const scratch = (u, long) => {
        const v = u - 0.40, on = ss(0, 0.10, v) * ss(long + 0.02, long - 0.10, u); if (v <= 0) return { r: 0, press: 0, lift: 0, on: 0 };
        const c = (4.0 * v) % 5.0, p = c < 4 ? c % 1 : 0; if (p < 0.58) { const h = p / 0.58; return { r: on * COS(Math.PI * h), press: on * (c < 4 ? ss(0, 0.28, h) * ss(1, 0.70, h) : 0.25 * ss(4, 4.3, c) * ss(5, 4.7, c)), lift: 0, on }; }
        const h = (p - 0.58) / 0.42; return { r: -on * COS(Math.PI * h), press: 0, lift: on * SIN(Math.PI * h), on };
    };
    const CURL = [60, 50, 40, 22, -6, -30, -40, -47, -52, -55];          // degrees each joint of the line is turned when she curls round to scratch her left side (the long back does most of it: her neck is short and lies between two shoulders)
    let coat = null, fur = null, wave = 0, calm = null;
    // under water the fur moves in waves; out of it the coat gets back the wind it had
    function waves(v) {
        const c = fur?.coatCtl, on = v > 0.01; if (!c?.uniforms?.look || (on === wave > 0.01 && Math.abs(v - wave) < 0.03)) return;
        if (on && wave <= 0.01) calm = Object.fromEntries(Object.keys(N.wave).map((k) => [k, c.uniforms.look[k]]));
        wave = on ? v : 0; c.look(on ? { ...N.wave, wind: N.wave.wind * v, sway: mix(calm.sway ?? 0, N.wave.sway, v) } : calm);
    }
    let shown = null, began = {};          // the moment shown last, and where the legs' solver began for it: asked again it begins there again, so one moment is one pose to the last bit
    function motion(t) {
        last = t; const s = to(Math.max(0, t)), copy = (g) => Object.fromEntries(Object.entries(g).map(([k, v]) => [k, v.slice()]));
        if (t === shown) { for (const k in guess) delete guess[k]; Object.assign(guess, copy(began)); } else { shown = t; began = copy(guess); }
        const on = Object.keys(s.W).filter((k) => s.W[k] > 0.001), w = on.map((k) => ss(0, 1, s.W[k])), all = w.reduce((a, b) => a + b, 0), poses = on.map((k) => GAITS[k](s));
        const P = { T: {}, girth: {}, x: 0, y: 0, e: [0, 0, 0] };
        for (let i = 0; i < name.length; i++) {                       // the gaits laid together joint by joint
            const n = name[i], g = [0, 0, 0], limb = inLimb.has(i); sum.set(0, 0, 0, 0); let r0 = null;
            poses.forEach((p, j) => {
                const q = p.T[n] || QI, k = w[j] / all, h = p.girth[n] || ONE; g[0] += k * h[0]; g[1] += k * h[1]; g[2] += k * h[2]; if (limb && p.own) return;
                const c = r0 && r0.dot(q) < 0 ? -k : k; r0 ??= q; sum.x += c * q.x; sum.y += c * q.y; sum.z += c * q.z; sum.w += c * q.w;
            });
            P.T[n] = r0 ? sum.clone().normalize() : null; P.girth[n] = g;
        }
        poses.forEach((p, j) => { const k = w[j] / all; P.y += k * p.y; for (let c = 0; c < 3; c++) P.e[c] += k * p.e[c]; });
        const share = (re) => on.reduce((a, k, j) => a + (re.test(k) ? w[j] / all : 0), 0), swims = share(WATER), stands = share(/walk/), A = s.act, act = A ? s.t - A.t0 : 0, shakes = !!A && A.do === 'shake';
        const crouch = shakes ? ss(-0.18, 0, act) * ss(A.long + 0.42, A.long + 0.1, act) : 0, curl = A && A.do === 'groom' ? A.side * ss(0, 0.55, act) * ss(A.long + 0.42, A.long - 0.1, act) : 0;
        P.y += 0.004 * crouch * stands;
        if (stands > 0.01) {                                          // the trunk bends about its own line: shoulders and hips keep to the path, one on each side of it
            frames(P, s, W2); const aside = (n) => tv.setFromMatrixPosition(W2[ix[n]]).sub(ta.set(s.x, 0, s.z)).dot(tb.set(COS(s.H), 0, -SIN(s.H)));
            P.x = -0.5 * stands * (aside('chest') + aside('pelvis'));
        }
        // mouth, tongue, cheeks
        const bite = s.t - s.bite, ch = SIN(TAU * 2.9 * s.t), grind = s.chew * SIN(TAU * 1.45 * s.t + 0.6), snap = s.does === 'forage' && bite < 0.9 ? pulse(bite / 0.9, 0.18, 0.28, 0.34, 0.48) : 0, flap = shakes ? ss(0.03, 0.12, act) * ss(A.long + 0.1, A.long - 0.15, act) : 0;
        const open = Math.min(1, ss(0, 1, s.gape) + 0.13 * s.chew * (0.5 + 0.5 * COS(TAU * 2.9 * s.t)) + 0.42 * snap + flap * (0.10 + 0.06 * SIN(TAU * 9.5 * s.t)));
        P.T.jaw = eul(17.5 * open, 3.4 * grind, 2.0 * grind); P.T.bill = eul(-3 * open, -0.8 * grind, 0); for (const [n, a] of [['tongue_0', -5], ['tongue_1', -7], ['tongue_2', -6]]) if (n in ix) P.T[n] = eul(a * open - 2 * ch * s.chew, 3 * grind, 0);
        const full = ss(0, 0.8, s.cheek); P.girth.head = [P.girth.head[0] * (1 + 0.055 * full), P.girth.head[1] * (1 + 0.02 * full), P.girth.head[2]]; P.girth.neck = [P.girth.neck[0] * (1 + 0.03 * full), P.girth.neck[1], P.girth.neck[2]];
        frames(P, s, W2);
        // what lies over the line's own bends: the bill's sweep, a bite, a chew's nod, the rocking after she came up, a curl, a shake
        const hunt = ss(0, 1, s.W.forage), dug = hunt * pulse(clamp(bite, 0, 0.999), 0, 0.12, 0.34, 0.60), sweep = N.forage.sweep * SIN(TAU * N.forage.sweeps * s.t) * (0.86 + 0.14 * SIN(1.3 * s.t)) * hunt * (1 - 0.85 * dug) + 9 * dug * SIN(TAU * 7 * s.t), cruise = ss(0, 1, s.W.dive) * 7 * SIN(TAU * 1.5 * s.t) * ss(0.2, 0.44, s.v);
        const K = N.shake, wild = (k) => { if (!shakes) return 0; const u = act - K.late[k]; if (u <= 0) return 0; const e = ss(0, 0.16, u) * ss(A.long + 0.02, A.long - 0.22, u), f = TAU * K.beat * (act - 0.55 * 0.16 * (1 - Math.exp(-act / 0.16))); return K.turn[k] * e * SIN(f - K.lag[k]) * (0.92 + 0.08 * SIN(23 * act + k)); };          // (it begins slowly and is at its height after two throws)
        const rub = A && A.do === 'groom' ? scratch(act, A.long).r * curl : 0, RUB = [0.05, 0.10, 0.25, 0.60, 0.95, 1.0, 0.6, 0.4, 0.25, 0.15];          // (hip and loins give way to every stroke, the head hardly: she looks where she looks)
        const over = (k) => {
            const r = wild(k), h = k === 0 ? 1 : k === 1 ? NECK : 0, along = k === 2 ? 0.17 : k === 3 ? 0.08 : 0;          // (along: shoulders and breast give a little way)
            const sw = rub * RUB[k];
            return [h * (s.look[1] + feel + 13 * dug - 1.7 * s.chew * (1 + SIN(TAU * 1.45 * s.t)) + 7 * crouch) + swims * s.rock[0] * (k > 5 ? 0.6 : 1) + (k > 5 ? 2.5 * crouch * (k - 5) : 0), (h + along) * (sweep + cruise) + along * s.look[0] + 0.16 * r * SIN(1 + k) + curl * CURL[k] * (1 - 0.45 * stands) + 1.1 * sw, r - 0.30 * h * sweep + 2.4 * sw + 30 * curl * (k < 2 ? 0.5 : 1) * (1 - 0.90 * stands) + (k === 0 ? 1 : k === 1 ? 0.72 : k === 2 ? 0.15 : 0) * s.look[2]];
        };
        let feel = 0;
        if (hunt > 0.01) {                                            // she hunts by feeling: head and neck give until the bill's end glides along the bed, whatever lies there
            const M = W2.map((m) => m.clone());
            for (let n = 0; n < 3; n++) { bendLine(s, M, over, swims); const p = tv.set(...N.forage.tip).applyMatrix4(M[ix.bill]), over_ = p.y - ground(p.x, p.z) - 0.004 + 0.0065 * dug; feel = clamp(feel + 0.85 * over_ / 0.118 / RAD, -34, 26); for (let i = 0; i < M.length; i++) M[i].copy(W2[i]); }
            feel *= hunt;
        } else if (swims < 0.99) {                                    // and on land her chin stays out of the ground
            const M = W2.map((m) => m.clone()); bendLine(s, M, over, swims); let deep = 0; for (const x of [-0.021, 0, 0.021]) { const p = tv.set(x, -0.004, 0.050).applyMatrix4(M[ix.bill]); deep = Math.max(deep, ground(p.x, p.z) + 0.004 - p.y); } feel = -clamp(deep / 0.098 / RAD, 0, 24);
        }
        bendLine(s, W2, over, swims);
        if (stands > 0.01) {                                          // the feet hold their places; in a shake the skin goes farther than the bones, so the limbs hang on half its roll
            const keep = [ix.chest, ix.pelvis].map((i) => W2[i].clone());
            if (shakes) for (const [i, k] of [[ix.chest, 2], [ix.pelvis, 5]]) { const p = new V3().setFromMatrixPosition(W2[i]); W2[i].makeRotationFromQuaternion(BONE[k].clone().multiply(TURN[k].clone().invert()).multiply(new Q().setFromRotationMatrix(W2[i]))).setPosition(p); }
            for (const k of ['fore', 'hind']) for (const sd of ['L', 'R']) reach(P, s, k, sd, W2, ss(0, 1, stands));
            W2[ix.chest].copy(keep[0]); W2[ix.pelvis].copy(keep[1]);
        }
        if (curl) groom(P, s, A, act, Math.abs(curl));
        if (A && A.do === 'dig') scrape(P, s, A, act);
        // each joint wears its own girth, its children do not; lids, nostrils and cheeks have a shape of their own
        const SHAPE = {}, shut = ss(0, 1, s.lid), closed = ss(0, 1, s.nose);
        for (const sd of ['L', 'R']) {
            const m = sd === 'L' ? 1 : -1;
            if (shut > 0.001) { SHAPE['lid_' + sd] = squash(EYE[sd], 1 + 0.10 * shut, 1 + 0.12 * shut, 1 - 0.95 * shut); SHAPE['eye_' + sd] = squash(EYE[sd], 1 - 0.30 * shut, 1 - 0.10 * shut, 1 - 0.10 * shut); }          // (the ball draws back a little under its lids)
            if (closed > 0.001 && `nostril_${sd}` in ix) SHAPE['nostril_' + sd] = new M4().makeScale(1 - 0.10 * closed, 1, 1 - 0.90 * closed);
            const c = full * (sd === 'L' ? 0.35 + 0.65 * s.side : 1 - 0.65 * s.side) * (1 + 0.10 * ch * s.chew);
            if (c > 0.001 && `cheek_${sd}` in ix) SHAPE['cheek_' + sd] = new M4().makeTranslation(m * 0.0078 * c, -0.0014 * c, 0).multiply(tm.makeScale(1 + 0.50 * c, 1 + 0.42 * c, 1 + 0.26 * c));
        }
        for (let i = 0; i < name.length; i++) {
            const b = node[i], g = P.girth[name[i]], pi = parent[i];
            I2.copy(W2[i]).scale(tv.set(g[0], g[1], g[2])); if (SHAPE[name[i]]) I2.multiply(SHAPE[name[i]]);
            if (pi >= 0) { const h = P.girth[name[pi]]; I1.copy(W2[pi]).scale(tv.set(h[0], h[1], h[2])).invert(); I2.premultiply(I1); }
            b.matrixAutoUpdate = false; b.matrix.copy(I2); b.matrix.decompose(b.position, b.quaternion, b.scale); b.matrix.copy(I2); b.matrixWorldNeedsUpdate = true;
        }
        waves(clamp(s.W.dive + s.W.forage, 0, 1));
        if (coat) { if (coat.shut) coat.shut.value = closed; if (coat.silver) coat.silver.value = 0.42 + 0.58 * ss(0, 0.8, s.air); if (N.dries > 0) coat.wet.value = s.wet; coat.film.value = 0.35 * Math.max(s.W.swim, s.W.float) * ss(0.3, 1, s.wet); if (s.told.water != null) { tv.set(0, s.told.water, 0); if (group) { group.updateWorldMatrix(true, false); tv.applyMatrix4(group.matrixWorld); } coat.waterline.value = tv.y; } else coat.waterline.value = -1000; }
    }
    // a hindfoot rakes her flank: she curls round toward it and rolls that side up, the loose hip slides out, the foot lies with its sole on her side, toes forward, and scratches six times a second in short bouts
    const ROLL = 0.55, TOES = new V3(0.79, -0.05, -0.61).normalize(), BACK_ = new V3(0.04, 1, -0.03).normalize();          // (her left hindfoot at rest: where its toes point, its back)
    const basis = (d, n, m) => { const x = new V3(m * d.x, d.y, d.z), y = new V3(m * n.x, n.y, n.z); y.addScaledVector(x, -y.dot(x)).normalize(); return new M4().makeBasis(x, y, new V3().crossVectors(x, y)); };
    function groom(P, s, A, u, e) {
        const sd = A.side > 0 ? 'L' : 'R', m = A.side, q = scratch(u, A.long), n1 = `hind_${sd}_1`, i1 = ix[n1], hip = W2[parent[i1]], turn = new Q().setFromRotationMatrix(hip), out = new V3(m * 0.012 * e, 0.002 * e, 0.007 * e).applyQuaternion(turn);
        const land = !WATER.test(s.does), bulge = q.lift > 0 ? 0.0025 * q.lift : 0.0085 * (1 - q.r * q.r) * q.on;          // (her flank is broadest half way along the stroke; the way forward again leads just over the fur)
        const at = new V3(m * (0.0750 - 0.0030 * q.r + bulge + (land ? 0.011 : 0)), -0.004 + 0.0045 * q.r + 0.003 * q.lift, (land ? -0.004 + 0.009 * q.r : 0.010 + 0.0135 * q.r)).applyMatrix4(hip).sub(out);
        if (land) { at.lerp(s.feet['hind' + sd].at, 1 - e); at.y += 0.014 * SIN(Math.PI * e); }          // (on land the foot goes up from where it stood and comes down there again)
        // the loose skin of her flank goes along with the foot a little way
        for (const [n, w] of [['spine_1', 0.0040], ['spine_2', 0.0022]]) { const d = tv.set(0, 0.25, 1).applyQuaternion(turn).multiplyScalar(w * q.r * e * (1 - q.lift)), g = W2[ix[n]].elements; g[12] += d.x; g[13] += d.y; g[14] += d.z; }
        const { a, b, base } = solve(P, 'hind', sd, hip, at), T = {};
        const lay = new Q().setFromRotationMatrix(basis(new V3(-0.10 + 0.16 * q.lift, 0.34 + 0.20 * q.r, 0.93).normalize(), new V3(1, 0.16, 0.12), m).multiply(basis(TOES, BACK_, m).invert()));
        // the whole leg rolls over, not the ankle alone (it had to turn by 130 degrees and wrung its skin): the shank takes a share about its own length, which moves no joint
        const own = rest[ix[`hind_${sd}_foot`]].clone().normalize(), left = a.clone().multiply(b).invert().multiply(lay), roll = 2 * Math.atan2(left.x * own.x + left.y * own.y + left.z * own.z, left.w), b2 = b.clone().multiply(ax(own, ROLL * e * (roll - TAU * Math.round(roll / TAU)) / RAD));
        T[n1] = a; T[`hind_${sd}_2`] = b2; T[`hind_${sd}_foot`] = a.clone().multiply(b2).invert().multiply(lay); feet(T, 'hind', sd, 5 + 12 * q.press - 5 * q.lift, 0, 0.92);
        if (WATER.test(s.does)) { const w = 6 * SIN(TAU * 0.8 * u); T[`fore_${sd}_1`] = ax(Y, m * (-8 + w)).multiply(ax(Z, m * -22)); T[`fore_${sd}_2`] = ax(Y, 0); T[`fore_${sd}_hand`] = ax(Y, m * (-8 + w)).multiply(ax(X, 18)); feet(T, 'fore', sd, 3, 0, 0.98); }          // (afloat: that hand stays out beside her, before the scratching foot and out of the neck's way)
        for (const [n, q] of Object.entries(T)) P.T[n] = land && /_[12]$/.test(n) ? q : (P.T[n] || QI).clone().slerp(q, e);
        for (const i of LIMB['fore' + sd]) if (WATER.test(s.does)) jointOn(i, P, W2, W2[parent[i]]);
        for (const i of LIMB['hind' + sd]) { jointOn(i, P, W2, W2[parent[i]]); if (i === i1) { W2[i].elements[12] += out.x; W2[i].elements[13] += out.y; W2[i].elements[14] += out.z; } }
    }
    // digging: the hands come down before her by turns and rake the earth back under her
    function scrape(P, s, A, u) {
        const e = ss(0, 0.2, u) * ss(A.long + 0.25, A.long, u); if (e < 0.001) return;
        for (const sd of ['L', 'R']) {
            const m = sd === 'L' ? 1 : -1, q = frac(2.7 * u + (sd === 'R' ? 0.5 : 0)), back = q < 0.55, k = back ? q / 0.55 : (q - 0.55) / 0.45, f = 0.5 - 0.5 * COS(Math.PI * k), z = back ? mix(0.094, 0.030, f) : mix(0.030, 0.094, f), h = back ? 0.0205 - 0.004 * SIN(Math.PI * k) : 0.0205 + 0.016 * SIN(Math.PI * k), n1 = `fore_${sd}_1`, up = parent[ix[n1]];
            const at = new V3(m * 0.0625, 0, z).applyAxisAngle(Y, s.H).add(tv.set(s.x, 0, s.z)); at.y = ground(at.x, at.z) + h;
            const { a, b, base } = solve(P, 'fore', sd, W2[up], at), T = {}; T[n1] = a; T[`fore_${sd}_2`] = b; T[`fore_${sd}_hand`] = base.clone().multiply(a).multiply(b).invert().multiply(ax(Y, s.H / RAD - 34 * m)).multiply(ax(X, back ? 20 : 4)); feet(T, 'fore', sd, back ? 26 : 12, 1, 0.55);
            for (const [n, v] of Object.entries(T)) P.T[n] = (P.T[n] || QI).clone().slerp(v, e);
            for (const i of LIMB['fore' + sd]) jointOn(i, P, W2, W2[parent[i]]);
        }
    }

    const say = (o) => { const i = log.findIndex((e) => e[0] > S.t); log.splice(i < 0 ? log.length : i, 0, [S.t, o]); };
    const place = (x, y, z) => { const p = new V3(x, y, z); if (group) { group.updateMatrix(); p.applyMatrix4(group.matrix.clone().invert()); } return p; };
    // where her trunk is, as balls [x, y, z, radius] in her group's space: a drop on the far side of it from the sun flies in her shadow (runtime/water_life.js)
    const trunkBalls = () => [['chest', 0.046], ['spine_1', 0.053], ['pelvis', 0.047]].filter(([n]) => bones.get(n)).map(([n, r]) => { const p = group.worldToLocal(bones.get(n).getWorldPosition(new THREE.Vector3())); return [p.x, p.y, p.z, r]; });
    const controls = {
        now: 0, order: say,
        speed(v) { say({ speed: v }); }, turn(w) { say({ turn: w }); }, setHeading(a) { say({ heading: a }); }, rest() { say({ do: 'rest' }); }, walk() { say({ do: 'walk' }); }, stand() { say({ do: 'stand' }); }, swim() { say({ do: 'swim' }); }, float() { say({ do: 'float' }); }, forage() { say({ do: 'forage' }); },
        dive(d) { say({ do: 'dive', ...(d != null ? { depth: d } : {}) }); }, shake() { say({ do: 'shake' }); }, dig(seconds = 2) { say({ do: 'dig', seconds }); }, groom(side = 'L', seconds = 2.4) { say({ do: 'groom', side, seconds }); },
        look(yaw, pitch = 0, tilt = 0) { say({ look: yaw == null ? null : [yaw, pitch], tilt: yaw == null ? 0 : tilt }); }, lookAt(x, y, z, tilt = 0) { const p = place(x, y, z); say({ eye: [p.x, p.y, p.z], tilt }); }, live(o = {}) { say({ live: o }); },
        // x, z: a place of the group's own parent, metres
        walkTo(x, z, o = {}) { const p = place(x, 0, z); say({ do: S.mode === 'swim' || S.mode === 'dive' ? S.mode : 'walk', to: [p.x, p.z], ...(o.speed != null ? { speed: o.speed } : {}) }); },
        water(y) { say({ water: y }); }, mouth(k) { say({ mouth: k }); }, lids(k = null) { say({ lids: k }); }, blink() { say({ blink: 1 }); },          // (lids: 0 open .. 1 shut, null: as she likes)
        pose(t = last) { const s = to(Math.max(0, t)); return { x: s.x, y: s.y, z: s.z, heading: s.H, speed: s.v, does: s.does }; }, moving() { return S.v > 0.01; },
        traces(t = last) { const s = to(Math.max(0, t)); return { t: s.t, born: s.born, rings: s.rings, water: s.told.water, ground, body: trunkBalls() }; },
    };
    return {
        case: 'paddler', motion, controls, numbers: N, probe: () => ({ ...S, feet: Object.fromEntries(Object.entries(S.feet).map(([k, f]) => [k, [...f.at.toArray(), f.lift]])) }),
        extend(api, U) { coat = U?.wetCoat || null; fur = api; for (const k of ['rest', 'walk', 'stand', 'swim', 'float', 'dive', 'forage', 'shake', 'dig', 'groom', 'look', 'lookAt', 'live', 'water', 'mouth', 'lids', 'blink', 'traces']) api[k] = controls[k]; api.animal ??= Object.fromEntries(['look', 'lids', 'blink', 'shake', 'dig', 'groom'].map((k) => [k, controls[k]]).concat([['jaw', controls.mouth]])); },          // (animal: the same words as the other animals')
    };
}
