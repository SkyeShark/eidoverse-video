// bird_air.js: A WALKING BIRD TAKES TO THE AIR, by the same table as his walk (motion.walk.air): he crouches, leaps, beats, glides, hangs in the wind, brakes, reaches for the ground and stands again. bird_walk.js calls it; the body behind it is bird_body.js, the wings' strokes are wing_law.js's.
// His way is ONE smooth curve in time through a few timed places of his hips. Everything else follows from the forces along it: he looks into the air that meets him, banks as the turn asks, lifts his nose when he flies slowly, beats when the way asks for thrust, glides when it does not.
//
//   { fly: { way: [[0.9, x, y, z], [2.0, x, y, z], ..], wind: [x, y, z], land: true } }       seconds from the word on; metres in the bird's own world (x his left, y the hips' height over the ground, z ahead); wind: how the air moves, m/s (a wind that rises a little lets him hang without a beat);
//                                                                                      land: the last place is where he stands afterwards (its y is not read)
// A pure function of time once the word is said. Millimetres of the living bird inside.
import { maths } from './bird_body.js';
import { HELD, beatState } from './wing_law.js';
import { strokeState, onArc, laidDown, legDown, slimBy } from './bird_long.js';
const { mix, clamp, sm, RAD, add, scale, dot, cross, unit, len, turned, way: turnBy } = maths, G = 9.81, HZ = 120;
const SHUT = { fold: 1, up: 0, fore: 0, nose: 0, hand: 0, tips: 0, open: 1 };
const LEAST = { mass: 1, area: 0.2, beat: 3.1, launch: 3.9, slowest: 7.2, cruise: 10.5, fore: 196, up: 26, legs: [20, -34, -118], reach: [24, -148, 34], tail: [0.06, 0.32, 0.85], crouch: 0.30, ratio: 11, dip: 36, leap: [110, 120], most: 34 };
const turnTo = (a, b) => { let d = (b - a) % 360; if (d > 180) d -= 360; if (d < -180) d += 360; return d; };
const hash = (k, s) => { const x = Math.sin(k * 127.1 + s * 311.7 + 74.7) * 43758.5453; return x - Math.floor(x); }, wander = (t, f, s) => { const x = t * f, i = Math.floor(x); return mix(hash(i, s) * 2 - 1, hash(i + 1, s) * 2 - 1, sm(x - i)); };
const between = (a, b, k) => { const o = {}; for (const n of new Set([...Object.keys(a), ...Object.keys(b)])) if (typeof (a[n] ?? b[n]) === 'number') o[n] = mix(a[n] ?? 0, b[n] ?? 0, k); return o; };

// a cubic line through timed places, at rest at both ends: t -> place, speed, acceleration
function curve(P) {
    const n = P.length, h = [], M = [0, 1, 2].map(() => new Float64Array(n));
    for (let i = 0; i < n - 1; i++) h.push(P[i + 1][0] - P[i][0]);
    for (let q = 0; q < 3; q++) {
        const y = P.map((p) => p[q + 1]), a = new Float64Array(n), b = new Float64Array(n), c = new Float64Array(n), d = new Float64Array(n);
        b[0] = 2 * h[0]; c[0] = h[0]; d[0] = 6 * (y[1] - y[0]) / h[0];
        for (let i = 1; i < n - 1; i++) { a[i] = h[i - 1]; b[i] = 2 * (h[i - 1] + h[i]); c[i] = h[i]; d[i] = 6 * ((y[i + 1] - y[i]) / h[i] - (y[i] - y[i - 1]) / h[i - 1]); }
        a[n - 1] = h[n - 2]; b[n - 1] = 2 * h[n - 2]; d[n - 1] = -6 * (y[n - 1] - y[n - 2]) / h[n - 2];
        for (let i = 1; i < n; i++) { const w = a[i] / b[i - 1]; b[i] -= w * c[i - 1]; d[i] -= w * d[i - 1]; }
        M[q][n - 1] = d[n - 1] / b[n - 1]; for (let i = n - 2; i >= 0; i--) M[q][i] = (d[i] - c[i] * M[q][i + 1]) / b[i];
    }
    return (t) => {
        t = clamp(t, P[0][0], P[n - 1][0]); let i = 0; while (i < n - 2 && t > P[i + 1][0]) i++;
        const H = h[i], A = (P[i + 1][0] - t) / H, B = 1 - A, p = [], v = [], a = [];
        for (let q = 0; q < 3; q++) { const y0 = P[i][q + 1], y1 = P[i + 1][q + 1], m0 = M[q][i], m1 = M[q][i + 1]; p.push(A * y0 + B * y1 + ((A ** 3 - A) * m0 + (B ** 3 - B) * m1) * H * H / 6); v.push((y1 - y0) / H + (-(3 * A * A - 1) * m0 + (3 * B * B - 1) * m1) * H / 6); a.push(A * m0 + B * m1); }
        return { p, v, a };
    };
}
const smooth = (X, w) => { const r = Math.max(1, Math.round(w * HZ)); for (let k = 0; k < 2; k++) { const S = new Float64Array(X.length + 1); for (let i = 0; i < X.length; i++) S[i + 1] = S[i] + X[i]; for (let i = 0; i < X.length; i++) { const a = Math.max(0, i - r), b = Math.min(X.length, i + r + 1); X[i] = (S[b] - S[a]) / (b - a); } } return X; };

export function makeAir(N, { body, seed = 1 }) {
    const K = { ...LEAST, ...(N.air || {}) }, acts = [], H = N.stand.hip, foot0 = N.stand.foot, sole = body.legs.L.F[1] / body.mm;
    // the way worked out once: heading, bank, nose, how hard he beats, how slowly he flies, the beat's own clock
    function make(q, from) {
        const S = q.fly, c = K.crouch, dir = from.th, f = [Math.sin(dir), Math.cos(dir)], W = S.wind || [0, 0, 0], x0 = from.x / 1000, z0 = from.z / 1000, h = H / 1000, L0 = S.way[S.way.length - 1], T1 = L0[0];
        const P = [[0, x0, h, z0], [c * 0.62, x0 + f[0] * 0.012, h - K.dip / 1000, z0 + f[1] * 0.012], [c + 0.10, x0 + f[0] * K.leap[0] / 1000, h + K.leap[1] / 1000, z0 + f[1] * K.leap[0] / 1000], ...S.way.slice(0, S.land ? -1 : undefined).filter((w) => !(S.land && K.down) || w[0] < T1 - K.down.path[0][0] - 0.25)];      // (down: a long-legged bird's own last metres)
        let to = null;
        if (S.land) {
            const b = P[P.length - 1], d = unit([L0[1] - b[1], 0, L0[3] - b[3]]), up = -(W[0] * d[0] + W[2] * d[2]), th = S.heading ?? (Math.hypot(W[0], W[2]) > 2 ? Math.atan2(-W[0], -W[2]) : Math.atan2(d[0], d[2])), g = Math.max(0.35, 1.5 - 0.16 * Math.max(0, up));
            P.push(...(K.down ? K.down.path.map(([s, b, u]) => [T1 - s, L0[1] - d[0] * b, h + u, L0[3] - d[2] * b]) : [[T1 - 0.34, L0[1] - d[0] * 0.40 * g, h + 0.215, L0[3] - d[2] * 0.40 * g], [T1 - 0.10, L0[1] - d[0] * 0.055 * g, h + 0.030, L0[3] - d[2] * 0.055 * g], [T1 + 0.12, L0[1], h - 0.020, L0[3]]]), [T1 + 0.55, L0[1], h, L0[3]], [T1 + Math.max(1.02, K.laying ? K.laying.from + K.laying.takes + 0.02 : 0), L0[1], h, L0[3]]);
            to = { x: L0[1] * 1000, z: L0[3] * 1000, th };
        } else P.push([T1 + 0.9, L0[1], L0[2], L0[3]]);
        const C = curve(P), end = P[P.length - 1][0], n = Math.ceil(end * HZ) + 2, A = {}; for (const k of ['yaw', 'pitch', 'roll', 'size', 'slow', 'cl', 'climb']) A[k] = new Float64Array(n);
        let yaw = dir / RAD;
        for (let i = 0; i < n; i++) {
            const t = i / HZ, { v, a } = C(t), u = [v[0] - W[0], v[1] - W[1], v[2] - W[2]], s = Math.max(len(u), 0.6), e = unit(add(u, [f[0] * 0.02, 0, f[1] * 0.02])), F = [a[0], a[1] + G, a[2]], along = dot(F, e), Lf = add(F, e, -along), left = unit(cross([0, 1, 0], e)), upv = cross(e, left), n_ = len(Lf) / G;
            const cl = n_ * (K.cruise / s) ** 2, goal = Math.atan2(u[0], u[2]) / RAD, ground = to && t > T1 - 0.3 ? to.th / RAD : dir / RAD, w = sm((Math.hypot(u[0], u[2]) - 0.8) / 2.6);
            yaw += turnTo(yaw, yaw + turnTo(yaw, ground + turnTo(ground, goal) * w));
            A.yaw[i] = yaw; A.cl[i] = Math.min(cl, 6); A.climb[i] = Math.asin(clamp(u[1] / s, -1, 1)) / RAD * w;
            A.roll[i] = clamp(-Math.atan2(dot(Lf, left), dot(Lf, upv)) / RAD, -62, 62) * w;
            A.pitch[i] = clamp(A.climb[i] * 0.85 + (K.trim ?? -2) + (K.load ?? 6.5) * Math.min(cl, 5), -28, K.most + 8);
            const drag = G / K.ratio * (0.55 * (s / K.cruise) ** 2 + 0.45 * Math.min(6, n_ * n_ * (K.cruise / s) ** 2)); A.size[i] = clamp(((along + drag) / G + 0.05 * Math.max(0, cl - 1.6) - 0.025) / 0.20, 0, 1);
            A.slow[i] = 1 - sm((s - 0.55 * K.cruise) / (0.38 * K.cruise));
        }
        smooth(A.yaw, 0.09); smooth(A.roll, 0.11); smooth(A.pitch, 0.08); smooth(A.climb, 0.09); smooth(A.cl, 0.1); smooth(A.slow, 0.12); smooth(A.size, 0.17);
        for (let i = 0; i < n; i++) A.size[i] = sm(A.size[i]);
        const ph = new Float64Array(n); for (let i = 1; i < n; i++) ph[i] = ph[i - 1] + mix(K.beat, K.down && S.land && i / HZ > T1 - K.down.from - 0.8 ? K.down.beat : K.launch, A.slow[i]) * mix(0.80, 1, A.size[i]) / HZ;
        const p0 = ph[Math.min(n - 1, Math.round((c - 0.02) * HZ))]; for (let i = 0; i < n; i++) ph[i] -= p0;                     // (wings at the top as his feet push off)
        return { t: q.t, C, A, ph, end, T1, c, to, from, W, n, land: !!S.land };
    }
    // the word is known; the place he leaves from is asked of the walker when first needed
    const act = (t, from) => { let x = null; for (const a of acts) if (a.t <= t) x = a; if (!x) return null; x.made ??= make(x.q, from(x.t)); return x; };
    return {
        acts, add: (q) => { acts.push({ t: q.t, q, made: null }); acts.sort((a, b) => a.t - b.t); }, clear: () => { for (const a of acts) a.made = null; },
        cut(t) { for (let i = acts.length - 1; i >= 0; i--) if (acts[i].t >= t) acts.splice(i, 1); },
        // the walker's path is set down where he lands (or stays under him while he is up): asked for every step of the path
        move(t0, t1, from) { const x = act(t1, from); if (!x) return null; const m = x.made, t = m.t + m.T1 - 0.04; return m.to && t0 < t && t <= t1 ? m.to : null; },
        flying(t, from) { const x = act(t, from); return !!x && t < x.t + x.made.end; },
        // over(t, S): S the walker's state on the ground; what he does in the air laid over it
        over(t, S, from, words = {}) {
            const x = act(t, from); if (!x) return S;
            const m = x.made, u = t - x.t; if (u > m.end) { if (m.land) return S; }
            const y = clamp(u, 0, m.end) * HZ, i = Math.min(m.n - 2, Math.floor(y)), fr = y - i, at = (X) => mix(X[i], X[i + 1], fr), { A, c, T1 } = m, { p } = m.C(u);
            const air = sm(u / (c * 0.95)) * (m.land ? 1 - sm((u - T1 - 0.08) / 0.50) : 1), up_ = sm((u - c - 0.02) / 0.10) * (m.land ? 1 - sm((u - T1 + 0.10) / 0.10) : 1);
            const brake = m.land ? sm((u - (T1 - (K.down?.brake[0] ?? 0.62))) / (K.down?.brake[1] ?? 0.34)) * (1 - sm((u - T1 - 0.02) / (K.down?.brake[2] ?? 0.2))) : 0, slow = at(A.slow), cl = at(A.cl), gust = 1 - at(A.size), n = (k, f = 0.9) => wander(t, f, seed + k);
            const yaw = at(A.yaw) + 0.9 * n(1, 0.7) * gust * up_, roll = at(A.roll) + 1.6 * n(2, 0.8) * gust * up_, pitch = mix(at(A.pitch) + 0.8 * n(3, 0.6) * gust * up_, K.down?.pitch ?? 30, brake * 0.85), hip = [p[0] * 1000, p[1] * 1000, p[2] * 1000], T = turned(yaw, pitch, roll), put = (q) => add(hip, turnBy(T, q));
            // ---- the wings: they open as he crouches, are at the top when he leaps; held between glide, soar and brake; small turns of wrist and hand, each wing by itself
            const phase = K.unfold && at(m.ph) < 0 ? -K.unfold[2] * (1 - Math.exp(at(m.ph) / K.unfold[2])) : Math.max(0, at(m.ph)), size = Math.max(at(A.size), u < c + 0.5 ? 1 - sm((u - c - 0.3) / 0.2) : 0, 0.92 * brake), held = between(between({ ...HELD.glide, ...(K.glide || {}) }, { ...HELD.soar, ...(K.soar || {}) }, sm((cl - 0.75) / 0.7)), HELD.brake, brake);
            const open = sm((u - (c - (K.unfold?.[0] ?? 0.23))) / (K.unfold?.[1] ?? 0.17)) * (m.land ? 1 - sm((u - T1 - 0.16) / 0.82) : 1), wing = (sd) => {
                const w = (K.stroke ? strokeState : beatState)(phase, { slow: Math.max(slow, brake), size, held, K: K.stroke }), g = gust * up_, a = sd * clamp((at(A.roll) - mix(A.roll[Math.max(0, i - 8)], A.roll[Math.max(0, i - 7)], fr)) * 1.2, -7, 7);
                w.hand += g * 3.0 * n(11 + sd, 1.3); w.fold += g * 0.05 * (n(21 + sd, 0.9) + 0.3); w.nose += g * 1.6 * n(31 + sd, 1.6) + a * 0.5; w.up += g * 1.8 * n(41 + sd, 0.8) - a * 0.6; w.tips += g * 2.5 * n(51 + sd, 2.1); w.sweep = (w.sweep ?? 0) + g * 3.5 * n(61 + sd, 0.8);
                if (K.laying && m.land && u > T1 - 0.1) return laidDown(K.laying, w, u - T1);      // (a long wing is not folded in the middle of a beat: it is held up, then laid down, wrist first: bird_long.js)
                return open < 1 ? between(SHUT, w, open) : w;
            };
            const wings = { L: wing(1), R: wing(-1) };
            // ---- the legs: they push off, trail with shut toes, are laid back under the tail within the first two beats, the second leg a tenth of a second after the first; before the ground they come down late, feet spread, webs open
            // (a bird whose table has air.back { legs: where the foot lies (mm out, up, ahead of the hips), point: degrees by which the whole foot turns back in line with the shank, toes: and the toes beyond it, shut: 0 .. 1 the toes beside each other, fold: the outer ones lower by so many degrees, curl, femur, splay: the thigh; before the ground raise: degrees the toes stand up, out: the feet turned out } is laid back this way, heel above; without it as before)
            // The place under the tail rides on the tail: pressed down, it takes the feet along. The way there is drawn in the trunk's own frame: in a steep climb the ground he left lies higher than his tail, a leg that trailed after it would go through the feathers.
            const own = !!K.back, R = own ? { ...K, ...K.back } : K, touch = m.land ? sm((u - (T1 - (K.down?.touch[0] ?? 0.13))) / (K.down?.touch[1] ?? 0.11)) : 0, legs = {}, near = m.to && u >= T1 - (K.down ? K.down.from + 0.05 : 0.5);
            const tdown = (K.tailDown ?? 3) + 7 * slow + 16 * brake + (size > 0.3 ? 2.5 * Math.sin(2 * Math.PI * (phase - 0.2)) : 0), sag = own ? tdown - (K.tailDown ?? 3) : 0, lie = [R.legs[0], R.legs[1] + Math.sin(sag * RAD) * (R.legs[2] + (R.root ?? -0.67 * R.legs[2])), R.legs[2]];
            const legLong = (body.legs.L.lf + body.legs.L.lt + body.legs.L.ls) / body.mm;
            for (const [s, sd, k] of [['L', 1, 0], ['R', -1, 1]]) {
                const lies = k && R.two ? lie.map((v, j) => v + R.two[j]) : lie;                      // (two: by how much the second leg lies elsewhere, mm out, up, ahead)
                const tuck = own ? sm((u - c - 0.10 - 0.09 * k) / 0.40) : sm((u - c - 0.08) / 0.32), reach = m.land ? (K.down ? sm((u - (T1 - K.down.from + K.down.lag * k)) / K.down.takes) : own ? sm((u - (T1 - 0.48 + 0.05 * k)) / 0.33) : sm((u - (T1 - 0.52)) / 0.36)) : 0;
                const g0 = !near ? S.legs[s].foot : null, f1 = foot0[1] + (K.down ? sd * (N.stand.step ?? 0) * 0.5 : 0), G_ = near ? [m.to.x + sd * foot0[0] * Math.cos(m.to.th) + f1 * Math.sin(m.to.th), sole, m.to.z - sd * foot0[0] * Math.sin(m.to.th) + f1 * Math.cos(m.to.th)] : g0;
                const back = put([sd * lies[0], lies[1], lies[2]]), fwd = put([sd * K.reach[0], K.reach[1], K.reach[2]]), free = K.down ? legDown(back, add(hip, turnBy(turned(yaw, 0, roll * 0.5), [...(K.down.meet ? K.down.at.map((v, j) => (j ? 1 : sd) * mix(v, K.down.meet.at[j], sm((u - (T1 - K.down.meet.from)) / K.down.meet.takes))) : [sd * K.down.at[0], K.down.at[1], K.down.at[2]])])), hip, reach) : back.map((v, j) => mix(v, fwd[j], reach)), off = near ? 1 - touch : tuck;
                let F = G_.map((v, j) => mix(v, free[j], off));
                if (own && !near) {                                                              // from the leap on in the trunk's own frame: stretched down and back, then swung up to its place under the tail
                    const [a0, l0, e0, w0] = R.leave ?? [44, 0.85, 0, 0.14], a = mix(a0 * RAD, Math.atan2(-lies[1], -lies[2]), tuck), l = mix(l0 * legLong, Math.hypot(lies[1], lies[2]), tuck), q = put([sd * mix(foot0[0], lies[0], tuck), -Math.sin(a) * l, -Math.cos(a) * l]), w = sm((u - c + e0) / w0);      // (leave: a long leg stays stretched as it leaves the ground: degrees under the trunk, share of its length, how much before the leap, over how long)
                    F = G_.map((v, j) => mix(v, q[j], w));
                }
                const lift = near ? off : K.limp ? sm((u - c - K.limp[0]) / K.limp[1]) : sm((u - c + 0.01) / 0.13), push = u < c + 0.2 ? (K.push ?? 58) * sm((u - c * 0.8) / (c * 0.35)) : 0;
                const y0 = own && near ? m.to.th / RAD : S.legs[s].yaw ?? yaw;                       // (the heading of the place he comes down on, not of the one he left)
                legs[s] = { foot: F, yaw: own ? y0 + turnTo(y0, yaw) * off + sd * (R.out ?? 9) * reach * off : mix(y0, yaw, off), toes: (own ? mix(push, ((R.toes ?? 0) - sag) * (1 - reach), lift) : mix(push * (1 - tuck), (R.toes ?? 0) * (1 - reach), tuck)) - (own ? R.raise ?? 34 : 16) * reach * (1 - touch), curl: (R.curl ?? 0.62) * off * (1 - reach) + 0.14 * reach * (1 - touch), palm: (own ? lift : off) * (1 - 0.72 * reach), femur: mix(S.legs[s].femur ?? 0, mix(R.femur ?? -30, K.down?.femur ?? 14, reach), off), rear: 0.35, lay: 0 };
                if (own) Object.assign(legs[s], { tuck: lift, point: (R.point ?? 0) * lift * mix(0.6, 1, off) * (1 - reach), shut: (R.shut ?? 0.9) * lift * (1 - reach), splay: (R.splay ?? 0) * off * (1 - reach), fold: (R.fold ?? 0) * off * (1 - reach) });
                if (R.far && !near && u > c - 0.14) { const k = sm((u - c + 0.14) / 0.12); legs[s].far = [mix(1, R.far[0], k), mix(1.02, R.far[1], k)]; }      // (the leap: the stretched leg draws the foot after it)
                if (R.soft) legs[s].soft = R.soft[0].map((v, j) => mix(v, R.soft[1][j], off * (1 - reach)));      // (how near a stretched leg he goes before the thigh gives way: [on the ground, in the air])
                legs[s].laid = off * (1 - reach) * (near ? 1 : sm((u - c) / 0.14));                  // (how far this leg is laid back: the shape `laid` draws the thigh in)
                if (N.floor != null && (u < c + 0.25 || near)) legs[s].floor = N.floor;
            }
            // ---- the head goes its own even way, level, looking where he goes
            const nose = pitch * 0.45, eye = add(K.foot ? put(K.foot) : hip, turnBy(turned(yaw, nose, roll * 0.35), [0, K.up + 6 * brake, K.fore])), look = words.look || [0, 0, 0], go_ = up_ > 0 ? 1 : u < c ? sm(u / (c * 0.4)) : sm((m.end - u) / 0.12);
            const E = K.foot ? onArc(S, { at: S.at.map((v, j) => mix(v, hip[j], go_)), yaw: S.yaw + turnTo(S.yaw, yaw) * air, pitch: mix(S.pitch, pitch, air), roll: mix(S.roll, roll, air) }, { at: hip, yaw, pitch, roll }, K.foot, eye, air) : S.head.at.map((v, j) => mix(v, eye[j], air));      // (K.foot: the neck's foot in the trunk's frame: a long neck is reckoned from there, and the head goes round it)
            const head = { at: E, yaw: S.head.yaw + turnTo(S.head.yaw, yaw + (look[0] || 0)) * air, pitch: mix(S.head.pitch, clamp(at(A.climb) * 0.25, -12, 8) + (K.nod ?? -3) + (look[1] || 0) + 2 * brake, air), roll: mix(S.head.roll, roll * 0.22 + (look[2] || 0), air) };
            const fan = mix(mix(K.tail[0], K.tail[1], Math.max(slow, clamp(Math.abs(roll) / 40, 0, 1) * 0.7)), K.tail[2], brake), t_ = N.fanShut ?? 9, t2 = N.fanOpen ?? 60;
            return {
                ...S, at: S.at.map((v, j) => mix(v, hip[j], up_ > 0 ? 1 : u < c ? sm(u / (c * 0.4)) : sm((m.end - u) / 0.12))),          // (he goes over to the flight's own path as he bends, and back at its end: no step)
                yaw: S.yaw + turnTo(S.yaw, yaw) * air, pitch: mix(S.pitch, pitch, air), roll: mix(S.roll, roll, air), head, legs, wings, sleek: Math.max(S.sleek ?? 0, N.spread ? air * slimBy(wings) : air), rouse: 0, open: sm(((N.spread?.[0] ?? 0.95) - wings.L.fold) / (N.spread?.[1] ?? 0.42)), laid: (legs.L.laid + legs.R.laid) / 2,
                tail: { fan: mix(S.tail.fan, mix(t_, t2, fan), air), cup: mix(S.tail.cup ?? 0, K.cup ?? 0, air), down: mix(S.tail.down, (K.tailDown ?? 3) + 7 * slow + 16 * brake + (size > 0.3 ? 2.5 * Math.sin(2 * Math.PI * (phase - 0.2)) : 0), air), yaw: mix(S.tail.yaw, 0, air), roll: mix(S.tail.roll ?? 0, -0.25 * roll, air) },
                info: { ...S.info, feet: [0, 1].map(() => !(up_ > 0.02 || (u > c + 0.02 && u < T1 - 0.05))), fly: air, size, slow, v: S.info.v, hop: hip[1] - H, x: hip[0], z: hip[2], cl },
            };
        },
    };
}
