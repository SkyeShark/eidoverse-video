// skin_wings.js: GREAT WINGS OF SKIN, worn by an animal that keeps its four legs: an arm, a thumb with a claw, four long fingers, and skin between them down along the flank to the hip.
//
//   const c = await create({ remix: 'dragon' }), w = c.worn.wings;
//   w.fold(1, 2.6)              shut in 2.6 seconds (a third word 'L' or 'R': one wing only)          w.spread({ in: 2.4 })      both straight out          w.sun('L')      one held to the sun
//   w.order({ to: 'high', in: 4.6 })      any stance of STANCES by its name, or its own numbers { fold, lift, sweep, nose, fan, droop, billow, elbow, side, at }          w.shake()      loose for a moment, then shut
//   a film's plan: { remix: { name: 'dragon', parts: { wings: { schedule: [[0.7, { to: 'shut', in: 4.8 }], [10.6, { to: 'high', in: 4.8 }]] } } } }          a picture: parts: { wings: { hold: { L: { fold: 0.2, lift: 48 }, R: { fold: 1 } } } }
//
// HOW IT IS MADE. The skin is no picture stretched between bones by their weights alone (two fingers that close would squeeze it flat): it is a net of small places, and this file works out where each of them lies from where the bones
// are: between two open fingers the skin hangs a little, between two that close it gives way toward the body in a fold, drawn together by itself as such skin is (it is full of elastic threads), like the cloth of an umbrella. The mesh
// hangs on these places as on joints, each with its own directions and its own shrinking, so its light, its shadow and its motion are the ordinary ones of any skinned animal.
//   shut     the arm lies back along his side, the wrist forward beside the shoulder, the fingers back over hip and tail; everything goes with the bend of his trunk, not with one bone
//   spread   from the shoulder outward in one plane
//   between  every joint has its own time: the shoulder lifts first, elbow and wrist open, the fingers last (shutting: the other way round)
// THE NUMBERS come out of the wing's glb (extras.bestiary.skin_wings): lengths, both stances, the line along his flank, the joints of the wearer they hang on. The left wing is worked out; the right one is the same in a mirror.
const RAD = Math.PI / 180, clamp = (x, a, b) => (x < a ? a : x > b ? b : x), sm = (x) => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); }, step = (a, b, x) => sm((x - a) / (b - a)), mix = (a, b, k) => a + (b - a) * k;
const smoother = (x) => { x = clamp(x, 0, 1); return x * x * x * (x * (6 * x - 15) + 10); };
const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len = (a) => Math.hypot(a[0], a[1], a[2]);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = (a) => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, lerp = (a, b, k) => [mix(a[0], b[0], k), mix(a[1], b[1], k), mix(a[2], b[2], k)];

// ---------------------------------------------------------------- turns as four numbers [x, y, z, w]
const qmul = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
const qinv = (q) => [-q[0], -q[1], -q[2], q[3]], qrot = (q, v) => { const t = cross([q[0], q[1], q[2]], v).map((x) => 2 * x), c = cross([q[0], q[1], q[2]], t); return [v[0] + q[3] * t[0] + c[0], v[1] + q[3] * t[1] + c[1], v[2] + q[3] * t[2] + c[2]]; };
const qaxis = (a, deg) => { const u = unit(a), s = Math.sin(deg * RAD / 2); return [u[0] * s, u[1] * s, u[2] * s, Math.cos(deg * RAD / 2)]; };
function qslerp(a, b, k) { let d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3], s = 1; if (d < 0) { d = -d; s = -1; } if (d > 0.99995) { const q = a.map((x, i) => mix(x, s * b[i], k)), l = Math.hypot(...q); return q.map((x) => x / l); } const t = Math.acos(d), u = Math.sin((1 - k) * t) / Math.sin(t), v = Math.sin(k * t) / Math.sin(t) * s; return a.map((x, i) => u * x + v * b[i]); }
// a bone's directions: x along it, y the wing's back (what looks up when it is spread), z = x × y its leading side
function frame(d, n) { const x = unit(d), z = unit(cross(x, n)), y = cross(z, x); return fromAxes(x, y, z); }
function fromAxes(x, y, z) {
    const m00 = x[0], m10 = x[1], m20 = x[2], m01 = y[0], m11 = y[1], m21 = y[2], m02 = z[0], m12 = z[1], m22 = z[2], t = m00 + m11 + m22; let q;
    if (t > 0) { const s = 0.5 / Math.sqrt(t + 1); q = [(m21 - m12) * s, (m02 - m20) * s, (m10 - m01) * s, 0.25 / s]; } else if (m00 > m11 && m00 > m22) { const s = 2 * Math.sqrt(1 + m00 - m11 - m22); q = [0.25 * s, (m01 + m10) / s, (m02 + m20) / s, (m21 - m12) / s]; } else if (m11 > m22) { const s = 2 * Math.sqrt(1 + m11 - m00 - m22); q = [(m01 + m10) / s, 0.25 * s, (m12 + m21) / s, (m02 - m20) / s]; } else { const s = 2 * Math.sqrt(1 + m22 - m00 - m11); q = [(m02 + m20) / s, (m12 + m21) / s, 0.25 * s, (m10 - m01) / s]; }
    const l = Math.hypot(...q); return q.map((v) => v / l);
}
const M = (x, y, z, p) => [x[0], x[1], x[2], 0, y[0], y[1], y[2], 0, z[0], z[1], z[2], 0, p[0], p[1], p[2], 1];
const at4 = (m, p) => [m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12], m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13], m[2] * p[0] + m[6] * p[1] + m[10] * p[2] + m[14]], way4 = (m, v) => [m[0] * v[0] + m[4] * v[1] + m[8] * v[2], m[1] * v[0] + m[5] * v[1] + m[9] * v[2], m[2] * v[0] + m[6] * v[1] + m[10] * v[2]];
export const mirror4 = (m) => [m[0], -m[1], -m[2], 0, -m[4], m[5], m[6], 0, -m[8], m[9], m[10], 0, -m[12], m[13], m[14], 1];

const FINGERS = ['II', 'III', 'IV', 'V'];
// ---------------------------------------------------------------- the two stances -> every bone's turn against the bone before it
export function readWing(W) {
    const w = { ...W, names: [], dad: {}, len: {}, shut: {}, spread: {} }, up = [0, 1, 0];
    const bone = (n, dad, l) => { w.names.push(n); w.dad[n] = dad; w.len[n] = l; };
    bone('hum', null, W.seg.hum); bone('fore', 'hum', W.seg.fore);
    for (const f of FINGERS) W.seg[f].forEach((l, i) => bone(f + i, i ? f + (i - 1) : 'fore', l));
    bone('th0', 'fore', W.seg.th[0]); bone('th1', 'th0', W.seg.th[1]);
    // spread: angles forward of straight out, in one plane, each piece drooping a little more
    const flat = (deg, dip = 0) => [Math.cos(deg * RAD) * Math.cos(dip * RAD), -Math.sin(dip * RAD), Math.sin(deg * RAD) * Math.cos(dip * RAD)], O = {}, S = {}, U = W.spread, D = W.dip ?? {};
    for (const n of w.names) { const [a, d, tilt] = [...U[n], 0].slice(0, 3); O[n] = frame(flat(a, d), [0, Math.cos((tilt || 0) * RAD), Math.sin((tilt || 0) * RAD)]); }
    // shut: where each piece ends
    const P = W.shut, roof = W.roof; 
    for (const n of w.names) { const dad = w.dad[n]; if (P[n].flex !== undefined) { S[n] = qmul(S[dad], qmul(qaxis([0, 1, 0], P[n].yaw ?? 0), qaxis([0, 0, 1], -P[n].flex))); continue; } const a = dad ? (n.endsWith('0') && dad === 'fore' ? P.fore.at : P[dad].at) : W.S; S[n] = frame(sub(P[n].at, a), P[n].n ?? roof); }
    // (where each piece begins, seen from the end of the one before)
    w.off = {}; for (const n of w.names) w.off[n] = n === 'th0' ? W.heads.th : w.dad[n] === 'fore' ? W.heads[n.replace('0', '')] : [0, 0, 0];
    for (const n of w.names) { const d = w.dad[n]; w.spread[n] = d ? qmul(qinv(O[d]), O[n]) : O[n]; w.shut[n] = d ? qmul(qinv(S[d]), S[n]) : S[n]; }
    return w;
}

// THE WORDS OF A STANCE: fold 1 shut .. 0 spread; lift: how far the arm is raised (degrees), sweep: brought forward, nose: its front edge turned up, spreadBy: the fingers' fan (1 as drawn), droop: how far the outer wing hangs, billow: the skin's hang, tuck: fingers bent under
export const STAND = { fold: 1, lift: 0, sweep: 0, nose: 0, fan: 1, droop: 0, billow: 1, elbow: 1, tremble: 0 };
// every joint its own time: from .. to (shares of the way from shut to spread)
const TIMES = { lift: [0.0, 0.52], hum: [0.02, 0.62], fore: [0.14, 0.80], hand: [0.30, 0.97], tip: [0.42, 1.0] };

// where every bone is: { name: [place of its root, its turn, place of its end] } in the wearer's resting body
// (a joint bent right round is no point: the second bone lies beside the first by the thickness of both: the forearm outward of the upper arm, the hand below the forearm, a finger's end under the piece before it)
const beneath = (w, n, D, q, at) => { const hand = w.dad[n] === 'fore' && n !== 'th0', u = n === 'fore' ? w.hinge ?? 0 : hand ? w.knuckle ?? 0 : w.under?.[n]; if (!u) return at; const c = dot(qrot(D.q, [1, 0, 0]), qrot(q, [1, 0, 0])); return add(at, qrot(D.q, n === 'fore' ? [0, 0, 1] : hand ? [0, 0, -1] : [0, -1, 0]), u * (1 - c) / 2); };
export function bonesOf(w, s) {
    const open = 1 - s.fold, k = (n) => { const t = TIMES[n]; return smoother((open - t[0]) / (t[1] - t[0])); }, o = {};
    for (const n of w.names) {
        const d = w.dad[n], kk = n === 'hum' ? k('hum') : n === 'fore' ? k('fore') : n.endsWith('0') ? k('hand') : k('tip'); let q = qslerp(w.shut[n], w.spread[n], kk);
        if (n === 'fore' && s.elbow !== 1) q = qslerp(w.shut[n], q, s.elbow);
        // (the fan opens a little later than the hand; what hangs, hangs outward more)
        if (/^(II|III|IV|V)0$/.test(n) && s.fan !== 1) q = qslerp(w.spread.III0.map((v) => v), q, mix(1, s.fan, kk));
        if (d) { const D = o[d]; let base = D.end; if (d === 'fore' && n !== 'th0') base = add(base, qrot(D.q, w.heads[n.replace('0', '')].map((v) => v))); else if (n === 'th0') base = add(base, qrot(D.q, w.heads.th)); if (s.droop && kk > 0 && n !== 'th0' && n !== 'th1') q = qmul(q, qaxis([0, 0, 1], -s.droop * kk * (n.endsWith('0') ? 0.35 : 0.5))); const Q = qmul(D.q, q); base = beneath(w, n, D, Q, base); o[n] = { at: base, q: Q, end: add(base, qrot(Q, [w.len[n], 0, 0])) }; }
        else {
            // the shoulder: raised about his long axis, brought forward about the upright, nose up about the arm itself
            // (a stance with a low arm is reached in a higher arc: half open the fingers stand down and out, and would sweep the ground)
            const l = k('lift'), arc = 34 * clamp((32 - s.lift / Math.max(open, 0.05)) / 18, 0, 1) * Math.sin(Math.PI * clamp(open, 0, 1)) ** 2; let Q = q; Q = qmul(qaxis([0, 0, 1], s.lift * l + arc + (w.rise ?? 14) * Math.sin(Math.PI * clamp(open * 1.4, 0, 1)) ** 2), qmul(qaxis([0, 1, 0], -s.sweep * l), Q)); Q = qmul(Q, qaxis([1, 0, 0], -s.nose * l));
            o[n] = { at: w.S, q: Q, end: add(w.S, qrot(Q, [w.len[n], 0, 0])) };
        }
    }
    return o;
}

// ---------------------------------------------------------------- the net: which places there are. Fixed order; the mesh hangs on them by name
export const ROWS = 8;          // places along a finger: root, middle of the palm bone, first joint, middle, second joint, middle, third joint, tip
const PANELS = [['III', 'II'], ['IV', 'III'], ['V', 'IV']];
export function netNames(w) {
    const l = []; for (const n of w.names) l.push(n); l.push('elbow', 'wrist', 'root0', 'root1');
    for (const [a, b] of PANELS) for (const c of ['a', 'm', 'b']) for (let j = 0; j < ROWS; j++) l.push(`${a}_${b}_${c}${j}`);
    for (let c = 0; c < 4; c++) for (let j = 0; j < 4; j++) l.push(`side_${c}_${j}`); for (let j = 0; j < ROWS; j++) l.push(`side_4_${j}`);
    for (let c = 0; c < 5; c++) for (let j = 0; j < 3; j++) l.push(`front_${c}_${j}`);
    return l;
}
// a finger's eight places
function ray(w, B, f) {
    const L = w.seg[f], n = L.length, P = [], b = (i) => B[f + i], T = []; let c = 0; const all = L.reduce((x, y) => x + y, 0);
    const put = (i, k) => { P.push(lerp(b(i).at, b(i).end, k)); T.push(qrot(b(i).q, [1, 0, 0])); };
    put(0, 0); put(0, 0.5); put(0, 1); if (n === 4) { put(1, 0.5); put(1, 1); put(2, 0.5); put(2, 1); put(3, 1); } else if (n === 3) { put(1, 0.5); put(1, 1); put(2, 0.4); put(2, 0.75); put(2, 1); } else { put(1, 0.5); put(1, 0.9); put(1, 1); put(1, 1); put(1, 1); }
    if (f === 'II') { P[3] = b(1).end; for (let i = 4; i < 8; i++) P[i] = b(2).end; }
    const N = [0, 0, 1, 1, 1, 2, 2, 3].map((i) => qrot(b(Math.min(i, n - 1)).q, [0, 1, 0]));
    // (at a joint half of both pieces)
    if (n > 1) N[2] = unit(add(qrot(b(0).q, [0, 1, 0]), qrot(b(1).q, [0, 1, 0]))); return { P, T, N };
}

// the widths at rest (the spread wing of the file): what a panel's skin measures when nothing draws it together
export function restOf(w) { const B = bonesOf(w, { ...STAND, fold: 0, ...(w.rest || {}) }), R = Object.fromEntries(FINGERS.map((f) => [f, ray(w, B, f)])); return { B, R, wide: PANELS.map(([a, b], k) => { const [A, C] = k ? [R[a], R[b]] : strip(R[a], R[b]); return A.P.map((p, j) => Math.max(1e-4, len(sub(p, C.P[j])))); }) }; }
// THE SMALL SKIN BEFORE THE THIRD FINGER ends where the second finger's tip touches it (row 3): from there on nothing lies between them. Its last breadth is taken straight across the third finger, never along it (a place whose two directions run the same way would throw its skin far out)
const upTo = (r, k, P = r.P) => ({ P: P.map((q, j) => P[Math.min(j, k)]), T: r.T.map((q, j) => r.T[Math.min(j, k)]), N: r.N.map((q, j) => r.N[Math.min(j, k)]) });
const strip = (III, II) => { const t = III.T[3], d = sub(II.P[4], III.P[3]), P = II.P.slice(); P[3] = add(add(III.P[3], add(d, t, -dot(d, t))), unit(cross(t, III.N[3])), 0.022); return [upTo(III, 3), upTo(II, 3, P)]; };

// how the skin between two edges that stand `d` apart hangs, `d0` when spread: how deep the fold goes in, how much it is drawn together
const slack = (d, d0, give, billow) => { const l = Math.max(give * d0, d * (1 + 0.0400 * billow)); return 0.5 * Math.sqrt(Math.max(0, l * l - d * d)); };

// THE WHOLE NET. flank(j, k): where the side's line lies (his own skin), j 0 .. 3 from the armpit to the hip; neck(): the front skin's inner end. Returns 16 numbers a place, in the wearer's resting body before his trunk bends
export function netOf(w, s, rest, B = bonesOf(w, s), P = null) {
    const S0 = B.hum.at, down_ = P?.down ?? DOWN, flank = P?.flank ?? w.flank, F0 = P?.front ?? w.front, side_ = P?.out ?? w.flank.map(() => OUT), shutness = sm((s.fold - 0.35) / 0.6);
    const out = new Map(), put = (n, x, y, z, p) => out.set(n, M(x, y, z, p)), bone = (n, o) => { const b = B[o ?? n]; put(n, qrot(b.q, [1, 0, 0]), qrot(b.q, [0, 1, 0]), qrot(b.q, [0, 0, 1]), b.at); };
    for (const n of w.names) bone(n);
    { // the elbow's own half way, the shoulder's skin half and a quarter of the arm's turn
        const h = qslerp(B.hum.q, B.fore.q, 0.5), e = lerp(B.hum.end, B.fore.at, 0.5); put('elbow', qrot(h, [1, 0, 0]), qrot(h, [0, 1, 0]), qrot(h, [0, 0, 1]), e); const h2 = qslerp(B.fore.q, B.III0.q, 0.5); put('wrist', qrot(h2, [1, 0, 0]), qrot(h2, [0, 1, 0]), qrot(h2, [0, 0, 1]), lerp(B.fore.end, B.III0.at, 0.5));
        const h0 = P?.q0 ?? rest?.B?.hum.q ?? B.hum.q; for (const [n, k] of [['root0', 0.33], ['root1', 0.67]]) { const q = qslerp(h0, B.hum.q, k), a = S0; put(n, qrot(q, [1, 0, 0]), qrot(q, [0, 1, 0]), qrot(q, [0, 0, 1]), a); }
    }
    const R = Object.fromEntries(FINGERS.map((f) => [f, ray(w, B, f)])), open = 1 - s.fold, give = w.give ?? 0.36, wide = rest?.wide;
    PANELS.forEach(([a, b], p) => {
        const [A, C] = p ? [R[a], R[b]] : strip(R[a], R[b]), mids = [];
        for (let j = 0; j < ROWS; j++) {
            const pa = A.P[j], pb = C.P[j], v = sub(pb, pa), d = len(v), d0 = wide ? wide[p][j] : d, n = unit(add(A.N[j], C.N[j])), D = j && (p || j < 4) ? slack(d, d0, give * (0.75 + 0.25 * Math.min(1, j / 3)), s.billow ?? 1) : 0, thick = 0.0135 * (1 - 0.055 * j), over = j < 5 ? shutness * sm(j / 1.2) * thick : 0, roll = [0, 0.013, 0.015, 0.013, 0.006, 0.004, 0.004, 0.004][j], bag = BAGS[p][j] * shutness;          // (shut it has drawn itself together and lies OVER the bundle of fingers like the cloth of a shut umbrella: it stands up in soft rolls with the fingers in the valleys, and between foreleg and thigh it hangs from them in deep folds, one behind the other)
            const a_ = over ? add(pa, A.N[j], 0.25 * over) : pa, b_ = over ? add(pb, C.N[j], 0.25 * over) : pb; mids.push({ pa: a_, pb: b_, v, d, d0, n, m: add(add(lerp(a_, b_, 0.5), n, mix(-D, roll, shutness)), down_, bag) });
        }
        // (halfway between two fingers the skin curves where they bend: only when all is shut does it crease there too)
        const line = mids.map((q) => q.m); for (let j = 3; j < 7; j++) mids[j].m = lerp(line[j], lerp(line[j - 1], line[j + 1], 0.5), 0.55 * (1 - shutness));
        for (let j = 0; j < ROWS; j++) {
            const q = mids[j], u = mids[Math.max(0, j - 1)], o = mids[j === 4 ? 4 : Math.min(ROWS - 1, j + 1)], sagg = sub(q.m, lerp(q.pa, q.pb, 0.5));
            // x: the skin's own slope across, from the one finger to the other (a bow, drawn together or sheared as they lie), measured in its width when spread; y along the finger; z its back. So the three places of a row tell one and the same bow
            for (const [c, pt, al, f] of [['a', q.pa, sub(o.pa, u.pa), 4], ['m', q.m, sub(o.m, u.m), 0], ['b', q.pb, sub(o.pb, u.pb), -4]]) {
                let y = unit(al); if (c === 'm' && j === 4) y = unit(lerp(unit(sub(mids[5].m, u.m)), y, shutness)); if (!(len(y) > 0.5)) y = c === 'b' ? C.T[j] : A.T[j];
                const x = add(sub(q.pb, q.pa), sagg, f).map((v) => v / q.d0); let nn = cross(x, y); const l = len(nn); nn = l > 0.004 ? nn.map((v) => v / l) : q.n; put(`${a}_${b}_${c}${j}`, x, y, nn, pt);
            }
        }
    });
    // ---- the skin from the arm and the last finger to the flank and the hip: a sheet between four lines
    const V = R.V, knob = lerp(B.hum.end, B.fore.at, 0.5), armAt = (u) => (u < w.bend ? lerp(B.hum.at, knob, u / w.bend) : lerp(knob, B.fore.end, (u - w.bend) / (1 - w.bend)));
    const sideAt = (v) => { const x = v * (flank.length - 1), i = Math.min(flank.length - 2, Math.floor(x)); return lerp(flank[i], flank[i + 1], x - i); }, tipAt = (v) => { const x = v * 7, i = Math.min(6, Math.floor(x)); return lerp(V.P[i], V.P[i + 1], x - i); };
    const c01 = sideAt(1), c10 = tipAt(0), c11 = tipAt(1), nArm = qrot(B.hum.q, [0, 1, 0]), pit = sub(sideAt(0), armAt(0));
    // (the sheet begins in the armpit, on his flank, and has risen to the arm a hand's breadth farther out)
    const gap = sub(c10, armAt(1)), lead0 = (u) => add(add(armAt(u), pit, u < 0.24 ? (1 - u / 0.24) ** 2 : 0), gap, sm((u - 0.86) / 0.14));          // (at the hand it ends where the last finger begins)
    // the rear edge is a curve drawn in toward the arm; shut it hangs loosely from finger to hip
    const inward = (u) => { const c = lerp(c01, c11, u), a = armAt(u), d = sub(a, c); return add(c, d, 0.30 * 4 * u * (1 - u) * (1 - 0.55 * shutness)); };
    const sheet = (u, v) => { const a = lead0(u), b = inward(u), l = sideAt(v), r = tipAt(v), o = sideAt(0), x = (1 - u) * (1 - v), y = u * (1 - v), z = (1 - u) * v, t = u * v; return [(1 - v) * a[0] + v * b[0] + (1 - u) * l[0] + u * r[0] - (x * o[0] + y * c10[0] + z * c01[0] + t * c11[0]), (1 - v) * a[1] + v * b[1] + (1 - u) * l[1] + u * r[1] - (x * o[1] + y * c10[1] + z * c01[1] + t * c11[1]), (1 - v) * a[2] + v * b[2] + (1 - u) * l[2] + u * r[2] - (x * o[2] + y * c10[2] + z * c01[2] + t * c11[2])]; };
    // SHUT: the skin of the side is folded in behind the packet, from its line on his flank up under the last finger; only behind the elbow it shows, gathered over the hip
    const VZ = rest?.vz, ways = (v) => { const x = v * (side_.length - 1), i = Math.min(side_.length - 2, Math.floor(x)); return lerp(side_[i], side_[i + 1], x - i); };
    const onV = (v) => { const z = mix2(w.flank, v)[2]; return z > VZ[1] ? lerp(B.V0.at, B.V0.end, clamp((VZ[0] - z) / (VZ[0] - VZ[1]), 0, 1)) : lerp(B.V1.at, B.V1.end, clamp((VZ[1] - z) / (VZ[1] - VZ[2]), 0, 1)); };
    const curtain = (u, v) => { const full = sm((v - 0.50) / 0.30), bow = Math.sin(Math.PI * u), c = add(lerp(sideAt(v), onV(v), u), ways(v), bow * (0.020 * full - 0.010 * (1 - full))), a = (1 - sm(v / 0.28)) * sm(u / 0.16), t = sm((u - 0.70) / 0.30), p = a > 0 ? lerp(c, lead0(u), a) : c; return t > 0 ? lerp(p, tipAt(v), t) : p; };
    // spread it hangs a little, like the cloth of a sail (its free edge is a taut cord, the bag hangs before it)
    const e = 0.02, folded = shutness > 0.999 && VZ, bag_ = 0.095 * (s.billow ?? 1) * (1 - shutness), hang = (u, v) => bag_ * 4 * u * (1 - u) * Math.sqrt(v) * (1 - 0.6 * sm((v - 0.55) / 0.45)), skin = (u, v) => {
        if (shutness > 0.999 && VZ) return curtain(u, v);
        const p = sheet(u, v), x = sub(sheet(Math.min(1, u + 0.10), v), sheet(Math.max(0, u - 0.10), v)), y = sub(sheet(u, Math.min(1, v + 0.20)), sheet(u, Math.max(0, v - 0.35))); let n = cross(x, y); const l = len(n); n = l > 1e-7 ? n.map((k) => k / l) : nArm;
        const o = add(p, n, -hang(u, v));
        return shutness > 0 && VZ ? lerp(o, curtain(u, v), shutness) : o;
    };
    const U = w.cols; for (let c = 0; c < 5; c++) for (let j = 0; j < (c === 4 ? ROWS : 4); j++) {
        // (slopes taken as far as half way to the next place, at the edges the whole way: at the hip the line on his skin turns out onto the thigh, and there a slope taken on the spot would run the same way as the other one)
        const u = U[c], v = j / (c === 4 ? ROWS - 1 : 3), u1 = Math.min(1, u + 0.10), u0 = Math.max(0, u - 0.10), v1 = Math.min(1, v + (j ? 0.17 : 0.33)), v0 = Math.max(0, v - (j === 3 ? 0.33 : 0.17));
        // (the sheet once at the place and once on each of its four sides; the bag hangs there along one and the same direction)
        let here_, uu, ud, vu, vd; if (folded) { here_ = curtain(u, v); uu = curtain(u1, v); ud = curtain(u0, v); vu = c === 4 ? null : curtain(u, v1); vd = c === 4 ? null : curtain(u, v0); } else {
            const s0 = sheet(u, v), s1 = sheet(u1, v), s2 = sheet(u0, v), s3 = c === 4 ? null : sheet(u, v1), s4 = c === 4 ? null : sheet(u, v0); let q = bag_ > 0 ? cross(sub(s1, s2), sub(sheet(u, Math.min(1, v + 0.20)), sheet(u, Math.max(0, v - 0.35)))) : nArm; const ql = len(q); q = ql > 1e-7 ? [q[0] / ql, q[1] / ql, q[2] / ql] : nArm; const go = (p, a, b) => { const o = add(p, q, -hang(a, b)); return shutness > 0 && VZ ? lerp(o, curtain(a, b), shutness) : o; }; here_ = go(s0, u, v); uu = go(s1, u1, v); ud = go(s2, u0, v); vu = c === 4 ? null : go(s3, u, v1); vd = c === 4 ? null : go(s4, u, v0); }
        const x = sub(uu, ud).map((k) => k / (u1 - u0)), y = (c === 4 ? (j === 4 ? sub(V.P[4], V.P[3]) : sub(V.P[Math.min(7, j + 1)], V.P[Math.max(0, j - 1)]).map((k) => k / (Math.min(7, j + 1) - Math.max(0, j - 1)))).map((k) => k * 7) : sub(vu, vd).map((k) => k / (v1 - v0))), n = cross(x, y), l = len(n);
        put(`side_${c}_${j}`, x, y, l > 1e-9 ? n.map((k) => k / l) : nArm, here_);
    }
    // ---- the small skin before the arm, from the neck's root to the wrist
    const wrist = B.fore.end, Le = knob, up_ = unit(sub(B.hum.at, Le)), fo_ = unit(sub(wrist, Le)), lh = w.len.hum, lf = w.len.fore;
    // (shut it is tucked into the groove between upper arm and forearm: every place of the one arm half way to the place of the other that is as far from the elbow)
    const tucked = (u) => { const m = armAt(u), far = u < w.bend ? (1 - u / w.bend) * lh : (u - w.bend) / (1 - w.bend) * lf, o = u < w.bend ? add(Le, fo_, far) : far < lh ? add(Le, up_, far) : lerp(B.hum.at, F0, (far - lh) / (lf - lh)), p = lerp(m, o, 0.47), a = (1 - sm(u / 0.22)), b = sm((u - 0.80) / 0.20); return lerp(lerp(p, F0, a), wrist, b); };
    const lead = (u) => { const a = lerp(F0, wrist, u), m = armAt(u), p = add(a, sub(m, a), 0.20 * 4 * u * (1 - u)); return shutness > 0 ? lerp(p, tucked(u), shutness) : p; }, fr = (u, v) => add(lerp(armAt(u), lead(u), v), nArm, -0.02 * v * 4 * u * (1 - u));
    for (let c = 0; c < 5; c++) for (let j = 0; j < 3; j++) { const u = [0, 0.22, 0.48, 0.76, 1][c], v = j / 2, u1 = Math.min(1, u + e), u0 = Math.max(0, u - e), v1 = Math.min(1, v + e), v0 = Math.max(0, v - e), p = fr(u, v), x = sub(fr(u1, v), fr(u0, v)).map((k) => k / (u1 - u0)); let y = sub(fr(u, v1), fr(u, v0)).map((k) => k / (v1 - v0)); if (len(y) < 1e-3) y = sub(fr(u ? 0.97 : 0.03, v1), fr(u ? 0.97 : 0.03, v0)).map((k) => k / (v1 - v0)); const n = cross(x, y), l = len(n); put(`front_${c}_${j}`, x, y, l > 1e-9 ? n.map((k) => k / l) : nArm, p); }
    out.skin = skin; out.fr = fr; out.R = R; out.B = B; return out;
}
// (a place whose directions are measured in the net's own numbers u, v: divided by what they are at rest they say how much the skin is stretched or drawn together there)
export const inverse4 = (m) => { const [a, b, c, , d, e, f, , g, h, i, , x, y, z] = m, A = e * i - f * h, B = f * g - d * i, C = d * h - e * g, k = 1 / (a * A + b * B + c * C), r = [A * k, (c * h - b * i) * k, (b * f - c * e) * k, B * k, (a * i - c * g) * k, (c * d - a * f) * k, C * k, (b * g - a * h) * k, (a * e - b * d) * k]; return [r[0], r[1], r[2], 0, r[3], r[4], r[5], 0, r[6], r[7], r[8], 0, -(r[0] * x + r[3] * y + r[6] * z), -(r[1] * x + r[4] * y + r[7] * z), -(r[2] * x + r[5] * y + r[8] * z), 1]; };
export const mul4 = (a, b, o = new Float64Array(16)) => { for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[4 * c + r] = a[r] * b[4 * c] + a[4 + r] * b[4 * c + 1] + a[8 + r] * b[4 * c + 2] + a[12 + r] * b[4 * c + 3]; return o; };

// ---------------------------------------------------------------- carried by the line of his back. T: { joint's name: 16 numbers, where that joint has gone against his resting body, in the group's frame }
const DOWN = [0.26, -0.966, 0], BAGS = [[0, 0.074, 0.014, 0.020, 0.006, 0, 0, 0], [0, 0.080, 0.016, 0.030, 0.008, 0, 0, 0], [0, 0.098, 0.016, 0.030, 0.008, 0, 0, 0]];          // how the skin between the shut fingers hangs, row by row, the innermost deepest
const OUT = [0.55, 0.835, 0];                    // the way the skin gathered behind the elbow stands out: to the side and up
const SPINE = [['tail_7', -0.543], ['tail_6', -0.476], ['tail_5', -0.408], ['tail_4', -0.341], ['tail_3', -0.274], ['tail_2', -0.207], ['tail_1', -0.139], ['tail_0', -0.072], ['pelvis', 0], ['spine_0', 0.099], ['spine_1', 0.197], ['spine_2', 0.296], ['spine_3', 0.395], ['spine_4', 0.493], ['spine_5', 0.592], ['spine_6', 0.691]];
export function trunkAt(T, z, wide = 0.085) { const o = new Float64Array(16); let s = 0; for (const [n, at] of SPINE) { const x = (at - z) / wide, t = T[n]; if (!t || x * x > 9) continue; const g = Math.exp(-x * x); s += g; for (let i = 0; i < 16; i++) o[i] += g * t[i]; } if (s <= 0) return T.pelvis; for (let i = 0; i < 16; i++) o[i] /= s; return o; }
const mix2 = (l, v) => { const x = v * (l.length - 1), i = Math.min(l.length - 2, Math.floor(x)); return lerp(l[i], l[i + 1], x - i); };
// a turn out of a mixture of turns: its first two directions, made square again
const turnOf = (m) => { const x = unit([m[0], m[1], m[2]]), y0 = [m[4], m[5], m[6]], y = unit(add(y0, x, -dot(x, y0))); return fromAxes(x, y, cross(x, y)); };
// the smallest turn that brings one direction onto another
const between = (a, b) => { const c = cross(a, b), d = dot(a, b); if (d < -0.9999) return [0, 1, 0, 0]; const q = [c[0], c[1], c[2], 1 + d], l = Math.hypot(...q); return q.map((v) => v / l); };
// which part of his back a place goes with: shut (f 1) with the part under it, spread (f 0) with the shoulders; the right side is reckoned as a left one in the mirror
function carrier(w, T, side, f, push = null) {
    const seen = new Map(), m = (z) => { z = Math.round(200 * mix(w.S[2], clamp(z, -0.50, 0.74), f)) / 200; let r = seen.get(z); if (!r) { r = trunkAt(T, z); if (side < 0) r = mirror4(r); seen.set(z, r); } return r; };
    return { m, p: (q) => { const u = push ? f * mix(push[1], push[0], clamp((q[2] - 0.05) / 0.45, 0, 1)) : 0; return at4(m(q[2]), u > 1e-5 ? [q[0] + w.roof[0] * u, q[1] + w.roof[1] * u, q[2]] : q); } };
}
// the bones, carried: each aims from where its root has come to lie at the place its end has on him and keeps its own length: it slides on his skin, it does not bend (and no bone hangs on one point of a back that bends under it)
function carry(w, B, C) {
    const o = {}; for (const n of w.names) { const b = B[n], d = w.dad[n], q0 = qmul(turnOf(C.m(0.5 * (b.at[2] + b.end[2]))), b.q), root = d ? add(o[d].end, qrot(o[d].q, w.off[n])) : at4(C.m(w.S[2]), w.S), q1 = qmul(between(qrot(q0, [1, 0, 0]), unit(sub(C.p(b.end), C.p(b.at)))), q0), want = unit(sub(C.p(b.end), d ? beneath(w, n, o[d], q1, root) : root)), q = qmul(between(qrot(q0, [1, 0, 0]), want), q0), at = d ? beneath(w, n, o[d], q, root) : root; o[n] = { at, q, end: add(at, qrot(q, [w.len[n], 0, 0])) }; } return o;
}
// where every place of one wing has gone against the wing's own rest: Map name -> 16 numbers (group frame). side: 1 his left, -1 his right; push: how far skin has come up under it [at the shoulder, at the hip]
// was: the stance a beat ago: the skin follows its bones by so much. own: the places themselves (for joints that stand where they are) in place of how far each has gone
export function wingSkin(w, s, rest, T, side, push = null, was = null, own = false) {
    const f = step(0.30, 0.95, s.fold), B0 = bonesOf(w, s), mine = carrier(w, T, side, 1), out = new Map(); let up = null;
    if (f > 0) {
        // (a straight bone over a back that bends toward it would sink in: it is lifted by as much as the back stands out between its ends)
        const C0 = carrier(w, T, side, f), sag = (n) => { const b = B0[n], m = lerp(b.at, b.end, 0.5), d = sub(C0.p(m), lerp(C0.p(b.at), C0.p(b.end), 0.5)); return Math.max(0, dot(d, way4(C0.m(m[2]), w.roof))); }, a = Math.max(sag('fore'), sag('III0'), 0.8 * sag('hum')), b = Math.max(0.5 * a, sag('III1'), sag('IV1')); up = [(push?.[0] ?? 0) + a, (push?.[1] ?? 0) + b];
    }
    let C = carrier(w, T, side, f, up), B = carry(w, B0, C); const rods = f > 0 ? limbsOf(w, T, side) : [];
    if (rods.length) {
        // (walking he carries them a little higher: s.hold)
        const hold = (s.hold ?? 0) ** 6; let a = hold, b = hold; for (const [n, clear] of LAID) { const q = B[n]; if (!q) continue; for (let k = 0; k <= 5; k++) { const p = lerp(q.at, q.end, k / 5); for (const L of rods) { const [h, x, y] = inRod(L, p, clear); if (h <= -SOFT) continue; const d = ((h < SOFT ? (h + SOFT) ** 2 / (4 * SOFT) : h) / Math.max(0.5, x * w.roof[0] + y * w.roof[1])) ** 6; if (L.front) a += d; else b += d; } } }
        if (a + b > 0) { C = carrier(w, T, side, f, [up[0] + a ** (1 / 6), up[1] + b ** (1 / 6)]); B = carry(w, B0, C); }
        out.lift = [a ** (1 / 6), b ** (1 / 6)];
    }
    const on = (q, W) => { if (!W) return mine.p(q); const o = [0, 0, 0]; let k_ = 0; for (const [n, k] of W) { let m = T[side > 0 ? n : other(n)]; if (!m) continue; if (side < 0) m = mirror4(m); const p = at4(m, q); k_ += k; for (let c = 0; c < 3; c++) o[c] += k * p[c]; } return k_ ? o.map((v) => v / k_) : mine.p(q); }, P = { flank: w.flank.map((q, i) => on(q, w.flankW?.[i])), out: w.flank.map((q) => way4(mine.m(q[2]), OUT)), down: way4(mine.m(0.38), DOWN), front: mine.p(w.front), q0: qmul(turnOf(C.m(w.S[2])), rest.B.hum.q) }, net = netOf(w, s, rest, B, P);
    if (was && Math.abs(was.fold - s.fold) + Math.abs(was.lift - s.lift) / 60 + Math.abs(was.droop - s.droop) / 60 > 0.002) { const late = netOf(w, was, rest, carry(w, bonesOf(w, was), C), P); for (const [n, far, a, b] of rest.trail) { const m = net.get(n), q = late.get(n), x = q[12] - m[12], y = q[13] - m[13], z = q[14] - m[14], l = Math.sqrt(x * x + y * y + z * z); let most = far; if (a) { const u = net.get(a), v = net.get(b); most = Math.min(far, 0.30 * Math.hypot(u[12] - v[12], u[13] - v[13], u[14] - v[14])); } const k = l > 1e-6 ? Math.min(0.75, most / l) : 0; m[12] += k * x; m[13] += k * y; m[14] += k * z; } }
    if (rods.length) for (const [n, m] of net) if (YIELD.test(n)) for (const L of rods) { const [h, x, y, z] = inRod(L, [m[12], m[13], m[14]], 0.006); if (h > 0) { m[12] += f * h * x; m[13] += f * h * y; m[14] += f * h * z; } }
    for (const [n, m] of net) { const k = own ? m : mul4(m, rest.inv.get(n)); out.set(n, side > 0 ? k : mirror4(k)); } out.B = B; return out;
}
// HIS LIMBS SWING UNDER THE SHUT PACKET: thigh, knee and the foreleg's upper arm as rounded rods (numbers: his own skin, measured). A finger's bone that would lie in one lifts the wing; skin that would lie in one gives way
const limbsOf = (w, T, side) => (w.limbs ?? []).flatMap((L) => { let m = T[side > 0 ? L.n : other(L.n)]; if (!m) return []; if (side < 0) m = mirror4(m); return [{ a: at4(m, L.a), b: at4(m, L.b), ra: L.ra, rb: L.rb, front: L.front }]; });
const inRod = (L, p, clear) => { const abx = L.b[0] - L.a[0], aby = L.b[1] - L.a[1], abz = L.b[2] - L.a[2], t = clamp(((p[0] - L.a[0]) * abx + (p[1] - L.a[1]) * aby + (p[2] - L.a[2]) * abz) / (abx * abx + aby * aby + abz * abz), 0, 1), x = p[0] - L.a[0] - t * abx, y = p[1] - L.a[1] - t * aby, z = p[2] - L.a[2] - t * abz, l = Math.sqrt(x * x + y * y + z * z) || 1e-6; return [mix(L.ra, L.rb, t) + clear - l, x / l, y / l, z / l]; };
const SOFT = 0.032, LAID = [['III0', 0.017], ['IV0', 0.017], ['V0', 0.017], ['II0', 0.016], ['II1', 0.014], ['II2', 0.012], ['III1', 0.015], ['IV1', 0.015], ['V1', 0.015]], YIELD = /^(III_II|IV_III|V_IV)_|^side_[1-4]_/;
// WHAT COMES UP UNDER THE SHUT WING LIFTS IT: his shoulder blade as he steps, his haunch. A few places of his own skin, read every picture against the trunk that carries the wing; how far they have come outward since he rested: [at the shoulder, at the hip]
const UNDER = [[0.120, 0.330, 0.655], [0.140, 0.315, 0.625], [0.128, 0.338, 0.590], [0.140, 0.325, 0.550], [0.130, 0.335, 0.490], [0.120, 0.300, 0.690], [0.112, 0.335, 0.110], [0.115, 0.330, 0.045], [0.110, 0.332, -0.030], [0.150, 0.315, 0.030], [0.185, 0.305, 0.030], [0.165, 0.300, 0.075], [0.140, 0.300, 0.110], [0.120, 0.312, 0.730], [0.140, 0.296, 0.710], [0.155, 0.280, 0.690], [0.105, 0.318, 0.750]];
export function proddersOf(n, at, shares) { return UNDER.map((u) => { let b = 9, o = 0; for (let i = 0; i < n; i++) { const p = at(i), d = (p[0] - u[0]) ** 2 + (p[1] - u[1]) ** 2 + (p[2] - u[2]) ** 2; if (d < b) { b = d; o = i; } } return { p: at(o), w: shares(o), front: u[2] > 0.3, d: Math.sqrt(b) }; }); }
export function pushOf(P, T, side, roof) {
    let a = 0, b = 0; for (const q of P) { let x = 0, y = 0, z = 0; const [px, py, pz] = [q.p[0] * side, q.p[1], q.p[2]]; for (const [n, k] of q.w) { const m = T[side > 0 ? n : other(n)]; if (!m) continue; x += k * (m[0] * px + m[4] * py + m[8] * pz + m[12]); y += k * (m[1] * px + m[5] * py + m[9] * pz + m[13]); z += k * (m[2] * px + m[6] * py + m[10] * pz + m[14]); } const r = at4(inverse4(trunkAt(T, clamp(q.p[2], -0.05, 0.70))), [x, y, z]), d = Math.max(0, (r[0] * side - q.p[0]) * roof[0] + (r[1] - q.p[1]) * roof[1] - 0.002) ** 6; if (q.front) a += d; else b += d; }
    return [a ** (1 / 6), b ** (1 / 6)];
}
// (which places trail their bones when the wing moves, and how far at most: a sheet by a third of its breadth, nothing where it is fast to a bone)
const TRAIL = [...PANELS.flatMap(([a, b]) => Array.from({ length: ROWS - 1 }, (_, j) => [`${a}_${b}_m${j + 1}`, 0.12, `${a}_${b}_a${j + 1}`, `${a}_${b}_b${j + 1}`])), ...[1, 2, 3].flatMap((c) => [1, 2, 3].map((j) => [`side_${c}_${j}`, [0, 0.05, 0.11, 0.12][j]])), ...[1, 2, 3].flatMap((c) => [1, 2].map((j) => [`front_${c}_${j}`, 0.025 * j]))];
export function makeRest(w) { const r = restOf(w), Q = bonesOf(w, STAND); r.trail = TRAIL; r.vz = [Q.V0.at[2], Q.V0.end[2], Q.V1.end[2]]; r.net = netOf(w, { ...STAND, fold: 0 }, r); r.inv = new Map([...r.net].map(([n, m]) => [n, inverse4(m)])); return r; }

// ================================================================================================ what he does with them: a list of orders, everything a function of the time
// [[t, { fold, side: 'L' | 'R' | both, in: seconds, lift, sweep, nose, fan, droop, billow, elbow }], ..]; 'sun' and 'shut' are names of whole stances
export const STANCES = {
    shut: { fold: 1, lift: 0, sweep: 0, nose: 0, fan: 1, droop: 0, billow: 1, elbow: 1 },
    // both raised and arched, the fingers' ends bent: he shows them
    high: { fold: 0.22, lift: 48, sweep: 10, nose: 7, fan: 1, droop: 9, billow: 1.8, elbow: 1 },
    // one wing held to the sun: raised, its front edge a little up, the outer half hanging by its own weight
    sun: { fold: 0.03, lift: 33, sweep: 5, nose: 7, fan: 0.96, droop: 5, billow: 1.5, elbow: 0.98 },
    spread: { fold: 0, lift: 17, sweep: 2, nose: 0, fan: 1, droop: 3, billow: 1, elbow: 1 },
    // half open, the arm lifted off his side: as he shakes them out and lays them anew
    loose: { fold: 0.80, lift: 6, sweep: 0, nose: 0, fan: 1, droop: 0, billow: 1, elbow: 1 },
};
export const BEAT = 0.16;          // seconds the skin is behind its bones
const KEYS = ['fold', 'lift', 'sweep', 'nose', 'fan', 'droop', 'billow', 'elbow'];
// 0 .. 1 at one speed, the first and the last w of it from and to a standstill (its speed without a corner)
const even = (x, w) => { const h = (y) => w * (y * y * y - 0.5 * y * y * y * y), k = 1 / (1 - w); return x < w ? k * h(x / w) : x > 1 - w ? 1 - k * h((1 - x) / w) : k * (x - 0.5 * w); };
const noise1 = (x, s) => { const i = Math.floor(x), f = x - i, h = (n) => { let v = Math.imul((n | 0) ^ (s * 7919), 0x9E3779B1) >>> 0; v ^= v >>> 15; v = Math.imul(v, 0x85EBCA77) >>> 0; v ^= v >>> 13; return (v >>> 8) / 16777216 * 2 - 1; }; return mix(h(i), h(i + 1), sm(f)); };
// walk: { v: his speed, c: how many strides he has gone } moves the shut bundle a little, later than his trunk
export function wingsAt(list, t, side, walk = null, seed = 3) {
    const s = { ...STANCES.shut }, k = side === 'L' ? 1 : 2; let busy = 0;
    for (const [t0, o] of list) {
        if (t0 > t || (o.side && o.side !== 'both' && o.side !== side)) continue; const to = { ...(o.to ? STANCES[o.to] : {}), ...o }, d = to.in ?? 2.4, x = clamp((t - t0) / Math.max(d, 1e-3), 0, 1), e = even(x, 0.22);          // (an even order, its beginning and end eased: every joint has its own time in it)
        for (const q of KEYS) if (to[q] !== undefined) s[q] += (to[q] - s[q]) * e; busy = Math.max(busy, x < 1 ? Math.sin(Math.PI * x) : 0);
    }
    const open = 1 - s.fold; s.lift += open * (1.3 * noise1(t * 0.55, 11 * k + seed) + 0.6 * noise1(t * 1.7, 13 * k + seed)); s.droop += open * (1.6 * noise1(t * 0.7, 17 * k + seed) + 1.1 * noise1(t * 2.3, 19 * k + seed)); s.nose += open * 1.1 * noise1(t * 0.9, 23 * k + seed); s.billow += open * (0.55 * noise1(t * 1.3, 29 * k + seed) + 0.35 * noise1(t * 3.1, 31 * k + seed)) + 0.8 * busy;
    s.hold = (1 - open) * (0.024 * sm((walk?.v ?? 0) / 0.24) + 0.021 * sm(((walk?.v ?? 0) - 0.27) / 0.23));          // (the quicker he goes, the farther off his sides he carries them: the elbow of his foreleg passes underneath)
    // shut they are never quite still: he breathes and settles them
    s.fold = clamp(s.fold - (1 - open) * (0.010 + 0.010 * noise1(t * 0.45, 37 * k + seed) + (walk?.v ? 0.010 * Math.min(1, walk.v / 0.5) * Math.sin(2 * Math.PI * (walk.c ?? 0) + k) : 0)), 0, 1); return s;
}

// ================================================================================================ his own back takes them
// The part's file holds a list of PLACES of his resting skin (rec.back: from, move, turn): where each lies, how far it stands out for the wings (muscles of the back and breast; brow, cheekbone, jaw under the horns), how its surface
// turns with that; round about them a border of places that stay. EVERY POINT OF HIS BODY IS KNOWN BY WHERE IT LIES AT REST, never by its number or by how many there are: the own points of a far level (on an old place or between
// them), another order, a new mesh over the same form find their places by themselves. (Far levels have points of their own: a count would say nothing.)
// at(i), way(i): place and direction of the body's point i at rest; found: one byte a place, shared by all meshes of one body (is his skin there: a point on it, or the plane of a point near by). Gives [[i, place, direction], ..]
export const REACH = 0.040;
export function raised(set, count, at, way, found = new Uint8Array(set.from.length / 3)) {
    const { from: F, move: D, turn: W } = set, n = F.length / 3, S = REACH / 2, grid = new Map(), same = new Map(), close = new Set(), cell = (x, y, z) => (Math.floor(x / S) + 512) * 1048576 + (Math.floor(y / S) + 512) * 1024 + Math.floor(z / S) + 512, name = (x, y, z) => `${Math.round(x * 1e5)},${Math.round(y * 1e5)},${Math.round(z * 1e5)}`, out = [];
    for (let j = 0; j < n; j++) { const k = cell(F[3 * j], F[3 * j + 1], F[3 * j + 2]), l = grid.get(k); if (l) l.push(j); else grid.set(k, [j]); same.set(name(F[3 * j], F[3 * j + 1], F[3 * j + 2]), j); }
    for (const k of grid.keys()) for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) for (let c = -2; c <= 2; c++) close.add(k + a * 1048576 + b * 1024 + c);
    for (let i = 0; i < count; i++) {
        const p = at(i); if (!close.has(cell(p[0], p[1], p[2]))) continue; let use = null, v = null; const j0 = same.get(name(p[0], p[1], p[2]));
        // (on a place: its own numbers)
        if (j0 !== undefined) { found[j0] = 1; use = [[1, j0]]; } else {
            // (between places: what the nearest four say, by their distance)
            const near = []; v = way(i); for (let r = 1; r < 3 && (r === 1 || near.length < 4 || near[3][0] > S); r++) { near.length = 0; for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) for (let c = -r; c <= r; c++) { const l = grid.get(cell(p[0] + a * S, p[1] + b * S, p[2] + c * S)); if (l) for (const j of l) { const x = F[3 * j] - p[0], y = F[3 * j + 1] - p[1], z = F[3 * j + 2] - p[2], d = Math.sqrt(x * x + y * y + z * z); if (d > REACH) continue; near.push([d, j]); if (d < 0.003 || (d < 0.025 && Math.abs(x * v[0] + y * v[1] + z * v[2]) < 0.003)) found[j] = 1; } } near.sort((x, y) => x[0] - y[0]); }
            if (!near.length) continue; use = near.slice(0, 4).map(([d, j]) => [1 / (d * d + 1e-9), j]);
        }
        const s = use.reduce((x, q) => x + q[0], 0), m = [0, 0, 0], w = [0, 0, 0]; for (const [k, j] of use) for (let c = 0; c < 3; c++) { m[c] += k / s * D[3 * j + c]; w[c] += k / s * W[3 * j + c]; }
        if (Math.hypot(m[0], m[1], m[2]) < 1e-6) continue; const g = Math.hypot(w[0], w[1], w[2]); v ??= way(i); out.push([i, add(p, m), g > 1e-6 ? qrot([...w.map((x) => x / g * Math.sin(g / 2)), Math.cos(g / 2)], v) : v]);
    }
    return out;
}

// ================================================================================================ put on:  export async function wearSkinWings(creature, numbers, { seed })      (runtime/remixes.js calls it; the recipe is `dragon`)
const PATH = 'work/bestiary/animals_in_progress/models/dragon_wings_WIP.glb';
export async function wearSkinWings(creature, o = {}, tools = {}) {
    const THREE = globalThis.THREE, { parseShared, fileBytes } = await import('./gltf_cache.js'), { trueMotion } = await import('./true_motion.js'), { bodyLevels } = await import('./body_lod.js'), S = await import('./scaled_skin.js');
    const path = o.path ?? PATH, gltf = await parseShared(fileBytes(path), path), rec = gltf.parser.json.extras.bestiary, hide = await parseShared(fileBytes(S.HIDES.komodo), S.HIDES.komodo), g = creature.group, w = readWing({ ...rec.skin_wings, ...(o.numbers || {}) }), rest = makeRest(w), places = rec.places, nW = rec.wing, seed = o.seed ?? tools.seed ?? 3, who = creature.species ?? g.name ?? 'he';
    // (nothing that is missing here is passed over in silence: what he wears then sits wrong, and nobody would know why)
    const missing = [], tell = (s) => { missing.push(s); console.warn(`[skin_wings] ON ${String(who).toUpperCase()}: ${s}`); };
    // ---- his joints, and where each has gone against his resting body
    const his = new Map(), skins = [], seen = new Set(); g.traverse((q) => { if (!q.isSkinnedMesh) return; q.skeleton.bones.forEach((b, i) => { if (!his.has(b.name)) his.set(b.name, { bone: b, inv: new THREE.Matrix4().multiplyMatrices(q.skeleton.boneInverses[i], q.bindMatrix) }); }); const A = q.geometry.attributes; if (q.userData.wornPart || !A.skinIndex || !A.normal || seen.has(A.position.data ?? A.position)) return; seen.add(A.position.data ?? A.position); skins.push({ q, A, n: A.position.count, at: (i) => [A.position.getX(i), A.position.getY(i), A.position.getZ(i)], way: (i) => [A.normal.getX(i), A.normal.getY(i), A.normal.getZ(i)] }); });
    const points = skins.reduce((s, q) => s + q.n, 0);
    // (the feelers of the shut wing: places of his skin near the shoulder and the hip)
    let under = []; for (const { q, A, n, at } of skins) { const nm = q.skeleton.bones.map((b) => b.name), u = proddersOf(n, at, (i) => [0, 1, 2, 3].map((c) => [nm[A.skinIndex.getComponent(i, c)], A.skinWeight.getComponent(i, c)]).filter((x) => x[1] > 0)); under = under.length ? under.map((x, i) => (u[i].d < x.d ? u[i] : x)) : u; }
    const lost = under.length ? under.filter((x) => !(x.d <= 0.06)).length : UNDER.length; if (lost) { tell(`${lost} of ${UNDER.length} feelers of the shut wing find no skin within 60 mm (${points} points in ${skins.length} meshes): his shoulder blades will not lift it`); under = under.filter((x) => x.d <= 0.06); }
    const asked = [...new Set([...(w.flankW ?? []).flatMap((q) => q.flatMap(([n]) => [n, other(n)])), ...under.flatMap((q) => q.w.flatMap(([n]) => [n, other(n)])), ...(w.limbs ?? []).flatMap((q) => [q.n, other(q.n)]), ...SPINE.map((q) => q[0]), ...places.slice(nW).flatMap((n) => [n.slice(1), other(n.slice(1))])])], need = asked.filter((n) => his.has(n)), chain = []; if (need.length < asked.length) tell(`${asked.length - need.length} of ${asked.length} joints the wings hang on are not in him: ${asked.filter((n) => !his.has(n)).slice(0, 12).join(', ')}`); for (const n of need) { const up = []; for (let x = his.get(n).bone; x && x !== g; x = x.parent) up.unshift(x); for (const x of up) if (!chain.includes(x)) chain.push(x); }
    const T = Object.fromEntries(need.map((n) => [n, new Float64Array(16)])), inG = new THREE.Matrix4(), m4 = new THREE.Matrix4(), turnY = new THREE.Quaternion(), upY = new THREE.Vector3(0, 1, 0);
    const readHim = () => { g.updateWorldMatrix(true, false); for (const b of chain) { if (b.matrixAutoUpdate) b.updateMatrix(); b.matrixWorld.multiplyMatrices(b.parent.matrixWorld, b.matrix); } inG.copy(g.matrixWorld).invert(); for (const n of need) { const h = his.get(n); T[n].set(m4.multiplyMatrices(inG, h.bone.matrixWorld).multiply(h.inv).elements); } };
    // ---- his back takes them (see raised, above): in every level, for the far ones share these points or have their own on the same places
    const undo = [], back = { places: 0, found: 0, raised: 0, points }; if (o.back !== false) {
        if (rec.back?.from === undefined) tell(`${path} says nothing about the places of his back (rec.back.from): he goes without its muscles, and the wings' roots stand off his skin`); else {
            const [from, move, turn] = (await Promise.all([rec.back.from, rec.back.move, rec.back.turn].map((i) => gltf.parser.getDependency('accessor', i)))).map((a) => a.array), found = new Uint8Array(from.length / 3), lists = skins.map((s) => raised({ from, move, turn }, s.n, s.at, s.way, found)); back.places = found.length; back.found = found.reduce((a, b) => a + b, 0);
            const share = back.found / back.places, words = `${back.found} of ${back.places} places of his back found on his body (${points} points in ${skins.length} meshes)`; if (share < 0.98) tell(`only ${words}: ${share < 0.9 ? 'another form: his back stays as it is and the wings\u2019 roots stand off his skin' : 'raised where they were found'}`);
            if (share >= 0.9) skins.forEach((s, k) => { const L = lists[k]; if (!L.length) return; back.raised += L.length; for (const [a, c] of [[s.A.position, 1], [s.A.normal, 2]]) { undo.push([a, L.map(([i]) => [i, a.getX(i), a.getY(i), a.getZ(i)])]); for (const q of L) a.setXYZ(q[0], q[c][0], q[c][1], q[c][2]); (a.data ?? a).needsUpdate = true; } });
        }
    }
    // ---- the places as joints: each one's matrix says how it has gone against the wing's own rest, in his group's frame
    const holder = new THREE.Group(); holder.name = 'skin_wings'; holder.userData.wornPart = 'skin_wings'; g.add(holder);
    const src = {}; gltf.scene.traverse((q) => { if (q.isMesh) src[q.name] = q; }); let H = null; hide.scene.traverse((q) => { if (!H && q.material?.userData?.tile) H = q.material; }); if (!H || !src.wing_skin || !src.wing_arms) throw new Error(`[skin_wings] ${!H ? S.HIDES.komodo + ' has no hide that tiles (extras.tile)' : path + ' has no ' + (src.wing_skin ? 'wing_arms' : 'wing_skin')}`); for (const t of [H.map, H.normalMap, H.roughnessMap]) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 16; t.needsUpdate = true; }
    const U = { sun: THREE.uniform(new THREE.Vector3(0.3, 0.9, 0.3).normalize()), through: THREE.uniform(o.through ?? 1), tint: THREE.uniform(new THREE.Color(o.tint ?? 0xffffff)), wet: THREE.uniform(0), furl: [THREE.uniform(1), THREE.uniform(1)] }, meshes = [], sides = [];
    // two draws for both wings and the crest: one list of joints, the left wing's places and then the right one's (the crest hangs on the left list's joints of his own body)
    for (const side of [1, -1]) sides.push({ side, bones: places.map((n) => { const b = new THREE.Bone(); b.name = `${n}_${side > 0 ? 'L' : 'R'}`; b.matrixAutoUpdate = false; holder.add(b); return b; }), from: places.map((n) => (n[0] === '@' ? (side > 0 ? n.slice(1) : other(n.slice(1))) : null)) });
    // (every joint stands where its place is: at rest that is the wing's own rest, for his joints the joint itself)
    const home = new Map(need.map((n) => [n, new THREE.Vector3().setFromMatrixPosition(his.get(n).inv.clone().invert())])), at0 = (q, i) => (q.from[i] ? home.get(q.from[i]) ?? home.get('pelvis') : null);
    const all = sides.flatMap((q) => q.bones), skeleton = new THREE.Skeleton(all, sides.flatMap((q) => places.map((n, i) => { const h = at0(q, i); if (h) return new THREE.Matrix4().makeTranslation(-h.x, -h.y, -h.z); const k = rest.inv.get(n); return new THREE.Matrix4().fromArray(q.side > 0 ? k : mirror4(k)); }))), mesh = (from, mat) => { const geo = from.geometry.clone(); geo.userData = { ...from.geometry.userData }; const m = new THREE.SkinnedMesh(geo, mat); m.name = from.name; m.bind(skeleton, new THREE.Matrix4()); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.userData.wornPart = 'skin_wings'; holder.add(m); trueMotion(skeleton, m); meshes.push(m); return m; };
    const skin = mesh(src.wing_skin, wingSkinMaterial(THREE, src.wing_skin.material, U, U.furl)), arms = mesh(src.wing_arms, H); skin.material.shadowSide = THREE.DoubleSide; follow(THREE, skin, U); S.dress(arms); arms.material.colorNode = arms.material.colorNode.mul(THREE.attribute('_tint', 'float'));
    // amber eyes with a little light of their own in the shade; the slit stays black (o.eyes: false leaves his own)
    U.ember = THREE.uniform(o.ember ?? 0.55); if (o.eyes !== false && creature.gltf?.parser) { let lit = 0; const js = creature.gltf.parser.json, i = (js.materials ?? []).findIndex((m) => m.extras?.page === 'head'), srcM = i < 0 ? null : await creature.gltf.parser.getDependency('material', i); if (srcM?.map && srcM.roughnessMap) g.traverse((q) => { const m = q.material; if (!q.isSkinnedMesh || m?.userData?.page !== 'head' || m.userData.ember) return; const st = THREE.uv(), a = THREE.texture(srcM.map, st).rgb, eye = THREE.texture(srcM.roughnessMap, st).g.smoothstep(0.125, 0.10), amber = THREE.vec3(0.62, 0.29, 0.05).mul(a.r.add(a.g).add(a.b)); m.colorNode = THREE.mix(m.colorNode, amber, eye); m.emissiveNode = (m.emissiveNode ?? THREE.vec3(0.0)).add(amber.mul(eye).mul(U.ember)); m.userData = { ...m.userData, ember: true }; m.needsUpdate = true; lit++; }); if (!lit) tell(`no material of his is the page 'head' with a map and a roughness map (${(js.materials ?? []).length} materials): his eyes stay as they are`); }
    const levels = await bodyLevels(gltf, holder, { bias: o.bias ?? 1.0, ...(o.levels || {}) }).catch((e) => { tell(`the wings have no lighter levels: ${e.message}`); return null; }); if (!levels && !missing.length) tell('the wings have no lighter levels: nothing in their file says so');
    // ---- orders
    const list = [...(o.schedule ?? [])].sort((a, b) => a[0] - b[0]); let now = 0; const say = (x) => { const t = x.at ?? now; while (list.length && list.at(-1)[0] > t) list.pop(); list.push([t, x]); };
    const api = {
        group: holder, meshes, levels, uniforms: U, record: rec, back, missing, joints: sides.map((q) => ({ names: places, bones: q.bones })),
        fold(k = 1, seconds = 2.2, side) { say({ fold: k, ...(k > 0.95 ? STANCES.shut : {}), in: seconds, side }); }, sun(side = 'L', x = {}) { say({ to: 'sun', in: 2.8, side, ...x }); }, spread(x = {}) { say({ to: 'spread', in: 2.4, ...x }); }, order(x) { say(x); },
        shake(side) { say({ to: 'loose', in: 0.35, side }); list.push([now + 0.4, { to: 'shut', in: 0.8, side }]); }, stance: (side = 'L', t = now) => wingsAt(list, t, side, walk(), seed),
        update(t) {
            now = t; const wk = walk(), open = sides.map((q) => { const k = q.side > 0 ? 'L' : 'R'; return 1 - (o.hold?.[k]?.fold ?? wingsAt(list, t, k, wk, seed).fold); }), d = open[0] - open[1];
            // one wing held out pulls at him: his tail goes over to the other side, joint after joint (his own motion has set these joints for this picture already)
            if (Math.abs(d) > 1e-3) for (let i = 0; i < 10; i++) { const b = creature.bones?.get?.(`tail_${i}`); if (b) b.quaternion.multiply(turnY.setFromAxisAngle(upY, -d * (i < 2 ? 0.7 : 1.7) * RAD)); }
            readHim();
            for (const q of sides) { const s = o.hold?.[q.side > 0 ? 'L' : 'R'] ? { ...STAND, ...o.hold[q.side > 0 ? 'L' : 'R'] } : wingsAt(list, t, q.side > 0 ? 'L' : 'R', wk, seed), M_ = wingSkin(w, s, rest, T, q.side, under.length ? pushOf(under, T, q.side, w.roof) : null, o.hold ? null : wingsAt(list, t - BEAT, q.side > 0 ? 'L' : 'R', wk, seed), true); q.now = s; U.furl[q.side > 0 ? 0 : 1].value = s.fold; q.bones.forEach((b, i) => { if (q.from[i]) { const h = at0(q, i), m = T[q.from[i]] ?? T.pelvis, e = b.matrix.fromArray(m).elements; e[12] = m[0] * h.x + m[4] * h.y + m[8] * h.z + m[12]; e[13] = m[1] * h.x + m[5] * h.y + m[9] * h.z + m[13]; e[14] = m[2] * h.x + m[6] * h.y + m[10] * h.z + m[14]; } else b.matrix.fromArray(M_.get(places[i])); b.matrixWorldNeedsUpdate = true; }); }
        },
        remove() { holder.removeFromParent(); for (const [a, was] of undo) { for (const [i, x, y, z] of was) a.setXYZ(i, x, y, z); (a.data ?? a).needsUpdate = true; } for (const m of meshes) { m.geometry.dispose(); m.material.dispose?.(); } },
    };
    // how fast he goes, out of two of his places a tenth of a second apart (his walker tells where he is, not how fast)
    const walk = () => { try { const f = creature.gait?.controls?.pose, a = f?.(now), b = f?.(Math.max(0, now - 0.12)); return a && b ? { v: Math.hypot(a.x - b.x, a.z - b.z) / 0.12, c: 0.6 * now } : null; } catch { return null; } };
    api.update(0); return api;
}
const other = (n) => (/_[LR]$/.test(n) ? n.slice(0, -1) + (n.endsWith('L') ? 'R' : 'L') : n);
// the direction to the scene's first sun that throws shadows, picture by picture
function follow(THREE, o, U) { let sun = null; const before = o.onBeforeRender; o.onBeforeRender = function (r, scene, ...x) { if (!sun?.parent) scene.traverse((q) => { if (!sun?.parent && q.isDirectionalLight && q.castShadow) sun = q; }); if (sun) U.sun.value.copy(sun.position).sub(sun.target.position).normalize(); before?.call(this, r, scene, ...x); }; }

// THE SKIN: dull and dark where the sun lies on it, warm where it stands behind it. Nothing is transparent (no sorting, no second drawing): the light of the other side is reckoned in, thinned by the page's third number, reddened where the skin is thicker
export function wingSkinMaterial(THREE, src, U, furls) {
    const { texture, uv, vec3, float, mix, normalMap, positionViewDirection, normalWorld, materialEnvIntensity, positionWorld } = THREE;
    src.map.colorSpace = THREE.SRGBColorSpace; for (const t of [src.normalMap, src.roughnessMap]) t.colorSpace = THREE.NoColorSpace; for (const t of [src.map, src.normalMap, src.roughnessMap]) { t.anisotropy = 16; t.needsUpdate = true; }
    const m = new THREE.MeshPhysicalNodeMaterial({ side: THREE.DoubleSide, metalness: 0 }), st = uv(), pk = texture(src.roughnessMap, st), nt = texture(src.normalMap, st).rgb.mul(2.0).sub(1.0), folds_ = THREE.attribute('_folds', 'vec4'), furl = mix(furls[0], furls[1], folds_.w);
    // (drawn together its fine creases stand higher)
    const nn = vec3(nt.xy.mul(furl.mul(0.9).add(1.0)), nt.z).normalize(), n1 = normalMap(nn.mul(0.5).add(0.5)).toVar();
    // THE FOLDS OF THE SHUT WING: every point knows on which of them it lies (its phase), how deep they are there and how dark: rounded rolls with narrow valleys. Their slope is reckoned on the skin as it lies now (screen derivatives), so no point has to move and nothing is laid upon the motion the picture's filter reads
    const { dFdx, dFdy, positionView } = THREE, shut = furl.smoothstep(0.30, 0.95), X = folds_, ph = X.x, deep = X.y.mul(shut).toVar(), dark = X.z.mul(shut).toVar(), fr = ph.fract(), g = fr.mul(2.0).sub(1.0).abs().oneMinus().toVar();
    const N0 = THREE.normalView, ex = dFdx(positionView).toVar(), ey = dFdy(positionView).toVar(), r1 = ey.cross(N0).toVar(), r2 = N0.cross(ex).toVar(), det = ex.dot(r1).toVar(), way_ = r1.mul(dFdx(ph)).add(r2.mul(dFdy(ph))).div(det.abs().max(1e-12).mul(det.sign())).toVar(), steep = way_.length().max(1.0).toVar();
    const slope = THREE.min(float(0.011), float(0.50).div(steep)).mul(deep).mul(2.0).mul(fr.lessThan(0.5).select(float(1.0), float(-1.0))).mul(g.oneMinus()).div(g.mul(g.negate().add(2.0)).max(0.10).sqrt()).mul(steep).clamp(-1.5, 1.5).div(steep);
    const n = n1.sub(way_.mul(slope)).normalize().toVar(), valley = deep.min(1.0).mul(g.oneMinus().pow(2.2)).mul(0.72).oneMinus().toVar(), close = mix(vec3(1.0), vec3(0.50, 0.55, 0.62), shut.mul(pk.b.div(0.20).min(1.0)));          // (the skin only: its fingers keep their hide's colour)
    m.normalNode = n; m.colorNode = texture(src.map, st).rgb.mul(U.tint).mul(close).mul(valley.mul(0.65).add(0.35)).mul(dark.mul(0.35).oneMinus()); m.aoNode = pk.r.mul(valley).mul(dark.mul(0.62).oneMinus()); m.ior = 1.42; m.metalnessNode = float(0.0);
    const dx = THREE.dFdx(n), dy = THREE.dFdy(n); m.roughnessNode = pk.g.clamp(0.05, 1.0).pow(4.0).add(dx.dot(dx).add(dy.dot(dy)).mul(0.25).min(0.14)).pow(0.25).clamp(0.08, 1.0);
    const thin = pk.b.max(0.0001), through = vec3(thin.mul(THROUGH[0]), thin.pow(1.35).mul(THROUGH[1]), thin.pow(1.70).mul(THROUGH[2])).mul(U.through).mul(furl.smoothstep(0.30, 0.95).mul(0.86).oneMinus()).toVar();
    // its own other side must not shade it: asked a finger's breadth nearer to the sun
    m.receivedShadowPositionNode = positionWorld.add(vec3(U.sun).mul(0.014));
    const base = m.setupLightingModel.bind(m); m.setupLightingModel = (builder) => {
        const model = base(builder), direct = model.direct.bind(model), ind = model.indirectDiffuse.bind(model);
        model.direct = (a, b) => { direct(a, b); const nl = THREE.normalView.dot(a.lightDirection), back = nl.negate().clamp(0.0, 1.0), ahead = positionViewDirection.negate().dot(a.lightDirection).clamp(0.0, 1.0).pow(3.0); a.reflectedLight.directDiffuse.addAssign(a.lightColor.mul(through).mul(back.mul(0.25).add(back.mul(ahead).mul(0.24)))); };
        model.indirectDiffuse = (b) => { ind(b); const env = builder.environmentNode; if (env) { const back = normalWorld.negate(); b.context.reflectedLight.indirectDiffuse.addAssign(env.context({ getUV: () => back, getTextureLevel: () => float(1.0) }).mul(materialEnvIntensity ?? 1.0).mul(through).mul(0.16)); } };
        return model;
    };
    m.name = 'wing_skin'; m.userData = src.userData; return m;
}
export const THROUGH = [0.80, 0.315, 0.135];
