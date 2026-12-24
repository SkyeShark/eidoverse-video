// insect_trail.js: HUNDREDS OF INSECTS ON ONE TRAIL between what they gather and their nest: ants, but any six-legged file with a walk, lighter levels and a node between the jaws will do.
//
//   const road = await makeTrail({ path, things, line: [[x, z], ...], n: 300, near: 6, land: (x, z) => y });      // line: from the heap to the nest's hole, millimetres of hers; land: the ground, metres of the file
//   scene.add(road.group);   road.update(t, camera);  every frame                                              // t in seconds; camera: who is near is chosen by it
//
// WHO DECIDES WHERE THEY GO: a small reckoning of its own, thirty steps a second (dt), the same for the same seed and dt (walk()). Each keeps to the scent line, a little beside it, now more, now less; empty ones go out, laden ones come home; two that
// meet turn aside in good time, or stop, feel each other's face and go on; at the heap she looks for a seed, at the hole she goes in, and another comes out. The reckoning runs AHEAD of the picture by a second and a bit, for a foot is set
// down where she will be.
// WHO DRAWS THEM: the nearest few are full creatures (create(), insect_life.js: claws on real ground, feelers that touch), moved along the very same way with the very same steps; all others are drawn by swarm.js, one draw a level and
// load, their steps read from a table; a foot stands still because the table's step goes with the way she makes. A creature takes over from the table and gives back at the same place in the same step.
// WHAT IT COSTS is in road.cost(): triangles and draws of this picture.
import { makeSwarm } from './swarm.js';
import { parseShared, fileBytes } from './gltf_cache.js';
import { LIFE } from './insect_life.js';
const THREE = globalThis.THREE;
const V3 = THREE.Vector3, Q = THREE.Quaternion, M4 = THREE.Matrix4;
const cl = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x), wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), s3 = (x) => { x = cl(x); return x * x * (3 - 2 * x); }, mix = (a, b, k) => a + (b - a) * k;
export const OUT = 0, HOME = 1, SEEK = 2, INSIDE = 3, TALK = 4, STROLL = 5;

/** the scent line: points a millimetre apart, their direction, the way to the nearest one */
export function scentLine(points) {
    const P = points.map(([x, z]) => new V3(x, 0, z)), C = new THREE.CatmullRomCurve3(P, false, 'centripetal'), L = C.getLength(), n = Math.ceil(L), pts = C.getSpacedPoints(n), X = new Float32Array(n + 1), Z = new Float32Array(n + 1), TX = new Float32Array(n + 1), TZ = new Float32Array(n + 1);
    pts.forEach((p, i) => { X[i] = p.x; Z[i] = p.z; });
    for (let i = 0; i <= n; i++) { const a = Math.max(0, i - 2), b = Math.min(n, i + 2), dx = X[b] - X[a], dz = Z[b] - Z[a], l = Math.hypot(dx, dz); TX[i] = dx / l; TZ[i] = dz / l; }
    const near = (x, z, i) => { let b = cl(Math.round(i), 0, n), d = (X[b] - x) ** 2 + (Z[b] - z) ** 2; for (const s of [1, -1]) for (let k = b + s; k >= 0 && k <= n; k += s) { const e = (X[k] - x) ** 2 + (Z[k] - z) ** 2; if (e < d) { d = e; b = k; } else if (Math.abs(k - b) > 6) break; } return b; };
    const any = (x, z) => { let b = 0, d = Infinity; for (let k = 0; k <= n; k++) { const e = (X[k] - x) ** 2 + (Z[k] - z) ** 2; if (e < d) { d = e; b = k; } } return [b, Math.sqrt(d)]; };
    return { n, long: L, X, Z, TX, TZ, near, any, at: (s, u = 0) => { const i = cl(Math.round(s), 0, n); return [X[i] + TZ[i] * u, Z[i] - TX[i] * u]; } };         // (u: to the left hand of who walks toward the nest)
}

/** THE RECKONING. lengths in millimetres, seconds; -> { step(), at(i, k), T(k), first, count, ants, events } */
export function walk(line, o = {}) {
    const { n = 300, seed = 1, width = 24, stride = 5.0, fMin = 2.0, fMax = 9.0, pace = 27, dt = 1 / 60, keep = 1800, heap = 26, hole = 7.5, court = 70, strollers = 0.10, laden = 0.86, kinds = [0.60, 0.14, 0.16, 0.10], room = 5.6, talk = 0.45, door = 0.90 * hole, first = null, steep = null } = o;          // (door: so near the hole's middle she is in the dark, gone)          // (steep: (x, z) => 0..1, how much of her pace is left on the slope of the hole's wall)
    let s_ = (seed * 2654435761) >>> 0 || 1; const rnd = () => { s_ ^= s_ << 13; s_ >>>= 0; s_ ^= s_ >>> 17; s_ ^= s_ << 5; s_ >>>= 0; return s_ / 4294967296; };
    const gauss = () => Math.sqrt(-2 * Math.log(1 - rnd())) * Math.cos(6.2832 * rnd());
    const N = line.n, H = [line.X[N], line.Z[N]], S0 = [line.X[0], line.Z[0]], F = 7, D = new Float32Array(keep * n * F), T0 = new Float64Array(1), A = [], events = Array.from({ length: n }, () => []);
    let k = 0;                                                                                       // steps done
    const what = () => { let u = rnd(); for (let i = 0; i < kinds.length; i++) { u -= kinds[i]; if (u <= 0) return i; } return 0; };
    for (let i = 0; i < n; i++) {
        const home = rnd() < 0.5, s = N * rnd(), a = { i, mode: home ? HOME : OUT, s, lane: cl(gauss(), -2, 2) * width * 0.24 + (home ? 1 : -1) * width * 0.05, x: 0, z: 0, th: 0, v: 0, w: 0, c: 100 + 10 * rnd(), pace: pace * cl(1 + 0.16 * gauss(), 0.68, 1.4), size: cl(1 + 0.05 * gauss(), 0.88, 1.10), owe: 1, load: -1, big: 0.86 + 0.34 * rnd(), spin: 6.283 * rnd(),
            tone: rnd(), dark: rnd(), cool: 0, mate: -1, until: 0, ph: [6.283 * rnd(), 6.283 * rnd(), 6.283 * rnd()], tx: 0, tz: 0, was: OUT, shy: 0, late: 0, go: 1, fate: -1, nx: 0, dth: 0, slope: 1, ox: 0, oz: 0, sn: 0, cs: 1, f: 0 };
        if (i / n > 1 - strollers) { a.mode = STROLL; const r = court * Math.sqrt(rnd()), q = 6.283 * rnd(); a.x = H[0] + r * Math.cos(q); a.z = H[1] + r * Math.sin(q); a.th = 6.283 * rnd(); a.tx = a.x; a.tz = a.z; a.s = N; }
        else { [a.x, a.z] = line.at(s, a.lane); const j = Math.round(s); a.th = Math.atan2(line.TX[j], line.TZ[j]) + (home ? 0 : Math.PI); }
        if (a.mode === HOME && rnd() < laden) a.load = what();
        a.v = a.pace; A.push(a);
    }
    first?.(A, line);                                                                                // (a scene sets the one its film begins with)
    // the nest's door: who comes home goes in on the one side of the trail's end, who goes out comes up on the other; close round it they give way less and wait less, or they stand in each other's way for good
    const QD = Math.atan2(line.X[N - 30] - H[0], line.Z[N - 30] - H[1]), YARD = 24;
    const BP = [3.0, 0.6, -3.4, 4.5, 5.7], BR = [1.15, 0.95, 1.05, 0.55, 0.50];                       // three round places of a body: head, chest, abdomen: where along it, how wide; two more for what she carries before her face
    const LOAD = 1.35;                                                                               // (what she carries stands out before her face: the other keeps that much farther off)
    const HD = 3.2;                                                                                  // from the middle of her way (under the hind part of the chest) to her jaws
    // who is near whom: every ant in a square of 19 mm, the squares in a small table (looked up nine at a time)
    const CELL = 19, BITS = 1023, heads = new Int16Array(BITS + 1), next = new Int16Array(n), cx = new Int32Array(n), cz_ = new Int32Array(n), key = (i, j) => ((i * 73856093) ^ (j * 19349663)) & BITS, near_ = [];
    let goIn = 0, goOut = 0;                                                                                   // how many stand at the hole's rim just now: with four there the next ones wait their turn, outside and inside
    const RIM = hole + 6.5, sort = () => { heads.fill(-1); goIn = goOut = 0; for (const a of A) { if (a.mode === INSIDE) continue; if (Math.abs(a.x - H[0]) < RIM && Math.abs(a.z - H[1]) < RIM && Math.hypot(a.x - H[0], a.z - H[1]) < RIM) { if (a.mode === OUT) goOut++; else goIn++; } const i = Math.floor(a.x / CELL), j = Math.floor(a.z / CELL), h = key(i, j); cx[a.i] = i; cz_[a.i] = j; next[a.i] = heads[h]; heads[h] = a.i; } };
    const about = (a) => { near_.length = 0; for (let i = cx[a.i] - 1; i <= cx[a.i] + 1; i++) for (let j = cz_[a.i] - 1; j <= cz_[a.i] + 1; j++) for (let k_ = heads[key(i, j)]; k_ >= 0; k_ = next[k_]) if (cx[k_] === i && cz_[k_] === j && k_ !== a.i) near_.push(A[k_]); return near_; };
    function step(t) {
        sort();
        for (const a of A) { a.sn = Math.sin(a.th); a.cs = Math.cos(a.th); }
        for (const a of A) {
            if (a.mode === INSIDE) {
                if (t >= a.until && goOut < 4) { goOut++; const q = QD + 0.25 + 1.35 * rnd(); a.mode = OUT; a.s = N; a.th += wrap(q - a.th); a.x = H[0] + 0.92 * door * Math.sin(q); a.z = H[1] + 0.92 * door * Math.cos(q); a.load = -1; a.v = 0.4 * a.pace; if (a.fate < 0) a.lane = cl(gauss(), -2, 2) * width * 0.24 - width * 0.05; a.big = 0.86 + 0.34 * rnd(); a.nx = a.dth = a.w = 0; }
                continue;
            }
            const sx = a.sn, cz = a.cs;
            // ---- where she wants to go
            let gx = sx, gz = cz, want = a.pace * (a.load >= 0 ? 0.90 : 1), dir = a.mode === HOME ? 1 : -1;
            const dH = Math.hypot(a.x - H[0], a.z - H[1]), calm = dH < YARD ? 0.22 + 0.78 * s3((dH - 9) / (YARD - 9)) : 1;
            const wob = 2.1 * Math.sin(0.55 * t + a.ph[0]) + 1.3 * Math.sin(1.27 * t + a.ph[1]);
            if (a.mode === OUT || a.mode === HOME) {
                a.s = line.near(a.x, a.z, a.s);
                const end = a.mode === HOME ? H : S0, dE = Math.hypot(end[0] - a.x, end[1] - a.z);
                if (a.mode === HOME && dE < 34) { const q = QD - 0.25 - 1.35 * (0.5 + 0.5 * Math.sin(a.ph[0])), r = 0.75 * door + 0.42 * Math.max(0, dE - door); gx = end[0] + r * Math.sin(q) - a.x; gz = end[1] + r * Math.cos(q) - a.z; if (dE < door) { a.mode = INSIDE; a.until = t + 0.8 + 5 * rnd(); a.v = 0; continue; } }
                else if (a.mode === OUT && dE < heap + 22) { const q = 6.283 * rnd(), r = heap * (0.35 + 0.75 * rnd()); a.mode = SEEK; a.tx = S0[0] + r * Math.cos(q); a.tz = S0[1] + r * Math.sin(q); a.until = 0; }
                else { const [px, pz] = line.at(a.s + dir * 9, a.lane + wob + dir * 0.55 * width * s3((80 - N + a.s) / 50));          // (before the nest the road parts in two: comers on the one hand, goers on the other)
                    gx = px - a.x; gz = pz - a.z; }
            }
            if (a.mode === SEEK || a.mode === STROLL) {
                const d = Math.hypot(a.tx - a.x, a.tz - a.z);
                gx = a.tx - a.x; gz = a.tz - a.z; want *= cl(d / 9, 0.25, 1) * 0.8;
                if (d < 3.4) {
                    if (!a.until) a.until = t + (a.mode === SEEK ? 0.7 + 1.9 * rnd() : 0.3 + 3.0 * rnd() ** 2);
                    want = 0;
                    if (t > a.until) {
                        a.until = 0;
                        if (a.mode === SEEK) { if (rnd() < 0.7) { a.mode = HOME; a.s = 0; a.lane = cl(gauss(), -2, 2) * width * 0.24 + width * 0.05; if (rnd() < laden + 0.08) a.load = what(); } else { const q = 6.283 * rnd(), r = heap * (0.35 + 0.75 * rnd()); a.tx = S0[0] + r * Math.cos(q); a.tz = S0[1] + r * Math.sin(q); } }
                        else { const q = QD + 1.0 + (6.283 - 2.0) * rnd(), r = 26 + (court - 26) * Math.sqrt(rnd()); a.tx = H[0] + r * Math.cos(q); a.tz = H[1] + r * Math.sin(q); }
                    }
                }
            }
            let l = Math.hypot(gx, gz) || 1; gx /= l; gz /= l;
            if (a.mode === STROLL && dH < RIM + 14) {                                                // (who only takes the air goes round the hole, not through it)
                const rx = (a.x - H[0]) / (dH || 1), rz = (a.z - H[1]) / (dH || 1), w = 1.5 * s3((RIM + 14 - dH) / 13), on = gx * rz - gz * rx > 0 ? 1 : -1, into = cl(-(gx * rx + gz * rz));
                gx += w * (0.55 * rx + into * on * rz); gz += w * (0.55 * rz - into * on * rx); l = Math.hypot(gx, gz) || 1; gx /= l; gz /= l;
            }
            // ---- the others: turn aside of who will come too near, brake behind who is before her
            let aside = 0, brake = 0, mate = null;                                                       // (aside: radians away from where she wants to go, never more than one: whoever only adds pushes runs in circles)
            if (a.mode !== TALK) for (const b of about(a)) {
                const dx = b.x - a.x, dz = b.z - a.z; if (dx > 19 || dx < -19 || dz > 19 || dz < -19) continue;
                const ahead = dx * sx + dz * cz; if (ahead < -6) continue; const side = dx * cz - dz * sx, bs = b.sn, bc = b.cs, same = sx * bs + cz * bc;            // (side: to her left)
                const rx = bs * b.v - sx * a.v, rz = bc * b.v - cz * a.v, rr = rx * rx + rz * rz, tc = rr > 1 ? cl(-(dx * rx + dz * rz) / rr, 0, 0.45) : 0, near = Math.sqrt((dx + rx * tc) ** 2 + (dz + rz * tc) ** 2), D_ = Math.sqrt(dx * dx + dz * dz);
                // (a body is long: what counts is how near the middles of the two lines of their bodies come, seen across)
                const gap = Math.min(near, D_), clear = same < 0 ? room + 2.4 : room;
                if (gap < clear && ahead > -4) { const u = (1 - gap / clear) * (1 - 1.4 * tc), k_ = Math.abs(side) < 0.8 && same < 0 ? 1 : side; aside -= Math.sign(k_) * u * (same < 0 ? 1.7 : 0.75) * (ahead < 1 ? 0.5 : 1); }          // (to the side the other is not on; head on: each to her own right)
                if (ahead > 0 && ahead < 13 && Math.abs(side) < 3.0) brake = Math.max(brake, same > 0 ? cl((12.2 - ahead) / 3.2) * (b.v < a.v + 4 ? 1 : 0.3) : cl((9.4 - ahead) / 3.0) * 0.8);
                if (same < -0.2 && a.cool <= t && b.cool <= t && b.mode !== TALK && (a.mode === OUT || a.mode === HOME || a.mode === STROLL) && (b.mode === OUT || b.mode === HOME || b.mode === STROLL)) {
                    const hx = b.x + HD * bs - a.x - HD * sx, hz = b.z + HD * bc - a.z - HD * cz, h = Math.hypot(hx, hz);
                    if (h < 3.6 + LOAD * ((a.load >= 0) + (b.load >= 0)) && hx * sx + hz * cz > 0.2 * h && -(hx * bs + hz * bc) > 0.2 * h) { if (a.fate === b.i || b.fate === a.i || rnd() < talk) mate = b; else { a.cool = b.cool = t + 0.6; } }
                }
            }
            if (mate) {
                const long = mate.fate === a.i || a.fate === mate.i ? 0.95 : 0.30 + 0.75 * rnd() ** 1.5; a.fate = mate.fate = -1;
                for (const [q, r] of [[a, mate], [mate, a]]) { q.was = q.mode; q.mode = TALK; q.until = t + long; q.mate = r.i; events[q.i].push({ t, for: long, mate: r.i }); if (events[q.i].length > 6) events[q.i].shift(); }
            }
            if (a.mode === TALK) {
                const b = A[a.mate], hx = b.x + HD * Math.sin(b.th) - a.x, hz = b.z + HD * Math.cos(b.th) - a.z, h = Math.hypot(hx, hz) || 1; gx = hx / h; gz = hz / h; aside = 0;
                const jaws = Math.hypot(b.x + HD * Math.sin(b.th) - a.x - HD * sx, b.z + HD * Math.cos(b.th) - a.z - HD * cz); want = jaws > 2.6 + LOAD * ((a.load >= 0) + (b.load >= 0)) ? 7 : 0; brake = 0;
                if (t > a.until || b.mode !== TALK && t > a.until - 0.3) { a.mode = a.was; a.cool = t + 1.4; a.shy = t + 0.7; }
            }
            if (t < a.shy) aside -= 0.65;                                                               // (each goes round the other on her own right hand)
            if (a.mode === HOME && goIn > 3 && dH > RIM && dH < RIM + 24) want *= cl((dH - RIM - 4) / 20, 0.05, 1);                         // (the rim is full: she waits her turn)
            // whoever has got stuck in a crowd for a moment pushes through (nobody stands before a wall of others for good: two minutes without this and the door was shut)
            if (a.mode !== TALK && want > 6 && a.v < 0.30 * a.pace) a.late += dt; else if (a.late > 0) a.late = Math.max(0, a.late - 0.5 * dt); const bold = cl((a.late - 0.35) / 0.4);
            aside *= (0.35 + 0.65 * calm) * (1 - 0.55 * bold); brake *= calm * (1 - 0.85 * bold);
            const err = wrap(Math.atan2(gx, gz) + cl(aside, -1.0, 1.0) - a.th), quick = 0.30 + 0.70 * cl(a.v / 18), wd = cl(err * 7, -5.5, 5.5) * quick;
            a.w += (wd - a.w) * Math.min(1, 13 * dt);
            const hurry = 1 + 0.10 * Math.sin(0.9 * t + a.ph[2]), vd = want * hurry * (1 - cl(brake)) * (1 - 0.45 * cl((Math.abs(err) - 0.5) / 1.3));
            a.v += cl(vd - a.v, -240 * dt, 150 * dt);
            a.slope = steep ? steep(a.x, a.z) : 1; a.nx = a.v * dt * a.slope; a.dth = a.w * dt;
        }
        for (const a of A) if (a.mode !== INSIDE) { a.th += a.dth; a.ox = a.x; a.oz = a.z; a.sn = Math.sin(a.th); a.cs = Math.cos(a.th); a.x += a.sn * a.nx; a.z += a.cs * a.nx; }
        // ---- nobody stands in anybody: three round places a body (head, chest, abdomen), pushed apart a little each step
        for (const a of A) { if (a.mode === INSIDE) continue; for (const b of about(a)) { if (b.i > a.i || b.mode === INSIDE) continue; const dx = b.x - a.x, dz = b.z - a.z; if (dx > 11 || dx < -11 || dz > 11 || dz < -11) continue;
            const as = a.sn, ac = a.cs, bs = b.sn, bc = b.cs; let worst = 0, wx = 0, wz = 0;
            const na = a.load >= 0 ? 5 : 3, nb = b.load >= 0 ? 5 : 3; for (let i = 0; i < na; i++) for (let j = 0; j < nb; j++) { const p = BP[i], q = BP[j], ex = dx + bs * q - as * p, ez = dz + bc * q - ac * p, r = BR[i] + BR[j], d2 = ex * ex + ez * ez; if (d2 < r * r) { const d = Math.sqrt(d2) || 1e-3, over = r - d; if (over > worst) { worst = over; wx = ex / d; wz = ez / d; } } }
            if (worst > 0) { const m = Math.min(worst * 0.5, 16 * dt); a.x -= wx * m; a.z -= wz * m; b.x += wx * m; b.z += wz * m; } } }
        for (const a of A) {
            let f = 0;
            if (a.mode !== INSIDE) { const went = (a.x - a.ox) * a.sn + (a.z - a.oz) * a.cs, sp = Math.max(Math.abs(went) / dt / a.slope, Math.abs(a.w) * 3.0) / (stride * a.size); if (sp > 0.10) { f = cl(sp, fMin, fMax); a.owe = 1; a.go = went < 0 ? 1 : 1; } else if (a.owe > 0) { f = Math.min(fMin, a.owe / dt); a.owe -= f * dt; } }
            a.c += f * dt; a.f = f;
        }
        const at = (k % keep) * n * F;
        for (let i = 0; i < n; i++) { const a = A[i], q = at + i * F; D[q] = a.x; D[q + 1] = a.z; D[q + 2] = a.th; D[q + 3] = a.c; D[q + 4] = a.mode === INSIDE ? -1 : a.v / (stride * a.size * fMin); D[q + 5] = a.mode; D[q + 6] = a.load; }
        k++;
    }
    return { step, dt, n, F, D, ants: A, events, line, H, S0, HD, keep, get done() { return k; }, get oldest() { return Math.max(0, k - keep); }, row: (i, q) => (q % keep) * n * F + i * F };
}

export async function makeTrail(o = {}) {
    const { path, things = null, line: pts, n = 300, near = 6, seed = 1, land = null, lay = null, warm = 9, dt = 1 / 30, reach = [0.30, 0.13, 0.055], full = [0.15, 0.10], shell = {}, sim = {}, create = globalThis.Bestiary?.create ?? (await import('./bestiary.js')).create, shadows = true, numbers = {}, loads = null, frames = 16, pin = [], guests = [] } = o;                 // (pin: always whole while they are near; guests: places in the reckoning that somebody else draws: a queen among the workers, a beetle: the ants go round them)
    const file = await parseShared(fileBytes(path), path), J = file.parser.json, ex = J.nodes.map((x) => x.extras?.bestiary).find(Boolean) || J.extras?.bestiary, W0 = ex.motion.walk, LW = { ...W0, ...(W0.life?.walk || {}) }, mm = W0.life?.mm ?? 0.056;
    const line = scentLine(pts), S = walk(line, { n, seed, stride: LW.stride / mm, fMin: LW.fMin, fMax: LW.fMax, dt, ...sim }), LEAD = Math.ceil(1.25 / dt), group = new THREE.Group();
    group.name = 'trail';
    // ---- what they carry: which mesh of the file at each level, where along it the jaws hold it
    let seeds = null; const carry = [], drawn = [];                                                 // (drawn: things of the same shape are one draw, however large each is)
    if (things) {
        seeds = (await parseShared(fileBytes(things), things)).scene;
        const M = (k) => { let q = null; seeds.getObjectByName(k)?.traverse((x) => { if (x.isMesh) q ??= x; }); return q; };
        for (const q of loads || [{ name: 'grain', levels: ['grain', 'grain_far', 'grain_dot'], near: 'grain_near', hold: -0.33 * 2.058 * mm, size: [0.86, 1.05] }, { name: 'large', levels: ['grain', 'grain_far', 'grain_dot'], near: 'grain_near', hold: -0.33 * 2.058 * mm, size: [1.35, 1.75] }, { name: 'round', levels: ['seed_round', 'seed_dot'], near: 'seed_round', hold: -0.36 * mm, size: [0.95, 1.3] }, { name: 'chaff', levels: ['chaff'], near: 'chaff', hold: -0.75 * mm, size: [0.9, 1.7] }]) {
            const lv = q.levels.map(M).filter(Boolean); if (!lv.length) continue; let k = drawn.findIndex((w) => w.hold === q.hold && w.levels.length === lv.length && w.levels.every((m, i) => m === lv[i])); if (k < 0) k = drawn.push({ ...q, levels: lv }) - 1; carry.push({ ...q, levels: lv, draw: k, mesh: M(q.near) || lv[0] });
        }
    }
    const v0 = 1.5, walk0 = { schedule: [[0, v0, 0]] }, life = { ...(numbers || {}) }, up = { gait: { life: { uneven: { place: 0.14, time: 0.02, side: 0.08, yaw: 1.6, speed: 0 }, ...life } } };
    const holding = async (create_, w) => { const c = await create_({ path, size: 'hero', auto: false, coat: false, seed: 23, walk: w, ...up }); if (c.life) c.life.has(new THREE.Object3D(), { hold: 'grain' }); return c; };
    const stay = { schedule: [[0, 0, 0]] }, cycle = (c, t) => c.life.trunkAt(t).c;
    // her legs, for the feet that stay where they stand (swarm.js legs): the file's own chains, the walk's own order of steps (insect_life.js LIFE.phase)
    const LEG = { duty: LW.duty, center: 0.5, all: (ex.chains || []).filter((c) => c.kind === 'leg').map((c) => ({ off: { ...LIFE.phase, ...(W0.life?.phase || {}) }[c.label] ?? 0, root: c.joints[0], tip: c.joints.at(-1), joints: c.joints })) };
    const many = await makeSwarm({ path, n, levels: [1, 2, 3], frames, shadows, shell, create, legs: LEG, load: carry.length ? { node: 'socket_jaws', things: drawn } : null, clips: [
        { make: { walk: walk0, seed: 7, ...up }, cycle, rounds: 8, stride: LW.stride, stand: 5, standing: { walk: stay, seed: 7, ...up } },
        ...(carry.length ? [{ make: (c) => holding(c, walk0), cycle, rounds: 8, stride: LW.stride, stand: 4, standing: (c) => holding(c, stay) }] : []),
    ] });
    group.add(many.group);
    // ---- the few that are whole
    const slots = [], root0 = many.root0 ?? null;
    const rootAt = (() => { const i = J.skins[0].joints[0], q = J.nodes[i]; return q.translation ? [q.translation[0], q.translation[2]] : [0, 0]; })();
    for (let k = 0; k < near; k++) {
        const slot = { ant: -1, base: 0, c: null, last: -1 };
        slot.along = { get from() { return (slot.base - WARM) * dt; }, step: dt, n: () => S.done - slot.base, row: (i) => { const q = S.row(slot.ant, slot.base + Math.max(0, i)), z = S.ants[slot.ant].size; return [S.D[q] * mm / z - rootAt[0], S.D[q + 1] * mm / z - rootAt[1], S.D[q + 2], S.D[q + 3]]; } };
        slots.push(slot);
    }
    const WARM = Math.round(warm / dt);
    for (let k = 0; k < WARM + 2; k++) S.step((k - WARM) * dt);
    for (const slot of slots) {
        slot.ant = 0; slot.base = 0;                                                              // (any ant: the motion only wants a way to begin with)
        slot.c = await create({ path, size: 'hero', auto: false, coat: false, seed: 31 + slots.indexOf(slot), walk: { along: slot.along }, shell: { ...shell, own: true }, gait: { life } });
        if (!slot.c.life) throw new Error('[insect_trail] this file has no life of its own');
        if (land) slot.c.life.land(land);
        slot.c.group.visible = false; slot.ant = -1; if (slots.indexOf(slot) >= pin.length) slot.c.group.traverse((x) => { if (x.isMesh && x.material?.userData?.bestiary === 'bristles' || /bristle/.test(x.material?.name || '')) x.castShadow = false; });
        slot.things = carry.map((q) => { const g = q.mesh.clone(); g.visible = false; g.position.set(0, 0, 0); g.quaternion.identity(); g.castShadow = g.receiveShadow = true; g.frustumCulled = false; const w = new THREE.Group(); w.add(g); g.visible = true; w.visible = false; group.add(w); return w; });
        group.add(slot.c.group);
    }
    // ---- each one's own tone: most dark, some young and bright (about one in six)
    const tones = S.ants.map((a) => { const young = a.tone > 0.85, k = young ? 1.25 + 0.5 * a.dark : 0.74 + 0.42 * a.dark; return young ? [k * 1.0, k * 1.28, 1.2] : [k, k * (0.90 + 0.14 * a.dark), 0.95]; });
    const headRest = (() => { const j = many.joints.indexOf('head'), B = file.scene.getObjectByName('head'); file.scene.updateMatrixWorld(true); return j >= 0 && B ? B.matrixWorld.clone() : new M4(); })();
    const Y = new V3(0, 1, 0), e1 = new V3(), q1 = new Q(), q2 = new Q(), v1 = new V3(), eye = new V3(), P_ = new V3(), row = { x: 0, z: 0, th: 0, c: 0, go: 0, mode: 0, load: -1 }, ground = lay || land || (() => 0);
    const at = (i, t, out = row) => { const u = cl(t / dt + WARM, S.oldest, S.done - 1.001), k = Math.floor(u), f = u - k, D = S.D, a = S.row(i, k), b = S.row(i, k + 1), jump = Math.abs(D[b] - D[a]) + Math.abs(D[b + 1] - D[a + 1]) > 6;
        out.x = jump ? D[a] : mix(D[a], D[b], f); out.z = jump ? D[a + 1] : mix(D[a + 1], D[b + 1], f); out.th = jump ? D[a + 2] : mix(D[a + 2], D[b + 2], f); out.c = mix(D[a + 3], D[b + 3], f); out.go = mix(D[a + 4], D[b + 4], f); out.off = D[a + 4] < 0; out.mode = D[a + 5]; out.load = D[a + 6]; return out; };
    // her place in the picture's frame: the way's own point is under the hind part of her chest (the skeleton's root); the body lies along the ground's slope
    const put = (i, r, p, q) => { const z = S.ants[i].size, x = r.x * mm, w = r.z * mm, e = 1.6 * mm, gx = (ground(x + e, w) - ground(x - e, w)) / (2 * e), gz = (ground(x, w + e) - ground(x, w - e)) / (2 * e); e1.set(-gx, 1, -gz).normalize(); q.setFromUnitVectors(Y, e1).multiply(q2.setFromAxisAngle(Y, r.th)); v1.set(rootAt[0], 0, rootAt[1]).multiplyScalar(z).applyQuaternion(q); return p.set(x, ground(x, w), w).sub(v1); };
    const size = new Float32Array(n), R0 = (() => { let r = 0; for (const o_ of [file.scene]) o_.traverse((x) => { if (x.isMesh) { x.geometry.computeBoundingSphere(); r = Math.max(r, x.geometry.boundingSphere.radius); } }); return r; })();
    // what the table does not know: how much she turns, slips aside or gets ahead of her steps in one stride (radians, metres, metres)
    const r1 = {}, r2 = {};
    const drift = (i, t, r, out) => {
        at(i, t - 0.05, r1); at(i, t + 0.05, r2); const dc = r2.c - r1.c, still = 1 - s3(r.go), z = S.ants[i].size;
        if (dc < 0.02 || r1.off || r2.off || Math.abs(r2.x - r1.x) + Math.abs(r2.z - r1.z) > 6) { out[0] = out[1] = out[2] = 0; return; }
        const sn = Math.sin(r.th), cs = Math.cos(r.th), dx = (r2.x - r1.x) * mm / z, dz = (r2.z - r1.z) * mm / z, m = 2.2 * mm;
        out[0] = cl((r2.th - r1.th) / dc, -1.3, 1.3); out[1] = cl((dx * cs - dz * sn) / dc, -m, m); out[2] = cl((dx * sn + dz * cs) / dc - LW.stride * (1 - still), -m, m);
    };
    function give(slot, i, t) {                                                                  // a creature takes over ant i
        slot.ant = i; slot.base = Math.max(S.oldest, Math.floor(t / dt + WARM) - Math.round(1.0 / dt)); slot.last = -1;
        const a = S.ants[i], c = slot.c; c.group.scale.setScalar(a.size); c.group.position.set(0, 0, 0); c.group.quaternion.identity(); c.group.visible = true; c.life.anew(); if (land) c.life.land(land);
        c.palette?.({ tint: new THREE.Color(...tones[i]) }); slot.told = -Infinity; slot.load = null;
    }
    const lvl = new Int8Array(n).fill(3);
    function update(t, camera = null) {
        const want = Math.ceil(t / dt) + WARM + LEAD;
        while (S.done < want) S.step((S.done - WARM) * dt);
        // ---- how large each one stands in the picture
        if (camera) { camera.updateMatrixWorld(); eye.setFromMatrixPosition(camera.matrixWorld); group.updateMatrixWorld(true); eye.applyMatrix4(new M4().copy(group.matrixWorld).invert()); }
        const tan = camera ? Math.tan(THREE.MathUtils.degToRad(camera.fov) * 0.5) / (camera.zoom || 1) : 1;
        for (let i = 0; i < n; i++) { at(i, t); size[i] = row.off || guests.includes(i) ? 0 : camera ? R0 * S.ants[i].size / (Math.max(0.02, Math.hypot(row.x * mm - eye.x, 0.05 - eye.y + ground(row.x * mm, row.z * mm), row.z * mm - eye.z)) * tan) : 0.05; if (pin.includes(i) && size[i] > 0) size[i] += 1e3; }
        // ---- the nearest are whole
        const order = [...size.keys()].filter((i) => size[i] > full[1]).sort((a, b) => size[b] - size[a]).slice(0, near), has = new Map(slots.filter((s) => s.ant >= 0).map((s) => [s.ant, s]));
        for (const s of slots) if (s.ant >= 0 && (!order.includes(s.ant) || size[s.ant] < full[1])) { s.c.group.visible = false; s.things.forEach((g) => (g.visible = false)); has.delete(s.ant); s.ant = -1; }
        for (const i of order) if (!has.has(i) && size[i] > full[0]) { const s = slots.find((q) => q.ant < 0); if (s) { give(s, i, t); has.set(i, s); } }
        for (const s of slots) if (s.ant >= 0) {
            const i = s.ant; at(i, t);
            s.base = Math.max(s.base, S.oldest);
            const l = row.load >= 0 && carry[row.load] ? row.load : -1;
            if (l !== s.load) { s.things.forEach((g, k) => (g.visible = k === l)); if (s.load !== null) { s.c.life.anew(); } if (l >= 0) { const q = carry[l], big = mix(q.size[0], q.size[1], cl((S.ants[i].big - 0.86) / 0.34)), g = s.things[l], m = g.children[0]; m.scale.setScalar(big); m.position.z = q.hold * (1 - big); m.rotation.z = S.ants[i].spin; s.c.life.has(g, { hold: 'grain' }); } s.load = l; s.told = -Infinity; }
            for (const e of S.events[i]) if (e.t > s.told && e.t + e.for > t - 0.2) { const other = e.mate, m = has.get(other); s.c.life.greet(m && m !== s ? m.c.life : { headAt: (tk) => { const r = at(other, tk, {}), p = new V3(), q = new Q(); put(other, r, p, q); return new M4().compose(p, q, new V3(1, 1, 1).multiplyScalar(S.ants[other].size)).multiply(headRest).premultiply(group.matrixWorld); } }, { at: e.t - 0.05, for: e.for + 0.25 }); s.told = e.t; }
        }
        for (const s of slots) if (s.ant >= 0) s.c.update(t);
        // ---- all others from the table
        many.update(t, (i, t_, q) => {
            if (has.has(i) || guests.includes(i)) { q.off = true; return; }
            const r = at(i, t), a = S.ants[i]; if (r.off) { q.off = true; return; }
            put(i, r, q.p, q.q); q.scale = a.size; q.phase = r.c; q.stand = 1 - s3(r.go); q.clock = t + 7.7 * i; q.tone[0] = tones[i][0]; q.tone[1] = tones[i][1]; q.tone[2] = tones[i][2]; drift(i, t, r, q.drift);
            const z = size[i]; let l = lvl[i]; const bound = (k) => reach[k] * (l > k ? 1.12 : 1);          // (the border's own width, or she flickers between two outlines)
            l = z >= bound(1) ? 1 : z >= bound(2) ? 2 : 3; lvl[i] = l; q.level = l;
            if (r.load >= 0 && carry[r.load]) { const w = carry[r.load]; q.clip = 1; q.load = w.draw; q.loadSize = mix(w.size[0], w.size[1], cl((a.big - 0.86) / 0.34)); q.loadTurn = a.spin; q.loadTone = 0.82 + 0.36 * a.dark; }
        });
        return api;
    }
    const cost = () => { let tri = many.triangles, draws = many.drawn; for (const s of slots) if (s.ant >= 0) s.c.group.traverse((x) => { if (x.isMesh && x.visible) { tri += Math.min(x.geometry.drawRange.count, x.geometry.index?.count ?? Infinity) / 3; draws++; } }); return { triangles: Math.round(tri), draws, whole: slots.filter((s) => s.ant >= 0).length, levels: [1, 2, 3].map((k) => { let q = 0; for (let i = 0; i < n; i++) if (lvl[i] === k) q++; return q; }), table: many.table.bytes }; };
    const api = { group, update, line, sim: S, many, slots, at, put, drift, legs: LEG, tones, cost, mm, dispose() { many.dispose(); group.removeFromParent(); } };
    return api;
}
