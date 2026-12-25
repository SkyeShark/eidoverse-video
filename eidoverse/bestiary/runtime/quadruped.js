// quadruped.js: HOW A FOUR-LEGGED ANIMAL MOVES. The path and the controls (speed, turn, walkTo, setHeading) are locomotion.js's own scheduler; this file puts the animal on it: gaits that
// change with the speed, feet that stay where they came down, a trunk that carries weight from leg to leg, a long neck that holds the head still, ears, jaw, lids, tail, wool that comes after, and
// stances he goes into and out of. First worn by the llama; another animal brings his own numbers (the glb's extras.bestiary.motion.quad, or a species row's `quad`) and the same joint names.
// VERSION 4: one program for every four-legged animal; its legs are laid from the ground up (part 5), a foot in the air hangs from the trunk. New in 2: the stand gets shorter the faster he goes (dutyAt), the elbow swings on the upper arm (blade.arc), the back takes
//   half of what his step tips (backGives), rabbit and rat without springing knees, wrists and toes (leap.js). A table made for version 1 runs in it unchanged.
//   New in 3: ground that is not flat and a jump from ledge to ledge (rough.js, from the desert bighorn; for all who walk by part 5; those with a table `leap` go on flat ground only): create({ ground: (x, z) => height }), c.animal.jump({ far: 2.5 }). On flat ground it does to the last digit what 2 did.
//   New in 4: TURNING ON THE SPOT: steps no wider than the legs reach aside (rec.turnStep), the outer foot crosses before the one that stands, the inner one leaves behind it, both taken up flat; one who hops goes round in hops (rec.spot and a gait of its own, leap.js). HE SETS OFF in
//   the gait he will need, one foot first (rec.startsIn: at most this gait), and goes straight from a walk into a run. A command while the last steps still ring in him makes no leg twitch. A table made for 1 to 3 runs in it unchanged.
//
//   const c = await Bestiary.create({ species: 'llama' });
//   c.speed(1.1);                                  // m/s: below .15 he stands, then he walks, paces from about 2, gallops from about 3.8 (quad.gaits[..].up)
//   c.animal.pose('graze', { in: 1.6 });           // stand | watch | graze | lie | spit | flank ... (quad.poses)
//   const s = c.animal.pose('lie');                 // the seconds until he is there: a big animal on folded legs needs his time; c.animal.takes('stand') says it without telling him
//   c.animal.look(yaw, pitch, { in: .5 });         // degrees from straight ahead: + left, + down
//   c.animal.ears('back', { in: .15 });            // forward | rest | side | back, or { turn, back, out } degrees
//   c.animal.chew(true); c.animal.yawn(); c.animal.gait('pace');    // (gait(null): by the speed again)
//   create({ life: { schedule: [[0, { pose: 'watch' }], [2, { look: [40, 0], in: .6 }], [4, { ears: 'back' }]] }, walk: { schedule: [[0, 0, 0], [5, 1.1, 0]] } })      // a film's plan
//
// EVERYTHING IS A FUNCTION OF TIME: what has a memory (the clock, the feet, the wool) is worked out on one fixed grid from 0 and kept, so a picture reached by a jump is the picture reached step by step. A command
// changes only what comes after it.
//
// THE FRAME: x the animal's left, y up, z forward. A turn about x is + when the lower end goes back (a nose goes down). Angles in the tables are degrees, lengths metres of the animal at its own size.
//   HEAD OF THE FILE'S PARTS: 1 curves  2 the skeleton  3 the clock and the feet  4 the trunk  5 a leg  6 neck, head, ears, tail  7 what hangs behind  8 the case
import { gaitScheduler, hash01 } from './locomotion.js';
import { leaper } from './leap.js';                                     // (the cottontail) an animal whose table has `leap`: hops, bounds, flat hind feet, washing paws
import { trunkLife } from './trunk_life.js';                            // (the elephant) a trunk hung on the head, great ears, cushions that spread: read when the table has `nose`
import { roughGround } from './rough.js';                               // (the desert bighorn) ground that is not flat (create({ ground: (x, z) => height })) and a jump from rock to rock (animal.jump); without either nothing of it runs
import { laidDown } from './laid_down.js';                             // a stance laid down joint by joint: curled up with the tail over the nose; read when the table has `laid`
import { gettingUp } from './getting_up.js';                            // how a hoofed animal lies down on folded legs and gets up again: read when the table has `lying` and a stance with `lie`
import { faceMuscles } from './face_muscles.js';                       // lip, nose and brow in a snarl, rounded lips in a howl: read when the table has `face`
import { rodent } from './rodent.js';                                   // (the brown rat) a long tail that lies and trails, sweeping whiskers, food in both hands, an edge to climb: read when the table has `rodent`

const THREE = globalThis.THREE;
const V3 = THREE.Vector3, Q = THREE.Quaternion;
const R = Math.PI / 180, TAU = 2 * Math.PI;
const XAX = new V3(1, 0, 0), YAX = new V3(0, 1, 0), ZAX = new V3(0, 0, 1);
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a + (b - a) * t;
// what is above 0 of x, without a corner (e: how wide it comes on); x as long as it is small, never beyond m
const above0 = (x, e) => 0.5 * (x + Math.sqrt(x * x + e * e)), hold = (x, m) => x / Math.pow(1 + Math.pow(Math.abs(x) / m, 4), 0.25);
// the same, but truly nothing up to 0: coming on over e
const ramp = (x, e) => (x <= 0 ? 0 : x < e ? x * x / (2 * e) : x - 0.5 * e);
const smoother = (x) => { x = clamp(x, 0, 1); return x * x * x * (x * (6 * x - 15) + 10); };
// TWO FEET OF A PAIR, seen from the one that stands: the other lies dx to its own side of it (below 0: crossed) and dz before it. How far apart they must be, one before the other, while they are not beside each other: more, the farther they are crossed, for the knees cross too
const clearOf = (room, dx) => room * (1.4 + 0.9 * ss(0, -1.6 * room, dx)) * (dx > 0 ? Math.exp(-((dx / room) ** 4)) : 1);
const qx = (a) => new Q().setFromAxisAngle(XAX, a), qy = (a) => new Q().setFromAxisAngle(YAX, a), qz = (a) => new Q().setFromAxisAngle(ZAX, a);

// ================================================================================================================================ 1 CURVES
// a smooth closed curve through keys [x, value]: x 0..1 the foot on the ground, 1..2 in the air; laid on the cycle's own clock (the share `duty` of it on the ground), so that its speed does not jump when the foot leaves
function cyclic(keys, duty) {
    const X = keys.map(([x]) => (x < 1 ? x * duty : duty + (x - 1) * (1 - duty))), Y = keys.map(([, y]) => y), n = X.length;
    const d = X.map((x, i) => (i + 1 < n ? X[i + 1] - x : 1 - x + X[0])), g = X.map((_, i) => (Y[(i + 1) % n] - Y[i]) / d[i]);
    const m = X.map((_, i) => { const p = g[(i + n - 1) % n], q = g[i], dp = d[(i + n - 1) % n]; return p * q <= 0 ? 0 : 3 * (dp + d[i]) / ((2 * d[i] + dp) / p + (d[i] + 2 * dp) / q); });
    return (x) => {
        x -= Math.floor(x);
        let i = n - 1;
        while (i > 0 && X[i] > x) i--;
        const j = (i + 1) % n, h = d[i], t = (x >= X[i] ? x - X[i] : x + 1 - X[i]) / h, t2 = t * t, t3 = t2 * t;
        return (2 * t3 - 3 * t2 + 1) * Y[i] + (t3 - 2 * t2 + t) * h * m[i] + (3 * t2 - 2 * t3) * Y[j] + (t3 - t2) * h * m[j];
    };
}
// the same curve with its corners taken off: every point the mean of those around it (a bell `wide` cycles broad), kept as 256 numbers; for limbs, whose turns have weight
function rounded(keys, duty, wide = 0.016) {
    const N = 256, f = cyclic(keys, duty), a = Array.from({ length: N }, (_, i) => f(i / N)), m = Math.ceil(3 * wide * N), w = Array.from({ length: 2 * m + 1 }, (_, i) => Math.exp(-0.5 * ((i - m) / (wide * N)) ** 2)), s = w.reduce((p, q) => p + q, 0);
    const b = a.map((_, i) => w.reduce((p, q, j) => p + q * a[(i + j - m + N) % N], 0) / s);
    return (x) => { const u = (x - Math.floor(x)) * N, i = Math.floor(u), t = u - i, p = b[(i + N - 1) % N], q = b[i % N], r = b[(i + 1) % N], z = b[(i + 2) % N]; return q + 0.5 * t * (r - p + t * (2 * p - 5 * q + 4 * r - z + t * (3 * (q - r) + z - p))); };
}
// a smooth line through keys [x, a, b, ...] that never swings beyond them: the value of column k at x
const through = (keys, k, x) => {
    const n = keys.length;
    if (x <= keys[0][0]) return keys[0][k];
    if (x >= keys[n - 1][0]) return keys[n - 1][k];
    let i = 0;
    while (keys[i + 1][0] < x) i++;
    const g = (j) => (keys[j + 1][k] - keys[j][k]) / (keys[j + 1][0] - keys[j][0]), m = (j) => { if (j === 0 || j === n - 1) return 0; const a = g(j - 1), b = g(j); return a * b <= 0 ? 0 : 2 * a * b / (a + b); };
    const h = keys[i + 1][0] - keys[i][0], t = (x - keys[i][0]) / h, t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * keys[i][k] + (t3 - 2 * t2 + t) * h * m(i) + (3 * t2 - 2 * t3) * keys[i + 1][k] + (t3 - t2) * h * m(i + 1);
};
// a sum of slow waves that never repeats, -1..1: the small restlessness of a living animal
export const drift = (seed, k, hz) => {
    const p = [0, 1, 2].map((i) => TAU * hash01(k * 17 + i, seed)), f = [1, 0.618, 1.483].map((q) => q * hz * TAU);
    return (t) => 0.5 * Math.sin(f[0] * t + p[0]) + 0.32 * Math.sin(f[1] * t + p[1]) + 0.18 * Math.sin(f[2] * t + p[2]);
};
// how far one has come at u (0..1) of a way that gathers speed over the share a and loses it over the share b, softly at both ends
const way = (u, a, b) => { const g = (t) => t * t * t * (1 - 0.5 * t), all = 1 - 0.5 * (a + b); return (u < a ? a * g(u / a) : u < 1 - b ? u - 0.5 * a : all - b * g((1 - u) / b)) / all; };
// waves on the cycle: [[times a cycle, size, where its top lies], ...]
const wave = (rows, c) => { let s = 0; for (const [n, a, top] of rows || []) s += a * Math.cos(TAU * n * (c - top)); return s; };

// ================================================================================================================================ 2 THE SKELETON
// every joint's place and turn at rest, in the frame of the root's parent; a pose is a turn in that frame laid over the rest (D) and a step aside (shift); a joint without its own takes its parent's
export function skeletonOf(bones, P) {
    P.updateWorldMatrix(true, true);
    const inv = new THREE.Matrix4().copy(P.matrixWorld).invert(), list = [];
    (function down(b, parent) {
        const m = new THREE.Matrix4().multiplyMatrices(inv, b.matrixWorld), p = new V3(), q = new Q(), s = new V3();
        m.decompose(p, q, s);
        const i = list.length;
        list.push({ name: b.name, b, parent, p0: p, q0: q, off: null, D: new Q(), p: p.clone(), own: null, shift: null });
        for (const c of b.children) if (c.isBone || bones.get(c.name) === c) down(c, i);
    })(bones.get('root'), -1);
    const at = new Map(list.map((j, i) => [j.name, i]));
    for (const j of list) j.off = j.parent >= 0 ? j.p0.clone().sub(list[j.parent].p0) : j.p0.clone();
    const v = new V3(), qa = new Q();
    const S = {
        list, at,
        clear() { for (const j of list) { j.own = null; j.shift = null; } },
        // a joint's turn and place from its parent's (parents first)
        place(i) {
            const j = list[i], u = j.parent >= 0 ? list[j.parent] : null;
            j.D.copy(j.own || (u ? u.D : j.D.identity()));
            if (u) j.p.copy(v.copy(j.off).applyQuaternion(u.D)).add(u.p); else j.p.copy(j.p0);
            if (j.shift) j.p.add(j.shift);
            return j;
        },
        // (a joint between two of ours that nobody turns, a twist joint, goes with its parent: brought up to date first)
        bring(i) { const j = list[i]; if (j && j.parent >= 0 && !j.own) { S.bring(j.parent); S.place(i); } },
        set(name, D, shift = null) { const i = at.get(name); if (i == null) return null; list[i].own = D; list[i].shift = shift; if (list[i].parent >= 0) S.bring(list[i].parent); return S.place(i); },
        get(name) { return list[at.get(name)]; },
        has: (name) => at.has(name),
        // a turn about the joint's own axis, seen in the rest frame
        local(j, ax, a) { return new Q().copy(j.q0).multiply(qa.setFromAxisAngle(ax, a)).multiply(j.q0.clone().invert()); },
        // everything onto the bones
        write() {
            for (let i = 0; i < list.length; i++) S.place(i);
            const w = new Q(), w1 = new Q();
            for (const j of list) {
                const u = j.parent >= 0 ? list[j.parent] : null;
                w.copy(j.D).multiply(j.q0);
                if (u) {
                    w1.copy(u.D).multiply(u.q0).invert();
                    j.b.quaternion.copy(w1).multiply(w);
                    j.b.position.copy(v.copy(j.p).sub(u.p).applyQuaternion(w1));
                } else { j.b.quaternion.copy(w); j.b.position.copy(j.p); }
            }
        },
    };
    return S;
}

// ================================================================================================================================ 3 THE CLOCK AND THE FEET
// On the grid (120 a second): how far the cycle is, which gait, and what each foot does. A foot is lifted when its turn comes, flies to where the body will stand over it, and stays there.
//   gaits: [{ name, up (speed above which the next gait begins), stride: [a, b] (a + b x speed), slow (cycles a second at least), duty: { f, h }, td: { HL, FL, HR, FR } (when each foot comes down, in cycles) , ... }]
export function clockOf(path, legs, rec, ctx) {
    const DT = path.DT, GA = rec.gaits, N = legs.length;
    const CH = ['c', 'g', 'g0', 'w', 'om', 'omv', 'run', 'dwell', 'f', 'v', 'dw', 'since', 'anew', 'goes', 'df', 'cv', 'cw', 'seat', 'free'];        // what is kept a step (anew: the cycles were set to another count in this step; goes, df: see "told to go"; cv, cw: how far he bends into his way); then every leg's offset and share on the ground
    // WHAT IS KEPT (ctx.window). Every step since his birth was: 31 numbers, 120 times a second, and every footfall with its way: 140 megabytes an hour for every four-legged animal, the cat too. Now: the last 2048 steps (17 seconds) in rings, the footfalls of that time,
    // and MARKS, every ten seconds and at every command: his whole state there, to go on from. Whoever is asked for a moment the rings no longer hold is worked out by ANOTHER ONE, who begins at the last mark before it; the one who lives on is not touched by that (`other`: the two change
    // places, whoever knows the moment asked for). Looking back past a command the other one knows it beforehand, as with a film's plan: there a foot may come down a finger's breadth elsewhere than it did.
    // Without ctx.window everything is kept as before (sprawl.js, whose own lists are read back as far as they go).
    const WIN = !!ctx.window, W = 2048, M = WIN ? W - 1 : 0x7fffffff, SAFE = 400, NAMES = [...CH, ...legs.flatMap((_, i) => ['off' + i, 'du' + i, 'fr' + i])];          // (SAFE: so many steps before the moment asked for are looked back at: a stand, the flight before it)
    let chan = new Map(), len = 0, cap = 0, st = null, S = null, force = [];
    let base = 0, seen = 0, gone = legs.map(() => 1), other = null, marks = [], busy = false;          // base: the first step this one knows (0: his birth); seen: the step he was last asked for; gone: how many footfalls of each leg are let go; busy: a step is being worked out
    const grow = (n) => {
        if (WIN ? cap : n <= cap) return;
        const c = WIN ? W : Math.max(n, 2 * cap, 1024);
        for (const k of NAMES) { const a = new Float64Array(c); if (chan.get(k)) a.set(chan.get(k).subarray(0, len)); chan.set(k, a); }
        cap = c;
    };
    const GONE = Object.freeze({ td: -1e9, lo: -1e9, p: null, k: null }), oldest = () => (WIN ? Math.max(base, len - W) : 0);
    const stateOf = (s) => Object.fromEntries(Object.entries(s).map(([k, v]) => [k, Array.isArray(v) ? v.slice() : v])), wayOf = (E, all) => E.way && E.way.slice(0, all ? undefined : 3);
    // (a foot that has stood for an hour is still asked how its stand began: what the clock showed when it came down is noted before that step leaves the ring)
    const landed = (L, E) => (E.td > 0 && Math.floor(E.td / DT) + 2 < len ? { z: api.blend(E.td), turn: api.turnOf(L, E.td), du: api.at('du' + L.i, E.td - DT) } : null);
    const mark = (told = false) => {
        if (told && marks.at(-1)?.told && len - marks.at(-1).len < 60) marks.pop();              // (led by the hand, a command at every picture: one mark in half a second is enough)
        marks.push({ len, told, st: stateOf(st), hold: legs.map((L) => L.hold_), n: legs.map((L) => L.ev.length), ev: legs.map((L) => L.ev.slice(-3).map((E, q, V) => ({ ...E, way: wayOf(E, q === V.length - 1), cap: E.cap ?? landed(L, E) }))), tail: NAMES.map((k) => { const a = chan.get(k); return Array.from({ length: 8 }, (_, q) => a[(len - 8 + q) & M]); }) });
        // (never more than 64: the one goes whose two neighbours lie closest together for their age, so that an hour ago is looked back at from no farther off than a minute ago, by its measure)
        if (marks.length > 64) { let b = 1, least = Infinity; for (let q = 1; q < marks.length - 1; q++) { const c = (marks[q + 1].len - marks[q - 1].len) / (len + 1200 - marks[q].len); if (c < least) { least = c; b = q; } } marks.splice(b, 1); }
    };
    // every 128 steps: what nobody asks for any more goes
    const tidy = () => {
        const low = (len - W + SAFE) * DT;
        ctx.passed?.(low + 2);                                                                    // (who must still learn something of the steps that leave soon)
        legs.forEach((L, j) => {
            const V = L.ev;
            while (gone[j] + 2 < V.length && V[gone[j] + 1].td < low) V[gone[j]++ - 1] = GONE;        // (kept: the footfall that holds at the oldest moment, and the one before it; the places stay, for their number says which step it is)
            for (let q = Math.max(0, gone[j] - 1); q < V.length && V[q].td < low + 600 * DT; q++) V[q].cap ??= landed(L, V[q]);
        });
        if (len >= (marks.at(-1)?.len ?? 0) + 1200) mark();
    };
    const take = () => ({ chan, len, st, base, seen, gone, idle: 0, ev: legs.map((L) => L.ev), hold: legs.map((L) => L.hold_) }), put = (q) => { ({ chan, len, st, base, seen, gone } = q); legs.forEach((L, j) => { L.ev = q.ev[j]; L.hold_ = q.hold[j]; }); };
    const knows = (q, i) => i >= Math.max(q.base && q.base + SAFE, q.len - W + SAFE);              // (does he know step i, and enough before it?)
    const strange = (i) => i < Math.max(base && base + SAFE, len - W + SAFE) || (!!other && other.len > len && i > len - 2);
    // THE MOMENT OF STEP i IS ASKED FOR, and he who is there does not know it: of the two the one who was last asked for a moment near it (a replay runs on evenly, and so does he who lives); neither of them: a new one from the last mark before it, or from his birth, in the place of the one who is less far
    const seek = (i) => {
        const me = take(), q = [me, other].filter((a) => a && knows(a, i) && i < a.len + 2400).sort((a, b) => Math.abs(i - a.seen) - Math.abs(i - b.seen))[0];
        if (q === me) return;
        if (q) { other = me; put(q); return; }
        const stays = other && other.len > me.len ? other : me, rings = (stays === me ? other : me)?.chan ?? new Map(NAMES.map((k) => [k, new Float64Array(W)])), m = marks.findLast((k) => k.len <= 8 || k.len + SAFE - 8 <= i);          // (a mark in his first eight steps holds all there is before it: what he was told right after create())
        other = stays;
        if (!m) { put({ chan: rings, len: 0, st: null, base: 0, seen: i, gone: legs.map(() => 1), ev: legs.map(() => null), hold: legs.map(() => null) }); born(); return; }
        NAMES.forEach((k, a) => m.tail[a].forEach((v, b) => { rings.get(k)[(m.len - 8 + b) & M] = v; }));
        put({ chan: rings, len: m.len, st: stateOf(m.st), base: Math.max(0, m.len - 8), seen: i, gone: m.n.map((n) => Math.max(1, n - 2)), ev: m.ev.map((e, j) => [...new Array(m.n[j] - e.length).fill(GONE), ...e.map((E) => ({ ...E, way: wayOf(E, true) }))]), hold: m.hold.slice() });
    };
    // (whoever reads the clock at t: the one who knows t answers. While a step is worked out nobody changes places)
    const ask = (t) => { if (!WIN || busy || !st) return; const i = Math.max(0, Math.floor(t / DT)); if (strange(i)) { const far = S; api.upTo(t); if (far.n > S.n) S = far; } seen = i; };
    const wrap = (x) => x - Math.round(x);
    const tdOf = (g, L) => GA[g].td[L.key], dutyOf = (g, L) => GA[g].duty[L.hind ? 'h' : 'f'];
    // (a foot set in order from a stand is in the air for `shuffleAir` seconds at least: one who hops shuffles her paws, two tenths; without it as long as in the first gait)
    const AIR = rec.shuffleAir ?? (rec.leap && !rec.rodent ? 0.2 : 0), setsDown = (L) => Math.min(dutyOf(0, L), 1 - AIR * (rec.shuffle ?? 0.95));
    // THE STAND GETS SHORTER THE FASTER HE GOES: the way a foot stands is as long as the leg reaches (ahead, behind), whatever the pace; the table's share holds as long as it asks for less, softly from the one to the other. (Without it every foot was torn off
    // early above the speed its gait was written for, and the last third of the stand went by in two pictures)
    // ON THE SPOT (rec.spot: the number of a gait of its own for turning round without going on; a cottontail: one hop turns her by up to 130 degrees within a third of a second, forepaws first, then both hind feet, and then she stands).
    //   its rows more: turns: the most he turns in one cycle (radians), air: { f, h } seconds a foot is in the air, however long the cycle is
    const SPOT = rec.spot ?? -1, hindFirst = (g) => (GA[g]?.first ?? rec.first) !== 'f', L0 = legs.find((L) => L.hind === hindFirst(SPOT)) ?? legs[0];
    const dutyAt = (g, L, v, f = 0) => {
        const q = GA[g], k = L.hind ? 'h' : 'f', d = q.duty[k], long = v / Math.max(q.slow, v / strideOf(g, v));
        if (q.air) return clamp(1 - q.air[k] * f, 0.3, 0.97);
        if (!(long > 1e-3) || !q.ahead || !q.behind) return d;
        const m = q.mid?.[k] ?? 0.5, most = 0.97 * Math.min(q.behind[k] / Math.max(1 - m, 0.05), q.ahead[k] / Math.max(m, 0.05)) / long;
        return Math.pow(Math.pow(d, -24) + Math.pow(most, -24), -1 / 24);
    };
    const strideOf = (g, v) => GA[g].stride[0] + GA[g].stride[1] * v, Z = rec.size ?? 1;                  // Z: how small he is beside an animal a metre high at the hip (a rabbit .2): what is near, far and slow for him
    const start = () => ({ c: 0, g: 0, g0: 0, w: 1, om: 0, omv: 0, run: 0, dwell: 0, f: 0, v: 0, dw: 0, since: 0, goes: 0, df: 0, cv: 0, cw: 0, seat: 0, free: 0, off: legs.map((L) => -tdOf(0, L)), du: legs.map((L) => dutyOf(0, L)) });
    // (the way: sample i in its page (locomotion.js, way()), or in one long row where everything is kept)
    const along = path.way ?? path.integrate, rowOf = (i) => (S.page ? S.page(i) : S), inRow = (i) => (S.page ? i & 1023 : i);
    const wayAt = (t) => {
        const u = clamp(t / DT, 0, S.n - 1), i = Math.min(S.n - 2, Math.floor(u)), f = u - i, P = rowOf(i), j = inRow(i), a = (A) => A[j] + (A[j + 1] - A[j]) * f;
        return { x: a(P.X), z: a(P.Z), th: a(P.TH) };
    };
    const bodyAt = (t) => (ctx.rough?.jumps.length ? ctx.rough.over(t, wayAt(t)) : wayAt(t));            // (what a jump carries him comes on top of his way)
    const goesAt = (i) => { const P = rowOf(i), j = inRow(i); return Math.hypot(P.X[j + 1] - P.X[j], P.Z[j + 1] - P.Z[j]) / DT; }, turnsAt = (i) => { const { TH } = rowOf(i), j = inRow(i); return (TH[j + 1] - TH[j]) / DT; };          // (how fast from sample i to the next)
    const speedAt = (t) => goesAt(clamp(Math.floor(t / DT), 0, S.n - 2));
    // where a foot belongs when he stands: its own place, moved by the stance he is in or going into (he grazes with one foreleg before him): he steps there, nothing slides
    const placeOf = (L, t) => { const o = (st?.hold ? ctx.feet(t, 1) : ctx.feet(t))[L.i]; return [L.stand.x + o[0], L.stand.z + o[1]]; };
    // ONE HOP ON THE SPOT takes her to where her way will have turned within the next eight tenths of a second (looks), at most by `turns`: she is there before the way is, and waits for it standing. The fellow of the first foot goes with it, the other pair after them
    const LEAD = SPOT < 0 ? [] : legs.filter((L) => L.hind === hindFirst(SPOT));
    const hopTo = (L, td) => {
        const E = L.ev.at(-1), g = GA[SPOT], M = LEAD[LEAD[0] === L ? 1 : 0], F = M.ev.at(-1);
        if (!LEAD.includes(L)) return F.lo < Infinity ? F.to.th : F.p.th;
        if (E.lo === Infinity ? F.lo < Infinity : F.lo < E.lo || (F.lo === Infinity && F.td > E.lo)) return F.lo < Infinity ? F.to.th : F.p.th;
        const from = E.p.th, most = g.turns ?? 1.2; let d = 0;
        for (let i = 0; i <= 16; i++) { const x = bodyAt(td + (g.looks ?? 0.8) * i / 16).th - from; if (i && Math.abs(x) < Math.abs(d) - 1e-9) break; d = clamp(x, -most, most); if (Math.abs(x) >= most) break; }
        return from + d;
    };
    // where a foot comes down: so that the body stands over it when the share `mid` of its time on the ground has passed, but never farther ahead of its place than the leg reaches (`ahead`: he starts and speeds up in steps, not in lunges)
    const groundUnder = (L, td, stand) => {
        const g = GA[Math.round(st.g)], k = L.hind ? 'h' : 'f', nr = (L.hind ? g.trackHind : null) ?? g.track?.[k] ?? (typeof g.track === 'number' ? g.track : 1), tm = td + (g.mid?.[k] ?? 0.5) * stand, th_ = g === GA[SPOT] ? hopTo(L, td) : null, at_t = (q) => (th_ == null ? bodyAt(q) : { ...bodyAt(q), th: th_ });
        const at_ = placeOf(L, st.t ?? 0), own = g.set?.[L.key] ?? 0;                                    // (set: this foot comes down so much before or behind its fellow: a rabbit's hind feet stand a hand apart)
        const put = (b, m) => { const nx = mix(at_[0], L.home.x * nr + (g.wide ? L.side * (g.wide[k] ?? 0) * 25 * Math.abs(bodyAt(tm + 0.02).th - bodyAt(tm - 0.02).th) : 0), m), nz = mix(at_[1], L.home.z + own, m), c = Math.cos(b.th), s = Math.sin(b.th); return { x: b.x + nx * c + nz * s, z: b.z - nx * s + nz * c, th: b.th }; };
        const m = ss(0.02, 0.35, speedAt(tm)), q = put(at_t(tm), m), b0 = at_t(td), p = put(b0, m), s = Math.sin(b0.th), c = Math.cos(b0.th);
        const a = (q.x - p.x) * s + (q.z - p.z) * c, over = a - (g.ahead?.[k] ?? 0.4);
        if (over > 0) { q.x -= over * s; q.z -= over * c; }
        // (turning on the spot: the foot that goes over to the other side lands before the one that stands, the one that comes back from there behind it: never on it)
        const room = rec.room?.[k] ?? 0.17 * (L.line ?? 0), M = room && legs[L.mate]?.ev.at(-1);                // (a table that names no room: a sixth of his lower leg is what most of them need)
        if (M?.p && M.lo === Infinity) { const x = q.x - M.p.x, z = q.z - M.p.z, dz = x * s + z * c, need = clearOf(room, L.side * (x * c - z * s)), P = L.ev.at(-1).p, over_ = 0.5 - 0.5 * Math.tanh(L.side * ((q.x - P.x) * c - (q.z - P.z) * s) / (0.12 * (L.line || 1))), o = (over_ * ramp(need - dz, 0.3 * room) * ss(-7 * room, -5 * room, dz) - (1 - over_) * ramp(need + dz, 0.3 * room) * ss(7 * room, 5 * room, dz)) * sideways(L, P, q); q.x += o * s; q.z += o * c; }
        if (SPOT >= 0) { const B = bodyAt(tm), o = Math.max(over, 0); q.at = [B.x - o * s, B.z - o * c]; }          // (where the trunk stands over this foot: one who turns on the spot rests there until the feet leave)
        // (no two steps are quite alike: a finger's breadth aside or ahead, always the same for the same step)
        const w = rec.wander ?? [0.009, 0.012], h0 = hash01(L.ev.length * 13 + 5 * L.i + 1, ctx.seed) - 0.5, h1 = hash01(L.ev.length * 29 + 7 * L.i + 3, ctx.seed) - 0.5;
        q.x += m * (2 * h0 * w[0] * c + 2 * h1 * w[1] * s); q.z += m * (-2 * h0 * w[0] * s + 2 * h1 * w[1] * c);
        if (ctx.snap) ctx.snap(q, L);                                                                   // (an edge in the way: no foot comes down in its face)
        return q;
    };
    legs.forEach((L) => { L.ev = [{ td: -1e9, lo: Infinity, p: null, k: null }]; });
    // the first moment of his life: every foot in its place
    const born = () => { st = start(); legs.forEach((L) => { const b = bodyAt(0), c = Math.cos(b.th), s = Math.sin(b.th), [x, z] = placeOf(L, 0); L.ev = [{ td: -1e9, lo: Infinity, p: { x: b.x + x * c + z * s, z: b.z - x * s + z * c, th: b.th, at: [b.x, b.z] }, k: null }]; }); };
    const forced = (t) => { let n = null; for (const [q, g] of force) if (q <= t) n = g; return n; };

    // how far through its stand a foot is by where the body has gone: 1 when it lies as far behind its place as the leg reaches
    // (S: the gaits of that moment { g0, g, w }: the reach passes from one gait's to the next one's with the change; least: how far below 0 it is told, when the foot still lies before him)
    const trail = (L, E, t, S, least = 0) => {
        const b = bodyAt(t), k = L.hind ? 'h' : 'f', g0 = GA[Math.round(S.g0)], g1 = GA[Math.round(S.g)], w = ss(0, 1, S.w), of = (f) => mix(f(g0), f(g1), w), at = rec.leap ? E.p.th : b.th, back = -((E.p.x - b.x) * Math.sin(at) + (E.p.z - b.z) * Math.cos(at) - L.home.z);          // (rec.leap: the trunk of one who hops goes round with her feet: what lies behind her is seen in their direction)
        // (g.aside: a sprawling leg reaches less outward than along: in a tight turn the outer one is lifted sooner; both together, as on an ellipse round the foot's place. The inner one only folds as he turns over it: that counts for nothing)
        const far = back / of((g) => g.behind?.[k] ?? 0.5), outward = g1.aside ? clamp(-L.side * (bodyAt(t + 0.1).th - b.th) * 10 * L.home.z / 0.04, 0, 1) : 0;
        const aside = outward && outward * Math.max(0, L.side * ((E.p.x - b.x) * Math.cos(b.th) - (E.p.z - b.z) * Math.sin(b.th) - L.home.x * of((g) => (typeof g.track === 'number' ? g.track : 1)))) / of((g) => g.aside?.[k] ?? g1.aside[k]);
        return Math.max(aside > 0 ? Math.hypot(Math.max(far, 0), aside) : far, least);
    };

    // (the count begins anew while the last steps still ring in him: how far each foot is through its stand passes over from the old count to the new one, or all four legs twitch in one step)
    const recount = (L, k, t, s) => { const E = L.ev.at(-1); if (s.om > 0.02 && E.lo === Infinity && E.k != null) { const x = api.foot(L, t - DT).x; E.xr = clamp(2 * x - api.foot(L, Math.max(0, t - 2 * DT)).x, 0, 1); E.re = t; E.kb = E.k; E.eps = s.hold || s.seat ? 1e-8 : 0; } E.k = k; };
    // HE TURNS NO FARTHER IN ONE CYCLE THAN HIS LEGS REACH ASIDE (rec.turnStep, radians; without it: so far that the foot that lies farthest from the point he turns about goes hardly more than the length of its own lower leg to the side). (else a horse on the spot
    // turns by 59 degrees a cycle, each step three quarters of a second long, his fore legs spread like a spider's and then one through the other)
    // (who comes on while he turns crosses his legs like scissors, one far before the other: there his own long step is right)
    const LONG = Math.max(...legs.map((L) => Math.abs(L.home?.z ?? 0)), 0.1), STEP = rec.turnStep ?? (!rec.leap && legs.every((L) => L.line > 0) ? 0.85 / Math.max(...legs.map((L) => Math.abs(L.home.z) / L.line), 0.3) : 0);

    // the gait that belongs to a speed; and the one he sets off in from a stand: at most the fastest in which left and right go by turns (a trot; who hops: the fastest in which a paw stands for two fifths of the cycle), or the one of rec.startsIn (its number; without it nobody sets off in an amble: the heavy ones walk first)
    const gaitFor = (v) => { let g = 0; while (g + 1 < GA.length && v > GA[g].up) g++; return g; }, setsOff = (v) => { let g = Math.min(gaitFor(v), rec.startsIn ?? (GA[1]?.name === 'amble' ? 0 : 99)); while (g > 0 && (rec.leap ? GA[g].duty.f < 0.4 : Math.abs(wrap(GA[g].td.HR - GA[g].td.HL)) < 0.35)) g--; return g; };

    function step(i) {
        const t = i * DT, s = st;
        const v = i + 1 < S.n ? goesAt(i) : 0, w = i + 1 < S.n ? turnsAt(i) : 0;
        const shift = legs.map(() => 0);                                                          // (how fast a leg's own turn slides while the gait changes, cycles a second)
        const vf = Math.max(v + Math.abs(w) * (rec.turnAdd ?? 0), Math.abs(w) * (rec.turnArm ?? 0.55));
        const moving = vf > 0.02 * Z, told_sit = !!ctx.sits?.(t)?.down, seats = !moving && told_sit;
        s.hold = told_sit && !s.seat && !!s.run;
        if (!told_sit) s.seat = 0;                                                                   // (seat: 1 from the moment on at which he truly begins to sit down)
        // (on his hind legs alone: sitting on his haunches no hind foot goes elsewhere; the fore feet are set in order only while the arms hang free of the ground, unseen. free: how long he has been at it since his last step ended)
        const up_ = ctx.onHinds?.(t) ?? null; s.free = up_ ? (s.free > 0 || !s.run ? s.free + DT : 0) : 0;
        const stays = up_ ? (L) => (L.hind ? up_.sits : s.free < up_.takes + 0.05) : null;
        s.t = t; s.anew = 0;
        // ---- how far he bends into his way: by how much it turns in half a second from a little ahead, followed softly. (Looked up in the future at every picture it was right as long as nobody told him anything: at a command the way ahead is another one,
        // and head, neck and back sprang over to it in one step, a horse's nose by 23 centimetres)
        const q0 = bodyAt(t + 0.22).th, q1 = bodyAt(t + 0.77).th, into = clamp(Math.atan2(Math.sin(q1 - q0), Math.cos(q1 - q0)), -0.7, 0.7);
        if (i === 0) s.cv = into; else { s.cw += DT * (81 * (into - s.cv) - 18 * s.cw); s.cv += DT * s.cw; }
        // ---- he jumps: his feet go by the jump's plan, the clock stands still meanwhile
        const J_ = ctx.rough?.jumps.length ? ctx.rough.jumpAt(t) : null;
        if (J_) {
            const k = rec.quick ?? 7.0;
            s.run = 0; s.f = 0; s.v = 0; s.dw = 0; s.omv += DT * (-k * k * s.om - 2 * k * s.omv); s.om += DT * s.omv;
            ctx.rough.step(J_, t, DT, s); write(i, s);
            return;
        }
        // ---- the gait
        s.dwell += DT;
        const f0 = forced(t), round_ = SPOT >= 0 && moving && Math.abs(w) * (rec.turnArm ?? 0.55) > (s.run && s.g === SPOT ? 1.2 : 2) * v;
        // (told to turn while the last steps to a stand are still being made: he begins his hop from there, not in the walk)
        if (round_ && s.run && !s.goes && s.g !== SPOT && legs.every((L) => L.ev.at(-1).lo === Infinity)) s.run = 0;
        if (s.w >= 1 && s.dwell > 0.45) {
            let g = s.g;
            if (f0 != null) g = f0;                                                               // (a gait held by name: straight to it; through every gait between, the first strides were a mixture of two)
            else if (round_) g = SPOT;
            else if (g === SPOT) g = 0;
            else if (g + 1 < GA.length && vf > GA[g].up) g = Math.max(g + 1, gaitFor(Math.max(vf, speedAt(t + 0.3))));      // (straight to the one he will need: from a walk into a run he had trotted half a second at a run's speed)
            else if (g > 0 && vf < 0.86 * GA[g - 1].up) { g--; while (g > 0 && vf < 0.86 * GA[g - 1].up) g--; }
            if (g !== s.g) { s.g0 = s.g; s.g = g; s.w = 0; s.dwell = 0; s.from = s.off.slice(); }
        }
        const fg = (g) => (g === SPOT ? Math.max(GA[g].slow, v / strideOf(g, v), Math.abs(w) / (GA[g].turns ?? 1.2)) : Math.max(GA[g].slow, vf / strideOf(g, vf)));
        if (s.w < 1) {
            // over one and a half cycles each leg's turn slides to its new place, by the shorter way
            s.w = Math.min(1, s.w + DT * s.f / (rec.change ?? 1.4));
            const e = ss(0, 1, s.w);
            legs.forEach((L, k) => { const was = s.off[k]; s.off[k] = s.from[k] + wrap(-tdOf(s.g, L) - s.from[k]) * e; shift[k] = (s.off[k] - was) / DT; });
        }
        const e = ss(0, 1, s.w);
        // (a tight turn is made of more and smaller steps, or the trunk turns a quarter of a circle over feet that stand)
        const tight = (x) => (STEP ? Math.pow(Math.pow(x, 6) + Math.pow(Math.abs(w) * (rec.turnStep ? 1 : 1 - ss(0.35, 1.1, v / Math.max(Math.abs(w) * LONG, 1e-6))) / STEP, 6), 1 / 6) : x), spots = SPOT >= 0 && (s.g === SPOT || (s.g0 === SPOT && s.w < 1));
        let f = !moving ? 0 : spots ? mix(s.g0 === SPOT ? fg(SPOT) : tight(fg(s.g0)), s.g === SPOT ? fg(SPOT) : tight(fg(s.g)), e) : tight(mix(fg(s.g0), fg(s.g), e));
        if (moving && s.run) legs.forEach((L, k) => { s.du[k] = mix(dutyAt(s.g0, L, vf, f), dutyAt(s.g, L, vf, f), e); });
        // ---- from a stand: the hind foot that stands farther back goes first
        // (turning on the spot she stands until it is worth a hop, or the way turns no farther than she sees)
        const waits = round_ && !s.run && (() => { const q = t + 0.2 + (GA[SPOT].looks ?? 0.8); return Math.abs(hopTo(L0, t + 0.2) - L0.ev.at(-1).p.th) < 0.35 && Math.abs(bodyAt(q).th - bodyAt(q - 0.05).th) > 1e-4; })();
        if (moving && !s.run && !waits) {
            s.run = 1; s.anew = 1;
            // (told to run he sets off in a trot at once, by the speed he will have in half a second: he had gone the first strides in a stroll at the speed of a trot, his toes whipped off the ground)
            const g_ = round_ ? SPOT : setsOff(Math.max(vf, speedAt(t + 0.5))); if (round_) f = fg(SPOT); else if (g_) f = tight(fg(g_));
            s.g = s.g0 = g_; s.w = 1; s.dwell = 0;
            const h = legs.filter((L) => L.hind === hindFirst(g_));                                 // (a rabbit's forepaws go first)
            const back = h.map((L) => { const p = L.ev.at(-1).p, b = bodyAt(t); return p ? (p.x - b.x) * Math.sin(b.th) + (p.z - b.z) * Math.cos(b.th) - L.home.z : 0; });
            const first = h[back[0] <= back[1] ? 0 : 1];
            s.off = legs.map((L) => -tdOf(g_, L)); s.du = legs.map((L) => (round_ ? dutyAt(g_, L, 0, f) : dutyOf(g_, L)));
            const k = legs.indexOf(first);
            // (as much of her stand is left to her as keeps every other foot on the ground)
            let a = 0.12;
            const base = Math.ceil(s.c) + s.du[k] - s.off[k];
            while (a > 0.02 && legs.some((L, j) => { const x = base - a + s.off[j], q = x - Math.floor(x); return q >= s.du[j] - 0.01 || q < 0; })) a -= 0.01;
            s.c = base - a;
            // (a foot whose turn would lie in the middle of a flight just now stays and goes the next time: lifted late it was still in the air when its fellow had to leave)
            legs.forEach((L, j) => { const x = s.c + s.off[j], n = Math.floor(x); recount(L, n + (L !== first && x - n >= s.du[j] ? 1 : 0), t, s); });
        }
        // ---- standing, and the stance asks for a foot elsewhere: the farthest one goes first, the others when their turn comes
        if (!moving && !s.run) {
            // (measured where he stands now: a look ahead saw the start that was planned, and he began with a small step of a fore foot instead of the hind one that has to go first)
            const b = bodyAt(t), away = legs.map((L) => { const p = L.ev.at(-1).p, q = placeOf(L, t), g = { x: b.x + q[0] * Math.cos(b.th) + q[1] * Math.sin(b.th), z: b.z - q[0] * Math.sin(b.th) + q[1] * Math.cos(b.th) }; return Math.hypot(p.x - g.x, p.z - g.z); });
            // SITTING DOWN he brings both hind feet forward at once, the second right after the first, while the rump is still high; GETTING UP it goes up over the feet as they stand, and only then they step back (else, at a stroll's pace, the second foot sets off when he already sits, goes through his hip, and the knee whips round it)
            const Q = ctx.sits?.(t), waits = Q && !Q.down && Q.since < 0.6 * Q.takes, go = stays ? away.map((a, j) => (stays(legs[j]) ? 0 : a)) : Q?.down && legs.some((L, j) => L.hind && away[j] > 0.11 * Z) ? away.map((a, j) => (legs[j].hind ? a : 0)) : away, k = go.indexOf(Math.max(...go));
            if (!waits && go[k] > (SPOT < 0 ? 0.05 : 0.11) * Z) {                                // (whose trunk goes by the feet stands well enough a finger's breadth beside)
                s.run = 1; s.anew = 1; s.dw = 0; s.fStop = rec.shuffle ?? 0.95; s.g = s.g0 = 0; s.w = 1;
                s.off = legs.map((L) => -tdOf(0, L)); s.du = legs.map(setsDown);
                if (seats) s.seat = 1;
                if (Q?.down && legs[k].hind) { s.fStop = Math.max(s.fStop, 1.3 / Math.max(0.3, Q.takes)); s.off = legs.map((L, j) => s.off[k] - (j === k ? 0 : L.hind ? 0.14 : L.side === legs[k].side ? 0.62 : 0.48)); }
                s.c = Math.ceil(s.c) + setsDown(legs[k]) - s.off[k] - 0.02;
                legs.forEach((L, j) => { const x = s.c + s.off[j], n = Math.floor(x); recount(L, n + (j !== k && x - n >= s.du[j] ? 1 : 0), t, s); });
            }
        }
        // ---- to a stand: the clock runs on until every foot has come home
        let home = true;
        if (!moving && s.run) {
            f = Math.max(s.fStop ?? 0, rec.settle ?? 0.75);
            legs.forEach((L) => {
                const E = L.ev.at(-1);
                if (E.lo !== Infinity) { home = false; return; }
                if (stays?.(L)) return;
                const g = groundUnder(L, t + 0.3, 0.6);
                if (Math.hypot(E.p.x - g.x, E.p.z - g.z) > (SPOT < 0 ? 0.03 : 0.09) * Z) home = false;
            });
            s.dw += DT * f;
            // (told to sit while the last steps ring: what is in the air comes down, then the sitting's own order begins)
            if ((seats && !s.seat) || home || s.dw > 2.2) { if (legs.every((L) => L.ev.at(-1).lo === Infinity)) { s.run = 0; f = 0; if (seats) s.seat = 1; } }
        } else { s.dw = 0; if (moving) s.fStop = f; }
        if (!s.run) f = 0;
        s.since = s.run ? (s.since ?? 0) + DT : 0;
        if (moving) f *= 1 + 0.35 * Math.exp(-s.since / 0.45);                                    // (the first steps are short and quick)
        // (told to go while he sets a foot, or to stop in the middle of a step: the clock goes over to the other pace within a tenth of a second, or the foot that is in the air changes its speed in one step)
        if (moving !== !!s.goes) { s.df = s.run && !s.anew && s.f > 0 ? s.f - f : 0; s.goes = moving ? 1 : 0; }
        if (s.run) f = Math.max(0.2 * f, f + s.df); s.df *= Math.exp(-DT / 0.08);
        // ---- how far the walk is on (its swing, its nod): eased, never a jump
        const goal = s.run && moving ? clamp(0.30 + 0.70 * vf / (rec.easy ?? 0.8), 0, 1) : 0, k = rec.quick ?? 7.0;
        s.omv += DT * (k * k * (goal - s.om) - 2 * k * s.omv); s.om += DT * s.omv;
        s.f = f; s.v = v;
        // ---- the feet
        const c0 = s.c, c1 = s.c + f * DT;
        // (the pace on the way there: a landing is aimed with the mean of today's pace and that at the landing, or a foot comes down too far ahead whenever he speeds up)
        const pace = (more, j) => { if (!moving) return Math.max(f, 1e-6); const v1 = Math.max(speedAt(t + more / Math.max(f, 1e-6)), 0.3 * v), k = (g) => (g === SPOT ? fg(g) : Math.max(GA[g].slow, v1 / strideOf(g, v1))); return Math.max(0.5 * (f + f / Math.max(mix(fg(s.g0), fg(s.g), e), 1e-6) * mix(k(s.g0), k(s.g), e)) + shift[j], 0.3 * f, 1e-6); };
        if (s.run) {
            legs.forEach((L, j) => {
                const E = L.ev.at(-1), b = c1 + s.off[j], du = s.du[j];
                if (E.lo === Infinity) {
                    E.k ??= Math.floor(c0 + s.off[j]);
                    const x = Math.max((b - E.k) / du, trail(L, E, t + DT, s));
                    if (x >= 1 && ((seats && !s.seat) || stays?.(L))) recount(L, Math.ceil(b), t, s);                  // (no foot leaves any more: he is about to sit down)
                    else if (x >= 1) {
                        const h = clamp((1 - Math.max((b - f * DT - E.k) / du, trail(L, E, t, s))) / Math.max(x - Math.max((b - f * DT - E.k) / du, trail(L, E, t, s)), 1e-9), 0, 1);      // (at which part of this step)
                        // (in the air till its turn comes again, but no longer than a flight and a third)
                        // (at a run a flight may be cut to six tenths when the gait changes; at the first steps from a stand no foot is hurried)
                        const sw = clamp(E.k + 1 - b, mix(0.95, 0.6, ss(0.6, 1.6, vf / (GA[0].nominal ?? 0.7 * GA[0].up))) * (1 - du), (rec.hang ?? 1.33) * (1 - du)), fs = pace(sw, j), g = groundUnder(L, t + sw / fs, du / fs), far = Math.hypot(E.p.x - g.x, E.p.z - g.z);
                        if (moving && s.g !== SPOT ? true : far > (SPOT < 0 ? 0.02 : 0.15) * Z) { E.lo = t + h * DT; E.at = t + DT; E.b0 = b - (1 - h) * f * DT; E.to = g; E.far = far; E.kk = b + sw; E.way = [g.x, g.z, g.th]; E.rush = null; }
                        else if (E.cut != null && t < E.cut + 0.5) recount(L, Math.ceil(b), t, s);
                        else E.k = Math.ceil(b);                                                // (it stands well where it is and stays: known beforehand, it does not even begin to roll over its toes; told so in the last moment, it lies down again)
                    }
                } else if (b < E.kk && t <= E.lo + 1.5) {
                    // (where it will come down is looked at again all the way, and followed softly: he may speed up, turn or stop while the foot is in the air)
                    const fs = pace(E.kk - b, j), left = (E.kk - b) / fs, g = groundUnder(L, t + left, du / fs), k = (1 - Math.exp(-DT / Math.max(0.045, 0.4 * left))) * (!(E.cut > E.lo) ? 1 : smoother((t - E.cut) / 0.12)), q = E.to;          // (cut: told something else meanwhile, it turns to its new place from rest)
                    E.to = { x: q.x + (g.x - q.x) * k, z: q.z + (g.z - q.z) * k, th: q.th + Math.atan2(Math.sin(g.th - q.th), Math.cos(g.th - q.th)) * k, at: q.at && [mix(q.at[0], g.at[0], k), mix(q.at[1], g.at[1], k)] };
                    E.way.push(E.to.x, E.to.z, E.to.th);
                } else {
                    // (b0, kk: the clock at lift-off and at landing: the flight goes by it, so a foot in the air never needs to know what comes later)
                    E.end = b < E.kk ? t + DT : t + DT * clamp(1 - (b - E.kk) / Math.max(f * DT, 1e-9), 0, 1);
                    E.late = b < E.kk;
                    L.ev.push({ td: E.end, lo: Infinity, p: { ...E.to }, k: Math.round(b) });
                }
            });
        }
        s.c = c1; write(i, s);
    }
    function write(i, s) {
        i &= M; for (const q of CH) chan.get(q)[i] = s[q];
        legs.forEach((_, j) => { chan.get('off' + j)[i] = s.off[j]; chan.get('du' + j)[i] = s.du[j]; chan.get('fr' + j)[i] = s.from?.[j] ?? s.off[j]; });
    }
    function go(n) { busy = true; try { while (len < n) { step(len); len++; if (WIN && !(len & 127)) tidy(); } } finally { busy = false; } }
    // how much a step goes sideways and not ahead, 0 to 1 (as on the spot, and nearly so when he comes on slowly in a tight turn)
    const sideways = (L, p, to) => {
        if (!STEP || !p || !to) return 0;
        const a = p.th + 0.5 * Math.atan2(Math.sin(to.th - p.th), Math.cos(to.th - p.th)), x = to.x - p.x, z = to.z - p.z, s = Math.sin(a), c = Math.cos(a);
        const far = Math.abs(x * c - z * s), on = Math.max(x * s + z * c, -0.4 * (x * s + z * c));
        return ss(0.5, 0.85, far / Math.max(Math.hypot(far, on), 1e-6)) * ss(0.04, 0.16, far / L.line);
    };
    // (told something else in the middle of a step, what the foot was about to do passes over into what it does now)
    const told_ = (E, t, side) => (E.side != null && t < E.cut + 0.14 ? mix(E.side, side, smoother((t - E.cut) / 0.14)) : side);
    const api = {
        // worked out up to t (and a look ahead: a foot in the air must know where it comes down)
        upTo(t) {
            S = along(t + 3.2);
            if (!st) born();
            else if (WIN) { const i = Math.max(0, Math.floor(t / DT)); if (strange(i)) seek(i); seen = i; if (other && ++other.idle > 4000) other = null; }          // (for so many pictures nobody has asked for the other one: he goes)
            const n = Math.ceil((t + 1.3) / DT) + 2;
            grow(n + 1); go(n);
        },
        at(k, t) { ask(t); const a = chan.get(k), u = clamp(t / DT, 0, len - 1), i = Math.min(len - 2, Math.floor(u)), p = a[i & M]; return p + (a[(i + 1) & M] - p) * (u - i); },
        // (when he truly begins to sit down after he was told so at t0: null if not within what is worked out)
        // (when after t0 his last step is done and none begins any more: Infinity while that is not yet worked out)
        // (both look from the oldest step still kept: before that one ctx.passed has asked, and it was not yet)
        atRest(t0) { const r = chan.get('run'), i0 = Math.max(0, Math.ceil(t0 / DT - 1e-6)) + 2; for (let i = Math.max(i0, oldest()); i + 3 < len; i++) if (!r[i & M] && !r[(i + 1) & M] && !r[(i + 2) & M] && !r[(i + 3) & M]) return i === i0 ? t0 : i * DT; return Infinity; },
        seated(t0) { const a = chan.get('seat'), r = chan.get('run'), i0 = Math.max(0, Math.ceil(t0 / DT - 1e-6)); for (let i = Math.max(i0, oldest()); i < len; i++) { if (a[i & M] > 0) return i * DT; if (!r[i & M] && i > i0) return null; } return len > i0 + 1 ? Infinity : null; },
        near(k, t) { ask(t); return chan.get(k)[clamp(Math.floor(t / DT), 0, len - 1) & M]; },
        // which two gaits hold at t, and how far he is from the one to the other. (when a change begins all three are set anew in one step: they are read together, or for one picture the wrong pair is blended: that was a twitch of all four legs)
        blend(t) { ask(t); const u = clamp(t / DT + 1e-6, 0, len - 1), i = Math.min(len - 2, Math.floor(u)), a = chan.get('w')[i & M], b = chan.get('w')[(i + 1) & M]; return { g0: chan.get('g0')[i & M], g: chan.get('g')[i & M], w: b < a ? a : a + (b - a) * (u - i) }; },
        body: bodyAt,
        bend: (t) => api.at('cv', t),                                                                // (radians, + to his left)
        way: wayAt,
        speed: speedAt,
        // a command at tc: what lies after it is worked out anew; a foot in the air turns to its new place on the way
        cut(tc) {
            if (!st) return;
            ask(tc);                                                                               // (told so about a moment long past: whoever knows it is told)
            const n = Math.max(1, Math.floor(tc / DT));
            if (n >= len) return;
            if (WIN) { marks = marks.filter((m) => m.len <= n); if (other && other.len > n) other = null; busy = true; }          // (what comes after the command was reckoned without it)
            // (how far each foot in the air had come by the old plan: set down in a hurry because he was to stop, it was farther than its turn in the cycle says. It goes on from there)
            const was = legs.map((L) => { const F = api.foot(L, (n - 1) * DT), E = L.ev.findLast((e) => e.td <= (n - 1) * DT + 1e-9) ?? L.ev[0]; if (F.jump || F.down) return { side: F.side }; const r = clamp((api.turnOf(L, (n - 1) * DT) - E.b0) / Math.max(E.kk - E.b0, 1e-6), 0, 1); return { side: F.side, slip: F.u - r > 1e-4 ? { r, d: F.u - r } : null }; });
            len = n;
            const i = n - 1;
            for (const q of CH) st[q] = chan.get(q)[i & M];
            for (const q of ['g', 'g0', 'run']) st[q] = Math.round(st[q]);
            st.off = legs.map((_, j) => chan.get('off' + j)[i & M]); st.du = legs.map((_, j) => chan.get('du' + j)[i & M]);
            st.from = legs.map((_, j) => chan.get('fr' + j)[i & M]);                                     // (kept, not reckoned back from where the turn stands now: half a cycle to either side cannot be told apart, and a foot just set down left again at once)
            st.fStop = st.f;
            const t = i * DT;
            S = along(tc + 3.2);
            ctx.rough?.cut(tc);
            legs.forEach((L, j) => {
                while (L.ev.length > 1 && L.ev.at(-1).td > t + 1e-9) L.ev.pop();
                const E = L.ev.at(-1);
                E.end = E.fly?.td;                                                                 // (a foot on its way in a jump lands when the jump's plan says)
                E.side = was[j].side; E.cut = t;
                if (E.re > t + 1e-9) { E.k = E.kb; E.re = null; }                                  // (a count that was to begin anew after the command never did)
                if (E.lo > t + 1e-9) { E.lo = Infinity; E.to = null; E.way = null; E.fly = null; E.end = undefined; } else {
                    const n = Math.max(1, Math.min(E.way.length / 3, Math.round((t - E.at) / DT) + 1));
                    E.way.length = 3 * n;
                    E.to = { x: E.way[3 * n - 3], z: E.way[3 * n - 2], th: E.way[3 * n - 1], at: E.to.at };
                    E.slip = was[j].slip; E.late = false;
                }
            });
            if (WIN) { for (const L of legs) for (const E of L.ev.slice(-3)) if (E.td > t - 4 * DT) E.cap = null; mark(true); busy = false; }
        },
        force(t, g) { force = force.filter(([q]) => q < t); force.push([t, g]); api.cut(t); },
        names: GA.map((g) => g.name),
        // the leg's own clock at t (its cycles; what a step works out is what holds at its end)
        // (in the step in which he sets off the count begins anew: before and after are not mixed, or all legs twitch for one picture)
        turnOf(L, t) {
            ask(t); const c = chan.get('c'), o = chan.get('off' + L.i), u = clamp(t / DT - 1, 0, len - 1), i = Math.min(len - 2, Math.floor(u + 1e-6)), a = i & M, b = (i + 1) & M;
            if (chan.get('anew')[b]) return c[b] + o[b];
            return c[a] + o[a] + (c[b] + o[b] - c[a] - o[a]) * (u - i);
        },
        // how far a standing foot is through its stand: by the clock, or by how far behind him it lies when the leg comes to its end sooner; from the one to the other without a corner, and 1 only when it lifts
        // (by place it is `mid` of the way through when it lies under him: counted from there alone, the end of a stand ran twice as fast as it should and the toes were whipped off the ground in two pictures)
        stood(L, E, t, count = E.k) { const n = t === E.td ? E.cap : null, z = n ? n.z : api.blend(t), k = L.hind ? 'h' : 'f', m = mix(GA[z.g0].mid?.[k] ?? 0.5, GA[z.g].mid?.[k] ?? 0.5, ss(0, 1, z.w)), a = 1 - ((n ? n.turn : api.turnOf(L, t)) - count) / (n ? n.du : api.at('du' + L.i, t - DT)), b = (1 - m) * (1 - trail(L, E, t, z, -1)); return a <= 0 || b <= 0 ? 1 : 1 - Math.pow(Math.pow(a, -8) + Math.pow(b, -8), -0.125); },
        // a foot at time t: { down, s (share of its stand) or u (share of its flight), x (0..2), from, to, th, far }
        foot(L, t) {
            ask(t); const J = ctx.rough?.jumps.length ? ctx.rough.foot(L, t) : null;
            if (J) return J;
            let q = L.ev.length - 1;
            while (q > 0 && L.ev[q].td > t) q--;
            const E = L.ev[q];
            if (t < E.lo) {
                let x = 0.35;
                if (E.k != null && (api.near('run', t) || api.at('om', t) > 1e-3)) {
                    // (a foot that came down before or after its turn, because he sped up, slowed down or stopped, begins its stand at 0 all the same and ends it at 1: nothing jumps at a landing)
                    const count = E.re != null && t < E.re - (E.eps ?? 0) ? E.kb : E.k, first = E.td > 0 ? Math.min(api.stood(L, E, E.td, count), 0.9) : 0;          // (before the count began anew the old one holds)
                    x = clamp((api.stood(L, E, t, count) - first) / (1 - first), 0, 1);
                    if (E.re != null && t >= E.re - (E.eps ?? 0)) { const q = Math.min(0.16, 0.8 * (E.lo - E.re)); if (t < E.re + q) x = mix(E.xr, x, smoother((t - E.re) / q)); }
                }
                const sideIn = q > 0 ? sideways(L, L.ev[q - 1].p, E.p) : 0, next = E.lo < Infinity && E.way ? sideways(L, E.p, { x: E.way[0], z: E.way[1], th: E.way[2] }) : sideIn;
                const side = told_(E, t, mix(sideIn, next, smoother(x)));
                return { down: true, x, p: E.p, th: E.p.th, u: 0, far: 0, td: E.td, lo: E.lo, sideIn, side };
            }
            let u = clamp((api.turnOf(L, t) - E.b0) / Math.max(E.kk - E.b0, 1e-6), 0, 1);
            if (E.slip) u += E.slip.d * (1 - u) / Math.max(1 - E.slip.r, 1e-3);                          // (see cut())
            if (E.late) u = mix(u, 1, ss(E.end - 0.25, E.end, t));                                      // (set down although its turn had not come: the clock stood still)
            const n = E.way.length / 3, w = clamp((t - E.at) / DT, 0, n - 1), i0 = Math.min(n - 1, Math.floor(w)), i1 = Math.min(n - 1, i0 + 1), h = w - i0, a = (k) => mix(E.way[3 * i0 + k], E.way[3 * i1 + k], h), to = { x: a(0), z: a(1), th: a(2), at: E.to?.at };
            // (xc: where the foot's own curves are. A leg stretched to its end lifts in a hurry: its curves keep the speed they had at lift-off for a moment and fall in with the flight)
            if (E.rush == null) {
                // (d: the share the curves are laid on, the table's: the true one is smaller when he goes fast, and then the stand's end runs quicker over its curve than the flight's beginning)
                const z = api.blend(E.lo), k = L.hind ? 'h' : 'f', d = mix(GA[z.g0].duty[k], GA[z.g].duty[k], ss(0, 1, z.w)), h = 3 * DT, s0 = E.td > 0 ? Math.min(api.stood(L, E, E.td), 0.9) : 0;
                E.rush = Math.max(0, d * (api.stood(L, E, E.lo) - api.stood(L, E, E.lo - h)) / (h * (1 - s0)) - Math.max(api.at('f', E.lo), 0.2) * (1 - d) / Math.max(E.kk - E.b0, 1e-3)) / (1 - d);
            }
            const xc = Math.min(1.999, 1 + u + E.rush * 0.045 * (1 - Math.exp(-(t - E.lo) / 0.045)) * (1 - ss(0.3, 0.95, u)));
            const side = told_(E, t, sideways(L, E.p, to));
            return { down: false, x: 1 + u, xc, u, side, sideIn: side, p: E.p, to, lo: E.lo, end: E.end, far: E.far, th: E.p.th + (to.th - E.p.th) * ss(0.1, 0.9, u) };
        },
    };
    return api;
}

// ================================================================================================================================ 5 A LEG
// two pieces from A to B: the upper r1, the lower r2 (both at rest, in the rest frame), bent about n0 as they are at rest. Returns their turns; miss: how far B lies out of reach
function twoPieces(A, B, r1, r2, n0, body, nk = n0) {
    const l1 = r1.length(), l2 = r2.length(), v = B.clone().sub(A), d0 = v.length(), top = l1 + l2;
    const lim = 0.9985 * top, soft = 0.012 * top;                                               // (a leg comes to its full length softly)
    let d = d0 > lim - soft ? lim - soft * Math.exp(-(d0 - lim + soft) / soft) : d0;
    d = Math.max(d, Math.abs(l1 - l2) * 1.02 + 1e-5);
    v.normalize();
    const nB = nk.clone().applyQuaternion(body), q = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - q * q));
    const side = new V3().crossVectors(v, nB).normalize();
    const K = A.clone().addScaledVector(v, q).addScaledVector(side, h), E = A.clone().addScaledVector(v, d);
    const n1 = new V3().crossVectors(side, v).normalize();
    const basis = (x, n) => { const xx = x.clone().normalize(), nn = n.clone().addScaledVector(xx, -n.dot(xx)).normalize(); return new Q().setFromRotationMatrix(new THREE.Matrix4().makeBasis(xx, new V3().crossVectors(nn, xx), nn)); };
    const D1 = basis(K.clone().sub(A), n1).multiply(basis(r1, n0).invert()), D2 = basis(E.clone().sub(K), n1).multiply(basis(r2, n0).invert());
    return { D1, D2, K, E, miss: d0 - top, open: Math.acos(clamp((l1 * l1 + l2 * l2 - d * d) / (2 * l1 * l2), -1, 1)) };
}

// a hind leg: the hock closes with the stifle (the two are tied by their tendons). How far it closes, radians beyond the stance, when hip and fetlock are d apart: `fold` + cp x (how much the stifle has closed). The more the hock closes the
// wider the stifle must open, so there is exactly one answer: found between its bounds by false position, eight steps
function hockOf(L, d, fold, cp) {
    const l1 = L.r1.length(), a = L.ra, b = L.rb, c = L.rc;
    const far = (f) => { const p = Math.cos(0.92 * f), q = Math.sin(0.92 * f), r = Math.cos(f), s = Math.sin(f), y = a.y + b.y * p + b.z * q + c.y * r + c.z * s, z = a.z - b.y * q + b.z * p - c.y * s + c.z * r; return Math.hypot(a.x + b.x + c.x, y, z); };
    const h = (f) => { const l2 = far(f), k = (l1 * l1 + l2 * l2 - d * d) / (2 * l1 * l2); return f - fold - cp * (L.open0 - Math.acos(clamp(above0(k + 1, 0.004) - 1, -1, 1))); };
    let lo = fold + cp * (L.open0 - Math.PI) - 0.01, hi = fold + cp * L.open0 + 0.01, u = h(lo), v = h(hi), f = lo;
    for (let i = 0, side = 0; i < 12; i++) {
        f = (lo * v - hi * u) / (v - u);
        const w = h(f);
        if (Math.abs(w) < 1e-7) break;
        if (w > 0) { hi = f; v = w; if (side > 0) u *= 0.5; side = 1; } else { lo = f; u = w; if (side < 0) v *= 0.5; side = -1; }
    }
    return f;
}

// ================================================================================================================================ 8 THE CASE
export function quadMotion(bones, seed, group, sp, opts = {}, chains = [], record = null) {
    const root = bones.get('root');
    const rec = record || sp.quad;
    if (!root || !rec) return null;
    const P = root.parent;
    const K = skeletonOf(bones, P), J = (n) => K.get(n);
    const root0 = { p: J('root').p0.clone(), q: J('root').q0.clone() };
    const path = gaitScheduler(group, root0, [], { duty: 0.7, stride: 1, fMin: 0, fMax: 9, lift: 0, walkSpeed: rec.walkSpeed ?? 1.0, turnRate: rec.turnRate ?? 0.7 }, opts);
    path.setFrameNode(P);
    const ctl = path.controls;
    // ------------------------------------------------------------------------------------------------ the legs from the chain records
    const legs = [];
    for (const c of chains) {
        if (c.kind !== 'leg_fore' && c.kind !== 'leg_hind') continue;
        const hind = c.kind === 'leg_hind', sd = c.side, j = c.joints, tr = rec.toes?.[hind ? 'h' : 'f'];
        const L = { name: c.name, key: (hind ? 'H' : 'F') + sd, side: sd === 'L' ? 1 : -1, hind, j: hind ? { up: j[0], low: j[1], ank: j[2], can: j[3], pas: j[4], toe: j[5] } : { blade: j[0], up: j[1], low: j[2], ank: j[3], can: j[4], pas: j[5], toe: j[6] } };
        L.toe2 = tr?.other ? tr.other.replace('*', sd) : null;
        // (a paw: the other toes do as this one does: toes.f.like: ['f_digit2_*_', ...], * the joint's number)
        L.like = (tr?.like || []).map((n) => [0, 1].map((k) => n.replace('*', k) + sd)).filter((p) => K.has(p[0]));
        const p = (n) => J(n).p0;
        L.F0 = p(L.j.pas).clone();
        // the toes' joint of the foot as a whole (between two toes: their middle), the point it rolls over
        L.D0 = L.toe2 && K.has(L.toe2) ? p(L.j.toe).clone().add(p(L.toe2)).multiplyScalar(0.5) : p(L.j.toe).clone();
        L.T0 = new V3(L.D0.x, 0, L.D0.z + (tr?.tip ?? 0.042));
        L.home = new V3(L.T0.x, 0, L.T0.z);
        const so = rec.stand?.[L.key] || [0, 0];
        L.stand = new V3(L.home.x + so[0], 0, L.home.z + so[1]);
        L.r1 = p(L.j.low).clone().sub(p(L.j.up));
        L.ra = p(L.j.ank).clone().sub(p(L.j.low)); L.rb = p(L.j.can).clone().sub(p(L.j.ank)); L.rc = L.F0.clone().sub(p(L.j.can));
        L.n0 = new V3().crossVectors(L.r1, L.ra.clone().add(L.rb).add(L.rc)); L.n0.x = Math.sign(L.n0.x) || 1; L.n0.y = L.n0.z = 0;
        const r2 = L.ra.clone().add(L.rb).add(L.rc);
        L.open0 = L.r1.clone().negate().angleTo(r2);
        // the leg at its full length (a hind leg's hock opens with the stifle)
        const fx = hind ? (rec.hock ?? 0.7) * (L.open0 - Math.PI + 0.10) : 0;
        L.reach = L.r1.length() + L.ra.clone().add(L.rb.clone().applyQuaternion(qx(-0.92 * fx))).add(L.rc.clone().applyQuaternion(qx(-fx))).length();
        L.top = L.j.blade ? p(L.j.blade) : p(L.j.up);
        const q = L.F0.clone().sub(L.top);
        L.lean0 = Math.atan2(-q.z, -q.y);
        // A FOOT THAT STANDS ON ITS WHOLE SOLE (rec.plant: { f: 1, h: 1 }; bear, badger, man): between wrist or ankle and the toes it is one piece whose slope in the world is a curve of its own, `sole` (degrees,
        // 0 flat as he stands, + the heel up), and the leg above it is upper arm and forearm, thigh and shank; wrist and ankle take what is left between the two
        L.plant = rec.plant?.[hind ? 'h' : 'f'] ?? 0;
        L.foot = L.rb.clone().add(L.rc); L.short = L.r1.length() + L.ra.length();
        L.nf = new V3().crossVectors(L.r1, L.ra); L.nf.x = Math.sign(L.nf.x) || 1; L.nf.y = L.nf.z = 0;
        // what the leg stands on for the limb above: the fetlock, or the wrist and ankle of a foot that stands on its whole sole; and how long the straight line from elbow (knee) to there is
        L.G0 = L.plant ? p(L.j.ank).clone() : L.F0.clone(); L.line = L.plant ? L.ra.length() : r2.length(); L.arm = L.ra.length(); L.heel = L.G0.distanceTo(L.T0);
        // THE TOP OF A FORE LEG. The elbow stays at the chest: elbow to foot is ONE line that swings about it, and the elbow goes with the foot only a third of its way; the shoulder blade turns and slides over
        // the ribs and brings the shoulder to where the upper arm needs it. rec.blade: { share: how much of the leg's lean the blade takes (one number, or [forward, back]); go: [forward, back] how much of the foot's way the elbow goes with it, most: [forward, back] never
        // farther than so many forearms; slip: [up, down] how far the blade slides at most, in forearms; low: how much lower than at rest the elbow may come before the heel rises, in forearms }
        if (!hind) {
            // (foldAt: how far the knee is folded when the foot lies so much farther (+) or nearer (-) from the elbow than the straight leg is long; worked out at 65 places)
            const bend = Array.from({ length: 65 }, (_, i) => L.ra.clone().add(L.rb.clone().applyQuaternion(qx(0.56 * i * 0.04))).add(L.rc.clone().applyQuaternion(qx(i * 0.04))).length());
            L.lineAt = (fold) => { const u = clamp(fold / 0.04, 0, 63.999), i = Math.floor(u); return bend[i] + (bend[i + 1] - bend[i]) * (u - i); };
            // (softly toward the straight leg: a fold runs down to nothing like a root there, 42 degrees of wrist in three pictures)
            L.foldAt = (far) => { const d = bend[0] - above0(bend[0] - far, 0.10 * bend[0]); let i = 0; while (i < 63 && bend[i + 1] > d) i++; return 0.04 * (i + clamp((bend[i] - d) / Math.max(bend[i] - bend[i + 1], 1e-9), 0, 1)); };
            const B = rec.blade || {}, b0 = p(L.j.blade), q0 = L.G0.clone().sub(b0);
            Object.assign(L, { B0: b0.clone(), s0: p(L.j.up).clone().sub(b0), E0: p(L.j.low).clone(), leanG: Math.atan2(-q0.z, -q0.y), go: B.go ?? [0.33, 0.24], most: (B.most ?? [0.55, 0.45]).map((v) => v * L.arm), slip: (B.slip ?? [0.14, 0.22]).map((v) => v * L.arm), low: (B.low ?? 0.10) * L.arm, share: Array.isArray(B.share) ? B.share : [B.share ?? 0.42, B.share ?? 0.42], spare: (B.spare ?? 0.10) * L.arm });
            // (arc: how far the elbow follows the circle round its shoulder when it goes forward, 0 to 1; es: from the shoulder to the elbow as he stands, behind and down)
            const es = L.E0.clone().sub(L.B0).sub(L.s0); Object.assign(L, { arc: B.arc ?? 0.8, dip: B.dip ?? 0, es, er: es.y * es.y + es.z * es.z });
        } else {
            // (easy: how long the leg may be from hip to fetlock before the heel rises and the hips give; never less than it is as he stands, or an animal on legs like columns would be set down)
            const all = L.plant ? L.short : L.reach;
            L.easy = Math.max((rec.easyHind ?? 0.968) * all, Math.min(0.995 * all, 1.006 * L.G0.distanceTo(p(L.j.up)))); L.spare = Math.min((rec.spareHind ?? 0.012) * L.easy, Math.max(0.002 * all, 0.998 * all - L.easy));
        }
        L.i = legs.length;
        legs.push(L);
    }
    for (const L of legs) L.mate = legs.findIndex((M) => M.hind === L.hind && M !== L);
    const GA = rec.gaits;
    for (const g of GA) {
        g.span = Math.min(g.stride[0] + g.stride[1] * g.nominal, g.nominal / g.slow);                      // (how far a foot goes in one step at the speed the gait is written for)
        // the foot's own curves. (a foot has weight: it takes its time to roll over the toes, two hundredths of a second for a paw, more for a great hoof, however short the stand is: in a gallop it begins earlier and ends in the air)
        const wide = Math.max(0.016, 0.028 * Math.sqrt(J(legs.find((L) => L.hind).j.up).p0.y) * g.nominal / g.span);
        g.fn = Object.fromEntries(['f', 'h'].map((k) => [k, Object.fromEntries(Object.entries({ ...rec.steps[k], ...(g.steps?.[k] || {}) }).filter(([, v]) => Array.isArray(v)).map(([n, v]) => [n, rounded(v, g.duty[k], wide)]))]));
        const of = (n, k, walk, run) => { const w = ss(0.45, 0.62, g.duty[k]); return g[n]?.[k] ?? [0, 1].map((i) => mix(run[i], walk[i], w)); };
        g.way = { f: of('way', 'f', [0.62, 0.24], [0.12, 0.24]), h: of('way', 'h', [0.30, 0.20], [0.22, 0.26]) };
        const flat = (k) => rec.plant?.[k];
        g.arc = { f: of('arc', 'f', [0.24, 0.80], [0.24, 0.58]), h: flat('h') ? of('arc', 'h', [0.26, 0.76], [0.24, 0.68]) : of('arc', 'h', [0.44, 0.70], [0.42, 0.70]) };
    }
    let ROD = null;
    const RG = roughGround({ ground: opts.ground, legs, rec, GA, wave, long: J(rec.spine.at(-1)).p0.z - J(rec.pelvis ?? 'pelvis').p0.z });
    // (window, passed: the clock keeps its last seconds only; how long a stance had to wait for his last step is found out before those steps are gone)
    const clock = clockOf({ way: path.way, integrate: path.integrate, DT: path.DT }, legs, rec, { seed, rough: RG, window: true, passed: (t) => { for (const e of lists.pose) { if (e.t > t) break; if (e.wait == null) waitOf(e); } }, snap: rec.rodent ? (q, L) => ROD && ROD.G.snap(q, L) : opts.ground ? RG.snap : null, feet: (t, back = 0) => { let v = null, w = null; for (const e of lists.pose) { if (e.t > t) break; w = v; v = e.v; } return stance((back ? w : v) ?? 'stand').feet; },
        // (he sits down, or gets up from it: since when, and how long it takes)
        onHinds: (t) => { if (!rec.hinds) return 0; let v = null; for (const e of lists.pose) { if (e.t > t) break; v = e; } const p = stance(v?.v ?? 'stand'); return p.haunch > 0 || p.upright > 0 ? { sits: p.haunch > 0, takes: v.d } : null; },          // (sitting on his haunches or standing up like a man: whether his hind feet stay where they are, and how long it takes)
        sits: (t) => { let v = null, w = null; for (const e of lists.pose) { if (e.t > t) break; w = v; v = e; } const a = rests(v?.v ?? 'stand'), b = rests(w?.v ?? 'stand'); return a === b ? null : { down: a, since: t - v.t, takes: v.d }; } });
    RG.set(clock, clock.way);

    // ------------------------------------------------------------------------------------------------ what he is told besides the way: a list a channel, each entry eased into from what was before
    const lists = { pose: [], look: [], ears: [], chew: [], lids: [], tail: [], mouth: [], wash: [], snarl: [], tongue: [], hold: [], sniff: [] };
    // one who is laid down joint by joint says in his table how long the whole way takes him at least: laid.takes = [down, up], seconds; half the way half of it. Told less he keeps his own time: in a second his forefeet flew over the ground. He ends his last step first, and told to go while he sits or lies he stands up first, like those who lie down on folded legs
    const LT = rec.laid?.takes ?? null, floored = (v) => (GU ? stance(v).lie > 0 : !!LT && stance(v).laid > 0);
    const timeOf = (from, to, asked) => { if (GU) return GU.time(stance(from).lie, stance(to).lie, asked); const way = LT ? stance(to).laid - stance(from).laid : 0; return LT ? Math.max(asked, Math.abs(way) * LT[way > 0 ? 0 : 1]) : asked; };
    const add = (ch, t, v, o = {}) => { const a = lists[ch]; while (a.length && a.at(-1).t > t) a.pop(); a.push({ t, v, d: ch === 'pose' ? timeOf(a.at(-1)?.v ?? 'stand', v, o.in ?? 0.6) : o.in ?? 0.6 }); if (ch === 'pose') clock.cut(t); cutWool(t); };
    const EARS = { rest: { turn: 0, back: 0, out: 0 }, forward: { turn: -6, back: -6, out: -2 }, side: { turn: 62, back: 14, out: 16 }, back: { turn: 100, back: 78, out: 4 }, droop: { turn: 70, back: 20, out: 48 }, ...(rec.ears || {}) };
    const tell = (t, o) => {
        if (o.pose != null) add('pose', t, o.pose, o);
        if (o.look != null) add('look', t, o.look, o);
        if (o.ears != null) add('ears', t, o.ears, { in: 0.25, ...o });
        if (o.chew != null) add('chew', t, +o.chew, { in: 0.4, ...o });
        if (o.lids != null) add('lids', t, o.lids, { in: 0.2, ...o });
        if (o.tail != null) add('tail', t, o.tail, { in: 0.4, ...o });
        if (o.mouth != null) add('mouth', t, o.mouth, { in: 0.2, ...o });
        if (o.wash != null) add('wash', t, +o.wash, { in: 0.35, ...o });
        if (o.snarl != null) add('snarl', t, o.snarl, { in: 0.25, ...o });
        if (o.tongue != null) add('tongue', t, o.tongue, { in: 0.3, ...o });
        if (o.hold != null) add('hold', t, +o.hold, { in: 0.4, ...o });
        if (o.sniff != null) add('sniff', t, +o.sniff, { in: 0.3, ...o });
        if (o.trunk != null) nose?.say(t, o.trunk, o.in ?? 1.2);
        if (o.gait !== undefined) clock.force(t, o.gait == null ? null : clock.names.indexOf(o.gait));
        if (o.jump != null) { RG.add(t, o.jump); clock.cut(t); cutWool(t); }
    };
    // the value of a numeric channel at t
    const told = (ch, t, zero) => { let v = zero; for (const e of lists[ch]) { if (e.t > t) break; v = v + (e.v - v) * smoother((t - e.t) / Math.max(e.d, 1e-3)); } return v; };
    const told2 = (ch, t) => { let a = 0, b = 0; for (const e of lists[ch]) { if (e.t > t) break; const k = smoother((t - e.t) / Math.max(e.d, 1e-3)); a += (e.v[0] - a) * k; b += (e.v[1] - b) * k; } return [a, b]; };

    // ------------------------------------------------------------------------------------------------ the stances: plain numbers, mixed one into the next
    const NN = rec.neck, noseJ = { p0: new V3(...NN.lips) };                                          // (lips: where they are at rest)
    const seg = NN.joints.map((n, i) => { const a = J(n).p0, b = i + 1 < NN.joints.length ? J(NN.joints[i + 1]).p0 : noseJ.p0; const d = b.clone().sub(a); return { len: d.length(), el: Math.atan2(d.y, d.z) / R }; });
    const NP = seg.length;
    // (a tail bound in a curl, a pig's, is uncurled when it hangs: that is no lift, there his table alone counts)
    const TL_ = (rec.tail || []).map((n) => J(n).p0), curled = TL_.length > 2 && TL_[0].distanceTo(TL_.at(-1)) < 0.75 * TL_.reduce((a, p, i) => a + (i ? p.distanceTo(TL_[i - 1]) : 0), 0);
    const blank = () => ({ tailBends: rec.tailBends ?? (curled ? 170 : 35), hy: 0, fy: 0, hz: 0, pitch: 0, el: seg.map((s) => s.el), yaw: new Array(NP).fill(0), roll: new Array(NP).fill(0), lips: 0, lie: 0, feet: legs.map(() => [0, 0]), tail: new Array(5).fill(0), tailAside: new Array(8).fill(0), belly: 0, calm: 1, jaw: 0, lipCurl: 0, lids: 0, ears: null, earW: 0, bend: 0, sit: 0, laid: 0, wake: 0, snarl: 0, purse: 0, hpitch: 0, fpitch: 0, upright: 0, haunch: 0, rub: 0, T: [0, 0, 0, 0, 0, 0], foot: rec.leap?.flat ?? 0, paw: 0, tailCurl: 0, tailLift: 0, tailRoot: 0, tailGrip: 0, kneeOut: 0 });
    const FEET_ = Math.max(2, ...Object.values(rec.poses || {}).flatMap((q) => Object.values(q?.feet || {}).map((f) => f?.length || 0)));
    const poseOf = (name) => {
        const r = rec.poses?.[name], p = blank();
        if (FEET_ > 2) p.feet = p.feet.map(() => new Array(FEET_).fill(0));
        if (!r) return p;
        for (const k of ['hy', 'fy', 'hz', 'pitch', 'lips', 'lie', 'belly', 'calm', 'jaw', 'lipCurl', 'lids', 'bend', 'sit', 'laid', 'wake', 'snarl', 'purse', 'hpitch', 'fpitch', 'upright', 'haunch', 'rub', 'foot', 'paw', 'T', 'tailCurl', 'tailLift', 'tailRoot', 'tailGrip', 'tailBends', 'kneeOut']) if (r[k] != null) p[k] = r[k];
        if (r.tailBends == null && (r.sit || r.lie || r.upright)) p.tailBends = 170;               // (on the floor: as his table says; part 6, the tail)
        if (r.el) p.el = seg.map((s, i) => (r.el[i] == null ? s.el : r.el[i]));                    // the slope of every piece of the neck, degrees above the horizon, the last one the face
        if (r.turn) p.el = p.el.map((e, i) => e - (r.turn[i] || 0));                               // or how much farther down than at rest
        if (r.yaw) p.yaw = seg.map((_, i) => r.yaw[i] || 0);
        if (r.roll) p.roll = seg.map((_, i) => r.roll[i] || 0);
        if (r.feet) p.feet = legs.map((L) => r.feet[L.key] || [0, 0]);
        // (every foot with as many numbers as any stance gives one: from a stance that lifts a foot to one that does not they were not mixed, but dropped or none at all)
        if (FEET_ > 2) p.feet = p.feet.map((f) => Array.from({ length: FEET_ }, (_, i) => f[i] || 0));
        if (r.tail) p.tail = p.tail.map((_, i) => r.tail[i] || 0);
        if (r.tailAside) p.tailAside = p.tailAside.map((_, i) => r.tailAside[i] || 0);          // (the fox sits with his brush round his feet) degrees every piece is laid aside about the upright, + toward his left; how high it lies stays as `tail` has it
        if (r.ears) { p.ears = r.ears; p.earW = 1; }
        if (rec.leap) p.feet = legs.map((L) => { const f = r.feet?.[L.key] || [0, 0]; return [f[0], f[1], f[2] || 0]; });
        return p;
    };
    const cachePose = new Map();
    const stance = (name) => { if (!cachePose.has(name)) cachePose.set(name, poseOf(name)); return cachePose.get(name); };
    // two stances that both say how the ears stand: from one to the other on the way, not at once
    const mixEars = (x, y, k) => { const e = (z) => ({ ...EARS.rest, ...(typeof z === 'string' ? EARS[z] : z) }), a = e(x), b = e(y); return { turn: mix(a.turn, b.turn, k), back: mix(a.back, b.back, k), out: mix(a.out, b.out, k) }; };
    const mixPose = (a, b, k) => {
        if (k <= 0) return a;
        if (k >= 1) return b;
        const o = {};
        for (const q of Object.keys(a)) {
            const x = a[q], y = b[q];
            o[q] = typeof x === 'number' ? mix(x, y, k) : q === 'ears' ? (x && y ? mixEars(x, y, k) : y || x) : Array.isArray(x) ? x.map((v, i) => (Array.isArray(v) ? v.map((w, j) => mix(w, y[i][j], k)) : mix(v, y[i], k))) : x;
        }
        return o;
    };
    // the trunk begins to sit down when the feet do: told so in the middle of his last steps he first ends the one he is in
    const rests = (v) => { const p = stance(v); return p.sit > 0 || (!!rec.hinds && (p.haunch > 0 || p.upright > 0)); };          // (sitting, or on the hind legs alone: he begins once his last step is done)
    const waitOf = (e) => {
        if (e.wait != null) return e.wait;
        const b = lists.pose[lists.pose.indexOf(e) - 1];
        if (floored(e.v) && !(b && floored(b.v))) { const w = clock.atRest(e.t); return w === Infinity ? 1e9 : (e.wait = w - e.t); }          // (lying down on folded legs: first the last step, then the knees)
        if (!rests(e.v)) return (e.wait = 0);
        if (b && rests(b.v)) return Math.max(0, b.t + waitOf(b) - e.t);                               // (from one rest to the next: at once, or when the first one begins)
        const w = clock.seated(e.t); if (w === Infinity) return 1e9;                                  // (his last steps go on farther than the clock has been worked out)
        return (e.wait = w != null && w - e.t > 0.05 ? w - e.t : 0);
    };
    const poseAt = (t, late = 0) => { let p = stance('stand'); for (const e of lists.pose) { if (e.t + late > t) break; if (floored(e.v) && waitOf(e) > 0) p = mixPose(p, stance('stand'), smoother((t - late - e.t) / 0.8)); p = mixPose(p, stance(e.v), smoother((t - late - e.t - waitOf(e)) / Math.max(e.d, 1e-3))); } return p; };          // (he lies down out of a stand)

    // (does he get up from lying (1), or is he on his way down, or going back the same way (0))
    const rises = (t) => { let r = 0; for (const e of lists.pose) { if (e.t > t) break; e.l0 ??= poseAt(e.t).lie; r = stance(e.v).lie > 0.5 ? (e.l0 < 5e-4 ? 0 : r) : e.l0 > 1 - 5e-4 ? 1 : r; } return r; };
    // ------------------------------------------------------------------------------------------------ the small life that never stops
    const D_ = Array.from({ length: 12 }, (_, k) => drift(seed, 40 + k, [0.11, 0.09, 0.13, 0.17, 0.21, 0.10, 0.15, 0.19, 0.12, 0.23, 0.14, 0.16][k]));
    // events at uneven intervals (a blink, an ear's twitch): how far one is on at t
    const event = (t, key, lo, hi, up, down) => {
        let te = lo * 0.4 + (hi - lo) * hash01(key, seed);
        for (let k = 0; k < 2048 && te <= t; k++) {
            if (t <= te + up + down) { const u = t - te; return { w: u < up ? ss(0, up, u) : 1 - ss(up, up + down, u), k }; }
            te += lo + (hi - lo) * hash01(key * 7919 + k, seed);
        }
        return { w: 0, k: 0 };
    };

    // ================================================================================================================================ 4 THE TRUNK
    const pel0 = J(rec.pelvis ?? 'pelvis').p0, SP = rec.spine, chest0 = J(SP[SP.length - 1]).p0, long = chest0.z - pel0.z;
    // THE BACK GIVES: when hips and chest stand at different heights, neither tips by the whole slope of the line between them: the part `backGives` of it is taken by the spine, most in its middle (BOW: how much of it each joint turns, one on the average, nothing at the two ends)
    const BOW = SP.map((_, i) => (i === SP.length - 1 ? 0 : 1 - Math.cos(TAU * (i + 1) / SP.length))), GIVES = rec.leap ? 0 : rec.backGives ?? 0.5;
    // the trunk's sway from the gait at time t (metres, radians)
    const carriage = (t) => {
        const c = clock.at('c', t), om = clock.at('om', t), B = clock.blend(t), w = ss(0, 1, B.w), g0 = GA[B.g0], g1 = GA[B.g], v = clock.at('v', t);
        const o = { hx: 0, hy: 0, hz: 0, fx: 0, fy: 0, hroll: 0, froll: 0, hyaw: 0, fyaw: 0, hpitch: 0, fpitch: 0, nod: 0 };
        const J_ = RG.jumps.length ? RG.jumpAt(t) : null;
        if (J_?.plan) return RG.carriage(J_, t, o);
        for (const [g, q] of [[g0, 1 - w], [g1, w]]) {
            if (q <= 0) continue;
            const a = om * q * clamp(0.55 + 0.45 * v / g.nominal, 0.4, 1.25);
            for (const k of Object.keys(o)) { const s = wave(g.trunk[k], c) * a; o[k] += /roll|yaw|pitch|nod/.test(k) ? s * R : s; }
            o.fy += om * q * (g.low?.f ?? g.low ?? 0); o.hy += om * q * (g.low?.h ?? g.low ?? 0);              // (low: a number, or { f: the chest, h: the hips })
        }
        return { ...o, c, om, w, g0, g1, v };
    };

    // ------------------------------------------------------------------------------------------------ the top of a fore leg, laid from the ground up: foot, elbow, shoulder, blade (all in the chest's own frame as he stands at rest)
    // g: where the fetlock (the wrist of a flat foot) is; line: how long elbow to there is now (shorter when the knee folds). Returns the blade's turn (radians) and slide, and how far the elbow would have to come down to the foot (low)
    const YZ = (v) => Math.atan2(-v.z, -v.y);
    let chestLow = 0, runs = 0;                                                                    // how much lower than standing the chest is at this moment (metres); whether he runs (0 to 1, by how long a fore foot stands)
    // THE ELBOW'S PLACE AT THE CHEST. x: how far the foot is ahead of its place under him (a flat foot's: how far its toes are: at the end of the stand the wrist rises over them, and the elbow stays where it is)
    function elbowAt(L, g, x = g.z - L.G0.z) {
        const w = 0.12 * L.line, a = 0.5 * (L.go[0] + L.go[1]) * x + 0.5 * (L.go[0] - L.go[1]) * (Math.sqrt(x * x + w * w) - w), go = hold(a, x > 0 ? L.most[0] : L.most[1]);
        // IT SWINGS ON THE UPPER ARM: as he stands it lies behind the shoulder, and going forward it goes down until it is under it. That is the length a leg has more when it stands far ahead: kept at one height,
        // the chest had to fall by it at every landing, 40 mm twice a step in a wolf, and the back rocked like a board
        // (dip: at the far reach of a run the whole blade slides down the ribs with it, so many forearms at the farthest; in a walk the elbow stays at the chest)
        const p = go > 0 ? go * go / (go + 0.06 * L.arm) : 0, z = Math.min(L.es.z + 0.7 * p, 0), r = L.dip && x > 0 ? runs * (x / L.line) ** 2 : 0, drop = (p > 0 && L.es.z < 0 ? L.arc * (Math.sqrt(L.er - z * z) + L.es.y) : 0) + (r ? L.dip * L.arm * 2 * r / (1 + r) : 0);
        // (its height belongs to the ground: when the chest is carried lower than standing, the elbow does not go down with it, swinging or standing)
        return new V3(L.E0.x + 0.28 * (g.x - L.G0.x), L.E0.y + hold(0.85 * chestLow, 0.24 * L.arm) - drop, L.E0.z + go);
    }
    function topOf(L, g, line, x) {
        const E = elbowAt(L, g, x), v = E.clone().sub(g), d = v.length();
        E.copy(g).addScaledVector(v, line / d);                                                      // (the elbow lies on the line from the foot to its place at the chest)
        const l = YZ(g.clone().sub(L.B0)) - L.leanG, sig0 = hold(0.5 * (L.share[0] + L.share[1]) * l + 0.5 * (L.share[1] - L.share[0]) * (Math.sqrt(l * l + 0.004) - 0.0632), 0.46), S0 = L.s0.clone().applyQuaternion(qx(sig0)).add(L.B0), h = S0.clone().sub(E), q = L.r1.length() - h.length();
        const S = S0.clone().addScaledVector(h.normalize(), hold(q, q > 0 ? L.slip[0] : L.slip[1]));  // (the shoulder, so that the upper arm just reaches the elbow: half of what is left the blade turns, the rest it slides)
        const f = g.clone().sub(S), far = f.length(); S.addScaledVector(f, ramp(far - 0.985 * (L.r1.length() + line), 0.03 * line) / far);        // (and never farther from the foot than the whole leg is long: in a tight turn the blade gives the last of it)
        const sig = sig0 + 0.5 * (YZ(S.clone().sub(L.B0)) - YZ(S0.clone().sub(L.B0)));
        return { sig, slide: S.sub(L.s0.clone().applyQuaternion(qx(sig)).add(L.B0)) };
    }

    let last = null;
    const NONE = { f: 0, h: 0 };
    if (rec.rodent) ROD = rodent({ K, J, rec, clock, told, D_, edge: opts.life?.edge });
    const LEAP = rec.leap ? leaper({ K, J, legs, GA, rec, clock, told, told2, D_, event, cyclic, twoPieces, seg, poseAt, land: ROD?.G }) : null; if (LEAP) ROD?.follows?.(LEAP.hipsAt);
    const GU = rec.lying && Object.values(rec.poses ?? {}).some((p) => p?.lie) ? gettingUp({ K, J, rec, legs, long, twoPieces, ground: RG.y }) : null;
    const LAID = rec.laid ? laidDown(K, J, rec, { D_, told2 }) : null, FACE = rec.face ? faceMuscles(K, J, rec, group) : null;
    const nose = rec.nose ? trunkLife(K, rec, { seed, lists, carriageAt: (t) => carriageAt(t), heading: () => Math.atan2(2 * (J('root').D.w * J('root').D.y), 1 - 2 * J('root').D.y ** 2) }) : null;
    // ------------------------------------------------------------------------------------------------ one moment, joint by joint
    function solve(t, wool, bare) {
        K.clear();
        const b = clock.body(t), C = carriage(t), po = poseAt(t), th = b.th;
        const lie = po.lie, up = 1 - lie, sit = rec.sitting ? po.sit : 0, still = (1 - C.om) * po.calm;
        // lying down: first one knee, then the other, the rump still high; then the hind legs fold and he sinks; last he settles on his breast. Getting up is the same way back: the rump first
        const DN = rec.lying, kneel = ss(0.07, 0.33, lie), fall = ss(0.36, 0.84, lie), rest_ = ss(0.52, 0.96, lie);
        const go = GU && lie > 0 && !LEAP ? GU.at(lie, rises(t)) : null;
        const lieY = go ? { f: -DN.f.drop, h: -DN.h.drop } : DN && lie > 0 ? { f: -mix(kneel * DN.kneel, DN.f.drop, rest_), h: -mix(0.03 * kneel, DN.h.drop, fall) } : { f: 0, h: 0 };
        const Dth = qy(th), fwd = new V3(Math.sin(th), 0, Math.cos(th)), left = new V3(Math.cos(th), 0, -Math.sin(th));
        K.set('root', Dth.clone(), new V3(b.x, 0, b.z));
        // ---- how he turns: the spine bends into the curve, the head looks into it first
        const curve = clock.bend(t);
        const breath = Math.sin(TAU * (rec.breath ?? 0.28) * t + 1.1) * (0.6 + 0.4 * still);
        // ON THE HIND LEGS ALONE: `upright` he stands up like a man, `haunch` he sits on his rump, back steep, hind feet before him, forelegs free (rec.hinds.upright, .haunch): the hind feet stay where they
        // stand, the hips go their way over them, the trunk turns up about the hips, the forelegs leave the ground and hang from the chest by angles of their own
        const HL_ = ['upright', 'haunch'].map((n) => ({ w: rec.hinds?.[n] ? po[n] : 0, r: rec.hinds?.[n] })).filter((q) => q.w > 1e-4), hind = HL_.length > 0;
        const hs_ = { pitch: 0, y: 0, z: 0, chest: 0, sole: 0, knee: 0, arm: 0, toe: 0 };
        for (const { w, r } of HL_) {
            hs_.pitch += through(r.way, 1, w); hs_.y += through(r.way, 2, w); hs_.z += through(r.way, 3, w);
            hs_.chest += w * (r.chest ?? 0); hs_.sole += (r.sole ?? 0) * ss(0.55, 1, w); hs_.knee += w * (r.kneeOut ?? 0); hs_.toe += w * (r.toeOut ?? 0); hs_.arm = Math.max(hs_.arm, ss(r.arm.from, r.arm.to, w));
        }
        const armOf = (n) => { let a = 0, s = 0; for (const { w, r } of HL_) { a += w * (r.arm[n] ?? 0); s += w; } return s > 0 ? a / s : 0; };
        const rub = po.rub * Math.sin(TAU * (rec.hinds?.rub ?? 0.9) * t), rub2 = po.rub * Math.sin(TAU * (rec.hinds?.rub ?? 0.9) * 0.5 * t + 0.8);
        // ---- pelvis and chest: heights, sway, roll; the pitch follows from the two heights
        const wx = still * 0.008 * D_[0](t), hx = C.hx + wx, fx = C.fx + wx * 0.8;
        // (uneven ground, a jump: how high chest (f) and hips (h) are carried over the flat ground of their stand, now and at another time)
        const up_ = RG.on ? RG.high(t) : NONE, rise_ = (k, q) => (RG.on ? up_[k] - RG.high(Math.max(0, q))[k] : 0);
        let hy, fy, pitch, Dp, Df;
        const feet = [];
        const LQ = LEAP ? LEAP.solve(t, { b, C, po, th, fwd, left, curve, breath, still }) : null;
        if (LQ) { Dp = LQ.Dp; Df = LQ.Df; feet.push(...LQ.feet); }
        runs = 1 - ss(0.34, 0.5, mix(C.g0.duty.f, C.g1.duty.f, C.w));
        // ---- the feet first: where each one is and how it is turned (nothing of it hangs on the trunk)
        const at = LQ ? [] : legs.map((L) => clock.foot(L, t)), ft = LQ ? [] : legs.map((L) => {
            const F = at[L.i], k = L.hind ? 'h' : 'f', g0 = C.g0, g1 = F.jump?.small ? C.g0 : C.g1;            // (small: the step after a jump's landing goes like a walking one)
            // (a foot that goes sideways is set down and taken up flat: it does not roll over its toes, and the knee folds less)
            const less = (n, side) => 1 - (n === 'fold' ? 0.35 : 0.75) * (side || 0);
            const turnOf_ = (F, C) => {
                const x_ = F.xc ?? F.x, x0 = (g) => { const d = g.duty[k]; return x_ < 1 ? x_ * d : d + (x_ - 1) * (1 - d); }, g0 = C.g0, g1 = F.jump?.small ? C.g0 : C.g1;
                const amp = F.down ? C.om : C.om + (1 - C.om) * 0.6 * Math.min(1, F.far / 0.3) * smoother(F.u / 0.45) * smoother((1 - F.u) / 0.5);
                return { amp, of: (n) => mix(g0.fn[k][n](x0(g0)), g1.fn[k][n](x0(g1)), C.w) * amp * less(n, F.side) * R };
            };
            // (in a jump a foot leaves and lands at once: its turns are the mean over six hundredths of a second, or fetlock and toes would be whipped round in one step)
            const softAt = (t0) => { const S = [-2, -1, 0, 1, 2].map((i) => { const q = Math.max(0, t0 + 0.017 * i); return [[1, 4, 6, 4, 1][i + 2] / 16, turnOf_(clock.foot(L, q), carriage(q))]; }); return (n) => S.reduce((s, [w, q]) => s + w * q.of(n), 0); };
            const own_ = turnOf_(F, C), amp = own_.amp, cur = F.jump ? softAt(t) : own_.of;
            // (quick: 1 in the running gaits, 0 in the walk)
            const lift = mix(g0.lift[k], g1.lift[k], C.w), quick = 1 - ss(0.34, 0.5, mix(g0.duty[k], g1.duty[k], C.w));
            const pf = po.feet[L.i], T = new V3();
            let rise = 0, draw = 0, swerve = 0;                                                   // (in the air: how high the foot is when it passes under the hip; how far the leg is drawn up by now, 0..1; how much of a way aside it has, 0..1)
            if (F.down) T.set(F.p.x, RG.seat(F.p).y, F.p.z); else {
                // (at a run a foot is quick to leave, or the trunk runs away from it: at full speed after an eighth of its flight, a hind foot after a fifth; in a walk a hoofed fore foot gathers speed over almost two thirds of its flight, and passes the other
                // leg late, with the knee folded. gaits[..].way = { f: [a, b], h: .. } the shares of the flight in which it gathers and loses speed; .arc = { f: [up, down], h: .. } the shares in which the leg is drawn up and let down again)
                const u = Math.pow(F.u, mix(g0.hurry?.[k] ?? 1, g1.hurry?.[k] ?? 1, C.w)), far = Math.min(1, F.far / 0.6), over = mix(g0.over ?? 0, g1.over ?? 0, C.w) * far * Math.pow(Math.sin(Math.PI * ss(0.45, 1, u)), 2);
                const two = (n) => [0, 1].map((i) => mix(g0[n][k][i], g1[n][k][i], C.w)), e = way(u, ...two('way')) + over, [ri, fa] = two('arc');
                T.set(mix(F.p.x, F.to.x, e), opts.ground ? RG.base(F, (q) => way(q, ...two('way'))) : 0, mix(F.p.z, F.to.z, e));
                // (in a turn a foot goes round its fellow, not through him: one that stood crossed under him comes back to its own side first and then forward, one that will land across goes forward first and across last)
                const out = L.side * ((F.to.x - F.p.x) * left.x + (F.to.z - F.p.z) * left.z), own = 0.5 + 0.5 * Math.tanh(out / (0.12 * L.line));
                // (aside: how much this step goes sideways only, as on the spot: then the foot leaves at once, for the trunk goes on turning, and it goes round before the one that stands, see below)
                const aside = F.side || 0;
                T.addScaledVector(left, L.side * out * (mix(mix(smoother((u - 0.42) / 0.58), smoother(u / 0.45), own), mix(way(u, 0.40, 0.40), smoother(u / 0.56), own), aside) - e));
                // (to land across, before the one that stands, it goes forward first; coming back from across it goes aside first)
                if (aside > 0) T.addScaledVector(fwd, aside * ((F.to.x - F.p.x) * fwd.x + (F.to.z - F.p.z) * fwd.z) * (mix(smoother(u / 0.5), smoother((u - 0.3) / 0.7), own) - e));
                swerve = Math.min(1, Math.abs(out) / (0.3 * L.line));
                T.addScaledVector(left, L.side * mix(g0.round ?? 0.02, g1.round ?? 0.02, C.w) * far * Math.pow(Math.sin(Math.PI * u), 2));
                // (and it keeps its distance from the one that stands. rec.room = { f: metres, h: metres }: so far apart, middle to middle, two feet of a pair pass)
                const room = rec.room?.[k] ?? 0.17 * L.line, G = at[L.mate];
                if (G?.down && (rec.room?.[k] || aside > 0)) {
                    // (from where the knee of a fore leg passes, long before its foot does, till the foot is past; at a run, where all that is over in five pictures, it goes wide all through its flight)
                    const x = T.x - G.p.x, z = T.z - G.p.z, dx = L.side * (x * left.x + z * left.z), q = (x * fwd.x + z * fwd.z + (L.hind ? 0.05 : 0.45) * L.line) / ((L.hind ? 0.40 : 0.65) * L.line * (1 + 1.5 * quick)), s = 0.15 + 0.2 * quick;
                    // (one that stands crossed behind him goes wider still: its knee is only halfway as far aside as its foot)
                    // (going sideways, on the spot, it is not kept beside its fellow but goes round it: before it when it is to land across, behind it when it comes back from there)
                    if (rec.room?.[k]) T.addScaledVector(left, L.side * (1 - aside) * Math.exp(-(q ** 4)) * above0(room * (L.hind ? 1 : 1 + 0.6 * ss(0, -1.6 * room, dx)) - dx, 0.12 * room) * smoother(u / s) * smoother((1 - u) / s) * smoother(G.x / 0.25) * smoother((1 - G.x) / 0.35));
                    if (aside > 0) {
                        const x1 = T.x - G.p.x, z1 = T.z - G.p.z, dz = x1 * fwd.x + z1 * fwd.z, need = clearOf(room, L.side * (x1 * left.x + z1 * left.z)), over_ = Math.tanh(-out / (0.12 * L.line)), front = 0.5 + 0.5 * Math.tanh(((F.p.x - G.p.x) * fwd.x + (F.p.z - G.p.z) * fwd.z) / (0.3 * room));          // (one that comes back stays on the side where it stood, before the other or behind it)
                        T.addScaledVector(fwd, aside * smoother(u / (over_ > 0 ? 0.3 : 0.14)) * smoother((1 - u) / 0.3) * (over_ > 0 ? over_ * ramp(need - dz, 0.3 * room) : -over_ * (front * ramp(need - dz, 0.3 * room) - (1 - front) * ramp(need + dz, 0.3 * room))));
                    }
                }
                // (a short step is a low one: the first from a stand, a foot set aside)
                rise = lift * Math.pow(Math.min(1, F.far / (0.62 * mix(g0.span, g1.span, C.w))), 0.8); draw = smoother(u / ri) * smoother((1 - u) / fa);
                if (L.plant) T.y += rise * draw;                                                  // (a flat foot is carried on this way; every other one goes as high as its leg is drawn up: under())
            }
            // (floor: the height of the ground this foot passes over; in a jump the ground goes up with the hips, or the leg would hang down to the rock below)
            const floor = F.jump && !F.down ? up_[k] : T.y;
            if (pf[2]) T.y += pf[2];
            // (a fox stops with one forefoot lifted and listens. A stance's foot: [aside, ahead, up, hang, fold]: the paw hangs from the wrist by so many degrees, the hand is folded against the forearm by so many)
            const hang_ = (pf[3] || 0) * R, fold_ = (pf[4] || 0) * R;
            // (sitting on his haunches he shows his soles: the foot stands on its heel)
            const tip_ = L.hind ? hs_.sole * R : 0;
            if (tip_) { const heel = new V3(L.T0.x, 0, J(L.j.ank).p0.z - (rec.hinds.heel ?? 0.04)), e = L.T0.clone().sub(heel); T.add(e.clone().applyQuaternion(qx(tip_)).sub(e).applyQuaternion(qy(F.th))); }
            const lean = RG.tilt(F), Dh = (lean ? lean.multiply(qy(F.th)) : qy(F.th)).multiply(L.plant ? qy(L.side * (rec.toeIn?.[k] ?? 0) * (F.down ? 1 : 0.4 + 0.6 * Math.abs(2 * F.u - 1)) * C.om * R) : new Q()), p = cur('pastern') + tip_ + hang_, q = cur('pad') + tip_ + hang_, so_ = (L.plant ? cur('sole') : 0) + tip_, s_ = rec.toes?.[k]?.sole;
            // the foot on its toes, rolled over their tips by `roll`; G: what the limb above stands on (the fetlock; the wrist or ankle of a flat foot)
            const lay = (roll, at = T, pa = p, qa = q, sa = so_) => {
                const Dpad = Dh.clone().multiply(qx(qa + roll)), Dpas = Dh.clone().multiply(qx(pa + roll)), D = L.D0.clone().sub(L.T0).applyQuaternion(Dpad).add(at);
                // (a foot with a broad flat sole stands on its lowest edge, on the heel when it lands and on the front edge when it lifts, not on one point: toes.f.sole = [metres behind, metres before the point it rolls over])
                // (from the front edge to the heel, 40 cm farther back, without a corner: exact again from six degrees on; the shank had jerked there)
                if (s_) { const a = -(qa + roll), w = a / 0.105; D.y += a > 0 ? s_[0] * Math.sin(w < 1 ? a * w * (2 - w) : a) : -s_[1] * Math.sin(a); }
                const Fp = L.F0.clone().sub(L.D0).applyQuaternion(Dpas).add(D), Ds = L.plant ? Dh.clone().multiply(qx(sa + roll)) : null;
                return { roll, T: at, Dpad, Dpas, D, Fp, Ds, G: L.plant ? Fp.clone().sub(L.foot.clone().applyQuaternion(Ds)) : Fp };
            };
            // (how a foot will stand under him, or has stood, at the moment it lands: the trunk comes down to it in time and rises out of it slowly. landing: how much of that need holds now)
            const landing = F.down ? (F.td > 0 ? 1 - ss(0, 0.6, F.x) : 0) : ss(0.3, 1, F.u);
            let land = null;
            if (landing > 0) { const tl = F.down ? F.td : F.end ?? t + 0.3 * (1 - F.u), z = clock.body(tl), to = F.down ? F.p : F.to, first = F.jump ? softAt(tl) : (n) => mix(g0.fn[k][n](0), g1.fn[k][n](0), C.w) * C.om * less(n, F.sideIn) * R; land = lay(0, new V3(to.x - z.x + b.x, RG.seat(to).y + rise_(k, tl), to.z - z.z + b.z), first('pastern'), first('pad'), L.plant ? first('sole') : 0); }
            // (and as it stood when it left the ground: its heel's roll and its pull at the trunk run out from there. A foot that is in the air already does not pull)
            let gone = null;
            if (!F.down && F.x < 1.4) {
                const f = clock.at('f', F.lo), was = (dt) => {                                    // (the foot dt seconds before it left, as the trunk stood to it then)
                    const z = clock.body(F.lo - dt), at = new V3(F.p.x - z.x + b.x, RG.seat(F.p).y + rise_(k, F.lo - dt), F.p.z - z.z + b.z), val = F.jump ? softAt(F.lo - dt) : (n) => mix(g0.fn[k][n](g0.duty[k] - dt * f), g1.fn[k][n](g1.duty[k] - dt * f), C.w) * C.om * less(n, F.side) * R, pa = val('pastern'), qa = val('pad'), sa = L.plant ? val('sole') : 0;
                    return { T: at, fold: L.hind ? 0 : val('fold'), dt, flat: lay(0, at, pa, qa, sa), lay: (roll) => lay(roll, at, pa, qa, sa) };
                };
                gone = was(0); if (L.hind || L.plant) gone.before = was(0.012);
                gone.fold1 = L.hind ? 0 : F.jump ? softAt(F.lo + 0.03 * (F.end - F.lo))('fold') : mix(g0.fn[k].fold(g0.duty[k] + 0.03 * (1 - g0.duty[k])), g1.fn[k].fold(g1.duty[k] + 0.03 * (1 - g1.duty[k])), C.w) * C.om * less('fold', F.side) * R;
            }
            // (how high the fetlock of a hind foot must be when it passes under the hip: the foot hangs on its toe then)
            let hang = 0;
            if (!F.down && L.hind && !L.plant) { const mid = (n) => mix(g0.fn[k][n](g0.duty[k] + 0.42 * (1 - g0.duty[k])), g1.fn[k][n](g1.duty[k] + 0.42 * (1 - g1.duty[k])), C.w) * amp * R; hang = Math.max(L.F0.y, lay(0, new V3(), mid('pastern'), mid('pad'), 0).G.y) + 0.7 * rise; }
            return { L, F, k, T, lay, land, landing, gone, quick, swerve, rise, draw, hang: hang + floor, flat: lay(0), load: F.down ? mix(1, Math.pow(Math.sin(Math.PI * clamp(F.x, 0, 1)), 0.7), C.om) : rec.toes?.soft ? (1 - C.om) * (1 - ss(0, 0.35, F.u) + ss(0.70, 1, F.u)) : 0, fold: cur('fold') + fold_, late: (F.down ? ss(0.42, 0.85, F.x) : 1 - ss(1, 1.35, F.x)) * (1 - ss(0, 0.1, lie)) * (hind && L.hind && F.down ? 1 - ss(0, 0.35, Math.max(...HL_.map((q) => q.w))) : 1), pulls: F.down ? ss(0.05, 0.45, F.x) : 1 - ss(1, 1.35, F.x) };
        });
        // ---- a foot under the trunk as it stands now. THE HEEL RISES as the leg is stretched behind him: by as much as the leg would else be too short, softly from the middle of the stand on, but never farther than it helps (toe tip, fetlock
        // and hip in one line); in the air that goes over into the foot's own turn. lack: what is still missing after that (metres)
        const hung = (L) => {
            const bl = L.hind ? null : J(L.j.blade), pa = bl ? K.list[bl.parent] : null, at = bl ? bl.off.clone().applyQuaternion(pa.D).add(pa.p) : K.place(K.at.get(L.j.up)).p.clone(), un = bl ? Df.clone().invert() : null;
            const seen = (G) => G.clone().sub(at).applyQuaternion(un).add(L.B0);
            const ahead = (T) => (L.plant ? seen(T).z - L.T0.z : undefined);
            // (ask: how much farther a foot is from hip or elbow than the leg gives easily)
            return { bl, at, seen, ahead, ask: (A) => { if (L.hind) return A.G.distanceTo(at) - L.easy; const g = seen(A.G); return elbowAt(L, g, ahead(A.T)).distanceTo(g) - L.line - L.low; } };
        };
        const under = (f) => {
            const { L } = f, { bl, at, seen, ask, ahead } = hung(L);
            // (a fore leg on its toes needs no more of it than its own curve gives: there the elbow has room to give)
            const bends = bl && !L.plant, heel = (A, T) => {
                if (bends) return 0;
                const top_ = bl ? new V3(L.E0.x, L.E0.y, L.E0.z).sub(L.B0).applyQuaternion(Df).add(at) : at, u = A.G.clone().sub(T), w = top_.clone().sub(T), n = left, z = (v) => v.z * n.x - v.x * n.z, turn = Math.atan2(u.y * z(w) - z(u) * w.y, u.y * w.y + z(u) * z(w));      // (how far the heel can still rise till it stands under the hip)
                const best = above0(turn, 0.08), gain = u.length() * Math.sin(Math.min(best, 1.4));
                // (at a run it begins to rise sooner, to the same end: there the leg comes to its length within two pictures)
                const e = (0.05 + 0.16 * f.quick) * L.line, x = ramp(ask(A) + 0.5 * e - 0.025 * L.line, e) / Math.max(gain, 1e-4);
                return x / Math.hypot(1, x / (0.85 * best));
            };
            if (f.F.down) { const A = f.late > 0 ? f.lay(f.late * heel(f.flat, f.T)) : f.flat; return { ...A, T: f.T, seen, ahead, fold: f.fold, lack: ask(A) }; }
            // A FOOT IN THE AIR HANGS FROM THE TRUNK, NOT FROM THE GROUND. Its way ahead is given (T, as if it went along the ground); how high it goes follows from how long the leg is at that moment: a fore leg by the fold of its knee (the table's curve), a hind leg by
            // how far it is drawn up. So every joint swings on a curve of its own and none has to hurry after the foot; only at the two ends the ground says how long the leg is
            let roll = 0, lack = -1, off = 0, falls = 0, from = 0, on = 0;
            // (off: how much farther than the leg is long the foot was from the elbow's place when it left the ground; falls: how fast the folding knee was drawing the elbow down then; from: how long a hind leg was then, and what it still
            // stretches by the speed it had. before: the same foot a moment earlier: heel and leg run out from the ground at the speed they had there)
            if (f.gone && f.late > 0) {
                if (bends) { lack = ask(f.gone.flat); const a = L.lineAt(f.gone.fold); off = L.line + L.low + lack - a; falls = Math.max(0, (a - L.lineAt(f.gone.fold1)) / 0.03); }
                const q = f.gone.before, r = bends ? 0 : heel(f.gone.flat, f.gone.T), r1 = bends ? 0 : heel(q.flat, q.T), s = t - f.F.lo, run = bends ? 0 : s * Math.exp(-s / (2 * q.dt)) / q.dt;
                // (on: its pull at the trunk runs out the same way, or the hips, sinking after it, stopped in one step when it left)
                if (!bends) { roll = f.late * r + (r - r1) * run; lack = ask(r ? f.gone.lay(r) : f.gone.flat); on = (lack - ask(r1 ? q.lay(r1) : q.flat)) * run; }
                if (L.hind) { const l = L.easy + lack + on; from = l - ramp(l - 0.972 * L.reach, 0.03 * L.reach); }        // (the trunk rises after the foot has left: never longer than its bones)
            }
            const A = roll ? f.lay(roll) : f.flat, u = f.F.u, w = smoother(u / 0.32) * smoother((1 - u) / 0.52), clear = 0.3 * f.rise * w;
            // (lim: from which distance from elbow or hip on the foot is held back, softly over the next e: as far as a standing one comes, and where it left the ground or will come down farther away than that, from there. So the leg gives
            // already before it lands, and never goes beyond its bones)
            // (a hind leg that will come down folded comes in folded: stretched out after its place in the air, it would close with a knock at the landing)
            const base = (bl ? L.line + L.low : L.easy) + L.spare - 0.04 * L.line, own = bl ? L.line + L.low : L.easy, will = f.land ? own + ask(f.land) - base : 0;
            let lim = base + (f.gone ? Math.max(0, own + lack - base) * (1 - ss(0, 0.4, u)) : 0) + (will > 0 ? will : bl ? 0 : Math.min(0, will + 0.05 * own)) * ss(0.5, 1, u);
            let e = bl ? 0.08 * L.line : clamp(2 * (0.992 * L.reach - lim), 0.01 * L.line, 0.08 * L.line);
            // (at a run the trunk comes on so fast that a leg held back only over its last hundredths stops with a knock: there it is held from farther off, to the same end, but never so early that the foot could not lie where it left the ground or comes down)
            if (f.quick > 0) { const need = Math.max(f.land ? (base + will) * ss(0.5, 1, u) : 0, f.gone ? (own + lack) * (1 - ss(0, 0.4, u)) : 0), more = f.quick * Math.min(0.16 * L.line, 2 * Math.max(0, lim - need)); e += more; lim -= 0.5 * more; }
            // (out of a jump he comes down on legs that are not quite stretched: a straight one would close with a knock)
            const bent_ = f.F.jump && !f.F.jump.small && !bl ? ss(0.35, 0.65, u) : 0;
            if (bent_) { lim = mix(lim, Math.min(lim, 0.90 * L.reach), bent_); e = mix(e, 0.10 * L.line, bent_); }
            let G = A.G, fold = f.fold;
            for (let i = 0; i < (bl ? 2 : 1); i++) {
                // (near: how far it is to the way along the ground, but never beyond that limit)
                const top = bl ? elbowAt(L, seen(G), L.plant ? ahead(A.T.clone().add(G).sub(A.G)) : undefined).sub(L.B0).applyQuaternion(Df).add(at) : at, v = A.G.clone().sub(top), d = v.length(), tall = Math.max(top.y - A.G.y, 0.3 * L.line), near = d - ramp(d - lim, e);
                let to;
                if (L.plant) to = near - w * above0(near - (bl ? L.line : L.easy), 0.03 * L.line);
                else if (bl) {
                    // (folded at least so far that the toe is clear of the ground; the foot goes up by what the knee folds, the elbow comes back to its place softly, and toward the landing the ground takes over)
                    // (in the first steps from a stand, and in a turn, the one comes on while the other goes: a wider passing over, or the wrist dips between them)
                    // (over uneven ground that holds almost to the landing: a foot that comes down over an edge must not hang below it)
                    // (the sow, coming up from rooting, steps while her breast is still low; the leg, let out to its own length, put its toes 45 mm into the ground for three pictures. rec.lowStep: 1: in steps out of a stand it is held clear of flat ground, too)
                    const over_ = opts.ground && !f.F.jump ? smoother(u / 0.32) * smoother((1 - u) / 0.42) : rec.lowStep && !f.F.jump ? mix(smoother(u / 0.32) * smoother((1 - u) / 0.42), w, C.om) : w;
                    const more = above0(L.foldAt(d * (1 - clear / tall)) - f.fold, 0.15 + 0.35 * Math.max(1 - C.om, f.swerve));
                    fold = f.fold + over_ * (opts.ground && !f.F.jump ? hold(more, 0.5) : more);          // (uphill a low-legged animal's wrist had folded as far as it goes and sprung open again: a part of it is the elbow's)
                    to = mix(near, L.lineAt(fold) + off * (1 - smoother(u / 0.38)) + falls * u * Math.exp(-u / 0.08) * (1 - ss(0.2, 0.4, u)), smoother((1 - u) / 0.34));
                    if (opts.ground) to = near - above0(near - to, 0.05 * u * (1 - u));
                    else if (rec.lowStep) to = mix(near - above0(near - to, 0.05 * u * (1 - u)), to, C.om);
                }
                else {
                    // (from nearly straight to as short as it is when it passes under the hip with the foot `rise` off the ground, and back; by its angle, not by its length: near the straight leg a little length is much of an angle)
                    const m = 1.004 * L.reach, bent = (x) => Math.asin(clamp(x / m, 0, 1)), a = bent(mix(0.985 * L.easy, from || 0.985 * L.easy, 1 - ss(0.15, 0.4, u))), free = m * Math.sin(mix(a, Math.min(a, bent(top.y - f.hang)), f.draw)), over = near * (1 - clear / tall);
                    to = mix(near, over - ramp(over - free, 0.06 * L.line), smoother((1 - u) / 0.52));
                    if (opts.ground) to = near - above0(near - to, 0.05 * u * (1 - u));
                }
                G = top.clone().addScaledVector(v, to / d);
            }
            const v = G.clone().sub(A.G);
            return { ...A, Fp: A.Fp.clone().add(v), G, T: f.T.clone().add(v), seen, ahead, fold, lack: lack + on };
        };
        // (lying, the trunk rests on folded legs: it is set down on them, looked at and set down again)
        let li = lie;                                                         // (how far he lies in this look; with `go` the first looks are at him as he will lie)
        const folds = (L) => (!DN || li <= 0 ? 0 : L.hind ? ss(0.36, 0.84, li) : ss(0.01, 0.19, li - (L.side < 0 ? 0.08 : 0)));             // (how far a leg has folded for it)
        const tried = { f: [0, 0], h: [0, 0] };                              // (what the last look found under the ground there, and how far he was lifted for it)
        for (let pass = LQ ? 5 : lie > 0 && DN ? 0 : 4; pass < 5; pass++) {
            const way = go && pass === 4 ? go : null; if (go) li = pass < 4 ? 1 : 0; if (way) Object.assign(lieY, way.heights());
            // THE TRUNK GIVES WAY: where a leg would be too short, landing, lifting or in a turn, hips and chest sink softly by what is missing (the second round); a standing leg is never pulled off its place nor out to its last millimetre
            let sink = [0, 0];
            const gives = (1 - ss(0, 0.08, go ? 1 - (1 - lie) * (way ? 1 : 0) : lie)) * (1 - ss(0, 0.08, sit)) * (hind ? 1 - ss(0, 0.15, Math.max(...HL_.map((q) => q.w))) : 1);
            for (let round = 0; round < 2; round++) {
            hy = C.hy + po.hy + lieY.h - sink[1] + up_.h, fy = C.fy + po.fy + lieY.f + 0.0012 * breath * up - sink[0] + up_.f;
            pitch = Math.atan2(hy - fy, long) + po.pitch * R + C.hpitch;
            // sitting (dog, cat, bear): the rump goes down until the skin under the seat bone touches the ground; how steep the back then stands follows from the two heights
            if (sit > 0) {
                const s0 = new V3(...rec.sitting.seat).sub(pel0), hs = (q) => -pel0.y - s0.clone().applyQuaternion(qx(q + po.hpitch * R)).y;
                // (how he stands and how he sits are two fixed ends; between them he goes by the SLOPE of his back, and the hips' height follows from it. Sought anew at every height, the slope has two answers half way, and the rump leaps when he gets up)
                const own_ = po.pitch * R + C.hpitch, h0 = hy, q0 = pitch, high = (q) => fy + long * Math.sin(q - own_);
                let q1 = q0, h1 = h0;
                for (let it = 0; it < 8; it++) { h1 = hs(q1); q1 = Math.asin(clamp((h1 - fy) / long, -0.98, 0.98)) + own_; }
                pitch = mix(q0, q1, sit); hy = high(pitch) + mix(h0 - high(q0), h1 - high(q1), sit);
            }
            // (bow: what the back takes of the slope that his step makes; the slope of a stance stays as the stance has it)
            const bow = (GIVES && mix(C.g0.backGives ?? GIVES, C.g1.backGives ?? GIVES, C.w)) * gives * Math.atan2(C.hy - sink[1] - C.fy + sink[0], long) + (way ? way.bow * Math.atan2(lieY.h - lieY.f, long) : 0);
            Dp = qy(th + C.hyaw).multiply(qx(pitch - bow + po.hpitch * R)).multiply(qz(C.hroll + still * 0.010 * D_[1](t)));
            Df = qy(th + C.fyaw + 0.40 * curve + po.bend * R).multiply(qx(pitch - bow + C.fpitch - C.hpitch + po.fpitch * R)).multiply(qz(C.froll + still * 0.007 * D_[2](t) - 0.10 * curve * C.om));
            const sh = new V3().addScaledVector(left, hx).addScaledVector(fwd, C.hz + po.hz); sh.y += hy;
            if (hind) {
                const a = pitch + hs_.pitch * R + 0.05 * rub, hip = J(legs.find((L) => L.hind).j.up).p0, off = new V3(0, pel0.y - hip.y, pel0.z - hip.z);
                Dp = qy(th + C.hyaw + 0.06 * rub2).multiply(qx(a)).multiply(qz(C.hroll + still * 0.010 * D_[1](t) + 0.05 * rub2));
                Df = qy(th + C.fyaw + po.bend * R - 0.05 * rub2).multiply(qx(a + (hs_.chest + po.fpitch) * R)).multiply(qz(C.froll + still * 0.012 * D_[2](t) - 0.06 * rub2));
                const q = off.clone().applyQuaternion(qx(a)).sub(off);
                sh.addScaledVector(fwd, q.z + hs_.z); sh.y += q.y + hs_.y + 0.045 * rub; sh.addScaledVector(left, 0.03 * rub2);
            }
            K.set(rec.pelvis ?? 'pelvis', Dp, sh);
            const SW0 = rec.spineShare || [0.10, 0.26, 0.46, 0.68, 0.90, 1.0], S0 = C.g0.spineShare || SW0, S1 = C.g1.spineShare || SW0, SW = SW0.map((_, i) => mix(S0[i], S1[i], C.w));       // (a gait may say where the back bends: in a leap it is the loin)
            SP.forEach((n, i) => { const D = Dp.clone().slerp(Df, SW[i] ?? 1); K.set(n, bow && BOW[i] ? D.multiply(qx(bow * BOW[i])) : D); });
            if (go) {
                // (lying down and getting up: the breast is where its forelegs need it, the hips come after it)
                sh.addScaledVector(fwd, go.holds * (chest0.z + (way ? go.z : go.lain) - J(SP[SP.length - 1]).p.clone().sub(new V3(b.x, 0, b.z)).dot(fwd)));
                K.set(rec.pelvis ?? 'pelvis', Dp, sh);
                SP.forEach((n, i) => { const D = Dp.clone().slerp(Df, SW[i] ?? 1); K.set(n, bow && BOW[i] ? D.multiply(qx(bow * BOW[i])) : D); });
            }
            if (sit > 0) {
                // (the chest stays over the planted forelegs: the hips come forward under him)
                const e = J(SP[SP.length - 1]);
                sh.addScaledVector(fwd, sit * (chest0.z - (rec.sitting.back ?? 0) - e.p.clone().sub(new V3(b.x, 0, b.z)).dot(fwd)));
                K.set(rec.pelvis ?? 'pelvis', Dp, sh);
                SP.forEach((n, i) => K.set(n, Dp.clone().slerp(Df, SW[i] ?? 1)));
            }
            // the chest stands where its own legs carry it: what the turning pelvis would swing it aside, up or down is taken back along the spine
            {
                const e = J(SP[SP.length - 1]), side = fx + long * 0.22 * curve + long * 0.4 * Math.sin(po.bend * R), want = new V3(b.x, chest0.y + fy, b.z).addScaledVector(left, side), d = e.p.clone().sub(want);
                const fix = new V3(0, -d.y * (hind ? 1 - ss(0, 0.12, hs_.arm + Math.max(0, ...HL_.map((q) => q.w))) : 1), 0).addScaledVector(left, -d.dot(left) * (1 - hs_.arm));
                for (const n of SP) { J(n).shift = fix.clone().multiplyScalar(1 / SP.length); K.place(K.at.get(n)); }
            }
            chestLow = (chest0.y + up_.f - J(SP[SP.length - 1]).p.y) * gives;
            if (round || gives <= 0) break;
            const want = [0, 0];
            for (const f of ft) {
                // (need: softly from far below on, and truly nothing where the leg is quite at ease)
                const i = f.L.hind ? 1 : 0, e = 0.03 * f.L.line, need = (x) => above0(x, e) * ss(-4 * e, -1.5 * e, x);
                if (f.pulls > 0) { f.now = under(f); want[i] += Math.pow(f.pulls * need(f.now.lack - f.L.spare), 4); }
                if (f.land) want[i] += Math.pow(f.landing * need(hung(f.L).ask(f.land) - f.L.spare), 4);
            }
            sink = want.map((v) => gives * 1.1 * Math.pow(v, 0.25));
            // (nobody asks: the trunk stands where it is, and what was worked out for the legs holds)
            if (sink[0] + sink[1] < 2e-5) break;
            for (const f of ft) f.now = null;
            }
            // ================================================================ the legs
            feet.length = 0;
            for (const f of ft) {
                const { L, F, k, T, load } = f, A_ = f.now ?? under(f), { roll, Dpad, Dpas, Fp, Ds, G, seen } = A_;
                let miss = 0, open = L.open0, fold = A_.fold;
            // (swinging through, the knee points a little outward and the foot passes close by the standing leg)
            const nk = F.down ? (L.hind && hs_.knee ? L.n0.clone().applyAxisAngle(YAX, L.side * hs_.knee * R) : L.n0) : L.n0.clone().applyAxisAngle(YAX, L.side * (rec.kneeOut ?? 9) * R * Math.min(1, F.far / 0.6) * Math.pow(Math.sin(Math.PI * F.u), 2) + (L.hind ? L.side * hs_.knee * R : 0));          // (sitting down on his haunches, the knee IS LED OUT IN THE AIR TOO)
                const j = L.j;
                // (a folded leg: the angles of kneeling, then those of lying; the left knee goes down a little before the right. A hind leg folds over the same stretch in which the hips come down (fall): folded later it was half stretched while they lay low already, reached 30 cm into the ground, and the ram's rump was thrown up by as much)
                const lw = folds(L), a_ = DN && lw > 0 ? DN[k] : null, b_ = a_ && !L.hind ? DN.fKneel : a_;
                const flex = a_ ? Object.fromEntries(Object.keys(a_).map((n) => [n, mix(b_[n] ?? 0, a_[n], L.hind ? 1 : ss(0.40, 0.92, li))])) : null; let G_ = null;
                if (!L.hind) {
                    // the knee folds in the air only; elbow, shoulder and blade follow from where the foot is (topOf)
                    const fa = 0.56 * fold, r2 = L.ra.clone().add(L.rb.clone().applyQuaternion(qx(fa))).add(L.rc.clone().applyQuaternion(qx(fold)));
                    const top_ = topOf(L, seen(G), L.plant ? L.line : r2.length(), A_.ahead(A_.T)), slide = top_.slide.applyQuaternion(Df).multiplyScalar((1 - lw) * (1 - hs_.arm) * (way ? 1 - way.blade : 1));
                    let Db = Df.clone().multiply(qx(top_.sig));
                    if (flex) Db = Db.slerp(Df.clone().multiply(qx(flex.blade * R)), lw);
                    if (way) Db = Db.slerp(Df.clone().multiply(qx(way.bladeAt * R)), way.blade);
                    K.set(j.blade, Db, slide);
                    const H = K.place(K.at.get(j.up)).p.clone();
                    const W = twoPieces(H, Fp, L.r1, r2, L.n0, Df, nk);
                    miss = W.miss; open = W.open;
                    const lat = new V3(1, 0, 0).applyQuaternion(W.D2), turn = (a) => new Q().setFromAxisAngle(lat, a).multiply(W.D2);
                    let Du = W.D1, Dl = W.D2, Da = turn(fa), Dc = turn(fold), D5 = Dpas, D6 = Dpad;
                    if (L.plant) {
                        // (the wrist takes 62 hundredths of the bend between forearm and foot, so where it must be hangs on how the forearm lies: solved, looked at, solved again, or the standing paw slides)
                        const eased_ = (w) => { if (!hind) return w; const v = w.clone().sub(H), d = v.length(), m = L.r1.length() + L.ra.length(); return H.clone().addScaledVector(v, 1 - ramp(d - 0.90 * m, 0.10 * m) * ss(0, 0.12, Math.max(...HL_.map((q) => q.w))) / d); };          // (rising on his hind legs: the paw lets go of the ground before the leg is quite straight)
                        let V, w = eased_(Fp.clone().sub(L.foot.clone().applyQuaternion(Ds))); const nq = nk.clone().multiplyScalar(Math.sign(nk.x * L.nf.x) || 1), rc = L.rc.clone().applyQuaternion(Ds);
                        for (let i = 0; i < 3; i++) { V = twoPieces(H, w, L.r1, L.ra, L.nf, Df, nq); Da = V.D2.clone().slerp(Ds, 0.62); w = eased_(Fp.clone().sub(rc).sub(L.rb.clone().applyQuaternion(Da))); }
                        Du = V.D1; Dl = V.D2; Dc = Ds.clone(); miss = V.miss; open = V.open;
                    }
                    if (hs_.arm > 0) {
                        // (free of the ground: the arm hangs from the chest; the left one lets go a little earlier)
                        const w = ss(L.side > 0 ? 0 : 0.10, L.side > 0 ? 0.90 : 1, hs_.arm), sway = 3.0 * D_[8](t * 1.3 + 2 * L.i) + 5 * rub2, o = (n) => Df.clone().multiply(qy(L.side * armOf('in') * R)).multiply(qz(L.side * armOf('out') * R)).multiply(qx((armOf(n) + sway) * R));
                        K.set(j.blade, K.place(K.at.get(j.blade)).D.clone().slerp(Df.clone().multiply(qx(armOf('blade') * R)), w), slide);
                        Du = Du.clone().slerp(o('up'), w); Dl = Dl.clone().slerp(o('low'), w); Da = Da.clone().slerp(o('ank'), w); Dc = Dc.clone().slerp(o('can'), w); D5 = D5.clone().slerp(o('pas'), w); D6 = D6.clone().slerp(o('toe'), w); miss *= 1 - w;
                    }
                    if (way) { G_ = way.fore(L, { H, Df, G: F.down ? Fp : f.flat.Fp.clone().add(new V3(0, f.rise * f.draw, 0)), D5, D6, std: [Du, Dl, Da, Dc, D5, D6] }); [Du, Dl, Da, Dc, D5, D6] = G_.D; }
                    if (flex) { const o = (a, z = 0) => Df.clone().multiply(qz(z * R * L.side)).multiply(qx(a * R)); Du = Du.clone().slerp(o(flex.up, flex.out), lw); Dl = Dl.clone().slerp(o(flex.low, flex.out), lw); Da = Da.slerp(o(0.5 * (flex.low + flex.can), flex.out), lw); Dc = Dc.slerp(o(flex.can, flex.out), lw); D5 = D5.clone().slerp(o(flex.pas, flex.out), lw); D6 = D6.clone().slerp(o(flex.toe, flex.out), lw); if (GU?.belly) [Du, Dl, Da, Dc, D5, D6] = GU.touch(L, H, [Du, Dl, Da, Dc, D5, D6], Df); }
                    K.set(j.up, Du); K.set(j.low, Dl); K.set(j.ank, Da); K.set(j.can, Dc);
                    if (flex) { [Dc, D5, D6] = above(L, Dc, D5, D6, ss(0, 0.4, lw)); K.set(j.can, Dc); }
                    K.set(j.pas, D5); for (const [n] of L.like) K.set(n, D5); toes(L, D6, load * (1 - lw) * (G_ ? G_.stands : 1));
                    if (hs_.arm > 0 && po.haunch > 0) {
                        // (A FREE ARM KEEPS CLEAR OF THE GROUND on its way: no joint of the paw lower than when he stands on it: the wrist goes up, the elbow folds on its own side, the paw keeps the way it lies)
                        const foot = [j.pas, ...L.like.map(([n]) => n)].flatMap((n) => { const a = J(n), out = [a]; for (const b of K.list) if (out.includes(K.list[b.parent])) out.push(b); return out; });
                        const arc_ = 0.16 * L.line * Math.pow(Math.sin(Math.PI * clamp(hs_.arm / 0.85, 0, 1)), 2);          // (and it does not drag over the ground either: it swings in an arc)
                        for (let turn = 0; turn < 2; turn++) {
                            let d = -1; for (const n of [j.up, j.low, j.ank, j.can]) K.place(K.at.get(n)); for (const q of foot) { K.place(K.at.get(q.name)); d = Math.max(d, arc_ + 0.92 * q.p0.y - (q.p.y - RG.y(q.p.x, q.p.z))); }
                            const e_ = 0.08 * L.line, need = 0.5 * (d + Math.sqrt(d * d + e_ * e_)) * ss(0, 0.08, hs_.arm) * ss(0, 0.3, po.haunch); if (need < 2e-4) break;          // (e_: so softly it comes off the ground and down to it)
                            const S_ = J(j.up).p.clone(), E_ = J(j.low).p.clone(), C_ = J(j.ank).p.clone(), C1 = C_.clone().add(new V3(0, need, 0)), u_ = E_.clone().sub(S_), v_ = C_.clone().sub(E_), l1 = u_.length(), l2 = v_.length(), n_ = C1.clone().sub(S_), far = clamp(n_.length(), Math.abs(l1 - l2) * 1.02 + 1e-4, (l1 + l2) * 0.999); n_.normalize();
                            const o_ = u_.clone().addScaledVector(n_, -u_.dot(n_)).normalize(), x_ = (l1 * l1 - l2 * l2 + far * far) / (2 * far), E1 = S_.clone().addScaledVector(n_, x_).addScaledVector(o_, Math.sqrt(Math.max(0, l1 * l1 - x_ * x_))), to_ = S_.clone().addScaledVector(n_, far);
                            K.set(j.up, new Q().setFromUnitVectors(u_.normalize(), E1.clone().sub(S_).normalize()).multiply(J(j.up).D)); K.set(j.low, new Q().setFromUnitVectors(v_.normalize(), to_.clone().sub(E1).normalize()).multiply(J(j.low).D));
                        }
                    }
                } else {
                    const H = K.place(K.at.get(j.up)).p.clone(), f = hockOf(L, Fp.distanceTo(H), fold, rec.hock ?? 0.7), r2 = L.ra.clone().add(L.rb.clone().applyQuaternion(qx(-0.92 * f))).add(L.rc.clone().applyQuaternion(qx(-f)));
                    const W = twoPieces(H, Fp, L.r1, r2, L.n0, Dp, nk);
                    miss = W.miss; open = W.open; fold = f;
                    const lat = new V3(1, 0, 0).applyQuaternion(W.D2), turn = (a) => new Q().setFromAxisAngle(lat, a).multiply(W.D2);
                    let Du = W.D1, Dl = W.D2, Da = turn(-0.92 * f), Dc = turn(-f), D5 = Dpas, D6 = Dpad;
                    if (L.plant) { const V = twoPieces(H, Fp.clone().sub(L.foot.clone().applyQuaternion(Ds)), L.r1, L.ra, L.nf, Dp, nk.clone().multiplyScalar(Math.sign(nk.x * L.nf.x) || 1)); Du = V.D1; Dl = V.D2; Dc = Ds.clone(); Da = Ds.clone(); miss = V.miss; open = V.open; }
                    if (sit > 0) {
                        const Z = rec.sitting, flat = Dth.clone().multiply(qy(L.side * (Z.toeOut ?? 8) * R)).multiply(qx((Z.can ?? -80) * R)), k = ss(0.0, 0.92, sit);
                        Dc = Dc.clone().slerp(flat, k); Da = Da.clone().slerp(flat, k);
                        const hock = Fp.clone().sub(L.rc.clone().applyQuaternion(Dc)).sub(L.rb.clone().applyQuaternion(Da)); if (Z.up) hock.y += Z.up * k;
                        const V = twoPieces(H, hock, L.r1, L.ra, L.n0, Dp, L.n0.clone().applyAxisAngle(YAX, L.side * (Z.kneeOut ?? 14) * R * sit));
                        Du = V.D1; Dl = V.D2; miss = V.miss * k + miss * (1 - k); open = V.open;
                    }
                    if (way) { G_ = way.back(L, { H, Dp, std: [Du, Dl, Da, Dc, D5, D6] }); [Du, Dl, Da, Dc, D5, D6] = G_.D; }
                    if (flex) { const o = (a, z = 0) => Dp.clone().multiply(qz(z * R * L.side)).multiply(qx(a * R)); Du = Du.clone().slerp(o(flex.up, flex.out), lw); Dl = Dl.clone().slerp(o(flex.low, flex.out), lw); Da = Da.slerp(o(flex.can, flex.out), lw); Dc = Dc.slerp(o(flex.can, flex.out), lw); const w = (a) => Dth.clone().multiply(qz(flex.out * R * L.side)).multiply(qx(a * R)); D5 = D5.clone().slerp(w(flex.pas), lw); D6 = D6.clone().slerp(w(flex.toe), lw); if (GU?.belly) [Du, Dl, Da, Dc, D5, D6] = GU.touch(L, H, [Du, Dl, Da, Dc, D5, D6], Dp); }
                    K.set(j.up, Du); K.set(j.low, Dl); K.set(j.ank, Da); K.set(j.can, Dc);
                    if (flex) { [Dc, D5, D6] = above(L, Dc, D5, D6, ss(0, 0.4, lw)); K.set(j.can, Dc); }
                    K.set(j.pas, D5); for (const [n] of L.like) K.set(n, D5); toes(L, D6, load * (1 - lw) * (G_ ? G_.stands : 1));
                }
                feet.push({ leg: L.key, down: F.down, x: F.x, side: F.side || 0, miss, open: open / R, fold: fold / R, toe: A_.T, fet: Fp, load, roll });
            }
            if (pass < 4) {
                const low = (h) => Math.min(...legs.filter((L) => L.hind === h).map((L) => { const r = DN.thick[h ? 'h' : 'f'], y_ = (n) => { const p = J(n).p; return p.y - RG.y(p.x, p.z); }; const y = Math.min(y_(L.j.ank) - r[0], y_(L.j.can) - r[0], y_(L.j.pas) - r[1], ...(h ? [y_(L.j.low) - r[2]] : [])); return y < 0 ? y * ss(0, 0.4, folds(L)) : y; }));
                // (what would sink in is lifted out at any time; what still hovers comes down once the leg is folded)
                const f = GU?.belly ? J(SP[SP.length - 1]).p.y - RG.y(b.x, b.z) - GU.belly[0] : low(false), h = GU?.belly ? J(rec.pelvis ?? 'pelvis').p.y - RG.y(b.x, b.z) - GU.belly[1] : low(true);
                // (lifted he folds otherwise: often it was too much. Between a height at which he sank in and one at which he hovers lies the right one: without that he went on hovering by up to 12 cm, and fell back in one step)
                const by_ = (k, v, s) => { const [v0, d0] = tried[k], d = v0 < 0 && v > 0 && d0 > 0 ? -d0 * v / (v - v0) : v < 0 ? -v : -v * s; tried[k] = [v, d]; return d; };
                const df = by_('f', f, ss(0.20, 0.32, li)), dh = by_('h', h, ss(0.80, 0.94, li)); const found = Math.abs(df) + Math.abs(dh) < 1e-5; if (found && !(go && go.v > 0)) break;
                if (!found) { lieY.f += df; lieY.h += dh; }
                if (go && (found || pass === 3)) { if (go.v <= 0) break; go.lies(lieY, b, Dth); pass = 3; }
            }
        }
        // ================================================================ 6 neck, head, ears, tail
        const po1 = (i) => poseAt(t, (NP - 1 - i) * 0.022);                                          // the head leads, the neck's foot comes after
        const chew = told('chew', t, 0);
        // PLUCKING: rec.pluck = { hz: bites a second, back: degrees the face is torn back, open: degrees the jaw opens before it, aside: degrees the neck wanders between the bites, rest: how many bites he leaves out }. With the
        // lips in the grass, about once a second, never evenly, the muzzle is torn two to four centimetres back toward the feet in an eighth of a second and reaches ahead again over half a second, up and down it hardly moves (the lips stay where the grass is, below), and it wanders
        // a hand's breadth aside meanwhile. While `lips` of his stance is 1; a table without `pluck`: nothing.
        // ROOTING is the same turned round: back below 0 shoves the snout ahead and up. way: when a tear begins, is full, still is, is over (seconds; she shoves slowly and lets go fast); neck: how much of it each piece of the neck takes (the last is the face; without it the face alone); ears: degrees they are thrown back by it, a little later
        const PK = rec.pluck, eats = PK && !LQ ? ss(0.80, 1, po.lips) * (1 - lie) : 0, bite = { tear: 0, open: 0, flap: 0 }, PW = PK?.way ?? [0, 0.13, 0.15, 0.62];
        if (eats > 0) for (let k = Math.floor(t * PK.hz) - 1, n = 0; n < 3; n++, k++) {
            if (hash01(910 + k, seed) < (PK.rest ?? 0.15)) continue;
            const p = t - (k + 0.5 + 0.35 * (hash01(930 + k, seed) - 0.5)) / PK.hz;
            bite.tear += (0.65 + 0.7 * hash01(950 + k, seed)) * ss(PW[0], PW[1], p) * (1 - ss(PW[2], PW[3], p));
            if (PK.ears) bite.flap += (0.65 + 0.7 * hash01(950 + k, seed)) * ss(PW[0] + 0.05, PW[1] + 0.05, p) * (1 - ss(PW[2] + 0.06, PW[3] + 0.16, p));
            bite.open += ss(-0.28, -0.12, p) * (1 - ss(-0.05, 0.02, p));
        }
        const L0 = clock.near('g', t) >= 0 ? mixGait(C, 'neck', NP) : new Array(NP).fill(0);
        let el = [], yaw = [], roll = [];
        for (let i = 0; i < NP; i++) {
            const q = po1(i), lk = told2('look', t - (NP - 1 - i) * 0.035), sh_ = NN.look?.[i] ?? (i + 1) / NP, ps = NN.pitch?.[i] ?? (i === NP - 1 ? 1 : 0.35 * (i + 1) / NP);
            const tr = NN.turnIn?.[i] ?? 0.5 * (i + 1) / NP;
            el.push(q.el[i] - L0[i] * (1 - q.lie) - (rec.lying?.neck ?? 14) * (GU ? GU.dip(q.lie, go?.rising) : Math.sin(Math.PI * clamp(q.lie, 0, 1))) * (i === NP - 1 ? 0.2 : 1) - lk[1] * ps - (0.3 + 0.7 * still) * (i === NP - 1 ? 1.3 * D_[3](t) : 0.8 * D_[4](t - 0.1 * i)));
            // (a short neck turns the head only so far aside; the rest is the body's: neck.most, degrees)
            yaw.push(q.yaw[i] + clamp(lk[0], -(NN.most ?? 180), NN.most ?? 180) * sh_ + curve / R * tr + (0.35 + 0.65 * still) * (1 - lie * 0.4) * (0.8 + 0.30 * i) * D_[5](t - 0.05 * (NP - 1 - i)));
            roll.push(q.roll[i] + lk[0] * (NN.rollIn?.[i] ?? 0));
            if (eats > 0) { yaw[i] += eats * (PK.aside ?? 0) * D_[7](1.6 * t - 0.06 * (NP - 1 - i)); if (i === NP - 1 || PK.neck) el[i] -= eats * PK.back * bite.tear * (PK.neck?.[i] ?? 1); }
        }
        const back = new Q(), P1 = new V3();
        const lay = (extra) => {
            for (let i = 0; i < NP; i++) {
                // how much of the chest's own rocking a piece of the neck still feels: all at its foot, next to nothing at the head, and later the higher it is
                const f = NN.feel?.[i] ?? Math.pow(1 - (i + 0.5) / NP, 1.4), C2 = i ? carriageAt(t - 0.028 * i) : C;
                const u2 = RG.on ? RG.high(Math.max(0, t - 0.028 * i)) : NONE, pt = Math.atan2(C2.hy + u2.h - C2.fy - u2.f, long) + C2.fpitch;
                const base = qy(th + (0.35 * curve + po.bend * R) + C2.fyaw * f).multiply(qx(pt * f * (1 - lie))).multiply(qz(C2.froll * f));
                const pit = (seg[i].el - el[i]) * R + (extra?.[i] || 0) + C2.nod * (NN.nod?.[i] ?? 0);
                K.set(NN.joints[i], base.multiply(qy(yaw[i] * R)).multiply(qx(pit)).multiply(qz(roll[i] * R)));
            }
            const h = J(NN.joints[NP - 1]);
            return P1.copy(noseJ.p0).sub(h.p0).applyQuaternion(h.D).add(h.p).y;
        };
        let noseY = LQ ? LQ.noseY : lay(null);
        if (!LQ && po.lips > 0.001) {
            // grazing: the neck's foot goes down until the lips are where the grass is
            const want = mix(noseY, (NN.lipsAt ?? 0.05) + RG.y(P1.x, P1.z), po.lips), ex = (a) => el.map((_, i) => a * (NN.down?.[i] ?? (i < 3 ? 1 : 1)));
            let lo = -0.7, hi = 0.7;
            for (let it = 0; it < 14; it++) { const m = 0.5 * (lo + hi); if (lay(ex(m)) > want) lo = m; else hi = m; }
            noseY = lay(ex(0.5 * (lo + hi)));
        }
        const Dhead = J(NN.joints[NP - 1]).D.clone(), hq = (n, D) => K.set(n, Dhead.clone().multiply(D));
        // ---- jaw: down and round, the long way over the grinding side; lips a little open in the spit's threat
        const cyc = t * (rec.chew?.hz ?? 1.5), ck = Math.floor(cyc), cp = cyc - ck, cs = (ck % 2 ? 1 : -1) * (hash01(700 + ck, seed) < 0.18 ? -1 : 1);
        const opn = chew * (rec.chew?.open ?? 5) * (cp < 0.24 ? ss(0, 0.24, cp) : 1 - ss(0.24, 0.62, cp)) + (eats > 0 ? eats * (PK.open ?? 5) * bite.open : 0), slide = chew * (rec.chew?.side ?? 6.5) * cs * ss(0.10, 0.42, cp) * (1 - ss(0.46, 0.86, cp));
        const jw = J(rec.jaw ?? 'jaw'), mouth = told('mouth', t, 0);
        if (jw) hq(jw.name, K.local(jw, YAX, slide * R).multiply(K.local(jw, ZAX, (opn + mouth + po.jaw) * R)));
        // ---- lips and tongue, where a head has their joints (lip_up_L/R under the skull, lip_lo_L/R and tongue_0..2 under the jaw). THE LIPS ARE MUSCLES: while he chews their sides stay shut over the
        // teeth, only the front opens, the split upper lip lifts there and the lower one drops away from the big lower teeth; in a yawn they draw back all along. The joints sit at the sides, so a turn does both: front open, sides shut.
        // Rows: [the jaw's degrees, millimetres up, millimetres forward, degrees the lip's front opens]; the upper lip is drawn along to the side the jaw goes to; grazing, one half of it picks after the other
        // poses[..].lipCurl 0..1: he curls his upper lip up against the nostrils (a ram that has smelled a ewe): rec.lips.curl = { turn: degrees, at: [up, forward], mm from the lip's joint to the line just under the nostrils it rolls about, shift: [up, forward] mm }; the rows above fade meanwhile
        if (LEAP) LEAP.lips(Dhead, opn + mouth + po.jaw, slide);
        if (!LEAP && !rec.mouth && jw && K.has('lip_up_L')) {
            const LP = rec.lips ?? {}, LC = LP.curl, cl = LC ? po.lipCurl : 0, ca = Math.cos((LC?.turn ?? 0) * cl * R), sa = Math.sin((LC?.turn ?? 0) * cl * R), cr = cl > 0 ? [LC.turn * cl, cl * (LC.shift?.[0] ?? 0) + LC.at[0] * (1 - ca) - LC.at[1] * sa, cl * (LC.shift?.[1] ?? 0) + LC.at[1] * (1 - ca) + LC.at[0] * sa] : [0, 0, 0];
            const o_ = opn + mouth + po.jaw, mm = LP.mm ?? 0.001, Dj = J(jw.name).D;
            const cu = (rows, k) => { let i = 0; while (i < rows.length - 2 && o_ > rows[i + 1][0]) i++; const [a, b] = [rows[i], rows[i + 1]]; return mix(a[k], b[k], clamp((o_ - a[0]) / (b[0] - a[0]), 0, 1)); };
            const upR = LP.up ?? [[0, 0, 0, 0], [5, -8, 0, 20], [9, -4, 1, 14], [17, 9, 4, 4]], loR = LP.low ?? [[0, 0, 0, 0], [5, 7, 0, 30], [9, 1, 0, 22], [17, -9, 2, 8]];
            const step = (j, x, y, z, D) => new V3(x, y, z).multiplyScalar(mm).applyQuaternion(j.q0).applyQuaternion(D);
            for (const sd of ['L', 'R']) {
                const s = sd === 'L' ? 1 : -1, u = J('lip_up_' + sd), l = J('lip_lo_' + sd), to = Math.max(0, -slide * s);
                const pick = ss(0.6, 1, po.lips) * (eats > chew ? eats : chew) * Math.pow(Math.max(0, Math.sin(TAU * (2.1 * t + (s > 0 ? 0 : 0.5)))), 2);
                K.set(u.name, Dhead.clone().multiply(K.local(u, XAX, -((cu(upR, 3) + 1.2 * to + 14 * pick) * (1 - cl) + cr[0]) * R)), step(u, -(LP.along ?? 0.85) * slide, cu(upR, 1) * (1 - cl) + cr[1], (cu(upR, 2) + 2 * pick) * (1 - cl) + cr[2], Dhead));
                K.set(l.name, Dj.clone().multiply(K.local(l, XAX, cu(loR, 3) * R)), step(l, 0, cu(loR, 1), cu(loR, 2), Dj));
            }
            // THE MOUTH'S CORNER: a yawning horse draws it a hand's breadth back over his cheek, or his lower lip is a stump. Two joints, `lip_corner_up` under the skull and `lip_corner_lo` under the jaw, go back alike, so the corner stays round;
            // rec.lips.corner: [[the jaw's degrees, the upper one's millimetres up, both ones' forward, the lower one's up], ...]; chewing, the upper one goes aside with the upper lip (rec.lips.along, millimetres a degree of the jaw)
            if (LP.corner && K.has('lip_corner_up')) for (const [n, D, k] of [['lip_corner_up', Dhead, 1], ['lip_corner_lo', Dj, 3]]) K.set(n, D.clone(), step(J(n), k === 1 ? -(LP.along ?? 0.85) * slide : 0, cu(LP.corner, k), cu(LP.corner, 2), D));
        }
        if (!rec.mouth && jw && K.has('tongue_0')) {
            // the tongue lies along the jaw's floor and pushes toward the side he chews on; wide open its back sinks and its tip comes up a little
            const wide = ss(6, 17, opn + mouth + po.jaw), [a, b, c] = [0, 1, 2].map((i) => J('tongue_' + i));
            const TX = rec.tongueAxis === 'z' ? ZAX : XAX, TY = rec.tongueAxis === 'z' ? new V3(0, -1, 0) : YAX;       // (the wolf's and coyote's tongue joints point along x, their cross axis is z)
            const lift = chew * 5 * Math.sin(TAU * (cp + 0.15)), tn = (j, D, yaw, up_) => K.set(j.name, D.clone().multiply(K.local(j, TY, yaw * R)).multiply(K.local(j, TX, -up_ * R)));
            tn(a, J(jw.name).D, -0.5 * slide, -3 * wide + 0.3 * lift);
            tn(b, a.D, -0.8 * slide, 2 * wide + 0.6 * lift);
            tn(c, b.D, -1.1 * slide, 9 * wide + 0.8 * lift);
        }
        // THE MOUTH OPENS WITH LIPS AND TONGUE: wide open the upper lip draws up and back off the teeth, the loose lower one hangs and is drawn back; the tongue lies in the jaw, comes forward and
        // hollows when he yawns, its tip curls up at the end of it. rec.mouth: { wide: degrees of his widest yawn, up, low (metres: [aside, up, ahead]; low at the widest yawn, up in a full snarl, a third of it in a yawn), curl: degrees a joint }; animal.snarl(0..1): the upper lip
        if (rec.mouth && jw) {
            const gape = clamp((opn * 0.5 + mouth + po.jaw) / (rec.mouth.wide ?? 35), 0, 1.2), sn = told('snarl', t, 0), tg = told2('tongue', t), Dj = J(jw.name).D;
            for (const sd of ['L', 'R']) {
                const s = sd === 'L' ? 1 : -1, u = J('lip_up_' + sd), l = J('lip_lo_' + sd), m = (v, k) => new V3(s * v[0] * k, v[1] * k, v[2] * k);
                if (u) K.set(u.name, Dhead.clone().multiply(qx(-0.10 * gape - 0.16 * sn)), m(rec.mouth.up, Math.min(1.1, 0.35 * ss(0.10, 1, gape) + 0.85 * sn)).applyQuaternion(Dhead));
                if (l) K.set(l.name, Dj.clone().multiply(qx(0.10 * gape)), m(rec.mouth.low, ss(0.10, 1, gape) + 0.25 * sn).applyQuaternion(Dj));
            }
            let D = Dj;
            for (let i = 0; i < 3; i++) {
                const j = J('tongue_' + i);
                if (!j) break;
                D = D.clone().multiply(qx(-(rec.mouth.curl[i] * ss(0.35, 1, gape) + tg[0] * (0.4 + 0.3 * i) + 1.5 * D_[9](t * 1.4 - 0.2 * i) * ss(0.05, 0.3, gape)) * R)).multiply(qy(tg[1] * 0.4 * R));
                K.set(j.name, D, i === 0 ? new V3(0, 0, (rec.mouth.out ?? 0.02) * Math.max(0, tg[0]) / 30).applyQuaternion(Dj) : null);
            }
        }
        // rec.mouth.purse: how much of face.purse a mouth opened by yawn(), mouth(), a bite or chewing takes along, by its share of `wide`, less what a snarl already holds: for lips whose shares were solved together with that shift. Without the word nothing changes
        if (FACE) { const sn_ = Math.max(told('snarl', t, 0), po.snarl); FACE.move({ snarl: sn_, purse: rec.mouth?.purse ? Math.max(po.purse, rec.mouth.purse * clamp((opn + mouth) / (rec.mouth.wide ?? 35) - sn_, 0, 1)) : po.purse }, Dhead); }
        // ---- lids and eyes
        const bl = event(t, 1, 2.4, 6.5, 0.08, 0.16).w, lid = clamp(po.lids + told('lids', t, 0) + bl, 0, 1.0), ga = [told2('look', t + 0.09), told2('look', t)];
        const sac = 1.6 * D_[6](t * 0.6), eyeTurn = clamp((ga[0][0] - ga[1][0]) * 0.6, -14, 14) + sac * 0.6;
        for (const sd of ['L', 'R']) {
            const u = J('lid_up_' + sd), l = J('lid_lo_' + sd), e = J('eye_' + sd);
            if (u) hq(u.name, K.local(u, ZAX, lid * (rec.lid?.up ?? 38) * R));
            if (l) hq(l.name, K.local(l, ZAX, lid * (rec.lid?.low ?? 10) * R));
            if (e) hq(e.name, qy(eyeTurn * R).multiply(qx(0.5 * D_[7](t) * R)));
            const n = J('nostril_' + sd);
            if (n) hq(n.name, K.local(n, ZAX, (rec.nostril ?? 4) * (0.35 * breath + 0.8 * C.om + 0.5) * R));
        }
        // ---- ears: told, else as the stance has them; now and then one twitches; when he runs they lie back a little
        const er = { turn: 0, back: 0, out: 0 }, base = po.ears ? { ...EARS.rest, ...(typeof po.ears === 'string' ? EARS[po.ears] : po.ears) } : EARS.rest;
        const [runE, outE] = mixGait(C, 'ears', 2);
        for (const [i, sd] of ['L', 'R'].entries()) {
            const s = sd === 'L' ? 1 : -1, o = {};
            for (const k of ['turn', 'back', 'out']) {
                let v = base[k] * po.earW;
                for (const e of lists.ears) { if (e.t + 0.03 * i > t) break; const w = e.v?.L || e.v?.R ? e.v[sd] : e.v, z = typeof w === 'string' ? EARS[w] : w; if (z) v = v + ((z[k] ?? 0) - v) * smoother((t - 0.03 * i - e.t) / Math.max(e.d, 1e-3)); }
                o[k] = v;
            }
            const calm = 1 - ss(20, 60, o.back), tw = event(t, 11 + i, 2.2, 7.5, 0.07, 0.26), sg = hash01(97 + tw.k, seed + i) < 0.5 ? -1 : 1, sl = event(t, 21 + i, 3.0, 9.0, 0.45, 1.6), st = hash01(131 + sl.k, seed + i);
            o.turn += calm * (tw.w * sg * 26 + sl.w * (rec.earStray ?? 48) * st + 5 * D_[8 + i](t));     // (quad.earStray, degrees: how far one ear turns by itself now and then; a sow's lobe goes into her cheek beyond 35)
            o.back += runE * calm + tw.w * 7 * calm + C.om * 2.4 * Math.sin(TAU * (2 * C.c - 0.30)); o.out += 2.0 * D_[10](t + 3 * i) + outE * calm;
            if (bite.flap) o.back += eats * PK.ears * bite.flap;
            const a = J('ear_0_' + sd), z = J('ear_1_' + sd);
            if (!a) continue;
            const De = qz(-s * o.out * R).multiply(qx(-o.back * R)).multiply(qy(s * o.turn * R));
            hq(a.name, De);
            if (z) K.set(z.name, J(a.name).D.clone().multiply(qx(-(0.10 * o.back + 6 * tw.w * sg * calm + C.om * 2.2 * Math.sin(TAU * (2 * C.c - 0.42))) * R)));
        }
        // ---- tail: carried, swings late behind the croup, a flick now and then
        // NO PIECE TURNS BY MORE THAN 35 DEGREES AGAINST THE ONE BEFORE IT (rec.tailBends; a tail whose whole lift lies in the first joint is folded flat there): what is too much for one is left to the next ones, so a few pieces on it points where it was told to; up to 21 degrees
        // nothing changes. A piece of the croup's own before the first one takes a fifth of a lift (at most 8 degrees): the back's end goes along. A HALF JOINT at the root (rec.tailHalf: its name; it stands where the first piece begins, the ring of skin there hangs on it) halves the first turn.
        // WHERE HE SITS OR LIES the tail has to be level within a few centimetres: there it lies as his table says, without a limit, until the stance names one (poses[..].tailBends, degrees): with a half joint 50 will do where the first piece alone turned by 97
        const half_ = rec.tail?.length && rec.tailHalf && K.at.has(rec.tailHalf) ? 1 : 0, tl = half_ ? [rec.tailHalf, ...rec.tail] : rec.tail || [], tw = mixGait(C, 'tail', tl.length - half_), told_ = told('tail', t, 0), fl = event(t, 31, 5, 13, 0.16, 0.7), fs = hash01(77 + fl.k, seed) < 0.5 ? -1 : 1;
        if (tl.length) {
            const most_ = po.tailBends * R, bent = (x, m) => { const a = Math.abs(x) / m; return a < 0.6 ? x : Math.sign(x) * m * (0.6 + 0.4 * Math.tanh((a - 0.6) / 0.4)); };
            const X = tl.map((n, i_) => {
                const i = Math.max(0, i_ - half_), part = half_ && i_ < 2 ? 0.5 : 1;
                const C2 = carriageAt(t - 0.05 * (i + 1)), sw = (-C2.hroll * 1.1 - C2.hyaw * 1.4) * (rec.tailSway ?? 1) + fl.w * fs * 0.16 * Math.sin(1.4 * i + 1) + 0.03 * D_[9](t - 0.12 * i) * still;
                return { j: J(n), side: qy(part * sw * (0.5 + 0.35 * i)), dn: part * ((po.tail[i] || 0) * R + tw[i] * R + told_ * R * (i < 2 ? 1 : 0.4) + (C2.hy - C.hy) * 2.2) };
            });
            const first = K.list[X[0].j.parent]; let croup = go?.y0 ? Dp.clone().multiply(qx(go.tail(pitch))) : Dp, lead = 0;
            if (!half_ && first && /^tail/.test(first.name)) {
                lead = 8 * R * Math.tanh((0.2 * X[0].dn) / (8 * R)); croup = Dp.clone().multiply(K.local(first, ZAX, lead)); K.set(first.name, croup);
            }
            let asked = 0, turned = lead;                                  // (how far all pieces up to this one were to turn, how far they have)
            X.forEach((x, i) => { asked += x.dn; const q = bent(asked - turned, most_); turned += q; const D = (i ? J(tl[i - 1]).D : croup).clone().multiply(x.side).multiply(K.local(x.j, ZAX, q)), a = po.tailAside[i - half_] || 0; K.set(tl[i], a ? D.premultiply(qy(-a * R)) : D); });
        }
        if (LAID && po.laid > 0) LAID.lay(t, po, { b, th, breath });
        // THE FLESH BEHIND THE THIGH GIVES WAY WHEN THE KNEE CLOSES: rec.ham = { shift: [out, up, ahead] metres on the thigh as he stands, from, to: degrees between thigh and shin }. Its joint `ham_L`, `ham_R` hangs on the thigh bone; with the knee open it does nothing.
        // (closed as in sitting there is room for two of its nine centimetres: else it goes through the shin and comes out before it)
        if (rec.ham && !bare) for (const L of legs) {
            const n = `ham_${L.side > 0 ? 'L' : 'R'}`; if (!L.hind || !K.at.has(n)) continue;
            const [h, k, a] = [L.j.up, L.j.low, L.j.ank].map((q) => K.place(K.at.get(q)).p.clone()), g = h.sub(k).angleTo(a.sub(k)) / R, w = 1 - ss(rec.ham.to, rec.ham.from, g), v = rec.ham.shift, D = J(L.j.up).D;
            K.set(n, D.clone(), new V3(v[0] * L.side, v[1], v[2]).multiplyScalar(w).applyQuaternion(D));
        }
        if (nose && !bare) nose.lay(t, feet);
        if (ROD) ROD.after(t, { C, po, th, still, Dp, Dhead });
        // ================================================================ 7 what hangs behind
        // (upright or on his haunches belly and hams sag: rec.hinds.<stance>.sag: { joint: [aside, up, ahead] as he stands on four feet, metres })
        const sag = (n) => { const v = new V3(), sd = n.endsWith('_R') ? -1 : 1; for (const { w, r } of HL_) { const b = r.sag?.[n.replace(/_[LR]$/, '')]; if (b) v.add(new V3(b[0] * sd, b[1], b[2]).multiplyScalar(ss(0.2, 1, w))); } return v; };
        // (laid.combs, 0 to 1: hair joints that a laid stance turns lie where it says, a mane between the forelegs along the ground; the pendulum keeps the rest of the say, so that it still lives)
        const comb = LAID && rec.laid.combs && po.laid > 0 ? rec.laid.combs * ss(0, 0.35, po.laid) : 0;
        if (wool) for (const [n, w] of wool) { const j = J(n), pa = (w.fresh && K.bring(j.parent), K.list[j.parent]); if (K.at.has(n)) K.set(n, comb && LAID.tells.has(n) ? pa.D.clone().multiply(w.q).slerp(j.D, comb) : pa.D.clone().multiply(w.q), hind ? (w.s ? w.s.clone() : new V3()).add(sag(n)).applyQuaternion(pa.D) : FACE?.lifts(n, w.s, pa.D) ?? (w.s ? w.s.clone().applyQuaternion(pa.D) : null)); }
        last = { feet, C, po, b, noseY };
        return last;
    }
    const ccache = new Map();
    let cstamp = 0;
    function carriageAt(t) { const k = Math.round(t * 960); let v = ccache.get(k); if (!v) { if (ccache.size > 600) ccache.clear(); ccache.set(k, (v = carriage(Math.max(0, k / 960)))); } return v; }
    function mixGait(C, key, n) { const a = C.g0[key] || [], b = C.g1[key] || [], r = []; for (let i = 0; i < n; i++) r.push(mix(a[i] ?? 0, b[i] ?? 0, C.w) * C.om); return r; }

    // ================================================================================================================================ 7 WHAT HANGS BEHIND
    // the wool of breast, belly and thighs hangs on joints of its own: a heavy fringe that swings after the body. Each is a pendulum with a little spring, driven by how its root is shaken, worked out 60 times a second
    const HZ = 60, hang = (rec.wool || []).filter((h) => K.has(h.joint)).map((h) => ({ ...h, kids: [], sd: h.joint.endsWith('_L') ? 1 : h.joint.endsWith('_R') ? -1 : 0, st: [] }));
    // KEPT ARE THE LAST EIGHT SECONDS OR MORE, in a ring: every step was kept for ever, 20 MB a minute for a walking wolf. And a pendulum forgets: whoever is asked for a moment far ahead, or for one that is no longer kept, begins `settles` steps before it, hanging still,
    // and not at his birth (a wolf's first picture at minute five took five seconds): after so long nothing of the beginning is left in the slowest of his pendulums but a twenty-thousandth. wa: the step this run began with (0: his birth, then every step is what it always was), wz: the last step it has reached
    const settles = Math.ceil(10 * HZ / Math.min(99, ...hang.map((h) => TAU * Math.min((h.damp ?? 0.34) * (h.hz ?? 1.7), 0.38 * (h.bounce ?? 3.0))))), RING = 2 ** Math.ceil(Math.log2(settles + 5 * HZ)) - 1;
    let wn = 0, wa = 0, wz = 0;
    function cutWool(t) { wn = Math.max(wa, Math.min(wn, Math.max(0, Math.floor(t * HZ)))); ccache.clear(); nose?.cut(t); }
    const root_ = hang.map(() => []);
    function woolTo(t) {
        const n = Math.ceil(t * HZ) + 1, i0 = Math.max(0, Math.floor(t * HZ)), kept = wz - RING;
        if (n - wn > settles + 4 * HZ || i0 < Math.max(kept, wa && wa + settles) || (wn <= n && wn > wa && wn - 2 < kept)) wn = wa = wz = Math.max(0, n - 2 - settles - HZ);          // (a second more: a view a little behind need not begin anew)
        for (; wn <= n; wn++) {
            const tt = wn / HZ;
            clock.upTo(tt);
            solve(tt, null);
            hang.forEach((h, i) => {
                const j = J(h.joint), pa = (h.fresh && K.bring(j.parent), K.list[j.parent]), p = j.off.clone().applyQuaternion(pa.D).add(pa.p);
                // how the wool's root stands in the world: its pitch and roll
                const dn = new V3(0, -1, 0).applyQuaternion(pa.D), th = clock.body(tt).th, f = dn.x * Math.sin(th) + dn.z * Math.cos(th), s = dn.x * Math.cos(th) - dn.z * Math.sin(th);
                const R_ = root_[i], a = wn >= wa + 1 ? R_[(wn - 1) & RING] : null, z = wn >= wa + 2 ? R_[(wn - 2) & RING] : null, r = R_[wn & RING] = { p, f: Math.atan2(f, -dn.y), s: Math.atan2(s, h.round ? Math.hypot(f, dn.y) : -dn.y), th }, still = wa ? h.plumb ?? 0.75 : 0;
                const o = wn > wa ? h.st[(wn - 1) & RING] : { x: -still * r.s, xv: 0, z: -still * r.f, zv: 0, y: 0, yv: 0 };
                let ax = 0, ay = 0, az = 0;
                if (a && z) { const A = p.clone().add(z.p).addScaledVector(a.p, -2).multiplyScalar(HZ * HZ); ax = A.x * Math.cos(th) - A.z * Math.sin(th); az = A.x * Math.sin(th) + A.z * Math.cos(th); ay = A.y; }
                const lim = (v, m) => m * Math.tanh(v / m), w = TAU * (h.hz ?? 1.7), d = h.damp ?? 0.34, len = h.long ?? 0.30, dt = 1 / HZ, n2 = { ...o };
                // (x to his left, z forward: the angle by which the ends hang beside the root's own down; + forward, + left)
                const step = (q, v, goal, push) => { const acc = w * w * (goal - q) - 2 * d * w * v - push / len; const nv = v + acc * dt; return [q + nv * dt, nv]; };
                [n2.z, n2.zv] = step(o.z, o.zv, -(h.plumb ?? 0.75) * r.f, lim(az, 9) * (h.take ?? 0.55));
                [n2.x, n2.xv] = step(o.x, o.xv, -(h.plumb ?? 0.75) * r.s, lim(ax, 9) * (h.take ?? 0.55));
                const wy = TAU * (h.bounce ?? 3.0), ny = o.yv + (-wy * wy * o.y - 2 * 0.38 * wy * o.yv - lim(ay, 14) * (h.lift ?? 0.6)) * dt;
                n2.yv = ny; n2.y = clamp(o.y + ny * dt, -0.05, 0.045);
                h.st[wn & RING] = n2;
            });
        }
        wz = Math.max(wz, wn - 1);
    }
    const woolAt = (t, po) => hang.map((h) => {
        const u = Math.max(0, t * HZ), i = Math.floor(u), f = u - i, a = h.st[i & RING], b = h.st[(i + 1) & RING] || a, m = (k) => mix(a[k], b[k], f), lie = po.lie, big = h.most ?? 0.5;
        const soft = (v) => big * Math.tanh(v * (h.show ?? 1) / big), z = soft(m('z')), x = soft(m('x'));                      // (a small swing shows, a great one never flies up)
        const q = qz(x + h.sd * (h.spread ?? 0) * R * lie).multiply(qx(-z + (h.lieBack ?? 0) * R * lie));
        const br = Math.sin(TAU * (rec.breath ?? 0.28) * t + 1.1) * (h.breath ?? 0);
        // `out`: rows [degrees, metres] aside, by how far it hangs from where it was built: a neck is widest straight across
        let far = 0; if (h.out) { const g = Math.abs(z) / R, o = h.out; let k = 0; while (k < o.length - 2 && g > o[k + 1][0]) k++; far = (h.side ?? 1) * mix(o[k][1], o[k + 1][1], ss(o[k][0], o[k + 1][0], g)); }
        if (h.flop) far += (h.side ?? 1) * h.flop * Math.max(m('y'), -0.45 * m('y'));                      // (thrown up by a step it goes aside, it does not grow shorter; falling back it cannot go into the neck)
        return [h.joint, { q, s: new V3(h.sd * br + h.sd * (h.lieOut ?? 0) * lie + far, m('y') + (h.lieUp ?? 0) * lie, 0), fresh: h.fresh }];
    });

    // ------------------------------------------------------------------------------------------------ the calls
    // TOLD TO GO WHILE HE LIES, OR IS ONLY HALF UP: he stands up first, and the order holds from then on (blended in from half way his forelegs walked off while they still unfolded). Lying he gets up by himself; `speed(0)` does not raise him; the newest order counts
    const standsAt = (t) => {
        let e = null; for (const q of lists.pose) { if (q.t > t) break; e = q; }
        if (!e) return t;
        const p = poseAt(t), lies = GU ? p.lie > 0 : p.laid > 0;
        if (floored(e.v)) { tell(t, { pose: 'stand', in: 0 }); return lies ? t + lists.pose.at(-1).d : t; }
        return lies ? Math.max(t, e.t + waitOf(e) + e.d) : t;
    };
    const wrapCall = (n) => {
        const f = ctl[n], how = n === 'speed' || n === 'turn';
        ctl[n] = (...a) => {
            const t = ctl.now, t1 = (GU || LT) && (!how || Math.abs(a[0]) > 0) ? standsAt(t) : t; let r;
            if (t1 > t) { ctl.now = t1; if (how && a[1] != null) a[1] = Math.max(a[1], t1); }
            try { r = f(...a); } finally { ctl.now = t; }
            clock.cut(t); cutWool(t); return r;
        };
    };
    ['speed', 'turn', 'walkTo', 'setHeading'].forEach(wrapCall);
    const at = (o) => o?.at ?? ctl.now;
    // A WORD INSTEAD OF DEGREES: tail('up' | 'level' | 'low'): where the line from the tail's root to its last joint shall point, degrees above the horizon (rec.tailWords may say otherwise; of a dock with long hair, more than eight pieces, only the
    // dock rises). The number that brings it there is looked for on his own joints as he stands: a tail has three to ten pieces and its own rest, so -30 lifts a wolf's by 80 degrees and a bighorn's by 44, and an elephant's joints point the other way.
    // A plain number means what it always did: degrees laid on top, minus lifts it in nearly all.
    const tailWord = (w, t) => {
        const tl = rec.tail || [], to = rec.tailWords?.[w] ?? (tl.length > 8 ? { up: -25, level: -45, low: -82 } : { up: 55, level: 0, low: -82 })[w];
        if (to == null) { console.warn(`[Bestiary] tail('${w}')? 'up', 'level', 'low', or degrees`); return told('tail', t, 0); }
        if (tl.length < 2) return 0;
        const po = poseAt(t), tw = mixGait(carriageAt(t), 'tail', tl.length), m = po.tailBends * R, P = tl.map((n) => J(n)), d = new V3(), bent = (x) => { const a = Math.abs(x) / m; return a < 0.6 ? x : Math.sign(x) * m * (0.6 + 0.4 * Math.tanh((a - 0.6) / 0.4)); };
        let best = 0, miss = 1e9;
        for (let x = -60; x <= 60; x += 2) {
            const D = new Q(), p = new V3(); let asked = 0, turned = 0;
            for (let i = 0; i + 1 < P.length; i++) { asked += ((po.tail[i] || 0) + tw[i] + x * (i < 2 ? 1 : 0.4)) * R; const q = bent(asked - turned); turned += q; D.multiply(K.local(P[i], ZAX, q)); p.add(d.copy(P[i + 1].p0).sub(P[i].p0).applyQuaternion(D)); }
            const off = Math.abs(Math.atan2(p.y, -p.z) / R - to) + 0.15 * Math.abs(x); if (off < miss) { miss = off; best = x; }
        }
        return best;
    };
    const animal = {
        // (pose() gives back the seconds until he is there; takes() says them without telling him: lying down and getting up take the time his size needs)
        pose: (n, o = {}) => { tell(at(o), { pose: n, in: 1.2, ...o }); return lists.pose.at(-1).d; }, takes: (n, o = {}) => { let v = 'stand'; for (const e of lists.pose) if (e.t <= at(o)) v = e.v; return timeOf(v, n, o.in ?? 1.2); },
        look: (y, p = 0, o = {}) => tell(at(o), { look: [y, p], in: 0.5, ...o }), ears: (e, o = {}) => tell(at(o), { ears: e, ...o }),
        chew: (on = true, o = {}) => tell(at(o), { chew: on ? 1 : 0, ...o }), lids: (x, o = {}) => tell(at(o), { lids: x, ...o }), tail: (x, o = {}) => tell(at(o), { tail: typeof x === 'string' ? tailWord(x, at(o)) : x, ...o }), mouth: (x, o = {}) => tell(at(o), { mouth: x, ...o }),
        snarl: (x, o = {}) => tell(at(o), { snarl: x, ...o }), tongue: (out, aside = 0, o = {}) => tell(at(o), { tongue: [out, aside], ...o }), wash: (on = true, o = {}) => tell(at(o), { wash: on ? 1 : 0, ...o }), hold: (on = true, o = {}) => tell(at(o), { hold: on ? 1 : 0, ...o }), sniff: (on = true, o = {}) => tell(at(o), { sniff: +on, ...o }), trunk: nose ? (v, o = {}) => nose.say(at(o), v, o.in ?? 1.2) : undefined,
        bite: (o = {}) => { const t = at(o), w = o.wide ?? 24; tell(t, { mouth: w, snarl: 0.8, in: 0.16 }); tell(t + 0.24, { mouth: 0, in: 0.10 }); tell(t + 0.5, { snarl: 0, in: 0.4 }); },
        // (with rec.mouth, a beast of prey: the head goes back, the jaw comes slowly to its end, stays, and falls shut; the eyes close over it)
        // (a yawn: jaw wide, eyes narrow, ears sag; then all of it home again. o.wide degrees, o.slow times as long)
        yawn: (o = {}) => {
            if (rec.mouth) { const t = at(o), k = o.long ?? 1, w = o.wide ?? rec.mouth?.wide ?? 32; tell(t, { mouth: w, in: 1.1 * k }); tell(t + 0.15 * k, { look: [0, -16], in: 1.0 * k }); tell(t + 0.45 * k, { lids: 0.85, in: 0.5 * k }); tell(t + 0.5 * k, { tongue: [10, 0], in: 0.8 * k }); tell(t + 1.75 * k, { mouth: 0, in: 0.55 * k }); tell(t + 1.7 * k, { look: [0, 0], in: 0.8 * k }); tell(t + 1.8 * k, { tongue: [0, 0], in: 0.4 * k }); tell(t + 2.1 * k, { lids: 0, in: 0.4 * k }); return; }
            const a = at(o), k = o.slow ?? 1, b = a + 1.15 * k;
            if (rec.yawnUp) { tell(a, { look: [0, -rec.yawnUp], in: 0.75 * k }); tell(b + 0.15 * k, { look: [0, 0], in: 0.8 * k }); }                  // (a horse raises and stretches his head to it; degrees)
            tell(a, { mouth: o.wide ?? rec.yawn ?? 17, in: 0.62 * k }); tell(a + 0.05, { ears: { turn: 46, back: 40, out: 14 }, in: 0.55 * k }); tell(a + 0.08, { lids: 0.8, in: 0.45 * k });
            tell(b, { mouth: 0, in: 0.34 * k }); tell(b + 0.14 * k, { lids: 0, in: 0.3 }); tell(b + 0.18 * k, { ears: 'rest', in: 0.25 });
        },
        jump: (j = {}, o = {}) => tell(at(o), { jump: j }),                                        // (he must stand: { far: metres, aside: metres } or { to: [x, z] })
        gait: (n, o = {}) => tell(at(o), { gait: n }), poses: Object.keys(rec.poses || {}), gaits: clock.names, record: rec,
    };
    for (const [t, o] of opts.life?.schedule || []) tell(t, o);
    const rest = new Map(K.list.map((j) => [j.name, { q: j.b.quaternion.clone(), p: j.b.position.clone() }]));
    function motion(t) {
        ctl.now = t;
        clock.upTo(t);
        if (hang.length) woolTo(t);
        if (nose) nose.upTo(t, (q) => { clock.upTo(q); solve(q, null, true); });
        const r = solve(t, hang.length ? woolAt(t, poseAt(t)) : null);
        K.write();
        group.updateMatrixWorld(true);
        return r;
    }
    const probe = () => (last?.feet || []).map((f) => ({ ...f, toe: f.toe.toArray(), fet: f.fet.toArray() }));
    return { motion, controls: ctl, animal, legs, probe, legBones: legs.flatMap((L) => Object.values(L.j)).map((n) => bones.get(n)), rest, root, P, case: 'quad', G: rec, clock, skeleton: K };

    // (lying down and getting up) a folding leg's foot never goes through the ground: behind, its sole comes to lie flat; in front the knee folds a little more and lifts it
    // (w: how much of that holds: nothing as long as he still stands on it. A planted hoof lies closer to the ground than the rule allows; all of it at once, when the leg began to fold or had ended to, threw the hoof 15 cm in one step)
    function above(L, Dc, D5, D6, w = 1) {
        const hind = L.hind, at = K.place(K.at.get(hind ? L.j.pas : L.j.can)).p.clone(), toe = L.D0.clone().sub(L.F0), tip = L.T0.clone().sub(L.D0);
        const low = (e) => {
            const q = qx(hind ? -e : e), F = hind ? at : L.rc.clone().applyQuaternion(Dc.clone().multiply(q)).add(at), a = toe.clone().applyQuaternion(D5.clone().multiply(q)).add(F);
            return Math.min(a.y - (GU ? GU.toe(L) : 0.012), tip.clone().applyQuaternion(D6.clone().multiply(q)).add(a).y) - RG.y(a.x, a.z);
        };
        if (low(0) >= 0) return [Dc, D5, D6];
        let lo = 0, hi = hind ? 1.3 : 1.5;
        for (let it = 0; it < 11; it++) { const m = 0.5 * (lo + hi); if (low(m) < 0) lo = m; else hi = m; }
        const q = qx((hind ? -hi : hi) * w);
        return [hind ? Dc : Dc.clone().multiply(q), D5.clone().multiply(q), D6.clone().multiply(q)];
    }
    function toes(L, D, load) {
        // two toes part under the weight
        const sp_ = (rec.toes?.spread ?? 4) * R * load;
        K.set(L.j.toe, D.clone().multiply(qy(-L.side * sp_)));
        if (L.toe2) K.set(L.toe2, D.clone().multiply(qy(L.side * sp_)));
        for (const [, n] of L.like) K.set(n, D.clone());
    }
}
