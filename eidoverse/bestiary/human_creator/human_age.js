export const AGE_SHAPE = {
    FROM: 40,

    KNOTS: [40, 45, 60, 75, 90, 105],
    CURVE: {
        fold: [0, 0.06, 0.45, 0.88, 1.26, 1.38],
        hollow: [0, 0.04, 0.36, 0.86, 1.24, 1.34],
        lids: [0, 0.09, 0.56, 0.90, 1.18, 1.26],
        lips: [0, 0.06, 0.45, 0.88, 1.14, 1.20],
    },

    SPREAD: { strength: 0.10, fold: 0.20, hollow: 0.28, lids: 0.24, side: 0.07, CLIP: 1.5 },
    MOST: [1.20, 1.60],
};

const CHAIN = {

    fold: [3323, 3335, 3073, 3087, 3325, 1118, 3308, 3332, 3482],

    corner: [3792, 3477, 3274, 3272, 3352, 3354],

    tear: [769, 766, 4006, 4004, 4002, 724, 729, 3965],

    hood: [5, 4, 642, 646, 650, 4036, 653, 3963, 3907],

    edge: [3323, 3335, 3073, 3087, 3325, 1118, 3308, 3334, 3480, 3353, 3354, 3127, 3386],

    jaw: [9773, 2858, 2891, 3127, 3144, 1408, 287, 3231],

    cord: [2791, 2797, 2808, 2816, 9941, 10032],
};

export const NOSTRIL = [1218, 1219, 1220, 1223, 1449, 1450, 1453, 1455, 1457, 1458, 1459, 1460, 2658, 2689, 2690, 2691, 2692, 2914, 2919, 2922];

const S = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const bell = (r2) => (r2 >= 1 ? 0 : (1 - r2) * (1 - r2));
const gauss = (x) => Math.exp(-x * x);

function through(xs, ys, x) {
    const n = xs.length;
    if (x <= xs[0]) return ys[0];
    if (x >= xs[n - 1]) return ys[n - 1];
    const s = [], m = [];
    for (let i = 0; i + 1 < n; i++) s.push((ys[i + 1] - ys[i]) / (xs[i + 1] - xs[i]));
    m[0] = 0; m[n - 1] = s[n - 2];
    for (let i = 1; i + 1 < n; i++) m[i] = s[i - 1] * s[i] <= 0 ? 0 : 2 * s[i - 1] * s[i] / (s[i - 1] + s[i]);
    let i = 0;
    while (x > xs[i + 1]) i++;
    const h = xs[i + 1] - xs[i], t = (x - xs[i]) / h, t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * ys[i] + (t3 - 2 * t2 + t) * h * m[i] + (3 * t2 - 2 * t3) * ys[i + 1] + (t3 - t2) * h * m[i + 1];
}

function draws(seed, n, clip) {
    let a = (Math.imul((seed | 0) + 1, 0x9E3779B1) ^ 0x51ED270B) >>> 0;
    const u = () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    return Array.from({ length: n }, () => Math.max(-clip, Math.min(clip, Math.sqrt(-2 * Math.log(Math.max(u(), 1e-12))) * Math.cos(2 * Math.PI * u()))));
}

export function ageingOf(face, body, info = null) {
    const T = AGE_SHAPE, age = Number(face?.age ?? body?.age ?? NaN), o = face?.ageing;
    if (!Number.isFinite(age) || !(age > T.FROM) || o === false) return null;
    const P = T.SPREAD, g = face?.seed != null ? draws(face.seed, 5, P.CLIP) : [0, 0, 0, 0, 0], own = o && typeof o === 'object' ? o : {};
    const num = (k, d) => (Number.isFinite(+own[k]) && own[k] != null ? Math.max(0, Math.min(2, +own[k])) : d);
    const all = num('strength', Math.exp(P.strength * g[0])), side = P.side * g[4];

    const lean = Number.isFinite(info?.bmi) && (body?.weight_kg != null || body?.bmi != null) ? Math.max(-1, Math.min(0.8, (24 - info.bmi) / 8)) : 0;

    const top = (x) => (x <= T.MOST[0] ? x : T.MOST[0] + (T.MOST[1] - T.MOST[0]) * Math.tanh((x - T.MOST[0]) / (T.MOST[1] - T.MOST[0])));
    const part = (curve, k) => top(through(T.KNOTS, T.CURVE[curve], age) * all * k);
    const A = { age, fold: part('fold', num('fold', Math.exp(P.fold * g[1])) * (1 - 0.18 * lean)), hollow: part('hollow', num('hollow', Math.exp(P.hollow * g[2])) * (1 + 0.45 * lean)),
        lids: part('lids', num('lids', Math.exp(P.lids * g[3]))), lips: part('lips', 1), left: 1 + side, right: 1 - side };
    A.key = ['fold', 'hollow', 'lids', 'lips', 'left'].map((k) => A[k].toFixed(5)).join(',');
    return A;
}

export const FOREHEAD = { MM: 0.80, WIDE_MM: 1.15, BANK: 0.24, REACH_MM: [26, 50], MAP: 0.30 };

export const CREASE = {
    MAP: [0.30, 0.25, 0.30, 0.45],
    crow: { MM: 0.18, LOWER: 0.45, WIDE_MM: 0.30, WIDER: 0.011, SMILE: 0.8, STEP: 0.19, FROM: -1.35, TO: 0.48, AT: [8.0, -2.4, 5.6], OUT: [0.62, -0.785] },
    bag: { MM: 0.14, AX: 22.5, AY: 17.0, RINGS: [0.84, 0.98, 1.12], WIDE_MM: 0.65 },
    frown: { MM: 0.28, WIDE_MM: 1.20 },
    lip: { MM: 0.10, STEP: 3.0, WIDE_MM: 0.42 },
    cheek: { MM: 0.14, WIDE_MM: 0.44, STEP: 0.066, ACROSS: 3.1, CROSS: 0.85, FROM: -2.25, TO: -0.50 },
};
export function linesOf(face, body = null) {
    const age = Number(face?.age ?? body?.age ?? NaN);
    if (!Number.isFinite(age) || !(age > AGE_SHAPE.FROM) || face?.ageing === false) return null;
    let a = (Math.imul(((face?.seed ?? 90210) | 0) + 1, 0x9E3779B1) ^ 0x2C1B3C6D) >>> 0;
    const u = () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    const own = face?.ageing && typeof face.ageing === 'object' ? face.ageing.lines : null, seeded = face?.seed != null, into = S(AGE_SHAPE.FROM, 60, age);

    const k = Array.from({ length: 6 }, (_, i) => { const d = 0.3 + 0.9 * Math.sqrt(u()); return Number.isFinite(+own?.region?.[i]) ? +own.region[i] : seeded ? d : 0.85; });
    u();

    const lines = [], gap = 7.2 + 2.6 * u(), low = 11 + 7 * u();
    for (let i = 0; i < 5; i++) lines.push([low + gap * i + 3.0 * (u() - 0.5), (0.40 + 0.60 * u()) * (i === 0 || i === 4 ? 0.6 : 1) * k[0], 6.2832 * u(), 26 * (u() - 0.5)]);
    const wave = [-1.0 + 5.5 * u(), 6.2832 * u(), 6.2832 * u(), 0.07 * (u() - 0.5)];

    const crow = [6.2832 * u(), 6.2832 * u(), u(), k[2]], bag = [6.2832 * u(), k[3], 6.2832 * u(), k[5]];
    const frown = [4.6 + 3.2 * u(), k[1] * (0.6 + 0.4 * u()), -(4.6 + 3.2 * u()), k[1] * (0.25 + 0.75 * u())];
    const cheek = [6.2832 * u(), 6.2832 * u(), u(), k[4]];
    const ease = (x) => 1 + (x - 1) * into, M = CREASE.MAP;
    return { region: [FOREHEAD.MAP * k[0], M[0] * k[1], M[1] * k[2], M[2] * k[3], k[4], M[3] * k[5]].map(ease), crowAll: ease(k[2]), gain: into, lines, wave, crow, bag, frown, cheek,
        key: [...lines.flat(), ...wave, ...crow, ...bag, ...frown, ...cheek].map((x) => x.toFixed(4)).join(',') };
}

const HOLD_MM = 0.17, fr = (x) => x - Math.floor(x);
const cut = (mm, w) => { const e = w * w + HOLD_MM * HOLD_MM; return -2 * mm / e * Math.exp(-mm * mm / e) * w / Math.sqrt(e); };
function fan(O, L, x, y, z, G) {
    const c = CREASE.crow, side = x < 0 ? -1 : 1, sd = x < 0 ? 1.9 : 0, u = (side * x - (L.ex + c.AT[0])) * c.OUT[0] + (z - (L.ez + c.AT[2])) * c.OUT[1], v = y - (L.ey + c.AT[1]), rr = u * u + v * v;
    if (rr < 25 || rr > 1156) return;
    const a = Math.atan2(v, u); if (a < c.FROM - 0.25 || a > c.TO + 0.15) return;
    const r = Math.sqrt(rr), t = (a + 0.075 * Math.sin(r / 5.2 + O.crow[0] + sd) + 0.035 * Math.sin(r / 2.4 + O.crow[1] + sd)) / c.STEP + O.crow[2] + sd, id = Math.floor(t), f = t - id - 0.5, w = c.WIDE_MM + c.WIDER * r, d = f * c.STEP * r;
    if (Math.abs(d) > 3.2 * w) return;
    const h1 = fr(Math.abs(Math.sin(id * 1.73 + O.crow[0] + sd)) * 57.31), h2 = fr(Math.abs(Math.sin(id * 2.39 + O.crow[1] + sd)) * 41.17), r0 = 5.0 + 2.5 * h2, end = r0 + 13 + 13 * h1; if (r > end) return;
    const m = c.MM * O.crow[3] * (0.45 + 0.55 * h2) * (1 + c.LOWER * (1 - S(-0.55, 0.2, a))) * S(c.FROM - 0.25, c.FROM + 0.1, a) * (1 - S(c.TO - 0.15, c.TO + 0.15, a)) * S(r0, r0 + 3.5, r) * (1 - S(r0 + (end - r0) * 0.6, end, r)) * (1 - S(0.34, 0.5, Math.abs(f))) * cut(d, w) / r;
    G[0] -= m * v * c.OUT[0] * side; G[1] += m * u; G[2] -= m * v * c.OUT[1];
}
function bag(O, L, x, y, z, G) {
    const c = CREASE.bag, side = x < 0 ? -1 : 1, sd = x < 0 ? 1.9 : 0, q = side * x - (L.ex + 1), v = y - (L.ey - 1.5); if (v > -4) return;
    const e = Math.hypot(q / c.AX, v / c.AY); if (e < 0.66 || e > 1.30) return;
    const run = c.MM * O.bag[1] * S(4, 9, -v) * S(L.ez - 22, L.ez - 12, z);
    for (let i = 0; i < c.RINGS.length; i++) {
        const p = q / 4.1 + O.bag[0] + 2.1 * i + sd, d = (e - c.RINGS[i] - 0.030 * Math.sin(p)) * c.AY; if (d > 2.4 || d < -2.4) continue;
        const m = run * (1 - 0.22 * i) * (1 - S(8, 17, Math.abs(q - 7 * Math.sin(O.bag[0] * 1.3 + 2.4 * i + sd)))) * cut(d, c.WIDE_MM);
        G[0] += m * side * c.AY * (q / (c.AX * c.AX * e) - 0.030 / 4.1 * Math.cos(p)); G[1] += m * v / (c.AY * e);
    }
}
function frown(O, L, x, y, z, G) {
    const c = CREASE.frown, h = y - L.yb; if (h < -13 || h > 17 || x > 15 || x < -15) return;
    const run = c.MM * S(-13, -4, h) * S(L.ez - 6, L.ez + 6, z);
    for (const i of [0, 2]) {
        const top = 3 * Math.sin(O.crow[1] + 1.7 * i), p = h / 5.3 + O.crow[0] + i, d = x - O.frown[i] * (1 + 0.016 * h) - 0.7 * Math.sin(p), b = (Math.abs(d) / c.WIDE_MM - 2.2) / 1.3; if (b > 2.6) continue;
        const m = run * O.frown[i + 1] * (1 - S(-1 + top, 13 + top, h)) * (cut(d, c.WIDE_MM) + 0.4 * b * Math.exp(-b * b) * Math.sign(d) / (1.3 * c.WIDE_MM));
        G[0] += m; G[1] -= m * (0.016 * O.frown[i] + 0.7 / 5.3 * Math.cos(p));
    }
}
function lip(O, L, x, y, z, G) {
    const c = CREASE.lip, up = y - (L.luy + 3.0 - 0.012 * x * x); if (up < -1 || up > 9.5 || x > 19 || x < -19) return;
    const p = x / 6.3 + O.bag[2], t = x * (1 - 0.010 * up) / c.STEP + 0.30 * Math.sin(p), id = Math.floor(t), f = t - id - 0.5, h1 = fr(Math.abs(Math.sin(id * 1.31 + O.bag[2])) * 37.7), tall = 4 + 5 * h1;
    if (up > tall) return;
    G[0] += c.MM * O.bag[3] * (0.35 + 0.65 * h1) * S(-1.0, 1.0, up) * (1 - S(12, 19, Math.abs(x))) * S(L.ez - 2, L.ez + 6, z) * (1 - S(tall * 0.5, tall, up)) * (1 - S(0.34, 0.5, Math.abs(f)))
        * cut(f * c.STEP, c.WIDE_MM) * (1 - 0.010 * up + 0.30 * c.STEP / 6.3 * Math.cos(p));
}
function cheek(O, L, x, y, z, G) {
    const c = CREASE.cheek, k = CREASE.crow, side = x < 0 ? -1 : 1, sd = x < 0 ? 2.7 : 0, ax = side * x, e = y - L.ey;

    const fold = 20 + 0.40 * Math.max(0, Math.min(23, -38 - e)); if (ax < fold + 3 || e < -84) return;
    const u = (ax - (L.ex + k.AT[0])) * k.OUT[0] + (z - (L.ez + k.AT[2])) * k.OUT[1], v = y - (L.ey + k.AT[1]), r = Math.hypot(u, v);
    if (r < 17 || r > 76) return;
    const a = Math.atan2(v, u); if (a < c.FROM || a > c.TO) return;
    const much = c.MM * O.cheek[3] / r * S(17, 27, r) * (1 - S(48, 76, r)) * S(c.FROM, c.FROM + 0.3, a) * (1 - S(c.TO - 0.3, c.TO, a)) * S(fold + 3, fold + 10, ax) * (1 - S(56, 80, -e));

    const piece = (t, along, wide, p) => {
        const id = Math.floor(t), s = along + 7.3 * fr(Math.abs(Math.sin(id * 1.57 + p)) * 47.13), j = Math.floor(s), q = s - j, b = id * 2.21 + j * 3.77 + p;
        const o = fr(Math.abs(Math.sin(b)) * 63.71), g = fr(Math.abs(Math.sin(b * 1.31 + 0.7)) * 51.33), d = (t - id - 0.5 - 0.62 * (o - 0.5) - 0.42 * (q - 0.5) * (g - 0.5)) * wide; if (Math.abs(d) > 3 * c.WIDE_MM) return 0;
        return (0.10 + 0.95 * g * g) * S(0, 0.35, q) * (1 - S(0.65, 1, q)) * cut(d, c.WIDE_MM);
    };
    const m = much * piece((a + 0.07 * Math.sin(r / 11 + O.cheek[0] + sd)) / c.STEP + O.cheek[2], r / 7.4, c.STEP * r, O.cheek[0] + sd);
    const n = much * c.CROSS * piece((r + 2.2 * Math.sin(a * 5.3 + O.cheek[1] + sd)) / c.ACROSS + O.cheek[2], a * r / 6.6, c.ACROSS, O.cheek[1] + sd);
    const du = n * u - m * v; G[0] += du * k.OUT[0] * side; G[1] += m * u + n * v; G[2] += du * k.OUT[1];
}

function waveOf(O) {
    const [arch, p1, p2, lean] = O.wave, W = new Float32Array(2 * 1401);
    for (let i = 0; i < 1401; i++) {
        const x = 0.1 * (i - 700);
        W[2 * i] = arch * (0.5 - 0.5 * Math.cos(x * 0.073)) + 1.1 * Math.sin(x / 13.7 + p1) + 0.5 * Math.sin(x / 6.1 + p2) + lean * x;
        W[2 * i + 1] = arch * 0.0365 * Math.sin(x * 0.073) + 1.1 / 13.7 * Math.cos(x / 13.7 + p1) + 0.5 / 6.1 * Math.cos(x / 6.1 + p2) + lean;
    }
    return W;
}
function grooves(O, W, x, h, much, G) {
    const k = 2 * Math.max(0, Math.min(1400, Math.round(10 * x) + 700)), w = W[k], F = FOREHEAD, R = F.WIDE_MM;
    for (let i = 0; i < O.lines.length; i++) {
        const l = O.lines[i], d0 = h - l[0] - w; if (d0 > 5.8 || d0 < -5.8) continue;
        const p = x / 4.7 + l[2], d = (d0 - 0.55 * Math.sin(p)) / R, b = (Math.abs(d) - 2.3) / 1.4;
        const m = much * F.MM * l[1] * (1 - S(F.REACH_MM[0], F.REACH_MM[1], Math.abs(x - l[3]))) * (0.66 + 0.34 * Math.sin(x / 9.1 + 1.7 * l[2])) * (-2 * d * Math.exp(-d * d) + F.BANK * 2 * b / 1.4 * Math.exp(-b * b) * Math.sign(d)) / R;
        G[0] -= m * (W[k + 1] + 0.55 / 4.7 * Math.cos(p)); G[1] += m;
    }
}

export const RELIEF = { SIZE: [1024, 1024], SLOPE: 0.9, WINDOW: { F: [0.100, 0.078, 0.856, 1.005], M: [0.096, 0.107, 0.941, 1.005] } };
const FORE = 1, FAN = 2, BAG = 4, FROWN = 8, LIP = 16, CHEEK = 32, TABLES = new Map();

export function reliefTable(sex, geo, L) {
    if (TABLES.has(sex)) return TABLES.get(sex);
    const [W, H] = RELIEF.SIZE, [u0, v0, u1, v1] = RELIEF.WINDOW[sex], n = geo.position.count, F = geo.index.array;
    const P = new Float32Array(3 * n), U = new Float32Array(2 * n), B = new Uint8Array(n);
    for (let i = 0; i < n; i++) {
        const x = P[3 * i] = geo.position.getX(i) * 1e3, y = P[3 * i + 1] = geo.position.getY(i) * 1e3, z = P[3 * i + 2] = geo.position.getZ(i) * 1e3, ax = Math.abs(x), h = y - L.yb, e = y - L.ey;
        U[2 * i] = (geo.uv.getX(i) - u0) / (u1 - u0) * W - 0.5; U[2 * i + 1] = (geo.uv.getY(i) - v0) / (v1 - v0) * H - 0.5;

        B[i] = (h > 1 && h < 63 && ax < 69 && z > L.ez - 63 ? FORE : 0) | (ax > L.ex + 5 && Math.abs(e) < 38 && z > L.ez - 48 && z < L.ez + 16 ? FAN : 0)
            | (e < -2 && e > -29 && Math.abs(ax - L.ex) < 29 && z > L.ez - 25 ? BAG : 0) | (ax < 18 && h > -16 && h < 20 && z > L.ez - 9 ? FROWN : 0)
            | (ax < 22 && y > L.luy - 5 && y < L.luy + 16 && z > L.ez - 5 ? LIP : 0) | (ax > 19 && e < -12 && e > -87 && z > L.ez - 62 ? CHEEK : 0);
    }
    const best = new Float32Array(W * H).fill(-0.35), tri = new Int32Array(W * H).fill(-1);
    for (let t = 0; t < F.length; t += 3) {
        const a = F[t], b = F[t + 1], c = F[t + 2];
        if (!(B[a] | B[b] | B[c])) continue;
        const ax = U[2 * a], ay = U[2 * a + 1], bx = U[2 * b], by = U[2 * b + 1], cx = U[2 * c], cy = U[2 * c + 1], ar = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
        if (Math.abs(ar) < 1e-6) continue;

        const x0 = Math.max(0, Math.ceil(Math.min(ax, bx, cx) - 1.5)), x1 = Math.min(W - 1, Math.floor(Math.max(ax, bx, cx) + 1.5)), y0 = Math.max(0, Math.ceil(Math.min(ay, by, cy) - 1.5)), y1 = Math.min(H - 1, Math.floor(Math.max(ay, by, cy) + 1.5));
        for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
            const w1 = ((x - ax) * (cy - ay) - (y - ay) * (cx - ax)) / ar, w2 = ((bx - ax) * (y - ay) - (by - ay) * (x - ax)) / ar, m = Math.min(w1, w2, 1 - w1 - w2), i = y * W + x;
            if (m > best[i]) { best[i] = m; tri[i] = t; }
        }
    }

    const A = [], no = new Map();
    const axes = (t) => {
        if (no.has(t)) return no.get(t);
        const a = F[t], b = F[t + 1], c = F[t + 2], bx = U[2 * b] - U[2 * a], by = U[2 * b + 1] - U[2 * a + 1], cx = U[2 * c] - U[2 * a], cy = U[2 * c + 1] - U[2 * a + 1], ar = bx * cy - by * cx;
        const e = [0, 1, 2].map((k) => P[3 * b + k] - P[3 * a + k]), f = [0, 1, 2].map((k) => P[3 * c + k] - P[3 * a + k]), q = e.map((v, k) => (v * cy - f[k] * by) / ar), r = e.map((v, k) => (v * cx - f[k] * bx) / ar), ql = Math.hypot(...q) || 1;
        for (let k = 0; k < 3; k++) q[k] /= ql;
        const d = r[0] * q[0] + r[1] * q[1] + r[2] * q[2]; for (let k = 0; k < 3; k++) r[k] -= d * q[k];
        const rl = Math.hypot(...r) || 1, i = A.length / 6; A.push(...q, ...r.map((v) => v / rl)); no.set(t, i);
        return i;
    };
    const at = new Int32Array(W * H), p = new Float32Array(3 * W * H), bits = new Uint8Array(W * H), fore = new Float32Array(W * H), ax = new Uint16Array(W * H);
    let m = 0;
    for (let i = 0; i < tri.length; i++) {
        const t = tri[i], u = i % W, v = (i - u) / W; if (t < 0 || u < 1 || v < 1 || u > W - 2 || v > H - 2) continue;
        const a = F[t], b = F[t + 1], c = F[t + 2], x0 = U[2 * a], y0 = U[2 * a + 1], bx = U[2 * b] - x0, by = U[2 * b + 1] - y0, cx = U[2 * c] - x0, cy = U[2 * c + 1] - y0, ar = bx * cy - by * cx;
        const w1 = ((u - x0) * cy - (v - y0) * cx) / ar, w2 = (bx * (v - y0) - by * (u - x0)) / ar, w0 = 1 - w1 - w2, q = [0, 1, 2].map((k) => w0 * P[3 * a + k] + w1 * P[3 * b + k] + w2 * P[3 * c + k]);
        const X = Math.abs(q[0]), Y = q[1], Z = q[2], h = Y - L.yb, k = B[a] | B[b] | B[c];

        const f = !(k & FORE) ? 0 : S(4, 11, h) * (1 - S(48, 60, h)) * (1 - S(54, 66, X)) * S(L.ez - 60, L.ez - 40, Z) * (1 - (1 - S(9, 16, X)) * S(L.ey - 2, L.ey + 3, Y) * (1 - S(13, 21, h)));
        const g = (k & ~FORE) | (f > 0.004 ? FORE : 0); if (!g) continue;
        at[m] = i; bits[m] = g; fore[m] = f; ax[m] = axes(t); p[3 * m] = q[0]; p[3 * m + 1] = Y; p[3 * m + 2] = Z; m++;
    }
    const T = { sex, W, H, L, at: at.slice(0, m), p: p.slice(0, 3 * m), bits: bits.slice(0, m), fore: fore.slice(0, m), ax: ax.slice(0, m), axes: Float32Array.from(A) };
    TABLES.set(sex, T);
    return T;
}

export function bakeRelief(T, O, out = new Uint8Array(2 * T.W * T.H)) {
    out.fill(128);
    const k = 127 / RELIEF.SLOPE, G = new Float64Array(3), W = waveOf(O), L = T.L, A = T.axes, n = T.at.length;
    for (let j = 0; j < n; j++) {
        const x = T.p[3 * j], y = T.p[3 * j + 1], z = T.p[3 * j + 2], b = T.bits[j];
        G[0] = G[1] = G[2] = 0;
        if (b & FORE) grooves(O, W, x, y - L.yb, T.fore[j], G);
        if (b & FAN) fan(O, L, x, y, z, G);
        if (b & BAG) bag(O, L, x, y, z, G);
        if (b & FROWN) frown(O, L, x, y, z, G);
        if (b & LIP) lip(O, L, x, y, z, G);
        if (b & CHEEK) cheek(O, L, x, y, z, G);
        if (!G[0] && !G[1] && !G[2]) continue;
        const q = 6 * T.ax[j], i = 2 * T.at[j], s = (G[0] * A[q] + G[1] * A[q + 1] + G[2] * A[q + 2]) * k, t = (G[0] * A[q + 3] + G[1] * A[q + 4] + G[2] * A[q + 5]) * k;
        out[i] = 128 + Math.max(-127, Math.min(127, Math.round(s))); out[i + 1] = 128 + Math.max(-127, Math.min(127, Math.round(t)));
    }
    return out;
}

const PARTS =['fold', 'hollow', 'lids', 'lips'];

const LATE = new Set(['bag', 'tear']);
export class AgeShape {

    constructor(H, only = null) {
        this.H = H;
        this.nw = H.nw;
        const P = this.P = H.headBase, n = H.nw, N = this.N = H.vertexNormals(P);
        this.mir = H.block('head_mirror');
        this.ey = H.globesBase[1];
        this.only = only;
        this.links();

        const inMouth = new Set(H.block('mouth_lining_welded')), eyes = [], ln = H.lining(), ring = this.rim();
        for (const sd of ['L', 'R']) eyes.push(...ln[sd]);
        const nos = [...NOSTRIL, ...NOSTRIL.map((v) => this.mir[v])];
        this.fromMouth = this.along([...inMouth], 30);
        this.fromLids = this.along(eyes, 30);
        const fromNostril = this.along(nos, 12), fromRing = this.along(ring, 40);
        this.hold = new Float64Array(n);
        for (let v = 0; v < n; v++) this.hold[v] = S(0.8, 4.2, this.fromMouth[v]) * S(2.5, 5.0, this.fromLids[v]) * S(0.6, 5.0, fromNostril[v]) * S(8.0, 28.0, fromRing[v]);

        this.red0 = this.reds(P);

        const none = () => Object.fromEntries(PARTS.map((k) => [k, { n: new Float64Array(n), x: new Float64Array(n), y: new Float64Array(n), z: new Float64Array(n) }]));
        this.first = { f: none(), ids: [] };
        this.last = { f: none(), ids: [] };
        this.author();
        for (const { f, ids } of [this.first, this.last]) {

            for (let v = 0; v < n; v++) {
                const m = this.mir[v];
                if (P[3 * v] > 1e-3) for (const k of PARTS) { const F = f[k]; F.n[m] = F.n[v]; F.x[m] = -F.x[v]; F.y[m] = F.y[v]; F.z[m] = F.z[v]; }
                else if (m === v) for (const k of PARTS) f[k].x[v] = 0;
            }
            for (let v = 0; v < n; v++) {
                let any = false;
                for (const k of PARTS) { const F = f[k], h = this.hold[v]; for (const a of ['n', 'x', 'y', 'z']) { F[a][v] *= h; if (Math.abs(F[a][v]) > 1e-5) any = true; } }
                if (any) ids.push(v);
            }
        }
        this.ids = [...new Set([...this.first.ids, ...this.last.ids])];
    }

    reds(head) { const y = (v) => head[3 * v + 1]; return [y(9792) - y(9798), y(9796) - y(9779)]; }

    outward(head) {
        const { at, to } = this.net;
        let N = this.H.vertexNormals(head);
        for (let k = 0; k < 3; k++) {
            const M = Float64Array.from(N);
            for (let v = 0; v < this.nw; v++) {
                for (let e = at[v]; e < at[v + 1]; e++) { const o = 3 * to[e]; M[3 * v] += N[o]; M[3 * v + 1] += N[o + 1]; M[3 * v + 2] += N[o + 2]; }
                const l = Math.hypot(M[3 * v], M[3 * v + 1], M[3 * v + 2]) || 1; M[3 * v] /= l; M[3 * v + 1] /= l; M[3 * v + 2] /= l;
            }
            N = M;
        }
        return N;
    }

    add(head, A) { return this.move(head, A, this.first, true); }
    late(head, A) { return this.move(head, A, this.last, false); }
    move(head, A, { f, ids }, lips) {
        const N = this.outward(head), half = (x) => (x > 1e-3 ? A.left : x < -1e-3 ? A.right : 0.5 * (A.left + A.right));
        const red = this.reds(head).map((h, i) => Math.max(0.6, Math.min(1.8, h / this.red0[i])));
        const K = PARTS.map((k) => [f[k], A[k]]), L = f.lips;
        for (const v of ids) {
            const o = 3 * v, s = half(this.P[o]);
            let n = 0, x = 0, y = 0, z = 0;
            for (const [F, a] of K) { n += a * F.n[v]; x += a * F.x[v]; y += a * F.y[v]; z += a * F.z[v]; }

            if (lips && this.lip[v]) { const r = red[this.lip[v] - 1], a = Math.min(A.lips, 1.05); y += (a * r - A.lips) * L.y[v]; n += (a * Math.min(1.1, r * r) - A.lips) * L.n[v]; }
            head[o] += s * (n * N[o] + x); head[o + 1] += s * (n * N[o + 1] + y); head[o + 2] += s * (n * N[o + 2] + z);
        }
        return head;
    }

    links() {
        const Q = this.H.block('head_quads'), n = this.nw, P = this.P, at = new Int32Array(n + 1);
        const pairs = [[0, 1], [1, 2], [2, 3], [3, 0], [0, 2], [1, 3]];
        for (let q = 0; q < Q.length; q += 4) for (const [a, b] of pairs) { at[Q[q + a] + 1]++; at[Q[q + b] + 1]++; }
        for (let i = 0; i < n; i++) at[i + 1] += at[i];
        const fill = Int32Array.from(at.subarray(0, n)), to = new Int32Array(at[n]), len = new Float64Array(at[n]);
        for (let q = 0; q < Q.length; q += 4) for (const [a, b] of pairs) {
            const i = Q[q + a], j = Q[q + b], l = Math.hypot(P[3 * i] - P[3 * j], P[3 * i + 1] - P[3 * j + 1], P[3 * i + 2] - P[3 * j + 2]);
            to[fill[i]] = j; len[fill[i]++] = l; to[fill[j]] = i; len[fill[j]++] = l;
        }
        this.net = { at, to, len };
    }

    along(seeds, reach, start = null) {
        const { at, to, len } = this.net, D = new Float64Array(this.nw).fill(Infinity), heap = [];
        const push = (d, v) => { let i = heap.length; heap.push([d, v]); while (i > 0) { const p = (i - 1) >> 1; if (heap[p][0] <= d) break; heap[i] = heap[p]; i = p; } heap[i] = [d, v]; };
        const pop = () => {
            const top = heap[0], x = heap.pop();
            if (heap.length) { let i = 0; for (;;) { let c = 2 * i + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++; if (heap[c][0] >= x[0]) break; heap[i] = heap[c]; i = c; } heap[i] = x; }
            return top;
        };
        seeds.forEach((v, i) => { const d = start ? start[i] : 0; if (d < D[v]) { D[v] = d; push(d, v); } });
        while (heap.length) {
            const [d, v] = pop();
            if (d > D[v]) continue;
            for (let e = at[v]; e < at[v + 1]; e++) { const u = to[e], q = d + len[e]; if (q < D[u] && q <= reach) { D[u] = q; push(q, u); } }
        }
        return D;
    }

    rim() {
        const Q = this.H.block('head_quads'), seen = new Map();
        for (let q = 0; q < Q.length; q += 4) for (let k = 0; k < 4; k++) { const a = Q[q + k], b = Q[q + (k + 1) % 4], key = a < b ? a * 65536 + b : b * 65536 + a; seen.set(key, (seen.get(key) || 0) + 1); }
        const out = new Set();
        for (const [k, c] of seen) if (c === 1) { out.add(Math.floor(k / 65536)); out.add(k % 65536); }
        return [...out];
    }

    curve(ids) {
        const m = ids.length, P = this.P, N = this.N, pts = [];
        const c = (i) => ids[Math.max(0, Math.min(m - 1, i))];
        for (let i = -1; i < m; i++) for (let k = 0; k < 14; k++) {
            const t = k / 14, w = [(1 - t) ** 3 / 6, (3 * t ** 3 - 6 * t * t + 4) / 6, (-3 * t ** 3 + 3 * t * t + 3 * t + 1) / 6, t ** 3 / 6];
            const p = [0, 0, 0], q = [0, 0, 0];
            for (let j = 0; j < 4; j++) { const v = 3 * c(i - 1 + j); for (let a = 0; a < 3; a++) { p[a] += w[j] * P[v + a]; q[a] += w[j] * N[v + a]; } }
            const u = i + t;
            if (u < 0 && k % 7) continue;
            pts.push({ p, n: q, u: Math.max(0, u) });
        }
        const e = 3 * ids[m - 1]; pts.push({ p: [P[e], P[e + 1], P[e + 2]], n: [N[e], N[e + 1], N[e + 2]], u: m - 1 });
        const out = [];
        let run = 0;
        for (const q of pts) { const l = out[out.length - 1], step = l ? Math.hypot(q.p[0] - l.p[0], q.p[1] - l.p[1], q.p[2] - l.p[2]) : 1; if (step > 1e-3) { if (l) run += step; q.at = run; out.push(q); } }
        for (const q of out) q.at /= run;
        out.forEach((q, i) => {
            const a = out[Math.max(0, i - 1)].p, b = out[Math.min(out.length - 1, i + 1)].p, t = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...t);
            q.t = t.map((x) => x / l);
            let k = q.n[0] * q.t[0] + q.n[1] * q.t[1] + q.n[2] * q.t[2]; q.n = q.n.map((x, a2) => x - k * q.t[a2]); k = Math.hypot(...q.n); q.n = q.n.map((x) => x / k);
            q.s = [q.n[1] * q.t[2] - q.n[2] * q.t[1], q.n[2] * q.t[0] - q.n[0] * q.t[2], q.n[0] * q.t[1] - q.n[1] * q.t[0]];
        });
        return out;
    }

    across(chain, reach, fade, f) {
        const C = this.curve(chain), P = this.P, N = this.N, seeds = [], start = [];
        for (let v = 0; v < this.nw; v++) for (const q of C) { const d = Math.hypot(P[3 * v] - q.p[0], P[3 * v + 1] - q.p[1], P[3 * v + 2] - q.p[2]); if (d < 3.0) { seeds.push(v); start.push(d); break; } }
        const G = this.along(seeds, 1.5 * reach + 4, start);
        for (let v = 0; v < this.nw; v++) {
            if (!(G[v] < Infinity) || P[3 * v] < -1e-3) continue;
            let k = 0, b = Infinity;
            for (let i = 0; i < C.length; i++) { const p = C[i].p, d = (P[3 * v] - p[0]) ** 2 + (P[3 * v + 1] - p[1]) ** 2 + (P[3 * v + 2] - p[2]) ** 2; if (d < b) { b = d; k = i; } }
            const q = C[k], e = [P[3 * v] - q.p[0], P[3 * v + 1] - q.p[1], P[3 * v + 2] - q.p[2]], dot = (a) => e[0] * a[0] + e[1] * a[1] + e[2] * a[2];
            const al = dot(q.t), side = dot(q.s), l = Math.sqrt(b), d = Math.sign(side) * Math.sqrt(Math.max(0, b - al * al));
            if (Math.abs(d) > reach) continue;
            const past = k === 0 ? Math.max(0, -al) : k === C.length - 1 ? Math.max(0, al) : 0, face = N[3 * v] * q.n[0] + N[3 * v + 1] * q.n[1] + N[3 * v + 2] * q.n[2];
            f({ v, d, u: q.u, at: q.at, end: 1 - S(0, fade, past), face: S(-0.1, 0.4, face), to: l > 1e-6 ? e.map((x) => -x / l) : [0, 0, 0] });
        }
    }

    lobe(c, dir, a, b, f) {
        const P = this.P, N = this.N, o = 3 * c, n = [N[o], N[o + 1], N[o + 2]], k = dir[0] * n[0] + dir[1] * n[1] + dir[2] * n[2];
        let e = dir.map((x, i) => x - k * n[i]); const l = Math.hypot(...e); e = e.map((x) => x / l);
        const g = [n[1] * e[2] - n[2] * e[1], n[2] * e[0] - n[0] * e[2], n[0] * e[1] - n[1] * e[0]], far = Math.max(a, b);
        const G = this.along([c], 1.7 * far);
        for (let v = 0; v < this.nw; v++) {
            if (!(G[v] < Infinity) || P[3 * v] < -1e-3) continue;
            const d = [P[3 * v] - P[o], P[3 * v + 1] - P[o + 1], P[3 * v + 2] - P[o + 2]], dot = (q) => d[0] * q[0] + d[1] * q[1] + d[2] * q[2];
            const w = bell((dot(e) / a) ** 2 + (dot(g) / b) ** 2 + (dot(n) / (1.3 * far)) ** 2) * S(-0.35, 0.25, N[3 * v] * n[0] + N[3 * v + 1] * n[1] + N[3 * v + 2] * n[2]);
            if (w > 0) f(v, w);
        }
    }
    put(name, part, v, n, x = 0, y = 0, z = 0) {
        if (this.only && !this.only.includes(name)) return;
        const F = (LATE.has(name) ? this.last : this.first).f[part];
        F.n[v] += n; F.x[v] += x; F.y[v] += y; F.z[v] += z;
    }

    slide(name, part, v, x, y, z) {
        const o = 3 * v, N = this.N, d = x * N[o] + y * N[o + 1] + z * N[o + 2];
        this.put(name, part, v, 0, x - d * N[o], y - d * N[o + 1], z - d * N[o + 2]);
    }

    author() {
        const P = this.P, X = (v) => P[3 * v], Y = (v) => P[3 * v + 1] - this.ey, Z = (v) => P[3 * v + 2];

        const hers = this.H.sex === 'F', by = (his, her) => (hers ? her : his);
        const row = (r, u) => { const i = Math.min(r.length - 2, Math.max(0, Math.floor(u))), t = Math.min(1, u - i); return r[i] + (r[i + 1] - r[i]) * t; };

        const deep = [0.15, 0.50, 0.88, 1.0, 1.0, 0.90, 0.66, 0.34, 0.06], fat = [0.30, 0.65, 0.95, 1.0, 1.0, 0.95, 0.80, 0.50, 0.15], inner = [0, 0.1, 0.7, 1, 1, 1, 1, 1, 1];
        this.across(CHAIN.fold, 32, 10, ({ v, d, u, end, face, to }) => {
            const g = row(deep, u) * end * face * (d < 0 ? row(inner, u) : 1), r = row(fat, u) * end * face;
            const groove = -1.9 * gauss(d / (d < 0 ? 4.6 : 3.6)), roll = 2.5 * S(1.0, 10.5, d) * gauss(Math.max(0, d - 10.5) / 10), pull = d > 0 ? 1.0 * S(0, 8, d) * (1 - S(10, 26, d)) : 0;
            this.put('fold', 'fold', v, g * groove + r * roll, r * pull * to[0], r * pull * to[1], r * pull * to[2]);
        });

        const cdeep = [0.10, 0.65, 1.0, 0.95, 0.60, 0.15];
        this.across(CHAIN.corner, 16, 9, ({ v, d, u, end, face, to }) => {
            const a = by(1, 0.75) * row(cdeep, u) * end * face, pull = d > 0 ? 0.7 * S(0, 4, d) * (1 - S(5, 14, d)) : 0;
            this.put('corner', 'fold', v, a * (-1.3 * gauss(d / (d < 0 ? 4.0 : 3.4)) + 0.7 * S(0.8, 7.5, d) * gauss(Math.max(0, d - 7.5) / 6.0)), a * pull * to[0], a * pull * to[1], a * pull * to[2]);
        });

        const under = new Float64Array(this.nw).fill(-99);
        this.across(CHAIN.jaw, 60, 30, ({ v, d }) => { under[v] = d; });
        const jawUp = Math.sign(under[1104]) || 1;
        this.across(CHAIN.edge, 75, 60, ({ v, d }) => {
            const low = S(-68, -94, Y(v));
            const w = S(-2 - 3 * low, 18 + 9 * low, d) * S(-20, -52, Y(v)) * S(62, 88, Z(v)) * S(-24, -3, jawUp * under[v]) * (1 - 0.72 * low);
            if (w > 0) this.put('slide', 'fold', v, 0, -1.3 * w, -4.4 * w, 0.4 * w);
        });

        this.across(CHAIN.jaw, 40, 16, ({ v, d, at, end }) => {
            const up = jawUp * d, side = S(-30, -4, up) * (1 - S(3, 36, up)) * end;
            const drop = hers ? bell(((at - 0.54) / 0.36) ** 2) : S(0.22, 0.58, at) * (1 - S(0.66, 1.0, at));
            const bag = bell(((at - by(0.55, 0.52)) / 0.26) ** 2), before = bell(((at - by(0.27, 0.25)) / by(0.16, 0.18)) ** 2);
            this.put('jowl', 'fold', v, side * (by(1.9, 1.2) * bag - by(1.7, 1.5) * before), 0, side * (by(-6.6, -3.9) * drop + by(0.6, 1.3) * before), 0);
        });
        if (hers) {

            const ring = Object.values(this.H.meta.guards.ear_rings).flat(), off = this.along(ring, 24);
            for (let v = 0; v < this.nw; v++) {
                const x = X(v), y = Y(v), z = Z(v); if (x < 1e-3 || z < 40) continue;
                const ear = S(61, 66, x) * (1 - S(80, 88, z)) * S(-84, -72, y), wide = S(24, 52, x) * S(-30, -74, y) * (1 - S(-116, -128, y)) * S(44, 66, z) * (1 - ear) * S(2, 20, off[v]);
                if (wide > 0) this.put('narrow', 'hollow', v, 0, -4.4 * wide);
                const chin = S(7, 19, x) * (1 - S(28, 42, x)) * S(-84, -98, y) * S(104, 124, z);
                if (chin > 0) this.put('chinside', 'hollow', v, 0, -2.0 * chin);
            }
        }

        this.lobe(9875, [1, 0, 0], 33, 42, (v, w) => this.put('throat', 'fold', v, 0, 0, -6.2 * w, 3.4 * w));
        this.across(CHAIN.cord, 13, 8, ({ v, d, u, end, face }) => { const a = row([0, 0.1, 0.5, 1, 1, 0.8], u) * end * face; this.put('cord', 'fold', v, a * (1.8 * gauss(d / 3.6) - 0.6 * gauss((Math.abs(d) - 8) / 3.5))); });

        this.across(CHAIN.tear, 16, 8, ({ v, d, u, end, face }) => {
            const a = end * face;
            this.put('bag', 'lids', v, a * row([0.3, 0.7, 1, 1, 1, 0.8, 0.5, 0.1], u) * 1.5 * bell(((d - 6.4) / 6.4) ** 2));
            this.put('tear', 'hollow', v, a * row([0.5, 1, 1, 0.95, 0.8, 0.55, 0.3, 0], u) * -1.4 * gauss(d / (d < 0 ? 5.5 : 3.4)));
        });
        this.lobe(980, [1, -0.25, -0.2], 27, 20, (v, w) => this.slide('brow', 'lids', v, 0.6 * w, -3.4 * w, 0));
        this.across(CHAIN.hood, 16, 6, ({ v, d, u, end, face }) => {
            const a = row([0, 0.12, 0.45, 0.85, 1, 0.92, 0.62, 0.25, 0], u) * end * face, h = S(-3.0, 2.5, d) * (1 - S(4, 15, d));
            this.put('hood', 'lids', v, a * 1.5 * gauss((d - 3.0) / 3.6), 0, -3.5 * a * h, 0.5 * a * h);
        });

        this.lobe(2948, [0, 1, 0], 32, 25, (v, w) => this.put('temple', 'hollow', v, by(-3.5, -4.0) * w));
        this.lobe(1750, [-0.35, -0.55, 0.75], 31, by(19, 23), (v, w) => this.put('buccal', 'hollow', v, by(-3.8, -2.8) * w));
        this.lobe(251, [1, -0.2, -0.4], 20, 14, (v, w) => this.put('malar', 'hollow', v, -1.7 * w));
        this.lobe(493, [1, 0.1, 0], 14, 7.5, (v, w) => this.put('socket', 'hollow', v, -1.5 * w));

        this.lip = new Uint8Array(this.nw);
        const upper = this.along([9792, 9788, 9801, 9798], 60), lower = this.along([9779, 9785, 9786, 9787], 60);
        for (let v = 0; v < this.nw; v++) {
            const g = this.fromMouth[v], x = Math.abs(X(v));
            if (!(g > 0) || g > 26 || x > 27 || Z(v) < 118) continue;
            const up = upper[v] < lower[v], side = 1 - S(12, 23, x), high = up ? this.red0[0] : this.red0[1];
            this.lip[v] = up ? 1 : 2;
            const span = Math.min(1, g / (high + 1.5)) * (1 - S(high + 2.5, high + 13, g)), red = bell(((g - 4.6) / 6.4) ** 2) * side;
            this.put('lips', 'lips', v, by(-1.25, -0.95) * red, 0, by(1, 0.74) * (up ? -4.4 : 3.8) * span * side, 0);
            if (up) this.put('lipwhite', 'lips', v, -1.3 * S(3, 9, g) * (1 - S(11, 20, g)) * (1 - S(14, 24, x)));
        }

        this.lobe(9812, [0, 1, 0], 24, 22, (v, w) => this.put('tip', 'lips', v, 0, 0, -2.2 * w, -0.4 * w));
        this.lobe(9775, [1, 0, 0], 22, 15, (v, w) => this.put('chin', 'lips', v, 0, 0, -1.6 * w, 0));

        this.lobe(3477, [1, 0, 0], 13, 13, (v, w) => this.put('turn', 'fold', v, -0.3 * w, 0, -1.1 * w * S(1.5, 7.0, this.fromMouth[v]), 0));
    }
}
