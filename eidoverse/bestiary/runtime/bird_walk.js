// bird_walk.js: HOW A BIRD GOES ON ITS TWO LEGS, any bird: it stands, looks about, walks, runs, stops dead, suns itself, beats its prey, glides a little way. The program is one; a bird is a table of numbers in its own file (extras.bestiary.motion.walk),
// the body behind it is bird_body.js (which reads the lengths off the bird's joints). First worn by the greater roadrunner.
//
//   const c = await Bestiary.create({ species: 'greater_roadrunner' });
//   c.speed(3);  c.turn(0.6);  c.walkTo([2, 1], { speed: 1.2 });  c.speed(0);        m/s of the living bird, radians a second, metres of the scene
//   c.animal.look(40, 5)      head's turn from straight ahead (degrees, + to his left, + up); look(null) he looks about by himself again
//   c.animal.crest(1)  .tail({ down, fan, yaw })  .bill(0.5)  .lids(1)  .blink()  .bob(2)  .beat(4)  .sun(6)  .call()  .shake()          .crest(null), .tail(null): as he likes
//   c.animal.glide({ metres: 2.5, high: 300 })   while he runs: a leap, two or three beats, a glide on open wings, and he runs on
//   c.animal.fly({ way: [[1, x, y, z], ..], wind: [0, 0.8, -8], land: true })   into the air and down again (bird_air.js; for a bird whose table has `air`)   .oneLeg(6)  .hunch(6)   .swim(true): he rides on the water, whose swell is swell(x, z, t)
//   c.animal.act('leap', { size: 1.1, slow: 1, ahead: 0.5, turn: 90 })   a word made of states (bird_long.js makeActs; for a bird whose table has `acts`: the crane's bow, leap, sky, wide, toss, feed); in a plan: [5, { act: 'bow' }]
//   create({ walk: { schedule: [[0, 0, 0], [1, 3, 0], [3, 0, 0]] }, life: { schedule: [[0, { look: [30, 0] }], [4, { sun: 5 }]] } })
//
// EVERYTHING IS A FUNCTION OF TIME: path, clock, feet, head, tail and crest are worked out on one fixed grid from 0 and kept, so a picture reached by a jump is the picture reached step by step; a command changes only what comes after it.
// A foot on the ground stands still; the head goes its own even way through space (height and heading) while the trunk rocks under it, and turns in quick jumps, never slowly.
// Millimetres of the living bird inside, x his left, y up, z ahead, yaw + to his left.
//   PARTS: 1 small tools  2 the numbers  3 the path  4 the steps  5 head, tail, crest  6 what he does  7 the state at a time  8 the engine's case
import { makeBody, maths } from './bird_body.js';
import { HELD, beatState } from './wing_law.js';
import { makeAir } from './bird_air.js';
import { longStep, slimBy, makeActs } from './bird_long.js';
const { mix, clamp, sm, RAD } = maths, DT = 1 / 240, TAU = 2 * Math.PI, SHUT = { fold: 1, up: 0, fore: 0, nose: 0, hand: 0, tips: 0, open: 1 };

// ================================================================================================================================ 1 SMALL TOOLS
const hash = (k, s) => { const x = Math.sin(k * 127.1 + s * 311.7 + 74.7) * 43758.5453; return x - Math.floor(x); };
const along = (X, Y, x) => { const n = X.length; if (x <= X[0]) return Y[0]; if (x >= X[n - 1]) return Y[n - 1]; let i = 0; while (x > X[i + 1]) i++; const t = (x - X[i]) / (X[i + 1] - X[i]); return Y[i] + (Y[i + 1] - Y[i]) * t; };
// a smooth line through a few points, no overshoot between them
function through(X, Y) {
    const n = X.length, g = [], m = new Array(n).fill(0);
    for (let i = 0; i < n - 1; i++) g.push((Y[i + 1] - Y[i]) / (X[i + 1] - X[i]));
    for (let i = 1; i < n - 1; i++) m[i] = g[i - 1] * g[i] <= 0 ? 0 : 2 * g[i - 1] * g[i] / (g[i - 1] + g[i]);
    m[0] = g[0]; m[n - 1] = g[n - 2];
    return (x) => { x = clamp(x, X[0], X[n - 1]); let i = 0; while (i < n - 2 && x > X[i + 1]) i++; const h = X[i + 1] - X[i], t = (x - X[i]) / h, u = t * t, w = u * t; return (2 * w - 3 * u + 1) * Y[i] + (w - 2 * u + t) * h * m[i] + (3 * u - 2 * w) * Y[i + 1] + (w - u) * h * m[i + 1]; };
}
// the water he rides on: its height over still water (metres) at a place and time: a scene that draws the same swell has him sit in it
export const swell = (x, z, t) => 0.016 * Math.sin(3.1 * (0.92 * x + 0.40 * z) - 5.5 * t) + 0.009 * Math.sin(6.4 * (0.35 * x - 0.94 * z) - 7.9 * t + 1.3) + 0.0045 * Math.sin(11.5 * (0.75 * x + 0.66 * z) - 10.6 * t + 2.1);
const turnTo = (a, b) => { let d = (b - a) % 360; if (d > 180) d -= 360; if (d < -180) d += 360; return d; };

// ================================================================================================================================ 2 THE NUMBERS
// what a table may leave out; lengths of a leg L long (thigh + shin + shank, mm) stand for themselves in the bird's own table
const LEAST = { acc: 4, brake: 9, jerk: 90, bob: 0.25, hold: 0.5, first: 2.6, quick: [0.09, 0.0010], look: { every: [0.55, 1.9], far: 55, up: [-8, 14], tilt: 9 }, tailSpring: [13, 0.55], crestSpring: [18, 0.9], fling: [5.5, 0.08], crestIdle: 0.22, near: [24, 12], settle: 3.0, glide: null };

// ================================================================================================================================ 3 THE PATH: speed and turn follow the word with the bird's own strength
function pathOf(N) {
    const cmd = [{ t: 0, v: 0, w: 0, to: null }], P = [];                                     // P: one row a step { x, z, th, v, a, w, stop }
    const hook = { move: null };                                                               // (set down somewhere else: he has flown)
    const next = (i, p = P[i - 1]) => {
        const t = i * DT; let c = cmd[0]; for (const q of cmd) if (q.t <= t) c = q;
        const m = hook.move?.(t - DT, t); if (m) return { x: m.x, z: m.z, th: m.th, v: 0, a: 0, w: 0, vt: 0, there: false, c, moved: true };
        let vt = c.v, wt = c.w;
        if (c.to) {                                                                            // to a place: he turns toward it as he goes, and slows down before it
            const dx = c.to[0] - p.x, dz = c.to[1] - p.z, d = Math.hypot(dx, dz), e = turnTo(p.th / RAD, Math.atan2(dx, dz) / RAD) * RAD;
            const left = Math.max(0, d - 12), can = Math.sqrt(2 * 0.55 * N.brake * 1000 * left) / 1000;
            if (p.there || left < 6) { vt = 0; wt = c.face == null ? 0 : clamp(turnTo(p.th / RAD, c.face) * RAD * 4, -3, 3); }
            else { wt = clamp(e * 5, -1, 1) * Math.min(4.5, 1.6 + 2.2 * p.v); vt = Math.min(c.v, can) * clamp(1.15 - Math.abs(e) / 1.6, 0.12, 1); }
        }
        const want = clamp((vt - p.v) * (vt < p.v ? 26 : 9), -N.brake, N.acc), a = p.a + clamp(want - p.a, -N.jerk * DT, N.jerk * DT) , v = Math.max(0, p.v + a * DT);
        const w = p.w + clamp(wt - p.w, -16 * DT, 16 * DT), th = p.th + w * DT;
        return { x: p.x + Math.sin(th) * v * 1000 * DT, z: p.z + Math.cos(th) * v * 1000 * DT, th, v: vt === 0 && v < 0.004 ? 0 : v, a: vt === 0 && v < 0.004 ? 0 : a, w: Math.abs(wt) < 1e-6 && Math.abs(w) < 0.02 ? 0 : w, vt, there: !!(c.to && (p.there && p.c === c || Math.hypot(c.to[0] - p.x, c.to[1] - p.z) < 18)), c };
    };
    // a row that was let go (makeWalk, letGo) and is asked for again, as the place she flew up from a while ago: reckoned from the nearest kept one, and then it stays
    const row = (i) => { if (P[i]) return P[i]; let m = i, p; while (!P[m]) m--; p = P[m]; while (m < i) p = next(++m, p); return P[i] = p; };
    const upTo = (t) => { if (!P.length) P.push({ x: 0, z: 0, th: 0, v: 0, a: 0, w: 0, vt: 0, there: false, c: cmd[0] }); const n = Math.ceil(t / DT) + 2; while (P.length <= n) P.push(next(P.length)); };
    return {
        P, cmd, upTo, hook, row,
        cut(t) { P.length = Math.max(Math.min(P.length, 1), Math.min(P.length, Math.floor(t / DT) + 1)); },
        say(t, c) { while (cmd.length > 1 && cmd[cmd.length - 1].t > t) cmd.pop(); cmd.push({ to: null, ...c, t }); },
        at(t) { upTo(t); const u = Math.max(0, t / DT), i = Math.floor(u), f = u - i, a = row(i), c = row(i + 1), b = c.moved ? a : c; return { x: mix(a.x, b.x, f), z: mix(a.z, b.z, f), th: mix(a.th, b.th, f), v: mix(a.v, b.v, f), a: mix(a.a, b.a, f), w: mix(a.w, b.w, f), vt: a.vt }; },
    };
}

// ================================================================================================================================ 4 THE STEPS
export function makeWalk(table, opts = {}) {
    const N = { ...LEAST, ...table, look: { ...LEAST.look, ...(table.look || {}) } }, seed = opts.seed ?? 1, body = opts.body, g = body.legs.L, k_ = 1 / body.mm, path = pathOf(N);
    const lf = [(g.K[1] - g.H[1]) * k_, (g.K[2] - g.H[2]) * k_], lt = g.lt * k_, ls = g.ls * k_, foot0 = N.stand.foot, sole = g.F[1] * k_, hipRest = [g.H[0] * k_, 0, 0], drop = N.rest.hip - g.H[1] * k_;
    const row = (q) => (v) => along(N.v, N[q], v), stride = row('stride'), duty = row('duty'), ahead = row('ahead'), wide = row('wide');
    const gait = {}; for (const w of ['walk', 'run']) { gait[w] = {}; for (const q of ['femur', 'tibia', 'shank']) gait[w][q] = through(N.swing.s, N[w][q]); gait[w].stance = through([0, 0.45, 1], N[w].stance); }
    const runs = (v) => sm((v - N.runs[0]) / (N.runs[1] - N.runs[0])), sw = (q, s, v) => { const r = runs(v); return mix(gait.walk[q](s), gait.run[q](s), r); }, thigh = (s, v) => mix(gait.walk.stance(s), gait.run.stance(s), runs(v));
    // the foot of a leg in the air from the hip, by the turns of its three bones over the ground: [up, ahead]
    const reach = (s, v) => { const a = sw('femur', s, v) * RAD, b = sw('tibia', s, v) * RAD, c = sw('shank', s, v) * RAD; return [drop * -1 + lf[0] * Math.cos(a) + lf[1] * Math.sin(a) - lt * Math.cos(b) - ls * Math.cos(c), lf[1] * Math.cos(a) - lf[0] * Math.sin(a) - lt * Math.sin(b) + ls * Math.sin(c)]; };
    const LEGS = [['L', 1, 0], ['R', -1, 0.5]], put = (b, x, z) => { const c = Math.cos(b.th), s = Math.sin(b.th); return [b.x + x * c + z * s, b.z - x * s + z * c]; };
    const still = (v) => sm((v - 0.02) / 0.16);                                               // 0 standing .. 1 going
    const place = (g_, td, v) => { const T = 1 / rate(v), b = path.at(td + (v > 0.05 ? 0.5 * duty(v) * T : 0)), m = still(b.v), h = path.at(td), p = put(b, g_ * mix(foot0[0], wide(b.v), m), mix(foot0[1], ahead(b.v), m)); return [p[0], p[1], mix(h.th, b.th, 0.6)]; };
    function rate(v) { return Math.max(N.least ?? 1.1, v * 1000 / stride(v)); }
    const R = [];                                                                             // one row a step: { c, f, feet: [{ x, z, th, on, s, from, to, du }], head .., tail .., crest .. }
    const hipAt = (b, v) => along(N.v, N.hip, v);
    const air = N.air ? makeAir(N, { body, seed }) : null, leaves = (t) => path.row(Math.max(0, Math.min(path.P.length - 1, Math.round(t / DT))));
    if (air) path.hook.move = (a, b) => air.move(a, b, leaves);
    const does = N.acts ? makeActs(N) : null; if (does) { const m0 = path.hook.move; path.hook.move = (a, b) => m0?.(a, b) ?? does.move(a, b, leaves); }      // (a bird that dances: words made of states, bird_long.js)
    function first(b = path.at(0)) {
        const h = headGoal(b, 0, 0);
        return { c: 0.0, f: 0, on: 0, owe: 0, feet: LEGS.map(([, s]) => { const p = put(b, s * foot0[0], foot0[1] + s * (N.stand.step ?? 0) * 0.5); return { x: p[0], z: p[1], th: b.th, on: true, s: 0.4, from: null, to: null, du: 0.6, t: -9 }; }), h: { yaw: h.yaw, pitch: h.pitch, roll: h.roll, jump: null, k: 0, at: 0 }, tail: [N.stand.tail, 0, N.stand.fan, 0, 0, 0], crest: [N.crestIdle, 0], up: [0, 0], alert: 0 };
    }
    function step(i) {
        if (path.P[i]?.moved) { const r = first(path.P[i]); r.crest = R[i - 1].crest; return r; }                         // (he has just come down here)
        const p = R[i - 1], t = i * DT, b = path.at(t), v = b.v, go = v + 0.03 * Math.abs(b.w), r = { feet: null }, moving = go > 0.03 || (b.vt > 0.05);
        let f = moving ? rate(Math.max(v, 0.02)) : 0, c0 = p.c;
        r.on = p.on;
        if (moving) {
            if (p.f === 0) {                                                                   // from a stand: the foot that lies farther back goes first, at once
                const back = LEGS.map((_, j) => { const q = p.feet[j]; return (q.x - b.x) * Math.sin(b.th) + (q.z - b.z) * Math.cos(b.th); }), j = back[0] <= back[1] ? 0 : 1;
                c0 = Math.floor(p.c) + 1 + duty(0.3) - LEGS[j][2] - 1e-3; r.on = 0;
            }
            f = Math.max(f, mix(N.first, 0, sm(r.on / 0.8)));                                     // (his first step is quick)
            r.owe = 1.05;
        } else if (p.owe > 0) { f = Math.max(N.settle, Math.min(p.f, 6)); r.owe = Math.max(0, p.owe - f * DT); if (r.owe === 0) f = 0; } else r.owe = 0;
        r.f = f; r.c = c0 + f * DT; r.on += f * DT;
        const du = duty(Math.max(v, 0.2));
        r.feet = LEGS.map(([, sd, off], j) => {
            const a = p.feet[j], q = { ...a }, c1 = r.c + off, ph = c1 - Math.floor(c1), ph0 = c0 + off - Math.floor(c0 + off);
            if (a.on) {
                q.s = Math.min(1, ph / du);
                if (f > 0 && ph >= du && (ph0 < du || p.f === 0 || a.s < 1) && r.feet?.[1 - j]?.on !== false) {
                    const to = place(sd, t + (1 - ph) / f, v), far = [(to[0] - a.x) * Math.sin(b.th) + (to[1] - a.z) * Math.cos(b.th), (to[0] - a.x) * Math.cos(b.th) - (to[1] - a.z) * Math.sin(b.th)];
                    if (moving || Math.abs(far[0]) > N.near[0] || Math.abs(far[1]) > N.near[1] || Math.abs(to[2] - a.th) > 0.3) Object.assign(q, { on: false, from: [a.x, a.z, a.th, hipAt(b, v), b.x, b.z], to, du: ph, s: 0, t });
                }
            } else {
                if (ph < ph0) { q.on = true; q.x = a.to[0]; q.z = a.to[1]; q.th = a.to[2]; q.s = 0; q.from = q.to = null; q.t = t; }
                else {
                    q.s = clamp((ph - a.du) / (1 - a.du), 0, 1);
                    const left = (1 - ph) / Math.max(f, 1), to = place(sd, t + left, v), h = 1 - Math.exp(-DT / Math.max(0.02, 0.30 * left));
                    q.to = q.s > 0.93 ? a.to : [mix(a.to[0], to[0], h), mix(a.to[1], to[1], h), mix(a.to[2], to[2], h)];
                }
            }
            return q;
        });
        life(r, p, b, t, moving);
        return r;
    }

    // ============================================================================================================================ 5 HEAD, TAIL, CREST: each with a mind of its own
    const says = [];                                                                          // what he has been told: { t, ...word }
    const told = (word, t) => { let x; for (const q of says) if (q.t <= t && q[word] !== undefined && !(q.t1 < t)) x = q; return x; };
    // where he looks now: his own idea, or the word's. yaw from the body's heading
    function headGoal(b, t, n) {
        const w = told('look', t);
        if (w && w.look) return { yaw: b.th / RAD + w.look[0], pitch: w.look[1] || 0, roll: w.look[2] || 0, own: false };
        const L = N.look, r = (e) => hash(n * 7 + e, seed), still_ = 1 - sm(b.v / 0.5), far = L.far * mix(0.12, 1, still_), back = r(3) > 0.80 ? 1.55 : 1;
        return { yaw: b.th / RAD + (r(1) * 2 - 1) * far * back, pitch: mix(L.up[0], L.up[1], r(2)) * mix(0.35, 1, still_), roll: r(4) > 0.72 ? (r(5) * 2 - 1) * L.tilt * still_ : 0, own: true, wait: mix(L.every[0], L.every[1], r(6) ** 1.5) * mix(2.2, 1, still_) };
    }
    function life(r, p, b, t, moving) {
        // THE HEAD'S TURN: it stands still in space until it lies too far from where he wants to look; then it jumps there in a tenth of a second
        const h = { ...p.h }; r.h = h;
        const w = told('look', t), v = b.v;
        if (h.jump) { const j = h.jump, k = sm((t - j.t) / j.T); h.yaw = j.a[0] + j.d[0] * k; h.pitch = j.a[1] + j.d[1] * k; h.roll = j.a[2] + j.d[2] * k; if (k >= 1) h.jump = null; }
        else {
            const off = Math.abs(turnTo(h.yaw, b.th / RAD + (h.rel ?? 0))), due = t >= (h.next ?? 0.4), ask = w && w !== h.word, lost = off > mix(16, 9, sm(v / 1.5));
            if (due || ask || lost) {
                if (due || ask) h.k = (h.k || 0) + 1;
                const G = headGoal(b, t, h.k); if (lost && !due && !ask) { G.yaw = b.th / RAD + (h.rel ?? 0) + b.w / RAD * 0.12; G.pitch = h.pitch; G.roll = h.roll; }
                const d = [turnTo(h.yaw, G.yaw), G.pitch - h.pitch, G.roll - h.roll], big = Math.hypot(d[0], d[1], d[2] * 0.5);
                if (big > 1.5) h.jump = { t, T: N.quick[0] + N.quick[1] * big, a: [h.yaw, h.pitch, h.roll], d };
                if (due || ask) { h.next = t + (G.wait ?? 1e9); h.rel = turnTo(b.th / RAD, G.yaw); h.word = w; }
            }
            if (!w && h.word) { h.word = null; h.next = t; }
        }
        // THE TAIL is a rudder and a brake: a spring that is thrown up when he brakes, laid over in a turn, and comes down slowly
        const T = p.tail, W = told('tail', t)?.tail, brake = clamp((-b.a - 1.5) / Math.max(1, N.brake - 1.5), 0, 1), stopped = !moving && p.f > 0;
        r.alert = Math.max(p.alert - DT / 1.6, brake > 0.45 ? 1 : 0);
        const goal = W?.down ?? mix(mix(N.stand.tail, along(N.v, N.tail, v), still(v)), N.flingTo ?? -52, clamp(1.35 * sm(r.alert / 0.8), 0, 1) * mix(1, 0.0, sm(v / (N.v[3] ?? 3) - 1))), gf = W?.fan ?? mix(mix(N.stand.fan, along(N.v, N.fan, v), still(v)), 1, 0.85 * brake + 0.25 * r.alert) + 0.25 * clamp(Math.abs(b.w) / 4, 0, 1) * still(v), gy = W?.yaw ?? clamp(-b.w * 9, -26, 26) * still(v);
        const [om, ze] = N.tailSpring, spring = (x, d, to, o = om, z = ze) => { const a = o * o * (to - x) - 2 * z * o * d; return [x + (d + a * DT) * DT, d + a * DT]; };
        const s1 = spring(T[0], T[1], goal, brake > 0.2 || W ? om * 1.25 : om * mix(0.42, 1, still(v)), ze), s2 = spring(T[2], T[3], gf, om, 0.9), s3 = spring(T[4], T[5], gy, om * 0.8, 0.7);
        r.tail = [...s1, ...s2, ...s3];
        const C = told('crest', t)?.crest, cg = C ?? Math.max(N.crestIdle + 0.30 * (hash(Math.floor(t / 2.7), seed + 3) > 0.6 ? 1 : 0) * (1 - still(v)), 0.95 * sm(r.alert * 1.6), 0.10 * still(v));
        r.crest = spring(p.crest[0], p.crest[1], cg, C != null || cg > p.crest[0] ? N.crestSpring[0] : N.crestSpring[0] * 0.16, N.crestSpring[1]);
        r.up = spring(p.up[0], p.up[1], 0.9 * brake + 0.35 * r.alert * (1 - still(v)), 15, 0.8);                                                                              // the trunk rears a little when he brakes
    }

    // ============================================================================================================================ 6 WHAT HE DOES (each a hill over time: from .. until, with its own way in and out)
    const hill = (t, a, b, i, o) => (t <= a || t >= b + o ? 0 : Math.min(sm((t - a) / i), 1 - sm((t - b) / o)));
    const span = (word, t) => { let k = 0, q0 = null; for (const q of says) if (q[word] && q.t <= t) { const n = q[word] === true ? 1 : typeof q[word] === 'number' ? q[word] : q[word].for ?? 1, H = { sun: [0.9, 0.8], bob: [0.05, 0.05], beat: [0.25, 0.3], shake: [0.12, 0.2], call: [0.25, 0.3], oneLeg: [0.8, 0.6], hunch: [1.1, 0.7] }[word], len_ = { bob: n * 0.42, beat: 0.5 + n / 3.1, shake: 0.9 * n, call: N.longCall ? 1.5 + n / N.longCall.notes : 0.5 + 0.75 * n, sun: n, oneLeg: n, hunch: n }[word], x = hill(t, q.t, q.t + len_, H[0], H[1]); if (x > k) { k = x; q0 = { ...q, u: t - q.t, n }; } } return [k, q0]; };
    // a short flight out of the run: a leap, a few beats, a glide on open wings, the feet ahead, and on he runs (his way over the ground goes on under it)
    function flight(t) {
        for (const q of says) if (q.glide && q.t <= t) {
            const G = { metres: 2.2, high: 280, beats: 3, ...(q.glide === true ? {} : q.glide) }, v0 = Math.max(1.5, path.at(q.t).v), T = G.metres / v0, u = (t - q.t) / T;
            if (u >= 1.06) continue;
            const x = clamp(u, 0, 1), up = sm(x / 0.30), dn = 1 - Math.pow(clamp((x - 0.30) / 0.70, 0, 1), 1.7), tb = Math.min(0.42 * T, G.beats / 7.2);
            return { u, T, high: G.high * up * dn, open: sm(u * T / 0.12) * (1 - sm((u * T - T + 0.02) / 0.16)), legs: sm(u * T / 0.09) * (1 - sm((u - 0.93) / 0.07)), beat: 1 - sm((t - q.t - tb) / 0.12), phase: 0.93 + (t - q.t) * 7.2, rise: sm(u / 0.1) * (1 - sm((u - 0.18) / 0.2)), land: sm((u - 0.74) / 0.2) * (1 - sm((u - 1.0) / 0.06)) };
        }
        return null;
    }
    // THE LISTS LET GO: a step needs only the one before it. Ten seconds stay, and one entry every ten seconds for whoever goes back in time (from there it is reckoned forward again, to the same bird); without this
    // a walking bird kept a third of a megabyte more every second
    const KEEP = 10, MARK = Math.round(10 / DT), P_ = path.P; let gone = 0;
    const letGo = (t) => { const to = Math.min(Math.floor((t - KEEP) / DT), R.length - 2); for (; gone < to; gone++) if (gone % MARK) { delete P_[gone]; delete R[gone]; } };
    const goBack = (t) => { const i = Math.max(0, Math.floor(t / DT)); if (i >= gone) return; const m = Math.floor(i / MARK) * MARK; P_.length = Math.min(P_.length, m + 1); R.length = Math.min(R.length, m + 1); gone = m; };
    const cut = (t) => { goBack(t); path.cut(t); if (air) for (const a of air.acts) if (a.t >= t) a.made = null; if (R.length) R.length = Math.max(1, Math.min(R.length, Math.floor(t / DT) + 1)); };
    const upTo = (t) => { goBack(t); path.upTo(t + 1.5); if (!R.length) R.push(first()); const n = Math.ceil(t / DT) + 2; while (R.length <= n) R.push(step(R.length)); letGo(t); };

    // ============================================================================================================================ 7 THE STATE AT A TIME (what bird_body.js poses)
    function at(t) {
        t = Math.max(0, t); upTo(t);
        if (told('swim', t)?.swim) return swims(t);
        const S = does ? does.over(t, ground(t), leaves) : ground(t); if (!air) return S;
        const w = told('look', t); return air.over(t, S, leaves, { look: w && w.look });
    }
    // on the water: his keel in it, the swell under him lifts and rocks him, the feet row by turns under the surface
    function swims(t) {
        const u = t / DT, i = Math.floor(u), f = u - i, A = R[i], B = R[i + 1], b = path.at(t), Q = { hip: 26, pitch: 5, fore: 112, up: 166, paddle: 1.1, foot: [26, -92, 8], stroke: 44, ...(N.swim || {}) }, deg = b.th / RAD, x = b.x / 1000, z = b.z / 1000, s = Math.sin(b.th), c = Math.cos(b.th), h = (a, l) => swell(x + a * s + l * c, z + a * c - l * s, t);
        const y = 1000 * (h(0, 0) + h(0.12, 0) + h(-0.12, 0)) / 3, slope = Math.atan2(h(0.14, 0) - h(-0.14, 0), 0.28) / RAD, tilt = Math.atan2(h(0, 0.06) - h(0, -0.06), 0.12) / RAD, rate_ = Q.paddle * mix(0.35, 1.25, sm(b.v / 0.4)), ph = TAU * (b.v > 0.02 ? (Math.hypot(b.x, b.z) / 260 + 0.2 * t) : rate_ * t * 0.4);
        const pitch = Q.pitch + 0.75 * slope + 1.2 * Math.sin(2 * ph) * sm(b.v / 0.2), roll = -0.55 * tilt + 1.4 * Math.sin(ph) * sm(b.v / 0.2), hipY = Q.hip + y + 1.2 * Math.sin(TAU * 0.6 * t), hip = [b.x, hipY, b.z], hy = turnMix(A.h.yaw, B.h.yaw, f), legs = {};
        LEGS.forEach(([k, sd], j) => { const p = ph + Math.PI * j, back = Math.max(0, -Math.sin(p)), q = put(b, sd * Q.foot[0], Q.foot[2] + Q.stroke * Math.cos(p)); legs[k] = { foot: [q[0], hipY + Q.foot[1] + 16 * Math.max(0, Math.sin(p)), q[1]], yaw: deg, toes: 26 - 20 * Math.cos(p), curl: 0.75 * (1 - back) * Math.max(0, Math.sin(p)), palm: 0.4, femur: -8 + 10 * Math.cos(p), rear: 0.3 }; });
        const eye = put(b, 0, Q.fore), lid = told('lids', t)?.lids ?? hill(t, Math.floor(t / 2.9) * 2.9 + 0.4 + 1.9 * hash(Math.floor(t / 2.9), seed + 11), Math.floor(t / 2.9) * 2.9 + 0.45 + 1.9 * hash(Math.floor(t / 2.9), seed + 11), 0.05, 0.08);
        return { at: hip, yaw: deg, pitch, roll, head: { at: [eye[0], hipY + Q.up + 0.3 * y, eye[1]], yaw: hy, pitch: mix(A.h.pitch, B.h.pitch, f) + 0.15 * slope, roll: mix(A.h.roll, B.h.roll, f) }, legs, wings: { L: SHUT, R: SHUT }, crest: 0, bill: told('bill', t)?.bill ?? 0, lids: lid, gaze: [0, 0], tail: { fan: N.fanShut ?? 9, cup: 0, down: -5 - 0.4 * slope, yaw: 0, roll: 0 }, sleek: 0.1, rouse: 0, open: 0, info: { v: b.v, c: 0, f: 0, feet: [false, false], s: [0, 0], th: deg, x: b.x, z: b.z, hop: 0, swims: true } };
    }
    function ground(t) {
        const u = t / DT, i = Math.floor(u), f = u - i, A = R[i], B = R[i + 1], b = path.at(t), v = b.v, go = still(v), c = mix(A.c, B.c, f), m = (q, j) => mix(A[q][j], B[q][j], f), deg = b.th / RAD;
        const fly = flight(t), hop = fly?.high ?? 0, [sun] = span('sun', t), [bob, Qb] = span('bob', t), [beat, Qp] = span('beat', t), [shk, Qs] = span('shake', t), [call, Qc] = span('call', t), [one1, Q1] = span('oneLeg', t), [hun] = span('hunch', t), S = N.stand, OL = N.oneLeg, s1 = Q1?.foot === 'L' ? -1 : 1;                             // (s1: the side of the leg he stands on)
        const LC = N.longCall, uc = Qc ? Qc.u : 0, endC = Qc ? 1.5 + Qc.n / (LC?.notes ?? 2.7) : 0, bow = LC && Qc ? sm(uc / 0.42) * (1 - sm((uc - 0.72) / 0.34)) : 0, thr = LC && Qc ? sm((uc - 0.78) / 0.36) * (1 - sm((uc - endC + 0.15) / 0.5)) : 0, note = LC && Qc ? 0.5 + 0.5 * Math.cos(TAU * LC.notes * (uc - 1.1)) : 0;
        // ---- the trunk: it rocks from foot to foot
        const two = TAU * 2 * c, one = TAU * c, wob = go * sm(A.f / 0.5), dd = duty(v), breath = Math.sin(TAU * 0.62 * t + 0.7) * (1 - go), mid = TAU * 2 * (dd / 2);
        const val = (q, w) => mix(S[w ?? q], along(N.v, N[q], v), go), vg = (q) => along(N.v, N[q], v) * wob;
        const rear = mix(A.up[0], B.up[0], f), pitch = val('pitch') + N.rear * rear + 0.35 * breath + (N.sunPitch ?? 18) * sun + 0.8 * Math.sin(two - mid + 1.2) * wob * (1 - (fly?.legs ?? 0)) + (fly ? 14 * fly.rise + 12 * fly.land : 0) + 9 * bob * Math.sin(TAU * (Qb ? Qb.u / 0.42 : 0)) ** 2 - 16 * beat + (LC ? bow * (LC.trunk ?? [-18, 7])[0] + thr * ((LC.trunk ?? [-18, 7])[1] + 1.2 * note) : 0);
        const hipY = val('hip') + vg('bounce') * Math.cos(two - mid) + 0.5 * breath - 7 * sun - 7 * rear - 9 * bob * Math.sin(TAU * (Qb ? Qb.u / 0.42 : 0)) ** 2 - 10 * beat + hop;
        const side = vg('sway') * Math.sin(one + TAU * 0.25 - TAU * dd / 2), lean = -clamp(v * b.w / 9.81, -0.6, 0.6) / RAD * 0.8;
        const over1 = one1 && OL ? one1 * s1 * OL.over * S.foot[0] : 0, hip = put(b, side + over1, 0), yaw = deg + vg('twist') * Math.sin(one - TAU * dd / 2 + 0.4), roll = lean + vg('roll') * Math.sin(one + TAU * 0.25 - TAU * dd / 2) + 5 * shk * Math.sin(TAU * 7.5 * (Qs ? Qs.u : 0)) - (one1 && OL ? one1 * s1 * OL.roll : 0);
        // ---- the head: an even way through space; at a walk it lingers a little at every step
        const st = 2 * c - Math.floor(2 * c), lag = N.bob * go * (1 - runs(v)) * stride(Math.max(v, 0.25)) * 0.5 * (sm((st - N.hold * 0.5) / (1 - N.hold * 0.5)) - st), hy = turnMix(A.h.yaw, B.h.yaw, f), hp = mix(A.h.pitch, B.h.pitch, f), hr = mix(A.h.roll, B.h.roll, f);
        const turnd = turnTo(deg, hy), fore = val('fore') + lag - N.back * rear - 30 * sun - (Math.abs(turnd) > 40 ? (Math.abs(turnd) - 40) * 0.22 : 0), up = val('up') + N.high * rear * 0.6 + 2 * sun, bp = Qp ? 3.1 * Math.max(0, Qp.u - 0.25) % 1 : 0, bk = Qp && Qp.u > 0.25 ? (bp < 0.36 ? sm(bp / 0.22) : 1 - sm((bp - 0.36) / 0.50)) : 0, PK = N.strikeAt ?? { high: 176, low: 96, fore: 172, pitch: [6, -62], side: 26 };
        const bs = beat * PK.side * (Qp && Math.floor(3.1 * Math.max(0, Qp.u - 0.25)) % 2 ? 1 : -1) * (1 - bk), eye = put(b, bs * 0.9, mix(fore, PK.fore, beat)), hipE = val('hip') - 7 * sun;
        const H = { at: [eye[0] + 0, mix(hipE + up + 0.3 * breath, mix(PK.high, PK.low, bk), beat) + hop + 6 * (fly?.rise ?? 0), eye[1]], yaw: hy + bs * 1.4, pitch: mix(hp + 0.5 * breath, mix(PK.pitch[0], PK.pitch[1], bk), beat) + 6 * sun + 30 * call * (N.callUp ?? 0) - 8 * call * (1 - (N.callUp ?? 0)), roll: hr + (beat ? 8 * Math.sin(TAU * 1.55 * (Qp ? Qp.u : 0)) * beat : 0) + 26 * shk * Math.sin(TAU * 7.5 * (Qs ? Qs.u : 0) + 0.6) };
        const shiftHead = (q, k) => { const s_ = Math.sin(H.yaw * RAD), c_ = Math.cos(H.yaw * RAD); H.at[0] += k * q.fore * s_; H.at[1] += k * q.up; H.at[2] += k * q.fore * c_; H.pitch = mix(H.pitch, q.pitch, k); H.yaw = H.yaw + turnTo(H.yaw, deg) * 0; };
        if (hun && N.hunch) shiftHead(N.hunch, hun * (1 - Math.max(bow, thr)));
        if (bow) { shiftHead(LC.bow, bow); H.yaw = turnMix(H.yaw, deg, bow); H.roll *= 1 - bow; }                      // the long call: he bows, then throws his head back and cries, note upon note
        if (thr) { shiftHead({ ...LC.throw, pitch: LC.throw.pitch - 9 * note }, thr); H.yaw = turnMix(H.yaw, deg, thr); H.roll *= 1 - thr; H.at[1] += 7 * note * thr; }
        H.at[0] += over1 * 0.6 * Math.cos(b.th); H.at[2] -= over1 * 0.6 * Math.sin(b.th);
        // ---- the legs
        const legs = {}, r0 = pitch - N.rest.pitch;
        LEGS.forEach(([s, sd], j) => {
            const a = A.feet[j], q = B.feet[j], on = a.on && q.on, L = N.floor != null ? { floor: N.floor } : {};      // (table floor: 0: no toe of his goes under the ground he walks on)
            const vv = Math.max(v, 0.25), hp_ = put({ ...b, th: yaw * RAD }, side + sd * hipRest[0], 0);
            if (a.on) {
                const S_ = on && q.s >= a.s ? mix(a.s, q.s, f) : a.s, k = go * sm(A.f / 0.5), peel = sm((S_ - N.peelFrom) / (1 - N.peelFrom)) * along(N.v, N.peel, v) * k * (A.f > 0 ? 1 : 0), Lt = N.toe, up_ = Lt * Math.sin(peel * RAD), fw = Lt * (1 - Math.cos(peel * RAD)), strike = N.strike * (1 - sm(S_ / 0.16)) * k * (A.f > 0 ? 1 : 0);
                L.foot = [a.x + fw * Math.sin(a.th), sole + up_, a.z + fw * Math.cos(a.th)]; L.yaw = a.th / RAD; L.toes = peel - strike; L.curl = 0; L.palm = 0; L.femur = mix(S.femur ?? 0, thigh(S_, vv), k) - r0; L.lay = 0;
                L.rear = peel > 0 ? 0.15 : 0.35;
            } else {
                const s_ = q.on ? mix(a.s, 1, f) : mix(a.s, q.s, f), to = q.to ? [0, 1, 2].map((n) => mix(a.to[n], q.to[n], f)) : a.to, w0 = sm(s_ / 0.22), w1 = sm((s_ - 0.62) / 0.38), [y_, z_] = reach(s_, vv), e = reach(0, vv), pl = along(N.v, N.peel, v), lo = [a.from[0] + N.toe * (1 - Math.cos(pl * RAD)) * Math.sin(a.from[2]), a.from[1] + N.toe * (1 - Math.cos(pl * RAD)) * Math.cos(a.from[2])];
                const free = [hp_[0] + z_ * Math.sin(b.th) + sd * mix(0, along(N.v, N.wide, v) - hipRest[0], s_) * Math.cos(b.th), hp_[1] + z_ * Math.cos(b.th) - sd * mix(0, along(N.v, N.wide, v) - hipRest[0], s_) * Math.sin(b.th)], y0 = sole + N.toe * Math.sin(pl * RAD) * go;
                const calm = 1 - go;                                                           // (a small step on the spot: a plain arch)
                let y = mix(y0, Math.max(sole + 2, hipY + y_), w0), x = mix(lo[0], free[0], w0), z = mix(lo[1], free[1], w0);
                x = mix(x, to[0], w1); z = mix(z, to[1], w1); y = mix(y, sole, sm((s_ - 0.70) / 0.30));
                if (calm > 0) { const e_ = sm(s_), y2 = sole + 22 * Math.sin(Math.PI * s_); x = mix(x, mix(a.from[0], to[0], e_), calm); z = mix(z, mix(a.from[1], to[1], e_), calm); y = mix(y, y2, calm); }
                if (N.steps) [x, y, z] = longStep(N.steps, s_, lo, to, y0, sole, along(N.v, N.steps.lift, v) * mix(0.25, 1, go), (1 - duty(v)) / rate(v) * v * 1000, b.th, v);      // (a long leg's own way from place to place: bird_long.js)
                L.foot = [x, y, z]; L.yaw = mix(a.from[2], to[2], sm(s_)) / RAD; L.femur = mix(S.femur ?? 0, sw('femur', s_, vv), mix(0.3, 1, go)) - r0;
                const fist = sm((s_ - 0.02) / 0.22) * (1 - sm((s_ - 0.58) / 0.26)); L.curl = 0.85 * fist; L.palm = sm(s_ / 0.16) * (1 - sm((s_ - 0.66) / 0.32)); L.toes = mix(pl * go, 0, sm(s_ / 0.25)) - N.strike * go * sm((s_ - 0.62) / 0.3); L.rear = 0.35;
            }
            if (fly && fly.legs > 0) {                                                         // drawn up under him, then reaching ahead for the ground
                const F = N.air ?? { tuck: [-34, -58], reach: [58, -112] }, z = mix(F.tuck[0], F.reach[0], fly.land), y = mix(F.tuck[1], F.reach[1], fly.land), p = put(b, sd * 14, z), k = fly.legs, q = [p[0], hipY + y, p[1]];
                L.foot = [0, 1, 2].map((n) => mix(L.foot[n], q[n], k)); L.curl = mix(L.curl, 0.75 * (1 - fly.land), k); L.palm = mix(L.palm, 1 - 0.5 * fly.land, k); L.femur = mix(L.femur, mix(16, 26, fly.land) - r0, k); L.toes = mix(L.toes, -14 * fly.land, k); L.yaw = deg + turnTo(deg, L.yaw) * (1 - k);
            }
            if (one1 && OL && sd === -s1) {                                                    // this leg is drawn up into the belly's feathers
                const p = put({ ...b, th: yaw * RAD }, side + over1 + sd * OL.side, OL.ahead), q_ = [p[0], hipY - (N.stand.hip - OL.lift) , p[1]], w1 = sm(one1 / 0.75);
                L.foot = L.foot.map((v_, n) => mix(v_, q_[n], w1)); L.curl = mix(L.curl, 0.95, w1); L.palm = mix(L.palm ?? 0, 1, sm(one1 / 0.35)); L.toes = mix(L.toes ?? 0, 0, w1); L.femur = mix(L.femur, 20, w1);
            }
            legs[s] = L;
        });
        // ---- the rest
        const wings = wingsAt(t, sun, fly), blinkAt = Math.floor(t / 2.9), bt = blinkAt * 2.9 + 0.4 + 1.9 * hash(blinkAt, seed + 11), lid = told('lids', t)?.lids ?? Math.max(hill(t, bt, bt + 0.05, 0.05, 0.08), ...says.filter((q) => q.blink && q.t <= t).map((q) => hill(t, q.t, q.t + 0.06, 0.06, 0.09)), 0.55 * sun * (0.5 + 0.5 * Math.sin(t * 0.9)), 0.9 * shk);
        const open = Math.max(told('bill', t)?.bill ?? 0, LC ? Math.max(thr * LC.bill * (0.28 + 0.72 * note), bow * 0.30) : call * (N.callBill ?? 0.25) * (0.75 + 0.25 * Math.sin(TAU * 1.3 * (Qc ? Qc.u : 0))), beat * 0.12);
        // (the tail lies on the ground, it does not go through it)
        const tl = N.tailLength ?? 230, low = Math.asin(clamp((hipY - 70 * Math.sin(pitch * RAD) - 14) / tl, -1, 1)) / RAD - pitch;
        return {
            at: [hip[0], hipY, hip[1]], yaw, pitch, roll, head: H, legs, wings, crest: clamp(m('crest', 0), 0, 1.15), bill: open, lids: lid, gaze: [clamp(turnTo(hy, hy) * 0.2, -6, 6), 0],
            tail: { fan: mix(N.fanShut ?? S.fanShut ?? 9, N.fanOpen ?? 60, clamp(Math.max(m('tail', 2), (N.sunFan ?? 0.45) * sun, fly ? 0.35 * fly.open + 0.15 * fly.land : 0), 0, 1.1)), cup: mix(N.cup ?? 0, 4, clamp(Math.max(m('tail', 2), sun), 0, 1)), down: Math.min(low, m('tail', 0) + 1.0 * breath + 2.0 * Math.sin(two - mid - 1.0) * wob + 14 * sun - (fly ? 26 * fly.land : 0)), yaw: m('tail', 4) - 1.5 * Math.sin(one - 0.6) * wob, roll: 0.8 * m('tail', 4) },
            sleek: clamp(mix(S.sleek, along(N.v, N.sleek, v), go) + 0.35 * sm(A.alert) - 0.6 * sun, 0, 1), rouse: Math.max(0.95 * sun, 1.0 * shk), open: sm(((N.spread?.[0] ?? 0.95) - wings.L.fold) / (N.spread?.[1] ?? 0.42)),
            info: { v, c, f: A.f, feet: A.feet.map((q) => q.on && !(fly && fly.legs > 0.5)), s: A.feet.map((q) => q.s), th: deg, x: b.x, z: b.z, hop },
        };
    }
    const turnMix = (a, b, k) => a + turnTo(a, b) * k;
    // the wings: shut; held off his sides in the sun; open for a leap (wing_law.js's words)
    function wingsAt(t, sun, fly) {
        const q = told('wings', t)?.wings;
        if (q) return { L: { ...SHUT, ...(q.L || q) }, R: { ...SHUT, ...(q.R || q) } };
        if (fly && fly.open > 0) {
            const a = beatState(fly.phase, { slow: 0.55, size: fly.beat, held: fly.land > 0.5 ? HELD.brake : HELD.glide }), k = 1 - fly.open, o = {};
            for (const n of new Set([...Object.keys(a), ...Object.keys(SHUT)])) o[n] = mix(a[n] ?? 0, SHUT[n] ?? 0, k);
            return { L: o, R: o };
        }
        const o = sun > 0 ? { ...SHUT, off: [(N.sunWings ?? [20, 16])[0] * sun, (N.sunWings ?? [20, 16])[1] * sun] } : SHUT;
        return { L: o, R: o };
    }
    const api = {
        N, path, at, upTo, cut, says,
        // a whole plan at once: [[t, speed, turn] | [t, { word .. }] | [t, { to: [x, z] mm, speed }]]
        plan(list) { for (const [t, a, b] of list) { if (typeof a === 'number') path.say(t, { v: a, w: b || 0 }); else if (a.to) path.say(t, { v: a.speed ?? 1, w: 0, to: a.to, face: a.face }); else if (a.fly) air?.add({ t, ...a }); else if ((a.act || a.dance) && does) does.add({ t, ...a }); else says.push({ t, ...a }); } says.sort((x, y) => x.t - y.t); cut(0); },
        tell(t, word) { cut(t); if (word.fly) { air?.add({ t, ...word }); return; } if ((word.act || word.dance) && does) { does.add({ t, ...word }); return; } says.push({ t, ...word }); says.sort((x, y) => x.t - y.t); },
        go(t, c) { cut(t); path.say(t, c); },
        rows: R,
    };
    return api;
}

// ================================================================================================================================ 8 THE ENGINE'S CASE: a glb whose extras.bestiary.motion.case is 'bird'
export function birdMotion(bones, seed, group, sp, opts = {}, record = null, ex = null) {
    const THREE = globalThis.THREE, N = record, own = ex?.body, root = bones.get('root');
    if (!N || !own || !root) return null;
    const names = [...bones.keys()].filter((n) => { let b = bones.get(n); while (b && b !== root) b = b.parent; return b === root; }), order = [], seen = new Set();
    const add = (b) => { if (bones.get(b.name) === b && !seen.has(b.name)) { seen.add(b.name); order.push(b.name); } for (const c of b.children) add(c); };
    add(root);
    const base = root.parent, up = new THREE.Matrix4(), M = new THREE.Matrix4(), I = new Map(), W0 = [], parent = [], inBase = new THREE.Matrix4();
    group.updateMatrixWorld(true); up.copy(base.matrixWorld).invert();
    for (const n of order) { const b = bones.get(n); M.multiplyMatrices(up, b.matrixWorld); W0.push(M.toArray()); let p = b.parent; while (p && p !== base && !(bones.get(p.name) === p && seen.has(p.name))) p = p.parent; parent.push(p && p !== base ? order.indexOf(p.name) : -1); }
    const body = makeBody({ ...own, names: order, parent, W0, mm: 0.001 }), W = makeWalk(N, { seed, body }), pose = new Map(), size = () => group.scale.x || 1;
    const list = [...(opts.walk?.schedule || []).map(([t, v, w]) => [t, v, w || 0]), ...(opts.life?.schedule || [])];
    if (list.length) W.plan(list);
    const J = order.map((n) => bones.get(n)), P = new THREE.Matrix4(), Q = new THREE.Matrix4(), q = new THREE.Quaternion(), x = new THREE.Vector3(), one = new THREE.Vector3();
    const mats = order.map(() => new THREE.Matrix4());
    let last = null, now = 0, host = null;
    const shapes = [];
    group.traverse((o) => { if (o.isMesh && o.morphTargetDictionary?.sleek !== undefined) shapes.push(o); });
    function take(S) {
        body.whole(S, pose);
        order.forEach((n, i) => {
            const m = pose.get(n), A = mats[i], e = A.elements;
            e[0] = m[0]; e[1] = m[1]; e[2] = m[2]; e[3] = 0; e[4] = m[3]; e[5] = m[4]; e[6] = m[5]; e[7] = 0; e[8] = m[6]; e[9] = m[7]; e[10] = m[8]; e[11] = 0; e[12] = m[9]; e[13] = m[10]; e[14] = m[11]; e[15] = 1;
            if (parent[i] < 0) Q.copy(A); else Q.multiplyMatrices(P.copy(mats[parent[i]]).invert(), A);
            Q.decompose(x, q, one); J[i].position.copy(x); J[i].quaternion.copy(q);
        });
        for (const o of shapes) { const D = o.morphTargetDictionary, F = o.morphTargetInfluences; F[D.sleek] = Math.max(S.sleek ?? 0, N.spread ? N.spread[2] * slimBy(S.wings) : S.open ?? 0); if (D.laid !== undefined) F[D.laid] = Math.max(S.laid ?? 0, (N.spread?.[3] ?? 0) * slimBy(S.wings)); if (D.open !== undefined) F[D.open] = S.open ?? 0; if (D.rouse !== undefined) F[D.rouse] = S.rouse ?? 0; for (const k in N.opens ?? {}) if (D[k] !== undefined) F[D[k]] = sm((N.opens[k][0] - Math.min(S.wings.L.fold, S.wings.R.fold)) / N.opens[k][1]); }      // (N.opens: feathers that change places in turn as the wing folds: shape: [the fold at which it is done, over how much of it])
        const air = host?.uniforms?.plumage?.air; if (air) air.value = S.open ?? 0;                      // (the sun comes through an open wing)
        group.updateMatrixWorld(true);
        return (last = S);
    }
    const motion = (t) => { now = t; return take(W.at(t)); };
    const ctl = {
        get now() { return now; }, set now(t) { now = t; },
        speed(v) { const c = W.path.at(now); W.go(now, { v, w: c.vt === undefined ? 0 : W.path.cmd[W.path.cmd.length - 1].w || 0 }); }, turn(w) { W.go(now, { v: W.path.cmd[W.path.cmd.length - 1].v, w }); },
        walkTo(p, o = {}) { const a = Array.isArray(p) ? (p.length > 2 ? [p[0], p[2]] : p) : [p.x, p.z], l = group.worldToLocal(new THREE.Vector3(a[0], group.position.y, a[1])); W.go(now, { v: o.speed ?? N.usual ?? 1, w: 0, to: [l.x * 1000, l.z * 1000], face: o.face }); },
        setHeading(h) { const p = W.path.at(now); W.go(now, { v: 0, w: 0, to: [p.x, p.z], face: h / RAD }); }, moving: () => (last?.info.v ?? 0) > 0.03,
        place: () => { const p = W.path.at(now); return { x: p.x / 1000 * size(), z: p.z / 1000 * size(), heading: p.th, speed: p.v }; },
    };
    const say = (word) => { W.tell(now, word); return animal; };
    const animal = {
        look: (yaw, pitch = 0, roll = 0) => say({ look: yaw == null ? null : [yaw, pitch, roll] }), crest: (k) => say({ crest: k ?? undefined, ...(k == null ? { crest: null } : {}) }), tail: (o) => say({ tail: o }), bill: (k) => say({ bill: k }), lids: (k) => say({ lids: k }),
        blink: () => say({ blink: 1 }), bob: (n = 1) => say({ bob: n }), beat: (n = 4) => say({ beat: n }), sun: (s = 6) => say({ sun: s }), call: (n = 1) => say({ call: n }), shake: () => say({ shake: 1 }), glide: (o = true) => say({ glide: o }), fly: (o) => say({ fly: o }), act: (w, o) => say({ act: w, ...o }), oneLeg: (s = 6, foot = 'R') => say({ oneLeg: s, foot }), hunch: (s = 6) => say({ hunch: s }), swim: (on = true) => say({ swim: on ? 1 : 0 }), wings: (o) => say({ wings: o }), pose: (S) => take({ wings: { L: SHUT, R: SHUT }, ...S }), state: () => last, record: N,
    };
    return { motion, controls: ctl, animal, legs: LEGS_OF, probe: () => (last ? ['L', 'R'].map((s, i) => ({ key: s, on: last.info.feet[i], x: last.legs[s].foot[0], y: last.legs[s].foot[1], z: last.legs[s].foot[2] })) : []), case: 'bird', record: N, root, walk: W, body, mount(api) { host = api; } };
}
const LEGS_OF = ['L', 'R'];
