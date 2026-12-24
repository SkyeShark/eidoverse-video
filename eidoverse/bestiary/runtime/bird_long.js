// bird_long.js: WHAT A BIRD WITH A LONG BARE NECK NEEDS (crane, heron, swan, flamingo; the first of them, a crane, follows): bird_body.js leads the short necks as one soft curve of plumage whose length gives way; here every vertebra keeps its length.
//   the body's record says  neck: { long: true, chest: .5, skull: .3, far: .985 }        chest, skull: how stiffly the first link follows the chest and the last one the skull (1: like any joint between two vertebrae); far: the most he stretches, share of the neck's length
// No numbers of this kind in a record: nothing here is called.
import { maths } from './bird_body.js';

// THE CHAIN: n links from the chest A to the skull B, each as long as at rest. Of all ways to lie between A and B it takes the one whose bends differ least from those at rest, shared evenly by all joints: near rest it is his S, far out a light arc, drawn in a deeper S.
//   P: the joints at rest [n + 1 places], in the bird's own rest world (+z ahead, +y up); returns solve(A, B, T, H): T the trunk's move from rest, H the head's (12 numbers each) -> the joints' moves from rest
export function makeLongNeck(P, opts = {}) {
    const { add, sub, dot, len, cross, unit, scale, mul, inv, way, about, clamp, sm } = maths, frame = maths.frame, lat = [1, 0, 0];
    const n = P.length - 1, l = [], a0 = new Float64Array(n), F0 = []; let L = 0;
    for (let i = 0; i < n; i++) { const d = sub(P[i + 1], P[i]); l.push(len(d)); L += l[i]; let a = Math.atan2(d[1], d[2]); if (i) { while (a - a0[i - 1] > Math.PI) a -= 2 * Math.PI; while (a - a0[i - 1] < -Math.PI) a += 2 * Math.PI; } a0[i] = a; F0.push(inv(frame(d, lat, P[i]))); }
    const kA = opts.chest ?? 0.5, kB = opts.skull ?? 0.3, far = opts.far ?? 0.985, c = new Float64Array(n); for (let i = 1; i < n; i++) c[i] = a0[i] - a0[i - 1];
    const bend = opts.bend || null, k = (i) => (bend ? bend[i - 1] ?? 1 : 1);                      // (some joints may be stiffer than others)
    // the stiffness of the chain, turned round once: K x = b with x the links' ways over level
    const K = Array.from({ length: n }, () => new Float64Array(n)), Ki = Array.from({ length: n }, (_, i) => { const r = new Float64Array(n); r[i] = 1; return r; });
    K[0][0] += kA; K[n - 1][n - 1] += kB; for (let i = 1; i < n; i++) { const q = k(i); K[i][i] += q; K[i - 1][i - 1] += q; K[i][i - 1] -= q; K[i - 1][i] -= q; }
    for (let i = 0; i < n; i++) { const p = K[i][i]; for (let j = 0; j < n; j++) { K[i][j] /= p; Ki[i][j] /= p; } for (let r = 0; r < n; r++) if (r !== i) { const q = K[r][i]; if (q) for (let j = 0; j < n; j++) { K[r][j] -= q * K[i][j]; Ki[r][j] -= q * Ki[i][j]; } } }
    const mean = a0.reduce((s, x, i) => s + x * l[i], 0) / L, dB = a0[n - 1];
    function solve(A, B, T, H) {
        const f = way(T, [0, 0, 1]), u = way(T, [0, 1, 0]), w = way(T, lat), D = sub(B, A), m = new Float64Array(n);
        // ---- what lies beside his own plane: the upper joints lean over to it, more the nearer they are to the skull
        const Dw = dot(D, w); let g = 0; for (let i = 0; i < n; i++) g += l[i] * ((i + 1) / n) ** 1.4;
        const lean = new Float64Array(n); for (let i = 0; i < n; i++) { lean[i] = Math.asin(clamp(Dw * ((i + 1) / n) ** 1.4 / g, -0.94, 0.94)); m[i] = l[i] * Math.cos(lean[i]); }
        const X = [dot(D, f), dot(D, u)], M = m.reduce((s, x) => s + x, 0), want = Math.min(Math.hypot(X[0], X[1]), M * 0.9995), dir = Math.atan2(X[1], X[0]);
        // ---- a first shape that already fits: his own bends made shallower or deeper until the way from end to end is right, then turned toward the skull
        const chord = (s) => { let x = 0, y = 0; for (let i = 0; i < n; i++) { const a = s * (a0[i] - mean); x += m[i] * Math.cos(a); y += m[i] * Math.sin(a); } return [Math.hypot(x, y), Math.atan2(y, x)]; };
        let lo = 0, hi = 2.6; for (let i = 0; i < 22; i++) { const s = (lo + hi) / 2; if (chord(s)[0] > want) lo = s; else hi = s; }
        const s0 = (lo + hi) / 2, turn = dir - chord(s0)[1], x = new Float64Array(n); for (let i = 0; i < n; i++) x[i] = s0 * (a0[i] - mean) + turn;
        // ---- what the ends ask for
        const e = way(H, [0, Math.sin(dB), Math.cos(dB)]), ex = dot(e, f), ey = dot(e, u), seen = Math.hypot(ex, ey); let aB = Math.atan2(ey, ex); while (aB - x[n - 1] > Math.PI) aB -= 2 * Math.PI; while (aB - x[n - 1] < -Math.PI) aB += 2 * Math.PI;
        aB = x[n - 1] + (aB - x[n - 1]) * sm(seen / 0.5);                                            // (a head turned far aside says little about the bend in this plane)
        const b = new Float64Array(n); b[0] = kA * a0[0]; b[n - 1] += kB * aB; for (let i = 1; i < n; i++) { b[i] += k(i) * c[i]; b[i - 1] -= k(i) * c[i]; }
        const free = new Float64Array(n); for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) free[i] += Ki[i][j] * b[j];
        // ---- the calmest shape among those that fit (both ends held by two pulls)
        const Jx = new Float64Array(n), Jy = new Float64Array(n), Qx = new Float64Array(n), Qy = new Float64Array(n), to = [Math.cos(dir) * want, Math.sin(dir) * want];
        for (let it = 0; it < 14; it++) {
            let gx = -to[0], gy = -to[1]; for (let i = 0; i < n; i++) { const cs = Math.cos(x[i]), sn = Math.sin(x[i]); gx += m[i] * cs; gy += m[i] * sn; Jx[i] = -m[i] * sn; Jy[i] = m[i] * cs; }
            for (let i = 0; i < n; i++) { let p = 0, q = 0; for (let j = 0; j < n; j++) { p += Ki[i][j] * Jx[j]; q += Ki[i][j] * Jy[j]; } Qx[i] = p; Qy[i] = q; }
            let axx = 0, axy = 0, ayy = 0, rx = -gx, ry = -gy; for (let i = 0; i < n; i++) { axx += Jx[i] * Qx[i]; axy += Jx[i] * Qy[i]; ayy += Jy[i] * Qy[i]; const d = x[i] - free[i]; rx += Jx[i] * d; ry += Jy[i] * d; }
            const soft = 1e-7 * (axx + ayy); axx += soft; ayy += soft; const det = axx * ayy - axy * axy, px = (rx * ayy - ry * axy) / det, py = (ry * axx - rx * axy) / det;
            let big = 0; for (let i = 0; i < n; i++) { const d = free[i] + Qx[i] * px + Qy[i] * py - x[i]; Jx[i] = d; big = Math.max(big, Math.abs(d)); }
            const step = Math.min(1, 0.35 / Math.max(big, 1e-9)); for (let i = 0; i < n; i++) x[i] += step * Jx[i]; if (big < 1e-5) break;
        }
        // ---- the links in the world, the side carried along without a twist, then what the skull is turned more than the chest, mostly in the upper half
        const t = [], p = [A.slice()]; for (let i = 0; i < n; i++) { const cl = Math.cos(lean[i]), sl = Math.sin(lean[i]), d = add(scale(add(scale(f, Math.cos(x[i])), u, Math.sin(x[i])), cl), w, sl); t.push(d); p.push(add(p[i], d, l[i])); }
        const miss = sub(B, p[n]); let run = 0; for (let i = 1; i <= n; i++) { run += l[i - 1]; p[i] = add(p[i], miss, run / L); }                                                          // (what the rounding leaves, a thousandth of a link)
        const side = []; let s = unit(add(w, t[0], -dot(w, t[0]))); side.push(s); for (let i = 1; i < n; i++) { s = unit(add(s, t[i], -dot(s, t[i]))); side.push(s); }
        const hl = way(H, lat), e1 = unit(add(hl, t[n - 1], -dot(hl, t[n - 1]))), tw = Math.atan2(dot(cross(side[n - 1], e1), t[n - 1]), dot(side[n - 1], e1)) / (Math.PI / 180);
        return t.map((d, i) => mul(frame(d, way(about(d, tw * sm(((i + 0.5) / n - 0.12) / 0.88)), side[i]), p[i]), F0[i]));
    }
    return { solve, length: L, far, links: l };
}

// A STROKE OF HIS OWN: { words: { up: [nine moments of one beat, wings at the top first], .. }, deep: { .. as he leaves the ground }, lag: { word: share of a beat it comes later }, trail: { by, up, down } }: the hand does what the shoulder did `by` of a beat before, bent up by the air less than it hangs down after the arm: so the beat runs outward as a wave
import { waveAt } from './wing_law.js';
export function strokeState(p, { slow = 0, size = 1, held = {}, K } = {}) {
    const { mix, clamp } = maths, o = {}, at = (k, x) => mix(waveAt(K.words[k], x), waveAt(K.deep?.[k] ?? K.words[k], x), slow);
    for (const k in K.words) o[k] = at(k, p - (K.lag?.[k] ?? 0));
    const t = K.trail; if (t) { const d = at('up', p - t.by) - at('up', p), r = Math.sqrt(d * d + 36) - 6; o.hand = (o.hand ?? 0) + d * (t.up + t.down) / 2 + r * (t.up - t.down) / 2; }
    for (const k of new Set([...Object.keys(o), ...Object.keys(held)])) o[k] = mix(held[k] ?? (k === 'open' ? 1 : 0), o[k] ?? 0, size);
    o.fold = clamp(o.fold ?? 0, -0.2, 1); o.open = clamp(o.open ?? 1, 0, 1.05);
    return o;
}

// THE HEAD ON ITS ARC: from where it is on the ground (S, the walker's state) to where it is in the air (eye), round the neck's foot, never through the chest. now: the trunk as it stands between the two; fly: the trunk in the air; foot: the neck's foot in the trunk's own frame (out, up, ahead)
export function onArc(S, now, fly, foot, eye, k) {
    const { add, sub, dot, len, scale, turned, way, mix, unit } = maths, at = (b) => add(b.at, way(turned(b.yaw, b.pitch, b.roll), foot));
    const a = sub(S.head.at, at(S)), b = sub(eye, at(fly)), la = len(a), lb = len(b), ua = scale(a, 1 / la), ub = scale(b, 1 / lb), c = Math.max(-1, Math.min(1, dot(ua, ub))), w = Math.acos(c), s = Math.sin(w);
    const d = s < 1e-4 ? unit(add(scale(ua, 1 - k), ub, k)) : add(scale(ua, Math.sin((1 - k) * w) / s), ub, Math.sin(k * w) / s);
    return add(at(now), d, mix(la, lb, k));
}

// LONG WINGS AFTER THE LANDING: the last beat runs out, they are held up and open for a moment, then laid down. laying: { still: seconds after the touch until they are held, from: when he begins to fold, takes: seconds, held: { the raised wing }, way: [[share of the time, { state }], .. from raised to shut] }
export function laidDown(L, w, t) {
    const { sm, mix } = maths, still = L.still ?? 0.35, k = sm((t + 0.1) / (still + 0.1)), o = {}, held = L.held;
    const x = Math.max(0, Math.min(1, (t - L.from) / L.takes)), W = [[0, held], ...L.way]; let i = 0; while (i < W.length - 2 && x > W[i + 1][0]) i++;
    const names = new Set([...Object.keys(w), ...W.flatMap((q) => Object.keys(q[1]))]);
    // (a smooth line through the states: no stop at any of them)
    const val = (j, n) => W[Math.max(0, Math.min(W.length - 1, j))][1][n] ?? (n === 'open' ? 1 : 0), tm = (j) => W[Math.max(0, Math.min(W.length - 1, j))][0], h = tm(i + 1) - tm(i) || 1, u = Math.max(0, Math.min(1, (x - tm(i)) / h));
    const slope = (j, n) => (j <= 0 || j >= W.length - 1 ? 0 : (() => { const a = (val(j, n) - val(j - 1, n)) / (tm(j) - tm(j - 1)), b = (val(j + 1, n) - val(j, n)) / (tm(j + 1) - tm(j)); return a * b <= 0 ? 0 : 2 * a * b / (a + b); })());
    for (const n of names) { const p0 = val(i, n), p1 = val(i + 1, n), m0 = slope(i, n) * h, m1 = slope(i + 1, n) * h, u2 = u * u, u3 = u2 * u, y = p0 * (2 * u3 - 3 * u2 + 1) + m0 * (u3 - 2 * u2 + u) + p1 * (3 * u2 - 2 * u3) + m1 * (u3 - u2); o[n] = mix(w[n] ?? (n === 'open' ? 1 : 0), y, k); }
    return o;
}

// A LONG LEG THAT STANDS NEARLY STRAIGHT: where the foot lies almost out of reach the thigh gives way softly, long before the heel is stretched, never in steps. knee(a): the knee's place with the thigh swung by a degrees; F the foot; fem the angle asked for; L shin + shank; soft: [from which share of L on he gives way, the share he never exceeds]
export function thighGives(knee, F, fem, L, soft) {
    const { sub, len } = maths, d = (a) => len(sub(F, knee(a))), d0 = d(fem), r1 = soft[0] * L, r2 = soft[1] * L; if (d0 <= r1) return fem;
    const want = r1 + (r2 - r1) * (1 - Math.exp(-(d0 - r1) / (r2 - r1))), way = d(fem + 0.5) < d(fem - 0.5) ? 1 : -1; let a = 0, b = 0;
    while (b < 90 && d(fem + way * b) > want) { a = b; b += 6; if (d(fem + way * b) > d(fem + way * a)) break; }
    if (d(fem + way * b) > want) { let lo = Math.max(0, a - 6), hi = b; for (let i = 0; i < 26; i++) { const p = lo + (hi - lo) * 0.382, q = lo + (hi - lo) * 0.618; if (d(fem + way * p) < d(fem + way * q)) hi = q; else lo = p; } return fem + way * (lo + hi) / 2; }      // (out of reach whatever he does: as near as he comes)
    for (let i = 0; i < 26; i++) { const m = (a + b) / 2; if (d(fem + way * m) > want) a = m; else b = m; } return fem + way * (a + b) / 2;
}

// THE STEP OF A LONG LEG: from where the foot leaves the ground to where it comes down; it is lifted first, travels, hangs a moment and is set down. In a walk it rests over the ground at both ends; the faster he goes, the more the foot goes with the body from the first moment on (a foot that waited where it left the ground would be a leg's length behind him).
// steps: { lift: [mm, by speed], peak: when it is highest (share of the swing), late: how late it sets out, run: [from this speed on, wholly at this one (m/s)], with: how much it goes with the body then, meet: how much of that is left as it comes down }     B: how far the body goes during the swing (mm), th: where to
export function longStep(K, s, lo, to, y0, sole, lift, B = 0, th = 0, v = 0) {
    const { sm, mix, clamp } = maths, sm5 = (x) => { x = clamp(x, 0, 1); return x * x * x * (x * (6 * x - 15) + 10); }, p = K.peak ?? 0.42, h = s * s * (3 - 2 * s), k = K.run ? sm((v - K.run[0]) / (K.run[1] - K.run[0])) : 0;
    const e = mix(sm5(Math.pow(clamp(s, 0, 1), K.late ?? 0.95)), h, k), w = k * (K.with ?? 0.7) * B * (s - h) * mix(1, K.meet ?? 0.35, sm((s - 0.3) / 0.5));
    const b = 2.1, a = b * p / (1 - p), hill = Math.pow(s, a) * Math.pow(1 - s, b) / (Math.pow(p, a) * Math.pow(1 - p, b));
    return [mix(lo[0], to[0], e) + w * Math.sin(th), sole + (y0 - sole) * (1 - sm(s / 0.5)) + lift * hill, mix(lo[1], to[1], e) + w * Math.cos(th)];
}

// THE LEGS LET DOWN: from where they trail to where they hang, round the hips as a pendulum goes, not straight through the belly. b, f: the foot's two places, hip: the hips, r: 0 trailing .. 1 hanging; bend: how much shorter the leg is half way
export function legDown(b, f, hip, r, bend = 0.05) {
    const { sub, len, clamp } = maths, B = sub(b, hip), F = sub(f, hip), lb = len(B), lf = len(F), w = Math.acos(clamp((B[0] * F[0] + B[1] * F[1] + B[2] * F[2]) / (lb * lf), -1, 1)), s = Math.sin(w), p = s < 1e-4 ? 1 - r : Math.sin((1 - r) * w) / s, q = s < 1e-4 ? r : Math.sin(r * w) / s, l = (lb + (lf - lb) * r) * (1 - bend * Math.sin(Math.PI * r));
    return hip.map((v, j) => v + (B[j] / lb * p + F[j] / lf * q) * l);
}

// A FOOT OUT OF REACH in the leap: the leg is stretched softly to its utmost and draws the foot after it, long before it would snap straight. far: [from which share of the whole leg on, the share it never exceeds]
export function softReach(H, F, L, far) {
    const { sub, len } = maths, D = sub(F, H), d = len(D) / L; if (d <= far[0]) return F;
    const k = (far[0] + (far[1] - far[0]) * (1 - Math.exp(-(d - far[0]) / Math.max(1e-6, far[1] - far[0])))) / d; return H.map((v, j) => v + D[j] * k);
}

// THE SLIM BODY BELONGS TO THE OPEN WING: how far the plumage may be drawn in: 0 under a shut wing (its feathers lie on the loose body, a slimmer one would come through them) .. 1 when both are two thirds open
export function slimBy(w) { const { sm } = maths; return 1 - sm((Math.max(w.L.fold, w.R.fold) - 0.30) / 0.55); }

// WORDS MADE OF STATES. A table may have acts: { word: { takes: seconds, air: [from, to] (shares of it: no foot on the ground), way: [[share, state], ..] } }: a crane's dance (bow, leap, sky, wide), feeding: every word a list of states, {} = as he would stand or walk anyway; between them one smooth line, no stop at any of them.
//   state: up, ahead, side (mm, of the hips), pitch, roll, turn (degrees, of the trunk), neck: [degrees over the level, share of its whole length, degrees the bill points up], wings: { the words of wing_law.js, for both; L: { }, R: { } for one }, legs: { L: [out, up, ahead] from the hips, R }, femur, toes, curl (in the air), bill 0 .. 1, call (notes a second), fan, tail (down), rouse
//   say({ act: 'leap', size: 1.2, slow: 1, ahead: 0.6, side: 0, turn: 90 })     size: how high and wide, slow: how much longer it takes, ahead, side (metres of the living bird) and turn: where he comes down
const SHUT_ = { fold: 1, up: 0, fore: 0, nose: 0, hand: 0, tips: 0, open: 1 };
export function makeActs(N) {
    const { mix, clamp, sm, RAD, turned, way, add, sub, len } = maths, D = N.acts, acts = [], foot = N.air?.foot ?? [0, 115, 313], LAG = { hand: 0.045, tips: 0.07, fold: 0.02, wash: 0.05 };
    // a smooth line through the states that know this word: [[share, value], ..]
    const line = (P, x) => {
        const n = P.length; if (!n) return 0; if (x <= P[0][0]) return P[0][1]; if (x >= P[n - 1][0]) return P[n - 1][1];
        let i = 0; while (x > P[i + 1][0]) i++;
        const s = (j) => (j <= 0 || j >= n - 1 ? 0 : (() => { const a = (P[j][1] - P[j - 1][1]) / (P[j][0] - P[j - 1][0]), b = (P[j + 1][1] - P[j][1]) / (P[j + 1][0] - P[j][0]); return a * b <= 0 ? 0 : 2 * a * b / (a + b); })());
        const h = P[i + 1][0] - P[i][0], u = (x - P[i][0]) / h, u2 = u * u, u3 = u2 * u; return P[i][1] * (2 * u3 - 3 * u2 + 1) + s(i) * h * (u3 - 2 * u2 + u) + P[i + 1][1] * (3 * u2 - 2 * u3) + s(i + 1) * h * (u3 - u2);
    };
    const W = {}, pick = (w, f) => D[w].way.map(([x, s]) => [x, f(s)]), some = (w, f) => pick(w, f).filter((q) => q[1] !== undefined);
    for (const w in D) {
        const o = W[w] = { of: {}, neck: [0, 1, 2].map((j) => some(w, (s) => s.neck?.[j])), neckOn: pick(w, (s) => (s.neck ? 1 : 0)), wingOn: pick(w, (s) => (s.wings ? 1 : 0)), wings: {}, legs: {} };
        for (const n of ['up', 'ahead', 'side', 'pitch', 'roll', 'turn', 'femur', 'toes', 'curl', 'bill', 'call', 'fan', 'tail', 'rouse']) o.of[n] = pick(w, (s) => s[n] ?? 0);
        for (const sd of ['L', 'R']) {
            const of = (s) => (s.wings ? { ...s.wings, ...(s.wings[sd] || {}) } : undefined), names = new Set(D[w].way.flatMap(([, s]) => Object.keys(of(s) ?? {})).filter((n) => n !== 'L' && n !== 'R'));
            o.wings[sd] = {}; for (const n of names) o.wings[sd][n] = some(w, (s) => (s.wings ? of(s)[n] ?? SHUT_[n] ?? 0 : undefined));
            o.legs[sd] = [0, 1, 2].map((j) => some(w, (s) => s.legs?.[sd]?.[j]));
        }
    }
    const long = (a) => D[a.act].takes * (a.slow ?? 1), now = (t) => { let x = null; for (const a of acts) if (a.t <= t && t < a.t + long(a)) x = a; return x; };
    const goes = (a) => !!(a.ahead || a.side || a.turn) && !!D[a.act].air, landed = (a) => a.t + long(a) * D[a.act].air[1] - 0.05;
    const to = (a, from) => { const p = from(a.t), c = Math.cos(p.th), s = Math.sin(p.th), x = (a.side ?? 0) * 1000, z = (a.ahead ?? 0) * 1000; return { x: p.x + x * c + z * s, z: p.z - x * s + z * c, th: p.th + (a.turn ?? 0) * RAD, from: p }; };
    return {
        acts, add(q) { const a = { ...q, act: q.act ?? q.dance }; if (!W[a.act]) return false; acts.push(a); acts.sort((x, y) => x.t - y.t); return true; }, cut(t) { for (let i = acts.length - 1; i >= 0; i--) if (acts[i].t >= t) acts.splice(i, 1); },
        // (a leap that goes somewhere: the walker's path is set down where he lands)
        move(t0, t1, from) { for (const a of acts) if (goes(a) && t0 < landed(a) && landed(a) <= t1) { const { x, z, th } = to(a, from); return { x, z, th }; } return null; },
        over(t, S, from) {
            const a = now(t); if (!a) return S;
            const w = W[a.act], x = (t - a.t) / long(a), size = a.size ?? 1, o = (n) => line(w.of[n], x), sc = (v) => (v > 0 ? v * size : v * mix(1, size, 0.5));
            // ---- the trunk
            let yaw = S.yaw + o('turn'), at = S.at.slice(); const A = D[a.act].air, u = A ? clamp((x - A[0]) / (A[1] - A[0]), 0, 1) : 0, off = A ? sm(u / 0.16) * (1 - sm((u - 0.84) / 0.16)) : 0;
            if (goes(a)) { const q = to(a, from), e = mix(u, sm(u), 0.35), k = t < landed(a) ? e : e - 1; at[0] += (q.x - q.from.x) * k; at[2] += (q.z - q.from.z) * k; yaw += (a.turn ?? 0) * k; }
            const sy = Math.sin(yaw * RAD), cy = Math.cos(yaw * RAD), pitch = S.pitch + o('pitch'), roll = S.roll + o('roll'), out = o('side'), ah = o('ahead');
            at = [at[0] + out * cy + ah * sy, at[1] + sc(o('up')), at[2] - out * sy + ah * cy];
            const nf = (b) => add(b.at, way(turned(b.yaw, b.pitch, b.roll), foot)), F0 = nf(S), F1 = nf({ at, yaw, pitch, roll });
            // ---- the head goes round the neck's foot: from where it is to where the word wants it
            const on = clamp(line(w.neckOn, x), 0, 1), d0 = sub(S.head.at, F0), l0 = len(d0), full = N.neckFull ?? 600, a0 = Math.atan2(d0[1], Math.hypot(d0[0], d0[2])) / RAD, ang = mix(a0, line(w.neck[0], x), on) * RAD, l1 = mix(l0, line(w.neck[1], x) * full, on);
            const near = (d) => ((d + 540) % 360 + 360) % 360 - 180, wy = yaw + near(Math.atan2(d0[0], d0[2]) / RAD - S.yaw) * (1 - on), hy = yaw + near(S.head.yaw - S.yaw) * (1 - on);
            const head = { at: [F1[0] + l1 * Math.cos(ang) * Math.sin(wy * RAD), F1[1] + l1 * Math.sin(ang), F1[2] + l1 * Math.cos(ang) * Math.cos(wy * RAD)], yaw: hy, pitch: mix(S.head.pitch, line(w.neck[2], x), on), roll: S.head.roll * (1 - on) };
            // ---- the wings: arm first, hand and feathers' ends after it
            const wn = clamp(line(w.wingOn, x), 0, 1), wings = {};
            for (const sd of ['L', 'R']) { const q = { ...S.wings[sd] }; for (const n of new Set([...Object.keys(w.wings[sd]), ...Object.keys(q)])) { if (typeof (q[n] ?? 0) !== 'number') continue; const P = w.wings[sd][n], v = P?.length ? line(P, x - (LAG[n] ?? 0) / long(a)) : SHUT_[n] ?? 0; q[n] = mix(q[n] ?? SHUT_[n] ?? 0, v, wn); } wings[sd] = q; }
            // ---- the legs: they stay where the walker has them, or hang from the hips
            const legs = {}; for (const [sd, g] of [['L', 1], ['R', -1]]) {
                const L = { ...S.legs[sd] }, P = w.legs[sd];
                if (off > 0 && P[0].length) { const h = P.map((q) => line(q, x)), f = [at[0] + g * h[0] * cy + h[2] * sy, at[1] + h[1], at[2] - g * h[0] * sy + h[2] * cy], G = L.foot; L.foot = G.map((v, j) => mix(v, f[j], off)); L.toes = mix(L.toes ?? 0, o('toes'), off); L.curl = mix(L.curl ?? 0, o('curl'), off); L.femur = mix(L.femur ?? 0, o('femur'), off); L.yaw = L.yaw + near(yaw - L.yaw) * off; L.palm = mix(L.palm ?? 0, 0.4, off); }
                if (A && x > A[0] - 0.08 && x < A[1] + 0.08) L.far = N.air?.back?.far ?? [0.95, 0.99]; if (N.floor != null) L.floor = N.floor; legs[sd] = L;
            }
            const call = o('call'), openOf = (q) => sm(((N.spread?.[0] ?? 0.95) - q.fold) / (N.spread?.[1] ?? 0.42));
            return {
                ...S, at, yaw, pitch, roll, head, legs, wings, open: Math.max(openOf(wings.L), openOf(wings.R)), rouse: Math.max(S.rouse ?? 0, o('rouse')),
                bill: Math.max(S.bill ?? 0, o('bill') * (call > 0 ? 0.35 + 0.65 * Math.max(0, Math.sin(2 * Math.PI * call * (t - a.t))) : 1)), tail: { ...S.tail, fan: Math.max(S.tail.fan, o('fan')), down: S.tail.down + o('tail') }, info: { ...S.info, hop: Math.max(0, at[1] - S.at[1]), feet: S.info.feet.map((v) => v && off < 0.5), act: a.act },
            };
        },
    };
}
