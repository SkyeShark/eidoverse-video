import { due, through, fixed, roomFor, Tables } from './human_slices.js';
import { NEARER } from './human_clothes.js';

const GAP = 0.0035, ROUND_GAP = 0.0015;
const EASE = 0.32;
const NODE = 0.016;
const STAND = 76 / 57.29578;
const WIDE = 0.018, BOW = 1 / 0.12;
const UP = 0.13, DOWN = 0.055;
const MOST = 0.022;
const PUSHBACK = 0.0045;
const rows = (a, k) => { if (!a.isInterleavedBufferAttribute && !a.normalized && a.itemSize === k) return a.array; const o = new Float32Array(a.count * k); for (let i = 0; i < a.count; i++) for (let c = 0; c < k; c++) o[k * i + c] = a.getComponent(i, c); return o; };
const restOf = (inv) => { const o = new Float64Array(3 * inv.length); inv.forEach((m, i) => { const e = m.elements; o[3 * i] = e[12]; o[3 * i + 1] = e[13]; o[3 * i + 2] = e[14]; }); return o; };

class Cells {
    constructor(P, m, C) { let lo = [9, 9, 9], hi = [-9, -9, -9]; for (let i = 0; i < 3 * m; i++) { const c = i % 3; if (P[i] < lo[c]) lo[c] = P[i]; if (P[i] > hi[c]) hi[c] = P[i]; } this.C = C; this.lo = lo; this.dim = lo.map((v, c) => (m ? Math.floor((hi[c] - v) / C) + 1 : 0)); const [, b, c] = this.dim, n = this.dim[0] * b * c, from = this.from = new Int32Array(n + 2), at = new Int32Array(m); for (let i = 0; i < m; i++) { const k = (Math.floor((P[3 * i] - lo[0]) / C) * b + Math.floor((P[3 * i + 1] - lo[1]) / C)) * c + Math.floor((P[3 * i + 2] - lo[2]) / C); at[i] = k; from[k + 2]++; } for (let k = 2; k < n + 2; k++) from[k] += from[k - 1]; this.no = new Int32Array(m); for (let i = 0; i < m; i++) this.no[from[at[i] + 1]++] = i; }
    near(x, y, z, r, f) { const { C, lo, dim: [na, nb, nc], from, no } = this, a = Math.floor((x - lo[0]) / C), b = Math.floor((y - lo[1]) / C), c = Math.floor((z - lo[2]) / C), c0 = Math.max(0, c - r), c1 = Math.min(nc - 1, c + r); if (c0 > c1) return; for (let i = Math.max(0, a - r); i <= Math.min(na - 1, a + r); i++) for (let j = Math.max(0, b - r); j <= Math.min(nb - 1, b + r); j++) for (let p = from[(i * nb + j) * nc + c0], e = from[(i * nb + j) * nc + c1 + 1]; p < e; p++) f(no[p]); }
}

const PLANS = new Tables(12);
function* planOf({ mesh, base, mid0, inv, man, sp, tied }) {
    const g = mesh.geometry, ix = g.index.array, key = [fixed(ix), fixed(base)], had = PLANS.get(key); if (had) return had;
    const n = base.length / 3, no = new Map(); if (sp) for (const G of sp.groups) G.bones.forEach((b, q) => { if (b) no.set(b.name, G.base + q); });
    const slot = mesh.skeleton.bones.map((b) => no.get(b.name) ?? -1), head = Math.max(0, mesh.skeleton.bones.findIndex((b) => b.name === 'head')), y0 = inv[3 * head + 1], prim = man.primitives?.length === 1 ? man.primitives[0] : null, end = prim?.rank_index_end?.length ? prim.rank_index_end[prim.rank_index_end.length - 1] : ix.length;
    const low = new Uint8Array(n); for (const i of ix) low[i] = base[3 * i + 1] + y0 < UP ? 1 : 0; if (due(2)) yield;

    const long = (a, b) => Math.hypot(base[3 * a] - base[3 * b], base[3 * a + 1] - base[3 * b + 1], base[3 * a + 2] - base[3 * b + 2]); let bits = 4; while (1 << bits < 2 * end) bits++; const mask = (1 << bits) - 1, seen = new Int32Array(1 << bits).fill(-1), E = [];
    const put = (a, b, l) => { if (l < 0.014) return; if (a > b) [a, b] = [b, a]; const k = a * n + b; let q = Math.imul(k, 0x9E3779B1) >>> (32 - bits); while (seen[q] >= 0 && seen[q] !== k) q = (q + 1) & mask; if (seen[q] === k) return; seen[q] = k; E.push(a, b, Math.min(9, Math.ceil(l / 0.013) - 1)); };
    for (let t = 0; t < end; t += 3) { const a = ix[t], b = ix[t + 1], c = ix[t + 2]; if (a === b || b === c || a === c || !(low[a] || low[b] || low[c])) continue; const u = long(a, b), v = long(b, c), w = long(c, a), m = Math.max(u, v, w); if (u < m) put(a, b, u); if (v < m) put(b, c, v); if (w < m) put(c, a, w); } if (due(1)) yield;
    for (let e = 0; e < E.length; e += 3) low[E[e]] = low[E[e + 1]] = 1; const id = [], at = new Int32Array(n).fill(-1); for (let i = 0; i < n; i++) if (low[i]) id.push(i); id.sort((p, q) => base[3 * q + 1] - base[3 * p + 1] || p - q); id.forEach((i, l) => { at[i] = l; }); const L = id.length;

    const many = L + E.reduce((s, x, k) => s + (k % 3 === 2 ? x : 0), 0), a = new Int32Array(many), b = new Int32Array(many), f = new Float32Array(many); let s = 0; for (; s < L; s++) a[s] = b[s] = s; for (let e = 0; e < E.length; e += 3) for (let k = 1; k <= E[e + 2]; k++) { a[s] = at[E[e]]; b[s] = at[E[e + 1]]; f[s++] = k / (E[e + 2] + 1); }

    let I = rows(g.attributes.skinIndex, 4), W = rows(g.attributes.skinWeight, 4); if (tied) { I = I.slice(); W = W.slice(); tied.id.forEach((i, k) => { for (let c = 0; c < 4; c++) { I[4 * i + c] = tied.v[8 * k + 2 * c]; W[4 * i + c] = tied.v[8 * k + 2 * c + 1]; } }); } const q4 = new Int32Array(4 * L), b4 = new Int32Array(4 * L), w4 = new Float32Array(4 * L); for (let l = 0; l < L; l++) { let t = 0; for (let c = 0; c < 4; c++) t += W[4 * id[l] + c]; for (let c = 0; c < 4; c++) { const w = W[4 * id[l] + c]; b4[4 * l + c] = I[4 * id[l] + c]; q4[4 * l + c] = w ? slot[b4[4 * l + c]] : -2; w4[4 * l + c] = w / (t || 1); } }

    let half = null; if (mid0) { half = new Float32Array(L); for (let l = 0; l < L; l++) { const i = 3 * id[l]; half[l] = Math.hypot(base[i] - mid0[i], base[i + 1] - mid0[i + 1], base[i + 2] - mid0[i + 2]); } }
    if (due(1)) yield; const plan = { n, L, id: Int32Array.from(id), a, b, f, q4, b4, w4, half, head, fits: new Map() };
    const nq = sp ? sp.groups.reduce((t, G) => t + G.n, 0) : 0, Q = new Float64Array(3 * nq); if (sp) for (const G of sp.groups) Q.set(G.rest, 3 * G.base); const pose = { at: Q, turn: null }, X = plan.X = restPoints(plan, base, inv, pose, half ? (i, k) => mid0[3 * i + k] : null, new Float32Array(3 * L)), V = []; if (sp) for (const G of sp.groups) if (G.vp) for (let v = 0; v < 3 * G.vp.n; v++) V.push(G.vp.p[v]); plan.Q = Q; plan.V = Float32Array.from(V);

    const loose = [], lq = [], lb = [], lw = [], boneAt = new Int32Array(nq).fill(-1); slot.forEach((q, i) => { if (q >= 0) boneAt[q] = i; }); if (sp) for (let l = 0; l < L; l++) { if (X[3 * l + 1] > -0.02 || [0, 1, 2, 3].some((c) => q4[4 * l + c] >= 0)) continue; const d = []; for (const G of sp.groups) for (let q = 0; q < G.n; q++) { const i = G.base + q; if (boneAt[i] >= 0) d.push([(Q[3 * i] - X[3 * l]) ** 2 + (Q[3 * i + 1] - X[3 * l + 1]) ** 2 + (Q[3 * i + 2] - X[3 * l + 2]) ** 2 + 1e-5, i]); } d.sort((a, b) => a[0] - b[0]); if (d.length < 4 || d[0][0] > 0.0036) continue; const w = d.slice(0, 4).map(([r]) => 1 / (r * r)), s = w.reduce((x, y) => x + y, 0); loose.push(l); for (let c = 0; c < 4; c++) { lq.push(d[c][1]); lb.push(boneAt[d[c][1]]); lw.push(w[c] / s); } }
    Object.assign(plan, { loose: Int32Array.from(loose), lq: Int32Array.from(lq), lb: Int32Array.from(lb), lw: Float32Array.from(lw) });

    if (half) {
        const joined = Int32Array.from({ length: n }, (_, i) => i), root = (i) => { while (joined[i] !== i) i = joined[i] = joined[joined[i]]; return i; }, fd = g.attributes._furdata ?? g.attributes.furData, of = new Map(); for (let t = 0; t < end; t += 3) for (const [i, j] of [[ix[t], ix[t + 1]], [ix[t + 1], ix[t + 2]]]) { const a = root(i), b = root(j); if (a !== b) joined[a] = b; }
        for (let l = 0; l < L; l++) if (fd.getW(id[l]) > 1.001) { const k = root(id[l]); (of.get(k) ?? of.set(k, []).get(k)).push(l); }
        plan.ropes = []; for (const ls of of.values()) { ls.sort((p, q) => fd.getY(id[p]) - fd.getY(id[q])); const rows = []; let was = -9; for (const l of ls) { const y = fd.getY(id[l]); if (y - was > 1e-4) rows.push([]); was = y; rows[rows.length - 1].push(l); } if (rows.length > 3 && X[3 * rows[rows.length - 1][0] + 1] < -0.02) plan.ropes.push(rows); }
        if (due(1)) yield;
    }

    const thick = plan.thick = new Float32Array(nq), out = (x, z) => Math.hypot(x, z + 0.012); const under = (q, l) => { thick[q] = Math.max(thick[q], Math.min(0.016, out(Q[3 * q], Q[3 * q + 2]) - out(X[3 * l], X[3 * l + 2]) + (half ? half[l] : 0))); }; for (let l = 0; l < L; l++) for (let k = 4 * l; k < 4 * l + 4; k++) if (q4[k] >= 0 && w4[k] > 0.3) under(q4[k], l); loose.forEach((l, k) => { for (let c = 4 * k; c < 4 * k + 4; c++) if (lw[c] > 0.3) under(lq[c], l); });

    const all = [X, Q, plan.V], lo = [9, 9, 9], hi = [-9, -9, -9]; for (const P of all) for (let i = 0; i < P.length; i++) { if (P[3 * Math.floor(i / 3) + 1] > UP + 0.06) continue; const c = i % 3; if (P[i] < lo[c]) lo[c] = P[i]; if (P[i] > hi[c]) hi[c] = P[i]; }

    const d = [1, 0, 2].map((c) => { lo[c] -= 1.5 * NODE; return Math.floor((hi[c] - lo[c]) / NODE) + 4; }), dense = new Int32Array(d[0] * d[1] * d[2]).fill(-1), cellsOf = (P) => { const m = P.length / 3, no = new Int32Array(8 * m).fill(-1), w = new Float32Array(8 * m); for (let i = 0; i < m; i++) { const u = (P[3 * i] - lo[0]) / NODE, v = (P[3 * i + 1] - lo[1]) / NODE, r = (P[3 * i + 2] - lo[2]) / NODE, a = Math.floor(u), b = Math.floor(v), c = Math.floor(r); if (a < 0 || b < 0 || c < 0 || a > d[1] - 2 || b > d[0] - 2 || c > d[2] - 2) continue; const fu = u - a, fv = v - b, fr = r - c; for (let e = 0; e < 8; e++) { const x = e >> 2, y = (e >> 1) & 1, z = e & 1; no[8 * i + e] = ((d[0] - 1 - b - y) * d[1] + a + x) * d[2] + c + z; w[8 * i + e] = (x ? fu : 1 - fu) * (y ? fv : 1 - fv) * (z ? fr : 1 - fr); } } return { no, w }; };
    if (due(2)) yield; const C = all.map(cellsOf), step = [d[1] * d[2], d[2], 1]; for (const { no } of C) for (const k of no) if (k >= 0) dense[k] = 0; const ring = []; for (let k = 0; k < dense.length; k++) if (dense[k] === 0) for (const s of step) for (const e of [k - s, k + s]) if (e >= 0 && e < dense.length && dense[e] < 0) ring.push(e); for (const k of ring) dense[k] = 0; let N = 0; const down = new Int32Array(d[0] + 1); for (let k = 0; k < dense.length; k++) { if (k % step[0] === 0) down[k / step[0]] = N; if (dense[k] === 0) dense[k] = N++; } down[d[0]] = N;
    const nbr = new Int32Array(6 * N).fill(-1); for (let k = 0; k < dense.length; k++) if (dense[k] >= 0) step.forEach((s, c) => { if (k - s >= 0) nbr[6 * dense[k] + c] = dense[k - s]; if (k + s < dense.length) nbr[6 * dense[k] + 3 + c] = dense[k + s]; }); for (const { no } of C) for (let i = 0; i < no.length; i++) if (no[i] >= 0) no[i] = dense[no[i]];

    const from = (y) => { const r = Math.min(d[0], Math.max(0, Math.floor(d[0] - 1 - (y - lo[1]) / NODE))); let a = 0, b = L; while (a < b) { const m = (a + b) >> 1; if (X[3 * m + 1] > y) a = m + 1; else b = m; } return [down[r], a]; }; Object.assign(plan, { N, nbr, cx: C[0], cq: C[1], cv: C[2], from });
    return PLANS.set(key, plan);
}

const middles = (g) => { const c = g.attributes._furcenter ?? g.attributes.furCenter; return (i, k) => c.getComponent(i, k); };

function restPoints(plan, P, inv, { at, turn }, mid, out, l0 = 0) {
    const { L, id, q4, b4, w4 } = plan; for (let l = l0; l < L; l++) {
        const i = id[l]; let x, y, z; if (mid) { x = mid(i, 0); y = mid(i, 1); z = mid(i, 2); } else { x = P[3 * i]; y = P[3 * i + 1]; z = P[3 * i + 2]; } let a = 0, b = 0, c = 0;
        for (let k = 4 * l; k < 4 * l + 4; k++) { const q = q4[k]; if (q === -2) continue; const e = 3 * b4[k], s = w4[k]; let u = x + inv[e], v = y + inv[e + 1], r = z + inv[e + 2]; if (q >= 0) { if (turn) { const t = 4 * q, qx = turn[t], qy = turn[t + 1], qz = turn[t + 2], qw = turn[t + 3], f = 2 * (qy * r - qz * v), g = 2 * (qz * u - qx * r), o = 2 * (qx * v - qy * u), u1 = u + qw * f + (qy * o - qz * g), v1 = v + qw * g + (qz * f - qx * o); r += qw * o + (qx * g - qy * f); u = u1; v = v1; } u += at[3 * q]; v += at[3 * q + 1]; r += at[3 * q + 2]; } a += s * u; b += s * v; c += s * r; }
        out[3 * l] = a; out[3 * l + 1] = b; out[3 * l + 2] = c;
    } return out;
}

const uppers = new WeakMap(), ARM = /^(upperarm|lowerarm|elbow|wrist|hand|thumb|index|middle|ring|pinky|helper_(shoulder|armpit|elbow|wrist))/;

function shapesOf(sway, bones, inv, turned) {
    const out = [], at = (n) => { const j = bones.findIndex((b) => b.name === n), t = turned[j], x = -inv[3 * j], y = -inv[3 * j + 1], z = -inv[3 * j + 2]; return t ? [t[2] + t[0] * (x - t[2]) - t[1] * (y - t[3]), t[3] + t[1] * (x - t[2]) + t[0] * (y - t[3]), z] : [x, y, z]; }, way = (a, b) => { const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d) || 1; return d.map((v) => v / l); }, dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    for (const D of Array.isArray(sway) ? sway : []) ['L', 'R'].forEach((s, i) => {
        if (D.kind === 'bend') { const [a, b, c] = D.joints.map((n) => at(n + s)), an = D.angles[i], n = an.length - 1, x = Math.acos(Math.max(-1, Math.min(1, dot(way(a, b), way(b, c))))) * 57.29577951; for (let k = 1; k <= n; k++) { const lo = an[k - 1], me = an[k], hi = an[k + 1]; out.push([D.first + i * n + k - 1, x <= lo ? 0 : x <= me ? (x - lo) / (me - lo) : hi === undefined ? 1 : x >= hi ? 0 : (hi - x) / (hi - me)]); } return; }
        const W = D.ways[i], n = W.length, near = (p, q) => Math.exp(-((p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 + (p[2] - q[2]) ** 2) / D.wide ** 2), d = way(at(D.limb[0] + s), at(D.limb[1] + s)), v = W.map((q) => near(d, q)), w = solve(W.map((p) => W.map((q) => near(p, q))), v).map((x) => Math.min(1, Math.max(0, x))), t = w.reduce((x, y) => x + y, 0); for (let k = 1; k < n; k++) out.push([D.first + i * (n - 1) + k - 1, t > 1 ? w[k] / t : w[k]]);
    });
    return out.filter(([, w]) => w > 0.004);
}

function solve(A, v) { const n = v.length, M = A.map((r, i) => [...r, v[i]]); for (let k = 0; k < n; k++) { let p = k; for (let i = k + 1; i < n; i++) if (Math.abs(M[i][k]) > Math.abs(M[p][k])) p = i; [M[k], M[p]] = [M[p], M[k]]; for (let i = 0; i < n; i++) if (i !== k) { const f = M[i][k] / M[k][k]; for (let j = k; j <= n; j++) M[i][j] -= f * M[k][j]; } } return M.map((r, i) => r[n] / r[i]); }
function upperOf(cut, bones, inv) {
    if (uppers.has(cut)) return uppers.get(cut); const { pos0, pit, bound, n, skinIndex: I, skinWeight: W } = cut, inner = bound.inner, moves = bones.map((b) => ARM.test(b.name)); let top = -9; for (let i = 0; i < n; i++) if (pos0[3 * i + 1] > top) top = pos0[3 * i + 1];
    const no = []; for (let i = 0; i < n; i++) if (pos0[3 * i + 1] > top - 0.42 && !inner[i] && !(pit.getW(i) > 0.5)) no.push(i); const m = no.length, J = new Int16Array(4 * m), S = new Float32Array(4 * m), arm = new Uint8Array(m); for (let k = 0; k < m; k++) { let t = 0; for (let c = 0; c < 4; c++) t += W.getComponent(no[k], c); for (let c = 0; c < 4; c++) { const s = W.getComponent(no[k], c) / (t || 1), j = I.getComponent(no[k], c); J[4 * k + c] = j; S[4 * k + c] = s; if (s > 0 && moves[j]) arm[k] = 1; } }
    const still = new Float32Array(3 * m), bent = new Float32Array(3 * m); for (const [k, w] of shapesOf(cut.own.sway, bones, inv, standing(armsOf(bones), bones.length, inv))) for (const [o, A] of [[still, cut.morph?.position?.[k]], [bent, cut.morph?.normal?.[k]]]) if (A) for (let i = 0; i < m; i++) { o[3 * i] += w * A.getX(no[i]); o[3 * i + 1] += w * A.getY(no[i]); o[3 * i + 2] += w * A.getZ(no[i]); }
    const out = { no: Int32Array.from(no), J, S, arm, m, still, bent }; uppers.set(cut, out); return out;
}

function armsOf(bones) {
    const out = [], no = new Map(bones.map((b, i) => [b, i])), at = (n) => bones.findIndex((b) => b.name === n); for (const [s, d] of [['L', -1], ['R', 1]]) { const a = at('upperarm_' + s); if (a < 0) continue; bones[a].traverse((o) => { const i = no.get(o); if (i !== undefined) out.push([i, a, d * STAND]); }); for (const [n, w] of [['helper_shoulder_', STAND / 2], ['helper_armpit_', STAND - 48.2 / 57.29578]]) if (at(n + s) >= 0) out.push([at(n + s), a, d * w]); } return out;
}
function standing(arms, many, inv) { const out = new Array(many).fill(null); for (const [i, a, w] of arms) out[i] = [Math.cos(w), Math.sin(w), -inv[3 * a], -inv[3 * a + 1]]; return out; }

function stood(u, list, X, M, S, ox, oy, oz, P, N, m) {
    const { no, J, S: W, arm, still, bent } = u, many = list ? list.length : u.m; for (let l = 0; l < many; l++, m++) {
        const k = list ? list[l] : l, i = 3 * no[k], h = 3 * k, a = X[i] + still[h], b = X[i + 1] + still[h + 1]; let x = a, y = b, p = M[i] + bent[h], q = M[i + 1] + bent[h + 1]; const r = M[i + 2] + bent[h + 2];
        if (arm[k]) { const p0 = p, q0 = q; x = y = p = q = 0; for (let e = 4 * k; e < 4 * k + 4; e++) { const s = W[e]; if (!s) continue; const t = S[J[e]]; if (!t) { x += s * a; y += s * b; p += s * p0; q += s * q0; } else { const f = a - t[2], g = b - t[3]; x += s * (t[2] + t[0] * f - t[1] * g); y += s * (t[3] + t[1] * f + t[0] * g); p += s * (t[0] * p0 - t[1] * q0); q += s * (t[1] * p0 + t[0] * q0); } } }
        const v = 1 / (Math.sqrt(p * p + q * q + r * r) || 1); P[3 * m] = x - ox; P[3 * m + 1] = y - oy; P[3 * m + 2] = X[i + 2] + still[h + 2] - oz; N[3 * m] = p * v; N[3 * m + 1] = q * v; N[3 * m + 2] = r * v;
    } return m;
}

const TURNS = 41, TURN = 5 / 57.29578, ROWS = 70, ROW = 0.006, HIGH = 0.12, MID = -0.012, STEP = 8;
const softly = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

function bumpOf({ X, a, b, f }, P, N, m) {
    const many = TURNS * ROWS, ob = new Float32Array(many), place = (x, z) => Math.atan2(x, MID - z) / TURN + 20, rim = new Float32Array(TURNS).fill(-9); let any = false;
    for (let p = 0; p < m; p++) { const x = P[3 * p], y = P[3 * p + 1], z = P[3 * p + 2], v = (HIGH - y) / ROW, r = Math.hypot(x, z - MID); if (v < -2 || v > ROWS + 1 || r < 0.05) continue; const u = place(x, z), w = 0.009 / r / TURN + 0.5; if (u < -1 || u > TURNS) continue;
        for (let i = Math.max(0, Math.ceil(u - w)); i <= Math.min(TURNS - 1, u + w); i++) { for (let j = Math.max(0, Math.ceil(v - 1.6)); j <= Math.min(ROWS - 1, v + 1.6); j++) if (r > ob[i * ROWS + j]) ob[i * ROWS + j] = r; if (y > -0.03 && r > 0.105) { any = true; if (y > rim[i]) rim[i] = y; } } }
    if (!any) return null;

    const lists = Array.from({ length: many }, () => null), n0 = new Float32Array(many), low = new Float32Array(TURNS).fill(9); for (let s = 0; s < a.length; s++) { const i = 3 * a[s], j = 3 * b[s], t = f[s], x = X[i] * (1 - t) + X[j] * t, y = X[i + 1] * (1 - t) + X[j + 1] * t, z = X[i + 2] * (1 - t) + X[j + 2] * t, u = Math.round(place(x, z)), v = Math.round((HIGH - y) / ROW), r = Math.hypot(x, z - MID); if (u < 0 || u >= TURNS || v < 0 || v >= ROWS || z > MID + 0.05) continue; if (y < low[u]) low[u] = y; for (let k = Math.max(0, v - 1); k <= Math.min(ROWS - 1, v + 1); k++) (lists[u * ROWS + k] ??= []).push(r); }
    for (let i = 0; i < TURNS; i++) { let had = -1; for (let j = 0; j < ROWS; j++) { const l = lists[i * ROWS + j]; if (!l) continue; l.sort((x, y) => x - y); const r = l[Math.floor(l.length / 5)]; if (had < 0) for (let k = 0; k < j; k++) n0[i * ROWS + k] = r; else for (let k = had + 1; k < j; k++) n0[i * ROWS + k] = n0[i * ROWS + had] + (r - n0[i * ROWS + had]) * (k - had) / (j - had); n0[i * ROWS + j] = r; had = j; } if (had >= 0) for (let k = had + 1; k < ROWS; k++) n0[i * ROWS + k] = n0[i * ROWS + had]; else rim[i] = Math.min(rim[i], -9); }
    const has = (i) => n0[i * ROWS] > 0; if (!Array.from({ length: TURNS }, (_, i) => has(i)).some(Boolean)) return null; for (let i = 0; i < TURNS; i++) if (!has(i)) for (let d = 1; d < TURNS; d++) { const k = [i - d, i + d].find((q) => q >= 0 && q < TURNS && lists.slice(q * ROWS, q * ROWS + ROWS).some(Boolean)); if (k === undefined) continue; n0.copyWithin(i * ROWS, k * ROWS, k * ROWS + ROWS); break; }
    const even = (A, turns) => { for (let e = 0; e < turns; e++) { const o = A.slice(); for (let i = 0; i < TURNS; i++) for (let j = 0; j < ROWS; j++) { let s = 0, w = 0; for (let k = Math.max(0, i - 1); k <= Math.min(TURNS - 1, i + 1); k++) for (let q = Math.max(0, j - 1); q <= Math.min(ROWS - 1, j + 1); q++) { const g = (k === i ? 2 : 1) * (q === j ? 2 : 1); s += g * o[k * ROWS + q]; w += g; } A[i * ROWS + j] = s / w; } } }; even(n0, 3);

    const much = new Float32Array(TURNS), wide = new Float32Array(TURNS); let top = -9, deep = 9; for (let i = 0; i < TURNS; i++) { let tall = 0; for (let j = 0; j < ROWS && HIGH - j * ROW > -0.03; j++) if (ob[i * ROWS + j]) { tall = Math.max(tall, ob[i * ROWS + j] - n0[i * ROWS + j]); wide[i] = Math.max(wide[i], ob[i * ROWS + j]); } much[i] = softly(0.022, 0.045, tall); if (much[i] > 0.5) { top = Math.max(top, rim[i]); deep = Math.min(deep, low[i]); } } if (top < -1) return null;
    const short = deep > top - 0.075, within = new Uint8Array(m); for (let p = 0; p < m; p++) { const x = P[3 * p], y = P[3 * p + 1], z = P[3 * p + 2], v = Math.round((HIGH - y) / ROW), i = Math.round(place(x, z)); if (i < 0 || i >= TURNS || v < 0 || v >= ROWS || much[i] < 0.1 || Math.hypot(x, z - MID) > ob[i * ROWS + v] - 0.02) continue; within[p] = short ? (N[3 * p + 1] < 0 ? 2 : 0) : 1; } if (short) return { within, lead: null };

    const line = new Float32Array(many); for (let i = 0; i < TURNS; i++) {
        if (!much[i]) continue; const o = i * ROWS, e = new Float64Array(ROWS); let far = 0; for (let j = 0; j < ROWS; j++) { e[j] = Math.max(n0[o + j], j && ob[o + j] ? Math.min(ob[o + j], wide[i] + 0.012) + GAP : 0);
            if (e[j] > e[far] + 1e-6) far = j; }

        const hull = [0]; for (let j = 1; j <= far; j++) { while (hull.length > 1) { const q = hull[hull.length - 1], w = hull[hull.length - 2]; if ((e[q] - e[w]) * (j - w) <= (e[j] - e[w]) * (q - w)) hull.pop(); else break; } hull.push(j); } for (let k = 1; k < hull.length; k++) { const q = hull[k - 1], w = hull[k]; for (let j = q + 1; j < w; j++) e[j] = e[q] + (e[w] - e[q]) * (j - q) / (w - q); }
        for (let j = far + 1; j < ROWS; j++) e[j] = Math.max(e[j], e[j - 1] - 0.25 * ROW); for (let j = 0; j < ROWS; j++) line[o + j] = (e[j] - n0[o + j]) * much[i];
    }
    { const o = line.slice(); for (let i = 0; i < TURNS; i++) for (let j = 0; j < ROWS; j++) line[i * ROWS + j] = Math.max(o[i * ROWS + j], i ? o[(i - 1) * ROWS + j] : 0, i < TURNS - 1 ? o[(i + 1) * ROWS + j] : 0); } even(line, 2);

    { let S = line.slice(); for (let e = 0; e < 28; e++) { const o = S.slice(); for (let i = 0; i < TURNS; i++) for (let j = 0; j < ROWS; j++) { const k = i * ROWS + j; S[k] = 0.25 * o[j ? k - 1 : k] + 0.5 * o[k] + 0.25 * o[j < ROWS - 1 ? k + 1 : k]; } } for (let k = 0; k < many; k++) line[k] = Math.max(S[k] * softly(0, 9, k % ROWS), line[k] * softly(0, 5, k % ROWS)); }
    const w2 = much.slice(); for (let i = 0; i < TURNS; i++) much[i] = Math.max(w2[i], i ? w2[i - 1] : 0, i < TURNS - 1 ? w2[i + 1] : 0); for (let i = 0; i < TURNS; i++) line[i * ROWS] = 0;
    const T = new Float32Array(many * STEP); for (let i = 0; i < TURNS; i++) {
        const o = i * ROWS, R0 = (j) => n0[o + Math.min(ROWS - 1, Math.max(0, j))], R1 = (j) => R0(j) + line[o + Math.min(ROWS - 1, Math.max(0, j))], side = (R, j) => { const d = R(j + 3) - R(j - 3), l = Math.hypot(d, 6 * ROW); return [6 * ROW / l, d / l]; }; let arc = 0, k = 0, back = 0;
        for (let j = 0; j < ROWS; j++) { if (j) arc += Math.hypot(R0(j) - R0(j - 1), ROW); let len = Math.hypot(R1(k + 1) - R1(k), ROW); while (k < ROWS + 40 && back + len < arc) { back += len; k++; len = Math.hypot(R1(k + 1) - R1(k), ROW); } const t = (arc - back) / len, q = (o + j) * STEP, A = side(R1, k), B = side(R1, k + 1), n = side(R0, j); T[q] = R1(k) + (R1(k + 1) - R1(k)) * t; T[q + 1] = HIGH - (k + t) * ROW; T[q + 2] = A[0] + (B[0] - A[0]) * t; T[q + 3] = A[1] + (B[1] - A[1]) * t; T[q + 4] = n[0]; T[q + 5] = n[1]; T[q + 6] = n0[o + j]; T[q + 7] = much[i]; }
    }
    const s = new Float64Array(STEP); const lead = (x, y, z, out) => {
        const v = (HIGH - y) / ROW; if (v <= 0) return false; const r = Math.hypot(x, z - MID), u = place(x, z); if (!(u > 0 && u < TURNS - 1) || r < 0.02) return false; const i = Math.floor(u), j = Math.min(ROWS - 2, Math.floor(v)), fu = u - i, fv = Math.min(1, v - j), q = (i * ROWS + j) * STEP; if (T[q + 7] === 0 && T[q + ROWS * STEP + 7] === 0) return false;
        for (let c = 0; c < STEP; c++) s[c] = (T[q + c] * (1 - fv) + T[q + STEP + c] * fv) * (1 - fu) + (T[q + ROWS * STEP + c] * (1 - fv) + T[q + (ROWS + 1) * STEP + c] * fv) * fu;
        const h = Math.min(HIGH - y, ROWS * ROW), k = Math.min(1, v / 7), d = r - s[6], e = d < 0 ? d * (1 - 0.85 * s[7] * k) : d, nr = s[4] + (s[2] - s[4]) * k, ny = s[5] + (s[3] - s[5]) * k, dr = s[0] - s[6] + e * nr - d * s[4], dy = s[1] - (HIGH - h) + e * ny - d * s[5]; out[0] = dr * x / r; out[1] = dy; out[2] = dr * (z - MID) / r; return true;
    };
    return { within, lead, ob, n0, line, much };
}

const SLANT = Math.cos(40 / 57.29578), LEAN = Math.sin(40 / 57.29578);
function broadOf(P, N, m, R = 0.045) {
    const cells = new Cells(P, m, 0.018), k = cells.from.length - 2, S = new Float32Array(6 * k), W = new Float32Array(3 * m); for (let c = 0; c < k; c++) { const e0 = cells.from[c], e1 = cells.from[c + 1]; for (let e = e0; e < e1; e++) { const o = 3 * cells.no[e]; for (let i = 0; i < 3; i++) { S[6 * c + i] += N[o + i]; S[6 * c + 3 + i] += P[o + i] / (e1 - e0); } } }
    const { lo, dim: [na, nb, nc], C, from } = cells, ring = Math.ceil(R / C); for (let p = 0; p < m; p++) {
        const x = P[3 * p], y = P[3 * p + 1], z = P[3 * p + 2], a = Math.floor((x - lo[0]) / C), b = Math.floor((y - lo[1]) / C), c = Math.floor((z - lo[2]) / C); let u = 0, v = 0, w = 0; for (let i = Math.max(0, a - ring); i <= Math.min(na - 1, a + ring); i++) for (let j = Math.max(0, b - ring); j <= Math.min(nb - 1, b + ring); j++) for (let q = Math.max(0, c - ring); q <= Math.min(nc - 1, c + ring); q++) { const e = (i * nb + j) * nc + q; if (from[e] === from[e + 1]) continue; const o = 6 * e, g = 1 - ((S[o + 3] - x) ** 2 + (S[o + 4] - y) ** 2 + (S[o + 5] - z) ** 2) / (R * R); if (g <= 0) continue; u += g * S[o]; v += g * S[o + 1]; w += g * S[o + 2]; } u *= 1 - 0.65 * softly(-0.04, -0.09, y);
        const l = Math.sqrt(u * u + v * v + w * w); if (l < 1e-6) { W[3 * p] = N[3 * p]; W[3 * p + 1] = N[3 * p + 1]; W[3 * p + 2] = N[3 * p + 2]; } else { W[3 * p] = u / l; W[3 * p + 1] = v / l; W[3 * p + 2] = w / l; }
    } return W;
}
function lean(N, W, m) { for (let i = 0; i < 3 * m; i += 3) { const a = N[i], b = N[i + 1], c = N[i + 2], u = W[i], v = W[i + 1], w = W[i + 2], h = a * u + b * v + c * w; if (h >= SLANT) continue; const x = a - h * u, y = b - h * v, z = c - h * w, l = Math.sqrt(x * x + y * y + z * z), k = l > 1e-5 ? LEAN / l : 0; N[i] = SLANT * u + k * x; N[i + 1] = SLANT * v + k * y; N[i + 2] = SLANT * w + k * z; } }

const THIRDS = [0.25, 0.5, 0.75], HALF = [0.5], BOWED = 0.08, MOST_TURN = 24 / 57.29578;
function* layRopes({ ropes, half, L }, X0, X1, cells, P, N, feel, way) {
    const out = new Float32Array(3 * L), at = [], long = [], thick = [], rope = [], place = []; const S = [];
    for (const rows of ropes) {
        const n = rows.length, l = rows.map((r) => r[0]), len = []; for (let r = 0; r + 1 < n; r++) len.push(Math.hypot(...[0, 1, 2].map((c) => X0[3 * l[r + 1] + c] - X0[3 * l[r] + c]))); let first = -1; for (let r = 0; r < n && first < 0; r++) { const o = 3 * l[r]; let near = 9; cells.near(X1[o], X1[o + 1], X1[o + 2], 1, (p) => { const d = Math.hypot(X1[o] - P[3 * p], X1[o + 1] - P[3 * p + 1], X1[o + 2] - P[3 * p + 2]); if (d < near) near = d; }); if (near < half[l[r]] + 0.016) first = r; } if (first < 0) continue;
        let a = Math.max(1, first), up = 0; while (a > 1 && up < 0.085) up += len[--a]; const from = at.length / 3; for (let r = a - 1; r < n; r++) { const o = 3 * l[r]; at.push(X1[o], X1[o + 1], X1[o + 2]); long.push(len[r] ?? 0); thick.push(half[l[r]] + ROUND_GAP); rope.push(S.length); place.push(r); } S.push({ rows, from, to: at.length / 3 });
    }
    const m = at.length / 3; if (!m) return null; const Q = Float64Array.from(at), who = new Int32Array(9 * m).fill(-1), many = new Int32Array(m), l = []; yield;
    const push = (i, x, y, z, need, share, j) => { if (!many[i]) return; const d = feel(x, y, z, who, 9 * i, 9 * i + many[i]); if (d >= need) return; const k = (need - d) * share; for (const q of j < 0 ? [i] : [i, j]) { Q[3 * q] += way[0] * k; Q[3 * q + 1] += way[1] * k; Q[3 * q + 2] += way[2] * k; } };
    const ROUNDS = 56; for (let turn = 0; turn < ROUNDS; turn++) {
        if (due()) yield;
        if (turn % 7 === 0) for (let i = 0; i < m; i++) { if (!(i & 63) && due()) yield; l.length = 0; const x = Q[3 * i], y = Q[3 * i + 1], z = Q[3 * i + 2]; cells.near(x, y, z, 2, (p) => { const o = 3 * p, u = x - P[o], v = y - P[o + 1], w = z - P[o + 2], h = u * N[o] + v * N[o + 1] + w * N[o + 2], side = u * u + v * v + w * w - h * h; if (h < -0.04 || h > 0.035 || side > WIDE * WIDE) return; l.push([h + side * BOW, p]); }); l.sort((p, q) => p[0] - q[0]); many[i] = Math.min(9, l.length); for (let k = 0; k < many[i]; k++) who[9 * i + k] = l[k][1]; }
        const fall = turn < 44 ? 0.0016 * (1 - turn / 60) : 0; for (const { from, to } of S) {
            for (let i = from + 2; i < to; i++) Q[3 * i + 1] -= fall;
            for (let again = 0; again < 3; again++) for (let i = from + 1; i + 1 < to; i++) {

                const a = 3 * (i - 1), b = 3 * i, c = 3 * (i + 1), l0 = long[i - 1], l1 = long[i], bend = Math.cos(Math.min(MOST_TURN, (l0 + l1) / 2 / BOWED)), least = Math.sqrt(l0 * l0 + l1 * l1 + 2 * l0 * l1 * bend); let x = Q[c] - Q[a], y = Q[c + 1] - Q[a + 1], z = Q[c + 2] - Q[a + 2], d = Math.sqrt(x * x + y * y + z * z) || 1e-9; if (d < least) { const k = (least - d) / d; Q[c] += 0.7 * k * x; Q[c + 1] += 0.7 * k * y; Q[c + 2] += 0.7 * k * z; }
                x = Q[c] - Q[b]; y = Q[c + 1] - Q[b + 1]; z = Q[c + 2] - Q[b + 2]; d = Math.sqrt(x * x + y * y + z * z) || 1e-9; const k = (d - l1) / d, w = i > from + 1 ? 0.25 : 0; Q[c] -= (1 - w) * k * x; Q[c + 1] -= (1 - w) * k * y; Q[c + 2] -= (1 - w) * k * z; Q[b] += w * k * x; Q[b + 1] += w * k * y; Q[b + 2] += w * k * z;
            }
        }

        if (turn % 4 === 1 && turn < 50) { const box = new Cells(Float32Array.from(Q), m, 0.014); for (let i = 0; i < m; i++) { const x = Q[3 * i], y = Q[3 * i + 1], z = Q[3 * i + 2]; box.near(x, y, z, 1, (j) => { if (j <= i || rope[j] === rope[i]) return; const u = x - Q[3 * j], v = y - Q[3 * j + 1], w = z - Q[3 * j + 2], d = Math.sqrt(u * u + v * v + w * w), need = 0.75 * (thick[i] + thick[j]); if (d >= need || d < 1e-5) return; const k = 0.2 * (need - d) / d, fi = i > S[rope[i]].from + 1 ? k : 0, fj = j > S[rope[j]].from + 1 ? k : 0; Q[3 * i] += fi * u; Q[3 * i + 1] += fi * v; Q[3 * i + 2] += fi * w; Q[3 * j] -= fj * u; Q[3 * j + 1] -= fj * v; Q[3 * j + 2] -= fj * w; }); } }
        for (const { from, to } of S) for (let i = from + 2; i < to; i++) { const b = 3 * i, a = b - 3; push(i, Q[b], Q[b + 1], Q[b + 2], thick[i] + 3e-4, 1, -1); if (long[i - 1] > 0.016 && i > from + 2) for (const f of long[i - 1] > 0.024 ? THIRDS : HALF) push(i, Q[a] + f * (Q[b] - Q[a]), Q[a + 1] + f * (Q[b + 1] - Q[a + 1]), Q[a + 2] + f * (Q[b + 2] - Q[a + 2]), thick[i] - 6e-4, 1, i - 1); }
    }
    for (const { rows, from, to } of S) for (let i = from + 2; i < to; i++) { const o = 3 * rows[place[i]][0]; for (const q of rows[place[i]]) for (let c = 0; c < 3; c++) out[3 * q + c] = Q[3 * i + c] - X1[o + c]; } return out;
}
const KEEP = 9, ROUND = 12, FIVE = 5;

function jointsOf(list) { const joints = [], no = new Map(), J = new Int16Array(4 * list.length).fill(-1), W = new Float32Array(4 * list.length); list.forEach(([u, k], p) => { for (let c = 0; c < 4; c++) { const s = u.S[4 * k + c], j = u.J[4 * k + c]; if (!s) continue; if (!no.has(j)) { no.set(j, joints.length); joints.push(j); } J[4 * p + c] = no.get(j); W[4 * p + c] = s; } }); return { joints, J, W }; }

function* fitOf(plan, cuts, bones, inv, key) {
    if (plan.fits.has(key)) return plan.fits.get(key); const h0 = bones.findIndex((b) => b.name === 'head'), S = standing(armsOf(bones), bones.length, inv), U = cuts.map((c) => upperOf(c, bones, inv)), many = U.reduce((s, u) => s + u.m, 0), P = new Float32Array(3 * many), N = new Float32Array(3 * many), of = new Int16Array(many), no = new Int32Array(many); let m = 0; cuts.forEach((c, g) => { for (let k = 0; k < U[g].m; k++) { of[m + k] = g; no[m + k] = k; } m = stood(U[g], null, c.pos0, c.nrm0, S, -inv[3 * h0], -inv[3 * h0 + 1], -inv[3 * h0 + 2], P, N, m); });
    if (due(2)) yield; const bump = bumpOf(plan, P, N, m), flip = new Int8Array(m).fill(1); if (bump) { let k = 0; for (let p = 0; p < m; p++) { const w = bump.within[p]; if (w === 1) continue; const s = w === 2 ? -1 : 1; for (let c = 0; c < 3; c++) { P[3 * k + c] = P[3 * p + c]; N[3 * k + c] = s * N[3 * p + c]; } of[k] = of[p]; no[k] = no[p]; flip[k++] = s; } m = k; if (due(1)) yield; }
    const wide = broadOf(P, N, m); lean(N, wide, m); if (due(2)) yield; const led = (Y) => { if (!bump?.lead) return Y; const o = Float32Array.from(Y), v = [0, 0, 0]; for (let i = 0; i < Y.length; i += 3) if (bump.lead(Y[i], Y[i + 1], Y[i + 2], v)) { o[i] += v[0]; o[i + 1] += v[1]; o[i + 2] += v[2]; } return o; };
    const cells = new Cells(P, m, 0.02), { a, b, f, half } = plan; let X = led(plan.X), low = 9, deep = 0; for (let l = 1; l < X.length; l += 3) if (X[l] < low) low = X[l];
    function* asks() {
        const from = [0], ask = [], who = []; for (let s = 0; s < a.length; s++) {
            if (!(s & 127) && due()) yield; const i = 3 * a[s], j = 3 * b[s], t = f[s], x = X[i] * (1 - t) + X[j] * t, y = X[i + 1] * (1 - t) + X[j + 1] * t, z = X[i + 2] * (1 - t) + X[j + 2] * t, r = half ? half[a[s]] : 0; let l = [];
            const look = (ring, down) => cells.near(x, y, z, ring, (p) => { const o = 3 * p, u = x - P[o], v = y - P[o + 1], w = z - P[o + 2], h = u * N[o] + v * N[o + 1] + w * N[o + 2], side = u * u + v * v + w * w - h * h; if (h < -down || h > 0.022 + r || side > WIDE * WIDE) return; l.push([h + side * BOW, p]); });
            look(3, DOWN); if (bump && l.every((q) => q[0] < -0.04)) { l = []; look(5, 0.09); } if (!l.length) continue; l.sort((p, q) => p[0] - q[0]); if (l[0][0] < deep) deep = l[0][0]; for (let k = 0; k < KEEP && k < l.length; k++) who.push(l[k][1]); ask.push(s); from.push(who.length);
        } return { ask, from, who };
    }

    let { ask, from, who } = yield* asks(), start = null, own = null; if (deep < -0.022 || bump?.lead || plan.ropes?.length) {
        const F = fieldOf(), M = new Float32Array(plan.X.length), B = bump?.lead ? M.slice() : null, X0 = plan.X; if (B) for (let i = 0; i < X0.length; i++) B[i] = X[i] - X0[i]; F.set(P, N);
        for (let turn = 0; turn < 4; turn++) { if (due(2)) yield; F.begin(plan, start); for (let l = 0; l < plan.L; l++) F.moveAt(plan.cx, l, M, 3 * l, B); const { left } = F.lay(plan, { ask, from, who }, X0, M, B, 0); for (let l = 0; l < plan.L; l++) F.moveAt(plan.cx, l, M, 3 * l, B); start = F.S.slice(0, 3 * plan.N); if (turn && left < 3) break; X = X0.map((x, i) => x + M[i]); ({ ask, from, who } = yield* asks()); }
        const laid = plan.ropes?.length ? X0.map((x, i) => x + M[i]) : null, R = laid && (yield* layRopes(plan, X0, laid, cells, P, N, F.feel, F.way)); if (R) {

            const { cx: { no, w } } = plan, V = new Float32Array(3 * plan.N), W = new Float32Array(plan.N); for (let l = 0; l < plan.L; l++) for (let e = 8 * l; e < 8 * l + 8; e++) { const k = no[e]; if (k < 0) continue; W[k] += w[e]; for (let c = 0; c < 3; c++) V[3 * k + c] += w[e] * R[3 * l + c]; }
            start = start.slice(); for (let k = 0; k < plan.N; k++) if (W[k] > 0) for (let c = 0; c < 3; c++) start[3 * k + c] += V[3 * k + c] / Math.max(W[k], 0.3);
            if (due(2)) yield; F.begin(plan, start); own = new Float32Array(3 * plan.L); for (let l = 0; l < plan.L; l++) F.moveAt(plan.cx, l, own, 3 * l, B); for (let i = 0; i < own.length; i++) own[i] = laid[i] + R[i] - X0[i] - own[i]; X = laid.map((x, i) => x + R[i]); ({ ask, from, who } = yield* asks());
        }
    }

    const under = plan.thick.slice(); if (under.length) {
        if (due(2)) yield; const F = fieldOf(), nq = under.length, high = new Float32Array(nq).fill(9), mine = new Int32Array(KEEP), l = [], v = [0, 0, 0]; F.set(P, N); F.begin(plan, start); for (let q = 0; q < nq; q++) { v[0] = v[1] = v[2] = 0; if (!F.moveAt(plan.cq, q, v, 0)) continue; let x = plan.Q[3 * q], y = plan.Q[3 * q + 1], z = plan.Q[3 * q + 2]; if (bump?.lead?.(x, y, z, F.way)) { v[0] += F.way[0]; v[1] += F.way[1]; v[2] += F.way[2]; } x += v[0]; y += v[1]; z += v[2]; l.length = 0; cells.near(x, y, z, 2, (p) => { const o = 3 * p, u = x - P[o], e = y - P[o + 1], w = z - P[o + 2], h = u * N[o] + e * N[o + 1] + w * N[o + 2], side = u * u + e * e + w * w - h * h; if (h > -0.01 && h < 0.04 && side < WIDE * WIDE) l.push([h + side * BOW, p]); }); if (!l.length) continue; l.sort((p, q) => p[0] - q[0]); const m = Math.min(KEEP, l.length); for (let k = 0; k < m; k++) mine[k] = l[k][1]; high[q] = F.feel(x, y, z, mine, 0, m); }
        const tell = (q, h) => { if (q >= 0 && high[q] < 1) under[q] = Math.max(under[q], Math.min(MOST, high[q] - h)); }, loose = new Map(); plan.loose.forEach((l, k) => loose.set(l, k)); for (let k = 0; k < ask.length; k++) { const i = ask[k]; if (i >= plan.L) continue; const h = F.feel(X[3 * i], X[3 * i + 1], X[3 * i + 2], who, from[k], from[k + 1]) - (half ? half[i] : 0); if (h > 0.02) continue; const e = loose.get(i); for (let c = 0; c < 4; c++) if (e === undefined ? plan.w4[4 * i + c] > 0.3 : plan.lw[4 * e + c] > 0.3) tell(e === undefined ? plan.q4[4 * i + c] : plan.lq[4 * e + c], h); }
    }

    if (due(1)) yield; const near = new Uint8Array(m); let far = 0; for (let l = 0; l < plan.L; l++) if (X[3 * l + 1] < -0.02) far = Math.max(far, X[3 * l] ** 2 + X[3 * l + 2] ** 2); far = (Math.sqrt(far) + 0.035) ** 2; for (let p = 0; p < m; p++) if (P[3 * p + 1] > low - 0.07 && P[3 * p] ** 2 + P[3 * p + 2] ** 2 < far) near[p] = 1;
    for (let p = 0; p < m; p++) { if (!near[p]) continue; if (!(p & 127) && due()) yield; const o = 3 * p, x = P[o], y = P[o + 1], z = P[o + 2], nx = N[o], ny = N[o + 1], nz = N[o + 2]; for (let e = 1; e <= 3 && near[p]; e++) cells.near(x + nx * 0.018 * e, y + ny * 0.018 * e, z + nz * 0.018 * e, 1, (q) => { const u = P[3 * q] - x, v = P[3 * q + 1] - y, w = P[3 * q + 2] - z, h = u * nx + v * ny + w * nz; if (h > 0.0025 && h < 0.06 && u * u + v * v + w * w - h * h < 1e-4 && N[3 * q] * nx + N[3 * q + 1] * ny + N[3 * q + 2] * nz > 0.2) near[p] = 0; }); }
    const pick = []; for (let p = 0; p < m; p++) if (near[p]) pick.push(p); const Y = new Float32Array(3 * pick.length); pick.forEach((p, k) => { for (let c = 0; c < 3; c++) Y[3 * k + c] = P[3 * p + c]; }); const box = new Cells(Y, pick.length, 0.030), plate = [], five = []; for (let c = 0; c + 2 < box.from.length; c++) { const e0 = box.from[c], e1 = box.from[c + 1]; if (e1 <= e0) continue; let u = 0, v = 0, w = 0; for (let e = e0; e < e1; e++) { const o = 3 * pick[box.no[e]]; u += N[o]; v += N[o + 1]; w += N[o + 2]; } let far = -1e9, best = 0; for (let e = e0; e < e1; e++) { const p = pick[box.no[e]], h = P[3 * p] * u + P[3 * p + 1] * v + P[3 * p + 2] * w; if (h > far) { far = h; best = p; } } plate.push(best); }
    const Z = new Float32Array(3 * plate.length); plate.forEach((p, k) => { for (let c = 0; c < 3; c++) Z[3 * k + c] = P[3 * p + c]; }); const round = new Cells(Z, plate.length, 0.05), nbr = new Int16Array(ROUND * plate.length).fill(-1), nearest = (x, y, z) => { let best = 9, w = -1; for (let r = 1; r < 5 && w < 0; r++) round.near(x, y, z, r, (k) => { const d = (Z[3 * k] - x) ** 2 + (Z[3 * k + 1] - y) ** 2 + (Z[3 * k + 2] - z) ** 2; if (d < best) { best = d; w = k; } }); return Math.max(0, w); };
    plate.forEach((p, k) => { const o = 3 * p, l = [], c = []; round.near(P[o], P[o + 1], P[o + 2], 1, (q) => { if (q !== k) l.push([(Z[3 * q] - P[o]) ** 2 + (Z[3 * q + 1] - P[o + 1]) ** 2 + (Z[3 * q + 2] - P[o + 2]) ** 2, q]); }); l.sort((x, y) => x[0] - y[0]); for (let e = 0; e < ROUND && e < l.length; e++) nbr[ROUND * k + e] = l[e][1]; cells.near(P[o], P[o + 1], P[o + 2], 1, (q) => { if (N[3 * q] * N[o] + N[3 * q + 1] * N[o + 1] + N[3 * q + 2] * N[o + 2] > 0.3) c.push([(P[3 * q] - P[o]) ** 2 + (P[3 * q + 1] - P[o + 1]) ** 2 + (P[3 * q + 2] - P[o + 2]) ** 2, q]); }); c.sort((x, y) => x[0] - y[0]); for (let e = 0; e < FIVE; e++) five.push((c[e] ?? c[0])[1]); });
    if (due(1)) yield; const begin = new Int16Array(plan.Q.length / 3 + plan.V.length / 3); [led(plan.Q), led(plan.V)].reduce((k, W) => { for (let i = 0; i < W.length; i += 3) begin[k++] = plate.length ? nearest(W[i], W[i + 1], W[i + 2]) : 0; return k; }, 0);

    const use = new Int32Array(m).fill(-1), used = []; for (const p of who) use[p] = 0; for (const p of five) use[p] = 0; const lists = cuts.map(() => []), first = []; let k = 0; for (let p = 0; p < m; p++) { if (p === 0 || of[p] !== of[p - 1]) first[of[p]] = k; if (use[p] === 0) { use[p] = k++; used.push(p); lists[of[p]].push(no[p]); } }
    const fit = { ask: Int32Array.from(ask), from: Int32Array.from(from), who: Int32Array.from(who, (p) => use[p]), lists: lists.map((l) => Int32Array.from(l)), U, m: k, plate: Int32Array.from(plate, (p) => use[p]), five: Int32Array.from(five, (p) => use[p]), ...jointsOf(plate.map((p) => [U[of[p]], no[p]])), pg: Int16Array.from(plate, (p) => of[p]), pk: Int32Array.from(plate, (p) => no[p]), nbr, begin, K: plate.length, start, own, under, bump, flip: bump && Int8Array.from(used, (p) => flip[p]), wide: Float32Array.from(used.flatMap((p) => [wide[3 * p], wide[3 * p + 1], wide[3 * p + 2]])) }; if (plan.fits.size > 24) plan.fits.delete(plan.fits.keys().next().value); plan.fits.set(key, fit); return fit;
}

function fieldOf() {
    let GP = null, GN = null, V = new Float32Array(0), S = V, Lg = V, far = new Uint8Array(0), act = new Int32Array(0), mine = act, seen = far; const way = [0, 0, 0], over = new Float64Array(KEEP), side = new Float64Array(KEEP);

    const feel = (x, y, z, who, e0, e1) => {
        let least = 1; for (let e = e0; e < e1; e++) { if (e === e0 + 3 && least > 0.024) return least; const o = 3 * who[e], u = x - GP[o], v = y - GP[o + 1], w = z - GP[o + 2], d = u * GN[o] + v * GN[o + 1] + w * GN[o + 2], q = u * u + v * v + w * w - d * d; if (q >= WIDE * WIDE) { over[e - e0] = 9; continue; } const s = d + q * BOW; over[e - e0] = s; side[e - e0] = q; if (s < least) least = s; } if (least === 1) return 1;
        let t = 0, s = 0, nx = 0, ny = 0, nz = 0; for (let e = e0; e < e1; e++) { const k = 1 - (over[e - e0] - least) * 250; if (k <= 0) continue; const f = 1 - side[e - e0] / (WIDE * WIDE), g = k * k * f * f + 1e-9, o = 3 * who[e]; t += g; s += g * over[e - e0]; nx += g * GN[o]; ny += g * GN[o + 1]; nz += g * GN[o + 2]; } const l = 1 / (Math.sqrt(nx * nx + ny * ny + nz * nz) || 1); way[0] = nx * l; way[1] = ny * l; way[2] = nz * l; return s / t;
    };

    const runOut = (plan, even, k0) => {
        const { N, nbr } = plan, less = EASE * NODE; for (let turn = 0; turn < 2; turn++) { for (let k = k0; k < N; k++) for (let e = 6 * k; e < 6 * k + 3; e++) { const p = nbr[e]; if (p < 0) continue; const l = Lg[p] - less; if (l > Lg[k]) { const f = l / Lg[p]; Lg[k] = l; V[3 * k] = V[3 * p] * f; V[3 * k + 1] = V[3 * p + 1] * f; V[3 * k + 2] = V[3 * p + 2] * f; } } for (let k = N - 1; k >= k0; k--) for (let e = 6 * k + 3; e < 6 * k + 6; e++) { const p = nbr[e]; if (p < 0) continue; const l = Lg[p] - less; if (l > Lg[k]) { const f = l / Lg[p]; Lg[k] = l; V[3 * k] = V[3 * p] * f; V[3 * k + 1] = V[3 * p + 1] * f; V[3 * k + 2] = V[3 * p + 2] * f; } } }
        if (even) { for (let k = k0; k < N; k++) { let x = 0, y = 0, z = 0; for (let e = 6 * k; e < 6 * k + 6; e++) { const p = 3 * (nbr[e] < 0 ? k : nbr[e]); x += V[p]; y += V[p + 1]; z += V[p + 2]; } if (x === 0 && y === 0 && z === 0 && !(Lg[k] > 0)) continue; far[k] = 1; S[3 * k] += 0.4 * V[3 * k] + 0.1 * x; S[3 * k + 1] += 0.4 * V[3 * k + 1] + 0.1 * y; S[3 * k + 2] += 0.4 * V[3 * k + 2] + 0.1 * z; } } else for (let k = k0; k < N; k++) if (Lg[k] > 0) { far[k] = 1; S[3 * k] += V[3 * k]; S[3 * k + 1] += V[3 * k + 1]; S[3 * k + 2] += V[3 * k + 2]; }
        V.fill(0, 3 * k0, 3 * N); Lg.fill(0, k0, N);
    };

    const moveAt = ({ no, w }, i, out, o, led = null) => { let x = 0, y = 0, z = 0, any = 0; const e0 = 8 * i; if (no[e0] < 0) return false; if (led) { x = led[3 * i]; y = led[3 * i + 1]; z = led[3 * i + 2]; } for (let e = e0; e < e0 + 8; e++) any |= far[no[e]]; if (!any && !led) return true; if (any) for (let e = e0; e < e0 + 8; e++) { const k = 3 * no[e], s = w[e]; x += s * S[k]; y += s * S[k + 1]; z += s * S[k + 2]; } out[o] = x; out[o + 1] = y; out[o + 2] = z; return true; };
    const wish = ({ no }, i, much) => { for (let e = 8 * i; e < 8 * i + 8; e++) { const k = no[e]; if (k >= 0 && much > Lg[k]) { Lg[k] = much; V[3 * k] = way[0] * much; V[3 * k + 1] = way[1] * much; V[3 * k + 2] = way[2] * much; } } };
    const begin = ({ N }, start = null) => { if (Lg.length < N) { Lg = new Float32Array(N); V = new Float32Array(3 * N); S = new Float32Array(3 * N); far = new Uint8Array(N); } V.fill(0, 0, 3 * N); Lg.fill(0, 0, N); if (start) { S.set(start); for (let k = 0; k < N; k++) far[k] = start[3 * k] || start[3 * k + 1] || start[3 * k + 2] ? 1 : 0; } else { S.fill(0, 0, 3 * N); far.fill(0, 0, N); } };

    const lay = (plan, { ask, from, who }, X, M, B, k0, mark = null) => {
        const { L, a, b, f, half, cx } = plan;
        if (act.length < ask.length) act = new Int32Array(ask.length); if (mine.length < L) { mine = new Int32Array(L); seen = new Uint8Array(L); } seen.fill(0, 0, L); let many = ask.length, first = 0, left = 0, movers = 0; for (let k = 0; k < many; k++) act[k] = k;
        for (let round = 0; round < 3; round++) {
            let stay = 0; left = 0; for (let e = 0; e < many; e++) {
                const k = act[e], s = ask[k], i = a[s], j = b[s], p = 3 * i; let x = X[p] + M[p], y = X[p + 1] + M[p + 1], z = X[p + 2] + M[p + 2], g = half ? ROUND_GAP + half[i] : GAP, w = 0; if (j !== i) { w = f[s]; const q = 3 * j; x += (X[q] + M[q] - x) * w; y += (X[q + 1] + M[q + 1] - y) * w; z += (X[q + 2] + M[q + 2] - z) * w; g -= half ? 0.12 * half[i] : 0.001; }

                const d = feel(x, y, z, who, from[k], from[k + 1]); if (d > g + 0.008) continue; act[stay++] = k; if (!round) { if (!seen[i]) { seen[i] = 1; mine[movers++] = i; } if (!seen[j]) { seen[j] = 1; mine[movers++] = j; } } if (d >= g - 2e-4) continue; left++; if (j === i) wish(cx, i, g - d); else { const c = (g - d) / ((1 - w) * (1 - w) + w * w); wish(cx, i, c * (1 - w)); wish(cx, j, c * w); }
            }
            many = stay; if (!round) first = left; mark?.(`3 who lies in it, ${round}`); if (!left) break; runOut(plan, round < 2, k0); if (round < 2) for (let e = 0; e < movers; e++) moveAt(cx, mine[e], M, 3 * mine[e], B); mark?.(`4 the moves, ${round}`);
        } return { first, left };
    };
    return { way, feel, moveAt, begin, lay, set(P, N) { GP = P; GN = N; }, get S() { return S; } };
}

export function hairOver({ h, body }) {
    const T = globalThis.THREE, bones = body.skeleton.bones, inv0 = restOf(body.skeleton.boneInverses), head = bones.findIndex((b) => b.name === 'head'), arms = armsOf(bones), springs = () => { const s = h.coatCtl?.springs; return s?.setOver ? s : null; };
    const mesh = h.coatCtl?.meshes?.length === 1 ? h.coatCtl.meshes[0] : null, turning = mesh && (mesh.geometry.attributes._furcenter ?? mesh.geometry.attributes.furCenter), hair = mesh && { mesh, base: mesh.geometry.attributes.position.array.slice(), mid0: mesh.material.userData?.coatTurn && turning ? Float32Array.from(rows(turning, 3)) : null, inv: restOf(mesh.skeleton.boneInverses), man: h.coatCtl.manifest, get tied() { return kept?.shares; } }; let worn = [], kept = null, on = false, said = '', plates = null, times = null;
    const mark = (k, t) => { if (times) (times[k] ??= []).push(performance.now() - t); return performance.now(); }, able = () => !!hair && !!springs();

    const tops = (list) => list.filter((g) => g.cut.bound && (g.cut.own.layer ?? 3) >= 3), name = (list) => list.map((g) => g.cut.path).join(' + ');
    function* ready(list) { const l = tops(list); if (!able() || !l.length) return null; const plan = yield* planOf({ ...hair, sp: springs() }); return yield* fitOf(plan, l.map((g) => g.cut), bones, inv0, name(l)); }
    const back = () => { if (!kept) return; const { was, id, l0, ctr, CA, st, off, shares, frames } = kept, A = mesh.geometry.attributes.position, P = A.array; for (let l = l0; l < id.length; l++) { const o = 3 * id[l], q = 6 * l; P[o] = was[q]; P[o + 1] = was[q + 1]; P[o + 2] = was[q + 2]; if (CA) { const c = id[l] * st + off; CA[c] = was[q + 3]; CA[c + 1] = was[q + 4]; CA[c + 2] = was[q + 5]; } } A.needsUpdate = true; if (ctr) ctr.needsUpdate = true; if (shares) { const { I, W, id: who, v } = shares; who.forEach((i, k) => { for (let c = 0; c < 4; c++) { I.setComponent(i, c, v[8 * k + 2 * c]); W.setComponent(i, c, v[8 * k + 2 * c + 1]); } }); I.needsUpdate = W.needsUpdate = true; } if (frames?.id.length) { const { N, T, id: who, v } = frames; who.forEach((i, k) => { N.setXYZ(i, v[6 * k], v[6 * k + 1], v[6 * k + 2]); T.setXYZ(i, v[6 * k + 3], v[6 * k + 4], v[6 * k + 5]); }); N.needsUpdate = T.needsUpdate = true; } mesh.geometry.boundingBox = mesh.geometry.boundingSphere = null; kept = null; };

    const lift = () => { if (!on) return; back(); springs()?.setOver(null); mesh.userData.nearer?.value.set(0, 0, -1, 0); plates = null; on = false; said = ''; };

    let GP = new Float32Array(0), GN = GP, GR = GP, old = GP; const field = fieldOf(), { way, moveAt } = field;

    const again = () => {
        const list = tops(worn), sp = springs(); if (!able() || !list.length) { lift(); return; } const fit = through(ready(list)), plan = through(planOf({ ...hair, sp })); if (!fit?.ask.length && !fit?.K) { lift(); return; } const t0 = performance.now(); let t = t0; back();
        const { L, id, half, cx, cq } = plan, A = mesh.geometry.attributes, P = A.position.array, ctr = A._furcenter ?? A.furCenter ?? null, inv = restOf(mesh.skeleton.boneInverses), here = restOf(body.skeleton.boneInverses), live = sp.enabled !== false, pose = sp.poseAt(null), mid = half ? middles(mesh.geometry) : null;
        if (GP.length < 3 * fit.m) { GP = new Float32Array(3 * fit.m + 600); GN = new Float32Array(3 * fit.m + 600); GR = new Float32Array(3 * fit.m + 600); } { const st = standing(arms, bones.length, here); let m = 0; list.forEach((g, i) => { m = stood(fit.U[i], fit.lists[i], g.r.pos.array, g.r.nrm.array, st, -here[3 * head], -here[3 * head + 1], -here[3 * head + 2], GP, GN, m); }); if (fit.flip) for (let k = 0; k < 3 * m; k++) GN[k] *= fit.flip[(k / 3) | 0]; GR.set(GN); lean(GN, fit.wide, m); } let top = -9; for (let i = 1; i < 3 * fit.m; i += 3) if (GP[i] > top) top = GP[i]; t = mark('1 cloth', t);
        const [k0, l0] = plan.from(top + (fit.start ? 0.14 : 0.09)), X = restPoints(plan, P, inv, pose, mid, roomFor('hair over: rest', 3 * L), l0), M = roomFor('hair over: moves', 3 * L).fill(0, 0, 3 * L), lead = fit.bump?.lead ?? null, B = lead || fit.own ? roomFor('hair over: led', 3 * L).fill(0, 0, 3 * L) : null; if (lead) for (let l = l0; l < L; l++) if (lead(X[3 * l], X[3 * l + 1], X[3 * l + 2], way)) { B[3 * l] = way[0]; B[3 * l + 1] = way[1]; B[3 * l + 2] = way[2]; }
        if (fit.own) for (let i = 3 * l0; i < 3 * L; i++) B[i] += fit.own[i];
        const everybody = () => { for (let l = l0; l < L; l++) moveAt(cx, l, M, 3 * l, B); }; field.set(GP, GN); field.begin(plan, fit.start); if (fit.start || B) everybody(); t = mark('2 hair at rest', t);

        const { first, left } = field.lay(plan, fit, X, M, B, fit.start ? 0 : k0, times && ((k) => { t = mark(k, t); })); everybody(); t = mark('4 everybody goes', t);

        const nq = pose.at.length / 3, D = new Float64Array(3 * nq), lq = lead ? new Float64Array(3 * nq) : null; if (live) for (let q = 0; q < nq; q++) { if (lead?.(pose.at[3 * q], pose.at[3 * q + 1], pose.at[3 * q + 2], way)) for (let c = 0; c < 3; c++) D[3 * q + c] = lq[3 * q + c] = way[c]; moveAt(cq, q, D, 3 * q, lq); } const now = pose.turn ? sp.poseAt(D) : null; on = true; if (live) {
            plates = platesOf(fit, list, sp); t = mark('5 plates', t); const o = overOf(sp, D, now ?? { at: pose.at.map((v, i) => v + D[i]) }, plan, lead, fit.under); for (const j of [plates.collider.object, ...plates.joints.map((j) => j.bone)]) j.updateWorldMatrix(true, false); update(); sp.setOver(o); if (lead) { const chest = bones.findIndex((b) => b.name === 'spine_05'); plates.follow = { sp, lead, chest: bones[chest], head: bones[head], off: [0, 1, 2].map((c) => here[3 * chest + c] - here[3 * head + c]), at: pose.at, own: D.map((v, i) => v - lq[i]), D: D.slice(), was: new Float64Array(16) }; }
        } else plates = null;
        t = mark('6 springs', t);

        const { q4, w4 } = plan, Y = now ? restPoints(plan, P, inv, now, mid, roomFor('hair over: moved', 3 * L), l0) : null, I = ctr?.data, st = I?.stride ?? 3, off = ctr?.offset ?? 0, CA = ctr ? (I ?? ctr).array : null, was = old.length >= 6 * L ? old : (old = new Float32Array(6 * L)); kept = { was, id, l0, ctr, CA, st, off }; let most = 0;
        for (let l = l0; l < L; l++) { const o = 3 * id[l], q = 6 * l; was[q] = P[o]; was[q + 1] = P[o + 1]; was[q + 2] = P[o + 2]; if (CA) { const c = id[l] * st + off; was[q + 3] = CA[c]; was[q + 4] = CA[c + 1]; was[q + 5] = CA[c + 2]; } }
        for (let l = l0; l < L; l++) { const p = 3 * l; let x = M[p], y = M[p + 1], z = M[p + 2]; const e = x * x + y * y + z * z; if (Y) { x += X[p] - Y[p]; y += X[p + 1] - Y[p + 1]; z += X[p + 2] - Y[p + 2]; } else { for (let k = 4 * l; k < 4 * l + 4; k++) { const q = 3 * q4[k]; if (q < 0) continue; const s = w4[k]; x -= s * D[q]; y -= s * D[q + 1]; z -= s * D[q + 2]; } } if (Math.abs(x) + Math.abs(y) + Math.abs(z) < 1e-7) continue; if (e > most) most = e; const o = 3 * id[l]; P[o] += x; P[o + 1] += y; P[o + 2] += z; if (CA) { const c = id[l] * st + off; CA[c] += x; CA[c + 1] += y; CA[c + 2] += z; } }
        if (fit.own) turned(plan, X, M, l0); if (plan.loose.length) tie(plan, P, inv, now ?? { at: pose.at.map((v, i) => v + D[i]), turn: null }, X, M, mid, CA, st, off);
        A.position.needsUpdate = true; if (ctr) ctr.needsUpdate = true; mesh.geometry.boundingBox = mesh.geometry.boundingSphere = null;
        const O = inv[3 * plan.head + 1], layer = Math.max(...list.map((g) => g.cut.own.layer ?? 3)); mesh.userData.nearer?.value.set((NEARER[layer] ?? 0.009) + PUSHBACK, top - O + 0.012, top - O - 0.02, 0); mark('7 written', t); mark('all', t0);
        said = `hair over cloth: ${first} places of it lay in ${list.map((g) => g.kind).join(' + ')}, the last look found ${left}; moved by up to ${(1000 * Math.sqrt(most)).toFixed(1)} mm; ${fit.m} points of cloth asked, ${live ? fit.K : 'no'} plates for the springs`;
    };

    const turned = ({ ropes, id }, X, M, l0) => {
        const { normal: N, tangent: T } = mesh.geometry.attributes, was = kept.frames = { N, T, id: [], v: [] }, p = [0, 0, 0]; for (const rows of ropes) for (let r = 0; r < rows.length; r++) {
            const i = rows[Math.max(0, r - 1)][0], j = rows[Math.min(rows.length - 1, r + 1)][0]; if (i < l0 || j < l0) continue; const a = 3 * i, b = 3 * j; let x = X[b] - X[a], y = X[b + 1] - X[a + 1], z = X[b + 2] - X[a + 2], u = x + M[b] - M[a], v = y + M[b + 1] - M[a + 1], w = z + M[b + 2] - M[a + 2]; const d = 1 / (Math.sqrt(x * x + y * y + z * z) || 1), e = 1 / (Math.sqrt(u * u + v * v + w * w) || 1); x *= d; y *= d; z *= d; u *= e; v *= e; w *= e; const c = x * u + y * v + z * w; if (c > 0.9986) continue;
            const f = y * w - z * v, g = z * u - x * w, h = x * v - y * u, k = 1 / Math.max(0.05, 1 + c); for (const l of rows[r]) { const q = id[l]; was.id.push(q); for (const A of [N, T]) { p[0] = A.getX(q); p[1] = A.getY(q); p[2] = A.getZ(q); was.v.push(p[0], p[1], p[2]); const s = g * p[2] - h * p[1], o = h * p[0] - f * p[2], n = f * p[1] - g * p[0]; A.setXYZ(q, p[0] + s + k * (g * n - h * o), p[1] + o + k * (h * s - f * n), p[2] + n + k * (f * o - g * s)); } }
        } if (was.id.length) N.needsUpdate = T.needsUpdate = true;
    };

    const tie = ({ loose, lq, lb, lw, id }, P, inv, { at, turn }, X, M, mid, CA, st, off) => {
        const { skinIndex: I, skinWeight: W } = mesh.geometry.attributes, was = kept.shares = { I, W, id: [], v: [] }; const own = { L: 1, id: [0], q4: new Int32Array(4), b4: new Int32Array(4), w4: new Float32Array(4) }, y = [0, 0, 0];
        for (let k = 0; k < loose.length; k++) { const l = loose[k], i = id[l], p = 3 * l, o = 3 * i; was.id.push(i); for (let c = 0; c < 4; c++) { was.v.push(I.getComponent(i, c), W.getComponent(i, c)); own.q4[c] = lq[4 * k + c]; own.b4[c] = lb[4 * k + c]; own.w4[c] = lw[4 * k + c]; I.setComponent(i, c, own.b4[c]); W.setComponent(i, c, own.w4[c]); } own.id[0] = i; restPoints(own, P, inv, { at, turn }, mid, y, 0);
            for (let c = 0; c < 3; c++) { const d = X[p + c] + M[p + c] - y[c]; P[o + c] += d; if (CA) CA[i * st + off + c] += d; } }
        I.needsUpdate = W.needsUpdate = true;
    };

    const platesOf = (fit, list, sp) => {
        const { K, plate, five, pg, pk, U } = fit, W = { K, fit, at: new Float32Array(3 * K), out: new Float32Array(3 * K), P: new Float32Array(3 * K), N: new Float32Array(3 * K), J: fit.J, S: fit.W, joints: fit.joints.map((j) => ({ bone: bones[j], inv: body.skeleton.boneInverses[j], was: new Float64Array(16), moved: true, x: 0, y: 0, z: 0, n: 0 })), g: Array.from(pg, (i) => list[i]), i: Int32Array.from(pk, (k, p) => U[pg[p]].no[k]), shapes: 0, forms: new Map(), near: fit.begin.slice(), stir: new Uint8Array(K) };
        for (let p = 0; p < K; p++) {
            const g = W.g[p], i = 3 * W.i[p]; let x = 0, y = 0, z = 0; for (let e = FIVE * p; e < FIVE * p + FIVE; e++) { x += GN[3 * five[e]]; y += GN[3 * five[e] + 1]; z += GN[3 * five[e] + 2]; } let l = Math.hypot(x, y, z) || 1; W.N[3 * p] = x / l; W.N[3 * p + 1] = y / l; W.N[3 * p + 2] = z / l; for (let c = 0; c < 3; c++) { W.P[3 * p + c] = GP[3 * plate[p] + c]; W.at[3 * p + c] = g.r.pos.array[i + c]; }

            const M = g.r.nrm.array, o = 3 * plate[p], s = fit.flip ? fit.flip[plate[p]] : 1; x = s * M[i] + W.N[3 * p] - GR[o]; y = s * M[i + 1] + W.N[3 * p + 1] - GR[o + 1]; z = s * M[i + 2] + W.N[3 * p + 2] - GR[o + 2]; l = Math.hypot(x, y, z) || 1; W.out[3 * p] = x / l; W.out[3 * p + 1] = y / l; W.out[3 * p + 2] = z / l;
        }
        for (let k = 0; k < 4 * K; k++) { const j = W.joints[W.J[k]]; if (!j || W.S[k] < 0.2) continue; const p = 3 * (k >> 2); j.x += W.at[p]; j.y += W.at[p + 1]; j.z += W.at[p + 2]; j.n++; } for (const j of W.joints) if (j.n) { j.x /= j.n; j.y /= j.n; j.z /= j.n; }
        const near = W.near, nbr = fit.nbr, { P, N } = W;
        const read = (slot, x, y, z, g) => {
            if (!K) return 0.2; let s = near[slot], best = 9, least = 1, n = 0; for (let turn = 0; turn < 4; turn++) {
                best = 9; least = 1; n = 0; let k = s; for (let e = ROUND * s - 1; e < ROUND * s + ROUND; e++) { const p = e < ROUND * s ? s : nbr[e]; if (p < 0) break; const o = 3 * p, u = x - P[o], v = y - P[o + 1], w = z - P[o + 2], c = u * u + v * v + w * w; if (c < best) { best = c; k = p; } const d = u * N[o] + v * N[o + 1] + w * N[o + 2], q = c - d * d; if (q >= 0.0008) continue; const h = d + q * BOW; if (h < least) least = h; po[n] = o; ph[n] = h; pq[n++] = q; }
                if (k === s) break; s = k;
            }
            near[slot] = s; if (best > 0.0036) return Math.sqrt(best) - 0.024; if (!n) return MOST + 0.007;
            let t = 0, r = 0, nx = 0, ny = 0, nz = 0; for (let e = 0; e < n; e++) { const k = 1 - (ph[e] - least) * 160; if (k <= 0) continue; const f = 1 - pq[e] / 0.0008, c = k * k * f * f + 1e-9, o = po[e]; t += c; r += c * ph[e]; nx += c * N[o]; ny += c * N[o + 1]; nz += c * N[o + 2]; } if (g) { g[0] = nx; g[1] = ny; g[2] = nz; } return r / t;
        };
        const bust = sp.colliders.find((c) => c.name === 'bust'); W.collider = { name: 'cloth', object: bust?.object ?? sp.parent, over: bust ?? null, tick: 0, most: MOST + 0.006, cl: null, pcl: null, read, moved: (slot) => W.stir[near[slot]] }; return W;
    };
    const po = new Int32Array(ROUND + 1), ph = new Float64Array(ROUND + 1), pq = new Float64Array(ROUND + 1);

    const overOf = (sp, D, now, { cv }, lead, thick) => {
        const n = now.at.length / 3, own = new Float64Array(n), { read } = plates.collider, probes = [], pcl = [], at = [0, 0, 0]; let lid = -9; for (let k = 1; k < 3 * plates.K; k += 3) if (plates.P[k] > lid) lid = plates.P[k]; lid += MOST + 0.03;

        for (const G of sp.groups) for (let q = 0; q < G.n; q++) { const i = G.base + q, x = now.at[3 * i], y = now.at[3 * i + 1], z = now.at[3 * i + 2]; own[i] = Math.min(MOST, Math.max(G.clear[q], thick[i] + GAP), y > lid ? 1 : read(i, x, y, z, null) - 3e-4); }
        let slot = n; for (const G of sp.groups) {
            const W = G.vp; if (!W) { probes.push(null); pcl.push(null); continue; } const p = W.p.slice(), r = W.r.slice(), c2 = new Float64Array(W.n);
            for (let v = 0; v < W.n; v++, slot++) {

                at[0] = at[1] = at[2] = 0; let has = moveAt(cv, slot - n, at, 0); if (lead) { let u = W.wh[v] * W.p[3 * v], o = W.wh[v] * W.p[3 * v + 1], r = W.wh[v] * W.p[3 * v + 2]; for (let s = 0; s < 4; s++) { const q = W.q[4 * v + s]; if (q < 0) break; const w = W.w[4 * v + s], i = 3 * (G.base + q), e = 12 * v + 3 * s; u += w * (now.at[i] - D[i] + W.r[e]); o += w * (now.at[i + 1] - D[i + 1] + W.r[e + 1]); r += w * (now.at[i + 2] - D[i + 2] + W.r[e + 2]); } if (lead(u, o, r, way)) { has = true; for (let e = 0; e < 3; e++) at[e] += way[e]; } } let x = W.wh[v] * W.p[3 * v], y = W.wh[v] * W.p[3 * v + 1], z = W.wh[v] * W.p[3 * v + 2], a = has ? at[0] : 0, b = has ? at[1] : 0, c = has ? at[2] : 0; for (let s = 0; s < 4; s++) { const q = W.q[4 * v + s]; if (q < 0) break; const w = W.w[4 * v + s], i = 3 * (G.base + q), o = 12 * v + 3 * s; x += w * (now.at[i] + W.r[o]); y += w * (now.at[i + 1] + W.r[o + 1]); z += w * (now.at[i + 2] + W.r[o + 2]); if (has) { a -= w * D[i]; b -= w * D[i + 1]; c -= w * D[i + 2]; } }
                if (has) { p[3 * v] += a; p[3 * v + 1] += b; p[3 * v + 2] += c; for (let s = 0; s < 4; s++) if (W.q[4 * v + s] >= 0) { const o = 12 * v + 3 * s; r[o] += a; r[o + 1] += b; r[o + 2] += c; } x += a; y += b; z += c; }
                c2[v] = y > lid ? 0.004 : Math.min(0.004, read(slot, x, y, z, null) - 3e-4);
            }
            probes.push({ p, r }); pcl.push(c2);
        }
        Object.assign(plates.collider, { cl: own, pcl }); return { D, probes, collider: plates.collider };
    };

    const formOf = (W, g, k) => {
        const name = `${g.kind} ${k}`; if (W.forms.has(name)) return W.forms.get(name); const Q = g.mesh.geometry.morphAttributes.position?.[k], f = new Float32Array(3 * W.K); let any = false; if (Q) for (let p = 0; p < W.K; p++) if (W.g[p] === g) { const i = W.i[p]; f[3 * p] = Q.getX(i); f[3 * p + 1] = Q.getY(i); f[3 * p + 2] = Q.getZ(i); any ||= Math.abs(f[3 * p]) + Math.abs(f[3 * p + 1]) + Math.abs(f[3 * p + 2]) > 2e-4; }
        W.forms.set(name, any ? f : null); return any ? f : null;
    };
    const I4 = new T.Matrix4(), M4 = new T.Matrix4();

    const follow = ({ sp, lead, chest, head: hd, off, at, own, D, was }) => {
        const e = M4.copy(chest.matrixWorld).invert().multiply(hd.matrixWorld).elements; let d = 0; for (let k = 0; k < 15; k++) d += Math.abs(e[k] - was[k]) * (k > 11 ? 10 : 1); if (d < 4e-3) return; for (let k = 0; k < 16; k++) was[k] = e[k];
        const wider = 1 + 0.14 * Math.min(1, (3 - e[0] - e[5] - e[10]) / 0.12);

        for (let i = 0; i < at.length; i += 3) { const x = at[i], y = at[i + 1], z = at[i + 2], go = lead(e[0] * x + e[4] * y + e[8] * z + e[12] - off[0], e[1] * x + e[5] * y + e[9] * z + e[13] - off[1], e[2] * x + e[6] * y + e[10] * z + e[14] - off[2], way); D[i] = own[i]; D[i + 1] = own[i + 1]; D[i + 2] = own[i + 2]; if (go) { way[0] *= wider; way[1] *= wider; way[2] *= wider; D[i] += e[0] * way[0] + e[1] * way[1] + e[2] * way[2]; D[i + 1] += e[4] * way[0] + e[5] * way[1] + e[6] * way[2]; D[i + 2] += e[8] * way[0] + e[9] * way[1] + e[10] * way[2]; } } sp.leadOver(D);
    };
    const update = () => {
        const W = plates; if (!W || !on) return; if (W.follow) follow(W.follow); I4.copy(W.collider.object.matrixWorld).invert(); let any = false;
        for (const j of W.joints) { const e = M4.multiplyMatrices(j.bone.matrixWorld, j.inv).premultiply(I4).elements, w = j.was; let d = 0; for (let k = 0; k < 3; k++) d += Math.abs((e[k] - w[k]) * j.x + (e[k + 4] - w[k + 4]) * j.y + (e[k + 8] - w[k + 8]) * j.z + e[k + 12] - w[k + 12]) + 0.08 * (Math.abs(e[k] - w[k]) + Math.abs(e[k + 4] - w[k + 4]) + Math.abs(e[k + 8] - w[k + 8])); j.moved = d > 1.6e-4; if (j.moved) { any = true; for (let k = 0; k < 16; k++) w[k] = e[k]; } }
        let key = 0; for (let e = 0; e < worn.length; e++) { const w = worn[e].mesh.morphTargetInfluences; if (w) for (let k = 0; k < w.length; k++) if (w[k] > 0.004) key = (key * 31 + 64 * e + k + 1 + Math.round(200 * w[k])) % 1e9; } const all = key !== W.shapes; W.shapes = key; if (!any && !all) return;
        const F = [], much = []; for (const g of worn) { const w = g.mesh.morphTargetInfluences; if (w) for (let k = 0; k < w.length; k++) if (w[k] > 0.004) { const f = formOf(W, g, k); if (f) { F.push(f); much.push(w[k]); } } }
        const { J, S: s4, at, out, P, N, joints, stir } = W, nbr = W.fit.nbr; stir.fill(all ? 1 : 0); for (let p = 0; p < W.K; p++) {
            let go = all; for (let k = 4 * p; k < 4 * p + 4 && !go; k++) go = J[k] >= 0 && s4[k] > 0.02 && joints[J[k]].moved; if (!go) continue; if (!all) { stir[p] = 1; for (let e = ROUND * p; e < ROUND * p + ROUND && nbr[e] >= 0; e++) stir[nbr[e]] = 1; }
            let a = at[3 * p], b = at[3 * p + 1], c = at[3 * p + 2]; const n0 = out[3 * p], n1 = out[3 * p + 1], n2 = out[3 * p + 2]; for (let e = 0; e < F.length; e++) { const w = much[e], f = F[e]; a += w * f[3 * p]; b += w * f[3 * p + 1]; c += w * f[3 * p + 2]; }
            let x = 0, y = 0, z = 0, u = 0, v = 0, r = 0; for (let k = 4 * p; k < 4 * p + 4; k++) { const j = J[k]; if (j < 0) continue; const s = s4[k], e = joints[j].was; x += s * (e[0] * a + e[4] * b + e[8] * c + e[12]); y += s * (e[1] * a + e[5] * b + e[9] * c + e[13]); z += s * (e[2] * a + e[6] * b + e[10] * c + e[14]); u += s * (e[0] * n0 + e[4] * n1 + e[8] * n2); v += s * (e[1] * n0 + e[5] * n1 + e[9] * n2); r += s * (e[2] * n0 + e[6] * n1 + e[10] * n2); }
            const l = 1 / (Math.sqrt(u * u + v * v + r * r) || 1); P[3 * p] = x; P[3 * p + 1] = y; P[3 * p + 2] = z; N[3 * p] = u * l; N[3 * p + 1] = v * l; N[3 * p + 2] = r * l;
        }
        W.collider.tick++;
    };
    return { ready, wear(list) { worn = list; }, again, lift, update, watch() { return (times = {}); }, get say() { return said; }, get on() { return on; }, get plates() { return plates; } };
}
