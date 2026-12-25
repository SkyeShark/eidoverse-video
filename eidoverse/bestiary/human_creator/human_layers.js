import { due, Tables } from './human_slices.js';
import { STANDS, POSES } from './human_layers_poses.js';

const GAP = 0.0026;
const OUT = [0.03, 0.07], UNDER = 0.09;
const BESIDE = 0.004;
const SAME = 0.13;
const LIKE = 0.008;
const THIN = 0.035;
export const SINK = 0.025;
const RAMP = 0.03, SKIN = [0.012, 0.045], BAND = [0.05, 0.10];
const BARE = { waist: 0.025, neck: 0.05 };
const LOOK = 1.2;
const ROUND = 0.10;
const DEEP = 0.04;
const COLLAR = 0.037;
const HOLE = 0.04;
const SPARE = 0.04;
const WIDE = 0.065, HAND = 0.085, FLAT = 0.018, SLOPE = 5, EVEN = 0.035;

const LEGS = new Set(POSES.flatMap((p, q) => (/seated|squat|run/.test(p) ? [q] : [])));

const PRESS = [0.008, 0.010], LIMB = [1 / 8, 0.22], IN = [[0.010, 0.030], [0.035, 0.070]], SEAM = 0.03;
const layerOf = (c) => c.own.layer ?? 3;

const folder = (c) => c.path.slice(0, c.path.lastIndexOf('/')), pair = (sock, shoe) => layerOf(sock) === 0 && layerOf(shoe) === 1 && folder(sock) === folder(shoe);

let FOUND = new Int32Array(4096);
class Cells {
    constructor(P, C, keep = null) {
        const n = P.length / 3, lo = [9, 9, 9], hi = [-9, -9, -9], ids = []; for (let i = 0; i < n; i++) if (!keep || keep(i)) { ids.push(i); for (let c = 0; c < 3; c++) { const x = P[3 * i + c]; if (x < lo[c]) lo[c] = x; if (x > hi[c]) hi[c] = x; } }
        this.P = P; this.C = C; this.lo = lo; this.dim = lo.map((v, c) => (ids.length ? Math.floor((hi[c] - v) / C) + 1 : 0)); const [, b, d] = this.dim, m = this.dim[0] * b * d, from = (this.from = new Int32Array(m + 2)), at = new Int32Array(ids.length); this.d = 0;
        for (let k = 0; k < ids.length; k++) { const i = 3 * ids[k]; at[k] = (Math.floor((P[i] - lo[0]) / C) * b + Math.floor((P[i + 1] - lo[1]) / C)) * d + Math.floor((P[i + 2] - lo[2]) / C); from[at[k] + 2]++; } for (let k = 2; k < m + 2; k++) from[k] += from[k - 1];
        this.no = new Int32Array(ids.length); for (let k = 0; k < ids.length; k++) this.no[from[at[k] + 1]++] = ids[k];
    }

    find(x, y, z, r, X = 0, Y = 0) {
        const { C, lo, dim, from, no } = this, nb = dim[1], nc = dim[2], a0 = Math.max(0, Math.floor((x - r + Math.min(0, X) - lo[0]) / C)), a1 = Math.min(dim[0] - 1, Math.floor((x + r + Math.max(0, X) - lo[0]) / C)), b0 = Math.max(0, Math.floor((y - r + Math.min(0, Y) - lo[1]) / C)), b1 = Math.min(nb - 1, Math.floor((y + r + Math.max(0, Y) - lo[1]) / C)), c0 = Math.max(0, Math.floor((z - r - lo[2]) / C)), c1 = Math.min(nc - 1, Math.floor((z + r - lo[2]) / C)); if (c0 > c1) return 0; let k = 0;
        for (let a = a0; a <= a1; a++) for (let b = b0; b <= b1; b++) { const o = (a * nb + b) * nc, e = from[o + c1 + 1]; let p = from[o + c0]; if (k + e - p > FOUND.length) { const l = new Int32Array(2 * (k + e - p)); l.set(FOUND); FOUND = l; } for (; p < e; p++) FOUND[k++] = no[p]; } return k;
    }

    closest(x, y, z, r) { const P = this.P, k = this.find(x, y, z, r); let d = r * r, m = -1; for (let a = 0; a < k; a++) { const i = 3 * FOUND[a], q = (P[i] - x) ** 2 + (P[i + 1] - y) ** 2 + (P[i + 2] - z) ** 2; if (q < d) { d = q; m = FOUND[a]; } } this.d = d; return m; }

    some(x, y, z, r) { const P = this.P, k = this.find(x, y, z, r); for (let a = 0; a < k; a++) { const i = 3 * FOUND[a]; if ((P[i] - x) ** 2 + (P[i + 1] - y) ** 2 + (P[i + 2] - z) ** 2 < r * r) return true; } return false; }
}
const apart = (P, i, x, y, z) => (P[3 * i] - x) ** 2 + (P[3 * i + 1] - y) ** 2 + (P[3 * i + 2] - z) ** 2;

export function jointsOf(body) {
    const { bones, boneInverses: inv } = body.skeleton, rest = new Float64Array(3 * bones.length); inv.forEach(({ elements: e }, i) => { rest[3 * i] = -e[12]; rest[3 * i + 1] = -e[13]; rest[3 * i + 2] = -e[14]; });
    const at = (n) => 3 * bones.findIndex((b) => b.name === n), a = at('upperarm_L'), b = at('upperarm_R'), c = at('neck_01'); return { rest, bones, piv: Float64Array.of(rest[a], rest[a + 1], rest[b], rest[b + 1]), neck: rest.slice(c, c + 3) };
}
const looks = new Map();

function looksOf(points, bones) {
    const id = `${points} ${bones.length}`; if (looks.has(id)) return looks.get(id); const T = Object.values(STANDS).find((s) => s.points === points); if (!T) throw new Error(`[Bestiary] human: human_layers_poses.js knows no body of ${points} points: make it anew (layers794/scripts/a10_stances.mjs)`);
    const N = new Int16Array(Uint8Array.from(atob(T.look), (c) => c.charCodeAt(0)).buffer), k = T.joints.length, many = N.length / (12 * k), row = new Map(T.joints.map((n, i) => [n, i])), M = new Float32Array(12 * bones.length * many), no = new Map(bones.map((b, i) => [b.name, i]));

    bones.forEach((b, i) => { let o = b; while (o && !row.has(o.name)) o = o.parent; const r = o ? row.get(o.name) : row.get('pelvis'); for (let q = 0; q < many; q++) for (let c = 0; c < 12; c++) M[12 * (q * bones.length + i) + c] = N[12 * (q * k + r) + c] / (c % 4 === 3 ? 8192 : 16384); });
    const out = { M, many, joints: bones.length, no }; looks.set(id, out); return out;
}

function shapesIn(S, L, base, q) {
    if (!S) return []; const out = [], less = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    const at = (n) => { const j = L.no.get(n), e = 12 * (q * L.joints + j), x = base.rest[3 * j], y = base.rest[3 * j + 1], z = base.rest[3 * j + 2]; return [0, 4, 8].map((r) => L.M[e + r] * x + L.M[e + r + 1] * y + L.M[e + r + 2] * z + L.M[e + r + 3]); };
    for (const D of Array.isArray(S) ? S : [{ kind: 'way', frame: S.chest, limb: S.arm, ways: S.ways, wide: S.wide, first: 0 }]) ['L', 'R'].forEach((s, i) => {
        if (D.kind === 'bend') {
            const [a, b, c] = D.joints.map((n) => at(n + s)), u = less(b, a), v = less(c, b), an = D.angles[i], n = an.length - 1, x = Math.acos(Math.max(-1, Math.min(1, dot(u, v) / (Math.sqrt(dot(u, u) * dot(v, v)) || 1)))) * 57.29577951;
            for (let k = 1; k <= n; k++) { const lo = an[k - 1], me = an[k], hi = an[k + 1]; out.push([D.first + i * n + k - 1, x <= lo ? 0 : x <= me ? (x - lo) / (me - lo) : hi === undefined ? 1 : x >= hi ? 0 : (hi - x) / (hi - me)]); } return;
        }
        const e = 12 * (q * L.joints + L.no.get(D.frame)), w = less(at(D.limb[1] + s), at(D.limb[0] + s)), d = [0, 1, 2].map((c) => L.M[e + c] * w[0] + L.M[e + 4 + c] * w[1] + L.M[e + 8 + c] * w[2]), l = Math.hypot(...d) || 1, dir = d.map((x) => x / l), W = D.ways[i], n = W.length;
        const near = (p, r) => Math.exp(-((p[0] - r[0]) ** 2 + (p[1] - r[1]) ** 2 + (p[2] - r[2]) ** 2) / D.wide ** 2), much = solve(W.map((p) => W.map((r) => near(p, r))), W.map((r) => near(dir, r))).map((x) => Math.min(1, Math.max(0, x))), t = much.reduce((x, y) => x + y, 0);
        for (let k = 1; k < n; k++) out.push([D.first + i * (n - 1) + k - 1, t > 1 ? much[k] / t : much[k]]);
    });
    return out.filter(([, w]) => w > 0.004);
}

function solve(A, v) { const n = v.length, M = A.map((r, i) => [...r, v[i]]); for (let k = 0; k < n; k++) { let p = k; for (let i = k + 1; i < n; i++) if (Math.abs(M[i][k]) > Math.abs(M[p][k])) p = i; [M[k], M[p]] = [M[p], M[k]]; for (let i = 0; i < n; i++) if (i !== k) { const f = M[i][k] / M[k][k]; for (let j = k; j <= n; j++) M[i][j] -= f * M[k][j]; } } return M.map((r, i) => r[n] / r[i]); }

function posing(cut, L, base, q) {
    const { pos0: P, nrm0: N, morph } = cut, { j4, w4 } = cut.hangs, M = L.M, o0 = 12 * q * L.joints, on = shapesIn(cut.own.sway, L, base, q).map(([k, w]) => [w, morph?.position?.[k]]).filter(([, a]) => a).map(([w, a]) => [w, a.isInterleavedBufferAttribute || a.normalized ? null : a.array, a]);
    return (i, out, way = false) => {
        let x, y, z, a = 0, b = 0, c = 0; if (way) { x = N[3 * i]; y = N[3 * i + 1]; z = N[3 * i + 2]; } else { x = P[3 * i]; y = P[3 * i + 1]; z = P[3 * i + 2]; for (const [w, l, A] of on) if (l) { x += w * l[3 * i]; y += w * l[3 * i + 1]; z += w * l[3 * i + 2]; } else { x += w * A.getX(i); y += w * A.getY(i); z += w * A.getZ(i); } }
        const t = way ? 0 : 1; for (let k = 4 * i; k < 4 * i + 4; k++) { const s = w4[k]; if (!s) continue; const e = o0 + 12 * j4[k]; a += s * (M[e] * x + M[e + 1] * y + M[e + 2] * z + t * M[e + 3]); b += s * (M[e + 4] * x + M[e + 5] * y + M[e + 6] * z + t * M[e + 7]); c += s * (M[e + 8] * x + M[e + 9] * y + M[e + 10] * z + t * M[e + 11]); } out[0] = a; out[1] = b; out[2] = c; return out;
    };
}

const q3 = [0, 0, 0];
const DOWN = 76 / 57.29578;

function hangsOn(cut, bones) {
    if (cut.hangs) return cut.hangs; const no = new Map(bones.map((b, i) => [b, i])), turn = new Float32Array(bones.length), arm = new Int8Array(bones.length), limb = new Int8Array(bones.length), at = (n) => bones.findIndex((b) => b.name === n);
    for (const [s, d, k] of [['L', -1, 1], ['R', 1, 2]]) {
        bones.find((b) => b.name === 'upperarm_' + s)?.traverse((o) => { const i = no.get(o); if (i !== undefined) { turn[i] = d * DOWN; arm[i] = k; } });
        for (const [n, w] of [['helper_shoulder_', DOWN / 2], ['helper_armpit_', DOWN - 48.2 / 57.29578]]) { const i = at(n + s); if (i >= 0) { turn[i] = d * w; arm[i] = k; } }
        for (const [root, id] of [['thigh_', k], ['clavicle_', 2 + k]]) bones.find((b) => b.name === root + s)?.traverse((o) => { const i = no.get(o); if (i !== undefined) limb[i] = id; });
    }
    const { n, skinIndex: I, skinWeight: S } = cut, j4 = new Uint16Array(4 * n), w4 = new Float32Array(4 * n), W = new Float32Array(n), C = new Float32Array(n), G = new Float32Array(n), side = new Int8Array(n), part = new Int8Array(n), sum = new Float32Array(5);
    for (let i = 0; i < n; i++) {
        let t = 0; sum.fill(0); for (let c = 0; c < 4; c++) t += S.getComponent(i, c);
        for (let c = 0; c < 4; c++) { const j = (j4[4 * i + c] = I.getComponent(i, c)), s = (w4[4 * i + c] = S.getComponent(i, c) / (t || 1)); sum[limb[j]] += s; if (arm[j] && s) { W[i] += s; C[i] += s * Math.cos(turn[j]); G[i] += s * Math.sin(turn[j]); side[i] = arm[j]; } } part[i] = sum.indexOf(Math.max(...sum));
    } return (cut.hangs = { j4, w4, W, C, G, side, part });
}

function hung(H, i, x, y, z, piv, way, out) {
    const w = H.W[i]; if (w === 0) { out[0] = x; out[1] = y; out[2] = z; return out; } const k = 2 * (H.side[i] - 1), px = way ? 0 : piv[k], py = way ? 0 : piv[k + 1], a = x - px, b = y - py, c = H.C[i], g = H.G[i];
    out[0] = (1 - w) * x + w * px + c * a - g * b; out[1] = (1 - w) * y + w * py + g * a + c * b; out[2] = z; return out;
}

function* standing(cut, L, base) {
    if (cut.stand) return cut.stand; hangsOn(cut, base.bones); const { n, pos0: P, nrm0: N, pit, bound: { inner, wid, nw } } = cut, turned = new Uint8Array(n);

    for (let i = 0; i < n; i++) turned[i] = pit.getW(i) > 0.5 || (layerOf(cut) < 2 && inner[i]) ? 1 : 0; if (due(2)) yield;
    const S = new Float32Array(3 * n), M = new Float32Array(3 * n), at = posing(cut, L, base, 0); for (let i = 0; i < n; i++) { if (!(i & 511) && due()) yield; at(i, q3); S.set(q3, 3 * i); at(i, q3, true); const l = (Math.hypot(...q3) || 1) * (turned[i] ? -1 : 1); M[3 * i] = q3[0] / l; M[3 * i + 1] = q3[1] / l; M[3 * i + 2] = q3[2] / l; }
    const F = cut.lists[0].array, up = Int32Array.from({ length: nw }, (_, i) => i), root = (i) => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; }; for (let t = 0; t < F.length; t += 3) { const a = root(wid[F[t]]); up[root(wid[F[t + 1]])] = a; up[root(wid[F[t + 2]])] = a; }
    if (due(2)) yield; const size = new Map(); for (let i = 0; i < n; i++) { const r = root(wid[i]), b = size.get(r) ?? size.set(r, [9, 9, 9, -9, -9, -9]).get(r); for (let c = 0; c < 3; c++) { b[c] = Math.min(b[c], P[3 * i + c]); b[3 + c] = Math.max(b[3 + c], P[3 * i + c]); } }
    if (due(2)) yield; const area = new Map(); for (let t = 0; t < F.length; t += 3) { const a = 3 * F[t], b = 3 * F[t + 1], c = 3 * F[t + 2], u = P[b] - P[a], v = P[b + 1] - P[a + 1], w = P[b + 2] - P[a + 2], x = P[c] - P[a], y = P[c + 1] - P[a + 1], z = P[c + 2] - P[a + 2], r = root(wid[F[t]]); area.set(r, (area.get(r) ?? 0) + Math.hypot(v * z - w * y, w * x - u * z, u * y - v * x) / 2); }
    const thin = new Set([...size].filter(([r, b]) => (area.get(r) ?? 0) < THIN * Math.hypot(b[3] - b[0], b[4] - b[1], b[5] - b[2])).map(([r]) => r)); if (due(2)) yield;
    const list = [], sides = new Map(), key = (a, b) => (a < b ? a * nw + b : b * nw + a); for (let t = 0; t < F.length; t += 3) { if (!(t & 1023) && due()) yield; if (turned[F[t]] + turned[F[t + 1]] + turned[F[t + 2]] > 0 || thin.has(root(wid[F[t]]))) continue; list.push(t); for (let c = 0; c < 3; c++) { const k = key(wid[F[t + c]], wid[F[t + (c + 1) % 3]]); sides.set(k, (sides.get(k) ?? 0) + 1); } }
    const from = new Int32Array(nw + 1); for (const t of list) for (let c = 0; c < 3; c++) from[wid[F[t + c]] + 1]++; for (let q = 0; q < nw; q++) from[q + 1] += from[q];
    const tri = new Int32Array(3 * list.length), fill = from.slice(0, nw); for (const t of list) for (let c = 0; c < 3; c++) tri[fill[wid[F[t + c]]]++] = t; if (due(2)) yield;
    const box = new Cells(P, 0.02), face = (i) => !turned[i] && from[wid[i] + 1] > from[wid[i]];

    const lone = new Uint8Array(nw); for (const t of list) for (let c = 0; c < 3; c++) { const a = wid[F[t + c]], b = wid[F[t + (c + 1) % 3]]; if (sides.get(key(a, b)) === 1) lone[a] = lone[b] = 1; } if (due(1)) yield;
    const rim = new Uint8Array(F.length / 3), end = new Uint8Array(nw); for (const t of list) { if (!(t & 255) && due()) yield; for (let c = 0; c < 3; c++) {
        const i = F[t + c], j = F[t + (c + 1) % 3], k = F[t + (c + 2) % 3]; if (sides.get(key(wid[i], wid[j])) !== 1) continue; const p = [0, 1, 2].map((q) => (P[3 * i + q] + P[3 * j + q]) / 2), e = [0, 1, 2].map((q) => P[3 * j + q] - P[3 * i + q]), v = [0, 1, 2].map((q) => p[q] - P[3 * k + q]), s = (v[0] * e[0] + v[1] * e[1] + v[2] * e[2]) / (e[0] ** 2 + e[1] ** 2 + e[2] ** 2 || 1), w = [0, 1, 2].map((q) => v[q] - s * e[q]), l = Math.hypot(...w) || 1, x = p[0] + 0.012 * w[0] / l, y = p[1] + 0.012 * w[1] / l, z = p[2] + 0.012 * w[2] / l;
        let on = false; for (let a = 0, b = box.find(x, y, z, 0.013); a < b && !on; a++) { const m = FOUND[a]; on = face(m) && !(lone[wid[m]] && root(wid[m]) === root(wid[i])) && apart(P, m, x, y, z) < 1.7e-4 && (P[3 * m] - p[0]) * w[0] + (P[3 * m + 1] - p[1]) * w[1] + (P[3 * m + 2] - p[2]) * w[2] > 0.002 * l; }
        if (!on) { let u = e[1] * v[2] - e[2] * v[1], g = e[2] * v[0] - e[0] * v[2], h = e[0] * v[1] - e[1] * v[0]; const q = -(Math.hypot(u, g, h) || 1); u /= q; g /= q; h /= q;
            for (let a = 0, b = box.find(x - 0.5 * DEEP * u, y - 0.5 * DEEP * g, z - 0.5 * DEEP * h, 0.5 * DEEP + 0.02); a < b && !on; a++) { const m = 3 * FOUND[a], A = P[m] - x, B = P[m + 1] - y, C = P[m + 2] - z, r = A * u + B * g + C * h; on = face(FOUND[a]) && r < 0 && r > -DEEP && A * A + B * B + C * C - r * r < 4e-4 && N[m] * u + N[m + 1] * g + N[m + 2] * h > 0.5 && !(lone[wid[FOUND[a]]] && root(wid[FOUND[a]]) === root(wid[i])) && (P[m] - p[0]) * w[0] + (P[m + 1] - p[1]) * w[1] + (P[m + 2] - p[2]) * w[2] > 0.002 * l; } }
        if (!on) { rim[t / 3] |= 1 << c; end[wid[i]] = end[wid[j]] = 1; } } }
    const ends = []; for (let i = 0; i < n; i++) if (end[wid[i]] && !turned[i]) ends.push(i); if (due(2)) yield;

    const area3 = new Float32Array(3 * n); for (const t of list) { const a = 3 * F[t], b = 3 * F[t + 1], c = 3 * F[t + 2], u = P[b] - P[a], v = P[b + 1] - P[a + 1], w = P[b + 2] - P[a + 2], x = P[c] - P[a], y = P[c + 1] - P[a + 1], z = P[c + 2] - P[a + 2], nx = v * z - w * y, ny = w * x - u * z, nz = u * y - v * x; for (const o of [a, b, c]) { area3[o] += nx; area3[o + 1] += ny; area3[o + 2] += nz; } } if (due(1)) yield;

    const band = new Uint8Array(n), list1 = []; { const Q = new Float32Array(3 * ends.length); ends.forEach((i, a) => { for (let c = 0; c < 3; c++) Q[3 * a + c] = P[3 * i + c]; }); const e = new Cells(Q, 0.05); for (let i = 0; i < n; i++) { if (!(i & 255) && due()) yield; if (!face(i)) continue; const x = P[3 * i], y = P[3 * i + 1], z = P[3 * i + 2]; if (e.some(x, y, z, ROUND)) { band[i] = 1; list1.push(i); } } }
    return (cut.stand = { S, M, F, from, tri, rim, end, ends, area: area3, box, face, wid, band, round: Int32Array.from(list1), near: new Cells(S, 0.03, face) });
}

function onTriangle(S, a, b, c, x, y, z, o) {
    const abx = S[b] - S[a], aby = S[b + 1] - S[a + 1], abz = S[b + 2] - S[a + 2], acx = S[c] - S[a], acy = S[c + 1] - S[a + 1], acz = S[c + 2] - S[a + 2], apx = x - S[a], apy = y - S[a + 1], apz = z - S[a + 2], d1 = abx * apx + aby * apy + abz * apz, d2 = acx * apx + acy * apy + acz * apz; if (d1 <= 0 && d2 <= 0) { o[0] = o[1] = 0; return; }
    const bpx = x - S[b], bpy = y - S[b + 1], bpz = z - S[b + 2], d3 = abx * bpx + aby * bpy + abz * bpz, d4 = acx * bpx + acy * bpy + acz * bpz; if (d3 >= 0 && d4 <= d3) { o[0] = 1; o[1] = 0; return; } const vc = d1 * d4 - d3 * d2; if (vc <= 0 && d1 >= 0 && d3 <= 0) { o[0] = d1 / (d1 - d3); o[1] = 0; return; }
    const cpx = x - S[c], cpy = y - S[c + 1], cpz = z - S[c + 2], d5 = abx * cpx + aby * cpy + abz * cpz, d6 = acx * cpx + acy * cpy + acz * cpz; if (d6 >= 0 && d5 <= d6) { o[0] = 0; o[1] = 1; return; } const vb = d5 * d2 - d1 * d6; if (vb <= 0 && d2 >= 0 && d6 <= 0) { o[0] = 0; o[1] = d2 / (d2 - d6); return; }
    const va = d3 * d6 - d5 * d4; if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) { const w = (d4 - d3) / (d4 - d3 + (d5 - d6)); o[0] = 1 - w; o[1] = w; return; } const k = 1 / (va + vb + vc); o[0] = vb * k; o[1] = vc * k;
}
const MOST = 8, best = new Int32Array(MOST), far = new Float64Array(MOST), share = [0, 0], hit = { f: -1, v: 0, s: 0, d: 0, h: 0, aside: false };

function nearest(up, U, S, box, x, y, z, X, Y, Z, r, way = null, only = null) {
    const { F, from, tri, rim, end, wid } = U, P = up.pos0; best.fill(-1); far.fill(9);
    const many = box.find(x, y, z, r); for (let a = 0; a < many; a++) { const m = FOUND[a], d = apart(S, m, x, y, z); if (d >= far[MOST - 1] || apart(P, m, X, Y, Z) > SAME * SAME) continue; const q = wid[m]; let k = 0; while (k < MOST && best[k] !== q) k++; if (k < MOST) continue; k = MOST - 1; while (k > 0 && far[k - 1] > d) { far[k] = far[k - 1]; best[k] = best[k - 1]; k--; } far[k] = d; best[k] = q; }
    hit.f = -1; let least = r * r * 1.5; for (let k = 0; k < MOST && best[k] >= 0; k++) for (let e = from[best[k]]; e < from[best[k] + 1]; e++) {
        const f = tri[e], a = 3 * F[f], b = 3 * F[f + 1], c = 3 * F[f + 2]; if (only && !(only[F[f]] && only[F[f + 1]] && only[F[f + 2]])) continue; onTriangle(S, a, b, c, x, y, z, share); const v = share[0], s = share[1], u = 1 - v - s, dx = x - u * S[a] - v * S[b] - s * S[c], dy = y - u * S[a + 1] - v * S[b + 1] - s * S[c + 1], dz = z - u * S[a + 2] - v * S[b + 2] - s * S[c + 2], d = dx * dx + dy * dy + dz * dz; if (d >= least) continue;
        let nx, ny, nz; if (way) { const M = way.M; nx = u * M[a] + v * M[b] + s * M[c]; ny = u * M[a + 1] + v * M[b + 1] + s * M[c + 1]; nz = u * M[a + 2] + v * M[b + 2] + s * M[c + 2]; }
        else { const px = S[b] - S[a], py = S[b + 1] - S[a + 1], pz = S[b + 2] - S[a + 2], qx = S[c] - S[a], qy = S[c + 1] - S[a + 1], qz = S[c + 2] - S[a + 2]; nx = py * qz - pz * qy; ny = pz * qx - px * qz; nz = px * qy - py * qx; }
        const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l; if (way && nx * way.x + ny * way.y + nz * way.z < -0.35) continue; const h = dx * nx + dy * ny + dz * nz, E = 1e-5, g = rim[f / 3];
        const side = v < E && s < E ? end[wid[F[f]]] : u < E && s < E ? end[wid[F[f + 1]]] : u < E && v < E ? end[wid[F[f + 2]]] : s < E ? g & 1 : u < E ? g & 2 : v < E ? g & 4 : 0; least = d; hit.f = f; hit.v = v; hit.s = s; hit.d = d; hit.h = h; hit.aside = !!side && d - h * h > BESIDE * BESIDE;
    } return hit.f >= 0;
}

function* coverOf(low, up, L, base) {
    low.under ??= new Map(); if (low.under.has(up)) return low.under.get(up); const A = yield* standing(low, L, base), U = yield* standing(up, L, base), n = low.n, Q = low.pos0, t = new Int32Array(n).fill(-2), w = new Float32Array(2 * n), high = new Float32Array(n), out = OUT[layerOf(low) > 2 ? 1 : 0], way = { M: U.M, x: 0, y: 0, z: 0 }; let any = false;
    for (let i = 0; i < n; i++) {
        if (!(i & 63) && due()) yield; const x = A.S[3 * i], y = A.S[3 * i + 1], z = A.S[3 * i + 2]; way.x = A.M[3 * i]; way.y = A.M[3 * i + 1]; way.z = A.M[3 * i + 2];
        for (const r of [0.03, UNDER]) { if (!nearest(up, U, U.S, U.near, x, y, z, Q[3 * i], Q[3 * i + 1], Q[3 * i + 2], r, way)) continue; const long = Math.sqrt(hit.d); if (long > r) continue; t[i] = -1; if (!hit.aside && long <= (hit.h > 0 ? out : UNDER)) { t[i] = hit.f; w[2 * i] = hit.v; w[2 * i + 1] = hit.s; high[i] = hit.h > 0 ? long : -long; any = true; } break; }
    }
    const r = { t, w, high, any }; low.under.set(up, r); return r;
}

const plans = new Tables(40);

export function* planOf(cuts, body, base) {
    const key = cuts.map((c) => c.path), had = plans.get(key); if (had) return had; const each = cuts.map((c) => ({ lists: c.lists, sink: null, high: null, hid: null, bare: null, wishes: [] })), rows = []; if (!cuts.length) return { each, skin: null, flesh: null };
    const L = looksOf(body.n, base.bones), { neck } = base; if (cuts.length < 2) { yield* standing(cuts[0], L, base); return plans.set(key, { each, skin: null, flesh: yield* fleshUnder(cuts, body, L, base, cuts[0].bits) }); }
    for (let k = 0; k < cuts.length; k++) { const over = []; for (let j = k + 1; j < cuts.length; j++) if (layerOf(cuts[j]) > layerOf(cuts[k])) { const c = yield* coverOf(cuts[k], cuts[j], L, base); if (c.any) over.push([j, c]); } if (over.length) rows.push(yield* edgeOf(k, cuts, over)); }

    const legs = cuts.find((c) => layerOf(c) === 2 && c.stand); for (const r of rows) { r.short = !!legs && layerOf(cuts[r.k]) > 2; for (const [j] of r.over) if (r.short) r.short = yield* risesOver(cuts[j], legs, L, base); }
    const moving = rows.filter((r) => !(layerOf(cuts[r.k]) > 2 && !r.any && !r.short && cuts.slice(0, r.k).some((c) => layerOf(c) === 2 && c.stand)));
    for (let q = 0; q < L.many; q++) { const room = new Map(); for (const r of moving) yield* lightOn(r, cuts, room, L, base, q); }
    for (const r of moving) yield* given(r, cuts, neck);
    for (const r of rows) {
        const { k, bare, light } = r, { n, stand: { S } } = cuts[k], hid = new Uint8Array(n), open = new Cells(S, SPARE, (i) => bare[i] || light[i]); if (due(1)) yield;
        for (let i = 0; i < n; i++) { if (!(i & 127) && due()) yield; if (bare[i] || light[i]) continue; const x = S[3 * i], y = S[3 * i + 1], z = S[3 * i + 2]; if (!open.some(x, y, z, SPARE)) hid[i] = 1; }
        for (const [j] of r.over) { const say = cuts[j].own.covers?.[cuts[k].own.kind]; if (say) yield* coveredBy(say, cuts[k], hid); } Object.assign(each[k], { hid, bare });
    }
    const { skin, bald } = yield* skinUnder(cuts, each, body, L, base, key);
    if (cuts.some((c) => layerOf(c) === 2 && !c.skirt)) for (let k = 0; k < cuts.length; k++) if (layerOf(cuts[k]) > 2) { yield* standing(cuts[k], L, base); each[k].high = yield* highOf(cuts[k]); }

    for (const r of rows.reverse()) {
        const { k, over, bare, like, inside } = r, low = cuts[k], n = low.n, P = low.pos0, e = each[k], { hid } = e, sink = new Float32Array(n), band = layerOf(low) === 2 ? new Cells(P, 0.05, (i) => low.stand.end[low.bound.wid[i]] && low.hangs.part[i] === 0) : null;
        for (let i = 0; i < n; i++) {
            if (!(i & 127) && due()) yield; if (bare[i]) continue; const x = P[3 * i], y = P[3 * i + 1], z = P[3 * i + 2], l = like[i]; let more = 0; bald.closest(x, y, z, SKIN[1]); band?.closest(x, y, z, BAND[1]); const a = Math.min(1, inside[i] / RAMP), b = Math.max(0, Math.min((Math.sqrt(bald.d) - SKIN[0]) / (SKIN[1] - SKIN[0]), band ? (Math.sqrt(band.d) - BAND[0]) / (BAND[1] - BAND[0]) : 1));
            for (const [j, c] of over) if (c.t[l] >= 0 && each[j].sink) { const F = cuts[j].lists[0].array, f = c.t[l], v = c.w[2 * l], s = c.w[2 * l + 1], q = each[j].sink; more = Math.max(more, (1 - v - s) * q[F[f]] + v * q[F[f + 1]] + s * q[F[f + 2]]); } sink[i] = SINK * a * a * (3 - 2 * a) * b * b * (3 - 2 * b) + more;
        }

        const R = 0.02, was = sink.slice(); for (let i = 0; i < n; i++) { if (!(i & 255) && due()) yield; const x = P[3 * i], y = P[3 * i + 1], z = P[3 * i + 2]; let t = 0, s = 0; for (let a = 0, b = low.stand.box.find(x, y, z, R); a < b; a++) { const m = FOUND[a], d = apart(P, m, x, y, z); if (d >= R * R) continue; const w = (1 - d / (R * R)) ** 2; t += w; s += w * was[m]; } sink[i] = s / t; }
        e.lists = []; for (const ix of low.lists) { e.lists.push(without(ix, n, hid)); if (due(1)) yield; } e.sink = sink;

        const drawn = new Uint8Array(n); for (const i of e.lists[0].array) drawn[i] = 1;
        e.wishes = over.filter(([j]) => !pair(low, cuts[j])).map(([j, c]) => { const l = [], F = cuts[j].lists[0].array, h = each[j].hid; for (let i = 0; i < n; i++) if (drawn[i] && c.t[i] >= 0 && !(h && h[F[c.t[i]]] && h[F[c.t[i] + 1]] && h[F[c.t[i] + 2]])) l.push(i); return { by: j, points: Int32Array.from(l), cover: c }; }).filter((w) => w.points.length);
    }
    return plans.set(key, { each, skin, flesh: yield* fleshUnder(cuts, body, L, base, skin.bits) });
}

function* coveredBy({ neck = 0, hem = 0 }, low, hid) {
    const { pos0: P, n, stand: { ends }, hangs: { part } } = low; let lowest = 9, highest = -9; for (const i of ends) if (part[i] === 0 || part[i] > 2) highest = Math.max(highest, P[3 * i + 1]); for (let i = 0; i < n; i++) lowest = Math.min(lowest, P[3 * i + 1]); if (due(1)) yield;
    const at = []; for (const i of ends) if (P[3 * i + 1] > highest - 0.12 && Math.abs(P[3 * i]) < 0.12) at.push(P[3 * i], P[3 * i + 1], P[3 * i + 2]); const edge = new Cells(Float32Array.from(at), 0.05);
    for (let i = 0; i < n; i++) { if (!(i & 255) && due()) yield; const y = P[3 * i + 1]; hid[i] = (hem && y < lowest + hem + 0.01) || (neck && edge.some(P[3 * i], y, P[3 * i + 2], neck + COLLAR)) ? 0 : 1; }
}

function* edgeOf(k, cuts, over) {
    const low = cuts[k], n = low.n, { S, box } = low.stand, P = low.pos0, bare = new Uint8Array(n).fill(1), like = Int32Array.from({ length: n }, (_, i) => i); for (const [, c] of over) for (let i = 0; i < n; i++) if (c.t[i] >= 0) bare[i] = 0; if (due(1)) yield;

    for (let i = 0; i < n; i++) if (bare[i] && over.every(([, c]) => c.t[i] === -2)) bare[i] = 2; const go = []; for (let i = 0; i < n; i++) if (bare[i] === 1) go.push(i); for (let a = 0; a < go.length; a++) { if (!(a & 255) && due()) yield; const i = 3 * go[a]; for (let b = 0, c = box.find(P[i], P[i + 1], P[i + 2], 0.025); b < c; b++) { const m = FOUND[b]; if (bare[m] === 2 && apart(P, m, P[i], P[i + 1], P[i + 2]) < 6.25e-4) { bare[m] = 1; go.push(m); } } }

    const met = new Uint8Array(n); for (let i = 0; i < n; i++) {
        if (bare[i] !== 1 || met[i]) continue; const q = [i], lo = [9, 9, 9], hi = [-9, -9, -9]; met[i] = 1; for (let a = 0; a < q.length; a++) { if (!(a & 127) && due()) yield; const o = 3 * q[a]; for (let c = 0; c < 3; c++) { lo[c] = Math.min(lo[c], P[o + c]); hi[c] = Math.max(hi[c], P[o + c]); } for (let b = 0, c = box.find(P[o], P[o + 1], P[o + 2], 0.025); b < c; b++) { const m = FOUND[b]; if (bare[m] === 1 && !met[m] && apart(P, m, P[o], P[o + 1], P[o + 2]) < 6.25e-4) { met[m] = 1; q.push(m); } } }
        if (Math.max(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]) < HOLE) for (const m of q) bare[m] = 2;
    }
    const own = bare.slice(); for (let i = 0; i < n; i++) { if (!own[i]) continue; if (!(i & 255) && due()) yield; const r = own[i] === 2 ? 0.05 : LIKE; let d = r * r; for (let a = 0, b = box.find(P[3 * i], P[3 * i + 1], P[3 * i + 2], r); a < b; a++) { const m = FOUND[a]; if (own[m]) continue; const q = apart(P, m, P[3 * i], P[3 * i + 1], P[3 * i + 2]); if (q < d) { d = q; like[i] = m; } } if (like[i] !== i || own[i] === 2) bare[i] = 0; }

    const all = new Cells(S, 0.03), first = [], seeds = new Uint8Array(n); for (let i = 0; i < n; i++) { if (!(i & 255) && due()) yield; const x = S[3 * i], y = S[3 * i + 1], z = S[3 * i + 2]; if (bare[i]) { let by = false; for (let a = 0, b = all.find(x, y, z, 0.03); a < b; a++) { const m = FOUND[a]; if (!bare[m] && apart(S, m, x, y, z) < 9e-4) by = seeds[m] = true; } if (by) first.push(i); } }
    const inside = new Float32Array(n).fill(0.05), at = Float32Array.from(first.flatMap((i) => [S[3 * i], S[3 * i + 1], S[3 * i + 2]])), rim = new Cells(at, 0.05); for (let i = 0; i < n; i++) { if (!(i & 255) && due()) yield; if (bare[i]) { inside[i] = 0; continue; } const x = S[3 * i], y = S[3 * i + 1], z = S[3 * i + 2]; rim.closest(x, y, z, 0.05); inside[i] = Math.sqrt(rim.d); }

    for (const [j] of over) { const U = cuts[j].stand; for (const m of U.ends) { const x = U.S[3 * m], y = U.S[3 * m + 1], z = U.S[3 * m + 2]; for (let a = 0, b = all.find(x, y, z, 0.04); a < b; a++) { const i = FOUND[a]; if (!bare[i] && !seeds[i] && apart(S, i, x, y, z) < 0.0016) seeds[i] = 1; } } if (due(1)) yield; }
    const list = []; for (let i = 0; i < n; i++) if (seeds[i]) list.push(i); return { k, over, bare, like, inside, seeds: list, light: new Uint8Array(n), any: bare.some((b) => b) };
}

function* lightOn(r, cuts, room, L, base, q) {
    const { k, bare, like, light } = r, low = cuts[k], over = r.over.filter(([j]) => layerOf(cuts[j]) > 2 || LEGS.has(q)); if (!over.length) return; const P = low.pos0, n = low.n, asked = new Uint8Array(n), way = new Float32Array(n), queue = r.seeds.slice(), { box } = low.stand, at = posing(low, L, base, q), here = [0, 0, 0]; for (const i of queue) asked[i] = 1;
    for (const [j] of over) if (!room.has(j)) { const { round, band } = cuts[j].stand, S = new Float32Array(3 * cuts[j].n), f = posing(cuts[j], L, base, q); for (let a = 0; a < round.length; a++) { if (!(a & 511) && due()) yield; f(round[a], q3); S.set(q3, 3 * round[a]); } room.set(j, { S, f, box: new Cells(S, 0.04, (i) => band[i]) }); if (due(1)) yield; }
    for (let a = 0; a < queue.length; a++) {
        if (!(a & 31) && due()) yield; const i = queue[a], l = like[i], X = P[3 * i], Y = P[3 * i + 1], Z = P[3 * i + 2]; at(i, here); let under = false, room2 = 0;
        for (const [j, c] of over) { if (under || c.t[l] < 0) continue; const u = room.get(j), { F, band } = cuts[j].stand, e = c.t[l];

            if (!(band[F[e]] && band[F[e + 1]] && band[F[e + 2]])) { let d = 0; b3.fill(0); for (let v = 0; v < 3; v++) { u.f(F[e + v], q3); const s = v === 0 ? 1 - c.w[2 * l] - c.w[2 * l + 1] : c.w[2 * l + v - 1]; for (let o = 0; o < 3; o++) b3[o] += s * q3[o]; } for (let o = 0; o < 3; o++) d += (b3[o] - here[o]) ** 2; if (d < 0.9 * ROUND * ROUND) { under = true; room2 = Math.min(d, 0.0036); continue; } }
            if (nearest(cuts[j], cuts[j].stand, u.S, u.box, here[0], here[1], here[2], X, Y, Z, 0.06, null, cuts[j].stand.band) && !hit.aside) { under = true; room2 = hit.d; } }

        if (under && way[i] > LOOK * Math.sqrt(room2)) continue; light[i] = 1; for (let b = 0, c = box.find(X, Y, Z, 0.022); b < c; b++) { const m = FOUND[b]; const d = apart(P, m, X, Y, Z); if (!asked[m] && !bare[m] && d < 4.84e-4) { asked[m] = 1; way[m] = under ? way[i] + Math.sqrt(d) : 0; queue.push(m); } }
    }
}

const LIFT = POSES.flatMap((p, q) => (/^(overhead|leaning aside|forward 95)$/.test(p) ? [q] : []));
function* risesOver(up, legs, L, base) {
    const had = (up.rises ??= new Map()); if (had.has(legs)) return had.get(legs); if (!up.stand) return false; const rim = (c) => c.stand.ends.filter((i) => c.hangs.part[i] === 0), high = (c, i) => c.stand.S[3 * i + 1]; let edge = -9; for (const i of rim(legs)) edge = Math.max(edge, high(legs, i));
    const band = rim(legs).filter((i) => high(legs, i) > edge - 0.10), hem = rim(up).filter((i) => high(up, i) < edge - 0.02); let yes = false; if (hem.length) for (const q of LIFT) {
        if (due(1)) yield; const f = posing(up, L, base, q), g = posing(legs, L, base, q), at = new Float32Array(3 * band.length); band.forEach((i, a) => { g(i, q3); at.set(q3, 3 * a); }); let n = 0; for (const i of hem) { f(i, q3); let d = 9, y = 9; for (let a = 0; a < at.length; a += 3) { const r = (at[a] - q3[0]) ** 2 + (at[a + 2] - q3[2]) ** 2; if (r < d) { d = r; y = at[a + 1]; } } if (q3[1] > y + 0.005) n++; } if (n > 2) { yes = true; break; }
    } had.set(legs, yes); return yes;
}

function* given(r, cuts, neck) {
    const { k, light, bare } = r, low = cuts[k], n = low.n, { S, ends } = low.stand, { part } = low.hangs, under = cuts.slice(0, k).filter((c) => layerOf(c) === 2 && c.stand); if (layerOf(low) < 3) return;
    const hems = new Float32Array(ends.length * 3); ends.forEach((i, a) => hems.set([S[3 * i], S[3 * i + 1], S[3 * i + 2]], 3 * a)); const own = new Cells(hems, 0.05), which = (i) => (part[i] > 2 ? part[i] : upper(part[i], S[3 * i + 1], neck) ? 5 : 0), shows = new Set(); if (due(1)) yield; for (let i = 0; i < n; i++) if (bare[i] && !shows.has(which(i)) && own.some(S[3 * i], S[3 * i + 1], S[3 * i + 2], 0.08)) shows.add(which(i)); if (r.short) shows.add(0);
    for (let i = 0; i < n; i++) {
        if (!light[i] || shows.has(which(i))) continue; if (!(i & 63) && due()) yield; const x = S[3 * i], y = S[3 * i + 1], z = S[3 * i + 2]; if (!own.some(x, y, z, 0.20)) continue; if (upper(part[i], y, neck) || under.some((c) => c.stand.near.some(x, y, z, 0.06))) light[i] = 0;
    }
}

const upper = (part, y, neck) => part > 2 || y > neck[1] - 0.20;

function* skinUnder(cuts, each, body, L, base, key) {
    const { pos0: P, n, mesh } = body, { neck } = base, bits = new Uint8Array(cuts[0].bits.length), far = new Uint8Array(cuts[0].far.length), has = (b, v) => (b[v >> 3] >> (v & 7)) & 1;
    for (let k = 0; k < cuts.length; k++) {
        const { bare, hid } = each[k], c = cuts[k]; if (!bare) { for (let i = 0; i < bits.length; i++) { bits[i] |= c.bits[i]; far[i] |= c.far[i]; } continue; }
        const { pos0: Q, nrm0: N, stand: { end, wid } } = c, box = new Cells(Q, 0.03, (i) => !c.bound.inner[i]), edge = new Cells(Q, 0.05, (i) => end[wid[i]]); if (due(2)) yield;
        for (let v = 0; v < n; v++) {
            if (!(v & 127) && due()) yield; const own = has(c.bits, v), afar = has(c.far, v); if (own && layerOf(c) < 3) { bits[v >> 3] |= 1 << (v & 7); far[v >> 3] |= 1 << (v & 7); continue; } const x = P[3 * v], y = P[3 * v + 1], z = P[3 * v + 2]; const m = box.closest(x, y, z, 0.04);
            if (m >= 0 && hid[m] && layerOf(c) > 2 && upper(c.hangs.part[m], c.stand.S[3 * m + 1], neck)) continue; let off = own; if (!own && m >= 0 && !bare[m] && (x - Q[3 * m]) * N[3 * m] + (y - Q[3 * m + 1]) * N[3 * m + 1] + (z - Q[3 * m + 2]) * N[3 * m + 2] < 0.006) { const r = apart(neck, 0, x, y, z) < 0.0225 ? BARE.neck : BARE.waist; if (!edge.some(x, y, z, r)) off = 1; }
            if (off) bits[v >> 3] |= 1 << (v & 7); if (off || afar) far[v >> 3] |= 1 << (v & 7);
        }
    }
    for (const v of yield* bellyUnder(cuts, body, L, base, (v) => !has(bits, v))) { bits[v >> 3] |= 1 << (v & 7); far[v >> 3] |= 1 << (v & 7); }
    const seen = new Uint8Array(n), F = mesh.geometry.index.array; for (let t = 0; t < F.length; t += 3) if (!(has(bits, F[t]) && has(bits, F[t + 1]) && has(bits, F[t + 2]))) seen[F[t]] = seen[F[t + 1]] = seen[F[t + 2]] = 1; if (due(1)) yield;
    return { skin: { path: `under ${key.join(' < ')}`, bits, far }, bald: new Cells(P, 0.045, (v) => seen[v]) };
}

const STILL = new Set(POSES.flatMap((p, q) => (/crossed|forward 95/.test(p) ? [q] : [])));
function* bellyUnder(cuts, { pos0: P, n, mesh }, L, base, drawn) {
    const low = cuts.find((c) => layerOf(c) === 2 && c.stand), tops = cuts.filter((c) => layerOf(c) > 2 && c.stand); if (!low || !tops.length) return []; const U = [low, ...tops], waist = low.stand.ends.filter((i) => low.hangs.part[i] === 0), at = new Float32Array(3 * waist.length); waist.forEach((i, a) => { for (let c = 0; c < 3; c++) at[3 * a + c] = low.pos0[3 * i + c]; });
    const edge = new Cells(at, 0.06), ids = []; for (let v = 0; v < n; v++) { if (!(v & 255) && due()) yield; if (drawn(v) && edge.some(P[3 * v], P[3 * v + 1], P[3 * v + 2], 0.15)) ids.push(v); } if (!ids.length) return [];
    const { skinIndex: I, skinWeight: W } = mesh.geometry.attributes, j4 = new Uint16Array(4 * n), w4 = new Float32Array(4 * n), skin = { pos0: P, own: {}, hangs: { j4, w4 } }; for (const v of ids) { let t = 0; for (let c = 0; c < 4; c++) t += W.getComponent(v, c); for (let c = 0; c < 4; c++) { j4[4 * v + c] = I.getComponent(v, c); w4[4 * v + c] = W.getComponent(v, c) / (t || 1); } }
    const only = []; for (const c of U) { const f = new Uint8Array(c.n); for (let i = 0; i < c.n; i++) { if (!(i & 255) && due()) yield; if (c.stand.face(i) && c.hangs.part[i] < 3 && edge.some(c.pos0[3 * i], c.pos0[3 * i + 1], c.pos0[3 * i + 2], 0.30)) f[i] = 1; } only.push(f); }
    const light = new Uint8Array(n), here = [0, 0, 0]; for (let q = 0; q < L.many; q++) {
        if (STILL.has(q)) continue; const f = posing(skin, L, base, q), room = []; for (let k = 0; k < U.length; k++) { const S = new Float32Array(3 * U[k].n), g = posing(U[k], L, base, q), o = only[k]; for (let i = 0; i < U[k].n; i++) if (o[i]) { g(i, q3); S.set(q3, 3 * i); } room.push({ S, box: new Cells(S, 0.04, (i) => o[i]) }); if (due(1)) yield; }
        for (let a = 0; a < ids.length; a++) { if (!(a & 31) && due()) yield; const v = ids[a]; if (light[v]) continue; f(v, here); let under = false; for (let k = 0; k < U.length && !under; k++) under = nearest(U[k], U[k].stand, room[k].S, room[k].box, here[0], here[1], here[2], P[3 * v], P[3 * v + 1], P[3 * v + 2], 0.06, null, only[k]) && !hit.aside; if (!under) light[v] = 1; }
    }
    const open = new Cells(P, SPARE, (v) => light[v]); return ids.filter((v) => !open.some(P[3 * v], P[3 * v + 1], P[3 * v + 2], SPARE));
}

const bodies = new Map();
function* fleshUnder(cuts, { pos0: P, n, mesh }, L, base, bits) {
    if (!bodies.has(n)) {

        const { skinIndex, skinWeight } = mesh.geometry.attributes, F = mesh.geometry.index.array, wid = new Int32Array(n), id = new Map(), sides = new Map(); if (due(4)) yield; for (let i = 0; i < n; i++) { const k = Math.round(P[3 * i] * 1e5) * 4e10 + Math.round(P[3 * i + 1] * 1e5) * 2e5 + Math.round(P[3 * i + 2] * 1e5); let w = id.get(k); if (w === undefined) id.set(k, (w = i)); wid[i] = w; }
        for (let t = 0; t < F.length; t += 3) { if (!(t & 1023) && due()) yield; for (let c = 0; c < 3; c++) { const a = wid[F[t + c]], b = wid[F[t + (c + 1) % 3]]; if (a === b) continue; const k = a < b ? a * n + b : b * n + a; sides.set(k, (sides.get(k) ?? 0) + 1); } } const at = []; for (const [k, m] of sides) if (m === 1) for (const i of [Math.floor(k / n), k % n]) at.push(P[3 * i], P[3 * i + 1], P[3 * i + 2]);
        const skin = { n, pos0: P.slice(), nrm0: null, own: {}, skinIndex, skinWeight }; hangsOn(skin, base.bones); bodies.set(n, { skin, edge: new Cells(Float32Array.from(at), SEAM) }); if (due(1)) yield;
    }
    const { skin, edge } = bodies.get(n), at = posing(skin, L, base, 0), here = [0, 0, 0], ids = [], share = [], soft = (x) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); }, ends = cuts.map(({ stand: { S, ends: E } }) => { const Q = new Float32Array(3 * E.length); E.forEach((i, a) => { for (let c = 0; c < 3; c++) Q[3 * a + c] = S[3 * i + c]; }); return new Cells(Q, 0.04); });
    for (let v = 0; v < n; v++) {
        if (!(v & 63) && due()) yield; if ((bits[v >> 3] >> (v & 7)) & 1) continue; at(v, here); let w = 0, u = 0; const [x, y, z] = here, X = P[3 * v], Y = P[3 * v + 1], Z = P[3 * v + 2];
        for (let k = 0; k < cuts.length && u < 1; k++) { const U = cuts[k].stand; if (!nearest(cuts[k], U, U.S, U.near, x, y, z, X, Y, Z, 0.045) || hit.aside || hit.d > 0.002) continue; ends[k].closest(x, y, z, IN[1][1]); const d = Math.sqrt(ends[k].d), f = (q) => soft((d - IN[q][0]) / (IN[q][1] - IN[q][0])); w = Math.max(w, f(0)); u = Math.max(u, f(1)); }
        if (!(w > 0)) continue; edge.closest(X, Y, Z, SEAM); const s = soft(Math.sqrt(edge.d) / SEAM); if (s * w > 0.004) { ids.push(v); share.push(s * w, s * u); }
    }
    return ids.length ? { ids: Int32Array.from(ids), share: Float32Array.from(share), part: Int8Array.from(ids, (v) => skin.hangs.part[v]) } : null;
}
const ARM = ['upperarm_', 'lowerarm_', 'hand_'], LEG = ['thigh_', 'calf_', 'foot_'];

export function fleshOf(plan, body) {
    const f = plan?.flesh; if (!f) return null; const { rest, bones } = jointsOf(body), P = body.geometry.attributes.position, by = new Float32Array(f.ids.length), at = (n) => { const i = 3 * bones.findIndex((b) => b.name === n); return [rest[i], rest[i + 1], rest[i + 2]]; }, limbs = [null, ...[[LEG, 'L'], [LEG, 'R'], [ARM, 'L'], [ARM, 'R']].map(([l, s]) => l.map((n) => at(n + s)))];
    for (let k = 0; k < by.length; k++) {
        const v = f.ids[k], J = limbs[f.part[k]]; let half = 9; if (J) { const x = P.getX(v), y = P.getY(v), z = P.getZ(v); let d = 9; for (let q = 0; q < 2; q++) { const [a, b] = [J[q], J[q + 1]], u = b[0] - a[0], h = b[1] - a[1], r = b[2] - a[2], t = Math.min(1, Math.max(0, ((x - a[0]) * u + (y - a[1]) * h + (z - a[2]) * r) / (u * u + h * h + r * r || 1))); d = Math.min(d, Math.hypot(x - a[0] - t * u, y - a[1] - t * h, z - a[2] - t * r)); } half = d; }
        by[k] = f.share[2 * k] * Math.min(PRESS[0], LIMB[0] * half) + f.share[2 * k + 1] * Math.min(PRESS[1], LIMB[1] * half);
    } return { ids: f.ids, by };
}

function without(ix, points, hid) { const S = ix.array, k = []; for (let t = 0; t < S.length; t += 3) if (!(hid[S[t]] && hid[S[t + 1]] && hid[S[t + 2]])) k.push(S[t], S[t + 1], S[t + 2]); if (k.length === S.length) return ix; if (!k.length) k.push(S[0], S[0], S[0]); return new globalThis.THREE.BufferAttribute(points > 65535 ? Uint32Array.from(k) : Uint16Array.from(k), 1); }

function carry(g, need, sign, most4 = null) {
    const { cut } = g, { box } = cut.stand, P0 = cut.pos0, part = cut.hangs.part, n = cut.n, go = new Float32Array(n), P = g.r.pos.array, who = []; for (let j = 0; j < n; j++) if (need[j] > 0) who.push(j); if (!who.length) return 0; who.sort((a, b) => need[b] - need[a]); const most = need[who[0]];

    for (const j of who) {
        const s = need[j]; if (go[j] >= s) continue; const x = P0[3 * j], y = P0[3 * j + 1], z = P0[3 * j + 2], a = part[j], R = Math.max(HAND, FLAT + SLOPE * s), arm = a > 2 ? (a === 3 ? 1 : -1) : 0, X = sign > 0 ? arm * 3 * R : 0, Y = sign > 0 && !arm ? -3 * R : 0;
        for (let e = 0, m = box.find(x, y, z, R, X, Y); e < m; e++) { const i = FOUND[e]; if (go[i] >= s) continue; const b = part[i]; if (a && b && a !== b) continue; let u1 = P0[3 * i] - x, v1 = P0[3 * i + 1] - y; const w1 = P0[3 * i + 2] - z; if (sign > 0) { if (arm) { if (u1 * arm > 0) u1 *= 0.25; } else if (v1 < 0) v1 *= 0.25; } const d = Math.sqrt(u1 * u1 + v1 * v1 + w1 * w1); if (d >= R) continue; const u = Math.max(0, (d - FLAT) / (R - FLAT)), f = s * (1 - u * u) ** 2; if (f > go[i]) go[i] = f; }
    }

    const R = EVEN, even = new Float32Array(n); for (let i = 0; i < n; i++) { if (!(go[i] > 0)) continue; const x = P0[3 * i], y = P0[3 * i + 1], z = P0[3 * i + 2], a = part[i]; let t = 0, s = 0; for (let e = 0, q = box.find(x, y, z, R); e < q; e++) { const m = FOUND[e], b = part[m]; if (a && b && a !== b) continue; const d = apart(P0, m, x, y, z); if (d >= R * R) continue; const k = (1 - d / (R * R)) ** 2; t += k; s += k * go[m]; } even[i] = s / t; }
    for (let i = 0; i < n; i++) if (even[i] > 0) { const go4 = most4 ? Math.min(even[i], most4(i)) : even[i]; wayOut(cut, i, q3); for (let c = 0; c < 3; c++) P[3 * i + c] += sign * go4 * q3[c]; } return most;
}

function wayOut(cut, i, out) {
    const U = cut.stand, D = (U.D ??= new Float32Array(3 * cut.n)); if (!D[3 * i] && !D[3 * i + 1] && !D[3 * i + 2]) {
        const P = cut.pos0, A = U.area, x = P[3 * i], y = P[3 * i + 1], z = P[3 * i + 2], p = cut.hangs.part, own = p[i]; let a = 0, b = 0, c = 0; for (let e = 0, m = U.box.find(x, y, z, WIDE); e < m; e++) { const j = FOUND[e], d = apart(P, j, x, y, z); if (d >= WIDE * WIDE || (own && p[j] && p[j] !== own)) continue; const k = (1 - d / (WIDE * WIDE)) ** 2; a += k * A[3 * j]; b += k * A[3 * j + 1]; c += k * A[3 * j + 2]; } const l = Math.hypot(a, b, c) || 1; D[3 * i] = a / l; D[3 * i + 1] = b / l; D[3 * i + 2] = c / l || 1e-9;
    } out[0] = D[3 * i]; out[1] = D[3 * i + 1]; out[2] = D[3 * i + 2];
}
const a3 = [0, 0, 0], b3 = [0, 0, 0], n3 = [0, 0, 0];

function heights(low, up, w, piv, f) {
    const { t, w: s } = w.cover, F = up.cut.lists[0].array, P = low.r.pos.array, Q = up.r.pos.array, N = up.r.nrm.array, H = low.cut.hangs, K = up.cut.hangs;
    for (const i of w.points) {
        const o = 3 * i, e = t[i], v = s[2 * i], r = s[2 * i + 1]; hung(H, i, P[o], P[o + 1], P[o + 2], piv, false, a3); b3.fill(0); n3.fill(0);
        for (let c = 0; c < 3; c++) { const j = F[e + c], m = 3 * j, z = c === 0 ? 1 - v - r : c === 1 ? v : r; hung(K, j, Q[m], Q[m + 1], Q[m + 2], piv, false, q3); b3[0] += z * q3[0]; b3[1] += z * q3[1]; b3[2] += z * q3[2]; hung(K, j, N[m], N[m + 1], N[m + 2], piv, true, q3); n3[0] += z * q3[0]; n3[1] += z * q3[1]; n3[2] += z * q3[2]; }
        const l = Math.hypot(n3[0], n3[1], n3[2]) || 1; f(((a3[0] - b3[0]) * n3[0] + (a3[1] - b3[1]) * n3[1] + (a3[2] - b3[2]) * n3[2]) / l, i, F[e], F[e + 1], F[e + 2]);
    }
}

export function layered(worn, plan, body, b) {
    if (worn.length < 2) return; const { piv } = jointsOf(body);
    for (let u = 1; u < worn.length; u++) {
        const g = worn[u], need = new Float32Array(g.cut.n); let hits = false;
        for (let k = 0; k < u; k++) {
            const w = plan.each[k].wishes.find((x) => x.by === u), low = worn[k]; if (!w) continue;

            const right = g.cut.own.hung?.includes(low.cut.own.kind) ? w.cover.high : null, gap = right ? (i) => Math.min(GAP, -right[i] - 0.001) : () => GAP;

            if (layerOf(low.cut) > 2) {
                const give = new Float32Array(low.cut.n), clear = new Float32Array(low.cut.n).fill(9); let some = false; for (let m = 0; m < k; m++) { const v = plan.each[m].wishes.find((x) => x.by === k); if (v) heights(worn[m], low, v, piv, (h, _, a, b, c) => { const d = -h - GAP; if (d < clear[a]) clear[a] = d; if (d < clear[b]) clear[b] = d; if (d < clear[c]) clear[c] = d; }); }
                const most4 = (i) => Math.max(0, Math.min(clear[i], depth(low, i, b, plan.skin.bits))); heights(low, g, w, piv, (h, i) => { const d = Math.min(h + gap(i), most4(i)); if (d > 0) { give[i] = d; some = true; } }); if (some && carry(low, give, -1, most4) > 0) settled(low);
            }
            heights(low, g, w, piv, (h, i, a, b, c) => { const d = h + gap(i); if (d > 0) { hits = true; if (d > need[a]) need[a] = d; if (d > need[b]) need[b] = d; if (d > need[c]) need[c] = d; } });
        }
        if (hits && carry(g, need, 1) > 0) settled(g);
    }
}

function depth(g, i, b, bits) { const v = g.idx[g.K * i]; if (v < 0) return 0.03; const P = g.r.pos.array, B = b.pos.array, N = b.nrm.array; return Math.max(0, (P[3 * i] - B[3 * v]) * N[3 * v] + (P[3 * i + 1] - B[3 * v + 1]) * N[3 * v + 1] + (P[3 * i + 2] - B[3 * v + 2]) * N[3 * v + 2] + ((bits[v >> 3] >> (v & 7)) & 1 ? 0.012 : 0.002)); }
const settled = (g) => { g.r.pos.needsUpdate = true; g.r.moved = true; g.carrier.apply(true); g.r.geo.boundingBox = g.r.geo.boundingSphere = null; };

let After = null;
export function afterJoints(T, rule) {
    After ??= class extends T.Node { static get type() { return 'AfterJoints'; } constructor(rule) { super('vec3'); this.rule = rule; } setup() { T.positionLocal.assign(this.rule); return T.positionLocal; } };
    return T.nodeObject(new After(rule));
}

const lapIn = (T, C) => (C.lap ??= [0, 1].map(() => T.uniform(new T.Vector4(0, 0, 0, 0))));

export function offThighs(T, C, p, low) {
    const { Fn, float, mix, step, attribute } = T, high = Fn((_, builder) => (builder.hasGeometryAttribute('_sink') ? attribute('_sink', 'vec2').y : float(0)))().toVar();
    lapIn(T, C).forEach((W, k) => {
        const a = C[2 * k], b = C[2 * k + 1], ba = b.xyz.sub(a.xyz).toVar(), t = p.sub(a.xyz).dot(ba).div(ba.dot(ba).max(1e-6)).clamp(0, 1).toVar(), v = p.sub(a.xyz.add(ba.mul(t))).toVar(), r = mix(a.w, b.w, t).add(high).toVar(), d2 = v.dot(v).toVar(), x = v.add(W.xyz.mul(r)).toVar(), g = x.div(x.length().max(1e-5)).toVar(), m = v.dot(g).toVar();
        const go = m.mul(m).sub(d2).add(r.mul(r)).max(0).sqrt().sub(m).mul(step(d2, r.mul(r))).mul(low).toVar(), lie = go.mul(g.dot(W.xyz.div(W.xyz.length().max(1e-5))).max(0)).mul(W.w).toVar(); p.addAssign(g.mul(go)); p.addAssign(ba.div(ba.length().max(1e-5)).mul(lie));
    });
}

function offThigh(C, laps, P, q, w, high) {
    for (let k = 0; k < 2; k++) {
        const a = C[2 * k], b = C[2 * k + 1], W = laps[k], bx = b.x - a.x, by = b.y - a.y, bz = b.z - a.z, t = Math.min(1, Math.max(0, ((P[q] - a.x) * bx + (P[q + 1] - a.y) * by + (P[q + 2] - a.z) * bz) / Math.max(1e-6, bx * bx + by * by + bz * bz))), x = P[q] - a.x - bx * t, y = P[q + 1] - a.y - by * t, z = P[q + 2] - a.z - bz * t, r = a.w + (b.w - a.w) * t + high, d = Math.max(1e-5, Math.hypot(x, y, z)); if (d >= r) continue;
        const e = Math.hypot(W.x, W.y, W.z); if (!e) { const s = ((r - d) * w) / d; P[q] += x * s; P[q + 1] += y * s; P[q + 2] += z * s; continue; }
        const X = x + W.x * r, Y = y + W.y * r, Z = z + W.z * r, l = Math.max(1e-5, Math.hypot(X, Y, Z)), m = (x * X + y * Y + z * Z) / l, go = (Math.sqrt(Math.max(0, m * m - d * d + r * r)) - m) * w, lie = (go * Math.max(0, (X * W.x + Y * W.y + Z * W.z) / (l * e)) * W.w) / (Math.hypot(bx, by, bz) || 1); P[q] += (X * go) / l + bx * lie; P[q + 1] += (Y * go) / l + by * lie; P[q + 2] += (Z * go) / l + bz * lie;
    }
}

export function pushedByLap(mesh, P) { const U = mesh.material.userData.garment.uniforms.thighs, C = U.map((u) => u.value), laps = U.lap.map((u) => u.value), { _pit: pit, _sink: s } = mesh.geometry.attributes; for (let i = 0; i < pit.count; i++) { const w = pit.getZ(i); if (w > 0) offThigh(C, laps, P, 3 * i, w, s ? s.getY(i) : 0); } return P; }

export function layDown(C, E) {
    if (!C.lap) return; if (!E) { for (const W of C.lap) W.value.set(0, 0, 0, 0); return; } const s = Math.hypot(E[4], E[5], E[6]) || 1, u = E[4] / s, v = E[5] / s, w = E[6] / s;
    C.lap.forEach((W, k) => { const a = C[2 * k].value, b = C[2 * k + 1].value; let x = b.x - a.x, y = b.y - a.y, z = b.z - a.z; const l = Math.hypot(x, y, z) || 1; x /= l; y /= l; z /= l;

        const c = u * x + v * y + w * z, t = Math.min(1, Math.max(0, (c + 0.1) / 0.45)); W.value.set(u - c * x, v - c * y, w - c * z, (Math.sqrt(Math.max(0, 1 - c * c)) / Math.max(0.2, 1 - c)) * (1 - 0.6 * t * t * (3 - 2 * t))); });
}

function* highOf(cut) {
    const U = cut.stand; if (U.high !== undefined) return U.high; const { pos0: P, n, pit } = cut, F = cut.lists[0].array, CELL = 0.025, LONG = 0.045, of = (x) => Math.floor(x / CELL), key = (a, b, c) => (a + 512) * 1048576 + (b + 512) * 1024 + c + 512, tris = new Map(), ids = []; for (let i = 0; i < n; i++) if (pit.getZ(i) > 0) ids.push(i); if (!ids.length) return (U.high = null); if (due(1)) yield;
    for (let t = 0; t < F.length; t += 3) {
        if (!(t & 255) && due()) yield; const [i, j, k] = [F[t], F[t + 1], F[t + 2]]; if (!(pit.getZ(i) > 0 || pit.getZ(j) > 0 || pit.getZ(k) > 0)) continue; const lo = [0, 1, 2].map((c) => of(Math.min(P[3 * i + c], P[3 * j + c], P[3 * k + c]))), hi = [0, 1, 2].map((c) => of(Math.max(P[3 * i + c], P[3 * j + c], P[3 * k + c])));
        for (let a = lo[0]; a <= hi[0]; a++) for (let b = lo[1]; b <= hi[1]; b++) for (let c = lo[2]; c <= hi[2]; c++) { const q = key(a, b, c), l = tris.get(q); if (l) l.push(t); else tris.set(q, [t]); }
    }
    const high = new Float32Array(n), met = new Int32Array(F.length / 3).fill(-1); let any = false; for (let e = 0; e < ids.length; e++) {
        if (!(e & 15) && due()) yield; const i = ids[e], x = P[3 * i], y = P[3 * i + 1], z = P[3 * i + 2]; wayOut(cut, i, q3); const a = -q3[0], b = -q3[1], c = -q3[2]; let far = 0;
        for (let s = 0; s <= LONG; s += CELL / 2) for (const t of tris.get(key(of(x + s * a), of(y + s * b), of(z + s * c))) ?? []) {
            if (met[t / 3] === i) continue; met[t / 3] = i; const p = 3 * F[t], q = 3 * F[t + 1], r = 3 * F[t + 2], ex = P[q] - P[p], ey = P[q + 1] - P[p + 1], ez = P[q + 2] - P[p + 2], fx = P[r] - P[p], fy = P[r + 1] - P[p + 1], fz = P[r + 2] - P[p + 2], hx = b * fz - c * fy, hy = c * fx - a * fz, hz = a * fy - b * fx, det = ex * hx + ey * hy + ez * hz; if (Math.abs(det) < 1e-12) continue;
            const sx = x - P[p], sy = y - P[p + 1], sz = z - P[p + 2], u = (sx * hx + sy * hy + sz * hz) / det; if (u < 0 || u > 1) continue; const gx = sy * ez - sz * ey, gy = sz * ex - sx * ez, gz = sx * ey - sy * ex, v = (a * gx + b * gy + c * gz) / det; if (v < 0 || u + v > 1) continue; const w = (fx * gx + fy * gy + fz * gz) / det; if (w > 0.0003 && w < LONG && w > far) far = w;
        } if (far > 0) { high[i] = far; any = true; }
    } return (U.high = any ? high : null);
}

const DIRS = 24, ROWS = 14, AIR = 0.002, WAIST = { rows: [0.004, 0.03, 0.06, 0.10, 0.15, 0.21], own: [0, 0.03, 0.06, 0.10, 0.14, 0.18, 0.23, 0.28, 0.33, 0.38], over: 0.045, deep: [0.085, 0.115], more: [0.6, 0.009] }, SHOE = { rows: [0.01, 0.12, 0.28, 0.48, 0.72, 0.97], own: [0, 0.015, 0.03, 0.05, 0.07, 0.09, 0.115, 0.14, 0.17, 0.21], over: 0.045, deep: [0.055, 0.085], more: [0, 0] };
const ringIn = (T) => ({ on: T.uniform(0), mid: T.uniform(new T.Vector2(0, 0.02)), high: T.uniform(new T.Vector2(1, 0.02)), back: T.uniform(new T.Matrix4()), fore: T.uniform(new T.Matrix4()), push: T.uniformArray(Array.from({ length: DIRS * ROWS }, () => new T.Vector4()), 'vec4') });

export const waistIn = (T, C) => (lapIn(T, C), (C.waist ??= ringIn(T)));

function held(T, W, p, share) {
    const { vec4, int, float, mix, atan } = T, q = W.back.mul(vec4(p, 1)).xyz.toVar(), x = q.x.sub(W.mid.x).toVar(), z = q.z.sub(W.mid.y).toVar(), r = x.mul(x).add(z.mul(z)).sqrt().max(1e-4), a = atan(x, z).div(2 * Math.PI).add(1).fract().mul(DIRS).toVar(), k = a.floor().min(DIRS - 1).toVar(), h = W.high.x.sub(q.y).div(W.high.y).toVar(), j = h.floor().clamp(0, ROWS - 2).toVar();
    const c = W.push.element(int(k.mul(ROWS).add(j))).toVar(), v = h.sub(j).clamp(0, 1), go = mix(mix(c.x, c.y, v), mix(c.z, c.w, v), a.sub(k)).mul(T.step(1e-4, W.on)).mul(share).div(r); p.addAssign(W.fore.mul(vec4(x.mul(go), float(0), z.mul(go), 0)).xyz);
}

export function overWaist(T, C, p) { const W = waistIn(T, C); held(T, W, p, T.smoothstep(W.on, W.on.add(0.05), T.positionGeometry.x.abs()).oneMinus()); }

export function overShoes(T, U) {
    const R = (U.shoes ??= [ringIn(T), ringIn(T)]), { Fn, positionLocal, positionPrevious, positionGeometry: g, smoothstep, step } = T;
    return afterJoints(T, Fn((_, builder) => {
        const p = positionLocal.toVar(), low = smoothstep(0.34, 0.42, g.y).oneMinus(), left = step(0, g.x); held(T, R[0], p, low.mul(left)); held(T, R[1], p, low.mul(left.oneMinus()));

        if (builder.needsPreviousData?.()) positionPrevious.assign(positionPrevious.add(p.sub(positionLocal))); return p;
    })());
}

export function pushedByRings(mesh, P) {
    const U = mesh.material.userData.garment.uniforms, g = mesh.geometry.attributes.position, step = (a, c, x) => { const t = Math.min(1, Math.max(0, (x - a) / (c - a))); return t * t * (3 - 2 * t); };
    for (const [W, share] of [[U.thighs?.waist, (i) => 1 - step(U.thighs.waist.on.value, U.thighs.waist.on.value + 0.05, Math.abs(g.getX(i)))], ...(U.shoes ?? []).map((W, s) => [W, (i) => ((g.getX(i) >= 0) === (s === 0) ? 1 - step(0.34, 0.42, g.getY(i)) : 0)])]) {
        if (!W?.on.value) continue; const b = W.back.value.elements, f = W.fore.value.elements, R = W.push.array, { x: mx, y: mz } = W.mid.value, { x: high, y: tall } = W.high.value;
        for (let i = 0; i < P.length; i += 3) {
            const s = share(i / 3); if (!s) continue; const X = P[i], Y = P[i + 1], Z = P[i + 2], x = b[0] * X + b[4] * Y + b[8] * Z + b[12] - mx, y = b[1] * X + b[5] * Y + b[9] * Z + b[13], z = b[2] * X + b[6] * Y + b[10] * Z + b[14] - mz, h = (high - y) / tall; if (h <= 0 || h >= ROWS - 1) continue;
            const a = ((Math.atan2(x, z) / (2 * Math.PI) + 1) % 1) * DIRS, k = Math.min(DIRS - 1, Math.floor(a)), j = Math.min(ROWS - 2, Math.floor(h)), v = h - j, c = R[k * ROWS + j], e = c.x + (c.y - c.x) * v, go = ((e + (c.z + (c.w - c.z) * v - e) * (a - k)) * s) / Math.max(1e-4, Math.hypot(x, z)); if (!go) continue; P[i] += (f[0] * x + f[8] * z) * go; P[i + 1] += (f[1] * x + f[9] * z) * go; P[i + 2] += (f[2] * x + f[10] * z) * go;
        } }
    return P;
}

function outline(cut, list, [mx, mz], sign, heights) {
    const P = cut.pos0, of = list.map((i) => [i, ((Math.atan2(P[3 * i] - mx, P[3 * i + 2] - mz) / (2 * Math.PI) + 1) % 1) * DIRS, P[3 * i + 1], Math.hypot(P[3 * i] - mx, P[3 * i + 2] - mz)]), many = heights(1, 0).length, ids = new Int32Array(DIRS * many).fill(-1);
    for (let k = 0; k < DIRS; k++) {
        const beside = (a) => { const d = Math.abs(a - k); return Math.min(d, DIRS - d); }, near = of.filter(([, a]) => beside(a) < 0.62); if (!near.length) continue; let top = -9, low = 9; for (const [, , y] of near) { top = Math.max(top, y); low = Math.min(low, y); } let was = -1;

        heights(top, low).forEach(([y, half], j) => { let b = -1; for (const w of [0.3, 0.62]) { let r = sign > 0 ? -1 : 9; for (const [i, a, h, d] of near) if (Math.abs(h - y) < half && beside(a) < w && sign * d > sign * r) { r = d; b = i; } if (b >= 0) break; } if (b < 0) b = was; ids[k * many + j] = was = b; });
        for (let j = many - 2; j >= 0; j--) if (ids[k * many + j] < 0) ids[k * many + j] = ids[k * many + j + 1];
    }

    for (let turn = 0; turn < 3; turn++) for (let k = 0; k < DIRS; k++) if (ids[k * many] < 0) for (let j = 0; j < many; j++) ids[k * many + j] = ids[((k + 1) % DIRS) * many + j]; if (ids.some((i) => i < 0)) return null;
    const shapes = (cut.morph?.position ?? []).map((a) => { const o = new Float32Array(3 * ids.length); let any = false; ids.forEach((i, k) => { for (let c = 0; c < 3; c++) if ((o[3 * k + c] = a.getComponent(i, c))) any = true; }); return any ? o : null; }); return { ids, shapes, many };
}

function waistOf(cut) {
    if (cut.waist !== undefined) return cut.waist; const { pos0: P, n } = cut, { face } = cut.stand, { part } = cut.hangs, trunk = []; let hi = -9; for (let i = 0; i < n; i++) if (face(i) && part[i] === 0) { trunk.push(i); hi = Math.max(hi, P[3 * i + 1]); } if (trunk.length < 100) return (cut.waist = null);
    let lo = 9, up = -9; for (const i of trunk) if (P[3 * i + 1] > hi - 0.05) { lo = Math.min(lo, P[3 * i + 2]); up = Math.max(up, P[3 * i + 2]); } const mid = [0, (lo + up) / 2], legs = []; for (let i = 0; i < n; i++) if (face(i) && (part[i] === 1 || part[i] === 2) && P[3 * i + 1] > hi - 0.30) legs.push(i); const r = outline(cut, trunk, mid, 1, (top) => WAIST.rows.map((d, j) => [top - d, j < 2 ? 0.014 : j < 4 ? 0.019 : 0.025])); return (cut.waist = r && { ...r, mid, seat: legs.length < 60 ? null : outline(cut, legs, mid, 1, (top) => [0.004, 0.03, 0.06, 0.10, 0.14].map((d, j) => [top - d, j < 2 ? 0.014 : 0.019])) });
}

function shoesOf(cut, mids) {
    if (cut.shoe !== undefined) return cut.shoe; const { n } = cut, { face } = cut.stand, { part } = cut.hangs, two = [1, 2].map((s) => { const l = []; for (let i = 0; i < n; i++) if (face(i) && part[i] === s) l.push(i); return l.length < 60 ? null : outline(cut, l, mids[s - 1], 1, (top) => SHOE.rows.map((d) => [top - d * (top + 0.012), Math.max(0.005, 0.11 * (top + 0.012))])); }); return (cut.shoe = two[0] && two[1] ? two : null);
}

function insideOf(cut, key, mid, own, may) { const had = (cut.insides ??= {}); if (had[key] !== undefined) return had[key]; const l = []; for (let i = 0; i < cut.n; i++) if (may(i)) l.push(i); return (had[key] = l.length < 40 ? null : outline(cut, l, mid, -1, (_, low) => own.map((d, j) => [low + d, j < 2 ? 0.012 : 0.018]).reverse())); }

function flankOf(cut, mid, e) { if (!e || e.flank !== undefined) return e?.flank ?? null; const { face } = cut.stand, { part } = cut.hangs, drawn = new Uint8Array(cut.n), l = []; for (const i of e.lists[0].array) drawn[i] = 1; for (let i = 0; i < cut.n; i++) if (drawn[i] && face(i) && part[i] < 3) l.push(i); return (e.flank = l.length < 60 ? null : outline(cut, l, mid, 1, (_, low) => WAIST.own.slice(0, 8).map((d, j) => [low + d, j < 2 ? 0.012 : 0.018]).reverse())); }

function ring(lows, up, U, W, frame, mid, kind, tops = 0) {
    const T = globalThis.THREE, [low, L] = lows[0], sk = low.mesh.skeleton, air = AIR + 0.004 * tops, sides = [...lows, [up, U]].map(([g, o]) => { const { j4, w4 } = g.cut.hangs, used = [...new Set([...o.ids].flatMap((i) => [0, 1, 2, 3].filter((c) => w4[4 * i + c] > 0).map((c) => j4[4 * i + c])))], inf = g.mesh.morphTargetInfluences ?? []; return { g, ...o, own: g.mesh.material.userData.garment.uniforms.thighs, pit: g.cut.pit, j4, w4, used, inf, was: new Float64Array(12 * used.length + inf.length), at: new Float32Array(3 * o.ids.length), far: new Float32Array(o.ids.length), high: new Float32Array(o.ids.length) }; });
    const M = new Float64Array(12 * sk.bones.length), A = new T.Matrix4(), back = new T.Matrix4(), I = new T.Matrix4(), p4 = new T.Vector3(), G = new Float32Array(DIRS * ROWS), E = new Float32Array(DIRS * ROWS), D = new Float32Array(DIRS * ROWS), rest = lows.map(() => new Float32Array(DIRS * ROWS)); let first = true;

    const chain = new Map(), climb = (o) => { if (!o || chain.has(o)) return chain.get(o) ?? 0; const d = climb(o.parent) + 1; chain.set(o, d); return d; }; for (const j of [frame, ...sides.flatMap((s) => s.used)]) climb(sk.bones[j]); const nodes = [...chain].sort((a, b) => a[1] - b[1]).map(([o]) => o);

    const place = (s, still) => {
        const { ids, shapes, j4, w4, at, inf } = s, P = s.g.r.pos.array, on = []; if (!still) for (let h = 0; h < inf.length; h++) if (Math.abs(inf[h]) > 1e-4 && shapes[h]) on.push(h);
        for (let k = 0; k < ids.length; k++) {
            const i = ids[k]; let x = P[3 * i], y = P[3 * i + 1], z = P[3 * i + 2]; if (!still) { for (const h of on) { const w = inf[h], a = shapes[h]; x += w * a[3 * k]; y += w * a[3 * k + 1]; z += w * a[3 * k + 2]; } let u = 0, v = 0, q = 0; for (let c = 4 * i; c < 4 * i + 4; c++) { const w = w4[c]; if (!w) continue; const e = 12 * j4[c]; u += w * (M[e] * x + M[e + 1] * y + M[e + 2] * z + M[e + 3]); v += w * (M[e + 4] * x + M[e + 5] * y + M[e + 6] * z + M[e + 7]); q += w * (M[e + 8] * x + M[e + 9] * y + M[e + 10] * z + M[e + 11]); } x = u; y = v; z = q; }
            at[3 * k] = x - mid[0]; at[3 * k + 1] = y; at[3 * k + 2] = z - mid[1];
        }
    };

    const c4 = [0, 1, 2, 3].map(() => new T.Vector4()), l4 = [0, 1].map(() => new T.Vector4()), thighs = (s) => { const e = W.back.value.elements, { ids, at, own, pit } = s; own.slice(0, 4).forEach((u, k) => { const c = u.value; p4.set(c.x, c.y, c.z).applyMatrix4(W.back.value); c4[k].set(p4.x - mid[0], p4.y, p4.z - mid[1], c.w); }); own.lap.forEach((u, k) => { const { x, y, z, w } = u.value; l4[k].set(e[0] * x + e[4] * y + e[8] * z, e[1] * x + e[5] * y + e[9] * z, e[2] * x + e[6] * y + e[10] * z, w); }); for (let k = 0; k < ids.length; k++) { const w = pit.getZ(ids[k]); if (w > 0) offThigh(c4, l4, at, 3 * k, w, 0); } };

    const oval = kind === WAIST ? (() => { let x = 0, z = 0; const P = low.r.pos.array; for (const i of L.ids) { x = Math.max(x, Math.abs(P[3 * i] - mid[0])); z = Math.max(z, Math.abs(P[3 * i + 2] - mid[1])); } return [x || 1, z || 1]; })() : [1, 1], far = (x, z) => Math.hypot(x / oval[0], z / oval[1]), wide = Float32Array.from({ length: DIRS }, (_, k) => { const a = (k / DIRS) * 2 * Math.PI; return 1 / Math.hypot(Math.sin(a) / oval[0], Math.cos(a) / oval[1]); });

    const turn = new Float32Array(DIRS), wideR = new Float32Array(DIRS), cut = (s, out) => { const { at, many } = s; for (let j = 0; j < many; j++) { for (let k = 0; k < DIRS; k++) { const o = 3 * (k * many + j); turn[k] = (Math.atan2(at[o], at[o + 2]) / (2 * Math.PI)) * DIRS; wideR[k] = far(at[o], at[o + 2]); s.far[k * many + j] = -1; }
        for (let k = 0; k < DIRS; k++) { const n = (k + 1) % DIRS; let a = turn[k], b = turn[n]; b -= DIRS * Math.round((b - a) / DIRS); let p = k, q = n; if (b < a) { [a, b] = [b, a]; [p, q] = [n, k]; } for (let e = Math.ceil(a - 1e-6); e <= b + 1e-6; e++) { const t = b - a > 1e-6 ? (e - a) / (b - a) : 0, r = wideR[p] * (1 - t) + wideR[q] * t, c = (((e % DIRS) + DIRS) % DIRS) * many + j; if (s.far[c] < 0 || (out ? r > s.far[c] : r < s.far[c])) { s.far[c] = r; s.high[c] = at[3 * (p * many + j) + 1] * (1 - t) + at[3 * (q * many + j) + 1] * t; } } }
        for (let k = 0; k < DIRS; k++) if (s.far[k * many + j] < 0) { s.far[k * many + j] = wideR[k]; s.high[k * many + j] = at[3 * (k * many + j) + 1]; } } };
    const line = (s, k, y, lowest) => { const { far: f, high: h, many } = s, b = k * many; let r = 0; for (let j = 0; j < many; j++) { const o = b + j; if (h[o] <= y || j === many - 1) { r = f[o]; if (j && h[o] < y) { const q = o - 1, t = Math.min(1, Math.max(0, (h[q] - y) / Math.max(1e-4, h[q] - h[o]))); r = f[q] * (1 - t) + r * t; } if (lowest && h[o] > y) lowest.v = h[o] - y; return r; } } return r; }, under = { v: 0 }, soft = (x) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); };
    const inside = new Float32Array(DIRS * ROWS), within = (high, tall) => { const b = sides[lows.length]; sides.forEach((s) => cut(s, s !== b)); for (let k = 0; k < DIRS; k++) for (let j = 0; j < ROWS; j++) inside[k * ROWS + j] = line(b, k, high - j * tall, null); }, depths = (out, l, high, tall) => { const a = sides[l]; for (let k = 0; k < DIRS; k++) { const top = a.high[k * a.many]; for (let j = 0; j < ROWS; j++) { const y = high - j * tall; under.v = 0; const d = (line(a, k, Math.min(y, top), under) - inside[k * ROWS + j]) * wide[k] + air; out[k * ROWS + j] = d <= 0 ? d : d * (1 - soft((y - top - 0.004) / kind.over)) * (1 - soft((under.v - 0.01) / 0.04)); } } };

    let top = -9, end = 9; for (const [g, o] of lows) { const P = g.r.pos.array; for (const i of o.ids) { top = Math.max(top, P[3 * i + 1]); end = Math.min(end, P[3 * i + 1]); } } const room = kind === WAIST ? 0.02 : 0.05, tall = (top + kind.over + room - end + 0.03) / (ROWS - 1); W.on.value = kind === WAIST ? 0.05 + Math.max(...Array.from(U.ids, (i) => Math.abs(up.r.pos.getX(i)))) : 9; W.mid.value.set(...mid); W.high.value.set(top + kind.over + room, tall); const table = W.push.array;
    for (const s of sides) place(s, true); within(top + kind.over + room, tall); rest.forEach((r, l) => { depths(r, l, top + kind.over + room, tall); for (let k = 0; k < r.length; k++) r[k] = Math.max(0, r[k]); });
    return () => {
        for (const o of nodes) o.updateWorldMatrix(false, false); up.mesh.updateWorldMatrix(true, false); I.copy(up.mesh.matrixWorld).invert(); A.multiplyMatrices(sk.bones[frame].matrixWorld, sk.boneInverses[frame]); back.copy(A).invert(); W.fore.value.multiplyMatrices(I, A); W.back.value.copy(W.fore.value).invert();

        let still = !first; for (const s of sides) { let o = 0; for (const j of s.used) { const e = A.multiplyMatrices(sk.bones[j].matrixWorld, sk.boneInverses[j]).premultiply(back).elements; for (let a = 0; a < 3; a++) for (let c = 0; c < 4; c++, o++) { const x = e[4 * c + a]; if (Math.abs(x - s.was[o]) > 2e-6) still = false; s.was[o] = M[12 * j + 4 * a + c] = x; } } for (let k = 0; k < s.inf.length; k++, o++) { if (Math.abs(s.inf[k] - s.was[o]) > 1e-5) still = false; s.was[o] = s.inf[k]; } } if (still) return; first = false;
        for (const s of sides) { place(s); if (s.own?.lap) thighs(s); } within(W.high.value.x, tall); let any = false; G.fill(0);
        for (let l = 0; l < lows.length; l++) { depths(D, l, W.high.value.x, tall); const r = rest[l]; for (let c = 0; c < G.length; c++) { const d = D[c] - r[c], j = c % ROWS; if (!(d > 0) || !j || j === ROWS - 1) continue; const g = (d + Math.min(kind.more[1], kind.more[0] * d)) * (1 - soft((d - kind.deep[0]) / (kind.deep[1] - kind.deep[0]))); if (g > G[c]) { G[c] = g; any = true; } } }

        if (any) for (let t = 0; t < 3; t++) { for (let k = 0; k < DIRS; k++) { const l = ((k + DIRS - 1) % DIRS) * ROWS, r = ((k + 1) % DIRS) * ROWS, m = k * ROWS; for (let j = 1; j < ROWS - 1; j++) E[m + j] = Math.max(G[m + j], 0.25 * (G[l + j] + G[r + j] + G[m + j - 1] + G[m + j + 1])); } G.set(E); }
        for (let k = 0; k < DIRS; k++) { const m = k * ROWS, r = ((k + 1) % DIRS) * ROWS; for (let j = 0; j < ROWS; j++) { const n = Math.min(ROWS - 1, j + 1); table[m + j].set(G[m + j], G[m + n], G[r + j], G[r + n]); } }
    };
}

export function hemsOver(worn, mesh, base, plan = null) {
    const uniforms = (g) => g.mesh.material.userData.garment.uniforms, legs = worn.find((g) => layerOf(g.cut) === 2 && !g.cut.skirt), shoe = worn.find((g) => layerOf(g.cut) === 1), all = []; for (const g of worn) for (const w of [uniforms(g).thighs?.waist, ...(uniforms(g).shoes ?? [])]) if (w) w.on.value = 0; if (!legs?.cut.stand) return null;
    const joint = (n) => mesh.skeleton.bones.findIndex((b) => b.name === n), here = jointsOf(mesh).rest, mid = (rest, n) => { const i = 3 * joint(n); return [rest[i], rest[i + 2]]; }, W = waistOf(legs.cut);
    if (W) for (const g of worn) { const w = uniforms(g).thighs?.waist, { part } = g.cut.hangs ?? {}; if (layerOf(g.cut) < 3 || !w || !part) continue; const U = insideOf(g.cut, 'waist', W.mid, WAIST.own, (i) => part[i] < 3); if (!U) continue;

        const lows = [[legs, W]]; if (W.seat) lows.push([legs, W.seat]); let tops = 0; for (const t of worn) if (layerOf(t.cut) > 2 && layerOf(t.cut) < layerOf(g.cut) && t.cut.stand) { const F = flankOf(t.cut, W.mid, plan?.each[worn.indexOf(t)]); if (F) { lows.push([t, F]); tops++; } } all.push(ring(lows, g, U, w, joint('pelvis'), W.mid, WAIST, tops)); }
    const feet = ['foot_L', 'foot_R'], two = uniforms(legs).shoes, S = two && shoe?.cut.stand ? shoesOf(shoe.cut, feet.map((n) => mid(base.rest, n))) : null; if (S) feet.forEach((n, k) => { const { part } = legs.cut.hangs, U = insideOf(legs.cut, n, mid(base.rest, n), SHOE.own, (i) => part[i] === k + 1 && legs.cut.pos0[3 * i + 1] < 0.45); if (U) all.push(ring([[shoe, S[k]]], legs, U, two[k], joint(k ? 'calf_R' : 'calf_L'), mid(here, n), SHOE)); });
    return all.length ? () => { for (const f of all) f(); } : null;
}
