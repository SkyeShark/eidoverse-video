// bird_flight.js: A BIRD IN THE AIR AND ON HIS PERCH: take-off, flapping, gliding, circling, landing, the wings folded away, and the small life of a sitting bird. Everything is a pure function of time once
// a plan is made (a frame reached by a jump is the frame reached step by step). ANOTHER BIRD ONLY NEEDS OTHER NUMBERS: they lie in the glb (extras.bestiary.flight) beside five clips:
//   close_wings  the wing's way from spread (key time 0) to closed (1), every quill on its own joint: the wing's one table; the beat, the glide and the folding all read it
//   soar, perch  the whole bird in the air (body level, the flight frame: hips at the origin, +z ahead, +y up, +x his left) and on a branch;   legs_hang, legs_reach  the legs in the air
//
//   api.flight.plan([ { sit: 1.4, look: [[0, 40, 5], [0.9, 0, 8]] }, { fly: { circle: { centre: [0, 0], radius: 9, height: 8, turns: 1 } }, to: { at: [0, 7, 9], heading: 1.57 } }, { sit: 3, shake: 1.2, foot: [1.6, 'L'] } ])
//   api.flight.at(t)            what he does at a time: { doing, speed, bank, climb, beat, height, ... }
//   api.fly(height) / api.land()   the old contract: he leaves his perch and circles over it, and comes back to it
//   wingRig(bones, table, side) alone moves ONE pair or one wing on any creature that wears them (worn_wings.js: folded, spread, beating)
// Points of a plan are in the frame of the group's parent (as walkTo's); `at` = the top of the branch between his feet, `heading` = where he looks, radians (0 = +z, + = toward +x).
import { makeWing, SHAPE, strokeAt, HELD, poseTail, TAIL_NAMES } from './wing_law.js';
const THREE = globalThis.THREE;
const RAD = Math.PI / 180, G = 9.81, RHO = 1.2;
const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), sm = (x) => { const u = clamp(x, 0, 1); return u * u * (3 - 2 * u); }, mix = (a, b, k) => a + (b - a) * k;
const step = (a, b, x) => sm((x - a) / (b - a)), wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), rot = (ax, a) => new THREE.Quaternion().setFromAxisAngle(ax, a);
const X = V(1, 0, 0), Y = V(0, 1, 0), Z = V(0, 0, 1);
function hash(i, s) { let x = (Math.imul(i | 0, 0x9E3779B1) ^ Math.imul((s | 0) + 11, 0x85EBCA77)) >>> 0; x ^= x >>> 16; x = Math.imul(x, 0x7FEB352D) >>> 0; x ^= x >>> 15; x = Math.imul(x, 0x846CA68B) >>> 0; x ^= x >>> 16; return (x >>> 8) / 16777216; }
// slow wandering, -1 .. 1, seeded
const wander = (t, f, s) => { const x = t * f, i = Math.floor(x), a = hash(i, s) * 2 - 1, b = hash(i + 1, s) * 2 - 1; return mix(a, b, sm(x - i)); };

// ================================================================================================ the numbers
// what a bird's file leaves out follows from his weight, span and wing area (the beat: m^3/8 g^1/2 b^-23/24 S^-1/3 rho^-3/8)
export function flightNumbers(F = {}) {
    const m = F.mass ?? 1.0, b = F.span ?? 1.1, S = F.area ?? 0.2, f = Math.pow(m, 0.375) * Math.sqrt(G) * Math.pow(b, -23 / 24) * Math.pow(S, -1 / 3) * Math.pow(RHO, -0.375);
    const vs = Math.sqrt(2 * m * G / (RHO * S * (F.glide?.cl_max ?? 1.6))), size = Math.cbrt(m);
    return { mass: m, span: b, area: S, ...F, beat: { launch: 1.12 * f, cruise: 0.92 * f, brake: 1.2 * f, ...F.beat }, glide: { speed: 1.5 * vs, slowest: vs, ratio: 10, cl_max: 1.6, ...F.glide }, thrust: { launch: 6.6, cruise: 2.6, ...F.thrust }, brake: { cd: 1.35, ...F.brake },
        bank: { circle: 30, most: 48, ...F.bank }, push: { speed: 2.3 * Math.sqrt(size), up: 24, reach: 0.105 * size, ...F.push }, touch: { speed: 2.5 * Math.sqrt(size), pitch: 56, ...F.touch }, tail: { closed: 5, glide: 20, circle: 46, beat: 40, brake: 110, ...F.tail }, heave: { slow: 0.02, fast: 0.011, ...F.heave } };
}

// the keys of one beat (nine or any number of moments, evenly in time) read at p turns: a smooth closed curve through them
function beatAt(K, p, out = {}) {
    for (const k in K) {
        const a = K[k], n = a.length, x = (p - Math.floor(p)) * n, i = Math.floor(x), f = x - i, y0 = a[(i + n - 1) % n], y1 = a[i % n], y2 = a[(i + 1) % n], y3 = a[(i + 2) % n];
        out[k] = y1 + 0.5 * f * (y2 - y0 + f * (2 * y0 - 5 * y1 + 4 * y2 - y3 + f * (3 * (y1 - y2) + y3 - y0)));
    }
    return out;
}
const blend = (a, b, k) => { const o = {}; for (const n in a) o[n] = mix(a[n], b[n] ?? 0, k); for (const n in b) if (!(n in a)) o[n] = b[n] * k; return o; };

// ================================================================================================ one wing
// table: { joints: { 'humerus': { q: [Quaternion ..], p: [Vector3 ..] } .. } } sampled evenly from spread to closed; axes: the body's own directions in each arm joint's parent, the wing spread
// a wing that is one surface (wing_law.js): the law gives every joint's place and turn in the bird's flight frame, the right wing is the left one's mirror; the same words as below
function surfaceRig(bones, table, side) {
    const { law, base } = table, sg = side === 'L' ? 1 : -1, J = law.names.map((n) => ({ b: bones.get(`${n}_${side}`), K: base.get(`${n}_${side}`), up: table.up?.get(`${n}_${side}`) ?? -1, at: null })), F = law.names.map(() => new Float64Array(12)), M = new THREE.Matrix4(), one = V(1, 1, 1);
    for (const j of J) if (j.up >= 0) J[j.up].at = new THREE.Matrix4();
    return (w) => {
        law.pose(w, F);
        for (let i = 0; i < J.length; i++) {
            const { b, K, up, at } = J[i], f = F[i]; if (!b) continue;                                // (mirrored: x turned round for every axis and the place, then the across axis turned round to keep the hand)
            M.set(sg * f[0], sg * f[3], f[6], sg * f[9] * 1e-3, f[1], f[4], sg * f[7], f[10] * 1e-3, f[2], f[5], sg * f[8], f[11] * 1e-3, 0, 0, 0, 1);
            if (at) at.copy(M).invert();
            M.premultiply(up >= 0 ? J[up].at : K);
            M.decompose(b.position, b.quaternion, one);
        }
    };
}
export function wingRig(bones, table, side) {
    if (table.law) return surfaceRig(bones, table, side);
    const sg = side === 'L' ? 1 : -1, J = [];
    for (const [n, k] of Object.entries(table.joints)) if (n.endsWith('_' + side) && bones.get(n)) J.push({ n: n.slice(0, -2), b: bones.get(n), ...k });
    const by = Object.fromEntries(J.map((j) => [j.n, j])), ax = table.axes, q = new THREE.Quaternion(), r = new THREE.Quaternion();
    const P = [];
    for (let i = 1; i <= 10; i++) if (by[`P${i}`]) P.push({ i, k: (i - 1) / 9, a: by[`P${i}`], b: by[`P${i}b`], aft: table.aft[`P${i}`] ?? 0 });
    const S = J.filter((j) => /^S\d+$/.test(j.n)), A = J.filter((j) => /^A\d$/.test(j.n));
    const turn = (n, up, fore, nose) => { const a = ax[`${n}_${side}`]; if (!a || !by[n]) return; q.setFromAxisAngle(a.z, sg * up * RAD).multiply(r.setFromAxisAngle(a.y, -sg * fore * RAD)).multiply(r.setFromAxisAngle(a.x, nose * RAD)); by[n].b.quaternion.premultiply(q); };
    const inner = aftOf(P, 1);
    // w: up, fore, nose (the whole wing at the shoulder, degrees), fold (0 spread .. 1 closed), hand (its lift against the arm), tips (how far the air bends the fingers up), open (their fan), alula (0..1), split (how far the quills turn on their own axis)
    return (w) => {
        const x = clamp(w.fold ?? 0, 0, 1) * (table.n - 1), i = Math.min(Math.floor(x), table.n - 2), f = x - i, shut = sm((clamp(w.fold ?? 0, 0, 1) - 0.55) / 0.45), free = 1 - shut;
        for (const j of J) { j.b.quaternion.copy(j.q[i]).slerp(j.q[i + 1], f); j.b.position.lerpVectors(j.p[i], j.p[i + 1], f); }
        const hand = (w.hand ?? 0), up = (w.up ?? 0), tips = (w.tips ?? 0) * free;
        turn('humerus', up, w.fore ?? 0, w.nose ?? 0);
        turn('scapulars', clamp(up, -40, 60) * 0.42 * free, 0, 0);
        turn('forearm', hand * 0.22, 0, (w.nose ?? 0) * 0.10);
        turn('hand', hand * 0.78, (w.handfore ?? 0), (w.nose ?? 0) * 0.28);
        turn('digit2', hand * 0.12 + tips * 0.10, 0, 0);
        if (w.alula) turn('alula', 9 * w.alula, 7 * w.alula, -4 * w.alula);                          // (the thumb's little feathers stand up a finger's breadth, no more)
        for (const p of P) {
            const o = (1 - (w.open ?? 1)) * free * (inner - p.aft) * 0.92, t = tips / 20;
            p.a.b.quaternion.multiply(q.setFromAxisAngle(Y, sg * o * RAD)).multiply(q.setFromAxisAngle(Z, (1 + 6 * p.k) * t * RAD));
            if (w.split) p.a.b.quaternion.multiply(q.setFromAxisAngle(X, sg * w.split * (0.3 + p.k) * free * RAD));
            if (p.b) p.b.b.quaternion.multiply(q.setFromAxisAngle(Z, (4 + 13 * p.k) * t * (1 + 0.10 * (w.flutter ?? 0) * Math.sin(3 * p.i)) * RAD));
        }
        for (const j of S) j.b.quaternion.multiply(q.setFromAxisAngle(Z, 0.16 * tips * RAD));
    };
}
const aftOf = (P, i) => P.find((p) => p.i === i)?.aft ?? 68;

// ================================================================================================ the whole bird's joints
function readClip(c) {
    const m = new Map();
    for (const tr of c.tracks) {
        const cut = tr.name.lastIndexOf('.'), n = tr.name.slice(0, cut), e = m.get(n) || {};
        if (tr.name.slice(cut + 1) === 'quaternion') e.q = tr; else if (tr.name.slice(cut + 1) === 'position') e.p = tr;
        m.set(n, e);
    }
    return m;
}
// the joints of a file as they rest: order (parents first), who hangs on whom, the clips by joint; world(at, base) = every joint's place for given local ones
function readRest(gltf, bones) {
    const rest = new Map(), order = [], parent = new Map(), clip = {};
    for (const [n, b] of bones) rest.set(n, { q: b.quaternion.clone(), p: b.position.clone() });
    const seen = (b) => { if (rest.has(b.name) && !order.includes(b.name)) { if (b.parent && rest.has(b.parent.name)) seen(b.parent); order.push(b.name); parent.set(b.name, rest.has(b.parent?.name) ? b.parent.name : null); } };
    for (const [, b] of bones) seen(b);
    for (const c of gltf.animations || []) clip[c.name] = readClip(c);
    const world = (at) => { const W = new Map(), s = V(1, 1, 1); for (const n of order) { const l = at.get(n), M = new THREE.Matrix4().compose(l.p, l.q, s), p = parent.get(n); W.set(n, p ? M.premultiply(W.get(p)) : M); } return W; };
    return { rest, order, parent, clip, world };
}
// THE WING'S ONE TABLE for wingRig: every wing joint on its way from spread to closed (17 stations of the clip), the body's three directions in each arm joint's parent, how far aft each hand feather points. `spread` = the other joints' local
// places with the body level (what the wing hangs on)
export function wingTable(R, foldClip, spread, shape) {
    if (R.rest.has('web_1_L')) {                                                                // the wing as one surface: no table, a law; what its joints hang on, spread, body level
        const law = makeWing({ ...SHAPE, ...(shape || {}) }), W = R.world(spread), base = new Map(), up = new Map();      // (up: the arm's bones hang on each other; nothing is carried by them, but what is hung on the wing rides them)
        for (const s of 'LR') for (const n of law.names) { const j = `${n}_${s}`, p = R.parent.get(j); if (!p) continue; base.set(j, W.get(p).clone().invert()); if (p.endsWith('_' + s) && law.names.includes(p.slice(0, -2))) up.set(j, law.names.indexOf(p.slice(0, -2))); }
        return { law, base, up };
    }
    const { rest, order, parent, world } = R, FC = R.clip[foldClip], isWing = (n) => /^(scapula|scapulars|humerus|forearm|hand|digit2|alula)_[LR]$|^[PSTA]\d+b?_[LR]$/.test(n), N = 17, joints = {};
    for (const n of order) if (isWing(n)) {
        const e = FC.get(n) || {}, r = rest.get(n), q = [], p = [];
        for (let i = 0; i < N; i++) {
            const at = (tr, size, mk, def) => { if (!tr) return def.clone(); const T = tr.times, t = i / (N - 1) * T[T.length - 1]; let k = 0; while (k < T.length - 2 && T[k + 1] < t) k++; const f = T.length > 1 ? clamp((t - T[k]) / (T[k + 1] - T[k]), 0, 1) : 0, a = mk().fromArray(tr.values, k * size), b = mk().fromArray(tr.values, Math.min(k + 1, T.length - 1) * size); return size === 4 ? a.slerp(b, f) : a.lerp(b, f); };
            q.push(at(e.q, 4, () => new THREE.Quaternion(), r.q)); p.push(at(e.p, 3, () => V(), r.p));
        }
        joints[n] = { q, p };
    }
    spread = new Map(spread);
    for (const n in joints) spread.set(n, { q: joints[n].q[0], p: joints[n].p[0] });
    const Wo = world(spread), axes = {}, aft = {}, qi = new THREE.Quaternion();
    for (const s of 'LR') {
        for (const n of ['humerus', 'forearm', 'hand', 'digit2', 'alula', 'scapulars']) { const j = `${n}_${s}`; if (!parent.get(j)) continue; qi.setFromRotationMatrix(Wo.get(parent.get(j))).invert(); axes[j] = { x: X.clone().applyQuaternion(qi), y: Y.clone().applyQuaternion(qi), z: Z.clone().applyQuaternion(qi) }; }
    }
    for (let i = 1; i <= 10; i++) { const M = Wo.get(`P${i}_L`); if (M) { const d = V().setFromMatrixColumn(M, 0); aft[`P${i}`] = Math.atan2(-d.z, d.x) / RAD; } }
    return { n: N, joints, axes, aft };
}
export function birdRig(gltf, bones, F) {
    const R = readRest(gltf, bones), { rest, order, parent, clip, world } = R, C = { fold: 'close_wings', open: 'soar', sit: 'perch', hang: 'legs_hang', reach: 'legs_reach', eyes: 'eyes_shut', bill: 'bill_open', ...F.clips }, qi = new THREE.Quaternion();
    const one = (name) => { const m = clip[name], o = new Map(); for (const [n, r] of rest) { const e = m?.get(n); o.set(n, { q: e?.q ? new THREE.Quaternion().fromArray(e.q.values, 0) : r.q, p: e?.p ? new THREE.Vector3().fromArray(e.p.values, 0) : r.p }); } return o; };
    const pose = { open: one(C.open), sit: one(C.sit), hang: one(C.hang), reach: one(C.reach), ...(clip[C.eyes] ? { eyes: one(C.eyes) } : {}), ...(clip[C.bill] ? { bill: one(C.bill) } : {}) }, table = wingTable(R, C.fold, pose.open, F.wing);
    // ---- the body in the flight frame: the root's place when hips stand at the origin and the body is level; and as he sits
    const Wa = world(pose.open), Ws = world(pose.sit), rootAt = Wa.get('root'), sitBody = new THREE.Matrix4().multiplyMatrices(Ws.get('root'), rootAt.clone().invert());
    const axOf = (n, W) => { qi.setFromRotationMatrix(W.get(parent.get(n))).invert(); return { x: X.clone().applyQuaternion(qi), y: Y.clone().applyQuaternion(qi), z: Z.clone().applyQuaternion(qi) }; };
    const tailAx = Object.fromEntries(['caudal_0', 'caudal_1', 'pygostyle'].filter((n) => bones.get(n)).map((n) => [n, axOf(n, Wa)])), rectAx = bones.get('rectrix_1_L') ? axOf('rectrix_1_L', Wa).y : Y;
    const rect = [...bones.keys()].map((n) => /^rectrix_(\d+)_([LR])$/.exec(n)).filter(Boolean).map((m) => ({ n: m[0], i: +m[1], sg: m[2] === 'L' ? 1 : -1 })), nr = Math.max(1, ...rect.map((r) => r.i));
    const tailUp = table.law && bones.get('caudal_0') ? new Map(TAIL_NAMES.map((n) => [n, parent.get(n)])) : null, tailBase = tailUp && Wa.get(tailUp.get('caudal_0')).clone().invert();       // the tail by its law: every joint's place in the flight frame, seen from the one it hangs on
    return { rest, order, parent, pose, world, table, tailUp, tailBase, rootAt, sitBody, sitWorld: Ws, airWorld: Wa, tailAx, rectAx, rect, nr, clip };
}

// ================================================================================================ ways through the air
// the shortest way on the ground from (x, z, heading) to another one with turns no tighter than R (straights and arcs: Dubins); -> [[length, turn per metre], ..]. Heading h: +z is 0, + toward +x (his left)
export function shortestWay(a, b, R) {
    const dx = b.z - a.z, dy = b.x - a.x, D = Math.hypot(dx, dy) / R, th = Math.atan2(dy, dx), m2 = (x) => { x %= 2 * Math.PI; return x < 0 ? x + 2 * Math.PI : x; }, al = m2(a.h - th), be = m2(b.h - th), sa = Math.sin(al), sb = Math.sin(be), ca = Math.cos(al), cb = Math.cos(be), c = Math.cos(al - be);
    const W = [], put = (t, p, q, s) => { if ([t, p, q].every(Number.isFinite)) W.push({ L: t + p + q, s: [[t, s[0]], [p, s[1]], [q, s[2]]] }); };
    let T = 2 + D * D - 2 * c + 2 * D * (sa - sb), u;
    if (T >= 0) { u = Math.atan2(cb - ca, D + sa - sb); put(m2(-al + u), Math.sqrt(T), m2(be - u), [1, 0, 1]); }
    T = 2 + D * D - 2 * c + 2 * D * (sb - sa);
    if (T >= 0) { u = Math.atan2(ca - cb, D - sa + sb); put(m2(al - u), Math.sqrt(T), m2(-be + u), [-1, 0, -1]); }
    T = -2 + D * D + 2 * c + 2 * D * (sa + sb);
    if (T >= 0) { const p = Math.sqrt(T); u = Math.atan2(-ca - cb, D + sa + sb) - Math.atan2(-2, p); put(m2(-al + u), p, m2(-m2(be) + u), [1, 0, -1]); }
    T = -2 + D * D + 2 * c - 2 * D * (sa + sb);
    if (T >= 0) { const p = Math.sqrt(T); u = Math.atan2(ca + cb, D - sa - sb) - Math.atan2(2, p); put(m2(al - u), p, m2(be - u), [-1, 0, 1]); }
    W.sort((p, q) => p.L - q.L);
    return W[0].s.map(([l, k]) => [l * R, k / R]);
}
function walkWay(a, segs, ds, out) {
    let { x, z, h } = a;
    for (const [L, k] of segs) { const n = Math.max(1, Math.round(L / ds)); if (L < 1e-6) continue; const d = L / n; for (let i = 0; i < n; i++) { const hm = h + 0.5 * k * d; x += Math.sin(hm) * d; z += Math.cos(hm) * d; h += k * d; out.push([x, z]); } }
    return { x, z, h };
}
// a line drawn soft: the mean over a bell of width s (metres), its two ends kept (the line goes on beyond them, mirrored through the end)
function soften(P, s, ds) {
    const n = P.length, w = Math.ceil(3 * s / ds), k = [], o = [];
    let sum = 0;
    for (let i = -w; i <= w; i++) { const v = Math.exp(-0.5 * (i * ds / s) ** 2); k.push(v); sum += v; }
    const at = (i, c) => (i < 0 ? 2 * P[0][c] - P[Math.min(n - 1, -i)][c] : i >= n ? 2 * P[n - 1][c] - P[Math.max(0, 2 * (n - 1) - i)][c] : P[i][c]);
    for (let i = 0; i < n; i++) { const r = new Array(P[0].length).fill(0); for (let j = -w; j <= w; j++) for (let c = 0; c < r.length; c++) r[c] += k[j + w] * at(i + j, c); o.push(r.map((v) => v / sum)); }
    return o;
}
function resample(P, ds) {
    const S = [0];
    for (let i = 1; i < P.length; i++) S.push(S[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
    const L = S[S.length - 1], n = Math.max(2, Math.round(L / ds)), o = [];
    for (let i = 0, j = 0; i <= n; i++) { const s = L * i / n; while (j < P.length - 2 && S[j + 1] < s) j++; const f = (s - S[j]) / Math.max(1e-9, S[j + 1] - S[j]); o.push([mix(P[j][0], P[j + 1][0], f), mix(P[j][1], P[j + 1][1], f)]); }
    return { P: o, ds: L / n, L };
}
// heights along the way through (s, y) with slopes where given: cubic pieces without overshoot between them
function heights(pts) {
    const n = pts.length, d = [], m = [];
    for (let i = 0; i < n - 1; i++) d.push((pts[i + 1][1] - pts[i][1]) / Math.max(1e-6, pts[i + 1][0] - pts[i][0]));
    for (let i = 0; i < n; i++) m.push(pts[i][2] ?? (i === 0 ? d[0] : i === n - 1 ? d[n - 2] : d[i - 1] * d[i] <= 0 ? 0 : 2 / (1 / d[i - 1] + 1 / d[i])));
    return (s) => { let i = 0; while (i < n - 2 && pts[i + 1][0] < s) i++; const h = pts[i + 1][0] - pts[i][0], t = clamp((s - pts[i][0]) / h, 0, 1), t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * pts[i][1] + (t3 - 2 * t2 + t) * h * m[i] + (-2 * t3 + 3 * t2) * pts[i + 1][1] + (t3 - t2) * h * m[i + 1]; };
}

// ONE FLIGHT from a start { p (Vector3, the hips), h, v (m/s), y1 (slope) } to a perch's touch point { p, h, y1 }: the way, the speed (weight, drag, thrust, brake: integrated), the beats, bank and pitch. Metres and seconds from the lift-off
export function planFlight(N, from, to, via = {}, seed = 1) {
    const w = via.circle, ds = (w?.turns ?? 1) > 2 ? 0.12 : 0.04,                                               // (long circling is worked out three times coarser: ten milliseconds)
        pts = [[from.p.x, from.p.z]], Rmin = via.tightest ?? N.glide.speed ** 2 / (G * Math.tan(N.bank.most * RAD)) * 0.80, dir = (h, d, a) => ({ x: a.x + Math.sin(h) * d, z: a.z + Math.cos(h) * d, h });
    const A = dir(from.h, via.runOut ?? 1.6, from.p), B = dir(to.h, -(via.runIn ?? 3.2), to.p);
    walkWay({ x: from.p.x, z: from.p.z, h: from.h }, [[via.runOut ?? 1.6, 0]], ds, pts);
    let sIn = 0, sOut = 0;
    const len = (P) => { let l = 0; for (let i = 1; i < P.length; i++) l += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); return l; };
    if (w) {
        const c = { x: w.centre[0], z: w.centre[1] }, way = w.way === 'right' ? -1 : 1, on = (a) => ({ x: c.x + Math.sin(a) * w.radius, z: c.z + Math.cos(a) * w.radius, h: a + way * Math.PI / 2 }), total = (s) => s.reduce((q, [l]) => q + l, 0);
        const R = Math.min(Rmin, w.radius);
        let a0 = null, b0 = null, best = 1e9;
        for (let i = 0; i < 180; i++) { const p = on(i * 2 * Math.PI / 180), s = shortestWay(A, p, R), l = total(s); if (l < best) { best = l; a0 = { a: i * 2 * Math.PI / 180, s, p }; } }
        best = 1e9;
        for (let i = 0; i < 180; i++) { const g = i * 2 * Math.PI / 180, p = on(a0.a + way * g), s = shortestWay(p, B, R), l = total(s) + 0.02 * g; if (l < best) { best = l; b0 = { g, s }; } }
        const turns = w.turns ?? 1;
        let g = b0.g;
        const swept = (s) => way * s.reduce((q, [l, k]) => q + l * k, 0);                                     // (how far round the ways in and out already carry him)
        while (g + swept(a0.s) + swept(b0.s) < 2 * Math.PI * (turns - 0.5)) g += 2 * Math.PI;
        let e = walkWay(A, a0.s, ds, pts);
        sIn = len(pts);
        e = walkWay(a0.p, [[g * w.radius, way / w.radius]], ds, pts);
        sOut = len(pts);
        walkWay(e, b0.s, ds, pts);
    } else walkWay(A, shortestWay(A, B, Rmin), ds, pts);
    walkWay(B, [[via.runIn ?? 3.2, 0]], ds, pts);
    const soft = via.soft ?? 0.9, R1 = resample(pts, ds), R2 = resample(soften(R1.P, soft, R1.ds), ds), H = R2.P, n = H.length, d = R2.ds, S = R2.L;
    const kS = S / len(pts); sIn *= kS; sOut *= kS;
    // height
    const y0 = from.p.y, yE = to.p.y, top = w ? w.height : via.height ?? Math.max(y0, yE) + 0.8, dip = via.dip ?? 0.35, up = w?.climb ?? 0, sw = via.swoop ?? 1.0;
    const hp = [[0, y0, from.y1 ?? 0.3]];
    if (from.v < 5) hp.push([Math.min(3.4, S * 0.12), y0 - dip, 0]);
    if (w) { hp.push([Math.max(sIn, Math.min(S * 0.30, Math.max(18, Math.abs(top - y0) / 0.20 + 5))), top, up]);                       // (he climbs one in five at most)
        const sD = Math.min(sOut, S - (via.descend ?? 1.7 * N.glide.speed)); if (sD > hp[hp.length - 1][0] + 3) hp.push([sD, top + up * (sD - hp[hp.length - 1][0]), null]); }
    else if (S > 14) hp.push([S * 0.45, top, 0]);
    hp.push([S - (via.scoop ?? 3.4), yE - sw, 0], [S, yE, to.y1 ?? 0.55]);
    const hy = heights(hp.map((q) => (q[2] == null ? [q[0], q[1]] : q))), Yv = soften(Array.from({ length: n }, (_, i) => [hy(i * d)]), 0.35, d).map((q) => q[0]);
    const pos = (s, o) => { const x = clamp(s / d, 0, n - 1.0001), i = Math.floor(x), f = x - i; o.set(mix(H[i][0], H[i + 1][0], f), mix(Yv[i], Yv[i + 1], f), mix(H[i][1], H[i + 1][1], f)); return o; };
    const hd = [], ka = [], ga = [];
    for (let i = 0; i < n; i++) { const a = Math.max(0, i - 2), b = Math.min(n - 1, i + 2); let h = Math.atan2(H[b][0] - H[a][0], H[b][1] - H[a][1]); if (i) h = hd[i - 1] + wrap(h - hd[i - 1]); hd.push(h); ga.push(Math.atan2(Yv[b] - Yv[a], (b - a) * d)); }
    for (let i = 0; i < n; i++) { const a = Math.max(0, i - 3), b = Math.min(n - 1, i + 3); ka.push((hd[b] - hd[a]) / ((b - a) * d)); }
    const on = (A_, s) => { const x = clamp(s / d, 0, n - 1.0001), i = Math.floor(x); return mix(A_[i], A_[i + 1], x - i); };
    // ---- the speed. A gliding wing: drag = g / (2 ratio) ((v / v*)^2 + n^2 (v* / v)^2); the brake sets wings and tail against the air
    const dt = 1 / 240, vB = N.glide.speed, lo = via.slow ?? vB * 0.86, hi = via.fast ?? vB * 1.03, wind = via.lift ?? (w ? w.lift ?? 0.5 : 0);
    let kept = null;                                                                                          // (where the search for the braking point begins: everything before it is flown once)
    const a0_ = Math.max(S * 0.5, S - 60), fly = (sb, keep) => {
        let s = 0, v = from.v, t = 0, flap = true, run = 0;
        if (kept && !keep) ({ s, v, t, flap, run } = kept);
        const L = [];
        while (s < S && t < 1200) {
            if (!kept && s >= a0_) kept = { s, v, t, flap, run };
            const g = on(ga, s), k = on(ka, s), nn = Math.hypot(v * v * k / G, Math.cos(g)), slow = 1 - step(3.5, 7.5, v), br = s > sb ? step(0, 0.30, (s - sb) / Math.max(v, 1)) : 0;
            if (s > sb) flap = false; else if (flap) { if (v > hi && run > (via.least ?? 3)) { flap = false; run = 0; } } else if (v < lo && S - s > (via.glideIn ?? 2.4 * vB)) { flap = true; run = 0; }              // (the last stretch is glided)
            const f = mix(N.beat.cruise, N.beat.launch, slow);
            if (flap) run += f * dt;
            const T = flap ? mix(N.thrust.cruise, N.thrust.launch, slow) : 0, D = G / (2 * N.glide.ratio) * ((v / vB) ** 2 + nn * nn * (vB / Math.max(v, 2)) ** 2) * (v < 4 ? v / 4 : 1), rise = s < sb ? wind * step(sIn - 3, sIn + 3, s) * (1 - step(sOut - 2, sOut + 4, s)) : 0;
            const a = T - D - G * (Math.sin(g) - rise / Math.max(v, 3)) - br * 0.5 * RHO * v * v * N.area * N.brake.cd / N.mass;
            if (keep) L.push([s, v, flap ? 1 : 0, br, nn]);
            v = Math.max(1.6, v + a * dt); s += v * dt; t += dt;
        }
        return { v, t, L };
    };
    let a = a0_, b = S - 0.3;
    for (let i = 0; i < 26; i++) { const m = 0.5 * (a + b); if (fly(m).v > (to.v ?? N.touch.speed)) b = m; else a = m; }
    const F = fly(0.5 * (a + b), true), nt = F.L.length, T = (nt - 1) * dt, tb = F.L.findIndex((q) => q[3] > 0) * dt;
    // ---- the beats: runs of whole beats; the first starts with the wings at the top, a later one rises out of the glide and ends in it
    const runs = [];
    for (let i = 0, on_ = false, r = null; i <= nt; i++) { const f = i < nt && F.L[i][2] > 0; if (f && !on_) { r = { t0: i * dt }; on_ = true; } if (!f && on_) { r.t1 = i * dt; runs.push(r); on_ = false; } }
    const beatsOf = [];
    runs.forEach((r, i) => {
        const v = F.L[Math.min(nt - 1, Math.round(0.5 * (r.t0 + r.t1) / dt))][1], first = i === 0 && from.v < 5, p0 = first ? 0.0 : 0.80, f0 = first ? N.beat.launch : mix(N.beat.cruise, N.beat.launch, 1 - step(3.5, 7.5, v)), f1 = first ? N.beat.cruise : f0;
        const m = Math.max(first ? 3 : 2, Math.round((r.t1 - r.t0) * 0.5 * (f0 + f1))), pe = m + 0.34, len_ = (pe - p0) / (0.5 * (f0 + f1));
        beatsOf.push({ t0: r.t0, t1: r.t0 + len_, p0, pe, f0, f1, first, size: first ? 1 : 0.78 + 0.12 * hash(i, seed) });
    });
    // the last beats, wings set against the air: they end at the touch with the wings high
    const nb = via.brakes ?? 3, tB = T - (nb + 0.12) / N.beat.brake;
    for (const q of beatsOf) if (q.t1 > tB) { q.t1 = Math.max(q.t0 + 0.05, tB); }
    beatsOf.push({ t0: tB, t1: T + 0.16, p0: -0.12, pe: nb, f0: N.beat.brake, f1: N.beat.brake, brake: true, size: 0.90 });
    // ---- bank and pitch, smooth in time
    const HB = T > 30 ? 60 : 120, M = Math.ceil(T * HB) + 1, raw = [], fl = [];
    const sv = (t) => { const x = clamp(t / dt, 0, nt - 1.0001), i = Math.floor(x), f = x - i; return [mix(F.L[i][0], F.L[i + 1][0], f), mix(F.L[i][1], F.L[i + 1][1], f), mix(F.L[i][3], F.L[i + 1][3], f)]; };
    for (let i = 0; i < M; i++) { const [s, v, br] = sv(i / HB), g = on(ga, s), sl = 1 - step(3, 8.5, v); raw.push([clamp(Math.atan(v * v * on(ka, s) / (G * Math.cos(g))), -1.2, 1.2) * (1 - br), g + (3 + 11 * sl) * RAD * (1 - br) + br * 24 * RAD]); }
    const sb_ = soften(raw.map((q) => [q[0]]), 0.17, 1 / HB), sp_ = soften(raw.map((q) => [q[1]]), 0.07, 1 / HB);
    for (let i = 0; i < M; i++) fl.push([sb_[i][0], mix(sp_[i][0], N.touch.pitch * RAD, step(T - 0.42, T - 0.02, i / HB))]);
    const p1 = V(), p2 = V();
    return {
        T, S, v1: F.v, tBrake: tb, sIn, sOut, beats: beatsOf, tIn: F.L.findIndex((q) => q[0] > sIn) * dt, tOut: F.L.findIndex((q) => q[0] > sOut) * dt,
        at(t, o) {
            const [s, v, br] = sv(clamp(t, 0, T)), x = clamp(t * HB, 0, M - 1.0001), i = Math.floor(x), f = x - i;
            pos(s, o.p);
            o.h = on(hd, s); o.v = v; o.climb = on(ga, s); o.bank = mix(fl[i][0], fl[i + 1][0], f); o.pitch = mix(fl[i][1], fl[i + 1][1], f); o.brake = br; o.s = s; o.turn = on(ka, s) * v;
            return o;
        },
        velocity(t) { const e = 0.0125; pos(sv(clamp(t + e, 0, T))[0], p1); pos(sv(clamp(t - e, 0, T))[0], p2); return p1.sub(p2).divideScalar(clamp(t + e, 0, T) - clamp(t - e, 0, T)).clone(); },
        beatAt(t) { for (let i = beatsOf.length - 1; i >= 0; i--) { const q = beatsOf[i]; if (t >= q.t0 - 1e-9 && t <= q.t1 + 1e-9) { const u = t - q.t0, L_ = q.t1 - q.t0, p = q.p0 + q.f0 * u + 0.5 * (q.f1 - q.f0) * u * u / Math.max(L_, 1e-6), k = q.brake ? sm(u / 0.10) : (q.first ? 1 : sm((p - q.p0) / 0.22)) * (1 - sm((p - (q.pe - 0.36)) / 0.36)); return { p, k: k * q.size, run: q }; } } return { p: 0, k: 0, run: null }; },
    };
}

// ================================================================================================ the bird
export function mountFlight(api, gltf, bones, group, opts = {}) {
    const rec = gltf.userData?.bestiary?.flight;
    if (!rec) return null;
    const N = flightNumbers({ ...rec, ...(opts.flight || {}) }), rig = birdRig(gltf, bones, N), seed = opts.seed ?? 1, root = bones.get('root'), wings = ['L', 'R'].map((s) => wingRig(bones, rig.table, s)), B = (n) => bones.get(n), size = () => group.scale.x || 1;
    const sit0 = { p: V().setFromMatrixPosition(rig.sitBody), pitch: N.sit?.pitch != null ? N.sit.pitch * RAD : 66 * RAD }, foot0 = V(...(N.foot || [0.027, 0.0105, 0.042]));
    // ---------------------------------------------------------------------------------------- the plan: things to do one after the other
    let acts = [{ kind: 'sit', t0: -1e9, t1: Infinity, at: V(), h: 0, o: {} }];
    const toLocal = (p) => { group.updateMatrix(); return V(...p).applyMatrix4(group.matrix.clone().invert()); }, headLocal = (h) => { const d = V(Math.sin(h), 0, Math.cos(h)).applyQuaternion(group.quaternion.clone().invert()); return Math.atan2(d.x, d.z); };
    const PRE = 0.62, S_ = N.push;                                                     // how long before the lift-off he makes ready
    // hips at the lift-off and at the touch, about a perch { at, h }
    const local = (P, x, y, z, o = V()) => o.set(x, y, z).applyAxisAngle(Y, P.h).add(P.at);
    const crouch = { z: 0.034, y: -0.030, pitch: 30 * RAD }, dirU = { z: Math.cos(S_.up * RAD), y: Math.sin(S_.up * RAD) };
    const offAt = (P) => local(P, sit0.p.x, sit0.p.y + crouch.y + dirU.y * S_.reach, sit0.p.z + crouch.z + dirU.z * S_.reach), legL = 0.200;
    const touchAt = (P) => { const a = 58 * RAD; return local(P, 0, foot0.y + legL * Math.sin(a), foot0.z - legL * Math.cos(a)); };
    function plan(list, t0 = 0) {
        const out = [];
        let t = t0, P = { at: V(), h: 0 };
        for (const a of list) {
            if (a.sit != null) {
                if (a.at) P = { at: toLocal(a.at), h: headLocal(a.heading ?? 0) };
                out.push({ kind: 'sit', t0: t, t1: t + a.sit, at: P.at, h: P.h, o: a });
                t += a.sit;
            } else {
                const to = a.to ? { at: toLocal(a.to.at), h: headLocal(a.to.heading ?? 0) } : P, via = { ...(a.fly === true ? {} : a.fly) };
                if (via.circle) { const c = toLocal([via.circle.centre[0], via.circle.height ?? 0, via.circle.centre[1]]); via.circle = { ...via.circle, centre: [c.x, c.z], height: c.y, radius: via.circle.radius / size() }; }
                const f = planFlight(N, { p: offAt(P), h: P.h + (via.off ?? 0) * RAD, v: S_.speed, y1: Math.tan(S_.up * RAD) }, { p: touchAt(to), h: to.h, y1: via.flare ?? (rig.table.law ? -0.06 : 0.45), v: N.touch.speed }, via, seed + out.length);
                out.push({ kind: 'fly', t0: t, t1: t + f.T, f, from: P, to, o: a });
                P = to;
                t += f.T;
            }
        }
        cache.clear();
        api.flight.on = true;
        out[0].t0 = Math.min(out[0].t0, t0) - (out[0].kind === 'sit' ? 1e9 : 0);
        if (out[out.length - 1].kind === 'fly') out.push({ kind: 'sit', t0: t, t1: Infinity, at: P.at, h: P.h, o: {} });
        else out[out.length - 1].t1 = Infinity;
        acts = out;
        return out.map((q) => ({ doing: q.kind, from: Math.max(q.t0, t0), until: q.t1, ...(q.f ? { metres: q.f.S, touch: q.f.v1, brake: q.t0 + q.f.tBrake, beats: q.f.beats.map((b) => [q.t0 + b.t0, q.t0 + b.t1]) } : {}) }));
    }
    const actAt = (t) => { for (let i = acts.length - 1; i >= 0; i--) if (t >= acts[i].t0) return i; return 0; };

    // ---------------------------------------------------------------------------------------- the states
    const o1 = { p: V() }, D = Math.PI / 180, qh = new THREE.Quaternion(), body = { p: V(), q: new THREE.Quaternion() };
    const facing = (h, pitch, bank, q = new THREE.Quaternion()) => q.setFromAxisAngle(Y, h).multiply(qh.setFromAxisAngle(X, -pitch)).multiply(qh.setFromAxisAngle(Z, -bank));
    const SHUT = { up: 0, fore: 0, nose: 0, fold: 1, hand: 0, tips: 0, open: 1 }, stroke = (p, slow) => (rig.table.law ? strokeAt(p, slow) : blend(beatAt(N.fast, p), beatAt(N.slow, p), slow)), hold = rig.table.law ? { circle: HELD.soar, glide: HELD.glide, brake: HELD.brake } : N.hold, TOP = stroke(0, 1);
    // his looks: [[seconds, yaw, pitch, roll], ..]: a bird's head stands still and jumps to the next thing (0.16 to 0.30 s for a big turn)
    function look(list, u, dflt = [0, 4, 0]) {
        let c = dflt.slice();
        for (const [t0, y = 0, p = 4, r = 0] of list || []) { if (u < t0) break; const big = Math.hypot(y - c[0], p - c[1]), k = step(0, 0.10 + big * 0.0016, u - t0); c = [mix(c[0], y, k), mix(c[1], p, k), mix(c[2], r, k)]; }
        return c;
    }
    // looking about by himself: every 0.7 to 2.6 seconds somewhere else, seldom far round
    function idleLook(t, amount = 1) {
        const l = [];
        let u = 0;
        for (let i = 0; i < 400 && u <= t; i++) { const r = hash(i, seed + 5), far = r > 0.86 ? 1.9 : 1; l.push([u, (hash(i, seed + 6) * 2 - 1) * 62 * far * amount, 3 + 10 * (hash(i, seed + 7) - 0.4), (hash(i, seed + 8) - 0.5) * 10 * amount]); u += 0.7 + 1.9 * hash(i, seed + 9); }
        return look(l, t);
    }
    function sitting(a, u, S) {
        const o = a.o, br = Math.sin(2 * Math.PI * 0.42 * u + 1.0), sway = [wander(u, 0.33, seed + 1), wander(u, 0.29, seed + 2), wander(u, 0.41, seed + 3)];
        S.p.set(sit0.p.x + 0.0020 * sway[0], sit0.p.y + 0.0012 * br + 0.0008 * sway[1], sit0.p.z + 0.0030 * sway[2]);
        S.pitch = sit0.pitch + (0.7 * sway[2] + 0.25 * br) * D; S.bank = 0.9 * sway[0] * D; S.h = 0;
        S.wL = { ...SHUT }; S.wR = { ...SHUT }; S.fan = N.tail.closed; S.tail = 1.2 * sway[1]; S.tailYaw = 1.4 * sway[0]; S.tailRoll = 0;
        S.sleek = 0; S.rouse = 0.05 + 0.04 * br; S.grip = [1, 1]; S.leg = [1, 0, 0]; S.calm = 1;
        S.look = o.look ? look(o.look, u) : idleLook(u, o.calm ?? 1);
        // a shake of all feathers: they rise, he rolls to and fro nine times a second, the tail wags, they fall back into order
        for (const ts of [].concat(o.shake ?? [])) {
            const w = u - ts;
            if (w < 0 || w > 2.4) continue;
            const up = step(0, 0.55, w) * (1 - step(1.35, 2.2, w)), sh = step(0.45, 0.62, w) * (1 - step(1.10, 1.45, w)), a_ = 2 * Math.PI * 8.6 * (w - 0.45);
            S.eyes = Math.max(S.eyes ?? 0, step(0.36, 0.48, w) * (1 - step(1.30, 1.50, w))); S.rouse = Math.max(S.rouse, up); S.bank += 6.5 * D * sh * Math.sin(a_); S.p.x += 0.004 * sh * Math.sin(a_); S.tailYaw += 11 * sh * Math.sin(a_ - 1.9); S.fan += 16 * sh; S.tail += 6 * up;                                            // (the tail gives way: his loosened wings sink by five millimetres, and their black tips came through it)
            S.pitch -= 7 * D * up; S.p.y += 0.004 * up;
            S.look = [S.look[0] * (1 - up) + 17 * sh * Math.sin(a_ - 1.1), S.look[1] + 8 * up, S.look[2] + 15 * sh * Math.sin(a_ - 0.9)];
            const l = 0.055 * up + 0.02 * sh * Math.sin(a_); S.wL.fold -= l; S.wR.fold -= l;
        }
        // he calls: head forward and up, the bill opens in a tenth of a second, trembles through the long hoarse scream while it closes slowly, and shuts
        for (const c of o.call ? (Array.isArray(o.call[0]) ? o.call : [[].concat(o.call)]) : []) {
            const ts = c[0], L = (c[1] ?? ts + 1.7) - ts, w = u - ts;
            if (w < -0.3 || w > L + 0.4) continue;
            const up = step(-0.25, 0.10, w) * (1 - step(L - 0.10, L + 0.35, w));
            S.bill = Math.max(S.bill ?? 0, step(0, 0.13, w) * (1 - step(L - 0.18, L, w)) * (0.92 + 0.04 * Math.sin(2 * Math.PI * 11 * w) - 0.24 * clamp(w / L, 0, 1)));
            S.pitch += 6 * D * up; S.p.z += 0.006 * up; S.look = [S.look[0], S.look[1] + 11 * up, S.look[2] * (1 - up)]; S.rouse = Math.max(S.rouse, 0.10 * up);
        }
        // one foot drawn up into the belly's feathers, his weight over the other
        if (o.foot) { const [ts, sd = 'L', te = 1e9] = o.foot, k = step(0, 0.9, u - ts) * (1 - step(0, 0.8, u - te)), s = sd === 'L' ? 1 : -1; S.up = [sd === 'L' ? k : 0, sd === 'R' ? k : 0]; S.p.x -= s * 0.017 * step(0, 0.55, u - ts) * (1 - step(0.2, 0.9, u - te)); S.bank -= s * 3.0 * D * k; S.rouse = Math.max(S.rouse, 0.22 * k); }
        return S;
    }
    function empty() { return { p: V(), pitch: 0, bank: 0, h: 0, wL: null, wR: null, fan: 5, tail: 0, tailYaw: 0, tailRoll: 0, sleek: 0, rouse: 0, grip: [1, 1], leg: [1, 0, 0], up: null, look: [0, 4, 0], alula: 0, airy: 0, calm: 0 }; }
    // making ready: u seconds before the lift-off (negative)
    function readying(a, u, S, goal) {
        const lean = step(-PRE, -0.24, u), open = step(-0.40, -0.05, u), T_ = 2 * S_.reach / S_.speed, k = clamp((u + T_) / T_, 0, 2), push = k * k * S_.reach;
        const P = V(sit0.p.x, sit0.p.y + crouch.y * lean, sit0.p.z + crouch.z * lean);
        P.y += dirU.y * push; P.z += dirU.z * push;
        S.p.lerp(P, step(-PRE, -PRE + 0.12, u)); S.pitch = mix(S.pitch, crouch.pitch, lean) + 6 * D * step(-T_, 0, u); S.bank *= 1 - lean;
        const w = blend(SHUT, { ...SHUT, fold: .92, up: 4 }, step(-PRE, -0.40, u)), f = blend(w, TOP, open);
        f.fold = mix(w.fold, TOP.fold, sm((u + 0.37) / 0.33)); f.up = mix(w.up, TOP.up, step(-0.46, -0.03, u)); f.fore = mix(0, TOP.fore, step(-0.30, 0, u));
        const g = blend(f, stroke(u * N.beat.launch, 1), step(-0.12, -0.01, u));                  // the hands are already on their way when the feet let go
        S.wL = { ...g }; S.wR = { ...g };
        S.fan = mix(N.tail.closed, N.tail.beat, step(-0.35, 0, u)); S.tail = mix(S.tail, 10, lean) - 14 * step(-0.18, 0, u); S.tailYaw *= 1 - lean;
        S.sleek = step(-0.45, 0.02, u); S.rouse *= 1 - lean; S.calm = 1 - step(-PRE, -PRE + 0.25, u); S.airy = 0.5 * step(-0.30, 0.02, u);
        const l = step(-PRE - 0.1, -PRE + 0.12, u); S.look = [mix(S.look[0], goal, l), mix(S.look[1], 2, l), S.look[2] * (1 - l)];
        return S;
    }
    function flying(a, u, S) {
        const f = a.f, s = f.at(u, o1), b = f.beatAt(u), slow = Math.max(1 - step(3.6, 7.8, s.v), s.brake), T = f.T, end = step(T - 0.95, T - 0.30, u), w = a.o.fly?.circle, inC = w ? step(f.tIn - 0.8, f.tIn + 0.8, u) * (1 - step(f.tOut - 0.6, f.tOut + 0.4, u)) : 0;
        const K = stroke(b.p, slow), held = blend(blend(hold.glide, hold.circle, inC), hold.brake, Math.max(end, s.brake * 0.8)), gust = [wander(u, 1.7, seed + 21), wander(u, 1.3, seed + 22), wander(u, 2.3, seed + 23), wander(u, 6.0, seed + 24)];
        const W = blend(held, K, b.k), load = 1 / Math.max(0.55, Math.cos(s.bank)), g = 1 - b.k;
        W.tips = W.tips * mix(load, 1, b.k) + 2.5 * gust[3] * g; W.open = Math.min(1, W.open);
        S.p.copy(s.p); S.h = s.h; S.pitch = s.pitch; S.bank = s.bank;
        // the body rises and falls about its way with every beat: lowest in the middle of the stroke down
        const hv = mix(N.heave.fast, N.heave.slow, slow) * b.k * (1 - step(T - 0.14, T - 0.01, u)) * (a.air ? 1 : step(0, 0.22, u)) * -Math.cos(2 * Math.PI * (b.p - 0.36)), upv = V(0, 1, 0).applyQuaternion(facing(s.h, 0, s.bank * 0.8)); S.p.addScaledVector(upv, hv); S.pitch += (K.body ?? 0) * D * b.k; S.heave = upv.multiplyScalar(hv);
        // he steers: wings set a little differently, the tail turned into the turn; rolling, the wing on the outside pushes down more
        const roll = (f.at(Math.min(u + 0.06, T), o1).bank - f.at(Math.max(u - 0.06, 0), o1).bank) / 0.12; f.at(u, o1);
        const st = clamp(roll * 3.2, -9, 9), wag = 2.2 * gust[0] * g;
        S.wL = { ...W, nose: W.nose + st + wag, up: W.up + 1.2 * gust[1] * g - 1.0 * st * g, fore: W.fore + 1.5 * gust[2] * g }; S.wR = { ...W, nose: W.nose - st - wag, up: W.up - 1.2 * gust[1] * g + 1.0 * st * g, fore: W.fore - 1.5 * gust[2] * g };
        // the air never lets the thin ends of the feathers lie still: a small quick tremble that runs out along the rear edge, strongest in the free fingers (wing_law.js shiver, degrees; clock, seconds)
        const shiver = (0.8 + 1.1 * g) * step(4, 8, s.v) + 0.9 * Math.max(end, s.brake), left = { shiver: shiver * (1 + 0.4 * gust[3]), clock: u }, right = { shiver: shiver * (1 - 0.4 * gust[3]), clock: u + 0.37 }; Object.assign(S.wL, left); Object.assign(S.wR, right);
        S.fan = mix(mix(N.tail.glide, N.tail.circle, inC), N.tail.beat, b.k * slow); S.fan = mix(S.fan, N.tail.brake, Math.max(end, s.brake)); S.tail = mix(1.5 * gust[2], K.tail ?? 0, b.k) + 16 * Math.max(end, s.brake) - 3 * inC; S.tailRoll = clamp(-roll * 16 - 10 * inC * Math.sign(s.bank) * Math.min(1, Math.abs(s.bank) * 3), -24, 24) + 5 * gust[1] * g; S.tailYaw = clamp(roll * 5, -8, 8);
        S.sleek = 1; S.rouse = 0.30 * step(T - 0.45, T - 0.1, u); S.alula = Math.max(step(T - 0.9, T - 0.4, u), 0.75 * slow * b.k);
        // the legs: hanging after the push, drawn up under the tail, swung forward for the perch
        const tuck = (a.air ? 1 : step(0.35, 1.15, u)) * (1 - step(T - 0.85, T - 0.50, u)), reach = step(T - 0.72, T - 0.22, u); S.leg = [tuck, Math.max(0, 1 - tuck - reach), reach]; S.swing = (1 - tuck) * (1 - reach);
        const k0 = a.air ? 0 : 1 - step(0, 0.09, u), k1 = step(T - 0.16, T - 0.01, u); S.grip = [Math.max(k0, k1), Math.max(k0, k1)]; S.perch = k1 > 0 ? a.to : a.from;
        // his eyes: ahead along the way, into the turn, at last on the perch
        const ah = f.at(Math.min(T, u + 0.55), { p: V() }), yaw = clamp(wrap(ah.h - s.h) / D, -38, 38), to = local(a.to, 0, 0, 0.02).sub(S.p), aim = wrap(Math.atan2(to.x, to.z) - s.h) / D, dn = Math.atan2(-to.y, Math.hypot(to.x, to.z)) / D, kk = step(T - 2.2, T - 1.5, u) * (Math.abs(aim) < 100 ? 1 : 0);
        const l = a.o.look ? look(a.o.look, u, [yaw, 5, 0]) : [yaw + 9 * wander(u, 0.8, seed + 31) * inC, 5 + 3 * wander(u, 0.7, seed + 32), 0];
        S.look = [mix(l[0], clamp(aim, -60, 60), kk), mix(l[1], clamp(dn, -20, rig.table.law ? 30 - 22 * step(12, 50, S.pitch / D) : 48), kk), l[2]]; S.lookFrom = s.h; S.level = 1; S.airy = 1;
        // sailing he draws the head in between the shoulders, beating he stretches it out (S.drawn: share of the neck's length; nothing of it at lift-off and on the perch)
        S.drawn = mix(0.30, 0.10, b.k) * (a.air ? 1 : step(0.1, 1.6, u)) * (1 - Math.max(end, s.brake));
        S.info = { doing: s.brake > 0.3 ? 'landing' : b.k > 0.3 ? 'flapping' : inC > 0.5 ? 'circling' : 'gliding', speed: s.v, bank: s.bank / D, climb: s.climb / D, beat: b.p, stroke: b.k };
        return S;
    }
    // from the touch on: the legs take him up, the wings are folded away, he settles (u seconds after the touch); L: how he came { p, v, pitch, bank, wing }
    function settling(a, u, S, L) {
        const om = 13.5, e = Math.exp(-om * u), spring = (x0, v0, x1) => x1 + (x0 - x1 + (v0 + om * (x0 - x1)) * u) * e, op = 8.0, ep = Math.exp(-op * u), sp = (x0, v0, x1) => x1 + (x0 - x1 + (v0 + op * (x0 - x1)) * u) * ep, k = step(0.55, 1.2, u);
        const q = S.p.clone();
        S.p.set(spring(L.p.x, L.v.x, q.x), spring(L.p.y, L.v.y, q.y), spring(L.p.z, L.v.z, q.z)); S.p.y -= 0.016 * Math.sin(Math.PI * clamp(u / 0.42, 0, 1));
        S.pitch = sp(L.pitch, -1.2, S.pitch) - 13 * D * Math.sin(Math.PI * clamp(u / 0.62, 0, 1)); S.bank = sp(L.bank, 0, S.bank);
        const w0 = L.wingAt(0.15 * (1 - Math.exp(-u / 0.15))),                                   // (the last beat runs out)
             up = step(0, 0.10, u) * (1 - step(0.16, 0.66, u)), f = step(0.10, 0.74, u), w = blend(w0, SHUT, f);
        const late = rig.table.law ? 1 : 0;                                                     // (the hand folds first, held high, then the shut wing sinks)
        w.fold = mix(w0.fold, 1, step(0.10, 0.78 + 0.14 * late, u)); w.up = mix(mix(w0.up, 46, step(0, 0.14, u)), 0, step(0.16 + 0.22 * late, 0.70 + 0.18 * late, u)); w.fore = mix(w0.fore, 0, step(0.05, 0.62, u)); w.hand = mix(w0.hand, 0, step(0.10, 0.6, u)) - 10 * up; w.tips = mix(w0.tips, 0, step(0.05, 0.5, u)); w.nose = mix(w0.nose, 0, step(0.05, 0.6, u));
        // both hands laid right with two small shrugs
        const shrug = 0.05 * (step(0.86, 0.98, u) * (1 - step(0.98, 1.14, u))) + 0.035 * (step(1.22, 1.32, u) * (1 - step(1.32, 1.46, u))); w.fold -= shrug; w.up += 60 * shrug;
        S.wL = { ...w }; S.wR = { ...w, fold: Math.max(0, w.fold - 0.03 * step(0.5, 0.7, u) * (1 - step(0.8, 1.0, u))) };
        S.fan = mix(L.fan, S.fan, step(0.12, 0.85, u)); S.tail = mix(L.tail, S.tail, step(0, 0.5, u)) + 17 * Math.sin(Math.PI * clamp((u - 0.05) / 0.55, 0, 1)) - 6 * Math.sin(Math.PI * clamp((u - 0.6) / 0.5, 0, 1)); S.tailRoll = L.tailRoll * (1 - step(0, 0.3, u));
        S.sleek = 1 - step(0.25, 1.0, u); S.rouse = Math.max(S.rouse, 0.30 * (1 - step(0.3, 1.2, u)), 0.32 * step(0.8, 1.1, u) * (1 - step(1.3, 1.9, u))); S.alula = 1 - step(0, 0.3, u);
        S.look = S.look.map((v, i) => mix(L.look[i], v, k));
        S.grip = [1, 1]; S.leg = [0, 0, 1]; S.airy = 1 - step(-0.05, 0.60, u); S.calm = step(0.7, 1.6, u);
        return S;
    }
    const cache = new Map();
    function touchState(i) {                                                             // how the flight acts[i] ends, in its perch's own frame
        if (cache.get(i)?.a === acts[i]) return cache.get(i).L;
        const a = acts[i], S = flying(a, a.f.T, empty()), v = a.f.velocity(a.f.T), q = rot(Y, -a.to.h), L = { wingAt: (u) => flying(a, a.f.T + u, empty()).wL, p: S.p.clone().sub(a.to.at).applyQuaternion(q), v: v.applyQuaternion(q), pitch: S.pitch, bank: S.bank, wing: S.wL, fan: S.fan, tail: S.tail, tailRoll: S.tailRoll, look: S.look };
        cache.set(i, { a, L });
        return L;
    }
    function stateAt(t) {
        const i = actAt(t), a = acts[i], u = t - a.t0, S = empty();
        if (a.kind === 'fly') {
            flying(a, u, S);
            if (u < 0.22 && !a.air) {                                                              // out of the push into the way
                const P = empty(); sitting({ o: acts[i - 1]?.o || {} }, 1e3, P); readying(a, Math.min(u, 0), P, (a.o.fly?.off ?? 0));
                const k = step(0, 0.22, u), y = V(0, dirU.y, dirU.z).multiplyScalar(S_.speed * u); y.y -= 0.5 * G * u * u * 0.55; P.p.add(y); local(a.from, P.p.x, P.p.y, P.p.z, P.p);
                S.p.lerpVectors(P.p, S.p, k); S.pitch = mix(P.pitch, S.pitch, k); S.fan = mix(P.fan, S.fan, k); S.tail = mix(P.tail, S.tail, k); S.look = S.look.map((v, j) => mix(P.look[j], v, k)); S.sleek = 1; S.airy = mix(P.airy, 1, k);
            }
            if (a.was && u < 1.0) {                                                                // (he changes his mind in the air: for a second the old way still leads)
                const P = flying(a.was, t - a.was.t0, empty()), k = step(0, 1.0, u);
                S.p.lerpVectors(P.p, S.p, k); S.h = P.h + wrap(S.h - P.h) * k; S.lookFrom = S.h; S.wL = blend(P.wL, S.wL, k); S.wR = blend(P.wR, S.wR, k); if (S.heave && P.heave) S.heave.lerpVectors(P.heave, S.heave, k); S.look = S.look.map((v, j) => mix(P.look[j], v, k));
                for (const n of ['pitch', 'bank', 'fan', 'tail', 'tailYaw', 'tailRoll', 'sleek', 'rouse', 'alula', 'swing', 'drawn']) S[n] = mix(P[n] ?? 0, S[n] ?? 0, k);
                S.leg = S.leg.map((v, j) => mix(P.leg[j], v, k)); S.info.bank = S.bank / D;
            }
            return S;
        }
        const base = a.t0 < -1e8 ? t - (acts[0].t0 + 1e9) : u;
        sitting(a, base, S);
        S.info = { doing: 'sitting', speed: 0, bank: 0, climb: 0, beat: 0, stroke: 0 };
        const before = i > 0 && acts[i - 1].kind === 'fly' ? touchState(i - 1) : null, next = acts[i + 1]?.kind === 'fly' ? t - a.t1 : null;
        if (before && u < 2.4) { settling(a, u, S, before); S.info.doing = u < 0.8 ? 'landing' : 'settling'; }
        if (next !== null && next > -PRE - 0.15) { readying(a, next, S, (acts[i + 1].o.fly?.off ?? 0)); S.info.doing = 'leaving'; }
        local(a, S.p.x, S.p.y, S.p.z, S.p); S.h += a.h; S.lookFrom = a.h; S.perch = a;
        return S;
    }

    // ---------------------------------------------------------------------------------------- from a state to the joints
    const M1 = new THREE.Matrix4(), M2 = new THREE.Matrix4(), q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), one = V(1, 1, 1), tmp = V(), LEG = ['femur', 'tibiotarsus', 'tarsometatarsus'], legN = { L: [], R: [] };
    for (const n of rig.order) if (/^(femur|tibiotarsus|tarsometatarsus|thigh|hallux|d[234])_/.test(n)) legN[n.slice(-1)].push(n);
    const toes = (s) => legN[s].filter((n) => rig.parent.get(n) === `tarsometatarsus_${s}`), PW = rig.sitWorld, W = new Map(), len3 = (a, b) => V().setFromMatrixPosition(PW.get(a)).distanceTo(b.isVector3 ? b : V().setFromMatrixPosition(PW.get(b)));
    const footIn = { L: foot0.clone(), R: foot0.clone().multiply(V(-1, 1, 1)) }, bone3 = { L: null, R: null };
    for (const s of 'LR') bone3[s] = [len3(`femur_${s}`, `tibiotarsus_${s}`), len3(`tibiotarsus_${s}`, `tarsometatarsus_${s}`), len3(`tarsometatarsus_${s}`, footIn[s])];
    const wm = (n) => { const b = B(n), p = rig.parent.get(n), M = (W.get(n) || new THREE.Matrix4()).compose(b.position, b.quaternion, one); if (p) M.premultiply(W.get(p)); W.set(n, M); return M; };
    const setWorldQ = (n, q) => { q2.setFromRotationMatrix(W.get(rig.parent.get(n))).invert(); B(n).quaternion.copy(q2.multiply(q)); wm(n); };
    const at = (n, o = V()) => o.setFromMatrixPosition(W.get(n));
    const swing = (n, from, to) => { q1.setFromUnitVectors(from.clone().normalize(), to.clone().normalize()); setWorldQ(n, q1.clone().multiply(new THREE.Quaternion().setFromRotationMatrix(W.get(n)))); };
    // in the plane of the stride, never round the bone's own length: by the shortest arc a shin that had to turn right round went out sideways
    const flat = (d, x, o) => o.copy(d).addScaledVector(x, -d.dot(x)).normalize(), stride = (n, from, to, x) => {
        const a = from.clone().normalize(), b = to.clone().normalize(), a0 = flat(a, x, V()), b0 = flat(b, x, V()), turn = rot(x, Math.atan2(x.dot(tmp.crossVectors(a0, b0)), a0.dot(b0)));
        setWorldQ(n, new THREE.Quaternion().setFromUnitVectors(b0, b).multiply(turn).multiply(new THREE.Quaternion().setFromUnitVectors(a, a0)).multiply(new THREE.Quaternion().setFromRotationMatrix(W.get(n))));
    };
    // a leg whose foot stays where it stands: the thigh swings as far as the leg must reach, knee and heel close the rest (the heel's joint always behind)
    function stand(s, foot, fwd, far) {
        const [f, tb, tm] = LEG.map((n) => `${n}_${s}`), l1 = B(tb).position.length(), l2 = B(tm).position.length(), l3 = bone3[s][2], H = at(f), K0 = at(tb).sub(H), D0 = 0.118, d = H.distanceTo(foot), side = V(1, 0, 0).applyQuaternion(body.q);
        let a = -10 * D + 62 * D * clamp((d - 0.095) / (l1 + l2 + l3 - 0.110), 0, 1), K;
        for (let i = 0, was = 1e9; i < 9; i++) { K = K0.clone().applyAxisAngle(side, a).add(H); const q = K.distanceTo(foot); if (q < (l2 + l3) * 0.985 || q > was) break; was = q; a += 7 * D; }          // (out of reach: the leg points at the foot, stretched, and turns no further)
        stride(f, K0, K.clone().sub(H), side); wm(tb); wm(tm);
        const k = at(tb), to = foot.clone().sub(k), c = clamp(to.length(), 0.02, (l2 + l3) * 0.995), u_ = to.normalize(), back = fwd.clone().multiplyScalar(-1).addScaledVector(V(0, 1, 0), 0.25), pole = back.addScaledVector(u_, -back.dot(u_)).normalize(), ca = clamp((l2 * l2 + c * c - l3 * l3) / (2 * l2 * c), -1, 1), A = k.clone().addScaledVector(u_, l2 * ca).addScaledVector(pole, l2 * Math.sqrt(1 - ca * ca));
        stride(tb, at(tm).sub(k), A.clone().sub(k), side); wm(tm);
        const th = `thigh_${s}`;                                                              // the trousers: hanging down while he sits, along the shin once the leg is long
        if (B(th)) { const e = far, A_ = rig.pose.open.get(th), P_ = rig.pose.sit.get(th); B(th).position.lerpVectors(P_.p, A_.p, e); B(th).quaternion.slerpQuaternions(P_.q, A_.q, e); wm(th); }
        const end = footIn[s].clone().applyMatrix4(M1.copy(PW.get(tm)).invert()).applyMatrix4(W.get(tm)); stride(tm, end.sub(at(tm)), foot.clone().sub(at(tm)), side);
    }
    const NECK = rig.order.filter((n) => /^neck_\d$/.test(n)), YAW = [.02, .04, .07, .10, .12, .13, .13, .12];
    function head(S) {
        const base = rig.pose.sit;
        for (const n of [...NECK, 'head']) { const l = base.get(n), a = rig.pose.open.get(n), k = rig.table.law ? clamp(S.sleek, 0, 1) : 0; B(n).quaternion.slerpQuaternions(l.q, a.q, k); B(n).position.lerpVectors(l.p, a.p, k); if (n !== 'neck_0') B(n).position.multiplyScalar(1 - (S.drawn ?? 0) * k); wm(n); }
        const [yaw, pitch, roll] = S.look, want = facing(S.lookFrom + yaw * D, -pitch * D, (S.level ? 0.22 * S.bank : 0) + roll * D).multiply(headQ), now = q1.setFromRotationMatrix(W.get('head')).clone(), rel = want.clone().multiply(now.invert());
        if (rel.w < 0) rel.set(-rel.x, -rel.y, -rel.z, -rel.w);
        const ang = 2 * Math.acos(clamp(rel.w, -1, 1)), axis = V(rel.x, rel.y, rel.z), sn = axis.length(); if (sn > 1e-9) axis.divideScalar(sn); else axis.copy(Y);
        const vy = Math.abs(axis.y), n = NECK.length;
        // the turn is shared out: bending goes through the whole neck, turning mostly through its upper joints
        NECK.forEach((j, i) => { const k = mix(1 / (n + 1), YAW[i], vy); setWorldQ(j, rot(axis, ang * k).multiply(new THREE.Quaternion().setFromRotationMatrix(W.get(j)))); for (const m of NECK.slice(i + 1)) wm(m); });
        wm('head');
        // THE HEAD STANDS STILL while the body moves: its place is held (S.hold) by bending the neck, a few steps of least squares
        if (S.hold) {
            const here = at('head'), way = S.hold.clone().sub(here), far = way.length(), goal = here.addScaledVector(way, far > 1e-6 ? 0.034 * Math.tanh(far / 0.034) / far : 0);          // (as far as a neck can: what lies beyond is let go softly)
            for (let it = 0; it < 6; it++) {
                const pe = at('head'), e = goal.clone().sub(pe); if (e.length() > 0.045) e.setLength(0.045);
                const A = [9e-5, 0, 0, 0, 9e-5, 0, 0, 0, 9e-5], R = NECK.map((j) => pe.clone().sub(at(j)));
                for (const r of R) { const l = r.lengthSq(); A[0] += l - r.x * r.x; A[4] += l - r.y * r.y; A[8] += l - r.z * r.z; A[1] -= r.x * r.y; A[2] -= r.x * r.z; A[5] -= r.y * r.z; } A[3] = A[1]; A[6] = A[2]; A[7] = A[5];
                const y = e.applyMatrix3(new THREE.Matrix3().set(...A).invert());
                NECK.forEach((j, i) => { const w = R[i].clone().cross(y), a = w.length(); if (a > 1e-7) setWorldQ(j, rot(w.divideScalar(a), Math.min(a, 0.35)).multiply(new THREE.Quaternion().setFromRotationMatrix(W.get(j)))); else wm(j); for (const m of NECK.slice(i + 1)) wm(m); });
                wm('head');
            }
        }
        setWorldQ('head', want);
    }
    const tailF = TAIL_NAMES.map(() => new Float64Array(12)), tailM = TAIL_NAMES.map(() => new THREE.Matrix4());
    const headQ = new THREE.Quaternion().setFromRotationMatrix(rig.sitWorld.get('head'));                 // the head's joint as it lies in a head that looks straight ahead
    const headIn = V().setFromMatrixPosition(rig.sitWorld.get('head'));                             // the head as he sits, in the perch's frame
    function apply(S, t) {
        if (rig.table.law) S.sleek = Math.min(S.sleek, 1 - sm((S.pitch / RAD - 9) / 44));                // (the drawn-out body belongs to the drawn-out neck: as he stands up in the air, head level, breast and neck take their upright form again)
        facing(S.h, S.pitch, S.bank, body.q); body.p.copy(S.p);
        M1.compose(body.p, body.q, one).multiply(rig.rootAt); M1.decompose(root.position, root.quaternion, tmp);
        W.set('root', M1.clone()); for (const n of ['pelvis', 'thorax']) { const l = rig.rest.get(n); B(n).position.copy(l.p); B(n).quaternion.copy(l.q); wm(n); }
        wings[0]({ ...S.wL, alula: S.alula }); wings[1]({ ...S.wR, alula: S.alula });
        // the tail
        const dn = S.tail / 3, yw = S.tailYaw / 3;
        if (rig.tailUp) {
            poseTail({ fan: S.fan, down: S.tail, yaw: S.tailYaw, roll: S.tailRoll, cup: 0 }, tailF);
            TAIL_NAMES.forEach((n, i) => { const f = tailF[i], M = tailM[i].set(f[0], f[3], f[6], f[9] * 1e-3, f[1], f[4], f[7], f[10] * 1e-3, f[2], f[5], f[8], f[11] * 1e-3, 0, 0, 0, 1); });
            TAIL_NAMES.forEach((n, i) => { const k = TAIL_NAMES.indexOf(rig.tailUp.get(n)); M2.copy(k < 0 ? rig.tailBase : M1.copy(tailM[k]).invert()).multiply(tailM[i]); M2.decompose(B(n).position, B(n).quaternion, tmp); });
        } else for (const n of ['caudal_0', 'caudal_1', 'pygostyle']) if (rig.tailAx[n]) { const l = rig.rest.get(n), a = rig.tailAx[n]; B(n).position.copy(l.p); B(n).quaternion.copy(l.q).premultiply(q1.setFromAxisAngle(a.x, -dn * RAD)).premultiply(q1.setFromAxisAngle(a.y, -yw * RAD)).premultiply(q1.setFromAxisAngle(a.z, S.tailRoll / 3 * RAD)); }
        if (!rig.tailUp) for (const r of rig.rect) { const l = rig.pose.sit.get(r.n), k = (r.i - 0.5) / (rig.nr - 0.5), a = Math.max(0, S.fan / 2 - 1.5) * k; B(r.n).position.copy(l.p); B(r.n).quaternion.copy(l.q).premultiply(q1.setFromAxisAngle(rig.rectAx, -r.sg * a * RAD)); }
        // the legs: a mean of their poses in the air, and the feet held on the perch
        const fwd = V(Math.sin(S.h), 0, Math.cos(S.h)); let out = 0;                             // (out: the legs out of the belly or stretched, the shape `legs`)
        for (const [i, s] of ['L', 'R'].entries()) {
            const g = S.grip[i], [a, b, c] = S.leg, sum = Math.max(1e-6, a + b + c), up = S.up?.[i] ?? 0;
            for (const n of legN[s]) {
                const x = B(n), A = rig.pose.open.get(n), H_ = rig.pose.hang.get(n), R = rig.pose.reach.get(n), P = rig.pose.sit.get(n);
                if (g >= 1 && !up) { x.position.copy(P.p); x.quaternion.copy(P.q); } else { const h = b / Math.max(1e-6, a + b), r = c / sum; x.position.copy(A.p).lerp(H_.p, h).lerp(R.p, r); x.quaternion.copy(A.q).slerp(H_.q, h).slerp(R.q, r); }                    // (places too: hip and knee come out to the belly's corners with the leg)
                if (up) { x.position.lerpVectors(P.p, A.p, up); x.quaternion.slerpQuaternions(P.q, A.q, up); }
                wm(n);
            }
            if (S.swing && !up) { const n = `femur_${s}`; B(n).quaternion.premultiply(q1.setFromAxisAngle(axL[s], (S.pitch - 0.25) * 0.55 * S.swing * (s === 'L' ? 1 : 1))); for (const m of legN[s]) wm(m); }
            if (g > 0 && !up) {
                const PF = M2.compose(S.perch.at, rot(Y, S.perch.h), one).clone(), foot = footIn[s].clone().applyMatrix4(PF), tm = `tarsometatarsus_${s}`, own = [...LEG, 'thigh'].map((n) => `${n}_${s}`).filter((n) => B(n)), joints = own.map((n) => B(n)), free = joints.map((b) => [b.quaternion.clone(), b.position.clone()]);
                // the leg that bears him: folded it has the sitting leg's places; stretched, hip and knee stand where they stand when it reaches
                for (const n of own) { const l = rig.pose.sit.get(n); B(n).position.copy(l.p); B(n).quaternion.copy(l.q); } for (const n of legN[s]) wm(n);
                const far = sm((at(`femur_${s}`).distanceTo(foot) - 0.120) / 0.036); if (far > 0) { for (const n of own) B(n).position.lerp(rig.pose.reach.get(n).p, far); for (const n of legN[s]) wm(n); }
                stand(s, foot, fwd, far); out += 0.5 * mix(1, far, g);
                if (g < 1) { joints.forEach((b, k) => { b.quaternion.slerpQuaternions(free[k][0], b.quaternion.clone(), g); b.position.lerpVectors(free[k][1], b.position.clone(), g); }); for (const n of legN[s]) wm(n); }
                const miss = footIn[s].clone().applyMatrix4(M1.copy(PW.get(tm)).invert()).applyMatrix4(W.get(tm)).distanceTo(foot), hold = g * (1 - sm(miss / 0.03));       // (as long as the leg does not reach the wood the toes stay on the foot)
                for (const n of toes(s)) {                                                   // the toes keep their hold on the wood
                    M1.multiplyMatrices(PF, PW.get(n)).premultiply(M2.copy(W.get(tm)).invert()); const p = V(), q = new THREE.Quaternion(); M1.decompose(p, q, tmp); const x = B(n); x.position.lerp(p, hold); x.quaternion.slerp(q, hold);
                }
                for (const n of legN[s]) if (rig.parent.get(n) !== tm && !LEG.some((k) => n.startsWith(k)) && !n.startsWith('thigh') && g < 1) B(n).quaternion.slerp(rig.pose.sit.get(n).q, g);
            } else if (!up) out += 0.5;
            else {                                                                          // the drawn-up foot, the shank along the belly
                for (const m of legN[s]) wm(m);
            }
        }
        // the head
        if (rig.table.law) S.airy = Math.min(S.airy, S.sleek);                                     // (the head's place goes with the neck's form: stretched ahead in flight, over the shoulders as he stands up)
        S.hold = headSit(S).lerp(headAir(S), S.airy);
        head(S);
        const spread = rig.table.law ? 1 - sm(((S.wL.fold + S.wR.fold) / 2 - 0.5) / 0.45) : clamp(1 - (S.wL.fold + S.wR.fold) / 2, 0, 1);                                // (the shoulder feathers have a shape for the open wing and one for the shut one: they follow the fold, the body's feathers the wind)
        if (api.setAir) {
            api.setAir(S.sleek);
            for (const o of api.uniforms?.plumage?.meshes || []) { const D = o.morphTargetDictionary, I = o.morphTargetInfluences; if (D?.rouse !== undefined) I[D.rouse] = clamp(S.rouse, 0, 1); if (D?.legs !== undefined) I[D.legs] = out; if (D?.open !== undefined) I[D.open] = spread; else if (D?.sleek !== undefined && o.userData.bestiaryPart === 'quills') I[D.sleek] = spread; }
        }
        api.flight.morphs = { sleek: S.sleek, rouse: clamp(S.rouse, 0, 1), open: spread, legs: out };
    }
    const axL = {};
    for (const s of 'LR') { q1.setFromRotationMatrix(rig.airWorld.get('pelvis')).invert(); axL[s] = X.clone().applyQuaternion(q1); }
    // where the head belongs: in the air ahead of the body as the way goes, without the beat's ups and downs; on the perch where it stood, moved only by what he does on purpose
    const neckOut = V().setFromMatrixPosition(rig.airWorld.get('head')), neckIn = NECK.length ? V().setFromMatrixPosition(rig.airWorld.get(NECK[0])) : neckOut.clone();
    function headAir(S) { const q = facing(S.h, S.pitch * 0.55 + 0.02, S.bank * 0.5), v = neckOut.clone().lerp(neckIn, S.drawn ?? 0).applyQuaternion(q).add(S.p); if (S.heave) v.sub(S.heave); return v; }
    function headSit(S) { const v = headIn.clone().sub(sit0.p).applyAxisAngle(X, clamp(sit0.pitch - S.pitch, -0.35, 1.2) * 0.62).applyQuaternion(rot(Y, S.h)), c = S.p.clone(); if (S.calm > 0) c.lerp(local(S.perch, sit0.p.x, sit0.p.y, sit0.p.z), S.calm); return c.add(v); }

    api.flight = {
        numbers: N, rig, plan, wings, state: stateAt, morphs: { sleek: 0, rouse: 0 },
        at(t) { const S = stateAt(t), p = S.p.clone().applyMatrix4(group.matrix); return { ...S.info, height: p.y, place: p.toArray(), heading: S.h }; },
        get acts() { return acts; }, apply, on: true,
    };
    // ---------------------------------------------------------------------------------------- the old contract (spine.js hands these calls on)
    let now = 0, home = null, stay = null;
    function onward(via, o = {}) {                                                        // from where he is in the air: another way, begun as he flies
        const i = actAt(now), a = acts[i];
        if (a.kind !== 'fly') return null;
        const s = a.f.at(now - a.t0, { p: V() }), to = { at: a.to.at, h: a.to.h }, f = planFlight(N, { p: s.p.clone(), h: s.h, v: s.v, y1: Math.tan(s.climb) }, { p: touchAt(to), h: to.h, y1: rig.table.law ? -0.06 : 0.45, v: N.touch.speed }, via, seed + 77 + acts.length);
        cache.clear();
        acts = [{ ...a, t1: now }, { kind: 'fly', t0: now, t1: now + f.T, f, from: to, to, o: { fly: via, ...o }, air: true, was: { ...a, was: undefined } }, { kind: 'sit', t0: now + f.T, t1: Infinity, at: to.at, h: to.h, o: {} }];
        return now + f.T;
    }
    api.flight.contract = {
        // he leaves his perch and circles over it, height metres up; land() brings him back
        fly(height = 4, o = {}) {
            const g = group.position, y = group.rotation.y, r = (o.radius ?? N.glide.speed ** 2 / (G * Math.tan(N.bank.circle * RAD))) * size();
            home = { at: g.toArray(), heading: y };
            const said = plan([{ sit: PRE + 0.2, at: home.at, heading: y }, { fly: { circle: { centre: [g.x + Math.cos(y) * r, g.z - Math.sin(y) * r], radius: r, height: g.y + height, turns: o.turns ?? 5 } }, to: home }], now);
            stay = o.turns ? null : { circle: { ...acts[1].o.fly.circle, centre: toLocal([g.x + Math.cos(y) * r, 0, g.z - Math.sin(y) * r]).toArray().filter((_, k) => k !== 1), radius: r / size(), height: toLocal([g.x, g.y + height, g.z]).y } };
            return said;
        },
        land() { stay = null; return onward({}); },
        get flying() { return acts[actAt(now)].kind === 'fly'; },
        pose() { const S = stateAt(now), p = S.p.clone().applyMatrix4(group.matrix); return { x: p.x, y: p.y, z: p.z, heading: S.h + group.rotation.y }; },
        moving() { return acts[actAt(now)].kind === 'fly'; },
    };
    // what else a frame may move (talking, blinking) starts from rest
    const LOOSE = ['jaw', 'upper_bill', 'tongue_0', 'tongue_1', 'eye_L', 'eye_R', 'lid_upper_L', 'lid_upper_R', 'lid_lower_L', 'lid_lower_R', 'nictitans_L', 'nictitans_R'].filter((n) => B(n) && rig.rest.get(n));
    const LIDS = LOOSE.filter((n) => /^(lid|eye)_/.test(n)), BILL = LOOSE.filter((n) => /^(jaw|upper_bill|tongue_\d)$/.test(n));
    // he blinks once in five seconds or so: shut in seven hundredths of a second, open again in twelve; through a shake the eyes stay shut
    const blink = (t) => { let k = 0; for (const c of [Math.floor(t / 5.2) - 1, Math.floor(t / 5.2)]) { const w = t - (c + 0.05 + 0.8 * hash(((c % 4096) + 4096) % 4096, seed + 51)) * 5.2; k = Math.max(k, step(0, 0.07, w) * (1 - step(0.10, 0.22, w))); } return k; };
    const inner = api.update, pose0 = api.takePose;
    if (pose0) api.takePose = (...a) => { api.flight.on = false; pose0(...a); };                 // (a pose of the caller's holds until the next plan)
    api.update = (t) => {
        inner(t);
        now = t;
        if (!api.flight.on) return;
        if (stay) { const a = acts[actAt(t)]; if (a.kind === 'fly' && t > a.t0 + a.f.tOut - 2.5) onward(stay); }                  // round and round until he is called down
        for (const n of LOOSE) { const r = rig.rest.get(n); B(n).quaternion.copy(r.q); B(n).position.copy(r.p); }
        const S = stateAt(t), shut = Math.max(S.eyes ?? 0, blink(t));
        if (shut > 0 && rig.pose.eyes) for (const n of LIDS) { const r = rig.rest.get(n), e = rig.pose.eyes.get(n); B(n).quaternion.slerpQuaternions(r.q, e.q, shut); B(n).position.lerpVectors(r.p, e.p, Math.min(1, shut * 2.5)); }
        const gape = clamp(Math.max(S.bill ?? 0, api.flight.bill ?? 0), 0, 1);                     // (flight.bill: held open by the caller, 0 .. 1)
        if (gape > 0 && rig.pose.bill) for (const n of BILL) { const r = rig.rest.get(n), e = rig.pose.bill.get(n); B(n).quaternion.slerpQuaternions(r.q, e.q, gape); B(n).position.lerpVectors(r.p, e.p, gape); }
        apply(S, t);
        api.flight.morphs.eyes = shut; api.flight.morphs.bill = gape;
        group.updateMatrixWorld(true);
    };
    return api.flight;
}

// wings on any other creature, folded, spread, beating: worn_wings.js (mountWings)
