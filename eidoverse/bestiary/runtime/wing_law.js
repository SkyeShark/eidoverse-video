// wing_law.js: A BIRD'S WING AS ONE SURFACE. The wing is laid out in its own plane (arm bones, front edge, the line of the quills' roots, each quill's way in that plane), then the whole plane is bent by three smooth
// turns that every point shares: the twist along the span, the bend from the forearm into the hand, the lift at the shoulder. Every joint reads its place and its turn from that one surface, so neighbours can never part or crease.
// Plain numbers, no library: about 60 joints, some 0.05 ms a wing. Millimetres, degrees; the bird's flight frame: +x his left, +y up, +z ahead, hips at the origin. The left wing is computed, the right one is its mirror.
//
//   const law = makeWing(SHAPE);  law.pose({ up, fore, nose, fold, hand, sweep, wash, tips, open, load, alula, split }, out)   ->  out[i] = 12 numbers a joint: three axes (along, up, across) and the place
//   up     the arm's lift over level          fore   the whole arm turned ahead in its plane      nose   front edge down        fold   0 spread .. 1 closed (elbow and wrist)
//   hand   the hand bent up (+) or down (-) against the arm, spread from the elbow to the finger's root     sweep  the hand turned back more     wash   the tip's front edge down against the root's
//   tips   the air bends the fingers up       open   the fingers' fan 0 .. 1                       load   the rear edge pressed up      split  every quill turned on its own shaft (the hand opens like a blind)
//   shiver the feathers' thin ends tremble in the air by so many degrees (most in the free fingers, a third along the rear edge), a small wave running from the body outward; clock   seconds (a pure function of both)
const RAD = Math.PI / 180, cos = Math.cos, sin = Math.sin, hyp = Math.hypot;
const clamp = (x, a, b) => (x < a ? a : x > b ? b : x), sm = (x) => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); }, sm5 = (x) => { x = clamp(x, 0, 1); return x * x * x * (x * (6 * x - 15) + 10); }, mix = (a, b, k) => a + (b - a) * k;
const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = (a) => { const l = hyp(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const about = (ax, a, v) => { const c = cos(a), s = sin(a), k = dot(ax, v) * (1 - c), x = cross(ax, v); return [v[0] * c + x[0] * s + ax[0] * k, v[1] * c + x[1] * s + ax[1] * k, v[2] * c + x[2] * s + ax[2] * k]; };

// the quills from the body outward: two of the flank, three of the upper arm, thirteen of the forearm, ten of the hand
export const QUILLS = ['B2', 'B1', 'T3', 'T2', 'T1', ...Array.from({ length: 13 }, (_, i) => `S${13 - i}`), ...Array.from({ length: 10 }, (_, i) => `P${i + 1}`)];
export const INNER = 18;                                                                 // how many of them lie inside the hand

export const SHAPE = {
    shoulder: [25, 24, 72], humerus: 92.3, forearm: 110.6, hand: 88.1, palm: 54.4,
    open: [20, -23, 14.5], shut: [74, -65, 78],                                             // humerus, forearm, hand: degrees aft of straight out, in the wing's plane, spread and closed
    quillAtBody: [41, 20], frontAtBody: [36, 112], frontOfWrist: 12.5, frontOfFinger: 8.5,       // (x, z) in the plane
    // each quill's length and its way (degrees aft of straight out) in the wing spread for circling
    length: [116, 136, 156, 174, 190, 194, 204, 212, 218, 223, 226, 228, 230, 232, 235, 238, 242, 247, 254, 262, 271, 281, 293, 304, 310, 308, 290, 251],
    way: [92.9, 95.8, 98.1, 99.5, 100.0, 99.5, 98.4, 97.0, 95.3, 93.4, 91.3, 89.1, 86.7, 84.3, 81.7, 79.1, 76.4, 73.4, 70.0, 65.7, 60.4, 54.4, 47.8, 40.8, 33.7, 26.3, 18.6, 10.5],
    aim: [33, 39, 46, 54, 64, 76],                                                       // where the tips of the innermost ones stay (x): beside the flank and the tail's root
    root: [20, 76], bend: [0.05, 190],                                                   // the lift grows over this stretch of span (mm); the hand's bend begins at that share of the forearm and is spread over so many mm at least
    // the wing laid on the flank: each quill's way there, how the plane bends round the body (degrees down, from .. to in span), the rear edge drawn in to the tail, how much deeper each quill lies than its inner neighbour (mm), how deep the whole wing lies in the plumage, how much deeper its front edge from the neck to the finger (the folded web of skin is hidden)
    closed: { way: [92, 95, 99, 102, 104, 104.5, 104.2, 103.8, 103.4, 103, 102.6, 102.2, 101.9, 101.6, 101.4, 101.2, 101, 100.8, 100.8, 100.9, 101, 101.2, 101.5, 102, 102.6, 103.4, 104.2, 105], up: -88, root: [-20, 130], nose: -15, stack: 0.5, front: [47, 78], deep: -1, edge: [0, 20, 20, 19, 17, 15, 11, 6, 2] },
    ribs: [0.05, 0.16, 0.30, 0.50, 0.72, 0.93], stations: [1.5, 3, 5, 7, 9, 11, 13, 15, 17], knee: 0.50, tipKnee: 0.76, fingers: 5, flat: 2.4, vane: 0.0031,                                          // flat: how far a folding quill turns out of its lean (degrees); vane: how much a vane is curved across by itself (1 / mm)
};

export function makeWing(sh = SHAPE) {
    const n = QUILLS.length, NR = sh.ribs.length + 3, [Sx, Sy, Sz] = sh.shoulder, wayIn = 100, wayOut = sh.way[n - 1], share = sh.way.map((a) => clamp((wayIn - a) / (wayIn - wayOut), 0, 1));
    // ---- the joints: name, kind
    const joints = [['scapula'], ['humerus'], ['forearm'], ['hand'], ['digit2'], ['alula']];
    for (let i = 1; i < NR; i++) joints.push([`web_${i}`, 'rib', i]);
    sh.stations.forEach((s, i) => joints.push([`arm_${i + 1}`, 'station', s], [`arm_${i + 1}b`, 'station2', s]));
    for (let i = INNER; i < n; i++) { joints.push([QUILLS[i], 'quill', i], [`${QUILLS[i]}b`, 'quill2', i]); if (i >= n - sh.fingers) joints.push([`${QUILLS[i]}c`, 'quill3', i]); }
    const names = joints.map((j) => j[0]), T = 40, tab1 = new Float64Array(2 * (T + 1)), tab2 = new Float64Array(2 * (T + 1));
    // a smooth bend over the stretch a .. b: where its middle line runs (table of places), its angle at s
    const bendTable = (tab, len, ang) => { let u = 0, v = 0; tab[0] = 0; tab[1] = 0; for (let i = 0; i < T; i++) { const e = ang * sm5((i + 0.5) / T), h = len / T; u += h * cos(e); v += h * sin(e); tab[2 * i + 2] = u; tab[2 * i + 3] = v; } };
    const bendAt = (tab, len, ang, s) => { if (s <= 0) return [s, 0, 0]; if (s >= len) return [tab[2 * T] + (s - len) * cos(ang), tab[2 * T + 1] + (s - len) * sin(ang), ang]; const x = s / len * T, i = Math.min(T - 1, Math.floor(x)), f = x - i; return [mix(tab[2 * i], tab[2 * i + 2], f), mix(tab[2 * i + 1], tab[2 * i + 3], f), ang * sm5(s / len)]; };
    const st = {};                                                                       // what the last pose() worked with (for the mesh maker and the checks)
    function plane(S) {
        const f = clamp(S.fold ?? 0, -0.25, 1), K = sh.closed, c = sm5((f - 0.35) / 0.65), fore = (S.fore ?? 0) * (1 - c), A = [0, 1, 2].map((k) => mix(sh.open[k], sh.shut[k], f) - fore + (k === 2 ? (S.sweep ?? 0) : 0)), go = (p, a, l) => [p[0] + l * cos(a * RAD), p[1] - l * sin(a * RAD)];
        const E = go([Sx, Sz], A[0], sh.humerus), W = go(E, A[1], sh.forearm), D = go(W, A[2], sh.hand), C = go(W, A[2], sh.palm);
        // the roots of the quills: along the hand, along the forearm, from the elbow in to the body; the corners at wrist and elbow are worn round
        let Q = [];
        for (let i = 0; i < n; i++) {
            if (i >= INNER) { const t = (i - INNER) / 9 * 0.95 + 0.03; Q.push([mix(W[0], D[0], t), mix(W[1], D[1], t)]); }
            else if (i >= 5) { const t = (17 - i + 0.5) / 13 * 0.95 + 0.02; Q.push([mix(W[0], E[0], t), mix(W[1], E[1], t)]); }
            else { const t = (5 - i) / 5.2; Q.push([mix(E[0], sh.quillAtBody[0], t), mix(E[1], sh.quillAtBody[1], t)]); }
        }
        const round = (P, k) => { for (let j = 0; j < k; j++) P = P.map((p, i) => (i === 0 || i === P.length - 1 ? p : [0.25 * P[i - 1][0] + 0.5 * p[0] + 0.25 * P[i + 1][0], 0.25 * P[i - 1][1] + 0.5 * p[1] + 0.25 * P[i + 1][1]])); return P; };
        Q = round(Q, sh.softQ ?? 5);                                                           // (softQ, softF: how often the corners at elbow and wrist are worn round, for the quills' roots and for the front edge: a long wing wants more)
        // the front edge: a taut web from the breast's side to the wrist, then along the hand
        const af = (A[1] + A[2]) / 2, Wf = go(W, af - 90, sh.frontOfWrist), Df = go(D, A[2] - 90, sh.frontOfFinger), Mf = go(go(W, A[2], sh.hand * 0.5), A[2] - 90, sh.frontOfWrist - 1), a = [mix(sh.frontAtBody[0], K.front[0], c), mix(sh.frontAtBody[1], K.front[1], c)], bow = sh.webBow ?? -3;
        let F = [a, ...sh.ribs.map((t) => { const b = bow * 4 * t * (1 - t), dx = Wf[0] - a[0], dz = Wf[1] - a[1], l = hyp(dx, dz) || 1; return [mix(a[0], Wf[0], t) - dz / l * b, mix(a[1], Wf[1], t) + dx / l * b]; }), Mf, Df];
        F = round(F, sh.softF ?? 1);
        // each quill's way: the fan opens and closes evenly between the innermost, that keeps along the body, and the outermost, that goes with the hand
        const out = A[2] - sh.open[2], way = sh.way.map((w, i) => w + share[i] * out), lead = way[INNER];
        for (let i = 0; i < n; i++) {
            if (i < sh.aim.length) { const k = 1 - sm(i / sh.aim.length), aim = 90 + Math.asin(clamp((Q[i][0] - sh.aim[i]) / sh.length[i], -0.8, 0.8)) / RAD; way[i] = mix(way[i], aim, k); }
            if (i > INNER) way[i] += (1 - (S.open ?? 1)) * (lead - way[i]) * 0.9;
            way[i] = mix(way[i], K.way[i], c);
        }
        return Object.assign(st, { A, E, W, D, C, Q, F, way, f, c, down: sm5((f - 0.58) / 0.42) });
    }
    // ---- the three bends every point of the plane goes through: p (x, height over the plane, z) -> place, and the turn of the axes there
    function bends(S) {
        const { E, W, D, A, down: c } = st, K = sh.closed, r0 = mix(sh.root[0], K.root[0], c), r1 = mix(sh.root[1], K.root[1], c), up = mix(S.up ?? 0, K.up + (S.up ?? 0), c) * RAD, hand = (S.hand ?? 0) * RAD, be = clamp(0.5 * (A[2] - sh.open[2]) + 4, -30, 60) * RAD, e1 = [cos(be), 0, -sin(be)], e2 = [sin(be), 0, cos(be)];         // e1: the way along which the hand bends away, e2: the line it bends about
        const from = [mix(E[0], W[0], sh.bend[0]), 0, mix(E[1], W[1], sh.bend[0])], end = [D[0], 0, D[1]], s0 = dot(from, e1), len2 = Math.max(sh.bend[1], dot(end, e1) + 60 - s0), len1 = r1 - r0;
        bendTable(tab1, len1, up); bendTable(tab2, len2, hand);
        const nose = ((S.nose ?? 0) + K.nose * c) * RAD, wash = (S.wash ?? 0) * RAD;
        return (p, axes) => {
            let q = [p[0], p[1], p[2]];
            // the twist about a line through the arm
            const tw = nose * mix(sm((q[0] - 26) / 190), sm5((q[0] - r0) / (72 - r0)), c) + wash * sm((q[0] - 90) / 380), ax = mix(Sz, W[1], clamp((q[0] - Sx) / Math.max(40, W[0] - Sx), 0, 1)), ct = cos(tw), s = sin(tw), dz = q[2] - ax;
            q = [q[0], q[1] * ct - dz * s, ax + q[1] * s + dz * ct];
            const X = [1, 0, 0], turn = [];
            for (const v of axes) turn.push([v[0], v[1] * ct - v[2] * s, v[1] * s + v[2] * ct]);
            // the hand
            const m = dot(q, e2), b = bendAt(tab2, len2, hand, dot(q, e1) - s0), h = q[1], u = s0 + b[0] - h * sin(b[2]), v = b[1] + h * cos(b[2]);
            q = [e1[0] * u + e2[0] * m, v, e1[2] * u + e2[2] * m];
            // the shoulder
            const r = bendAt(tab1, len1, up, q[0] - r0), h1 = q[1];
            q = [r0 + r[0] - h1 * sin(r[2]), Sy + r[1] + h1 * cos(r[2]), q[2]];
            const cu = cos(r[2]), su = sin(r[2]);
            for (let i = 0; i < turn.length; i++) { let w = about(e2, b[2], turn[i]); turn[i] = [w[0] * cu - w[1] * su, w[0] * su + w[1] * cu, w[2]]; }
            return [q, turn];
        };
    }
    const put = (o, x, up, p) => { x = unit(x); const y = unit(add(up, x, -dot(up, x))), z = cross(x, y); o[0] = x[0]; o[1] = x[1]; o[2] = x[2]; o[3] = y[0]; o[4] = y[1]; o[5] = y[2]; o[6] = z[0]; o[7] = z[1]; o[8] = z[2]; o[9] = p[0]; o[10] = p[1]; o[11] = p[2]; };
    const UP = [0, 1, 0];
    // which way the surface looks at a place of the plane, seen along d: from two places beside it (a twist also tilts the surface sideways: the turn of the axes alone does not know that)
    const facing = (B, p, d, along) => { const e = [-d[2] * 7, 0, d[0] * 7]; return unit(cross(sub(B(add(p, e), [])[0], B(add(p, e, -1), [])[0]), along)); };
    // a quill from its root: base, outer half, tip. i may lie between two quills
    function quill(S, B, i, o0, o1, o2) {
        const j = Math.min(n - 2, Math.floor(i)), f = i - j, q = [mix(st.Q[j][0], st.Q[j + 1][0], f), mix(st.Q[j][1], st.Q[j + 1][1], f)], L = mix(sh.length[j], sh.length[j + 1], f), w = mix(st.way[j], st.way[j + 1], f) * RAD, d = [cos(w), 0, -sin(w)];
        const g = sm((st.f - 0.02) / 0.42), under = Math.max(0, i - 17) * sm((st.f + 0.01) / 0.24) * (1 - st.down), p0 = [q[0], -sh.closed.stack * Math.max(0, i - 4) * g - 0.55 * under - sh.closed.deep * st.down - (sh.closed.tuck ? sh.closed.tuck * sm((i - 14.5) / 4) * sm((st.f - 0.48) / 0.24) * (1 - sm((st.f - 0.955) / 0.045)) : 0), q[1]], k1 = sh.knee * L, [P0, t0] = B(p0, [d, UP]), [P1, t1] = B(add(p0, d, k1), [d, UP]), [P2, t2] = B(add(p0, d, L), [d, UP]);
        const hand = i > INNER - 1 ? clamp((i - INNER + 1) / 10, 0, 1) : 0, tips = (S.tips ?? 0) * RAD, load = (S.load ?? 0) * RAD, x0 = unit(sub(P1, P0)), shut = (a, t) => (st.down > 0 ? unit([0, 1, 2].map((k) => mix(a[k], t[k], st.down))) : a), nn = shut(facing(B, add(p0, d, 0.55 * k1), d, x0), unit(add(t0[1], t1[1])));     // (closed, the quills lie as shingles, each in its own plane)
        const free = sm((i - INNER - 3.6) / 4.6), stiff = mix(1, 0.60, clamp(i - 26, 0, 1)), lift0 = tips * (0.02 + 0.02 * free) + load * 0.18 - 0.38 * RAD * under, shiver = (S.shiver ?? 0) * RAD * (0.34 + 0.66 * free) * (0.62 * Math.sin(6.28319 * (7.1 * (S.clock ?? 0) - 0.13 * i)) + 0.38 * Math.sin(6.28319 * (11.7 * (S.clock ?? 0) - 0.21 * i + 0.3))), lift1 = tips * (0.10 + 0.44 * free) * stiff + load * 0.8 + 0.55 * shiver,            // (what overlaps bends together, only the outer fingers bend alone, and those out where they are free; the outermost is short and stiff: bent like its neighbour it came up through it)
            side = unit(cross(x0, nn)), a0 = about(side, lift0, x0), u0 = about(side, lift0, nn);
        // where the wing arches from quill to quill, each plane touches the arch at its own shaft and the outer neighbour's vane would come out over it: there every quill leans under the one before by half the arch between them
        const at_ = add(p0, d, 0.62 * k1), w_ = 9, e_ = [-d[2] * w_, 0, d[0] * w_], q0 = B(at_, [])[0], qa = B(add(at_, e_), [])[0], qb = B(add(at_, e_, -1), [])[0], bow = dot(sub(add(qa, qb), add(q0, q0)), nn) / (w_ * w_), i1 = Math.min(n - 1, j + 1), i0 = i1 - 1, gap = Math.abs((st.Q[i1][0] - st.Q[i0][0] + 0.45 * L * (cos(st.way[i1] * RAD) - cos(st.way[i0] * RAD))) * -d[2] + (st.Q[i1][1] - st.Q[i0][1] - 0.45 * L * (sin(st.way[i1] * RAD) - sin(st.way[i0] * RAD))) * d[0]), arch = i > 5 ? clamp((-bow - sh.vane) * gap * 0.5, 0, 0.09) * (1 - st.down) : 0;
        // the air lifts every quill about its own root, and the outer neighbour's root lies further out along the quill: beside each other they rise unequally and the steps between them would open. Each turns on its shaft by just that slope, so that lifted feathers stay one sheet (the free fingers bend alone)
        const wide = Math.max(6, gap + 0.27 * L * Math.abs((cos(st.way[i1] * RAD) - cos(st.way[i0] * RAD)) * -d[2] - (sin(st.way[i1] * RAD) - sin(st.way[i0] * RAD)) * d[0])), lap = clamp(((st.Q[i1][0] - st.Q[i0][0]) * d[0] + (st.Q[i1][1] - st.Q[i0][1]) * d[2]) / wide, -0.5, 0.5), air = (tips * (0.12 + 0.22 * free) + load * 0.98) * lap * (1 - st.down) * (1 - free);
        const spin = (S.split ?? 0) * RAD * (0.35 + 0.65 * hand) * sm((i - 3) / 6) + sh.flat * RAD * g * (1 - st.down) * sm((i - 4) / 3) * mix(0.85, 0.3, sm((i - 13) / 5)) - arch, U0 = spin ? about(a0, spin, u0) : u0;
        put(o0, a0, U0, P0);
        const K = add(P0, a0, k1), x1 = unit(sub(P2, P1)), b1 = about(side, lift0 + lift1, x1), n1 = shut(facing(B, add(p0, d, 0.78 * L), d, x1), unit(add(t1[1], t2[1]))), u1 = about(side, lift0 + lift1, n1), turn1 = spin * 1.15 + air, U1 = turn1 ? about(b1, turn1, u1) : u1;
        if (o1) put(o1, b1, U1, K);
        if (o2) { const lift2 = tips * (0.10 + 0.52 * free) * stiff + shiver, b2 = about(side, lift2, b1); put(o2, b2, about(side, lift2, U1), add(K, b1, (sh.tipKnee - sh.knee) * L)); }
    }
    function pose(S, out = names.map(() => new Float64Array(12))) {
        plane(S);
        const B = bends(S), { E, W, D, C, A, F } = st, dir = (a) => [cos(a * RAD), 0, -sin(a * RAD)], at = (p) => [p[0], 0, p[1]];
        let j = 0;
        const bone = (p, a) => { const d = dir(a), [q, t] = B(at(p), [d, UP]); put(out[j++], t[0], t[1], q); };
        put(out[j++], [1, 0, 0], UP, [11, 30, 66]);
        bone([Sx, Sz], A[0]); bone(E, A[1]); bone(W, A[2]); bone(C, A[2] + 3);
        { const h = dir(A[2]), [q, t] = B([W[0] + 26 * h[0], 0, W[1] + 26 * h[2]], [h, UP]), k = S.alula ?? 0, x = about(t[1], 5 * k * RAD, about(cross(t[0], t[1]), 9 * k * RAD, t[0])); put(out[j++], x, t[1], add(q, t[0], -26)); }      // the thumb lies on the hand and lifts from it
        for (let i = 1; i < NR; i++) {                                                   // the ribs of the front edge: each stands square to the edge
            const a = F[i - 1], b = F[Math.min(NR - 1, i + 1)], tx = b[0] - a[0], tz = b[1] - a[1], l = hyp(tx, tz) || 1, back = [tz / l, 0, -tx / l], p = [F[i][0], -(sh.closed.deep + (sh.closed.edge[i] ?? 0)) * st.down, F[i][1]], [q, t] = B(p, [back, UP]);
            const u = facing(B, add(p, back, 20), back, t[0]); put(out[j++], t[0], [0, 1, 2].map((k) => mix(u[k], t[1][k], st.down)), q);
        }
        for (const s of sh.stations) { quill(S, B, s, out[j], out[j + 1]); j += 2; }
        for (let i = INNER; i < n; i++) { const three = i >= n - sh.fingers; quill(S, B, i, out[j], out[j + 1], three ? out[j + 2] : null); j += three ? 3 : 2; }
        return out;
    }
    return { names, joints, pose, state: st, shape: sh, bends, plane, quills: QUILLS };
}

// ================================================================================================ the tail: twelve quills as a shallow roof, that spreads, sinks, turns and tips from its root
export const TAIL = { caudal: [[0, 5, -42], [0, 7, -62], [0, 8, -82]], length: [213, 212, 210, 207, 202, 195], step: 1.9, root: [2.2, 1.2, -4], roof: 0.26, lean: -2.6, ridge: 1.9, stack: 1.0 };
export const TAIL_NAMES = ['caudal_0', 'caudal_1', 'pygostyle', ...[1, 2, 3, 4, 5, 6].map((k) => `rectrix_${k}_L`), ...[1, 2, 3, 4, 5, 6].map((k) => `rectrix_${k}_R`)];
// S: { fan (the whole tail, degrees), down, yaw, roll, cup (the outer quills sink more) }  ->  out[i] = along (toward the tip), up, across, place
export function poseTail(S, out = TAIL_NAMES.map(() => new Float64Array(12)), T = TAIL) {
    const dn = (S.down ?? 0) * RAD, yaw = (S.yaw ?? 0) * RAD, ro = (S.roll ?? 0) * RAD, X = [1, 0, 0], Y = [0, 1, 0], Z = [0, 0, 1], c = T.caudal;
    // three joints of the root share the turn: each hangs on the one before
    let P = c[0].slice(), a = [[0, 0, -1], [0, 1, 0]];
    const spin = (v, k) => about(Z, -ro * k, about(Y, yaw * k, about(X, -dn * k, v)));
    const at = [], ax = [];
    for (let i = 0; i < 3; i++) { const k = (i + 1) / 3; at.push(P); ax.push(a.map((v) => spin(v, k))); if (i < 2) P = add(P, spin(sub(c[i + 1], c[i]), k)); }
    const set = (o, x, y, p) => { x = unit(x); y = unit(add(y, x, -dot(y, x))); const z = cross(x, y); o.set([...x, ...y, ...z, ...p]); };
    for (let i = 0; i < 3; i++) set(out[i], ax[i][0], ax[i][1], at[i]);
    const fan = (S.fan ?? 20) * RAD * 0.5;
    if (T.tent) {                                                                        // A TAIL LIKE A TENT: the two halves stand up against each other as a steep roof; T.tent: how steep every quill's own place on it is (degrees from level, the middle pair first), S.tent 0 .. 1: how much of that (0: laid out flat to fly); T.odd: no two quills stand quite evenly (degrees more or less in the fan, left six then right six)
        const st = S.tent ?? 1;
        for (let s = 0; s < 2; s++) {
            const g = s ? -1 : 1; let d = [0, 0, -1], th = T.tent[0] * st * RAD, t = [g * cos(th), -sin(th), 0], r = add([0, T.root[1], T.root[2]], t, T.root[0]), was = 0;
            for (let k = 1; k <= 6; k++) {
                const an = fan * (k - 0.5) / 5.5 + (T.odd?.[s * 6 + k - 1] ?? 0) * RAD, to = (T.tent[k - 1] ?? T.tent[T.tent.length - 1]) * st * RAD, tn = about(d, g * (to - th), t), e = an - was;
                t = tn; if (k > 1) r = add(r, t, T.step);                                    // (down the slope from quill to quill)
                const d2 = add([0, 0, 0].map((_, i) => d[i] * cos(e)), t, sin(e)), t2 = add([0, 0, 0].map((_, i) => t[i] * cos(e)), d, -sin(e)); d = d2; t = t2; th = to; was = an;
                const n = [0, 1, 2].map((i) => cross(t, d)[i] * g), l = (T.lean + T.ridge * (k - 1)) * RAD, up = add([0, 1, 2].map((i) => n[i] * cos(l)), t, sin(l));
                set(out[3 + s * 6 + k - 1], spin(unit(d), 1), spin(unit(up), 1), add(at[2], spin(add(r, n, -T.stack * (k - 1)), 1)));
            }
        }
        return out;
    }
    for (let s = 0; s < 2; s++) for (let k = 1; k <= 6; k++) {
        // all twelve lie on one cone: at the angle a off the middle it has sunk by roof * a * a and slopes by twice that; each turns a little out of that slope, so that its outer vane lies over the next one's inner vane
        const g = s ? -1 : 1, an = fan * (k - 0.5) / 5.5, q = T.roof * (1 + (S.cup ?? 0)), si = -q * an * an, lean = 2 * q * an * (1 - (T.flat ?? 0)) + (T.lean + T.ridge * (k - 1)) * RAD, d = [g * sin(an) * cos(si), sin(si), -cos(an) * cos(si)], e = [g * cos(an), 0, sin(an)], n = add([0, 1, 0], e, Math.tan(lean));
        const r = [g * (T.root[0] + T.step * (k - 1)), T.root[1] - T.stack * (k - 1), T.root[2] + 0.4 * (k - 1)];
        const o = out[3 + s * 6 + k - 1], x = spin(unit(d), 1), y = spin(unit(n), 1);
        set(o, x, y, add(at[2], spin(r, 1)));
    }
    return out;
}

// ================================================================================================ the beat: nine moments of one stroke (the first with the wings at the top), read as one closed curve without any jump in speed or force
// (a sum of four waves runs through all nine). `slow`: leaving, climbing, braking; `fast`: on the way. Degrees; fold and open are shares.
export const BEATS = {
    slow: { up: [80, 56, 22, -8, -30, -45, -40, 10, 62], fore: [-6, 0, 10, 22, 34, 42, 34, 10, -6], nose: [0, 9, 15, 16, 12, 1, -14, -22, -12], fold: [.16, 0, -.08, -.10, -.08, .01, .24, .46, .36], hand: [-8, 6, 13, 14, 6, -11, -32, -42, -27], sweep: [16, 8, 6, 6, 6, 8, 16, 28, 28],
        wash: [-4, 5, 9, 10, 7, 0, -8, -14, -10], tips: [-2, 10, 22, 26, 23, 13, 0, -9, -8], open: [.86, 1, 1, 1, 1, .95, .76, .48, .60], load: [0, 4, 6, 6, 5, 2, -2, -4, -3], split: [0, 0, 0, 0, 0, 0, 0, 0, 0], body: [2, 1, -1, -3, -3, -1, 1, 3, 3], tail: [4, 8, 20, 32, 38, 36, 28, 15, 6] },
    fast: { up: [50, 40, 19, -4, -24, -35, -31, -4, 32], fore: [8, 10, 13, 17, 21, 23, 19, 11, 7], nose: [-1, 4, 8, 9, 7, 1, -7, -11, -7], fold: [.12, .02, -.04, -.05, -.04, .02, .18, .31, .26], hand: [-6, 4, 9, 9, 3, -11, -27, -33, -20], sweep: [13, 9, 8, 8, 8, 9, 14, 21, 20],
        wash: [-4, 1, 4, 5, 3, -1, -6, -9, -7], tips: [2, 11, 20, 23, 20, 12, 2, -4, -3], open: [.84, .95, 1, 1, .98, .90, .70, .50, .60], load: [0, 4, 6, 6, 4, 1, -3, -4, -3], split: [0, 0, 0, 0, 0, 0, 0, 0, 0], body: [.6, .3, -.3, -.8, -.8, -.3, .3, .8, .8], tail: [1, 2, 4, 6, 7, 6, 4, 2, 1] },
};
export const HELD = {
    soar: { up: 9, fore: 13, nose: 1, fold: .02, sweep: -8, hand: -3, wash: -3, tips: 20, open: .95, load: 3 }, glide: { up: 6, fore: 17, nose: 1, fold: .12, hand: -11, wash: -3, tips: 13, open: .82, load: 2, sweep: 13 },
    brake: { up: 34, fore: 16, nose: -13, fold: .02, hand: -4, wash: -2, tips: 19, open: 1, load: 7, alula: 1 },
};
const LAG = { hand: .015, sweep: .02, wash: .02, tips: .045, load: .03, split: .02 };        // (the further out, the later)
const waves = new Map();
function wave(K) {                                                                       // the four waves through a row of moments: mean, then cosine and sine of each
    let w = waves.get(K); if (w) return w;
    const n = K.length, H = (n - 1) >> 1; w = [K.reduce((a, b) => a + b, 0) / n];
    for (let h = 1; h <= H; h++) { let c = 0, s = 0; for (let i = 0; i < n; i++) { const x = 2 * Math.PI * h * i / n; c += K[i] * cos(x); s += K[i] * sin(x); } w.push(c * 2 / n, s * 2 / n); }
    waves.set(K, w); return w;
}
export function waveAt(K, p) { const w = wave(K); let v = w[0]; for (let h = 1, i = 1; i < w.length; h++, i += 2) { const x = 2 * Math.PI * h * p; v += w[i] * cos(x) + w[i + 1] * sin(x); } return v; }
// all words of the stroke at p turns, slow 0 (on the way) .. 1 (leaving, braking), the outer parts later
export function strokeAt(p, slow = 0, o = {}) { for (const k in BEATS.slow) { const q = p - (LAG[k] ?? 0); o[k] = mix(waveAt(BEATS.fast[k], q), waveAt(BEATS.slow[k], q), slow); } return o; }
// the wing at p turns of a beat; size 0 .. 1 mixes it with a held wing (`held`), slow 0 .. 1 between the two strokes
export function beatState(p, { slow = 0, size = 1, held = HELD.glide, late = 0 } = {}) {
    const o = {};
    for (const k in BEATS.slow) { const q = p - (LAG[k] ?? 0) - late, a = waveAt(BEATS.fast[k], q), b = waveAt(BEATS.slow[k], q); o[k] = mix(held[k] ?? (k === 'open' ? 1 : 0), mix(a, b, slow), size); }
    o.fold = clamp(o.fold, -0.2, 1); o.open = clamp(o.open, 0, 1.05); o.alula = mix(held.alula ?? 0, 0.2 * slow, size);
    return o;
}
// a state as it may be written down: { hold: 'soar' } or { beat: p, slow, size, hold } and anything else on top
export function stateOf(s) {
    const { hold, beat, slow, size, add, ...rest } = s, held = HELD[hold] ?? {};
    const o = beat != null ? beatState(beat, { slow, size, held: HELD[hold ?? 'glide'] }) : { ...held };
    Object.assign(o, rest); if (add) for (const k in add) o[k] = (o[k] ?? 0) + add[k];
    return o;
}
