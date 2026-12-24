// bird_body.js: A BIRD'S BODY AS A MACHINE: trunk, a neck that is one bent curve between chest and skull, two legs of three bones that find their own knee and heel, toes, tail, wings (wing_law.js), crown, bill, lids. Plain numbers, no library, no time:
// pose(state) -> where every joint stands. Any bird: it reads its lengths off the joints at rest (the red-tailed hawk's names), so another bird is another file, not another program.
//
//   const body = makeBody({ names, parent, W0, mm, trunk: { hip: [x, y, z], pitch }, eye: [x, y, z], wing, tail, crest });        W0: each joint's world matrix at rest, 16 numbers column by column, in lengths of 1 / mm of a millimetre
//   body.pose({ at: [x, y, z], yaw, pitch, roll,                      the hips' place (mm) and the trunk's turns (degrees; pitch: how far its axis stands over level; yaw: + toward +x)
//               head: { at: [x, y, z], yaw, pitch, roll },            the point between the eyes (mm, world) and the head's turns; or { fore, up, side } from the hips, turned with the trunk's yaw only
//               legs: { L: { foot: [x, y, z], yaw, toes, curl, palm, femur, splay }, R: .. },      foot: the ankle's end over the toes (mm, world); toes: degrees the front toes point down; curl: 0 flat .. 1 a loose fist; femur: degrees the thigh swings forward of its rest
//               tail: { fan, down, yaw, roll, cup }, wings: { L: state, R: state }, crest: 0 .. 1, bill: 0 .. 1 (how far it opens), lids: 0 .. 1 (shut), gaze: [yaw, pitch] }, out)
//   world: +z where he looks at rest, +y up, +x his left
import { makeWing, SHAPE, poseTail, TAIL, TAIL_NAMES } from './wing_law.js';
import { makeLongNeck, softReach, thighGives } from './bird_long.js';
const RAD = Math.PI / 180;
const clamp = (x, a, b) => (x < a ? a : x > b ? b : x), sm = (x) => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); }, mix = (a, b, k) => a + (b - a) * k;
const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len = (a) => Math.hypot(a[0], a[1], a[2]);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = (a) => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, scale = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
// ---- moves: 12 numbers: three columns of the turn, then the place
const I12 = () => [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0];
const mul = (A, B) => { const o = new Array(12); for (let c = 0; c < 4; c++) { const x = B[c * 3], y = B[c * 3 + 1], z = B[c * 3 + 2]; for (let r = 0; r < 3; r++) o[c * 3 + r] = A[r] * x + A[3 + r] * y + A[6 + r] * z + (c === 3 ? A[9 + r] : 0); } return o; };
const inv = (A) => { const o = [A[0], A[3], A[6], A[1], A[4], A[7], A[2], A[5], A[8], 0, 0, 0]; for (let r = 0; r < 3; r++) o[9 + r] = -(o[r] * A[9] + o[3 + r] * A[10] + o[6 + r] * A[11]); return o; };        // (a pure turn)
const at = (A, p) => [A[0] * p[0] + A[3] * p[1] + A[6] * p[2] + A[9], A[1] * p[0] + A[4] * p[1] + A[7] * p[2] + A[10], A[2] * p[0] + A[5] * p[1] + A[8] * p[2] + A[11]];
const way = (A, d) => [A[0] * d[0] + A[3] * d[1] + A[6] * d[2], A[1] * d[0] + A[4] * d[1] + A[7] * d[2], A[2] * d[0] + A[5] * d[1] + A[8] * d[2]];
const about = (ax, deg, p = [0, 0, 0]) => { const a = deg * RAD, c = Math.cos(a), s = Math.sin(a), k = 1 - c, [x, y, z] = unit(ax), o = [c + x * x * k, y * x * k + z * s, z * x * k - y * s, x * y * k - z * s, c + y * y * k, z * y * k + x * s, x * z * k + y * s, y * z * k - x * s, c + z * z * k, 0, 0, 0], q = way(o, p); o[9] = p[0] - q[0]; o[10] = p[1] - q[1]; o[11] = p[2] - q[2]; return o; };
const shift = (p) => [1, 0, 0, 0, 1, 0, 0, 0, 1, p[0], p[1], p[2]];
// A turned part of the way (k: 0 .. 1) toward B's turn, the shortest way round; A's place stays
const toward = (A, B, k) => { const D = mul([...B.slice(0, 9), 0, 0, 0], inv([...A.slice(0, 9), 0, 0, 0])), ax = [D[5] - D[7], D[6] - D[2], D[1] - D[3]], s = len(ax) / 2; if (s < 1e-7) return A; const o = mul(about(ax, Math.atan2(s, (D[0] + D[4] + D[8] - 1) / 2) / RAD * k), A); o[9] = A[9]; o[10] = A[10]; o[11] = A[11]; return o; };
const frame = (x, side, p) => { x = unit(x); const s = unit(add(side, x, -dot(side, x))), y = cross(s, x); return [...x, ...y, ...s, ...p]; };                     // along, back, side
const turned = (yaw, pitch, roll) => mul(about([0, 1, 0], yaw), mul(about([1, 0, 0], -pitch), about([0, 0, 1], -roll)));                                    // yaw + toward +x, pitch + up, roll + toward his right... (+z runs ahead)

export function makeBody(rest) {
    const { names, parent, mm } = rest, n = names.length, ix = new Map(names.map((q, i) => [q, i])), has = (q) => ix.has(q);
    const W0 = names.map((_, i) => { const m = rest.W0[i]; return [m[0], m[1], m[2], m[4], m[5], m[6], m[8], m[9], m[10], m[12], m[13], m[14]]; }), P0 = (q) => W0[ix.get(q)].slice(9), hip0 = scale(rest.trunk.hip, mm), eye0 = scale(rest.eye, mm), pitch0 = rest.trunk.pitch;
    const S0 = turned(0, pitch0, 0), Sback = inv(S0), lat = [1, 0, 0];
    // ---- the neck: eight joints between chest and skull on one curve
    const NECK = names.filter((q) => /^neck_\d+$/.test(q)).sort((a, b) => a.slice(5) - b.slice(5)), nN = NECK.length, NP = [...NECK.map(P0), P0('head')], NL = [0];
    for (let i = 1; i <= nN; i++) NL.push(NL[i - 1] + len(sub(NP[i], NP[i - 1])));
    const neckLen = NL[nN], ta0 = unit(sub(NP[1], NP[0])), tb0 = unit(sub(NP[nN], NP[nN - 1])), M_ = 48;
    // the curve from A (way ta) to B (way tb), as long as the neck: its handles are drawn out until the length is right. -> frames at every joint
    function curve(A, ta, B, tb, sideA, sideB) {
        const D = len(sub(B, A)), P = new Array(M_ + 1), S = new Float64Array(M_ + 1);
        const run = (h) => { const c1 = add(A, ta, h * neckLen), c2 = add(B, tb, -h * neckLen); let l = 0; for (let i = 0; i <= M_; i++) { const u = i / M_, v = 1 - u, a = v * v * v, b = 3 * v * v * u, c = 3 * v * u * u, d = u * u * u; P[i] = [a * A[0] + b * c1[0] + c * c2[0] + d * B[0], a * A[1] + b * c1[1] + c * c2[1] + d * B[1], a * A[2] + b * c1[2] + c * c2[2] + d * B[2]]; if (i) l += len(sub(P[i], P[i - 1])); S[i] = l; } return l; };
        // (the joints carry the PLUMAGE of the neck, and that is no S: feathers fill the bends of the vertebrae. So the curve is the soft straight way between chest and skull; its length gives way, the feathers slide)
        const lo = (rest.neckHandle ?? 0.36) * D / neckLen;
        const L = run(lo), T = [], side = [];
        for (let i = 0; i <= M_; i++) T.push(unit(sub(P[Math.min(M_, i + 1)], P[Math.max(0, i - 1)])));
        let s = unit(add(sideA, T[0], -dot(sideA, T[0])));
        side.push(s);
        for (let i = 1; i <= M_; i++) { s = unit(add(s, T[i], -dot(s, T[i]))); side.push(s); }                                    // (carried along without a twist)
        const e = unit(add(sideB, T[M_], -dot(sideB, T[M_]))), tw = Math.atan2(dot(cross(side[M_], e), T[M_]), dot(side[M_], e)) / RAD, out = [];
        for (let j = 0; j < nN; j++) {
            const want = NL[j] / neckLen * L; let i = 0; while (i < M_ - 1 && S[i + 1] < want) i++;
            const f = clamp((want - S[i]) / Math.max(1e-9, S[i + 1] - S[i]), 0, 1), p = [0, 1, 2].map((k) => mix(P[i][k], P[i + 1][k], f)), t = unit([0, 1, 2].map((k) => mix(T[i][k], T[i + 1][k], f))), q = way(about(t, tw * sm((want / L - 0.05) / 0.95)), [0, 1, 2].map((k) => mix(side[i][k], side[i + 1][k], f)));
            out.push(frame(t, q, p));
        }
        out.stretch = D / neckLen;
        return out;
    }
    // the ways at its two ends give way toward the straight line between them: the skull's joint and the chest's first vertebra bend too
    const give = rest.neckGive || [0.55, 0.62], ends = (A, ta, B, tb) => { const c = unit(sub(B, A)); return [unit(add(scale(ta, 1 - give[0]), c, give[0])), unit(add(scale(tb, 1 - give[1]), c, give[1]))]; };
    const E0 = ends(NP[0], ta0, NP[nN], tb0), C0 = curve(NP[0], E0[0], NP[nN], E0[1], lat, lat).map((m, i) => mul(inv(m), W0[ix.get(NECK[i])]));
    const LONG = rest.neck?.long ? makeLongNeck(NP, rest.neck) : null;                          // (a long bare neck keeps the length of every vertebra: bird_long.js)
    // ---- the legs
    const LEG = {};
    for (const s of ['L', 'R']) {
        const H = P0(`femur_${s}`), K = P0(`tibiotarsus_${s}`), A = P0(`tarsometatarsus_${s}`), F = rest.foot ? scale(s === 'L' ? rest.foot : [-rest.foot[0], rest.foot[1], rest.foot[2]], mm) : P0(`palm_${s}`), g = s === 'L' ? 1 : -1;
        const nrm = (a, b) => unit(cross(sub(b, a), [0, 0, 1])), sd = lat;
        const toes = names.filter((q) => q.endsWith('_' + s) && /^(d2|d3|d4|hallux)_\d+_/.test(q)), by = {};
        for (const q of toes) { const [t, i] = q.split('_'); (by[t] ??= []).push([+i, q]); }
        for (const t in by) by[t].sort((a, b) => a[0] - b[0]);
        const dirOf = (t) => { const q = by[t], a = P0(q[0][1]), b = q.length > 1 ? P0(q[q.length - 1][1]) : add(a, W0[ix.get(q[0][1])].slice(0, 3)); return unit([b[0] - a[0], 0, b[2] - a[2]]); };
        LEG[s] = { H, K, A, F, g, lf: len(sub(K, H)), lt: len(sub(A, K)), ls: len(sub(F, A)), toes: Object.entries(by).map(([t, q]) => ({ t, j: q.map((e) => e[1]), d: dirOf(t), front: dirOf(t)[2] > 0.2 })), F0: { f: frame(sub(K, H), sd, H), t: frame(sub(A, K), sd, K), s: frame(sub(F, A), sd, A) } };
    }
    const law = makeWing({ ...SHAPE, ...(rest.wing || {}) }), wf = law.names.map(() => new Float64Array(12)), tailT = { ...TAIL, ...(rest.tail || {}) }, tf = TAIL_NAMES.map(() => new Float64Array(12)), wu = rest.wing?.unit ? rest.wing.unit * mm : 1;
    const SHUT_ = { fold: 1, up: 0, fore: 0, nose: 0, hand: 0, tips: 0, open: 1 }, kept = { key: '' };
    const FW0 = mul(shift(hip0), S0);                                                       // the flight frame at rest: hips at the origin, z along the trunk
    const JAW = has('jaw') ? P0('jaw') : null, hinge = names.filter((q) => /^crest_\d+$/.test(q)), crestUp = rest.crest || hinge.map(() => 50), bill = { jaw: 24, upper: -5, tongue: -3, ...(rest.bill || {}) };
    const lids = { up: 30, low: -34, back: 0.6, ...(rest.lids || {}) };

    function pose(S, out = new Map()) {
        const put = (q, m) => { if (has(q)) out.set(q, m); }, by = (q, M) => { if (has(q)) out.set(q, mul(M, W0[ix.get(q)])); };
        out.clear();
        const hip = scale(S.at || rest.trunk.hip, mm), T = mul(mul(shift(hip), mul(turned(S.yaw || 0, S.pitch ?? pitch0, S.roll || 0), Sback)), shift(scale(hip0, -1)));                       // the trunk's move from its rest
        for (const q of ['pelvis', 'thorax']) by(q, T);
        if (has('root')) put('root', mul(mul(shift([hip[0], 0, hip[2]]), mul(about([0, 1, 0], S.yaw || 0), shift([-hip0[0], 0, -hip0[2]]))), W0[ix.get('root')]));                       // (the root stays on the ground under him)
        // ---- head and neck
        const h = S.head || {}, yb = S.yaw || 0;
        let eye;
        if (h.at) eye = scale(h.at, mm);
        else if (h.fore != null) eye = add(hip, way(about([0, 1, 0], yb), scale([h.side || 0, h.up || 0, h.fore], mm)));
        else eye = at(T, eye0);
        const HR = turned(h.yaw ?? yb, h.pitch || 0, h.roll || 0);
        let H = mul(shift(eye), mul(HR, shift(scale(eye0, -1))));
        const A = at(T, NP[0]), far = neckLen * (LONG ? LONG.far : rest.neckReach ?? 1.04);
        let B = at(H, NP[nN]);
        { const d = sub(B, A), l = len(d); if (l > far) { const k = add(A, d, far / l); H = mul(shift(sub(k, B)), H); B = k; } }                                                                  // (what the neck cannot reach the head does not reach)
        const E_ = ends(A, way(T, ta0), B, way(H, tb0)), C = curve(A, E_[0], B, E_[1], way(T, lat), way(H, lat));
        // IN THE AIR THE PLUMAGE LIES ON THE STRAIGHT WAY FROM SKULL TO BACK (rest.neckLay: each joint's part in the skull, 0 .. 1; by how far the wings are open). Stretched for flight the head lies far lower before the chest than on the standing bird; joints that tipped with that bend, 50 degrees and more, folded
        // the nape behind the skull and hung a knob behind the chin. So up there every joint goes where chest and skull together would carry it, and turns as evenly between them. On the ground they bend as ever: a head that looks behind
        // him, or is held high on the water, keeps a full neck
        const lay = rest.neckLay ? clamp(S.open || 0, 0, 1) : 0;
        if (LONG) LONG.solve(A, B, T, H).forEach((m, i) => by(NECK[i], m)); else NECK.forEach((q, i) => {
            const m = mul(C[i], C0[i]); if (!(lay > 0)) { put(q, m); return; }
            const w = W0[ix.get(q)], p = w.slice(9), u = rest.neckLay[i], a = at(T, p), b = at(H, p), r = toward(m, mul(toward(T, H, u), w), lay);
            for (let k = 0; k < 3; k++) r[9 + k] = mix(m[9 + k], mix(a[k], b[k], u), lay);
            put(q, r);
        });
        for (const q of names) if (q === 'head' || /^(eye|lid|nictitans)/.test(q)) by(q, H);
        const g = S.bill || 0, J = JAW ? mul(H, about(lat, bill.jaw * g, JAW)) : H;
        by('jaw', J);
        if (has('upper_bill')) by('upper_bill', mul(H, about(lat, bill.upper * g, P0('upper_bill'))));
        if (has('tongue_0')) { const t0 = mul(J, about(lat, bill.tongue * g + (S.tongue || 0), P0('tongue_0'))); by('tongue_0', t0); by('tongue_1', mul(t0, about(lat, 1.5 * (bill.tongue * g + (S.tongue || 0)), P0('tongue_1')))); }
        hinge.forEach((q, i) => by(q, mul(H, about(lat, (crestUp[i] ?? 50) * (S.crest || 0), P0(q)))));
        for (const s of ['L', 'R']) {
            const e = `eye_${s}`; if (!has(e)) continue;
            const p = P0(e), ax = W0[ix.get(e)].slice(0, 3), sd = unit(cross([0, 1, 0], ax)), k = S.lids || 0, gz = S.gaze || [0, 0];
            const G = mul(H, mul(shift(scale(ax, -lids.back * mm * sm(k / 0.35))), mul(about([0, 1, 0], gz[0], p), about(sd, -gz[1], p)))); by(e, G);
            by(`lid_upper_${s}`, mul(H, about(sd, lids.up * k, p))); by(`lid_lower_${s}`, mul(H, about(sd, lids.low * k, p)));
        }
        // ---- the legs
        for (const s of ['L', 'R']) {
            const L = LEG[s], l = (S.legs && S.legs[s]) || {}, H_ = at(T, L.H), F = l.far ? softReach(H_, scale(l.foot, mm), L.lf + L.lt + L.ls, l.far) : l.foot ? scale(l.foot, mm) : at(T, L.F), yawF = l.yaw ?? yb, up = [0, 1, 0], fwd = way(about(up, yawF), [0, 0, 1]);
            const sideB = way(T, lat);
            let fem = l.femur || 0, K, d;
            const reach = (l.soft ? Math.max(0.992, l.soft[1]) : 0.992) * (L.lt + L.ls), least = Math.abs(L.lt - L.ls) * 1.04;
            const knee = (a) => at(mul(T, mul(about(lat, -a, L.H), about([0, 0, 1], L.g * (l.splay || 0), L.H))), L.K);
            K = knee(fem);
            if (rest.legSoft) { fem = thighGives(knee, F, fem, L.lt + L.ls, l.soft ?? rest.legSoft); K = knee(fem); }                                   // (a long leg that stands nearly straight: softly, bird_long.js)
            // the thigh gives way when the foot is out of reach of the two long bones (or too near)
            for (let i = 0; i < 24; i++) { d = len(sub(F, K)); if (d <= reach && d >= least) break; const a = d > reach ? 1 : -1, e1 = len(sub(F, knee(fem + 1))), e2 = len(sub(F, knee(fem - 1))); fem += (a > 0 ? (e1 < e2 ? 1 : -1) : (e1 > e2 ? 1 : -1)) * clamp(Math.abs(d - (a > 0 ? reach : least)) / Math.max(1e-6, Math.abs(e1 - e2)) * 2, 0.4, 9); fem = clamp(fem, -75, 75); K = knee(fem); }
            d = clamp(len(sub(F, K)), least, L.lt + L.ls);
            // the heel: behind the line from knee to foot, in the leg's own plane
            // (tuck 0 .. 1: a leg in the air. By the heading alone the heel would fall over to the side and below as soon as the foot stands higher than the knee; the leg keeps its plane: what was behind while he stood is above when it is laid back)
            const dir = unit(sub(F, K)), b0 = unit(add(scale(fwd, -1), dir, dot(fwd, dir))), back = l.tuck ? unit(add(scale(b0, 1 - l.tuck), unit(cross(sideB, dir)), l.tuck)) : b0, ca = clamp((L.lt * L.lt + d * d - L.ls * L.ls) / (2 * L.lt * d), -1, 1), sa = Math.sqrt(1 - ca * ca), A_ = add(add(K, dir, L.lt * ca), back, L.lt * sa), Ff = add(A_, unit(sub(F, A_)), L.ls);
            const nl = unit(cross(back, dir)), sideL = dot(nl, sideB) < 0 ? scale(nl, -1) : nl;
            const mf = mul(frame(sub(K, H_), sideB, H_), inv(L.F0.f)), mt = mul(frame(sub(A_, K), sideL, K), inv(L.F0.t)), ms = mul(frame(sub(Ff, A_), sideL, A_), inv(L.F0.s));
            by(`femur_${s}`, mf); by(`tibiotarsus_${s}`, mt); by(`thigh_${s}`, mt); by(`tarsometatarsus_${s}`, ms);
            // the toes: flat on the ground (their own heading), or hanging from the shank, half shut
            const curl = l.curl || 0, flat = mul(shift(Ff), mul(l.ground ? mul(l.ground, about(up, yawF)) : about(up, yawF), shift(scale(L.F, -1))));                                                 // flat as at rest, turned to the foot's heading
            const hang = ms, pk = l.palm ?? sm(curl * 1.6);
            const M0 = l.point ? mul(blend(flat, hang, pk), about(lat, l.point, L.F)) : blend(flat, hang, pk); { const f = way(M0, L.F); M0[9] = Ff[0] - f[0]; M0[10] = Ff[1] - f[1]; M0[11] = Ff[2] - f[2]; }                              // (the ankle's end stays where it is)
            by(`palm_${s}`, M0);
            const m3 = L.toes.find((t) => t.t === 'd3'), mid = l.shut && m3 ? Math.atan2(m3.d[0], m3.d[2]) : 0;
            for (const t of L.toes) {
                const p0 = P0(t.j[0]), a0 = t.front && l.shut ? Math.atan2(t.d[0], t.d[2]) - mid : 0, turn = a0 ? about(up, -a0 * l.shut / RAD, p0) : null, ax = unit(cross(up, turn ? way(turn, t.d) : t.d));      // (point: the whole foot turned back in line with the shank, degrees; shut 0 .. 1: the front toes laid beside the middle one; fold: the outer ones lower than the middle one by so many degrees: the web between them falls into a fold)
                const down = (t.front ? (l.toes || 0) - (l.fold && t.t !== 'd3' ? l.fold : 0) : (l.toes || 0) * -(l.rear ?? 0.35)) + curl * (t.front ? (l.fist ?? 34) : (l.fistRear ?? 30));
                const ax1 = unit(cross(up, t.d));
                // (floor: the ground's height under this foot, mm: no toe goes below it; one that would is bent up at its root by just that much)
                let raise = 0;
                if (l.floor != null) for (let go = 0; go < 2; go++) {
                    let m = mul(M0, about(ax, down - raise, p0)), low = 0, arm = 1; if (turn) m = mul(m, turn);
                    const root = at(m, p0);
                    for (let i = 1; i <= t.j.length; i++) {
                        const pi = i < t.j.length ? P0(t.j[i]) : add(P0(t.j[i - 1]), sub(P0(t.j[i - 1]), P0(t.j[Math.max(0, i - 2)])), 0.8);      // (the joints, and the claw's end)
                        if (i > 1) m = mul(m, about(ax1, curl * (t.front ? 36 : 34) + (l.bend || 0) * (t.front ? 1 : 0.6), P0(t.j[i - 1])));
                        const w = at(m, pi), d = l.floor * mm + 0.55 * pi[1] - w[1], a_ = Math.hypot(w[0] - root[0], w[2] - root[2], w[1] - root[1]);
                        if (d > 0 && d / a_ > low / arm) { low = d; arm = a_; }
                    }
                    if (low <= 0) break;
                    raise += Math.asin(Math.min(0.95, low / arm)) / RAD * 1.04;
                }
                let M = mul(M0, about(ax, down - raise, p0)); if (turn) M = mul(M, turn);
                by(t.j[0], M);
                for (let i = 1; i < t.j.length; i++) { M = mul(M, about(ax1, curl * (t.front ? 36 : 34) + (l.bend || 0) * (t.front ? 1 : 0.6) - (t.front ? (l.toes || 0) * (l.lay ?? 0.0) : 0), P0(t.j[i]))); by(t.j[i], M); }
            }
        }
        // ---- wings and tail by their law, on the trunk
        const FW = mul(T, FW0);
        for (const s of ['L', 'R']) {
            const w = S.wings && (S.wings[s] || S.wings.L); if (!w && !rest.alwaysWings) continue;
            const q0 = w || SHUT_, key = `${q0.fold} ${q0.up} ${q0.fore} ${q0.nose} ${q0.hand} ${q0.tips} ${q0.open} ${q0.web ?? ''} ${q0.air ?? ''}`;
            if (kept.key !== key) { law.pose(q0, wf); kept.key = key; }                              // (a shut wing is worked out once)
            // `off`: the whole wing as it is, turned about the shoulder: [its end away from the body, its end down] (degrees): so a bird holds shut wings away from itself in the sun
            const g = s === 'L' ? 1 : -1, sh = (rest.wing?.shoulder || SHAPE.shoulder).map((x, i) => x * wu * (i ? 1 : g)), F_ = q0.off && (q0.off[0] || q0.off[1]) ? mul(FW, mul(about([0, 1, 0], -g * q0.off[0], sh), about(lat, -q0.off[1], sh))) : FW;
            law.names.forEach((q, i) => { const f = wf[i]; put(`${q}_${s}`, mul(F_, [g * f[0], f[1], f[2], g * f[3], f[4], f[5], f[6], g * f[7], g * f[8], g * f[9] * wu, f[10] * wu, f[11] * wu])); });
        }
        if (has('pygostyle')) { poseTail(S.tail || {}, tf, tailT); TAIL_NAMES.forEach((q, i) => { const f = tf[i]; put(q, mul(FW, [f[0], f[1], f[2], f[3], f[4], f[5], f[6], f[7], f[8], f[9] * wu, f[10] * wu, f[11] * wu])); }); }
        out.info = { stretch: C.stretch, trunk: T, head: H };
        return out;
    }
    // everything a state leaves out hangs on its parent as at rest
    function whole(S, out) {
        const m = pose(S, out);
        for (const q of names) if (!m.has(q)) { const p = parent[ix.get(q)]; m.set(q, p == null || p < 0 ? W0[ix.get(q)].slice() : mul(m.get(names[p]), mul(inv(W0[p]), W0[ix.get(q)]))); }
        return m;
    }
    return { pose, whole, names, W0, legs: LEG, neckLen, law, mm };
}
// between two moves: the turn the shortest way, the place straight
export function blend(A, B, k) {
    if (k <= 0) return A.slice(); if (k >= 1) return B.slice();
    const q = quat(A), r = quat(B); let c = q[0] * r[0] + q[1] * r[1] + q[2] * r[2] + q[3] * r[3]; const g = c < 0 ? -1 : 1; c = Math.abs(c);
    let a = 1 - k, b = k; if (c < 0.9995) { const t = Math.acos(c), s = Math.sin(t); a = Math.sin((1 - k) * t) / s; b = Math.sin(k * t) / s; }
    const m = fromQuat([0, 1, 2, 3].map((i) => a * q[i] + b * g * r[i]));
    // the place: of the point both turn about we know nothing, so the origin's image is blended
    return [...m, mix(A[9], B[9], k), mix(A[10], B[10], k), mix(A[11], B[11], k)];
}
export function quat(m) {
    const t = m[0] + m[4] + m[8]; let x, y, z, w;
    if (t > 0) { const s = Math.sqrt(t + 1) * 2; w = s / 4; x = (m[5] - m[7]) / s; y = (m[6] - m[2]) / s; z = (m[1] - m[3]) / s; }
    else if (m[0] > m[4] && m[0] > m[8]) { const s = Math.sqrt(1 + m[0] - m[4] - m[8]) * 2; w = (m[5] - m[7]) / s; x = s / 4; y = (m[3] + m[1]) / s; z = (m[6] + m[2]) / s; }
    else if (m[4] > m[8]) { const s = Math.sqrt(1 + m[4] - m[0] - m[8]) * 2; w = (m[6] - m[2]) / s; x = (m[3] + m[1]) / s; y = s / 4; z = (m[7] + m[5]) / s; }
    else { const s = Math.sqrt(1 + m[8] - m[0] - m[4]) * 2; w = (m[1] - m[3]) / s; x = (m[6] + m[2]) / s; y = (m[7] + m[5]) / s; z = s / 4; }
    return [x, y, z, w];
}
export function fromQuat([x, y, z, w]) {
    const l = Math.hypot(x, y, z, w) || 1; x /= l; y /= l; z /= l; w /= l;
    return [1 - 2 * (y * y + z * z), 2 * (x * y + z * w), 2 * (x * z - y * w), 2 * (x * y - z * w), 1 - 2 * (x * x + z * z), 2 * (y * z + x * w), 2 * (x * z + y * w), 2 * (y * z - x * w), 1 - 2 * (x * x + y * y)];
}
export const maths = { add, sub, dot, len, cross, unit, scale, mul, inv, at, way, about, shift, frame, turned, mix, clamp, sm, RAD, I12 };
