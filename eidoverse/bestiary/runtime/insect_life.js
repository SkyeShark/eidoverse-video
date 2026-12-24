// insect_life.js: AN INSECT THAT LIVES: she walks over real ground, feels ahead with her feelers, bites, lifts, carries, sets down, stings, combs a feeler, greets another.
//
// WHO GETS IT: a six-legged file whose walk record has a `life` block (extras.bestiary.motion.walk.life; life.walk in it: this walk's stride and centres). bestiary.js then calls insectMotion in place of hexapodMotion; every other
// six-legged file walks as before.
// THE STEPS ARE THE RUNTIME'S OWN (locomotion.js gaitScheduler: the body's way, the cycles, speed / turn / walkTo / schedule). What is new here is the leg and everything above it:
//   * THE CLAW IS PLANTED, NOT THE ANKLE. The foot is a chain that rolls over its claw: flat when it reaches ahead, steep and peeling off its tip when it is left behind, hanging in the air. The claw stands still.
//   * REAL GROUND: land((x, z) => y) gives heights; each foot looks round its place for a hold, lies along the ground there, lifts over what lies in its way; the trunk rises and tilts with the feet that stand, the head
//     and the abdomen keep clear of what is under them. Or a WAY: a surface with its own up (a stalk she climbs).
//   * NEVER QUITE EVEN: each step lands a little beside its place and a little early or late, drawn from the seed: the same seed walks the same walk.
//   * FEELERS TAKE STEPS TOO: touch follows touch, left and right in their own time, the tip rests on what it touches (ground, seed, another's head) and flies on. Two bones to a point, elbow up and out.
//   * ACTS on a time line (life.schedule, or called): everything is a function of time, a picture reached by a jump is the picture reached step by step.
// Lengths in the record are millimetres of hers (life.mm: metres of the file for one of them), angles degrees, times seconds.
import { frameOps, gaitScheduler, hash01 } from './locomotion.js';
const THREE = globalThis.THREE;
const V3 = THREE.Vector3, Q = THREE.Quaternion, M4 = THREE.Matrix4;
const DEG = Math.PI / 180, T2 = 2 * Math.PI, X = new V3(1, 0, 0), Y = new V3(0, 1, 0), Z = new V3(0, 0, 1), ONE = new V3(1, 1, 1);
const cl = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
const s3 = (x) => { x = cl(x); return x * x * (3 - 2 * x); };
const s5 = (x) => { x = cl(x); return x * x * x * (x * (6 * x - 15) + 10); };                    // no jump in speed nor in its change
const mix = (a, b, k) => a + (b - a) * k;
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const env = (t, t0, tin, hold, tout) => s5((t - t0) / Math.max(tin, 1e-6)) * (hold === Infinity ? 1 : 1 - s5((t - t0 - tin - hold) / Math.max(tout, 1e-6)));

export const LIFE = {
    mm: 0.056,
    // the walk: which foot when (cycles; two tripods, the hind foot of each a little first), where a walking foot's middle of its stance lies against the place it stands on at rest (out, ahead), how far a coxa turns
    phase: { fore_L: 0.0, mid_R: -0.035, hind_L: -0.075, fore_R: 0.5, mid_L: 0.465, hind_R: 0.425 },
    place: { f: [-0.45, -0.24], m: [0.20, 0.0], h: [-0.20, -0.05] },
    stretch: [0.80, 0.88],                                   // the share of thigh and shin a leg may reach when its claw comes down, and when it leaves: a knee stays bent, or it drops and springs from one picture to the next
    coxa: { f: 44, m: 42, h: 34 },
    lift: { f: 0.85, m: 0.60, h: 0.55 }, clear: 0.16,         // how high a claw goes on even ground (the fore foot highest); how far over what lies in its way
    // the foot's slope against its rest (degrees): never flatter than .., steeper by .. for each mm the claw stands nearer than at rest, peeling off its tip at the end of the stance, trailing after the leg in the air, reaching out
    // before it lands
    foot: { flat: { f: -3, m: -12, h: -12 }, near: 26, peel: { f: 30, m: 24, h: 15 }, droop: { f: 34, m: 28, h: 20 }, reach: { f: 2, m: -8, h: -10 } },
    apart: 0.50,                                             // how clear a leg that comes down keeps of the one before it (mm, seen from above)
    fold: 0.42,                                              // nor nearer to its hip than this share: a leg folded shut turns its knee over to the other side
    tail: [0, -2, -5],                                       // how she carries waist and abdomen against the form's rest (degrees, negative = up)
    stem: { head: 0.82, tail: 0.64 },                        // so much room (mm) head and abdomen need over the surface of a stem while she presses herself to it
    press: 0.50,                                             // on a stalk she keeps her belly nearer to it
    ride: 0.14,                                              // how much higher she carries herself while she walks
    tuck: { f: 0.65, m: 0.75, h: 0.60 },                     // how far a claw in the air is drawn toward the hip
    uneven: { place: 0.20, time: 0.030, side: 0.10, yaw: 1.8, speed: 0.10 },
    ground: { hold: 0.26, tilt: 0.62, margin: 0.16, clasp: 0.035 },          // (clasp: so far the foot sinks round the grain it stands on: both claws touch its sides instead of standing out over it)
    // the feelers: touches a second while she runs and while she stands, the share of a touch the tip rests, how high it flies; how far from its root it comes down (plan, mm) and how far outward (degrees; [standing, running]): nearly
    // stretched, a wide V, unhurried (tips 2.7 to 3.2 mm before their roots, 42 to 67 degrees out, 5 to 15 degrees in a thirtieth of a second); how often into the air
    feel: { beat: 4.4, slow: 1.9, touch: 0.26, arc: 0.36, far: [2.35, 3.25], out: [[24, 68], [10, 50]], air: 0.16 },
    head: { nod: 0, sway: 2.0, idle: 3.0, lead: [0.55, 18] },             // (lead: how much of the coming turn, at most how far, degrees)
    // with a load: the head lifted (degrees down), the trunk's nose up, higher, a little back
    carry: { nod: -40, pitch: 5, y: 0.16, z: -0.10 },
    // the sting: how high she rises, how far she lets herself down on it, how she bows, how far each piece of the waist and the abdomen bend under, how much more with each thrust
    sting: { y: 0.95, low: 0.66, z: -0.15, pitch: 3, nod: 12, bend: [20, 24, 42], push: [1, 2, 6], beats: 3, out: 0.80 },          // (out: how far the needle slides)
    // the comb (her left side; x out, y up, z ahead): the feeler's shaft and chain as directions at the start of a stroke, springing back, at its end; how far from the elbow the comb takes hold; where the ankle is while the foot lies in
    // her mouth (on her resting head, mm); how the foot points at the start, at the end, in the mouth; the head turned, bowed and tilted to it
    comb: { stroke: 0.80, y: 0.66, pitch: 7, shaft: [[0.88, -0.38, -0.16], [0.66, 0.42, 0.62], [0.92, -0.16, -0.36]], chain: [[0.20, -0.38, 0.60], [0.42, 0.10, 0.90], [0.62, -0.08, -0.78]], along: 0.42, mouth: [1.14, 0.30, 2.84], point: [[-0.62, -0.24, 0.75], [-0.05, -0.22, 0.97], [-0.97, 0.05, 0.10]], curl: 26, turn: 14, nod: 38, lickNod: 10, tilt: -20, roll: 3 },
    greet: { beat: 8.5, nod: -9, z: 0.18 },
};

// A WAY THAT IS NOT GROUND: a stalk, stem or twig she walks along: { r: its radius, line: points of its middle, up: where her back points at the start (all in the frame her file stands in, metres of the file) }. Her x runs round it (no
// farther than `grip` degrees to each side: thin stems are held from both sides), her z along it.
export function stalk({ r, line, up = [0, 1, 0], grip = 108, taper = 0 }) {
    const P = line.map((p) => new V3(...p)), curve = new THREE.CatmullRomCurve3(P, false, 'centripetal'), n = 160, pts = curve.getSpacedPoints(n), L = curve.getLength(), F = [];
    let u = new V3(...up);
    for (let i = 0; i <= n; i++) { const t = pts[Math.min(n, i + 1)].clone().sub(pts[Math.max(0, i - 1)]).normalize(); u = u.clone().addScaledVector(t, -u.dot(t)).normalize(); F.push({ p: pts[i], t, u }); }
    const G_ = grip * DEG;
    return { length: L, at(x, z) {
        const q = cl(z / L * n, 0, n - 1e-6), i = Math.floor(q), f = q - i, A = F[i], B = F[i + 1], over = z < 0 ? z : z > L ? z - L : 0;
        const p = A.p.clone().lerp(B.p, f), t = A.t.clone().lerp(B.t, f).normalize(), w = A.u.clone().lerp(B.u, f), k = r * (1 - taper * z / L); w.addScaledVector(t, -w.dot(t)).normalize(); p.addScaledVector(t, over);
        const l = new V3().crossVectors(w, t), a = G_ * Math.tanh(x / (k * G_)), e = w.clone().multiplyScalar(Math.cos(a)).addScaledVector(l, Math.sin(a)), side = new V3().crossVectors(e, t);
        return { p: p.addScaledVector(e, k), n: e, f: t, q: new Q().setFromRotationMatrix(new M4().makeBasis(side, e, t)) };
    } };
}

// A WAY THAT SOMEBODY ELSE KNOWS (insect_trail.js: a road of hundreds): walk: { along: { from: seconds, step: seconds a sample, n(), row(i) -> [x, z, heading, cycles] } }, in the frame her file stands in (metres of the file). The samples
// must reach a second beyond the moment that is drawn: a foot is set down where she will be. Everything else is as with the scheduler
function alongGait(W, root0) {
    const AHEAD = 0, api = { now: 0, until: 0, speed() {}, turn() {}, walkTo() { return 0; }, setHeading() { return 0; }, moving: () => true, pose: (t = api.now) => { const r = where(t); return { x: r[0], z: r[1], heading: r[2] }; } };
    const S = { n: 0, C: { length: 0 }, starts: [] }, up = new V3(0, 1, 0);
    const spot_ = (t) => { const n = W.n(), u = cl((t - W.from) / W.step, 0, n - 1), i = Math.min(n - 2, Math.floor(u)); return [i, u - i]; };
    const where = (t) => { const [i, f] = spot_(t), a = W.row(i), b = W.row(i + 1); return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f, a[3] + (b[3] - a[3]) * f]; };
    return {
        AHEAD, controls: api, setFrameNode() {},
        integrate() { const n = W.n(); if (n !== S.n) { S.n = n; S.C = { [n - 1]: W.row(n - 1)[3] }; } return S; },
        at: (S_, A, t) => where(t)[3],
        bodyM(S_, t) { const [x, z, th] = where(t), q = new Q().setFromAxisAngle(up, th).multiply(root0.q), p = new V3(root0.p.x + x, root0.p.y, root0.p.z + z); return { m: new M4().compose(p, q, ONE), th, p, q }; },
        timeOfCycle(S_, c) { let lo = 0, hi = W.n() - 1; if (c <= W.row(0)[3]) return W.from; if (c >= W.row(hi)[3]) return W.from + hi * W.step; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (W.row(m)[3] < c) lo = m; else hi = m; } const a = W.row(lo)[3], d = W.row(hi)[3] - a; return W.from + (lo + (d > 1e-12 ? (c - a) / d : 0)) * W.step; },
    };
}

export function insectMotion(bones, seed, group, sp, opts = {}) {
    const G = { walkSpeed: 1.2, ...sp.gait, ...(sp.gait?.life?.walk || {}), ...(opts.gait?.life?.walk || {}), ...(opts.gait || {}) };            // (life.walk: the numbers of this walk over those of the plain one)
    const N = { ...LIFE, ...(sp.gait?.life || {}), ...(opts.gait?.life || {}), ...(opts.life?.numbers || {}) }, mm = N.mm, duty = G.duty;
    const B = (n) => bones.get(n), root = B('root');
    if (!root) return null;
    const P = root.parent, ops = frameOps(group, P);
    const h = (i) => hash01(i, seed), J = (i) => 2 * hash01(i, seed) - 1;                          // the creature's own draws, 0..1 and -1..1
    const wave = (x, i) => { const k = Math.floor(x), f = x - k; return mix(J(i * 7919 + k), J(i * 7919 + k + 1), f * f * f * (f * (6 * f - 15) + 10)); };        // smooth chance: a new value each whole x
    // ------------------------------------------------------------------------------------------------ the rest: every joint in the root's frame
    const rest = new Map();
    for (const [n, b] of bones) rest.set(n, { q: b.quaternion.clone(), p: b.position.clone() });
    const root0 = { p: root.position.clone(), q: root.quaternion.clone() }, inv0 = new M4().compose(root0.p, root0.q, ONE).invert();
    const at0 = (b) => new M4().multiplyMatrices(ops.Pinv, b.matrixWorld).premultiply(inv0);
    const pq = (b) => { const m = at0(b), p = new V3(), q = new Q(); m.decompose(p, q, new V3()); return { p, q }; };
    const trunk0 = pq(B('body')), head0 = pq(B('head'));
    const legs = [];
    const recs = (sp.chains || []).filter((c) => c.kind === 'leg');
    recs.forEach((c, i) => {
        const js = c.joints.map(B), tip = group.getObjectByName(c.tip), pair = { fore: 'f', mid: 'm', hind: 'h' }[c.label.split('_')[0]];
        if (js.some((b) => !b) || !tip) return;
        const r = js.map(pq), E = pq(tip).p;
        const L = { i: legs.length, pair, side: c.side, sg: c.side === 'L' ? 1 : -1, label: c.label, name: c.name, js, r, E, off: N.phase[c.label] ?? 0, center: G.center?.[pair] ?? 0.5, range: N.coxa[pair] * DEG, frozen: new Map() };
        const [C, , F, K, A] = r.map((x) => x.p);
        L.C = C; L.F = F.clone(); L.Lf = F.distanceTo(K); L.Lt = K.distanceTo(A);
        L.u0 = A.clone().sub(F).normalize();
        const w = K.clone().sub(F); w.addScaledVector(L.u0, -w.dot(L.u0)); L.w0 = w.normalize();
        L.n0 = new V3().crossVectors(L.u0, L.w0);
        const d0 = A.distanceTo(F);
        L.a0 = Math.acos(cl((L.Lf ** 2 + d0 ** 2 - L.Lt ** 2) / (2 * L.Lf * d0), -1, 1));
        L.g0 = Math.asin(cl(L.Lf * Math.sin(L.a0) / L.Lt, -1, 1));
        L.az0 = Math.atan2(E.x - C.x, E.z - C.z); L.azA = Math.atan2(A.x - C.x, A.z - C.z);
        // the foot: four links from the ankle to the claw's tip, each with its own slope and heading
        const pts = [A, r[5].p, r[6].p, r[7].p, E];
        L.links = [0, 1, 2, 3].map((k) => { const v = pts[k + 1].clone().sub(pts[k]), l = v.length(); v.divideScalar(l); const az = Math.atan2(v.x, v.z), sl = -Math.asin(v.y);
            return { l, az, sl, side: new V3(Math.cos(az), 0, -Math.sin(az)), q: r[4 + k].q, soft: [1.0, 0.82, 0.48, 0.12][k] }; });
        L.N = new V3(E.x, 0, E.z);                                                                  // where the claw stands at rest
        const pl = N.place[pair];
        L.Nw = new V3(E.x + L.sg * pl[0] * mm, 0, E.z + pl[1] * mm);                                // and while she walks
        L.Ns = new V3(L.N.x + J(i * 31 + 5) * 0.16 * mm, 0, L.N.z + J(i * 31 + 6) * 0.22 * mm);      // (nobody stands square)
        L.reach = L.Lf + L.Lt; L.c0 = E.clone().sub(A).normalize();
        L.foot = Math.hypot(E.x - A.x, A.y - E.y, E.z - A.z); L.lies = Math.atan2(A.y - E.y, Math.hypot(E.x - A.x, E.z - A.z));                // (the foot's length, its slope at rest)
        L.most = N.stretch.map((q) => Math.sqrt(Math.max((q * L.reach) ** 2 - (F.y - A.y) ** 2, 0)) + 0.94 * Math.hypot(E.x - A.x, E.z - A.z));      // (hip to claw, along the ground)
        legs.push(L);
    });
    const feelers = ['L', 'R'].map((side, i) => {
        const js = [0, 1, 2].map((k) => B(`antenna_${k}_${side}`));
        if (js.some((b) => !b)) return null;
        const r = js.map(pq), c = (sp.chains || []).find((x) => x.kind === 'antenna_chain' && x.side === side);
        // the tip: along the last link as far as the chain's own shares say
        const seg = c ? c.shares ?? c.at ?? null : null;
        const base = r[0].p, el = r[1].p, k2 = r[2].p;
        const L1 = base.distanceTo(el), L2 = el.distanceTo(k2), a = N.feel.tip ?? 1.12;
        const L3 = a * mm;
        const tip = k2.clone().add(new V3(L3, 0, 0).applyQuaternion(r[2].q));
        const F = { i, side, sg: side === 'L' ? 1 : -1, js, r, base, el, k2, tip, L1, L2, L3, seg };
        F.qk = r[1].q.clone().invert().multiply(r[2].q);                                             // the last link's turn in the one before it
        F.pk = k2.clone().sub(el).applyQuaternion(r[1].q.clone().invert());                         // its place there
        return F;
    }).filter(Boolean);

    // ------------------------------------------------------------------------------------------------ the ground
    let landY = null, way = null;                            // landY(x, z): height in P's frame; way: a surface with its own frame
    const land = (f) => { landY = f ? toP(f) : null; plants.clear(); return api_; };
    // a scene's ground is given in the frame the creature's group stands in (x, z) => y
    function toP(f) {
        group.updateMatrixWorld(true);
        const M = new M4().copy(P.matrixWorld);
        if (group.parent) M.premultiply(new M4().copy(group.parent.matrixWorld).invert());
        const e = M.elements, k = e[5], y0 = e[13];                                                   // (she stands upright in it: only turned about the vertical, sized and moved)
        return (x, z) => (f(e[0] * x + e[8] * z + e[12], e[2] * x + e[10] * z + e[14]) - y0) / k;
    }
    const yAt = (x, z) => (landY ? landY(x, z) : 0);
    // the ground under a point: its place, its up; tilt: how much of the slope is believed (a claw does not lie down a wall)
    function spot(x, z, step = 0.12 * mm, most = 0.75) {
        if (way) return way.at(x, z);
        if (!landY) return { p: new V3(x, 0, z), n: new V3(0, 1, 0), f: null };
        const y = landY(x, z), gx = (landY(x + step, z) - landY(x - step, z)) / (2 * step), gz = (landY(x, z + step) - landY(x, z - step)) / (2 * step);
        const g = Math.hypot(gx, gz), k = g > most ? most / g : 1;
        return { p: new V3(x, y, z), n: new V3(-gx * k, 1, -gz * k).normalize(), f: null };
    }
    // the distance of two legs seen from above: a..b (hip to claw) and c..d
    function apart(ax, az, bx, bz, cx, cz, dx, dz) {
        const rx = bx - ax, rz = bz - az, sx = dx - cx, sz = dz - cz, den = rx * sz - rz * sx, qx = cx - ax, qz = cz - az;
        if (Math.abs(den) > 1e-12) { const t = (qx * sz - qz * sx) / den, u = (qx * rz - qz * rx) / den; if (t >= 0 && t <= 1 && u >= 0 && u <= 1) return 0; }
        const to = (px, pz, ex, ez, fx, fz) => { const vx = fx - ex, vz = fz - ez, k = cl(((px - ex) * vx + (pz - ez) * vz) / (vx * vx + vz * vz || 1e-12)); return Math.hypot(px - ex - k * vx, pz - ez - k * vz); };
        return Math.min(to(ax, az, cx, cz, dx, dz), to(bx, bz, cx, cz, dx, dz), to(cx, cz, ax, az, bx, bz), to(dx, dz, ax, az, bx, bz));
    }
    // a hold near a place: of a few places round it the one that is not the edge of a drop and not a wall, the nearest first
    function hold(x, z, ride, tx = 0, tz = 0, hips = null) {
        if (hips && !way) for (const q of hips) { const dx = x - q[0], dz = z - q[1], d = Math.hypot(dx, dz); if (d > q[2]) { x = q[0] + dx * q[2] / d; z = q[1] + dz * q[2] / d; } }
        if (way || !landY) return spot(x, z);
        const R = N.ground.hold * mm, e = 0.09 * mm;
        let best = null, least = Infinity;
        for (let i = 0; i < 49; i++) {
            const r = i === 0 ? 0 : i < 9 ? 0.45 * R : i < 17 ? R : i < 25 ? 1.9 * R : i < 37 ? 3.1 * R : 4.4 * R, a = i < 25 ? i * 0.7854 + (i > 8 && i < 17 ? 0.39 : 0) : i * 0.5236 + (i > 36 ? 0.26 : 0), px = x + r * Math.cos(a), pz = z + r * Math.sin(a);
            const y = landY(px, pz), s = [landY(px + e, pz), landY(px - e, pz), landY(px, pz + e), landY(px, pz - e)];
            const wall = Math.max(...s.map((v) => Math.abs(v - y))) / e, pit = Math.max(0, (s[0] + s[1] + s[2] + s[3]) / 4 - y) / e;
            let cost = 0.55 * r / R + 0.9 * wall + 1.2 * pit + 1.1 * Math.max(0, Math.abs(y - ride) / mm - 0.35) + 1.3 * Math.max(0, -((px - x) * tx + (pz - z) * tz)) / R;          // (rather nearer to the hip than farther from it)
            // nor farther than her leg reaches with a bent knee, the foot as steep as it must stand there: what lies behind the claw lifts the ankle
            if (hips?.leg) { const L = hips.leg, go = ((px - x) * Math.sin(hips.th) + (pz - z) * Math.cos(hips.th)) / R; cost += L.pair === 'f' ? 1.1 * Math.max(0, -go) : L.pair === 'h' ? 0.8 * Math.max(0, go) : 0.7 * Math.abs(go);            // (each foot in its own quarter: the fore foot not back toward the middle one)
                let sl = L.lies; for (const d of [0.65, 0.9, 1.2]) sl = Math.max(sl, Math.atan2(landY(px + tx * d * mm, pz + tz * d * mm) + 0.045 * mm - y, d * mm)); sl = Math.min(sl, L.lies + 52 * DEG); const c = L.foot * Math.cos(sl), ay = y + L.foot * Math.sin(sl); for (const q of hips) { const d = Math.hypot(px + tx * c - q[0], pz + tz * c - q[1], ay - q[3]); cost += (9 * Math.max(0, d - q[4]) + 7 * Math.max(0, N.fold * L.reach - d)) / mm; } }
            if (hips?.by) { const q = hips.by, d = apart(q.x, q.z, px, pz, q.hx, q.hz, q.cx, q.cz) / mm; cost += 7 * Math.max(0, N.apart - d); }              // (clear of the leg before it that still stands)
            // the foot behind the claw must have room: nothing higher than it lies between the claw and the leg
            if (tx || tz) for (const [d, hi] of [[0.35, 0.07], [0.7, 0.16], [1.1, 0.36], [1.6, 0.66]]) { const over = (landY(px + tx * d * mm, pz + tz * d * mm) - y) / mm - hi; if (over > 0) cost += 3.2 * over; }
            if (cost < least) { least = cost; best = [px, pz]; }
        }
        const o = spot(best[0], best[1]);
        if (hips?.leg) { let sl = 0; for (const d of [0.65, 0.9, 1.2]) sl = Math.max(sl, Math.atan2(landY(best[0] + tx * d * mm, best[1] + tz * d * mm) + 0.045 * mm - o.p.y, d * mm)); o.need = Math.min(sl - hips.leg.lies, 46 * DEG) / DEG; }              // (how much steeper than at rest the foot must stand here)
        // its last links lie on the next grain, the claw hooks down beside it: as much higher as that grain is
        let rise = 0; if (tx || tz) for (const d of [0.12, 0.24, 0.36, 0.48, 0.60]) for (const w of [-0.06, 0.06]) rise = Math.max(rise, landY(best[0] + (tx * d - tz * w) * mm, best[1] + (tz * d + tx * w) * mm) - o.p.y - (0.17 * d - 0.02) * mm);
        o.p.y += Math.min(rise, 0.24 * mm);
        return o;
    }
    // what lies under the trunk, smoothed: the highest thing within half a millimetre, then blurred; worked out cell by cell and kept
    const cells = new Map(), CELL = 0.30 * mm;
    function top(i, j) {
        const k = i * 100003 + j;
        let v = cells.get(k);
        if (v === undefined) {
            v = -Infinity;
            for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) v = Math.max(v, landY((i + 0.4 * a) * CELL, (j + 0.4 * b) * CELL));
            cells.set(k, v);
        }
        return v;
    }
    function cover(x, z) {
        if (way || !landY) return 0;
        const u = x / CELL, v = z / CELL, i0 = Math.round(u), j0 = Math.round(v);
        let s = 0, w = 0;
        for (let i = i0 - 3; i <= i0 + 3; i++) for (let j = j0 - 3; j <= j0 + 3; j++) { const d = ((i - u) ** 2 + (j - v) ** 2) / 6.5; if (d < 1) { const k = (1 - d) ** 3; s += k * top(i, j); w += k; } }
        return s / w;
    }
    // ------------------------------------------------------------------------------------------------ the steps
    const gait = opts.walk?.along ? alongGait(opts.walk.along, root0) : gaitScheduler(group, root0, legs, G, opts);
    gait.setFrameNode(P);
    const plants = new Map();
    let version = 0;
    // when foot L comes down for its stance k and when it leaves (cycles): the gait's order, a little early or late each time
    const down = (L, k) => k - L.off + N.uneven.time * J(L.i * 101 + k * 13 + 1), up = (L, k) => k + duty - L.off + N.uneven.time * J(L.i * 101 + k * 13 + 4);
    const pace = (S, t) => cl((gait.at(S, S.C, t + 0.04) - gait.at(S, S.C, t - 0.04)) / 0.08 / Math.max(G.fMin, 1e-6));
    const going = (S, t) => { const a = gait.bodyM(S, Math.max(0, t - 0.03)), b = gait.bodyM(S, t + 0.03); return cl((Math.hypot(b.p.x - a.p.x, b.p.z - a.p.z) / 0.06 + Math.abs(b.th - a.th) / 0.06 * 2.2 * mm) / (8 * mm)); };
    function plant(L, S, k) {
        const key = L.i * 1e6 + k, was = L.frozen.get(k) ?? plants.get(key);
        if (was && (was.fixed || (was.v === version && was.len === S.n) || was.v === version && was.full)) return was;
        if (N.even) {                                                                             // (a leg that was near the end of its swing when she started from rest does not make that step in four thousandths of a second: it stays where it stands)
            const c0 = up(L, k - 1), c1 = down(L, k); let go = null; for (const q of S.starts) if (q > c0 && q < c1) go = q;
            if (go != null && (go - c0) / (c1 - c0) > 0.45) { const o = { ...plant(L, S, k - 1), fixed: false, v: version, len: S.n, full: k - L.off < S.C[S.n - 1] - 1e-9 }; plants.set(key, o); return o; }
        }
        const c = k - L.off + duty * L.center, tm = gait.timeOfCycle(S, c), bm = gait.bodyM(S, tm), g = s3(1.6 * going(S, tm));
        const jx = J(L.i * 57 + k * 11 + 2) * N.uneven.place * mm * g, jz = J(L.i * 57 + k * 11 + 3) * N.uneven.place * 1.25 * mm * g;
        const x = mix(L.Ns.x, L.Nw.x, g) + jx, z = mix(L.Ns.z, L.Nw.z, g) + jz, a = Math.cos(bm.th), b = Math.sin(bm.th);
        // the leg before it on its side still stands when this foot comes down, and leaves soon after: where will it be then
        let by = null;
        const before = L.pair === 'f' ? null : legs.find((q) => q.side === L.side && q.pair === (L.pair === 'h' ? 'm' : 'f'));
        if (before && landY && !way) {
            const c0 = k - L.off + before.off, k2 = Math.floor(c0 + 1e-6);
            if (c0 - k2 < duty) { const p2 = plant(before, S, k2), m = gait.bodyM(S, gait.timeOfCycle(S, k2 + duty - before.off)), u = Math.cos(m.th), v = Math.sin(m.th), H = (F) => [m.p.x + u * F.x + v * F.z, m.p.z - v * F.x + u * F.z], [x1, z1] = H(L.F), [x2, z2] = H(before.F); if (Number.isFinite(x1 + z2)) by = { x: x1, z: z1, hx: x2, hz: z2, cx: p2.p.x, cz: p2.p.z }; }
        }
        const o = hold(bm.p.x + a * x + b * z, bm.p.z - b * x + a * z, landY && !way ? Math.max(cover(bm.p.x, bm.p.z) + (N.ground.margin - 0.95) * mm, yAt(bm.p.x + a * x + b * z, bm.p.z - b * x + a * z) - 0.5 * mm) : 0, ...(() => { const dx = L.F.x - x, dz = L.F.z - z, l = Math.hypot(dx, dz); return [(a * dx + b * dz) / l, (a * dz - b * dx) / l]; })(),
            Object.assign([k - L.off, k + duty - L.off].map((q, i) => { const m = gait.bodyM(S, gait.timeOfCycle(S, q)), u = Math.cos(m.th), v = Math.sin(m.th); return [m.p.x + u * L.F.x + v * L.F.z, m.p.z - v * L.F.x + u * L.F.z, L.most[i], L.F.y + (landY && !way ? cover(m.p.x, m.p.z) - 0.10 * mm : 0), N.stretch[i] * L.reach]; }).filter((q) => Number.isFinite(q[0] + q[1])), { leg: L, th: bm.th, by }));
        o.th = bm.th; o.v = version; o.len = S.n; o.full = c < S.C[S.n - 1] - 1e-9; o.g = g;
        plants.set(key, o);
        if (plants.size > 4000) plants.clear();
        return o;
    }
    // before a new command: every foot that stands now keeps its place
    function freeze(t) {
        const S = gait.integrate(t + gait.AHEAD);
        for (const L of legs) {
            const f = footAt(L, S, t);
            for (const k of L.frozen.keys()) if (k < f.k - 1) L.frozen.delete(k);
            if (f.stance && !L.frozen.has(f.k)) L.frozen.set(f.k, { ...f.p0, fixed: true });
        }
        version++; plants.clear();
    }
    const ctl = gait.controls;
    for (const k of ['speed', 'turn', 'walkTo', 'setHeading']) { const f = ctl[k]; ctl[k] = (...a) => { freeze(ctl.now); const r = f(...a); version++; return r; }; }
    const swingY = (s) => { const a = Math.sin(Math.PI * Math.pow(s, 0.86)); return a * a; };
    function footAt(L, S, t) {
        const c = gait.at(S, S.C, t);
        let k = Math.floor(c + L.off);
        while (c < down(L, k)) k--;
        while (c >= down(L, k + 1)) k++;
        const cu = up(L, k), p0 = plant(L, S, k);
        if (c < cu) return { stance: true, k, p0, s: 0, q: cl((c - down(L, k)) / (cu - down(L, k))), lift: 0 };
        const cd = down(L, k + 1), p1 = plant(L, S, k + 1);
        let s = (c - cu) / (cd - cu);
        // a swing that was under way when she last started from rest begins there
        let go = null;
        for (const c0 of S.starts) { if (c0 <= c + 1e-9) go = c0; else break; }
        if (go != null && go > cu && go < cd) { const sg = (go - cu) / (cd - cu); s = Math.max(0, (s - sg) / (1 - sg)); }
        return { stance: false, k, p0, p1, s, q: 0 };
    }
    // the way through the air from hold to hold: up first, over what lies between, down on the hold from above
    const e1 = new V3();
    function air(L, f, out) {
        const { p0, p1, s } = f, step = p0.p.distanceTo(p1.p) + Math.abs(p1.th - p0.th) * 2 * mm, big = Math.min(1, step / (0.30 * G.stride));
        const e = s5((s - 0.04) / 0.93);
        let over = 0;
        if (landY && !way) {
            // what stands up along the way, share by share of it, and the smooth line that passes over it
            if (p1.from !== p0) { p1.from = p0; p1.over = []; for (let i = 0; i <= 10; i++) { const q = i / 10; p1.over.push(i && i < 10 ? Math.max(0, yAt(mix(p0.p.x, p1.p.x, q), mix(p0.p.z, p1.p.z, q)) - mix(p0.p.y, p1.p.y, q) + N.clear * mm) : 0); } }
            let w = 0; for (let i = 1; i < 10; i++) { const d = (e - i / 10) / 0.17, k = Math.exp(-d * d); over = Math.max(over, p1.over[i] * k); w += k * p1.over[i]; }
        }
        const y = swingY(s), hi = N.lift[L.pair] * mm * (0.85 + 0.3 * h(L.i * 57 + f.k * 11 + 9)) * big * y;
        e1.copy(p0.n).lerp(p1.n, e).normalize();
        out.p.copy(p0.p).lerp(p1.p, e).addScaledVector(e1, Math.hypot(hi, over * Math.min(1, 6 * s, 6 * (1 - s))));
        out.n.copy(e1); out.th = mix(p0.th, p1.th, e); out.y = y * big;
        return out;
    }
    // ------------------------------------------------------------------------------------------------ the acts: what she does besides walking, on a line of time
    const acts = [];
    const api_ = {};
    const TR = { heave: 0, sway: 0, yaw: 0, roll: 0, pitch: 0, phase: 0, ...(G.trunk || {}) };
    const zero = () => ({ x: 0, y: 0, z: 0, yaw: 0, pitch: 0, roll: 0, nod: 0, turn: 0, tilt: 0, jawL: 0, jawR: 0, ab: [0, 0, 0], side: [0, 0, 0], free: null, palps: 0, hush: 0 });
    // the body's place and turn at a time, over the feet that stand
    function carriage(S, t, D, out, feet) {
        const calm = 1 - 0.85 * cl(D.hush);
        const bm = gait.bodyM(S, t), c = gait.at(S, S.C, t), om = s3(pace(S, t));
        const bx = bm.p.x, bz = bm.p.z, ca = Math.cos(bm.th), sa = Math.sin(bm.th);
        const a = T2 * (c + TR.phase);
        const px = om * TR.sway * Math.sin(a) + calm * N.uneven.side * mm * wave(0.9 * t, 11) * (0.35 + 0.65 * om), pz = om * 0.10 * mm * Math.sin(2 * a + 0.9) + calm * 0.06 * mm * wave(0.7 * t, 12), py = om * TR.heave * Math.cos(2 * a) + calm * 0.03 * mm * wave(0.8 * t, 13);
        let yaw = om * TR.yaw * Math.cos(a) + calm * N.uneven.yaw * wave(0.8 * t, 14) * (0.4 + 0.6 * om), pitch = om * TR.pitch * Math.sin(2 * a) + calm * 0.5 * wave(0.6 * t, 15), roll = om * TR.roll * Math.sin(a) + calm * 0.6 * wave(0.7 * t, 16);
        // the ground her feet stand on: mean height, slope along and across
        let H = om * N.ride * mm, sz = 0, sx = 0, zz = 0, xx = 0;
        if (landY && !way) {
            for (const f of feet) { const y = f.stance ? f.p0.p.y : mix(f.p0.p.y, f.p1.p.y, s5(f.s)); f.gy = y; H += y / legs.length; }
            const H0 = feet.reduce((q, f) => q + f.gy, 0) / legs.length;
            for (const [i, L] of legs.entries()) { const f = feet[i], dy = f.gy - H0; sz += dy * L.Nw.z; zz += L.Nw.z ** 2; sx += dy * L.Nw.x; xx += L.Nw.x ** 2; }
            pitch += Math.atan(sz / zz) / DEG * N.ground.tilt; roll += Math.atan(sx / xx) / DEG * N.ground.tilt;            // (nose up, her left up)
            // nothing under her touches chest or belly
            const need = (z0, y0) => cover(bx + sa * z0 * mm, bz + ca * z0 * mm) + N.ground.margin * mm - (H + y0 * mm);
            const up_ = Math.max(need(0.2, 0.92), need(-0.7, 0.95), 0);
            H += up_;
            const lean = Math.sin((pitch + D.pitch) * DEG) * mm;                                     // (nose up: the head comes away from the ground, the abdomen nearer to it)
            out.headNeed = Math.max(need(2.75, 0.30), need(3.6, 0.30)) - 2.9 * lean; out.tailNeed = Math.max(need(-3.3, 0.30), need(-4.3, 0.30)) + 3.5 * lean;
        } else if (way) {                                                                            // on a stem she lies nearer to it: head and abdomen give way to its surface before and behind her, wherever it bends
            const s0 = way.at(bx, bz), q = s0.q.clone().invert(), on = (z0) => way.at(bx + sa * z0 * mm, bz + ca * z0 * mm).p.sub(s0.p).applyQuaternion(q).y;
            out.headNeed = Math.max(on(2.75), on(3.6)) + N.stem.head * mm; out.tailNeed = Math.max(on(-3.3), on(-4.3)) + N.stem.tail * mm;
        } else { out.headNeed = -1; out.tailNeed = -1; }
        out.om = om; out.c = c; out.th = bm.th;
        const base = out.base || (out.base = new M4());
        if (way) { const s = way.at(bx, bz); base.compose(s.p.addScaledVector(s.n, -N.press * mm), s.q, ONE); } else base.makeTranslation(bx, H, bz);
        // about the middle of the chest: heading, then what she does with her trunk
        const m = out.m || (out.m = new M4()), k = new M4();
        m.copy(base).multiply(k.makeRotationY(bm.th));
        m.multiply(k.makeTranslation(px + D.x * mm, py + D.y * mm + trunk0.p.y, pz + D.z * mm + trunk0.p.z));
        m.multiply(k.makeRotationY((yaw + D.yaw) * DEG)).multiply(k.makeRotationX(-(pitch + D.pitch) * DEG)).multiply(k.makeRotationZ((roll + D.roll) * DEG));
        m.multiply(k.makeTranslation(-trunk0.p.x, -trunk0.p.y, -trunk0.p.z));
        out.inv = (out.inv || new M4()).copy(m).invert();
        out.q = (out.q || new Q()).setFromRotationMatrix(m);
        out.qi = (out.qi || new Q()).copy(out.q).invert();
        return out;
    }
    // ------------------------------------------------------------------------------------------------ one leg: claw on its hold, the foot over it, knee and hip to the ankle
    const t1 = new V3(), t2 = new V3(), t3 = new V3(), t4 = new V3(), qa = new Q(), qb = new Q(), qc = new Q(), qn = new Q(), qy = new Q();
    const newQ = [0, 1, 2, 3, 4, 5, 6, 7].map(() => new Q()), LK = [0, 1, 2, 3].map(() => new V3()), t5 = new V3();
    const got = { p: new V3(), n: new V3(), th: 0, y: 0 };
    function foot(L, f, body) {
        // -> the claw's place and up in the body's frame, and the foot's slope against its rest
        const o = got;
        if (f.stance) { o.p.copy(f.p0.p); o.n.copy(f.p0.n); o.th = f.p0.th; o.y = 0; } else air(L, f, o);
        L.tipP = (L.tipP || new V3()).copy(o.p);
        if (way) { o.q = (o.q || new Q()).copy(f.stance ? f.p0.q : qa.copy(f.p0.q).slerp(f.p1.q, s5((f.s - 0.04) / 0.93))).premultiply(body.qi); }
        o.p.applyMatrix4(body.inv); o.n.applyQuaternion(body.qi);
        return o;
    }
    // how far a coxa turns for an ankle at A (not far inward: there is her head), and where the hip is then
    const yawTo = (L, A) => L.sg * cl(L.sg * wrap(Math.atan2(A.x - L.C.x, A.z - L.C.z) - L.azA), -14 * DEG, L.range), hipTo = (L, A, out) => out.copy(L.F).sub(L.C).applyAxisAngle(Y, yawTo(L, A)).add(L.C);
    function legPose(L, f, body, free) {
        const o = foot(L, f, body), E = t1.copy(o.p), FT = N.foot;
        E.addScaledVector(o.n, L.E.y - (landY && !way ? N.ground.clasp * mm * (f.stance ? 1 : 1 - Math.sin(Math.PI * f.s)) : 0));                                                              // (the claw's own point lies a hair under the ground line, as at rest)
        if (!f.stance) { const k = N.tuck[L.pair] * mm * Math.sin(Math.PI * Math.pow(f.s, 0.80)) ** 2 * Math.min(1, 1.5 * o.y + 0.0), dx = L.F.x - E.x, dz = L.F.z - E.z, l = Math.hypot(dx, dz); E.x += dx / l * k; E.z += dz / l * k; }      // (a leg in the air is drawn in)
        // the hip's share: the coxa turns the leg's plane to the foot (the less the nearer the foot is under it: there a direction means nothing and would flip)
        const az = wrap(Math.atan2(E.x - L.C.x, E.z - L.C.z) - L.az0), under = s3((Math.hypot(E.x - L.C.x, E.z - L.C.z) / mm - 0.35) / 1.25), yaw = mix(cl(az, -L.range, L.range) * under, free?.w > 0 ? yawTo(L, free.A) : 0, free?.w || 0);
        qy.setFromAxisAngle(Y, yaw);
        const F = t2.copy(L.F).sub(L.C).applyQuaternion(qy).add(L.C);
        // the foot's slope: nearer than at rest it stands steeper, farther flatter; it peels off its tip at the end of the stance, hangs in the air, reaches flat for the ground
        const near = (Math.hypot(L.E.x - L.F.x, L.E.z - L.F.z) - Math.hypot(E.x - F.x, E.z - F.z)) / mm;
        const peel = FT.peel[L.pair] ?? 20, flat = FT.flat[L.pair] ?? FT.flat, reach = FT.reach[L.pair] ?? FT.reach;
        let slope = cl(FT.near * near, flat, 38), hang = 0;
        if (f.stance) slope = Math.max(slope, f.p0.need ?? -99) + (peel * s3((f.q - 0.80) / 0.20) + reach * (1 - s3(f.q / 0.20))) * f.p0.g;
        else { const s = f.s, k = Math.min(1, o.y * 1.6); slope = mix(Math.max(slope, f.p0.need ?? -99) + peel * f.p0.g, Math.max(slope, f.p1.need ?? -99) + reach * f.p1.g, s5((s - 0.10) / 0.80));          // (it arrives as steep as it will stand there)
            hang = FT.droop[L.pair] * Math.sin(Math.PI * Math.pow(s, 0.80)) ** 2 * k; slope += 0.62 * hang; }
        // the claw keeps the heading it was set down with, the ankle follows the leg
        const heading = way ? 0 : wrap(o.th - body.th);
        if (way) qn.copy(o.q); else qn.setFromUnitVectors(Y, o.n);
        const lay = (sl) => {
            const A = t3.copy(E);
            for (let k = 3; k >= 0; k--) {
                const l = L.links[k], g = [1.0, 0.72, 0.35, 0.0][k], a = mix(heading, az, g), d = sl * l.soft + (k === 3 ? 0.55 : k === 2 ? 0.45 : k === 1 ? 0.2 : 0) * hang;
                qa.setFromAxisAngle(l.side, d * DEG);
                newQ[4 + k].copy(qn).multiply(qb.setFromAxisAngle(Y, a)).multiply(qa);
                const c = Math.cos(l.sl + d * DEG), v = t4.set(Math.sin(l.az) * c, -Math.sin(l.sl + d * DEG), Math.cos(l.az) * c).applyQuaternion(qb).applyQuaternion(qn);
                A.addScaledVector(v, -l.l); LK[k].copy(A);
                newQ[4 + k].multiply(l.q);
            }
            return A;
        };
        let A = lay(slope), d = A.distanceTo(F);
        if (landY && !way) for (let i = 0; i < 3; i++) {
            let need = 0;
            for (let k = 0; k < 4; k++) for (const [u, w] of k ? [[LK[k], 1], [LK[k - 1], 0.5]] : [[LK[0], 1]]) {
                t5.copy(LK[k]).lerp(u, 1 - w || 0); if (w === 0.5) t5.copy(LK[k]).lerp(LK[k - 1], 0.5);
                const far_ = Math.hypot(t5.x - E.x, t5.z - E.z), px = t5.x; t5.applyMatrix4(body.m);
                const low = yAt(t5.x, t5.z) + 0.045 * mm - t5.y; if (low > 0) { if (far_ > 0.62 * mm) need = Math.max(need, Math.atan2(low, far_) / DEG); }
            }
            if (need < 0.5) break;
            slope = Math.min(slope + Math.min(1.25 * need, 40), Math.max(slope, 52)); A = lay(slope); d = A.distanceTo(F);
        }
        const far = 0.985 * L.reach, roof = L.F.y + (L.pair === 'h' ? 1.05 : 0.75) * mm;
        // an ankle carried higher than the knee likes (over a stone): the foot lies flatter instead
        if (!f.stance && A.y > roof) { let lo = -30, hi = slope; for (let i = 0; i < 9; i++) { const m = 0.5 * (lo + hi); if (lay(m).y > roof) hi = m; else lo = m; } const k = s3((A.y - roof) / (0.35 * mm)); slope = mix(slope, lo, k); hang *= 1 - 0.7 * k; A = lay(slope); d = A.distanceTo(F); }
        // too far for thigh and shin: the foot turns its ankle toward the hip, as far as it goes
        if (N.even) {                                                                             // (`even` in her record: the same without steps. The nearer the leg is to its full length, the more the foot turns its ankle toward the hip:
            const w = s3((d / L.reach - 0.86) / 0.16);                                            //  the slope that brings it nearest is searched for, so nothing springs while she sets down. The ant's own way stays below)
            if (w > 0) { const D = (s) => lay(s).distanceTo(F); let a = slope - 16, b = slope + 46; for (let i = 0; i < 18; i++) { const u = b - 0.618034 * (b - a), v = a + 0.618034 * (b - a); if (D(u) < D(v)) b = v; else a = u; } slope = mix(slope, 0.5 * (a + b), w); A = lay(slope); d = A.distanceTo(F); }
        } else if (d > far) { let lo = slope, hi = slope, dl = d; for (const s of [-14, 14, 28, 42]) { const q = lay(slope + s).distanceTo(F); if (q < dl) { dl = q; hi = slope + s; } }
            if (hi !== slope) { for (let i = 0; i < 12; i++) { const m = 0.5 * (lo + hi); if (lay(m).distanceTo(F) > far) lo = m; else hi = m; } A = lay(hi); d = A.distanceTo(F); slope = hi; } else { A = lay(slope); d = A.distanceTo(F); } }
        // in the air it never folds shut: the foot keeps off the hip (softly, and not where it must meet its hold)
        if (!f.stance) { const least = N.fold * L.reach, x = d - least, off = (0.5 * (x + Math.hypot(x, 0.30 * mm)) - x) * s5(f.s / 0.18) * (1 - s5((f.s - 0.78) / 0.22)); if (off > 1e-4 * mm) { A.addScaledVector(t5.copy(A).sub(F).normalize(), off); d = A.distanceTo(F); } }
        if (free?.w > 0) {                                                                          // a leg that does something else: the ankle goes where the act wants it, the foot points where it wants
            const w = free.w, d0 = qa.setFromUnitVectors(L.c0, free.dir);
            for (let k = 0; k < 4; k++) { qb.setFromAxisAngle(e1.crossVectors(Y, free.dir).normalize(), (free.curl || 0) * [0, 0.35, 0.7, 1][k] * DEG); newQ[4 + k].slerp(qc.copy(qb).multiply(d0).multiply(L.links[k].q), w); }
            A.lerp(free.A, w); d = A.distanceTo(F);
        }
        L.err = Math.max(0, d - 0.9985 * L.reach); L.slope = slope; L.far = d / L.reach;
        const k0 = 0.93 * L.reach, k1 = 0.982 * L.reach, dd = N.even ? Math.max(Math.abs(L.Lf - L.Lt) * 1.02, d < k0 ? d : k0 + (k1 - k0) * Math.tanh((d - k0) / (k1 - k0))) : cl(d, Math.abs(L.Lf - L.Lt) * 1.02, 0.9985 * L.reach);      // (even: a knee comes to its last degrees softly: out of the straight a knee springs)
        const u = t4.copy(A).sub(F).normalize();
        const al = Math.acos(cl((L.Lf ** 2 + dd ** 2 - L.Lt ** 2) / (2 * L.Lf * dd), -1, 1)), si = cl(L.Lf * Math.sin(al) / L.Lt, -1, 1), ga = (dd < Math.sqrt(Math.max(L.Lf ** 2 - L.Lt ** 2, 0)) ? Math.PI - Math.asin(si) : Math.asin(si));
        // the leg's plane: as at rest, turned with the coxa, then by the least turn to where the ankle is
        const uy = e1.copy(L.u0).applyQuaternion(qy);
        qa.setFromUnitVectors(uy, u);
        const n = t1.copy(L.n0).applyQuaternion(qy).applyQuaternion(qa);
        qc.copy(qa).multiply(qy);
        newQ[0].copy(qy).multiply(L.r[0].q); newQ[1].copy(qy).multiply(L.r[1].q);
        newQ[2].setFromAxisAngle(n, al - L.a0).multiply(qc).multiply(L.r[2].q);
        newQ[3].setFromAxisAngle(n, L.g0 - ga).multiply(qc).multiply(L.r[3].q);
        L.knee = 180 - (al + ga) / DEG;
        let par = trunk0.q;
        for (let k = 0; k < 8; k++) { L.js[k].quaternion.copy(par).invert().multiply(newQ[k]); par = newQ[k]; }
        L.stance = f.stance; L.ph = f.stance ? f.q * duty : duty + f.s * (1 - duty);
    }
    // ------------------------------------------------------------------------------------------------ the feelers: touch after touch
    const beats = { n: 0, b: new Float64Array(0), v: -1 };
    function beatAt(S, t) {                                                                         // how many touches a feeler has had by then (they come faster while she walks)
        const DT = 1 / 60, n = Math.ceil(t / DT) + 2;
        if (beats.v !== version) { beats.n = 0; beats.v = version; }
        if (beats.n < n) {
            if (beats.b.length < n) { const a = new Float64Array(Math.max(2 * n, 600)); a.set(beats.b.subarray(0, beats.n)); beats.b = a; }
            for (let i = beats.n; i < n; i++) { const q = i * DT; beats.b[i] = i ? beats.b[i - 1] + DT * rate(S, q) : 0; }
            beats.n = n;
        }
        const x = t / DT, i = Math.floor(x);
        return mix(beats.b[i], beats.b[i + 1], x - i);
    }
    const rate = (S, t) => { let r = mix(N.feel.slow, N.feel.beat, pace(S, Math.max(0, t))); for (const a of acts) if (a.beat && t >= a.t && t < a.t1) r = a.beat; return r * (1 + 0.25 * wave(1.3 * t, 21)); };
    const timeOfBeat = (b, t) => { const DT = 1 / 60; let i = Math.floor(t / DT); while (i > 0 && beats.b[i] > b) i--; while (i < beats.n - 2 && beats.b[i + 1] < b) i++; const d = beats.b[i + 1] - beats.b[i]; return DT * (i + cl(d > 1e-12 ? (b - beats.b[i]) / d : 0)); };
    const beatOf = (F, k) => k + 0.30 * J(F.i * 503 + k * 17) + F.i * 0.47;
    // where touch k of a feeler lies: in P's frame if it is on something that does not move with her, else in the body's own
    function touchAt(F, S, k, t) {
        const tk = timeOfBeat(beatOf(F, k), t), r = (i) => h(F.i * 907 + k * 23 + i);
        for (let i = acts.length - 1; i >= 0; i--) { const a = acts[i]; if (a.touch && tk >= a.t && tk < a.t1) { const q = a.touch(F, k, tk, r); if (q) return q; } }          // (what she began last goes first: a greeting before the load in her jaws)
        const f = N.feel, w = pace(S, tk), lead = 1 - 2 * ((k + F.i) & 1), sw = cl(0.5 + 0.36 * lead + 0.28 * (r(2) - 0.5));                                     // out, in, out, in: never the same width
        const out_ = F.sg * DEG * mix(mix(f.out[0][0], f.out[0][1], sw), mix(f.out[1][0], f.out[1][1], sw), w), R = mix(f.far[0], f.far[1], r(4)) * mm;
        const D = zero(); for (const a of acts) if (tk >= a.t && tk <= a.t1 && a.pose) a.pose(D, tk);          // (they go where she looks)
        if (r(1) < f.air + 0.20 * (1 - w)) { const g = out_ + D.turn * DEG; return { own: true, p: new V3(F.base.x + R * Math.sin(g), mix(1.0, 2.7, r(3)) * mm, F.base.z + R * Math.cos(g)) }; }      // now and then into the air
        const bm = gait.bodyM(S, tk + 0.62 * f.touch / rate(S, tk)), a = Math.cos(bm.th), b = Math.sin(bm.th), g = bm.th + out_ + D.turn * DEG;
        const s = spot(bm.p.x + a * F.base.x + b * F.base.z + R * Math.sin(g), bm.p.z - b * F.base.x + a * F.base.z + R * Math.cos(g));
        if (landY && !way) for (let i = 0; i < 8; i++) s.p.y = Math.max(s.p.y, landY(s.p.x + 0.24 * mm * Math.cos(i * 0.785), s.p.z + 0.24 * mm * Math.sin(i * 0.785)));       // (it brushes the tops of the grains)
        return { own: false, p: s.p.addScaledVector(s.n, 0.07 * mm), n: s.n };
    }
    const tipA = new V3(), tipB = new V3();
    function feelerTip(F, S, t, body, out) {
        beatAt(S, t + 1.2);
        const b = beatAt(S, t);
        let k = Math.floor(b - F.i * 0.47);
        while (b < beatOf(F, k)) k--;
        while (b >= beatOf(F, k + 1)) k++;
        const b0 = beatOf(F, k), b1 = beatOf(F, k + 1), s = (b - b0) / (b1 - b0), hold_ = N.feel.touch;
        const A = touchAt(F, S, k, t), C = touchAt(F, S, k + 1, t);
        tipA.copy(A.p); if (!A.own) tipA.applyMatrix4(body.inv);
        tipB.copy(C.p); if (!C.own) tipB.applyMatrix4(body.inv);
        const e = s3((s - 0.55 * hold_) / (1 - hold_));
        const d = tipA.distanceTo(tipB);
        out.copy(tipA).lerp(tipB, e);
        out.y += (A.own && C.own ? 0.25 : 1) * (Math.min(N.feel.arc * mm, 0.10 * mm + 0.30 * d) + 0.06 * d) * Math.sin(Math.PI * e) ** 2 * (e > 0 && e < 1 ? 1 : 0);
        F.on = s < 0.55 * hold_ ? A : null;
        return out;
    }
    const bas = new M4(), bas0 = new M4(), qp = new Q();
    function feelerPose(F, G_, headM, headQ, bend, own = null) {
        // two bones to the point: the shaft and the chain, elbow up and out; never folded back into her own face
        const b = t1.copy(F.base).sub(head0.p).applyQuaternion(headQ).add(headM);
        {                                                                                            // (looked at from her own head: the tip stays ahead of its root and never nearer than half the feeler's length)
            const v = t2.copy(G_).sub(b).applyQuaternion(qp.copy(headQ).invert()), k = 0.45 * mm, m = 1.05 * mm;
            v.z = m + 0.5 * ((v.z - m) + Math.hypot(v.z - m, k)); const x = v.x * F.sg, w = -0.9 * mm; v.x = F.sg * (w + 0.5 * ((x - w) + Math.hypot(x - w, k)));
            const l = v.length(), least = 1.9 * mm; if (l < least) v.multiplyScalar(mix(1, least / l, 0.8)); G_ = tipA.copy(v).applyQuaternion(headQ).add(b);
        }
        if (own?.w > 0) G_.lerp(own.tip, own.w);
        // the chain with its own bend at the middle
        qa.setFromAxisAngle(Z, bend * DEG);
        const k = qb.copy(F.qk).multiply(qa), tipE = t2.set(F.L3, 0, 0).applyQuaternion(k).add(F.pk);
        const L2 = tipE.length();
        const u = t3.copy(G_).sub(b), d0 = u.length(), d = cl(d0, Math.abs(F.L1 - L2) * 1.05 + 0.1 * mm, (F.L1 + L2) * 0.995);
        u.divideScalar(d0);
        const pole = t4.set(F.sg * 0.66, 0.74, 0.16).applyQuaternion(qp.identity().slerp(headQ, 0.85));
        pole.addScaledVector(u, -pole.dot(u)).normalize();
        const al = Math.acos(cl((F.L1 ** 2 + d * d - L2 * L2) / (2 * F.L1 * d), -1, 1));
        const dir1 = new V3().copy(u).multiplyScalar(Math.cos(al)).addScaledVector(pole, Math.sin(al));
        const el = new V3().copy(b).addScaledVector(dir1, F.L1), tp = new V3().copy(b).addScaledVector(u, d), dir2 = tp.sub(el).normalize();
        const n = new V3().crossVectors(u, pole);
        if (own?.w > 0) { dir1.lerp(own.sh, own.w).normalize(); dir2.lerp(own.ch, own.w).normalize(); }                    // (an act that gives shaft and chain themselves)
        // the shaft: its own x along dir1, the hinge square to the plane
        const s0 = F.r[0].q, x0 = new V3(1, 0, 0).applyQuaternion(s0), nn0 = F.nn || (F.nn = (() => { const c = F.tip.clone().sub(F.base).normalize(), w = F.el.clone().sub(F.base); w.addScaledVector(c, -w.dot(c)).normalize(); return new V3().crossVectors(c, w); })());
        const frame = (x, z, m) => { const y = new V3().crossVectors(z, x).normalize(); return m.makeBasis(x, y, z); };
        const zz = n.clone().addScaledVector(dir1, -n.dot(dir1)).normalize(), z0 = nn0.clone().addScaledVector(x0, -nn0.dot(x0)).normalize();
        const q0 = new Q().setFromRotationMatrix(frame(x0, z0, bas0)).invert(), q1 = new Q().setFromRotationMatrix(frame(dir1, zz, bas));
        const sh = q1.multiply(q0).multiply(s0).normalize();
        // the chain: the line elbow - tip of its own frame along dir2, the same hinge
        const cq0 = F.r[1].q, c0 = tipE.clone().normalize().applyQuaternion(cq0);
        const z2 = n.clone().addScaledVector(dir2, -n.dot(dir2)).normalize(), z20 = nn0.clone().addScaledVector(c0, -nn0.dot(c0)).normalize();
        const p0 = new Q().setFromRotationMatrix(frame(c0, z20, bas0)).invert(), p1 = new Q().setFromRotationMatrix(frame(dir2, z2, bas));
        const ch = p1.multiply(p0).multiply(cq0).normalize();
        F.js[0].quaternion.copy(headQabs).invert().multiply(sh);
        F.js[1].quaternion.copy(sh).invert().multiply(ch);
        F.js[2].quaternion.copy(k);
        F.miss = Math.max(0, d0 - d);
    }
    const headQabs = new Q(), dQ = new Q();
    const jaws = ['L', 'R'].map((s) => B(`mandible_${s}`)), abd = [0, 1, 2].map((i) => B(`abdomen_${i}`)), headB = B('head'), stingB = B('sting') || null, headR = rest.get('head').q;
    const palps = []; for (const s of ['L', 'R']) for (const n of ['palp_max_0', 'palp_lab_0']) if (B(`${n}_${s}`)) palps.push(B(`${n}_${s}`));
    // trunk and head at a time, a pure function of it: the body's matrix in P's frame, the head's turn against the trunk
    function trunkAt(t, out = {}) {
        const S = gait.integrate(t + gait.AHEAD), D = zero();
        out.S = S; out.D = D; out.feet = legs.map((L) => footAt(L, S, t));
        for (const a of acts) if (t >= a.t && t <= a.t1 && a.pose) a.pose(D, t);
        carriage(S, t, D, out, out.feet);
        // the head: nods against the heave, looks where she turns, a little ahead of the chest
        const a = T2 * (out.c + TR.phase), om = out.om, calm = 1 - 0.85 * cl(D.hush), tn = gait.bodyM(S, t + 0.14).th - gait.bodyM(S, t - 0.02).th;
        const nod = N.head.nod + D.nod + om * TR.pitch * 0.7 * Math.sin(2 * a) + om * 1.4 * Math.sin(2 * a + 2.0) + calm * N.head.idle * (1 - 0.6 * om) * wave(0.55 * t, 31) - cl((out.headNeed / mm) / 2.6 / DEG, 0, 30) * (1 - cl(D.hush));
        const turn = D.turn - om * TR.yaw * 0.8 * Math.cos(a) + om * N.head.sway * Math.sin(a + 1.1) + calm * 1.4 * N.head.idle * (1 - 0.6 * om) * wave(0.42 * t, 32) + cl(tn / DEG * N.head.lead[0], -N.head.lead[1], N.head.lead[1]);
        const tilt = D.tilt + calm * 1.2 * wave(0.6 * t, 33);
        out.headL = (out.headL || new Q()).copy(headR).multiply(qa.setFromAxisAngle(Y, -turn * DEG)).multiply(qb.setFromAxisAngle(Z, nod * DEG)).multiply(qc.setFromAxisAngle(X, tilt * DEG));
        return out;
    }
    // the head's matrix in P's frame
    const headI = head0.q.clone().invert();
    const headM = (T, m = new M4()) => m.copy(T.m).multiply(new M4().compose(head0.p, qa.copy(trunk0.q).multiply(T.headL), ONE));
    const body = {}, tip = new V3();
    function motion(t) {
        ctl.now = t;
        for (const [n, b] of bones) { const r = rest.get(n); b.quaternion.copy(r.q); b.position.copy(r.p); }
        group.updateMatrixWorld(true);
        ops.refresh();
        trunkAt(t, body);
        for (const f of acts) if (f.late && t >= f.t && t <= f.t1) f.late(body, t);
        const { S, D, om, feet } = body, a = T2 * (body.c + TR.phase);
        root.position.setFromMatrixPosition(body.m); root.quaternion.copy(body.q);
        legs.forEach((L, i) => legPose(L, feet[i], body, D.free?.[L.label]));
        headB.quaternion.copy(body.headL);
        headQabs.copy(trunk0.q).multiply(body.headL);                                                // (in the root's frame)
        dQ.copy(headQabs).multiply(qa.copy(head0.q).invert());
        for (const F of feelers) {
            const own = D.feel?.[F.side];
            feelerTip(F, S, t, body, tip);
            F.at = (F.at || new V3()).copy(tip); if (own?.w > 0) F.at.lerp(own.tip, own.w);
            feelerPose(F, tip, head0.p, dQ, (6 + 7 * wave(1.7 * t, 41 + F.i) + (F.on && !F.on.own ? 6 : 0)) * (1 - (own?.w || 0)), own);
        }
        jaws.forEach((b, i) => b?.quaternion.multiply(qa.setFromAxisAngle(Z, (2.2 + 2.2 * wave(0.5 * t, 51) * (1 - cl(D.hush)) + (i ? D.jawR : D.jawL)) * DEG)));
        palps.forEach((b, i) => b.quaternion.multiply(qa.setFromAxisAngle(Z, (7 * wave(3.1 * t, 61 + i) + D.palps * 16 * Math.sin(T2 * 5.5 * t + i * 1.7)) * DEG)));
        // the abdomen swings after her steps, breathes, keeps clear of the ground
        const lag = gait.bodyM(S, t - 0.10).th - gait.bodyM(S, t + 0.02).th, br = 0.7 * Math.sin(T2 * 0.9 * t), keep = cl((body.tailNeed / mm) / 2.2 / DEG, 0, 26);
        abd.forEach((b, i) => { if (!b) return;
            const z = D.ab[i] + N.tail[i] * (1 - s3(D.ab[2] / 30)) + [0.2, 0.3, 0.5][i] * (br - keep) + om * [0.3, 0.6, 1.4][i] * Math.sin(2 * a - 0.8 - 0.5 * i) + [0.4, 0.5, 0.9][i] * wave(0.5 * t, 71 + i), y = D.side[i] + om * [1.0, 0.9, 1.6][i] * Math.sin(a - 0.7 - 0.5 * i) + cl(lag / DEG * [0.18, 0.18, 0.3][i], -10, 10);
            b.quaternion.multiply(qa.setFromAxisAngle(Y, y * DEG)).multiply(qb.setFromAxisAngle(Z, z * DEG)); });
        if (stingB) { stingB.position.copy(rest.get('sting').p).addScaledVector(t5.set(1, 0, 0).applyQuaternion(rest.get('sting').q), (D.sting || 0) * N.sting.out * mm); }
        group.updateMatrixWorld(true);
        for (const f of acts) if (f.after) f.after(t, body);
    }
    // ------------------------------------------------------------------------------------------------ what she can do. Every call: at a time (default now), gives back the time it is over
    const add = (a) => { acts.push(a); acts.sort((p, q) => p.t - q.t); version++; return a.t1; };
    const when = (o) => o.at ?? ctl.now;
    let load = null;                                          // what she holds: { thing, from, to }
    // small taps round one spot, three or so, then on to another
    const spotOf = (list, F, k, x) => { const a = list[Math.floor(h(F.i * 911 + Math.floor((k + F.i) / 3) * 29) * list.length)]; return [...list].sort((p, q) => p.p.distanceToSquared(a.p) - q.p.distanceToSquared(a.p))[Math.floor(x * Math.min(3, list.length))]; };
    const inP = (o) => { group.updateMatrixWorld(true); o.updateWorldMatrix(true, false); return new M4().copy(P.matrixWorld).invert().multiply(o.matrixWorld); };
    const DO = {
        // the head: degrees to her left, down, tilted to her left
        look(turn = 0, nod = 0, o = {}) { const t = when(o), { tilt = 0, in: i = 0.22, for: f = 0.5, out = 0.32 } = o; return add({ t, t1: t + i + f + out, pose(D, s) { const k = env(s, t, i, f, out); D.turn += k * turn; D.nod += k * nod; D.tilt += k * tilt; } }); },
        // the trunk over its feet: { x, y, z } mm (her left, up, ahead), { pitch, roll, yaw } degrees (nose up, her left up, to her left)
        lean(v = {}, o = {}) { const t = when(o), { in: i = 0.3, for: f = 0.6, out = 0.35 } = o; return add({ t, t1: t + i + f + out, pose(D, s) { const k = env(s, t, i, f, out); for (const q of ['x', 'y', 'z']) D[q] += k * (v[q] || 0); for (const q of ['pitch', 'roll', 'yaw']) D[q] += k * (v[q] || 0); } }); },
        jaws(open = 25, o = {}) { const t = when(o), { in: i = 0.12, for: f = 0.3, out = 0.12 } = o; return add({ t, t1: t + i + f + out, pose(D, s) { const k = env(s, t, i, f, out) * open; D.jawL += k; D.jawR += k; } }); },
        // she feels a thing with both feelers, bends to it, bites, lifts it. The thing: any object whose own z runs from the end she takes to the far end; o.hold: which grip of her record (holds). Stand her so that it lies before her
        take(thing, o = {}) {
            const t = when(o), rec = N.holds?.[o.hold || 'grain'], { feel = 0.75, bend = 0.34, lift = 0.46, high = N.carry.nod } = o;
            const S = new M4().compose(new V3(...rec.p), new Q(...rec.q), ONE.clone().multiplyScalar(rec.scale)), lies = inP(thing), T = trunkAt(t + feel + bend);                  // (where she stands when she bites)
            const T0 = { m: new M4().copy(T.base).multiply(new M4().makeRotationY(T.th)) }, R = new M4().copy(T0.m).invert().multiply(lies), p = new V3(), q = new Q(), z = new V3();
            R.decompose(p, q, new V3());
            const dir = z.set(0, 0, 1).applyQuaternion(q), flip = dir.z < 0; if (flip) { S.multiply(new M4().makeRotationY(Math.PI)); dir.negate(); }
            const z0 = new V3(0, 0, 1).applyQuaternion(head0.q.clone().multiply(new Q(...rec.q))), pitch = -5;
            const turn = cl(Math.atan2(dir.x, dir.z) / DEG, -30, 30), yaw = cl(Math.atan2(dir.x, dir.z) / DEG - turn, -16, 16), nod = Math.asin(cl(z0.y, -1, 1)) / DEG - Math.asin(cl(dir.y, -1, 1)) / DEG + pitch;
            // where the grip would be then; what is left the trunk goes
            const hq = head0.q.clone().multiply(new Q().setFromAxisAngle(Y, -turn * DEG)).multiply(new Q().setFromAxisAngle(Z, nod * DEG));
            const g = new V3(...rec.p).applyQuaternion(hq).add(head0.p).sub(trunk0.p).applyAxisAngle(X, -pitch * DEG).applyAxisAngle(Y, yaw * DEG).add(trunk0.p);
            const go = p.clone().sub(g).divideScalar(mm), far = go.clone();
            go.set(cl(go.x, -0.9, 0.9), cl(go.y, -1.0, 0.5), cl(go.z, -0.7, 1.3));
            const tf = t + feel, tb = tf + bend, on = tb + 0.05, tl = tb + 0.24, end = tl + lift;
            const J0 = rec.jaws, wide = J0 + 15;
            load = { thing, rec, S, lies, on, off: Infinity, pose: { go, pitch, yaw, turn, nod }, wide, tl, lift, high };
            const L_ = load;
            const pts = rec.feel || [[0, rec.thick * 0.9 / rec.scale, -0.30 * rec.long / rec.scale]];
            const lieR = lies.clone();
            add({ t, t1: tb, beat: 5.2, touch(F, k, tk, r) {                                         // the feelers go over it, near end and flanks
                const c = spotOf(pts.map((q) => ({ p: new V3(...q), q })), F, k, r(1)).q, v = new V3(c[0] * F.sg * (c[0] * F.sg < 0 ? -1 : 1), c[1], c[2] * (flip ? -1 : 1)).multiplyScalar(mm).applyMatrix4(lieR);
                return { own: false, p: v, n: Y.clone() }; } });
            add({ t, t1: Infinity, load: L_, pose(D, s) {
                if (s >= L_.end) return;
                const u = L_.put, kb = s5((s - tf + 0.06) / (bend + 0.04)) * (1 - s5((s - tl) / lift)), kc = s5((s - tl) / lift) * (1 - (u ? s5((s - u.t) / u.bend) : 0)), kp = u ? s5((s - u.t) / u.bend) * (1 - s5((s - u.up) / 0.40)) : 0;
                const G_ = L_.pose, Q_ = u?.pose || G_, C = N.carry;
                D.x += kb * G_.go.x + kp * Q_.go.x; D.y += kb * G_.go.y + kp * Q_.go.y + kc * C.y; D.z += kb * G_.go.z + kp * Q_.go.z + kc * C.z;
                D.pitch += (kb + kp) * pitch + kc * C.pitch; D.yaw += (kb + kp) * yaw; D.nod += (kb + kp) * nod + kc * high; D.turn += (kb + kp) * turn + 4 * s5((s - t) / 0.2) * (1 - s5((s - tf) / 0.2)) * Math.sin(T2 * 1.3 * (s - t));
                // a short tug: does it hold?
                const tug = Math.exp(-(((s - tb - 0.17) / 0.045) ** 2)); D.z -= 0.16 * tug; D.nod -= 2.5 * tug;
                const open = s5((s - tf + 0.10) / 0.24) * (1 - s5((s - tb + 0.02) / 0.09)), grip = s5((s - tb + 0.02) / 0.09) * (u ? 1 - s5((s - u.off + 0.02) / 0.10) : 1), let_ = u ? s5((s - u.off + 0.02) / 0.10) * (1 - s5((s - u.up - 0.16) / 0.22)) : 0;
                const jw = open * wide + grip * J0 + let_ * wide; D.jawL += jw; D.jawR += jw;
                D.hush = Math.max(D.hush, s5((s - tf + 0.1) / 0.2) * (1 - s5((s - tl) / 0.2)), u ? s5((s - u.t) / 0.2) * (1 - s5((s - u.up) / 0.3)) : 0);
                D.palps = Math.max(D.palps, 0.6 * (kb + kp));
            }, touch(F, k, tk, r) {                                                                  // with a load before her face the feelers go beside it
                if (tk < tl || (L_.put && tk > L_.put.up)) return null;
                const w = r(1) < 0.45; return w ? null : { own: true, p: new V3(F.sg * mix(1.6, 3.1, r(2)) * mm, mix(0.35, 2.4, r(3) ** 1.6) * mm, mix(4.3, 5.8, r(4)) * mm) }; },
            after(s) { carryOn(L_, s); } });
            return end;
        },
        // she has it already (o.hold: which grip): as after `take`, from the first moment on
        has(thing, o = {}) {
            const rec = N.holds?.[o.hold || 'grain'], S = new M4().compose(new V3(...rec.p), new Q(...rec.q), ONE.clone().multiplyScalar(rec.scale)), t0 = -1e6;
            const L_ = (load = { thing, rec, S, lies: new M4(), on: t0, off: Infinity, pose: { go: new V3(), pitch: -5, yaw: 0, turn: 0, nod: 0 }, wide: rec.jaws + 15, tl: t0, lift: 0.46, high: N.carry.nod });
            return add({ t: t0, t1: Infinity, load: L_, pose(D, s) {
                if (s >= L_.end) return;
                const u = L_.put, C = N.carry, kc = 1 - (u ? s5((s - u.t) / u.bend) : 0), kp = u ? s5((s - u.t) / u.bend) * (1 - s5((s - u.up) / 0.40)) : 0, Q_ = u?.pose, grip = u ? 1 - s5((s - u.off + 0.02) / 0.10) : 1, let_ = u ? s5((s - u.off + 0.02) / 0.10) * (1 - s5((s - u.up - 0.16) / 0.22)) : 0;
                D.y += kc * C.y; D.z += kc * C.z; D.pitch += kc * C.pitch; D.nod += kc * L_.high;
                if (kp) { D.x += kp * Q_.go.x; D.y += kp * Q_.go.y; D.z += kp * Q_.go.z; D.pitch += kp * Q_.pitch; D.yaw += kp * Q_.yaw; D.nod += kp * Q_.nod; D.turn += kp * Q_.turn; }
                const jw = grip * rec.jaws + let_ * L_.wide; D.jawL += jw; D.jawR += jw;
            }, touch(F, k, tk, r) { if (L_.put && tk > L_.put.up) return null; return r(1) < 0.45 ? null : { own: true, p: new V3(F.sg * mix(1.6, 3.1, r(2)) * mm, mix(0.35, 2.4, r(3) ** 1.6) * mm, mix(4.3, 5.8, r(4)) * mm) }; },
            after(s) { carryOn(L_, s); } });
        },
        // the abdomen bends under her: she stands high on her legs, bows, brings its tip forward between them and drives the sting in, several times. o.for: how long she holds it there; o.jaws: she holds on with them
        sting(_ = true, o = {}) {
            const t = when(o), C = N.sting, { in: i = 0.50, for: f = 1.0, out = 0.5, bite = 1 } = o;
            return add({ t, t1: t + i + f + out + 0.25, pose(D, s) {
                const rise = env(s, t, 0.26, i - 0.26 + f + 0.8 * out, 0.36), k = env(s, t + 0.08, i - 0.08, f, out), u = cl((s - t - i) / f), st = f > 0 && s > t + i && s < t + i + f ? Math.max(0, Math.sin(T2 * (C.beats * u))) ** 2 : 0;
                D.y += rise * mix(C.y, C.low, s5((s - t - i + 0.12) / 0.22) * (1 - s5((s - t - i - f + 0.10) / 0.18))) - 0.05 * st * k; D.z += rise * C.z - 0.10 * k * st; D.pitch += rise * C.pitch; D.nod += rise * C.nod + 3 * k * st;
                for (let j = 0; j < 3; j++) { const e = 0.10 * (2 - j), kj = s5((s - t - e) / (i - e)) * (1 - s5((s - t - i - f + e) / out)); D.ab[j] += kj * (C.bend[j] + st * C.push[j]); }
                D.sting = Math.max(D.sting || 0, s5((s - t - 0.25) / 0.2) * (1 - s5((s - t - i - f) / 0.18)) * (0.55 + 0.45 * st));
                const j = bite * (env(s, t, 0.16, 0.05, 0.10) * 30 + env(s, t + 0.24, 0.1, i + f - 0.34, 0.2) * 9); D.jawL += j; D.jawR += j;
            } });
        },
        // she draws a feeler through the comb of the foreleg on its side, from its elbow to its tip, some times over, then the leg through her mouth. She stands still meanwhile. The feeler's way is given (shaft and chain as directions),
        // the ankle, where the comb sits, rides on the chain; so nothing has to be aimed at
        comb(side = 'L', o = {}) {
            const t = when(o), C = N.comb, { strokes = 3, lick = 0.8 } = o, sg = side === 'L' ? 1 : -1, L = legs.find((q) => q.label === `fore_${side}`), F = feelers.find((q) => q.side === side), up_ = 0.34, one = C.stroke, t2_ = t + up_ + (strokes - 0.40) * one, end = t2_ + lick + 0.36;      // (the last stroke does not come back: the feeler springs free, the leg goes to her mouth)
            const dir = (v) => new V3(v[0] * sg, v[1], v[2]).normalize(), S_ = C.shaft.map(dir), K = C.chain.map(dir), FT = C.point.map(dir), full = (F.L2 + F.L3 * 0.97) / mm;
            const OUT = new V3(sg, 0.12, 0.05), b = new V3(), sh = new V3(), ch = new V3(), el = new V3(), tp = new V3(), A = new V3(), A2 = new V3(), d = new V3(), m3 = (v, a, k) => v.copy(a[0]).multiplyScalar((1 - k) * (1 - k)).addScaledVector(a[1], 2 * k * (1 - k)).addScaledVector(a[2], k * k).normalize();
            const on = (h_, v) => new V3(v[0] * sg * mm, v[1] * mm, v[2] * mm).sub(head0.p).applyQuaternion(h_).add(head0.p);           // a place given on her head as she stands at rest
            const hip = new V3(), short = (p) => { hipTo(L, p, hip); const q = p.distanceTo(hip), m = 0.985 * L.reach; if (q > m) p.sub(hip).multiplyScalar(m / q).add(hip); return q > m; };           // (the comb goes no farther than the leg does: there the feeler comes to it)
            const ride = (h_, k, l, out) => { b.copy(F.base).sub(head0.p).applyQuaternion(h_).add(head0.p); sh.copy(S_[0]).lerp(S_[2], k).normalize(); ch.copy(K[0]).lerp(K[2], k).normalize(); el.copy(b).addScaledVector(sh, F.L1); out.copy(el).addScaledVector(ch, l * mm); if (short(out)) ch.copy(out).sub(el).normalize(); tp.copy(el).addScaledVector(ch, F.L2 + F.L3); return out; };
            let high = 0;                                                                            // stones before her: she stands so much higher
            if (landY && !way) { const T = trunkAt(t), M = new M4().copy(T.base).multiply(new M4().makeRotationY(T.th)); for (const [x, z] of [[0.6, 4.4], [1.2, 5.0], [1.7, 4.4], [2.2, 3.6], [1.4, 5.8], [2.6, 4.6]]) { A.set(x * sg * mm, 0, z * mm).applyMatrix4(M); high = Math.max(high, (cover(A.x, A.z) - T.base.elements[13]) / mm - 0.10); } high = Math.min(high, 0.7); }
            return add({ t, t1: end, pose(D, s) {
                D.y += high * env(s, t, up_, end - t - up_ - 0.36, 0.36);
                const w = env(s, t, up_, end - t - up_ - 0.36, 0.36), lk = s5((s - t2_ + 0.05) / 0.28);
                D.turn += w * C.turn * sg * (1 - 0.3 * lk); D.nod += w * mix(C.nod, C.lickNod, lk); D.tilt += w * C.tilt * sg * (1 - 0.7 * lk); D.roll += -w * C.roll * sg; D.x += -w * 0.14 * sg; D.y += w * C.y * (1 - 0.45 * lk); D.pitch += w * C.pitch; D.hush = Math.max(D.hush, 0.85 * w);
                D.palps = Math.max(D.palps, lk * w);
                const j = w * lk * (13 + 5 * Math.sin(T2 * 2.4 * (s - t2_))); D.jawL += j; D.jawR += j;
            }, late(T, s) {
                const D = T.D, h_ = new Q().copy(trunk0.q).multiply(T.headL).multiply(new Q().copy(head0.q).invert());
                const w = env(s, t, up_, end - t - up_ - 0.36, 0.36), fw = env(s, t + 0.04, up_ - 0.04, t2_ - t - up_ - 0.02, 0.26);
                let k = 0, f = 0;
                if (s >= t + up_ && s < t2_) { const q = (s - t - up_) / one; f = q - Math.floor(q); } else if (s >= t2_) f = 0.60;
                const down = s5(f / 0.58), back = s < t2_ ? s5((f - 0.60) / 0.40) : 0;
                k = down;
                if (s < t2_ + 0.30) {
                    ride(h_, k, mix(C.along, full, k), A);                                          // drawn down: the comb goes along the chain
                    if (back > 0) {                                                                 // and up again: the feeler springs free ahead, the leg comes back outside of it
                        ride(h_, 0, C.along, A2); const g = Math.sin(Math.PI * back); A.lerp(A2, back); A.x += sg * 0.35 * mm * g; A.y += -0.15 * mm * g; short(A);
                        sh.copy(S_[2]).lerp(S_[1], s5(back / 0.55)).lerp(S_[0], s5((back - 0.55) / 0.45)).normalize(); ch.copy(K[2]).lerp(OUT, s5(back / 0.28)).lerp(K[1], s5((back - 0.18) / 0.4)).lerp(K[0], s5((back - 0.55) / 0.45)).normalize(); el.copy(b).addScaledVector(sh, F.L1); tp.copy(el).addScaledVector(ch, F.L2 + F.L3);
                    }
                    (D.feel ||= {})[side] = { w: fw, tip: tp.clone(), sh: sh.clone(), ch: ch.clone() };
                    d.copy(FT[0]).lerp(FT[1], back > 0 ? 1 - back : k).normalize();
                }
                const m = s5((s - t2_) / 0.30);
                if (m > 0) { const v = Math.sin(T2 * 1.9 * (s - t2_)); if (s >= t2_ + 0.30) { ride(h_, 1, full, A); d.copy(FT[1]); } A2.copy(on(h_, C.mouth)); A2.x += sg * 0.28 * mm * v; A2.y += 0.05 * mm * v; A.lerp(A2, m); A.x += sg * 0.3 * mm * Math.sin(Math.PI * m); short(A); d.lerp(FT[2].clone().applyQuaternion(h_), m).normalize(); }
                (D.free ||= {})[L.label] = { w, A: A.clone(), dir: d.clone(), curl: C.curl };
            } });
        },
        // two of them: each feels the other's face (and what the other carries) with quick light touches, head a little up; whatever of it lies within a feeler's reach, on its own side first. other: that one's `life`
        greet(other, o = {}) {
            const t = when(o), { for: f = 0.9, beat = N.greet.beat, lean = 1 } = o, face = N.face || [[0.3, -0.9, 1.7], [0.7, -0.5, 1.5], [0.9, 0.1, 1.2], [0.2, -0.2, 1.75], [0.5, 0.3, 1.2]], qi = head0.q.clone().invert(), near = new Map();
            const points = (tk, T) => {                                                             // in P's frame, where the other's head is at that time
                const M = other.headAt(tk).premultiply(new M4().copy(P.matrixWorld).invert()), out = [];
                for (const c of face) for (const m of [1, -1]) out.push(new V3(c[0] * m, c[1], c[2]).multiplyScalar(mm).applyQuaternion(qi).applyMatrix4(M));
                const L_ = other.load?.(tk); if (L_) { const W = new M4().copy(P.matrixWorld).invert().multiply(L_.matrix); for (const c of L_.rec.feel || []) for (const m of [1, -1]) out.push(new V3(c[0] * m, c[1], c[2] + 0.35).multiplyScalar(mm).applyMatrix4(W)); }
                return out;
            };
            return add({ t, t1: t + f, beat, touch(F, k, tk, r) {
                const key = F.i * 1e5 + k; let v = near.get(key);
                if (!v) {
                    const T = trunkAt(tk), H = headM(T), b = new V3().copy(F.base).sub(head0.p).applyQuaternion(headI).applyMatrix4(H), sd = new V3(F.sg, 0, 0).applyQuaternion(new Q().setFromRotationMatrix(H).multiply(headI));
                    const all = points(tk).map((p) => ({ p, c: p.distanceTo(b) / mm - 0.45 * p.clone().sub(b).dot(sd) / mm })).filter((q) => q.p.distanceTo(b) < 3.45 * mm).sort((a, c) => a.c - c.c);
                    if (all.length) v = spotOf(all.slice(0, 9), F, k, r(1)).p;
                    else {                                                                   // out of reach: she stretches it toward the other's face all the same, a little above it, never twice to the same place
                        const p = points(tk).reduce((a, c) => (c.distanceTo(b) < a.distanceTo(b) ? c : a)); v = p.clone().sub(b); const far_ = v.length(); if (far_ > 9 * mm) return null;
                        v.setLength((2.75 + 0.45 * r(1)) * mm).add(b).addScaledVector(sd, (0.35 + 0.5 * r(2)) * mm); v.y += (0.25 + 0.5 * r(3)) * mm;
                    }
                    near.set(key, v);
                }
                return { own: false, p: v.clone(), n: Y.clone() }; },
            pose(D, s) { const k = env(s, t - 0.05, 0.18, f - 0.25, 0.2) * lean, held = load || acts.some((a) => a.load && s >= a.load.on && s < a.load.off); if (!held) { D.nod += k * N.greet.nod; D.jawL += k * 6; D.jawR += k * 6; } D.z += k * N.greet.z; D.pitch += k * 2; D.palps = Math.max(D.palps, 0.7 * k); } });
        },
        // she sets it down before her
        put(o = {}) {
            const L_ = load; if (!L_) return when(o);
            const t = when(o), bend = o.in ?? 0.42, off = t + bend + 0.05, up = off + 0.14, T = trunkAt(t), G_ = L_.pose, rec = L_.rec;
            // the same bow as when she took it, only as deep as the ground here asks
            const M0 = new M4().copy(T.base).multiply(new M4().makeRotationY(T.th));
            const hq = head0.q.clone().multiply(new Q().setFromAxisAngle(Y, -G_.turn * DEG)).multiply(new Q().setFromAxisAngle(Z, G_.nod * DEG));
            const g = new V3(...rec.p).applyQuaternion(hq).add(head0.p).sub(trunk0.p).applyAxisAngle(X, -G_.pitch * DEG).applyAxisAngle(Y, G_.yaw * DEG).add(trunk0.p).addScaledVector(G_.go, mm);
            const w = g.clone().applyMatrix4(M0); let hi = -Infinity; const f = new V3(0, 0, 1).applyAxisAngle(Y, T.th);
            for (const k of [-0.42, -0.2, 0, 0.2, 0.42]) hi = Math.max(hi, yAt(w.x + f.x * k * rec.long * mm, w.z + f.z * k * rec.long * mm) + (Math.abs(k) > 0.3 ? -0.25 * rec.thick * mm : 0));
            const go = G_.go.clone(); go.y = cl(go.y + (hi + rec.thick * 0.92 * mm - w.y) / mm, -1.25, 0.8);
            L_.off = off; L_.end = up + 0.6; L_.put = { t, bend, off, up, pose: { ...G_, go } };
            version++; load = null;
            return up + 0.45;
        },
    };
    // where the carried thing is at a time: lying, in her jaws, lying again
    const W1 = new M4(), W2 = new M4(), W3 = new M4(), pa = new V3(), pb = new V3(), sa_ = new V3(), sb_ = new V3(), ra = new Q(), rb = new Q();
    const gripAt = (L_, t) => headM(trunkAt(t)).multiply(L_.S);
    function carryOn(L_, s) {
        let W;
        if (s < L_.on - 0.05) W = L_.lies;
        else if (s < L_.off) {
            W = headM(body, W1).multiply(L_.S);
            const k = s5((s - L_.on + 0.05) / 0.13);
            if (k < 1) { L_.lies.decompose(pa, ra, sa_); W.decompose(pb, rb, sb_); W = W3.compose(pa.lerp(pb, k), ra.slerp(rb, k), sa_.lerp(sb_, k)); }
        } else W = L_.left ||= gripAt(L_, L_.off);
        const o = L_.thing; W2.copy(P.matrixWorld).multiply(W);
        if (o.parent) W2.premultiply(W1.copy(o.parent.matrixWorld).invert());
        W2.decompose(o.position, o.quaternion, o.scale); o.updateMatrixWorld(true);
    }
    api_.load = (t) => { const a = acts.find((q) => q.load && t >= q.load.on && t < q.load.off); return a ? { rec: a.load.rec, thing: a.load.thing, matrix: gripAt(a.load, t).premultiply(P.matrixWorld) } : null; };
    Object.assign(api_, { land, way(w) { way = w; plants.clear(); return api_; }, acts, numbers: N, trunkAt, headAt: (t) => headM(trunkAt(t)).premultiply(P.matrixWorld), do: DO, ...DO });
    // she begins anew: nothing planned, nothing held, no foot set down yet (a creature that takes over another's way: insect_trail.js)
    api_.anew = () => { acts.length = 0; load = null; for (const L of legs) L.frozen.clear(); plants.clear(); version++; return api_; };
    // a plan on a line of time: [[second, { take: thing, ... }], ...]
    api_.plan = (rows) => { for (const [t, a] of rows || []) { const [k] = Object.keys(a).filter((q) => DO[q]), v = a[k], o = { ...a, at: t }; delete o[k]; if (k === 'put') DO.put(o); else if (k === 'look') DO.look(...v, o); else DO[k](v, o); } return api_; };
    if (opts.ground) land(opts.ground);
    const probe = () => legs.map((L) => ({ leg: L.label, stance: L.stance, ph: L.ph, err: L.err / mm, knee: L.knee, slope: L.slope, far: L.far, target: L.tipP.toArray() }));
    const legBones = legs.flatMap((L) => [L.js[0], L.js[2], L.js[3], L.js[4]]);
    return { motion, controls: ctl, legs, feelers, probe, probePistons: () => [], legBones, rest, root, P, case: 'hexapod', life: api_ };
}
