import { due, through as atOnce } from './human_slices.js';
import { mixOf, other } from './human_mix.js';
export const AGE_SHAPE = {
    FROM: 40,

    KNOTS: [40, 45, 60, 75, 90, 105],
    CURVE: {

        fold: [0, 0.17, 0.62, 0.92, 1.26, 1.38],
        hollow: [0, 0.09, 0.46, 0.87, 1.24, 1.34],
        lids: [0, 0.17, 0.66, 0.93, 1.18, 1.26],
        lips: [0, 0.14, 0.56, 0.90, 1.14, 1.20],
    },

    SPREAD: { strength: 0.10, fold: 0.20, hollow: 0.28, lids: 0.24, side: 0.07, CLIP: 1.5 },
    MOST: [1.20, 1.60],

    FULL: { F: [[18, 1.1], [30, 1.0], [40, 0.76], [50, 0.42], [60, 0.14], [70, 0]], M: [[18, 0.85], [30, 0.70], [40, 0.46], [50, 0.20], [60, 0]], SOCKET: 0.25 },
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

function fullnessOf(face, age, sex) {
    const F = AGE_SHAPE.FULL, own = face?.sockets;
    if (own != null && Number.isFinite(+own)) return Math.max(-1, Math.min(1.5, +own));
    if (face?.seed == null || !Number.isFinite(age) || !F[sex]) return 0;
    const at = (x) => through(F[x].map((p) => p[0]), F[x].map((p) => p[1]), age), eyes = mixOf(face.mix)?.eyes, k = eyes ? at(sex) + eyes * (at(other(sex)) - at(sex)) : at(sex);
    return k > 0 ? Math.max(0, k * (1 + F.SOCKET * draws(face.seed ^ 0x2545F491, 1, 1.6)[0])) : 0;
}

function lidOf(face) {
    const o = face?.lid, num = (x) => (x != null && Number.isFinite(+x) ? Math.max(0, Math.min(1, +x)) : null), a = face?.ancestry;
    if (o && typeof o === 'object') return [num(o.single) ?? 0, num(o.corner) ?? 0];
    if (face?.seed == null && !(a && a.east_asian > 0)) return [0, 0];
    const sum = a ? Math.max(1e-6, (+a.white || 0) + (+a.black || 0) + (+a.east_asian || 0)) : 1, share = S(0.25, 0.8, a ? (+a.east_asian || 0) / sum : 0);
    if (!(share > 0)) return [0, 0];
    const [x, y] = draws((face.seed ?? 5) ^ 0x3C6EF35F, 2, 2.5), u = (g) => 0.5 + 0.5 * Math.tanh(1.1 * g);
    const s = u(x), c = u(y);
    return [share * (s > 0.5 ? 0.7 + 0.6 * (s - 0.5) : 0.7 * s), share * (0.35 + 0.65 * c)];
}

export function ageingOf(face, body, info = null, sex = null) {
    const T = AGE_SHAPE, age = Number(face?.age ?? body?.age ?? NaN), o = face?.ageing;
    const full = fullnessOf(face, age, info?.sex ?? sex), [single, corner] = lidOf(face), young = `${full.toFixed(5)},${single.toFixed(4)},${corner.toFixed(4)}`;
    if (!Number.isFinite(age) || !(age > T.FROM) || o === false) return full || single || corner ? { age, fold: 0, hollow: 0, lids: 0, lips: 0, full, single, corner, left: 1, right: 1, key: `0,0,0,0,1,${young}` } : null;
    const P = T.SPREAD, g = face?.seed != null ? draws(face.seed, 5, P.CLIP) : [0, 0, 0, 0, 0], own = o && typeof o === 'object' ? o : {};
    const num = (k, d) => (Number.isFinite(+own[k]) && own[k] != null ? Math.max(0, Math.min(2, +own[k])) : d);
    const all = num('strength', Math.exp(P.strength * g[0])), side = P.side * g[4];

    const lean = Number.isFinite(info?.bmi) && (body?.weight_kg != null || body?.bmi != null) ? Math.max(-1, Math.min(0.8, (24 - info.bmi) / 8)) : 0;

    const top = (x) => (x <= T.MOST[0] ? x : T.MOST[0] + (T.MOST[1] - T.MOST[0]) * Math.tanh((x - T.MOST[0]) / (T.MOST[1] - T.MOST[0])));
    const part = (curve, k) => top(through(T.KNOTS, T.CURVE[curve], age) * all * k);
    const A = { age, fold: part('fold', num('fold', Math.exp(P.fold * g[1])) * (1 - 0.18 * lean)), hollow: part('hollow', num('hollow', Math.exp(P.hollow * g[2])) * (1 + 0.45 * lean)),
        lids: part('lids', num('lids', Math.exp(P.lids * g[3]))) * (1 - 0.7 * single), lips: part('lips', 1), full,
        single, corner, left: 1 + side, right: 1 - side };
    A.key = ['fold', 'hollow', 'lids', 'lips', 'left', 'full', 'single', 'corner'].map((k) => A[k].toFixed(5)).join(',');
    return A;
}

export const FOREHEAD = { MM: 0.80, WIDE_MM: 1.15, BANK: 0.24, REACH_MM: [26, 50], MAP: 0.30 };

export const CREASE = {
    MAP: [0.30, 0.25, 0.30, 0.45, 0.25],
    crow: { MM: 0.18, LOWER: 0.45, WIDE_MM: 0.30, WIDER: 0.011, SMILE: 0.8, STEP: 0.19, FROM: -1.35, TO: 0.48, AT: [8.0, -2.4, 5.6], OUT: [0.62, -0.785] },
    bag: { MM: 0.14, AX: 22.5, AY: 17.0, RINGS: [0.84, 0.98, 1.12], WIDE_MM: 0.65 },
    frown: { MM: 0.28, WIDE_MM: 1.20 },
    lip: { MM: 0.10, STEP: 3.0, WIDE_MM: 0.42 },
    skin: { cheek: [1.05, 0.80], bag: [1.2, 0.55], forehead: [0.95, 0.85], chin: [1.15, 0.75], HER: 0.85 },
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

    const neck = { p: [6.2832 * u(), 6.2832 * u(), u()], k: 0.5 + 0.6 * Math.sqrt(u()), cords: 0.2 + 0.9 * u(), rings: [[7, 0.75], [-14, 1.0], [-36, 0.8]].map(([d, s]) => [d + 9 * (u() - 0.5), s * (0.45 + 0.6 * u()), 6.2832 * u(), 58 + 36 * u(), 58 + 36 * u()]) };
    if (!seeded) { neck.k = 0.85; neck.cords = 0.55; }
    const ease = (x) => 1 + (x - 1) * into, M = CREASE.MAP;
    return { neck, neckMap: ease(NECK.MAP), neckKey: [...neck.p, neck.k, neck.cords, ...neck.rings.flat()].map((x) => x.toFixed(4)).join(','), region: [FOREHEAD.MAP * k[0], M[0] * k[1], M[1] * k[2], M[2] * k[3], M[4] * k[4], M[3] * k[5]].map(ease), crowAll: ease(k[2]), gain: into, lines, wave, crow, bag, frown, cheek,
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

let PATCH = null, HAND = null;
const AT = new Float64Array(2);
export function setOldSkin(bytes) {
    const a = new Int8Array(bytes.buffer, bytes.byteOffset, bytes.byteLength), W = 1024, H = 512, w = W / 2, h = H / 2, o = new Float32Array(2 * w * h), f = 1.2 / 127 / 4;
    const all = 2 * W * H + 4 * OLD_HAND.W * OLD_HAND.H;
    if (a.length !== 2 * W * H && a.length !== all) throw new Error(`[human_age] the patch of old skin: ${a.length} numbers, expected ${2 * W * H} or, with the hand, ${all}`);
    HAND = a.length === all ? bytes.slice(2 * W * H) : null;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) for (let k = 0; k < 2; k++) {
        const i = 2 * (2 * y * W + 2 * x) + k; o[2 * (y * w + x) + k] = (a[i] + a[i + 2] + a[i + 2 * W] + a[i + 2 * W + 2]) * f;
    }
    PATCH = { w, h, o };
}
export const hasOldSkin = () => PATCH !== null;

export const OLD_HAND = { W: 768, H: 512, WIN: [-36, 179.04, -64, 79.36], SLOPE: 1.2, AT: { F: [670.9, 1274.9, 24.4], M: [749.1, 1391.7, 21.0] }, SCALE: { F: [1, 1], M: [1.077, 1.135] }, FROM: [-34, -14], MUCH: 1.0 };
export const oldHandBytes = () => HAND;

export const OLD_SKIN = { MM: [102.4, 51.2], SLOPE: 1.2, W: 512, H: 256,

    BODY: { fore: 0.95, upper: 0.65, chest: 0.80, rest: 0.42, HER: 0.85 }, ARM: { F: [1270, 22], M: [1388, 24] }, LEG: [92, 0] };
export const oldSkinBytes = () => Uint8Array.from(PATCH.o, (x) => 128 + Math.max(-127, Math.min(127, Math.round(x * 127 / OLD_SKIN.SLOPE))));
function patch(u, v) {
    const { w, h, o } = PATCH, x = u * 5, y = v * 5, x0 = Math.floor(x), y0 = Math.floor(y), fx = x - x0, fy = y - y0, a = x0 & (w - 1), b = (x0 + 1) & (w - 1), c = (y0 & (h - 1)) * w, d = ((y0 + 1) & (h - 1)) * w;
    for (let k = 0; k < 2; k++) AT[k] = (o[2 * (c + a) + k] * (1 - fx) + o[2 * (c + b) + k] * fx) * (1 - fy) + (o[2 * (d + a) + k] * (1 - fx) + o[2 * (d + b) + k] * fx) * fy;
}
function cheek(her, O, L, x, y, z, G) {
    if (!PATCH) return;
    const k = CREASE.crow, side = x < 0 ? -1 : 1, sd = x < 0 ? 2.7 : 0, ax = side * x, e = y - L.ey, [much, size] = CREASE.skin.cheek;

    const fold = 20 + 0.40 * Math.max(0, Math.min(23, -38 - e)); if (ax < fold + 2 || e <= -102 || ax >= 79 || z <= L.ez - 95) return;
    const u = (ax - (L.ex + k.AT[0])) * k.OUT[0] + (z - (L.ez + k.AT[2])) * k.OUT[1], v = y - (L.ey + k.AT[1]), r = Math.hypot(u, v);
    if (r < 13 || r > 116) return;
    const a = Math.atan2(v, u); if (a < -2.35 || a > 0.10) return;

    const some = 0.70 + 0.30 * Math.sin(r / 8.5 + 3 * O.cheek[1]) * Math.sin(5.2 * a + 2 * O.cheek[2] + sd);
    const all = much * her * O.cheek[3] * some * S(13, 30, r) * S(-2.35, -1.9, a) * (1 - S(-0.70, 0.10, a)) * S(fold + 2, fold + 18, ax) * (1 - S(56, 102, -e)) * (1 - S(52, 79, ax)) * S(L.ez - 95, L.ez - 66, z);
    if (!(all > 0)) return;

    const low = S(40, 66, r), hi = all * (1 - low) / r;
    if (hi > 0) {
        const w = a + 0.0042 * (r - 40) + 0.05 * Math.sin(r / 13 + O.cheek[0] + sd);
        patch(r / size + 16.3 * O.cheek[0] + 31 * sd, 40 * w / size + 51.2 * O.cheek[2] + 17 * sd);
        const n = AT[1] * 40 / r, du = AT[0] * u - n * v; G[0] += hi * du * k.OUT[0] * side; G[1] += hi * (AT[0] * v + n * u); G[2] += hi * du * k.OUT[1];
    }

    if (low > 0) {
        const f = (ax - 25) * 0.80 - (z - (L.ez - 6)) * 0.60, g = y - (L.lly + 2), q = Math.hypot(f, g) || 1, b = Math.atan2(g, f), m = all * low * S(12, 27, q) / q;
        patch(36 * b / size + 16.3 * O.cheek[1] + 23 * sd, (q + 1.6 * Math.sin(3.1 * b + O.cheek[0] + sd)) / size + 51.2 * O.cheek[2] + 29 * sd);
        const n = AT[0] * 36 / q, df = AT[1] * f - n * g; G[0] += m * df * 0.80 * side; G[1] += m * (AT[1] * g + n * f); G[2] -= m * df * 0.60;
    }
}

function crepe(her, O, L, x, y, z, fore, G) {
    if (!PATCH) return;
    const side = x < 0 ? -1 : 1, sd = x < 0 ? 1.9 : 0, K = CREASE.skin, q = side * x - (L.ex + 1), v = y - (L.ey - 1.5), b = CREASE.bag, e = Math.hypot(q / b.AX, v / b.AY);
    if (v < -5 && e > 0.70 && e < 1.75) {
        const m = K.bag[0] * her * O.bag[1] * S(5, 9, -v) * S(0.70, 0.86, e) * (1 - S(1.25, 1.75, e)) * S(L.ez - 24, L.ez - 12, z), f = Math.atan2(v / b.AY, q / b.AX);
        if (m > 0) {
            patch(20 * f / K.bag[1] + 16.3 * O.bag[0] + 23 * sd, 19 * e / K.bag[1] + 8 * O.bag[2]);
            const er = AT[1] * m, ea = AT[0] * m, gx = q / (b.AX * b.AX * e), gy = v / (b.AY * b.AY * e), c = q / b.AX / e, s = v / b.AY / e;
            G[0] += side * (er * 19 * gx - ea * 20 * s / (b.AX * e)); G[1] += er * 19 * gy + ea * 20 * c / (b.AY * e);
        }
    }
    if (fore > 0) { patch(x / K.forehead[1] + 11 * O.wave[1], (y - L.yb) / K.forehead[1] + 9 * O.wave[2]); const m = K.forehead[0] * her * fore * (0.4 + 0.6 * O.lines[2][1]); G[0] += m * AT[0]; G[1] += m * AT[1]; }
    const c = y - L.lly;
    if (c < -9 && c > -44 && x < 27 && x > -27) {
        const m = K.chin[0] * her * O.bag[3] * S(9, 16, -c) * (1 - S(34, 44, -c)) * (1 - S(15, 27, Math.abs(x)));
        if (m > 0) { patch(x / K.chin[1] + 7 * O.bag[2], c / K.chin[1] + 13 * O.bag[0]); G[0] += m * AT[0]; G[1] += m * AT[1]; }
    }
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
const FORE = 1, FAN = 2, BAG = 4, FROWN = 8, LIP = 16, CHEEK = 32, CREPE = 64, TABLES = new Map();

export const reliefTable = (sex, geo, L) => TABLES.get(sex) || atOnce(reliefSteps(sex, geo, L));

export function* reliefSteps(sex, geo, L) {
    if (TABLES.has(sex)) return TABLES.get(sex);
    const [W, H] = RELIEF.SIZE, [u0, v0, u1, v1] = RELIEF.WINDOW[sex], n = geo.position.count, F = geo.index.array;
    const P = new Float32Array(3 * n), U = new Float32Array(2 * n), B = new Uint8Array(n);
    for (let i = 0; i < n; i++) {
        const x = P[3 * i] = geo.position.getX(i) * 1e3, y = P[3 * i + 1] = geo.position.getY(i) * 1e3, z = P[3 * i + 2] = geo.position.getZ(i) * 1e3, ax = Math.abs(x), h = y - L.yb, e = y - L.ey;
        U[2 * i] = (geo.uv.getX(i) - u0) / (u1 - u0) * W - 0.5; U[2 * i + 1] = (geo.uv.getY(i) - v0) / (v1 - v0) * H - 0.5;

        B[i] = (h > 1 && h < 63 && ax < 69 && z > L.ez - 63 ? FORE : 0) | (ax > L.ex + 5 && Math.abs(e) < 38 && z > L.ez - 48 && z < L.ez + 16 ? FAN : 0)
            | (e < -2 && e > -29 && Math.abs(ax - L.ex) < 29 && z > L.ez - 25 ? BAG : 0) | (ax < 18 && h > -16 && h < 20 && z > L.ez - 9 ? FROWN : 0)
            | (ax < 22 && y > L.luy - 5 && y < L.luy + 16 && z > L.ez - 5 ? LIP : 0) | (ax > 17 && e < 12 && e > -126 && z > L.ez - 95 ? CHEEK : 0)
            | (e < -3 && e > -36 && Math.abs(ax - L.ex) < 43 && z > L.ez - 27 || ax < 30 && y < L.lly - 6 && y > L.lly - 47 && z > L.ez - 30 ? CREPE : 0);
    }
    const best = new Float32Array(W * H).fill(-0.35), tri = new Int32Array(W * H).fill(-1);
    if (due(1)) yield;
    for (let t = 0; t < F.length; t += 3) {
        const a = F[t], b = F[t + 1], c = F[t + 2];
        if (!(B[a] | B[b] | B[c])) continue;
        if (due()) yield;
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
        if (!(i & 1023) && due()) yield;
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

export const bakeRelief = (T, O, out) => atOnce(relieveSteps(T, O, out));

export function* relieveSteps(T, O, out = new Uint8Array(2 * T.W * T.H)) {
    out.fill(128);
    const k = 127 / RELIEF.SLOPE, G = new Float64Array(3), W = waveOf(O), L = T.L, A = T.axes, n = T.at.length, her = T.sex === 'F' ? CREASE.skin.HER : 1;
    for (let j = 0; j < n; j++) {
        if (!(j & 255) && due()) yield;
        const x = T.p[3 * j], y = T.p[3 * j + 1], z = T.p[3 * j + 2], b = T.bits[j];
        G[0] = G[1] = G[2] = 0;
        if (b & FORE) grooves(O, W, x, y - L.yb, T.fore[j], G);
        if (b & FAN) fan(O, L, x, y, z, G);
        if (b & BAG) bag(O, L, x, y, z, G);
        if (b & FROWN) frown(O, L, x, y, z, G);
        if (b & LIP) lip(O, L, x, y, z, G);
        if (b & CHEEK) cheek(her, O, L, x, y, z, G);
        if (b & (CREPE | FORE)) crepe(her, O, L, x, y, z, b & FORE ? T.fore[j] : 0, G);
        if (!G[0] && !G[1] && !G[2]) continue;
        const q = 6 * T.ax[j], i = 2 * T.at[j], s = (G[0] * A[q] + G[1] * A[q + 1] + G[2] * A[q + 2]) * k, t = (G[0] * A[q + 3] + G[1] * A[q + 4] + G[2] * A[q + 5]) * k;
        out[i] = 128 + Math.max(-127, Math.min(127, Math.round(s))); out[i + 1] = 128 + Math.max(-127, Math.min(127, Math.round(t)));
    }
    return out;
}

export const STANCE = { AGE: { F: [[50, 0], [65, 0.25], [80, 0.55], [95, 0.80]], M: [[55, 0], [65, 0.18], [80, 0.45], [95, 0.70]] }, BACK: { spine_03: 5, spine_04: 8, spine_05: 10 }, NECK: 9, SHOULDER: 7 };
export function stanceAt(age, sex = 'F', seed = null) {
    const T = STANCE.AGE[sex] || STANCE.AGE.F, a = Number(age);
    if (!(a > T[0][0])) return 0;
    let h = Math.imul(((seed ?? 90210) | 0) + 41, 0x9E3779B1) >>> 0; h = Math.imul(h ^ (h >>> 15), 0x85EBCA6B) >>> 0;
    return Math.min(1, through(T.map((x) => x[0]), T.map((x) => x[1]), a) * (seed == null ? 0.85 : 0.3 + 1.1 * ((h ^ (h >>> 13)) >>> 0) / 4294967296));
}

export const GAIT = { CLIP: 1.5, SPEED: { M: [[55, 1.43], [65, 1.34], [75, 1.26], [87, 0.97]], F: [[55, 1.31], [65, 1.24], [75, 1.13], [87, 0.94]] }, FROM: [48, 62], BEAT: [[50, 1], [70, 0.96], [90, 0.90]],
    KNEE: 0.55, FOOT: 0.7, ARM: 1.3, TRUNK: 1.0,

    FINGERS: { Proximal: [24, 28, 32, 36], Intermediate: [30, 34, 36, 38], Distal: [12, 14, 15, 16] }, HAND: 0.3, OLD: 6,

    STILL: 0.85,

    BREATH: { RATE: 14, IN: 0.4, Shoulder: 1.3, upperChest: -0.8, neck: 0.55 },

    HANG: 6 };
const HAND_BONES = ['Index', 'Middle', 'Ring', 'Little'].flatMap((f) => ['Proximal', 'Intermediate', 'Distal'].map((j) => f + j));
const YOUNG = new WeakMap();

export function walkSpeedAt(age, sex = 'F') {
    const pts = GAIT.SPEED[sex] || GAIT.SPEED.F, k = S(GAIT.FROM[0], GAIT.FROM[1], age);
    return GAIT.CLIP + (Math.min(GAIT.CLIP, through(pts.map((p) => p[0]), pts.map((p) => p[1]), Math.min(age, 92))) - GAIT.CLIP) * k;
}

function shaper(clip, vrm, age) {
    let was = YOUNG.get(clip);
    if (!was) YOUNG.set(clip, was = new Map(clip.tracks.map((t) => [t, t.values.slice()])));
    const node = (n) => vrm.humanoid?.getNormalizedBoneNode?.(n), track = (n) => { const o = node(n); return o ? clip.tracks.find((t) => t.name === `${o.name}.quaternion`) : null; };
    const name = {}; for (const n of ['hips', 'spine', 'chest', 'upperChest', ...['left', 'right'].flatMap((s) => ['Shoulder', 'UpperArm', 'LowerArm', 'UpperLeg', 'LowerLeg', 'Foot', 'Toes', ...HAND_BONES].map((b) => s + b))]) name[n] = track(n);

    const swing = (n, k, to = null) => {
        const t = name[n]; if (!t) return;
        const a = was.get(t), o = t.values, m = [0, 0, 0, 0], N = a.length / 4;
        for (let i = 0; i < N; i++) { const f = a[4 * i] * a[0] + a[4 * i + 1] * a[1] + a[4 * i + 2] * a[2] + a[4 * i + 3] * a[3] < 0 ? -1 : 1; for (let c = 0; c < 4; c++) m[c] += f * a[4 * i + c]; }
        const l = Math.hypot(...m) || 1, [x, y, z, w] = m.map((q) => q / l);
        for (let i = 0; i < N; i++) {
            const [X, Y, Z, W] = [a[4 * i], a[4 * i + 1], a[4 * i + 2], a[4 * i + 3]];
            let dx = w * X - x * W - y * Z + z * Y, dy = w * Y - y * W - z * X + x * Z, dz = w * Z - z * W - x * Y + y * X, dw = w * W + x * X + y * Y + z * Z;
            if (dw < 0) { dx = -dx; dy = -dy; dz = -dz; dw = -dw; }
            const s = Math.hypot(dx, dy, dz), h = Math.atan2(s, dw) * k, g = s > 1e-9 ? Math.sin(h) / s : 0; dx *= g; dy *= g; dz *= g; dw = Math.cos(h);
            const [p, q, r, u] = to || [x, y, z, w];
            o[4 * i] = u * dx + p * dw + q * dz - r * dy; o[4 * i + 1] = u * dy + q * dw + r * dx - p * dz; o[4 * i + 2] = u * dz + r * dw + p * dy - q * dx; o[4 * i + 3] = u * dw - p * dx - q * dy - r * dz;
        }
    };

    const hands = (share = 1, own = GAIT.HAND) => { for (const s of ['left', 'right']) for (const [j, D] of Object.entries(GAIT.FINGERS)) ['Index', 'Middle', 'Ring', 'Little'].forEach((f, i) => {
        const h = 0.5 * share * (D[i] + GAIT.OLD * S(60, 85, age)) * Math.PI / 180 * (s === 'left' ? -1 : 1); swing(s + f + j, own, [0, 0, Math.sin(h), Math.cos(h)]); }); };
    return { was, node, name, swing, hands };
}

const after = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
const turned = (q, p) => { const x = 2 * (q[1] * p[2] - q[2] * p[1]), y = 2 * (q[2] * p[0] - q[0] * p[2]), z = 2 * (q[0] * p[1] - q[1] * p[0]); return [p[0] + q[3] * x + q[1] * z - q[2] * y, p[1] + q[3] * y + q[2] * x - q[0] * z, p[2] + q[3] * z + q[0] * y - q[1] * x]; };

export function restAtAge(clip, vrm, age) {
    const { was, node, name, hands } = shaper(clip, vrm, age), G = GAIT.BREATH, n = Math.max(1, Math.round(clip.duration * G.RATE / 60)); hands(GAIT.STILL, 1);

    const key = (joint, i, time) => { const t = name[joint]; if (!t) return [0, 0, 0, 1]; const T = t.times; if (T[i] !== time) { i = 0; while (i < T.length - 1 && T[i + 1] <= time + 1e-6) i++; } return was.get(t).slice(4 * i, 4 * i + 4); };
    for (const s of ['left', 'right']) {
        const arm = name[`${s}UpperArm`], lower = node(`${s}LowerArm`)?.position.toArray(), hand = node(`${s}Hand`)?.position.toArray(); if (!arm || !lower || !hand) continue;
        const a = was.get(arm), N = arm.times.length, side = Math.sign(lower[0]) || 1, above = []; let sum = 0;
        for (let i = 0; i < N; i++) {
            const time = arm.times[i], R = ['hips', 'spine', 'chest', 'upperChest', `${s}Shoulder`].reduce((q, joint) => after(q, key(joint, i, time)), [0, 0, 0, 1]), U = after(R, a.slice(4 * i, 4 * i + 4)); above.push(R);
            const e = turned(U, lower), w = turned(after(U, key(`${s}LowerArm`, i, time)), hand); sum += Math.atan2((e[0] + w[0]) * side, -(e[1] + w[1]));
        }
        const h = -0.5 * side * Math.max(0, sum / N - GAIT.HANG * Math.PI / 180), k = Math.sin(h);
        for (let i = 0; i < N; i++) { const [x, y, z, w] = above[i], u = turned([-x, -y, -z, w], [0, 0, 1]); arm.values.set(after([u[0] * k, u[1] * k, u[2] * k, Math.cos(h)], a.slice(4 * i, 4 * i + 4)), 4 * i); }
    }

    const breath = (time) => { const p = (time / clip.duration * n) % 1; return p < G.IN ? S(0, G.IN, p) : 1 - S(G.IN, 1, p); };
    for (const [bone, x, z] of [['leftShoulder', 0, G.Shoulder], ['rightShoulder', 0, -G.Shoulder], ['upperChest', G.upperChest, 0], ['neck', G.neck, 0]]) {
        const o = node(bone), t = o ? clip.tracks.find((q) => q.name === `${o.name}.quaternion`) : null; if (!t) continue; const a = was.get(t), b = t.values;
        for (let i = 0; i < t.times.length; i++) { const h = 0.5 * breath(t.times[i]) * Math.PI / 180, X = Math.sin(h * x), Z = Math.sin(h * z), W = Math.sqrt(Math.max(0, 1 - X * X - Z * Z)), [p, q, r, w] = [a[4 * i], a[4 * i + 1], a[4 * i + 2], a[4 * i + 3]];
            b[4 * i] = w * X + p * W + q * Z; b[4 * i + 1] = q * W - p * Z + r * X; b[4 * i + 2] = w * Z + r * W - q * X; b[4 * i + 3] = w * W - p * X - r * Z; }
    }
}

export function walkAtAge(clip, vrm, age, sex = 'F', speed = null) {
    const own = walkSpeedAt(age, sex), v = speed ?? own, beat0 = through(GAIT.BEAT.map((p) => p[0]), GAIT.BEAT.map((p) => p[1]), Math.min(90, Math.max(50, age)));
    const slow = Math.sqrt(Math.min(1, Math.max(0.12, v / own))), step = own / (GAIT.CLIP * beat0) * slow;
    const { was, node, name, swing, hands } = shaper(clip, vrm, age);
    const turn = (q, i, p) => { const x = q[4 * i], y = q[4 * i + 1], z = q[4 * i + 2], w = q[4 * i + 3], tx = 2 * (y * p[2] - z * p[1]), ty = 2 * (z * p[0] - x * p[2]), tz = 2 * (x * p[1] - y * p[0]);
        return [p[0] + w * tx + y * tz - z * ty, p[1] + w * ty + z * tx - x * tz, p[2] + w * tz + x * ty - y * tx]; };

    const travel = (vals) => { let sum = 0; for (const s of ['left', 'right']) {
        const [ul, ll, hp] = [name[`${s}UpperLeg`], name[`${s}LowerLeg`], name.hips]; if (!ul || !ll) return 0;
        const [a, b, c] = ['UpperLeg', 'LowerLeg', 'Foot'].map((n) => node(s + n).position.toArray()); let lo = 1e9, hi = -1e9;
        for (let i = 0; i < ul.values.length / 4; i++) { const f = turn(vals(ll), i, c), k = turn(vals(ul), i, [f[0] + b[0], f[1] + b[1], f[2] + b[2]]), q = [k[0] + a[0], k[1] + a[1], k[2] + a[2]], z = hp ? turn(vals(hp), i, q)[2] : q[2]; lo = Math.min(lo, z); hi = Math.max(hi, z); }
        sum += hi - lo; } return sum; };
    if (step > 0.995) { for (const [t, a] of was) t.values.set(a); hands(); return { speed: v, native: GAIT.CLIP, step: 1 }; }
    for (const s of ['left', 'right']) { swing(`${s}LowerLeg`, 1 - GAIT.KNEE * (1 - step)); for (const n of ['Foot', 'Toes']) swing(s + n, 1 - GAIT.FOOT * (1 - step)); for (const n of ['Shoulder', 'UpperArm', 'LowerArm']) swing(s + n, step ** GAIT.ARM); }
    for (const n of ['hips', 'spine', 'chest', 'upperChest']) swing(n, step ** GAIT.TRUNK);

    const whole = travel((t) => was.get(t)); let lo = 0.05, hi = 1.1, k = step;
    for (let i = 0; i < 14; i++) { k = 0.5 * (lo + hi); swing('leftUpperLeg', k); swing('rightUpperLeg', k); if (travel((t) => t.values) < step * whole) lo = k; else hi = k; }
    hands();
    return { speed: v, native: GAIT.CLIP * step, step, hip: k };
}

export function gaitOf(ctrl, vrm, sex, age, asked = null, legs = null, plain = false) {
    const cc = ctrl?.charCtrl, clip = cc?._actions?.walk?.getClip?.(), set = ctrl?.setWalkSpeed?.bind(ctrl);
    if (!clip || !set) return null;
    let want = asked, at = null, key = '', stood = null, native = null;
    ctrl.setWalkSpeed = (v) => { want = v; set(v); };

    let run = null; const setRun = ctrl.setRunSpeed?.bind(ctrl); if (setRun) ctrl.setRunSpeed = (v) => { run = v; setRun(v); };
    return { get speed() { return want ?? ctrl.walkSpeed; }, step(dt) {
        if (run != null && Math.abs(ctrl.runSpeed - run) > 1e-3) setRun(run);
        if (plain) { if (want != null && Math.abs(ctrl.walkSpeed - want) > 1e-3) set(want); return; }
        const a = Number(age()) || 30, own = walkSpeedAt(a, sex), to = want ?? own;
        if (a !== stood) { stood = a; const idle = cc._actions?.idle?.getClip?.(); if (idle && idle !== clip) restAtAge(idle, vrm, a); }
        if (Math.abs(ctrl.walkSpeed - to) > 1e-3) set(to);
        at = at == null ? to : at + Math.max(-1.2 * dt, Math.min(1.2 * dt, to - at));
        const v = Math.round(at * 50) / 50, k = `${a}|${v}`;

        if (k !== key) { key = k; native = walkAtAge(clip, vrm, a, sex, Math.abs(at - own) < 0.011 ? null : v).native; }
        const r = legs?.() ?? 1, n = Math.abs(r - 1) < 0.003 ? native : native * r; if (cc._nativeWalkSpeed !== n) cc._nativeWalkSpeed = n;
    } };
}

export const NECK = {
    SIZE: [1024, 512], SLOPE: 0.9, LO: -84, HI: 68, R0: 60, LEAN: 0.313, MAP: 0.25, AT: { F: { z: 28.9, c: 45.56, ny: 1358.7716, zf: 0.071 }, M: { z: 34.4, c: 49.97, ny: 1485.9156, zf: -17.0566 } },
    ring: { MM: 0.62, WIDE_MM: 1.35, BANK: 0.26 }, front: [0.95, 1.0], side: [1.35, 1.15, 0.62], nape: { F: [0.55, 1.5], M: [1.35, 2.3] }, cord: { MM: { F: 1.6, M: 2.2 }, WIDE_MM: 4.6, HOLLOW: 0.5, END: { F: [-62, -14], M: [-78, -28] } }, CORDS_AGE: [55, 84], WIDE: [74, 104],

    shape: { LOOSE: { F: 4.6, M: 6.2 }, SAG: 0.40, CORD: { F: 0.9, M: 1.4 }, HOLLOW: 2.2 },
};

export function neckMove(sex, face, body, info = null) {
    const A = ageingOf(face, body, info), O = A && linesOf(face, body);
    if (!O) return null;
    const N = NECK, P = N.AT[sex], Q = N.shape, C = N.cord, loose = Q.LOOSE[sex] * A.fold, cord = Q.CORD[sex] * O.neck.cords * S(N.CORDS_AGE[0], N.CORDS_AGE[1], A.age), hollow = Q.HOLLOW * A.hollow;
    return (x, y, z, out) => {
        out[0] = out[1] = out[2] = 0;
        const q = z - P.z, d = y - P.ny + N.LEAN * (z - P.zf) - P.c; if (d < -82 || d > 58) return false;
        const r = Math.hypot(x, q), a = Math.abs(Math.atan2(x, q)) * N.R0; if (a > 78 || r < 10) return false;
        const l = loose * Math.exp(-((a / 15) ** 2)) * S(-50, -4, d) * (1 - S(14, 56, d));
        const c = cord * Math.exp(-(((a - 17 - 0.11 * d) / 9.5) ** 2)) * S(C.END[sex][0], C.END[sex][1], d) * (1 - S(4, 38, d)), h = hollow * Math.exp(-(((a - 37) / 10) ** 2)) * S(-70, -42, d) * (1 - S(-14, 10, d));
        const m = (l + c - h) / r;
        out[0] = x * m; out[1] = -Q.SAG * l; out[2] = q * m;
        return true;
    };
}

export const HAND_SHAPE = {
    FINGERS: [[[83.4, 24.6, -4.5], [108.1, 31.4, -5.1], [130.2, 37.5, -5.6]], [[81.9, 0, 0], [115.5, -2.5, 1.4], [142.8, -4.5, 2.5]], [[76.2, -18, 0.2], [105.8, -19.3, 2.3], [130.2, -20.3, 4.1]], [[67.2, -35.9, -4.5], [86.7, -43.9, -4.7], [101.1, -49.7, -4.8]]],
    WRIST: [6, 1.5, -3, -7.5], CORE: 5.5, HOLLOW: 1.5, WEB: 2.2, KNUCKLE: 0.9, THIN: 0.075, JOINT: 0.05,
};
export function handMove(sex, face, body, info = null) {
    const A = ageingOf(face, body, info), O = A && linesOf(face, body);
    if (!O) return null;
    const H = HAND_SHAPE, [wx, wy, wz] = OLD_HAND.AT[sex], [sx, sz] = OLD_HAND.SCALE[sex], sy = Math.sqrt(sx * sz), much = Math.min(1, A.hollow), g = (x) => Math.exp(-x * x);
    const F = H.FINGERS.map((p) => { const l1 = Math.hypot(p[1][0] - p[0][0], p[1][1] - p[0][1]), l2 = Math.hypot(p[2][0] - p[1][0], p[2][1] - p[1][1]); return { p, l1, l2 }; });
    return (x, y, z, out) => {
        out[0] = out[1] = out[2] = 0;
        const side = x < 0 ? -1 : 1, X = (x * side - wx) / sx; if (X < 4) return false;
        const Z = (z - wz) / sz, Y = (y - wy) / sy; let hit = false;

        const back = S(-3, 5, Y);
        if (back > 0 && X < 96 && Z < 60) {
            const at = (i) => H.WRIST[i] + (F[i].p[0][1] - H.WRIST[i]) * X / F[i].p[0][0], run = S(14, 40, X); let m = 0;
            for (let i = 0; i < 3; i++) { const a = at(i), b = at(i + 1), u = (a - Z) / (a - b); if (u > 0 && u < 1) m -= H.HOLLOW * (1 - (2 * u - 1) ** 2) * run * (1 - S(60, 84, X + (i === 2 ? 8 : 0))); }
            m -= H.WEB * g((X - 46) / 17) * g((Z - 37) / 10);
            for (const f of F) m += H.KNUCKLE * g(Math.hypot(X - f.p[0][0] + 2, Z - f.p[0][1]) / 7.5);
            if (m) { out[1] = m * back * much * sy; hit = true; }
        }

        if (X > 70) {
            let best = null, near = 11;
            for (const f of F) for (const [a, b, r0, l] of [[f.p[0], f.p[1], 0, f.l1], [f.p[1], f.p[2], f.l1, f.l2]]) {
                const ux = (b[0] - a[0]) / l, uz = (b[1] - a[1]) / l, r = (X - a[0]) * ux + (Z - a[1]) * uz, d = Math.abs(-(X - a[0]) * uz + (Z - a[1]) * ux);
                if (d < near && r > -2 && (r < l + (r0 ? 7 : 0.01))) { near = d; const t = Math.max(0, Math.min(1, r / l)); best = { f, r: r0 + r, c: [a[0] + ux * r, a[2] + (b[2] - a[2]) * t - H.CORE, a[1] + uz * r] }; }
            }
            if (best) {
                const { f, r, c } = best, e = f.l1 + f.l2;
                const thin = S(9, 15, r) * (1 - S(f.l1 - 11, f.l1 - 5, r)) + 0.8 * S(f.l1 + 5, f.l1 + 10, r) * (1 - S(e - 9, e - 4, r)), thick = g((r - f.l1) / 4.5) + 0.7 * g((r - e) / 3.4);
                const k = (H.JOINT * thick - H.THIN * thin) * much;
                if (k) { out[0] += side * (X - c[0]) * k * sx; out[1] += (Y - c[1]) * k * sy; out[2] += (Z - c[2]) * k * sz; hit = true; }
            }
        }
        return hit;
    };
}

export const bakeNeck = (sex, O, out) => atOnce(neckSteps(sex, O, out));

export function* neckSteps(sex, O, out = new Uint8Array(4 * NECK.SIZE[0] * NECK.SIZE[1])) {
    const N = NECK, [W, H] = N.SIZE, k = 127 / N.SLOPE, R = N.ring, C = N.cord, [much, size, tilt] = N.side, c = Math.cos(tilt), z = Math.sin(tilt), [nm, ns] = N.nape[sex], her = sex === 'F' ? CREASE.skin.HER : 1;
    const byte = (x) => 128 + Math.max(-127, Math.min(127, Math.round(x * k))), full = Math.PI * N.R0;
    const col = () => new Float64Array(W), A = col(), SIDE = col(), SD = col(), front = { m: col(), u: col(), v: col() }, loose = { m: col(), u: col(), v: col() }, back = { m: col(), u: col(), v: col() }, bump = col();
    const rings = O.rings.map(() => ({ on: new Uint8Array(W), lift: col(), p: col(), q: col(), m: col(), lean: col() }));
    for (let x = 0; x < W; x++) {
        const s = ((x + 0.5) / W * 2 - 1) * full, a = A[x] = Math.abs(s), side = SIDE[x] = s < 0 ? -1 : 1; SD[x] = s < 0 ? 1.9 : 0;
        O.rings.forEach((r, i) => {
            const end = s < 0 ? r[4] : r[3], T = rings[i]; if (a > end) return;
            const p = s / 19 + r[2], q = s / 7.3 + 1.7 * r[2]; T.on[x] = 1; T.lift[x] = 0.055 * a; T.p[x] = 1.9 * Math.sin(p); T.q[x] = 0.55 * Math.sin(q);
            T.m[x] = R.MM * O.k * r[1] * (1 - S(end - 34, end, a)) * (0.68 + 0.32 * Math.sin(s / 13 + 2.3 * r[2])); T.lean[x] = 0.055 * side - 1.9 / 19 * Math.cos(p) - 0.55 / 7.3 * Math.cos(q);
        });
        const f = 1 - S(20, 62, a), b = S(120, 158, a), l = Math.min(1 - f, 1 - b), g = s - side * full, h = a / 10;
        if (f > 0) { front.m[x] = N.front[0] * her * O.k * f; front.u[x] = s / N.front[1] + 16.3 * O.p[0]; front.v[x] = 1.8 * Math.sin(s / 21 + O.p[1]); }
        if (l > 0) { loose.m[x] = much * her * O.k * l; loose.u[x] = a * c; loose.v[x] = -a * z; }
        if (b > 0) { back.m[x] = nm * O.k * b; back.u[x] = g / ns + 16.3 * O.p[2] * 6; back.v[x] = 0.0009 * g * g; }
        bump[x] = h < 3.2 ? Math.exp(-h * h) : 0;
    }
    for (let y = 0, i = 0; y < H; y++) {
        if (due()) yield;
        const d = N.HI + (N.LO - N.HI) * (y + 0.5) / H, ends = S(N.LO, N.LO + 20, d) * (1 - S(N.HI - 24, N.HI - 2, d));
        if (ends === 0) { out.fill(128, i, i += 4 * W); continue; }

        const [cl, cr] = [0, 1.9].map((sd) => ({ at: 17 + 0.11 * d + 1.3 * Math.sin(d / 12 + O.p[1] + 1.7 * sd), wide: C.WIDE_MM * (1 + 0.22 * Math.sin(d / 15 + O.p[0] + sd)),
            run: C.MM[sex] * O.cords * S(C.END[sex][0], C.END[sex][1], d) * (1 - S(4, 38, d)) * (0.78 + 0.22 * Math.sin(d / 10 + O.p[0] + 2 * sd)), slant: -(0.11 + 1.3 / 12 * Math.cos(d / 12 + O.p[1] + 1.7 * sd)) })), dz = d * z, dc = d * c;
        for (let x = 0; x < W; x++, i += 4) {
            const a = A[x], side = SIDE[x], sd = SD[x];
            let gs = 0, gd = 0;
            for (let n = 0; n < rings.length; n++) {
                const T = rings[n]; if (!T.on[x]) continue;
                const e = (d - O.rings[n][0] + T.lift[x] - T.p[x] - T.q[x]) / R.WIDE_MM; if (Math.abs(e) > 5.6) continue;
                const b = (Math.abs(e) - 2.3) / 1.4, m = T.m[x] * (-2 * e * Math.exp(-e * e) + R.BANK * 2 * b / 1.4 * Math.exp(-b * b) * Math.sign(e)) / R.WIDE_MM;
                gd += m; gs += m * T.lean[x];
            }
            if (PATCH) {
                if (front.m[x] > 0) { patch(front.u[x], (d + front.v[x]) / N.front[1] + 51.2 * O.p[2]); const m = front.m[x]; gs += m * AT[0]; gd += m * AT[1]; }
                if (loose.m[x] > 0) {
                    const u = loose.u[x] + dz, v = loose.v[x] + dc + 2.4 * Math.sin(u / 26 + O.p[0] + sd), m = loose.m[x];
                    patch(u / size + 37 * sd + 16.3 * O.p[1], v / size + 13 * sd + 51.2 * O.p[2]);
                    gs += m * side * (AT[0] * c - AT[1] * z); gd += m * (AT[0] * z + AT[1] * c);
                }
                if (back.m[x] > 0) { const m = back.m[x]; patch(back.u[x], (d + back.v[x]) / ns + 21 * O.p[0]); gs += m * AT[0]; gd += m * AT[1]; }
            }
            const K = side < 0 ? cr : cl, e = (a - K.at) / K.wide, g = a / 10;
            let cs = 0;
            if (Math.abs(e) < 3.2) cs += K.run * 2 * e * Math.exp(-e * e) / K.wide;
            if (g < 3.2) cs -= K.run * C.HOLLOW * 2 * g * bump[x] / 10;
            if (gs * gs + gd * gd > 0.1295) { const g2 = Math.hypot(gs, gd); if (g2 > 0.36) { const m = (0.36 + 0.22 * Math.tanh((g2 - 0.36) / 0.22)) / g2; gs *= m; gd *= m; } }
            out[i] = byte(gs * ends); out[i + 1] = byte(gd * ends); out[i + 2] = byte(cs * side * ends); out[i + 3] = byte(K.slant * cs * ends);
        }
    }
    return out;
}

const PARTS =['fold', 'hollow', 'lids', 'lips', 'full', 'single', 'corner'];

const LATE = new Set(['bag', 'tear']);
export class AgeShape {

    constructor(H, only = null) { if (H) atOnce(this.steps(H, only)); }

    static * made(H, only = null) { const A = new AgeShape(null); yield* A.steps(H, only); return A; }
    * steps(H, only) {
        this.H = H;
        this.nw = H.nw;
        const P = this.P = H.headBase, n = H.nw, N = this.N = H.vertexNormals(P);
        this.mir = H.block('head_mirror');
        this.ey = H.globesBase[1];
        this.only = only;
        this.links();
        if (due(1)) yield;

        const inMouth = new Set(H.block('mouth_lining_welded')), eyes = [], ln = H.lining(), ring = this.rim();
        for (const sd of ['L', 'R']) eyes.push(...ln[sd]);
        const nos = [...NOSTRIL, ...NOSTRIL.map((v) => this.mir[v])];
        this.fromMouth = this.along([...inMouth], 30);
        if (due(1)) yield;
        this.fromLids = this.along(eyes, 30);
        if (due(1)) yield;
        const fromNostril = this.along(nos, 12), fromRing = this.along(ring, 40);
        if (due(1)) yield;
        this.skin = H.lidSkin();
        this.hold = new Float64Array(n);
        for (let v = 0; v < n; v++) this.hold[v] = S(0.8, 4.2, this.fromMouth[v]) * S(2.5, 5.0, this.fromLids[v]) * S(0.6, 5.0, fromNostril[v]) * S(8.0, 28.0, fromRing[v]);

        this.red0 = this.reds(P);

        const none = () => Object.fromEntries(PARTS.map((k) => [k, { n: new Float64Array(n), x: new Float64Array(n), y: new Float64Array(n), z: new Float64Array(n) }]));
        this.first = { f: none(), ids: [] };
        this.last = { f: none(), ids: [] };
        yield* this.author();
        for (const { f, ids } of [this.first, this.last]) {

            for (let v = 0; v < n; v++) {
                if (!(v & 511) && due()) yield;
                const m = this.mir[v];
                if (P[3 * v] > 1e-3) for (const k of PARTS) { const F = f[k]; F.n[m] = F.n[v]; F.x[m] = -F.x[v]; F.y[m] = F.y[v]; F.z[m] = F.z[v]; }
                else if (m === v) for (const k of PARTS) f[k].x[v] = 0;
            }
            for (let v = 0; v < n; v++) {
                if (!(v & 255) && due()) yield;
                let any = false;
                for (const k of PARTS) { const F = f[k], h = k === 'corner' || k === 'single' ? this.skin[v] * S(0.8, 4.2, this.fromMouth[v]) : this.hold[v];
                    for (const a of ['n', 'x', 'y', 'z']) { F[a][v] *= h; if (Math.abs(F[a][v]) > 1e-5) any = true; } }
                if (any) ids.push(v);
            }
        }
        this.ids = [...new Set([...this.first.ids, ...this.last.ids])];
    }

    reds(head) { const y = (v) => head[3 * v + 1]; return [y(9792) - y(9798), y(9796) - y(9779)]; }

    outward(head, set) {
        const { at, to } = this.net;
        if (!set.rings) {
            set.rings = [set.ids]; const seen = new Uint8Array(this.nw); for (const v of set.ids) seen[v] = 1;
            for (let k = 0; k < 2; k++) { const l = Array.from(set.rings[k]); for (const v of set.rings[k]) for (let e = at[v]; e < at[v + 1]; e++) if (!seen[to[e]]) { seen[to[e]] = 1; l.push(to[e]); } set.rings.push(Int32Array.from(l)); }
        }
        let N = this.H.vertexNormals(head);
        for (let k = 0; k < 3; k++) {
            const M = Float64Array.from(N);
            for (const v of set.rings[2 - k]) {
                for (let e = at[v]; e < at[v + 1]; e++) { const o = 3 * to[e]; M[3 * v] += N[o]; M[3 * v + 1] += N[o + 1]; M[3 * v + 2] += N[o + 2]; }
                const l = Math.hypot(M[3 * v], M[3 * v + 1], M[3 * v + 2]) || 1; M[3 * v] /= l; M[3 * v + 1] /= l; M[3 * v + 2] /= l;
            }
            N = M;
        }
        return N;
    }

    add(head, A) { return this.move(head, A, this.first, true); }
    late(head, A) { return this.move(head, A, this.last, false); }
    move(head, A, set, lips) {
        const { f, ids } = set, N = this.outward(head, set), half = (x) => (x > 1e-3 ? A.left : x < -1e-3 ? A.right : 0.5 * (A.left + A.right));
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

    * across(chain, reach, fade, f) {
        if (due(1)) yield;
        const C = this.curve(chain), P = this.P, N = this.N, seeds = [], start = [];

        const lo = [0, 1, 2].map((k) => Math.min(...C.map((q) => q.p[k])) - 3.001), hi = [0, 1, 2].map((k) => Math.max(...C.map((q) => q.p[k])) + 3.001);
        for (let v = 0, o = 0; v < this.nw; v++, o += 3) if (P[o] > lo[0] && P[o] < hi[0] && P[o + 1] > lo[1] && P[o + 1] < hi[1] && P[o + 2] > lo[2] && P[o + 2] < hi[2]) for (const q of C) { const d = Math.hypot(P[3 * v] - q.p[0], P[3 * v + 1] - q.p[1], P[3 * v + 2] - q.p[2]); if (d < 3.0) { seeds.push(v); start.push(d); break; } }
        const G = this.along(seeds, 1.5 * reach + 4, start);
        for (let v = 0; v < this.nw; v++) {
            if (!(v & 63) && due()) yield;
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

    * author() {
        const P = this.P, X = (v) => P[3 * v], Y = (v) => P[3 * v + 1] - this.ey, Z = (v) => P[3 * v + 2];

        const hers = this.H.sex === 'F', by = (his, her) => (hers ? her : his);
        const row = (r, u) => { const i = Math.min(r.length - 2, Math.max(0, Math.floor(u))), t = Math.min(1, u - i); return r[i] + (r[i + 1] - r[i]) * t; };

        const deep = [0.15, 0.50, 0.88, 1.0, 1.0, 0.90, 0.66, 0.34, 0.06], fat = [0.30, 0.65, 0.95, 1.0, 1.0, 0.95, 0.80, 0.50, 0.15], inner = [0, 0.1, 0.7, 1, 1, 1, 1, 1, 1];
        yield* this.across(CHAIN.fold, 32, 10, ({ v, d, u, end, face, to }) => {
            const g = row(deep, u) * end * face * (d < 0 ? row(inner, u) : 1), r = row(fat, u) * end * face;
            const groove = -1.9 * gauss(d / (d < 0 ? 4.6 : 3.6)), roll = 2.5 * S(1.0, 10.5, d) * gauss(Math.max(0, d - 10.5) / 10), pull = d > 0 ? 1.0 * S(0, 8, d) * (1 - S(10, 26, d)) : 0;
            this.put('fold', 'fold', v, g * groove + r * roll, r * pull * to[0], r * pull * to[1], r * pull * to[2]);
        });

        const cdeep = [0.10, 0.65, 1.0, 0.95, 0.60, 0.15];
        yield* this.across(CHAIN.corner, 16, 9, ({ v, d, u, end, face, to }) => {
            const a = by(1, 0.75) * row(cdeep, u) * end * face, pull = d > 0 ? 0.7 * S(0, 4, d) * (1 - S(5, 14, d)) : 0;
            this.put('corner', 'fold', v, a * (-1.3 * gauss(d / (d < 0 ? 4.0 : 3.4)) + 0.7 * S(0.8, 7.5, d) * gauss(Math.max(0, d - 7.5) / 6.0)), a * pull * to[0], a * pull * to[1], a * pull * to[2]);
        });

        const under = new Float64Array(this.nw).fill(-99);
        yield* this.across(CHAIN.jaw, 60, 30, ({ v, d }) => { under[v] = d; });
        const jawUp = Math.sign(under[1104]) || 1;
        yield* this.across(CHAIN.edge, 75, 60, ({ v, d }) => {
            const low = S(-68, -94, Y(v));
            const w = S(-2 - 3 * low, 18 + 9 * low, d) * S(-20, -52, Y(v)) * S(62, 88, Z(v)) * S(-24, -3, jawUp * under[v]) * (1 - 0.72 * low);
            if (w > 0) this.put('slide', 'fold', v, 0, -1.3 * w, -4.4 * w, 0.4 * w);
        });

        yield* this.across(CHAIN.jaw, 40, 16, ({ v, d, at, end }) => {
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

        if (due(1)) yield;
        this.lobe(9875, [1, 0, 0], 33, 42, (v, w) => this.put('throat', 'fold', v, 0, 0, -6.2 * w, 3.4 * w));
        yield* this.across(CHAIN.cord, 13, 8, ({ v, d, u, end, face }) => { const a = row([0, 0.1, 0.5, 1, 1, 0.8], u) * end * face; this.put('cord', 'fold', v, a * (1.8 * gauss(d / 3.6) - 0.6 * gauss((Math.abs(d) - 8) / 3.5))); });

        yield* this.across(CHAIN.tear, 16, 8, ({ v, d, u, end, face }) => {
            const a = end * face;
            this.put('bag', 'lids', v, a * row([0.3, 0.7, 1, 1, 1, 0.8, 0.5, 0.1], u) * 1.5 * bell(((d - 6.4) / 6.4) ** 2));
            this.put('tear', 'hollow', v, a * row([0.5, 1, 1, 0.95, 0.8, 0.55, 0.3, 0], u) * -1.4 * gauss(d / (d < 0 ? 5.5 : 3.4)));
        });
        if (due(1)) yield;
        this.lobe(980, [1, -0.25, -0.2], 27, 20, (v, w) => this.slide('brow', 'lids', v, 0.6 * w, -3.4 * w, 0));
        yield* this.across(CHAIN.hood, 16, 6, ({ v, d, u, end, face }) => {
            const a = row([0, 0.12, 0.45, 0.85, 1, 0.92, 0.62, 0.25, 0], u) * end * face, h = S(-3.0, 2.5, d) * (1 - S(4, 15, d));
            this.put('hood', 'lids', v, a * 1.5 * gauss((d - 3.0) / 3.6), 0, -3.5 * a * h, 0.5 * a * h);
        });

        if (due(1)) yield;
        this.lobe(2948, [0, 1, 0], 32, 25, (v, w) => this.put('temple', 'hollow', v, by(-3.5, -4.0) * w));
        if (due(1)) yield;
        this.lobe(1750, [-0.35, -0.55, 0.75], 31, by(19, 23), (v, w) => this.put('buccal', 'hollow', v, by(-3.8, -2.8) * w));
        if (due(1)) yield;
        this.lobe(251, [1, -0.2, -0.4], 20, 14, (v, w) => this.put('malar', 'hollow', v, -1.7 * w));
        if (due(1)) yield;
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

        if (due(1)) yield;
        this.lobe(9812, [0, 1, 0], 24, 22, (v, w) => this.put('tip', 'lips', v, 0, 0, -2.2 * w, -0.4 * w));
        if (due(1)) yield;
        this.lobe(9775, [1, 0, 0], 22, 15, (v, w) => this.put('chin', 'lips', v, 0, 0, -1.6 * w, 0));

        if (due(1)) yield;
        this.lobe(3477, [1, 0, 0], 13, 13, (v, w) => this.put('turn', 'fold', v, -0.3 * w, 0, -1.1 * w * S(1.5, 7.0, this.fromMouth[v]), 0));

        if (due(1)) yield;
        this.lobe(488, [1, -0.05, 0], 31, 14, (v, w) => this.put('browback', 'full', v, 0, 0, 0, -2.0 * w));
        if (due(1)) yield;
        this.lobe(3891, [1, 0, 0], 22, 8.5, (v, w) => this.put('foldback', 'full', v, 0, 0, 0, -1.1 * w));
        if (due(1)) yield;
        this.lobe(966, [1, -0.2, 0], 19, 13, (v, w) => this.put('browin', 'full', v, 0, 0, 0, -0.7 * w));
        if (due(1)) yield;
        this.lobe(93, [0.25, 1, 0], 10, 8, (v, w) => this.put('triangle', 'full', v, 0, 0, 0, 1.3 * w));

        const Q = this.H.block('head_quads'), of = new Map(); for (let q = 0; q < Q.length; q += 4) for (let k = 0; k < 4; k++) { const v = Q[q + k]; if (!of.has(v)) of.set(v, []); of.get(v).push(q); }
        const nb = this.H.ringsOf(), on = (a, b) => of.get(a).some((q) => { for (let k = 0; k < 4; k++) if (Q[q + k] === b) return true; return false; });
        const at3 = (v) => [P[3 * v], P[3 * v + 1], P[3 * v + 2]], sub = (a, b) => a.map((x, k) => x - b[k]), len = (a) => Math.hypot(...a);
        const COLUMNS = [[807, 4113, 0.15], [806, 4112, 0.5], [805, 4114, 0.85], [803, 4115, 1], [804, 4116, 1], [690, 4095, 1], [691, 4096, 1], [687, 4097, 1], [688, 4098, 0.95], [696, 4099, 0.75], [695, 4100, 0.42], [692, 4101, 0.14]];
        for (const [under0, first, w] of COLUMNS) {
            const line = [first]; let a = under0, v = first;
            for (let k = 0; k < 14 && Y(v) - Y(under0) < 15; k++) { const n = nb[v].find((u) => u !== a && !on(u, a)); if (n === undefined) break; line.push(n); a = v; v = n; }
            let e = line.findIndex((u) => Y(u) - Y(under0) > 11.5); if (e < 0) e = line.length - 2;
            const A0 = at3(line[0]), B0 = at3(line[e]), chord = len(sub(B0, A0)), unit = (x) => { const l = len(x) || 1; return x.map((y) => y / l); };
            const ta = unit(sub(A0, at3(under0))), tb = unit(sub(at3(line[Math.min(e + 1, line.length - 1)]), at3(line[e - 1]))), way = [0]; for (let k = 1; k <= e; k++) way.push(way[k - 1] + len(sub(at3(line[k]), at3(line[k - 1]))));
            for (let k = 1; k < e; k++) {
                const s = way[k] / way[e], s2 = s * s, s3 = s2 * s, h0 = 2 * s3 - 3 * s2 + 1, h1 = s3 - 2 * s2 + s, h2 = 3 * s2 - 2 * s3, h3 = s3 - s2, m = 0.9 * chord;
                const q = [0, 1, 2].map((c) => h0 * A0[c] + h1 * m * ta[c] + h2 * B0[c] + h3 * m * tb[c]), d = sub(q, at3(line[k]));
                this.put('single', 'single', line[k], 0, w * d[0], w * d[1], w * d[2]);
            }
        }

        const cx = X(174) - 0.4, cy = Y(174) - 4.6;
        for (let v = 0; v < this.nw; v++) {
            const x = X(v) - cx, y = Y(v) - cy; if (X(v) < 1e-3 || Z(v) < this.H.globesBase[2] - 4 || Math.abs(x) > 14 || Math.abs(y) > 14) continue;
            const r = Math.hypot(x, y), a = Math.atan2(y, -x), side = S(-0.75, 0.15, a) * (1 - S(1.0, 1.9, a));
            const w = side * S(0.6, 2.6, r) * (1 - S(3.4, 12.0, r)); if (w > 0) this.put('corner', 'corner', v, 0, 2.9 * w, -0.4 * w, 1.7 * w);
        }
    }
}
