// plate_rest.js: HOW A RIGID PLATE LIES ON A MOVING BODY. Joint shares alone let a muscle come through a shell, or drag the shell along with it. A plate that is worn goes along with its joints sideways and RESTS on
// what is under it. Every frame, for every plate, the lowest first:
//   1  its place from its joints: their mean move, made a pure turn and shift
//   2  it follows the skin: height and two tilts so that the skin points under it keep the distance they had at rest (least squares, three numbers)
//   3  nothing comes through: each point that would (of the skin, or of a plate below) pushes it out by the least move that clears it; an edge hooked under a neighbour may not rise from there; six rounds
// All of it continuous in the pose. About forty skin points a plate, a few microseconds each. No THREE in here: scripts/rest.py is the same in Python and the yardstick (scripts/rest_js.py compares them).
//
//     const R = plateRest(manifest.rest);          the records the forge wrote into the plates' glb (millimetres, bind pose)
//     R.solve(A)                                   A: Float64Array(joints * 12), each joint's move from the bind pose, row by row, shifts in mm; -> R.M (plates * 12), R.count, R.span(k) = [first vertex, vertices]
const num = (a, k = 1) => Float64Array.from(a, (x) => x * k);
const smooth = (x) => { x = x < 0 ? 0 : x > 1 ? 1 : x; return x * x * (3 - 2 * x); };

export function plateRest(records) {
    const ROUNDS = 6, HOOK = 1.5;
    const at = new Map(records.map((r, i) => [r.part, i]));
    const P = records.map((r) => ({
        first: r.first, points: r.points, still: !!r.still, j: Int32Array.from(r.ride, (q) => q[0]), a: Float64Array.from(r.ride, (q) => q[1]), c: num(r.c), E: num(r.E), lo: num(r.lo), nx: r.n[0], ny: r.n[1], cell: r.cell, z: num(r.z, 0.01),
        d: num(r.d, 0.1), size: r.size, n: r.skin.h.length, x: num(r.skin.x, 0.01), sj: Int32Array.from(r.skin.j), sw: num(r.skin.w, 1e-3), h: num(r.skin.h, 0.01), room: num(r.skin.room, 0.01),
        hn: r.hook?.h.length || 0, hx: num(r.hook?.x || [], 0.01), hj: Int32Array.from(r.hook?.j || []), hw: num(r.hook?.w || [], 1e-3), hh: num(r.hook?.h || [], 0.01),
        lower: r.lower.map((l) => ({ on: at.get(l.on), n: l.room.length, x: num(l.x, 0.01), room: num(l.room, 0.01) })),
    }));
    const most = Math.max(1, ...P.map((p) => p.n + p.lower.reduce((s, l) => s + l.n, 0)));
    const mostH = Math.max(1, ...P.map((p) => p.hn)), ky = new Float64Array(mostH), kx = new Float64Array(mostH), KZ = new Float64Array(mostH), KM = new Float64Array(mostH);
    const jy = new Float64Array(most), jx = new Float64Array(most), Z = new Float64Array(most), G = new Float64Array(most), K = new Float64Array(most);
    const M = new Float64Array(P.length * 12), E = new Float64Array(9), v = new Float64Array(3);
    let hz = 0, hd = 0;

    // the underside's height and the way to the rim at (x, y) of a plate
    function look(p, x, y) {
        const u = (x - p.lo[0]) / p.cell, w = (y - p.lo[1]) / p.cell;
        const uc = u < 0 ? 0 : u > p.nx - 1.001 ? p.nx - 1.001 : u, wc = w < 0 ? 0 : w > p.ny - 1.001 ? p.ny - 1.001 : w;
        const i = Math.floor(uc), j = Math.floor(wc), a = uc - i, b = wc - j, k = i * p.ny + j, n = k + p.ny;
        const f00 = (1 - a) * (1 - b), f10 = a * (1 - b), f11 = a * b, f01 = (1 - a) * b;
        hz = f00 * p.z[k] + f10 * p.z[n] + f11 * p.z[n + 1] + f01 * p.z[k + 1];
        hd = f00 * p.d[k] + f10 * p.d[n] + f11 * p.d[n + 1] + f01 * p.d[k + 1] - Math.hypot(u - uc, w - wc) * p.cell;
    }

    // where point i of a list stands now, carried by its four joints, into v
    function carried(x, j, w, i, A) {
        const a = x[i * 3], b = x[i * 3 + 1], c = x[i * 3 + 2];
        v[0] = v[1] = v[2] = 0;
        for (let q = 0; q < 4; q++) {
            const s = w[i * 4 + q];
            if (s === 0) continue;
            const o = j[i * 4 + q] * 12;
            v[0] += s * (A[o] * a + A[o + 1] * b + A[o + 2] * c + A[o + 3]);
            v[1] += s * (A[o + 4] * a + A[o + 5] * b + A[o + 6] * c + A[o + 7]);
            v[2] += s * (A[o + 8] * a + A[o + 9] * b + A[o + 10] * c + A[o + 11]);
        }
    }

    // the mean of the joints' moves as a pure turn and shift, into M at o
    function mean(p, A, o) {
        const B = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
        for (let q = 0; q < p.j.length; q++) for (let k = 0; k < 12; k++) B[k] += p.a[q] * A[p.j[q] * 12 + k];
        let r = [B[0], B[1], B[2], B[4], B[5], B[6], B[8], B[9], B[10]];
        for (let t = 0; t < 4; t++) {                                                    // Newton's steps toward the nearest turn: R = (R + R^-T) / 2; R^-T is the matrix of cofactors over the determinant
            const c = [r[4] * r[8] - r[5] * r[7], r[5] * r[6] - r[3] * r[8], r[3] * r[7] - r[4] * r[6], r[2] * r[7] - r[1] * r[8], r[0] * r[8] - r[2] * r[6], r[1] * r[6] - r[0] * r[7], r[1] * r[5] - r[2] * r[4], r[2] * r[3] - r[0] * r[5], r[0] * r[4] - r[1] * r[3]];
            const d = r[0] * c[0] + r[1] * c[1] + r[2] * c[2];
            r = r.map((x, i) => 0.5 * (x + c[i] / d));
        }
        for (let i = 0; i < 3; i++) {
            const b = i * 4;
            M[o + b] = r[i * 3]; M[o + b + 1] = r[i * 3 + 1]; M[o + b + 2] = r[i * 3 + 2];
            M[o + b + 3] = B[b] * p.c[0] + B[b + 1] * p.c[1] + B[b + 2] * p.c[2] + B[b + 3] - (r[i * 3] * p.c[0] + r[i * 3 + 1] * p.c[1] + r[i * 3 + 2] * p.c[2]);
        }
    }

    function solve(A) {
        for (let k = 0; k < P.length; k++) {
            const p = P[k], o = k * 12;
            mean(p, A, o);
            if (p.still) continue;
            const c0 = M[o] * p.c[0] + M[o + 1] * p.c[1] + M[o + 2] * p.c[2] + M[o + 3], c1 = M[o + 4] * p.c[0] + M[o + 5] * p.c[1] + M[o + 6] * p.c[2] + M[o + 7], c2 = M[o + 8] * p.c[0] + M[o + 9] * p.c[1] + M[o + 10] * p.c[2] + M[o + 11];
            for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) E[i * 3 + j] = M[o + i * 4] * p.E[j] + M[o + i * 4 + 1] * p.E[3 + j] + M[o + i * 4 + 2] * p.E[6 + j];
            const r2 = p.size * p.size;
            let a00 = 0.6, a01 = 0, a02 = 0, a11 = 2.5 * r2, a12 = 0, a22 = 2.5 * r2, b0 = 0, b1 = 0, b2 = 0, n = 0;
            for (let i = 0; i < p.n; i++) {
                carried(p.x, p.sj, p.sw, i, A);
                const X = v[0] - c0, Y = v[1] - c1, U = v[2] - c2, lx = X * E[0] + Y * E[3] + U * E[6], ly = X * E[1] + Y * E[4] + U * E[7], lz = X * E[2] + Y * E[5] + U * E[8];
                look(p, lx, ly);
                const m = smooth((hd + 4) / 5), h = hz - lz;
                jy[n] = ly; jx[n] = -lx; Z[n] = h; G[n] = p.room[i]; K[n] = m; n++;
                const w = m * Math.min(1, Math.max(0, (h + 30) / 15)) * Math.min(1, Math.max(0, (60 - h) / 25)), e = w * (p.h[i] - h);
                a00 += w; a01 += w * ly; a02 -= w * lx; a11 += w * ly * ly; a12 -= w * lx * ly; a22 += w * lx * lx;
                b0 += e; b1 += e * ly; b2 -= e * lx;
            }
            // (three equations, Cramer)
            const m00 = a11 * a22 - a12 * a12, m01 = a02 * a12 - a01 * a22, m02 = a01 * a12 - a02 * a11, det = a00 * m00 + a01 * m01 + a02 * m02;
            let s0 = (m00 * b0 + m01 * b1 + m02 * b2) / det, s1 = (m01 * b0 + (a00 * a22 - a02 * a02) * b1 + (a01 * a02 - a00 * a12) * b2) / det, s2 = (m02 * b0 + (a01 * a02 - a00 * a12) * b1 + (a00 * a11 - a01 * a01) * b2) / det;
            for (const l of p.lower) {
                const t = l.on * 12;
                for (let i = 0; i < l.n; i++) {
                    const x = l.x[i * 3], y = l.x[i * 3 + 1], z = l.x[i * 3 + 2];
                    const X = M[t] * x + M[t + 1] * y + M[t + 2] * z + M[t + 3] - c0, Y = M[t + 4] * x + M[t + 5] * y + M[t + 6] * z + M[t + 7] - c1, U = M[t + 8] * x + M[t + 9] * y + M[t + 10] * z + M[t + 11] - c2;
                    const lx = X * E[0] + Y * E[3] + U * E[6], ly = X * E[1] + Y * E[4] + U * E[7], lz = X * E[2] + Y * E[5] + U * E[8];
                    look(p, lx, ly);
                    jy[n] = ly; jx[n] = -lx; Z[n] = hz - lz; G[n] = l.room[i]; K[n] = smooth((hd + 5) / 5); n++;
                }
            }
            for (let i = 0; i < p.hn; i++) {
                carried(p.hx, p.hj, p.hw, i, A);
                const X = v[0] - c0, Y = v[1] - c1, U = v[2] - c2, lx = X * E[0] + Y * E[3] + U * E[6], ly = X * E[1] + Y * E[4] + U * E[7];
                look(p, lx, ly);
                ky[i] = ly; kx[i] = -lx; KZ[i] = hz - (X * E[2] + Y * E[5] + U * E[8]) - p.hh[i] - HOOK; KM[i] = smooth((hd + 4) / 5);
            }
            for (let t = 0; t < ROUNDS; t++) {
                for (let i = 0; i < p.hn; i++) {                                                 // the hooked edge first: skin and lower plates have the last word
                    const e = KZ[i] + s0 + ky[i] * s1 + kx[i] * s2;
                    if (e > 0 && KM[i] > 0) {
                        const f = KM[i] * e / (1 + (ky[i] * ky[i] + kx[i] * kx[i]) / r2);
                        s0 -= f; s1 -= f * ky[i] / r2; s2 -= f * kx[i] / r2;
                    }
                }
                for (let i = 0; i < n; i++) {
                if (K[i] <= 0) continue;
                const e = G[i] - (Z[i] + s0 + jy[i] * s1 + jx[i] * s2);
                if (e > 0) {
                    const f = K[i] * e / (1 + (jy[i] * jy[i] + jx[i] * jx[i]) / r2);
                    s0 += f; s1 += f * jy[i] / r2; s2 += f * jx[i] / r2;
                }
                }
            }
            s0 = Math.min(30, Math.max(-30, s0)); s1 = Math.min(0.35, Math.max(-0.35, s1)); s2 = Math.min(0.35, Math.max(-0.35, s2));
            // the turn about the plate's middle and the shift out of it, before its mean move
            const ax = E[0] * s1 + E[1] * s2, ay = E[3] * s1 + E[4] * s2, az = E[6] * s1 + E[7] * s2, t = Math.hypot(ax, ay, az);
            const T = [1, 0, 0, 0, 1, 0, 0, 0, 1];
            if (t > 1e-9) {
                const x = ax / t, y = ay / t, z = az / t, s = Math.sin(t), q = 1 - Math.cos(t);
                T[0] = 1 - q * (y * y + z * z); T[1] = q * x * y - s * z; T[2] = q * x * z + s * y;
                T[3] = q * x * y + s * z; T[4] = 1 - q * (x * x + z * z); T[5] = q * y * z - s * x;
                T[6] = q * x * z - s * y; T[7] = q * y * z + s * x; T[8] = 1 - q * (x * x + y * y);
            }
            const d0 = c0 + E[2] * s0 - (T[0] * c0 + T[1] * c1 + T[2] * c2), d1 = c1 + E[5] * s0 - (T[3] * c0 + T[4] * c1 + T[5] * c2), d2 = c2 + E[8] * s0 - (T[6] * c0 + T[7] * c1 + T[8] * c2);
            for (let j = 0; j < 4; j++) {
                const x = M[o + j], y = M[o + 4 + j], z = M[o + 8 + j];
                M[o + j] = T[0] * x + T[1] * y + T[2] * z + (j === 3 ? d0 : 0);
                M[o + 4 + j] = T[3] * x + T[4] * y + T[5] * z + (j === 3 ? d1 : 0);
                M[o + 8 + j] = T[6] * x + T[7] * y + T[8] * z + (j === 3 ? d2 : 0);
            }
        }
        return M;
    }
    return { solve, M, count: P.length, span: (k) => [P[k].first, P[k].points], still: P.every((p) => p.still) };
}
