export const COLUMN = {
    RADII: [67.8, 62.3, 57.2, 56.8, 59.0, 60.2, 60.5, 61.5, 61.2, 59.9, 58.3, 57.0, 56.4], GIRTH: 378.0, BASE: { M: 378.0, F: 322.0 },
    LINE: { M: [107.10, 0.0892, 4.558, 12.8], F: [91.11, 0.0847, 3.710, 10.7] }, OWN: 0.5, MUSCLE: 1.2, CLIP: 1.4,
    SOFT: 2.5, ROOM: 1.5, FROM: 5.0, EVEN: 2,
    SIZE: [8, 56], HEAD: [0.2, 1.0], REACH: 150,
    AT: { F: { z: 28.9, c: 45.56, ny: 1358.7716, zf: 0.071 }, M: { z: 34.4, c: 49.97, ny: 1485.9156, zf: -17.0566 } }, LEAN: 0.313,
};
const S = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

export const trapeziusOf = (stature_mm, bmi) => Math.round(100 * Math.min(1.5, Math.max(-0.7, 0.80 + 0.24 * (stature_mm - 1755) / 100 - 0.187 * (bmi - 25)))) / 100;

export function neckGirth(stature_mm, bmi, { man = 1, muscle = 0.5, seed = null, z = null } = {}) {
    const L = COLUMN.LINE, at = (k) => L[k][0] + L[k][1] * stature_mm + L[k][2] * bmi, sd = man * L.M[3] + (1 - man) * L.F[3];
    if (z == null) {
        let own = 0;
        if (seed != null) { let s = (Math.imul((seed | 0) + 29, 0x9E3779B1) ^ 0x2C1B3C6D) >>> 0; const u = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; own = Math.sqrt(-2 * Math.log(Math.max(u(), 1e-9))) * Math.cos(2 * Math.PI * u()); }
        z = COLUMN.OWN * own + COLUMN.MUSCLE * ((muscle ?? 0.5) - 0.5);
    }
    return man * at('M') + (1 - man) * at('F') + Math.min(COLUMN.CLIP, Math.max(-COLUMN.CLIP, z)) * sd;
}

function planOf(B) {
    if (B.home?._column || B._column) return B.home?._column || B._column;
    const K = COLUMN, P = K.AT[B.sex], V = B.volBase, W = B.weld, T = B.volTris, n = B.nMov, no = new Map(), at = [], d = [], a = [], grow = B.targets.findIndex((t) => t.rule.regional === 'neck' && +t.rule.sign > 0), share = new Float64Array(n);
    if (grow >= 0) { const { rows, D } = B.pos(grow); for (let i = 0, m = rows ? rows.length : n; i < m; i++) share[rows ? rows[i] : i] = 1e3 * Math.hypot(D[3 * i], D[3 * i + 1], D[3 * i + 2]); }
    const who = [], of = [];
    for (let v = 0; v < n; v++) {
        const x = 1e3 * V[3 * v], y = 1e3 * V[3 * v + 1], z = 1e3 * V[3 * v + 2], q = z - P.z, h = y - P.ny + K.LEAN * (z - P.zf) - P.c;
        if (h < -95 || h > 80 || Math.hypot(x, q) > K.REACH) continue;
        let i = no.get(W[v]); if (i === undefined) { no.set(W[v], i = at.length); at.push(v); d.push(h); a.push(Math.abs(Math.atan2(x, q)) * 57.29578); }
        who.push(v); of.push(i);
    }
    const near = at.map(() => new Set());
    for (let t = 0; t < T.length; t += 3) for (const [p, q] of [[0, 1], [1, 2], [2, 0]]) {
        const u = T[t + p], v = T[t + q], i = no.get(W[u]), j = no.get(W[v]);
        if (i === undefined || j === undefined || i === j || Math.hypot(V[3 * u] - V[3 * v], V[3 * u + 1] - V[3 * v + 1], V[3 * u + 2] - V[3 * v + 2]) > 0.032) continue;
        near[i].add(j); near[j].add(i);
    }

    const J = (name) => { const i = 3 * B.names.indexOf(name); return [0, 1, 2].map((k) => 1e3 * B.baseJoints[i + k]); }, o = J('neck_01'), h1 = J('head'), l = Math.hypot(h1[0] - o[0], h1[1] - o[1], h1[2] - o[2]), ax = (h1[0] - o[0]) / l, ay = (h1[1] - o[1]) / l, az = (h1[2] - o[2]) / l;
    const base = Float64Array.from(at, (v) => { const x = 1e3 * V[3 * v] - o[0], y = 1e3 * V[3 * v + 1] - o[1], z = 1e3 * V[3 * v + 2] - o[2], h = x * ax + y * ay + z * az; return Math.hypot(x - h * ax, y - h * ay, z - h * az); });
    const fade = Float64Array.from(at, (v) => S(K.HEAD[0], K.HEAD[1], share[v])), whose = Float64Array.from(d, (h) => 1 - S(K.SIZE[0], K.SIZE[1], h)), from = Float64Array.from(d, (h) => 0.5 + (K.FROM - 0.5) * (1 - S(-25, 8, h)));
    return ((B.home || B)._column = { at: Int32Array.from(at), who: Int32Array.from(who), of: Int32Array.from(of), near: near.map((s) => Int32Array.from(s)), fade, base, whose, from });
}

export function neckColumn(B, made, girth, share = 1) {
    if (!(share > 0)) return 0;
    const K = COLUMN, P = planOf(B), V = B.volBase, M = made.moving, n = P.at.length, j = (name) => { const i = 3 * B.names.indexOf(name); return [0, 1, 2].map((k) => 1e3 * (B.baseJoints[i + k] + made.joints[i + k])); }, a = j('neck_01'), b = j('head');
    let ax = b[0] - a[0], ay = b[1] - a[1], az = b[2] - a[2]; const l = Math.hypot(ax, ay, az); ax /= l; ay /= l; az /= l;
    const X = new Float64Array(3 * n), r = new Float64Array(n), size = girth / K.BASE[B.sex], k = K.SOFT; let m = new Float64Array(n), o = new Float64Array(n);
    for (let i = 0; i < n; i++) {
        const v = 3 * P.at[i], x = 1e3 * (V[v] + M[v]) - a[0], y = 1e3 * (V[v + 1] + M[v + 1]) - a[1], z = 1e3 * (V[v + 2] + M[v + 2]) - a[2], h = x * ax + y * ay + z * az, px = x - h * ax, py = y - h * ay, pz = z - h * az;
        X[3 * i] = px; X[3 * i + 1] = py; X[3 * i + 2] = pz; r[i] = Math.hypot(px, py, pz);
        const front = pz * ay - py * az, q = Math.min(11.9999, Math.atan2(Math.abs(px), front) * 57.29578 / 15), c = Math.floor(q), g = 1 + (size - 1) * P.whose[i], own = g * P.base[i], round = g * K.BASE[B.sex] / K.GIRTH * (K.RADII[c] + (q - c) * (K.RADII[c + 1] - K.RADII[c])) + K.ROOM, over = (own - round) / k;
        const go = own - k * (over > 30 ? over : Math.log1p(Math.exp(over))) - r[i];
        m[i] = go > 0 ? go * S(0, P.from[i], go) * P.fade[i] : 0;
    }
    for (let it = 0; it < K.EVEN; it++) { for (let i = 0; i < n; i++) { const w = P.near[i]; let s = 0; for (let q = 0; q < w.length; q++) s += m[w[q]]; o[i] = 0.5 * m[i] + 0.5 * s / Math.max(1, w.length); } [m, o] = [o, m]; }
    let most = 0; for (let i = 0; i < n; i++) { m[i] *= share; if (m[i] > most) most = m[i]; }
    for (let q = 0; q < P.who.length; q++) { const i = P.of[q], v = 3 * P.who[q], f = 1e-3 * m[i] / Math.max(1, r[i]); M[v] += f * X[3 * i]; M[v + 1] += f * X[3 * i + 1]; M[v + 2] += f * X[3 * i + 2]; }
    return most;
}
