import { due, through } from './human_slices.js';
const KEEP = 0.15, WIDE = [13, 29], READ = { from: 15, to: 47, middle: 25, sd: 8 }, S = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

function solve(A, b, n) {
    for (let k = 0; k < n; k++) {
        let p = k; for (let i = k + 1; i < n; i++) if (Math.abs(A[i * n + k]) > Math.abs(A[p * n + k])) p = i;
        if (Math.abs(A[p * n + k]) < 1e-12) return false;
        if (p !== k) { for (let j = k; j < n; j++) { const t = A[k * n + j]; A[k * n + j] = A[p * n + j]; A[p * n + j] = t; } const t = b[k]; b[k] = b[p]; b[p] = t; }
        for (let i = k + 1; i < n; i++) { const f = A[i * n + k] / A[k * n + k]; if (!f) continue; for (let j = k; j < n; j++) A[i * n + j] -= f * A[k * n + j]; b[i] -= f * b[k]; }
    }
    for (let k = n - 1; k >= 0; k--) { let s = b[k]; for (let j = k + 1; j < n; j++) s -= A[k * n + j] * b[j]; b[k] = s / A[k * n + k]; }
    return true;
}

export const middleOf = (B) => through(middleSteps(B));

export function* middleSteps(B) {
    const n = B.length / 3; let top = -1e9, front = -1e9; for (let i = 0; i < n; i++) if (B[3 * i + 1] > top) top = B[3 * i + 1];
    for (let i = 0; i < n; i++) if (Math.abs(B[3 * i]) < 12 && Math.abs(B[3 * i + 1] - top + 60) < 12) front = Math.max(front, B[3 * i + 2]);

    const cy = top - 78, cz = front - 92, R = 92, at = new Float64Array(n), far = new Float64Array(n);
    for (let i = 0; i < n; i++) { const y = B[3 * i + 1] - cy, z = B[3 * i + 2] - cz; at[i] = R * Math.atan2(y, z); far[i] = Math.hypot(y, z); }

    const lo = -6, hi = R * Math.PI + 4, on = (i) => far[i] > 62 && at[i] > lo - 20 && (at[i] < hi + 20 || at[i] < 0), s = (i) => (at[i] < -R * Math.PI / 2 ? at[i] + 2 * Math.PI * R : at[i]);

    const read = [], had = new Set(); for (let i = 0; i < n; i++) if (Math.abs(B[3 * i]) > READ.from && Math.abs(B[3 * i]) < READ.to && far[i] > 62) { const k = Math.round(B[3 * i] / 6) * 1000 + Math.round(s(i) / 6); if (!had.has(k)) { had.add(k); read.push(i); } } read.sort((i, j) => s(i) - s(j));
    const m = read.length, S0 = Float64Array.from(read, s), U = Float64Array.from(read, (i) => B[3 * i] / 20), FR = Float64Array.from(read, (i) => far[i]), QX = Float64Array.from(read, (i) => Math.exp(-0.5 * ((Math.abs(B[3 * i]) - READ.middle) / READ.sd) ** 2));
    const P = [], G = [], first = [0], J = [], W = [], K = 6, A = new Float64Array(K * K), b = new Float64Array(K), c = new Float64Array(K), pick = new Int32Array(m), Q = new Float64Array(m);
    const start = (v) => { let a = 0, z = m; while (a < z) { const h = (a + z) >> 1; if (S0[h] < v) a = h + 1; else z = h; } return a; };
    for (let i = 0; i < n; i++) {
        if (due()) yield;
        const x = B[3 * i], a = Math.abs(x); if (a > WIDE[1] || !on(i)) continue;
        const si = s(i), give = (1 - KEEP) * (1 - S(WIDE[0], WIDE[1], a)) * S(lo, lo + 12, si) * (1 - S(hi - 16, hi, si)); if (give < 0.002) continue;
        A.fill(0); let L = 0;
        for (let k = start(si - 20); k < m && S0[k] < si + 20; k++) {
            if (Math.abs(FR[k] - far[i]) > 30) continue;
            const u = U[k], v = (S0[k] - si) / 20, q = QX[k] * Math.exp(-0.5 * ((S0[k] - si) / 8) ** 2); pick[L] = k; Q[L++] = q; c[0] = 1; c[1] = u; c[2] = v; c[3] = u * u; c[4] = u * v; c[5] = v * v;
            for (let r = 0; r < K; r++) { const w = q * c[r]; for (let t = r; t < K; t++) A[r * K + t] += w * c[t]; }
        }
        if (L < 16) continue; for (let r = 1; r < K; r++) for (let t = 0; t < r; t++) A[r * K + t] = A[t * K + r];
        b.fill(0); b[0] = 1; b[1] = x / 20; b[3] = (x / 20) ** 2; if (!solve(A, b, K)) continue;
        P.push(i); G.push(give);
        for (let l = 0; l < L; l++) { const k = pick[l], u = U[k], v = (S0[k] - si) / 20, t = Q[l] * (b[0] + b[1] * u + b[2] * v + b[3] * u * u + b[4] * u * v + b[5] * v * v); if (Math.abs(t) > 1e-4) { J.push(read[k]); W.push(t); } }
        first.push(J.length);
    }
    return { P: Int32Array.from(P), G: Float64Array.from(G), first: Int32Array.from(first), J: Int32Array.from(J), W: Float64Array.from(W), out: new Float64Array(3 * P.length) };
}

export function smoothMiddle(T, d) {
    const { P, G, first, J, W, out } = T;
    for (let k = 0; k < P.length; k++) { let x = 0, y = 0, z = 0; for (let q = first[k]; q < first[k + 1]; q++) { const j = 3 * J[q], w = W[q]; x += w * d[j]; y += w * d[j + 1]; z += w * d[j + 2]; } out[3 * k] = x; out[3 * k + 1] = y; out[3 * k + 2] = z; }
    for (let k = 0; k < P.length; k++) { const i = 3 * P[k], g = G[k]; for (let a = 0; a < 3; a++) d[i + a] += g * (out[3 * k + a] - d[i + a]); }
    return d;
}
