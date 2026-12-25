// fowl_life.js: WHAT A FOWL DOES (hen, rooster, chick), on top of the birds' own body and walking program (bird_body.js, bird_walk.js: path, steps, a head that stands still in space and jerks forward).
//
//   const c = await Bestiary.create({ species: 'chicken_hen' });       c.speed(.4);  c.turn(.6);  c.walkTo([1, 0]);  c.speed(0)           metres of the scene, m/s of the living bird
//   c.animal.peck(4)  .scratch(2)  .drink(2, { high: .04 })  .preen('wing' | 'breast' | 'back', { side: 'L', for: 4 })  .shake()  .stretch('L')  .flap(4)  .bathe(7)  .call(3)  .crow()
//   c.animal.brood(true | false)  .sleep(true | false)      she settles down, wriggles, fluffs up; head under the shoulder's feathers         .perch({ to: [ahead, left] m, high: m })      crouch, leap, wing beats, feet on the bar
//   c.animal.follow(other, { near: .25, side: .1 })         a chick after its hen        .look(yaw, pitch), .bill(x), .lids(x), .blink(), .tail({ down, fan }), .wings({ fold, up, .. }), .rouse(x)
//   create({ walk: { schedule: [[0, .4, 0], [3, 0, 0]] }, life: { schedule: [[3.2, { scratch: 2 }], [9, { peck: 3 }]] } })        what she does standing stops her walk by itself, she goes on afterwards
//
// EVERYTHING IS A FUNCTION OF TIME. An action is a few hills over time that lead hips, trunk, head, feet and wings to places given in her own frame (x to her left, y up, z ahead, mm of the living bird, from the place on the ground under her hips), and let them go again.
// COMB AND WATTLES hang on the head as weights on springs, worked out on a fixed grid from the head's own way through space.
//   PARTS: 1 tools  2 the frame  3 what she does  4 the state at a time  5 the flesh  6 the engine's case
import { makeBody, maths } from './bird_body.js';
import { makeWalk } from './bird_walk.js';
import { HELD, beatState } from './wing_law.js';
const { mix, clamp, sm, RAD, mul, inv, about, way, turned } = maths, TAU = 2 * Math.PI, SHUT = { fold: 1, up: 0, fore: 0, nose: 0, hand: 0, tips: 0, open: 1 }, LR = ['L', 'R'];

// ================================================================================================================================ 1 TOOLS
const hash = (k, s) => { const x = Math.sin(k * 127.1 + s * 311.7 + 74.7) * 43758.5453; return x - Math.floor(x); }, rnd = (k, s) => hash(k, s) * 2 - 1;
const turnTo = (a, b) => { let d = (b - a) % 360; if (d > 180) d -= 360; if (d < -180) d += 360; return d; };
const hill = (u, a, b, i, o) => (u <= a || u >= b ? 0 : Math.min(sm((u - a) / i), sm((b - u) / o)));          // up from a in i seconds, down again until b in o seconds
// a line through moments [t, value], soft at every one
const track = (K, u) => { if (u <= K[0][0]) return K[0][1]; for (let i = 1; i < K.length; i++) if (u <= K[i][0]) return mix(K[i - 1][1], K[i][1], sm((u - K[i - 1][0]) / (K[i][0] - K[i - 1][0]))); return K[K.length - 1][1]; };

// ================================================================================================================================ 2 HER OWN FRAME
// leads a state A (in her frame) by the share k toward what P names
function lead(A, k, P) {
    if (k <= 0) return A;
    for (const n of ['pitch', 'roll', 'yaw', 'bill', 'lids', 'sleek', 'rouse', 'mane']) if (P[n] != null) A[n] = mix(A[n] ?? 0, P[n], k);
    if (P.hip) P.hip.forEach((v, i) => { if (v != null) A.hip[i] = mix(A.hip[i], v, k); });
    if (P.head) {
        // the head goes on an arc round the neck's foot, never straight through the chest
        const h = P.head, u = A.u ?? 1, y0 = A.hip[1] + 46 * u, z0 = A.hip[2] + 104 * u, p = A.head.p, q = [h.x ?? p[0], h.y ?? p[1], h.z ?? p[2]], ra = Math.hypot(p[1] - y0, p[2] - z0), rb = Math.hypot(q[1] - y0, q[2] - z0), ta = Math.atan2(p[1] - y0, p[2] - z0), tb = Math.atan2(q[1] - y0, q[2] - z0), r = mix(ra, rb, k) + 0.10 * Math.min(ra, rb) * Math.sin(Math.PI * k) * Math.min(1, Math.abs(tb - ta)), t = ta + turnTo(ta / RAD, tb / RAD) * RAD * k;
        A.head.p = [mix(p[0], q[0], k), y0 + r * Math.sin(t), z0 + r * Math.cos(t)]; for (const n of ['yaw', 'pitch', 'roll']) if (h[n] != null) A.head[n] = mix(A.head[n], h[n], k);
    }
    for (const s of LR) {
        const l = P.legs?.[s]; if (l) { const a = A.legs[s]; if (l.p) l.p.forEach((v, i) => { if (v != null) a.p[i] = mix(a.p[i], v, k); }); for (const n of ['yaw', 'toes', 'curl', 'palm', 'femur', 'splay']) if (l[n] != null) a[n] = mix(a[n] ?? 0, l[n], k); }
        const w = P.wings?.[s] ?? P.wings?.both; if (w) { const a = { ...A.wings[s] }; for (const n of new Set([...Object.keys(a), ...Object.keys(w)])) if (n === 'off') a.off = [0, 1].map((i) => mix(a.off?.[i] ?? 0, w.off?.[i] ?? 0, k)); else a[n] = mix(a[n] ?? SHUT[n] ?? 0, w[n] ?? SHUT[n] ?? 0, k); A.wings[s] = a; }
    }
    if (P.tail) for (const n in P.tail) A.tail[n] = mix(A.tail[n] ?? (n === 'tent' ? 1 : 0), P.tail[n], k);
    return A;
}

// ================================================================================================================================ 3 WHAT SHE DOES: name -> { len(q), go(A, u, q, X) }      u seconds since it began, X: u (size of the bird: 1 = the hen), low (how high the eyes stand when the bill touches the ground), sole, seed
export const DO = {
    // PECKS: trunk down from the hips, the neck shoots out: down in less than a tenth of a second, a short stop on the ground, up again; the bill opens on the way down and shuts on the grain. n strokes, each a little beside the last
    peck: { len: (q) => 0.75 + (q.n ?? 3) * 0.44, still: true, go(A, u, q, X) {
        const n = q.n ?? 3, z = X.u, k = hill(u, 0, this.len(q), 0.38, 0.42), i = clamp(Math.floor((u - 0.34) / 0.44), 0, n - 1), v = (u - 0.34) / 0.44 - i, d = u < 0.34 || v > 1 ? 0 : v < 0.20 ? sm(v / 0.20) : v < 0.32 ? 1 : 1 - sm((v - 0.32) / 0.42);
        const spot = (j) => [(q.side ?? 0) + 20 * rnd(j, X.seed + 5), 24 * rnd(j, X.seed + 9)], a = spot(Math.max(0, i - 1)), b = spot(i), j = i ? sm(v / 0.3) : 1, x = mix(a[0], b[0], j), ahead = mix(a[1], b[1], j), low = (q.high ?? 0) * 1000 / z;
        // (a ball tips over as a whole: table fowl.stoop { pitch, ahead, up: mm }: more of the trunk's turn, the head so much farther before it)
        lead(A, k, { pitch: -21 - 6 * d + X.stoop.pitch, hip: [null, (212 - 3 * d) * z, -16 * z], mane: 0.95, sleek: 0, head: { x: x * z, y: X.low + (58 * (1 - d) + low) * z + X.stoop.up * (1 - d), z: (164 + ahead + 24 * d) * z + X.stoop.ahead, yaw: x * 0.5, pitch: mix(-44, -69, d), roll: 5 * rnd(i, X.seed + 2) }, tail: { down: -44 } });                          // (between two strokes the neck is folded back in an S, then it shoots down)
        A.bill = Math.max(A.bill, 0.42 * k * (hill(v, 0.02, 0.22, 0.10, 0.04) + 0.6 * hill(v, 0.42, 0.72, 0.1, 0.1)));
    } },
    // SCRATCHES: weight over one foot, the other reaches ahead, claws down, and rakes back twice; then the other foot; a step back, a look at what came up with one eye, a peck or two, a step ahead again
    scratch: { len: (q) => (q.n ?? 1) * 4.5, still: true, go(A, u, q, X) {
        const T = 4.5, i = Math.min((q.n ?? 1) - 1, Math.floor(u / T)), v = u - i * T, z = X.u, first = (hash(i, X.seed + 21) > 0.5) !== !!q.right ? 'L' : 'R', legs = [first, first === 'L' ? 'R' : 'L'], all = hill(u, 0, this.len(q), 0.35, 0.5);
        const work = hill(v, 0, 2.55, 0.28, 0.3), look = hill(v, 2.35, 4.45, 0.35, 0.45), back = sm((v - 2.22) / 0.55) - sm((v - 3.92) / 0.50);
        lead(A, all, { pitch: -4, hip: [0, 214 * z, 0] });
        for (const [j, s] of legs.entries()) {
            const w = v - 0.24 - j * 1.10, g = s === 'L' ? 1 : -1, on = hill(w, -0.16, 0.98, 0.16, 0.18), F = A.legs[s], f0 = [...F.p];
            if (on > 0) lead(A, on, { hip: [-g * 15 * z, 210 * z, null], roll: -g * 4.5 });
            if (w > 0 && w < 0.96) {
                // two strokes: up and ahead with a loose fist, claws set, back along the ground fast and wide till the leg is stretched behind her, the earth flies; then the foot comes home
                const BACK = -96, st = Math.min(1, Math.floor(w / 0.38)), r = clamp((w - st * 0.38) / 0.38, 0, 1), a0 = st ? BACK : 0, home = sm((w - 0.76) / 0.20), e = 1 - home;
                const zz = r < 0.42 ? mix(a0, 74, sm(r / 0.42)) : r < 0.52 ? 74 : r < 0.80 ? mix(74, BACK, sm((r - 0.52) / 0.28)) : BACK, lift = r < 0.42 ? Math.sin(Math.PI * (st ? 0.12 + 0.88 * r / 0.42 : r / 0.42)) : 0, yy = 46 * lift + (r > 0.72 ? 30 * sm((r - 0.72) / 0.20) : 0), rake = hill(r, 0.46, 0.80, 0.08, 0.10);
                F.p = [f0[0] + g * z * e * (zz < 0 ? 24 * zz / BACK : 5), f0[1] + (yy * e + 14 * Math.sin(Math.PI * home)) * z, f0[2] + zz * z * e];
                F.curl = 0.75 * lift * e; F.palm = Math.max(0.8 * lift, 0.75 * sm((r - 0.72) / 0.14)) * e; F.toes = (F.toes ?? 0) + (30 * rake + 10 * lift) * e; F.dig = 7 * rake * e; F.femur = (F.femur ?? 0) + zz * 0.16 * e; F.yaw += g * 6 * rake;
                A.hip[2] += 11 * z * rake * e; A.hip[1] += (6 * lift - 3 * rake) * z * e; A.pitch += (2.5 * lift - 3.5 * rake) * e; A.head.p[2] += 9 * z * rake * e; A.head.p[1] += 7 * z * rake * e;
            }
        }
        if (back > 0 || (v > 2.2 && v < 4.5)) {                                                // back, and ahead again: one foot after the other, the trunk evenly between
            for (const [j, s] of legs.entries()) { const F = A.legs[s], p = (v - 2.24 - j * 0.24) / 0.24, r = (v - 3.92 - j * 0.24) / 0.24, lift = Math.sin(Math.PI * clamp(p, 0, 1)) + Math.sin(Math.PI * clamp(r, 0, 1)); F.p[2] -= 74 * z * (sm(p) - sm(r)); F.p[1] += 20 * z * lift; F.curl = Math.max(F.curl ?? 0, 0.6 * lift); F.palm = Math.max(F.palm ?? 0, 0.6 * lift); }
            A.hip[2] -= 74 * z * back; A.head.p[2] -= 40 * z * back;
        }
        lead(A, work * all, { mane: 0.95, sleek: 0, ...(X.stoop.pitch ? { pitch: -14 + X.stoop.pitch } : {}), head: { x: 0, y: 158 * z + X.stoop.up, z: 184 * z + X.stoop.ahead, pitch: -34 }, tail: { down: -50 } });
        const eye = rnd(i, X.seed + 31) > 0 ? 1 : -1, p = clamp((v - 2.95) / 0.42, 0, 2.2), pi = Math.floor(p), d = v > 2.95 && v < 3.80 ? hill(p - pi, 0, 0.62, 0.2, 0.35) : 0;
        lead(A, look * all, { mane: 0.9, pitch: mix(-14, -20, d) + X.stoop.pitch, head: { x: eye * mix(16, 4, d) * z, y: X.low + 82 * (1 - d) * z + X.stoop.up * (1 - d), z: mix(150, 172, d) * z + X.stoop.ahead, yaw: eye * mix(24, 4, d), pitch: mix(-46, -69, d), roll: eye * mix(-26, 0, d) } });
        A.bill = Math.max(A.bill, v > 2.95 && v < 3.80 ? 0.4 * look * hill(p - pi, 0.0, 0.2, 0.1, 0.05) : 0);
    } },
    // DRINKS: the bill into the water, a few small bites, then the head high and the water runs down
    drink: { len: (q) => (q.n ?? 2) * 2.7 + 0.3, still: true, go(A, u, q, X) {
        const T = 2.7, i = Math.min((q.n ?? 2) - 1, Math.floor(u / T)), v = u - i * T, z = X.u, h = (q.high ?? 0.03) * 1000 / z, all = hill(u, 0, this.len(q), 0.45, 0.5), dn = hill(v, 0.0, 1.25, 0.45, 0.5), up = hill(v, 1.0, 2.72, 0.5, 0.5), sip = Math.sin(TAU * 3.2 * v);
        lead(A, all * dn, { pitch: -21 + X.stoop.pitch, hip: [null, 210 * z, -12 * z], mane: 0.9, sleek: 0, head: { x: 0, y: X.low + (h - 7 + 2.5 * sip) * z, z: 182 * z + X.stoop.ahead, yaw: 0, pitch: -58, roll: 0 }, tail: { down: -46 } });
        lead(A, all * up, { pitch: 16, head: { x: 0, y: (424 + 3 * sip) * z, z: 150 * z, yaw: 6 * rnd(i, X.seed + 3), pitch: 44, roll: 0 } });
        A.bill = Math.max(A.bill, all * (0.20 * dn * (0.5 + 0.5 * sip) * (v > 0.35 ? 1 : 0) + 0.16 * up * (0.5 + 0.5 * Math.sin(TAU * 2.4 * v))));
    } },
    // PREENS: the head goes round to breast, wing or back; the bill takes one feather after the other from its root to its tip
    preen: { len: (q) => q.for ?? 4, still: true, go(A, u, q, X) {
        const z = X.u, L = this.len(q), side = q.side === 'R' ? 'R' : 'L', g = side === 'R' ? -1 : 1, k = hill(u, 0, L, 0.7, 0.7), T = 0.62, i = Math.floor(u / T), v = u / T - i, pull = v < 0.25 ? sm(v / 0.25) : 1 - sm((v - 0.25) / 0.75), nib = Math.sin(TAU * 9 * u) * hill(v, 0.2, 0.9, 0.1, 0.1), was = [rnd(i - 1, X.seed + 41), rnd(i - 1, X.seed + 43)], now = [rnd(i, X.seed + 41), rnd(i, X.seed + 43)], [a, b] = was.map((w, j) => mix(w, now[j], sm(v / 0.25))), what = q.preen;
        // (a ball of down with hardly a neck lays its head on itself, turned back: table fowl.preen { wing, back, breast: [x, y, z mm, yaw, pitch, roll] }; the hen's places lie inside a chick)
        const own = X.preen?.[what === 'breast' || what === 'back' ? what : 'wing'];
        if (own) lead(A, k, { pitch: 8, head: { x: g * (own[0] + 3 * a), y: own[1] + 4 * b + 0.5 * nib - 5 * (1 - pull), z: own[2] - 7 * (1 - pull) + 3 * a, yaw: g * (own[3] + 8 * b), pitch: own[4] + 6 * (1 - pull), roll: g * own[5] }, rouse: 0.35, tail: { down: -50 } });
        else if (what === 'breast') lead(A, k, { pitch: 14, head: { x: g * (16 + 14 * a) * z, y: (282 - 26 * (1 - pull) + 14 * b + 1.2 * nib) * z, z: (176 + 6 * a) * z, yaw: g * 24, pitch: -104 + 10 * (1 - pull), roll: g * 10 }, rouse: 0.35, tail: { down: -50 } });
        else if (what === 'back') lead(A, k, { pitch: 8, head: { x: g * (34 + 10 * a) * z, y: (338 + 10 * b + 1.2 * nib) * z, z: (6 - 26 * (1 - pull)) * z, yaw: g * (164 + 8 * a), pitch: -34 - 6 * pull, roll: g * 6 }, rouse: 0.45, tail: { down: -36, yaw: g * 12 } });
        else lead(A, k, { pitch: 9, head: { x: g * (92 + 8 * a) * z, y: (292 + 14 * b - 14 * (1 - pull) + 1.2 * nib) * z, z: (66 - 34 * (1 - pull) + 10 * a) * z, yaw: g * (142 + 8 * b), pitch: -34, roll: g * 14 }, rouse: 0.35, wings: { [side]: { ...SHUT, off: [9, 5] } }, tail: { down: -52 } });
        A.bill = Math.max(A.bill, k * (0.10 + 0.08 * nib)); A.lids = Math.max(A.lids, 0.45 * k * pull);
    } },
    // SHAKES HERSELF ALL THROUGH: feathers up, a wave of quick turns runs from the head to the tail, everything falls back into place
    shake: { len: () => 1.75, still: true, go(A, u, q, X) {
        const k = hill(u, 0, 1.75, 0.22, 0.75), s = hill(u, 0.18, 1.15, 0.16, 0.35), w = (lag) => Math.sin(TAU * 8.2 * (u - lag));
        lead(A, k, { rouse: 1, sleek: 0, pitch: 12 });
        A.roll += 9 * s * w(0.03); A.yaw += 3 * s * w(0.05); A.head.roll += 24 * s * w(0); A.head.yaw += 12 * s * w(0.02); A.tail.yaw = (A.tail.yaw ?? 0) + 11 * s * w(0.07); A.tail.fan += 14 * s; A.lids = Math.max(A.lids, 0.8 * s);
        for (const g of LR) A.wings[g] = { ...A.wings[g], off: [5 * s * (1 + 0.5 * w(0.03)), 4 * s] };
    } },
    // STRETCHES one leg and the wing over it far back, as after a rest
    stretch: { len: () => 3.2, still: true, go(A, u, q, X) {
        const z = X.u, s = q.stretch === 'R' ? 'R' : 'L', g = s === 'L' ? 1 : -1, k = hill(u, 0.15, 3.05, 0.9, 0.7), a = hill(u, 0, 3.2, 0.35, 0.4), F = A.legs[s];
        lead(A, a, { hip: [-g * 17 * z, 214 * z, 6 * z], roll: -g * 7 });
        lead(A, k, { pitch: 2, head: { x: -g * 10 * z, y: 366 * z, z: 200 * z, pitch: 2 }, tail: { down: -40, fan: 126, yaw: g * 8 }, wings: { [s]: { fold: 0.34, up: -44, fore: -34, nose: -8, hand: 6, tips: 4, open: 0.9, sweep: 16 } }, legs: { [s]: { p: [F.p[0] + g * 14 * z, 62 * z, F.p[2] - 176 * z], curl: 0.35, palm: 0.9, femur: -34, toes: 0 } } });
        A.lids = Math.max(A.lids, 0.3 * k);
    } },
    // BEATS HER WINGS standing tall
    flap: { len: (q) => 0.9 + (q.n ?? 4) / 5.6, still: true, go(A, u, q, X) {
        const z = X.u, L = this.len(q), k = hill(u, 0, L, 0.28, 0.4), open = hill(u, 0.12, L - 0.1, 0.18, 0.32), p = 0.92 + (u - 0.2) * 5.6, b = beatState(p, { slow: 1, size: 0.92, held: HELD.brake });
        lead(A, k, { pitch: 54, hip: [null, 246 * z, 8 * z], head: { x: 0, y: 476 * z, z: 92 * z, pitch: 18, yaw: 0, roll: 0 }, tail: { down: -30, fan: 140 }, sleek: 0.5 });
        for (const s of LR) { const F = A.legs[s]; F.p[1] += 21 * z * k; F.p[2] += 3 * z * k; F.toes = (F.toes ?? 0) + 24 * k; F.femur = (F.femur ?? 0) - 14 * k; }      // (on her toes)
        lead(A, open, { wings: { both: b } }); A.hip[1] += 6 * z * open * Math.sin(TAU * p + 2.2); A.pitch += 2 * open * Math.sin(TAU * p + 1.0);
    } },
    // SITS DOWN on her eggs: feet under her, a wriggle from side to side, feathers up, neck drawn in; stays until told
    brood: { len: () => 1e9, still: true, out: 1.3, go(A, u, q, X, off) {
        const z = X.u, k = sm(u / 1.5) * off, wr = hill(u, 1.1, 2.9, 0.4, 0.8) * off, w = Math.sin(TAU * 2.6 * u), br = Math.sin(TAU * 0.55 * u), foot = (g) => ({ p: [g * 34 * z, X.sole, 70 * z], femur: 34, curl: 0, palm: 0, toes: 0, splay: 10 });
        lead(A, k, { hip: [0, (134 + 1.2 * br) * z, 4 * z], pitch: 5, roll: 0, head: { y: (284 + 1.0 * br) * z, z: 146 * z }, rouse: mix(0.15, 0.62, sm((u - 1.4) / 1.4)), sleek: 0, tail: { down: -42, fan: 104, tent: 0.75 }, wings: { both: { ...SHUT, off: [7 + 1.0 * br, 5] } }, legs: { L: foot(1), R: foot(-1) } });
        A.roll += 5 * wr * w; A.yaw += 5 * wr * Math.sin(TAU * 1.3 * u); A.hip[0] += 4 * z * wr * w; for (const s of LR) A.wings[s] = { ...A.wings[s], off: [(A.wings[s].off?.[0] ?? 0) + 5 * wr * (1 + w * (s === 'L' ? 1 : -1)), A.wings[s].off?.[1] ?? 0] };
        A.lids = Math.max(A.lids, 0.25 * k);
    } },
    // SLEEPS (sitting, or on her perch): head turned back, bill under the shoulder's feathers, lids shut, slow breath
    sleep: { len: () => 1e9, still: true, out: 1.4, go(A, u, q, X, off) {
        const z = X.u, g = hash(X.seed, 7) > 0.5 ? 1 : -1, k = sm((u - 0.2) / 1.9) * off, br = Math.sin(TAU * 0.33 * u);
        lead(A, k, { head: { x: g * 40 * z, y: A.hip[1] + (74 + 0.9 * br) * z, z: 34 * z, yaw: g * 158, pitch: -26, roll: g * 8 }, rouse: 0.7, bill: 0 });
        A.lids = Math.max(A.lids, sm((u - 1.2) / 1.2) * off);
    } },
    // DUST BATH: down on one side, wings and feet throw the dust into the open feathers, a rest, the other side
    bathe: { len: (q) => (q.bathe === true ? 8 : q.bathe), still: true, go(A, u, q, X) {
        const z = X.u, L = this.len(q), k = hill(u, 0, L, 1.1, 1.1), i = Math.floor(u / 4), v = u % 4, to = i % 2 ? -1 : 1, g = i ? mix(-to, to, sm(v / 0.8)) : to;
        const burst = Math.max(hill(v, 0.7, 1.75, 0.2, 0.25), hill(v, 2.2, 3.3, 0.2, 0.25)) * k, w = Math.sin(TAU * 3.4 * u), w2 = Math.sin(TAU * 3.4 * u - 0.9), near = g > 0 ? 'L' : 'R';
        const wing = (s) => ({ fold: 0.80 - 0.16 * burst, up: -22 + (s === near ? 8 : 18) * burst * w, fore: -8 + 10 * burst * w2, nose: -6, hand: -14 + 20 * burst * w2, tips: 6, open: 0.85, off: [6, 0] });
        const kick = (s, lag) => { const p = u * 2.7 + lag, a = Math.sin(TAU * p); return { p: [(s === 'L' ? 1 : -1) * (44 - 6 * a) * z, (26 + 20 * Math.max(0, Math.cos(TAU * p)) * burst) * z, (40 + 62 * a * burst) * z], curl: 0.4 * burst, palm: 0.6, femur: 26 + 12 * a * burst, splay: 14 }; };
        lead(A, k, { hip: [0, 126 * z, 0], pitch: -2, roll: 24 * g, yaw: 8 * g, rouse: 1, sleek: 0, wings: { L: wing('L'), R: wing('R') }, legs: { L: kick('L', 0), R: kick('R', 0.5) }, tail: { down: -36, fan: 146, tent: 0.5, yaw: 6 * g + 8 * burst * w2 },
            head: { x: g * (22 + 10 * w2 * burst) * z, y: (112 + 40 * (1 - burst)) * z, z: (168 + 10 * w * burst) * z, yaw: g * 26, pitch: -16, roll: g * (34 + 10 * w * burst) } });
        A.hip[0] += 6 * z * burst * w; A.lids = Math.max(A.lids, 0.6 * burst);
    } },
    // UP TO A PERCH: crouch, leap, wing beats, feet ahead onto the bar, a moment to find her balance. What she does afterwards she does up there
    perch: { len: () => 1.9, still: true, go(A, u, q, X) {
        const z = X.u, c = hill(u, 0, 0.62, 0.34, 0.16), f = clamp((u - 0.44) / 0.72, 0, 1), air = hill(u, 0.40, 1.30, 0.10, 0.18), land = hill(u, 1.02, 1.85, 0.14, 0.6), p = 0.80 + (u - 0.42) * 8.8, b = beatState(p, { slow: 1, size: 0.95, held: HELD.brake }), open = hill(u, 0.36, 1.50, 0.10, 0.34), reach = sm((f - 0.45) / 0.4);
        lead(A, c, { hip: [null, 158 * z, -6 * z], pitch: 6, head: { y: 330 * z, z: 214 * z, pitch: 12, x: 0, yaw: 0 }, sleek: 0.8, legs: { L: { femur: 14 }, R: { femur: 14 } } });
        lead(A, air, { pitch: mix(34, 26, f), head: { x: 0, y: 400 * z, z: 176 * z, pitch: 4, yaw: 0, roll: 0 }, sleek: 0.9, tail: { down: mix(-20, -34, f), fan: 150, tent: 0.45 } });
        for (const s of LR) lead(A, air * (1 - sm((u - 1.10) / 0.12)), { legs: { [s]: { p: [(s === 'L' ? 1 : -1) * 27 * z, mix(70, 20, reach) * z, mix(-46, 60, reach) * z], curl: mix(0.8, 0.1, reach), palm: mix(1, 0.4, reach), femur: mix(-14, 26, reach), toes: mix(20, -16, reach) } } });
        lead(A, open, { wings: { both: b } });
        lead(A, land, { hip: [null, 186 * z, null], pitch: 14 + 6 * Math.sin(TAU * 1.6 * (u - 1.1)), tail: { down: -40, fan: 132 } });
    } },
    // CALLS: one short cluck after the other, a nod with each
    call: { len: (q) => 0.2 + (q.n ?? 3) * 0.46, go(A, u, q, X) { const i = Math.floor(u / 0.46), v = u / 0.46 - i, k = i < (q.n ?? 3) ? hill(v, 0, 0.62, 0.14, 0.36) : 0; A.bill = Math.max(A.bill, 0.34 * k); A.head.pitch += 7 * k; A.head.p[1] += 5 * k * X.u; A.head.p[2] += 6 * k * X.u; } },
    // CROWS (the rooster): up on his toes, neck drawn high, then thrown forward, the bill wide, hackles out, wattles trembling
    crow: { len: () => 3.0, still: true, go(A, u, q, X) {
        const z = X.u, k = hill(u, 0, 3.0, 0.5, 0.7), hi = hill(u, 0.2, 2.6, 0.4, 0.5), fw = hill(u, 1.35, 2.55, 0.45, 0.4), tr = Math.sin(TAU * 13 * u) * hill(u, 0.6, 2.4, 0.2, 0.3);
        lead(A, k, { pitch: 26 - 8 * fw, hip: [null, 229 * z, 0], sleek: 0, tail: { down: -46, fan: 104 }, rouse: 0.20 * hi, mane: 0.55 * hi, head: { x: 0, y: mix(452, 436, fw) * z, z: mix(110, 172, fw) * z, yaw: 0, pitch: mix(34, 20, fw) + 0.8 * tr, roll: 0 } });
        A.bill = Math.max(A.bill, track([[0.50, 0], [0.66, 0.7], [1.0, 0.85], [1.15, 0.62], [1.35, 1.0], [2.25, 0.92], [2.5, 0]], u)); A.lids = Math.max(A.lids, 0.45 * hi); A.head.p[1] += 0.8 * tr * z;
    } },
};
const WORDS = Object.keys(DO), COUNTS = new Set(['peck', 'scratch', 'drink', 'flap', 'call']);

// ================================================================================================================================ 4 THE STATE AT A TIME
export function makeFowl(walk, table = {}, opts = {}) {
    const body = opts.body, seed = opts.seed ?? 1, W = makeWalk(walk, { seed, body }), N = W.N, F = { size: N.rest.hip / 222, runWings: 1.5, wattle: [3.1, 0.16, 0.8], comb: [6.2, 0.16, 0.4], ...table }, X = { u: F.size, low: F.low ?? 50 * F.size, sole: body.legs.L.F[1] / body.mm, seed, preen: F.preen, stoop: F.stoop ?? { pitch: 0, ahead: 0, up: 0 } };
    const does = [];                                                                          // what she has been told to do: { word, t, end, ...numbers }
    const told = (word, t) => { let x; for (const q of W.says) if (q.t <= t && q[word] !== undefined) x = q[word]; return x; };
    // an action into the list: -> it, or null when the word is no action; brood(false), sleep(false) end the one that runs
    function enlist(t, word) {
        const name = WORDS.find((n) => n in word); if (!name) return null;
        const v = word[name], q = { ...word, t, word: name };
        if (v === false || v === null) { for (const e of does) if (e.word === name && e.t <= t && e.end > t) e.end = t; return q; }
        if (COUNTS.has(name) && typeof v === 'number') q.n = v;
        if (v && typeof v === 'object') Object.assign(q, v);
        q.end = t + DO[name].len(q); does.push(q); does.sort((a, b) => a.t - b.t);
        return q;
    }
    // what she does standing stops her walk; when it is over she goes on as she went, unless she has been told otherwise by then
    function stop(t, q) {
        if (q.end === undefined || !DO[q.word].still) return;
        const C = W.path.cmd, c = [...C].reverse().find((e) => e.t <= t); if (!c || !(c.v || c.to)) return;
        const next = C.some((e) => e.t > t && e.t <= q.end + 0.3); C.push({ t, v: 0, w: 0, to: null }); if (q.end < 1e8 && !next) C.push({ ...c, t: q.end + 0.05 });
        C.sort((a, b) => a.t - b.t);
    }
    // how far she has flown up: ahead and aside on the ground, and high (mm)
    function floorAt(t) {
        let x = 0, y = 0, z = 0, grip = 0;
        for (const q of does) if (q.word === 'perch' && t > q.t) { const f = clamp((t - q.t - 0.44) / 0.72, 0, 1), [a, l] = q.to ?? [0.3, 0], h = (q.high ?? 0.4) * 1000, e = mix(f, sm(f), 0.35), th = W.path.at(q.t).th; x += (a * Math.sin(th) + l * Math.cos(th)) * 1000 * e; z += (a * Math.cos(th) - l * Math.sin(th)) * 1000 * e; y += h * (1 - (1 - f) ** 2.1) + 0.10 * Math.abs(h) * Math.sin(Math.PI * f); grip = q.grip === false || h <= 0 ? 0 : sm((t - q.t - 1.12) / 0.2); }
        return [x, y, z, grip];
    }
    function bare(t) {
        const w = W.at(t), b = W.path.at(t), c = Math.cos(b.th), s = Math.sin(b.th), deg = b.th / RAD;
        const L = (p) => [(p[0] - b.x) * c - (p[2] - b.z) * s, p[1], (p[0] - b.x) * s + (p[2] - b.z) * c], G = (p) => [b.x + p[0] * c + p[2] * s, p[1], b.z - p[0] * s + p[2] * c];
        const A = { u: X.u, hip: L(w.at), pitch: w.pitch, roll: w.roll, yaw: turnTo(deg, w.yaw), head: { p: L(w.head.at), yaw: turnTo(deg, w.head.yaw), pitch: w.head.pitch, roll: w.head.roll }, legs: {}, wings: { L: { ...w.wings.L }, R: { ...w.wings.R } }, tail: { tent: 1, ...w.tail }, bill: w.bill, lids: w.lids, sleek: w.sleek, rouse: w.rouse };
        for (const g of LR) A.legs[g] = { ...w.legs[g], p: L(w.legs[g].foot), yaw: turnTo(deg, w.legs[g].yaw) };
        if (F.wings) for (const g of LR) if ((A.wings[g].fold ?? 1) > 0.9 && !A.wings[g].off) A.wings[g].off = [...F.wings];                                                // (how low the shut wings hang: a rooster)
        // at a run she holds the wings half open and beats them a little
        const run = sm((b.v - F.runWings) / 1.0); if (run > 0) { const p = t * 5.2; lead(A, run, { wings: { both: { fold: 0.70, up: 6 + 13 * Math.sin(TAU * p), fore: 6, nose: 2, hand: -10 + 8 * Math.sin(TAU * (p - 0.12)), tips: 8, open: 0.8 } }, tail: { fan: 120 } }); }
        const R = told('rouse', t), [fx, fy, fz, grip] = floorAt(t); if (R != null) A.rouse = Math.max(A.rouse, R);
        if (grip) for (const g of LR) { A.legs[g].curl = Math.max(A.legs[g].curl ?? 0, 0.55 * grip); A.legs[g].p[2] = mix(A.legs[g].p[2], 21 * X.u, grip); A.legs[g].p[0] = mix(A.legs[g].p[0], (g === 'L' ? 1 : -1) * 28 * X.u, grip); A.legs[g].yaw = mix(A.legs[g].yaw, 0, grip); }
        for (const q of does) { if (q.t > t) break; const D = DO[q.word], off = D.out ? 1 - sm((t - q.end) / D.out) : 1; if (D.out ? off > 0 : t < q.end) D.go(A, t - q.t, q, X, off); }
        const O = (p) => { const g = G(p); return [g[0] + fx, g[1] + fy, g[2] + fz]; };
        const S = { at: O(A.hip), yaw: deg + A.yaw, pitch: A.pitch, roll: A.roll, head: { at: O(A.head.p), yaw: deg + A.head.yaw, pitch: A.head.pitch, roll: A.head.roll }, legs: {}, wings: A.wings, tail: A.tail, bill: clamp(told('bill', t) ?? A.bill, 0, 1.1), lids: clamp(A.lids, 0, 1), gaze: w.gaze, sleek: clamp(A.sleek, 0, 1), rouse: clamp(A.rouse, 0, 1.1), mane: clamp(A.mane ?? 0, 0, 1.2), crest: 0, info: { ...w.info, floor: fy } };
        for (const g of LR) S.legs[g] = { ...A.legs[g], foot: O(A.legs[g].p), yaw: deg + A.legs[g].yaw };
        S.open = Math.max(sm((0.95 - S.wings.L.fold) / 0.42), sm((0.95 - S.wings.R.fold) / 0.42));
        return S;
    }

    // ============================================================================================================================ 5 THE FLESH: what hangs on the head swings after it. A grid of 1/120 s from 0: for the wattles, then the comb: turned fore and aft (degrees about the head's own side axis), its speed, toward her left (degrees), its speed
    const D2 = 1 / 120, sw = [], HOLD = 240, HANGS = [[F.wattle, [0, -30, 11], 'head'], [F.comb, [0, 26, 8], 'head'], ...(F.sickle && body.names.includes('sickle_1_L') ? [[F.sickle, [0, 150, -110], 'trunk']] : [])], where = (H, p) => { const q = way(turned(H.yaw, H.pitch, H.roll), p); return [H.at[0] + q[0], H.at[1] + q[1], H.at[2] + q[2]]; };
    let base = 0;                                                                             // (sw[0] is the grid's step `base`: what lies further back than a few seconds is forgotten, a jump in time starts anew two seconds before)
    function flesh(t) {
        const n = Math.floor(Math.max(0, t) / D2) + 1;
        if (n < base + 1 || n - base - sw.length > HOLD) { base = Math.max(0, n - HOLD); sw.length = 0; }
        if (sw.length > 6 * HOLD) { sw.splice(0, 5 * HOLD); base += 5 * HOLD; }
        while (base + sw.length <= n) {
            const i = base + sw.length, B = bare(i * D2), H = B.head, T = { at: B.at, yaw: B.yaw + (B.tail.yaw ?? 0), pitch: B.pitch - (N.rest.pitch ?? 0) - ((B.tail.down ?? 0) - N.stand.tail), roll: B.roll }, P = HANGS.map(([, p, on]) => where(on === 'head' ? H : T, p.map((v) => v * X.u)));
            if (!sw.length) { sw.push({ P, V: null, y: [H.pitch * 0.72, 0, H.roll * 0.8, 0, ...new Array(4 * HANGS.length - 4).fill(0)] }); continue; }
            const p = sw[sw.length - 1], V = P.map((q, j) => q.map((v, k) => (v - p.P[j][k]) / D2)), y = [...p.y];
            HANGS.forEach(([[hz, damp, gain], , on], j) => {
                const O = on === 'head' ? H : T, M = turned(O.yaw, O.pitch, O.roll), ahead = way(M, [0, 0, 1]), left = way(M, [1, 0, 0]);
                const om = TAU * hz / Math.sqrt(X.u), acc = p.V ? V[j].map((v, k) => clamp((v - p.V[j][k]) / D2, -4e4, 4e4)) : [0, 0, 0], a = acc[0] * ahead[0] + acc[1] * ahead[1] + acc[2] * ahead[2], l = acc[0] * left[0] + acc[1] * left[1] + acc[2] * left[2], g = gain / ((j > 1 ? 130 : 26) * X.u) / RAD;
                // the wattles want to hang straight down wherever the head points, and stay behind when it starts; the comb stands by its own stiffness, its lean falls to the lower side
                const goal = j > 1 ? [0, 0] : j ? [0, 0.10 * H.roll] : [clamp(H.pitch * 0.72, -52, 52), clamp(H.roll * 0.8, -40, 40)], push = [j ? -a * g : a * g, -l * g], far = j > 1 ? 16 : j ? 24 : 62, o = 4 * j;
                for (const k of [0, 1]) { const q = o + 2 * k, d = y[q + 1] + (om * om * (goal[k] - y[q]) - 2 * damp * om * y[q + 1] + push[k]) * D2, x = y[q] + d * D2; y[q] = clamp(x, -far, far); y[q + 1] = x === y[q] ? d : 0; }
            });
            sw.push({ P, V, y });
        }
        const u = Math.max(0, t) / D2, i = Math.floor(u) - base, f = u - Math.floor(u);
        return HANGS.flatMap((_, j) => [4 * j, 4 * j + 2]).map((k) => mix(sw[i].y[k], sw[i + 1].y[k], f));
    }
    // turns the flesh's joints in a pose of bird_body.js (its `whole`), each about its own place and the head's own axes
    const W0 = (q) => body.W0[body.names.indexOf(q)], has = (q) => body.names.includes(q), LAT = [1, 0, 0], FWD = [0, 0, 1];
    function dress(m, S) {
        if (!S.flesh) return m;
        const [wa, ws, ca, cs, sa, ss] = S.flesh, put = (q, M) => m.set(q, mul(M, W0(q))), P0 = (q) => W0(q).slice(9);
        for (const g of LR) {
            const a = `wattle_1_${g}`, b = `wattle_2_${g}`; if (!has(a)) continue;
            const J = mul(m.get('jaw'), inv(W0('jaw'))), sd = g === 'L' ? Math.max(ws, -7) : Math.min(ws, 7), M1 = mul(J, mul(about(LAT, wa * 0.55, P0(a)), about(FWD, sd * 0.6, P0(a))));      // (they hang on the jaw; never inward through the throat)
            put(a, M1); if (has(b)) put(b, mul(M1, mul(about(LAT, wa * 0.55, P0(b)), about(FWD, sd * 0.7, P0(b)))));
        }
        if (has('comb_1')) { const M1 = mul(m.info.head, mul(about(FWD, -cs * 0.45, P0('comb_1')), about(LAT, ca * 0.25, P0('comb_1')))); put('comb_1', M1); if (has('comb_2')) put('comb_2', mul(M1, mul(about(FWD, -cs * 0.9, P0('comb_2')), about(LAT, ca * 0.5, P0('comb_2'))))); }
        // the sickles sway behind the tail: their upper half more than their root
        if (sa !== undefined && has('sickle_1_L')) for (const g of LR) { const a = `sickle_1_${g}`, b = `sickle_2_${g}`, T1 = mul(m.get('pygostyle'), inv(W0('pygostyle'))), k = g === 'L' ? 1 : 0.86, M1 = mul(T1, mul(about(LAT, sa * 0.6 * k, P0(a)), about(FWD, -ss * 0.6 * k, P0(a)))); put(a, M1); put(b, mul(M1, mul(about(LAT, sa * 0.9 * k, P0(b)), about(FWD, -ss * 0.9 * k, P0(b))))); }
        return m;
    }
    // a lifted foot's toes never dip into the ground: where they would, the whole foot goes up by as much
    const TIP = LR.map((g) => body.legs[g].toes.filter((q) => q.front).map((q) => { const n = q.j[q.j.length - 1], p = W0(n).slice(9), F0 = body.legs[g].F, l = Math.hypot(p[0] - F0[0], p[2] - F0[2]); return { n, p: [p[0] + 0.22 * l * q.d[0], 0.5 * p[1], p[2] + 0.22 * l * q.d[2]], back: inv(W0(n)) }; }));
    function clear(S) {
        const free = LR.filter((g) => S.legs[g].foot[1] - S.info.floor > X.sole + 1.5 * X.u || (S.legs[g].palm ?? 0) > 0.05 || (S.legs[g].toes ?? 0) > 3); if (!free.length) return S;
        const m = body.whole(S, new Map()); let moved = false;
        for (const g of free) { let low = 1e9; for (const q of TIP[LR.indexOf(g)]) { const M = mul(m.get(q.n), q.back), y = (M[1] * q.p[0] + M[4] * q.p[1] + M[7] * q.p[2] + M[10]) / body.mm - S.info.floor; low = Math.min(low, y); } const d = (1.5 - (S.legs[g].dig ?? 0)) * X.u - low; if (d > 0) { S.legs[g].foot = [S.legs[g].foot[0], S.legs[g].foot[1] + d, S.legs[g].foot[2]]; moved = true; } }
        if (!moved) S.posed = m;                                                              // (nothing had to be lifted: this is her pose)
        return S;
    }
    const forget = (t) => { sw.length = Math.min(sw.length, Math.max(0, Math.floor(t / D2) - base)); };
    return {
        W, N, does, dress, body, X, at: (t, far = 0) => { if (far) { const S = bare(t); S.flesh = [S.head.pitch * 0.72, 0, 0, 0, 0, 0].slice(0, 2 * HANGS.length); return S; } const S = clear(bare(t)); S.flesh = flesh(t); return S; },          // (far: small on the picture: comb and wattles hang still)
        // a whole plan at once: [[t, speed, turn] | [t, { to: [x, z] mm, speed }] | [t, { word .. }]]
        plan(list) {
            const later = list.filter(([, a]) => typeof a === 'object' && WORDS.some((n) => n in a)).sort((a, b) => a[0] - b[0]);
            W.plan(list.filter((e) => !later.includes(e))); W.path.cmd.sort((a, b) => a.t - b.t);
            for (const [t, a] of later) stop(t, enlist(t, a));
            W.cut(0); sw.length = 0;
        },
        tell(t, word) { W.cut(t); forget(t); const q = enlist(t, word); if (q) { stop(t, q); W.cut(t); } else W.tell(t, word); },
        go(t, c) { forget(t); W.go(t, c); },
    };
}

// ================================================================================================================================ 6 THE ENGINE'S CASE: a glb whose extras.bestiary.motion.case is 'fowl'
export function fowlMotion(bones, seed, group, sp, opts = {}, record = null, ex = null) {
    const THREE = globalThis.THREE, own = ex?.body, root = bones.get('root');
    if (!record?.walk || !own || !root) return null;
    const names = [...bones.keys()].filter((n) => { let b = bones.get(n); while (b && b !== root) b = b.parent; return b === root; }), order = [], seen = new Set();
    const add = (b) => { if (bones.get(b.name) === b && !seen.has(b.name)) { seen.add(b.name); order.push(b.name); } for (const c of b.children) add(c); };
    add(root);
    const base = root.parent, up = new THREE.Matrix4(), M = new THREE.Matrix4(), W0 = [], parent = [];
    group.updateMatrixWorld(true); up.copy(base.matrixWorld).invert();
    for (const n of order) { const b = bones.get(n); M.multiplyMatrices(up, b.matrixWorld); W0.push(M.toArray()); let p = b.parent; while (p && p !== base && !(bones.get(p.name) === p && seen.has(p.name))) p = p.parent; parent.push(p && p !== base ? order.indexOf(p.name) : -1); }
    const body = makeBody({ ...own, names: order, parent, W0, mm: 0.001 }), L = makeFowl(record.walk, record.fowl, { seed, body }), W = L.W, N = L.N, pose = new Map(), size = () => group.scale.x || 1;
    const list = [...(opts.walk?.schedule || []).map(([t, v, w]) => (Array.isArray(v) ? [t, { to: v.map((q) => q * 1000), speed: w }] : [t, v, w || 0])), ...(opts.life?.schedule || [])];
    if (list.length) L.plan(list);
    const J = order.map((n) => bones.get(n)), P = new THREE.Matrix4(), Q = new THREE.Matrix4(), q = new THREE.Quaternion(), x = new THREE.Vector3(), one = new THREE.Vector3(), mats = order.map(() => new THREE.Matrix4()), shapes = [];
    let last = null, now = 0, host = null, after = null, thought = 0, tick = seed % 3;
    const side = order.map((n) => { const m = /^(.+)_([LR])$/.exec(n); return m && body.law.names.includes(m[1]) ? m[2] : null; }), kept = { L: '', R: '' };
    group.traverse((o) => { if (o.isMesh && o.morphTargetDictionary?.sleek !== undefined) shapes.push(o); });
    function take(S) {
        if (!S.wings?.L || !S.wings?.R) S = { ...S, wings: { L: { ...SHUT, ...(S.wings?.L ?? {}) }, R: { ...SHUT, ...(S.wings?.R ?? {}) } } };                             // (a pose from outside may say nothing of the wings: then they lie shut)
        const P_ = S.posed ?? body.whole(S, pose), still = {};
        L.dress(P_, S);
        for (const g of LR) { const w = S.wings[g], k = `${w.fold} ${w.up} ${w.fore} ${w.nose} ${w.hand} ${w.tips} ${w.open} ${w.sweep ?? 0} ${w.off?.[0] ?? 0} ${w.off?.[1] ?? 0}`; still[g] = k === kept[g]; kept[g] = k; }
        order.forEach((n, i) => {
            if (side[i] && still[side[i]]) return;                                             // (a wing that lies shut hangs on the chest as it hung)
            const m = P_.get(n), e = mats[i].elements;
            e[0] = m[0]; e[1] = m[1]; e[2] = m[2]; e[3] = 0; e[4] = m[3]; e[5] = m[4]; e[6] = m[5]; e[7] = 0; e[8] = m[6]; e[9] = m[7]; e[10] = m[8]; e[11] = 0; e[12] = m[9]; e[13] = m[10]; e[14] = m[11]; e[15] = 1;
            if (parent[i] < 0) Q.copy(mats[i]); else Q.multiplyMatrices(P.copy(mats[parent[i]]).invert(), mats[i]);
            Q.decompose(x, q, one); J[i].position.copy(x); J[i].quaternion.copy(q);
        });
        for (const o of shapes) { const D = o.morphTargetDictionary, I = o.morphTargetInfluences; I[D.sleek] = Math.max(S.sleek ?? 0, S.open ?? 0); if (D.open !== undefined) I[D.open] = S.open ?? 0; if (D.rouse !== undefined) I[D.rouse] = S.rouse ?? 0; if (D.mane !== undefined) I[D.mane] = S.mane ?? 0; }
        const air = host?.uniforms?.plumage?.air; if (air) air.value = S.open ?? 0;                      // (the sun comes through an open wing)
        group.updateMatrixWorld(true);
        return (last = S);
    }
    // a chick after its hen: every so often it looks where she is and runs there. Her place is a function of time, so its way is one too
    const think = (t) => { while (after && thought <= t) { const p = after.of(thought), me = W.path.at(thought), d = Math.hypot(p[0] - me.x, p[1] - me.z), near = after.near * 1000; if (d > near * 1.25) L.go(thought, { v: clamp((d - near) / 900, 0.12, after.fast), w: 0, to: [p[0], p[1]] }); else if (d < near && me.v > 0.02) L.go(thought, { v: 0, w: 0 }); thought += after.every; } };
    const motion = (t) => { now = t; think(t); const lev = host?.bodyCtl?.level ?? 0, every = lev > 2 ? 3 : lev > 1 ? 2 : 1; if (last && every > 1 && ++tick % every) return last; return take(L.at(t, lev > 0 ? 1 : 0)); };
    const ctl = {
        get now() { return now; }, set now(t) { now = t; },
        speed(v) { const c = W.path.cmd[W.path.cmd.length - 1]; L.go(now, { v, w: c.w || 0 }); }, turn(w) { L.go(now, { v: W.path.cmd[W.path.cmd.length - 1].v, w }); },
        walkTo(p, o = {}) { const a = Array.isArray(p) ? (p.length > 2 ? [p[0], p[2]] : p) : [p.x, p.z], l = group.worldToLocal(new THREE.Vector3(a[0], group.position.y, a[1])); L.go(now, { v: o.speed ?? N.usual ?? 0.4, w: 0, to: [l.x * 1000, l.z * 1000], face: o.face }); },
        setHeading(h) { const p = W.path.at(now); L.go(now, { v: 0, w: 0, to: [p.x, p.z], face: h / RAD }); }, moving: () => (last?.info.v ?? 0) > 0.03,
        place: () => { const p = W.path.at(now); return { x: p.x / 1000 * size(), z: p.z / 1000 * size(), heading: p.th, speed: p.v }; },
    };
    const say = (word) => { L.tell(now, word); return animal; };
    const animal = {
        peck: (n = 3, o = {}) => say({ peck: n, ...o }), scratch: (n = 1, o = {}) => say({ scratch: n, ...o }), drink: (n = 2, o = {}) => say({ drink: n, ...o }), preen: (what = 'wing', o = {}) => say({ preen: what, ...o }), shake: () => say({ shake: 1 }), stretch: (side = 'L') => say({ stretch: side }), flap: (n = 4) => say({ flap: n }), bathe: (s = 8) => say({ bathe: s }),
        brood: (on = true) => say({ brood: on }), sleep: (on = true) => say({ sleep: on }), perch: (o = {}) => say({ perch: 1, ...o }), call: (n = 3) => say({ call: n }), crow: () => say({ crow: 1 }),
        look: (yaw, pitch = 0, roll = 0) => say({ look: yaw == null ? null : [yaw, pitch, roll] }), tail: (o) => say({ tail: o }), bill: (k) => say({ bill: k }), lids: (k) => say({ lids: k }), blink: () => say({ blink: 1 }), rouse: (k) => say({ rouse: k }), wings: (o) => say({ wings: o }),
        follow(other, o = {}) {
            const path = other?.animal?.walk?.path ?? other?.walk?.path ?? other, g0 = other?.group, side = (o.side ?? 0) * 1000, back = (o.back ?? 0.1) * 1000, v = new THREE.Vector3();
            after = { near: o.near ?? 0.18, fast: o.fast ?? 1.1, every: o.every ?? 0.35, of(t) { const p = path.at(t), s = Math.sin(p.th), c = Math.cos(p.th), a = [p.x + side * c - back * s, p.z - side * s - back * c]; if (!g0) return a; g0.localToWorld(v.set(a[0] / 1000, 0, a[1] / 1000)); group.worldToLocal(v); return [v.x * 1000, v.z * 1000]; } };
            thought = now; return animal;
        },
        pose: (S) => take({ flesh: [((S.head?.pitch) ?? 0) * 0.72, 0, 0, 0], ...S }), state: () => last, at: (t) => L.at(t), record: N, walk: W,
    };
    return { motion, controls: ctl, animal, legs: LR, probe: () => (last ? LR.map((s, i) => ({ key: s, on: last.info.feet[i], x: last.legs[s].foot[0], y: last.legs[s].foot[1], z: last.legs[s].foot[2] })) : []), case: 'fowl', record: N, root, walk: W, body, life: L, mount(api) { host = api; api.plumage = (name, o = {}) => host.uniforms.plumage.fowl.set({ plumage: name, ...o }); } };
}
