import { due, through, fixed, roomFor, Tables } from './human_slices.js';
import { NEARER } from './human_clothes.js';
import { STANCE, stanceAt } from './human_age.js';
import { cutMark } from './human_layers.js';
import { markOf, textMark, tableOf, hairPath, short } from './human_tables.js';

const GAP = 0.0035, ROUND_GAP = 0.0015;
const EASE = 0.32;
const NODE = 0.016;
const STAND = 76 / 57.29578;
const WIDE = 0.018, BOW = 1 / 0.12;
const UP = 0.175, HELD = 0.115, HELD_HOOD = 0.160, DOWN = 0.055;
const MOST = 0.022;
const FULL = 0.045, PUSHBACK = 0.0045;
const rows = (a, k) => { if (!a.isInterleavedBufferAttribute && !a.normalized && a.itemSize === k) return a.array; const o = new Float32Array(a.count * k); for (let i = 0; i < a.count; i++) for (let c = 0; c < k; c++) o[k * i + c] = a.getComponent(i, c); return o; };
const softly = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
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

    let half = null; if (mid0) { const share = Number(man?.form?.body) || 1; half = new Float32Array(L); for (let l = 0; l < L; l++) { const i = 3 * id[l]; half[l] = share * Math.hypot(base[i] - mid0[i], base[i + 1] - mid0[i + 1], base[i + 2] - mid0[i + 2]); } }
    if (due(1)) yield; const plan = { n, L, id: Int32Array.from(id), a, b, f, q4, b4, w4, half, head, fits: new Map() };

    if (half) { const fd = g.attributes._furdata ?? g.attributes.furData; plan.card = Uint8Array.from({ length: L }, (_, l) => (fd.getW(id[l]) <= 1.001 ? 1 : 0)); plan.off = new Float32Array(3 * L); for (let l = 0; l < L; l++) if (plan.card[l]) for (let c = 0; c < 3; c++) plan.off[3 * l + c] = base[3 * id[l] + c] - mid0[3 * id[l] + c]; }
    const nq = sp ? sp.groups.reduce((t, G) => t + G.n, 0) : 0, Q = new Float64Array(3 * nq); if (sp) for (const G of sp.groups) Q.set(G.rest, 3 * G.base); const pose = { at: Q, turn: null }, X = plan.X = restPoints(plan, base, inv, pose, half ? (i, k) => mid0[3 * i + k] : null, new Float32Array(3 * L)), V = []; if (sp) for (const G of sp.groups) if (G.vp) for (let v = 0; v < 3 * G.vp.n; v++) V.push(G.vp.p[v]); plan.Q = Q; plan.V = Float32Array.from(V);

    const loose = [], lq = [], lb = [], lw = [], boneAt = new Int32Array(nq).fill(-1); slot.forEach((q, i) => { if (q >= 0) boneAt[q] = i; }); if (sp) for (let l = 0; l < L; l++) { if (X[3 * l + 1] > -0.02 || [0, 1, 2, 3].some((c) => q4[4 * l + c] >= 0)) continue; const d = []; for (const G of sp.groups) for (let q = 0; q < G.n; q++) { const i = G.base + q; if (boneAt[i] >= 0) d.push([(Q[3 * i] - X[3 * l]) ** 2 + (Q[3 * i + 1] - X[3 * l + 1]) ** 2 + (Q[3 * i + 2] - X[3 * l + 2]) ** 2 + 1e-5, i]); } d.sort((a, b) => a[0] - b[0]); if (d.length < 4 || d[0][0] > 0.0036) continue; const w = d.slice(0, 4).map(([r]) => 1 / (r * r)), s = w.reduce((x, y) => x + y, 0); loose.push(l); for (let c = 0; c < 4; c++) { lq.push(d[c][1]); lb.push(boneAt[d[c][1]]); lw.push(w[c] / s); } }
    Object.assign(plan, { loose: Int32Array.from(loose), lq: Int32Array.from(lq), lb: Int32Array.from(lb), lw: Float32Array.from(lw) });

    if (half) {
        const joined = Int32Array.from({ length: n }, (_, i) => i), root = (i) => { while (joined[i] !== i) i = joined[i] = joined[joined[i]]; return i; }, fd = g.attributes._furdata ?? g.attributes.furData, of = new Map(); for (let t = 0; t < end; t += 3) for (const [i, j] of [[ix[t], ix[t + 1]], [ix[t + 1], ix[t + 2]]]) { const a = root(i), b = root(j); if (a !== b) joined[a] = b; }
        for (let l = 0; l < L; l++) if (fd.getW(id[l]) > 1.001) { const k = root(id[l]); (of.get(k) ?? of.set(k, []).get(k)).push(l); }
        plan.ropes = []; for (const ls of of.values()) { ls.sort((p, q) => fd.getY(id[p]) - fd.getY(id[q])); const rows = []; let was = -9; for (const l of ls) { const y = fd.getY(id[l]); if (y - was > 1e-4) rows.push([]); was = y; rows[rows.length - 1].push(l); } if (rows.length > 3 && X[3 * rows[rows.length - 1][0] + 1] < -0.02) plan.ropes.push(rows); }
        if (due(1)) yield;
    }

    {
        const fd = g.attributes._furdata ?? g.attributes.furData, rd = g.attributes._rootdata ?? g.attributes.rootData, joined = Int32Array.from({ length: n }, (_, i) => i), root = (i) => { while (joined[i] !== i) i = joined[i] = joined[joined[i]]; return i; }, card = (i) => !half || fd.getW(i) <= 1.001, same = (i, j) => rd.getX(i) === rd.getX(j) && rd.getY(i) === rd.getY(j), of = new Map();
        if (rd) { for (let t = 0; t < end; t += 3) for (const [i, j] of [[ix[t], ix[t + 1]], [ix[t + 1], ix[t + 2]], [ix[t + 2], ix[t]]]) if (same(i, j)) { const a = root(i), b = root(j); if (a !== b) joined[a] = b; }
            for (let l = 0; l < L; l++) if (card(id[l])) { const k = `${root(id[l])} ${Math.round(100 * fd.getZ(id[l]))}`; (of.get(k) ?? of.set(k, []).get(k)).push(l); } }
        if (due(3)) yield;

        const linesOf = (ends, few) => { const line = new Int32Array(L).fill(-1), lines = [], cross = { a: [], b: [], l: [] }; if (rd) {
            for (const ls of of.values()) { ls.sort((p, q) => fd.getY(id[p]) - fd.getY(id[q])); const own = ls.filter((l, k) => !k || fd.getY(id[l]) - fd.getY(id[ls[k - 1]]) > 1e-4); if (own.length < few || X[3 * own[0] + 1] < 0.02 || X[3 * own[own.length - 1] + 1] > ends) continue; for (const l of own) line[l] = lines.length; lines.push(Int32Array.from(own)); }
            const seen = new Set(); for (let t = 0; t < end; t += 3) for (const [i, j] of [[ix[t], ix[t + 1]], [ix[t + 1], ix[t + 2]], [ix[t + 2], ix[t]]]) { let a = at[i], b = at[j]; if (a < 0 || b < 0 || line[a] < 0 || line[b] < 0 || line[a] === line[b]) continue; if (a > b) [a, b] = [b, a]; const k = a * L + b, l = Math.hypot(X[3 * a] - X[3 * b], X[3 * a + 1] - X[3 * b + 1], X[3 * a + 2] - X[3 * b + 2]); if (seen.has(k) || l > 0.03 || Math.abs(X[3 * a + 1] - X[3 * b + 1]) > 0.5 * l + 0.003) continue; seen.add(k); cross.a.push(a); cross.b.push(b); cross.l.push(l); }
            beside(lines, X, L, cross, seen, 0.014); }

        const on = lines.flatMap((l) => [...l]), kin = new Int32Array(L).fill(-1); if (on.length) { const Z = new Float32Array(3 * on.length); on.forEach((l, k) => { for (let c = 0; c < 3; c++) Z[3 * k + c] = X[3 * l + c]; }); const box = new Cells(Z, on.length, 0.02); for (let l = 0; l < L; l++) { if (line[l] >= 0 || !card(id[l])) continue; const x = X[3 * l], y = X[3 * l + 1], z = X[3 * l + 2]; let best = 4e-4; box.near(x, y, z, 1, (k) => { const u = Z[3 * k] - x, v = Z[3 * k + 1] - y, w = Z[3 * k + 2] - z, d = u * u + 4 * v * v + w * w; if (d < best) { best = d; kin[l] = on[k]; } }); } }
        return { lines, cross, kin }; };

        if (due(1)) yield; Object.assign(plan, linesOf(-0.02, 4)); let high = null; plan.around = (stands) => (stands ? (high ??= linesOf(0.03, 3)) : plan); if (due(1)) yield;
    }

    const thick = plan.thick = new Float32Array(nq), out = (x, z) => Math.hypot(x, z + 0.012); const under = (q, l) => { thick[q] = Math.max(thick[q], Math.min(0.016, out(Q[3 * q], Q[3 * q + 2]) - out(X[3 * l], X[3 * l + 2]) + (half ? half[l] : 0))); }; for (let l = 0; l < L; l++) for (let k = 4 * l; k < 4 * l + 4; k++) if (q4[k] >= 0 && w4[k] > 0.3) under(q4[k], l); loose.forEach((l, k) => { for (let c = 4 * k; c < 4 * k + 4; c++) if (lw[c] > 0.3) under(lq[c], l); });

    const all = [X, Q, plan.V], lo = [9, 9, 9], hi = [-9, -9, -9]; for (const P of all) for (let i = 0; i < P.length; i++) { if (P[3 * Math.floor(i / 3) + 1] > UP + 0.06) continue; const c = i % 3; if (P[i] < lo[c]) lo[c] = P[i]; if (P[i] > hi[c]) hi[c] = P[i]; }

    const d = [1, 0, 2].map((c) => { lo[c] -= 1.5 * NODE; return Math.floor((hi[c] - lo[c]) / NODE) + 4; }), dense = new Int32Array(d[0] * d[1] * d[2]).fill(-1), cellsOf = (P) => { const m = P.length / 3, no = new Int32Array(8 * m).fill(-1), w = new Float32Array(8 * m); for (let i = 0; i < m; i++) { const u = (P[3 * i] - lo[0]) / NODE, v = (P[3 * i + 1] - lo[1]) / NODE, r = (P[3 * i + 2] - lo[2]) / NODE, a = Math.floor(u), b = Math.floor(v), c = Math.floor(r); if (a < 0 || b < 0 || c < 0 || a > d[1] - 2 || b > d[0] - 2 || c > d[2] - 2) continue; const fu = u - a, fv = v - b, fr = r - c; for (let e = 0; e < 8; e++) { const x = e >> 2, y = (e >> 1) & 1, z = e & 1; no[8 * i + e] = ((d[0] - 1 - b - y) * d[1] + a + x) * d[2] + c + z; w[8 * i + e] = (x ? fu : 1 - fu) * (y ? fv : 1 - fv) * (z ? fr : 1 - fr); } } return { no, w }; };
    if (due(2)) yield; const C = all.map(cellsOf), step = [d[1] * d[2], d[2], 1]; for (const { no } of C) for (const k of no) if (k >= 0) dense[k] = 0; const ring = []; for (let k = 0; k < dense.length; k++) if (dense[k] === 0) for (const s of step) for (const e of [k - s, k + s]) if (e >= 0 && e < dense.length && dense[e] < 0) ring.push(e); for (const k of ring) dense[k] = 0; let N = 0; const down = new Int32Array(d[0] + 1); for (let k = 0; k < dense.length; k++) { if (k % step[0] === 0) down[k / step[0]] = N; if (dense[k] === 0) dense[k] = N++; } down[d[0]] = N;
    const nbr = new Int32Array(6 * N).fill(-1); for (let k = 0; k < dense.length; k++) if (dense[k] >= 0) step.forEach((s, c) => { if (k - s >= 0) nbr[6 * dense[k] + c] = dense[k - s]; if (k + s < dense.length) nbr[6 * dense[k] + 3 + c] = dense[k + s]; }); for (const { no } of C) for (let i = 0; i < no.length; i++) if (no[i] >= 0) no[i] = dense[no[i]];

    const from = (y) => { const r = Math.min(d[0], Math.max(0, Math.floor(d[0] - 1 - (y - lo[1]) / NODE))); let a = 0, b = L; while (a < b) { const m = (a + b) >> 1; if (X[3 * m + 1] > y) a = m + 1; else b = m; } return [down[r], a]; }; Object.assign(plan, { N, nbr, cx: C[0], cq: C[1], cv: C[2], from });
    return PLANS.set(key, plan);
}

function beside(lines, X, L, cross, seen, far) {
    const all = lines.flatMap((l) => [...l]), line = new Int32Array(L).fill(-1), Z = new Float32Array(3 * all.length); lines.forEach((l, k) => { for (const i of l) line[i] = k; }); all.forEach((l, k) => { for (let c = 0; c < 3; c++) Z[3 * k + c] = X[3 * l + c]; }); const box = new Cells(Z, all.length, far);
    for (const l of all) { const x = X[3 * l], y = X[3 * l + 1], z = X[3 * l + 2], r = Math.hypot(x, z + 0.012) || 1, sx = -(z + 0.012) / r, sz = x / r, best = [9, 9], who = [-1, -1]; box.near(x, y, z, 1, (k) => { const o = all[k]; if (line[o] === line[l]) return; const u = Z[3 * k] - x, v = Z[3 * k + 1] - y, w = Z[3 * k + 2] - z, d = u * u + v * v * 4 + w * w, s = u * sx + w * sz > 0 ? 1 : 0; if (d < far * far && d < best[s]) { best[s] = d; who[s] = o; } }); for (const o of who) { if (o < 0) continue; const [a, b] = l < o ? [l, o] : [o, l], k = a * L + b; if (seen.has(k)) continue; seen.add(k); cross.a.push(a); cross.b.push(b); cross.l.push(Math.hypot(X[3 * a] - X[3 * b], X[3 * a + 1] - X[3 * b + 1], X[3 * a + 2] - X[3 * b + 2])); } } return cross;
}

const middles = (g) => { const c = g.attributes._furcenter ?? g.attributes.furCenter; return (i, k) => c.getComponent(i, k); };

function restPoints(plan, P, inv, { at, turn }, mid, out, l0 = 0) {
    const { L, id, q4, b4, w4 } = plan; for (let l = l0; l < L; l++) {
        const i = id[l]; let x, y, z; if (mid) { x = mid(i, 0); y = mid(i, 1); z = mid(i, 2); } else { x = P[3 * i]; y = P[3 * i + 1]; z = P[3 * i + 2]; } let a = 0, b = 0, c = 0;
        for (let k = 4 * l; k < 4 * l + 4; k++) { const q = q4[k]; if (q === -2) continue; const e = 3 * (q < 0 ? plan.head : b4[k]), s = w4[k];                                                          let u = x + inv[e], v = y + inv[e + 1], r = z + inv[e + 2]; if (q >= 0) { if (turn) { const t = 4 * q, qx = turn[t], qy = turn[t + 1], qz = turn[t + 2], qw = turn[t + 3], f = 2 * (qy * r - qz * v), g = 2 * (qz * u - qx * r), o = 2 * (qx * v - qy * u), u1 = u + qw * f + (qy * o - qz * g), v1 = v + qw * g + (qz * f - qx * o); r += qw * o + (qx * g - qy * f); u = u1; v = v1; } u += at[3 * q]; v += at[3 * q + 1]; r += at[3 * q + 2]; } a += s * u; b += s * v; c += s * r; }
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
    const hangs = bones.map((b) => (HANGS.test(b.name) ? 1 : HALF_HANGS.test(b.name) ? 0.5 : 0)), limb = Float32Array.from({ length: m }, (_, k) => [0, 1, 2, 3].reduce((s, c) => s + S[4 * k + c] * hangs[J[4 * k + c]], 0)); const out = { no: Int32Array.from(no), J, S, arm, limb, m, still, bent }; uppers.set(cut, out); return out;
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

const NECK_GLIDES = 0.011;
function seatOf(s, bones, inv, head) {
    const at = (n) => bones.findIndex((b) => b.name === n), trunk = at('spine_05'); if (!(s > 0.01) || trunk < 0) return null; const no = new Map(bones.map((b, i) => [b, i])), rad = s / 57.29578, M = [];
    const X = (a) => [1, 0, 0, 0, Math.cos(a), -Math.sin(a), 0, Math.sin(a), Math.cos(a)], Y = (a) => [Math.cos(a), 0, Math.sin(a), 0, 1, 0, -Math.sin(a), 0, Math.cos(a)], mul = (A, B) => [0, 1, 2].flatMap((r) => [0, 1, 2].map((c) => A[3 * r] * B[c] + A[3 * r + 1] * B[3 + c] + A[3 * r + 2] * B[6 + c]));
    const both = (A, B) => { const R = mul([A[0], A[1], A[2], A[4], A[5], A[6], A[8], A[9], A[10]], [B[0], B[1], B[2], B[4], B[5], B[6], B[8], B[9], B[10]]), o = new Float64Array(12); for (let r = 0; r < 3; r++) { for (let c = 0; c < 3; c++) o[4 * r + c] = R[3 * r + c]; o[4 * r + 3] = A[4 * r] * B[3] + A[4 * r + 1] * B[7] + A[4 * r + 2] * B[11] + A[4 * r + 3]; } return o; };
    const about = (i, R) => { const J = [-inv[3 * i], -inv[3 * i + 1], -inv[3 * i + 2]], o = new Float64Array(12); for (let r = 0; r < 3; r++) { for (let c = 0; c < 3; c++) o[4 * r + c] = R[3 * r + c]; o[4 * r + 3] = J[r] - R[3 * r] * J[0] - R[3 * r + 1] * J[1] - R[3 * r + 2] * J[2]; } return o; };
    const back = (A) => { const o = new Float64Array(12); for (let r = 0; r < 3; r++) { for (let c = 0; c < 3; c++) o[4 * r + c] = A[4 * c + r]; o[4 * r + 3] = -(A[r] * A[3] + A[4 + r] * A[7] + A[8 + r] * A[11]); } return o; };
    const turn = new Map(); let sum = 0; for (const [n, d] of Object.entries(STANCE.BACK)) { turn.set(at(n), X(d * rad)); sum += d; } turn.set(at('neck_01'), X(STANCE.NECK * rad)); turn.set(head, X(-(sum + STANCE.NECK) * rad)); for (const [e, k] of [['L', -1], ['R', 1]]) { turn.set(at('clavicle_' + e), Y(k * STANCE.SHOULDER * rad)); turn.set(at('upperarm_' + e), mul(X(-sum * rad), Y(-k * STANCE.SHOULDER * rad))); }
    const one = Float64Array.of(1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0), goes = (i) => { if (M[i]) return M[i]; const p = no.get(bones[i].parent), A = p === undefined ? one : goes(p), R = turn.get(i); return (M[i] = R ? both(A, about(i, R)) : A); }; const T1 = back(goes(trunk)), L = bones.map((_, i) => both(T1, goes(i)));
    const j = [-inv[3 * head], -inv[3 * head + 1], -inv[3 * head + 2]], H = L[head].slice(); for (let r = 0; r < 3; r++) H[4 * r + 3] += H[4 * r] * j[0] + H[4 * r + 1] * j[1] + H[4 * r + 2] * j[2] - j[r]; H[11] += NECK_GLIDES * s; return { L, H, B: back(H), j };
}

const through3 = (A, x, y, z, o, w = 1) => { o[0] = A[0] * x + A[1] * y + A[2] * z + w * A[3]; o[1] = A[4] * x + A[5] * y + A[6] * z + w * A[7]; o[2] = A[8] * x + A[9] * y + A[10] * z + w * A[11]; return o; };

function seated({ L, j }, { J, S }, list, P, N, m0) { const a = [0, 0, 0], b = [0, 0, 0]; for (let l = 0; l < list.length; l++) { const k = 4 * list[l], p = 3 * (m0 + l), x = P[p] + j[0], y = P[p + 1] + j[1], z = P[p + 2] + j[2]; let u = 0, v = 0, w = 0, d = 0, e = 0, f = 0; for (let c = k; c < k + 4; c++) { const s = S[c]; if (!s) continue; through3(L[J[c]], x, y, z, a); through3(L[J[c]], N[p], N[p + 1], N[p + 2], b, 0); u += s * a[0]; v += s * a[1]; w += s * a[2]; d += s * b[0]; e += s * b[1]; f += s * b[2]; } P[p] = u - j[0]; P[p + 1] = v - j[1]; P[p + 2] = w - j[2]; const g = Math.hypot(d, e, f) || 1; N[p] = d / g; N[p + 1] = e / g; N[p + 2] = f / g; } }

const PICTURE = 64;

const DV = 0.016, roundOf = (nu, nv, low) => ({ nu, nv, low, ball: (low + (nv - 1) * DV) * 2 / Math.PI }), TRUNK = roundOf(64, 29, -0.19), LIMB = roundOf(32, 17, -0.15), TALL = TRUNK.nv + LIMB.nv;
const DISC = 0.030, SUNK = DISC * DISC * BOW, SLOPE = 1.15;
const into = (F, x, y, z, o) => { const a = x - F[9], b = y - F[10], c = z - F[11]; o[0] = F[0] * a + F[1] * b + F[2] * c; o[1] = F[3] * a + F[4] * b + F[5] * c; o[2] = F[6] * a + F[7] * b + F[8] * c; return o; };
const turned3 = (F, x, y, z, o) => { o[0] = F[0] * x + F[1] * y + F[2] * z; o[1] = F[3] * x + F[4] * y + F[5] * z; o[2] = F[6] * x + F[7] * y + F[8] * z; return o; }, back3 = (F, x, y, z, o) => { o[0] = F[0] * x + F[3] * y + F[6] * z; o[1] = F[1] * x + F[4] * y + F[7] * z; o[2] = F[2] * x + F[5] * y + F[8] * z; return o; };
class Round {

    constructor({ nu, nv, low, ball }, V, col, row) {
        const n = nu * nv; Object.assign(this, { nu, nv, low, ball, n, V, F: new Float32Array(n), B: new Float32Array(n), add: new Float32Array(n), G: new Float32Array(n), goes: false, slim: Array.from({ length: nv }, (_, j) => { const c = Math.cos(Math.max(0, low + j * DV) / ball); return c < 0.75 ? Math.min(12, Math.max(1, Math.round(0.6 / Math.max(0.04, c)))) : 0; }), neck: false, any: false, turn: nu / (2 * Math.PI) }); this.at = new Int32Array(n); this.foot = new Float32Array(nv); this.D = new Float32Array(3 * n); this.across = new Float32Array(nv);
        for (let j = 0; j < nv; j++) { const v = low + j * DV, f = Math.max(0, v) / ball; this.foot[j] = Math.min(0, v); this.across[j] = SLOPE * ball * Math.max(0.12, Math.cos(f)) / this.turn; for (let i = 0; i < nu; i++) { const k = j * nu + i, a = i / this.turn; this.at[k] = 4 * ((row + j) * PICTURE + col + i); this.D[3 * k] = Math.sin(a) * Math.cos(f); this.D[3 * k + 1] = Math.sin(f); this.D[3 * k + 2] = Math.cos(a) * Math.cos(f); } }
    }

    lay(x, y, z, u, v, w, gone = 0) {
        const { nu, nv, low, ball, turn, F, D, foot, G } = this, rho = Math.sqrt(x * x + z * z) + 1e-5, up = y > 0, R = up ? Math.sqrt(rho * rho + y * y) : rho, fv = ((up ? ball * Math.atan2(y, rho) : y) - low) / DV, dv = (up ? DISC * ball / R : DISC) / DV, fu = Math.atan2(x, z) * turn, du = rho < 1.2 * DISC ? nu / 2 : Math.min(nu / 2 - 1, DISC / rho * turn);
        const j1 = Math.min(nv - 1, Math.floor(fv + dv)), e0 = Math.ceil(fu - du), e1 = Math.floor(fu + du), pn = x * u + y * v + z * w, pp = x * x + y * y + z * z, out = 1 / (DISC * DISC); for (let j = Math.max(0, Math.ceil(fv - dv)); j <= j1; j++) {
            const f = foot[j], row = j * nu, an = pn - f * v, aa = pp - 2 * f * y + f * f; for (let e = e0; e <= e1; e++) {
                const k = row + (e < 0 ? e + nu : e >= nu ? e - nu : e), o = 3 * k, a = D[o], b = D[o + 1], c = D[o + 2], s = a * u + b * v + c * w; if (s < 0.15) continue; const t = an / s, d = (t * t - 2 * t * (a * x + b * (y - f) + c * z) + aa) * out; if (d >= 1) continue;
                let h = d * SUNK; if (d > 0.55) h += 0.08 * (d - 0.55) * (d - 0.55); h = t - h / s; if (h > F[k]) { F[k] = h; G[k] = gone; }
            }
        }
    }

    even() {

        if (this.goes) { const { nu, n, G, B } = this; for (let k = 0; k < n; k++) { const i = k % nu; B[k] = Math.max(G[k], G[i ? k - 1 : k + nu - 1], G[i < nu - 1 ? k + 1 : k - nu + 1], k >= nu ? G[k - nu] : 0, k < n - nu ? G[k + nu] : 0); } G.set(B); }
        const { nu, nv, n, F, B, add, across } = this, less = SLOPE * DV, last = nu - 1;
        for (let j = 0; j < nv; j++) { const row = j * nu, side = across[j]; let was = F[row + last] - side; for (let k = row; k <= row + last; k++) { let v = F[k]; if (was > v) v = was; if (j) { const d = F[k - nu] - less; if (d > v) v = d; } F[k] = v; was = v - side; } }
        for (let j = nv - 1; j >= 0; j--) { const row = j * nu, side = across[j]; let was = F[row] - side; for (let k = row + last; k >= row; k--) { let v = F[k]; if (was > v) v = was; if (j < nv - 1) { const d = F[k + nu] - less; if (d > v) v = d; } F[k] = v; was = v - side; } }
        for (let j = 0; j < nv; j++) { const row = j * nu; let a = F[row + last], b = F[row]; const first = b; for (let k = row; k < row + last; k++) { const c = F[k + 1]; B[k] = 0.25 * (a + c) + 0.5 * b; a = b; b = c; } B[row + last] = 0.25 * (a + first) + 0.5 * b; }
        for (let k = 0; k < n; k++) F[k] = 0.25 * (B[k < nu ? k : k - nu] + B[k >= n - nu ? k : k + nu]) + 0.5 * B[k] + (this.goes && add[k] < 0 ? add[k] * (1 - this.G[k]) : add[k]);

        if (this.neck) for (let j = 0; j < nv - 1; j++) { const h = this.slim[j]; if (!h) continue; const row = j * nu, w = 1 / (2 * h + 1); for (let turn = 0; turn < 2; turn++) { let s = 0; for (let e = -h; e <= h; e++) s += F[row + (e + nu) % nu]; for (let i = 0; i < nu; i++) { B[i] = s * w; s += F[row + (i + h + 1) % nu] - F[row + (i - h + nu) % nu]; } for (let i = 0; i < nu; i++) F[row + i] = B[i]; } }
        this.any = true; return this.write();
    }
    write() {
        const { nu, nv, n, F, V, at } = this, last = nu - 1; let most = 0; { let s = 0; for (let k = n - nu; k < n; k++) s += F[k]; F.fill(s / nu, n - nu, n); } for (let j = 0; j < nv; j++) { const row = j * nu, up = j < nv - 1 ? nu : 0, down = j ? nu : 0, half = up && down ? 0.5 : 1; let p = at[row], a = F[row + last], b = F[row]; const first = b; for (let k = row; k <= row + last; k++, p += 4) { const c = k < row + last ? F[k + 1] : first, d = b - V[p]; if (d > most) most = d; else if (-d > most) most = -d; V[p] = b; V[p + 1] = 0.5 * (c - a); V[p + 2] = half * (F[k + up] - F[k - down]); a = b; b = c; } } return most;
    }

    raise(T) { for (let k = 0; k < this.n; k++) if (T[k] > this.F[k]) this.F[k] = T[k]; this.write(); }
    clear() { this.F.fill(0); if (this.goes) this.G.fill(0); }

    read(x, y, z, g, cell = null) {
        const { nu, nv, low, ball, turn, V, at } = this, r2 = x * x + z * z + 1e-10, rho = Math.sqrt(r2), up = y > 0 ? y : 0, R = Math.sqrt(r2 + up * up), a = Math.atan2(x, z) * turn + nu, i0 = Math.floor(a), fu = a - i0, i = i0 % nu, i1 = i === nu - 1 ? 0 : i + 1, b = Math.min(nv - 1.001, Math.max(0, ((y > 0 ? ball * Math.atan2(y, rho) : y) - low) / DV)), j = Math.floor(b), fv = b - j;
        const p = at[j * nu + i], q = at[j * nu + i1], r = at[(j + 1) * nu + i], s = at[(j + 1) * nu + i1], w0 = (1 - fu) * (1 - fv), w1 = fu * (1 - fv), w2 = (1 - fu) * fv, w3 = fu * fv, F = w0 * V[p] + w1 * V[q] + w2 * V[r] + w3 * V[s], Fu = (w0 * V[p + 1] + w1 * V[q + 1] + w2 * V[r + 1] + w3 * V[s + 1]) * turn / r2, Fv = (w0 * V[p + 2] + w1 * V[q + 2] + w2 * V[r + 2] + w3 * V[s + 2]) / DV;
        let gx = x / R - Fu * z, gy = up / R, gz = z / R + Fu * x; if (y > 0) { const m = Fv * ball / (R * R); gx += m * x * y / rho; gy -= m * rho; gz += m * z * y / rho; } else gy -= Fv; const l = Math.sqrt(gx * gx + gy * gy + gz * gz); if (g) { g[0] = gx / l; g[1] = gy / l; g[2] = gz / l; } if (cell) { cell.i = i; cell.i1 = i1; cell.j = j; cell.l = l; cell.fu = fu; cell.fv = fv; } return (R - F) / l;
    }
}

const SOFT = 0.0012, FETCH = [0.09, 0.12], KEEPS = 0.0023, ROUND_KEEPS = 0.0003;
const lifted = (d, c) => { const t = d - c; if (t >= SOFT) return 0; const w = t <= -SOFT ? -t : (SOFT - t) * (SOFT - t) / (4 * SOFT); return d > -FETCH[0] ? w : w * (1 - softly(FETCH[0], FETCH[1], -d)); };

const HANGS = /^(upperarm|lowerarm|elbow|wrist|hand|thumb|index|middle|ring|pinky|helper_(elbow|wrist))/, HALF_HANGS = /^helper_(shoulder|armpit)/;

const UNDER = 0.10, UNDER_HOOD = 0.085;
function trunkFrame(P, K, high, under = UNDER) {
    const y0 = high - under, mid = (y) => { let a = 9, b = -9; for (let p = 0; p < 3 * K; p += 3) if (Math.abs(P[p]) < 0.07 && Math.abs(P[p + 1] - y) < 0.045) { a = Math.min(a, P[p + 2]); b = Math.max(b, P[p + 2]); } return b - a > 0.12 ? (a + b) / 2 : null; }, a = mid(y0) ?? mid(y0 + 0.04) ?? -0.01, b = mid(y0 - 0.14), lean = b === null ? 0 : Math.max(-0.35, Math.min(0.35, (b - a) / 0.14)), l = Math.hypot(1, lean);
    return Float64Array.of(1, 0, 0, 0, 1 / l, -lean / l, 0, lean / l, 1 / l, 0, y0, a);
}

function alongWith(F, A, B, K) {
    const w = new Float64Array(K), e0 = new Float64Array(K); for (let k = 0; k < K; k++) { const p = 3 * k; w[k] = e0[k] = A[p + 2] < 0.03 && Math.hypot(A[p], A[p + 2]) < 0.16 ? softly(-0.17, -0.06, A[p + 1]) : 0; } let ay = 0, az = 0, by = 0, bz = 0, C = 1, S = 0;

    for (let look = 0; look < 4; look++) {
        let s = 0, c = 0, d = 0; ay = az = by = bz = 0; for (let k = 0, p = 0; k < K; k++, p += 3) { const e = w[k]; if (!e) continue; s += e; ay += e * A[p + 1]; az += e * A[p + 2]; by += e * B[p + 1]; bz += e * B[p + 2]; } if (s < 1) return null; ay /= s; az /= s; by /= s; bz /= s;
        for (let k = 0, p = 0; k < K; k++, p += 3) { const e = w[k]; if (!e) continue; const u = A[p + 1] - ay, v = A[p + 2] - az, x = B[p + 1] - by, y = B[p + 2] - bz; c += e * (u * x + v * y); d += e * (u * y - v * x); } const a = Math.max(-0.7, Math.min(0.7, Math.atan2(d, c))); C = Math.cos(a); S = Math.sin(a);
        for (let k = 0, p = 0; k < K; k++, p += 3) { if (!e0[k]) continue; const u = A[p + 1] - ay, v = A[p + 2] - az, m = ((B[p + 1] - by - C * u + S * v) ** 2 + (B[p + 2] - bz - S * u - C * v) ** 2) / 1.6e-5; w[k] = e0[k] / (1 + m); }
    } const o = Float64Array.from(F); for (let r = 0; r < 9; r += 3) { o[r + 1] = C * F[r + 1] - S * F[r + 2]; o[r + 2] = S * F[r + 1] + C * F[r + 2]; } o[10] = by + C * (F[10] - ay) - S * (F[11] - az); o[11] = bz + S * (F[10] - ay) + C * (F[11] - az); return o;
}

function limbFrame(way, cols, at) {
    const l = Math.hypot(...way), Y = way.map((v) => -v / l), k = Y[2], z = [-k * Y[0], -k * Y[1], 1 - k * Y[2]], m = Math.hypot(...z), Z = z.map((v) => v / m), X = [Y[1] * Z[2] - Y[2] * Z[1], Y[2] * Z[0] - Y[0] * Z[2], Y[0] * Z[1] - Y[1] * Z[0]], F = new Float64Array(12); [X, Y, Z].forEach((r, q) => { for (let c = 0; c < 3; c++) F[3 * q + c] = r[0] * cols[c] + r[1] * cols[3 + c] + r[2] * cols[6 + c]; }); F.set(at, 9); return F;
}

const threeRounds = (V = new Float32Array(4 * PICTURE * TALL)) => [new Round(TRUNK, V, 0, 0), new Round(LIMB, V, 0, TRUNK.nv), new Round(LIMB, V, LIMB.nu, TRUNK.nv)];

const limbsOf = (bones, inv) => [['L', -1], ['R', 1]].map(([s, d]) => { const a = bones.findIndex((b) => b.name === 'upperarm_' + s), e = bones.findIndex((b) => b.name === 'lowerarm_' + s); return a < 0 || e < 0 ? null : [a, [0, 1, 2].map((c) => inv[3 * a + c] - inv[3 * e + c]), d * STAND]; });

function framesAtRest(P, K, inv, head, limbs, under = UNDER) {
    const at = (l) => [0, 1, 2].map((c) => inv[3 * head + c] - inv[3 * l[0] + c]), there = limbs.filter(Boolean), high = there.length ? there.reduce((s, l) => s + at(l)[1], 0) / there.length : -0.14;
    return [trunkFrame(P, K, high, under), ...limbs.map((l) => (l ? limbFrame(l[1], [Math.cos(l[2]), Math.sin(l[2]), 0, -Math.sin(l[2]), Math.cos(l[2]), 0, 0, 0, 1], at(l)) : new Float64Array(12)))];
}

const asker = (rounds, frames) => { const q = [0, 0, 0], v = [0, 0, 0]; return (x, y, z, g) => { into(frames[0], x, y, z, q); let d = rounds[0].read(q[0], q[1], q[2], g ? v : null); if (g) back3(frames[0], v[0], v[1], v[2], g); const s = x > 0 ? 1 : 2; if (rounds[s].any) { into(frames[s], x, y, z, q); const e = rounds[s].read(q[0], q[1], q[2], g ? v : null); if (e < d) { d = e; if (g) back3(frames[s], v[0], v[1], v[2], g); } } return d; }; };

const SOFTLY = 1.05, outOf = (rounds, frames) => { const q = [0, 0, 0], v = [0, 0, 0], m = [0, 0, 0], n = [0, 0, 0]; return (x, y, z, c, o) => {
    into(frames[0], x, y, z, q); const d1 = rounds[0].read(q[0], q[1], q[2], v), s1 = c - d1; back3(frames[0], v[0], v[1], v[2], m); const s = x > 0 ? 1 : 2; let d2 = 9, s2 = -9, k = 0, a = 0, b = 0; if (rounds[s].any) { into(frames[s], x, y, z, q); d2 = rounds[s].read(q[0], q[1], q[2], v); s2 = c - d2; back3(frames[s], v[0], v[1], v[2], n); k = m[0] * n[0] + m[1] * n[1] + m[2] * n[2]; }
    if (s1 > 0 && s2 <= k * s1 / SOFTLY) a = s1 / SOFTLY; else if (s2 > 0 && s1 <= k * s2 / SOFTLY) b = s2 / SOFTLY; else if (s1 > 0 || s2 > 0) { const e = 1 / (SOFTLY * SOFTLY - k * k); a = Math.max(0, (SOFTLY * s1 - k * s2) * e); b = Math.max(0, (SOFTLY * s2 - k * s1) * e); }
    for (let i = 0; i < 3; i++) o[i] = a * m[i] + b * n[i]; const d = Math.min(d1, d2); if (!(a > 1e-6 || b > 1e-6)) return d;
    into(frames[0], x + o[0], y + o[1], z + o[2], q); let e = rounds[0].read(q[0], q[1], q[2], null); if (rounds[s].any) { into(frames[s], x + o[0], y + o[1], z + o[2], q); e = Math.min(e, rounds[s].read(q[0], q[1], q[2], null)); } if (e > c) { const t = Math.max(0.15, (c - d) / (e - d)); o[0] *= t; o[1] *= t; o[2] *= t; } return d;
}; };

function pillar({ n, nu, foot, D }, F, radius, top = 0.03) { const T = new Float32Array(n), a = [0, 0, 0], d = [0, 0, 0]; for (let k = 0; k < n; k++) { back3(F, 0, foot[(k / nu) | 0], 0, a); for (let c = 0; c < 3; c++) a[c] += F[9 + c]; back3(F, D[3 * k], D[3 * k + 1], D[3 * k + 2], d); const z = a[2] - MID, A = d[0] * d[0] + d[2] * d[2] + 1e-9, B = a[0] * d[0] + z * d[2], C = a[0] * a[0] + z * z - radius * radius, q = B * B - A * C; if (q <= 0) continue; let t = (-B + Math.sqrt(q)) / A; if (a[1] + t * d[1] > top) t = d[1] > 0.05 ? (top - a[1]) / d[1] : 0; if (a[1] + t * d[1] < -0.12) continue; T[k] = t; } return T; }

function layAll(rounds, frames, P, N, on, only = 7, gone = null) {
    let most = 0; const p = [0, 0, 0], n = [0, 0, 0]; rounds.forEach((r, s) => { if (!(only >> s & 1)) return; if (!on[s].length) { if (r.any !== null) { for (const k of r.at) { r.V[k] = -1; r.V[k + 1] = r.V[k + 2] = 0; } r.any = null; } return; } r.goes = !!gone; r.clear(); const F = frames[s]; for (const k of on[s]) { const o = 3 * k; into(F, P[o], P[o + 1], P[o + 2], p); turned3(F, N[o], N[o + 1], N[o + 2], n); r.lay(p[0], p[1], p[2], n[0], n[1], n[2], gone ? gone[k] : 0); } most = Math.max(most, r.even()); }); return most;
}

const TURNS = 41, TURN = 5 / 57.29578, ROWS = 64, ROW = 0.006, HIGH = 0.16, MID = -0.012;
const FLOOR = 0.10, AIR = 0.014, flat = (t) => FLOOR * t + AIR * (1 - Math.exp(-t * (1 - FLOOR) / AIR)), turnOf = (x, z) => Math.atan2(x, MID - z) / TURN + 20;

const LIES = 0.013;
function skinRound(P, ox, oy, oz) {
    const R = new Float32Array(TURNS * ROWS); for (let p = 0; p < P.length; p += 3) { const y = P[p + 1] - oy, v = (HIGH - y) / ROW; if (v < 0 || v > ROWS) continue; const x = P[p] - ox, z = P[p + 2] - oz, r = Math.hypot(x, z - MID); if (z > 0.06 || r > 0.20 || r < 0.03) continue; const u = turnOf(x, z), w = Math.min(3, 0.008 / r / TURN + 0.5); for (let k = Math.max(0, Math.ceil(u - w)); k <= Math.min(TURNS - 1, u + w); k++) for (let q = Math.max(0, Math.ceil(v - 1.5)); q <= Math.min(ROWS - 1, v + 1.5); q++) if (r > R[k * ROWS + q]) R[k * ROWS + q] = r; }
    for (let k = 0; k < TURNS; k++) { let had = 0; for (let q = ROWS - 1; q >= 0; q--) { const o = k * ROWS + q; if (R[o]) had = R[o]; else R[o] = had; } } return R;
}

function hoodOf({ X, a, b, f }, P, m) {
    const rim = new Float32Array(TURNS).fill(-9), far = new Float32Array(TURNS * ROWS), low = new Float32Array(TURNS).fill(9); let any = false; for (let p = 0; p < 3 * m; p += 3) { const y = P[p + 1], r = Math.hypot(P[p], P[p + 2] - MID), u = Math.round(turnOf(P[p], P[p + 2])), v = Math.round((HIGH - y) / ROW); if (u < 0 || u >= TURNS || v < 0 || v >= ROWS) continue; if (y > rim[u]) rim[u] = y; if (r > far[u * ROWS + v]) far[u * ROWS + v] = r; if (y > -0.03 && r > 0.105 && u > 4 && u < 36) any = true; }
    if (!any) return null; for (let s = 0; s < a.length; s++) { const i = 3 * a[s], j = 3 * b[s], t = f[s], x = X[i] * (1 - t) + X[j] * t, y = X[i + 1] * (1 - t) + X[j + 1] * t, z = X[i + 2] * (1 - t) + X[j + 2] * t, u = Math.round(turnOf(x, z)); if (u >= 0 && u < TURNS && y < low[u]) low[u] = y; }
    const W = Float32Array.from({ length: TURNS }, (_, u) => (low[u] > 8 || rim[u] < -8 ? 0 : softly(0.012, 0.035, rim[u] - low[u])) * (1 - softly(35, 62, Math.abs(u - 20) * 5))), most = Math.max(...W);

    const all = W.reduce((s, w) => s + (w > 0.5 ? 1 : 0), 0) >= 9; { const o = W.slice(); if (!all) for (let u = 0; u < TURNS; u++) for (let e = -3; e <= 3; e++) W[u] = Math.max(W[u], o[u + e] ?? 0); }
    for (let e = 0; e < 2; e++) { const o = W.slice(); for (let u = 0; u < TURNS; u++) W[u] = Math.max(o[u], (o[u - 1] ?? 0) * 0.8, (o[u + 1] ?? 0) * 0.8); } for (let e = 0; e < 2; e++) { const o = W.slice(); for (let u = 0; u < TURNS; u++) W[u] = 0.25 * (o[u - 1] ?? 0) + 0.5 * o[u] + 0.25 * (o[u + 1] ?? 0); }
    if (most > 0.5) return { W, inside: null, all }; const inside = new Uint8Array(m); for (let p = 0; p < 3 * m; p += 3) if (P[p + 1] > -0.09 && Math.hypot(P[p], P[p + 2] - MID) > 0.06 && Math.abs(turnOf(P[p], P[p + 2]) - 20) < 9.5) inside[p / 3] = 1; return { W: null, inside };
}

function press({ W, all }, X, ids, ox, oy, oz, skin) {

    const inner = new Float32Array(TURNS * ROWS).fill(9); for (const i of ids) { const x = X[3 * i] - ox, y = X[3 * i + 1] - oy, z = X[3 * i + 2] - oz, r = Math.hypot(x, z - MID), u = turnOf(x, z), v = (HIGH - y) / ROW; if (u < -1 || u > TURNS || v < -2 || v > ROWS + 1) continue; const w = Math.min(3, 0.010 / Math.max(0.04, r) / TURN + 0.5); for (let k = Math.max(0, Math.ceil(u - w)); k <= Math.min(TURNS - 1, u + w); k++) for (let q = Math.max(0, Math.ceil(v - 2)); q <= Math.min(ROWS - 1, v + 2); q++) if (r < inner[k * ROWS + q]) inner[k * ROWS + q] = r; }
    for (let k = 0; k < TURNS; k++) { let had = -1; for (let q = 0; q < ROWS; q++) if (inner[k * ROWS + q] < 8) { if (had < 0) inner.fill(inner[k * ROWS + q], k * ROWS, k * ROWS + q); else for (let e = had + 1; e < q; e++) inner[k * ROWS + e] = inner[k * ROWS + had] + (inner[k * ROWS + q] - inner[k * ROWS + had]) * (e - had) / (q - had); had = q; } if (had >= 0) inner.fill(inner[k * ROWS + had], k * ROWS + had, k * ROWS + ROWS); }

    for (let k = 0; k < TURNS; k++) for (let q = ROWS - 2; q >= 0; q--) inner[k * ROWS + q] = Math.min(inner[k * ROWS + q], inner[k * ROWS + q + 1] + 0.25 * ROW);
    for (let e = 0; e < 3; e++) { const o = inner.slice(); for (let k = 0; k < TURNS; k++) for (let q = 0; q < ROWS; q++) { let s = 0, w = 0; for (let g = Math.max(0, k - 1); g <= Math.min(TURNS - 1, k + 1); g++) for (let h = Math.max(0, q - 1); h <= Math.min(ROWS - 1, q + 1); h++) { const v = o[g * ROWS + h]; if (v > 8) continue; const c = (g === k ? 2 : 1) * (h === q ? 2 : 1); s += c * v; w += c; } if (w) inner[k * ROWS + q] = s / w; } }
    const sinks = new Float32Array(TURNS * ROWS); if (all && skin) { for (let k = 0; k < TURNS; k++) { const f = 1 - softly(45, 65, Math.abs(k - 20) * 5); if (f > 0) for (let q = 0; q < ROWS; q++) { const o = k * ROWS + q; if (inner[o] < 8 && skin[o]) sinks[o] = f * Math.max(0, inner[o] - skin[o] - LIES); } }
        for (let e = 0; e < 3; e++) { const o = sinks.slice(); for (let k = 1; k + 1 < TURNS; k++) for (let q = 1; q + 1 < ROWS; q++) { const i = k * ROWS + q; sinks[i] = 0.25 * o[i] + 0.125 * (o[i - 1] + o[i + 1] + o[i - ROWS] + o[i + ROWS]) + 0.0625 * (o[i - ROWS - 1] + o[i - ROWS + 1] + o[i + ROWS - 1] + o[i + ROWS + 1]); } } }
    const goes = (x, y, z, out) => {
        out[0] = x; out[1] = y; out[2] = z; const r = Math.hypot(x, z - MID), u = turnOf(x, z), v = (HIGH - y) / ROW; if (!(u > 0 && u < TURNS - 1) || v < 0 || r < 0.03) return false; const i = Math.floor(u), fu = u - i, w = (W[i] * (1 - fu) + W[i + 1] * fu) * (1 - softly(0.17, 0.225, -y)); if (w < 0.004) return false;
        const j = Math.min(ROWS - 2, Math.floor(v)), fv = Math.min(1, v - j), o = i * ROWS + j, n = (inner[o] * (1 - fv) + inner[o + 1] * fv) * (1 - fu) + (inner[o + ROWS] * (1 - fv) + inner[o + ROWS + 1] * fv) * fu, t = r - n; if (n > 8) return false; const s = (sinks[o] * (1 - fv) + sinks[o + 1] * fv) * (1 - fu) + (sinks[o + ROWS] * (1 - fv) + sinks[o + ROWS + 1] * fv) * fu; if (t <= 0 && s < 1e-5) return false;
        const k = Math.max(0.02, (t > 0 ? n + t + (flat(t) - t) * w : r) - s * w) / r; out[0] = x * k; out[2] = MID + (z - MID) * k; return true;
    };
    const o = [0, 0, 0]; for (const i of ids) if (goes(X[3 * i] - ox, X[3 * i + 1] - oy, X[3 * i + 2] - oz, o)) { X[3 * i] = o[0] + ox; X[3 * i + 1] = o[1] + oy; X[3 * i + 2] = o[2] + oz; } return goes;
}

const upHere = (x, y, z) => y > -0.24 && z < 0.06 && Math.hypot(x, z - MID) < 0.30;
const upThere = new WeakMap(), aroundNeck = (cut, ox, oy, oz) => { if (!upThere.has(cut)) { const l = []; for (let i = 0; i < cut.n; i++) { const x = cut.pos0[3 * i] - ox, y = cut.pos0[3 * i + 1] - oy, z = cut.pos0[3 * i + 2] - oz; if (upHere(x, y, z)) l.push(i); } upThere.set(cut, Int32Array.from(l)); } return upThere.get(cut); };

function bent(goes, x, y, z, N, o) { const a = Math.abs(N[o]) < 0.8 ? [1, 0, 0] : [0, 1, 0], n = [N[o], N[o + 1], N[o + 2]], s = [n[1] * a[2] - n[2] * a[1], n[2] * a[0] - n[0] * a[2], n[0] * a[1] - n[1] * a[0]], l = Math.hypot(...s) || 1, e = 0.002, u = s.map((v) => v / l), v = [n[1] * u[2] - n[2] * u[1], n[2] * u[0] - n[0] * u[2], n[0] * u[1] - n[1] * u[0]], A = [0, 0, 0], B = [0, 0, 0], C = [0, 0, 0]; goes(x, y, z, A); goes(x + e * u[0], y + e * u[1], z + e * u[2], B); goes(x + e * v[0], y + e * v[1], z + e * v[2], C); for (let c = 0; c < 3; c++) { B[c] -= A[c]; C[c] -= A[c]; } const p = [B[1] * C[2] - B[2] * C[1], B[2] * C[0] - B[0] * C[2], B[0] * C[1] - B[1] * C[0]], m = Math.hypot(...p) || 1; N[o] = p[0] / m; N[o + 1] = p[1] / m; N[o + 2] = p[2] / m; }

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
function* layRopes({ ropes, half, L }, X0, X1, cells, P, N, feel, way, high = null) {
    const out = new Float32Array(3 * L), at = [], long = [], thick = [], rope = [], place = []; const S = [];
    for (const rows of ropes) {
        const n = rows.length, l = rows.map((r) => r[0]), len = []; for (let r = 0; r + 1 < n; r++) len.push(Math.hypot(...[0, 1, 2].map((c) => X0[3 * l[r + 1] + c] - X0[3 * l[r] + c]))); let first = -1; for (let r = 0; r < n && first < 0; r++) { const o = 3 * l[r]; let near = 9; if (high) near = high(X1[o], X1[o + 1], X1[o + 2], null); else cells.near(X1[o], X1[o + 1], X1[o + 2], 1, (p) => { const d = Math.hypot(X1[o] - P[3 * p], X1[o + 1] - P[3 * p + 1], X1[o + 2] - P[3 * p + 2]); if (d < near) near = d; }); if (near < half[l[r]] + 0.016) first = r; } if (first < 0) continue;
        let a = Math.max(1, first), up = 0; while (a > 1 && up < 0.085) up += len[--a]; const from = at.length / 3; for (let r = a - 1; r < n; r++) { const o = 3 * l[r]; at.push(X1[o], X1[o + 1], X1[o + 2]); long.push(len[r] ?? 0); thick.push(half[l[r]] + ROUND_GAP); rope.push(S.length); place.push(r); } S.push({ rows, from, to: at.length / 3 });
    }
    const m = at.length / 3; if (!m) return null; const Q = Float64Array.from(at), who = new Int32Array(9 * m).fill(-1), many = new Int32Array(m), l = []; yield;
    const push = (i, x, y, z, need, share, j) => { if (!many[i] && !high) return; const d = high ? high(x, y, z, way) : feel(x, y, z, who, 9 * i, 9 * i + many[i]); if (d >= need) return; const k = (need - d) * share; for (const q of j < 0 ? [i] : [i, j]) { Q[3 * q] += way[0] * k; Q[3 * q + 1] += way[1] * k; Q[3 * q + 2] += way[2] * k; } };
    const ROUNDS = 56; for (let turn = 0; turn < ROUNDS; turn++) {
        if (due()) yield;
        if (turn % 7 === 0 && !high) for (let i = 0; i < m; i++) { if (!(i & 63) && due()) yield; l.length = 0; const x = Q[3 * i], y = Q[3 * i + 1], z = Q[3 * i + 2]; cells.near(x, y, z, 2, (p) => { const o = 3 * p, u = x - P[o], v = y - P[o + 1], w = z - P[o + 2], h = u * N[o] + v * N[o + 1] + w * N[o + 2], side = u * u + v * v + w * w - h * h; if (h < -0.04 || h > 0.035 || side > WIDE * WIDE) return; l.push([h + side * BOW, p]); }); l.sort((p, q) => p[0] - q[0]); many[i] = Math.min(9, l.length); for (let k = 0; k < many[i]; k++) who[9 * i + k] = l[k][1]; }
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

const SEEN = 0.008, press1 = (d) => 0.7 * Math.min(d, SEEN) + 0.2 * Math.max(0, d - SEEN);
function outsideOf(lines, X0, deep) {
    const all = [], next = []; for (const l of lines) for (let i = 0; i < l.length; i++) { all.push(l[i]); next.push(i + 1 < l.length ? l[i + 1] : -1); } const Z = new Float32Array(3 * all.length), who = new Int32Array(all.length); { let k = 0; lines.forEach((l, j) => { for (let i = 0; i < l.length; i++) who[k++] = j; }); } all.forEach((l, k) => { for (let c = 0; c < 3; c++) Z[3 * k + c] = X0[3 * l + c]; });
    const box = new Cells(Z, all.length, 0.024), P = []; for (let k = 0; k < all.length; k++) {
        const x = Z[3 * k], y = Z[3 * k + 1], z = Z[3 * k + 2], r = Math.hypot(x, z - MID) || 1, u = x / r, w = (z - MID) / r; const found = [], under = []; if (y > 0.17 || w > 0.35) continue;
        box.near(x, y, z, 1, (e) => { if (who[e] === who[k] || next[e] < 0) return; const p = 3 * e, q = 3 * next[e], y0 = Z[p + 1], y1 = X0[q + 1]; if (!(y0 >= y && y1 < y)) return; const s = (y0 - y) / (y0 - y1), a = Z[p] + s * (X0[q] - Z[p]) - x, b = Z[p + 2] + s * (X0[q + 2] - Z[p + 2]) - z, h = a * u + b * w, side = Math.abs(a * w - b * u); if (Math.abs(h) < 0.0006 || Math.abs(h) > 0.034 || side > 0.013) return; (h > 0 ? found : under).push([side + 0.25 * Math.abs(h), all[k], all[e], next[e], s, u, w, h]); }); if (found.length) { const o = found.map((f) => f[7]).sort((f, g) => f - g); deep[all[k]] = o.length > 2 ? o[Math.floor(0.75 * (o.length - 1) + 0.5)] : Math.min(SEEN, o[o.length - 1]); } for (const l of [found, under]) { l.sort((f, g) => f[0] - g[0]); for (const f of l.slice(0, 4)) P.push(f.slice(1)); }
    } return { n: P.length, a: Int32Array.from(P, (f) => f[0]), p: Int32Array.from(P, (f) => f[1]), q: Int32Array.from(P, (f) => f[2]), t: Float32Array.from(P, (f) => f[3]), u: Float32Array.from(P, (f) => f[4]), w: Float32Array.from(P, (f) => f[5]), gap: Float32Array.from(P, (f) => f[6]) };
}

const upright = (x, z, g) => { const r = Math.hypot(x, z - MID); if (r < 0.02) return; const a = 0.9 * (1 - softly(1.22, 1.92, Math.abs(Math.atan2(x, MID - z)))); if (a <= 0) return; const u = (z - MID) / r, w = -x / r, s = a * (g[0] * u + g[2] * w), p = g[0] - s * u, q = g[2] - s * w, k = 1 / Math.max(0.4, g[0] * p + g[1] * g[1] + g[2] * q); g[0] = k * p; g[1] *= k; g[2] = k * q; };

const PRESSED = 0.2, FINE = 0.018, TOGETHER = 0.12, FALLS = 0.12, BOW1 = 0.8, HANGS_ALONG = 0.8, TOP = 0.115;
function* layLines({ lines, cross, L, id, half = null, hood = false }, X0, ask) {

    const deep = new Float32Array(L), upon = hood ? outsideOf(lines, X0, deep) : null, hold = hood ? HELD_HOOD : HELD, X = Float64Array.from(X0), g = [0, 0, 0], touch = new Uint8Array(L); let many = 0; for (const l of lines) many += l.length; if (!many) return null;
    const read = (x, y, z) => ask(x, y, z, g);

    const all = new Int32Array(many), Z = new Float32Array(3 * many), clear = new Float32Array(L).fill(GAP + 6e-4); many = 0; for (const line of lines) for (const l of line) { all[many] = l; Z.set([X0[3 * l], X0[3 * l + 1], X0[3 * l + 2]], 3 * many++); } const box = new Cells(Z, many, 0.017); for (const l of all) { const x = X0[3 * l], y = X0[3 * l + 1], z = X0[3 * l + 2], high = read(x, y, z); let e = 0; box.near(x, y, z, 1, (k) => { const a = x - Z[3 * k], b = y - Z[3 * k + 1], c = z - Z[3 * k + 2], h = a * g[0] + b * g[1] + c * g[2]; if (h > e && a * a + b * b + c * c - h * h < 2.6e-4) e = h; }); e = Math.min(hood ? 0.036 : 0.014, e); clear[l] += (!hood ? 0.7 * e : half ? PRESSED * e : press1(deep[l] + e) - press1(deep[l])) * (hood ? 1 - softly(0.010, 0.030, high) : 1) + (half ? half[l] + ROUND_GAP - GAP : 0); }
    const work = lines.map((l) => { const n = l.length, len = new Float32Array(n); for (let i = 0; i + 1 < n; i++) len[i] = Math.hypot(...[0, 1, 2].map((c) => X0[3 * l[i + 1] + c] - X0[3 * l[i] + c])); const least = new Float32Array(n); for (let i = 1; i + 1 < n; i++) { const d = Math.hypot(...[0, 1, 2].map((c) => X0[3 * l[i + 1] + c] - X0[3 * l[i - 1] + c])), s = len[i - 1] ** 2 + len[i] ** 2, k = 2 * len[i - 1] * len[i], was = Math.acos(Math.max(-1, Math.min(1, (d * d - s) / (k || 1e-9)))); least[i] = Math.sqrt(Math.max(0, s + k * Math.cos(Math.max(0.8, was + 0.25)))); } let first = 1; while (first < n && X0[3 * l[first] + 1] > hold) first++; const lax = new Float32Array(n).fill(1); if (hood) for (let i = 1; i < n; i++) { const s = i + 1 < n ? 0.5 * (len[i - 1] + len[i]) : len[i - 1]; lax[i] = Math.min(1, (FINE / (s + 1e-9)) ** 2); } return { l, n, len, least, first, lax }; });
    const near = cross.l.map((l, e) => { const a = 3 * cross.a[e], b = 3 * cross.b[e], x = (X0[a] + X0[b]) / 2, z = (X0[a + 2] + X0[b + 2]) / 2 + 0.012, r = Math.hypot(x, z) || 1, side = Math.abs((X0[b] - X0[a]) * z - (X0[b + 2] - X0[a + 2]) * x) / r; return 0.7 * side; }), round = (P, a, b) => Math.hypot(P[a] + P[b], P[a + 2] + P[b + 2] - 2 * MID), ring = hood ? cross.l.map((_, e) => round(X0, 3 * cross.a[e], 3 * cross.b[e])) : null, abreast = hood ? cross.l.map((l, e) => TOGETHER * Math.min(1, near[e] / (0.7 * l + 1e-9)) ** 2) : null;
    const held = new Uint8Array(L), reach = new Uint8Array(L), sent = hood ? new Float32Array(L) : null;
    for (let l = 0; l < L; l++) if (X0[3 * l + 1] > hold) held[l] = 1;
    if (upon) upon.room = upon.gap.map((g, e) => { const d = deep[upon.a[e]]; return half ? PRESSED * g : g > 0 ? press1(Math.max(d, g)) - press1(Math.max(d, g) - g) : press1(d) - press1(d - g); }); const ROUNDS = 60; for (let turn = 0; turn < ROUNDS; turn++) {
        if (due()) yield; const home = turn < 40 ? 0.08 : 0.04, stiff = 0.38, fall = turn < 45 ? 0.0012 * (1 - turn / 50) : 0;
        for (const { l, n, len, least, first, lax } of work) {
            for (let i = first; i < n; i++) { const p = 3 * l[i]; for (let c = 0; c < 3; c++) X[p + c] += home * (X0[p + c] - X[p + c]); if (touch[l[i]]) X[p + 1] -= fall; }

            for (let i = first; i < n; i++) { const o = 3 * l[i - 1], p = 3 * l[i], s = i + 1 < n ? 3 * l[i + 1] : o, u = i + 1 < n ? len[i] / (len[i - 1] + len[i] + 1e-9) : 1, k = (i + 1 < n ? stiff : 0.5 * stiff) * lax[i]; for (let c = 0; c < 3; c++) { const go = X[p + c] - X0[p + c]; X[p + c] += k * (u * (X[o + c] - X0[o + c]) + (1 - u) * (X[s + c] - X0[s + c]) - go); } }
            for (let i = first; i + 1 < n; i++) { const a = 3 * l[i - 1], b = 3 * l[i + 1], x = X[b] - X[a], y = X[b + 1] - X[a + 1], z = X[b + 2] - X[a + 2], d = Math.sqrt(x * x + y * y + z * z) || 1e-9; if (d < least[i]) { const k = 0.6 * (least[i] - d) / d; X[b] += k * x; X[b + 1] += k * y; X[b + 2] += k * z; } }
            for (let i = first - 1; i + 1 < n; i++) { const a = 3 * l[i], b = 3 * l[i + 1], x = X[b] - X[a], y = X[b + 1] - X[a + 1], z = X[b + 2] - X[a + 2], d = Math.sqrt(x * x + y * y + z * z) || 1e-9, k = (len[i] - d) / d, w = i >= first ? 0.2 : 0; X[b] += (1 - w) * k * x; X[b + 1] += (1 - w) * k * y; X[b + 2] += (1 - w) * k * z; if (w) { X[a] -= w * k * x; X[a + 1] -= w * k * y; X[a + 2] -= w * k * z; } }

            for (let i = first; i < n; i++) { const p = 3 * l[i], c = clear[l[i]], d = read(X[p], X[p + 1], X[p + 2]); touch[l[i]] = d < c + 0.002 ? 1 : 0; if (hood) { const r = Math.hypot(X[p], X[p + 2] - MID) || 1; sent[l[i]] = r + (c - d) / Math.max(0.5, (g[0] * X[p] + g[2] * (X[p + 2] - MID)) / r); } if (d < c) { if (hood) upright(X[p], X[p + 2], g); const k = c - d; X[p] += k * g[0]; X[p + 1] += k * g[1]; X[p + 2] += k * g[2]; }
                if (len[i - 1] > 0.018 && !hood) { const a = 3 * l[i - 1], e = 0.5 * (clear[l[i - 1]] + c) - 0.0006, h = read((X[a] + X[p]) / 2, (X[a + 1] + X[p + 1]) / 2, (X[a + 2] + X[p + 2]) / 2); if (h < e) { const k = e - h, u = i > first ? 1 : 0; for (let o = 0; o < 3; o++) { X[p + o] += k * g[o]; X[a + o] += u * k * g[o]; } } }

                else if (hood && len[i - 1] > 0.018) { const a = 3 * l[i - 1], m = Math.min(6, Math.ceil(len[i - 1] / 0.013)), ra = Math.hypot(X[a], X[a + 2] - MID), rp = Math.hypot(X[p], X[p + 2] - MID); let low = 0; for (let s = 1; s < m; s++) { const f = s / m, x = X[a] + f * (X[p] - X[a]), y = X[a + 1] + f * (X[p + 1] - X[a + 1]), z = X[a + 2] + f * (X[p + 2] - X[a + 2]), held1 = i === first, e = (held1 ? 0 : (1 - f) * clear[l[i - 1]]) + f * c - 0.0006, h = read(x, y, z); if (h < e + 0.002) low = 1; const s1 = Math.max(0, h - e); sent[l[i]] = Math.max(sent[l[i]], rp - s1 / Math.max(0.15, f)); sent[l[i - 1]] = Math.max(sent[l[i - 1]], ra - s1 / Math.max(0.15, 1 - f)); if (h >= e) continue; upright(x, z, g); const k = (e - h) / (f * f + (1 - f) * (1 - f)), u = held1 ? 0 : k * (1 - f), w = held1 ? (e - h) / Math.max(0.5, f) : k * f; for (let o = 0; o < 3; o++) { X[p + o] += Math.min(w, 0.02) * g[o]; X[a + o] += u * g[o]; } } reach[l[i - 1]] = low; } }
        }

        if (hood) for (const { l, n } of work) { let k = 0; while (k < n && !touch[l[k]] && !reach[l[k]]) k++; if (!k || k === n) continue; let j = 0; while (j + 1 < k && X0[3 * l[j + 1] + 1] > TOP) j++; const o = 3 * l[k], q = 3 * l[j], r1 = Math.hypot(X[o], X[o + 2] - MID), r0 = Math.hypot(X0[q], X0[q + 2] - MID), y1 = X[o + 1], high = X0[q + 1] - y1; if (r1 <= Math.hypot(X0[o], X0[o + 2] - MID) || high < 0.02) continue;
            for (let i = j; i < k; i++) { const p = 3 * l[i], r = Math.hypot(X[p], X[p + 2] - MID) || 1, most = 0.001 + Math.max(Math.hypot(X0[p], X0[p + 2] - MID), r1 + (r0 - r1) * Math.min(1, Math.max(0, (X[p + 1] - y1) / high))); if (r > most) { const f = 1 - 0.6 * (r - most) / r; X[p] *= f; X[p + 2] = MID + f * (X[p + 2] - MID); } } }

        if (hood) for (const { l, n, first } of work) { let k = 0; while (k < n && !touch[l[k]] && !reach[l[k]]) k++; if (k === n) continue; if (k > first) { const o = 3 * l[k], far = Math.hypot(X[o], X[o + 2] - MID) - Math.hypot(X0[o], X0[o + 2] - MID), y1 = X0[o + 1]; if (far > 0 && y1 < TOP - 0.02) for (let i = first; i < k; i++) { const p = 3 * l[i]; if (X0[p + 2] - MID > -0.02) continue; const s = Math.min(1, Math.max(0, (TOP - X0[p + 1]) / (TOP - y1))), r = Math.hypot(X[p], X[p + 2] - MID) || 1, least = Math.hypot(X0[p], X0[p + 2] - MID) + BOW1 * far * s * s; if (r < least) { const f = 1 + 0.5 * (least - r) / r; X[p] *= f; X[p + 2] = MID + f * (X[p + 2] - MID); } } }
            let R = 0, y = 9; for (let i = Math.max(first, k); i < n; i++) { const p = 3 * l[i]; if (X0[p + 2] - MID > -0.02) continue; R = Math.max(sent[l[i]], R - FALLS * Math.max(0, y - X[p + 1])); y = X[p + 1]; const r = Math.hypot(X[p], X[p + 2] - MID) || 1, most = Math.max(R, Math.hypot(X0[p], X0[p + 2] - MID)) + 0.001; if (r > most) { const f = 1 - 0.5 * (r - most) / r; X[p] *= f; X[p + 2] = MID + f * (X[p + 2] - MID); } } }

        if (hood && !half) for (const { l, n, first } of work) for (let i = first; i < n; i++) { const a = 3 * l[i - 1], p = 3 * l[i]; if (X0[p + 2] - MID > -0.02) continue; const ra = Math.hypot(X[a], X[a + 2] - MID), r = Math.hypot(X[p], X[p + 2] - MID) || 1; if (ra - Math.hypot(X0[a], X0[a + 2] - MID) < 0.008) continue; const least = ra - FALLS * Math.max(0, X[a + 1] - X[p + 1]); if (r < least) { const f = 1 + 0.5 * (least - r) / r; X[p] *= f; X[p + 2] = MID + f * (X[p + 2] - MID); } }

        if (upon) for (let e = 0; e < upon.n; e++) { const a = 3 * upon.a[e], p = 3 * upon.p[e], q = 3 * upon.q[e], t = upon.t[e], u = upon.u[e], w = upon.w[e], d = ((1 - t) * X[p] + t * X[q] - X[a]) * u + ((1 - t) * X[p + 2] + t * X[q + 2] - X[a + 2]) * w;
            if (upon.gap[e] < 0) { const miss = d - upon.room[e]; if (miss > 0 && !held[upon.a[e]]) { X[a] += 0.8 * miss * u; X[a + 2] += 0.8 * miss * w; } continue; }
            const miss = upon.room[e] - d; if (miss <= 0) continue; const f = 0.8 * miss / ((1 - t) * (1 - t) + t * t), i = held[upon.a[e]] ? 0 : 0.3 * miss; X[a] -= i * u; X[a + 2] -= i * w; if (!held[upon.p[e]]) { X[p] += f * (1 - t) * u; X[p + 2] += f * (1 - t) * w; } if (!held[upon.q[e]]) { X[q] += f * t * u; X[q + 2] += f * t * w; } }

        for (let e = 0; e < cross.a.length; e++) { const a = 3 * cross.a[e], b = 3 * cross.b[e]; if (hood && turn < ROUNDS - 4) { const i = held[cross.a[e]] || touch[cross.a[e]] ? 0 : abreast[e], j = held[cross.b[e]] || touch[cross.b[e]] ? 0 : abreast[e]; if (i || j) for (let c = 0; c < 3; c++) { const go = X[b + c] - X0[b + c] - X[a + c] + X0[a + c]; X[a + c] += i * go; X[b + c] -= j * go; } }
            const x = X[b] - X[a], y = X[b + 1] - X[a + 1], z = X[b + 2] - X[a + 2], d = Math.sqrt(x * x + y * y + z * z) || 1e-9, g = hood ? Math.min(1.8, Math.max(1, round(X, a, b) / (ring[e] || 1))) : 1, l = 1.15 * g * cross.l[e] + 0.001, want = d > l ? l : d < g * near[e] ? g * near[e] : 0; if (!want) continue; const k = 0.3 * (d - want) / d, u = held[cross.a[e]] ? 0 : 1, w = held[cross.b[e]] ? 0 : 1; X[a] += u * k * x; X[a + 1] += u * k * y; X[a + 2] += u * k * z; X[b] -= w * k * x; X[b + 1] -= w * k * y; X[b + 2] -= w * k * z; }
    }
    return X;
}
const KEEP = 9, FIVE = 5;

function jointsOf(list) { const joints = [], no = new Map(), J = new Int16Array(4 * list.length).fill(-1), W = new Float32Array(4 * list.length); list.forEach(([u, k], p) => { for (let c = 0; c < 4; c++) { const s = u.S[4 * k + c], j = u.J[4 * k + c]; if (!s) continue; if (!no.has(j)) { no.set(j, joints.length); joints.push(j); } J[4 * p + c] = no.get(j); W[4 * p + c] = s; } }); return { joints, J, W }; }

const standsHigh = (P, m) => { for (let p = 0; p < 3 * m; p += 3) if (P[p + 1] > -0.03 && P[p + 1] < 0.10 && P[p + 2] < 0.03 && Math.hypot(P[p], P[p + 2] - MID) < 0.12) return true; return false; };

const edgeOf = (P, m) => { let y = -0.2; for (let p = 0; p < 3 * m; p += 3) if (P[p + 1] > y && P[p + 1] < 0.12 && P[p + 2] < 0.03 && Math.hypot(P[p], P[p + 2] - MID) < 0.12) y = P[p + 1]; return y; };

function beneath(P, of, m, cuts) {
    const NU = 72, NV = 72, at = (p) => { const x = P[3 * p], z = P[3 * p + 2] - MID; return [Math.floor((Math.atan2(x, -z) / Math.PI + 1) * 0.5 * NU) % NU, Math.floor((0.18 - P[3 * p + 1]) / 0.01), Math.hypot(x, z)]; }, out = new Uint8Array(m); const far = new Float32Array(NU * NV), wide = new Float32Array(NU * NV);
    for (let g = cuts - 1; g >= 0; g--) {
        if (g < cuts - 1) for (let p = 0; p < m; p++) { if (of[p] !== g) continue; const [u, v, r] = at(p); if (v >= 0 && v < NV && wide[u * NV + v] > r + 0.0005) out[p] = 1; }
        for (let p = 0; p < m; p++) { if (of[p] !== g) continue; const [u, v, r] = at(p); if (v >= 0 && v < NV && r > far[u * NV + v]) far[u * NV + v] = r; }
        for (let u = 0; u < NU; u++) for (let v = 0; v < NV; v++) { let r = 0; for (let e = -1; e < 2; e++) for (let h = -1; h < 2; h++) if (v + h >= 0 && v + h < NV) r = Math.max(r, far[((u + e + NU) % NU) * NV + v + h]); wide[u * NV + v] = r; }
    } return out;
}

function* fineOf(rounds, frames, P, limb) {
    const q3 = [0, 0, 0], cell = {}, says = [[], [], []]; for (let p = 0; p < limb.length; p++) { if (!(p & 255) && due()) yield; const s = limb[p], x = P[3 * p]; for (const r of [s < 0.65 ? 0 : -1, s > 0.3 ? (x > 0 ? 1 : 2) : -1]) { if (r < 0 || !rounds[r].any) continue; into(frames[r], x, P[3 * p + 1], P[3 * p + 2], q3); const e = rounds[r].read(q3[0], q3[1], q3[2], null, cell) * cell.l, { nu } = rounds[r], { fu, fv } = cell; says[r].push(e, cell.j * nu + cell.i, (1 - fu) * (1 - fv), cell.j * nu + cell.i1, fu * (1 - fv), (cell.j + 1) * nu + cell.i, (1 - fu) * fv, (cell.j + 1) * nu + cell.i1, fu * fv); } }
    if (due(1)) yield; return rounds.map(({ nu, nv, n }, s) => {
        const F = new Float32Array(n).fill(9), S = says[s]; for (let e = 0; e < S.length; e += 9) for (let c = 1; c < 9; c += 2) if (S[e + c + 1] > 0.02 && S[e] < F[S[e + c]]) F[S[e + c]] = Math.max(-0.05, S[e]); for (let k = 0; k < n; k++) if (F[k] > 8) F[k] = -9;
        for (let turn = 0; turn < 12; turn++) for (let e = 0; e < S.length; e += 9) { let had = 0, sum = 0; for (let c = 1; c < 9; c += 2) { const w = S[e + c + 1]; if (F[S[e + c]] < -8) continue; had += w * F[S[e + c]]; sum += w * w; } const miss = S[e] - had; if (miss > 0 && sum > 0) for (let c = 1; c < 9; c += 2) if (F[S[e + c]] > -8) F[S[e + c]] += (turn < 11 ? 0.6 : 1) * miss * S[e + c + 1] / sum; }
        for (let turn = 0; turn < 10; turn++) { const set = []; for (let k = 0; k < n; k++) { if (F[k] > -8) continue; const j = (k / nu) | 0, i = k - j * nu; let c = 0, v = 0; for (const e of [j * nu + (i + 1) % nu, j * nu + (i + nu - 1) % nu, j ? k - nu : -1, j < nv - 1 ? k + nu : -1]) if (e >= 0 && F[e] > -8) { c++; v += F[e]; } if (c) set.push(k, 0.8 * v / c); } for (let e = 0; e < set.length; e += 2) F[set[e]] = set[e + 1]; } for (let k = 0; k < n; k++) F[k] = F[k] < -8 ? 0 : Math.min(0.030, F[k]); return F;
    });
}

function* fitOf(plan, cuts, bones, inv, key, skin = null) {
    if (plan.fits.has(key)) return plan.fits.get(key); const h0 = bones.findIndex((b) => b.name === 'head'), O = [-inv[3 * h0], -inv[3 * h0 + 1], -inv[3 * h0 + 2]], S = standing(armsOf(bones), bones.length, inv), U = cuts.map((c) => upperOf(c, bones, inv)), many = U.reduce((s, u) => s + u.m, 0), P = new Float32Array(3 * many), N = new Float32Array(3 * many), of = new Int16Array(many), no = new Int32Array(many); let m = 0;
    cuts.forEach((c, g) => { for (let k = 0; k < U[g].m; k++) { of[m + k] = g; no[m + k] = k; } m = stood(U[g], null, c.pos0, c.nrm0, S, ...O, P, N, m); });

    if (due(2)) yield; const below = cuts.length > 1 ? beneath(P, of, m, cuts.length) : null, hoods = []; { let k = 0, from = 0; const o = [0, 0, 0]; cuts.forEach((c, g) => {
        const to = from + U[g].m, hood = hoodOf(plan, P.subarray(3 * from, 3 * to), to - from), goes = hood?.W ? press(hood, c.pos0.slice(), aroundNeck(c, ...O), ...O, skin) : null; hoods.push(hood?.W ? hood : null);
        for (let p = from; p < to; p++) { if (hood?.inside?.[p - from] || below?.[p]) continue; const q = 3 * p; if (goes && upHere(P[q], P[q + 1], P[q + 2]) && goes(P[q], P[q + 1], P[q + 2], o)) { bent(goes, P[q], P[q + 1], P[q + 2], N, q); P[q] = o[0]; P[q + 1] = o[1]; P[q + 2] = o[2]; } for (let e = 0; e < 3; e++) { P[3 * k + e] = P[q + e]; N[3 * k + e] = N[q + e]; } of[k] = of[p]; no[k++] = no[p]; } from = to;
    }); m = k; }
    const wide = broadOf(P, N, m); lean(N, wide, m); if (due(2)) yield; const cells = new Cells(P, m, 0.02), { a, b, f, half, L } = plan, X0 = plan.X;

    let low = 9, far = 0; for (let l = 0; l < L; l++) { if (X0[3 * l + 1] < low) low = X0[3 * l + 1]; if (X0[3 * l + 1] < -0.02) far = Math.max(far, X0[3 * l] ** 2 + X0[3 * l + 2] ** 2); } far = Math.max(low < -0.02 ? 0.22 : 0, Math.sqrt(far) + 0.05 + 0.5 * Math.max(0, -0.10 - low)) ** 2; low = Math.min(low, -0.15);
    const near = new Uint8Array(m); for (let p = 0; p < m; p++) if (P[3 * p + 1] > low - 0.09 && P[3 * p] ** 2 + P[3 * p + 2] ** 2 < far) near[p] = 1;
    for (let p = 0; p < m; p++) { if (!near[p]) continue; if (!(p & 127) && due()) yield; const o = 3 * p, x = P[o], y = P[o + 1], z = P[o + 2], nx = N[o], ny = N[o + 1], nz = N[o + 2]; for (let e = 1; e <= 3 && near[p]; e++) cells.near(x + nx * 0.018 * e, y + ny * 0.018 * e, z + nz * 0.018 * e, 1, (q) => { const u = P[3 * q] - x, v = P[3 * q + 1] - y, w = P[3 * q + 2] - z, h = u * nx + v * ny + w * nz; if (h > 0.0025 && h < 0.06 && u * u + v * v + w * w - h * h < 1e-4 && N[3 * q] * nx + N[3 * q + 1] * ny + N[3 * q + 2] * nz > 0.2) near[p] = 0; }); }
    const pick = []; for (let p = 0; p < m; p++) if (near[p]) pick.push(p); const Y = new Float32Array(3 * pick.length); pick.forEach((p, k) => { for (let c = 0; c < 3; c++) Y[3 * k + c] = P[3 * p + c]; }); const box = new Cells(Y, pick.length, 0.030), plate = [], five = []; for (let c = 0; c + 2 < box.from.length; c++) { const e0 = box.from[c], e1 = box.from[c + 1]; if (e1 <= e0) continue; let u = 0, v = 0, w = 0; for (let e = e0; e < e1; e++) { const o = 3 * pick[box.no[e]]; u += N[o]; v += N[o + 1]; w += N[o + 2]; } let far = -1e9, best = 0; for (let e = e0; e < e1; e++) { const p = pick[box.no[e]], h = P[3 * p] * u + P[3 * p + 1] * v + P[3 * p + 2] * w; if (h > far) { far = h; best = p; } } plate.push(best); }
    for (const p of plate) { const o = 3 * p, c = []; cells.near(P[o], P[o + 1], P[o + 2], 1, (q) => { if (N[3 * q] * N[o] + N[3 * q + 1] * N[o + 1] + N[3 * q + 2] * N[o + 2] > 0.3) c.push([(P[3 * q] - P[o]) ** 2 + (P[3 * q + 1] - P[o + 1]) ** 2 + (P[3 * q + 2] - P[o + 2]) ** 2, q]); }); c.sort((x, y) => x[0] - y[0]); for (let e = 0; e < FIVE; e++) five.push((c[e] ?? c[0])[1]); }

    if (due(2)) yield; const K = plate.length, limbOf = (p) => U[of[p]].limb[no[p]], rounds = threeRounds(), on = [[], [], []], Z = new Float32Array(3 * K), Zn = new Float32Array(3 * K); plate.forEach((p, k) => { let x = 0, y = 0, z = 0; for (let e = FIVE * k; e < FIVE * k + FIVE; e++) { x += N[3 * five[e]]; y += N[3 * five[e] + 1]; z += N[3 * five[e] + 2]; } const l = Math.hypot(x, y, z) || 1; Zn[3 * k] = x / l; Zn[3 * k + 1] = y / l; Zn[3 * k + 2] = z / l; for (let c = 0; c < 3; c++) Z[3 * k + c] = P[3 * p + c]; const s = limbOf(p); if (s < 0.65) on[0].push(k); if (s > 0.3) on[P[3 * p] > 0 ? 1 : 2].push(k); });
    const tall = hoods.some(Boolean), stands = tall || standsHigh(P, m), frames = framesAtRest(Z, K, inv, h0, limbsOf(bones, inv), tall ? UNDER_HOOD : UNDER); rounds[0].neck = stands; layAll(rounds, frames, Z, Zn, on);
    if (due(1)) yield; const mine = Float32Array.from({ length: 3 * pick.length }, (_, k) => P[3 * pick[(k / 3) | 0] + k % 3]), fine = yield* fineOf(rounds, frames, mine, Float32Array.from(pick, limbOf));
    rounds.forEach((r, s) => r.add.set(fine[s])); layAll(rounds, frames, Z, Zn, on); { const r = []; for (let l = 0; l < L; l++) if (Math.abs(X0[3 * l + 1]) < 0.02) r.push(Math.hypot(X0[3 * l], X0[3 * l + 2] - MID)); r.sort((p, q) => p - q); plan.neck = r.length ? Math.max(0.045, r[Math.floor(0.05 * r.length)] - 0.006) : 0.055; } rounds[0].raise(pillar(rounds[0], frames[0], plan.neck));

    const high = asker(rounds, frames);

    let X = X0, deep = 0; function* asks() {
        deep = 0; const from = [0], ask = [], who = []; for (let s = 0; s < a.length; s++) {
            if (!(s & 127) && due()) yield; const i = 3 * a[s], j = 3 * b[s], t = f[s], x = X[i] * (1 - t) + X[j] * t, y = X[i + 1] * (1 - t) + X[j + 1] * t, z = X[i + 2] * (1 - t) + X[j + 2] * t, r = half ? half[a[s]] : 0, l = [];
            if (tall) { const d = high(x, y, z, null); if (d < deep) deep = d; if (d < 0.022 + r) { ask.push(s); from.push(0); } continue; }
            cells.near(x, y, z, 3, (p) => { const o = 3 * p, u = x - P[o], v = y - P[o + 1], w = z - P[o + 2], h = u * N[o] + v * N[o + 1] + w * N[o + 2], side = u * u + v * v + w * w - h * h; if (h < -DOWN || h > 0.022 + r || side > WIDE * WIDE) return; l.push([h + side * BOW, p]); });
            if (!l.length) continue; l.sort((p, q) => p[0] - q[0]); if (l[0][0] < deep) deep = l[0][0]; for (let k = 0; k < KEEP && k < l.length; k++) who.push(l[k][1]); ask.push(s); from.push(who.length);
        } return { ask, from, who };
    }

    const F = fieldOf(), M = new Float32Array(3 * L); let start = null, own = null; F.set(P, N); const field = (into = M, led = own) => { F.begin(plan, start); for (let l = 0; l < L; l++) F.moveAt(plan.cx, l, into, 3 * l, led); }, share = (R, has) => {
        const { cx: { no, w }, nbr, N: many } = plan, V = new Float32Array(3 * many), W = new Float32Array(many), was = start ? start.slice() : new Float32Array(3 * many); for (let l = 0; l < L; l++) if (!has || has[l]) for (let e = 8 * l; e < 8 * l + 8; e++) { const k = no[e]; if (k < 0) continue; W[k] += w[e]; for (let c = 0; c < 3; c++) V[3 * k + c] += w[e] * R[3 * l + c]; } for (let k = 0; k < many; k++) if (W[k] > 1e-4) { for (let c = 0; c < 3; c++) V[3 * k + c] /= W[k]; W[k] = 1; } else W[k] = 0;

        for (let turn = 0; turn < 8; turn++) { const set = []; for (let k = 0; k < many; k++) { if (W[k]) continue; let n = 0, x = 0, y = 0, z = 0; for (let e = 6 * k; e < 6 * k + 6; e++) { const p = nbr[e]; if (p >= 0 && W[p]) { n++; x += V[3 * p]; y += V[3 * p + 1]; z += V[3 * p + 2]; } } if (n) set.push(k, 0.8 * x / n, 0.8 * y / n, 0.8 * z / n); } for (let e = 0; e < set.length; e += 4) { const k = set[e]; W[k] = 1; V[3 * k] = set[e + 1]; V[3 * k + 1] = set[e + 2]; V[3 * k + 2] = set[e + 3]; } }
        for (let k = 0; k < 3 * many; k++) was[k] += V[k]; start = was;
    };
    let keep = null, laid = null, { ask, from, who } = yield* asks(); const strands = plan.around(stands), lines = deep < -GAP && strands.lines.length && !plan.ropes?.length ? yield* layLines({ ...plan, ...strands, hood: stands }, X0, high) : null;

    const slim = tall && plan.ropes?.length && [...plan.ropes.map((r) => half[r[r.length >> 1][0]])].sort((p, q) => p - q)[plan.ropes.length >> 1] < 0.008, round = slim ? plan.ropes.map((r) => Int32Array.from(r, (l) => l[0])) : null, bows = round && deep < -ROUND_GAP ? yield* layLines({ lines: round, cross: (plan.together ??= beside(round, X0, L, { a: [], b: [], l: [] }, new Set(), 0.018)), L, id: plan.id, half, hood: tall }, X0, high) : null;
    if (lines || bows) {

        const has = new Uint8Array(L), R = new Float32Array(3 * L), all = []; if (lines) for (const l of strands.lines) for (const i of l) { has[i] = 1; all.push(i); for (let c = 0; c < 3; c++) R[3 * i + c] = lines[3 * i + c] - X0[3 * i + c]; } if (bows) for (const rows of plan.ropes) for (const row of rows) { all.push(row[0]); for (const i of row) { has[i] = 1; for (let c = 0; c < 3; c++) R[3 * i + c] = bows[3 * row[0] + c] - X0[3 * row[0] + c]; } } if (due(2)) yield;

        const place = [], went = []; for (const i of all) { place.push(X0[3 * i], X0[3 * i + 1], X0[3 * i + 2]); went.push(R[3 * i], R[3 * i + 1], R[3 * i + 2]); } if (stands && lines) for (const l of strands.lines) for (let i = 0; i + 1 < l.length; i++) { const p = 3 * l[i], q = 3 * l[i + 1], m = Math.ceil(Math.hypot(X0[q] - X0[p], X0[q + 1] - X0[p + 1], X0[q + 2] - X0[p + 2]) / 0.012); for (let s = 1; s < m; s++) { const f = s / m; for (let c = 0; c < 3; c++) { place.push(X0[p + c] + f * (X0[q + c] - X0[p + c])); went.push(R[p + c] + f * (R[q + c] - R[p + c])); } } }
        const Z = Float32Array.from(place), RV = Float32Array.from(went), box = new Cells(Z, Z.length / 3, 0.02), best = []; for (let l = 0; l < L; l++) { if (has[l] || (plan.ropes?.length && !bows && !plan.card[l])) continue; if (!(l & 127) && due()) yield; const x = X0[3 * l], y = X0[3 * l + 1], z = X0[3 * l + 2]; best.length = 0; box.near(x, y, z, 1, (k) => { best.push([(Z[3 * k] - x) ** 2 + (Z[3 * k + 1] - y) ** 2 + (Z[3 * k + 2] - z) ** 2 + 4e-6, k]); }); if (!best.length) continue; best.sort((p, q) => p[0] - q[0]); let s = 0; const o = [0, 0, 0]; for (const [d, i] of best.slice(0, 4)) { const w = 1 / d; s += w; for (let c = 0; c < 3; c++) o[c] += w * RV[3 * i + c]; } for (let c = 0; c < 3; c++) R[3 * l + c] = o[c] / s; has[l] = 1; }

        if (due(2)) yield; { const g = [0, 0, 0], free = (l) => has[l] && (!half || plan.card[l]), gone = new Float32Array(L); for (let turn = 0; turn < 7; turn++) { let left = 0; for (let s = 0; s < a.length; s++) { if (!(s & 255) && due()) yield; const i = a[s], j = b[s], w = i === j ? 0 : f[s]; if (!free(i) || !free(j)) continue; const u = 3 * i, v = 3 * j, d = high(X0[u] + R[u] + w * (X0[v] + R[v] - X0[u] - R[u]), X0[u + 1] + R[u + 1] + w * (X0[v + 1] + R[v + 1] - X0[u + 1] - R[u + 1]), X0[u + 2] + R[u + 2] + w * (X0[v + 2] + R[v + 2] - X0[u + 2] - R[u + 2]), g), short = GAP - (i === j ? -2e-4 : 8e-4) - d; if (short <= 0 && !(turn < 4 && i === j && gone[i] && short < -1.5e-3)) continue; left++; const k = short < 0 ? Math.max(short, -gone[i]) : short / ((1 - w) * (1 - w) + w * w); if (i === j) gone[i] += k; else { gone[i] += k * (1 - w); gone[j] += k * w; } for (let c = 0; c < 3; c++) { R[u + c] += k * (1 - w) * g[c]; if (i !== j) R[v + c] += k * w * g[c]; } } if (!left) break; } }
        if (due(2)) yield; share(R, has); const Y = new Float32Array(3 * L); field(Y, null); own = new Float32Array(3 * L); for (let l = 0; l < L; l++) if (has[l]) for (let c = 0; c < 3; c++) own[3 * l + c] = R[3 * l + c] - Y[3 * l + c]; field(); X = X0.map((x, i) => x + M[i]); ({ ask, from, who } = yield* asks());
        if (tall) { keep = new Float32Array(L); laid = new Float32Array(L); for (let l = 0; l < L; l++) { laid[l] = high(X[3 * l], X[3 * l + 1], X[3 * l + 2], null); keep[l] = Math.min(laid[l] - 5e-4, half && !plan.card[l] ? half[l] + 0.6 * ROUND_GAP : 0.6 * GAP); } }
    } else if (deep < -0.022 || plan.ropes?.length) for (let turn = 0; turn < 4; turn++) { if (due(2)) yield; field(); const { left } = yield* F.lay(plan, { ask, from, who }, X0, M, own, 0, null, tall ? high : null); for (let l = 0; l < L; l++) F.moveAt(plan.cx, l, M, 3 * l, own); start = F.S.slice(0, 3 * plan.N); if (turn && left < 3) break; X = X0.map((x, i) => x + M[i]); ({ ask, from, who } = yield* asks()); }
    if (plan.ropes?.length && !bows) {
        field();
        const laid = X0.map((x, i) => x + M[i]), R = yield* layRopes(plan, X0, laid, cells, P, N, F.feel, F.way, tall ? high : null);
        if (R) { const { cx: { no, w } } = plan, V = new Float32Array(3 * plan.N), W = new Float32Array(plan.N); for (let l = 0; l < L; l++) for (let e = 8 * l; e < 8 * l + 8; e++) { const k = no[e]; if (k < 0) continue; W[k] += w[e]; for (let c = 0; c < 3; c++) V[3 * k + c] += w[e] * R[3 * l + c]; } start = start.slice(); for (let k = 0; k < plan.N; k++) if (W[k] > 0) for (let c = 0; c < 3; c++) start[3 * k + c] += V[3 * k + c] / Math.max(W[k], 0.3);
            if (due(2)) yield; const Y = new Float32Array(3 * L); field(Y, null); own = new Float32Array(3 * L); for (let i = 0; i < own.length; i++) own[i] = laid[i] + R[i] - X0[i] - Y[i]; X = laid.map((x, i) => x + R[i]); ({ ask, from, who } = yield* asks()); }
    }

    const under = plan.thick.slice(); if (under.length) {
        if (due(2)) yield; const nq = under.length, high = new Float32Array(nq).fill(9), mine = new Int32Array(KEEP), l = [], v = [0, 0, 0]; F.begin(plan, start); for (let q = 0; q < nq; q++) { v[0] = v[1] = v[2] = 0; if (!F.moveAt(plan.cq, q, v, 0)) continue; const x = plan.Q[3 * q] + v[0], y = plan.Q[3 * q + 1] + v[1], z = plan.Q[3 * q + 2] + v[2]; l.length = 0; cells.near(x, y, z, 2, (p) => { const o = 3 * p, u = x - P[o], e = y - P[o + 1], w = z - P[o + 2], h = u * N[o] + e * N[o + 1] + w * N[o + 2], side = u * u + e * e + w * w - h * h; if (h > -0.01 && h < 0.04 && side < WIDE * WIDE) l.push([h + side * BOW, p]); }); if (!l.length) continue; l.sort((p, q) => p[0] - q[0]); const m = Math.min(KEEP, l.length); for (let k = 0; k < m; k++) mine[k] = l[k][1]; high[q] = F.feel(x, y, z, mine, 0, m); }
        const tell = (q, h) => { if (q >= 0 && high[q] < 1) under[q] = Math.max(under[q], Math.min(MOST, high[q] - h)); }, loose = new Map(); plan.loose.forEach((l, k) => loose.set(l, k)); for (let k = 0; k < ask.length; k++) { const i = ask[k]; if (i >= L) continue; const h = F.feel(X[3 * i], X[3 * i + 1], X[3 * i + 2], who, from[k], from[k + 1]) - (half ? half[i] : 0); if (h > 0.02) continue; const e = loose.get(i); for (let c = 0; c < 4; c++) if (e === undefined ? plan.w4[4 * i + c] > 0.3 : plan.lw[4 * e + c] > 0.3) tell(e === undefined ? plan.q4[4 * i + c] : plan.lq[4 * e + c], h); }
    }

    const use = new Int32Array(m).fill(-1), used = []; for (const p of who) use[p] = 0; for (const p of five) use[p] = 0; const lists = cuts.map(() => []), first = []; let k = 0; for (let p = 0; p < m; p++) { if (p === 0 || of[p] !== of[p - 1]) first[of[p]] = k; if (use[p] === 0) { use[p] = k++; used.push(p); lists[of[p]].push(no[p]); } }
    const fit = { ask: Int32Array.from(ask), from: Int32Array.from(from), who: Int32Array.from(who, (p) => use[p]), lists: lists.map((l) => Int32Array.from(l)), U, m: k, plate: Int32Array.from(plate, (p) => use[p]), five: Int32Array.from(five, (p) => use[p]), ...jointsOf(plate.map((p) => [U[of[p]], no[p]])), pg: Int16Array.from(plate, (p) => of[p]), pk: Int32Array.from(plate, (p) => no[p]), on: on.map((l) => Int32Array.from(l)), fine, near: cuts.map((_, g) => Int32Array.from(pick.filter((p) => of[p] === g), (p) => no[p])), limb: Float32Array.from(pick, limbOf), K, trunk: stands ? frames[0].slice() : null, Z: stands ? Z.slice() : null, start, own, keep, laid, under, hoods, tall, stands, wide: Float32Array.from(used.flatMap((p) => [wide[3 * p], wide[3 * p + 1], wide[3 * p + 2]])) }; if (plan.fits.size > 24) plan.fits.delete(plan.fits.keys().next().value); plan.fits.set(key, fit); return fit;
}

function* fitFor(plan, hair, cuts, bones, inv, key, sex, skin) {
    if (plan.fits.has(key)) return plan.fits.get(key); const t = hair.file ? yield* tableOf(hairPath(sex, short(hair.file), cuts.map((c) => c.kind)), yield* madeOf(hair, cuts, bones, inv, skin)) : null; if (!t) { const f = yield* fitOf(plan, cuts, bones, inv, key, skin); f.neck = plan.neck; return f; }
    const { say, lists: l } = t, U = cuts.map((c) => upperOf(c, bones, inv)), three = (k) => [0, 1, 2].map((s) => l[k + s]), pg = Int16Array.from(l.pg), pk = l.pk; if (due(2)) yield;
    const fit = { start: null, own: null, keep: null, laid: null, ...say, ask: l.ask, from: l.from, who: l.who, lists: cuts.map((_, g) => l[`list${g}`]), U, plate: l.plate, five: l.five, ...jointsOf(Array.from(pg, (g, p) => [U[g], pk[p]])), pg, pk, on: three('on'), near: cuts.map((_, g) => l[`near${g}`]), under: l.under, hoods: cuts.map((_, g) => (l[`hood${g}`] ? { W: l[`hood${g}`], inside: null, all: say[`all${g}`] } : null)), wide: l.wide }; for (const k of ['start', 'own', 'keep', 'laid']) fit[k] = l[k] ?? null; for (const k in l) if (k[0] === '=') fit[k.slice(1)] = l[k];
    plan.neck = say.neck; if (plan.fits.size > 24) plan.fits.delete(plan.fits.keys().next().value); plan.fits.set(key, fit); return fit;
}
const MADE = new Map();

export function* madeOf(hair, cuts, bones, inv, skin) {
    const text = yield textMark(import.meta.url); const of = { hair: hair.made, joints: markOf(inv, bones.map((b) => b.name), skin), who: text };
    for (const c of cuts) { of[c.kind] = cutMark(c); if (due(2)) yield; } return of;
}

const NAMED = new Set(['ask', 'from', 'who', 'plate', 'five', 'pg', 'pk', 'under', 'wide', 'start', 'own', 'keep', 'laid', 'J', 'W']);
export function packFit(f) {
    const lists = { ask: f.ask, from: f.from, who: f.who, plate: f.plate, five: f.five, pg: f.pg, pk: f.pk, under: { raw: f.under }, wide: { raw: f.wide } }; f.lists.forEach((l, g) => { lists[`list${g}`] = l; }); f.on.forEach((l, s) => { lists[`on${s}`] = l; }); f.near.forEach((l, g) => { lists[`near${g}`] = l; });
    for (const k of ['start', 'own', 'keep', 'laid']) if (f[k]) lists[k] = { raw: f[k] }; for (const [k, v] of Object.entries(f)) if (ArrayBuffer.isView(v) && !NAMED.has(k)) lists[`=${k}`] = { raw: v }; const all = {}; f.hoods.forEach((h, g) => { if (h) { lists[`hood${g}`] = { raw: h.W }; all[`all${g}`] = !!h.all; } }); return { say: { ...Object.fromEntries(Object.entries(f).filter(([, v]) => typeof v === 'number' || typeof v === 'boolean')), ...all }, lists };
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

    const lay = function* (plan, { ask, from, who }, X, M, B, k0, mark = null, high = null) {
        const { L, a, b, f, half, cx } = plan;
        if (act.length < ask.length) act = new Int32Array(ask.length); if (mine.length < L) { mine = new Int32Array(L); seen = new Uint8Array(L); } seen.fill(0, 0, L); let many = ask.length, first = 0, left = 0, movers = 0; for (let k = 0; k < many; k++) act[k] = k;
        for (let round = 0; round < 3; round++) {
            let stay = 0; left = 0; for (let e = 0; e < many; e++) {
                if (!(e & 511) && due(1)) yield;
                const k = act[e], s = ask[k], i = a[s], j = b[s], p = 3 * i; let x = X[p] + M[p], y = X[p + 1] + M[p + 1], z = X[p + 2] + M[p + 2], g = half ? ROUND_GAP + half[i] : GAP, w = 0; if (j !== i) { w = f[s]; const q = 3 * j; x += (X[q] + M[q] - x) * w; y += (X[q + 1] + M[q + 1] - y) * w; z += (X[q + 2] + M[q + 2] - z) * w; g -= half ? 0.12 * half[i] : 0.001; }

                const d = high ? high(x, y, z, way) : feel(x, y, z, who, from[k], from[k + 1]); if (d > g + 0.008) continue; act[stay++] = k; if (!round) { if (!seen[i]) { seen[i] = 1; mine[movers++] = i; } if (!seen[j]) { seen[j] = 1; mine[movers++] = j; } } if (d >= g - 2e-4) continue; left++; if (j === i) wish(cx, i, g - d); else { const c = (g - d) / ((1 - w) * (1 - w) + w * w); wish(cx, i, c * (1 - w)); wish(cx, j, c * w); }
            }
            many = stay; if (!round) first = left; mark?.(`3 who lies in it, ${round}`); if (!left) break; if (due(3)) yield; runOut(plan, round < 2, k0); if (due(2)) yield; if (round < 2) for (let e = 0; e < movers; e++) moveAt(cx, mine[e], M, 3 * mine[e], B); mark?.(`4 the moves, ${round}`);
        } return { first, left };
    };

    const follow = function* (plan, { laid }, X, M, high, edge, lines) {
        const { L, N, cx: { no, w: share } } = plan, V = new Float32Array(3 * N), W = new Float32Array(N), g = [0, 0, 0], M0 = M.slice(0, 3 * L), E = new Float32Array(L), out = (A, p) => Math.hypot(X[p] + A[p], X[p + 2] + A[p + 2] - MID); for (let turn = 0; turn < 4; turn++) {

            if (turn > 1) { let any = false; E.fill(0); for (const l of lines) { let most = 0; for (const i of l) { const p = 3 * i; if (X[p + 2] - MID < -0.02) most = Math.max(most, out(M, p) - out(M0, p)); } if (most < 0.008) continue; let k = 0; while (k < l.length && !(X[3 * l[k] + 2] - MID < -0.02 && out(M, 3 * l[k]) - out(M0, 3 * l[k]) > 0.8 * most)) k++; if (k < 1 || k >= l.length) continue; const y1 = X[3 * l[k] + 1]; if (y1 > TOP - 0.02) continue;
                for (let e = 0; e < k; e++) { const p = 3 * l[e]; if (X[p + 2] - MID > -0.02) continue; const miss = HANGS_ALONG * most * Math.min(1, Math.max(0, (TOP - X[p + 1]) / (TOP - y1))) - out(M, p) + out(M0, p); if (miss > 0) { E[l[e]] = miss; any = true; } } } if (!any) break; }
            V.fill(0); W.fill(0); for (let l = 0; l < L; l++) { if (!(l & 511) && due(1)) yield; if (no[8 * l] < 0) continue; const p = 3 * l, h = laid[l], near = (1 - softly(0.035, 0.085, h)) * (1 - softly(edge + 0.015, edge + 0.045, X[p + 1])); let k = 0; if (turn > 1) { if (E[l]) { k = E[l]; const r = out(M, p) || 1; g[0] = (X[p] + M[p]) / r; g[1] = 0; g[2] = (X[p + 2] + M[p + 2] - MID) / r; } } else if (near > 0) { k = near * (h - high(X[p] + M[p], X[p + 1] + M[p + 1], X[p + 2] + M[p + 2], g)); upright(X[p] + M[p], X[p + 2] + M[p + 2], g); } for (let e = 8 * l; e < 8 * l + 8; e++) { const q = no[e], s = share[e]; if (q < 0) continue; W[q] += s; if (k) for (let c = 0; c < 3; c++) V[3 * q + c] += s * k * g[c]; } }
            for (let q = 0; q < N; q++) if (W[q] > 1e-5) { far[q] = 1; for (let c = 0; c < 3; c++) { V[3 * q + c] /= W[q]; S[3 * q + c] += V[3 * q + c]; } }
            for (let l = 0; l < L; l++) { if (no[8 * l] < 0) continue; for (let e = 8 * l; e < 8 * l + 8; e++) { const q = 3 * no[e], s = share[e]; if (q < 0) continue; for (let c = 0; c < 3; c++) M[3 * l + c] += s * V[q + c]; } }
        }
    };

    const each = function* (plan, { ask, keep }, X, M, high) {
        const { L, N, a, b, f, cx: { no, w: share } } = plan, V = new Float32Array(3 * L), much = new Float32Array(L), all = new Float32Array(3 * L), gone = new Float32Array(L), g = [0, 0, 0]; let first = 0, left = 0; const put = (i, k) => { if (much[i] && k <= much[i]) return; much[i] = k; V[3 * i] = k * g[0]; V[3 * i + 1] = k * g[1]; V[3 * i + 2] = k * g[2]; };
        for (let turn = 0; turn < 7; turn++) {
            left = 0; for (let e = 0; e < ask.length; e++) { if (!(e & 511) && due(1)) yield; const s = ask[e], i = a[s], j = b[s], t = i === j ? 0 : f[s], p = 3 * i, q = 3 * j, d = high(X[p] + M[p] + t * (X[q] + M[q] - X[p] - M[p]), X[p + 1] + M[p + 1] + t * (X[q + 1] + M[q + 1] - X[p + 1] - M[p + 1]), X[p + 2] + M[p + 2] + t * (X[q + 2] + M[q + 2] - X[p + 2] - M[p + 2]), g), c = i === j ? keep[i] : keep[i] + t * (keep[j] - keep[i]) - 0.0012; if (d >= c - 2e-4) { if (turn < 4 && i === j && gone[i] && d > c + 1.5e-3) { left++; put(i, Math.max(c + 5e-4 - d, -gone[i])); } continue; } left++; if (i === j) put(i, c - d); else { const k = (c - d) / ((1 - t) * (1 - t) + t * t); put(i, k * (1 - t)); put(j, k * t); } }
            if (!turn) first = left; if (!left) break; for (let i = 0; i < L; i++) if (much[i]) { gone[i] += much[i]; much[i] = 0; for (let k = 3 * i; k < 3 * i + 3; k++) { M[k] += V[k]; all[k] += V[k]; } }
        }
        if (first) { const W = new Float32Array(N), T = new Float32Array(3 * N); for (let l = 0; l < L; l++) for (let e = 8 * l; e < 8 * l + 8; e++) { const k = no[e]; if (k < 0) continue; W[k] += share[e]; for (let c = 0; c < 3; c++) T[3 * k + c] += share[e] * all[3 * l + c]; } for (let k = 0; k < N; k++) if (W[k] > 1e-4) { far[k] = 1; for (let c = 0; c < 3; c++) S[3 * k + c] += T[3 * k + c] / W[k]; } } return { first, left };
    };
    return { way, feel, moveAt, begin, lay, each, follow, set(P, N) { GP = P; GN = N; }, get S() { return S; } };
}

export function clothForHair() {
    const T = globalThis.THREE, { Fn, If, vec2, vec3, vec4, ivec2, float, int, select, mix, smoothstep, uniform } = T, V = new Float32Array(4 * PICTURE * TALL), picture = new T.DataTexture(V, PICTURE, TALL, T.RGBAFormat, T.FloatType);
    picture.generateMipmaps = false; picture.minFilter = picture.magFilter = T.NearestFilter; picture.needsUpdate = true; picture.name = 'eidoverse/data/the cloth under the hair';
    const U = { on: uniform(0), by: uniform(0), full: uniform(0), A: uniform(new T.Matrix4()), L: uniform(new T.Matrix4()), R: uniform(new T.Matrix4()) }, share = T.varyingProperty('float', 'v_overShare');
    const at = (M, p) => M.mul(vec4(p, 1)).xyz, back = (M, n) => vec3(M.element(0).xyz.dot(n), M.element(1).xyz.dot(n), M.element(2).xyz.dot(n));

    const over = (q, { nu, nv, low, ball }, col, row) => {
        const turn = nu / (2 * Math.PI), r2 = q.x.mul(q.x).add(q.z.mul(q.z)).add(1e-10).toVar(), rho = r2.sqrt().toVar(), up = q.y.max(0).toVar(), R = r2.add(up.mul(up)).sqrt().toVar(), high = q.y.greaterThan(0), a = T.atan(q.x, q.z).mul(turn).add(nu).toVar(), i0 = a.floor(), fu = a.sub(i0).toVar(), i = int(i0).mod(int(nu)).toVar(), i1 = select(i.equal(int(nu - 1)), int(0), i.add(int(1))).toVar();
        const b = select(high, T.atan(q.y, rho).mul(ball), q.y).sub(low).div(DV).clamp(0, nv - 1.001).toVar(), j = int(b.floor()).toVar(), fv = b.sub(b.floor()).toVar(), get = (x, y) => T.textureLoad(picture, ivec2(x.add(col), y.add(int(row))));
        const s = mix(mix(get(i, j), get(i1, j), fu), mix(get(i, j.add(int(1))), get(i1, j.add(int(1))), fu), fv).toVar(), Fu = s.y.mul(turn).div(r2).toVar(), Fv = s.z.div(DV).toVar(), m = Fv.mul(ball).div(R.mul(R)).toVar();
        const g = vec3(q.x.div(R).sub(Fu.mul(q.z)), up.div(R), q.z.div(R).add(Fu.mul(q.x))).add(select(high, vec3(m.mul(q.x).mul(q.y).div(rho), m.mul(rho).negate(), m.mul(q.z).mul(q.y).div(rho)), vec3(0, Fv.negate(), 0))).toVar(), l = g.length().toVar(); return [g.div(l).toVar(), R.sub(s.x).div(l).toVar()];
    };
    const lift = (d, c) => { const t = d.sub(c).toVar(), w = select(t.lessThanEqual(-SOFT), t.negate(), float(SOFT).sub(t).mul(float(SOFT).sub(t)).div(4 * SOFT)); return select(t.greaterThanEqual(SOFT), float(0), w.mul(float(1).sub(smoothstep(FETCH[0], FETCH[1], d.negate())))).toVar(); };
    const last = Fn(([posed, c]) => {
        const word = vec4(0, 0, 0, 0).toVar(); If(U.on.greaterThan(0.5), () => {
            const p = at(U.A, posed).toVar(), was = p.toVar(), [n1, d1] = over(p, TRUNK, int(0), 0), w1 = lift(d1, c); p.addAssign(n1.mul(w1)); const left = p.x.greaterThan(0), q = select(left, at(U.L, p), at(U.R, p)).toVar(), [n2, d2] = over(q, LIMB, select(left, int(0), int(LIMB.nu)), TRUNK.nv), w2 = lift(d2, c), n = n2.mul(w2).toVar(); p.addAssign(select(left, back(U.L, n), back(U.R, n)));
            word.assign(vec4(back(U.A, p.sub(was)), float(1).sub(d1.add(w1).min(d2.add(w2)).sub(U.full.mul(float(1).sub(smoothstep(-0.03, 0.03, p.z)))).max(0).div(U.by.mul(2).max(1e-6))).clamp(0, 1)));
        }); return word;
    });
    void vec2; return { V, picture, U, last, share, keeps: KEEPS, round: ROUND_KEEPS };
}

export const nearest = (half = 0) => (half > 0 ? half + ROUND_KEEPS : KEEPS);

export function hairOver({ h, body, rest = null, stance = () => stanceAt(h.identity?.body?.age, /_M$/.test(h.group?.name ?? '') ? 'M' : 'F', h.identity?.face?.seed ?? null) }) {
    const T = globalThis.THREE, bones = body.skeleton.bones, inv0 = rest?.inv ?? restOf(body.skeleton.boneInverses), head = bones.findIndex((b) => b.name === 'head'), arms = armsOf(bones), springs = () => { const s = h.coatCtl?.springs; return s?.setOver ? s : null; };
    const mesh = h.coatCtl?.meshes?.length === 1 ? h.coatCtl.meshes[0] : null, turning = mesh && (mesh.geometry.attributes._furcenter ?? mesh.geometry.attributes.furCenter), hair = mesh && { mesh, base: mesh.geometry.attributes.position.array.slice(), mid0: mesh.material.userData?.coatTurn && turning ? Float32Array.from(rows(turning, 3)) : null, inv: restOf(mesh.skeleton.boneInverses), man: h.coatCtl.manifest, file: h.coatCtl.file ?? null, get tied() { return kept?.shares; } };

    if (hair?.file) hair.made = MADE.get(hair.file) ?? MADE.set(hair.file, (({ index, attributes: A }) => markOf(index.array, hair.base, hair.mid0, hair.inv, A.skinIndex, A.skinWeight, A._furdata ?? A.furData, A._rootdata ?? A.rootData ?? null, [hair.man.primitives, hair.man.springs, hair.man.style]))(mesh.geometry)).get(hair.file);
    const chest = bones.findIndex((b) => b.name === 'spine_05'), trunk = chest < 0 ? null : Object.assign(new T.Object3D(), { name: 'hair_over_trunk' });
    let worn = [], kept = null, on = false, said = '', plates = null, times = null; const net = mesh?.userData.overCloth ?? null, limbs = limbsOf(bones, inv0), skinNow = (inv) => skinRound(rows(body.geometry.attributes.position, 3), -inv[3 * head], -inv[3 * head + 1], -inv[3 * head + 2]), skin0 = rest ? rest.skin : skinNow(inv0); let rounds = threeRounds(net?.V), turns = 0;
    const mark = (k, t) => { if (times) (times[k] ??= []).push(performance.now() - t); return performance.now(); }, able = () => !!hair && !!springs();

    const tops = (list) => list.filter((g) => g.cut.bound && (g.cut.own.layer ?? 3) >= 3), name = (list) => list.map((g) => g.cut.path).join(' + ');
    function* ready(list) { const l = tops(list); if (!able() || !l.length) return null; const plan = yield* planOf({ ...hair, sp: springs() }); const fit = yield* fitFor(plan, hair, l.map((g) => g.cut), bones, inv0, name(l), h.manifest?.sex ?? 'F', skin0); known.delete(name(l)); known.set(name(l), [plan, fit]); if (known.size > 8) known.delete(known.keys().next().value); return fit; }
    const known = new Map(), knows = (list) => { const had = known.get(name(list)); if (had) return had; const plan = through(planOf({ ...hair, sp: springs() })); return [plan, through(fitOf(plan, list.map((g) => g.cut), bones, inv0, name(list), skin0))]; };
    const back = () => { if (!kept) return; const { was, id, l0, ctr, CA, st, off, shares, frames } = kept, A = mesh.geometry.attributes.position, P = A.array; for (let l = l0; l < id.length; l++) { const o = 3 * id[l], q = 6 * l; P[o] = was[q]; P[o + 1] = was[q + 1]; P[o + 2] = was[q + 2]; if (CA) { const c = id[l] * st + off; CA[c] = was[q + 3]; CA[c + 1] = was[q + 4]; CA[c + 2] = was[q + 5]; } } A.needsUpdate = true; if (ctr) ctr.needsUpdate = true; if (shares) { const { I, W, id: who, v } = shares; who.forEach((i, k) => { for (let c = 0; c < 4; c++) { I.setComponent(i, c, v[8 * k + 2 * c]); W.setComponent(i, c, v[8 * k + 2 * c + 1]); } }); I.needsUpdate = W.needsUpdate = true; } if (frames?.id.length) { const { N, T, id: who, v } = frames; who.forEach((i, k) => { N.setXYZ(i, v[6 * k], v[6 * k + 1], v[6 * k + 2]); T.setXYZ(i, v[6 * k + 3], v[6 * k + 4], v[6 * k + 5]); }); N.needsUpdate = T.needsUpdate = true; } mesh.geometry.boundingBox = mesh.geometry.boundingSphere = null; kept = null; };

    let full = 0, pressed = []; const letGo = () => { for (const { g, pos, nrm, moved } of pressed) { g.r.pos.array.set(pos); g.r.nrm.array.set(nrm); g.r.pos.needsUpdate = g.r.nrm.needsUpdate = true; g.r.moved = moved; g.r.geo.boundingBox = g.r.geo.boundingSphere = null; } pressed = []; };
    const pressAll = (list, hoods, here) => { let skin = null; list.forEach((g, i) => { if (!hoods[i]) return; const O = [-inv0[3 * head], -inv0[3 * head + 1], -inv0[3 * head + 2]]; pressed.push({ g, pos: g.r.pos.array.slice(), nrm: g.r.nrm.array.slice(), moved: g.r.moved }); press(hoods[i], g.r.pos.array, aroundNeck(g.cut, ...O), -here[3 * head], -here[3 * head + 1], -here[3 * head + 2], skin ??= skinNow(here)); g.r.pos.needsUpdate = true; g.r.moved = true; g.carrier.apply(true); g.r.geo.boundingBox = g.r.geo.boundingSphere = null; }); };

    const lift = () => { turns++; letGo(); if (!on) return; back(); springs()?.setOver(null); if (net) net.U.on.value = net.U.by.value = 0; plates = null; on = false; said = ''; };

    let GP = new Float32Array(0), GN = GP, GR = GP, HP = GP, HN = GP, old = GP; const field = fieldOf(), { way, moveAt } = field;

    const again = () => { turns++; const list = tops(worn); if (!able() || !list.length) { lift(); return; } const end = through(laying(list, roomFor)); if (end) end(); else lift(); };

    function* laying(list, room) {
        const sp = springs(), [plan, fit] = knows(list); if (!fit?.ask.length && !fit?.K) return null; const t0 = performance.now(); let t = t0; back(); letGo(); pressAll(list, fit.hoods, restOf(body.skeleton.boneInverses)); if (trunk) { if (trunk.parent !== bones[chest]) bones[chest].add(trunk); const r = restOf(body.skeleton.boneInverses); trunk.position.set(r[3 * chest] - r[3 * head], r[3 * chest + 1] - r[3 * head + 1], r[3 * chest + 2] - r[3 * head + 2]); }
        const { L, id, half, cx, cq } = plan, A = mesh.geometry.attributes, P = A.position.array, ctr = A._furcenter ?? A.furCenter ?? null, inv = restOf(mesh.skeleton.boneInverses), here = restOf(body.skeleton.boneInverses), seat = seatOf(stance(), bones, here, head), live = sp.enabled !== false, pose = sp.poseAt(null), mid = half ? middles(mesh.geometry) : null;
        if (GP.length < 3 * fit.m) { GP = new Float32Array(3 * fit.m + 600); GN = new Float32Array(3 * fit.m + 600); GR = new Float32Array(3 * fit.m + 600); } { const st = standing(arms, bones.length, here); let m = 0; list.forEach((g, i) => { const m0 = m; m = stood(fit.U[i], fit.lists[i], g.r.pos.array, g.r.nrm.array, st, -here[3 * head], -here[3 * head + 1], -here[3 * head + 2], GP, GN, m); if (seat) seated(seat, fit.U[i], fit.lists[i], GP, GN, m0); }); GR.set(GN); lean(GN, fit.wide, m); } if (due(2)) yield;

        const many = fit.limb.length, CP = room('hair over: cloth', 3 * many), CN = room('hair over: its ways', 3 * many); { const st = standing(arms, bones.length, here); let m = 0; list.forEach((g, i) => { const m0 = m; m = stood(fit.U[i], fit.near[i], g.r.pos.array, g.r.nrm.array, st, -here[3 * head], -here[3 * head + 1], -here[3 * head + 2], CP, CN, m); if (seat) seated(seat, fit.U[i], fit.near[i], CP, CN, m0); }); }

        HP = GP; HN = GN; if (seat) { HP = new Float32Array(3 * fit.m); HN = new Float32Array(3 * fit.m); const o = [0, 0, 0]; for (let i = 0; i < 3 * fit.m; i += 3) { HP.set(through3(seat.B, GP[i], GP[i + 1], GP[i + 2], o), i); HN.set(through3(seat.B, GN[i], GN[i + 1], GN[i + 2], o, 0), i); } }
        let top = -9; for (let i = 1; i < 3 * fit.m; i += 3) if (HP[i] > top) top = HP[i]; t = mark('1 cloth', t);
        const [k0, l0] = plan.from(top + (fit.start ? 0.14 : 0.09)), X = restPoints(plan, P, inv, pose, mid, room('hair over: rest', 3 * L), 0), M = room('hair over: moves', 3 * L).fill(0, 0, 3 * L), B = fit.own ? room('hair over: own', 3 * L).fill(0, 0, 3 * L) : null;

        if (fit.own) for (let i = 3 * l0; i < 3 * L; i++) B[i] += fit.own[i];
        const everybody = () => { for (let l = l0; l < L; l++) moveAt(cx, l, M, 3 * l, B); }; field.set(HP, HN); field.begin(plan, fit.start); if (fit.start || B) everybody(); t = mark('2 hair at rest', t); if (due(4)) yield;

        plates = yield* platesOf(fit, list, sp, seat, CP); if (due(4)) yield; const v3 = [0, 0, 0], high = !seat ? plates.high : (x, y, z, g) => { through3(seat.H, x, y, z, v3); const d = plates.high(v3[0], v3[1], v3[2], g); if (g) through3(seat.B, g[0], g[1], g[2], g, 0); return d; }; if (fit.tall) rounds[0].raise(pillar(rounds[0], plates.frames[0], plan.neck)); if (due(4)) yield; if (fit.keep) yield* field.follow(plan, fit, X, M, high, edgeOf(HP, fit.m), plan.around(fit.stands).lines); if (due(4)) yield; const { first, left } = fit.keep ? yield* field.each(plan, fit, X, M, high) : yield* field.lay(plan, fit, X, M, B, fit.start ? 0 : k0, times && ((k) => { t = mark(k, t); }), fit.tall ? high : null); if (!fit.keep) everybody(); if (fit.tall) layAll(rounds, plates.frames, plates.P, plates.N, fit.on); t = mark('4 everybody goes', t); if (due(4)) yield;

        const nq = pose.at.length / 3, D = new Float64Array(3 * nq); if (live) for (let q = 0; q < nq; q++) moveAt(cq, q, D, 3 * q); const now = pose.turn ? sp.poseAt(D) : null; on = true; yield* settled(plan, fit, plates.frames, X, M, l0, seat); t = mark('5 plates', t); if (due(4)) yield; const o = live ? overOf(sp, D, now ?? { at: pose.at.map((v, i) => v + D[i]) }, plan, fit.under, fit.stands, seat) : null, end = () => {
            for (const j of [plates.collider.object, ...plates.joints.map((j) => j.bone), ...limbs.map((l) => l && bones[l[0]])]) j?.updateWorldMatrix(true, false); if (net) { net.U.on.value = 1; net.U.by.value = (NEARER[Math.max(...list.map((g) => g.cut.own.layer ?? 3))] ?? 0.009) + PUSHBACK; net.U.full.value = full = fit.stands ? FULL : 0; } update(); if (live) sp.setOver(o);
        }; if (due(2)) yield;
        t = mark('6 springs', t);

        const { q4, w4 } = plan, Y = now ? restPoints(plan, P, inv, now, mid, room('hair over: moved', 3 * L), l0) : null, I = ctr?.data, st = I?.stride ?? 3, off = ctr?.offset ?? 0, CA = ctr ? (I ?? ctr).array : null, was = old.length >= 6 * L ? old : (old = new Float32Array(6 * L)); kept = { was, id, l0, ctr, CA, st, off }; let most = 0;
        for (let l = l0; l < L; l++) { const o = 3 * id[l], q = 6 * l; was[q] = P[o]; was[q + 1] = P[o + 1]; was[q + 2] = P[o + 2]; if (CA) { const c = id[l] * st + off; was[q + 3] = CA[c]; was[q + 4] = CA[c + 1]; was[q + 5] = CA[c + 2]; } }
        for (let l = l0; l < L; l++) { const p = 3 * l; let x = M[p], y = M[p + 1], z = M[p + 2]; const e = x * x + y * y + z * z; if (Y) { x += X[p] - Y[p]; y += X[p + 1] - Y[p + 1]; z += X[p + 2] - Y[p + 2]; } else { for (let k = 4 * l; k < 4 * l + 4; k++) { const q = 3 * q4[k]; if (q < 0) continue; const s = w4[k]; x -= s * D[q]; y -= s * D[q + 1]; z -= s * D[q + 2]; } } if (Math.abs(x) + Math.abs(y) + Math.abs(z) < 1e-7) continue; if (e > most) most = e; const o = 3 * id[l]; P[o] += x; P[o + 1] += y; P[o + 2] += z; if (CA) { const c = id[l] * st + off; CA[c] += x; CA[c + 1] += y; CA[c + 2] += z; } }
        if (fit.own) turned({ ...plan, ...plan.around(fit.stands) }, X, M, l0); if (plan.loose.length) tie(plan, P, inv, now ?? { at: pose.at.map((v, i) => v + D[i]), turn: null }, X, M, mid, CA, st, off);
        A.position.needsUpdate = true; if (ctr) ctr.needsUpdate = true; mesh.geometry.boundingBox = mesh.geometry.boundingSphere = null;
        mark('7 written', t); mark('all', t0);
        said = `hair over cloth: ${first} places of it lay in ${list.map((g) => g.kind).join(' + ')}, the last look found ${left}; moved by up to ${(1000 * Math.sqrt(most)).toFixed(1)} mm; ${fit.m} points of cloth asked, ${live ? fit.K : 'no'} plates for the springs`; return end;
    }

    function* aside(garments) {
        const list = tops(garments); if (!able() || !list.length) return null; const mine = turns, G = mesh.geometry.attributes, ctr = G._furcenter ?? G.furCenter ?? null, A = [...new Set([G.position, ctr?.data ?? ctr, G.normal, G.tangent, G.skinIndex, G.skinWeight].map((a) => a?.data ?? a))].filter(Boolean), own = A.map((a) => a.array.slice()), rooms = {}, seen = () => ({ kept, on, said, plates, pressed, old, rounds }), put = (s) => { ({ kept, on, said, plates, pressed, old, rounds } = s); };
        const at = A.indexOf(ctr?.data ?? ctr); let next = { kept: kept && { ...kept, CA: kept.CA && own[at] }, on, said, plates: null, pressed: [], old: new Float32Array(0), rounds: threeRounds() };
        const lent = (f) => { const was = seen(), live = A.map((a) => [a.array, a.version]); put(next); A.forEach((a, i) => { a.array = own[i]; }); try { return f(); } finally { next = seen(); put(was); A.forEach((a, i) => { own[i] = a.array; [a.array, a.version] = live[i]; }); } }, it = laying(list, (name, n) => (rooms[name]?.length >= n ? rooms[name] : (rooms[name] = new Float64Array(n))));
        let r; for (;;) { if (turns !== mine) { lent(() => it.return()); return null; } r = lent(() => it.next()); if (r.done) break; yield; } const end = r.value; if (!end) return null;
        return () => { if (turns !== mine) return false; turns++; put(next); A.forEach((a, i) => { a.array = own[i]; a.needsUpdate = true; }); if (net) { net.V.set(rounds[0].V); for (const q of rounds) q.V = net.V; net.picture.needsUpdate = true; } mesh.geometry.boundingBox = mesh.geometry.boundingSphere = null; end(); return true; };
    }

    const turned = ({ ropes, lines, id, kin }, X, M, l0) => {
        const { normal: N, tangent: T } = mesh.geometry.attributes, was = kept.frames = { N, T, id: [], v: [] }, p = [0, 0, 0], R = new Float32Array(4 * id.length); const turn = (q, f, g, h, k) => { was.id.push(q); for (const A of [N, T]) { p[0] = A.getX(q); p[1] = A.getY(q); p[2] = A.getZ(q); was.v.push(p[0], p[1], p[2]); const s = g * p[2] - h * p[1], o = h * p[0] - f * p[2], n = f * p[1] - g * p[0]; A.setXYZ(q, p[0] + s + k * (g * n - h * o), p[1] + o + k * (h * s - f * n), p[2] + n + k * (f * o - g * s)); } };
        for (const [list, one] of [[ropes ?? [], false], [lines, true]]) for (const rows of list) for (let r = 0; r < rows.length; r++) {
            const lo = rows[Math.max(0, r - 1)], hi = rows[Math.min(rows.length - 1, r + 1)], i = one ? lo : lo[0], j = one ? hi : hi[0]; if (i < l0 || j < l0) continue; const a = 3 * i, b = 3 * j; let x = X[b] - X[a], y = X[b + 1] - X[a + 1], z = X[b + 2] - X[a + 2], u = x + M[b] - M[a], v = y + M[b + 1] - M[a + 1], w = z + M[b + 2] - M[a + 2]; const d = 1 / (Math.sqrt(x * x + y * y + z * z) || 1), e = 1 / (Math.sqrt(u * u + v * v + w * w) || 1); x *= d; y *= d; z *= d; u *= e; v *= e; w *= e; const c = x * u + y * v + z * w; if (c > 0.9986) continue;
            const f = y * w - z * v, g = z * u - x * w, h = x * v - y * u, k = 1 / Math.max(0.05, 1 + c); for (const l of one ? [rows[r]] : rows[r]) { turn(id[l], f, g, h, k); if (one) R.set([f, g, h, k], 4 * l); }
        }
        if (kin) for (let l = l0; l < kin.length; l++) { const o = 4 * kin[l]; if (o >= 0 && R[o + 3]) turn(id[l], R[o], R[o + 1], R[o + 2], R[o + 3]); }
        if (was.id.length) N.needsUpdate = T.needsUpdate = true;
    };

    const tie = ({ loose, lq, lb, lw, id }, P, inv, { at, turn }, X, M, mid, CA, st, off) => {
        const { skinIndex: I, skinWeight: W } = mesh.geometry.attributes, was = kept.shares = { I, W, id: [], v: [] }; const own = { L: 1, id: [0], q4: new Int32Array(4), b4: new Int32Array(4), w4: new Float32Array(4) }, y = [0, 0, 0];
        for (let k = 0; k < loose.length; k++) { const l = loose[k], i = id[l], p = 3 * l, o = 3 * i; was.id.push(i); for (let c = 0; c < 4; c++) { was.v.push(I.getComponent(i, c), W.getComponent(i, c)); own.q4[c] = lq[4 * k + c]; own.b4[c] = lb[4 * k + c]; own.w4[c] = lw[4 * k + c]; I.setComponent(i, c, own.b4[c]); W.setComponent(i, c, own.w4[c]); } own.id[0] = i; restPoints(own, P, inv, { at, turn }, mid, y, 0);
            for (let c = 0; c < 3; c++) { const d = X[p + c] + M[p + c] - y[c]; P[o + c] += d; if (CA) CA[i * st + off + c] += d; } }
        I.needsUpdate = W.needsUpdate = true;
    };

    const platesOf = function* (fit, list, sp, seat, CP) {
        const { K, plate, five, pg, pk, U } = fit, W = { K, fit, at: new Float32Array(3 * K), out: new Float32Array(3 * K), P: new Float32Array(3 * K), N: new Float32Array(3 * K), J: fit.J, S: fit.W, joints: fit.joints.map((j) => ({ bone: bones[j], inv: body.skeleton.boneInverses[j], was: new Float64Array(16), now: new Float64Array(16), far: 0, moved: true, x: 0, y: 0, z: 0, n: 0 })), g: Array.from(pg, (i) => list[i]), i: Int32Array.from(pk, (k, p) => U[pg[p]].no[k]), shapes: 0, forms: new Map(), lies: new Uint8Array(K), old: 0, trunk: true, P0: null, gone: null }; fit.on.forEach((l, s) => { for (const k of l) W.lies[k] |= 1 << s; });
        for (let p = 0; p < K; p++) {
            const g = W.g[p], i = 3 * W.i[p]; let x = 0, y = 0, z = 0; for (let e = FIVE * p; e < FIVE * p + FIVE; e++) { x += GN[3 * five[e]]; y += GN[3 * five[e] + 1]; z += GN[3 * five[e] + 2]; } let l = Math.hypot(x, y, z) || 1; W.N[3 * p] = x / l; W.N[3 * p + 1] = y / l; W.N[3 * p + 2] = z / l; for (let c = 0; c < 3; c++) { W.P[3 * p + c] = GP[3 * plate[p] + c]; W.at[3 * p + c] = g.r.pos.array[i + c]; }

            const M = g.r.nrm.array, o = 3 * plate[p]; x = M[i] + W.N[3 * p] - GR[o]; y = M[i + 1] + W.N[3 * p + 1] - GR[o + 1]; z = M[i + 2] + W.N[3 * p + 2] - GR[o + 2]; l = Math.hypot(x, y, z) || 1; W.out[3 * p] = x / l; W.out[3 * p + 1] = y / l; W.out[3 * p + 2] = z / l;
        }
        for (let k = 0; k < 4 * K; k++) { const j = W.joints[W.J[k]]; if (!j || W.S[k] < 0.2) continue; const p = 3 * (k >> 2); j.x += W.at[p]; j.y += W.at[p + 1]; j.z += W.at[p + 2]; j.n++; } for (const j of W.joints) if (j.n) { j.x /= j.n; j.y /= j.n; j.z /= j.n; }
        W.frames = framesAtRest(W.P, K, restOf(body.skeleton.boneInverses), head, limbs, fit.tall ? UNDER_HOOD : UNDER); if (fit.trunk) W.frames[0] = alongWith(fit.trunk, fit.Z, W.P, K) ?? W.frames[0];
        if (seat) limbs.forEach((l, s) => { if (!l) return; const F = W.frames[s + 1], A = seat.L[l[0]], o = [0, 0, 0]; for (let r = 0; r < 9; r += 3) { through3(A, F[r], F[r + 1], F[r + 2], o, 0); F.set(o, r); } through3(A, F[9] + seat.j[0], F[10] + seat.j[1], F[11] + seat.j[2], o); for (let c = 0; c < 3; c++) F[9 + c] = o[c] - seat.j[c]; });
        rounds[0].neck = fit.stands; rounds.forEach((r) => r.add.fill(0)); layAll(rounds, W.frames, W.P, W.N, fit.on); if (due(3)) yield; W.fine = yield* fineOf(rounds, W.frames, CP, fit.limb);
        rounds.forEach((r, s) => r.add.set(W.fine[s])); layAll(rounds, W.frames, W.P, W.N, fit.on); const bust = sp.colliders.find((c) => c.name === 'bust'); W.high = asker(rounds, W.frames); const read = (_, x, y, z, g) => W.high(x, y, z, g), push = outOf(rounds, W.frames);
        if (fit.tall) { W.P0 = W.P.slice(); W.gone = new Float32Array(K); }
        W.collider = { name: 'cloth', object: trunk ?? bust?.object ?? sp.parent, over: bust ?? null, drift: 0, most: MOST + 0.006, cl: null, mo: null, pcl: null, read, push }; return W;
    };

    const LOWER = 0.025;
    const settled = function* ({ L, half, card, off }, { on: lies, m }, frames, X, M, l0, seat) {
        const { fine } = plates;
        const low = rounds.map((r) => new Float32Array(r.n)), q = [0, 0, 0], cell = {}, lay = () => { rounds.forEach((r, s) => { if (!r.any) return; for (let k = 0; k < r.n; k++) r.add[k] = fine[s][k] + low[s][k]; }); layAll(rounds, frames, plates.P, plates.N, lies); }; let any = false; for (let turn = 0; turn < 3; turn++) {
            let deep = 0; for (let l = l0; l < L; l++) { if (!(l & 511) && due(1)) yield; const p = 3 * l, own = half && !card[l]; let x = X[p] + M[p], y = X[p + 1] + M[p + 1], z = X[p + 2] + M[p + 2]; if (half && !own) { x += off[p]; y += off[p + 1]; z += off[p + 2]; } if (seat) [x, y, z] = through3(seat.H, x, y, z, [0, 0, 0]); const c = nearest(own ? half[l] : 0) + SOFT; for (const s of [0, x > 0 ? 1 : 2]) { const r = rounds[s]; if (!r.any) continue; into(frames[s], x, y, z, q); const d = r.read(q[0], q[1], q[2], null, cell); if (d >= c || d < -FETCH[1]) continue; const e = (d - c - 1e-4) * Math.min(2, cell.l); if (e < deep) deep = e; for (const k of [cell.j * r.nu + cell.i, cell.j * r.nu + cell.i1, (cell.j + 1) * r.nu + cell.i, (cell.j + 1) * r.nu + cell.i1]) low[s][k] = Math.min(low[s][k], Math.max(-LOWER, r.add[k] + e - fine[s][k])); } }
            if (deep > -2e-4) break; any = true; lay();
        }
        if (any) for (let turn = 0; turn < 4; turn++) {
            let up = 0; for (let p = 0; p < 3 * m; p += 3) {
                if (!(p % 1536) && due(1)) yield;
                let best = 9, at = -1; for (const s of [0, GP[p] > 0 ? 1 : 2]) { if (!rounds[s].any) continue; into(frames[s], GP[p], GP[p + 1], GP[p + 2], q); const d = rounds[s].read(q[0], q[1], q[2], null, cell) * cell.l; if (d < best) { best = d; at = s; } } if (at < 0 || best <= 1e-3 || best > 0.06) continue;
                if (at === 0) { into(frames[0], GP[p], GP[p + 1], GP[p + 2], q); rounds[0].read(q[0], q[1], q[2], null, cell); } const { nu } = rounds[at], { fu, fv } = cell, K = [cell.j * nu + cell.i, cell.j * nu + cell.i1, (cell.j + 1) * nu + cell.i, (cell.j + 1) * nu + cell.i1], w = [(1 - fu) * (1 - fv), fu * (1 - fv), (1 - fu) * fv, fu * fv]; let sum = 0; for (let c = 0; c < 4; c++) if (low[at][K[c]] < 0) sum += w[c] * w[c]; if (sum < 1e-4) continue;
                up++; for (let c = 0; c < 4; c++) if (low[at][K[c]] < 0) low[at][K[c]] = Math.min(0, low[at][K[c]] + (best - 1e-3) * w[c] / sum);
            } if (!up) break; lay();
        }
    };

    const RIDGE = 0.008, way1 = [0, 0, 0];
    const overOf = (sp, D, now, { cv }, thick, ridge, seat) => {
        const n = now.at.length / 3, own = new Float64Array(n), mo = new Float64Array(n), from = new Float64Array(n), { read } = plates.collider, probes = [], pcl = [], at = [0, 0, 0]; let lid = -9; for (let k = 1; k < 3 * plates.K; k += 3) if (plates.P[k] > lid) lid = plates.P[k]; lid += MOST + 0.03;

        const lie = new Float64Array(n), collar = lid - MOST - 0.03; for (const G of sp.groups) for (let q = 0; q < G.n; q++) { const i = G.base + q, [x, y, z] = seat ? through3(seat.H, now.at[3 * i], now.at[3 * i + 1], now.at[3 * i + 2], [0, 0, 0]) : [now.at[3 * i], now.at[3 * i + 1], now.at[3 * i + 2]], d = y > lid ? 1 : read(i, x, y, z, way1); own[i] = Math.min(Math.max(G.clear[q], thick[i] + GAP), d - 3e-4 - (ridge && d < 0.05 && Math.hypot(x, z - MID) < 0.115 && z < 0.02 && y > -0.03 ? RIDGE * softly(0.4, 0.85, way1[1]) : 0)); mo[i] = Math.max(MOST, own[i]) + 0.006; from[i] = Math.atan2(x, z - MID); if (!G.pinned[q]) lie[i] = (1 - softly(0.025, 0.07, d)) * (1 - softly(collar - 0.05, collar + 0.01, y)); }

        let slot = n; for (const G of sp.groups) {
            const W = G.vp; if (!W) { probes.push(null); pcl.push(null); continue; } const p = W.p.slice(), r = W.r.slice(), c2 = new Float64Array(W.n);
            for (let v = 0; v < W.n; v++, slot++) {

                at[0] = at[1] = at[2] = 0; let has = moveAt(cv, slot - n, at, 0); let x = W.wh[v] * W.p[3 * v], y = W.wh[v] * W.p[3 * v + 1], z = W.wh[v] * W.p[3 * v + 2], a = has ? at[0] : 0, b = has ? at[1] : 0, c = has ? at[2] : 0; for (let s = 0; s < 4; s++) { const q = W.q[4 * v + s]; if (q < 0) break; const w = W.w[4 * v + s], i = 3 * (G.base + q), o = 12 * v + 3 * s; x += w * (now.at[i] + W.r[o]); y += w * (now.at[i + 1] + W.r[o + 1]); z += w * (now.at[i + 2] + W.r[o + 2]); if (has) { a -= w * D[i]; b -= w * D[i + 1]; c -= w * D[i + 2]; } }
                if (has) { p[3 * v] += a; p[3 * v + 1] += b; p[3 * v + 2] += c; for (let s = 0; s < 4; s++) if (W.q[4 * v + s] >= 0) { const o = 12 * v + 3 * s; r[o] += a; r[o + 1] += b; r[o + 2] += c; } x += a; y += b; z += c; }
                if (seat) [x, y, z] = through3(seat.H, x, y, z, [0, 0, 0]);
                c2[v] = y > lid ? 0.004 : Math.min(0.004, read(slot, x, y, z, null) - 3e-4);
            }
            probes.push({ p, r }); pcl.push(c2);
        }
        Object.assign(plates.collider, { cl: own, mo, pcl, lie, from }); return { D, probes, collider: plates.collider };
    };

    const formOf = (W, g, k) => {
        const name = `${g.kind} ${k}`; if (W.forms.has(name)) return W.forms.get(name); const Q = g.mesh.geometry.morphAttributes.position?.[k], f = new Float32Array(3 * W.K); let any = false; if (Q) for (let p = 0; p < W.K; p++) if (W.g[p] === g) { const i = W.i[p]; f[3 * p] = Q.getX(i); f[3 * p + 1] = Q.getY(i); f[3 * p + 2] = Q.getZ(i); any ||= Math.abs(f[3 * p]) + Math.abs(f[3 * p + 1]) + Math.abs(f[3 * p + 2]) > 2e-4; }
        W.forms.set(name, any ? f : null); return any ? f : null;
    };
    const I4 = new T.Matrix4(), M4 = new T.Matrix4();
    const E4 = new T.Matrix4(), frameTo4 = (F, m) => m.set(F[0], F[1], F[2], -(F[0] * F[9] + F[1] * F[10] + F[2] * F[11]), F[3], F[4], F[5], -(F[3] * F[9] + F[4] * F[10] + F[5] * F[11]), F[6], F[7], F[8], -(F[6] * F[9] + F[7] * F[10] + F[8] * F[11]), 0, 0, 0, 1);

    const show = () => { if (!net) return; const { A, L, R } = net.U, [f0, f1, f2] = plates.frames; mesh.updateWorldMatrix(true, false); frameTo4(f0, E4); A.value.multiplyMatrices(E4, I4).multiply(mesh.matrixWorld); E4.invert(); frameTo4(f1, L.value).multiply(E4); frameTo4(f2, R.value).multiply(E4); };

    const update = (far = false) => {
        const W = plates; if (!W || !on) return; I4.copy(W.collider.object.matrixWorld).invert(); let any = false, gone = 0, fast = 0;

        limbs.forEach((l, s) => { if (!l || !fitOn(W, s + 1)) return; const e = M4.multiplyMatrices(I4, bones[l[0]].matrixWorld).elements, F = limbFrame(l[1], [e[0], e[1], e[2], e[4], e[5], e[6], e[8], e[9], e[10]], [e[12], e[13], e[14]]), was = W.frames[s + 1]; let d = 0; for (let k = 0; k < 12; k++) d += Math.abs(F[k] - was[k]) * (k > 8 ? 1 : 0.1); if (d > gone) gone = d; W.frames[s + 1] = F; });
        if (far) { show(); return; }

        for (const j of W.joints) { const e = M4.multiplyMatrices(j.bone.matrixWorld, j.inv).premultiply(I4).elements, w = j.was, n = j.now; let d = 0; for (let k = 0; k < 3; k++) d += Math.abs((e[k] - w[k]) * j.x + (e[k + 4] - w[k + 4]) * j.y + (e[k + 8] - w[k + 8]) * j.z + e[k + 12] - w[k + 12]) + 0.08 * (Math.abs(e[k] - w[k]) + Math.abs(e[k + 4] - w[k + 4]) + Math.abs(e[k + 8] - w[k + 8])); for (let k = 0; k < 16; k++) n[k] = e[k]; j.far = d; if (d > fast) fast = d; }
        any = fast > 1.6e-4; for (const j of W.joints) { j.moved = any && j.far > 4e-5; if (j.moved) j.was.set(j.now); }
        let key = 0; for (let e = 0; e < worn.length; e++) { const w = worn[e].mesh.morphTargetInfluences; if (w) for (let k = 0; k < w.length; k++) if (w[k] > 0.004) key = (key * 31 + 64 * e + k + 1 + Math.round(200 * w[k])) % 1e9; } const all = key !== W.shapes; W.shapes = key; W.collider.drift += gone; if (!any && !all && !W.old) { show(); return; }
        const F = [], much = []; for (const g of worn) { const w = g.mesh.morphTargetInfluences; if (w) for (let k = 0; k < w.length; k++) if (w[k] > 0.004) { const f = formOf(W, g, k); if (f) { F.push(f); much.push(w[k]); } } }
        const { J, S: s4, at, out, P, N, joints } = W; if (any || all) for (let p = 0; p < W.K; p++) {
            let go = all; for (let k = 4 * p; k < 4 * p + 4 && !go; k++) go = J[k] >= 0 && s4[k] > 0.02 && joints[J[k]].moved; if (!go) continue; W.old |= W.lies[p];
            let a = at[3 * p], b = at[3 * p + 1], c = at[3 * p + 2]; const n0 = out[3 * p], n1 = out[3 * p + 1], n2 = out[3 * p + 2]; for (let e = 0; e < F.length; e++) { const w = much[e], f = F[e]; a += w * f[3 * p]; b += w * f[3 * p + 1]; c += w * f[3 * p + 2]; }
            let x = 0, y = 0, z = 0, u = 0, v = 0, r = 0; for (let k = 4 * p; k < 4 * p + 4; k++) { const j = J[k]; if (j < 0) continue; const s = s4[k], e = joints[j].was; x += s * (e[0] * a + e[4] * b + e[8] * c + e[12]); y += s * (e[1] * a + e[5] * b + e[9] * c + e[13]); z += s * (e[2] * a + e[6] * b + e[10] * c + e[14]); u += s * (e[0] * n0 + e[4] * n1 + e[8] * n2); v += s * (e[1] * n0 + e[5] * n1 + e[9] * n2); r += s * (e[2] * n0 + e[6] * n1 + e[10] * n2); }
            const l = 1 / (Math.sqrt(u * u + v * v + r * r) || 1); P[3 * p] = x; P[3 * p + 1] = y; P[3 * p + 2] = z; if (W.gone) W.gone[p] = softly(0.006, 0.030, Math.hypot(x - W.P0[3 * p], y - W.P0[3 * p + 1], z - W.P0[3 * p + 2])); N[3 * p] = u * l; N[3 * p + 1] = v * l; N[3 * p + 2] = r * l;
        }

        const now = all || fast > 4e-4 || gone > 4e-4 || !(W.old & 1) || !(W.old & 6) ? W.old : W.trunk ? 1 : W.old & 6; W.trunk = !(now & 1); W.old &= ~now; W.collider.drift += layAll(rounds, W.frames, P, N, W.fit.on, now, W.gone); if (net) net.picture.needsUpdate = true; show();
    };
    const fitOn = (W, s) => W.fit.on[s].length > 0;

    const last = (P, c) => {
        const n = P.length / 3, share = new Float32Array(n); if (!on || !plates) return share; const Mw = new T.Matrix4().copy(mesh.matrixWorld), inv = Mw.clone().invert(), A = new T.Matrix4(), f = plates.frames; frameTo4(f[0], E4); I4.copy(plates.collider.object.matrixWorld).invert(); A.multiplyMatrices(E4, I4).multiply(Mw); void inv; const W2 = new T.Matrix4().multiplyMatrices(E4, I4).elements, B = new T.Matrix4().multiplyMatrices(E4, I4).invert().elements, by = (NEARER[Math.max(...tops(worn).map((g) => g.cut.own.layer ?? 3))] ?? 0.009) + PUSHBACK, p = [0, 0, 0], q = [0, 0, 0], g = [0, 0, 0], v = [0, 0, 0];
        for (let i = 0; i < 3 * n; i += 3) { const x = P[i], y = P[i + 1], z = P[i + 2], k = c[i / 3]; for (let e = 0; e < 3; e++) p[e] = W2[e] * x + W2[e + 4] * y + W2[e + 8] * z + W2[e + 12]; const d1 = rounds[0].read(p[0], p[1], p[2], g), w1 = lifted(d1, k); for (let e = 0; e < 3; e++) p[e] += g[e] * w1; let d = d1 + w1; const s = p[0] > 0 ? 1 : 2; if (rounds[s].any) { back3(f[0], p[0], p[1], p[2], v); into(f[s], v[0] + f[0][9], v[1] + f[0][10], v[2] + f[0][11], q); const d2 = rounds[s].read(q[0], q[1], q[2], g), w2 = lifted(d2, k); back3(f[s], g[0], g[1], g[2], v); turned3(f[0], v[0], v[1], v[2], q); for (let e = 0; e < 3; e++) p[e] += q[e] * w2; d = Math.min(d, d2 + w2); }
            for (let e = 0; e < 3; e++) P[i + e] = B[e] * p[0] + B[e + 4] * p[1] + B[e + 8] * p[2] + B[e + 12]; share[i / 3] = Math.min(1, Math.max(0, 1 - Math.max(0, d - full * (1 - softly(-0.03, 0.03, p[2]))) / (2 * by))); } return share;
    };
    const me = { ready, aside, madeOf: (cuts) => madeOf(hair, cuts, bones, inv0, skin0), wear(list) { worn = list; pressed = []; }, again, lift, update, last, get by() { return net && on ? net.U.by.value : 0; },                    rest: { inv: inv0, skin: skin0 }, dispose() { turns++; trunk?.removeFromParent(); net?.picture.dispose(); }, watch() { return (times = {}); }, get say() { return said; }, get on() { return on; }, get plates() { return plates; }, get rounds() { return rounds; } }; if (mesh) mesh.userData.over = me; return me;
}
