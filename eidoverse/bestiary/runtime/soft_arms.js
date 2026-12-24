// soft_arms.js: HOW A SOFT ANIMAL WITH EIGHT ARMS LIES, CRAWLS AND SWIMS, from the numbers in its own glb (extras.bestiary.motion.soft_arms). No clip; the same time gives the same pose.
// An arm has no bones. Here it is a row of soft pieces in a small simulation (thirty steps a second, about half a thousandth of a second each): MUSCLES say how much it should bend at every place, SUCKERS hold it to the ground place by place,
// WATER slows it, ARMS PUSH ONE ANOTHER aside. The part that holds stands on the ground while the rest flows past it; letting go, reaching out and laying down run along the arm from the web to the tip, each place a little after the one before.
//
//     const c = await Bestiary.create({ species: 'octopus' });
//     c.speed(0.08);  c.turn(0.3);  c.walkTo(x, z);  c.setHeading(a)            he crawls: m/s, rad/s, a point of the group's parent
//     c.animal.pose('rest' | 'rest2' | 'watch')                                  how he sits when he sits; without a word he changes between them now and then
//     c.animal.jet({ heading, speed, climb, seconds })                           off backwards through the water, arms together behind him; he comes down where that ends
//     c.animal.feel(arm, seconds)                                                 one arm (0..7) lets go of its curl and explores
//     c.animal.breathe(rate)                                                      breaths a second (0.30 at rest)
//     c.animal.colour({ dark: 0.8, spots: 0.6 }, seconds)                         a colour runs over him: the display's weights (0..1: darkAll, dark, eyering, spots, mottle) take over behind a ragged front, from the bag's tip to the arms' ends
//     c.animal.skin(k, seconds)                                                   how rough he makes himself: 0 smooth, every wart sunk .. 1 all standing (0.65 at rest, less while he swims)
//     c.animal.bite(k, seconds)                                                   the beak: 0 shut .. 1 wide open
//     c.animal.flatten(k, seconds)                                                he makes himself low and broad: 0 as he is .. 1 half as high, to pour himself under a stone or into a crack
//     c.animal.stand(seconds, k)                                                  he rises on his arms, all of them spread, the web wide between them
//     c.animal.alarm()                                                            pale, then dark all over, eyes ringed, warts up: a second and a half
//     create({ ground: (x, z) => y })                                             the ground he lies on, in the group's parent (default: flat, pose.groundY)
import { gaitScheduler, eyeSaccade } from './locomotion.js';
import { machineLinks } from './machine_links.js';
const THREE = globalThis.THREE;
const { Vector3: V3, Quaternion: Q, Matrix4: M4 } = THREE;
const TAU = Math.PI * 2, RAD = Math.PI / 180, DT = 1 / 30;
const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
const soft = (a, b, x) => { const u = clamp((x - a) / (b - a), 0, 1); return u * u * (3 - 2 * u); };
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const lerp = (a, b, k) => a + (b - a) * k;
function hash01(i, seed) {
    let x = (Math.imul(i | 0, 0x9E3779B1) ^ Math.imul(seed | 0, 0x85EBCA77)) >>> 0;
    x ^= x >>> 16; x = Math.imul(x, 0x7FEB352D) >>> 0; x ^= x >>> 15; x = Math.imul(x, 0x846CA68B) >>> 0;
    return ((x ^ (x >>> 16)) >>> 8) / 16777216;
}
const NP = 26, ND = 46, N = NP + ND;                                         // places along an arm: to the hold, beyond it
const RING = [7, 6, 5, 4, 3, 2, 1, 0];                                       // the arms as one walks round him from ahead toward his left

export function softArms(bones, seed, group, sp, opts = {}, rec, more = {}) {
    // ---- his body, as the glb tells it
    const R = rec, UG = R.ug, KN = R.knots, L0 = R.L, nJ = R.u.length, W = R.w;
    const halfWidth = (u) => { const x = clamp(u, 0, 1) * (W.length - 1), i = Math.min(W.length - 2, Math.floor(x)); return W[i] + (W[i + 1] - W[i]) * (x - i); };
    const G = { walk: 0.05, breath: 0.46, ...(R.gait ?? {}), ...(opts.gait ?? {}) };
    const root = bones.get('root'), body = bones.get('body'), head = bones.get('head');
    const P = root.parent;
    group.updateMatrixWorld(true);
    const inv = new M4().copy(P.matrixWorld).invert();
    const bind = new Map();
    for (const [n, b] of bones) bind.set(n, new M4().multiplyMatrices(inv, b.matrixWorld));
    const ground = opts.ground ?? (() => opts.pose?.groundY ?? 0);
    const seat = { x: 0, z: 0 };                                              // where the root stood in the bind
    // the arms: joints, bind places, lengths between them
    const arms = [];
    for (let j = 0; j < 8; j++) {
        const js = [], B = [], IB = [];
        for (let k = 0; k < nJ; k++) { const b = bones.get(`arm${j}_${String(k).padStart(2, '0')}`); js.push(b); B.push(bind.get(b.name)); }
        const p = B.map((m) => new V3().setFromMatrixPosition(m)), len = [];
        for (let k = 0; k + 1 < nJ; k++) len.push(p[k].distanceTo(p[k + 1]));
        const xEnd = new V3().setFromMatrixColumn(B[nJ - 1], 0).normalize();
        len.push(L0 * (1 - R.u[nJ - 1]));
        const h = (i) => hash01(j * 97 + i, seed);
        arms.push({ j, js, B, len, az: R.az[j] * RAD, h, mount: more.mounts?.[more.index?.(j) ?? j] ?? null, xEnd,
            // the arm's own time: bends that travel, when it feels about
            wave: { every: 5.2 + 5.0 * h(1), off: 9 * h(2), turn: (1.1 + 1.0 * h(3)) * (h(4) < 0.5 ? -1 : 1), wide: 0.075 + 0.04 * h(5) },
            sway: { T: 6.5 + 5.0 * h(6), ph: TAU * h(7), n: 1.1 + 0.8 * h(8) }, feelEvery: 34 + 22 * h(9), feelOff: 50 * h(10), pulse: 2.3 + 1.6 * h(12), t: 0, swims: 0 });
    }
    // an arm whose outer part is a machine's: longer than what it replaces, its links stiff, its underside its own; its first hinges only turn sideways, so it lies flat and runs evenly down to the first joint that can nod too
    for (const a of arms) {
        const m = a.mount;
        if (!m?.at) continue;
        const n = m.at.length, len = 2 * m.at[n - 1] - m.at[n - 2], u0 = R.u[m.first], T = new Map((m.table ?? []).map((r) => [r.joint, r.oral])), x = (k) => m.at[k - m.first], fc = m.firstCardan;
        const t8 = T.get(m.cut) ?? 0.018, tc = T.get(fc) ?? 0.008;
        a.machine = { u0, far: 1.03 * len / ((1 - u0) * L0),
            oral(d) { if (d <= x(fc)) return lerp(t8, tc, clamp((d - x(m.cut)) / (x(fc) - x(m.cut)), 0, 1)); let k = fc; while (k < m.first + n - 2 && x(k + 1) < d) k++; return lerp(T.get(k) ?? tc, T.get(k + 1) ?? 0.002, clamp((d - x(k)) / (x(k + 1) - x(k)), 0, 1)); } };
    }
    const scheduler = gaitScheduler(group, { p: root.position.clone(), q: root.quaternion.clone() }, [], { duty: 0.5, stride: 1, fMin: 0, fMax: 1, lift: 0, walkSpeed: G.walk, turnRate: 0.26, ...(opts.glide ?? {}) }, opts);
    scheduler.setFrameNode(P);
    const ctl = scheduler.controls;
    const base = root.position.clone(), baseQ = root.quaternion.clone(), UP = new V3(0, 1, 0);
    // ---- what he was told
    const orders = { pose: [{ t: -1e9, name: opts.stance ?? 'rest' }], jet: [], feel: [], colour: [], skin: [], bite: [], flat: [], tall: [], breath: G.breath }, UN = more.U ?? null;
    const auto = opts.restless !== false && !opts.stance;
    const poseAt = (t) => {
        let o = orders.pose[0];
        for (const q of orders.pose) if (q.t <= t) o = q;
        if (auto && orders.pose.length === 1 && t > 0) {                      // left alone he shifts now and then
            const every = 38 + 14 * hash01(5, seed), k = Math.floor((t + 9 * hash01(6, seed)) / every);
            const all = ['rest', 'rest2'];
            return { name: all[(k + (orders.pose[0].name === 'rest2' ? 1 : 0)) % all.length], t: k * every - 9 * hash01(6, seed) };
        }
        return o;
    };
    // ---- the way of the body
    const jetOf = (t) => { for (const q of orders.jet) if (t >= q.t && t < q.t + q.seconds + 1.6) return q; return null; };
    // he does not glide like a cart: he surges, in swells of a second and a half to two and a half, no two alike, with short rests between (he goes the same way, only his time along it runs unevenly, and never ahead of what he was told)
    const sg = [hash01(71, seed), hash01(72, seed), hash01(73, seed)].map((x) => x * TAU), surge = (t) => (opts.surge ?? 1) * (0.150 * Math.sin(TAU * t / 2.1 + sg[0]) + 0.115 * Math.sin(TAU * t / 3.3 + sg[1]) + 0.045 * Math.sin(TAU * t / 1.4 + sg[2]));
    // every seven seconds or so he hesitates for a moment: he hardly goes on, one of the arms ahead feels the place, then he makes up for it. -> how much of his way (seconds) he is behind, how much he feels, with which arm
    const HES = 7.4;
    function asking(t) {
        let lost = 0, k_ = 0, arm = 7;
        const n = Math.floor(t / HES);
        for (let k = Math.max(0, n - 1); k <= n; k++) {
            const x = t - (k + 0.30 + 0.45 * hash01(80 + k, seed)) * HES;
            if (x <= 0 || x > 7.2) continue;
            lost += (opts.surge ?? 1) * (0.48 + 0.28 * hash01(90 + k, seed)) * soft(0, 1.4, x) * (1 - soft(1.7, 6.6, x));
            const q = soft(0.15, 0.8, x) * (1 - soft(1.7, 2.7, x)); if (q > k_) { k_ = q; arm = hash01(95 + k, seed) < 0.5 ? 0 : 7; }
        }
        return { lost, k: k_ * (opts.surge ?? 1), arm };
    }
    function way(t) {
        // place, heading, height over the ground and how much he swims (0 sits, 1 streams), at time t
        const S = scheduler.integrate(t + DT * 2), m = scheduler.bodyM(S, Math.max(0, t - 0.36 + surge(t) - asking(t).lost));
        let x = m.p.x, z = m.p.z, th = m.th, up = 0, sw = 0, v = 0, dir = 0;
        for (const q of orders.jet) {
            if (t < q.t) break;
            const a = Math.min(t - q.t, q.seconds + 1.6), d = q.path(a);
            x += Math.sin(q.dir) * d; z += Math.cos(q.dir) * d; th += q.turn * soft(0, arms.some((b) => b.links) ? 0.9 + 0.30 * Math.abs(q.turn) : 0.9, a);
            if (t < q.t + q.seconds + 1.6) { up = q.climb * soft(0.50, 1.70, a) * (1 - soft(q.seconds - 0.5, q.seconds + 1.55, a)); sw = soft(0.55, 1.60, a) * (1 - soft(q.seconds - 1.4, q.seconds + 0.30, a)); v = q.speedAt(a); dir = q.dir; }
        }
        return { x, z, th, up, sw, v, dir };
    }
    // ------------------------------------------------------------------------------------------------ THE ARMS AS MUSCLES: eight soft rows of places (his own joints and the tip), a small simulation in fixed steps, begun again when the time runs back
    // HOW HE CRAWLS: the crown surges on in uneven swells; the near half of every arm goes along with it, the outer end lies on the ground and grips, dead still, and the pull of the body peels it off from its near edge,
    // sucker by sucker. The piece between is the leg: it grows up to one and a half times longer. One or two arms change their place, never all: such an arm lets go within a third of a second from the web outward, goes over softly, and a bend is born
    // where the web ends and runs out to the tip at two fifths of an arm's length a second; it lies down from its middle outward, the thin end last. Every free end is a spiral, the back inside, the suckers out. Arms that point where he goes do not
    // carry, they feel their way. Nothing moves faster than a fifth of a metre a second (the thin end twice that) and nothing is thrown, unless he is hurried or jets.
    // The muscles only say how much the arm should bend at each place; water, ground, the other arms and the pull of the body say what becomes of it. Nothing is set to a place at once.
    const M = nJ + 1, SUB = 2, H = DT / SUB, ITER = 7, KH = 3;                  // KH: the first place that takes hold, where the web ends
    const smooth = (x) => { const k = clamp(x, 0, 1); return k * k * k * (k * (6 * k - 15) + 10); };
    const F64 = () => new Float64Array(M);
    const hyp = (x, y, z = 0) => Math.sqrt(x * x + y * y + z * z);                // (Math.hypot takes thirty times as long)
    for (const a of arms) {
        a.u = Float64Array.from([...R.u, 1]); a.w = a.u.map(halfWidth);
        a.r0 = a.w.map((w) => 0.95 * w); a.low0 = a.w.map((w, k) => R.down?.[k] || 0.95 * w); a.low0[0] = 0.9 * a.w[0]; a.r = Float64Array.from(a.r0); a.low = Float64Array.from(a.low0);
        a.l0 = Float64Array.from(a.len);
        a.mu = F64();                                                          // the middles between the places
        for (let k = 0; k < nJ; k++) a.mu[k] = 0.5 * (a.u[k] + a.u[k + 1]);
        a.mu[nJ] = 1;
        for (const n of ['x', 'y', 'z', 'ox', 'oy', 'oz', 'dx', 'dy', 'dz', 'lx', 'ly', 'lz', 'nx', 'ny', 'nz', 'ln0', 'ln1', 'ln2', 'A', 'm', 'th', 'ph', 'ro', 'lro', 'L', 'sx', 'sy', 'sz', 'g', 'hi', 'vx', 'vy', 'vz', 'f', 'up', 'cth', 'sth', 'cph', 'sph', 'kb', 'thin', 'wv', 'off', 'wt', 'torn', 'fr', 'mg', 'over']) a[n] = F64();
        a.sn = Math.sin(a.az); a.cn = Math.cos(a.az); a.guide = null; a.free = 0; a.go = 0; a.vgo = 0; a.kc = KH; a.carry = 1; a.fr.fill(1); a.sand = 0; a.fore = 0; a.steep = 0; a.leg = 1; a.hold = false; a.ub = 2; a.coil = 54 + 22 * a.h(69);
        a.roam = { T: 4.2 + 2.2 * a.h(63), ph: TAU * a.h(64), n: 1.0 + 0.5 * a.h(65), wide: 2.6 + 1.2 * a.h(66) };      // (how the free end feels about while he goes)
        // a machine's outer part: stiff links of its own lengths, its own thickness, its own stops
        const at = a.mount?.at;
        a.stiff = nJ; a.end = M;                                               // (end: where the soft places end)
        if (at && a.machine) {
            const k0 = a.mount.first, n = at.length;
            let d = 0;
            for (let k = k0; k < nJ; k++) { const i = k - k0, l = i < n - 1 ? at[i + 1] - at[i] : at[n - 1] - at[n - 2]; a.l0[k] = l; a.low[k] = a.low0[k] = a.machine.oral(d); a.r[k] = a.r0[k] = Math.max(1.12 * a.low[k], 0.006); d += l; }
            a.low[nJ] = a.low0[nJ] = a.machine.oral(d); a.r[nJ] = a.r0[nJ] = 0.006; a.stiff = k0;
            if (a.mount.stops) {                                              // a part whose record says how far each of its joints turns: nothing but hinges, hung on place k0 (machine_links.js); hose: how much higher it is on its back than to its sides
                const m = a.links = machineLinks({ at, stops: a.mount.stops, table: a.mount.table, first: k0, end: a.mount.end });
                a.end = k0 + 1; a.hose = F64(); a.nod = F64();
                for (let k = k0; k < M; k++) { const i = k - k0; if (k < nJ) a.l0[k] = m.len[i]; a.low[k] = a.low0[k] = m.oral[i]; a.r[k] = a.r0[k] = Math.max(1.03 * Math.max(m.oral[i], m.side[i]), 0.0035); a.hose[k] = Math.max(0, 1.04 * m.top[i] + 0.001 - a.r[k]); }
                a.rb = a.r.map((r, k) => r + a.hose[k]);
            }
        }
    }
    // no place folds tighter than its flesh lets it: a sharp corner is opened from both sides. The radius of a bend in half widths of the arm: the thick part turns in a wide arc over many joints (three joints made a square corner of it, and the thin part came out behind like a hose), the thin end may curl
    const WIDE = (u) => lerp(2.5, 1.45, soft(0.52, 0.80, u));
    for (const a of arms) a.cm = Float64Array.from({ length: M }, (_, k) => (k < 1 || k >= nJ ? -1 : Math.cos(k >= a.stiff ? 0.42 : clamp(0.5 * (a.l0[k - 1] + a.l0[k]) / (WIDE(a.u[k]) * a.w[k] + 0.0012), 0.30, 0.85))));
    // THE GREATEST BEND OF A JOINT, one number for all of them (muscles, comb and the last word): when each had its own they fought and the thin end crumpled between them
    for (const a of arms) a.cap = Float64Array.from({ length: M }, (_, k) => (k < 1 || k >= nJ ? 9 : k >= a.stiff ? 0.45 : clamp(1.08 * Math.acos(a.cm[k]), 0.36, lerp(0.88, 0.70, soft(14, 19, k)))));
    // streaming through the water the arms turn back sharply at the root to trail together: there the old, tighter arc holds (and a second or two after he has come down; a.lax)
    for (const a of arms) { a.lax = 0; a.cmT = Float64Array.from({ length: M }, (_, k) => (k < 1 || k >= nJ ? -1 : Math.cos(k >= a.stiff ? 0.42 : clamp(0.5 * (a.l0[k - 1] + a.l0[k]) / (1.45 * a.w[k] + 0.0012), 0.30, 0.85)))); a.capT = Float64Array.from({ length: M }, (_, k) => (k < 1 || k >= nJ ? 9 : k >= a.stiff ? 0.45 : clamp(1.08 * Math.acos(a.cmT[k]), 0.36, lerp(0.88, 0.70, soft(14, 19, k))))); a.cmW = Float64Array.from(a.cm); a.capW = Float64Array.from(a.cap); }
    let sim = null, cheap = false;
    const ripRate = (s) => TAU * (0.20 + 0.36 * s.crawl);                      // the wave in the arms' under edge: suckers press and ease one after the other
    const restHold = (j, W_, pose, lead) => {
        // where arm j would like to hold: the pose's place, turned with him, a little ahead of the way he goes
        const g = R.poses[pose].arms[j], c = Math.cos(W_.th), s = Math.sin(W_.th);
        return { x: W_.x + c * g.g[0] + s * g.g[1] + lead.x, z: W_.z - s * g.g[0] + c * g.g[1] + lead.z, h: W_.th + g.h };
    };
    // a place to take hold at stays between the holds of the two arms beside it (angles round him, from where he looks): arms never step over one another, and the web between them never folds over
    const GAP = 31 * RAD;
    function between(j, to, w1, angle) {
        const i = RING.indexOf(j), r = angle[RING[(i + 1) % 8]], l = angle[RING[(i + 7) % 8]];
        const A = Math.atan2(to.x - w1.x, to.z - w1.z) - w1.th, own = R.az[j] * RAD;
        const hi = wrap(r - own), lo = wrap(l - own), hi_ = hi < -1.2 ? TAU + hi : hi, lo_ = lo > 1.2 ? lo - TAU : lo;
        let x = wrap(A - own);
        x = hi_ - lo_ < 2 * GAP ? 0.5 * (hi_ + lo_) : clamp(x, lo_ + GAP, hi_ - GAP);
        x = clamp(x, -58 * RAD, 58 * RAD);
        const d = clamp(hyp(to.x - w1.x, to.z - w1.z), 0.135, 0.262), n = w1.th + own + x, dA = wrap(n - w1.th - A);
        return { x: w1.x + Math.sin(n) * d, z: w1.z + Math.cos(n) * d, h: to.h + 0.7 * dA };
    }
    const glide = (o, k, to, wn) => { const v = 'v_' + k; o[v] = (o[v] ?? 0) + (wn * wn * (to - o[k]) - 2 * wn * (o[v] ?? 0)) * DT; o[k] += o[v] * DT; };      // toward a value without a jump in place or speed
    const SOFT = ['leanx', 'leanz', 'yaw', 'pitch', 'crawl', 'y', 'sink', 'hang', 'side', 'busy', 'rip', 'flat', 'rise', 'roll', 'bf', 'bl', 'quest', 'tw', 'tall', 'tipk', 'prop', 'deep'];      // what the body needs between two steps
    const keepLast = (a) => { a.lx.set(a.x); a.ly.set(a.y); a.lz.set(a.z); a.ln0.set(a.nx); a.ln1.set(a.ny); a.ln2.set(a.nz); a.lro.set(a.ro); a.links?.keep(); };
    // EVERY START IS THE FIRST: what an arm holds (each number, each row) is kept as it was before he ever moved and put back whenever time runs back; else he set out from another pose the second time and the same moment of a scene looked different
    let fresh = null;
    function begin() {
        if (!fresh) fresh = arms.map((a) => Object.entries(a).filter(([, v]) => typeof v === 'number' || typeof v === 'boolean' || v instanceof Float64Array).map(([n, v]) => [n, v instanceof Float64Array ? v.slice() : v]));
        else arms.forEach((a, i) => { for (const [n, v] of fresh[i]) if (v instanceof Float64Array) a[n].set(v); else a[n] = v; });
        turn_ = 0; room = rush = 1; cheap = false;
        const W_ = way(0), pose = poseAt(0).name, p = R.poses[pose];
        const s = sim = { n: 0, t: 0, W: W_, v: { x: 0, z: 0 }, pose, crawl: 0, wr: 0, last: -9, sw: 0, rip: 0, leanx: 0, leanz: 0, yaw: 0, vy: 0, pitch: 0, vp: 0, y: p.y, sink: p.sink, hang: p.pitch, side: p.side, busy: 0, flat: 0, tip: 0, jet: null, was: {}, rise: 0, roll: 0, tw: 0, tall: 0, tipk: 0, prop: 0, deep: opts.restless === false ? 0 : 0.6, bf: 0, bl: 0, wbf: 0, wbl: 0, quest: 0, asks: 7, fx: 0, fz: 0, lx: 0, lz: 0, wlx: 0, wlz: 0,
            mix: arms.map(() => ({ b: null, to: pose, k: 1 })), hold: arms.map((a) => ({ ...restHold(a.j, W_, pose, { x: 0, z: 0 }), swing: null, since: -9, c: 0.42, pose })), run: 0, breath: 0, set: -9, speed: 0, brisk: 1, went: -9, moved: false };
        for (const k of SOFT) s.was[k] = s[k];
        // laid out in the pose, then left alone for a moment so that arms that touch find their places
        const C = crownAt(s, W_, 0);
        for (const a of arms) { a.swims = 0; a.guide = null; a.go = a.vgo = 0; a.kc = KH; layOut(a, s, W_, C); a.links?.begin(); }
        overAll();
        for (const a of arms) for (let k = 0; k < M; k++) { a.ox[k] = a.x[k]; a.oy[k] = a.y[k]; a.oz[k] = a.z[k]; a.dx[k] = a.dy[k] = a.dz[k] = 0; a.A[k] = 0; a.L[k] = 1; a.hi[k] = 1.2; }
        for (let i = 0; i < 50; i++) { muscles(s, W_, 0, true); for (let q = 0; q < SUB; q++) press(s, W_, C, true, 0.35); }
        // (and then in the same water he lives in afterwards, or the first moment would change him)
        cheap = false;
        for (const a of arms) { comb(a, true); for (let k = 0; k < M; k++) { a.vx[k] = a.vy[k] = a.vz[k] = 0; } }
        for (let i = 0; i < 60; i++) { muscles(s, W_, 0, true); for (let q = 1; q <= SUB; q++) press(s, W_, C, false, 1, q === SUB); for (const a of arms) frames(a, s, true); }
        for (const a of arms) { for (let k = 0; k < M; k++) { if (k >= KH) a.A[k] = 0.95; a.vx[k] = a.vy[k] = a.vz[k] = 0; } frames(a, s, true); keepLast(a); }
        for (let j = 0; j < 8; j++) { s.hold[j].x = arms[j].x[KH]; s.hold[j].z = arms[j].z[KH]; }
        s.prop = s.was.prop = clamp(heldUp(s, W_, W_.th, 0), 0, 0.060);
    }
    // ---- the crown: the middle of him, what all eight arms hang on
    const gBody = (x, z) => 0.5 * ground(x, z) + 0.125 * (ground(x + 0.09, z) + ground(x - 0.09, z) + ground(x, z + 0.09) + ground(x, z - 0.09));
    function crownAt(s, W_, t) {
        const kL = 1 - W_.sw, gb = gBody(W_.x, W_.z);
        const lx = s.leanx * kL + 0.0022 * Math.sin(TAU * t / 9.1 + 1), lz = s.leanz * kL + 0.0022 * Math.sin(TAU * t / 7.3);
        const y = gb + (s.y - 0.005 * s.deep + s.rise * kL + 0.052 * s.tall) * (1 - 0.40 * s.flat) + 0.0030 * Math.sin(TAU * t / 6.1) + W_.up;
        return { gb, lx, lz, y, x: W_.x + lx, z: W_.z + lz };
    }
    const bendsOf = (s, j) => {
        const m = s.mix[j], b = R.poses[m.to].arms[j].b, k = soft(0, 1, m.k), out = new Array(KN);
        for (let i = 0; i < KN; i++) out[i] = m.b ? lerp(m.b[i], b[i], k) : b[i];
        out.k = lerp(m.bk ?? R.poses[m.to].arms[j].k, R.poses[m.to].arms[j].k, k);
        return out;
    };
    const bendAt = (B, u) => { const x = (u - UG) / (1 - UG) * KN - 0.5, i = clamp(Math.floor(x), 0, KN - 2), f = clamp(x - i, 0, 1); return u < UG ? 0 : lerp(B[i], B[i + 1], f); };
    function layOut(a, s, W_, C) {
        const h = s.hold[a.j], az = W_.th + a.az, B = bendsOf(s, a.j), rx = C.x + Math.sin(az) * 0.012, rz = C.z + Math.cos(az) * 0.012, D = hyp(h.x - rx, h.z - rz);
        const out = az + 0.55 * wrap(Math.atan2(h.x - rx, h.z - rz) - az), lam = D * 1.02 + 2.2 * Math.max(0, UG * L0 * 0.80 - D);
        const m0x = Math.sin(out) * lam, m0z = Math.cos(out) * lam, m1x = Math.sin(h.h) * lam * 0.92, m1z = Math.cos(h.h) * lam * 0.92;
        const Q_ = [[rx, rz, 0]];
        for (let i = 1; i <= 40; i++) { const k = i / 40, k2 = k * k, k3 = k2 * k, b0 = 2 * k3 - 3 * k2 + 1, b1 = k3 - 2 * k2 + k, b2 = -2 * k3 + 3 * k2, b3 = k3 - k2, x = b0 * rx + b1 * m0x + b2 * h.x + b3 * m1x, z = b0 * rz + b1 * m0z + b2 * h.z + b3 * m1z, q = Q_[i - 1]; Q_.push([x, z, q[2] + hyp(x - q[0], z - q[1])]); }
        const T = Q_[40][2];
        let i = 0;
        for (let k = 0; k < M; k++) {
            if (a.u[k] > UG) break;
            const want = a.u[k] / UG * T;
            while (i < 39 && Q_[i + 1][2] < want) i++;
            const f = (want - Q_[i][2]) / Math.max(Q_[i + 1][2] - Q_[i][2], 1e-9);
            a.x[k] = lerp(Q_[i][0], Q_[i + 1][0], f); a.z[k] = lerp(Q_[i][1], Q_[i + 1][1], f);
        }
        let th = h.h, x = h.x, z = h.z, u = UG;
        const kd = clamp(B.k, 0.8, 1);
        for (let k = KH + 1; k < M; k++) {
            const n = 6, du = (a.u[k] - u) / n;
            for (let q = 0; q < n; q++) { const c = bendAt(B, u + du * (q + 0.5)) * du; x += Math.sin(th + 0.5 * c) * du * L0 * kd; z += Math.cos(th + 0.5 * c) * du * L0 * kd; th += c; }
            u = a.u[k]; a.x[k] = x; a.z[k] = z;
        }
        for (let k = 0; k < M; k++) { a.g[k] = ground(a.x[k], a.z[k]); const y = a.g[k] + a.low[k]; a.y[k] = lerp(y, Math.max(C.y, y), 1 - soft(0, 0.30, a.u[k])); }
    }
    // where two arms lie across one another in a pose, the thinner place is laid over the thicker one before he begins (afterwards they never go through: they push)
    function overAll() {
        const Y0 = arms.map((a) => Float64Array.from(a.y));
        for (const a of arms) {
            const up = F64();
            for (let k = KH + 1; k < M; k++) for (const b of arms) { if (b === a) continue; for (let q = 2; q < M; q++) { if (b.u[q] >= a.u[k]) break; const d = hyp(a.x[k] - b.x[q], a.z[k] - b.z[q]), r = 1.05 * (a.r[k] + (b.rb ?? b.r)[q]); if (d < r) up[k] = Math.max(up[k], Y0[b.j][q] + Math.sqrt(r * r - d * d) - Y0[a.j][k]); } }
            for (let k = KH + 1; k < M; k++) up[k] = Math.max(up[k], up[k - 1] - 0.8 * a.l0[k - 1]);
            for (let k = M - 2; k > KH; k--) up[k] = Math.max(up[k], up[k + 1] - 0.8 * a.l0[k]);
            for (let k = KH + 1; k < M; k++) a.y[k] += up[k];
        }
    }
    // ------------------------------------------------------------------------------------------------ what every muscle wants, once a step
    const feelOf = (a, s, t) => {
        let feel = 0, ft = 0;
        const k = (t + a.feelOff) / a.feelEvery, f = k - Math.floor(k), dur = 9.5 / a.feelEvery;
        if (f < dur && s.crawl < 0.3 && !s.hold[a.j].swing) { ft = f / dur; feel = soft(0, 0.25, ft) * (1 - soft(0.68, 1, ft)); }
        for (const o of orders.feel) if (o.arm === a.j && t >= o.t && t < o.t + o.seconds) { ft = (t - o.t) / o.seconds; feel = soft(0, 0.25, ft) * (1 - soft(0.70, 1, ft)); }
        return [feel, ft];
    };
    const sig = (x) => 0.5 + 0.5 * Math.tanh(1.25 * x), lerpA = (a, b, k) => a + wrap(b - a) * k;
    function muscles(s, W_, t, calm) {
        for (const a of arms) {
            const h = s.hold[a.j], q = h.swing, B = bendsOf(s, a.j), w = a.wave, sy = a.sway, p = q ? q.p : 1, tq = q ? q.p * q.T : 9, [feel, ft] = calm ? [0, 0] : feelOf(a, s, t);
            const env = q ? soft(0, 0.25, p) * (1 - soft(0.75, 1, p)) : 0, sw = a.swims, go = a.go, light = go * (1 - a.carry);
            a.free = Math.max(env, feel, sw);
            { const on = calm ? 0 : Math.max(q ? 1 : 0, soft(0, 0.30, go), soft(0.02, 0.20, s.crawl)) * (1 - sw); a.sand = calm ? 0 : sw > 0.02 ? Math.min(a.sand, 1 - sw) : on > a.sand ? on : a.sand + (on - a.sand) * (1 - Math.exp(-DT / 1.2)); }      // (how much the sand grips what touches it: at once when he sets out, eased over a second or two when he sits: all of it let go in one moment an arm sprang)
            const curl = (1 - 0.25 * env) * (1 - 0.55 * feel) * (1 - 0.55 * s.tall) * (1 - sw) * (1 - go * lerp(0.80, 0.50, a.carry)) * (1 + 0.22 * s.deep), side = Math.sign(B[KN - 2]) || 1;
            const pu = ((t + w.off) / w.every) % 1, uc = UG - 0.14 + (1.30 - UG) * pu, pa = calm ? 0 : w.turn * Math.sin(Math.PI * pu) * (1 - 0.6 * go) * (1 - 0.6 * a.free), pk_ = Math.abs(pa / w.turn);
            const reach = 1.0 * feel * Math.sin(TAU * 1.2 * ft + a.h(50) * 6);
            // THE REACH: a bend born where the web ends, running out to the tip at an even two fifths of his arm's length a second, lying nearly flat beside the arm, its radius a good thickness of the arm at first and less than one at the thin end
            if (a.links) glide(a, 'raise', calm ? 0 : Math.max(feel, a.j === s.asks ? s.quest : 0, 0.8 * env) * (1 - sw), a.raise < 0.5 && s.quest + env + feel > 0.1 ? 6.0 : 3.6);
            const slow = a.links && !calm ? go * (1 - sw) * (0.72 + 0.28 * Math.sin(TAU * t / (2.3 * a.roam.T) + a.roam.ph)) : 0;
            const ub = q ? UG - 0.06 + Math.max(0, tq - 0.10) * q.out : 2, fold = q ? q.fold * soft(0, 0.55, tq) * (1 - soft(0.90, 1.06, ub)) : 0, wide = lerp(0.115, 0.050, soft(0.40, 0.90, ub)), ro = a.roam;
            a.ub = ub;
            for (let k = 1; k < nJ; k++) {
                const u = a.u[k], du = a.mu[k] - a.mu[k - 1], l = a.l0[k];
                let c = bendAt(B, u) * curl;
                // every free end is a spiral of one and a half turns or two, the back inside
                c = lerp(c, side * lerp(12, a.coil, soft(0.72, 0.98, u)), Math.max(go * soft(0.70, 0.84, u), 0.5 * soft(0.80, 0.90, u)) * (1 - 0.6 * sw));
                if (!calm) {
                    const g = (u - uc) / w.wide;
                    c += pa / w.wide * -g * Math.exp(-0.5 * g * g) * 0.55;       // a bend and its answer, travelling out
                    c += (0.35 + 1.5 * u * u) * Math.sin(TAU * (t / sy.T - u * sy.n) + sy.ph) * 0.5 * soft(UG, UG + 0.15, u);
                    c += reach * (1 + 3.0 * u) * Math.sin(5.2 * u - TAU * ft * 1.4 + a.h(52) * 6);
                    c += light * (1 - env) * soft(UG, UG + 0.3, u) * ro.wide * Math.sin(TAU * (t / ro.T - u * ro.n) + ro.ph);      // (the arms ahead feel their way, slowly)
                }
                const row = a.links && k >= a.stiff ? k - a.stiff : -1;
                const most = row >= 0 ? a.links.easy[row] : k >= a.stiff ? 0.36 : Math.min(0.80 * a.cap[k], l / lerp(1.06 * a.w[k] + 0.0022, 1.75 * a.w[k] + 0.0038, soft(0.62, 0.78, u)));    // no tighter than its own thickness lets it (a machine's: no more than its hinges give)
                let y = most * Math.tanh(c * du / most), f = 0;
                if (a.links) { if (row >= 0) y = most * Math.tanh((1.15 * c * du + (fold ? 0.40 * fold * q.side * (sig((a.mu[k] - ub) / 0.09) - sig((a.mu[k - 1] - ub) / 0.09)) : 0) + slow * side * 6.5 * soft(0.62, 0.80, u) * du) / most); }
                else if (fold) { const d = fold * (sig((a.mu[k] - ub) / wide) - sig((a.mu[k - 1] - ub) / wide)), m2 = k >= a.stiff ? 0.36 : Math.min(0.90 * a.cap[k], l / (2 * a.w[k] * lerp(1.25, 0.70, soft(0.40, 0.90, u)))), e = m2 * Math.tanh(d / m2); f = e * Math.cos(q.tilt); y += q.side * e * Math.sin(q.tilt); }
                if (light) f += light * (1 - env) * (0.32 * Math.exp(-(((u - 0.45) / 0.07) ** 2)) - 0.23 * Math.exp(-(((u - 0.64) / 0.08) ** 2)) + 0.05 * Math.sin(TAU * (t / ro.T - 0.8 * u) + ro.ph) * soft(0.4, 0.6, u)) * du / 0.08;      // (a hand's breadth ahead of him, just off the ground)
                if (s.quest > 0.01 && a.j === s.asks) { const e = s.quest * (1 - env); f += e * (0.55 * Math.exp(-(((u - 0.52) / 0.08) ** 2)) - 0.42 * Math.exp(-(((u - 0.72) / 0.09) ** 2))) * du / 0.10; y += e * 2.6 * Math.sin(TAU * (t / 1.9 - 0.7 * u)) * soft(0.45, 0.65, u) * du; }
                if (feel) f += feel * (0.42 * Math.exp(-(((u - 0.50) / 0.09) ** 2)) - 0.26 * Math.exp(-(((u - 0.74) / 0.10) ** 2))) * du / 0.10;      // (it comes up from the ground and looks about)
                a.th[k] = clamp(y, -most, most); a.ph[k] = clamp(f, -most, most);
                if (row >= 0) { const m = Math.max(a.links.pitch[row], 0.02); const n = clamp(a.raise * f * 1.2 + slow * 0.62 * m * soft(0.80, 0.90, u), -m, m); a.nod[k] += (n - a.nod[k]) * (calm ? 1 : 1 - Math.exp(-DT / 0.20)); a.ph[k] = a.nod[k]; }      // (what he feels ends in one step when he sets out: flesh takes that softly, a hinge must be told to)
            }
            a.th[1] = a.th[2] = 0;
            // the way it runs where the web ends: toward its hold; reaching, toward the new place
            const kc = a.kc, gh = q ? lerpA(q.from.h, q.to.h, soft(0.05, 0.60, p)) : go > 0.3 ? Math.atan2(a.x[Math.min(kc + 1, nJ)] - a.x[KH - 1], a.z[Math.min(kc + 1, nJ)] - a.z[KH - 1]) : h.h, now = Math.atan2(a.x[KH] - a.x[KH - 1], a.z[KH] - a.z[KH - 1]);
            a.th[KH] = (1 - sw) * clamp(wrap(gh - now), -0.8, 0.8) * 0.8;
            // THE LEG: from the body to where the arm lies on the ground. It grows up to one and a half times; it is what carries him
            let kn = KH;
            while (kn < nJ - 4 && a.u[kn + 1] < h.c + 0.02) kn++;
            if (q && q.p < 0.55 || go < 0.05) kn = KH;
            a.kc = kn;
            let near = 0;
            for (let k = 0; k < kn; k++) near += a.l0[k];
            const D = hyp(a.x[kn] - a.x[0], a.y[kn] - a.y[0], a.z[kn] - a.z[0]);
            a.leg = D / near;
            const L1 = clamp(a.leg, 0.84, 1.45), far = (lerp(clamp(B.k, 0.84, 1), 1, go) + 0.06 * env + 0.12 * feel) * (calm ? 1 : 1 + 0.030 * Math.sin(TAU * t / sy.T + sy.ph)) * lerp(1, 1.14, sw);
            for (let k = 0; k < nJ; k++) { const to = k >= a.stiff ? 1 : k < kn ? L1 : far; a.hi[k] += clamp((k >= a.stiff ? 1 : k < kn ? 1.50 : 1.16) - a.hi[k], -0.30 * DT, 1.0 * DT); a.L[k] += (to - a.L[k]) * (calm ? 1 : 1 - Math.exp(-DT / 0.35)); }
            // ---- which suckers hold: sitting, most of them; going, everything from the hold outward lies and grips, and the near edge is peeled off by the pull of the body
            for (let k = KH; k < M; k++) {
                const u = a.u[k], touch = a.y[k] - a.g[k] - a.low[k] < 0.006 + 0.10 * a.w[k];
                const all = lerp(0.98, 0.60, soft(0.70, 1, u)) * (1 - 0.95 * pk_ * Math.exp(-(((u - uc) / (1.25 * w.wide)) ** 2)));      // (where a bend travels through, they let go for a while)
                const lies = lerp(0.10, 0.99, a.carry) * soft(h.c - 0.075, h.c + 0.030, u);
                let want = lerp(all, lies, go) * (1 - 0.85 * s.tall * (1 - soft(0.44, 0.62, u)));      // (standing tall only the outer half still holds)
                if (feel) want *= 1 - feel * soft(0.40, 0.50, u);
                // let go from the web outward within a third of a second; taken again from the middle outward, the thin end last
                if (q && tq > (q.fore > 0.5 ? 0.42 * (1 - u) : 0.30 * (u - UG)) / (1 - UG) && !(tq > q.lay + Math.max(0, u - 0.40) / 0.45 && ub > u + 0.03)) want = 0;
                if (sw > 0.02 || calm || (a.links && k >= a.stiff)) want = 0;
                const long = q || go > 0.5 ? hyp(a.x[k] - a.x[k - 1], a.y[k] - a.y[k - 1], a.z[k] - a.z[k - 1]) / a.l0[k - 1] : 1;
                if (long > 1.30 && k > kn) want = Math.min(want, 0.3);      // (a hold the pull would tear is peeled off before)
                if (s.quest > 0.01 && a.j === s.asks) want *= 1 - s.quest * (1 - env) * soft(0.40, 0.50, u);      // (what feels about is loose)
                if (a.torn[k] > 0) { a.torn[k] -= DT; want = 0; }
                const to = touch ? want : 0; a.wt[k] = want;
                a.A[k] += clamp(to - a.A[k], -DT / 0.36 * (1 + 4 * soft(1.22, 1.38, long)), DT / 0.34);
                const g = soft(0, 1, a.A[k]), loose = a.sand;
                a.fr[k] = lerp(1, 0.03 + 0.97 * soft(0.0020, 0.0170, a.y[k] - a.g[k] - a.low[k]), loose); a.mg[k] = (1 - g) * (1 - g); a.m[k] = a.mg[k] * a.fr[k];
                a.off[k] += ((1 - soft(0.25, 0.65, want)) * loose * (0.013 + 0.010 * soft(0.55, 0.9, u)) - a.off[k]) * (1 - Math.exp(-DT / 0.14)); if (a.links && k >= a.stiff) { a.off[k] = a.off[a.stiff - 1]; a.wt[k] = a.wt[a.stiff - 1]; }      // (what is not to hold is peeled off the sand by a finger's breadth within a tenth of a second; what is to hold comes down)
            }
            a.m[1] = 0.9; a.m[2] = 0.95;
            for (let k = 1; k < nJ; k++) { a.cth[k] = Math.cos(a.th[k]); a.sth[k] = Math.sin(a.th[k]); a.cph[k] = Math.cos(a.ph[k]); a.sph[k] = Math.sin(a.ph[k]); a.kb[k] = k >= a.stiff ? 0.5 : stiffAt(a.u[k]); }
        }
    }
    // ------------------------------------------------------------------------------------------------ one small step: water, muscles, length, ground, one another
    const box = arms.map(() => new Float64Array(6));
    function press(s, W_, C, quiet, much, second) {
        const fx = Math.sin(W_.th), fz = Math.cos(W_.th), ct = Math.cos(s.tip), st = Math.sin(s.tip);
        for (const a of arms) {
            const { x, y, z, ox, oy, oz, vx, vy, vz } = a;
            // the root goes with the crown (it tips over when he swims: what was round him lies round the line behind the bag)
            const lat = 0.044 * a.sn, fwd = 0.044 * a.cn * ct, up = 0.044 * a.cn * st;
            const rx = C.x + fz * lat + fx * fwd, rz = C.z - fx * lat + fz * fwd, ry = C.y + up;
            a.bx = quiet ? 0 : (rx - x[0]) / H; a.by = quiet ? 0 : (ry - y[0]) / H; a.bz = quiet ? 0 : (rz - z[0]) / H;      // how fast the root goes
            ox[0] = x[0]; oy[0] = y[0]; oz[0] = z[0]; x[0] = rx; y[0] = ry; z[0] = rz;
            a.az0 = W_.th + a.az;
            for (let k = 1; k < Math.min(M, a.stiff + 1); k++) { const p = hyp(x[k] - x[k - 1], y[k] - y[k - 1], z[k] - z[k - 1]) / a.l0[k - 1], n = k < nJ ? hyp(x[k + 1] - x[k], y[k + 1] - y[k], z[k + 1] - z[k]) / a.l0[k] : p, fat = clamp(1 / Math.sqrt(Math.max(Math.min(p, n), 0.3)), 0.95, 1.07); a.low[k] = a.low0[k] * fat * (1 - 0.34 * s.flat * (1 - soft(0.30, 0.62, a.u[k]))) - 0.0008; a.r[k] = a.r0[k] * fat; }
            const uh = a.u[a.kc] + 0.02; let lay = 1;
            for (let k = 1; k < M; k++) {
                ox[k] = x[k]; oy[k] = y[k]; oz[k] = z[k];
                a.g[k] = ground(x[k], z[k]);
                if (k >= a.end) continue;
                { const q = s.hold[a.j].swing, u = a.u[k], late = Math.max(0, u - 0.44), w = q && !quiet && u > 0.30 ? Math.sin(Math.PI * clamp((q.p - 0.03 - 0.10 * late) / (0.52 + 0.34 * late), 0, 1)) : 0; a.up[k] = Math.max(a.off[k], q ? q.lift * w * w * lerp(Math.exp(-(((u - 0.47) / 0.15) ** 2)) + 0.45 * soft(0.47, 0.70, u), 0.55 * Math.exp(-(((u - 0.50) / 0.16) ** 2)) + 0.62 * soft(0.50, 0.80, u), q.fore) : 0); if (a.links && a.raise > 0) a.up[k] = Math.max(a.up[k], a.raise * 0.050 * soft(0.36, 0.56, u)); }
                // what lies between body and hold is carried along: the body's speed at the root, none at the hold
                const f = a.f[k] = quiet ? 0 : (a.swims > 0.02 ? 1 : a.hold ? 1 - soft(0.05, uh, a.u[k]) : lerp(1, 0.55, a.u[k])) * a.m[k];
                x[k] += a.bx * f * H; z[k] += a.bz * f * H; y[k] += (a.by * f - (s.hold[a.j].swing ? 0.13 : 0.06) * (1 - a.swims) * a.m[k]) * H;
                { const h = y[k] - a.g[k] - a.low[k], w = quiet || k < KH || (a.over[k] -= H) > 0 ? 0 : soft(0.30, 0.70, a.wt[k]) * a.sand * (1 - a.swims) * lay; if (k > a.kc) lay = Math.max(0.04, lay * (1 - soft(0.008, 0.026, h))); if (h > 0 && w > 0) y[k] -= Math.min(h, 0.030) * w * (1 - 0.95 * soft(0.05, 0.13, hyp(vx[k], vz[k])) * soft(0.001, 0.006, h)); }      // (what is to hold settles onto the sand, unless an arm lies under it: it was drawn down straight through that one, but not while it still travels: it ends its reach, then it sets down; and like a carpet, from its hold outward: a tip that stood on the sand while the middle still went was folded)
            }
        }
        // (far away on the screen a cheaper step does: fewer passes, room made once; so it does for one who sits still)
        const live = quiet || s.crawl > 0.05 || s.sw > 0 || s.tall > 0.05, glides = s.tipk > 0.97, last = quiet ? ITER - 1 : cheap ? 3 : live ? ITER - 1 : 4;      // (all arms streaming side by side, or lying still: less is enough)
        for (let it = 0; it <= last; it++) {
            for (const a of arms) shape(a, s, W_, C, much);
            if ((it === last - 1 && (second || (live && !cheap && !glides))) || (it === 2 && !cheap && !glides && (quiet || (second && live)))) apart(s, W_, C);
            for (const a of arms) { lengths(a); unfold(a, 1); }
        }
        if (quiet) { for (const a of arms) if (a.links) rowOn(a); return; }
        // FLESH IN WATER: every place follows what muscles, lengths and neighbours ask of it as a weight in syrup does, never faster and never harder pushed than flesh in water can be
        for (const a of arms) {
            const { x, y, z, ox, oy, oz, vx, vy, vz, f } = a, sw = a.swims;
            for (let k = 1; k < a.end; k++) {
                const u = a.u[k], thin = soft(0.55, 0.95, u), wn = lerp(lerp(12, 22, u * u), 16, sw), hold = 1 - a.m[k];
                const rx = a.bx * f[k], ry = a.by * f[k], rz = a.bz * f[k];
                let ax = wn * wn * (x[k] - ox[k] - rx * H) - 2 * wn * (vx[k] - rx), ay = wn * wn * (y[k] - oy[k] - ry * H) - 2 * wn * (vy[k] - ry), az = wn * wn * (z[k] - oz[k] - rz * H) - 2 * wn * (vz[k] - rz);
                const lim = lerp(lerp(2.6, 10.5, thin) * s.brisk, 18, sw) + 1.6 * hold, n = hyp(ax, ay, az);
                const torn = Math.min(1, a.torn[k] / 0.12), lim_ = lim * (1 - 0.75 * torn); if (n > lim_) { const g = lim_ / n; ax *= g; ay *= g; az *= g; }      // (what was torn loose drifts, it does not spring)
                vx[k] += ax * H; vy[k] += ay * H; vz[k] += az * H;
                const top = lerp(lerp(0.21, 0.72, thin) * s.brisk, 1.9, sw) * (1 - 0.72 * torn), v = hyp(vx[k], vy[k], vz[k]);
                if (v > top) { const g = top / v; vx[k] *= g; vy[k] *= g; vz[k] *= g; }
                x[k] = ox[k] + vx[k] * H; y[k] = oy[k] + vy[k] * H; z[k] = oz[k] + vz[k] * H;
                const lo = a.g[k] + a.low[k] * (1 - 0.2 * sw); if (y[k] < lo) { y[k] = lo; if (vy[k] < 0) vy[k] = 0; }
            }
            // its measure is kept softly to the last, from the crown outward: the outer place follows the inner one, as a rope does
            for (let k = 0; k < a.end - 1; k++) {
                const ex = x[k + 1] - x[k], ey = y[k + 1] - y[k], ez = z[k + 1] - z[k], d = Math.max(hyp(ex, ey, ez), 1e-9), l = a.l0[k], hi = k >= a.stiff ? l : 1.04 * a.hi[k] * l, lo = k >= a.stiff ? l : 0.82 * l;
                if (d > hi || d < lo) { const g = ((d > hi ? hi : lo) / d - 1) * (k >= a.stiff ? 1 : d < lo ? 0.95 : 0.42) * (0.06 + 0.94 * a.m[k + 1]); x[k + 1] += ex * g; y[k + 1] += ey * g; z[k + 1] += ez * g; }
            }
            comb(a, false);
        }
        if (second && !cheap) { room = 0.40; apart(s, W_, C); room = 1; }      // (making room has nearly the last word, a soft one)
        for (const a of arms) { measure(a); if (a.links) rowOn(a); }
    }
    // a machine in the place of the outer part: it goes on as its hinges allow, hung on the flange, where the flesh before it leads
    const lead_ = new V3(), back_ = new V3();
    function rowOn(a) {
        const { x, y, z } = a, k = a.stiff;
        lead_.set(x[k] - x[k - 2], y[k] - y[k - 2], z[k] - z[k - 2]).normalize(); back_.set(a.nx[k], a.ny[k], a.nz[k]);
        a.links.step(H, { x, y, z, k0: k, dir: lead_, up: back_, th: a.th, ph: a.ph, swims: a.swims, sx: a.sx, sy: a.sy, sz: a.sz, ground, held: clamp(a.raise, 0, 1), tip: a.go * (1 - a.swims), whirl: Math.abs(sim.wr), beneath: a.swims < 0.98 ? (more_, G, X_, Y_, Z_) => beneath(a, more_, G, X_, Y_, Z_) : null });
        a.links.places(x, y, z, k);
        for (let i = k + 1; i < M; i++) { a.vx[i] = (x[i] - a.ox[i]) / H; a.vy[i] = (y[i] - a.oy[i]) / H; a.vz[i] = (z[i] - a.oz[i]) / H; }
    }
    // what lies under a machine is its ground: the backs of the arms it comes down on (seen from above: where a link crosses an arm and stands higher than the middle of it)
    function beneath(a, more_, G, X_, Y_, Z_) {
        const n = a.links.n, much = 1 - a.swims; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
        for (let i = 0; i <= n; i++) { x0 = Math.min(x0, X_[i]); x1 = Math.max(x1, X_[i]); z0 = Math.min(z0, Z_[i]); z1 = Math.max(z1, Z_[i]); }
        for (const b of arms) {
            const B = box[b.j]; if (b === a || B[0] > x1 || B[1] < x0 || B[4] > z1 || B[5] < z0) continue;
            const { x, y, z } = b, r = b.rb ?? b.r;
            for (let k = KH; k < nJ; k++) {
                const R_ = Math.max(r[k], r[k + 1]), ax = x[k], az = z[k], ux = x[k + 1] - ax, uz = z[k + 1] - az;
                if (Math.max(ax, x[k + 1]) + R_ < x0 || Math.min(ax, x[k + 1]) - R_ > x1 || Math.max(az, z[k + 1]) + R_ < z0 || Math.min(az, z[k + 1]) - R_ > z1) continue;
                for (let i = 0; i < n; i++) {
                    const vx = X_[i + 1] - X_[i], vz = Z_[i + 1] - Z_[i], px = X_[i] - ax, pz = Z_[i] - az; if (Math.abs(px) > 0.12 || Math.abs(pz) > 0.12) continue;
                    const A_ = vx * vx + vz * vz, E_ = ux * ux + uz * uz, F_ = ux * px + uz * pz, C_ = vx * px + vz * pz, B_ = vx * ux + vz * uz, D_ = A_ * E_ - B_ * B_;
                    let p = D_ > 1e-12 ? clamp((B_ * F_ - C_ * E_) / D_, 0, 1) : 0; const w = clamp((B_ * p + F_) / Math.max(E_, 1e-9), 0, 1); p = clamp((B_ * w - C_) / Math.max(A_, 1e-9), 0, 1);
                    const ex = px + vx * p - ux * w, ez = pz + vz * p - uz * w, d2 = ex * ex + ez * ez, R = r[k] + (r[k + 1] - r[k]) * w; if (d2 >= R * R) continue;
                    const mid = y[k] + (y[k + 1] - y[k]) * w; if (Y_[i] + (Y_[i + 1] - Y_[i]) * p < mid) continue;
                    const top = mid + Math.sqrt(R * R - d2); more_[i] = Math.max(more_[i], (top - G[i]) * much); more_[i + 1] = Math.max(more_[i + 1], (top - G[i + 1]) * much);
                }
            }
        }
    }
    // the muscles: each piece turns toward the way the piece before it says
    const stiffAt = (u) => lerp(0.14, 0.60, soft(0.35, 0.90, u));
    function shape(a, s, W_, C, much) {
        const { x, y, z, m, cth, sth, cph, sph } = a, q = s.hold[a.j].swing, sw = a.swims;
        if (sw < 1) {
            // from the crown down to the ground
            const D = hyp(x[KH] - x[0], z[KH] - z[0]), bow = Math.max(0, 0.155 - D) * 0.55, up = q ? q.lift * 0.45 * Math.sin(Math.PI * clamp((q.p - 0.03) / 0.62, 0, 1)) : 0;
            const reachDown = Math.max(lerp(0.30, 0.42, a.steep), lerp(0.30, 0.50, s.tall));
            for (let k = 1; k <= 2; k++) {
                const lo = a.g[k] + a.low[k], to = lerp(lo, Math.max(C.y, lo), 1 - soft(0.10 * a.steep, reachDown, a.u[k])) + (bow + 0.6 * up) * (k === 1 ? 0.7 : 1);
                y[k] += (to - y[k]) * 0.30 * (1 - sw);
            }
            // the first piece leaves the crown its own way
            const out = a.az0 + (1 - sw) * 0.5 * wrap(Math.atan2(x[KH] - x[0], z[KH] - z[0]) - a.az0), l = a.l0[0] * a.L[0] * 0.96;
            x[1] += (x[0] + Math.sin(out) * l - x[1]) * 0.10 * (1 - sw); z[1] += (z[0] + Math.cos(out) * l - z[1]) * 0.10 * (1 - sw);
            const g = a.guide;
            if (g && g.k > 0) { const f = g.k * Math.min(1, m[KH] * 1.5); x[KH] += (g.x - x[KH]) * f; y[KH] += (g.y - y[KH]) * f; z[KH] += (g.z - z[KH]) * f; }
        }
        // gathering for the stream every piece turns to the way the stream runs, from the root outward, and the outer part trails; its place in the bundle it finds when it is nearly there (drawn straight to their places arms were pushed together like a bellows)
        if (sw > 0) {
            const { sx, sy, sz } = a, J = s.jet, sd = Math.sign(a.sn) || 1, mx = 0.75 * sd * (J ? J.bx : 0), my = -0.66, mz = 0.75 * sd * (J ? J.bz : 0);
            for (let k = 1; k < a.end; k++) {
                const g = sw * lerp(0.34, 0.20, a.u[k]); let px = sx[k] - sx[k - 1], py = sy[k] - sy[k - 1], pz = sz[k] - sz[k - 1];
                const ex = x[k] - x[k - 1], ey = y[k] - y[k - 1], ez = z[k] - z[k - 1], l = Math.max(hyp(ex, ey, ez), 1e-9), t = Math.max(hyp(px, py, pz), 1e-9), c = (ex * px + ey * py + ez * pz) / (l * t);
                if (c < 0.35) {
                    // (more than a third of a turn away: it swings round, outward and down, in its own length; straight there it would go through its own beginning and crumple)
                    const wx = ex / l, wy = ey / l, wz = ez / l, h = Math.max(0, -c); let qx = px / t + mx * h * 1.6, qy = py / t + my * h * 1.6, qz = pz / t + mz * h * 1.6; const d = qx * wx + qy * wy + qz * wz; qx -= wx * d; qy -= wy * d; qz -= wz * d;
                    const n = Math.max(hyp(qx, qy, qz), 1e-9), r = Math.max(l, 0.9 * a.l0[k - 1]); px = (wx * 0.68 + qx / n * 0.73) * r; py = (wy * 0.68 + qy / n * 0.73) * r; pz = (wz * 0.68 + qz / n * 0.73) * r;
                }
                x[k] += (x[k - 1] + px - x[k]) * g; y[k] += (y[k - 1] + py - y[k]) * g; z[k] += (z[k - 1] + pz - z[k]) * g;
                const ux = sx[k] - x[k], uy = sy[k] - y[k], uz = sz[k] - z[k], e = hyp(ux, uy, uz), f = sw * lerp(0.30, 0.16, a.u[k]) * Math.min(1, 0.014 / Math.max(e, 1e-9)) * (1 - soft(0.07, 0.16, e));      // (and only from near by)
                if (f > 0) { x[k] += ux * f; y[k] += uy * f; z[k] += uz * f; }
            }
        }
        const kb = much * (1 - 0.85 * sw);
        let px = x[1] - x[0], py = y[1] - y[0], pz = z[1] - z[0], pl = Math.max(hyp(px, py, pz), 1e-9);
        let tx = px / pl, ty = py / pl, tz = pz / pl, nx = -tx * ty, ny = 1 - ty * ty, nz = -tz * ty;
        { const l = Math.max(hyp(nx, ny, nz), 1e-9); nx /= l; ny /= l; nz /= l; }
        if (a.links?.look(lead_)) { const k = a.stiff, l = a.l0[k - 1] * a.L[k - 1], f = lerp(0.10, 0.30, sw) * m[k - 1]; x[k - 1] += (x[k] - lead_.x * l - x[k - 1]) * f; y[k - 1] += (y[k] - lead_.y * l - y[k - 1]) * f; z[k - 1] += (z[k] - lead_.z * l - z[k - 1]) * f; }      // (the flesh goes along with the stick it holds)
        for (let k = 1; k < a.end - 1; k++) {
            const bx = ny * tz - nz * ty, by = nz * tx - nx * tz, bz = nx * ty - ny * tx;
            const cy = cth[k], sy = sth[k], cp = cph[k], sp = sph[k];
            const wx = (tx * cy + bx * sy) * cp + nx * sp, wy = (ty * cy + by * sy) * cp + ny * sp, wz = (tz * cy + bz * sy) * cp + nz * sp;
            const l = a.l0[k] * a.L[k], ex = x[k] + wx * l - x[k + 1], ey = y[k] + wy * l - y[k + 1], ez = z[k] + wz * l - z[k + 1];
            const w1 = m[k + 1], w0 = 0.22 * m[k], f = a.kb[k] * kb;
            x[k + 1] += ex * f * w1; y[k + 1] += ey * f * w1; z[k + 1] += ez * f * w1;
            x[k] -= ex * f * w0; y[k] -= ey * f * w0; z[k] -= ez * f * w0;
            // on to the next piece, the back carried along without a twist; what lies on the ground turns its suckers down again
            px = x[k + 1] - x[k]; py = y[k + 1] - y[k]; pz = z[k + 1] - z[k]; pl = Math.max(hyp(px, py, pz), 1e-9);
            tx = px / pl; ty = py / pl; tz = pz / pl;
            ny += 0.10 * a.A[k];
            const d = nx * tx + ny * ty + nz * tz; nx -= tx * d; ny -= ty * d; nz -= tz * d;
            const nl = Math.max(hyp(nx, ny, nz), 1e-9); nx /= nl; ny /= nl; nz /= nl;
        }
    }
    function lengths(a) {
        const { x, y, z, m } = a;
        for (let k = 0; k < a.end - 1; k++) {
            const ex = x[k + 1] - x[k], ey = y[k + 1] - y[k], ez = z[k + 1] - z[k], d = Math.max(hyp(ex, ey, ez), 1e-9), l = a.l0[k];
            const want = l * a.L[k], lo = l * 0.86, hi = l * a.hi[k];
            // flesh gives a little; past its measure it does not
            const e = k >= a.stiff ? d - want : d < lo ? d - lo + 0.25 * (lo - want) : d > hi ? d - hi + 0.25 * (hi - want) : 0.25 * (d - want);
            const least = d > hi ? 0.05 : 0, w0 = k === 0 ? 0 : Math.max(m[k], least), w1 = Math.max(m[k + 1], least) * 1.25, w = w0 + w1;
            if (w < 1e-7) continue;
            const f = e / (d * w) * 0.9;
            x[k] += ex * f * w0; y[k] += ey * f * w0; z[k] += ez * f * w0;
            x[k + 1] -= ex * f * w1; y[k + 1] -= ey * f * w1; z[k + 1] -= ez * f * w1;
        }
    }
    function unfold(a, much) {
        const { x, y, z, m, cm } = a;
        for (let k = 2; k < a.end - 1; k++) {
            const ax = x[k] - x[k - 1], ay = y[k] - y[k - 1], az = z[k] - z[k - 1], bx = x[k + 1] - x[k], by = y[k + 1] - y[k], bz = z[k + 1] - z[k], c = (ax * bx + ay * by + az * bz) / Math.max(hyp(ax, ay, az) * hyp(bx, by, bz), 1e-12);
            if (c >= cm[k]) continue;
            const e = Math.min(0.7, (cm[k] - c) * 0.8) * much, mx = 0.5 * (x[k - 1] + x[k + 1]) - x[k], my = 0.5 * (y[k - 1] + y[k + 1]) - y[k], mz = 0.5 * (z[k - 1] + z[k + 1]) - z[k], w0 = 0.5 * e * Math.max(m[k], 0.05), w1 = 0.25 * e * m[k - 1], w2 = 0.25 * e * Math.max(m[k + 1], 0.05);
            x[k] += mx * w0; y[k] += my * w0; z[k] += mz * w0; x[k - 1] -= mx * w1; y[k - 1] -= my * w1; z[k - 1] -= mz * w1; x[k + 1] -= mx * w2; y[k + 1] -= my * w2; z[k + 1] -= mz * w2;
        }
    }
    // ---- arms know one another, the web, the bag and the ground: round pieces that push one another aside
    let room = 1, rush = 1;                                                   // (how much one push may do; more of it while he swims and comes down, or his arms are faster than what parts them)
    function push(a, i, bx0, by0, bz0, bx1, by1, bz1, r0, r1, give, b, k) {
        const ax = a.x, ay = a.y, az = a.z, dx = bx1 - bx0, dy = by1 - by0, dz = bz1 - bz0, qx = ax[i] - bx0, qy = ay[i] - by0, qz = az[i] - bz0;
        let s = (qx * dx + qy * dy + qz * dz) / (dx * dx + dy * dy + dz * dz + 1e-12); s = s < 0 ? 0 : s > 1 ? 1 : s;
        const ex = qx - dx * s, ey = qy - dy * s, ez = qz - dz * s, d2 = ex * ex + ey * ey + ez * ez; let R0 = a.r[i] + r0 + (r1 - r0) * s; const far = R0 * 1.25 + 0.040;
        if (d2 >= far * far) return;
        const d = Math.sqrt(d2);
        if (d > 1e-6) {                                                        // (what lies over a machine lies on the hose on its back)
            if (b?.links && k >= b.stiff) { const up = (ex * b.nx[k] + ey * b.ny[k] + ez * b.nz[k]) / d; if (up > 0) R0 += (b.hose[k] + (b.hose[k + 1] - b.hose[k]) * s) * up; }
            if (a.links && i >= a.stiff) { const up = -(ex * a.nx[i] + ey * a.ny[i] + ez * a.nz[i]) / d; if (up > 0) R0 += a.hose[i] * up; }
        }
        let nx = 0, ny = 1, nz = 0;
        if (d > 1e-6) { nx = ex / d; ny = ey / d; nz = ez / d; }
        // (two that come toward one another give way before they meet: a seventh of a second ahead)
        const g = 1 - s, vn = b ? (a.vx[i] - b.vx[k] * g - b.vx[k + 1] * s) * nx + (a.vy[i] - b.vy[k] * g - b.vy[k + 1] * s) * ny + (a.vz[i] - b.vz[k] * g - b.vz[k + 1] * s) * nz : (a.vx[i] - a.bx) * nx + a.vy[i] * ny + (a.vz[i] - a.bz) * nz;
        const R_ = R0 + (vn < 0 ? Math.min(-vn * 0.15, 0.030) : 0), wide = R_ * 1.22 + 0.003;
        if (d >= wide) return;
        if (b && b !== a && ny > 0.25) a.over[i] = 0.12;                      // (an arm lies under it)
        const ra = a.links && i > a.stiff, rb = b?.links ? b.stiff : M;            // (past the flange: a machine, heavier than flesh, and it gives way as a row of hinges)
        const ma = ra ? 0.35 : Math.max(a.m[i], 0.03), m0 = b && k ? (k > rb ? 0.35 : Math.max(b.m[k], 0.03)) * g : 0, m1 = b ? (k + 1 > rb ? 0.35 : Math.max(b.m[k + 1], 0.03)) * s : 0, w = ma + m0 * g + m1 * s;
        const c = Math.min((d < R_ ? (R_ - d) * give : 0) + (wide - d) * 0.09 * give, (0.0004 + 0.0036 * w) * (b && b !== a ? 1.8 : 1) * room * rush) / w;      // (never thrown: a little at every step, and what holds hardly at all)
        if (ra) a.links.push(i - a.stiff, nx * c * ma, ny * c * ma, nz * c * ma);
        else { ax[i] += nx * c * ma; az[i] += nz * c * ma; ay[i] += ny > 0 ? Math.max(ny * c * ma, Math.min(ny * c * a.mg[i], 0.0014 * room * rush)) : ny * c * ma; }      // (the sand stops an arm from sliding aside, not from climbing over what it meets)
        if (b) {
            if (k > rb) b.links.push(k - rb, -nx * c * m0, -ny * c * m0, -nz * c * m0); else { b.x[k] -= nx * c * m0; b.y[k] -= ny * c * m0; b.z[k] -= nz * c * m0; }
            if (k + 1 > rb) b.links.push(k + 1 - rb, -nx * c * m1, -ny * c * m1, -nz * c * m1); else { b.x[k + 1] -= nx * c * m1; b.y[k + 1] -= ny * c * m1; b.z[k + 1] -= nz * c * m1; }
        }
    }
    const BAG = ['head', 'mantle_0', 'mantle_1', 'mantle_2', 'mantle_3'].filter((n) => bones.get(n)).map((n) => ({ p: new V3().setFromMatrixPosition(bind.get(n)), r: { head: 0.050, mantle_0: 0.056, mantle_1: 0.066, mantle_2: 0.066, mantle_3: 0.048 }[n] }));
    const webs = Array.from({ length: 16 }, () => new Float64Array(3)), bagAt = BAG.map(() => new Float64Array(3)), bagIn = BAG.map((b) => b.p.clone()), CUM = [0, 0.34, 0.62, 0.84, 1];
    // how far the bag hangs, without breath and small unrest (below 0 it sinks): asleep it lies down
    const hangs = (s) => s.hang + 13.0 * s.bf - 0.42 * s.deep + 0.20 * s.tall;
    function bagHangs(s) {
        const h = hangs(s);
        for (let m = 2; m < BAG.length; m++) { const a = h * CUM[m - 1], y = BAG[m].p.y - BAG[m - 1].p.y, z = BAG[m].p.z - BAG[m - 1].p.z, c = Math.cos(a), n = Math.sin(a); bagIn[m].set(BAG[m].p.x, bagIn[m - 1].y + y * c - z * n, bagIn[m - 1].z + y * n + z * c); }
    }
    let turn_ = 0;
    function apart(s, W_, C) {
        for (const a of arms) if (a.links) a.links.places(a.x, a.y, a.z, a.stiff);
        turn_ ^= 1;                                                          // (every pair once, now from the one side, now from the other)
        for (let j = 0; j < 8; j++) {
            const a = arms[j], b = box[j], x = a.x, y = a.y, z = a.z, r = a.rb ?? a.r; let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, z0 = 1e9, z1 = -1e9;
            for (let k = 1; k < M; k++) { const e = r[k]; if (x[k] - e < x0) x0 = x[k] - e; if (x[k] + e > x1) x1 = x[k] + e; if (y[k] - e < y0) y0 = y[k] - e; if (y[k] + e > y1) y1 = y[k] + e; if (z[k] - e < z0) z0 = z[k] - e; if (z[k] + e > z1) z1 = z[k] + e; }
            b[0] = x0; b[1] = x1; b[2] = y0; b[3] = y1; b[4] = z0; b[5] = z1;
        }
        for (let p = 0; p < 8; p++) {
            const a = arms[p], ax = a.x, ay = a.y, az = a.z, ar = a.r, A_ = box[p];
            // with itself: only places far from one another along it
            for (let i = KH + 4; i < M; i++) for (let k = i > 8 ? 1 : KH; k < i - 3; k++) {
                const e = ar[i] + ar[k], f = e + 1.35 * a.l0[k], dx = ax[i] - ax[k], dz = az[i] - az[k];
                if (dx * dx + dz * dz < f * f && (a.u[i] - a.u[k + 1]) * L0 > 1.5 * e) push(a, i, ax[k], ay[k], az[k], ax[k + 1], ay[k + 1], az[k + 1], 0.74 * ar[k], 0.74 * ar[k + 1], 0.35, a, k);
            }
            for (let q = 0; q < 8; q++) {
                if (q === p || ((q > p) === (turn_ === 1)) !== (((p + q) & 1) === 0)) continue;
                const B = box[q], g0 = 0.05;
                if (A_[0] > B[1] + g0 || A_[1] < B[0] - g0 || A_[2] > B[3] + g0 || A_[3] < B[2] - g0 || A_[4] > B[5] + g0 || A_[5] < B[4] - g0) continue;
                const b = arms[q], bx = b.x, by = b.y, bz = b.z, br = b.r, bl = b.l0, near = (p - q + 8) % 8 === 1 || (q - p + 8) % 8 === 1;
                for (let i = KH; i < M; i++) {
                    const x = ax[i], y = ay[i], z = az[i], g = 1.3 * ar[i] + 0.044, r_ = 1.25 * ar[i] + 0.040;
                    if (x < B[0] - g || x > B[1] + g || y < B[2] - g || y > B[3] + g || z < B[4] - g || z > B[5] + g) continue;
                    for (let k = near && i === KH ? 2 : 1; k < nJ; k++) {
                        const dx = x - bx[k], dz = z - bz[k], l = r_ + 1.25 * br[k] + 1.5 * bl[k], d2 = dx * dx + dz * dz;
                        if (d2 >= l * l) { const f = l + 0.036; if (d2 > f * f) { const h = l + 0.110, e = l + 0.220; k += k > 8 ? (d2 > e * e ? 6 : d2 > h * h ? 3 : 1) : d2 > h * h ? 1 : 0; } continue; }      // (far away: out there no piece is longer than three and a half centimetres, so the next ones cannot be near; a leg's are up to seven and a half)
                        const dy = y - by[k];
                        if (d2 + dy * dy < l * l) push(a, i, bx[k], by[k], bz[k], bx[k + 1], by[k + 1], bz[k + 1], br[k], br[k + 1], 0.9, b, k);
                    }
                }
            }
        }
        // the web between two neighbours: a soft roof, thin and low toward its rim; head and bag
        const c = Math.cos(W_.head ?? W_.th), n = Math.sin(W_.head ?? W_.th), up = C.y - R.y0 - s.sink - R.raise + 0.4 * s.prop;
        for (let q = 0; q < 8; q++) { const p = arms[RING[q]], o = arms[RING[(q + 1) % 8]]; for (let k = 1; k < 3; k++) { const w = webs[q * 2 + k - 1]; w[0] = 0.48 * (p.x[k] + o.x[k]) + 0.04 * C.x; w[1] = 0.5 * (p.y[k] + o.y[k]) - 0.006; w[2] = 0.48 * (p.z[k] + o.z[k]) + 0.04 * C.z; } }
        bagHangs(s);
        for (let m = 0; m < BAG.length; m++) { const b = bagIn[m], w = bagAt[m]; w[0] = C.x + c * b.x + n * b.z; w[1] = b.y + up; w[2] = C.z - n * b.x + c * b.z; }
        for (let j = 0; j < 8; j++) {
            const a = arms[j];
            if (a.swims > 0.5) continue;
            for (let i = 7; i < M; i++) {
                const x = a.x[i], y = a.y[i], z = a.z[i], e = (x - C.x) ** 2 + (z - C.z) ** 2;
                if (e > 0.1156) { i++; continue; }
                if (e < 0.0529) for (let q = 0; q < 8; q++) for (let k = 1; k < 3; k++) {
                    // from arm to arm in two pieces, sagging between
                    const w = webs[q * 2 + k - 1];
                    if ((x - w[0]) ** 2 + (z - w[2]) ** 2 > 0.0144) continue;
                    const p = arms[RING[q]], o = arms[RING[(q + 1) % 8]], r = k === 1 ? 0.026 : 0.014;
                    if (p !== a || i > 9) push(a, i, p.x[k], p.y[k], p.z[k], w[0], w[1], w[2], r, r, 0.8, null, 0);
                    if (o !== a || i > 9) push(a, i, w[0], w[1], w[2], o.x[k], o.y[k], o.z[k], r, r, 0.8, null, 0);
                }
                for (let m = 0; m < BAG.length; m++) { const w = bagAt[m], r = BAG[m].r, l = 1.25 * (r + a.r[i]) + 0.041; if ((x - w[0]) ** 2 + (y - w[1]) ** 2 + (z - w[2]) ** 2 < l * l) push(a, i, w[0], w[1], w[2], w[0], w[1] + 1e-5, w[2], r, r, 0.8, null, 0); }
            }
        }
        for (let j = 0; j < 8; j++) { const a = arms[j], y = a.y, f = 1 - 0.2 * a.swims; for (let k = 1; k < a.end; k++) { const lo = a.g[k] + a.up[k] + a.low[k] * f; if (y[k] < lo) y[k] = lo; } }
    }
    // ---- which way its back looks. A frame is carried from the root along the arm without a twist; against it every place is turned by an angle of its own (a.psi), which follows what it wants evenly in time and never differs much from its
    // neighbour's: so an arm can roll over, but never in one step, never two neighbours against one another, never wrung
    const tmp = F64(), want_ = F64();
    for (const a of arms) a.psi = F64();
    function frames(a, s, now) {
        const { x, y, z, nx, ny, nz, ro, psi } = a, sw = a.swims, J = s.jet;
        // (at its root an arm leaves the crown its own way, its back up, both tipped over with the crown when he swims; from there they are carried along the arm by true turning, however sharply it bends)
        const lx = J ? J.bx : Math.cos(s.W.th), lz = J ? J.bz : -Math.sin(s.W.th), gx = -lz, gz = lx, ct = Math.cos(s.tip), st = Math.sin(s.tip), wx_ = lx * a.sn, wy_ = a.cn, wz_ = lz * a.sn;
        let cx = -gx * st, cy = ct, cz = -gz * st, ax = cx, ay = cy, az = cz, tx = lx * a.sn + gx * ct * a.cn, ty = st * a.cn, tz = lz * a.sn + gz * ct * a.cn, before = 0;      // c: carried only; a: carried and drawn to where it would look
        for (let k = 0; k < M; k++) {
            const p = Math.max(0, k - 1), q = Math.min(M - 1, k + 1), ex = x[q] - x[p], ey = y[q] - y[p], ez = z[q] - z[p], l = Math.max(hyp(ex, ey, ez), 1e-9), ux = ex / l, uy = ey / l, uz = ez / l;
            const bend = k ? (ay * tz - az * ty) * ux + (az * tx - ax * tz) * uy + (ax * ty - ay * tx) * uz : 0;      // how much it turned to its left
            {   // the turn that takes the way it ran to the way it runs
                const vx = ty * uz - tz * uy, vy = tz * ux - tx * uz, vz = tx * uy - ty * ux, co = tx * ux + ty * uy + tz * uz, h = 1 / Math.max(1 + co, 0.05);
                let d = (vx * cx + vy * cy + vz * cz) * h, X_ = cx * co + vy * cz - vz * cy + vx * d, Y_ = cy * co + vz * cx - vx * cz + vy * d, Z_ = cz * co + vx * cy - vy * cx + vz * d; cx = X_; cy = Y_; cz = Z_;
                d = (vx * ax + vy * ay + vz * az) * h; X_ = ax * co + vy * az - vz * ay + vx * d; Y_ = ay * co + vz * ax - vx * az + vy * d; Z_ = az * co + vx * ay - vy * ax + vz * d; ax = X_; ay = Y_; az = Z_;
            }
            tx = ux; ty = uy; tz = uz;
            let d = cx * tx + cy * ty + cz * tz; cx -= tx * d; cy -= ty * d; cz -= tz * d;
            let n = Math.max(hyp(cx, cy, cz), 1e-9); cx /= n; cy /= n; cz /= n;
            const lie = 0.16 * a.A[k] * (1 - sw), out = 0.22 * sw * soft(0.24, 0.50, a.u[k]); ax += out * wx_; ay += lie + out * wy_; az += out * wz_;
            d = ax * tx + ay * ty + az * tz; ax -= tx * d; ay -= ty * d; az -= tz * d;
            n = Math.max(hyp(ax, ay, az), 1e-9); ax /= n; ay /= n; az /= n;
            nx[k] = cx; ny[k] = cy; nz[k] = cz;
            let f = Math.atan2(ax * (ty * cz - tz * cy) + ay * (tz * cx - tx * cz) + az * (tx * cy - ty * cx), ax * cx + ay * cy + az * cz);
            if (k) f = before + wrap(f - before);
            want_[k] = before = f;
            const u = a.u[k], most = 26 * soft(0.30, 0.48, u) + 30 * soft(0.46, 0.68, u) + 30 * soft(0.70, 0.90, u), dl = 0.5 * ((k ? a.l0[k - 1] : 0) + (k < nJ ? a.l0[k] : 0));
            tmp[k] = clamp(bend / Math.max(dl, 1e-6) * a.w[k] * 2.6, -1, 1) * most * RAD * (1 - 0.35 * s.crawl) * soft(0.05, 0.30, u) * (1 - sw) * (k >= a.stiff - 2 ? 0 : 1);
        }
        for (let r = 0; r < 3; r++) { let pv = tmp[0]; for (let k = 1; k < M - 1; k++) { const c = tmp[k]; tmp[k] = 0.25 * pv + 0.5 * c + 0.25 * tmp[k + 1]; pv = c; } }
        const turns = now ? 0 : TAU * Math.round((psi[4] - want_[4]) / TAU), e = now ? 1 : 1 - Math.exp(-DT / 0.14), top = lerp(5, 9, sw) * DT, f = now ? 1 : 1 - Math.exp(-DT / 0.28);
        for (let k = 0; k < M; k++) {
            const to = (want_[k] + turns - psi[k]) * e;
            psi[k] += now ? to : clamp(to, -top, top);
            if (k) psi[k] = clamp(psi[k], psi[k - 1] - 0.42, psi[k - 1] + 0.42);
            ro[k] += (tmp[k] - ro[k]) * f;
        }
        tx = 0;
        for (let k = 0; k < M; k++) {
            const p = Math.max(0, k - 1), q = Math.min(M - 1, k + 1); let ex = x[q] - x[p], ey = y[q] - y[p], ez = z[q] - z[p]; const l = Math.max(hyp(ex, ey, ez), 1e-9); ex /= l; ey /= l; ez /= l;
            const c = Math.cos(psi[k]), g = Math.sin(psi[k]), px = nx[k], py = ny[k], pz = nz[k];
            nx[k] = c * px + g * (ey * pz - ez * py); ny[k] = c * py + g * (ez * px - ex * pz); nz[k] = c * pz + g * (ex * py - ey * px);
            if (a.links && k > a.stiff) { a.links.back(Math.min(k - a.stiff, a.links.n - 1), back_); nx[k] = back_.x; ny[k] = back_.y; nz[k] = back_.z; }
        }
    }
    // ---- THE THIN END IS COMBED after every small step: what it bends at each joint is smoothed along it and in time, held to what its thickness allows, and it is laid out again in its true length. (Its pieces are a centimetre long and weigh
    // nothing; muscles, water and neighbours pulling at each of them crumpled it into a knot.) What pushes it aside still does, only softly
    const K0 = 10, COMB = 0.0030;
    for (const a of arms) { a.own = new Float64Array([0, 1, 0]); a.way = new Float64Array([0, 0, 1]); a.yw = F64(); a.pt = F64(); a.lim = Float64Array.from({ length: M }, (_, k) => (k < nJ ? Math.min(0.85 * a.cap[k], a.l0[k] / (1.55 * a.w[k] + 0.0032)) : 0)); }
    const y_ = F64(), p_ = F64(), wx_ = F64(), wy_ = F64(), wz_ = F64();
    function comb(a, now) {
        if (a.stiff < nJ) return;
        const { x, y, z, own, way: way_ } = a, g = now ? 1 : 1 - Math.exp(-H / 0.035);
        // the way its first piece runs follows evenly IN THE WORLD: hung on the piece before it, a short one that trembles, the whole thin end was a lever and whipped
        let bx = x[K0 + 1] - x[K0], by = y[K0 + 1] - y[K0], bz = z[K0 + 1] - z[K0], l = Math.max(hyp(bx, by, bz), 1e-9); bx /= l; by /= l; bz /= l;
        const gw = now ? 1 : Math.min(g, 6.0 * H / Math.max(hyp(bx - way_[0], by - way_[1], bz - way_[2]), 1e-6));
        let vx = way_[0] + (bx - way_[0]) * gw, vy = way_[1] + (by - way_[1]) * gw, vz = way_[2] + (bz - way_[2]) * gw; l = Math.max(hyp(vx, vy, vz), 1e-9); vx /= l; vy /= l; vz /= l;
        {   // (and never bends off the piece before it more than its thickness lets it)
            let ux = x[K0] - x[K0 - 1], uy = y[K0] - y[K0 - 1], uz = z[K0] - z[K0 - 1]; l = Math.max(hyp(ux, uy, uz), 1e-9); ux /= l; uy /= l; uz /= l;
            const c = ux * vx + uy * vy + uz * vz, m = 1.25 * a.lim[K0], cm_ = Math.cos(Math.min(m, 1.2));
            if (c < cm_) { let qx = vx - ux * c, qy = vy - uy * c, qz = vz - uz * c; const n = Math.max(hyp(qx, qy, qz), 1e-9), sm = Math.sin(Math.min(m, 1.2)) / n, f = 0.35, wx = ux * cm_ + qx * sm, wy = uy * cm_ + qy * sm, wz = uz * cm_ + qz * sm; vx += (wx - vx) * f; vy += (wy - vy) * f; vz += (wz - vz) * f; l = Math.max(hyp(vx, vy, vz), 1e-9); vx /= l; vy /= l; vz /= l; }
        }
        way_[0] = vx; way_[1] = vy; way_[2] = vz;
        // a frame of its own at its beginning, carried on from the step before (one worked out anew could spin, and the whole end with it)
        if (now) { own[0] = 0; own[1] = 1; own[2] = 0; if (Math.abs(vy) > 0.9) { own[0] = 1; own[1] = 0; } }
        let mx = own[0], my = own[1], mz = own[2];
        const square = (tx, ty, tz) => { const d = mx * tx + my * ty + mz * tz; mx -= tx * d; my -= ty * d; mz -= tz * d; const n = Math.max(hyp(mx, my, mz), 1e-9); mx /= n; my /= n; mz /= n; };
        square(vx, vy, vz); own[0] = mx; own[1] = my; own[2] = mz;
        const ox_ = mx, oy_ = my, oz_ = mz;
        // what it bends, measured along the arm as it lies now
        square(bx, by, bz);
        let tx = bx, ty = by, tz = bz, nx = mx, ny = my, nz = mz;
        y_[K0] = p_[K0] = 0;
        for (let k = K0 + 1; k < nJ; k++) {
            let ex = x[k + 1] - x[k], ey = y[k + 1] - y[k], ez = z[k + 1] - z[k]; const e = Math.max(hyp(ex, ey, ez), 1e-9); ex /= e; ey /= e; ez /= e;
            const lx = ny * tz - nz * ty, ly = nz * tx - nx * tz, lz = nx * ty - ny * tx;
            y_[k] = Math.atan2(ex * lx + ey * ly + ez * lz, Math.max(ex * tx + ey * ty + ez * tz, -0.2)); p_[k] = Math.asin(clamp(ex * nx + ey * ny + ez * nz, -1, 1));
            tx = ex; ty = ey; tz = ez; const d = nx * tx + ny * ty + nz * tz; nx -= tx * d; ny -= ty * d; nz -= tz * d; const n = Math.max(hyp(nx, ny, nz), 1e-9); nx /= n; ny /= n; nz /= n;
        }
        a.yw[K0] = a.pt[K0] = 0;
        for (let k = K0 + 1; k < nJ; k++) {
            const i = Math.max(K0 + 1, k - 1), q = Math.min(nJ - 1, k + 1), m = a.lim[k];
            // (no joint bends faster than some five radians a second: a fold that sprang open threw the tip)
            const dy = (clamp(0.14 * y_[i] + 0.72 * y_[k] + 0.14 * y_[q], -m, m) - a.yw[k]) * g, dp = (clamp(0.14 * p_[i] + 0.72 * p_[k] + 0.14 * p_[q], -m, m) - a.pt[k]) * g, most = now ? 9 : 5.0 * H;
            a.yw[k] += clamp(dy, -most, most); a.pt[k] += clamp(dp, -most, most);
        }
        bx = vx; by = vy; bz = vz; mx = ox_; my = oy_; mz = oz_;
        // laid out from its beginning ..
        tx = bx; ty = by; tz = bz; nx = mx; ny = my; nz = mz;
        wx_[K0] = x[K0]; wy_[K0] = y[K0]; wz_[K0] = z[K0];
        for (let k = K0; k < nJ; k++) {
            const lx = ny * tz - nz * ty, ly = nz * tx - nx * tz, lz = nx * ty - ny * tx, cy = Math.cos(a.yw[k]), sy = Math.sin(a.yw[k]), cp = Math.cos(a.pt[k]), sp = Math.sin(a.pt[k]);
            const ex = (tx * cy + lx * sy) * cp + nx * sp, ey = (ty * cy + ly * sy) * cp + ny * sp, ez = (tz * cy + lz * sy) * cp + nz * sp;
            const e = clamp(hyp(x[k + 1] - x[k], y[k + 1] - y[k], z[k + 1] - z[k]), 0.90 * a.l0[k], 1.16 * a.l0[k]);
            wx_[k + 1] = wx_[k] + ex * e; wy_[k + 1] = wy_[k] + ey * e; wz_[k + 1] = wz_[k] + ez * e;
            tx = ex; ty = ey; tz = ez; const d = nx * tx + ny * ty + nz * tz; nx -= tx * d; ny -= ty * d; nz -= tz * d; const n = Math.max(hyp(nx, ny, nz), 1e-9); nx /= n; ny /= n; nz /= n;
        }
        // .. and what holds the ground stays there: what that asks for is shared evenly by the free pieces between one hold and the next (all of it in one piece pinched the arm there), and beyond the last hold the rest goes along
        let k0 = K0, cx = 0, cy_ = 0, cz = 0;
        for (let k = K0 + 1; k <= M; k++) {
            const g_ = k < M ? Math.max(lerp(0.75, 0.985, soft(0.80, 0.97, a.A[k])) * soft(0.3, 0.9, a.A[k]), a.sand > 0.2 && a.swims < 0.02 ? 0.75 * (1 - a.fr[k]) : 0) : 0;      // (what touches the sand is an anchor before it has taken hold)
            if (k < M && g_ < 0.02) continue;
            if (k === M) { for (let i = k0 + 1; i < M; i++) { wx_[i] += cx; wy_[i] += cy_; wz_[i] += cz; } break; }
            // (a place that holds a little is moved a little: the rest of the way it goes with the hold before it)
            const qx = cx + g_ * (x[k] - wx_[k] - cx), qy = cy_ + g_ * (y[k] - wy_[k] - cy_), qz = cz + g_ * (z[k] - wz_[k] - cz), n = k - k0;
            for (let i = k0 + 1; i <= k; i++) { const f = (i - k0) / n; wx_[i] += cx + (qx - cx) * f; wy_[i] += cy_ + (qy - cy_) * f; wz_[i] += cz + (qz - cz) * f; }
            k0 = k; cx = qx; cy_ = qy; cz = qz;
        }
        for (let k = K0 + 1; k < M; k++) {
            // (a comb sets nothing right at one stroke: a few millimetres each time, or a tip that lets go would leap to where it belongs)
            const dx = wx_[k] - x[k], dy = wy_[k] - y[k], dz = wz_[k] - z[k], d = hyp(dx, dy, dz), f = now ? 1 : Math.min(1, COMB * (1 + a.swims) / Math.max(d, 1e-9));
            x[k] += dx * f; y[k] = Math.max(y[k] + dy * f, a.g[k] + a.low[k] * (1 - 0.2 * a.swims)); z[k] += dz * f;
            if (!now) { const v = 0.5 / H; a.vx[k] = 0.5 * a.vx[k] + (x[k] - a.ox[k]) * v; a.vy[k] = 0.5 * a.vy[k] + (y[k] - a.oy[k]) * v; a.vz[k] = 0.5 * a.vz[k] + (z[k] - a.oz[k]) * v; }
        }
    }
    // THE LAST WORD: no piece of an arm shorter than four fifths of its measure nor longer than two fifths over it, from the inner place outward, as a rope follows a hand (a hold that would tear it is dragged along)
    // Nor a corner sharper than flesh that thick can make: folded flat at one joint the skin is pinched there (opened over a few steps, so that nothing leaps)
    function measure(a) {
        const { x, y, z, own } = a, wet = 1 - 0.2 * a.swims;
        // (a sharp corner is opened at the corner itself: its place goes toward the middle between its neighbours, which turns nothing else; what is left after that is turned outward, slowly)
        for (let r = 0; r < 2; r++) for (let k = 2; k < a.end - 1; k++) {
            const ax = x[k] - x[k - 1], ay = y[k] - y[k - 1], az = z[k] - z[k - 1], bx = x[k + 1] - x[k], by = y[k + 1] - y[k], bz = z[k + 1] - z[k], c = (ax * bx + ay * by + az * bz) / Math.max(hyp(ax, ay, az) * hyp(bx, by, bz), 1e-12), m = Math.cos(a.cap[k]);
            if (c >= m || k >= a.stiff) continue;
            const e = Math.min(0.45, 0.6 * (m - c)) * (1 - 0.6 * a.A[k]), qx = (0.5 * (x[k - 1] + x[k + 1]) - x[k]) * e, qy = (0.5 * (y[k - 1] + y[k + 1]) - y[k]) * e, qz = (0.5 * (z[k - 1] + z[k + 1]) - z[k]) * e, g = Math.min(1, 0.0035 / Math.max(hyp(qx, qy, qz), 1e-9)), v = 0.5 / H;
            x[k] += qx * g; y[k] = Math.max(y[k] + qy * g, a.g[k] + a.low[k] * wet); z[k] += qz * g; a.vx[k] += qx * g * v; a.vy[k] += qy * g * v; a.vz[k] += qz * g * v;
        }
        let px = x[1] - x[0], py = y[1] - y[0], pz = z[1] - z[0], n = Math.max(hyp(px, py, pz), 1e-9); px /= n; py /= n; pz /= n;
        for (let k = 1; k < a.end - 1; k++) {
            let ex = x[k + 1] - x[k], ey = y[k + 1] - y[k], ez = z[k + 1] - z[k], d = hyp(ex, ey, ez), moved = false;
            const l = a.l0[k], lo = k >= a.stiff ? l : (k < 7 ? 0.74 : 0.80) * l, hi = k >= a.stiff ? l : Math.max(1.38, 1.04 * a.hi[k]) * l;      // (a.hi shrinks evenly when a leg becomes an ordinary piece again)
            if (d < 0.4 * l) { ex += px * 0.4 * l; ey += py * 0.4 * l; ez += pz * 0.4 * l; d = Math.max(hyp(ex, ey, ez), 1e-9); moved = true; }      // (two places that fell together have no way of their own: the piece before says it)
            ex /= d; ey /= d; ez /= d;
            const c = ex * px + ey * py + ez * pz;
            if (c < Math.cos(a.cap[k])) {
                const th = Math.acos(clamp(c, -1, 1)), to = th - Math.min(th - a.cap[k], 0.07 + 0.10 * soft(1.0, 1.9, th));
                let qx = ex - px * c, qy = ey - py * c, qz = ez - pz * c; n = hyp(qx, qy, qz);
                if (n < 0.05) { const e = own[0] * px + own[1] * py + own[2] * pz; qx = own[0] - px * e; qy = own[1] - py * e; qz = own[2] - pz * e; n = Math.max(hyp(qx, qy, qz), 1e-9); }      // (folded quite flat: it opens over its back)
                const co = Math.cos(to), si = Math.sin(to) / n; ex = px * co + qx * si; ey = py * co + qy * si; ez = pz * co + qz * si; moved = true;
            }
            const to = d < lo ? lo : d > hi ? hi : d;
            // (pressed together against a hold the free place before it gives way, not the hold: pushed on, holds went one after another like a zip and the thin end was folded)
            if (!moved && d < lo && k > KH && a.sand > 0.3 && a.A[k + 1] > 0.4 && a.A[k] < 0.4) { const e = Math.min(lo - d, 0.0045), v = 0.5 / H; x[k] -= ex * e; z[k] -= ez * e; a.vx[k] -= ex * e * v; a.vz[k] -= ez * e * v; ex = x[k + 1] - x[k]; ey = y[k + 1] - y[k]; ez = z[k + 1] - z[k]; n = Math.max(hyp(ex, ey, ez), 1e-9); px = ex / n; py = ey / n; pz = ez / n; continue; }
            if (moved || to !== d) {
                const qx = x[k] + ex * to, qy = Math.max(y[k] + ey * to, a.g[k + 1] + a.low[k + 1] * wet), qz = z[k] + ez * to, v = 0.5 / H, jx = qx - x[k + 1], jy = qy - y[k + 1], jz = qz - z[k + 1];
                if (jx * jx + jz * jz > 2.5e-7 && a.sand > 0.3 && k + 1 >= KH) { a.torn[k + 1] = 0.36; a.A[k + 1] = Math.max(0, a.A[k + 1] - 0.10); }      // (dragged, it lets go and comes off the sand for a moment; it does not scrape along)
                a.vx[k + 1] += jx * v; a.vy[k + 1] += jy * v; a.vz[k + 1] += jz * v; x[k + 1] = qx; y[k + 1] = qy; z[k + 1] = qz;
                ex = qx - x[k]; ey = qy - y[k]; ez = qz - z[k]; n = Math.max(hyp(ex, ey, ez), 1e-9); ex /= n; ey /= n; ez /= n;
            }
            px = ex; py = ey; pz = ez;
        }
    }
    // how far the arms under it hold the bag up: it lies ON them, soft, not in them
    function heldUp(s, W1, look, t) {
        const C = crownAt(s, W1, t), c = Math.cos(look), n = Math.sin(look), by = C.y - R.y0 - s.sink - R.raise;
        let up = 0;
        bagHangs(s);
        for (let m = 2; m < BAG.length; m++) {
            const b = bagIn[m], px = C.x + c * b.x + n * b.z, pz = C.z - n * b.x + c * b.z, py = b.y - 0.006 + by;
            for (const a of arms) if (a.swims < 0.3) for (let k = 1; k < 11; k++) { const e = hyp(a.x[k] - px, a.z[k] - pz) / (0.084 + 0.6 * a.r[k]); if (e < 1) up = Math.max(up, a.y[k] + 0.9 * a.r[k] + 0.072 * Math.sqrt(1 - e * e) - py - 0.006); }
        }
        return up;
    }
    // ------------------------------------------------------------------------------------------------ one step of his life
    function step() {
        const s = sim, t = (s.n + 1) * DT, w0 = s.W, wh = way(t);
        cheap = (more.level?.() ?? 0) > 0;
        for (const k of SOFT) s.was[k] = s[k];
        for (const a of arms) keepLast(a);
        const wr = wrap(wh.th - w0.th) / DT;
        // TURNING, his head goes first; the crown with all its arms follows a second later, never more than some forty degrees behind (in life the head can turn right round while the arms stay lying)
        s.tw = clamp((s.tw - wr * DT) * (1 - Math.min(1, DT / 1.15)), -0.72, 0.72);
        const w1 = { ...wh, th: wh.th + s.tw };                               // (from here on: how the crown stands)
        const vx = (w1.x - w0.x) / DT, vz = (w1.z - w0.z) / DT, sp1 = hyp(vx, vz);
        // (his surges rest for moments: he is under way until he has stood for one)
        const now = (sp1 > 0.003 || Math.abs(wr) > 0.02) && w1.sw < 0.02;
        if (now) s.went = t;
        const moving = now || (t - (s.went ?? -9) < 0.8 && w1.sw < 0.02);
        s.wrs = (s.wrs ?? 0) + (wr - (s.wrs ?? 0)) * (1 - Math.exp(-DT / 0.6));
        s.speed += (Math.max(sp1, 0.30 * Math.abs(wr)) - s.speed) * (1 - Math.exp(-DT / 1.2));      // his even speed, without the surges
        s.brisk = clamp(s.speed / 0.060, 1, 2.6);                              // (hurried on, everything may go faster in the same measure)
        glide(s, 'crawl', Number(moving), moving ? 3.2 : 1.8); s.crawl = clamp(s.crawl, 0, 1);
        const sit = poseAt(t).name;
        s.pose = s.crawl > (moving ? 0.30 : 0.45) ? 'crawl' : sit;
        const P_ = R.poses[s.pose];
        glide(s, 'y', P_.y, 1.9); glide(s, 'sink', P_.sink, 1.7); glide(s, 'hang', P_.pitch, 1.6); glide(s, 'side', P_.side, 1.6);
        s.flat = flatAt(t) * (1 - w1.sw);
        // the soft bag behind him trails every change of his way
        const fx = Math.sin(wh.th), fz = Math.cos(wh.th), ax = (vx - s.v.x) / DT, az = (vz - s.v.z) / DT;
        const fwd = clamp(ax * fx + az * fz, -3, 3), wn = TAU * 1.05;
        s.vy += (-wn * wn * s.yaw - 2 * 0.42 * wn * s.vy - 5.0 * (wr - s.wr) - 0.55 * wr * wn) * DT; s.yaw += s.vy * DT;
        s.vp += (-wn * wn * s.pitch - 2 * 0.42 * wn * s.vp + 6.0 * fwd) * DT; s.pitch += s.vp * DT;
        // the bag is a heavy soft sack behind him: whatever the crown does it does a beat later (a slow pendulum, hardly damped)
        { const lvx = (s.leanx - s.lx) / DT, lvz = (s.leanz - s.lz) / DT, jx = ax + (lvx - s.wlx) / DT, jz = az + (lvz - s.wlz) / DT, w = TAU * 0.42; s.lx = s.leanx; s.lz = s.leanz; s.wlx = lvx; s.wlz = lvz;
            const f_ = clamp(jx * fx + jz * fz, -0.6, 0.6), l_ = clamp(jx * fz - jz * fx, -0.6, 0.6);
            s.wbf += (-w * w * s.bf - 2 * 0.28 * w * s.wbf - f_) * DT; s.bf += s.wbf * DT; s.wbl += (-w * w * s.bl - 2 * 0.28 * w * s.wbl - l_) * DT; s.bl += s.wbl * DT; }
        s.fx += (vx - s.fx) * (1 - Math.exp(-DT / 1.0)); s.fz += (vz - s.fz) * (1 - Math.exp(-DT / 1.0));      // (where he is going, without the surges)
        { const q = asking(t); glide(s, 'quest', q.k * s.crawl, 4.0); if (q.k > 0.02) s.asks = q.arm; }
        s.wr = wr; s.v = { x: vx, z: vz };
        s.rip += ripRate(s) * DT;
        s.breath += orders.breath * (1 + 0.20 * s.crawl + 1.2 * w1.sw) * DT;
        s.sw = w1.sw;
        if (moving && !s.moved) s.set = t;
        if (!moving && s.moved) s.sat = t;
        s.moved = moving;
        // the arms begin to go one after another, not all in one moment; those that point where he goes do not carry, they feel their way
        for (const a of arms) {
            const sf = hyp(s.fx, s.fz), ahead = sf > 0.008 ? (s.fx * Math.sin(w1.th + a.az) + s.fz * Math.cos(w1.th + a.az)) / sf : 0; a.ahead = ahead;
            a.fore = soft(0.45, 0.85, ahead);      // (TWO STATES AND NO THIRD: an arm holds, or it is loose and off the ground. With a tenth of a hold those ahead would skate before him, suckers down)
            const to = moving && t - s.set > 2.2 * a.h(41) ? 1 : 0, wg = to ? 2.6 : 1.5; a.vgo += (wg * wg * (to - a.go) - 2 * wg * a.vgo) * DT; a.go = clamp(a.go + a.vgo * DT, 0, 1);
        }
        // ---- WHICH ARM CHANGES ITS PLACE: one or two at a time; the one that is pulled out farthest, or stands farthest from its own side
        const busy = s.hold.filter((h) => h.swing && h.swing.p < 0.80).length;
        const angle = s.hold.map((h, j) => Math.atan2((h.swing ? h.swing.to.x : arms[j].x[KH]) - w1.x, (h.swing ? h.swing.to.z : arms[j].z[KH]) - w1.z) - w1.th);
        const crowd = arms.map((a) => { const i = RING.indexOf(a.j), r = wrap(angle[RING[(i + 1) % 8]] - angle[a.j]), l = wrap(angle[a.j] - angle[RING[(i + 7) % 8]]); return Math.max(0, 1 - Math.min(r, l) / (27 * RAD)); });
        const T = moving ? clamp(2.05 / Math.sqrt(s.brisk), 1.15, 2.1) : 2.4;
        const far = Math.min(0.070, s.speed * 1.6), sf_ = hyp(s.fx, s.fz), lead = sf_ > 0.006 ? { x: s.fx / sf_ * far, z: s.fz / sf_ * far } : { x: 0, z: 0 };
        let worst = -1, most = 0;
        for (const a of arms) {
            const h = s.hold[a.j], d = restHold(a.j, w1, s.pose, { x: 0, z: 0 });
            a.guide = null; a.hold = a.A[a.kc] > 0.35;
            if (h.swing) {
                const q = h.swing;
                q.p += DT / q.T;
                const p = q.p, tq = p * q.T;
                if (p < 0.62) { const wl = { x: w1.x, z: w1.z, th: w1.th + clamp(s.wrs * 1.0, -0.50, 0.50) }, g = restHold(a.j, wl, s.pose, { x: lead.x * (1 + 0.8 * q.fore), z: lead.z * (1 + 0.8 * q.fore) }); q.to = between(a.j, { x: g.x + q.jx, z: g.z + q.jz, h: g.h + q.jh }, w1, angle); }
                // (the way from the crown to the new place is the way the whole arm will run; what lies behind that is the slack: on which side, and how far round)
                if (p < 0.30) { const way_ = Math.atan2(q.to.x - w1.x, q.to.z - w1.z), i = 12, at = Math.atan2(a.x[i] - a.x[KH], a.z[i] - a.z[KH]), round = wrap(at - way_); q.to.h = lerpA(q.to.h, way_, 0.6); if (!q.side_) { q.side_ = true; q.side = Math.sign(round) || 1; } q.fold = clamp(Math.abs(round) + 0.25, 0.9, 2.5); }
                // the web's end goes over from where it was beside him to where it will be: soft at both ends; everything beyond it follows as it can
                const e = smooth(p / 0.66), arc = Math.sin(Math.PI * clamp(p / 0.66, 0, 1)), gx = q.from.dx + (q.to.x - w1.x - q.from.dx) * e, gz = q.from.dz + (q.to.z - w1.z - q.from.dz) * e, in_ = 1 - 0.13 * arc;
                const x = w1.x + gx * in_, z = w1.z + gz * in_;
                a.guide = { x, z, y: ground(x, z) + a.low[KH] + 0.55 * q.lift * arc, k: 0.22 * soft(0.0, 0.18, p) * (1 - soft(0.62, 0.80, p)) };
                if (tq > q.lay && !q.down) { q.down = true; h.c = 0.40; }
                if (a.ub > 1.10 && tq > q.lay + 1.35) { h.swing = null; h.since = t; h.pose = moving ? '' : s.pose; h.h = q.to.h; h.x = a.x[KH]; h.z = a.z[KH]; }
                if (!q.down) continue;
            }
            // the pull of the body peels the near edge of what lies on the ground; where he comes nearer more of it lies down
            if (moving) h.c = clamp(h.c + (a.leg > 1.10 ? Math.min(0.60 * s.brisk, 2.6 * (a.leg - 1.10)) : a.leg < 0.96 ? Math.max(-0.25, 1.2 * (a.leg - 0.96)) : 0) * DT, 0.36, 1.12);
            else if (a.go < 0.4) h.c += (0.42 - h.c) * DT;
            if (a.links) h.c = Math.min(h.c, a.u[a.stiff - 1] - 0.035);          // (its suckers end where the machine begins: it holds there and steps the sooner)
            if (h.swing) continue;
            const ex = d.x - a.x[KH], ez = d.z - a.z[KH], dh = Math.abs(wrap(d.h - h.h)), e = moving || h.pose !== s.pose ? hyp(ex, ez) + 0.03 * dh : 0;
            const off = Math.abs(wrap(Math.atan2(a.x[KH] - w1.x, a.z[KH] - w1.z) - Math.atan2(d.x - w1.x, d.z - w1.z))), D = hyp(a.x[KH] - w1.x, a.z[KH] - w1.z);
            const kh = Math.min(a.kc + 2, nJ), offh = a.carry > 0.4 ? Math.abs(wrap(Math.atan2(a.x[kh] - w1.x, a.z[kh] - w1.z) - w1.th - a.az)) : 0;      // (how far its hold has swung away from its own side of him)
            let turned = 0; for (let k = 1; k < 8; k++) { const ax_ = a.x[k] - a.x[k - 1], ay_ = a.y[k] - a.y[k - 1], az_ = a.z[k] - a.z[k - 1], bx_ = a.x[k + 1] - a.x[k], by_ = a.y[k + 1] - a.y[k], bz_ = a.z[k + 1] - a.z[k]; turned += Math.acos(clamp((ax_ * bx_ + ay_ * by_ + az_ * bz_) / Math.max(hyp(ax_, ay_, az_) * hyp(bx_, by_, bz_), 1e-9), -1, 1)); }
            a.turned = turned;      // (how far its thick part is turned altogether: folded back on itself it takes a new place)
            const i = RING.indexOf(a.j), free = [RING[(i + 1) % 8], RING[(i + 7) % 8]].every((j) => !s.hold[j].swing || s.hold[j].swing.p > 0.66);
            const bad = moving ? Math.max((h.c - 0.42) / 0.30, (a.leg - 1.12) / 0.26, off / (30 * RAD), offh / (56 * RAD), a.turned / (105 * RAD), (0.185 - D) / 0.045, h.since < t - 0.5 ? (0.95 - a.leg) / 0.14 : 0, (t - h.since) * s.speed / 0.34) * (0.92 + 0.16 * a.h(20 + (s.n >> 6))) : h.pose !== s.pose && t - (s.sat ?? 0) > 0.5 + 0.5 * ((RING.indexOf(a.j) * 3) % 8) + 0.7 * a.h(30) ? 0.7 + e : 0;      // (sat down he takes his arms in one after another)
            const b = Math.max(bad, crowd[a.j] > 0 && e > 0.03 ? 0.7 + crowd[a.j] + 2 * e : 0);
            if (b > 0.62 && (free || b > 1.5) && b > most) { most = b; worst = a.j; }
        }
        const many = moving ? 2 + Number(s.brisk > 1.4 || most > 0.95) + Number(s.brisk > 1.7 && most > 0.9) + Number(Math.abs(s.wrs) > 0.25 && most > 0.9) : 2;
        if (worst >= 0 && busy < many && w1.sw < 0.02 && t - s.last > (moving ? 0.42 / s.brisk : 0.55)) { swing(s, worst, T); s.last = t; }
        glide(s, 'busy', busy, 3.0);
        let push = 0; for (const a of arms) push += a.hold && !s.hold[a.j].swing ? 1 - (a.fore ?? 0) : 0;
        glide(s, 'rise', s.crawl * clamp(0.0085 * (push - 3.6), -0.018, 0.018), 2.4);
        glide(s, 'tall', tallAt(t), 6.0);
        glide(s, 'deep', !moving && (s.pose === 'rest' || s.pose === 'rest2') && t - (s.sat ?? -9) > 3.5 && tallAt(t) < 0.02 && w1.sw < 0.02 && s.quest < 0.1 ? 1 : 0, moving || tallAt(t) > 0.02 ? 2.2 : 0.55);
        glide(s, 'roll', clamp(-0.34 * wr, -0.15, 0.15), 1.9);      // (he leans into a turn)
        // the body leans softly toward where most of him holds
        let cx = 0, cz = 0, n = 0;
        for (const a of arms) { const f = a.A[KH]; cx += (a.x[KH] - w1.x) * f; cz += (a.z[KH] - w1.z) * f; n += f; }
        glide(s, 'leanx', n > 0.5 ? clamp(0.22 * cx / n, -0.02, 0.02) : 0, 1.6); glide(s, 'leanz', n > 0.5 ? clamp(0.22 * cz / n, -0.02, 0.02) : 0, 1.6);
        // ---- swimming: off the ground one after the other, streaming together, down again arm after arm
        const J = jetState(t, w1);
        s.jet = J; J.bx = Math.cos(w1.th); J.bz = -Math.sin(w1.th);
        for (const a of arms) {
            const was = a.swims;
            a.swims = soft(0, 1, clamp(J.k * 1.45 - 0.45 * (0.72 * Math.abs(wrap(a.az)) / Math.PI + (a.sn > 0 ? 0.16 : 0) + 0.12 * a.h(61)), 0, 1));      // (those in front fall in first, the hindmost have the longest way; one side a little before the other, neighbours nearly together: a web joins them)
            if (a.swims > 0) { s.hold[a.j].swing = null; a.guide = null; a.hold = false; }
            if (was > 0 && a.swims < was) Object.assign(s.hold[a.j], restHold(a.j, w1, sit, { x: 0, z: 0 }));
            if (was > 0 && a.swims === 0) { swing(s, a.j, 2.1 + 0.3 * a.h(62)); s.hold[a.j].swing.p = 0.10; }
        }
        s.tipk = 0; for (const a of arms) s.tipk += a.swims / 8;
        s.tip = s.tipk * 66 * RAD;
        // the bends of the pose he goes over to come slowly, arm after arm
        for (const a of arms) {
            const m = s.mix[a.j];
            if (m.to !== s.pose) { const b = bendsOf(s, a.j); m.b = b.slice(); m.bk = b.k; m.to = s.pose; m.k = 0; m.wait = (moving ? 1.2 : 2.0) * a.h(40); }
            if (m.k < 1) { if (m.wait > 0) m.wait -= DT; else m.k = Math.min(1, m.k + DT / (moving ? 2.4 : 3.0)); }
        }
        // (one web joins them all: near the crown neighbours stand alike, whatever each of them does farther out)
        for (let j = 0; j < 8; j++) { let e = 0; for (let q = -2; q < 3; q++) { const b = arms[(j + q + 8) % 8]; e += [0.12, 0.22, 0.32, 0.22, 0.12][q + 2] * b.go * lerp(0.35, 1, b.carry); } arms[j].steep = e; }
        for (const a of arms) { const l = Math.max(a.swims, a.lax - DT / 1.6); if (l !== a.lax) { a.lax = l; for (let k = 1; k < nJ; k++) { a.cm[k] = lerp(a.cmW[k], a.cmT[k], l); a.cap[k] = lerp(a.capW[k], a.capT[k], l); } } }
        muscles(s, w1, t, false);
        // two small steps, the crown between where it was and where it is now
        for (let q = 1; q <= SUB; q++) {
            const tq = t - DT * (1 - q / SUB), wa = q === SUB ? wh : way(tq), wq = { ...wa, th: wa.th + lerp(s.was.tw, s.tw, q / SUB), head: wa.th }, C = crownAt(s, wq, tq);
            for (const a of arms) if (a.swims > 0) stream(a, wq, tq, C, J);
            press(s, wq, C, false, 1, q === SUB);
        }
        for (const a of arms) frames(a, s, false);
        glide(s, 'prop', clamp(heldUp(s, w1, wh.th, t), 0, 0.060) * (1 - w1.sw), 2.8);
        if (s.tipk > 0.02) s.landed = t;
        rush = 1 + 1.8 * (1 - soft(0.4, 1.8, t - (s.landed ?? -9)));
        s.W = wh; s.n++; s.t = t;
    }
    function swing(s, j, T) {
        const a = arms[j], r = (i) => hash01(j * 53 + i + s.n * 7, seed), x = a.x[KH], z = a.z[KH], h = Math.atan2(a.x[KH + 1] - x, a.z[KH + 1] - z);
        const t_ = T * (0.92 + 0.20 * r(1));
        s.hold[j].swing = { p: 0, T: t_, from: { x, z, h, dx: x - s.W.x, dz: z - s.W.z }, to: { x, z, h }, jx: 0.022 * (r(2) - 0.5) * s.crawl, jz: 0.022 * (r(3) - 0.5) * s.crawl, jh: 0.28 * (r(4) - 0.5) * s.crawl, lift: 0.040 + 0.030 * r(5), fold: 0, side: 1, tilt: 1.10 + 0.25 * r(7), out: 0.40 * Math.sqrt(s.brisk), lay: 0.52 * t_, fore: arms[j].fore ?? 0 };
    }
    // ------------------------------------------------------------------------------------------------ streaming through the water, arms together behind him: where each place would like to be
    const ROUND = 8 * 2 / TAU * 0.90;                                         // eight arms side by side lie on a ring this many half widths wide
    function stream(a, W_, t, C, J) {
        // the crown looks along +z of him (the arms trail that way while the bag goes first); the arms lie together round one line, as far out as eight of them need, and open as he glides
        const fx = Math.sin(W_.th), fz = Math.cos(W_.th), lx = fz, lz = -fx, c = a.cn, n = a.sn, open = J.open, slow = 1 - Math.min(1, W_.v / 0.5);
        let along = 0, was = 0;
        for (let k = 0; k < M; k++) {
            const u = a.u[k], r = ROUND * Math.max(a.r[k] / 0.93, halfWidth(Math.max(u, 0.30)) * 0.93) * soft(-0.03, 0.15, u) * (1 + open * (0.16 + 1.0 * u)) + a.wider * soft(0.34, 0.52, u) * (1 - soft(0.72, 0.95, u));
            const dl = (u - (k ? a.u[k - 1] : 0)) * L0 * 1.14, dr = r - was; along += Math.sqrt(Math.max(dl * dl - dr * dr, 0.06 * dl * dl)); was = r;
            const uu = u * Math.sqrt(u), side = 0.055 * uu * Math.sin(TAU * (t * 0.62 - 0.95 * u)), rise = 0.036 * uu * Math.sin(TAU * (t * 0.52 - 0.85 * u) + 1) - 0.17 * slow * u * u;
            const own = r + (0.008 + 0.024 * open) * soft(0.4, 1, u) * Math.sin(TAU * (t * 0.85 - 1.3 * u) + a.h(60) * TAU);
            a.sx[k] = C.x + fx * along + lx * (n * own + side); a.sz[k] = C.z + fz * along + lz * (n * own + side);
            a.sy[k] = Math.max(C.y + c * own + rise, ground(a.sx[k], a.sz[k]) + a.low[k]);
        }
    }
    // ------------------------------------------------------------------------------------------------ the arm as a line between two steps: places x y z, how far along, where its back looks
    const row = () => new Float64Array(N + 1);
    let X, Y, Z, TH, U, RO, AX, AY, AZ_;
    for (const a of arms) { a.line = [row(), row(), row(), row(), row(), row(), row(), row(), row()]; for (let i = 0; i <= N; i++) { const k = Math.min(M - 2, Math.floor(i / 3)); a.line[4][i] = lerp(a.u[k], a.u[k + 1], i / 3 - k); } }      // (how far along: the same for good, at every place, also those between the joints that are not drawn)
    const take = (a) => { [X, Y, Z, TH, U, RO, AX, AY, AZ_] = a.line; };
    function line(a, f) {
        take(a);
        const at = (l, c, k) => { const i = clamp(k, 0, M - 1); return l[i] + (c[i] - l[i]) * f; };
        const by = a.machine ? 1 : 3;                                        // (his own arm is drawn at its joints; a machine's row wants the line between them too)
        for (let i = 0; i <= N; i += by) {
            const k = Math.min(M - 2, Math.floor(i / 3)), g = i / 3 - k, g2 = g * g, g3 = g2 * g, c0 = -0.5 * g3 + g2 - 0.5 * g, c1 = 1.5 * g3 - 2.5 * g2 + 1, c2 = -1.5 * g3 + 2 * g2 + 0.5 * g, c3 = 0.5 * g3 - 0.5 * g2;
            X[i] = c0 * at(a.lx, a.x, k - 1) + c1 * at(a.lx, a.x, k) + c2 * at(a.lx, a.x, k + 1) + c3 * at(a.lx, a.x, k + 2);
            Y[i] = c0 * at(a.ly, a.y, k - 1) + c1 * at(a.ly, a.y, k) + c2 * at(a.ly, a.y, k + 1) + c3 * at(a.ly, a.y, k + 2);
            Z[i] = c0 * at(a.lz, a.z, k - 1) + c1 * at(a.lz, a.z, k) + c2 * at(a.lz, a.z, k + 1) + c3 * at(a.lz, a.z, k + 2);
            AX[i] = lerp(at(a.ln0, a.nx, k), at(a.ln0, a.nx, k + 1), g); AY[i] = lerp(at(a.ln1, a.ny, k), at(a.ln1, a.ny, k + 1), g); AZ_[i] = lerp(at(a.ln2, a.nz, k), at(a.ln2, a.nz, k + 1), g); RO[i] = lerp(at(a.lro, a.ro, k), at(a.lro, a.ro, k + 1), g);
        }
        for (let i = 0; i <= N; i += by) {
            const p = Math.max(0, i - by), n = Math.min(N, i + by);
            let tx = X[n] - X[p], ty = Y[n] - Y[p], tz = Z[n] - Z[p]; const l = Math.max(hyp(tx, ty, tz), 1e-9); tx /= l; ty /= l; tz /= l;
            if (by === 1) TH[i] = Math.atan2(tx, tz);
            const nx = AX[i], ny = AY[i], nz = AZ_[i], c = Math.cos(RO[i]), s = Math.sin(RO[i]);
            AX[i] = c * nx + s * (ny * tz - nz * ty); AY[i] = c * ny + s * (nz * tx - nx * tz); AZ_[i] = c * nz + s * (nx * ty - ny * tx);
        }
    }
    // ------------------------------------------------------------------------------------------------ lines into joints
    const pk = Array.from({ length: nJ + 1 }, () => new V3()), ak = Array.from({ length: nJ + 1 }, () => new V3());
    const ex = new V3(), ey = new V3(), ez = new V3(), mw = new M4(), mp = new M4(), ps = new V3();
    const worldOf = new Map();
    function put(b, m) {                                                      // a joint's place in P's frame, whatever its parent does
        let w = worldOf.get(b.name);
        if (!w) worldOf.set(b.name, (w = new M4()));
        w.copy(m);
        const pa = worldOf.get(b.parent?.name) ?? null;
        b.matrixAutoUpdate = false;
        if (pa) b.matrix.multiplyMatrices(mp.copy(pa).invert(), m); else b.matrix.copy(m);
        b.matrix.decompose(b.position, b.quaternion, b.scale);
        b.matrixWorldNeedsUpdate = true;
    }
    // A MACHINE'S ARM in the place of the outer part (create({ cyborg: ... }): the mount says on which joint it begins and where its joints stand along it): it runs the way his own arm would, link after link in its own lengths
    function links(a, k0, at) {
        const n = at.length;
        let i = 0;
        while (i < N - 1 && U[i + 1] < R.u[k0]) i++;
        const q = ps, p = pk[k0];
        let along = 0, seen = 0, px = p.x, py = p.y, pz = p.z;
        for (let m = 1; m <= n; m++) {
            const l = m < n ? at[m] - at[m - 1] : at[n - 1] - at[n - 2];
            along += l;
            // the place that far along the line; past its end straight on
            for (;;) {
                const e = Math.min(i + 1, N), dx = X[e] - px, dy = Y[e] - py, dz = Z[e] - pz, d = Math.hypot(dx, dy, dz);
                if (i >= N) { q.set(X[N] - X[N - 1], Y[N] - Y[N - 1], Z[N] - Z[N - 1]).normalize().multiplyScalar(along - seen); q.x += X[N]; q.y += Y[N]; q.z += Z[N]; break; }
                if (seen + d >= along) { const f = (along - seen) / Math.max(d, 1e-9); q.set(px + dx * f, py + dy * f, pz + dz * f); break; }
                seen += d; px = X[e]; py = Y[e]; pz = Z[e]; i++;
            }
            const c = pk[k0 + m] ?? pk[nJ];
            c.copy(q).sub(pk[k0 + m - 1]).normalize().multiplyScalar(l).add(pk[k0 + m - 1]);
        }
    }
    // (the arms as objects of one fixed shape: put together name by name as above they are looked up slowly, and everything below took five times as long)
    class Arm { constructor(a) { this.links = a.links ?? null; this.end = a.end ?? 0; this.hose = a.hose ?? null; this.nod = a.nod ?? null; this.rb = a.rb ?? null; this.part = 0; this.raise = 0; this.v_raise = 0; this.wider = 0; this.j = a.j ?? null; this.js = a.js ?? null; this.B = a.B ?? null; this.len = a.len ?? null; this.az = a.az ?? null; this.h = a.h ?? null; this.mount = a.mount ?? null; this.xEnd = a.xEnd ?? null; this.wave = a.wave ?? null; this.sway = a.sway ?? null; this.feelEvery = a.feelEvery ?? null; this.feelOff = a.feelOff ?? null; this.pulse = a.pulse ?? null; this.t = a.t ?? 0; this.swims = a.swims ?? null; this.machine = a.machine ?? null; this.u = a.u ?? null; this.w = a.w ?? null; this.r0 = a.r0 ?? null; this.low0 = a.low0 ?? null; this.r = a.r ?? null; this.low = a.low ?? null; this.l0 = a.l0 ?? null; this.mu = a.mu ?? null; this.x = a.x ?? null; this.y = a.y ?? null; this.z = a.z ?? null; this.ox = a.ox ?? null; this.oy = a.oy ?? null; this.oz = a.oz ?? null; this.dx = a.dx ?? null; this.dy = a.dy ?? null; this.dz = a.dz ?? null; this.lx = a.lx ?? null; this.ly = a.ly ?? null; this.lz = a.lz ?? null; this.nx = a.nx ?? null; this.ny = a.ny ?? null; this.nz = a.nz ?? null; this.ln0 = a.ln0 ?? null; this.ln1 = a.ln1 ?? null; this.ln2 = a.ln2 ?? null; this.A = a.A ?? null; this.m = a.m ?? null; this.th = a.th ?? null; this.ph = a.ph ?? null; this.ro = a.ro ?? null; this.lro = a.lro ?? null; this.L = a.L ?? null; this.sx = a.sx ?? null; this.sy = a.sy ?? null; this.sz = a.sz ?? null; this.g = a.g ?? null; this.hi = a.hi ?? null; this.vx = a.vx ?? null; this.vy = a.vy ?? null; this.vz = a.vz ?? null; this.f = a.f ?? null; this.up = a.up ?? null; this.cth = a.cth ?? null; this.sth = a.sth ?? null; this.cph = a.cph ?? null; this.sph = a.sph ?? null; this.kb = a.kb ?? null; this.thin = a.thin ?? null; this.wv = a.wv ?? null; this.sn = a.sn ?? null; this.cn = a.cn ?? null; this.guide = a.guide ?? null; this.free = a.free ?? null; this.go = a.go ?? null; this.vgo = a.vgo ?? null; this.kc = a.kc ?? null; this.carry = a.carry ?? null; this.steep = a.steep ?? 0; this.fore = a.fore ?? 0; this.off = a.off ?? null; this.wt = a.wt ?? null; this.torn = a.torn ?? null; this.fr = a.fr ?? null; this.mg = a.mg ?? null; this.sand = a.sand ?? 0; this.turned = a.turned ?? 0; this.over = a.over ?? null; this.lax = a.lax ?? 0; this.cmT = a.cmT ?? null; this.capT = a.capT ?? null; this.cmW = a.cmW ?? null; this.capW = a.capW ?? null; this.leg = a.leg ?? null; this.hold = a.hold ?? null; this.ub = a.ub ?? null; this.coil = a.coil ?? null; this.roam = a.roam ?? null; this.stiff = a.stiff ?? null; this.line = a.line ?? null; this.uc = a.uc ?? 0; this.pa = a.pa ?? 0; this.az0 = a.az0 ?? 0; this.bx = a.bx ?? 0; this.by = a.by ?? 0; this.bz = a.bz ?? 0; this.ahead = a.ahead ?? 0; this.cm = a.cm ?? null; this.psi = a.psi ?? null; this.lim = a.lim ?? null; this.own = a.own ?? null; this.cap = a.cap ?? null; this.way = a.way ?? null; this.yw = a.yw ?? null; this.pt = a.pt ?? null; } }
    for (let j = 0; j < 8; j++) arms[j] = new Arm(arms[j]);
    for (const a of arms) { const i = RING.indexOf(a.j), by = [a.j, RING[(i + 1) % 8], RING[(i + 7) % 8]].filter((j) => arms[j].links).length; a.wider = by ? 0.018 : 0; }      // (beside a machine, or one himself)
    const thick_ = new Float64Array(nJ);
    let work = 0, flatNow = 0;
    function bend(a, girth) {
        for (let k = 0; k <= nJ; k++) {
            const u = k < nJ ? R.u[k] : 1;
            let i = 0;
            while (i < N - 1 && U[i + 1] < u) i++;
            const f = clamp((u - U[i]) / Math.max(U[i + 1] - U[i], 1e-9), 0, 1);
            pk[k].set(lerp(X[i], X[i + 1], f), lerp(Y[i], Y[i + 1], f), lerp(Z[i], Z[i + 1], f));
            ak[k].set(lerp(AX[i], AX[i + 1], f), lerp(AY[i], AY[i + 1], f), lerp(AZ_[i], AZ_[i + 1], f));
        }
        const at = a.mount?.at, k0 = at ? a.mount.first : nJ;
        const row = at ? a.links : null;
        if (row) { row.draw(a.part); pk[k0].setFromMatrixPosition(row.frame(0)); } else if (at) links(a, k0, at);
        // thickness runs evenly along the arm and changes little: with the whole of what a piece loses or gains in length (a fifth) a pressed piece stood beside a drawn one like a sleeve and a hose
        for (let k = 0; k < nJ; k++) thick_[k] = clamp(1 / Math.sqrt(Math.max(pk[k + 1].distanceTo(pk[k]) / a.len[k], 0.2)), 0.95, 1.07);
        if (row) for (let k = k0; k < nJ; k++) thick_[k] = 1;                   // (steel: the flesh in its ring keeps its measure)
        for (let r = 0; r < 6; r++) { let pv = thick_[0]; for (let k = 1; k < nJ - 1; k++) { const c = thick_[k]; thick_[k] = 0.25 * pv + 0.5 * c + 0.25 * thick_[k + 1]; pv = c; } }
        for (let k = 0; k < nJ; k++) {
            if (row && k >= k0) { put(a.js[k], row.frame(k - k0)); continue; }
            ex.subVectors(pk[k + 1], pk[k]);
            if (k >= k0) {                                                     // a machine's link: neither longer nor thicker, and no twist from one to the next
                ex.normalize();
                if (k === k0) ey.copy(ak[k]);
                ey.addScaledVector(ex, -ey.dot(ex)).normalize();
                ez.crossVectors(ex, ey);
                put(a.js[k], mw.makeBasis(ex, ey, ez).setPosition(pk[k]));
                continue;
            }
            const fk = flatNow * (1 - soft(5, 13, k)), l = Math.max(ex.length(), 1e-6), fat = thick_[k] * girth * (1 + work * soft(2, 7, k) * Math.sin(TAU * (k / 5.6 - a.t / a.pulse) + a.sway.ph));
            ex.multiplyScalar(1 / l);
            ey.addVectors(ak[k], ak[k + 1]);
            ey.addScaledVector(ex, -ey.dot(ex)).normalize();
            ez.crossVectors(ex, ey);
            // (a longer arm has its joints farther apart; no joint is drawn out itself, or every sucker on it became an oval. Its middle stands where the piece's middle is: the skin's shares are a soft spline over these middles)
            mw.makeBasis(ex, ey.multiplyScalar(fat * (1 - 0.38 * fk)), ez.multiplyScalar(fat * (1 + 0.20 * fk))).setPosition(ps.copy(ex).multiplyScalar(0.5 * (l - a.len[k])).add(pk[k]));
            put(a.js[k], mw);
        }
    }
    // ------------------------------------------------------------------------------------------------ head, bag, funnel, eyes
    const HEAD = ['head', 'mantle_0', 'mantle_1', 'mantle_2', 'mantle_3', 'eye_L', 'eye_R', 'funnel_0', 'funnel_1'].filter((n) => bones.get(n));
    const qa = new Q(), qb = new Q(), eu = new THREE.Euler(), T1 = new M4(), T2 = new M4(), Hm = new M4(), Bm = new M4();
    const vA = new V3(), vB = new V3(), one = new V3(1, 1, 1);
    const about = (m, p, q, s = one) => m.compose(vA.set(0, 0, 0), q, s).premultiply(T1.makeTranslation(p.x, p.y, p.z)).multiply(T2.makeTranslation(-p.x, -p.y, -p.z));
    const pos = (n) => new V3().setFromMatrixPosition(bind.get(n));
    const pHead = pos('head'), pM0 = pos('mantle_0'), pBody = pos('body');
    const probe = { near: new Float64Array(8), W: null };
    let breathPh = 0;
    // ------------------------------------------------------------------------------------------------ the skin's own changes
    const stirs = [];
    group.traverse((o) => { if (o.isMesh && o.morphTargetDictionary?.warts_sunk != null) stirs.push(o); });
    const REST_ROUGH = 0.65;
    function over(list, t, first, mixed) {                                    // what an order list says at time t: { from, to, k }
        let from = first, to = first, k = 1;
        for (const q of list) { if (q.t > t) break; from = q === list[0] ? first : to; to = q.to; k = clamp((t - q.t) / q.seconds, 0, 1); }
        return { from, to, k };
    }
    const skinAt = (t) => { const o = over(orders.skin, t, REST_ROUGH); return lerp(o.from, o.to, soft(0, 1, o.k)); };
    // how far he stands up on his arms: taken aback (orders.tall), and in the half second before he jets off
    const tallAt = (t) => { let k = 0; for (const q of orders.tall) { const x = t - q.t; if (x > 0 && x < q.seconds + 1.6) k = Math.max(k, q.k * soft(0, 0.55, x) * (1 - soft(q.seconds, q.seconds + 1.5, x))); } for (const q of orders.jet) { const x = t - q.t; if (x > 0 && x < 1.6) k = Math.max(k, 0.85 * soft(0, 0.50, x) * (1 - soft(0.70, 1.40, x))); } return k; };
    const flatAt = (t) => { const o = over(orders.flat, t, 0); return lerp(o.from, o.to, soft(0, 1, o.k)); };      // (he has no bone: only the beak keeps its size)
    const biteAt = (t) => { const o = over(orders.bite, t, 0); return lerp(o.from, o.to, soft(0, 1, o.k)); };
    const KEYS = ['darkAll', 'dark', 'eyering', 'spots', 'mottle'];
    const LOOKS = [{}, { spots: 0.30 }, { dark: 0.55, darkAll: 0.22 }, {}, { dark: 0.75, eyering: 0.6 }, { spots: 0.15, mottle: 0.35 }];
    let plain = null;
    function colourAt(t) {
        // a front, ragged at its edge, from the tip of the bag over head and web and out along the arms: behind it the new weights hold, before it the old
        if (!orders.colour.length && !auto) return;
        plain ??= Object.fromEntries(KEYS.map((k) => [k, UN[k].value]));
        let o;
        if (orders.colour.length) o = over(orders.colour, t, plain);
        else {                                                                  // left alone he changes a little every quarter of a minute or so
            const every = 17 + 9 * hash01(7, seed), off = 9 * hash01(8, seed), k = Math.floor((t + off) / every), look = (i) => { const l = i < 1 ? {} : LOOKS[Math.floor(hash01(300 + i, seed) * LOOKS.length)]; return Object.fromEntries(KEYS.map((q) => [q, Math.max(plain[q], l[q] ?? 0)])); };
            o = { from: look(k - 1), to: look(k), k: clamp((t + off - k * every) / 1.3, 0, 1) };
        }
        const done = o.k >= 1;
        for (const k of KEYS) { UN[k].value = (done ? o.to : o.from)[k]; UN.run.to[k].value = o.to[k]; }
        UN.run.front.value = done ? -1 : lerp(-0.06, 1.16, Math.pow(o.k, 1.25));
    }
    function motion(t) {
        ctl.now = t;
        if (!sim || t < sim.t - DT * 1.5) begin();
        while (sim.t < t - 1e-9) step();
        // he is drawn between the last two steps
        const s = {}, f = sim.n ? clamp(1 - (sim.t - t) / DT, 0, 1) : 1, W_ = way(t), J = jetState(t, W_);
        for (const k of SOFT) s[k] = lerp(sim.was[k], sim[k], f);
        const C = crownAt(s, W_, t), { gb, lx, lz } = C, y0 = C.y, fl = s.flat;
        // ---- breathing: in slowly, out faster; the bag swells, the hole behind the eye opens, the funnel narrows as it blows
        breathPh = sim.breath + (t - sim.t) * orders.breath * (1 + 0.20 * s.crawl + 1.2 * W_.sw);      // (counted by his own steps, not by the pictures: the same moment breathes the same however one comes to it)
        const bp = breathPh % 1, br = bp < 0.58 ? soft(0, 0.58, bp) : 1 - soft(0.58, 1, bp);
        const deep = 0.85 + 0.3 * hash01(Math.floor(breathPh), seed);
        // swimming the crown tips over so that the arms trail behind the bag; the bag itself goes first, level
        const tip = s.tipk * 66 * RAD;
        root.matrixAutoUpdate = true;
        root.position.set(W_.x, base.y, W_.z); root.quaternion.setFromAxisAngle(UP, W_.th).multiply(baseQ);
        root.updateMatrix();
        worldOf.set('root', new M4().copy(root.matrix));
        const yaw = qa.setFromAxisAngle(UP, W_.th).clone();
        // the head's own small movements: it nods and turns after what it looks at, and stays level when the arms work
        const nod = 0.030 * Math.sin(TAU * t / 11.0 + 2) + s.crawl * (0.045 * Math.sin(TAU * t / 3.9) + 0.030 * Math.sin(TAU * t / 2.3 + 1)) + 2.4 * s.bf + 0.09 * s.quest, look = 0.07 * Math.sin(TAU * t / 17.0) + 0.05 * Math.sin(TAU * t / 7.9 + 1) + 0.10 * s.quest * (sim.asks === 7 ? 1 : -1), tilt = 0.020 * Math.sin(TAU * t / 13) + 0.022 * s.crawl * Math.sin(TAU * t / 4.7 + 2) + s.roll - 0.07 * s.deep;
        const dy = -(s.sink + R.raise) + (y0 - gb - W_.up - R.y0) + 0.0045 * (br - 0.4) + 0.5 * s.prop;
        // whole head: a turn about the neck, then his place and heading
        about(Hm, pHead, qb.setFromEuler(eu.set(nod - 0.05 * J.k, look, tilt, 'YXZ')));
        Hm.premultiply(T1.makeTranslation(lx, dy, lz));                       // (in his own frame: turned below)
        const toWorld = new M4().compose(new V3(W_.x, gb + W_.up, W_.z), yaw, one);
        // (lx, lz are the parent's directions: into his own)
        { const c = Math.cos(W_.th), n = Math.sin(W_.th); Hm.elements[12] += c * lx - n * lz - lx; Hm.elements[14] += n * lx + c * lz - lz; }
        const press_ = new M4().makeTranslation(0, 0.012, 0).multiply(new M4().makeScale(1 + 0.10 * fl, 1 - 0.27 * fl, 1 + 0.08 * fl)).multiply(new M4().makeTranslation(0, -0.012, 0));
        if (fl > 0) Hm.premultiply(press_);
        const place = (n, m) => put(bones.get(n), T2.multiplyMatrices(toWorld, m).multiply(bind.get(n)).clone());
        place('body', about(Bm, pBody, qb.setFromAxisAngle(vB.set(1, 0, 0), -tip)).clone().premultiply(T1.makeTranslation(Hm.elements[12] * 0, 0, 0)).premultiply(new M4().makeTranslation(...(() => { const c = Math.cos(W_.th), n = Math.sin(W_.th); return [c * lx - n * lz, (y0 - gb - W_.up) / (1 - 0.40 * fl) - R.y0, n * lx + c * lz]; })())).multiply(new M4().makeRotationY(s.tw)).premultiply(new M4().makeScale(1 + 0.08 * fl, 1 - 0.40 * fl, 1 + 0.08 * fl)));      // (pressed about the ground he lies on, not into it)
        place('head', Hm);
        // the bag: hangs from its first joint, sags, sways behind him, swells
        const hang = s.hang + 0.018 * Math.sin(TAU * t / 8.3) + 13.0 * s.bf - 0.150 * (br - 0.4) * deep - 0.42 * s.deep + 0.045 * Math.sin(TAU * t / 5.3 + 1) + 0.20 * s.tall + 6.5 * s.prop - 0.10 * J.k, sway = clamp(s.yaw, -0.5, 0.5) * 0.55 + s.side * 2.2 - 13.0 * s.bl + 0.055 * Math.sin(TAU * t / 6.7 + 2) + 0.30 * s.deep + 0.022 * Math.sin(TAU * t / 10.7 + 0.5);
        const jetIn = J.k * J.fill + J.late;
        let prev = Hm;
        const share = [0.34, 0.28, 0.22, 0.16];      // (from where it is grown to him to its tip)
        for (let k = 0; k < 4; k++) {
            const n = `mantle_${k}`;
            if (!bones.get(n)) break;
            const late = 0.35 * k, q = new Q().setFromEuler(eu.set((hang + 0.012 * Math.sin(TAU * t / 5.7 - late)) * share[k] * 1.0, sway * share[k] * (1 + 0.5 * k), 0.10 * sway * share[k], 'YXZ'));
            const m = new M4().multiplyMatrices(prev, about(new M4(), pos(n), q));
            prev = m;
            const g = 1 + (0.210 * (br - 0.38) * deep + 0.06 * s.tall) * [0.9, 1.1, 1.0, 0.7][k] + 0.12 * (jetIn - 0.4 * J.k) * [0.9, 1, 1, 0.7][k];
            const bm = new M4().multiplyMatrices(m, bind.get(n));
            bm.multiply(new M4().makeScale(1 + 0.02 * J.k + 0.06 * fl, g * (1 - 0.33 * fl), g * (1 + 0.14 * fl)));      // (pressed flat the bag gives more than the head: eyes cannot be pressed)
            put(bones.get(n), new M4().multiplyMatrices(toWorld, bm));
        }
        // the funnel: narrows as he breathes out, turns with the way he blows
        const blow = bp > 0.58 ? Math.sin(Math.PI * (bp - 0.58) / 0.42) : 0;
        const fq = new Q().setFromEuler(eu.set(0.10 * Math.sin(TAU * t / 12.0) + 0.5 * J.k, 0.12 * Math.sin(TAU * t / 9.0 + 2) - 0.5 * J.k, 0));
        for (const n of ['funnel_0', 'funnel_1']) {
            if (!bones.get(n)) continue;
            const m = new M4().multiplyMatrices(Hm, about(new M4(), pos('funnel_0'), n === 'funnel_1' ? fq : qb.identity())), g = 1 + (n === 'funnel_1' ? 0.30 * blow * deep - 0.14 * br * deep : 0.05 * blow * deep) + 0.10 * J.blow;      // (its lip opens as the bag sinks and blows, and lies closer while he fills himself)
            put(bones.get(n), new M4().multiplyMatrices(toWorld, new M4().multiplyMatrices(m, bind.get(n)).multiply(new M4().makeScale(1 + 0.05 * blow, g, g))));
        }
        // the eyes: quick jumps from one place to the next, and kept level when the head nods
        const { yaw: ey_, pitch: ep } = eyeSaccade(t, (i) => hash01(i, seed));
        for (const n of ['eye_L', 'eye_R']) {
            if (!bones.get(n)) continue;
            const m = new M4().multiplyMatrices(Hm, bind.get(n));
            { const e = m.elements, px = e[12], py = e[13], pz = e[14]; m.extractRotation(bind.get(n)).premultiply(T2.makeRotationY(look)); m.setPosition(px, py, pz); }      // (his eyes stay level, the head tips under them)
            m.multiply(new M4().makeRotationY(ey_ * 0.8)).multiply(new M4().makeRotationZ(ep * 0.8));
            put(bones.get(n), new M4().multiplyMatrices(toWorld, m));
        }
        // ---- the arms
        work = 0.012 + 0.022 * s.crawl; flatNow = fl;
        for (const a of arms) { a.t = t; a.part = f; line(a, f); bend(a, 1); probe.near[a.j] = a.L[0]; }
        probe.W = W_;
        P.updateMatrixWorld?.(true);
        // ---- the skin: the ripple's two halves, the warts, the net's relief
        const rip = s.rip, amp = (0.30 + 0.45 * s.crawl) * (1 - 0.75 * J.k), rough = skinAt(t) * (1 - 0.8 * J.k);
        probe.ripple = [amp, rip];
        for (const m of stirs) { const w = m.morphTargetInfluences, d = m.morphTargetDictionary; w[d.ripple_a] = amp * Math.cos(rip); w[d.ripple_b] = amp * Math.sin(rip); w[d.warts_sunk] = 1 - rough; if (d.bite != null) w[d.bite] = biteAt(t); }
        if (UN?.run) { UN.run.relief.value = 0.70 + 0.46 * rough; colourAt(t); }
    }
    function jetState(t, W_) {
        const q = jetOf(t);
        if (!q) return { k: 0, beat: 0, open: 1, fill: 0, blow: 0, late: 0 };
        const a = t - q.t, T = q.beat, ph = (a / T) % 1;
        // a beat: the bag fills while the arms open a little, then it closes hard and they snap together
        const fill = ph < 0.62 ? soft(0, 0.62, ph) : 1 - soft(0.62, 0.80, ph), open = ph < 0.62 ? soft(0.10, 0.62, ph) : 1 - soft(0.62, 0.86, ph), blow = ph > 0.60 && ph < 0.92 ? Math.sin(Math.PI * (ph - 0.60) / 0.32) : 0;
        // (and once more, smaller, before he sinks: it fills, closes, and comes to rest)
        const l = (a - q.seconds + 0.30) / 1.35, late = l <= 0 || l >= 1 ? 0 : 0.44 * (soft(0, 0.46, l) - 1.55 * soft(0.46, 0.64, l) + 0.55 * soft(0.66, 1, l));
        return { k: W_.sw, beat: ph, open, fill, blow, late };
    }
    const when = (o) => (typeof o === 'number' ? o : o?.at ?? ctl.now);      // (a time as a number or as { at: t }, as every other animal takes it)
    const animal = {
        pose(name, o) { const t = when(o); if (!R.poses[name]) throw new Error(`[soft_arms] no pose '${name}' (have: ${Object.keys(R.poses).join(', ')})`); orders.pose.push({ t, name }); orders.pose.sort((a, b) => a.t - b.t); },
        poses: Object.keys(R.poses),
        feel(arm, seconds = 7, o) { const t = when(o); orders.feel.push({ arm, t, seconds }); },
        breathe(rate) { orders.breath = rate; },
        colour(to = {}, seconds = 0.9, o) { const t = when(o); orders.colour.push({ t, seconds, to: Object.fromEntries(KEYS.map((k) => [k, to[k] ?? 0])) }); orders.colour.sort((a, b) => a.t - b.t); },
        skin(k, seconds = 0.7, o) { const t = when(o); orders.skin.push({ t, seconds, to: clamp(k, 0, 1.3) }); orders.skin.sort((a, b) => a.t - b.t); },
        flatten(k = 1, seconds = 1.2, o) { const t = when(o); orders.flat.push({ t, seconds, to: clamp(k, 0, 1) }); orders.flat.sort((a, b) => a.t - b.t); },
        mouth(k = 1, o) { this.bite(k, o?.in ?? 0.35, o); },
        bite(k = 1, seconds = 0.35, o) { const t = when(o); orders.bite.push({ t, seconds, to: clamp(k, 0, 1) }); orders.bite.sort((a, b) => a.t - b.t); },
        stand(seconds = 1.6, k = 1, o) { const t = when(o); orders.tall.push({ t, seconds, k: clamp(k, 0, 1) }); },
        alarm(o) { const t = when(o); this.stand(1.7, 1, t); this.colour({ spots: 0.55, eyering: 1 }, 0.35, t); this.colour({ darkAll: 0.75, dark: 1, eyering: 1, spots: 0.25 }, 0.8, t + 0.55); this.skin(1.15, 0.5, t + 0.3); },
        jet(o = {}) {
            // he goes bag first: `heading` is where to (radians in the parent's frame, default straight back from where he looks)
            const t = when(o), W_ = way(t), dir = o.heading ?? W_.th + Math.PI, speed = o.speed ?? 0.55, seconds = o.seconds ?? 3.6, beat = o.beat ?? 1.25;
            const speedAt = (a) => { const ph = (a / beat) % 1, k = soft(0.55, 1.30, a) * (1 - soft(seconds - 0.9, seconds + 0.7, a)); return speed * k * (0.62 + 0.75 * (ph > 0.60 ? soft(0.60, 0.82, ph) : 1 - soft(0.0, 0.60, ph))); };
            const n = Math.ceil((seconds + 1.7) / DT), D = new Float64Array(n + 1);
            for (let i = 0; i < n; i++) D[i + 1] = D[i] + speedAt((i + 0.5) * DT) * DT;
            const path = (a) => { const x = clamp(a / DT, 0, n - 1e-6), i = Math.floor(x); return D[i] + (D[i + 1] - D[i]) * (x - i); };
            orders.jet.push({ t, dir, turn: wrap(dir - Math.PI - W_.th), climb: o.climb ?? 0.26, seconds, beat, speedAt, path });
            return t + seconds + 1.6;
        },
        hold: (j) => sim?.hold[j], orders,
    };
    return { motion, controls: ctl, case: 'soft_arms', animal, probe: () => ({ ...probe, sim, arms }), legBones: [], rest: null, root };
}
