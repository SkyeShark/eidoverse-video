// worn_wings.js: WINGS THAT ANY ANIMAL CAN WEAR. A bird's shut wing lies on a bird's body; on a coyote, a bear, a horse it has to be laid on THEIRS. This file does it once, at the moment they are put on:
//
//   create({ species: 'coyote', wings: true })          or wings: { size: 1.1, which: 'hawk', colour: 'own' (his coat's) | 0x8a6a4a | { root: 'own', feather: 0xebddbd, tip: 'mane' }, schedule: [[0.6, { fold: 0, in: .8 }], [1.3, { beat: 1.5, slow: .7 }], [4.2, { beat: 0 }], [5, { fold: 1, in: .9 }]] }
//   c.wings.fold(0 spread .. 1 shut, seconds)    c.wings.beat(true | false, { rate, size, slow })    c.wings.hold({ up, fore, nose, tips, open .. })    c.wings.shake()       (the words of a wing: wing_law.js)
//
// 1 THE WEARER IS READ as he stands in his file: skin, how deep his coat stands over it, which joints carry each place. 2 A SMOOTH SHEET is stretched over back and flank, stiff as a shut wing is, nowhere nearer to the skin than the outer
// third of his hair. 3 THE SHUT WING, unrolled from the bird's own round body, is rolled out on that sheet: every joint gets its place there, every point of every feather is bent to it (a shape made for this wearer, mixed in with the
// fold); its feathers lie one over the other as a bird's do, and small coverts reach over the long ones' roots. 4 IT IS CARRIED BY HIS OWN TRUNK: each joint of the shut wing hangs on the same bones as the skin under it, so it breathes, bends and walks with him; what comes up under it (a haunch, a shoulder blade) lifts it. 5 THE WAY from
// spread to shut is tried out against his body and lifted where it would go through. 6 HE GETS A SHOULDER: a low mound of muscle under the roots on a copy of his own skin, his own hair over it, small feathers in his colours that thin out;
// a mane with a body of its own lies over the shut wing like a blanket.
// Nothing here knows whose wings they are: joints, shape and size come out of the wing's file (extras.bestiary.wings) and wing_law.js.
import { makeWing, SHAPE, strokeAt, HELD } from './wing_law.js';
import { trueMotion } from './true_motion.js';
import { bodyLevels } from './body_lod.js';
const THREE = globalThis.THREE;
const RAD = Math.PI / 180, cos = Math.cos, sin = Math.sin, hyp = (a, b, c = 0) => Math.sqrt(a * a + b * b + c * c);       // (Math.hypot takes ten times as long)
const clamp = (x, a, b) => (x < a ? a : x > b ? b : x), sm = (x) => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); }, mix = (a, b, k) => a + (b - a) * k, step = (a, b, x) => sm((x - a) / (b - a));
function hash(i, s) { let x = (Math.imul(i | 0, 0x9E3779B1) ^ Math.imul((s | 0) + 11, 0x85EBCA77)) >>> 0; x ^= x >>> 16; x = Math.imul(x, 0x7FEB352D) >>> 0; x ^= x >>> 15; x = Math.imul(x, 0x846CA68B) >>> 0; x ^= x >>> 16; return (x >>> 8) / 16777216; }
const wander = (t, f, s) => { const x = t * f, i = Math.floor(x), a = hash(i, s) * 2 - 1, b = hash(i + 1, s) * 2 - 1; return mix(a, b, sm(x - i)); };

// whose wings there are: the file, and which tiles of its feather page are soft and pale enough to be dyed in the wearer's colours for the down round the root ([left, top, right, bottom], shares of the page; tone: their mean colour, linear). A new pair needs a row here, or the same in its file's record (wings.down)
export const WINGS = {
    hawk: { path: 'work/bestiary/animals_in_progress/models/hawk_wings_WIP.glb', down: { tone: [0.56, 0.45, 0.33], tufts: [[0.8193, 0.8994, 0.8691, 0.9883], [0.8818, 0.8994, 0.9307, 0.9883]], at: [[0.6963, 0.8994, 0.7412, 0.9883], [0.0039, 0.8994, 0.0586, 0.9883], [0.9414, 0.6992, 0.9971, 0.7949]] } },
};
// THE WEARERS. Lengths are shares of the trunk (shoulder blade's joint to hip joint), so a row fits every size of that animal; who has no row takes the first one.
//   size    the wing's size against the bird's own, a metre of trunk      back    how far behind the shoulder blade's joint the wing's shoulder stands      tilt   how far round from the spine: where the skin looks that many degrees off straight up
//   ahead   how far the shut wing's front edge (the wrist) lies before the wing's shoulder: on his own shoulder        end    where its tips end behind the hip        part   how far the shut wings keep from the spine
//   ridge   his shoulder's muscle that stands before the shut wing's front edge        shag   how long his hair falls over the edge (1: as long as beside it), tufts  how many layers of it        down, downWide  how many small feathers, how far they reach
//   rise    degrees the shut wing climbs backward        coat   at which share of the hair's depth it lies        thick  how much the folded arm stands out (the bird's own metres)        mound  the muscle's height        answer  how much his body gives with the stroke        air  how much room a mane keeps over the wing it lies on (a coyote's metres)        tuck  how far the closing wing stays back until the last move, when its wrist slides forward under the mane (shares of the trunk)        deep  how far the shut wing reaches down his flank against the bird's own (a great wing on a short back lies closer folded)        colour  the pair he gets unasked ('bird': as the bird has it)        shell  he wears one: the wing comes out of it as from a slot, no muscle, no small feathers
export const WEARERS = {
    any: { size: 3.6, back: 0.20, tilt: 55, ahead: 0.34, end: 0.24, part: 0.035, rise: 5, coat: 0.85, thick: 0.009, mound: 0.034, ridge: 0.020, down: 1, downWide: 1, shag: 1, tufts: 3, answer: 1, air: 0.003, tuck: 0, deep: 1 },
    coyote: { size: 3.75 }, grey_wolf: { answer: 0.85 }, cat: { answer: 1.5 }, brown_bear: { size: 4.3, part: 0.19, tilt: 60, rise: 3, end: 0.10, shag: 1.25, answer: 0.5 }, horse: { ridge: 0.026, answer: 0.45 }, lion: { size: 4.6, deep: 0.88, end: 0.17, ridge: 0, thick: 0.0065, tuck: 0.10, answer: 0.6, colour: { root: 'own', feather: 0xefdcb4, tip: 'mane' } }, llama: { size: 3.8, part: 0.06, shag: 1.9, answer: 0.6 }, brown_rat: { answer: 1.6 }, axolotl: { size: 3.1, back: 0.36, ahead: 0.16, end: -0.05, part: 0.10, thick: 0.004, mound: 0.02, ridge: 0, answer: 0.6 }, desert_tortoise: { size: 3.2, back: 0.16, ahead: 0.22, end: 0.02, part: 0.10, mound: 0, ridge: 0, down: 0, thick: 0.006, answer: 0.4, shell: true },
};

// ================================================================================================ affine numbers: twelve a place (three axes, then where it stands)
const N12 = () => new Float64Array(12);
function mul(o, a, b) {
    const a0 = a[0], a1 = a[1], a2 = a[2], a3 = a[3], a4 = a[4], a5 = a[5], a6 = a[6], a7 = a[7], a8 = a[8];
    for (let k = 0; k < 9; k += 3) { const x = b[k], y = b[k + 1], z = b[k + 2]; o[k] = a0 * x + a3 * y + a6 * z; o[k + 1] = a1 * x + a4 * y + a7 * z; o[k + 2] = a2 * x + a5 * y + a8 * z; }
    const x = b[9], y = b[10], z = b[11]; o[9] = a0 * x + a3 * y + a6 * z + a[9]; o[10] = a1 * x + a4 * y + a7 * z + a[10]; o[11] = a2 * x + a5 * y + a8 * z + a[11]; return o;
}
const from4 = (e, o = N12()) => { o[0] = e[0]; o[1] = e[1]; o[2] = e[2]; o[3] = e[4]; o[4] = e[5]; o[5] = e[6]; o[6] = e[8]; o[7] = e[9]; o[8] = e[10]; o[9] = e[12]; o[10] = e[13]; o[11] = e[14]; return o; };
function invert(m, o = N12()) {
    const [a, b, c, d, e, f, g, h, i] = m, A = e * i - f * h, B = f * g - d * i, C = d * h - e * g, k = 1 / (a * A + b * B + c * C);
    o[0] = A * k; o[1] = (c * h - b * i) * k; o[2] = (b * f - c * e) * k; o[3] = B * k; o[4] = (a * i - c * g) * k; o[5] = (c * d - a * f) * k; o[6] = C * k; o[7] = (b * g - a * h) * k; o[8] = (a * e - b * d) * k;
    const x = m[9], y = m[10], z = m[11]; o[9] = -(o[0] * x + o[3] * y + o[6] * z); o[10] = -(o[1] * x + o[4] * y + o[7] * z); o[11] = -(o[2] * x + o[5] * y + o[8] * z); return o;
}
const at = (m, x, y, z) => [m[0] * x + m[3] * y + m[6] * z + m[9], m[1] * x + m[4] * y + m[7] * z + m[10], m[2] * x + m[5] * y + m[8] * z + m[11]];
const way = (m, x, y, z) => [m[0] * x + m[3] * y + m[6] * z, m[1] * x + m[4] * y + m[7] * z, m[2] * x + m[5] * y + m[8] * z];
const det = (m) => m[0] * (m[4] * m[8] - m[5] * m[7]) + m[1] * (m[5] * m[6] - m[3] * m[8]) + m[2] * (m[3] * m[7] - m[4] * m[6]);
// the other side of the body: across the plane x = 0, the hand of the axes kept
const mirror = (m, o = N12()) => { o[0] = -m[0]; o[1] = m[1]; o[2] = m[2]; o[3] = -m[3]; o[4] = m[4]; o[5] = m[5]; o[6] = m[6]; o[7] = -m[7]; o[8] = -m[8]; o[9] = -m[9]; o[10] = m[10]; o[11] = m[11]; return o; };
const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = (a) => { const l = hyp(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

// ================================================================================================ a smooth sheet r(z, angle) round a line: few numbers, so that it bends no sharper than a shut wing does
const spline = (n) => (u, w) => { const x = clamp(u, 0, 1) * (n - 3), i = Math.min(n - 4, Math.floor(x)), t = x - i, t2 = t * t, t3 = t2 * t; w[0] = (1 - 3 * t + 3 * t2 - t3) / 6; w[1] = (4 - 6 * t2 + 3 * t3) / 6; w[2] = (1 + 3 * t + 3 * t2 - 3 * t3) / 6; w[3] = t3 / 6; return i; };
function cholesky(A, b, n) {
    for (let j = 0; j < n; j++) { let s = A[j * n + j]; for (let k = 0; k < j; k++) s -= A[j * n + k] ** 2; const d = Math.sqrt(Math.max(s, 1e-14)); A[j * n + j] = d; for (let i = j + 1; i < n; i++) { let v = A[i * n + j]; for (let k = 0; k < j; k++) v -= A[i * n + k] * A[j * n + k]; A[i * n + j] = v / d; } }
    for (let i = 0; i < n; i++) { let v = b[i]; for (let k = 0; k < i; k++) v -= A[i * n + k] * b[k]; b[i] = v / A[i * n + i]; }
    for (let i = n - 1; i >= 0; i--) { let v = b[i]; for (let k = i + 1; k < n; k++) v -= A[k * n + i] * b[k]; b[i] = v / A[i * n + i]; }
    return b;
}
// data: [u, v, r, weight] ..; weigh(sheet - data): how much a miss counts; stiff: along, across
function sheet(data, nu, nv, stiff, weigh, rounds) {
    const N = nu * nv, bu = spline(nu), bv = spline(nv), wu = [0, 0, 0, 0], wv = [0, 0, 0, 0], m = data.length / 4, rows = new Float64Array(m * 16), place = new Int32Array(m); let c = null;
    const id = new Int32Array(16); for (let a = 0; a < 16; a++) id[a] = (a >> 2) * nv + (a & 3);
    for (let i = 0; i < m; i++) { place[i] = bu(data[4 * i], wu) * nv + bv(data[4 * i + 1], wv); for (let a = 0; a < 16; a++) rows[16 * i + a] = wu[a >> 2] * wv[a & 3]; }
    for (let r = 0; r < rounds; r++) {
        const A = new Float64Array(N * N), y = new Float64Array(N); let W = 0;
        for (let i = 0; i < m; i++) {
            const o = place[i], f = data[4 * i + 2]; let g = data[4 * i + 3]; if (c) { let s = 0; for (let a = 0; a < 16; a++) s += rows[16 * i + a] * c[o + id[a]]; g *= weigh(s - f); } if (!g) continue; W += g;
            for (let a = 0; a < 16; a++) { const ia = o + id[a], ga = g * rows[16 * i + a]; y[ia] += ga * f; for (let b = 0; b <= a; b++) A[ia * N + o + id[b]] += ga * rows[16 * i + b]; }
        }
        const pen = (I, k) => { for (let a = 0; a < 3; a++) for (let b = 0; b <= a; b++) A[I[a] * N + I[b]] += k * [1, -2, 1][a] * [1, -2, 1][b]; };
        for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const p = i * nv + j; if (i < nu - 2) pen([p, p + nv, p + 2 * nv], stiff[0] * W / N); if (j < nv - 2) pen([p, p + 1, p + 2], stiff[1] * W / N); }
        for (let i = 0; i < N; i++) A[i * N + i] += 1e-9 * W / N + 1e-15;
        c = cholesky(A, y, N);
    }
    return (u, v) => { const o = bu(u, wu) * nv + bv(v, wv); let s = 0; for (let a = 0; a < 16; a++) s += wu[a >> 2] * wv[a & 3] * c[o + id[a]]; return s; };
}
// THE SHEET AS A PLACE TO LAY THINGS ON: z along the body, s the way round from the spine over the sheet; q(z, s, h) -> the place h over it, and its three directions there (round, out, along)
function rolled({ f, z0, z1, T, yc }, nz = 56, nt = 72) {
    const R = new Float64Array((nz + 1) * (nt + 1)), S = new Float64Array((nz + 1) * (nt + 1)), W = nt + 1, zi = (z) => clamp((z - z0) / (z1 - z0), 0, 1) * nz;
    for (let i = 0; i <= nz; i++) { let s = 0; for (let j = 0; j <= nt; j++) { const r = f(i / nz, j / nt); R[i * W + j] = r; if (j) { const p = R[i * W + j - 1], d = T / nt, m = (r + p) / 2; s += Math.sqrt(m * m * d * d + (r - p) ** 2); } S[i * W + j] = s; } }
    const angleAt = (i, s) => { let a = 0, b = nt; const o = i * W; if (s <= 0) return s / Math.max(1e-9, S[o + 1]); if (s >= S[o + nt]) return nt + (s - S[o + nt]) / Math.max(1e-9, S[o + nt] - S[o + nt - 1]); while (b - a > 1) { const m = (a + b) >> 1; if (S[o + m] <= s) a = m; else b = m; } return a + (s - S[o + a]) / Math.max(1e-12, S[o + b] - S[o + a]); };
    const row = (i, x) => { const j = clamp(Math.floor(x), 0, nt - 1), k = x - j; return R[i * W + j] + (R[i * W + j + 1] - R[i * W + j]) * k; };
    // (beyond the ends of the table: straight on)
    const place = (z, s) => {
        const u = zi(z), i = Math.min(nz - 1, Math.floor(u)), k = u - i, xa = angleAt(i, Math.abs(s)), xb = angleAt(i + 1, Math.abs(s)), x = mix(xa, xb, k), r = mix(row(i, xa), row(i + 1, xb), k), a = x * T / nt * (s < 0 ? -1 : 1);
        return [r * sin(a), yc(z) + r * cos(a), z];
    };
    const e = (z1 - z0) / nz;
    const q = (z, s, h = 0) => {
        const p = place(z, s), ds = 0.6 * e, a = place(z, s + ds), b = place(z, s - ds), c = place(z + e, s), d = place(z - e, s), ts = unit(sub(a, b)), tz0 = sub(c, d), n = unit(cross(tz0, ts)), tz = cross(ts, n);
        return { p: add(p, n, h), ts, n, tz };
    };
    // where a place lies on it: [z, s, height]
    const find = (P) => {
        const g = P[0] < 0 ? -1 : 1; let z = P[2], y = P[1] - yc(z), th = Math.atan2(Math.abs(P[0]), y), h = 0, s = 0;
        s = arc(z, th); for (let it = 0; it < 4; it++) { const F = q(z, s), v = sub([Math.abs(P[0]), P[1], P[2]], F.p); h = dot(v, F.n); z += dot(v, F.tz); s += dot(v, F.ts); }
        return [z, s * g, h];
    };
    const arc = (z, t) => { const u = zi(z), i = Math.min(nz - 1, Math.floor(u)), k = u - i, x = clamp(t / T * nt, 0, nt), j = Math.min(nt - 1, Math.floor(x)), l = x - j, v = (n) => S[n * W + j] + (S[n * W + j + 1] - S[n * W + j]) * l; return mix(v(i), v(i + 1), k); };
    // (quick, for thousands of hairs: the way round and the height read off the line through the middle)
    const over = (x, y, z) => { const dy = y - yc(z), t = Math.atan2(Math.abs(x), dy), u = zi(z), i = Math.min(nz - 1, Math.floor(u)), k = u - i, e_ = clamp(t / T * nt, 1, nt - 1), r = mix(row(i, e_), row(i + 1, e_), k), g = (mix(row(i, e_ + 1), row(i + 1, e_ + 1), k) - mix(row(i, e_ - 1), row(i + 1, e_ - 1), k)) * nt / (2 * T * r); return [z, arc(z, t), (hyp(x, dy) - r) * 0.98 / Math.sqrt(1 + g * g)]; };
    return { place, q, find, arc, over };
}

// ================================================================================================ 1 the wearer as he stands in his file
const TRUNK = /^(pelvis|spine_\d+|thorax|breath_\w+|belly|breast|wool_belly_[LR])$/, FLESH = /^(scapula|humerus|humerus_twist|triceps|elbow_pt|shoulder_pt|hip_pt|skin_elbow|femur|femur_twist|gluteal|ham|patella|wool_thigh)_[LR]$|^(neck_0|root)$/;
// A MANE THAT IS A MESH OF ITS OWN (a lion's core; the locks that stand on it) is no hide: nothing is laid on it, measured by it or carried by it; it hangs over the wing (blanket())
const MANE = /(^|_)mane(_|$)/;
function readWearer(api, not = []) {
    const lists = new Map(), bones = [], index = new Map();
    api.group.traverse((m) => { if (!m.isSkinnedMesh || not.includes(m) || m.geometry.getAttribute('_furcenter') || !m.geometry.getAttribute('normal')) return; const key = m.geometry.getAttribute('position').array; if (!lists.has(key)) lists.set(key, []); lists.get(key).push(m); });
    let n = 0; for (const [, l] of lists) n += l[0].geometry.getAttribute('position').count;
    const P = new Float64Array(3 * n), N = new Float64Array(3 * n), J = new Int16Array(4 * n), W = new Float32Array(4 * n), faces = [], hood = []; let o = 0; const own = [];
    for (const [, l] of lists) {
        const m = l[0], g = m.geometry, p = g.getAttribute('position'), q = g.getAttribute('normal'), ji = g.getAttribute('skinIndex'), wi = g.getAttribute('skinWeight'), map = m.skeleton.bones.map((b, i) => { if (!index.has(b.name)) { index.set(b.name, bones.length); bones.push({ name: b.name, bone: b, inv: from4(new THREE.Matrix4().multiplyMatrices(m.skeleton.boneInverses[i], m.bindMatrix).elements) }); } return index.get(b.name); });
        for (let i = 0; i < p.count; i++) { const k = o + i; P[3 * k] = p.getX(i); P[3 * k + 1] = p.getY(i); P[3 * k + 2] = p.getZ(i); N[3 * k] = q.getX(i); N[3 * k + 1] = q.getY(i); N[3 * k + 2] = q.getZ(i); for (let c = 0; c < 4; c++) { J[4 * k + c] = map[ji.getComponent(i, c)]; W[4 * k + c] = wi.getComponent(i, c); } }
        for (const x of l) { const I = x.geometry.index.array, L = x.geometry.userData.bestiary_levels, c = L?.length && x.geometry.drawRange.count !== Infinity ? x.geometry.drawRange.count : x.geometry.index.count; const to = MANE.test(x.material?.name ?? '') ? hood : faces; for (let i = 0; i < c; i++) to.push(I[i] + o); }
        own.push({ meshes: l, at: o, n: p.count }); o += p.count;
    }
    const kind = bones.map((b) => (TRUNK.test(b.name) ? 1 : FLESH.test(b.name) ? 2 : 0)), trunk = new Float32Array(n), flesh = new Float32Array(n);
    for (let i = 0; i < n; i++) for (let c = 0; c < 4; c++) { const w = W[4 * i + c], k = w ? kind[J[4 * i + c]] : 0; if (k === 1) trunk[i] += w; else if (k === 2) flesh[i] += w; }
    const cover = new Uint8Array(n); if (hood.length) { for (const i of hood) cover[i] = 1; for (const i of faces) cover[i] = 0; for (let i = 0; i < n; i++) if (cover[i]) trunk[i] = flesh[i] = 0; }
    const stand = (name) => { const b = bones[index.get(name)]; return b ? invert(b.inv) : null; }, joint = (name) => { const m = stand(name); return m ? [m[9], m[10], m[11]] : null; };
    return { P, N, J, W, n, faces: Uint32Array.from(faces), hood: Uint32Array.from(hood), cover, bones, index, kind, trunk, flesh, own, joint };
}
// THE COATS: every card one line of points from its root to its tip; f(mesh, first point, end, ..) for each
function eachCard(m, f) { const F = m.geometry.getAttribute('_furdata'), n = F.count; for (let i = 0, e; i < n; i = e) { for (e = i + 2; e < n && F.getY(e) > 1e-4; e += 2); f(i, e); } }
const coatsOf = (api) => { const l = [], seen = new Map(); api.group.traverse((m) => { if (!m.isSkinnedMesh || !m.geometry.getAttribute('_furcenter') || !m.geometry.getAttribute('_furdata')) return; const key = m.geometry.getAttribute('_furcenter').array; if (seen.has(key)) seen.get(key).push(m); else { const q = [m]; seen.set(key, q); l.push(q); } }); for (const q of l) { q.loose = new Uint8Array(q[0].geometry.getAttribute('_furcenter').count); for (const m of q) if (MANE.test(m.userData.coatBase ?? '')) for (const i of m.geometry.index.array) q.loose[i] = 1; } return l; };      // (several draws over one list of points: together)

// HIS TRUNK: a line through its middle, the skin round it, how deep the hair stands, and the sheet a shut wing may lie on
function trunkOf(him, coats, row) {
    const sc = him.joint('scapula_L') ?? him.joint('humerus_L'), hip = him.joint('femur_L'), zs = sc[2], zh = hip[2], L = zs - zh, q = L / 0.425;       // (q: how large he is against the first wearer: for all lengths that are the same share of everybody)
    const { P, N, n, trunk, flesh, faces } = him, T = 2.35, z0 = zh - 0.50 * L, z1 = zs + 0.36 * L, bins = 14, top = new Float64Array(bins).fill(-1e9), low = new Float64Array(bins).fill(1e9);
    for (let i = 0; i < n; i++) { if (trunk[i] < 0.5) continue; const b = Math.floor((P[3 * i + 2] - zh) / L * bins); if (b < 0 || b >= bins) continue; top[b] = Math.max(top[b], P[3 * i + 1]); low[b] = Math.min(low[b], P[3 * i + 1]); }
    let s0 = 0, s1 = 0, s2 = 0, t0 = 0, t1 = 0; for (let b = 0; b < bins; b++) if (top[b] > low[b]) { const z = (b + 0.5) / bins - 0.5, y = mix(top[b], low[b], 0.46); s0++; s1 += z; s2 += z * z; t0 += y; t1 += y * z; }
    const k1 = (s0 * t1 - s1 * t0) / (s0 * s2 - s1 * s1), k0 = (t0 - k1 * s1) / s0, yc = (z) => k0 + k1 * clamp((z - zh) / L - 0.5, -0.9, 0.9);
    const round = (x, y, z) => [(z - z0) / (z1 - z0), Math.atan2(Math.abs(x), y - yc(z)) / T, hyp(x, y - yc(z))];
    // how deep his hair stands off the skin there: three quarters of the cards reach less high
    const U = 22, V = 12, cells = Array.from({ length: U * V }, () => []);
    for (const { 0: m, loose } of coats) {
        const C = m.geometry.getAttribute('_furcenter'), Nm = m.geometry.getAttribute('normal');
        eachCard(m, (i, e) => { if (loose[i]) return; const x = C.getX(i), y = C.getY(i), z = C.getZ(i); if (z < z0 || z > z1) return; const [u, v] = round(x, y, z); if (v >= 1) return; const a = Nm.getX(i), b = Nm.getY(i), c = Nm.getZ(i), l = hyp(a, b, c) || 1; let h = 0; for (let j = i; j < e; j += 2) h = Math.max(h, ((C.getX(j) - x) * a + (C.getY(j) - y) * b + (C.getZ(j) - z) * c) / l); cells[Math.floor(u * U) * V + Math.floor(v * V)].push(h); });
    }
    // (a horse has a mane, a tail and no more: where hardly a card stands on his sides the coat is as thin as paint)
    let sides = 0; for (let i = 0; i < U; i++) for (let j = 0; j < V; j++) { const z = z0 + (i + 0.5) / U * (z1 - z0), a = (j + 0.5) / V * T; if (z > zh && z < zs && a > 0.45 && a < 1.5) sides += cells[i * V + j].length; } const bald = sides < 300 ? 1 : 0;
    let D = bald ? new Float64Array(U * V).fill(0.0012 * q) : Float64Array.from(cells, (c) => (c.length > 5 ? c.sort((a, b) => a - b)[Math.floor(0.75 * c.length)] : -1));
    for (let r = 0; r < 30 && D.some((d) => d < 0) && D.some((d) => d >= 0); r++) { const E = D.slice(); for (let i = 0; i < U; i++) for (let j = 0; j < V; j++) if (D[i * V + j] < 0) { let s = 0, m = 0; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const x = i + a, y = j + b; if (x >= 0 && x < U && y >= 0 && y < V && D[x * V + y] >= 0) { s += D[x * V + y]; m++; } } if (m) E[i * V + j] = s / m; } D = E; }
    for (let r = 0; r < 2; r++) { const E = D.slice(); for (let i = 0; i < U; i++) for (let j = 0; j < V; j++) { let s = 0, m = 0; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const x = i + a, y = j + b; if (x < 0 || x >= U || y < 0 || y >= V) continue; const w = (2 - Math.abs(a)) * (2 - Math.abs(b)); s += w * D[x * V + y]; m += w; } E[i * V + j] = s / m; } D = E; }
    const least = (bald ? 0.0012 : 0.004) * q, hair = (u, v) => { const x = clamp(u * U - 0.5, 0, U - 1.001), y = clamp(v * V - 0.5, 0, V - 1.001), i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j; return Math.max(least, mix(mix(D[i * V + j], D[i * V + j + 1], b), mix(D[(i + 1) * V + j], D[(i + 1) * V + j + 1], b), a)); };
    // what stands in the way of a wing, as it lies round that line: points, edges' and faces' middles of trunk, haunch, shoulder; one a cell, the one that stands out most: a few hundred places say as much as fifty thousand
    const body = new Float32Array(n); for (let i = 0; i < n; i++) body[i] = trunk[i] + flesh[i];
    const gather = () => {
        // (and how squarely the skin looks away from that line there: hair stands on the skin, not on the line)
        const rows = []; let fn = null; const put = (x, y, z) => { if (z < z0 || z > z1) return; const [u, v, r] = round(x, y, z); if (v < 1) rows.push(u, v, r, clamp((x * fn[0] + (y - yc(z)) * fn[1]) / (r || 1e-9), 0.4, 1)); }, at_ = [[1, 0, 0], [0, 1, 0], [0, 0, 1], [.5, .5, 0], [0, .5, .5], [.5, 0, .5], [.334, .333, .333]];
        for (let f = 0; f < faces.length; f += 3) { const a = faces[f], b = faces[f + 1], c = faces[f + 2]; if (body[a] < 0.55 || body[b] < 0.55 || body[c] < 0.55) continue; fn = unit(cross([P[3 * b] - P[3 * a], P[3 * b + 1] - P[3 * a + 1], P[3 * b + 2] - P[3 * a + 2]], [P[3 * c] - P[3 * a], P[3 * c + 1] - P[3 * a + 1], P[3 * c + 2] - P[3 * a + 2]])); for (const [i, j, k] of at_) put(i * P[3 * a] + j * P[3 * b] + k * P[3 * c], i * P[3 * a + 1] + j * P[3 * b + 1] + k * P[3 * c + 1], i * P[3 * a + 2] + j * P[3 * b + 2] + k * P[3 * c + 2]);
            if (him.now && flesh[a] + flesh[b] + flesh[c] > 0.15) { const S = him.now; for (const [i, j, k] of at_) put(i * S[3 * a] + j * S[3 * b] + k * S[3 * c], i * S[3 * a + 1] + j * S[3 * b + 1] + k * S[3 * c + 1], i * S[3 * a + 2] + j * S[3 * b + 2] + k * S[3 * c + 2]); } }
        const GU = 52, GV = 34, best = new Map(); for (let i = 0; i < rows.length; i += 4) { const c = Math.floor(rows[i] * GU) * GV + Math.floor(rows[i + 1] * GV), k = best.get(c); if (k === undefined || rows[i + 2] > rows[k + 2]) best.set(c, i); }
        return Float64Array.from([...best.values()].flatMap((i) => rows.slice(i, i + 4)));
    }, bare = gather();
    return { L, q, zs, zh, z0, z1, T, yc, round, hair, bald, bare, gather, sc, hip };
}
// HIS SKIN AS HE STANDS NOW, seen from his own ribs: his file holds him in another stance than the one he takes (shoulder blades and haunches lie a finger's breadth elsewhere), and the shut wing hangs on the ribs
function asHeStands(him, api, tr) {
    const g = api.group, inG = new THREE.Matrix4().copy(g.matrixWorld).invert(), m4 = new THREE.Matrix4(), T = him.bones.map((b) => mul(N12(), from4(m4.multiplyMatrices(inG, b.bone.matrixWorld).elements), b.inv)), N_ = 20, back = [0, 1].map((s) => Array.from({ length: N_ }, (_, i) => { const z = mix(tr.zh - 0.1 * tr.L, tr.zs + 0.1 * tr.L, i / (N_ - 1)), c = carriers(him, [(s ? -1 : 1) * 0.16 * tr.L, tr.yc(z) + 0.12 * tr.L, z], s, 0.06 * tr.q), o = N12(); for (const [b, k] of c) for (let e = 0; e < 12; e++) o[e] += k * T[b][e]; return invert(o); }));
    const S = (him.now ??= new Float64Array(him.P.length)); S.set(him.P);
    for (let i = 0; i < him.n; i++) { if (him.flesh[i] < 0.05) continue; const x = him.P[3 * i], y = him.P[3 * i + 1], z = him.P[3 * i + 2]; let a = 0, b = 0, c = 0; for (let k = 0; k < 4; k++) { const w = him.W[4 * i + k]; if (!w) continue; const p = at(T[him.J[4 * i + k]], x, y, z); a += w * p[0]; b += w * p[1]; c += w * p[2]; } const q = at(back[x < 0 ? 1 : 0][clamp(Math.round((z - tr.zh + 0.1 * tr.L) / (1.2 * tr.L) * (N_ - 1)), 0, N_ - 1)], a, b, c); S[3 * i] = q[0]; S[3 * i + 1] = q[1]; S[3 * i + 2] = q[2]; }
}
// the sheet over skin and hair: it hugs what stands out, spans what lies hollow, and goes nowhere below `share` of the hair: where the stiff sheet would, it is raised by a soft swelling of just that height
function stretch(tr, share) {
    const n = tr.bare.length / 4, d = new Float64Array(tr.bare.length), far = 0.007 * tr.q; for (let i = 0; i < n; i++) { const o = 4 * i, u = tr.bare[o], v = tr.bare[o + 1]; d[o] = u; d[o + 1] = v; d[o + 2] = tr.bare[o + 2] + (share * tr.hair(u, v) + (tr.bald ? 0.001 : 0.002) * tr.q) / tr.bare[o + 3]; d[o + 3] = 1; }
    const f = sheet(d, 12, 9, [0.006, 0.003], (e) => (e < 0 ? 30 : 1 / (1 + (e / far) ** 2)), 14), U = 44, V = 28, need = new Float64Array(U * V); let up = 0;
    for (let i = 0; i < n; i++) { const m = d[4 * i + 2] - f(d[4 * i], d[4 * i + 1]); if (m <= 0) continue; const a = clamp(d[4 * i] * U - 0.5, 0, U - 1), b = clamp(d[4 * i + 1] * V - 0.5, 0, V - 1); for (const x of [Math.floor(a), Math.ceil(a)]) for (const y of [Math.floor(b), Math.ceil(b)]) { const k = x * V + y; if (m > need[k]) need[k] = m; } up = Math.max(up, m); }
    let S = need.slice(); for (let r = 0; r < 14; r++) { const B = new Float64Array(U * V); for (let i = 0; i < U; i++) for (let j = 0; j < V; j++) { let s = 0, w = 0; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const x = clamp(i + a, 0, U - 1), y = Math.abs(j + b) > V - 1 ? V - 1 : Math.abs(j + b), g = (2 - Math.abs(a)) * (2 - Math.abs(b)); s += g * S[x * V + y]; w += g; } B[i * V + j] = Math.max(need[i * V + j], s / w); } S = B; }
    const swell = (u, v) => { const a = clamp(u * U - 0.5, 0, U - 1.001), b = clamp(v * V - 0.5, 0, V - 1.001), i = Math.floor(a), j = Math.floor(b), x = a - i, y = b - j; return mix(mix(S[i * V + j], S[i * V + j + 1], sm(y)), mix(S[(i + 1) * V + j], S[(i + 1) * V + j + 1], sm(y)), sm(x)); };
    return Object.assign(rolled({ f: (u, v) => f(u, v) + swell(u, v), z0: tr.z0, z1: tr.z1, T: tr.T, yc: tr.yc }), { up, f });
}

// ================================================================================================ 2 the wings as their file has them: shut, unrolled from the round body they were made on
const SHUT = { fold: 1, up: 0, fore: 0, nose: 0, hand: 0, tips: 0, open: 1 };
const metres = (f, k = 1e-3) => { const o = N12(); for (let i = 0; i < 9; i++) o[i] = f[i]; o[9] = f[9] * k; o[10] = f[10] * k; o[11] = f[11] * k; return o; };
function readWings(gltf, rec) {
    const bones = new Map(), meshes = []; gltf.scene.updateMatrixWorld(true); gltf.scene.traverse((q) => { if (q.isBone) bones.set(q.name, q); if (q.isMesh) meshes.push(q); });
    if (!bones.get('base_L') || !bones.get('web_1_L')) throw new Error('[Bestiary] wings: the file has no wing that is one surface (joints base_L, web_1_L ..: wing_law.js)');
    const W = rec.wings, law = makeWing({ ...SHAPE, ...(W.shape || rec.flight?.wing || {}) }), F = law.pose(SHUT), names = law.names.map((n, i) => [n, i]).filter(([n]) => bones.get(`${n}_L`)), k = names.length;
    const base = from4(bones.get('base_L').matrixWorld.elements), sides = ['L', 'R'].map((s) => ({ s, sg: s === 'L' ? 1 : -1, J: names.map(([n, i]) => ({ n, i, b: bones.get(`${n}_${s}`) })), base: bones.get(`base_${s}`) }));
    // every point of both wings, as a left one: where it stands shut, its direction, its joints' own frames
    const pts = [];
    for (const m of meshes) {
        const g = m.geometry, p = g.getAttribute('position'), q = g.getAttribute('normal'), ji = g.getAttribute('skinIndex'), wi = g.getAttribute('skinWeight'), inv = m.skeleton.boneInverses.map((x) => from4(new THREE.Matrix4().multiplyMatrices(x, m.bindMatrix).elements)), of = m.skeleton.bones.map((b) => { const s = b.name.endsWith('_R') ? 1 : 0, n = b.name.slice(0, -2); return [s, n === 'base' ? -1 : names.findIndex(([x]) => x === n)]; });
        const D = m.morphTargetDictionary ?? {}, MP = g.morphAttributes.position ?? [], MN = g.morphAttributes.normal ?? [];
        m.userData.worn = { inv, of, open: D.open, sleek: D.sleek, plume: m.material?.userData?.part === 'plume' || m.material?.userData?.part === 'quills' };
        for (let i = 0; i < p.count; i++) {
            let side = 0, w0 = 0; const w = [], j = []; for (let c = 0; c < 4; c++) { const x = wi.getComponent(i, c); if (x > 1e-5) { const [s, a] = of[ji.getComponent(i, c)]; if (x > w0) { w0 = x; side = s; } w.push(x); j.push([ji.getComponent(i, c), a]); } }
            pts.push({ m, i, side, w, j, p: [p.getX(i), p.getY(i), p.getZ(i)], n: [q.getX(i), q.getY(i), q.getZ(i)], base: j.reduce((s, [, a], c) => s + (a < 0 ? w[c] : 0), 0) });
        }
    }
    const shut = names.map(([, i]) => metres(F[i])), frame = (side, a, all, b) => { const m = a < 0 ? b : all[a]; return side && a >= 0 ? mirror(m) : side ? b : m; };
    // (the ring's joints lie on the middle line and are not mirrored in the file)
    const baseR = from4(bones.get('base_R').matrixWorld.elements), blend = (v, all) => { const o = N12(), t = N12(); for (let c = 0; c < v.w.length; c++) { const [ji, a] = v.j[c]; mul(t, a < 0 ? (v.side ? baseR : base) : v.side ? mirror(all[a]) : all[a], v.m.userData.worn.inv[ji]); for (let e = 0; e < 12; e++) o[e] += v.w[c] * t[e]; } return o; };
    for (const v of pts) { const M = blend(v, shut), p = at(M, ...v.p), n = unit(way(M, ...v.n)); v.at = v.side ? [-p[0], p[1], p[2]] : p; v.nor = v.side ? [-n[0], n[1], n[2]] : n; }
    // the round body they lie on, found from the feathers themselves: a sheet through their middle
    let my = 0, mz = 0; for (const v of pts) { my += v.at[1]; mz += v.at[2]; } my /= pts.length; mz /= pts.length; let a = 0, b = 0, c = 0; for (const v of pts) { const y = v.at[1] - my, z = v.at[2] - mz; a += z * z; b += z * y; c += y * y; } const al = 0.5 * Math.atan2(2 * b, a - c), ca = cos(al), sa = sin(al);
    const level = [1, 0, 0, 0, ca, sa, 0, -sa, ca], turn = (v) => [v[0], v[1] * ca - v[2] * sa, v[2] * ca + v[1] * sa], lay = (p) => turn([p[0], p[1] - my, p[2] - mz]); let y0 = 1e9, y1 = -1e9, za = 1e9, zb = -1e9;
    for (const v of pts) { v.l = lay(v.at); v.ln = turn(v.nor); y0 = Math.min(y0, v.l[1]); y1 = Math.max(y1, v.l[1]); za = Math.min(za, v.l[2]); zb = Math.max(zb, v.l[2]); }
    const yc = mix(y0, y1, 0.43), T = 2.6, e = 0.02 * (zb - za), data = new Float64Array(4 * pts.length); za -= e; zb += e;
    pts.forEach((v, i) => { data[4 * i] = (v.l[2] - za) / (zb - za); data[4 * i + 1] = Math.atan2(Math.abs(v.l[0]), v.l[1] - yc) / T; data[4 * i + 2] = hyp(v.l[0], v.l[1] - yc); data[4 * i + 3] = 1; });
    const u = W.radius / 0.023, f = sheet(data, 8, 7, [0.02, 0.02], (x) => 1 / (1 + (x / (0.004 * u)) ** 2), 8), hull = rolled({ f, z0: za, z1: zb, T, yc: () => yc });
    for (const v of pts) v.flat = hull.find(v.l);
    // (the skin before the wrist lies in folds, two of which stand out like a dog's ears: the front line without its narrow tips, and what lies before it pressed back behind it)
    { const n = 40, s0 = Math.min(...pts.map((v) => v.flat[1])), ds = (Math.max(...pts.map((v) => v.flat[1])) - s0 + 1e-9) / n, F = new Float64Array(n).fill(-1e9), over = (A, r, f) => A.map((_, i) => { let m = f > 0 ? -1e9 : 1e9; for (let j = Math.max(0, i - r); j <= Math.min(n - 1, i + r); j++) m = f > 0 ? Math.max(m, A[j]) : Math.min(m, A[j]); return m; }); for (const v of pts) { const b = Math.floor((v.flat[1] - s0) / ds); F[b] = Math.max(F[b], v.flat[0]); }
        for (let i = 1; i < n; i++) if (F[i] < -1e8) F[i] = F[i - 1]; let Z = over(over(F, 5, -1), 5, 1); for (let r = 0; r < 6; r++) Z = Z.map((v, i) => 0.25 * Z[Math.max(0, i - 1)] + 0.5 * v + 0.25 * Z[Math.min(n - 1, i + 1)]); const m = 0.024 * u;
        for (const v of pts) { const x = clamp((v.flat[1] - s0) / ds - 0.5, 0, n - 1.001), i = Math.floor(x), k = x - i, z = Math.min(mix(Z[i], Z[i + 1], k), mix(F[i], F[i + 1], k)), f = Math.max(z, F[Math.floor((v.flat[1] - s0) / ds)]), a = z - m; if (v.flat[0] > a && f > z + 1e-9) v.flat = [a + (v.flat[0] - a) * m / (f - a), v.flat[1], v.flat[2]]; } }
    const heights = pts.filter((v) => v.m.userData.worn.plume).map((v) => v.flat[2]).sort((x, y) => x - y), lo = heights[Math.floor(0.03 * heights.length)], hi = heights[Math.floor(0.97 * heights.length)];
    const joints = shut.map((m) => { const p = lay([m[9], m[10], m[11]]), fl = hull.find(p), h = hull.q(fl[0], fl[1]); return { flat: fl, axes: [0, 3, 6].map((o) => { const x = turn([m[o], m[o + 1], m[o + 2]]); return [dot(x, h.ts), dot(x, h.n), dot(x, h.tz)]; }) }; });
    for (const v of pts) { const h = hull.q(v.flat[0], v.flat[1]); v.dir = [dot(v.ln, h.ts), dot(v.ln, h.n), dot(v.ln, h.tz)]; }
    const zs = pts.map((v) => v.flat[0]), front = Math.max(...zs), end = Math.min(...zs), shoulder = [W.shoulder[0], W.shoulder[1], W.shoulder[2]];
    return { gltf, rec, W, law, names, bones, meshes, sides, base, baseR, pts, shut, joints, hull, u, lo, hi, front, end, shoulder, sh: hull.find(lay(shoulder)), blend };
}

// ================================================================================================ 3 the shut wing rolled out on the wearer: every joint's place, every point's place
function layOn(w, tr, sh, row, size, given = null) {
    // the shoulder: on his skin behind the blade, where it looks `tilt` degrees off straight up
    const zr = tr.zs - row.back * tr.L; let s = given ?? 0; if (given === null) for (let k = 0; k < 400; k++) { s = k * 0.001 * tr.q; if (sh.q(zr, s).n[1] < cos(row.tilt * RAD)) break; }
    const Q = sh.q(zr, s), u = (zr - tr.z0) / (tr.z1 - tr.z0), v = Math.atan2(Q.p[0], Q.p[1] - tr.yc(zr)) / tr.T, root = add(Q.p, Q.n, -row.coat * tr.hair(u, v) - 0.004 * tr.q);
    const T = sub(root, w.shoulder.map((c) => c * size));
    const front = zr + row.ahead * tr.L, end = tr.zh - row.end * tr.L, long = clamp((front - end) / (size * (w.front - w.end)), 0.70, 1.06), rise = Math.tan(row.rise * RAD), k = 0.8, near = 0.040 * w.u;
    // over the spine nothing is laid: what crosses the middle on the bird draws together beside it
    const beside = (s0) => { const x = s0 < near ? near * Math.exp((s0 - near) / near) : s0; return row.part * tr.L + size * row.deep * x; };
    const layer = (o, z, s0) => ((o >= w.lo ? k * (o - w.lo) : 0.05 * (o - w.lo)) + row.thick * w.u * sm((o - w.lo) / (0.5 * (w.hi - w.lo))) * bump((z - w.front + 0.105 * w.u) / (0.125 * w.u)) * bump((s0 - 0.072 * w.u) / (0.062 * w.u))) * size;
    const map = (z, s0, o) => { const zz = front - long * size * (w.front - z), back = Math.max(0, w.sh[0] - z), s1 = beside(s0 - rise * back), h = layer(o, z, s0), f = sh.q(zz, s1, h); f.zs = [zz, s1, h]; return f; };
    // (short: the same joint with the wing drawn in behind, in four steps, each laid on him anew)
    const from = 0.34 * (w.sh[0] - w.end), drawn = ([z, s1, o], u = 1) => [w.sh[0] - z > from ? z + 0.62 * u * (w.sh[0] - z - from) : z, s1, o], joint = (j, flat) => { const f = map(...flat), o = N12(); for (let a = 0; a < 3; a++) { const [x, y, z] = j.axes[a]; for (let c = 0; c < 3; c++) o[3 * a + c] = size * (x * f.ts[c] + y * f.n[c] + z * f.tz[c]); } o[9] = f.p[0]; o[10] = f.p[1]; o[11] = f.p[2]; return o; }, joints = w.joints.map((j) => joint(j, j.flat)), short = [0.25, 0.5, 0.75, 1].map((u) => w.joints.map((j) => joint(j, drawn(j.flat, u))));
    return { root, T, joints, short, drawn, map, long, zr, s, front, end, normal: Q.n };
}
// ================================================================================================ 4 his shoulder: muscle under the skin, the root set into it
const bump = (x) => (x > -1 && x < 1 ? (1 - x * x) ** 2 : 0);
// a low swelling from the spine out to the ribs, in the sheet's own places (z along, s round)
// and his shoulder: a soft ridge that stands before the shut wing's front edge, so that the hide rises toward the feathers instead of ending at a board
function ridgeOf(tr, foot, row) {
    const E = foot.edge(0).filter((e) => e[2] > 0.3), H = row.ridge * tr.L; if (!E.length || !(H > 0)) return () => 0; const s0 = Math.min(...E.map((e) => e[1])), s1 = Math.max(...E.map((e) => e[1]));
    return (z, s) => { s = Math.abs(s); const w = sm((s - s0 + 0.04 * tr.L) / (0.07 * tr.L)) * sm((s1 + 0.05 * tr.L - s) / (0.08 * tr.L)); if (w <= 0) return 0; let zf = 0, g = 0; for (const e of E) { const k = 1 / ((e[1] - s) ** 2 + 1e-6); zf += k * e[0]; g += k; } const d = (z - zf / g) / tr.L - 0.045; return H * w * Math.exp(-0.5 * (d / (d > 0 ? 0.075 : 0.045)) ** 2); };
}
function moundOf(tr, on, row) { const H = row.mound * tr.L, zc = on.zr + 0.02 * tr.L, sc = on.s + 0.02 * tr.L; return (z, s) => { s = Math.abs(s); const a = z - zc, b = s - sc; return H * bump(a / ((a > 0 ? 0.23 : 0.44) * tr.L)) * bump(b / (b > 0 ? 0.32 * tr.L : 1.3 * sc)); }; }
const slope = (f, z, s, e) => [(f(z + e, s) - f(z - e, s)) / (2 * e), (f(z, s + e) - f(z, s - e)) / (2 * e)];
// his own skin and hair raised by it: the numbers of this one animal, nobody else's
function raise(him, coats, tr, sh, mound) {
    const { P, N, n, trunk, flesh } = him, e = 0.004 * tr.q, near = (x, y, z) => z > tr.z0 && z < tr.z1 && y > tr.yc(z) - 0.25 * tr.L;
    for (let i = 0; i < n; i++) {
        const x = P[3 * i], y = P[3 * i + 1], z = P[3 * i + 2]; if (trunk[i] + flesh[i] < 0.15 || !near(x, y, z)) continue; const [a, s, h0] = sh.find([x, y, z]); if (h0 < -0.12 * tr.L) continue; const h = mound(a, s); if (h < 1e-6) continue;
        const g = slope(mound, a, s, e), f = sh.q(a, s), nn = [N[3 * i], N[3 * i + 1], N[3 * i + 2]]; for (let c = 0; c < 3; c++) P[3 * i + c] += h * nn[c]; const q = unit(nn.map((v, c) => v - g[0] * f.tz[c] - g[1] * f.ts[c])); for (let c = 0; c < 3; c++) N[3 * i + c] = q[c];
    }
    for (const o of him.own) { const g = o.meshes[0].geometry, p = g.getAttribute('position'), q = g.getAttribute('normal'); for (let i = 0; i < o.n; i++) { const k = 3 * (o.at + i); p.setXYZ(i, P[k], P[k + 1], P[k + 2]); q.setXYZ(i, N[k], N[k + 1], N[k + 2]); } (p.data ?? p).needsUpdate = true; (q.data ?? q).needsUpdate = true; }
    for (const { 0: m, loose } of coats) {
        const g = m.geometry, C = g.getAttribute('_furcenter'), Q = g.getAttribute('position'), Nm = g.getAttribute('normal');
        eachCard(m, (i, end) => { if (loose[i]) return;
            const x = C.getX(i), y = C.getY(i), z = C.getZ(i); if (!near(x, y, z)) return; const [a, s, h0] = sh.find([x, y, z]); if (h0 < -0.12 * tr.L) return; const h = mound(a, s); if (h < 1e-6) return; const G = slope(mound, a, s, e), f = sh.q(a, s), nn = unit([Nm.getX(i), Nm.getY(i), Nm.getZ(i)]);
            for (let j = i; j < end; j++) { const c = [C.getX(j) - x, C.getY(j) - y, C.getZ(j) - z], up = Math.max(0, h + G[0] * dot(c, f.tz) + G[1] * dot(c, f.ts)); C.setXYZ(j, x + c[0] + up * nn[0], y + c[1] + up * nn[1], z + c[2] + up * nn[2]); Q.setXYZ(j, Q.getX(j) + up * nn[0], Q.getY(j) + up * nn[1], Q.getZ(j) + up * nn[2]); }
        });
        for (const a of [C, Q]) (a.data ?? a).needsUpdate = true;
    }
}
// the place of his skin nearest to p: where, which way it looks, whose joints carry it. The faces stand in a tree of boxes (every small feather used to ask every face within 5 cm: a minute for a coyote, a second now)
function skinAt(him, near, over = 0.01) {
    const { P, N, J, W, faces } = him, F = [], M = []; for (let f = 0; f < faces.length; f += 3) { const a = 3 * faces[f], b = 3 * faces[f + 1], c = 3 * faces[f + 2], x = (P[a] + P[b] + P[c]) / 3, y = (P[a + 1] + P[b + 1] + P[c + 1]) / 3, z = (P[a + 2] + P[b + 2] + P[c + 2]) / 3; if (near(x, y, z)) { F.push(f); M.push(x, y, z); } }
    const order = Uint32Array.from(F, (_, i) => i), box = [], from = [], to = [], right = [];
    const grow = (i0, i1) => {
        const me = from.length, o = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity], m = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity]; from.push(i0); to.push(i1); right.push(0);
        for (let i = i0; i < i1; i++) { const k = order[i]; for (let c = 0; c < 3; c++) { const u = M[3 * k + c]; if (u < m[c]) m[c] = u; if (u > m[c + 3]) m[c + 3] = u; for (let e = 0; e < 3; e++) { const v = P[3 * faces[F[k] + e] + c]; if (v < o[c]) o[c] = v; if (v > o[c + 3]) o[c + 3] = v; } } }
        box.push(...o); if (i1 - i0 > 6) { let c = 0; for (let e = 1; e < 3; e++) if (m[e + 3] - m[e] > m[c + 3] - m[c]) c = e; order.subarray(i0, i1).sort((p, q) => M[3 * p + c] - M[3 * q + c] || p - q); const mid = (i0 + i1) >> 1; grow(i0, mid); right[me] = grow(mid, i1); } return me;
    };
    if (F.length) grow(0, F.length);
    const B = Float64Array.from(box), far = (k, p) => { let d = 0; for (let c = 0; c < 3; c++) { const x = p[c], u = B[6 * k + c] - x, v = x - B[6 * k + c + 3], w = u > v ? u : v; if (w > 0) d += w * w; } return d; }, open = [];
    return (p, side = 0) => {
        let best = Infinity, who = -1, V = 0, W_ = 0, Q0 = 0, Q1 = 0, Q2 = 0; const g = side ? -1 : 1, p0 = p[0], p1 = p[1], p2 = p[2]; open.length = 0; if (F.length) open.push(0, far(0, p));
        while (open.length) {
            const wide = open.pop(), k = open.pop(); if (wide > best * (1 + 1e-9) + 1e-18) continue;
            if (right[k]) { const l = k + 1, r = right[k], dl = far(l, p), dr = far(r, p); if (dl < dr) open.push(r, dr, l, dl); else open.push(l, dl, r, dr); continue; }
            for (let i = from[k]; i < to[k]; i++) {
                const n = order[i]; if (M[3 * n] * g < -over) continue;
                const f = F[n], a = 3 * faces[f], b = 3 * faces[f + 1], c = 3 * faces[f + 2], a0 = P[a], a1 = P[a + 1], a2 = P[a + 2], b0 = P[b] - a0, b1 = P[b + 1] - a1, b2 = P[b + 2] - a2, c0 = P[c] - a0, c1 = P[c + 1] - a1, c2 = P[c + 2] - a2, x0 = p0 - a0, x1 = p1 - a1, x2 = p2 - a2;
                const d1 = b0 * x0 + b1 * x1 + b2 * x2, d2 = c0 * x0 + c1 * x1 + c2 * x2, aa = b0 * b0 + b1 * b1 + b2 * b2, bb = c0 * c0 + c1 * c1 + c2 * c2, xx = b0 * c0 + b1 * c1 + b2 * c2, dd = aa * bb - xx * xx || 1e-18; let v = (bb * d1 - xx * d2) / dd, w = (aa * d2 - xx * d1) / dd;
                if (v < 0 || w < 0 || v + w > 1) { // the nearest place on the rim
                    let bd = Infinity, bv = 0, bw = 0;
                    for (let e = 0; e < 3; e++) { const sx = e === 2 ? 1 : 0, ex = e === 0 ? 1 : e === 1 ? 0 : -1, ey = e === 0 ? 0 : 1, e0 = b0 * ex + c0 * ey, e1 = b1 * ex + c1 * ey, e2 = b2 * ex + c2 * ey, o0 = x0 - b0 * sx - c0 * 0, o1 = x1 - b1 * sx - c1 * 0, o2 = x2 - b2 * sx - c2 * 0, t = clamp((o0 * e0 + o1 * e1 + o2 * e2) / ((e0 * e0 + e1 * e1 + e2 * e2) || 1e-18), 0, 1), r0 = o0 - e0 * t, r1 = o1 - e1 * t, r2 = o2 - e2 * t, dq = r0 * r0 + r1 * r1 + r2 * r2; if (dq < bd) { bd = dq; bv = sx + ex * t; bw = 0 + ey * t; } } v = bv; w = bw;
                }
                const q0 = a0 + b0 * v + c0 * w, q1 = a1 + b1 * v + c1 * w, q2 = a2 + b2 * v + c2 * w, e0 = p0 - q0, e1 = p1 - q1, e2 = p2 - q2, d = e0 * e0 + e1 * e1 + e2 * e2; if (d < best || (d === best && n < who)) { best = d; who = n; V = v; W_ = w; Q0 = q0; Q1 = q1; Q2 = q2; }
            }
        }
        if (who < 0) return null;
        const f = F[who], out = { q: [Q0, Q1, Q2], ia: faces[f], ib: faces[f + 1], ic: faces[f + 2], u: 1 - V - W_, v: V, w: W_ };
        const share = new Map(); for (const [i, k] of [[out.ia, out.u], [out.ib, out.v], [out.ic, out.w]]) for (let c = 0; c < 4; c++) { const x = W[4 * i + c] * k; if (x > 1e-5) share.set(J[4 * i + c], (share.get(J[4 * i + c]) ?? 0) + x); }
        const l = [...share].sort((a, b) => b[1] - a[1]).slice(0, 4), s = l.reduce((x, y) => x + y[1], 0), nn = unit([0, 1, 2].map((c) => N[3 * out.ia + c] * out.u + N[3 * out.ib + c] * out.v + N[3 * out.ic + c] * out.w));
        return { p: out.q, n: nn, w: l.map(([b, x]) => [b, x / s]), at: out.u > out.v && out.u > out.w ? out.ia : out.v > out.w ? out.ib : out.ic, d: Math.sqrt(best) };
    };
}

// where every point of the shut wing lies on the sheet: [along, round, over it]
function laid(w, on) { const u = w.u; for (const v of w.pts) { const d = v.dir, in_ = sm((0.45 - d[1]) / 0.8), f = on.map(v.flat[0] - 0.016 * u * in_ * sm((v.flat[0] - w.front + 0.060 * u) / (0.040 * u)), v.flat[1] - 0.027 * u * in_ * sm((v.flat[1] - 0.060 * u) / (0.040 * u)), v.flat[2] - 0.003 * u * in_); v.want = f.p; v.zs = f.zs; v.wantN = unit([0, 1, 2].map((c) => d[0] * f.ts[c] + d[1] * f.n[c] + d[2] * f.tz[c])); } }
// THE FEATHERS OF THE SHUT WING LIE ONE OVER THE OTHER (in a third of its face one saw a feather that belongs under another: a patchwork at three times the size). A living bird's feathers slide when the wing folds and never change their order: who lies on whom is read once from
// the pair's own shut form; where two of them cut through one another there, from the SPREAD wing seen from above; where they do not meet there either, by their kind: lining, hand's feathers, the hand's skin, arm's feathers, the arm's skin, the hand's coverts, the arm's. (The skin, with small feathers painted on it, goes piece by piece, one a joint: in front it lies over the long feathers' roots, behind they lie on it)
const ORDERS = new Map();                // (one file of wings: one order, for whoever wears them)
const KIND = { lining: 0, primary: 1, hand: 2, secondary: 3, arm: 4, coverHand: 5, coverArm: 6 };
function orderOf(w) {
    if (w.order) return w.order; const all = [[], []], bend = w.names.reduce((b, [n], i) => (/^web_/.test(n) && w.joints[i].flat[0] > (b < 0 ? -1e9 : w.joints[b].flat[0]) ? i : b), -1), main = (v) => { let k = 0; for (let c = 1; c < v.w.length; c++) if (v.w[c] > v.w[k]) k = c; return v.j[k]?.[1] ?? -1; }, wrist = Math.max(...w.pts.filter((v) => !v.m.userData.worn.plume && main(v) === bend).map((v) => Math.abs(v.o[0])));
    for (const m of w.meshes) {
        const plume = m.userData.worn.plume, U = m.geometry.getAttribute('uv'), under = m.material?.userData?.under ?? 0, l = []; for (const v of w.pts) if (v.m === m) l[v.i] = v; const I = m.geometry.index.array, up = Int32Array.from({ length: m.geometry.getAttribute('position').count }, (_, i) => i), top = (i) => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; };
        if (plume) for (let f = 0; f < I.length; f += 3) for (const k of [1, 2]) { const a = top(I[f]), b = top(I[f + k]); if (a !== b) up[a] = b; }
        const by = new Map(); for (let f = 0; f < I.length; f += 3) { const T = [l[I[f]], l[I[f + 1]], l[I[f + 2]]]; if (T.some((v) => !v)) continue; if (!plume && T[0].dir[1] + T[1].dir[1] + T[2].dir[1] < 0.3) continue; const hand = !plume && (Math.abs(T[0].o[0]) + Math.abs(T[1].o[0]) + Math.abs(T[2].o[0])) / 3 > wrist, k = plume ? top(I[f]) : -1 - 100 * T[0].side - (hand ? 50 : 0) - Math.max(-1, ...[main(T[0]), main(T[1]), main(T[2])].sort((x, y) => x - y).slice(1, 2)); let o = by.get(k); if (!o) by.set(k, (o = { id: `${w.meshes.indexOf(m)} ${k}`, skin: !plume, hand, side: T[0].side, tris: [], pts: new Set() })); o.tris.push(T); T.forEach((v) => o.pts.add(v)); }
        for (const o of by.values()) {
            o.pts = [...o.pts]; o.long = !o.skin && U && o.pts.some((v) => U.getY(v.i) < 2 * under); if (!o.skin && U) { let at_ = o.pts[0]; for (const v of o.pts) if (U.getY(v.i) < U.getY(at_.i) - 1e-6) at_ = v; { const [n] = w.names[main(at_)] ?? ['']; o.hand = /^P/.test(n) || (/^web_/.test(n) && main(at_) >= bend); }
                // (its rows from root to tip)
                const rows = new Map(); for (const v of o.pts) { const k = Math.round(U.getY(v.i) * 4096); if (!rows.has(k)) rows.set(k, []); rows.get(k).push(v); } o.rows = [...rows].sort((a, b) => a[0] - b[0]).map(([, r]) => r.sort((a, b) => U.getX(a.i) - U.getX(b.i))); const us = o.pts.map((v) => U.getX(v.i)), vs = o.pts.map((v) => U.getY(v.i)); o.tile = [Math.min(...us), Math.min(...vs), Math.max(...us), Math.max(...vs)]; }
            all[o.side].push(o);
        }
    }
    const X = Math.max(...w.pts.map((v) => Math.abs(v.o[0])));
    // (the right wing is as a rule the left one's mirror image, feather by feather, if with other tiles: then what is found for one holds for both) twin: a point of the right one -> its like on the left; like: a feather of the right one -> the left's
    const like = new Map(); w.twin = null; { const mean = (o) => { const m = [0, 0, 0, 0, 0, 0]; for (const v of o.pts) { const l = [...v.flat, Math.abs(v.o[0]), v.o[1], v.o[2]]; for (let k = 0; k < 6; k++) m[k] += l[k] / o.pts.length; } return m; }, A = all[0].map((o) => ({ o, m: mean(o) })), twin = new Map(), used = new Set(); let ok = all[0].length === all[1].length;
        for (const o of ok ? all[1] : []) { const m = mean(o), a = A.find((q) => !used.has(q.o) && q.o.pts.length === o.pts.length && q.o.skin === o.skin && q.m.every((x, k) => Math.abs(x - m[k]) < 2e-5)); if (!a) { ok = false; break; } used.add(a.o); like.set(o, a.o); const left = new Set(a.o.pts); for (const v of o.pts) { let best = null, d = 1e-4; for (const x of left) { const e_ = Math.abs(x.flat[0] - v.flat[0]) + Math.abs(x.flat[1] - v.flat[1]) + Math.abs(x.flat[2] - v.flat[2]) + Math.abs(x.o[1] - v.o[1]) + Math.abs(x.o[2] - v.o[2]); if (e_ < d) { d = e_; best = x; } } if (!best) { ok = false; break; } left.delete(best); if (!twin.has(v)) twin.set(v, best); } if (!ok) break; } if (ok) w.twin = twin; }
    const sorted = (L) => {
        const n = L.length; L.forEach((o, k) => { o.k = k; o.x = Math.min(...o.pts.map((v) => Math.abs(v.o[0]))) / X; });
        const seen = (at_, e) => { const cells = new Map(), W = new Float64Array(n * n); for (const o of L) for (const T of o.tris) { const [a, b, c] = T.map(at_), d = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]); if (Math.abs(d) < 1e-12) continue; for (let i = Math.ceil(Math.min(a[0], b[0], c[0]) / e); i * e <= Math.max(a[0], b[0], c[0]); i++) for (let j = Math.ceil(Math.min(a[1], b[1], c[1]) / e); j * e <= Math.max(a[1], b[1], c[1]); j++) { const p = i * e, r = j * e, u = ((p - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (r - a[1])) / d, v = ((b[0] - a[0]) * (r - a[1]) - (p - a[0]) * (b[1] - a[1])) / d; if (u < 0 || v < 0 || u + v > 1) continue; const key = i * 100003 + j, y = a[2] + u * (b[2] - a[2]) + v * (c[2] - a[2]); let q = cells.get(key); if (!q) cells.set(key, (q = [])); const l = q.find((x) => x[0] === o.k); if (l) l[1] = Math.max(l[1], y); else q.push([o.k, y]); } }
            for (const q of cells.values()) for (let i = 0; i < q.length; i++) for (let j = 0; j < i; j++) { const [a, b] = q[i][1] > q[j][1] ? [q[i][0], q[j][0]] : [q[j][0], q[i][0]]; W[a * n + b]++; } return W; };
        const W = seen((v) => [Math.abs(v.o[0]), v.o[2], v.o[1]], X / 150), F = seen((v) => v.flat, 0.0030 * w.u);
        // (below the long feathers: the lining)
        for (const o of L) { let s = 0; if (!o.skin && !o.long) for (const p of L) if (p.long) s += W[p.k * n + o.k] - W[o.k * n + p.k]; o.kind = o.skin ? (o.hand ? KIND.hand : KIND.arm) : o.long ? (o.hand ? KIND.primary : KIND.secondary) : s > 0 ? KIND.lining : o.hand ? KIND.coverHand : KIND.coverArm; }
        const lies = (a, b) => { const o = F[a.k * n + b.k], u = F[b.k * n + a.k], m = o + u; if (m > 2 && Math.abs(o - u) > 0.5 * m) return Math.max(0, o - u); const x = W[a.k * n + b.k] - W[b.k * n + a.k]; return x && !(a.skin || b.skin) ? (x > 0 ? 1 + 0.1 * m : 0) : Math.max(0, 0.5 * (o - u)); }, out = [], left = new Set(L), under = L.map((o) => L.reduce((s, p) => s + lies(o, p), 0));
        while (left.size) { let best = null, bw = Infinity, bf = 0; for (const o of left) { const u = under[o.k], f = o.kind * 10 + 1 - o.x; if (u < bw || (u === bw && f < bf)) { best = o; bw = u; bf = f; } } out.push(best); left.delete(best); for (const p of left) under[p.k] -= lies(p, best); }
        return out;
    }, name = w.from ? `${w.from} ${w.pts.length}` : null, known = ORDERS.get(name), found = known && new Map(all[0].map((o) => [o.id, o])); let left = found?.size === known?.length ? known?.map(([id, kind, x]) => { const o = found.get(id); return o && Object.assign(o, { kind, x }); }) : null, right = null;
    if (!left?.every(Boolean)) { left = sorted(all[0]); if (name) ORDERS.set(name, left.map((o) => [o.id, o.kind, o.x])); }
    if (w.twin) { const back = new Map([...like].map(([r, l]) => [l, r])); right = left.map((o) => Object.assign(back.get(o), { kind: o.kind, x: o.x })); }
    if (!right) w.twin = null; w.order = [left, right ?? sorted(all[1])]; return w.order;
}
// Laid so: at every place the uppermost feather lies above all others there; what is hidden may lie as it likes, or forty layers would need the thickness of a pillow. Like the slats of a blind: one edge up, the other down. Each fault is shared out between the two feathers until none is left; heights over the sheet, the sag of a card between its rows counted in
function stack(w, sh, tr, size) {
    const e = 0.0046 * tr.q, N = 100003, gap = 0.0005 * size, floor = 0.0004 * tr.q, says = { places: 0, wrong: 0, left: 0, moved: 0 }, faces = [];
    const both = orderOf(w); for (const [side, L] of both.entries()) { if (side && w.twin) break;
        const V = [], O = [], A = [], B = [], C = [], U = [], Q = [], R = [], S = [], cell = new Map(); for (const o of L) for (const v of o.pts) { v.id = V.length; V.push(v); }
        const H = Float64Array.from(V, (v) => v.zs[2]), H0 = H.slice(), free = Uint8Array.from(V, (v) => (v.base > 0.02 || !v.m.userData.worn.plume ? 0 : 1)), P = V.map((v) => sh.q(v.zs[0], v.zs[1], v.zs[2]).p), dh = P.map((p, i) => sh.over(...p)[2] - H[i]), sags = new Map();
        const sag = (a, b) => { const k = a < b ? a * 65536 + b : b * 65536 + a; let s = sags.get(k); if (s === undefined) { const p = P[a], q = P[b]; sags.set(k, (s = (H[a] + H[b] + dh[a] + dh[b]) / 2 - sh.over((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2)[2])); } return s; };
        L.forEach((o, n) => { for (const F of o.tris) { const [a, b, c] = F.map((v) => [v.zs[0] / e, v.zs[1] / e]), d = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]); if (Math.abs(d) < 1e-9) continue; const i0 = F[0].id, i1 = F[1].id, i2 = F[2].id, s0 = 4 * sag(i0, i1), s1 = 4 * sag(i1, i2), s2 = 4 * sag(i2, i0);
            for (let i = Math.ceil(Math.min(a[0], b[0], c[0])); i <= Math.max(a[0], b[0], c[0]); i++) for (let j = Math.ceil(Math.min(a[1], b[1], c[1])); j <= Math.max(a[1], b[1], c[1]); j++) { const v = ((i - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (j - a[1])) / d, x = ((b[0] - a[0]) * (j - a[1]) - (i - a[0]) * (b[1] - a[1])) / d, u = 1 - v - x; if (v < -1e-6 || x < -1e-6 || u < -1e-6) continue; const k = i * N + j; let l = cell.get(k); if (!l) cell.set(k, (l = [])); l.push(O.length); O.push(n); A.push(i0); B.push(i1); C.push(i2); U.push(u); Q.push(v); R.push(x); S.push(u * v * s0 + v * x * s1 + x * u * s2); } } });
        // who lies on top, and all the others there
        const h = (k) => U[k] * H[A[k]] + Q[k] * H[B[k]] + R[k] * H[C[k]] - S[k], sewn = (k) => U[k] * V[A[k]].base + Q[k] * V[B[k]].base + R[k] * V[C[k]].base > 0.15, one = [], two = []; for (const l of cell.values()) { let t = -1; for (const k of l) { if (sewn(k)) continue; if (t < 0 || O[k] > O[t] || (O[k] === O[t] && h(k) > h(t))) t = k; } if (t >= 0) for (const k of l) if (O[k] !== O[t]) { one.push(k); two.push(t); } }
        says.places += cell.size; const bad = () => { const s = new Set(); for (let i = 0; i < one.length; i++) if (h(one[i]) > h(two[i])) s.add(two[i]); return s.size; }; says.wrong += bad();
        const cap = H0.map((x) => Math.max(x, floor) + 3 * gap);
        const push = (k, d) => { const a = A[k], b = B[k], c = C[k], u = U[k] * free[a], v = Q[k] * free[b], x = R[k] * free[c], n = u * u + v * v + x * x; if (n < 1e-9) return false; const f = d / n; H[a] = clamp(H[a] + f * u, floor, Math.max(H[a], cap[a])); H[b] = clamp(H[b] + f * v, floor, Math.max(H[b], cap[b])); H[c] = clamp(H[c] + f * x, floor, Math.max(H[c], cap[c])); return true; }, can = (k) => (free[A[k]] || free[B[k]] || free[C[k]] ? 1 : 0);
        let live = null; for (let r = 0; r < 56; r++) { const whole = r % 7 === 0, list = whole ? one.keys() : live, next = []; let most = 0; for (const i of list) { const k = one[i], t = two[i], x = h(k) - h(t) + gap; if (x <= 0) continue; next.push(i); if (x > most) most = x; const a = can(k), b = can(t); if (!a && !b) continue; push(k, -x * (b ? 0.6 : 1)); push(t, x * (a ? 0.4 : 1)); } live = next; if (most < 0.1 * gap && (whole || !next.length)) { if (whole) break; r += 6 - (r % 7); } }
        says.left += bad(); V.forEach((v, i) => { if (!free[i]) return; says.moved = Math.max(says.moved, Math.abs(H[i] - H0[i])); v.zs = [v.zs[0], v.zs[1], H[i]]; v.want = sh.q(v.zs[0], v.zs[1], H[i]).p; });
        const face = new Map(); for (const [key, l] of cell) { let t = -1, x = -1e9; for (const k of l) { if (V[A[k]].base > 0.02 || V[B[k]].base > 0.02 || V[C[k]].base > 0.02) continue; const y = h(k); if (y > x) { t = k; x = y; } } if (t < 0) continue;                // (what is sewn into his skin moves there afterwards)
            face.set(key, { h: x, o: L[O[t]], v: [V[A[t]], V[B[t]], V[C[t]]], k: [U[t], Q[t], R[t]] }); } faces.push(face);
    }
    if (w.twin) { const back = new Map(); for (const [v, x] of w.twin) { v.zs = [x.zs[0], x.zs[1], x.zs[2]]; if (v.base <= 0.02) v.want = [...x.want]; back.set(x, v); } const of = new Map(both[0].map((o, i) => [o, both[1][i]])); faces.push(new Map([...faces[0]].map(([k, f]) => [k, { h: f.h, o: of.get(f.o), v: f.v.map((x) => back.get(x) ?? x), k: f.k }]))); }
    says.moved = +(1e3 * says.moved).toFixed(1); Object.defineProperty(says, 'face', { value: { e, N, sides: faces, gap } }); return says;
}
// THE ROW ABOVE REACHES OVER THEIR ROOTS: in the shut wing the coverts' roots lie turned aside on the painted small feathers, blunt, their shafts like dark ticks. Leaves with the coverts' own tile are laid over them like scales, from behind to in front, pointing the way the wing lies, as small as the painted ones in front
// and growing toward the long ones. Each rides on the feather (or the skin) it lies on: while the wing opens it draws in there and is gone: the spread wing is as its file has it.
// hem: along the shut wing's front, where the folded skin ends in a crumpled line, an uneven row of still smaller ones reaches over that line, their roots in his coat
const barsOf = (o) => { const im = o.pts[0].m.material?.map?.image; if (!im?.data) return 0; const [u0, v0, u1, v1] = o.tile, n = 48, l = Array.from({ length: n }, (_, i) => { const y = clamp(Math.floor(mix(v0, v1, 0.12 + 0.68 * i / (n - 1)) * im.height), 0, im.height - 1); let s = 0; for (const f of [0.28, 0.35, 0.65, 0.72]) { const x = clamp(Math.floor(mix(u0, u1, f) * im.width), 0, im.width - 1), k = 4 * (y * im.width + x); s += 0.21 * (im.data[k] / 255) ** 2.2 + 0.72 * (im.data[k + 1] / 255) ** 2.2 + 0.07 * (im.data[k + 2] / 255) ** 2.2; } return Math.log2(Math.max(1e-4, s / 4)); }); let v = 0; for (let i = 0; i < n; i++) { let s = 0; for (let k = -8; k <= 8; k++) s += l[clamp(i + k, 0, n - 1)] / 17; v += (l[i] - s) ** 2 / n; } return Math.sqrt(v); };
function roofs(w, sh, tr, size, lain, dye, hem = null) {
    const { e, N, sides, gap } = lain.face, long = 0.0150 * size, wide = 0.0072 * size, da = 0.46 * long, db = 0.60 * wide, out = [], tilt = 0.20, dz = -cos(tilt), ds = sin(tilt);
    sides.forEach((face, side) => {
        const L = w.order[side], g = side ? -1 : 1, T = new Map(); for (const [k, f] of face) T.set(k, f.h);
        // (how far from its root a covert still lies turned aside)
        const knee = new Map(), Uv = (v) => v.m.geometry.getAttribute('uv').getY(v.i); for (const o of L) if (o.kind >= KIND.coverHand || o.kind === KIND.secondary) { const c = o.rows.map((r) => [r.reduce((s, v) => s + v.zs[0], 0) / r.length, r.reduce((s, v) => s + v.zs[1], 0) / r.length]), n = c.length - 1, f = Math.floor(0.5 * n), end = [c[n][0] - c[f][0], c[n][1] - c[f][1]], el = hyp(...end) || 1; let k = 0; for (let i = f - 1; i >= 0; i--) { const d = [c[i + 1][0] - c[i][0], c[i + 1][1] - c[i][1]], l = hyp(...d); if (l > 1e-6 && (d[0] * end[0] + d[1] * end[1]) / (l * el) < 0.80) { k = i + 1; break; } } knee.set(o, Math.max((k + 0.5) / n, 0.16)); }
        // (their tiles: the plain ones among those the coverts wear; one barred leaf in a field of plain ones is a spot)
        const key_ = (o) => o.tile.map((x) => x.toFixed(3)).join(), tiles = new Map(); for (const o of L) if (o.kind >= KIND.coverHand) { const q = tiles.get(key_(o)); if (q) q.n++; else tiles.set(key_(o), { o, n: 1, bars: barsOf(o) }); } const most = Math.max(...[...tiles.values()].map((q) => q.n)), often = [...tiles.values()].filter((q) => q.n >= 0.25 * most); let plain = often.filter((q) => q.bars < 0.15).map((q) => q.o); if (plain.length < 2) plain = often.map((q) => q.o);
        // (the colour one sees at a place: the tone there times the page round it; a pair that is dyed has only the tone)
        const drawn = new Map(), mean = (m, x0, y0, x1, y1) => { const im = m.material?.map?.image; if (dye || !im?.data) return [1, 1, 1]; const s = [0, 0, 0]; for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) { const x = clamp(Math.floor(mix(x0, x1, i / 5) * im.width), 0, im.width - 1), y = clamp(Math.floor(mix(y0, y1, j / 5) * im.height), 0, im.height - 1), k = 4 * (y * im.width + x); for (let c = 0; c < 3; c++) s[c] += (im.data[k + c] / 255) ** 2.2 / 36; } return s; };
        const tileHue = (o) => { let c = drawn.get(o); if (!c) { const [x0, y0, x1, y1] = o.tile; drawn.set(o, (c = mean(o.pts[0].m, mix(x0, x1, 0.2), mix(y0, y1, 0.15), mix(x0, x1, 0.8), mix(y0, y1, 0.8)))); } return c; }, seenAt = (f) => { const v = f.v[f.k.indexOf(Math.max(...f.k))]; let c = drawn.get(v); if (!c) { const U = v.m.geometry.getAttribute('uv'), x = U.getX(v.i), y = U.getY(v.i), C = v.m.userData.worn.tone, page = f.o.skin ? mean(v.m, x - 0.02, y - 0.02, x + 0.02, y + 0.02) : tileHue(f.o); drawn.set(v, (c = [0, 1, 2].map((k) => (C?.[3 * v.i + k] ?? 1) * page[k]))); } return c; };
        // the region: where one sees a covert before it has turned; and a leaf's length in front of it
        const bare = new Set(); for (const [key, f] of face) { const lim = knee.get(f.o); if (lim === undefined || f.o.kind === KIND.secondary) continue; const y = f.v.reduce((s, v, i) => s + f.k[i] * Uv(v), 0), t = (y - f.o.tile[1]) / (f.o.tile[3] - f.o.tile[1]); if (t < lim) bare.add(key); }
        const cellOf = (z, s) => Math.round(z / e) * N + Math.round(s / e), near = (z, s) => { for (let k = 0; k <= 5; k++) for (const j of [0, -1, 1]) if (bare.has(cellOf(z + dz * k * 0.13 * long - ds * j * 0.5 * wide, s + ds * k * 0.13 * long + dz * j * 0.5 * wide))) return true; return false; };
        // a staggered net over it, the hindmost first
        let a0 = 1e9, a1 = -1e9, b0 = 1e9, b1 = -1e9; for (const key of bare) { const i = Math.round(key / N), z = i * e, s = (key - i * N) * e, a = z * dz + s * ds, b = -z * ds + s * dz; a0 = Math.min(a0, a); a1 = Math.max(a1, a); b0 = Math.min(b0, b); b1 = Math.max(b1, b); } if (!bare.size) return;
        const height = (z, s) => { let h = -1e9; const i = Math.round(z / e), j = Math.round(s / e); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const x = T.get((i + a) * N + j + b); if (x > h) h = x; } return h > -1e8 ? h : null; };
        // (small, up: a leaf of the hem and its layer. They are not laid one on the other, along a slanting line that climbs like a stair, but like the slats of a blind, each straight on what is there, one long edge raised over its neighbour, the other low)
        const leaf_ = (z, s, f, R, small = 0, up = 0) => {
            const c = f.k.map((x, i) => [f.v[i].base > 0.02 ? -1 : x, i]).sort((x, y) => y[0] - x[0])[0][1], v = f.v[c]; if (v.base > 0.02) return; if (!small) { let hi = -1e9, lo = 1e9; for (const y of [-0.45, -0.2, 0, 0.25, 0.5]) for (const x of [-0.5, 0, 0.5]) { const q = face.get(cellOf(z + dz * y * long - ds * x * wide, s + ds * y * long + dz * x * wide)); if (q) { hi = Math.max(hi, q.h); lo = Math.min(lo, q.h); } } if (hi - lo > 0.0027 * size) return; }                // (none hangs over a step)
            // (a leaf of the hem has the wing under it, at three of its four corners behind the root)
            if (small) { let n = 0; for (const y of [0, 0.5]) for (const x of [-0.4, 0.4]) if (height(z + dz * y * long * small - ds * x * wide * small, s + ds * y * long * small + dz * x * wide * small) !== null) n++; if (n < 3) return; }
            const turn = 0.10 * (R(3) - 0.5), dir = [dz * cos(turn) - ds * sin(turn), ds * cos(turn) + dz * sin(turn)], across = [-dir[1], dir[0]], big = (small || mix(0.74, 1.08, [1, 2, 3, 4].reduce((q, k) => q + (bare.has(cellOf(z - dz * k * 0.3 * long, s - ds * k * 0.3 * long)) ? 0.25 : 0), 0))) * (0.92 + 0.16 * R(4)), l_ = long * big, w_ = wide * big;
            // on the spread wing: gone into the place of the feather (or the skin) it lies on
            const O = [0, 1, 2].map((k) => f.v[0].o[k] * f.k[0] + f.v[1].o[k] * f.k[1] + f.v[2].o[k] * f.k[2]); O[1] -= 0.0004; let lead = f.o.rows ? f.o : null; if (!lead) { let d = Infinity; for (const o of L) if (o.kind >= KIND.coverHand) { const x = o.rows[0][0].o, q = (x[0] - O[0]) ** 2 + (x[2] - O[2]) ** 2; if (q < d) { d = q; lead = o; } } }
            const rows = [[-0.46, 0.34], [-0.04, 1], [0.54, 0.96]].map(([y, x]) => [-1, 1].map((m) => { const zz = z + dir[0] * y * l_ + across[0] * m * 0.5 * x * w_, ss = s + dir[1] * y * l_ + across[1] * m * 0.5 * x * w_, h0 = height(zz, ss), h = !small ? (h0 ?? f.h) + (y < -0.4 ? -0.3 : 0.45) * gap : y < -0.4 ? Math.min(h0 ?? 0, 0) - mix(0.0015, 0.0004, tr.bald) * tr.q : (h0 ?? f.h) + (up + (m < 0 ? 0.95 : 0.3) + (y > 0.4 ? 0.2 : 0)) * gap, p = sh.q(zz, ss, h); return { zz, ss, h, n: [g * p.n[0], p.n[1], p.n[2]] }; }));
            if (!small) { const at_ = (y, x) => { const i = y < -0.04 ? 0 : 1, u = clamp(i ? (y + 0.04) / 0.58 : (y + 0.46) / 0.42, 0, 1), q = x + 0.5; return [i, u, q, mix(mix(rows[i][0].h, rows[i][1].h, q), mix(rows[i + 1][0].h, rows[i + 1][1].h, q), u)]; };
                for (let r_ = 0; r_ < 3; r_++) for (let y = -0.30; y <= 0.55; y += 0.8 * e / l_) for (let x = -0.45; x <= 0.46; x += 0.8 * e / w_) { const zz = z + dir[0] * y * l_ + across[0] * x * w_, ss = s + dir[1] * y * l_ + across[1] * x * w_, h = T.get(cellOf(zz, ss)); if (h === undefined) continue; const [i, u, q, m] = at_(y, x), d = h + 0.3 * gap - m; if (d <= 0) continue; const k = [(1 - u) * (1 - q), (1 - u) * q, u * (1 - q), u * q], n = k.reduce((a, b) => a + b * b, 0); [rows[i][0], rows[i][1], rows[i + 1][0], rows[i + 1][1]].forEach((c_, j) => { c_.h += Math.min(d * k[j] / n, 3 * gap); }); }
            }
            for (const r_ of rows) for (const c_ of r_) { const p = sh.q(c_.zz, c_.ss, c_.h); c_.p = [g * p.p[0], p.p[1], p.p[2]]; }
            const leaf = plain[Math.floor(R(6) * plain.length) % plain.length], tile = leaf.tile, host = lead.rows[1]?.[0] ?? v, light = 0.94 + 0.12 * R(5), sum = [0, 0, 0]; let many = 0; for (const [y, x] of [[0, 0], [-0.8, 0], [-0.5, 1], [-0.5, -1], [0.6, 0], [0.2, 1], [0.2, -1]]) { const q = face.get(cellOf(z + dz * y * long - ds * x * wide, s + ds * y * long + dz * x * wide)); if (!q || q.o.kind === KIND.lining) continue; const c = seenAt(q); for (let k = 0; k < 3; k++) sum[k] += c[k]; many++; } const tone = sum.map((c, k) => clamp(c / Math.max(1, many) / Math.max(1e-3, tileHue(leaf)[k]), 0.03, 9) * light);
            const pts = rows.flatMap((r, i) => r.map((q, m) => ({ like: v, p: q.p, n: q.n, o: O, on: [0, 1, 0], uv: [m ? tile[2] : tile[0], mix(tile[1], tile[3], [0.12, 0.5, 1][i])], c: tone, t: [across[0], across[1], 0] })));
            out.push({ m: host.m, p: pts, hem: !!small, f: side ? [0, 1, 2, 1, 3, 2, 2, 3, 4, 3, 5, 4] : [0, 2, 1, 1, 2, 3, 2, 4, 3, 3, 4, 5] });
            // (the next one in front lies on this one)
            if (!small) for (let y = -0.45; y <= 0.55; y += 0.5 * e / l_) for (let x = -0.5; x <= 0.5; x += 0.5 * e / w_) { const zz = z + dir[0] * y * l_ + across[0] * x * w_, ss = s + dir[1] * y * l_ + across[1] * x * w_, k = cellOf(zz, ss), i = y < -0.04 ? 0 : 1, u = i ? (y + 0.04) / 0.58 : (y + 0.46) / 0.42, h = mix(mix(rows[i][0].h, rows[i][1].h, x + 0.5), mix(rows[i + 1][0].h, rows[i + 1][1].h, x + 0.5), clamp(u, 0, 1)); if (!(T.get(k) >= h)) T.set(k, h); }
        };
        for (let a = a1 + 0.4 * long, r = 0; a > a0 - long; a -= da, r++) for (let b = b0 - wide + (r & 1 ? 0.5 * db : 0); b < b1 + wide; b += db) { const id = out.length + 997 * side, R = (k) => hash(id, 300 + k), a_ = a + 0.22 * da * (R(1) - 0.5), b_ = b + 0.25 * db * (R(2) - 0.5), z = a_ * dz - b_ * ds, s = a_ * ds + b_ * dz; if (s < 0.5 * long || !near(z, s)) continue; const f = face.get(cellOf(z, s)); if (f) leaf_(z, s, f, R); }
        // the hem
        if (hem) { const E = hem.edge(side), S = [0]; for (let i = 1; i < E.length; i++) S.push(S[i - 1] + hyp(E[i][0] - E[i - 1][0], E[i][1] - E[i - 1][1])); const to = S[Math.floor(0.60 * E.length)]; for (const [row_, small] of [[0.42, 0.50]]) { const step_ = 0.50 * wide * small; for (let x = 0.3 * step_, i = 0, n = 0; x < to; x += step_, n++) {
            while (i < E.length - 2 && S[i + 1] < x) i++; const k = (x - S[i]) / (S[i + 1] - S[i] || 1), [ez, es, az, as_] = E[i].map((q, c) => mix(q, E[i + 1][c], k)), along = Math.abs(az * dz + as_ * ds), beside = Math.abs(az * ds - as_ * dz), id = 5003 + n + 997 * side + (row_ > 0.5 ? 401 : 0), R = (q) => hash(id, 300 + q), deep_ = row_ * long * small * along + (0.30 + 0.5 * (row_ > 0.5 ? 1 : 0)) * wide * small * beside + 0.40 * long * small * (R(7) - 0.5), z = ez - az * deep_, s = es - as_ * deep_; if (az < 0.42 || s < 0.3 * wide || (hem.rim && ez > hem.rim(es) - 0.01 * tr.q)) continue;                // (only where the edge looks ahead: beside the spine it runs as the leaves do, and they would pile up)
           
            let f = null, d = Infinity; const ci = Math.round(z / e), cj = Math.round(s / e); for (let p = -4; p <= 4; p++) for (let q = -4; q <= 4; q++) { const o = p * p + q * q; if (o >= d) continue; const g_ = face.get((ci + p) * N + cj + q); if (g_ && g_.v.some((v) => v.base <= 0.02)) { d = o; f = g_; } } if (f) leaf_(z, s, f, R, small * (0.8 + 0.45 * R(8)), 0.2 + 0.8 * R(9)); } } }
    });
    return out;
}
// THE MESH MADE FOR THIS WEARER: spread, the file's own points (its root set into his skin); shut, each point where the sheet has it. Both stand in one set of points: the shut form at rest, the spread one as what the target `open` adds
function shapeFor(w, on, size, him, skin, tr, sh, sink, stiff = false, rim = null) {
    const place = [N12(), N12()]; for (const s of [0, 1]) { const o = place[s]; o[0] = o[4] = o[8] = size; o[9] = (s ? -1 : 1) * on.T[0]; o[10] = on.T[1]; o[11] = on.T[2]; }
    const D = [on.joints, on.joints.map((m) => mirror(m))], B = [mul(N12(), place[0], w.base), mul(N12(), place[1], w.baseR)], t = N12(); let bad = 0;
    // ---- what the file adds when the wing is open, and where the points near the root stand then
    const G = w.law.pose({ ...HELD.soar, up: 14 }), far = w.names.map(([, i]) => metres(G[i]));
    const plus = (list, k, i) => (list?.[k] ? [list[k].getX(i), list[k].getY(i), list[k].getZ(i)] : [0, 0, 0]);
    for (const v of w.pts) { const X = v.m.userData.worn, MP = v.m.geometry.morphAttributes.position, MN = v.m.geometry.morphAttributes.normal; v.ds = plus(MP, X.sleek, v.i); v.dn = plus(MN, X.sleek, v.i); v.o = add(add(v.p, plus(MP, X.open, v.i)), v.ds); v.on = add(add(v.n, plus(MN, X.open, v.i)), v.dn); }
    laid(w, on);
    // (a bird's folded skin stands in creases before the wrist, up to a finger high: toward its front line it is pressed flat, or they stick out of the coat)
    { const f0 = footprint(w, tr), E = [0, 1].map((s) => f0.edge(s).filter((q, i, l) => i < 0.62 * l.length)); for (const v of w.pts) { if (v.m.userData.worn.plume || v.base > 0.02) continue; let d = Infinity; for (const q of E[v.side]) { const x = (q[0] - v.zs[0]) ** 2 + (q[1] - v.zs[1]) ** 2; if (x < d) d = x; } const most = 0.0010 * size + 0.8 * Math.sqrt(d); if (v.zs[2] > most) { v.zs = [v.zs[0], v.zs[1], most]; v.want = sh.q(v.zs[0], v.zs[1], most).p; } } }
    const lain_ = stack(w, sh, tr, size);
    const near = w.pts.filter((v) => v.base > 0.02), rings = [[], []], foot = footprint(w, tr);
    for (const v of near) { v.M = mul(N12(), place[v.side], w.blend(v, far)); const p = at(v.M, ...v.o); v.stands = p; if (v.base > 0.9) {
        // (its upper and its front rim lie where the shut wing's own outline is: there it rises out of his skin, spread or shut; the lower rim is where the spread wing meets his flank, and always under the shut one)
        const u = w.u, top = sm((0.082 * u - v.flat[1]) / (0.034 * u)) * mix(1, 0.55, sm((v.flat[0] - w.front + 0.040 * u) / (0.020 * u))), g_ = v.side ? -1 : 1; let s = skin(p, v.side), l = sh.over(...s.p); if ((foot(v.side, l[0], l[1])?.deep ?? 0) < 4) { const q = foot.inside(v.side, l[0], l[1], 4); if (q) l = q; }
        const s_ = mix(l[1], v.zs[1], top), z_ = mix(l[0], v.zs[0], top), f = sh.q(rim ? Math.min(z_, rim(s_) - 0.008 * tr.q) : z_, s_, 0); s = skin([g_ * f.p[0], f.p[1], f.p[2]], v.side);
        v.seat = s; v.set = add(s.p, s.n, -sink); v.was = [(v.side ? -1 : 1) * v.want[0], v.want[1], v.want[2]]; rings[v.side].push(v); } }
    const g = (v) => (v.side ? -1 : 1);
    for (const v of near) {
        const R = rings[v.side]; let sum = 0; const a = [0, 0, 0], b = [0, 0, 0], mine = [g(v) * v.want[0], v.want[1], v.want[2]];
        if (v.seat) { v.o = at(invert(v.M), ...v.set); v.want = [g(v) * v.set[0], v.set[1], v.set[2]]; continue; }
        for (const r of R) { const f = 1 / ((r.stands[0] - v.stands[0]) ** 2 + (r.stands[1] - v.stands[1]) ** 2 + (r.stands[2] - v.stands[2]) ** 2 + 1e-7) ** 2; sum += f; for (let c = 0; c < 3; c++) { a[c] += f * (r.set[c] - r.stands[c]); b[c] += f * (r.set[c] - r.was[c]); } }
        if (!sum) continue; const k = sm(v.base / 0.92) / sum; v.o = at(invert(v.M), ...add(v.stands, a, k)); v.next = add(mine, b, k);
    }
    for (const v of near) if (v.next) v.want = [g(v) * v.next[0], v.next[1], v.next[2]];
    // (where the ring was kept behind a mane, what follows it stands no higher than the laid wing did)
    if (rim) for (const v of near) if (v.next && !v.seat) { const l = sh.find(v.want), f = foot(v.side, l[0], Math.abs(l[1])), top = f ? Math.min(f.hi, 0.010 * tr.q) : 0.003 * tr.q; if (l[2] > top) v.want = sh.q(l[0], l[1], top).p; }
    // (a shell: no feather grows on horn. Those that lie over a bird's back beside the open wing draw in under the shell's edge, whole feathers)
    if (stiff) for (const m of w.meshes) { if (!m.userData.worn.plume) continue; const l = w.pts.filter((v) => v.m === m), of = new Int32Array(l.length + l[0].i).map((_, i) => i), root = (i) => { while (of[i] !== i) i = of[i] = of[of[i]]; return i; }, I = m.geometry.index.array; for (let f = 0; f < I.length; f += 3) { of[root(I[f + 1])] = root(I[f]); of[root(I[f + 2])] = root(I[f]); } const gone = new Set(l.filter((v) => v.base > 0.02).map((v) => root(v.i))); for (const v of l) if (gone.has(root(v.i)) && !v.seat) { const M = v.M ?? mul(N12(), place[v.side], w.blend(v, far)); let d = Infinity, o = null; const p = at(M, ...v.o); for (const r of rings[v.side]) { const e = hyp(r.set[0] - p[0], r.set[1] - p[1], r.set[2] - p[2]); if (e < d) { d = e; o = r; } } v.o = at(invert(M), ...add(o.set, o.seat.n, -0.012 * tr.q)); v.hid = true; } }
    // (where no hair hides them: the innermost feathers of the spread wing lie on his back, not half in it)
    if (tr.bald && !stiff) for (const v of w.pts) { if (!v.m.userData.worn.plume || v.seat) continue; let d = Infinity; for (const r of rings[v.side]) d = Math.min(d, (r.p[0] - v.p[0]) ** 2 + (r.p[1] - v.p[1]) ** 2 + (r.p[2] - v.p[2]) ** 2); if (d > 0.0100) continue; const M = v.M ?? mul(N12(), place[v.side], w.blend(v, far)), p = at(M, ...v.o), s = skin(p, v.side), h = dot(sub(p, s.p), s.n); if (h < 0.0022 * tr.q && h > -0.09 * tr.q) v.o = at(invert(M), ...add(p, s.n, 0.0022 * tr.q - h)); }
    for (const v of w.pts) {
        const M = N12(), X = v.m.userData.worn; for (let c = 0; c < v.w.length; c++) { const [ji, a] = v.j[c]; mul(t, a < 0 ? B[v.side] : D[v.side][a], X.inv[ji]); for (let e = 0; e < 12; e++) M[e] += v.w[c] * t[e]; }
        if (det(M) < 0.15 * size ** 3) { let b = 0; for (let c = 1; c < v.w.length; c++) if (v.w[c] > v.w[b]) b = c; const [ji, a] = v.j[b]; mul(M, a < 0 ? B[v.side] : D[v.side][a], X.inv[ji]); bad++; }
        const I = invert(M); v.back = I; v.rest = at(I, g(v) * v.want[0], v.want[1], v.want[2]); v.restN = unit(way(I, g(v) * v.wantN[0], v.wantN[1], v.wantN[2]));
    }
    return { place, D, B, bad, rings, far, lain: lain_ };
}
// everything above written into the file's own meshes (each creature has its own copy of them). More: small feathers that are added, [{ quad points .. }]; his: the bones of the wearer that carry the root and those feathers
function writeMeshes(w, him, made, A, more) {
    const IA = invert(A), used = new Map(), old = w.meshes[0].skeleton, count = old.bones.length, slot = (b) => { if (!used.has(b)) used.set(b, count + used.size); return used.get(b); };
    for (const v of w.pts) if (v.seat) { v.rest = at(IA, ...v.set); v.o = v.rest; const n = unit(way(IA, ...v.seat.n)); v.restN = n; v.on = n; v.own = v.seat.w.map(([b, k]) => [slot(b), k]); }
    for (const m of w.meshes) {
        const add_ = more.filter((q) => q.m === m), g = m.geometry, n = g.getAttribute('position').count, extra = add_.reduce((s, q) => s + q.p.length, 0), X = m.userData.worn, out = new THREE.BufferGeometry(); out.userData = { ...g.userData }; out.name = g.name;
        for (const [k, a] of Object.entries(g.attributes)) { const arr = new a.array.constructor((n + extra) * a.itemSize), b = new THREE.BufferAttribute(arr, a.itemSize, a.normalized); for (let i = 0; i < n; i++) for (let c = 0; c < a.itemSize; c++) arr[i * a.itemSize + c] = a.data ? a.getComponent(i, c) : a.array[i * a.itemSize + c]; out.setAttribute(k, b); }
        out.morphTargetsRelative = g.morphTargetsRelative; for (const k of ['position', 'normal']) if (g.morphAttributes[k]) out.morphAttributes[k] = g.morphAttributes[k].map((a) => { const arr = new Float32Array(3 * (n + extra)); for (let i = 0; i < n; i++) { arr[3 * i] = a.getX(i); arr[3 * i + 1] = a.getY(i); arr[3 * i + 2] = a.getZ(i); } return new THREE.BufferAttribute(arr, 3); });
        const P = out.getAttribute('position'), N = out.getAttribute('normal'), DP = out.morphAttributes.position[X.open], DN = out.morphAttributes.normal?.[X.open], J = out.getAttribute('skinIndex'), Wt = out.getAttribute('skinWeight');
        for (const v of w.pts) if (v.m === m) { const i = v.i, p = v.rest, q = v.restN; P.setXYZ(i, ...p); N.setXYZ(i, ...q); DP.setXYZ(i, v.o[0] - v.ds[0] - p[0], v.o[1] - v.ds[1] - p[1], v.o[2] - v.ds[2] - p[2]); if (DN) DN.setXYZ(i, v.on[0] - v.dn[0] - q[0], v.on[1] - v.dn[1] - q[1], v.on[2] - v.dn[2] - q[2]); if (v.own) { const j = [0, 0, 0, 0], k = [0, 0, 0, 0]; v.own.forEach(([b, s], c) => { j[c] = b; k[c] = s; }); J.setXYZW(i, ...j); Wt.setXYZW(i, ...k); } }
        let index = Array.from(g.index.array), at_ = n; const Uv = out.getAttribute('uv'), Tn = out.getAttribute('tangent'), Co = out.getAttribute('color');
        for (const q of add_) {
            q.p.forEach((e, c) => {
                const i = at_ + c; if (Uv) Uv.setXY(i, ...e.uv); if (Co) Co.setXYZ(i, ...e.c);
                if (e.like) { const v = e.like, p = at(v.back, ...e.p), nn = unit(way(v.back, ...e.n)), k4 = [0, 0, 0, 0], j4 = [0, 0, 0, 0], SP = X.sleek !== undefined ? out.morphAttributes.position[X.sleek] : null; P.setXYZ(i, ...p); N.setXYZ(i, ...nn); DP.setXYZ(i, e.o[0] - v.ds[0] - p[0], e.o[1] - v.ds[1] - p[1], e.o[2] - v.ds[2] - p[2]); SP?.setXYZ(i, ...v.ds); if (DN) DN.setXYZ(i, e.on[0] - nn[0], e.on[1] - nn[1], e.on[2] - nn[2]); if (Tn) Tn.setXYZW(i, ...unit(cross([0, 0, 1], nn)), 1); v.w.forEach((s, d) => { j4[d] = v.j[d][0]; k4[d] = s; }); J.setXYZW(i, ...j4); Wt.setXYZW(i, ...k4); return; }
                const p = at(IA, ...e.shut), o = e.open ? at(IA, ...e.open) : p, nn = unit(way(IA, ...e.n)); P.setXYZ(i, ...p); N.setXYZ(i, ...nn); DP.setXYZ(i, o[0] - p[0], o[1] - p[1], o[2] - p[2]); if (Tn) { const tt = unit(way(IA, ...e.t)); Tn.setXYZW(i, ...tt, 1); }
                const j = [0, 0, 0, 0], k = [0, 0, 0, 0]; e.w.slice(0, 4).forEach(([b, s], d) => { j[d] = slot(b); k[d] = s; }); J.setXYZW(i, ...j); Wt.setXYZW(i, ...k);
            });
            for (const f of q.f) index.push(at_ + f); if (q.hem) (X.rooted ??= []).push(at_, at_ + 1); at_ += q.p.length;                // (rooted: the hem's roots, set into his coat on purpose)
        }
        out.setIndex(new THREE.BufferAttribute(at_ > 65535 ? Uint32Array.from(index) : Uint16Array.from(index), 1)); X.added = index.length - g.index.count; m.geometry = out;
    }
    // one skeleton for both meshes: the wing's joints and the few of his bones that hold its root. (his bones carry the root from where it stands in HIS file: A leads from the wing's space into his)
    const bones = [...old.bones], inv = old.boneInverses.map((x) => x.clone()); for (const b of used.keys()) { const m = mul(N12(), him.bones[b].inv, A); bones.push(him.bones[b].bone); inv.push(new THREE.Matrix4().set(m[0], m[3], m[6], m[9], m[1], m[4], m[7], m[10], m[2], m[5], m[8], m[11], 0, 0, 0, 1)); }
    const sk = new THREE.Skeleton(bones, inv); for (const m of w.meshes) { m.bind(sk, m.bindMatrix); }
    return sk;
}
// the colour of his coat at a point of his body, linear: read off his own page
async function hues(api, him) {
    const read = (x) => { const im = x?.image; if (!im) return null; if (im.data) return { w: im.width, h: im.height, d: im.data }; try { const c = new OffscreenCanvas(im.width, im.height), q = c.getContext('2d', { willReadFrequently: true }); q.drawImage(im, 0, 0); return { w: im.width, h: im.height, d: q.getImageData(0, 0, im.width, im.height).data }; } catch { return null; } };
    const page = [], of = new Uint8Array(him.n), uv = new Float32Array(2 * him.n), json = api.gltf?.parser?.json;
    for (const o of him.own) for (const m of o.meshes) {
        const as = api.gltf?.parser?.associations?.get(m), mi = as?.meshes !== undefined ? json?.meshes?.[as.meshes]?.primitives?.[as.primitives ?? 0]?.material : undefined;
        const im = read(m.material?.map) ?? read(mi !== undefined ? (await api.gltf.parser.getDependency('material', mi))?.map : null); page.push(im);
        const I = m.geometry.index.array, U = m.geometry.getAttribute('uv'); for (let i = 0; i < I.length; i++) of[o.at + I[i]] = page.length - 1; if (U) for (let i = 0; i < o.n; i++) { uv[2 * (o.at + i)] = U.getX(i); uv[2 * (o.at + i) + 1] = U.getY(i); }
    }
    const at_ = (u, v, n) => { const g = page[n]; if (!g) return [0.25, 0.19, 0.13]; const s = [0, 0, 0], r = Math.max(1, Math.round(g.w / 256)); for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) { const x = clamp(Math.floor(u * g.w) + a * r, 0, g.w - 1), y = clamp(Math.floor(v * g.h) + b * r, 0, g.h - 1), k = 4 * (y * g.w + x); for (let c = 0; c < 3; c++) s[c] += Math.pow(g.d[k + c] / 255, 2.2) / 25; } return s; }, f = (i) => at_(uv[2 * i], uv[2 * i + 1], of[i]); f.at = at_;
    // (a hair card wears the page of its own draw: where that is another one than the skin's at this place, the place on it whose colour comes nearest)
    const palette = page.map((_, k) => { const l = []; for (let i = 0; i < him.n; i += 7) if (of[i] === k && him.trunk[i] + him.flesh[i] > 0.05) l.push([uv[2 * i], uv[2 * i + 1], f(i)]); return l; });
    f.on = (i, k) => { if (of[i] === k || !palette[k]?.length) return [uv[2 * i], uv[2 * i + 1]]; const c = f(i); let d = Infinity, o = null; for (const q of palette[k]) { const e = (q[2][0] - c[0]) ** 2 + (q[2][1] - c[1]) ** 2 + (q[2][2] - c[2]) ** 2; if (e < d) { d = e; o = q; } } return [o[0], o[1]]; };
    return f;
}
// the wing's own colour along the edge where it comes out of him, linear
function wingHue(w, foot) {
    const s = [0, 0, 0]; let n = 0; for (const m of w.meshes) { if (m.userData.worn.plume) continue; const im = m.material?.map?.image, U = m.geometry.getAttribute('uv'); if (!im?.data || !U) continue; for (const v of w.pts) if (v.m === m && v.dir[1] > 0.4 && (foot(v.side, v.zs[0], v.zs[1])?.deep ?? 9) < 7) { const x = clamp(Math.floor(U.getX(v.i) * im.width), 0, im.width - 1), y = clamp(Math.floor(U.getY(v.i) * im.height), 0, im.height - 1), k = 4 * (y * im.width + x); for (let c = 0; c < 3; c++) s[c] += Math.pow(im.data[k + c] / 255, 2.2); n++; } }
    return n ? s.map((v) => v / n) : [0.08, 0.055, 0.04];
}
// THE FEATHERS' COLOUR as a tone at every point (COLOR_0 times the page): wish: null the wing's own, 'coat' his, or a colour [r, g, b] linear; the rows next to the edge lean toward his colour in any case, so that the wing has no border; and round the root of the SPREAD wing, above and below, his own colour runs out into it over a hand's breadth
// A PAIR DYED ANEW (colour: { root, feather, tip }, each 'own', 'mane' or a number): what the page has drawn (bars, shafts, pale edges) becomes light and dark of one colour, and the colour comes from the place on the wing: the small coverts as `root`,
// running out over the wing's breadth into the long feathers' `feather`, the hand's ends as `tip`. So a brown bird's pair can be gold and cream, or white, and no bar is lost. From below the feathers keep their own pale under side
const DYE = { dark: Math.log2(0.012), pale: Math.log2(0.26), lo: 0.17, hi: 1.12 };
function dyes(w, dye) {
    const N = 26, X = Math.max(...w.pts.map((v) => Math.abs(v.p[0]))), hi = new Float64Array(N).fill(-1e9), lo = new Float64Array(N).fill(1e9), bin = (x) => clamp(Math.floor(x / X * N), 0, N - 1); for (const v of w.pts) { const b = bin(Math.abs(v.p[0])); if (v.p[2] > hi[b]) hi[b] = v.p[2]; if (v.p[2] < lo[b]) lo[b] = v.p[2]; }
    const soft = (A) => { for (let r = 0; r < 3; r++) A = A.map((v, i) => 0.25 * A[Math.max(0, i - 1)] + 0.5 * v + 0.25 * A[Math.min(N - 1, i + 1)]); return A; }, H = soft(hi), L = soft(lo), read = (A, x) => { const u = clamp(x / X * N - 0.5, 0, N - 1.001), i = Math.floor(u); return mix(A[i], A[i + 1], u - i); };
    return (v) => { const x = Math.abs(v.p[0]), a = read(H, x), c = clamp((a - v.p[2]) / Math.max(1e-6, a - read(L, x)), 0, 1), top = v.m.userData.worn.plume ? 1 : sm((v.dir[1] + 0.25) / 0.5), U = v.m.geometry.getAttribute('uv'), long_ = v.m.userData.worn.plume && U && U.getY(v.i) < 2 * (v.m.material?.userData?.under ?? 0), k = long_ ? 1 : Math.max(sm((c - 0.22) / 0.42), 1 - top), e = 0.94 * sm((x / X - 0.72) / 0.22) * top; return [0, 1, 2].map((j) => mix(mix(dye.root[j], dye.feather[j], k), dye.tip[j], e)); };
}
function dyed(mesh, U) {
    const { uv, texture, float, vec2, vec3, vec4, max, dot, log2, clamp: hold, mix: mx, select, frontFacing, attribute, normalize, normalViewGeometry, faceDirection, cameraViewMatrix } = THREE, m = mesh.material, x = m.userData || {}, leaf = x.part !== 'body', under = x.under ?? 0; if (!m.map || !attribute) return;
    const u = uv(), below = leaf && under ? frontFacing.not() : null, at_ = below ? vec2(u.x, u.y.add(select(below.and(u.y.lessThan(under)), float(under), float(0)))) : u, c = texture(m.map, at_), tone = attribute('color', 'vec3');
    const light = hold(log2(max(dot(c.rgb, vec3(0.2126, 0.7152, 0.0722)), float(1e-4))).sub(DYE.dark).div(DYE.pale - DYE.dark), 0, 1), drawn = vec3(mx(float(DYE.lo), float(DYE.hi), light)), pale = below ? select(u.y.greaterThanEqual(2 * under), c.rgb.mul(0.10).add(vec3(0.47, 0.42, 0.34)), c.rgb.mul(vec3(1.05, 1.0, 0.90))) : null;
    const raw = below ? select(below, pale.div(max(tone, vec3(0.02))), drawn) : drawn; m.colorNode = vec4(raw, leaf ? c.a : float(1));
    // (the sun through the feathers, as plumage.js has it, in their new colour)
    if (U?.sun && (leaf || x.thin)) { const k = raw.mul(tone), L = normalize(cameraViewMatrix.mul(vec4(U.sun, 0)).xyz), n = normalize(normalViewGeometry).mul(leaf && m.side === THREE.DoubleSide ? faceDirection : float(1)); m.emissiveNode = k.mul(k).mul(1.15).add(k.mul(0.12)).mul(U.sunColor).mul(max(dot(n, L).negate(), float(0)).add(0.28)).mul(texture(m.roughnessMap, at_).b).mul(U.air).mul(U.glow); }
}
function toneWing(w, foot, skin, hue, wish, own, lead, him, rings, bald = 0) {
    const E = [0, 1].map((s) => foot.edge(s)), whole = [1, 1, 1], sum = [0, 0, 0]; let n = 0; const ask = [0.15, 0.35, 0.55, 0.75].flatMap((k) => [0, 1].map((s) => { const e = E[s][Math.floor(k * E[s].length)]; return e && him.on(e, s); })).filter(Boolean); for (const c of ask) { for (let k = 0; k < 3; k++) sum[k] += c[k]; n++; } const his = sum.map((v) => v / Math.max(1, n));
    const to = wish === 'coat' ? his : Array.isArray(wish) ? wish : null; if (to) for (let k = 0; k < 3; k++) whole[k] = clamp(to[k] / own[k], 0.12, 5);
    for (const m of w.meshes) { const X = m.userData.worn, g = m.geometry, c = g.getAttribute('color'), C = new Float32Array(3 * g.getAttribute('position').count).fill(1); if (c) for (let i = 0; i < c.count; i++) for (let k = 0; k < 3; k++) C[3 * i + k] = c.getComponent(i, k); X.tone = C; }
    const dye = wish?.root ? dyes(w, wish) : null, page = (v) => { if (dye) return whole; const m = v.m; if (m.userData.worn.plume) return own; const im = m.material?.map?.image, U = m.geometry.getAttribute('uv'); if (!im?.data || !U) return own; const s = [0, 0, 0], r = Math.max(1, Math.round(im.width / 256)); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const x = clamp(Math.floor(U.getX(v.i) * im.width) + a * r, 0, im.width - 1), y = clamp(Math.floor(U.getY(v.i) * im.height) + b * r, 0, im.height - 1), k = 4 * (y * im.width + x); for (let c = 0; c < 3; c++) s[c] += Math.pow(im.data[k + c] / 255, 2.2) / 9; } return s; };
    const R_ = rings.map((R, s) => R.map((v) => ({ p: v.p, c: null, at: v.set ?? v.was, s }))), root = (v) => { let d = Infinity, o = null; for (const r of R_[v.side]) { const e = (r.p[0] - v.p[0]) ** 2 + (r.p[1] - v.p[1]) ** 2 + (r.p[2] - v.p[2]) ** 2; if (e < d) { d = e; o = r; } } const far = v.on && v.on[1] < 0 ? 0.17 : 0.09; if (!o || d > far * far) return null; o.c ??= hue(skin(o.at, o.s).at); return [sm(1.35 * (1 - Math.sqrt(d) / far)), o.c]; };                // (underneath twice as far: a white lining beside a dark flank reads as daylight between wing and back)
    for (const v of w.pts) {
        const C = v.m.userData.worn.tone, f = dye ? dye(v) : [...whole], q = v.zs; let near = 0, at_ = null; for (const e of E[v.side]) { const d = hyp(q[0] - e[0], q[1] - e[1]), k = 1 - d / (lead * (0.45 + 0.75 * clamp(e[2], 0, 1))); if (k > near) { near = k; at_ = e; } }
        if (near > 0) { const c = him.on(at_, v.side), k = mix(0.80, 0.97, bald) * sm(near * 1.1), mine = page(v); for (let j = 0; j < 3; j++) f[j] = mix(f[j], clamp(c[j] * mix([0.80, 0.72, 0.60][j], [1.0, 0.96, 0.92][j], bald) / mine[j], mix(0.15, 0.03, bald), 9), k); } const r = root(v); if (r) { const mine = page(v); for (let j = 0; j < 3; j++) f[j] = mix(f[j], clamp(r[1][j] * [0.92, 0.87, 0.80][j] / mine[j], 0.03, 9), 0.94 * r[0]); } for (let j = 0; j < 3; j++) C[3 * v.i + j] *= f[j];
    }
    for (const m of w.meshes) { m.geometry.setAttribute('color', new THREE.BufferAttribute(m.userData.worn.tone, 3)); if (m.material && (dye || !m.material.vertexColors)) { m.material = m.material.clone(); m.material.vertexColors = true; } }
}
// THE LINE WHERE THE WING GOES INTO HIM, in the sheet's places, in order round it; out(z, s): how far a place lies outside it (less than nothing: inside)
function seam(rings, tr) {
    return rings.map((R) => {
        const p = R.map((v) => ({ v, z: v.zs[0], s: v.zs[1] })), mz = p.reduce((a, q) => a + q.z, 0) / p.length, ms = p.reduce((a, q) => a + q.s, 0) / p.length, all = [];
        // (its outermost points in 28 directions)
        const n = 28, best = new Array(n).fill(null); for (const q of p) { const a = Math.atan2(q.s - ms, (q.z - mz) * 0.35), k = Math.floor((a / (2 * Math.PI) + 0.5) * n) % n, r = hyp((q.z - mz) * 0.35, q.s - ms); if (!best[k] || r > best[k].r) best[k] = { ...q, r, a }; }
        for (const b of best) if (b) all.push(b); all.sort((a, b) => a.a - b.a);
        const near = (z, s) => { let d = Infinity, o = null; for (let i = 0; i < all.length; i++) { const a = all[i], b = all[(i + 1) % all.length], ez = b.z - a.z, es = b.s - a.s, k = clamp(((z - a.z) * ez + (s - a.s) * es) / (ez * ez + es * es || 1e-12), 0, 1), x = a.z + ez * k, y = a.s + es * k, e = hyp(z - x, s - y); if (e < d) { const c = (ez * (s - a.s) - es * (z - a.z)); d = e; o = { d: e, in: c, z: x, s: y, i, k }; } } return o; };
        const mid = near(mz, ms), sg = Math.sign(mid.in) || 1; return { all, mz, ms, near: (z, s) => { const o = near(z, s); o.d *= o.in * sg > 0 ? -1 : 1; return o; } };
    });
}
// where the shut wing covers him: over a net of places on the sheet, how low and how high it lies there
function footprint(w, tr) {
    const nz = 96, ns = 56, z0 = tr.z0, z1 = tr.z1, s1 = 0.75 * tr.L, lo = [0, 1].map(() => new Float32Array(nz * ns).fill(1e9)), hi = [0, 1].map(() => new Float32Array(nz * ns).fill(-1e9)), U = (z) => (z - z0) / (z1 - z0) * nz, V = (s) => s / s1 * ns, by = new Map(); for (const v of w.pts) by.set(v.m.id * 1e6 + v.i, v);
    for (const m of w.meshes) { const I = m.geometry.index.array; for (let f = 0; f < I.length; f += 3) { const a = by.get(m.id * 1e6 + I[f]), b = by.get(m.id * 1e6 + I[f + 1]), c = by.get(m.id * 1e6 + I[f + 2]); if (!a || !b || !c) continue; const L = lo[a.side], H = hi[a.side], far = Math.max(hyp(U(a.zs[0]) - U(b.zs[0]), V(a.zs[1]) - V(b.zs[1])), hyp(U(b.zs[0]) - U(c.zs[0]), V(b.zs[1]) - V(c.zs[1])), hyp(U(c.zs[0]) - U(a.zs[0]), V(c.zs[1]) - V(a.zs[1]))), n = Math.min(40, Math.max(2, Math.ceil(far * 1.7))); for (let i = 0; i <= n; i++) for (let j = 0; j <= n - i; j++) { const x = i / n, y = j / n, q = 1 - x - y, u = Math.floor(U(a.zs[0] * x + b.zs[0] * y + c.zs[0] * q)), v = Math.floor(V(a.zs[1] * x + b.zs[1] * y + c.zs[1] * q)), h = a.zs[2] * x + b.zs[2] * y + c.zs[2] * q; if (u < 0 || v < 0 || u >= nz || v >= ns) continue; const k = u * ns + v; if (h < L[k]) L[k] = h; if (h > H[k]) H[k] = h; } } }
    // (how many cells to the nearest bare one: 0 bare, 1 at the rim ..)
    const deep = [0, 1].map((s) => { const D = new Uint8Array(nz * ns); for (let k = 0; k < D.length; k++) D[k] = hi[s][k] > -1e8 ? 9 : 0; for (let r = 1; r < 9; r++) for (let i = 0; i < nz; i++) for (let j = 0; j < ns; j++) { const k = i * ns + j; if (D[k] !== 9) continue; if ((i && D[k - ns] === r - 1) || (i < nz - 1 && D[k + ns] === r - 1) || (j && D[k - 1] === r - 1) || (j < ns - 1 && D[k + 1] === r - 1)) D[k] = r; } return D; });
    const f = (side, z, s) => { const u = Math.floor(U(z)), v = Math.floor(V(s)); if (u < 0 || v < 0 || u >= nz || v >= ns) return null; const k = u * ns + v; return deep[side][k] ? { lo: lo[side][k], hi: hi[side][k], deep: deep[side][k] } : null; }, Z = (i) => z0 + (i + 0.5) / nz * (z1 - z0), Sx = (j) => (j + 0.5) / ns * s1;
    // the same without a step, for what is asked every picture: how much a place lies in its outline (1, running out to 0 over three cells beyond it), how low and how high it lies there, and the first once more with a border three times as wide -> out
    let fields = null; const flow_ = () => [0, 1].map((s) => {
        const each = (A, f) => { const B = new Float32Array(A.length); for (let i = 0; i < nz; i++) for (let j = 0; j < ns; j++) B[i * ns + j] = f(A, i, j); return B; }, near = (A, i, j, g, v) => { for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) v = g(v, A[clamp(i + a, 0, nz - 1) * ns + clamp(j + b, 0, ns - 1)], a, b); return v; }, most = (A) => each(A, (Q, i, j) => near(Q, i, j, (v, x) => (x > v ? x : v), -1e9)), least = (A) => each(A, (Q, i, j) => near(Q, i, j, (v, x) => (x < v ? x : v), 1e9)), blur = (A) => each(A, (Q, i, j) => near(Q, i, j, (v, x, a, b) => v + x * (2 - Math.abs(a)) * (2 - Math.abs(b)) / 16, 0));
        const bare = (A, none) => { const B = Float32Array.from(A, (v, k) => (deep[s][k] ? v : NaN)); for (let r = 0; r < 7; r++) { const Q = B.slice(); for (let i = 0; i < nz; i++) for (let j = 0; j < ns; j++) { const k = i * ns + j; if (B[k] === B[k]) continue; let v = none; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const x = i + a, y = j + b; if (x < 0 || y < 0 || x >= nz || y >= ns) continue; const w = Q[x * ns + y]; if (w === w) v = none > 0 ? Math.min(v, w) : Math.max(v, w); } if (v !== none) B[k] = v; } } return B.map((v) => (v === v ? v : 0)); };
        const in_ = most(Float32Array.from(deep[s], (d) => (d ? 1 : 0))); let far = most(most(in_)); for (let r = 0; r < 8; r++) far = blur(far); return [blur(blur(in_)), blur(blur(least(bare(lo[s], 1e9)))), blur(blur(most(bare(hi[s], -1e9)))), far];
    });
    // (read with three soft weights each way: neither the value nor its slope ever jumps)
    const wx = [0, 0, 0], wy = [0, 0, 0], soft3 = (w, d) => { w[0] = 0.5 * (0.5 - d) ** 2; w[1] = 0.75 - d * d; w[2] = 0.5 * (0.5 + d) ** 2; };
    f.soft = (side, z, s, out) => { fields ??= flow_(); const x = clamp(U(z) - 0.5, 1, nz - 2), y = clamp(V(s) - 0.5, 1, ns - 2), i = Math.round(x), j = Math.round(y); soft3(wx, x - i); soft3(wy, y - j); for (let c = 0; c < 4; c++) { const A = fields[side][c]; let v = 0; for (let a = 0; a < 3; a++) { const k = (i + a - 1) * ns + j - 1; v += wx[a] * (wy[0] * A[k] + wy[1] * A[k + 1] + wy[2] * A[k + 2]); } out[c] = v; } return out[0]; };
    // the nearest place that lies at least so many cells inside its outline
    f.inside = (side, z, s, least) => { let d = Infinity, o = null; for (let i = 0; i < nz; i++) for (let j = 0; j < ns; j++) if (deep[side][i * ns + j] >= least) { const e = (Z(i) - z) ** 2 + (Sx(j) - s) ** 2; if (e < d) { d = e; o = [Z(i), Sx(j)]; } } return o; };
    // its front and its upper edge as one line, from the lowest corner in front up over the wrist and back along the spine: [z, s, away from the wing in z, in s], evenly spaced
    { let a = -1e9, b = 1e9; for (let i = 0; i < nz; i++) for (let j = 0; j < ns; j++) if (deep[0][i * ns + j]) { a = Math.max(a, Z(i)); b = Math.min(b, Z(i)); } f.reach = [a, b]; }
    const kept = [null, null]; f.edge = (side) => {
        if (kept[side]) return kept[side]; const D = deep[side], front = [], top = [], [zf, ze] = f.reach, len = zf - ze; for (let j = ns - 1; j >= 0; j--) { let i = nz - 1; while (i >= 0 && !D[i * ns + j]) i--; if (i >= 0 && Z(i) > zf - 0.30 * len) front.push([Z(i), Sx(j)]); } for (let i = nz - 1; i >= 0; i--) { let j = 0; while (j < ns && !D[i * ns + j]) j++; if (j < ns && Z(i) > zf - 0.64 * len && Z(i) < (front.at(-1)?.[0] ?? 1e9)) top.push([Z(i), Sx(j)]); }
        let l = [...front, ...top]; for (let r = 0; r < 4; r++) l = l.map((q, i) => (i && i < l.length - 1 ? [0.25 * l[i - 1][0] + 0.5 * q[0] + 0.25 * l[i + 1][0], 0.25 * l[i - 1][1] + 0.5 * q[1] + 0.25 * l[i + 1][1]] : q));
        const S = [0]; for (let i = 1; i < l.length; i++) S.push(S[i - 1] + hyp(l[i][0] - l[i - 1][0], l[i][1] - l[i - 1][1])); const all = S.at(-1), out = [], N_ = 160; for (let k = 0, i = 0; k < N_; k++) { const x = all * k / (N_ - 1); while (i < l.length - 2 && S[i + 1] < x) i++; const g = (x - S[i]) / (S[i + 1] - S[i] || 1); out.push([mix(l[i][0], l[i + 1][0], g), mix(l[i][1], l[i + 1][1], g)]); }
        return (kept[side] = out.map((q, k) => { const a = out[Math.max(0, k - 4)], b = out[Math.min(N_ - 1, k + 4)], tz = b[0] - a[0], ts = b[1] - a[1], n = hyp(tz, ts) || 1; return [q[0], q[1], -ts / n, tz / n]; }));
    };
    return f;
}
// HIS HAIR MAKES ROOM: what is rooted under the shut wing lies flat under it, what grows before and above its edge falls over it, what stood where the root is now is gone, and round the root the hair is longer and leans over the seam
function comb(coats, tr, sh, foot, lines, rim = null) {
    let flat = 0, over = 0, gone = 0, cards = 0; const q = tr.q, lies = foot.reach;
    for (const { 0: m, loose } of coats) {
        const Ji = m.geometry.getAttribute('skinIndex'), Wi = m.geometry.getAttribute('skinWeight'), tb = m.skeleton.bones.map((b) => /^tail_/.test(b.name)), tail = (i) => { let w = 0; for (let k = 0; k < 4; k++) if (tb[Ji.getComponent(i, k)]) w += Wi.getComponent(i, k); return w > 0.25; };
        const g = m.geometry, C = g.getAttribute('_furcenter'), Q = g.getAttribute('position'), Nm = g.getAttribute('normal'), Tn = g.getAttribute('tangent'), F = g.getAttribute('_furdata');
        eachCard(m, (i, end) => {
            if (loose[i]) return; const x = C.getX(i), y = C.getY(i), z = C.getZ(i); if (z < tr.z0 || z > tr.z1 || y < tr.yc(z) - 0.22 * tr.L) return; if (tail(i)) return; const side = x < 0 ? 1 : 0, r = sh.over(x, y, z); if (r[2] < -0.12 * tr.L) return; const line = lines[side].near(r[0], r[1]), under = foot(side, r[0], r[1]), nn = unit([Nm.getX(i), Nm.getY(i), Nm.getZ(i)]);
            const move = (j, d) => { C.setXYZ(j, C.getX(j) + d[0], C.getY(j) + d[1], C.getZ(j) + d[2]); Q.setXYZ(j, Q.getX(j) + d[0], Q.getY(j) + d[1], Q.getZ(j) + d[2]); };
            // (under a mane and its wing the hide's own short tufts are seen by nobody: gone, or their ends would come out through the mane)
            if (rim && (under || r[0] > rim(r[1]) - 0.01 * q)) { let touch = !!under; for (let j = i; j < end && !touch; j += 2) { const p = sh.over(C.getX(j), C.getY(j), C.getZ(j)); touch = !!foot(side, p[0], p[1]); } if (touch) { for (let j = i; j < end; j++) { C.setXYZ(j, x - 0.004 * nn[0], y - 0.004 * nn[1], z - 0.004 * nn[2]); Q.setXYZ(j, x - 0.004 * nn[0], y - 0.004 * nn[1], z - 0.004 * nn[2]); } gone++; return; } }
            if (line.d < -0.006 * q) { const half = []; for (let j = i; j < end; j++) half.push(hyp(Q.getX(j) - C.getX(j), Q.getY(j) - C.getY(j), Q.getZ(j) - C.getZ(j))); (m.userData.spare ??= []).push({ i, e: end, half, long: hyp(C.getX(end - 1) - x, C.getY(end - 1) - y, C.getZ(end - 1) - z) }); for (let j = i; j < end; j++) { C.setXYZ(j, x - 0.004 * nn[0], y - 0.004 * nn[1], z - 0.004 * nn[2]); Q.setXYZ(j, x - 0.004 * nn[0], y - 0.004 * nn[1], z - 0.004 * nn[2]); } gone++; return; }
            if (under && under.deep > 5 && !(cards++ % 3)) { const half = []; for (let j = i; j < end; j++) half.push(hyp(Q.getX(j) - C.getX(j), Q.getY(j) - C.getY(j), Q.getZ(j) - C.getZ(j))); (m.userData.spare ??= []).push({ i, e: end, half, long: hyp(C.getX(end - 1) - x, C.getY(end - 1) - y, C.getZ(end - 1) - z) }); for (let j = i; j < end; j++) { C.setXYZ(j, x - 0.004 * nn[0], y - 0.004 * nn[1], z - 0.004 * nn[2]); Q.setXYZ(j, x - 0.004 * nn[0], y - 0.004 * nn[1], z - 0.004 * nn[2]); } gone++; return; }
            const near = sm(1 - line.d / (0.030 * q)); if (near > 0.02) for (let j = i + 2; j < end; j++) { const v = F.getY(j), c = [C.getX(j) - x, C.getY(j) - y, C.getZ(j) - z]; move(j, [0, 1, 2].map((k) => c[k] * 0.35 * near + nn[k] * 0.007 * q * near * v)); }
            let did = 0; const front = r[0] > lies[0] - 0.6 * (lies[0] - lies[1]), one = sh.over(C.getX(i + 2), C.getY(i + 2), C.getZ(i + 2)), top_ = !under && front && (foot(side, one[0], one[1])?.deep ?? 0) < 2 && !(rim && r[0] > rim(r[1]) - 0.004 * q);                // (what grows under the mane stays under the wing)
            let stop = null, last = 0; const halves = []; for (let j = i; j < end; j++) halves.push([Q.getX(j) - C.getX(j), Q.getY(j) - C.getY(j), Q.getZ(j) - C.getZ(j)]);
            // (rooted before or above the wing: over its edge and no farther than a hand's breadth, a hair that is longer becomes shorter as a whole, tip and all: cut off there it would show the pale middle of its tuft; everything else, and what would step over the edge with its first joint: under it)
            for (let j = i + 2; j < end; j++) {
                if (stop) { move(j, [stop[0] - C.getX(j), stop[1] - C.getY(j), stop[2] - C.getZ(j)]); continue; }
                const p = sh.over(C.getX(j), C.getY(j), C.getZ(j)), f = foot(side, p[0], p[1]); if (!f) continue; 
                if (top_) { if (f.deep > 4 && !((j - i) & 1)) { stop = [C.getX(j - 1), C.getY(j - 1), C.getZ(j - 1)]; last = j - 2; move(j, [stop[0] - C.getX(j), stop[1] - C.getY(j), stop[2] - C.getZ(j)]); did = 2; continue; } const top = f.hi + 0.0016 * q; if (p[2] < top) { const up = top - p[2]; if (did !== 2) for (let b = Math.max(i + 2, (j - ((j - i) & 1)) - 2); b < j - ((j - i) & 1); b++) if (!((j - i) & 1)) move(b, nn.map((k) => k * up * 0.62)); move(j, nn.map((k) => k * up)); did = 2; } }
                else { const top = f.lo - 0.0016 * q; if (p[2] > top) { move(j, nn.map((k) => k * (top - p[2]))); did = 1; } }
            }
            if (stop && last > i) {
                const P = [], S = [0]; for (let j = i; j <= last; j += 2) { P.push([C.getX(j), C.getY(j), C.getZ(j)]); const n = P.length; if (n > 1) S.push(S[n - 2] + hyp(P[n - 1][0] - P[n - 2][0], P[n - 1][1] - P[n - 2][1], P[n - 1][2] - P[n - 2][2])); } const v1 = F.getY(end - 1) || 1;
                for (let j = i; j < end; j++) { const s = clamp(F.getY(j) / v1, 0, 1) * S[S.length - 1]; let k = 0; while (k < S.length - 2 && S[k + 1] < s) k++; const u = clamp((s - S[k]) / (S[k + 1] - S[k] || 1), 0, 1), a = P[k], b = P[Math.min(P.length - 1, k + 1)], h = halves[j - i], c = [0, 1, 2].map((n) => mix(a[n], b[n], u)); C.setXYZ(j, ...c); Q.setXYZ(j, c[0] + h[0], c[1] + h[1], c[2] + h[2]); }
            }
            if (did === 1) flat++; else if (did === 2) over++;
            if (did && Tn) for (let j = i; j < end; j++) { const a = Math.max(i, j - 2 - ((j - i) & 0)), b = Math.min(end - 1, j + 2), d = unit([C.getX(b) - C.getX(a), C.getY(b) - C.getY(a), C.getZ(b) - C.getZ(a)]); Tn.setXYZW(j, ...d, Tn.getW ? Tn.getW(j) : 1); }
        });
        for (const a of [C, Q, Tn]) if (a) (a.data ?? a).needsUpdate = true;
    }
    return { flat, over, gone };
}
// where the mane ends on his hide, behind: z by the way round
function rimOf(him, tr, sh) {
    if (!him.hood.length) return null; const n = 30, S = 0.75 * tr.L, R = new Float64Array(n).fill(1e9); for (let i = 0; i < him.n; i++) { if (!him.cover[i] || him.P[3 * i + 2] > tr.z1) continue; const [z, s] = sh.find([Math.abs(him.P[3 * i]), him.P[3 * i + 1], him.P[3 * i + 2]]), k = Math.floor(Math.abs(s) / S * n); if (k < n) R[k] = Math.min(R[k], z); }
    if (R.every((v) => v > 1e8)) return null; for (let r = 0; r < n && R.some((v) => v > 1e8); r++) for (let i = 0; i < n; i++) if (R[i] > 1e8) R[i] = Math.min(R[Math.max(0, i - 1)], R[Math.min(n - 1, i + 1)]); let Q = R; for (let r = 0; r < 4; r++) Q = Q.map((v, i) => 0.25 * Q[Math.max(0, i - 1)] + 0.5 * v + 0.25 * Q[Math.min(n - 1, i + 1)]);
    return (s) => { const x = clamp(Math.abs(s) / S * n - 0.5, 0, n - 1.001), i = Math.floor(x); return mix(Q[i], Q[i + 1], x - i); };
}
// HIS MANE LIES OVER THE WING LIKE A BLANKET: core and locks, every layer in its order. What stood h over the hide stands h over the feathers now, and the farther out, the less it is changed: so the core ends as raggedly among the feathers as it does in the hide, and the locks lie over them with some air (what of a lock was sunk in the hide lies flat on the wing, or it would come up through it); and it goes up with the muscle that was put under it
function blanket(him, coats, tr, sh0, sh, foot, stood, on, air, rim) {
    const F = [0, 0, 0, 0], up = (T, h) => (T < 1e-6 ? h : h + T * Math.exp(-Math.max(0, h) / (3 * T))), z9 = tr.zs + 0.20 * tr.L; let most = 0;
    const need = (z, s, side, more) => { foot.soft(side, z, s, F); return sm((F[0] - 0.42) / 0.45) * (Math.max(0, F[2]) + stood[side][0] + stood[side][1] * Math.max(0, on.zr - z) + more); };
    const lay = (p, more = 0) => { const k = (1 - sm((p[2] - z9) / (0.13 * tr.L))) * (1 - sm((Math.atan2(Math.abs(p[0]), p[1] - tr.yc(p[2])) - 1.75) / 0.4)); if (k <= 0 || p[2] < tr.z0) return null; const g = p[0] < 0 ? -1 : 1, [z, s, h] = sh0.find([Math.abs(p[0]), p[1], p[2]]), T = need(z, Math.abs(s), g < 0 ? 1 : 0, more), low = 0.002 * tr.q, h1 = more && h < low ? mix(h, low * Math.exp((h - low) / low), sm((F[0] - 0.05) / 0.45)) : h, f = sh.q(z, s, up(T, h1)).p; if (T > most) most = T; return [p[0] + k * (g * f[0] - p[0]), p[1] + k * (f[1] - p[1]), p[2] + k * (f[2] - p[2])]; };
    // single locks behind the mane's rim stand on the hide where the wing lies now: they are planted forward on the core's last hand's breadth, so that they fall out of the mane over the feathers and none begins among them
    const { P, N, J, W, cover, n } = him, e = 0.004 * tr.q, ends = []; if (rim) for (let i = 0; i < n; i++) if (cover[i] && P[3 * i + 2] < tr.zs + 0.30 * tr.L) { const [z, s, h] = sh0.find([Math.abs(P[3 * i]), P[3 * i + 1], P[3 * i + 2]]); ends.push([z, Math.abs(s), h, i, P[3 * i] < 0 ? 1 : 0]); }
    let moved = 0; if (ends.length) for (const { 0: m, loose } of coats) {
        const g = m.geometry, C = g.getAttribute('_furcenter'), Q = g.getAttribute('position'), F_ = g.getAttribute('_furdata'), Ji = g.getAttribute('skinIndex'), Wi = g.getAttribute('skinWeight'), mine = m.skeleton.bones.map((b) => b.name);
        eachCard(m, (i, end) => {
            if (!loose[i]) return; const x = C.getX(i), k = x < 0 ? -1 : 1, side = x < 0 ? 1 : 0, [z0_, s0_] = sh0.find([Math.abs(x), C.getY(i), C.getZ(i)]), r0 = rim(s0_); if (z0_ > r0 - 0.002 * tr.q || foot.soft(side, z0_, Math.abs(s0_), F) < 0.3) return;
            const z1_ = r0 + (0.003 + 0.034 * hash(i, 71)) * tr.q; let d = Infinity, o = null; for (const c of ends) { if (c[4] !== side) continue; const u = (c[0] - z1_) ** 2 + (c[1] - Math.abs(s0_)) ** 2; if (u < d) { d = u; o = c; } } if (!o) return;
            for (let j = i; j < end; j++) { const c = [C.getX(j), C.getY(j), C.getZ(j)], [z, s, h] = sh0.find([c[0] * k, c[1], c[2]]), f = sh0.q(z + z1_ - z0_, s, h + Math.max(0, o[2]) * (1 - F_.getY(j))).p, a = [k * f[0], f[1], f[2]]; C.setXYZ(j, ...a); Q.setXYZ(j, Q.getX(j) + a[0] - c[0], Q.getY(j) + a[1] - c[1], Q.getZ(j) + a[2] - c[2]); }
            const w = []; for (let c = 0; c < 4; c++) { const b = mine.indexOf(him.bones[J[4 * o[3] + c]].name); if (W[4 * o[3] + c] > 0 && b >= 0) w.push([b, W[4 * o[3] + c]]); } const sum_ = w.reduce((a, b) => a + b[1], 0); if (sum_ > 0) for (let j = i; j < end; j++) { Ji.setXYZW(j, ...[0, 1, 2, 3].map((c) => w[c]?.[0] ?? 0)); Wi.setXYZW(j, ...[0, 1, 2, 3].map((c) => (w[c]?.[1] ?? 0) / sum_)); } moved++;
        }); for (const a of [Ji, Wi]) (a.data ?? a).needsUpdate = true;
    }
    // the core: its points, and the way its skin looks after it
    let cores = 0, locks = 0; for (let i = 0; i < n; i++) {
        if (!cover[i]) continue; const p = [P[3 * i], P[3 * i + 1], P[3 * i + 2]], a = lay(p); if (!a) continue; const nn = unit([N[3 * i], N[3 * i + 1], N[3 * i + 2]]), t1 = unit(cross(Math.abs(nn[1]) < 0.9 ? [0, 1, 0] : [0, 0, 1], nn)), t2 = cross(nn, t1), b = lay(add(p, t1, e)) ?? add(p, t1, e), c = lay(add(p, t2, e)) ?? add(p, t2, e); let q = unit(cross(sub(b, a), sub(c, a))); if (dot(q, nn) < 0) q = q.map((v) => -v);
        for (let k = 0; k < 3; k++) { P[3 * i + k] = a[k]; N[3 * i + k] = q[k]; } cores++;
    }
    for (const o of him.own) { const g = o.meshes[0].geometry, p = g.getAttribute('position'), q = g.getAttribute('normal'); for (let i = 0; i < o.n; i++) if (cover[o.at + i]) { const k = 3 * (o.at + i); p.setXYZ(i, P[k], P[k + 1], P[k + 2]); q.setXYZ(i, N[k], N[k + 1], N[k + 2]); } (p.data ?? p).needsUpdate = true; (q.data ?? q).needsUpdate = true; }
    // the locks: every step of each
    for (const { 0: m, loose } of coats) {
        const g = m.geometry, C = g.getAttribute('_furcenter'), Q = g.getAttribute('position'), Tn = g.getAttribute('tangent');
        eachCard(m, (i, end) => {
            if (!loose[i]) return; let did = false; for (let j = i; j < end; j++) { const c = [C.getX(j), C.getY(j), C.getZ(j)], a = lay(c, air); if (!a) continue; did = true; C.setXYZ(j, ...a); Q.setXYZ(j, Q.getX(j) + a[0] - c[0], Q.getY(j) + a[1] - c[1], Q.getZ(j) + a[2] - c[2]); }
            if (!did) return; locks++; if (Tn) for (let j = i; j < end; j++) { const a = Math.max(i, j - 2), b = Math.min(end - 1, j + 2), d = [C.getX(b) - C.getX(a), C.getY(b) - C.getY(a), C.getZ(b) - C.getZ(a)]; if (hyp(...d) > 1e-7) Tn.setXYZW(j, ...unit(d), Tn.getW(j)); }
        });
        for (const a of [C, Q, Tn]) if (a) (a.data ?? a).needsUpdate = true;
    }
    return { cores, locks, moved, lifted_mm: +(1e3 * most).toFixed(1) };
}
// THE EDGE IS HIDDEN IN HIS OWN HAIR: the cards that stood where the wing goes into him now (nobody would see them again) are planted anew along the shut wing's front and upper edge, rooted in the skin before it, and fall over the first feathers
function replant(him, coats, tr, sh, foot, top, skin, flow, hue, row, planted = [], rim = null) {
    let many = 0; const q = tr.q, edges = [0, 1].map((s) => (rim ? foot.edge(s).filter((e) => e[0] < rim(e[1]) - 0.02 * q) : foot.edge(s)));                // (under a mane the edge needs no hair)
    // (On a wolf's pale shoulder they lay as one dark strip.) AS LONG AS HIS OWN HAIR BESIDE THE EDGE (measured in eight stretches of it), no more of them than `tufts` layers, and only those that really come to lie on the wing: one that runs along beside it is a brush on his shoulder.
    // EACH IS ONE OF ITS NEIGHBOURS: what stands on the hide within three centimetres of it says how long it may be (along its true way at most 1.3 of theirs, mostly less, no two alike) and which place of the page it wears, never a brighter one than they do together
    const mid = (a) => (a.length ? a.sort((x, y) => x - y)[a.length >> 1] : 0), light = (c) => 0.21 * c[0] + 0.72 * c[1] + 0.07 * c[2], drawnOf = (draws) => { const D = new Uint8Array(draws[0].geometry.getAttribute('_furcenter').count); draws.forEach((d, k) => { const I = d.geometry.index.array; for (let i = 0; i < I.length; i++) D[I[i]] = k; }); return D; }, own = [[], []], pool = new Map();
    for (const draws of coats) { const { 0: m, loose } = draws, g = m.geometry, C = g.getAttribute('_furcenter'), Rd = g.getAttribute('_rootdata'), D = drawnOf(draws); if (!Rd) continue; let every = 0; eachCard(m, (i, end) => { const z = C.getZ(i), s = C.getX(i) < 0 ? 1 : 0, E = edges[s]; if (loose[i] || !E.length || z < tr.z0 || z > tr.z1) return; if (!(every++ % 5)) { const l = pool.get(`${m.uuid} ${D[i]}`) ?? []; if (!l.length) pool.set(`${m.uuid} ${D[i]}`, l); const c = hue.at(Rd.getX(i), Rd.getY(i), D[i]); l.push({ uv: [Rd.getX(i), Rd.getY(i)], c, light: light(c) }); } const r = sh.over(C.getX(i), C.getY(i), z); if (Math.abs(r[2]) > 0.05 * q || foot(s, r[0], r[1])) return; let near = false; for (let n = 0; n < E.length && !near; n += 3) near = hyp(E[n][0] - r[0], E[n][1] - r[1]) < 0.09 * q; if (!near) return; let l = 0; for (let j = i + 2; j < end; j += 2) l += hyp(C.getX(j) - C.getX(j - 2), C.getY(j) - C.getY(j - 2), C.getZ(j) - C.getZ(j - 2)); if (l < 0.004 * q) return; const u = Rd.getX(i), v = Rd.getY(i), c = hue.at(u, v, D[i]); own[s].push({ m, k: D[i], z: r[0], r: r[1], l, uv: [u, v], c, light: light(c) }); }); }
    const way = edges.reduce((sum, E) => { for (let i = 1; i < E.length; i++) { const d = hyp(E[i][0] - E[i - 1][0], E[i][1] - E[i - 1][1]); if (d < 0.05 * q) sum += d; } return sum; }, 0), all = coats.reduce((a, d) => a + (d[0].userData.spare?.length ?? 0), 0);
    const beside = (s, z, r, m, k) => { const l = []; for (const o of own[s]) { const d = hyp(o.z - z, o.r - r); if (d < 0.09 * q) l.push([d, o]); } l.sort((a, b) => a[0] - b[0]); if (l.length < 3) return null; const close = l.filter(([d]) => d < 0.03 * q), g = close.length > 2 ? close : l.slice(0, 6), mean = g.reduce((a, [, o]) => a + o.light, 0) / g.length; let best = null, e = Infinity; for (const [d, o] of l) { if (o.m !== m || o.k !== k) continue; const x = o.light / Math.max(1e-4, mean), y = Math.abs(x - 0.95) + 2 * d / q; if (x < 1.05 && y < e) { e = y; best = o; } }
        // (the hair before the edge belongs to another draw of his coat, a head's page: then the place on the tuft's own page whose colour is nearest to what they show together)
        if (!best) { const c = [0, 1, 2].map((n) => g.reduce((a, [, o]) => a + o.c[n], 0) / g.length); for (const o of pool.get(`${m.uuid} ${k}`) ?? []) { const x = o.light / Math.max(1e-4, mean), y = hyp(o.c[0] - c[0], o.c[1] - c[1], o.c[2] - c[2]) / Math.max(1e-4, mean); if (x < 1.02 && x > 0.75 && y < Math.min(e, 0.3)) { e = y; best = o; } } }
        return { long: mid(l.slice(0, 14).map(([, o]) => o.l)), mean, worn: best }; };
    for (const draws of coats) {
        const m = draws[0], drawn = drawnOf(draws);
        const g = m.geometry, C = g.getAttribute('_furcenter'), Q = g.getAttribute('position'), Nm = g.getAttribute('normal'), Tn = g.getAttribute('tangent'), F = g.getAttribute('_furdata'), Rd = g.getAttribute('_rootdata'), Ji = g.getAttribute('skinIndex'), Wi = g.getAttribute('skinWeight'), spare = m.userData.spare ?? []; if (!spare.length) continue;
        // (his bones by the coat's own list)
        const mine = m.skeleton.bones.map((b) => b.name), slot = (b) => mine.indexOf(him.bones[b].name), wide = mid(spare.map((c) => 2 * Math.max(...c.half))), n = Math.min(spare.length, Math.round(row.tufts * way / Math.max(1e-4, wide) * spare.length / all)), tries = 6 * n, full = new Uint16Array(24); let used = 0;
        for (let k = 0; k < tries && used < n; k++) (() => { const c = spare[used];
            const s = k & 1, E = edges[s], u = ((k >> 1) * 0.6180339887 + 0.13 * hash(k, 41)) % 1; if (!E.length) return;                // (spread evenly however many are tried)
             const wave = (x) => 0.5 * sin(2 * Math.PI * (3.1 * x + 0.3 * s)) + 0.5 * sin(2 * Math.PI * (7.3 * x + 0.6 + 0.2 * s));
            // (two thirds of them before the front half of the edge, where it would show as a line)
            const x = u < 0.66 ? u / 0.66 * 0.56 : 0.56 + (u - 0.66) / 0.34 * 0.44, e = E[Math.min(E.length - 1, Math.floor(x * E.length))], v1 = F.getY(c.i + 2), most = row.tufts * way / 24 / Math.max(1e-4, wide); if (full[12 * s + Math.min(11, Math.floor(12 * x))] >= most) return; let by = beside(s, e[0] + 0.012 * q * e[2], e[1] + 0.012 * q * e[3], m, drawn[c.i]); if (!by?.worn) return; let long = Math.min(by.long * (0.55 + 0.50 * hash(k, 44)) * Math.min(1.2, row.shag), 1.6 * c.long); const off = Math.max((0.10 + 0.36 * hash(k, 42) ** 1.2 * (1 + 0.45 * wave(x))) * long, 0.5 * v1 * long); let z = e[0] + e[2] * off, r = Math.max(0.002 * q, e[1] + e[3] * off);
            for (let n_ = 0; n_ < 7 && foot(s, z, r); n_++) { z += e[2] * 0.005 * q; r = Math.max(0.002 * q, r + e[3] * 0.005 * q); } const g_ = s ? -1 : 1;
            const fl = flow(z, r), over = clamp(e[2], 0, 1), to = [mix(-0.72, -0.97, over), mix(0.62, 0.10, over)], d = unit([fl[0] * 0.55 + to[0] * 0.45, fl[1] * 0.55 + to[1] * 0.45 + 0.24 * (hash(k, 43) - 0.5), 0]), lift = (0.0012 + 0.0036 * hash(k, 45)) * q;
            // (its way over the sheet; where it comes to the wing's edge it is already as high as the wing there, and from then on it lies on the feathers)
            // (its way over the sheet: the lowest one that clears the wing's feathers and nowhere rises or falls by more than 32 degrees, as a hair spans a step and does not follow it. Where the root would have to come out of the skin for that, it begins farther out; where that leaves less than a third of it on the wing, it is left away)
            const on_ = (v) => [z + d[0] * long * v, Math.max(0.001 * q, r + d[1] * long * v)], deep = -0.25 * tr.hair((z - tr.z0) / (tr.z1 - tr.z0), 0.4), H = new Float64Array(17); let in_ = 2;
            const span = () => { in_ = 2; const need = H.map((_, i) => { const f = top(s, ...on_(i / 16)); if (f !== null && in_ > 1) in_ = i / 16; return f !== null ? f + lift : mix(deep, lift, sm(i / 8)); }); for (let i = 0; i < 17; i++) { let h = -1; for (let j = 0; j < 17; j++) h = Math.max(h, need[j] - 0.62 * long * Math.abs(i - j) / 16); H[i] = h; } return H[0] - deep; };
            let lacks = span(); for (let n_ = 0; n_ < 4 && lacks > 0.0015 * q; n_++) { if (n_ === 3 || in_ > 0.66) return; const b = lacks / 0.62 + 0.001 * q; z -= d[0] * b; r = Math.max(0.001 * q, r - d[1] * b); lacks = span(); } H[0] = deep; if (in_ > 0.62) return;
            const place = (v) => { const f = sh.q(...on_(v)), x = clamp(v, 0, 1) * 16, i = Math.min(15, Math.floor(x)), h = mix(H[i], H[i + 1], x - i); return { p: [g_ * (f.p[0] + f.n[0] * h), f.p[1] + f.n[1] * h, f.p[2] + f.n[2] * h], n: [g_ * f.n[0], f.n[1], f.n[2]] }; };
            const a = sh.q(z, r), spot = skin([g_ * a.p[0], a.p[1], a.p[2]], s); if (!spot) return; const w = spot.w.map(([b, x]) => [slot(b), x]).filter(([b]) => b >= 0); if (!w.length) return; const root = add(spot.p, spot.n, -0.002 * q), stands = sh.over(...root); by = beside(s, stands[0], Math.abs(stands[1]), m, drawn[c.i]); if (!by?.worn) return;                // (its neighbours where it really stands)
            const bez = (v) => (v < 0.02 ? root : place(v).p), true_ = () => { let l = 0, p = bez(0); for (let i = 1; i <= 8; i++) { const o = bez(i / 8); l += hyp(o[0] - p[0], o[1] - p[1], o[2] - p[2]); p = o; } return l; };
            for (let n_ = 0; n_ < 3; n_++) { const l = true_(); if (l <= 1.24 * by.long) break; long *= Math.max(0.5, 1.18 * by.long / l); span(); H[0] = deep; } if (in_ > 0.66 || true_() > 1.26 * by.long) return;
            const nn = place(0.5).n, uv = by.worn.uv, j4 = [0, 0, 0, 0], w4 = [0, 0, 0, 0]; w.slice(0, 4).forEach(([b, x], i) => { j4[i] = b; w4[i] = x; });
            for (let j = c.i; j < c.e; j++) {
                const v = F.getY(j), half = c.half[j - c.i], p = bez(v), t_ = unit(sub(bez(Math.min(1, v + 0.06)), bez(Math.max(0, v - 0.06)))), side = unit(cross(nn, t_)), g2 = half * (F.getZ(j) < 0 ? -1 : 1) * ((j - c.i) & 1 ? 1 : 1);
                C.setXYZ(j, ...p); Q.setXYZ(j, p[0] + side[0] * g2, p[1] + side[1] * g2, p[2] + side[2] * g2); Nm.setXYZ(j, ...nn); if (Tn) Tn.setXYZW(j, ...t_, Tn.getW(j)); if (uv && Rd) Rd.setXY(j, uv[0], uv[1]); Ji.setXYZW(j, ...j4); Wi.setXYZW(j, ...w4);
            }
            full[12 * s + Math.min(11, Math.floor(12 * x))]++; many++; c.m = m; c.s = s; c.light = by.worn.light / Math.max(1e-4, by.mean); c.is = true_() / by.long; planted.push(c); used++;
        })();
        for (const a of [C, Q, Nm, Tn, Rd, Ji, Wi]) if (a) (a.data ?? a).needsUpdate = true; m.userData.spare = null;
    }
    return many;
}
// SMALL FEATHERS IN HIS COLOURS: they are rooted in his skin before the shut wing's front and upper edge and lie over it, and others stand round the root, smaller and rarer over a hand's breadth. Tiles: the softest the wings' page has (WINGS, or the file's record)
function fringe(w, him, tr, sh, skin, hue, rings, foot, tiles, flow, row, wing) {
    const m = w.meshes.find((x) => x.userData.worn.plume); if (!m || !tiles?.at?.length) return []; const tufts = tiles.tufts ?? tiles.at, tuft = (r) => (r < 0.8 || !tiles.at.length ? tufts[Math.floor(r / 0.8 * tufts.length) % tufts.length] : tiles.at[Math.floor((r - 0.8) / 0.2 * tiles.at.length) % tiles.at.length]), out = [], q = tr.q, tone = tiles.tone, R = (i, k) => hash(i, 100 + k), bald = row.bald;
    const leaf = (rows, wide, tile, tint) => { const p = [], f = [], [u0, v0, u1, v1] = tile; rows.forEach((r, i) => { const b = i ? 1 : 0.28; for (const e of [-1, 1]) p.push({ shut: add(r.p, r.across, e * wide * 0.5 * b), ...(r.away ? { open: add(r.away, r.across, e * wide * (r.full ? 0.5 * b : 0.2)) } : {}), n: r.n, t: r.across, uv: [mix((u0 + u1) / 2, e < 0 ? u0 : u1, b), mix(v0, v1, i / (rows.length - 1))], c: tint.map((k) => k * r.dim), w: r.w }); }); for (let i = 0; i + 1 < rows.length; i++) f.push(2 * i, 2 * i + 2, 2 * i + 1, 2 * i + 1, 2 * i + 2, 2 * i + 3); out.push({ m, p, f }); };
    for (const s of [0, 1]) {
        const g = s ? -1 : 1, spot = (z, t) => { const f = sh.q(z, Math.abs(t), 0), c = skin([g * f.p[0], f.p[1], f.p[2]], s); return { ...c, sheet: [g * f.p[0], f.p[1], f.p[2]], out: [g * f.n[0], f.n[1], f.n[2]] }; };
        // one feather from (z, t) the way (dz, dt): over the shut wing where that lies, in the hair elsewhere
        const put = (i, z, t, dz, dt, long, high, wide, on_, hide = false, its = 0.1, pale = 0) => {
            const c0 = spot(z, t), deep = tr.hair((z - tr.z0) / (tr.z1 - tr.z0), 0.4), rows = []; for (const [x, up, dim] of [[0, 0.05, mix(0.60, 0.90, bald)], [0.42, 0.55, mix(0.87, 0.96, bald)], [1, 0.88, 1.0]]) { const a = z + dz * long * x, b = Math.max(0.002 * q, t + dt * long * x), e = spot(a, b), f = foot(s, a, b), own = add(e.p, e.n, (up * high + 0.02) * deep + 0.0008 * q); let p_ = own; if (f && x) { if (on_) p_ = add(e.sheet, e.out, f.hi + 0.0016 * q); else { const h = dot(sub(own, e.sheet), e.out); if (h > f.lo - 0.0015 * q) p_ = add(own, e.out, f.lo - 0.0015 * q - h); } } rows.push({ away: hide === 'spread' ? own : hide ? add(c0.p, c0.n, (-0.004 + 0.001 * x) * q) : null, full: hide === 'spread', p: p_, n: e.n, w: x < 0.5 ? c0.w : e.w, dim }); }
            const dir = unit(sub(rows[2].p, rows[0].p)); for (const r of rows) r.across = unit(cross(r.n, dir)); const h = hue(c0.at), k = 0.80 + 0.34 * R(i, 4), own_ = clamp(its * (0.6 + 0.8 * R(i, 9)), 0, 1); leaf(rows, wide, tuft(R(i, 6)), h.map((v, c) => mix(mix(v * mix([0.94, 0.91, 0.87][c], [1.12, 1.02, 0.94][c], bald), wing[c] * 0.72, own_), tone[c], pale) / tone[c] * k));
        };
        // at the shut wing's FRONT edge alone, on his shoulder (below and behind the wing's own feathers end as a bird's do): some before it in his hair, some over it, some on the wing's first rows; small, narrow, uneven. Only on a naked skin: on fur they lie there like torn scraps (seen in the engine), there the wing's own first rows wear his colour (toneWing) and his hair falls over them
        const E = foot.edge(s).filter((e) => e[2] > 0.55 || (e[2] > 0.12 && e[3] < 0)), n = E.length && row.naked ? Math.round(150 * row.down) : 0, wave = (x) => 0.5 * sin(2 * Math.PI * (2.3 * x + 0.4 * s)) + 0.5 * sin(2 * Math.PI * (6.1 * x + 0.2));
        for (let i = 0; i < n; i++) {
            const x = (i + R(i, 1 + s)) / n, e = E[Math.min(E.length - 1, Math.floor(x * E.length))], c = R(i, 21 + s), kind = c < mix(0.34, 0.30, bald) ? 0 : c < mix(0.70, 0.66, bald) ? 1 : 2, r = R(i, 2 + s), off = [0.004 + 0.022 * r * (1 + 0.5 * wave(x)), -0.004 + 0.012 * r, -0.032 + 0.028 * r][kind] * q * mix(0.5, 1, row.downWide), z = e[0] + e[2] * off, t = Math.max(0.004 * q, e[1] + e[3] * off), fl = flow(z, t), over = clamp(e[2], 0, 1), a = [mix(-0.90, -0.96, over), mix(0.36, 0.18, over)], d = unit([fl[0] * 0.45 + a[0] * 0.55, fl[1] * 0.45 + a[1] * 0.55 + 0.34 * (R(i, 5) - 0.5), 0]);
            const long = [0.012 + 0.007 * R(i, 3), 0.017 + 0.008 * R(i, 3), 0.021 + 0.009 * R(i, 3)][kind] * q * mix(0.6, 1, row.downWide) * mix(1.1, 1, bald); put(i + 500 * s, z, t, d[0], d[1], long, [0.42, 0.80, 1][kind], long * mix(0.46, 0.54, R(i, 7)), true, true, [0.10, mix(0.40, 0.16, bald), mix(0.80, 0.50, bald)][kind]);
        }
        // where no hair falls over it, the edge of the SPREAD wing's lining runs out in down over his skin: from the root ring's own points outward and back (it lies under the shut wing)
        const many = Math.round((row.naked ? 60 : 84 * bald) * row.down); if (!many) continue; const G_ = rings[s].map((v) => sh.over(...v.set)), mz = G_.reduce((a, v) => a + v[0], 0) / G_.length, ms = G_.reduce((a, v) => a + v[1], 0) / G_.length, L = G_.map(([z, r]) => ({ z, r, a: Math.atan2(r - ms, 0.35 * (z - mz)) })).sort((a, b) => a.a - b.a);
        const E2 = L.map((a, i) => { const b = L[(i + 1) % L.length], l = hyp(b.r - a.r, a.z - b.z) || 1e-9; let nz = (b.r - a.r) / l, ns = (a.z - b.z) / l; if (nz * ((a.z + b.z) / 2 - mz) + ns * ((a.r + b.r) / 2 - ms) < 0) { nz = -nz; ns = -ns; } return { a, b, l, nz, ns }; }).filter((e) => e.ns > (row.naked ? -2 : 0.05)), whole = E2.reduce((a, e) => a + e.l, 0);
        for (let i = 0; i < many; i++) {
            let x = (i + R(i, 11 + s)) / many * whole, j = 0; while (j + 1 < E2.length && x > E2[j].l) x -= E2[j++].l; const { a, b, l, nz, ns } = E2[j], k = clamp(x / l, 0, 1), far = R(i, 13 + s), o_ = mix(-0.015, 0.007, far) * q * row.downWide, d = unit([0.5 * nz - 0.6 + 0.6 * (R(i, 5) - 0.5), 0.8 * ns, 0]), long = mix(0.021, 0.012, far) * q * (0.8 + 0.4 * R(i, 3)) * mix(0.6, 1, row.downWide);
            put(i + 1000 + 500 * s, mix(a.z, b.z, k) + nz * o_, Math.max(0.004 * q, mix(a.r, b.r, k) + ns * o_), d[0], d[1], long, mix(1.3, 0.7, far), long * 0.55, false, 'spread', 0, row.naked ? 0.1 * (1 - far) : 0);
        }
    }
    return out;
}
// which way his hair lies: over the sheet's places, [along, round] of length 1
function flowOf(coats, tr, sh) {
    const nz = 16, ns = 10, s1 = 0.6 * tr.L, G = new Float64Array(2 * nz * ns); for (const { 0: m, loose } of coats) { const C = m.geometry.getAttribute('_furcenter'); eachCard(m, (i, e) => { const z = C.getZ(i); if (loose[i] || z < tr.z0 || z > tr.z1) return; const a = sh.over(C.getX(i), C.getY(i), z), b = sh.over(C.getX(e - 1), C.getY(e - 1), C.getZ(e - 1)), u = Math.floor((z - tr.z0) / (tr.z1 - tr.z0) * nz), v = Math.floor(a[1] / s1 * ns); if (v < 0 || v >= ns || u < 0 || u >= nz || a[2] < -0.1 * tr.L) return; G[2 * (u * ns + v)] += b[0] - a[0]; G[2 * (u * ns + v) + 1] += b[1] - a[1]; }); }
    return (z, s) => { const u = clamp(Math.floor((z - tr.z0) / (tr.z1 - tr.z0) * nz), 0, nz - 1), v = clamp(Math.floor(s / s1 * ns), 0, ns - 1), a = G[2 * (u * ns + v)], b = G[2 * (u * ns + v) + 1], l = hyp(a, b); return l > 1e-4 ? [a / l, b / l] : [-0.94, 0.34]; };
}
// which of his bones carry the place p: the trunk's shares in the skin round it (a haunch or a blade may move under the wing, the wing goes with the ribs)
function carriers(him, p, side, wide, most = 3) {
    const sum = new Map(), { P, J, W, n, kind, trunk } = him, g = side ? -1 : 1, k = 1 / (2 * wide * wide); let near = Infinity;
    for (let i = 0; i < n; i++) { if (trunk[i] < 0.12 || P[3 * i] * g < -0.25 * wide) continue; const d = (P[3 * i] - p[0]) ** 2 + (P[3 * i + 1] - p[1]) ** 2 + (P[3 * i + 2] - p[2]) ** 2; if (d < near) near = d; }
    for (let i = 0; i < n; i++) { if (trunk[i] < 0.12 || P[3 * i] * g < -0.25 * wide) continue; const d = (P[3 * i] - p[0]) ** 2 + (P[3 * i + 1] - p[1]) ** 2 + (P[3 * i + 2] - p[2]) ** 2, f = Math.exp(-(d - near) * k); if (f < 0.01) continue; for (let c = 0; c < 4; c++) { const w = W[4 * i + c], b = J[4 * i + c]; if (w && kind[b] === 1) sum.set(b, (sum.get(b) ?? 0) + f * w); } }
    const l = [...sum].sort((a, b) => b[1] - a[1]).slice(0, most), s = l.reduce((a, b) => a + b[1], 0); return l.map(([b, w]) => [b, w / s]);
}

// ================================================================================================ 5 what comes up under the shut wing, and the way from spread to shut
// places of his skin under the shut wing and beside it, one a cell, those first that move by themselves (haunch, shoulder blade, the tail's root): read every picture, they say how far the wing must give way there
function proddersOf(him, tr, sh, foot, wide, most = 128) {
    const { P, J, W, n, bones, trunk, faces } = him, moves = bones.map((b) => /^(scapula|humerus|humerus_twist|triceps|elbow_pt|skin_elbow|femur|femur_twist|gluteal|ham|patella|tibia|tibia_twist|wool_thigh)_[LR]$|^tail_[0-3]$/.test(b.name)), cell = 0.031 * tr.q, out = [[], []], best = [new Map(), new Map()], own = (i) => { const w = []; for (let c = 0; c < 4; c++) if (W[4 * i + c] > 1e-3) w.push([J[4 * i + c], W[4 * i + c]]); return w; };
    const take = (p, w, t) => {
        const [x, y, z] = p; let m = 0; for (const [b, k] of w) if (moves[b]) m += k; if (m + t < 0.6 || z < tr.z0 || z > tr.z1) return; const [a, s, h] = sh.over(x, y, z); if (h < (z < tr.zh + 0.12 * tr.L ? -0.26 : -0.09) * tr.L || s > 0.72 * tr.L) return; const side = x < 0 ? 1 : 0; let far = 0;
        if (!foot(side, a, s)) { if (m < 0.25) return; const q = foot.inside(side, a, s, 1); if (!q) return; far = hyp(q[0] - a, q[1] - s); if (far > 0.20 * tr.L) return; }
        const key = `${Math.floor(a / cell)},${Math.floor(s / cell)}`, k = best[side].get(key), v = Math.max(m, z < tr.zh ? 0.6 : 0) + (far ? 0 : 0.5) + h / tr.L - 2 * far / tr.L; if (!k || v > k.v) best[side].set(key, { p, w, v });
    };
    for (let i = 0; i < n; i++) if (P[3 * i + 2] > tr.z0 && P[3 * i + 2] < tr.z1) take([P[3 * i], P[3 * i + 1], P[3 * i + 2]], own(i), trunk[i]);
    // (a horse's flank has a point of skin every hand's breadth: places inside the large faces count too)
    for (let f = 0; f < faces.length; f += 3) {
        const I = [faces[f], faces[f + 1], faces[f + 2]], Q = I.map((i) => [P[3 * i], P[3 * i + 1], P[3 * i + 2]]), long = Math.max(hyp(...sub(Q[0], Q[1])), hyp(...sub(Q[1], Q[2])), hyp(...sub(Q[2], Q[0]))); if (long < 1.4 * cell || Q.every((q) => q[2] < tr.z0) || Q.every((q) => q[2] > tr.z1)) continue; const k = Math.min(6, Math.ceil(long / cell)), O = I.map(own);
        for (let i = 0; i <= k; i++) for (let j = 0; j <= k - i; j++) { const u = [i / k, j / k, 1 - (i + j) / k]; if (Math.max(...u) > 0.999) continue; const m = new Map(); O.forEach((w, c) => { for (const [b, x] of w) m.set(b, (m.get(b) ?? 0) + x * u[c]); }); take([0, 1, 2].map((c) => u[0] * Q[0][c] + u[1] * Q[1][c] + u[2] * Q[2][c]), [...m].filter(([, x]) => x > 1e-3), u[0] * trunk[I[0]] + u[1] * trunk[I[1]] + u[2] * trunk[I[2]]); }
    }
    for (const side of [0, 1]) for (const { p, w } of [...best[side].values()].sort((a, b) => b.v - a.v).slice(0, most)) out[side].push({ p, w, by: carriers(him, p, side, wide) });
    return out;
}
// his head (ears left out) as its outermost places, seven round it in each of eight slices from the skull to the nose, the nose first: when he looks back over his shoulder they must not go into the shut wing
function faceOf(him) {
    const top = him.joint('head'); if (him.index.get('head') === undefined || !top) return []; const heads = him.bones.map((b) => /^(head|jaw|snout|nose|lip_|nostril|brow|cheek)/.test(b.name)), l = [], P = (i) => [him.P[3 * i], him.P[3 * i + 1], him.P[3 * i + 2]]; for (let i = 0; i < him.n; i++) { if (him.cover[i]) continue; let w = 0; for (let c = 0; c < 4; c++) if (heads[him.J[4 * i + c]]) w += him.W[4 * i + c]; if (w > 0.7) l.push(i); } if (l.length < 20) return [];
    const to = him.joint('nose') ?? him.joint('snout'), ahead = unit(to ? sub(to, top) : [0, 0, 1]), tip = l.reduce((a, i) => (dot(sub(P(i), top), ahead) > dot(sub(P(a), top), ahead) ? i : a), l[0]), e = sub(P(tip), top), len = hyp(...e), d = unit(e), x = unit(cross([0, 1, 0], d)), y = cross(d, x), best = new Map();
    for (const i of l) { const v = sub(P(i), top), u = clamp(dot(v, d) / len, 0, 0.999), a = dot(v, x), b = dot(v, y), k = Math.floor(8 * u) * 7 + Math.floor((Math.atan2(b, a) / (2 * Math.PI) + 0.5) * 6.999), r = hyp(a, b), o = best.get(k); if (!o || r > o.r) best.set(k, { r, i }); }
    return [tip, ...[...best.values()].map((o) => o.i).filter((i) => i !== tip)].map((i) => { const w = []; for (let c = 0; c < 4; c++) if (him.W[4 * i + c] > 1e-3) w.push([him.J[4 * i + c], him.W[4 * i + c]]); return { p: P(i), w }; });
}
// his limbs, neck and head as rods with a thickness, as he stands: for trying the wings' way
function rodsOf(him, side) {
    const g = side ? 'R' : 'L', name = (n) => him.index.get(n), J = (n) => him.joint(n), chains = [['humerus', 'radius', 'carpus', 'metacarpus', 'f_digit3_0'].map((n) => `${n}_${g}`), ['femur', 'tibia', 'tarsus', 'metatarsus', 'h_digit3_0'].map((n) => `${n}_${g}`), ['neck_0', 'neck_1', 'neck_2', 'neck_3', 'neck_4', 'neck_5', 'neck_6', 'head', 'snout', 'nose']], rods = [];
    const main = new Int16Array(him.n); for (let i = 0; i < him.n; i++) { let b = 0; for (let c = 1; c < 4; c++) if (him.W[4 * i + c] > him.W[4 * i + b]) b = c; main[i] = him.cover[i] ? -1 : him.J[4 * i + b]; }
    for (const c of chains) { const l = c.filter((n) => name(n) !== undefined); for (let k = 0; k + 1 < l.length; k++) { const a = J(l[k]), b = J(l[k + 1]), id = name(l[k]), e = sub(b, a), ee = dot(e, e) || 1e-9, d = []; for (let i = 0; i < him.n; i++) if (main[i] === id) { const p = [him.P[3 * i], him.P[3 * i + 1], him.P[3 * i + 2]], v = sub(p, a), u = clamp(dot(v, e) / ee, 0, 1); d.push(hyp(v[0] - e[0] * u, v[1] - e[1] * u, v[2] - e[2] * u)); } if (d.length < 6) continue; d.sort((x, y) => x - y); rods.push({ a, e, ee, r: d[Math.floor(0.8 * d.length)], of: l[k] }); } }
    return rods;
}

// ================================================================================================ 6 his body under the stroke
// On every stroke down his chest comes up between the blades, the back gives, all of him rises a little and the legs take it, paws where they stand, head held level; on the way up he sinks back. A pure function of time like the wings themselves:
// what they pushed in the last third of a second, each push the weaker the longer it is gone: his weight. After folding, a short shake runs through his back
function answerOf(api, words, shaken, much, tr, maned = false) {
    const B = (n) => api.bones.get(n), g = api.group, line = (k) => { const a = []; for (let i = 0; B(`${k}_${i}`); i++) a.push(B(`${k}_${i}`)); return a; }, spine = line('spine'), neck = line('neck'), root = B('root'); if (spine.length < 3 || !root) return null;
    const legs = ['L', 'R'].flatMap((s) => [[`scapula_${s}`, `humerus_${s}`, `radius_${s}`, `carpus_${s}`], [null, `femur_${s}`, `tibia_${s}`, `tarsus_${s}`]]).map((n) => ({ blade: n[0] && B(n[0]), up: B(n[1]), low: B(n[2]), paw: B(n[3]), left: n[1].endsWith('L') })).filter((l) => l.up && l.low && l.paw);
    const STEP = 0.04, K = Array.from({ length: 8 }, (_, k) => (k + 0.5) * STEP), kern = K.map((x) => x * Math.exp(-13 * x)), sum = kern.reduce((x, y) => x + y, 0), V = () => new THREE.Vector3(), Q = () => new THREE.Quaternion(), X_ = V(), Z_ = V(), Y_ = V(), q0 = Q(), q1 = Q(), q2 = Q(), A = V(), C = V(), E = V(), n = V(), M_ = new THREE.Matrix4();
    const mine = [...spine, ...neck, ...legs.flatMap((l) => [l.blade, l.up, l.low, l.paw].filter(Boolean))], kept = mine.map(() => Q()), blades = legs.filter((l) => l.blade), sat = blades.map(() => V()), stood = V(); let done = false;
    const at_ = (b, v) => v.setFromMatrixPosition(b.matrixWorld), wq = (b, q) => q.setFromRotationMatrix(M_.extractRotation(b.matrixWorld)), turn = (b, p, axis, a) => { q1.setFromAxisAngle(axis, a); b.quaternion.premultiply(q2.copy(p).invert().multiply(q1).multiply(p)); }, mean = (w, k) => { const [l, r] = Array.isArray(w) ? w : [w, w]; return ((l[k] ?? 0) + (r[k] ?? 0)) / 2; };
    const paws = legs.map(() => ({ p: V(), q: Q() })), act = (t) => {
        done = false; let w1 = words(t); const f1 = 1 - sm(mean(w1, 'fold')), s = shaken(t); act.lift = 0; act.open = f1; if (f1 < 0.01 && Math.abs(s) < 1e-4) return;
        const [l, r] = Array.isArray(w1) ? w1 : [w1, w1]; let lift = 0, u1 = mean(w1, 'up'), g1 = f1; if (f1 >= 0.01) for (let k = 0; k < K.length; k++) { const w0 = words(t - (k + 1) * STEP), u0 = mean(w0, 'up'), g0 = 1 - sm(mean(w0, 'fold')); lift += kern[k] / sum * 0.5 * (g0 + g1) * clamp((u0 - u1) / STEP / 260, -0.45, 1); u1 = u0; g1 = g0; }
        act.lift = lift; if (Math.abs(lift) < 1e-4 && Math.abs(s) < 1e-4 && Math.abs((l.up ?? 0) * f1) < 1) return;
        done = true; root.updateWorldMatrix(true, true); mine.forEach((b, i) => kept[i].copy(b.quaternion)); blades.forEach((L, i) => sat[i].copy(L.blade.position)); stood.copy(root.position);
        X_.set(1, 0, 0).transformDirection(spine[0].parent.matrixWorld); Z_.set(0, 0, 1).transformDirection(g.matrixWorld); at_(spine[spine.length - 1], A).sub(at_(spine[0], C)); if (A.lengthSq() > 1e-9) Z_.copy(A.normalize()); Y_.set(0, 1, 0).transformDirection(g.matrixWorld); X_.crossVectors(Y_, Z_).normalize();
        legs.forEach((L, i) => { at_(L.paw, paws[i].p); wq(L.paw, paws[i].q); });
        // chest up, the back bent over all its joints, neck and head against it; and all of him up by a little
        const a = 8.5 * RAD * lift * much, m = spine.length - 1, ro = 2.6 * RAD * s * Math.min(1.3, much), size = tr.q * g.matrixWorld.getMaxScaleOnAxis(); for (let i = 1; i <= m; i++) { wq(spine[i].parent, q0); turn(spine[i], q0, X_, -a / m); if (ro) turn(spine[i], q0, Z_, ro * (i / m) * 2 / (m + 1)); } for (const b of neck) { wq(b.parent, q0); turn(b, q0, X_, 0.92 * a / neck.length); if (ro) turn(b, q0, Z_, -0.8 * ro / neck.length); }
        for (const L of blades) { const u = L.left ? l : r, f = 1 - sm(u.fold ?? 0); wq(L.blade.parent, q0); q0.premultiply(q1.setFromAxisAngle(X_, -a)); turn(L.blade, q0, Z_, (L.left ? 1 : -1) * f * clamp((u.up ?? 0) * 0.13, -7, 10) * RAD * Math.min(1, much)); }
        const pm = M_.copy(root.parent.matrixWorld).invert(), here = at_(root, A).addScaledVector(Y_, 0.018 * size * lift * much); root.position.copy(here.applyMatrix4(pm)); root.updateMatrixWorld(true);
        // the paws stay: the elbow (the knee) opens or shuts by what is missing, then the whole limb is aimed at the paw's old place
        legs.forEach((L, i) => {
            const T_ = paws[i].p; at_(L.up, A); at_(L.low, E); at_(L.paw, C); const l1 = A.distanceTo(E), l2 = C.distanceTo(E), short = T_.distanceTo(A) - 0.9985 * (l1 + l2);
            if (short > 0 && L.blade) { const w = T_.clone().sub(A).normalize().multiplyScalar(short); M_.copy(L.blade.parent.matrixWorld).invert(); L.blade.position.copy(at_(L.blade, n).add(w).applyMatrix4(M_)); L.blade.updateMatrixWorld(true); at_(L.up, A); at_(L.low, E); at_(L.paw, C); }
            const d = clamp(T_.distanceTo(A), Math.abs(l1 - l2) + 1e-4 * size, (l1 + l2) * 0.9995), c = (x) => Math.acos(clamp((l1 * l1 + l2 * l2 - x * x) / (2 * l1 * l2), -1, 1)); n.crossVectors(A.clone().sub(E), C.clone().sub(E)); if (n.lengthSq() < 1e-14) return; n.normalize(); turn(L.low, wq(L.low.parent, q0), n, c(d) - c(A.distanceTo(C))); L.low.updateMatrixWorld(true);
            q1.setFromUnitVectors(at_(L.paw, C).sub(A).normalize(), T_.clone().sub(A).normalize()); wq(L.up.parent, q0); L.up.quaternion.premultiply(q2.copy(q0).invert().multiply(q1).multiply(q0)); L.up.updateMatrixWorld(true); L.paw.quaternion.copy(wq(L.paw.parent, q0).invert().multiply(paws[i].q)); L.paw.updateMatrixWorld(true);
        });
    };
    // A MANE ON JOINTS OF ITS OWN TAKES THE AIR OF EVERY STROKE (hair_shoulder_L .. hair_crown: they swing after his body by themselves, but know nothing of wings): pushed on the way down, what hangs nearest to the wing first, out and back again like a heavy curtain, ringing out within a second.
    // (a mane with a body of its own only: a wolf's coat hangs on hair_ joints too, but lies on his hide, where turning a row lifts it.) A pure function of time as well: the pushes of the last two thirds of a second, each a swing that dies away. The sides swing outward, away from feathers and hide, and hardly inward
    const hair = [...api.bones.values()].filter((b) => maned && /^hair_/.test(b.name)).map((b) => { const n = b.name.replace(/^hair_|_[LR]$/g, ''), [deg, late] = { shoulder: [10, 0], flap: [9, 0.35], ridge: [10, 0.3], side: [8, 0.55], breast: [7, 0.7], nape: [8, 0.75], throat: [7, 0.95], cheek: [4, 1.1], crown: [6, 1.2] }[n] ?? [6, 0.8]; return { b, deg, late, side: b.name.endsWith('_L') ? 1 : b.name.endsWith('_R') ? -1 : 0, was: Q(), moved: false }; }), SW = 2 * Math.PI * 1.6;
    act.blown = (t) => {
        if (!hair.length) return; let S = 0, C_ = 0; const w1 = words(t); let u1 = mean(w1, 'up'), g1 = 1 - sm(mean(w1, 'fold')); for (let k = 0; k < 15; k++) { const w0 = words(t - (k + 1) * 0.045), u0 = mean(w0, 'up'), g0 = 1 - sm(mean(w0, 'fold')), push = 0.5 * (g0 + g1) * clamp((u0 - u1) / 0.045 / 260, -0.35, 1), x = (k + 0.5) * 0.045, e = push * Math.exp(-x / 0.26) * 0.045 * SW * (1 - sm((x - 0.5) / 0.175)); S += e * sin(SW * x); C_ += e * cos(SW * x); u1 = u0; g1 = g0; }
        act.gust = S; if (Math.abs(S) + Math.abs(C_) < 1e-4) return; X_.set(1, 0, 0).transformDirection(g.matrixWorld); Z_.set(0, 0, 1).transformDirection(g.matrixWorld);
        for (const h of hair) { let r = S * cos(h.late) - C_ * sin(h.late); if (r < 0) r *= h.side ? 0.25 : 0.5; h.was.copy(h.b.quaternion); h.moved = true; h.b.parent.updateWorldMatrix(true, false); wq(h.b.parent, q0); turn(h.b, q0, h.side ? Z_ : X_, (h.side || 1) * h.deg * RAD * r * Math.min(1, 1.5 * much)); }
    };
    act.lift = 0; act.open = 0; act.gust = 0; act.undo = () => { for (const h of hair) if (h.moved) { h.b.quaternion.copy(h.was); h.moved = false; } if (!done) return; mine.forEach((b, i) => b.quaternion.copy(kept[i])); blades.forEach((L, i) => L.blade.position.copy(sat[i])); root.position.copy(stood); done = false; };
    return act;
}

// ================================================================================================ the words of a wing over time
const blend = (a, b, k) => { const o = {}; for (const n in a) o[n] = mix(a[n], b[n] ?? 0, k); for (const n in b) if (!(n in a)) o[n] = b[n] * k; return o; };
const QUIET = { up: 0, fore: 0, nose: 0, hand: 0, tips: 0, open: 1 };
const table = (T, x) => { const u = clamp(x, 0, 1) * (T.length - 1), i = Math.min(T.length - 2, Math.floor(u)), f = sm(u - i); return T[i] + (T[i + 1] - T[i]) * f; };

// FOR EVERY OTHER KIND OF WING (skin over fingers, a moth's four, a machine's), or anything else that is worn on a back: the wearer's back and flank as one place to lay things on, found once when they are put on. All in metres of HIS file,
// as he stands there: x his left, y up, z ahead; side 0 left, 1 right (mirrored for you).
//   const b = wearerOf(api, { species: 'cat' })
//   b.trunk            { L: shoulder blade to hip, q: his size against a coyote's, zs: the shoulder's z, zh: the hip's, hair(u, v) .. }
//   b.sheet            q(z, s, h) -> { p, n: outward, ts: down round him, tz: ahead }: the place h over his coat, z along him, s the way down from the spine; find(p) -> [z, s, h]: where a place lies on it (h < 0: in his hair or in him)
//   b.root(side)       where a wing's shoulder belongs: high on the ribs behind the blade: { p, n, ts, tz, z, s }      b.skin(p, side) -> the nearest place of his skin { p, n, w: whose joints carry it }
//   b.carrier(p, side) which of his trunk's bones carry a thing that lies at p (never a leg's: a shut wing rides on the ribs)
//   every picture, after his own update: b.read(); then b.now(carrier) -> Matrix4: where that place has gone (in api.group's space): joint's matrix = b.now(c) x the joint's matrix at rest on him
export function wearerOf(api, o = {}) {
    const g = api.group, row = { ...WEARERS.any, ...(WEARERS[o.species ?? api.manifest?.species] || {}), ...(o.row || {}) }; api.update(0); g.updateMatrixWorld(true);
    const him = readWearer(api, o.not ?? []), coats = coatsOf(api), tr = trunkOf(him, coats, row); asHeStands(him, api, tr); tr.bare = tr.gather(); const sh = stretch(tr, o.coat ?? row.coat), skin = skinAt(him, (x, y, z) => z > tr.z0 && z < tr.z1 && y > tr.yc(z) - 0.3 * tr.L, 0.01 * tr.q), inG = new THREE.Matrix4(), m4 = new THREE.Matrix4(), a = N12(), chain = [], T = new Map();
    const use = (b) => { if (T.has(b)) return; T.set(b, N12()); const up = []; for (let x = him.bones[b].bone; x && x !== g; x = x.parent) up.unshift(x); for (const x of up) if (!chain.includes(x)) chain.push(x); };
    return {
        row, trunk: tr, sheet: sh, skin, him, coats,
        root(side = 0, back = row.back, tilt = row.tilt) { const z = tr.zs - back * tr.L, k = side ? -1 : 1, m = (v) => [k * v[0], v[1], v[2]]; let s = 0; for (let i = 0; i < 400; i++) { s = i * 0.001 * tr.q; if (sh.q(z, s).n[1] < cos(tilt * RAD)) break; } const Q = sh.q(z, s); return { z, s, p: m(Q.p), n: m(Q.n), ts: m(Q.ts), tz: m(Q.tz) }; },
        carrier(p, side = p[0] < 0 ? 1 : 0, wide = 0.045 * tr.q) { const c = carriers(him, p, side, wide); for (const [b] of c) use(b); return c; },
        read() { g.updateWorldMatrix(true, false); for (const b of chain) { if (b.matrixAutoUpdate) b.updateMatrix(); b.matrixWorld.multiplyMatrices(b.parent.matrixWorld, b.matrix); } inG.copy(g.matrixWorld).invert(); for (const [b, M] of T) mul(M, from4(m4.multiplyMatrices(inG, him.bones[b].bone.matrixWorld).elements, a), him.bones[b].inv); },
        now(c, out = new THREE.Matrix4()) { a.fill(0); for (const [b, k] of c) { const M = T.get(b); for (let e = 0; e < 12; e++) a[e] += k * M[e]; } square(a, 1); return out.set(a[0], a[3], a[6], a[9], a[1], a[4], a[7], a[10], a[2], a[5], a[8], a[11], 0, 0, 0, 1); },
    };
}

export async function mountWings(api, o = {}, tools = {}) {
    o = o === true ? {} : { ...o }; const own = o.path || o.bytes ? o : WINGS[o.which ?? 'hawk'], path = own?.path; if (!path && !o.bytes) throw new Error(`[Bestiary] wings: no wings called '${o.which}' (have: ${Object.keys(WINGS).join(', ')})`);
    const gltf = await tools.parse(o.bytes || tools.bytes(path), path), rec = gltf.userData?.bestiary || gltf.parser?.json?.extras?.bestiary, g = api.group, t0 = performance.now();
    const row = { ...WEARERS.any, ...(WEARERS[tools.species ?? api.manifest?.species] || {}), ...(o.row || {}) }; for (const k of Object.keys(row)) if (o[k] !== undefined && k !== 'size') row[k] = o[k];
    api.update(0); g.updateMatrixWorld(true);
    // ---- read him, stretch the sheet, give him the muscle, stretch it again over that, lay the wing on it
    const him = readWearer(api), coats = coatsOf(api), tr = trunkOf(him, coats, row), w = Object.assign(readWings(gltf, rec), { from: o.bytes ? null : path }), size = (o.size ?? 1) * row.size * tr.L; asHeStands(him, api, tr); tr.bare = tr.gather(); const sh0 = stretch(tr, row.coat), on0 = layOn(w, tr, sh0, row, size), flow = flowOf(coats, tr, sh0);
    laid(w, on0); const swell = moundOf(tr, on0, row), ridge = ridgeOf(tr, footprint(w, tr), row), mound = (z, s) => swell(z, s) + ridge(z, s); raise(him, coats, tr, sh0, mound);
    asHeStands(him, api, tr); tr.bare = tr.gather(); const sh = stretch(tr, row.coat), on = layOn(w, tr, sh, row, size, on0.s);
    const skin = skinAt(him, (x, y, z) => Math.abs(z - on.zr) < 0.75 * tr.L && y > tr.yc(z) - 0.25 * tr.L, 0.01 * tr.q), rim = rimOf(him, tr, sh), made = shapeFor(w, on, size, him, skin, tr, sh, 0.005 * tr.q, row.shell, rim);
    for (const v of w.pts) if (v.seat || v.next) v.zs = sh.find(v.want);
    const lines = seam(made.rings, tr), foot = footprint(w, tr);
    // ---- who carries what
    const wide = 0.045 * tr.q, used = new Set(), keep = (c) => { for (const [b] of c) used.add(b); return c; }, hang = [0, 1].map((s) => made.D[s].map((m) => keep(carriers(him, [m[9], m[10], m[11]], s, wide)))), short = [0, 1].map((s) => [made.D[s], ...on.short.map((l) => (s ? l.map((m) => mirror(m)) : l))]), hang2 = short.map((L, s) => L.map((l, k) => (k ? l.map((m) => keep(carriers(him, [m[9], m[10], m[11]], s, wide))) : hang[s]))), seat = [0, 1].map((s) => keep(carriers(him, [(s ? -1 : 1) * on.root[0], on.root[1], on.root[2]], s, 1.6 * wide)));
    // (each place is measured against the feather that lies over it, and that hangs where its own joints hang: a long feather is stiff over a back that bends)
    const prod = proddersOf(him, tr, sh, foot, wide); { const over_ = [0, 1].map((s) => { const l = w.pts.filter((v) => v.side === s && v.base === 0), A = [0, 1, 2, 3, 4].map(() => new Float64Array(3 * l.length)); l.forEach((v, i) => { for (let k = 0; k < 5; k++) { const z = k ? on.map(...on.drawn(v.flat, k / 4)).zs : v.zs; A[k][3 * i] = z[0]; A[k][3 * i + 1] = z[1]; A[k][3 * i + 2] = z[2]; } }); return { l, A }; }), r2 = (0.030 * tr.L) ** 2, tied = (s, z, r, k) => { const { l, A } = over_[s], Q = A[k]; let d = Infinity, i0 = -1, low = Infinity, u = -1; for (let i = 0, j = 0; i < l.length; i++, j += 3) { const a = Q[j] - z, b = Q[j + 1] - r, x = a * a + b * b; if (x < d) { d = x; i0 = i; } if (x < r2 && Q[j + 2] < low) { low = Q[j + 2]; u = i; } } const o = l[u >= 0 ? u : i0]; if (!o || (u < 0 && d > ((0.10 + 0.04 * k) * tr.L) ** 2)) return null; const m = new Map(); o.w.forEach((x, c) => { for (const [b, y] of hang2[s][k][o.j[c][1]]) m.set(b, (m.get(b) ?? 0) + x * y); }); return [...m]; };
        prod.forEach((l, s) => { for (const p of l) { const [z, r] = sh.over(...p.p), own_ = p.by; p.by = [0, 1, 2, 3, 4].map((k) => tied(s, z, r, k) ?? own_); keep(p.w); p.by.forEach(keep); } }); }
    const face = faceOf(him), nape = api.bones.get('neck_1') ?? api.bones.get('neck_0') ?? null; for (const p of face) keep(p.w); const list = [...used], slot = new Map(list.map((b, i) => [b, i])), T = list.map(() => N12()), tmp = N12(), tmp4 = new THREE.Matrix4(), inG = new THREE.Matrix4(), seen = new Set();
    for (const h of [...hang.flat(), ...hang2.flat(2), ...seat, ...prod.flat().flatMap((p) => [p.w, ...p.by]), ...face.map((p) => p.w)]) { if (seen.has(h)) continue; seen.add(h); for (const e of h) e[0] = slot.get(e[0]); }
    // (the bones they stand on, parents first: only these need to be known before the wings are set)
    const chain = []; for (const b of list) { const up = []; for (let x = him.bones[b].bone; x && x !== g; x = x.parent) up.unshift(x); for (const x of up) if (!chain.includes(x)) chain.push(x); }
    const readBones = () => { g.updateWorldMatrix(true, false); for (const b of chain) { if (b.matrixAutoUpdate) b.updateMatrix(); b.matrixWorld.multiplyMatrices(b.parent.matrixWorld, b.matrix); } inG.copy(g.matrixWorld).invert(); for (let i = 0; i < list.length; i++) { const b = him.bones[list[i]]; from4(tmp4.multiplyMatrices(inG, b.bone.matrixWorld).elements, tmp); mul(T[i], tmp, b.inv); } };
    const sum = (o_, c) => { o_.fill(0); for (const [b, k] of c) { const t = T[b]; for (let e = 0; e < 12; e++) o_[e] += k * t[e]; } return o_; };
    const Mi = N12(), M2 = N12(), F3 = [0, 0, 0, 0];
    // how far what moves under the shut wing has come up into it: [metres near the shoulder, slope behind it]
    const mostly = (a) => { let s = 0; for (const v of a) if (v > 0) s += v ** 8; return s ** 0.125; };
    function pushed(s, w0 = 0) { const k_ = Math.min(3, Math.floor(4 * w0)), t_ = 4 * w0 - k_;
        const near = [], back = [];
        for (const p of prod[s]) {
            sum(tmp, p.w); const x = tmp[0] * p.p[0] + tmp[3] * p.p[1] + tmp[6] * p.p[2] + tmp[9], y = tmp[1] * p.p[0] + tmp[4] * p.p[1] + tmp[7] * p.p[2] + tmp[10], z = tmp[2] * p.p[0] + tmp[5] * p.p[1] + tmp[8] * p.p[2] + tmp[11]; sum(tmp, p.by[k_]); if (t_ > 0) { sum(M2, p.by[k_ + 1]); for (let c = 0; c < 12; c++) tmp[c] += t_ * (M2[c] - tmp[c]); } invert(tmp, Mi);
            const a = Mi[0] * x + Mi[3] * y + Mi[6] * z + Mi[9], b = Mi[1] * x + Mi[4] * y + Mi[7] * z + Mi[10], c = Mi[2] * x + Mi[5] * y + Mi[8] * z + Mi[11]; if (c < tr.z0 || c > tr.z1) continue; const [zz, r, h] = sh.over(a, b, c), in_ = sm(1.25 * foot.soft(s, zz, r, F3)); if (in_ < 0.001) continue;        // (what bulges just outside its edge lifts the rim a little already)
            const need = in_ * (h + 0.67 * tr.hair((zz - tr.z0) / (tr.z1 - tr.z0), 0.4) + 0.0022 * tr.q - Math.max(0, F3[1])); if (need <= 0) continue; const d = on.zr - zz, whole = 1 - sm((d - 0.09 * tr.L) / (0.12 * tr.L)); if (whole > 0) near.push(need * whole); back.push([need, Math.max(d, 0.09 * tr.L)]);        // (at the shoulder the whole wing comes up, farther behind it only slopes; no line between the two)
        }
        const a = mostly(near); return [a, mostly(back.map(([v, d]) => (v - a) / d))];
    }

    // (as he stands, his shoulder blades already lift it a little against his file: his hair and the small feathers are laid by that)
    readBones(); const stood = [0, 1].map((s) => { const [a, b] = pushed(s); return [Math.min(a, 0.014 * tr.q), Math.min(b, 0.08)]; }), nowFoot = Object.assign((s, z, r) => { const f = foot(s, z, r); if (!f) return null; const h = stood[s][0] + stood[s][1] * Math.max(0, on.zr - z); return { lo: f.lo + h, hi: f.hi + h, deep: f.deep }; }, { inside: foot.inside, edge: foot.edge, reach: foot.reach });
    const over = him.hood.length || coats.some((q) => q.loose.some((v) => v)) ? blanket(him, coats, tr, sh0, sh, foot, stood, on, row.air * tr.q, rim) : null;
    const hair = o.hair === false ? null : comb(coats, tr, sh, nowFoot, lines, rim), hue = await hues(api, him), planted = [], fine = made.lain.face, topNow = (s, z, r) => { const f = fine.sides[s].get(Math.round(z / fine.e) * fine.N + Math.round(r / fine.e)); return f ? f.h + fine.gap + stood[s][0] + stood[s][1] * Math.max(0, on.zr - z) : nowFoot(s, z, r)?.hi ?? null; }, again = o.hair === false ? 0 : replant(him, coats, tr, sh, nowFoot, topNow, skin, flow, hue, row, planted, rim), tiles = rec.wings.down ?? own?.down;
    // (his colour at a place of the edge, read once each)
    const kept = new Map(), of = { on: (e, s) => { const k = `${s},${e[0].toFixed(4)},${e[1].toFixed(4)}`; if (!kept.has(k) && rim && e[0] > rim(e[1]) - 0.06 * tr.q) kept.set(k, his());                // (under a mane his hide may be painted dark, and nobody sees it: there the colour of his flank)
        if (!kept.has(k)) { const f = sh.q(e[0] + 0.012 * tr.q * e[2], Math.max(0.002, e[1] + 0.012 * tr.q * e[3])), p = skin([(s ? -1 : 1) * f.p[0], f.p[1], f.p[2]], s); kept.set(k, p ? hue(p.at) : [0.2, 0.15, 0.1]); } return kept.get(k); } };
    const plain = wingHue(w, foot), colour = o.colour ?? o.tint ?? row.colour, plainly = (c) => (Array.isArray(c) ? c : (() => { const q = new THREE.Color(c); return [q.r, q.g, q.b]; })());
    // (the mane's own colour near its end behind, for a pair that is to wear it)
    const maned = () => { const s = [0, 0, 0]; let n = 0; for (let i = 0; i < him.n; i++) if (him.cover[i] && him.P[3 * i + 2] < tr.zs + 0.25 * tr.L) { const c = hue(i); for (let k = 0; k < 3; k++) s[k] += c[k]; n++; } return n ? s.map((v) => v / n) : [0.045, 0.026, 0.014]; }, his = () => { const s = [0, 0, 0]; let n = 0; for (const side of [0, 1]) for (const z of [0.1, 0.25, 0.4]) { const f = sh.q(tr.zs - z * tr.L, 0.30 * tr.L), p = skin([(side ? -1 : 1) * f.p[0], f.p[1], f.p[2]], side); if (p) { const c = hue(p.at); for (let k = 0; k < 3; k++) s[k] += c[k]; n++; } } return n ? s.map((v) => v / n) : [0.25, 0.17, 0.09]; };
    const named = (c, d) => (c === 'own' || c === 'coat' || c == null ? his() : c === 'mane' ? maned() : plainly(c ?? d)), wish = colour == null || colour === 'bird' ? null : colour === 'coat' || colour === 'own' || colour === true ? 'coat' : typeof colour === 'object' && !Array.isArray(colour) ? { root: named(colour.root), feather: named(colour.feather, 0xEBDDBD), tip: named(colour.tip ?? colour.feather, 0xEBDDBD) } : plainly(colour); row.bald = tr.bald;
    toneWing(w, foot, skin, hue, wish, plain, mix(0.034, 0.062, row.bald) * size, of, made.rings, row.bald);
    const more = roofs(w, sh, tr, size, made.lain, !!wish?.root, row.shell || !coats.length ? null : { edge: foot.edge, rim }); more.roof = more.length; if (o.down !== false) more.push(...fringe(w, him, tr, sh, skin, hue, made.rings, nowFoot, wish?.root && tiles ? { ...tiles, tone: [1, 1, 1] } : tiles, flow, coats.length ? row : { ...row, naked: true, down: 0.8 * row.down, downWide: 0.3 * row.downWide }, wish?.root ? wish.root.map((v) => v * 0.9) : wish ? w.meshes.length && plain.map((v, k) => v * (wish === 'coat' ? 1 : clamp(wish[k] / v, 0.12, 5))) : plain));
    const ji0 = w.meshes[0].skeleton.bones.findIndex((b) => b.name === 'base_L'), Am = mul(N12(), [size, 0, 0, 0, size, 0, 0, 0, size, 0, on.T[1], on.T[2]], mul(N12(), w.base, w.meshes[0].userData.worn.inv[ji0]));
    writeMeshes(w, him, made, Am, more);
    const holder = new THREE.Group(); holder.name = 'wings'; g.add(holder);
    for (const side of w.sides) { for (const j of side.J) { j.b.removeFromParent(); holder.add(j.b); j.b.matrixAutoUpdate = false; } side.base.removeFromParent(); holder.add(side.base); side.base.matrixAutoUpdate = false; }
    for (const m of w.meshes) { holder.add(m); m.position.set(0, 0, 0); m.quaternion.identity(); m.scale.set(1, 1, 1); m.updateMatrix(); m.frustumCulled = false; tools.dress?.(m); if (wish?.root) dyed(m, api.uniforms?.plumage); trueMotion(m.skeleton, m); }
    // (lighter levels as the file has them; the small feathers go with the nearest two)
    const levels = { parser: { getDependency: async (kind, i) => { const a = await gltf.parser.getDependency(kind, i), m = w.meshes.find((x) => x.geometry.userData.bestiary_levels?.[0]?.indices === i), n = m?.userData.worn.added ?? 0; if (!n) return a; const all = m.geometry.index.array, out = new Uint32Array(a.count + n); out.set(a.array, 0); out.set(all.slice(all.length - n), a.count); return { array: out, count: out.length }; } } }, lod = o.levels === false ? null : await bodyLevels(levels, { traverse: (f) => w.meshes.forEach(f) }, o.lod || {});

    // ================ one side set: free as the law has it, shut as it lies on him, and what is between
    const setBone = (b, m) => { const e = b.matrix.elements; e[0] = m[0]; e[1] = m[1]; e[2] = m[2]; e[4] = m[3]; e[5] = m[4]; e[6] = m[5]; e[8] = m[6]; e[9] = m[7]; e[10] = m[8]; e[12] = m[9]; e[13] = m[10]; e[14] = m[11]; b.matrixWorldNeedsUpdate = true; };
    const F = w.law.names.map(() => new Float64Array(12)), A = N12(), Bm = N12(), C = N12(), X = N12(), Dl = N12(), E2 = N12(), shutness = (f) => sm((f - 0.45) / 0.52), openness = (f) => 1 - sm((f - 0.45) / 0.52);
    // (for every joint of the shut wing, drawn in by 0 .. 4 quarters: how far behind the shoulder it lies, which way is out there, and the line it turns about when the wing is lifted)
    // (a long feather hangs on a joint at the wrist, before the shoulder, and lies far behind it: it tilts with the place where its own points are)
    const behind = w.joints.map((j, i) => { let a = 0, b = 0; for (const v of w.pts) if (v.side === 0) v.j.forEach(([, x], c) => { if (x === i) { a += v.w[c] * v.zs[0]; b += v.w[c]; } }); return b ? sm((on.zr - a / b) / (0.12 * tr.L)) : 0; });
    const lie = [0, 1].map((s) => [0, 1, 2, 3, 4].map((k) => w.joints.map((j, i) => { const f = on.map(...on.drawn(j.flat, k / 4)), g_ = s ? -1 : 1, x = on.zr - f.zs[0]; return { x: mix(Math.max(0, x), x, behind[i]), u: Math.max(behind[i], sm(x / (0.12 * tr.L))), n: [g_ * f.n[0], f.n[1], f.n[2]], a: [f.ts[0], g_ * f.ts[1], g_ * f.ts[2]] }; })));
    // (drawn in, a feather lies over another part of his back than the one it was shaped on: its joint tips until it lies there too)
    { const of = w.joints.map(() => []); for (const v of w.pts) if (v.side === 0) v.w.forEach((x, c) => { if (x > 0.5) of[v.j[c][1]]?.push([v, at(v.m.userData.worn.inv[v.j[c][0]], ...v.rest)]); });
        for (let k = 1; k < 5; k++) w.joints.forEach((j, i) => {
            if (of[i].length < 3) return; const D = short[0][k][i], { n, a } = lie[0][k][i], e = on.map(...on.drawn(j.flat, k / 4)).tz; let u = 0, v_ = 0; for (const [v, p] of of[i]) { const g_ = at(D, ...p), f = on.map(...on.drawn(v.flat, k / 4)).p, x = -dot(sub(g_, [D[9], D[10], D[11]]), e); if (x <= 0) continue; u += x * dot(sub(f, g_), n); v_ += x * x; } if (v_ < 1e-12) return;
            const b = clamp(Math.atan(u / v_), 0, 0.6), c1 = cos(b), s1 = sin(b), [ax, ay, az] = a; for (let c = 0; c < 9; c += 3) { const vx = D[c], vy = D[c + 1], vz = D[c + 2], dt = (ax * vx + ay * vy + az * vz) * (1 - c1); D[c] = vx * c1 + (ay * vz - az * vy) * s1 + ax * dt; D[c + 1] = vy * c1 + (az * vx - ax * vz) * s1 + ay * dt; D[c + 2] = vz * c1 + (ax * vy - ay * vx) * s1 + az * dt; }
            short[1][k][i].set(mirror(D));
        }); }
    // joint i of side s where it lies on him when the wing is drawn in by k quarters, lifted by d0 and sloping away behind by b0 -> o
    function lain(o, s, i, k, d0, b0, ct, st_) {
        let D = short[s][k][i];
        if (d0 > 1e-6 || b0 > 1e-6) {
            const L = lie[s][k][i], h = d0 + b0 * L.x, c1 = 1 + (ct - 1) * L.u, s1 = st_ * L.u; for (let c = 0; c < 9; c += 3) { const vx = D[c], vy = D[c + 1], vz = D[c + 2], [ax, ay, az] = L.a, dt = (ax * vx + ay * vy + az * vz) * (1 - c1); Dl[c] = vx * c1 + (ay * vz - az * vy) * s1 + ax * dt; Dl[c + 1] = vy * c1 + (az * vx - ax * vz) * s1 + ay * dt; Dl[c + 2] = vz * c1 + (ax * vy - ay * vx) * s1 + az * dt; }
            Dl[9] = D[9] + L.n[0] * h; Dl[10] = D[10] + L.n[1] * h; Dl[11] = D[11] + L.n[2] * h; D = Dl;
        }
        return mul(o, sum(tmp, hang2[s][k][i]), D);
    }
    // q: the words; lift: [metres off his side, slope backward, how far it is drawn in behind, 0 .. 1, metres it is pushed back along him]; put(i, m): what becomes of joint i's place
    function setSide(s, q, F_, lift, put) {
        const f = clamp(q.fold ?? 0, 0, 1), k = shutness(f), P = made.place[s], J = w.sides[s].J; sum(C, seat[s]); mul(X, C, made.B[s]); put(-1, X); const [d0, b0, w0 = 0, back = 0] = lift, tilt = Math.atan(b0), ct = cos(tilt), st_ = sin(tilt), kw = Math.min(3, Math.floor(4 * w0)), tw = 4 * w0 - kw;
        for (let i = 0; i < J.length; i++) {
            let R = Bm;
            if (k < 1) { const e = F_[J[i].i]; for (let c = 0; c < 9; c++) A[c] = e[c]; A[9] = e[9] * 1e-3; A[10] = e[10] * 1e-3; A[11] = e[11] * 1e-3; if (s) { A[0] = -A[0]; A[3] = -A[3]; A[7] = -A[7]; A[8] = -A[8]; A[9] = -A[9]; } mul(X, P, A); mul(Bm, C, X); }
            if (k > 0) {
                lain(X, s, i, kw, d0, b0, ct, st_);
                if (tw > 1e-4) { lain(E2, s, i, kw + 1, d0, b0, ct, st_); for (let c = 0; c < 12; c++) X[c] += tw * (E2[c] - X[c]); square(X, size); }
                if (back > 0) { X[9] -= back * C[6]; X[10] -= back * C[7]; X[11] -= back * C[8]; }
                if (k >= 1) R = X; else { for (let c = 0; c < 12; c++) Bm[c] += k * (X[c] - Bm[c]); square(Bm, size); }
            }
            put(i, R);
        }
    }
    // (sitting on his haunches the long feathers point at the ground, and his tail lies there: the wing closes shorter, its long feathers drawn in under the others, until they pass over it) [for each tip and quarter: its place, who carries it]
    const tips = [0, 1].map((s) => w.pts.filter((v) => v.side === s && v.flat[0] < w.end + 0.03 * w.u).sort((a, b) => a.flat[0] - b.flat[0]).filter((_, i) => i % 3 === 0).slice(0, 6).map((v) => { const g_ = s ? -1 : 1, j = v.j.reduce((b, x, c) => (v.w[c] > v.w[b] ? c : b), 0); return [0, 1, 2, 3, 4].map((k) => { const p = on.map(...on.drawn(v.flat, k / 4)).p; return { p: [g_ * p[0], p[1], p[2]], by: hang2[s][k][v.j[j][1]] }; }); }));
    const high = (e) => { sum(tmp, e.by); return tmp[1] * e.p[0] + tmp[4] * e.p[1] + tmp[7] * e.p[2] + tmp[10]; }, grounded = (s) => { let b = 0; const over = 0.125 * tr.q; for (const p of tips[s]) { let y = high(p[0]), u = 0; for (let k = 1; k < 5 && y < over; k++) { const y1 = high(p[k]); u = y1 >= over ? (k - 1 + (over - y) / Math.max(1e-6, y1 - y)) / 4 : k / 4; y = y1; } b = Math.max(b, u); } return b; };

    // ================ the way from spread to shut and the depth of the stroke, tried against him as he stands in his file (his bones at rest: every T is one). He stands a little otherwise than in his file: on its way the wing keeps some room beyond that (7 mm on a coyote)
    for (const m of T) { m.fill(0); m[0] = m[4] = m[8] = 1; }
    const wayUp = new Float64Array(11), wayOff = new Float64Array(11); let floor = -60, droop = 1, close = 1; const tried = { fold: [] };
    if (o.tried !== false) {
        const mine = w.pts.filter((v, i) => v.side === 0 && v.base === 0 && !v.hid && (i % 7 === 0 || v.flat[0] < w.end + 0.05 * w.u)), R = w.names.map(() => N12()), rods = rodsOf(him, 0), low = him.P.reduce((a, v, i) => (i % 3 === 1 && v < a ? v : a), 1e9), G = w.law.names.map(() => new Float64Array(12)), inv = (v, c) => v.m.userData.worn.inv[v.j[c][0]];
        const pts = mine.map((v) => v.w.map((k, c) => [k, v.j[c][1], at(inv(v, c), ...v.rest), at(inv(v, c), ...v.o)]));
        // the worst of it: how deep a feather would stand in him, metres (his trunk's hair may be pressed down to a half)
        const deep = (q, lift) => {
            w.law.pose(q, G); setSide(0, q, G, lift, (i, m) => { if (i >= 0) R[i].set(m); }); const D = openness(clamp(q.fold ?? 0, 0, 1)); let worst = 0;
            for (const e of pts) {
                let x = 0, y = 0, z = 0; for (const [k, j, a, b] of e) { const m = R[j], u = a[0] + D * (b[0] - a[0]), v = a[1] + D * (b[1] - a[1]), t = a[2] + D * (b[2] - a[2]); x += k * (m[0] * u + m[3] * v + m[6] * t + m[9]); y += k * (m[1] * u + m[4] * v + m[7] * t + m[10]); z += k * (m[2] * u + m[5] * v + m[8] * t + m[11]); }
                let d = low + 0.026 * tr.q - y; if (z > tr.zh - 0.12 * tr.L && z < tr.zs + 0.15 * tr.L) { const [, , h] = sh.over(x, y, z), dy = y - tr.yc(z); if (dy > -0.16 * tr.L) d = Math.max(d, -h - 0.35 * tr.hair((z - tr.z0) / (tr.z1 - tr.z0), 0.4)); }
                for (const r of rods) { const v = [x - r.a[0], y - r.a[1], z - r.a[2]], u = clamp(dot(v, r.e) / r.ee, 0, 1); d = Math.max(d, r.r - hyp(v[0] - r.e[0] * u, v[1] - r.e[1] * u, v[2] - r.e[2] * u)); }
                d = Math.max(d, -x - 0.002 * tr.q); if (d > worst) { worst = d; deep.at = [x, y, z]; }
            }
            return worst;
        };
        tried.deep = deep; const ok = 0.002 * tr.q; for (let i = 0; i <= 10; i++) { const f = i / 10, q = blend({ ...HELD.soar }, QUIET, sm(f)); q.fold = mix(HELD.soar.fold, 1, f); const k = shutness(q.fold); let best = [Infinity, 0, 0]; for (let n = 0; n <= 14; n++) { const up = (1 - k) * n * 4, off = k * n * 0.004 * tr.q, d = deep({ ...q, up: q.up + up }, [off, 0]); if (d < best[0] - 0.0004 * tr.q) best = [d, up, off]; if (d < ok) break; } wayUp[i] = best[1]; wayOff[i] = i === 10 ? 0 : best[2]; tried.fold.push(+(best[0] * 1e3).toFixed(1)); }
        // (no step between two tenths: each takes from its neighbours, never less than it needs)
        for (const W of [wayUp, wayOff]) { const S = Float64Array.from(W, (v, i) => Math.max(v, 0.5 * (W[Math.max(0, i - 1)] + W[Math.min(10, i + 1)]))); if (W === wayOff) for (let i = 0; i <= 10; i++) S[i] = i === 10 ? 0 : S[i] + 0.007 * tr.q * sm((i / 10 - 0.40) / 0.2) * sm((0.97 - i / 10) / 0.12); W.set(S); }
        // the stroke: as deep as legs and ground let it. On the way up the wing closes only as far as croup and back leave room; then the hand hangs less (it would sweep the ground), then the arm goes less far down: the deepest stroke that touches nothing
        const worst = (f, h, c, turns) => { let d = 0; for (const slow of [1, 0.3]) for (const k of turns) { d = Math.max(d, deep(standing(strokeAt(k / 18, slow), f, h, c), [0, 0])); if (d > 0.05 * tr.q) return d; } return d; };
        { let b = Infinity; for (const c of [1, 0.75, 0.5, 0.3, 0.12, 0]) { const d = worst(-6, 0.45, c, [14, 13, 15]); if (d < b - 0.001 * tr.q) { b = d; close = c; } if (d < ok) break; } }
        let cost = Infinity, least = Infinity; const turns = [12, 11, 13, 10, 14, 9, 15, 7, 5, 4, 0, 2]; for (const h of [1, 0.7, 0.45, 0.25, 0.1]) for (let f = -48; f <= 8; f += 7) { const c = f + 48 + 22 * (1 - h); if (c >= cost) break; const d = worst(f, h, close, turns); if (d < ok) { cost = c; floor = f; droop = h; least = 0; break; } if (cost === Infinity && d < least) { least = d; floor = f; droop = h; } }
        tried.stroke = +(least * 1e3).toFixed(1); tried.close = close;
        tried.floor = floor; tried.droop = droop;
    }
    function held(up, f) { const s = 12; return up < f + s ? f + s * Math.exp((up - f - s) / s) : up; }
    // the bird's stroke as somebody can beat it who stands on the ground
    function standing(q, f, d, c) { q.up = held(q.up, f); if (q.hand < 0) q.hand *= d; if (q.fold > 0.06) q.fold = 0.06 + (q.fold - 0.06) * c; return q; }

    // ================ time
    const N = { ...rec.flight }, st = { fold: [[-1e9, 1, 0, 1]], beat: null, hold: null, plan: null, rows: [], shakes: [] }, uni = () => api.uniforms?.plumage, slowly = Math.sqrt(Math.max(0.25, size * g.scale.x)); let now = 0;
    const foldAt = (t) => { let v = 1; for (const [t0_, to, d, from] of st.fold) if (t >= t0_) v = d > 0 ? mix(from, to, sm((t - t0_) / d)) : to; return v; };
    for (const [t1, q] of o.schedule || []) {
        if (q.fold !== undefined) { const d = q.in ?? 0.55 * slowly; st.fold.push([t1, q.fold, d, foldAt(t1)]); if (q.fold >= 1 && q.shake !== false) st.shakes.push(t1 + d); }
        if (q.beat !== undefined) { const last = st.rows[st.rows.length - 1]; if (last && last.t1 === Infinity) last.t1 = t1; if (q.beat) st.rows.push({ t0: t1, t1: Infinity, rate: q.beat === true ? undefined : q.beat, size: q.size ?? 1, slow: q.slow ?? 1 }); }
        if (q.hold !== undefined) st.hold = q.hold;
        if (q.shake === true) st.shakes.push(t1);
    }
    const pace = () => (N.beat?.cruise ?? 3) * Math.pow(Math.max(size * g.scale.x, 0.2), -0.5);
    const stateAt = (t) => {
        if (st.plan) { const q = st.plan(t); if (q) return q; }
        const flying = !st.plan && api.flying && !api.flight, beat = st.beat || (flying ? { t0: 0, rate: pace(), size: 0.9, slow: 0.6 } : null), f = flying ? 0 : foldAt(t), free = 1 - sm(f), wide_ = { ...HELD.soar, ...(st.hold || {}) };
        let q = blend(wide_, QUIET, sm(f)); q.fold = mix(wide_.fold ?? 0, 1, f); q.up += free * (1.2 * wander(t, 0.45, 3) + 0.6 * wander(t, 1.3, 7)); q.tips = (q.tips ?? 0) + free * 2 * wander(t, 0.9, 5);
        const beaten = (p, slow, k) => { const b = strokeAt(p, slow); if (!flying) standing(b, floor, droop, close); q = blend(q, b, free * k); };
        if (beat) beaten(beat.t0 + (t - beat.t0) * beat.rate, beat.slow, beat.size);
        for (const r of st.rows) { const k = sm((t - r.t0) / 0.38) * (1 - sm((t - r.t1) / 0.42)); if (k > 0) beaten(0.62 + (t - r.t0) * (r.rate ?? pace()), r.slow, r.size * k); }
        q.up += table(wayUp, f); return q;
    };
    // he shakes them into place: three quick settles, the two sides one after the other; and by himself now and then a small one of one side
    const settle = (t, s) => { let v = 0; for (const t1 of st.shakes) { const u = (t - t1) / (0.75 * slowly) - 0.06 * s; if (u > 0 && u < 1) v += (1 - u) ** 1.6 * Math.max(0, sin(2 * Math.PI * 3 * u)) * 0.020; } const c = Math.floor((t + 3) / 9), u = (t + 3 - c * 9 - 6 * hash(c, 31)) / 0.9; if (o.alive !== false && u > 0 && u < 1 && (hash(c, 32) < 0.5) === !s) v += 0.009 * sin(Math.PI * u) ** 2; return v * tr.q; };
    const shaken = (t) => { let v = 0; for (const t1 of st.shakes) { const u = (t - t1) / (0.75 * slowly); if (u > 0 && u < 1) v += (1 - u) ** 1.6 * sin(2 * Math.PI * 3 * u) * Math.min(1, u * 12); } return v; }, answer = row.answer > 0 && !api.flight ? answerOf(api, stateAt, shaken, row.answer, tr, him.hood.length > 0) : null;
    // his hair is blown by every stroke (the coat's own wind, on top of whatever wind the scene has); dust from under the wings where it is asked for: wings: { dust: true } or { amount, colour .. } (foot_dust.js)
    const CU = api.coatCtl?.uniforms, air = { mine: 0, was: null }, blow = (k) => { const w = CU?.wind; if (!w || o.blown === false) return; if (air.was === null || Math.abs(w.value - air.mine) > 1e-9) air.was = w.value; if (k <= 0 && air.mine === air.was) return; air.mine = air.was + k; w.value = air.mine; if (k > 0 && CU.windDir && !air.dir) { air.dir = true; CU.windDir.value.set(0, -0.62, -0.78).transformDirection(g.matrixWorld); } };
    const bottoms = (t) => { const out = [], add_ = (t0_, r, p0, t1) => { if (!r) return; for (let n = Math.floor(p0 + (Math.min(t, t1) - t0_) * r - 0.42), c = 0; c < 5 && n >= 0; n--, c++) { const x = t0_ + (n + 0.42 - p0) / r; if (x >= t0_ && x <= t1) out.push(x); } }; for (const r of st.rows) if (t > r.t0) add_(r.t0, r.rate ?? pace(), 0.62, r.t1); if (st.beat) add_(st.beat.t0, st.beat.rate, st.beat.t0, Infinity); return out.sort((a, b) => a - b).slice(-6); };
    let dust = null; if (o.dust) { const ev = [], D = o.dust === true ? {} : o.dust, half = 0.5 * size * (rec.wings.span ?? 1.17) * g.scale.x, legs = [0, 1].map((s) => ({ ev: [], hind: false, top: { y: 1 }, T0: { x: 0, z: 0 }, side: s ? -1 : 1 })), fake = { update() {}, group: g }; const { footDust } = await import('./foot_dust.js'); dust = footDust(fake, { legs, P: g, G: { walkSpeed: 1 }, clock: { at: () => 1.1 } }, { radius: 0.24 * half / g.scale.x, life: 2.2, amount: 0.8, ...D }); dust.legs = legs; dust.half = half; dust.ev = ev; }
    // LOOKING BACK he lays his muzzle along the wing, not into it: how deep any place of his head would stand in it says how far the wing gives way backward (a hand's breadth at most), and by how much the neck turns less. A few products a picture, five steps, nothing remembered
    const q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), q3 = new THREE.Quaternion(), napeWas = new THREE.Quaternion(), ax = new THREE.Vector3(), turnBy = new THREE.Vector3(), pv = new THREE.Vector3(), vv = new THREE.Vector3(), fp = face.map(() => new THREE.Vector3()), Ci = N12(), push = [0, 0]; let bent = false, near_ = false;
    const unbend = () => { if (bent) { nape.quaternion.copy(napeWas); bent = false; } };
    const hits = new Float64Array(5 * fp.length), touch = (fl, fr) => { let n = 0; push[0] = push[1] = 0; for (let i = 0; i < fp.length; i++) { const v = fp[i], x = Ci[0] * v.x + Ci[3] * v.y + Ci[6] * v.z + Ci[9], y = Ci[1] * v.x + Ci[4] * v.y + Ci[7] * v.z + Ci[10], z = Ci[2] * v.x + Ci[5] * v.y + Ci[8] * v.z + Ci[11], s = x < 0 ? 1 : 0, shut = sm(((s ? fr : fl) - 0.5) / 0.3); if (shut <= 0) continue; const [a, r, h] = sh.over(x, y, z), in_ = (foot.soft(s, a + last[s][3], r, F3), sm(1.25 * F3[3])) * shut; if (in_ < 0.001) continue;        // (a wide border: he leaves the wing without a snap)
            const d = in_ * (F3[2] + last[s][0] + last[s][1] * Math.max(0, on.zr - a) + 0.008 * tr.q - h); if (d <= 0) continue; if (d > push[s]) push[s] = d; hits[n++] = i; hits[n++] = s; hits[n++] = a; hits[n++] = r; hits[n++] = d; } return n; };
    const press = (fl, fr) => {
        near_ = false; if (!nape || !face.length || Math.max(fl, fr) <= 0.5) return false; sum(C, seat[0]); invert(C, Ci); const put_ = (p, o_) => { sum(tmp, p.w); return o_.set(tmp[0] * p.p[0] + tmp[3] * p.p[1] + tmp[6] * p.p[2] + tmp[9], tmp[1] * p.p[0] + tmp[4] * p.p[1] + tmp[7] * p.p[2] + tmp[10], tmp[2] * p.p[0] + tmp[5] * p.p[1] + tmp[8] * p.p[2] + tmp[11]); };
        put_(face[0], fp[0]); if (Ci[2] * fp[0].x + Ci[5] * fp[0].y + Ci[8] * fp[0].z + Ci[11] > foot.reach[0] + 0.7 * tr.L) return false;            // (the nose so far before the shoulder that no cheek can be at the wing: nothing to do)
        for (let i = 1; i < face.length; i++) put_(face[i], fp[i]); near_ = true; if (!touch(fl, fr)) return false; for (const s of [0, 1]) if (push[s] > 0) last[s][3] += 0.028 * tr.q * (1 - Math.exp(-push[s] / (0.04 * tr.q))); return true;
    };
    const yields = (fl, fr) => {
        if (!near_) return 0; pv.setFromMatrixPosition(nape.matrixWorld).applyMatrix4(inG); q3.identity(); let all = 0;
        // (every place that would stand in it turns the neck away by its share, the deepest by far the most: no place takes over from another at one instant; and the less, the shorter its lever)
        for (let n = 0; n < 5; n++) {
            const m = touch(fl, fr); if (!m) break; let W = 0; turnBy.set(0, 0, 0);
            for (let e = 0; e < m; e += 5) { const s = hits[e + 1], d = hits[e + 4], N_ = sh.q(hits[e + 2], hits[e + 3]).n, w_ = way(C, (s ? -1 : 1) * N_[0], N_[1], N_[2]); ax.set(w_[0], w_[1], w_[2]); vv.copy(fp[hits[e]]).sub(pv).cross(ax); const g = (d / tr.q) ** 6; W += g; turnBy.addScaledVector(vv, g * 1.25 * d / (vv.lengthSq() + (0.07 * tr.q) ** 2)); all = Math.max(all, d); }
            if (W <= 0) break; turnBy.divideScalar(W); const a = Math.min(0.5, turnBy.length()); if (a < 1e-6) break; q1.setFromAxisAngle(ax.copy(turnBy).normalize(), a); q3.premultiply(q1); for (const p of fp) p.sub(pv).applyQuaternion(q1).add(pv);
        }
        if (!all) return 0; napeWas.copy(nape.quaternion); bent = true; q2.setFromRotationMatrix(tmp4.extractRotation(tmp4.multiplyMatrices(inG, nape.parent.matrixWorld))); nape.quaternion.premultiply(q1.copy(q2).invert().multiply(q3).multiply(q2)); nape.updateMatrixWorld(true); return all;
    };
    const put = [0, 1].map((s) => (i, m) => setBone(i < 0 ? w.sides[s].base : w.sides[s].J[i].b, m)), last = [[0, 0, 0, 0], [0, 0, 0, 0]];
    const wings = {
        size, dyed: wish?.root ? DYE : null, bones: w.bones, meshes: w.meshes, numbers: N, state: stateAt, lod, wearer: { w, trunk: tr, sheet: sh, on, lines, foot, mound, prod, planted }, lift: last, tried, path: { up: wayUp, off: wayOff },
        fold(k, seconds) { const d = seconds ?? 0.55 * slowly; st.fold.push([now, k, d, foldAt(now)]); if (k >= 1) st.shakes.push(now + d); return wings; },
        beat(on_, q = {}) { st.beat = on_ ? { t0: now, rate: q.rate ?? pace(), size: q.size ?? 1, slow: q.slow ?? 1 } : null; return wings; },
        hold(q) { st.hold = q; return wings; }, answer, dust, shake() { st.shakes.push(now); return wings; },
        plan(f) { st.plan = f; return wings; },
        update(t) {
            now = t; const q = stateAt(t), [l, r] = Array.isArray(q) ? q : [q, q], fl = clamp(l.fold ?? 0, 0, 1), fr = clamp(r.fold ?? 0, 0, 1);
            readBones();
            for (const s of [0, 1]) { const u = s ? fr : fl, v = last[s]; v[0] = v[1] = v[2] = v[3] = 0; if (u > 0.5) { v[2] = grounded(s); v[3] = row.tuck * tr.L * (1 - sm((u - 0.86) / 0.14)); const p = pushed(s, v[2]); v[0] = p[0] + table(wayOff, u) + settle(t, s) * sm((u - 0.9) / 0.1); v[1] = p[1] + settle(t, s) * 0.8 / tr.L * sm((u - 0.9) / 0.1); } }
            press(fl, fr); if (shutness(fl) < 1) w.law.pose(l, F); setSide(0, l, F, last[0], put[0]); if (r !== l && shutness(fr) < 1) w.law.pose(r, F); setSide(1, r, F, last[1], put[1]);
            const f2 = (fl + fr) / 2, D2 = openness(f2); wings.yielded = yields(fl, fr); for (const m of w.meshes) { const I = m.morphTargetInfluences, q_ = m.userData.worn; if (q_.open !== undefined) I[q_.open] = D2; if (q_.sleek !== undefined) I[q_.sleek] = D2; }
            const open = 1 - sm((f2 - 0.35) / 0.5); if (uni()) uni().air.value = open; wings.open = open;
        },
    };
    wings.report = { size: +size.toFixed(3), span: +(size * (rec.wings.span ?? 1.17) * g.scale.x).toFixed(2), long: +on.long.toFixed(3), root: on.root.map((v) => +v.toFixed(3)), sheet_up_mm: +(sh.up * 1e3).toFixed(1), badly_blended: made.bad, stacked: { ...made.lain, leaves: more.roof }, hair: hair && { ...hair, again, longest: +Math.max(0, ...planted.map((c) => c.is)).toFixed(2), brightest: +Math.max(0, ...planted.map((c) => c.light)).toFixed(2) }, ...(over ? { mane: over } : {}), down: more.length, prodders: prod.map((p) => p.length), stands_off_mm: stood.map((v) => +(v[0] * 1e3).toFixed(1)), way: { up: Array.from(wayUp, (v) => Math.round(v)), off_mm: Array.from(wayOff, (v) => Math.round(v * 1e3)), left_mm: tried.fold, floor, droop, close, stroke_mm: tried.stroke }, triangles: w.meshes.reduce((s, m) => s + (m.geometry.drawRange.count === Infinity ? m.geometry.index.count : m.geometry.drawRange.count) / 3, 0), ms: Math.round(performance.now() - t0) };
    const inner = api.update; api.update = (t) => {
        unbend(); answer?.undo(); inner(t); if (answer) { answer(t); answer.blown(t); } wings.update(t); if (answer) blow(answer.open > 0.01 ? 0.010 * tr.q * answer.open * (0.10 + 0.90 * Math.max(0, answer.lift)) * Math.min(1, row.answer + 0.3) : 0);
        if (dust) { const ch = api.bones.get('spine_3') ?? api.bones.get('spine_0'), v = new THREE.Vector3().setFromMatrixPosition(ch.matrixWorld).applyMatrix4(inG), e = bottoms(t); dust.legs.forEach((L, s) => { L.ev = e.map((td) => ({ p: { x: v.x + (s ? -1 : 1) * 0.55 * dust.half / g.scale.x, z: v.z, th: 0 }, td, lo: Infinity })); }); dust.update(t); }
    };
    wings.update(0); g.updateMatrixWorld(true);
    return wings;
}
// axes back to right angles and to the size they had (after a mean of two turns)
function square(m, size) {
    let a = hyp(m[0], m[1], m[2]) || 1; m[0] /= a; m[1] /= a; m[2] /= a; let d = m[3] * m[0] + m[4] * m[1] + m[5] * m[2]; m[3] -= d * m[0]; m[4] -= d * m[1]; m[5] -= d * m[2]; a = hyp(m[3], m[4], m[5]) || 1; m[3] /= a; m[4] /= a; m[5] /= a;
    m[6] = (m[1] * m[5] - m[2] * m[4]) * size; m[7] = (m[2] * m[3] - m[0] * m[5]) * size; m[8] = (m[0] * m[4] - m[1] * m[3]) * size; for (let i = 0; i < 6; i++) m[i] *= size;
}
