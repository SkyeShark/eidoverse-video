// school.js: MANY SWIMMERS IN ONE WATER, each with a mind of his own: they drift together, keep apart, pass over and under one another, rest, go on, turn away from the bank; food brings them all.
// It moves nobody itself. A few times a second it looks where everybody is and gives each of them an order (heading, speed, depth, feed); swim.js swims it.
//
//     const pond = school(fish, { seed: 3, water: 0, floor: -0.9, bank: (x, z) => 2.0 - Math.hypot(x, z), middle: [0, 0] });
//                                              fish: creatures from create() whose gait is swim.js.   bank: metres from a place to the bank, less than nothing outside (here a round pond of two metres)
//     every frame:  pond.update(t);                                                         it updates the fish as well (creature.update(t))
//     pond.food(x, z, { n: 6, spread: 0.25 })     so many pellets on the water: who is near comes up and sucks them in.   pond.pellets: [{ x, z, t, eaten }] to draw them
//     pond.enough()                            that was all: they let go of what still floats, sink and drift apart (until food() is called again)
//     pond.leave(i) / pond.join(i)                one of them is led by somebody else for a while
//
// numbers (all in lengths of the fish unless said): apart 1.0 how near another may come before he gives way; together 2.6 how far he sees his neighbours; pace: [slowest, fastest] in lengths a second; rest: how often one of them stands still (0..1)
// A body is three balls in a row (BODY): he looks 0.7 s ahead, gives way to the side and over or under the other; what comes nearer all the same is pushed apart by the water between them (swim.js: drift).
// COST: 20 fish: 190 pairs five times a second, some hundredths of a millisecond a frame; nothing is made anew.
// The same seed and the same orders give the same way, as long as time runs forward from 0 in one go.
const TAU = Math.PI * 2, clamp = (x, a, b) => Math.max(a, Math.min(b, x)), wrap = (a) => a - TAU * Math.round(a / TAU), soft = (x) => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
const chance = (i, k, s) => { const x = Math.sin(i * 127.1 + k * 311.7 + s * 74.7) * 43758.5453; return x - Math.floor(x); };

const REACH = 0.34;                                                                // how far behind his lips the held joint lies when he stands at table, in lengths
const BODY = [[0.27, 0.085], [-0.02, 0.118], [-0.34, 0.080]];                  // along him from the held joint and how thick, in lengths (a carp's; opts.body for others)

export function school(fish, opts = {}) {
    const { seed = 1, water = 0, floor = -1.0, bank = () => 1e3, middle = [0, 0], apart = 1.0, together = 2.6, pace = [0.16, 0.55], rest = 0.22, every = 0.2, body = BODY } = opts;
    const all = fish.map((c, i) => ({ c, i, L: c.spec?.extras?.length_m ?? opts.length ?? 0.67, size: c.group.scale.x, led: false, px: 0, py: 0, pz: 0, x: 0, y: 0, z: 0, h: 0, v: 0, mood: 'drift', until: 0, k: 0, deep: 0, side: 1, to: null, given: {} }));
    for (const f of all) { f.L *= f.size; f.next = every * (f.i + 0.5) / all.length; f.deep = 0.25 + 0.6 * chance(f.i, 1, seed); }
    const pellets = [];
    let now = 0;
    const where = (f) => { const p = f.c.gait.controls.pose(); f.x = p.x; f.y = p.y; f.z = p.z; f.h = p.heading; f.v = p.v; };
    const say = (f, o) => f.c.gait.controls.order(o);

    // how two of them lie to each other, now (s = 0) or s seconds on: the nearest pair of balls, the gap between their skins, and the way from the other one to him
    const w = { gap: 9, x: 0, y: 0, z: 0, on: 0 };
    function between(f, g, s, out) {
        const fs = Math.sin(f.h), fc = Math.cos(f.h), gs = Math.sin(g.h), gc = Math.cos(g.h), ox = f.x + fs * f.v * s - g.x - gs * g.v * s, oz = f.z + fc * f.v * s - g.z - gc * g.v * s, oy = f.y - g.y;
        out.gap = 9;
        for (const [a, ra] of body) for (const [b, rb] of body) {
            const x = ox + fs * a * f.L - gs * b * g.L, z = oz + fc * a * f.L - gc * b * g.L, d = Math.hypot(x, oy, z), gap = d - ra * f.L - rb * g.L;
            if (gap < out.gap) { out.gap = gap; out.x = x; out.y = oy; out.z = z; out.on = a; }
        }
        return out;
    }

    // what he is about for the next while: drifting with the others, on a way of his own, standing in the water
    function mind(f, t) {
        f.k++;
        const r = chance(f.i, 10 + f.k, seed), d = chance(f.i, 40 + f.k, seed);
        f.mood = r < rest ? 'rest' : r < rest + 0.22 ? 'own' : 'drift';
        f.until = t + (f.mood === 'rest' ? 2.5 + 5 * d : 4 + 8 * d);
        f.pace = pace[0] + (pace[1] - pace[0]) * chance(f.i, 70 + f.k, seed) ** 1.4;
        f.way = f.h + (chance(f.i, 100 + f.k, seed) - 0.5) * 2.4;
        if (chance(f.i, 130 + f.k, seed) < 0.35) f.deep = 0.15 + 0.75 * chance(f.i, 160 + f.k, seed);
    }
    const seated = (f) => f.to && f.v < 0.12 * f.L && Math.hypot(f.to.x - f.x, f.to.z - f.z) < 0.55 * f.L;
    // two of them at table: do their bodies find room beside each other? (they lie like the rays of a star, mouths together)
    const at = (p, h, L, out) => { out.x = p.x - Math.sin(h) * REACH * L; out.z = p.z - Math.cos(h) * REACH * L; out.h = h; return out; }, A = { x: 0, z: 0, h: 0 }, Z = { x: 0, z: 0, h: 0 };
    function room(p, h, f, g) {
        at(p, h, f.L, A);
        if (seated(g)) { Z.x = g.x; Z.z = g.z; Z.h = g.h; } else at(g.to, Math.atan2(g.to.x - g.x, g.to.z - g.z), g.L, Z);
        let gap = 9;
        for (const [a, ra] of body) for (const [b, rb] of body) gap = Math.min(gap, Math.hypot(A.x + Math.sin(A.h) * a * f.L - Z.x - Math.sin(Z.h) * b * g.L, A.z + Math.cos(A.h) * a * f.L - Z.z - Math.cos(Z.h) * b * g.L) - ra * f.L - rb * g.L);
        return gap;
    }
    // the nearest pellet nobody has taken yet, if he is hungry, it is not too far and there is room for him
    function meal(f, t) {
        if (f.to) {
            if (f.to.eaten ? t < f.to.gone + f.last : t - f.to.at < 7) return true;                // on his way, or still at it
            if (!f.to.eaten) f.to.who = null;
            f.to = null; f.ate = true; f.until = 0; f.deep = 0.55 + 0.45 * chance(f.i, 230, seed);          // (who has eaten lets himself sink)
        }
        if (t < (f.fed ?? 0)) return false;
        let best = null, b = 7 * f.L;
        for (const p of pellets) if (!p.eaten && p.who == null && t > p.t + 0.10 + 0.55 * chance(f.i, 7, seed)) {
            const h = Math.atan2(p.x - f.x, p.z - f.z);
            if (all.some((g) => g !== f && g.to && room(p, h, f, g) < 0.035 * f.L)) continue; const d = Math.hypot(p.x - f.x - Math.sin(f.h) * REACH * f.L, p.z - f.z - Math.cos(f.h) * REACH * f.L) + 0.35 * f.L * Math.abs(wrap(h - f.h)); if (d < b) { b = d; best = p; }
        }
        if (!best) return false;
        best.who = f.i; best.at = t; f.to = best;
        const times = 1 + Math.floor(2.4 * chance(f.i, 200 + pellets.indexOf(best), seed));
        f.last = 0.62 * times + 0.3;
        say(f, { feed: [best.x, water, best.z], times, speed: 2.0 * f.L });
        return true;
    }
    function decide(f, t) {
        // the water between two bodies pushes them apart
        let px = 0, py = 0, pz = 0;
        for (const g of all) if (g !== f && Math.abs(g.x - f.x) + Math.abs(g.z - f.z) < 2.2 * f.L) {
            between(f, g, 0, w);
            const near = seated(f) ? 0.030 : 0.08;
            if (w.gap < -0.015 * f.L && f.to && g.to && seated(g) && f.to.at >= g.to.at && !f.to.eaten) { f.to.who = null; f.to = null; f.ate = true; f.until = 0; f.fed = t + 1.6; }          // (no room here after all: he turns away and tries again later)
            if (w.gap < near * f.L) { const k = 0.55 * f.L * Math.min(1, (near * f.L - w.gap) / (0.08 * f.L)) * (seated(g) ? 1.6 : 1), d = Math.hypot(w.x, w.y, w.z) || 1e-6, s = Math.abs(w.y) < 1e-4 ? (f.i > g.i ? 1 : -1) * 0.5 : w.y / d; px += k * w.x / d; pz += k * w.z / d; py += 0.8 * k * s; }
        }
        if (f.y > water - 0.17 * f.L && !f.to) py = Math.min(py, 0);
        if (f.y < floor + 0.2 * f.L) py = Math.max(py, 0);
        const moved = Math.abs(px - f.px) + Math.abs(py - f.py) + Math.abs(pz - f.pz) > 0.01 * f.L;
        if (moved) { f.px = px; f.py = py; f.pz = pz; say(f, { drift: px || py || pz ? [px, py, pz] : null }); }
        if (f.led) return;                                                      // (who is led by somebody else feels the others' water all the same)
        if (t > f.until) mind(f, t);
        if (meal(f, t)) return;
        // the wish, as a way over the ground: every reason pulls with its own strength
        let wx = 0, wz = 0, crowd = 0, ahead = 1, up = 0;
        const go = (a, k) => { wx += Math.sin(a) * k; wz += Math.cos(a) * k; };
        go(f.mood === 'own' ? f.way : f.h, 0.55);
        const slow = 0.35 * Math.sin(TAU * (t / (17 + 9 * chance(f.i, 3, seed)) + chance(f.i, 4, seed)));
        go(f.h + slow * 1.6, 0.35);
        let sx = 0, sz = 0, mx = 0, mz = 0, n = 0;
        const lx = f.x + Math.sin(f.h) * f.v * 0.8, lz = f.z + Math.cos(f.h) * f.v * 0.8;          // where he will be in a moment
        for (const g of all) {
            if (g === f) continue;
            const dx = g.x + Math.sin(g.h) * g.v * 0.8 - lx, dz = g.z + Math.cos(g.h) * g.v * 0.8 - lz, d = Math.hypot(dx, dz) / f.L;
            if (d < 1.9 * apart) {
                between(f, g, 0.7, w);
                const room = 0.30 * apart * f.L;
                if (w.gap < room) {
                    const k = 2.2 * (1 - Math.max(w.gap, 0) / room) ** 1.3, over = Math.abs(w.y) / f.L;
                    go(Math.atan2(w.x, w.z), k * (1 - 0.6 * soft(over / 0.3))); crowd += k;
                    up += (Math.abs(w.y) < 0.01 * f.L ? (f.i > g.i ? 1 : -1) : Math.sign(w.y)) * k * 0.9;                          // over him or under him
                    if (w.on > 0 && Math.abs(wrap(Math.atan2(g.x - f.x, g.z - f.z) - f.h)) < 1.1 && over < 0.26) ahead = Math.min(ahead, soft((w.gap / f.L - 0.02) / 0.26));          // somebody in his way: wait
                }
            }
            if (d < together) { const k = 1 - d / together; sx += Math.sin(g.h) * k * Math.min(1, g.v / (0.2 * g.L)); sz += Math.cos(g.h) * k * Math.min(1, g.v / (0.2 * g.L)); mx += g.x * k; mz += g.z * k; n += k; }
        }
        if (n > 0 && f.mood !== 'own') { wx += 0.42 * sx / Math.max(1, n); wz += 0.42 * sz / Math.max(1, n); const a = Math.atan2(mx / n - f.x, mz / n - f.z); go(a, 0.16 * soft((Math.hypot(mx / n - f.x, mz / n - f.z) / f.L - 0.8) / 1.2)); }
        // the bank: he feels it more than a length ahead and slides along it
        const b0 = bank(f.x, f.z), b1 = bank(f.x + Math.sin(f.h) * 0.9 * f.L, f.z + Math.cos(f.h) * 0.9 * f.L), b = Math.min(b0, b1);
        if (b < 1.1 * f.L) {
            const e = 0.05, gx = bank(f.x + e, f.z) - bank(f.x - e, f.z), gz = bank(f.x, f.z + e) - bank(f.x, f.z - e), k = 2.4 * soft(1 - (b - 0.25 * f.L) / (0.85 * f.L));
            go(Math.atan2(gx, gz), k);
            const along = Math.atan2(gz, -gx);                                                    // (the way along the bank that is nearer to his own)
            go(Math.cos(wrap(along - f.h)) >= 0 ? along : along + Math.PI, 0.6 * k);
        } else { const d = Math.hypot(middle[0] - f.x, middle[1] - f.z) / f.L; go(Math.atan2(middle[0] - f.x, middle[1] - f.z), 0.05 * clamp(d - 2, 0, 3)); }
        const a = Math.atan2(wx, wz), off = Math.abs(wrap(a - f.h));
        let v = f.mood === 'rest' && crowd < 0.5 ? 0 : Math.max(f.pace, 0.3 * Math.min(1, crowd)) * f.L * ahead * (1 - 0.45 * soft((off - 0.5) / 1.6));
        // an order only when it says something new
        const y = clamp(water - 0.17 * f.L - (f.deep * (water - floor - 0.45 * f.L)) + clamp(up, -1, 1) * 0.42 * f.L, floor + 0.22 * f.L, water - 0.16 * f.L), G = f.given;
        const h = f.mood === 'rest' && crowd < 0.5 ? (G.h ?? f.h) : a;
        if (G.h == null || Math.abs(wrap(h - G.h)) > 0.05 || Math.abs(v - G.v) > 0.03 * f.L || Math.abs(y - G.y) > 0.02 * f.L || f.ate) { say(f, { heading: h, speed: v, depth: y }); f.given = { h, v, y }; f.ate = false; }
    }
    const api = {
        fish: all, pellets,
        food(x, z, o = {}) { for (const f of all) if (f.fed > 1e8) f.fed = 0; const n = o.n ?? 1, s = o.spread ?? 0.2; for (let k = 0; k < n; k++) { const a = TAU * chance(k, pellets.length, seed + 5), r = s * Math.sqrt(chance(k + 0.5, pellets.length, seed + 6)); pellets.push({ x: x + r * Math.sin(a), z: z + r * Math.cos(a), t: now, eaten: false, who: null, at: 0 }); } return api; },
        enough() { for (const f of all) { f.fed = 1e9; f.deep = 0.55 + 0.45 * chance(f.i, 230, seed); f.until = 0; if (f.to) { if (!f.to.eaten) f.to.who = null; f.to = null; f.ate = true; } } return api; },
        leave(i) { all[i].led = true; }, join(i) { all[i].led = false; all[i].given = {}; },
        update(t) {
            now = t;
            for (const f of all) {
                f.c.update(t);
                where(f);
                if (f.to && !f.to.eaten && f.c.gait.probe().table > 0.16) { f.to.eaten = true; f.to.gone = t; }
                if (t >= f.next - 1e-6) { decide(f, t); f.next += every * (1 + Math.floor((t - f.next) / every)); }
            }
        },
    };
    for (const f of all) where(f);
    return api;
}
