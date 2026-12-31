const S = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, clamp = (x, a, b) => Math.min(b, Math.max(a, x)), DEG = Math.PI / 180;

const ramp = (a, b, r, x) => { const c = (d) => (d <= -r ? 0 : d >= r ? d : (d + r) * (d + r) / (4 * r)); return (c(x - a) - c(x - b)) / (b - a); };

export const FIGURE = {
    F: { jaw: 1458, joint: [171.6, 1274.9, 24.4], pit: 22, axis: 28.9, ridge: [[64, 106, 7], [68, 99, 4], [80, 84, -5], [95, 76, -10], [118, 68, -9], [135, 64, -7], [150, 59, -8], [165, 53, 2], [181, 49, 11]], knots: [68, 91, 119, 151, 181], up: [-6, 59, 26], arm: 241.1 },
    M: { jaw: 1580, joint: [194.6, 1391.7, 21.0], pit: 24, axis: 34.4, ridge: [[70, 125, 3], [80, 114, 1], [95, 99, -2], [118, 87, 4], [135, 80, 2], [150, 73, 0], [165, 65, 10], [180, 54, 11], [204, 48, 25]], knots: [80, 106, 137, 171, 204], up: [-6, 41, 32], arm: 262.7 },
};
export const GIRDLE = {
    PLACE: [0.88, 0.70, 0.48, 0.24],
    HOLLOW: { AT: [0.35, 1, 0.15, 0], F: 5, M: 2 },
    FRONT: [-24, 14], BLADE: [8, 94], BESIDE: [-9, 15], DEPTH: [-40, -8, 12, 44], FOOT: 0.5, NAPE: [52, 150],

    CHEST: [35, -140], BACK: [0, -200], FLANK: [-62, -250], AT: [-100, -22], DEEP: [70, 150],
    FAR: [56, 104, 46], NECK: [14, 50],
    SIDE: [34, 70], STAND: [-34, -4, 6, 42],
    EVEN: [96, 134, -30, 20], ROUNDS: 14,
    ALONG: [-0.10, 0.10, 0.34, 0.72], OUTER: [0.05, 1], ROUND: [0.55, 0.45],
    ROOM: 0.42, MOST: { ridge: [-9, 24], wall: 6, muscle: [-16, 12], lift: [-70, 80] }, CALM: [0.01, 0.04], LAST: [0.35, 0.4],
};

export const LINES = {
    F: { acromion: [-112.481, 0.8771, 0.7546, 13.406, -31.9, 29.5], drop: [32.165, 0.02506, -0.4326, 10.931, -25.3, 25.8], mid: [12.455, 0.01059, -0.0538, 6.451, -14.5, 14.9], run: [38.532, 0.05296, 0.218, 8.725, -20.7, 20.5], past: [-14.413, -0.00859, 2.7804, 6.923, -16.3, 17.6], open: [-0.181, -0.00746, 0.7763, 3.192, -7.2, 7.6], pit: [-112.389, 0.87132, 0.9081, 10.529], c7: [-94.316, 0.912, 0.1886, 10.51] },
    M: { acromion: [-162.34, 0.89245, 1.2907, 15.299, -36.3, 35.2], drop: [49.018, 0.01314, -0.1997, 11.678, -26, 27.6], mid: [19.466, 0.00607, 0.0944, 6.947, -15.4, 16.4], run: [44.735, 0.04826, 0.1921, 8.977, -22.3, 20.2], past: [-19.427, -0.00043, 2.4398, 6.433, -15.1, 16.2], open: [0.806, -0.00743, 0.771, 3.105, -7.4, 7.1], pit: [-132.282, 0.87677, 1.1225, 10.817], c7: [-100.385, 0.90834, 0.8105, 10.741] },
};

export const DRAW = {
    SPREAD: 0.9, CLIP: 1.7, MUSCLE: 1.6,
    F: { acromion: [0.302, 0.3, -0.245, 0.142, 0.802], OWN: [-0.24, 0.47], drop: [-0.718, 0.197, 0.6], mid: [0.69, 0.087, 0.155, 0.71], past: [-0.483, 0.142, 0.843], run: [0.616, 0.182, 0.231, 0] },
    M: { acromion: [0.261, 0.366, -0.232, 0.139, 0.767], OWN: [-0.39, -0.25], drop: [-0.72, 0.163, 0.614], mid: [0.646, 0.079, 0.157, 0.746], past: [-0.401, 0.081, 0.904], run: [0.607, 0.182, 0.253, 0] },
};
const at = (sex, k, S_, B) => { const l = LINES[sex][k]; return l[0] + l[1] * S_ + l[2] * B; };
const both = (man, f) => (man <= 0 ? f('F') : man >= 1 ? f('M') : (1 - man) * f('F') + man * f('M'));

export function girdleGoal(S_, B, { man = 0, seed = null, muscle = 0.5, known = {}, shoulder_height_cm = null, deltoids_cm = null, bones_mm = null } = {}) {
    const z = { acromion: 0, drop: 0, mid: 0, past: 0, run: 0 }, mean = (k) => both(man, (x) => at(x, k, S_, B)), sd = (k) => both(man, (x) => LINES[x][k][3]), K = (k, i) => both(man, (x) => DRAW[x][k][i]);
    const own = (k, i) => (known[`${k}_mm`] == null ? 0 : clamp((known[`${k}_mm`] - mean(k)) / sd(k) - both(man, (x) => DRAW[x].OWN[i]), -2, 2)), n = own('pit', 0), c = own('c7', 1), b = known.shoulders_cm || 0, u = known.upper_arm_cm || 0, span = [4, 5].map((i) => mean('acromion') + both(man, (x) => LINES[x].acromion[i]));
    let e = [0, 0, 0, 0];
    if (seed != null) {
        let s = (Math.imul((seed | 0) + 47, 0x9E3779B1) ^ 0x6B43A9B5) >>> 0; const r = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
        e = e.map(() => DRAW.SPREAD * clamp(Math.sqrt(-2 * Math.log(Math.max(r(), 1e-12))) * Math.cos(2 * Math.PI * r()), -2.2, 2.2));
    }
    z.acromion = clamp(K('acromion', 0) * n + K('acromion', 1) * c + K('acromion', 2) * b + K('acromion', 3) * u + K('acromion', 4) * e[0], -DRAW.CLIP, DRAW.CLIP);
    if (shoulder_height_cm != null) z.acromion = (clamp(10 * shoulder_height_cm, span[0], span[1]) - mean('acromion')) / sd('acromion');
    z.drop = K('drop', 0) * z.acromion + K('drop', 1) * b + K('drop', 2) * e[1]; z.mid = K('mid', 0) * z.drop + K('mid', 1) * z.acromion + K('mid', 2) * b + K('mid', 3) * e[2]; z.run = K('run', 0) * b + K('run', 1) * z.drop + K('run', 2) * z.acromion;
    z.past = K('past', 0) * b + K('past', 1) * z.acromion + K('past', 2) * e[3] + DRAW.MUSCLE * ((muscle ?? 0.5) - 0.5) * (seed != null || muscle !== 0.5 ? 1 : 0);
    for (const k of ['drop', 'mid', 'past']) z[k] = clamp(z[k], -1.9, 1.9);
    const g = { open: mean('open') }; for (const k of ['acromion', 'drop', 'mid', 'run', 'past']) g[k] = mean(k) + z[k] * sd(k);
    if (deltoids_cm != null && bones_mm) { const m = mean('past'), s_ = sd('past'); g.past = clamp(5 * deltoids_cm - 0.5 * bones_mm, m - 2.4 * s_, m + 2.6 * s_); }
    return { ...g, z, span, middle: mean('acromion'), sd: sd('acromion'), past_mean: mean('past'), past_sd: sd('past') };
}

function lines(K) {
    const n = K.length, h = K.slice(1).map((x, i) => x - K[i]), M = [];
    for (let j = 0; j < n; j++) {
        const a = new Float64Array(n), b = new Float64Array(n).fill(1), c = new Float64Array(n), d = new Float64Array(n), y = (i) => (i === j ? 1 : 0);
        for (let i = 1; i < n - 1; i++) { a[i] = 1 / h[i - 1]; b[i] = 2 * (1 / h[i - 1] + 1 / h[i]); c[i] = 1 / h[i]; d[i] = 3 * ((y(i) - y(i - 1)) / h[i - 1] ** 2 + (y(i + 1) - y(i)) / h[i] ** 2); }
        for (let i = 1; i < n; i++) { const w = a[i] / b[i - 1]; b[i] -= w * c[i - 1]; d[i] -= w * d[i - 1]; }
        const m = new Float64Array(n); for (let i = n - 1; i >= 0; i--) m[i] = (d[i] - (i < n - 1 ? c[i] * m[i + 1] : 0)) / b[i]; M.push(m);
    }
    return (x, o) => { const q = clamp(x, K[0], K[n - 1]); let i = 0; while (i < n - 2 && q >= K[i + 1]) i++; const t = (q - K[i]) / h[i], a = 1 - t; for (let j = 0; j < 4; j++) o[j] = (i === j ? a * a * (1 + 2 * t) : 0) + (i + 1 === j ? t * t * (1 + 2 * a) : 0) + a * a * t * h[i] * M[j][i] - a * t * t * h[i] * M[j][i + 1]; return o; };
}
const between = (R, x, k) => { if (x <= R[0][0]) return R[0][k]; for (let i = 1; i < R.length; i++) if (x < R[i][0]) return R[i - 1][k] + (x - R[i - 1][0]) / (R[i][0] - R[i - 1][0]) * (R[i][k] - R[i - 1][k]); return R[R.length - 1][k]; };

export const ARM_JOINT = /^(clavicle|upperarm|lowerarm|hand|thumb|index|middle|ring|pinky|helper_(shoulder|elbow|wrist|scapula|armpit))_/;

export function surfaceOf(B, body, head) {
    const f = body.bones.map((n) => (/^(upperarm|lowerarm|hand|thumb|index|middle|ring|pinky|helper_(elbow|wrist))/.test(n) ? 1 : 0)), h = body.bones.map((n) => (/^helper_shoulder/.test(n) ? 1 : 0)), n = body.count, full = new Float32Array(n), half = new Float32Array(n);
    for (let v = 0; v < n; v++) { let s = 0, a = 0, b = 0; for (let k = 0; k < 4; k++) { const w = body.skinWeight(v, k), j = body.skinIndex(v, k); s += w; a += w * f[j]; b += w * h[j]; } if (s > 0) { full[v] = a / s; half[v] = b / s; } }
    const row = new Map(), first = B.J.meshes.find((m) => m.name === 'skin_HEAD').first, tris = Array.from(body.index); B.headIndices.forEach((v, k) => row.set(v, first + k));
    for (let t = 0; t < head.index.length; t += 3) { const a = row.get(head.index[t]), b = row.get(head.index[t + 1]), c = row.get(head.index[t + 2]); if (a !== undefined && b !== undefined && c !== undefined) tris.push(a, b, c); }

    const N = Float32Array.from(body.normals), sum = new Map(); for (let v = 0; v < n; v++) { const w = B.weld[v]; let q = sum.get(w); if (!q) sum.set(w, (q = [0, 0, 0])); for (let a = 0; a < 3; a++) q[a] += N[3 * v + a]; } for (let v = 0; v < n; v++) { const q = sum.get(B.weld[v]), l = Math.hypot(...q) || 1; for (let a = 0; a < 3; a++) N[3 * v + a] = q[a] / l; }
    return { tris: Int32Array.from(tris), full, half, normals: N };
}

function planOf(B, skinOf) {
    const home = B.home || B; if (home._girdle) return home._girdle;
    const mesh = skinOf(), G = GIRDLE, f = FIGURE[B.sex], [jx, jy, jz] = f.joint, V = B.volBase, W = B.weld, T = mesh.tris, n = B.nMov, nb = B.J.meshes[0].count, foot = f.ridge[0][1], cardinal = lines(f.knots), c4 = [0, 0, 0, 0];

    const share = new Float32Array(n).fill(1), grow = B.targets.findIndex((t) => t.rule.regional === 'neck' && +t.rule.sign > 0);
    if (grow >= 0) { const { rows, D } = B.pos(grow); if (nb < n) share.fill(0, nb); for (let i = 0, m = rows ? rows.length : n; i < m; i++) { const v = rows ? rows[i] : i; if (v >= nb) share[v] = S(0.2, 1.0, 1e3 * Math.hypot(D[3 * i], D[3 * i + 1], D[3 * i + 2])); } }
    const first = new Map(); for (let v = 0; v < n; v++) if (!first.has(W[v])) first.set(W[v], v); else share[v] = share[first.get(W[v])];
    const lift = new Float64Array(n), neck = new Float64Array(n), wall = new Float64Array(n), muscle = new Float64Array(n), round = new Float64Array(n), out = new Float64Array(2 * n), r = [0, 1, 2, 3].map(() => new Float64Array(n)), skin = new Float32Array(n);
    for (let v = 0; v < n; v++) {
        const x = Math.abs(1e3 * V[3 * v]), z = 1e3 * V[3 * v + 2], h = 1e3 * V[3 * v + 1] - jy, w0 = share[v];
        skin[v] = v < nb ? S(-1240, -1100, h) * (1 - S(jx + 380, jx + 480, x)) * (1 - S(foot - 95, foot - 40, h)) : 0;
        if (h < -260 || w0 <= 0) continue;
        const az = Math.atan2(x, z - f.axis) / DEG, top = foot + f.up[1] - f.up[2] * (1 - S(20, 65, az)), up = 1 - ramp(foot + f.up[0], top, 6, h);
        const [z0, z1, z2, z3] = G.DEPTH, back = 1 - S(z0, z1, z), front = S(z2, z3, z), edge = S(f.ridge[0][0] + G.BESIDE[0], f.ridge[0][0] + G.BESIDE[1], x), nape = 1 - S(G.NAPE[0], G.NAPE[1], h);
        const wide = front * ramp(f.pit, jx + G.FRONT[0], G.FRONT[1], x) + back * S(G.BLADE[0], G.BLADE[1], x) * (1 - (1 - nape) * (1 - edge)) + (1 - back - front) * edge, column = (1 - back - front) * (1 - edge) * G.FOOT, before = S(z0, z3, z), q = S(jx + G.AT[0], jx + G.AT[1], x) * (1 - S(G.DEEP[0], G.DEEP[1], z));
        const hi = (1 - q) * (before * G.CHEST[0] + (1 - before) * G.BACK[0]) + q * G.FLANK[0], lo = (1 - q) * (before * G.CHEST[1] + (1 - before) * G.BACK[1]) + q * G.FLANK[1], d = clamp((h - lo) / (hi - lo), 0, 1), down = d * d * d * (d * (6 * d - 15) + 10), arm = S(jx - 8, jx + 16, x) * S(-150, -112, h);
        const fall = w0 * (arm + (1 - arm) * down) * up; lift[v] = wide * fall; neck[v] = column * fall;

        const dh = h - between(f.ridge, x, 1), dz = z - between(f.ridge, x, 2), rho = Math.hypot(dh, dz), c = dh / Math.max(rho, 1e-9), s = dz / Math.max(rho, 1e-9), k = c > 0 ? c * c : 0, side = S(-1, 1, s), far = 1 / (k / G.FAR[2] + (1 - k) / (side * G.FAR[0] + (1 - side) * G.FAR[1])), g = w0 * (1 - S(0.06, 1, rho / far)) * (edge + (1 - edge) * back * S(G.NECK[0], G.NECK[1], x) * nape);
        if (g > 0) { cardinal(x, c4); for (let i = 0; i < 4; i++) r[i][v] = g * c4[i]; }
        wall[v] = w0 * S(G.SIDE[0], G.SIDE[1], az) * (1 - S(194 - G.SIDE[1], 194 - G.SIDE[0], az)) * S(foot + G.STAND[0], foot + G.STAND[1], h) * (1 - S(foot + G.STAND[2], foot + G.STAND[3], h)) * (1 - S(78, 104, x));
        if (v < nb) { const t = (x - jx) / f.arm, l = S(G.ALONG[0], G.ALONG[1], t) * (1 - S(G.ALONG[2], G.ALONG[3], t)); if (l > 0) { const e = Math.max(1e-9, Math.hypot(h, z - jz)), u = h / e; out[2 * v] = u; out[2 * v + 1] = (z - jz) / e; muscle[v] = l * S(G.OUTER[0], G.OUTER[1], u); round[v] = l * (1 - S(0, G.ROUND[0], Math.abs(u))) * G.ROUND[1]; } }
    }

    {
        const no = new Map(), who = [], of = [], m = [], near = []; for (let v = 0; v < n; v++) { const x = Math.abs(1e3 * V[3 * v]), h = 1e3 * V[3 * v + 1] - jy, w = (1 - S(G.EVEN[0], G.EVEN[1], x)) * S(G.EVEN[2], G.EVEN[3], h); if (x > G.EVEN[1] + 40 || h < G.EVEN[2] - 40) continue; let i = no.get(W[v]); if (i === undefined) { no.set(W[v], (i = m.length)); m.push(share[v] > 0.999 ? w : 0); near.push(new Map()); } who.push(v); of.push(i); }
        for (let t = 0; t < T.length; t += 3) for (const [p, q] of [[0, 1], [1, 2], [2, 0]]) { const a = T[t + p], b = T[t + q], i = no.get(W[a]), j = no.get(W[b]); if (i === undefined || j === undefined || i === j) continue; const d = 1e3 * Math.hypot(V[3 * a] - V[3 * b], V[3 * a + 1] - V[3 * b + 1], V[3 * a + 2] - V[3 * b + 2]); near[i].set(j, 1 / Math.max(d, 2)); near[j].set(i, 1 / Math.max(d, 2)); }
        const N = near.map((q) => [Int32Array.from(q.keys()), Float64Array.from(q.values())]), sum = N.map(([, w]) => w.reduce((p, q) => p + q, 0));
        for (const A of [lift, neck, r[0], r[1], r[2]]) { let a = new Float64Array(m.length), b = new Float64Array(m.length); for (let k = 0; k < who.length; k++) a[of[k]] = A[who[k]]; for (let it = 0; it < G.ROUNDS; it++) { for (let i = 0; i < a.length; i++) { const [j, w] = N[i]; if (!m[i] || !j.length) { b[i] = a[i]; continue; } let s = 0; for (let k = 0; k < j.length; k++) s += w[k] * a[j[k]]; b[i] = a[i] + 0.5 * m[i] * (s / sum[i] - a[i]); } [a, b] = [b, a]; }
            for (let k = 0; k < who.length; k++) A[who[k]] = a[of[k]]; }

        const at = f.knots.slice(0, 4).map((x) => { const o = [0, 0, 0, 0]; for (const g of [1, -1]) { let best = -1e9, w = null; for (let t = 0; t < T.length; t += 3) for (const [p, q] of [[0, 1], [1, 2], [2, 0]]) { const a = T[t + p], b = T[t + q], xa = 1e3 * g * V[3 * a], xb = 1e3 * g * V[3 * b]; if ((xa - x) * (xb - x) > 0 || xa === xb) continue; const u = (x - xa) / (xb - xa), y = 1e3 * ((1 - u) * V[3 * a + 1] + u * V[3 * b + 1]); if (y > best && y < jy + foot + 4) { best = y; w = r.map((F) => (1 - u) * F[a] + u * F[b]); } } if (w) w.forEach((q, i) => (o[i] += q / 2)); } return o; });
        const I = at.map((q, i) => [...q, ...[0, 1, 2, 3].map((j) => (i === j ? 1 : 0))]); for (let a = 0; a < 4; a++) { const d = I[a][a]; for (let b = 0; b < 8; b++) I[a][b] /= d; for (let i = 0; i < 4; i++) if (i !== a) { const w = I[i][a]; for (let b = 0; b < 8; b++) I[i][b] -= w * I[a][b]; } }
        const c = [0, 0, 0, 0]; for (let v = 0; v < n; v++) { let some = false; for (let a = 0; a < 4; a++) { c[a] = r[a][v]; if (c[a]) some = true; } if (some) for (let b = 0; b < 4; b++) { let q = 0; for (let a = 0; a < 4; a++) q += c[a] * I[a][4 + b]; r[b][v] = Math.abs(q) < 1e-4 ? 0 : q; } }
    }

    const P = (v, a) => 1e3 * V[3 * v + a], yoke = [[], []], cap = [[], []], outer = [new Set(), new Set()];
    for (let t = 0; t < T.length; t += 3) {
        const a = T[t], b = T[t + 1], c = T[t + 2], X = [P(a, 0), P(b, 0), P(c, 0)], Y = [P(a, 1), P(b, 1), P(c, 1)], Z = [P(a, 2), P(b, 2), P(c, 2)], ax = X.map(Math.abs), y0 = Math.min(...Y), y1 = Math.max(...Y); if (y0 < jy - 5 || Math.min(...ax) >= jx + 46) continue;
        const cx = (X[0] + X[1] + X[2]) / 3, cy = (y0 + y1 + (Y[0] + Y[1] + Y[2] - y0 - y1)) / 3, cz = (Z[0] + Z[1] + Z[2]) / 3, under = cy > jy + foot + 6 && Math.atan2(Math.abs(cx), cz - f.axis) / DEG < 58;
        for (const s of [0, 1]) { const g = s ? -1 : 1, U = X.map((q) => g * q); if (y1 < f.jaw && Math.max(...U) > 20 && Math.min(...U) > 8 && !under) yoke[s].push(a, b, c);
            if (a < nb && b < nb && c < nb && g * X[0] > 0 && Math.min(...ax) - jx < 46 && Math.max(...ax) - jx > -46 && y0 - jy > 8 && Math.max(...Z.map((q) => Math.abs(q - jz))) < 62) cap[s].push(a, b, c); }
    }
    for (let v = 0; v < nb; v++) { const x = P(v, 0), d = Math.abs(x) - jx; if (d > -20 && d < 175 && P(v, 1) - jy > 5) outer[x > 0 ? 0 : 1].add(v); }
    const throat = []; for (let v = 0; v < n; v++) { const x = Math.abs(P(v, 0)), h = P(v, 1) - jy - foot, az = Math.atan2(x, P(v, 2) - f.axis) / DEG; if (Math.abs(h - 38) < 9 && az > 65 && az < 125 && x < 80) throat.push(v); }
    const some = (a) => { let m = 0; for (let v = 0; v < n; v++) if (a[v]) m++; const i = new Int32Array(m), w = new Float64Array(m); m = 0; for (let v = 0; v < n; v++) if (a[v]) { i[m] = v; w[m++] = a[v]; } return { i, w }; };

    const low = [], high = []; for (let v = 0; v < n; v++) { const x = Math.abs(P(v, 0)), h = P(v, 1) - jy - foot, az = Math.atan2(x, P(v, 2) - f.axis) / DEG; if (x < 80 && az > 62 && az < 125) { if (Math.abs(h) < 7) low.push(v); if (Math.abs(h - f.up[1]) < 6) high.push(v); } }
    return (home._girdle = { mesh, low, high, neck: some(neck), lift: some(lift), r: r.map(some), rAll: r, wall: some(wall), wallAll: wall, muscle: some(muscle), muscleAll: muscle, round: some(round), out, skin, yoke: yoke.map((q) => Int32Array.from(q)), cap: cap.map((q) => Int32Array.from(q)), outer: outer.map((q) => Int32Array.from(q)), throat: Int32Array.from(throat),
        joints: B.names.map((q, i) => (ARM_JOINT.test(q) ? i : -1)).filter((i) => i >= 0), u: ['L', 'R'].map((s) => B.names.indexOf(`upperarm_${s}`)) });
}

const THICK = [5470, 5789, 5708, 5759];

export function moveGirdle(B, made, goal, { skinOf, share = 1 } = {}) {
    if (!(share > 0)) return null;
    const G = GIRDLE, P = planOf(B, skinOf), normals = P.mesh.normals, V = B.volBase, M = made.moving, n = B.nMov, J = made.joints, Y = new Float64Array(3 * n), v0 = normals ? B.volume(M) : 0; for (let i = 0; i < 3 * n; i++) Y[i] = 1e3 * (V[i] + M[i]);
    const were = Float64Array.from(THICK, (v) => 1e-3 * Y[3 * v + 1]);
    const joint = (s, a) => 1e3 * (B.baseJoints[3 * P.u[s] + a] + J[3 * P.u[s] + a]), add = (F, a, d) => { for (let k = 0; k < F.i.length; k++) Y[3 * F.i[k] + a] += d * F.w[k]; };
    let jy = [joint(0, 1), joint(1, 1)]; const jx = [joint(0, 0), joint(1, 0)], jz = [joint(0, 2), joint(1, 2)], wf = P.mesh.full, wh = P.mesh.half, a1 = (90 - goal.open) * DEG, c1 = Math.cos(a1), s1 = Math.sin(a1), c2 = Math.cos(a1 / 2), s2 = Math.sin(a1 / 2);

    const o = [0, 0], hangs = (v, s) => { const g = s ? -1 : 1, f = wf[v], h = wh[v], x = Y[3 * v], y = Y[3 * v + 1], dx = x - jx[s], dy = y - jy[s]; o[0] = (1 - f - h) * x + (f + h) * jx[s] + f * (c1 * dx + g * s1 * dy) + h * (c2 * dx + g * s2 * dy); o[1] = (1 - f - h) * y + (f + h) * jy[s] + f * (-g * s1 * dx + c1 * dy) + h * (-g * s2 * dx + c2 * dy); return o; };

    const broad = () => { let w = 0, m = 0; for (const s of [0, 1]) { const g = s ? -1 : 1; let best = -1e9, who = -1; for (const v of P.outer[s]) { hangs(v, s); const h = o[1] - jy[s]; if (h < -110 || h > 70) continue; const x = g * (o[0] - jx[s]); if (x > best) { best = x; who = v; } } w += best / 2; m += (who < 0 ? 0 : P.muscleAll[who]) / 2; } return [w, m]; };

    const acromion = () => { let sum = 0; for (const s of [0, 1]) { const g = s ? -1 : 1, x = jx[s] + 9 * g, T = P.cap[s], q = [[0, 0, 0], [0, 0, 0], [0, 0, 0]]; let best = -1e9; for (let t = 0; t < T.length; t += 3) { for (let k = 0; k < 3; k++) { const v = T[t + k]; hangs(v, s); q[k][0] = o[0]; q[k][1] = o[1]; q[k][2] = Y[3 * v + 2]; }
        for (let k = 0; k < 3; k++) { const a = q[k], b = q[(k + 1) % 3]; if ((a[0] - x) * (b[0] - x) > 0 || a[0] === b[0]) continue; const w = (x - a[0]) / (b[0] - a[0]), z = a[2] + w * (b[2] - a[2]); if (Math.abs(z - jz[s]) > 31.5) continue; best = Math.max(best, a[1] + w * (b[1] - a[1])); } } sum += (best - jy[s]) / 2; } return sum; };

    const ridge = (xs, fields) => { const m = xs.length, H = new Float64Array(m), F = fields ? new Float64Array(4 * m) : null; for (const s of [0, 1]) { const g = s ? -1 : 1, T = P.yoke[s], best = new Float64Array(m).fill(-1e9), f = fields ? new Float64Array(4 * m) : null;
        for (let t = 0; t < T.length; t += 3) for (let k = 0; k < 3; k++) { let a = T[t + k], b = T[t + (k + 1) % 3], xa = g * Y[3 * a], xb = g * Y[3 * b]; if (xa > xb) { [a, b] = [b, a]; [xa, xb] = [xb, xa]; } if (xb < xs[0] || xa > xs[m - 1] || xa === xb) continue;
            for (let i = 0; i < m; i++) { const x = xs[i]; if (x < xa) continue; if (x > xb) break; const w = (x - xa) / (xb - xa), h = Y[3 * a + 1] + w * (Y[3 * b + 1] - Y[3 * a + 1]); if (h > best[i]) { best[i] = h; if (f) for (let q = 0; q < 4; q++) f[4 * i + q] = (1 - w) * P.rAll[q][a] + w * P.rAll[q][b]; } } }
        for (let i = 0; i < m; i++) H[i] += best[i] / 2; if (f) for (let i = 0; i < 4 * m; i++) F[i] += f[i] / 2; } return [H, F]; };

    const wide = (y) => { let x = 0, k = 0; for (const s of [0, 1]) { const g = s ? -1 : 1, T = P.yoke[s]; let best = -1e9, f = 0; for (let t = 0; t < T.length; t += 3) for (let q = 0; q < 3; q++) { const a = T[t + q], b = T[t + (q + 1) % 3], ya = Y[3 * a + 1], yb = Y[3 * b + 1]; if ((ya - y) * (yb - y) > 0 || ya === yb) continue; const w = (y - ya) / (yb - ya), X = g * ((1 - w) * Y[3 * a] + w * Y[3 * b]); if (X > best && X < 125) { best = X; f = (1 - w) * P.wallAll[a] + w * P.wallAll[b]; } } x += best / 2; k += f / 2; } return [x, k]; };

    let muscle = 0, past = 0;
    for (let it = 0; it < 4; it++) {
        const [w, k] = broad(), to = clamp(muscle + (goal.past + 9 - w) * share / Math.max(0.35, k), ...G.MOST.muscle), d = to - muscle, r = Math.max(0, -to) - Math.max(0, -muscle); past = w - 9; if (Math.abs(d) < 0.02) break;
        for (const [F, q] of [[P.muscle, d], [P.round, r]]) if (q) for (let i = 0; i < F.i.length; i++) { const v = F.i[i], e = q * F.w[i]; Y[3 * v + 1] += e * P.out[2 * v]; Y[3 * v + 2] += e * P.out[2 * v + 1]; }
        muscle = to; past += d * k;
    }

    const ax = (jx[0] - jx[1]) / 2 + 9, am = [0, 0, 0, 0], woman = 1 - (goal.man ?? (B.sex === 'M' ? 1 : 0)), hollow = woman * G.HOLLOW.F + (1 - woman) * G.HOLLOW.M, throat = (() => { const a = Array.from(P.throat, (v) => Math.abs(Y[3 * v])).sort((p, q) => p - q); return a.length ? a[Math.min(a.length - 1, Math.floor(0.92 * a.length))] : 0; })(); let lift = 0, neck = 0, wall = 0, fx = 0, ay = 0;

    const mean = (I) => I.reduce((p, v) => p + Y[3 * v + 1], 0) / Math.max(1, I.length), room = G.ROOM * Math.max(0, mean(P.high) - mean(P.low));
    for (let it = 0; it < 4; it++) {
        ay = (jy[0] + jy[1]) / 2 + acromion(); { const to = clamp(lift + (goal.acromion - ay) * share, ...G.MOST.lift), d = to - lift; if (it && Math.abs(d) < 0.1) { if (it > 1) break; } add(P.lift, 1, d); { const up = Math.min(to, room / G.FOOT); add(P.neck, 1, up - neck); neck = up; } for (const j of P.joints) J[3 * j + 1] += 1e-3 * d; jy = jy.map((y) => y + d); ay += d; lift = to; } if (it === 3) break;
        const yf = ay + goal.drop; let k; [fx, k] = wide(yf);
        if (woman > 0 && fx > 0) { const to = clamp(wall + (fx - Math.max(ax - goal.run + 3, throat + 3)) * share * woman / Math.max(0.4, k), 0, G.MOST.wall), d = to - wall; if (d) { for (let i = 0; i < P.wall.i.length; i++) { const v = P.wall.i[i]; Y[3 * v] -= Math.sign(V[3 * v]) * d * P.wall.w[i]; } wall = to; [fx] = wide(yf); } }
        const xs = G.PLACE.map((p) => ax - p * goal.run); xs[0] = Math.max(xs[0], fx + 7); xs[1] = Math.max(xs[1], xs[0] + 12); const [h, F] = ridge(Float64Array.from(xs), true), A = [0, 1, 2, 3].map(() => [0, 0, 0, 0, 0]);
        for (let i = 0; i < 4; i++) { const q = (ax - xs[i]) / goal.run, e = (ay + (q < 0.5 ? 2 * q * goal.mid : goal.mid + (2 * q - 1) * (goal.drop - goal.mid)) - hollow * G.HOLLOW.AT[i] - h[i]) * share, w = i === 3 ? G.LAST[0] : 1; for (let a = 0; a < 4; a++) { for (let b = 0; b < 4; b++) A[a][b] += w * F[4 * i + a] * F[4 * i + b]; A[a][4] += w * F[4 * i + a] * e; } }

        for (let a = 0; a < 4; a++) { const c = a === 3 ? G.LAST[1] : G.CALM[0]; A[a][a] += c; A[a][4] -= c * am[a]; } for (const q of [[1, -2, 1, 0], [0, 1, -2, 1]]) { const s = q.reduce((p, w, i) => p + w * am[i], 0); for (let a = 0; a < 4; a++) { for (let b = 0; b < 4; b++) A[a][b] += G.CALM[1] * q[a] * q[b]; A[a][4] -= G.CALM[1] * q[a] * s; } }
        for (let a = 0; a < 4; a++) { let p = a; for (let i = a + 1; i < 4; i++) if (Math.abs(A[i][a]) > Math.abs(A[p][a])) p = i; [A[a], A[p]] = [A[p], A[a]]; for (let i = 0; i < 4; i++) if (i !== a) { const w = A[i][a] / A[a][a]; for (let b = a; b < 5; b++) A[i][b] -= w * A[a][b]; } }
        for (let a = 0; a < 4; a++) { const to = clamp(am[a] + A[a][4] / A[a][a], G.MOST.ridge[0], a ? G.MOST.ridge[1] : clamp(2 * (room - G.FOOT * neck) + 3, 3, G.MOST.ridge[1])), d = to - am[a]; add(P.r[a], 1, d); am[a] = to; }
    }
    for (let i = 0; i < 3 * n; i++) M[i] = 1e-3 * Y[i] - V[i];

    let layer = 0;
    if (normals) { const nb = B.J.meshes[0].count; for (let it = 0; it < 3; it++) { const dV = B.volume(M) - v0; if (Math.abs(dV) < 2e-6) break; const e = it ? -dV / P.area : -dV / (P.area ||= areaOf(B, P, normals, nb)); for (let v = 0; v < nb; v++) { const w = P.skin[v]; if (w) for (let a = 0; a < 3; a++) M[3 * v + a] += e * w * normals[3 * v + a]; } layer += 1e3 * e; } }

    const gone = new Map(); for (const [F, q] of [[P.muscle, muscle], [P.round, Math.max(0, -muscle)]]) if (q) for (let i = 0; i < F.i.length; i++) gone.set(F.i[i], (gone.get(F.i[i]) || 0) + q * F.w[i]);
    const back = { i: Int32Array.from(gone.keys()), d: new Float32Array(3 * gone.size) }; { let k = 0; for (const [v, q] of gone) { back.d[3 * k + 1] = -1e-3 * q * P.out[2 * v]; back.d[3 * k + 2] = -1e-3 * q * P.out[2 * v + 1]; k++; } }
    back.were = were;
    return { back, told: { lift, ridge: am, wall, muscle, past, layer_mm: layer, height_mm: ay, foot_x: fx } };
}

function areaOf(B, P, normals, nb) { const e = 1e-4, M = new Float64Array(3 * B.nMov), v0 = B.volume(M); for (let v = 0; v < nb; v++) for (let a = 0; a < 3; a++) M[3 * v + a] = e * P.skin[v] * normals[3 * v + a]; return (B.volume(M) - v0) / e; }
