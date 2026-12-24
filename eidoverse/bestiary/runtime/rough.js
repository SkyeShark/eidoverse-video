// rough.js: GROUND THAT IS NOT FLAT, AND ONE JUMP from rock to rock. Set into quadruped.js; an animal who is told nothing of either moves exactly as before.
//
//   create({ ground: (x, z) => height, ... })                     the ground's height in the animal's own frame (the one he walks in), metres. His feet come down on it, turned to its slope, on the best place within a hand's breadth;
//                                                                 hips and chest follow the feet that carry them; a foot in the air clears whatever lies on its way
//   animal.jump({ far: 2.3, aside: 0 })   { jump: { ... } }       in a film's plan: [second, { jump: { far: 2.3 } }]. He must stand. far: how far his whole body has gone when he stands again; the heights at both ends are the ground's.
//                                                                 also: time (seconds from the hind feet's push to the forefeet's landing), gait ('bound': whose curves his back and legs follow)
//
// THE JUMP is laid out before it begins (plan): when each foot leaves and where it lands; the way ahead (a push of three tenths of a second, a throw, a run-out); chest and hips as two weights: crouch, push, free fall between, and at the
// landing each caught by its own pair of legs as by a damped spring, the chest first. Everything is worked out once and kept: a picture reached by a jump in time is the picture reached step by step.
const THREE = globalThis.THREE;
const V3 = THREE.Vector3, Q = THREE.Quaternion;
const R = Math.PI / 180, G9 = 9.81;
const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), mix = (a, b, t) => a + (b - a) * t;
const ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const smoother = (x) => { x = clamp(x, 0, 1); return x * x * x * (x * (6 * x - 15) + 10); };
const UP = new V3(0, 1, 0);
// from (place, speed, acceleration) to (place, speed, acceleration) in T seconds, at the share u of the way
const h5 = (p0, v0, a0, p1, v1, a1, T, u) => {
    const a = p0, b = v0 * T, c = 0.5 * a0 * T * T, d = p1 - a - b - c, e = v1 * T - b - 2 * c, f = a1 * T * T - 2 * c;
    return a + u * (b + u * (c + u * (10 * d - 4 * e + 0.5 * f + u * (-15 * d + 7 * e - f + u * (6 * d - 3 * e + 0.5 * f)))));
};
// a smooth line through [x, y] that never swings beyond them
const line = (K) => {
    const n = K.length, g = (j) => (K[j + 1][1] - K[j][1]) / (K[j + 1][0] - K[j][0]), m = (j) => { if (j === 0) return g(0); if (j === n - 1) return g(n - 2); const a = g(j - 1), b = g(j); return a * b <= 0 ? 0 : 2 * a * b / (a + b); };
    return (x) => {
        if (x <= K[0][0]) return K[0][1];
        if (x >= K[n - 1][0]) return K[n - 1][1];
        let i = 0; while (K[i + 1][0] < x) i++;
        const h = K[i + 1][0] - K[i][0], t = (x - K[i][0]) / h, t2 = t * t, t3 = t2 * t;
        return (2 * t3 - 3 * t2 + 1) * K[i][1] + (t3 - 2 * t2 + t) * h * m(i) + (3 * t2 - 2 * t3) * K[i + 1][1] + (t3 - t2) * h * m(i + 1);
    };
};

export function roughGround({ ground, legs, rec, GA, long, wave }) {
    const O = rec.rough || {}, size = rec.size ?? 1, y = ground ? (x, z) => ground(x, z) : () => 0, jumps = [];
    let clock = null, raw = null;
    const most = Math.tan((O.most ?? 34) * R), LONG = (O.length ?? 0.078) * size, WIDE = (O.breadth ?? 0.031) * size;
    // HOW A FOOT SITS AT A PLACE: the plane under its whole sole (heel, middle, toe, both sides), carried up until no part of the sole lies in the rock. { y: the height of the point it rolls over, q: its turn }. (LONG: the sole's length behind that point)
    const SOLE = [[-0.96, 0.58], [-0.96, -0.58], [-0.56, 1], [-0.56, -1], [-0.15, 0.42], [-0.15, -0.42]].map(([u, v]) => [u * LONG, v * WIDE]), mu = SOLE.reduce((s, q) => s + q[0], 0) / 6, uu = SOLE.reduce((s, q) => s + (q[0] - mu) ** 2, 0), vv = SOLE.reduce((s, q) => s + q[1] ** 2, 0);
    const seats = new WeakMap(), FLAT = { y: 0, q: null };
    function seatOf(x, z, th) {
        const s = Math.sin(th), c = Math.cos(th), h = SOLE.map(([u, v]) => y(x + u * s + v * c, z + u * c - v * s)), m = h.reduce((a, b) => a + b, 0) / 6;
        const b = clamp(h.reduce((a, k, i) => a + k * (SOLE[i][0] - mu), 0) / uu, -most, most), l = clamp(h.reduce((a, k, i) => a + k * SOLE[i][1], 0) / vv, -most, most), up = Math.max(...h.map((k, i) => k - (m + b * (SOLE[i][0] - mu) + l * SOLE[i][1])));
        return { y: m - b * mu + up, q: new Q().setFromUnitVectors(UP, new V3(-(b * s + l * c), 1, -(b * c - l * s)).normalize()), off: up, along: b, aside: l };
    }
    const seat = (p) => { if (!ground) return FLAT; let k = seats.get(p); if (!k) seats.set(p, (k = seatOf(p.x, p.z, p.th))); return k; };

    // ---------------------------------------------------------------------------------------------------- a foothold: the best place within reach of where the foot would come down: even over the sole's length, no edge under it, not far
    const steps = [-0.12, -0.08, -0.04, 0, 0.04, 0.08, 0.12], asides = [-0.035, 0, 0.035];
    function snap(q, L) {
        if (!ground) return q;
        const n = L.ev.length;
        if (L.hold_?.n !== n) {
            // (chosen once a step, when the foot leaves: a PLACE on the rock, not a distance from the aim: the aim goes on drifting while he slows down or speeds up, and the foot came down on the edge beside the place it had chosen)
            const s = Math.sin(q.th), c = Math.cos(q.th);
            let best = Infinity, off = [0, 0];
            const from = L.ev.at(-1).p, y_ = from ? y(from.x, from.z) : null, bad = (da, db) => {
                // (how far the rock stands off the sole's plane, how steep that plane is; a hand's breadth ahead of the toe and behind the heel it must still go on)
                const x = q.x + da * s + db * c, z = q.z + da * c - db * s, k = seatOf(x, z, q.th), rim = (u) => Math.abs(y(x + u * s, z + u * c) - (k.y - k.off + u * k.along));
                return (k.off / (0.006 * size)) ** 2 + 5 * Math.max(0, Math.abs(k.along) - 0.18) ** 2 / 0.02 + 5 * Math.max(0, Math.abs(k.aside) - 0.18) ** 2 / 0.02 + (Math.max(0, rim(0.035 * size) - 0.012 * size) / (0.02 * size)) ** 2 + (Math.max(0, rim(-LONG - 0.03 * size) - 0.012 * size) / (0.02 * size)) ** 2 + (y_ != null && Math.abs(k.y - y_) > 0.42 * size ? 1e4 : 0);
            };
            for (const a of steps) for (const b of asides) {
                const da = a * size, db = b * size, cost = (da / (0.10 * size)) ** 2 + (db / (0.045 * size)) ** 2 + bad(da, db);
                if (cost < best - 1e-9) { best = cost; off = [da, db]; }
            }
            // (nothing to stand on there, an edge, a step too high or too deep: back along the way to the last good place)
            if (best > 100) for (let k = 1; k <= 36; k++) if (bad(-0.12 * size - 0.02 * size * k, 0) < 4) { off = [-0.12 * size - 0.02 * size * (k + 2), 0]; break; }
            L.hold_ = { n, x: q.x + off[0] * s + off[1] * c, z: q.z + off[0] * c - off[1] * s, far: Math.max(0.17 * size, Math.abs(off[0])) };
        }
        const H = L.hold_, s = Math.sin(q.th), c = Math.cos(q.th), dx = H.x - q.x, dz = H.z - q.z, a = clamp(dx * s + dz * c, -H.far, H.far), b = clamp(dx * c - dz * s, -0.06 * size, 0.06 * size);
        q.x += a * s + b * c; q.z += a * c - b * s;
        return q;
    }

    // ---------------------------------------------------------------------------------------------------- how high hips and chest are carried: by the ground under the feet that carry them
    // a foot set higher takes the trunk up after it has come down; a foot set lower lets it down on the way
    const passes = (a, b, lo, td, t) => { const T = td - lo, up = b > a; return smoother((t - (up ? lo + 0.40 * T : lo + 0.05 * T)) / ((up ? 0.60 * T + 0.26 : 0.95 * T + 0.05))); };
    function under(L, t) {
        let q = L.ev.length - 1;
        while (q > 0 && L.ev[q].td > t) q--;
        const E = L.ev[q], y0 = seat(E.p).y;
        if (t < E.lo) { const P = q > 0 ? L.ev[q - 1] : null; if (!P?.p) return y0; const a = seat(P.p).y; return mix(a, y0, passes(a, y0, P.lo, E.td, t)); }
        const F = clock.foot(L, t), y1 = seat(F.to).y;
        return mix(y0, y1, passes(y0, y1, E.lo, F.end ?? t + 0.3 * (1 - F.u), t));
    }
    const level = O.level ?? 0.10;
    const walked = (t) => {
        const s = { f: [], h: [] };
        for (const L of legs) s[L.hind ? 'h' : 'f'].push(under(L, t));
        const f = (s.f[0] + s.f[1]) / 2, h = (s.h[0] + s.h[1]) / 2, m = (f + h) / 2;
        return { f: mix(f, m, level), h: mix(h, m, level) };
    };
    const kept = new Map();
    // the height of chest (f) and hips (h) over where they stand on flat ground 0, at any time
    function high(t) {
        const J = jumpAt(t);
        if (J?.plan) return { f: J.plan.at('f', t), h: J.plan.at('h', t) };
        if (!ground) return { f: 0, h: 0 };
        const k = Math.round(t * 960);
        let v = kept.get(k);
        if (!v) { if (kept.size > 900) kept.clear(); kept.set(k, (v = walked(k / 960))); }
        return v;
    }

    // ---------------------------------------------------------------------------------------------------- the way of a foot in the air over the ground, as if it went along it: from its place to the next, over whatever stands between
    // (the highest ground within an eighth of the flight before and after, evened over the same: the foot goes up before an edge and comes down behind it, however the rock lies between; at both ends it is the foot's own seat)
    const NB = 32, WB = 4;
    function base(F, way) {
        if (!ground) return 0;
        const y0 = seat(F.p).y, y1 = seat(F.to).y;
        if (F.jump) return mix(y0, y1, smoother(F.u));
        const s = Math.sin(F.th), c = Math.cos(F.th), g = new Float64Array(NB + 1), h = new Float64Array(NB + 1);
        for (let i = 0; i <= NB; i++) {
            const u = i / NB, e = way(u), x = mix(F.p.x, F.to.x, e), z = mix(F.p.z, F.to.z, e), m = 0.018 * size * Math.min(1, 6 * u * (1 - u));
            g[i] = i === 0 ? y0 : i === NB ? y1 : Math.max(y(x, z), y(x - 0.9 * LONG * s, z - 0.9 * LONG * c), y(x + 0.03 * size * s, z + 0.03 * size * c)) + m;
        }
        for (let i = 0; i <= NB; i++) { let v = -Infinity; for (let k = -WB; k <= WB; k++) v = Math.max(v, g[clamp(i + k, 0, NB)]); h[i] = v; }
        const even = (i) => { let v = 0, w = 0; for (let k = -WB; k <= WB; k++) { const q = (WB + 1 - Math.abs(k)) ** 2; v += q * h[clamp(i + k, 0, NB)]; w += q; } return v / w; };
        const at = F.u * NB, i = Math.min(NB - 1, Math.floor(at)), f = at - i, p0 = even(Math.max(0, i - 1)), p1 = even(i), p2 = even(i + 1), p3 = even(Math.min(NB, i + 2));
        const b = p1 + 0.5 * f * (p2 - p0 + f * (2 * p0 - 5 * p1 + 4 * p2 - p3 + f * (3 * (p1 - p2) + p3 - p0)));
        return b + (y0 - even(0)) * (1 - smoother(F.u / 0.3)) + (y1 - even(NB)) * smoother((F.u - 0.7) / 0.3);
    }
    // how a foot is turned to the ground: standing, by the slope under it; in the air from the one place's to the next one's
    const tilt = (F) => (!ground ? null : F.down ? seat(F.p).q.clone() : seat(F.p).q.clone().slerp(seat(F.to).q, smoother((F.u - 0.15) / 0.8)));

    // ==================================================================================================== THE JUMP
    const PRE = 0.62, PUSH = 0.30, RUN = 0.52;                                                      // seconds from the beginning to the hind feet's leaving; of the push; of the run-out
    const jumpAt = (t) => { for (const J of jumps) if (t >= J.t && t < J.t + (J.long ?? geo(J).long)) return J; return null; };
    function geo(J) {
        if (J.geo) return J.geo;
        const b = raw(J.t), th = b.th;
        for (const K of jumps) if (K.t < J.t) { const q = geo(K); b.x += q.d[0] * q.D; b.z += q.d[1] * q.D; }
        const far = J.far ?? 1.8, aside = J.aside ?? 0;
        const to = J.to ?? [b.x + far * Math.sin(th) + aside * Math.cos(th), b.z + far * Math.cos(th) - aside * Math.sin(th)], D = Math.hypot(to[0] - b.x, to[1] - b.z), d = [(to[0] - b.x) / D, (to[1] - b.z) / D];
        const Tl = J.time ?? clamp(0.25 + 0.075 * D / size, 0.30, 0.62), V = D / (0.5 * PUSH + Tl + 0.5 * RUN);
        const long_ = PRE + Tl + 0.98;
        J.long = long_;
        return (J.geo = { b, th, to, D, d, Tl, V, long: long_, tk: J.t + PRE });
    }
    // how far his body has come by t (metres along the jump)
    function gone(J, t) {
        const g = geo(J), a = t - g.tk, I = (x) => x * x * x - 0.5 * x * x * x * x;                  // (the way under a speed that comes on softly: the integral of 3x2 - 2x3)
        if (a <= -PUSH) return 0;
        if (a < 0) return g.V * PUSH * I(1 + a / PUSH);
        const s = 0.5 * g.V * PUSH;
        if (a < g.Tl) return s + g.V * a;
        const x = Math.min(1, (a - g.Tl) / RUN);
        return s + g.V * g.Tl + g.V * RUN * (x - I(x));
    }
    const over = (t, q) => { for (const J of jumps) if (t > J.t) { const g = geo(J), s = gone(J, t); q.x += g.d[0] * s; q.z += g.d[1] * s; } return q; };

    // when each foot leaves and lands, and how chest and hips go: laid out when the jump begins, from the feet as they stand then
    function plan(J) {
        const g = geo(J), tk = g.tk, { Tl, V, D } = g, sn = Math.sin(g.th), cs = Math.cos(g.th), gait = GA.find((q) => q.name === (J.gait ?? 'bound')) ?? GA.at(-1), A = walked(J.t);
        const lead = J.lead ?? 1;                                                                  // (which forefoot lands first: + the left)
        const at = (s, L, ahead, aside = 0.8) => { const bx = g.b.x + g.d[0] * s, bz = g.b.z + g.d[1] * s, nx = L.home.x * aside, nz = L.home.z + ahead; return { x: bx + nx * cs + nz * sn, z: bz - nx * sn + nz * cs, th: g.th }; };
        const F = {}, gap = J.after ?? 0.150;
        for (const L of legs) {
            const first = L.side * lead > 0, list = [];
            if (!L.hind) {
                const lo = tk - (first ? 0.215 : 0.185), td = tk + Tl + (first ? 0 : 0.042), P = at(gone(J, td), L, first ? 0.20 : 0.155);
                list.push({ lo, td, to: P });
                // the body goes on over them: they lift once more when they lie as far behind as a leg reaches, and come down where he stands
                const E = at(D, L, (first ? 0.035 : -0.02), 0.9); let lo2 = td + 0.12; while (lo2 < td + 0.36 && gone(J, lo2) - gone(J, td) < 0.33) lo2 += 0.004;
                if (Math.hypot(E.x - P.x, E.z - P.z) > 0.05) list.push({ lo: lo2, td: lo2 + 0.27, to: E, small: true });
            } else {
                const lo = tk - (J.early ?? 0.045) + (first ? 0.012 : -0.014), td = tk + Tl + gap + (first ? 0 : 0.034), a = Math.min(gone(J, td) + 0.31, D + 0.09);
                list.push({ lo, td, to: at(a, L, first ? 0.03 : -0.03, 0.85) });
            }
            for (const f of list) { f.gait = gait; f.jump = J; }
            F[L.key] = list;
        }
        // ---- chest and hips
        const end = { f: [], h: [] }; for (const L of legs) end[L.hind ? 'h' : 'f'].push(seat(F[L.key].at(-1).to).y);
        const bf = (end.f[0] + end.f[1]) / 2, bh = (end.h[0] + end.h[1]) / 2, bm = (bf + bh) / 2, B = { f: mix(bf, bm, level), h: mix(bh, bm, level) };
        const reach = J.reach ?? 0.0, ya = (A.f + A.h) / 2, rise = J.rise ?? 0.085;
        let t1 = J.nose ?? 0.12, vy = 0;                                                           // (the trunk's slope at the landing, radians, + nose down: by the way he comes down)
        for (let i = 0; i < 3; i++) { const y1 = B.f + reach + 0.5 * long * Math.sin(t1); vy = (y1 - ya - rise + 0.5 * G9 * Tl * Tl) / Tl; if (J.nose == null) t1 = clamp(-0.34 * Math.atan2(vy - G9 * Tl, V), -0.10, 0.45); }
        const y1 = B.f + reach + 0.5 * long * Math.sin(t1), tA = Math.asin(clamp((A.h - A.f) / long, -0.9, 0.9)), t0 = J.tip ?? -clamp(0.66 * Math.atan2(vy, V), 0.10, 0.62), om = (t1 - t0) / Tl;
        const down = 0.30, dip = J.dip ?? 0.075, N = 480, n = Math.ceil(g.long * N) + 2, f = new Float64Array(n), h = new Float64Array(n);
        const mid = (t) => { const a = t - tk; if (a <= -down) return h5(ya, 0, 0, ya - dip, 0, 6, PRE - down, 1 + (a + down) / (PRE - down)); if (a <= 0) return h5(ya - dip, 0, 6, ya + rise, vy, -G9, down, 1 + a / down); return ya + rise + vy * a - 0.5 * G9 * a * a; };
        const tip = (t) => { const a = t - tk; if (a <= -down) return h5(tA, 0, 0, tA + 0.03, 0, 0, PRE - down, 1 + (a + down) / (PRE - down)); if (a <= 0) return h5(tA + 0.03, 0, 0, t0, om, 0, down, 1 + a / down); return t0 + om * a; };
        const Lf = tk + Tl, Lh = Lf + gap, k = J.soft ?? rec.jump?.soft ?? 10.5;                           // (soft: how stiff his legs catch him, 1/s: lower gives more and longer)
        let vf = 0, vh = 0;
        for (let i = 0; i < n; i++) {
            const t = J.t + i / N, dt = 1 / N;
            if (t <= Lf || i < 2) { const m = mid(t), q = 0.5 * long * Math.sin(tip(t)); f[i] = m - q; h[i] = m + q; vf = i ? (f[i] - f[i - 1]) * N : 0; vh = i ? (h[i] - h[i - 1]) * N : 0; continue; }
            // caught by the legs: a damped spring that takes hold over a few hundredths; till the hind feet are down the hips go on falling, carried a little by the back
            const kf = k * ss(-0.01, 0.055, t - Lf), kh = k * 0.95 * ss(-0.01, 0.055, t - Lh);
            vf += dt * (-(1 - ss(-0.01, 0.055, t - Lf)) * G9 - kf * kf * (f[i - 1] - B.f) - 2 * kf * vf); f[i] = f[i - 1] + dt * vf;
            vh += dt * (-(1 - ss(-0.01, 0.055, t - Lh)) * G9 * mix(1, J.carry ?? 0.45, ss(0, 0.05, t - Lf)) - kh * kh * (h[i - 1] - B.h) - 2 * kh * vh); h[i] = h[i - 1] + dt * vh;
        }
        // (and at the very end exactly where he stands)
        for (let i = 0; i < n; i++) { const w = ss(g.long - 0.30, g.long - 0.01, i / N); f[i] = mix(f[i], B.f, w); h[i] = mix(h[i], B.h, w); }
        const read = { f, h }, phase = line([[J.t, -0.10], [tk - down, 0.0], [tk, 0.25], [Lf, 0.66], [Lh, 1.0], [J.t + g.long, 1.10]]);
        J.plan = {
            F, gait, tk, Lf, Lh, A, B, vy, V, tip0: t0, tip1: t1, phase,
            at: (c, t) => { const a = read[c], u = clamp((t - J.t) * N, 0, n - 1.001), i = Math.floor(u), q = u - i, p0 = a[Math.max(0, i - 1)], p1 = a[i], p2 = a[i + 1], p3 = a[Math.min(n - 1, i + 2)]; return p1 + 0.5 * q * (p2 - p0 + q * (2 * p0 - 5 * p1 + 4 * p2 - p3 + q * (3 * (p1 - p2) + p3 - p0))); },
            env: (t) => ss(J.t + 0.04, tk - 0.20, t) * (1 - ss(Lh + 0.06, J.t + g.long - 0.06, t)),
        };
        return J.plan;
    }
    // one step of the clock's grid while he jumps: his feet by the plan, the gait's own clock stands still
    function step(J, t, DT, s) {
        if (!J.plan) plan(J);
        legs.forEach((L, j) => {
            const E = L.ev.at(-1);
            if (E.lo === Infinity) {
                const f = J.plan.F[L.key].find((q) => q.lo > t - 1e-9 && q.lo <= t + DT + 1e-9 && !(E.td >= q.lo));
                if (f) Object.assign(E, { lo: f.lo, at: t + DT, end: f.td, to: { ...f.to }, way: [f.to.x, f.to.z, f.to.th], far: Math.hypot(E.p.x - f.to.x, E.p.z - f.to.z), b0: 0, kk: 1, rush: 0, late: false, fly: f });
            } else {
                // (a foot still in the air when the jump begins comes down at once)
                if (!E.fly) { E.fly = { lo: E.lo, td: t + 0.10, to: { ...E.to }, gait: J.plan.gait, jump: J, small: true }; E.end = t + 0.10; }
                if (t + DT >= E.end - 1e-9) L.ev.push({ td: E.end, lo: Infinity, p: { ...E.to }, k: Math.floor(s.c + s.off[j]), from: J });
            }
        });
    }
    // a foot while he jumps (the same words as clock.foot): x 0..1 on the ground, 1..2 in the air
    function foot(L, t) {
        let q = L.ev.length - 1;
        while (q > 0 && L.ev[q].td > t) q--;
        const E = L.ev[q];
        if (t >= E.lo && E.fly) {
            const f = E.fly, u = clamp((t - f.lo) / Math.max(E.end - f.lo, 1e-6), 0, 1);
            return { down: false, x: 1 + u, xc: Math.min(1.999, 1 + u), u, p: E.p, to: E.to, lo: E.lo, end: E.end, far: E.far, th: E.p.th + (E.to.th - E.p.th) * ss(0.1, 0.9, u), jump: f };
        }
        const J = jumpAt(t);
        if (!J || t >= E.lo) return null;
        // (standing before the jump the foot's share of its stand runs from rest to its end in the last quarter of a second; after a landing it begins at 0 and comes to rest, or runs through to the next lift)
        const landed = E.from === J, next = E.fly?.jump === J && E.lo < 1e8 ? E.lo : null, rest = 0.35;          // (only a lift of this jump's own: a later step is not known from the beginning)
        const calm = landed ? rest * (1 - Math.exp(-(t - E.td) / 0.10)) : rest, x = next == null ? calm : landed ? (t - E.td) / (next - E.td) : mix(rest, 1, smoother(1 - (next - t) / 0.26));
        return { down: true, x: clamp(x, 0, 1), p: E.p, th: E.p.th, u: 0, far: 0, td: E.td, lo: E.lo, jump: J };
    }
    // how the back bends, the neck nods meanwhile: the leaping gait's own waves, at the moment of its cycle that this moment of the jump is
    function carriage(J, t, o) {
        const P = J.plan, g = P.gait, c = P.phase(t), w = P.env(t);
        for (const k of ['hpitch', 'fpitch', 'nod', 'hz', 'hroll', 'froll']) { const s = wave(g.trunk[k], c) * w * (J.bend ?? 0.85); o[k] += k === 'hz' ? s : s * R; }
        return { ...o, c, om: w, w, g0: GA[0], g1: g, v: P.V * w };
    }
    return {
        get on() { return !!ground || jumps.length > 0; }, y, seat, tilt, snap, high, base, over, jumpAt, step, foot, carriage, jumps,
        set: (c, r) => { clock = c; raw = r; },
        add: (t, o) => { while (jumps.length && jumps.at(-1).t >= t) jumps.pop(); jumps.push({ ...(typeof o === 'object' ? o : { far: +o }), t }); },
        // (a command at tc: a jump that has not begun is laid out anew)
        cut: (tc) => { kept.clear(); for (const J of jumps) if (J.t >= tc - 1e-9) { J.plan = null; J.geo = null; J.long = undefined; } for (const L of legs) L.hold_ = null; },
    };
}
