const THREE = globalThis.THREE;

export const SKIN_DEFAULT = { melanin: 0.1045, blood: 0.00184 };

export const SKIN_TONES = [
    ['very_fair', 0.0575, 75.5, null, null], ['fair', 0.0843, 71.5, null, null], ['light', 0.1045, 68.4, null, null],
    ['light_medium', 0.1455, 62.5, null, null], ['medium', 0.1880, 57.0, 'darkbrown', 'brown'],
    ['tan', 0.2400, 51.0, 'darkbrown', 'brown'], ['brown', 0.3000, 45.0, 'black', 'dark_brown'],
    ['deep_brown', 0.3650, 39.5, 'black', 'dark_brown'], ['deep', 0.4458, 34.0, 'black', 'dark_brown'],
    ['very_deep', 0.5557, 28.5, 'black', 'dark_brown'],
];

export const UNDERTONES = {
    cool: { blood: 1.35, yellow: -0.08 }, neutral: { blood: 1.0, yellow: 0.0 }, warm: { blood: 0.95, yellow: 0.10 },
    olive: { blood: 0.68, yellow: 0.06 },
};
export const YELLOW_K = [0.0, 0.14, 1.0];

export const LIVING = { blood: [0.0009, 0.0046], yellow: [-0.10, 0.14] };

export const EYE_COLOURS = {
    dark_brown: { iris: 0x2e1d12, irisInner: [0.78, 0.76, 0.80], limbal: [0.84, 0.35] },
    brown: { iris: 0x563d29, irisInner: [0.71, 0.77, 0.93], limbal: [0.80, 0.45] },
    hazel: { iris: 0x433a2c, irisInner: [1.95, 1.51, 0.91], limbal: [0.80, 0.45] },
    amber: { iris: 0x6a5230, irisInner: [1.15, 1.00, 0.75], limbal: [0.80, 0.55] },
    green: { iris: 0x535d44, irisInner: [1.55, 1.16, 0.60], limbal: [0.78, 0.66] },
    blue_grey: { iris: 0x566571, irisInner: [1.22, 1.12, 0.92], limbal: [0.78, 0.72] },
    blue: { iris: 0x52677f, irisInner: [1.24, 1.14, 0.92], limbal: [0.78, 0.74] },
    grey: { iris: 0x6a7376, irisInner: [1.18, 1.10, 0.94], limbal: [0.78, 0.70] },
};

export const LIPSTICKS = {
    natural: null,
    balm: { colour: 0x000000, amount: 0.0, gloss: 0.6 },
    nude: { colour: 0x8f5f50, amount: 0.75, gloss: 0.25 }, rose: { colour: 0x96454f, amount: 0.85, gloss: 0.3 },
    coral: { colour: 0xa84a3e, amount: 0.85, gloss: 0.3 }, red: { colour: 0x681418, amount: 0.95, gloss: 0.35 },
    berry: { colour: 0x41152a, amount: 0.95, gloss: 0.35 }, plum: { colour: 0x321222, amount: 0.95, gloss: 0.3 },
};

const _M3 = [[0.4124564, 0.3575761, 0.1804375], [0.2126729, 0.7151522, 0.0721750], [0.0193339, 0.1191920, 0.9503041]];
const _WHITE = [0.95047, 1.0, 1.08883];
export function labOf(c) {
    const f = (t) => (t > 216 / 24389 ? Math.cbrt(t) : (24389 / 27 * t + 16) / 116);
    const [fx, fy, fz] = _M3.map((r, i) => f((r[0] * c[0] + r[1] * c[1] + r[2] * c[2]) / _WHITE[i]));
    return [116 * fy - 16, 500 * (fx - fy), 200 * (fy - fz)];
}
const _M3i = [[3.2404542, -1.5371385, -0.4985314], [-0.9692660, 1.8760108, 0.0415560], [0.0556434, -0.2040259, 1.0572252]];

export function linOfLab([L, a, b]) {
    const fy = (L + 16) / 116, g = (t) => (t * t * t > 216 / 24389 ? t * t * t : (116 * t - 16) / (24389 / 27));
    const xyz = [g(fy + a / 500) * _WHITE[0], g(fy) * _WHITE[1], g(fy - b / 200) * _WHITE[2]];
    return _M3i.map((r) => r[0] * xyz[0] + r[1] * xyz[1] + r[2] * xyz[2]);
}
const linOfHex = (hex) => { const c = new THREE.Color(hex); return [c.r, c.g, c.b]; };
const sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
function half2float(h) {
    const s = (h & 0x8000) ? -1 : 1, e = (h >> 10) & 0x1f, f = h & 0x3ff;
    if (e === 0) return s * Math.pow(2, -14) * (f / 1024);
    if (e === 31) return f ? NaN : s * Infinity;
    return s * Math.pow(2, e - 15) * (1 + f / 1024);
}

export function albedoAt(lutBytes, K, melanin, blood) {
    const N = 64;
    const u16 = lutBytes._u16 || (lutBytes._u16 = new Uint16Array(lutBytes.buffer, lutBytes.byteOffset, lutBytes.byteLength / 2));
    const fx = Math.min(N - 1, Math.max(0, Math.sqrt(Math.min(1, Math.max(0, melanin / K.MEL_MAX))) * N - 0.5));
    const fy = Math.min(N - 1, Math.max(0, Math.sqrt(Math.min(1, Math.max(0, blood / K.BLOOD_MAX))) * N - 0.5));
    const x0 = Math.floor(fx), y0 = Math.floor(fy), x1 = Math.min(N - 1, x0 + 1), y1 = Math.min(N - 1, y0 + 1);
    const ax = fx - x0, ay = fy - y0;
    const at = (x, y, c) => half2float(u16[4 * (y * N + x) + c]);
    return [0, 1, 2].map((c) => (at(x0, y0, c) * (1 - ax) + at(x1, y0, c) * ax) * (1 - ay)
        + (at(x0, y1, c) * (1 - ax) + at(x1, y1, c) * ax) * ay);
}
export const yellowTint = (y) => YELLOW_K.map((k) => Math.exp(-k * y));

export function hairOnSkin(part, hair, skinL, light = 1) {
    if (!(skinL >= 0)) return part;
    const Y = (L) => (L > 8 ? ((L + 16) / 116) ** 3 : L * 27 / 24389), l_ = (y) => (y > 216 / 24389 ? 116 * Math.cbrt(y) - 16 : y * 24389 / 27);
    const [L, a, b] = part, C = Math.hypot(a, b), hC = Math.hypot(hair[1], hair[2]);
    const has = sstep(5, 10, hC), grey = (1 - has) * sstep(45, 62, hair[0]);
    const l = L - Math.max(0, L - l_(Y(skinL) / light)) * (1 - grey), c0 = C * (l + 16) / (L + 16), own = hC / (hair[0] + 16) * (l + 16);
    const more = Math.max(0, own - c0) * (1 - sstep(34, 48, skinL)) * has, k = C > 1e-6 ? (c0 + more) / C : 0;
    return l === L && !(more > 0) ? part : [l, a * k, b * k];
}

export function skinLightness(lutBytes, K, U) {
    const a = albedoAt(lutBytes, K, U.melanin.value, U.blood.value), t = U.tint?.value;
    return labOf(t ? [a[0] * t.r, a[1] * t.g, a[2] * t.b] : a)[0];
}

export function hexToSkin(hex, lutBytes, K) {
    const tl = linOfHex(hex), want = labOf(tl);
    let best = null;
    const NB = 9, NY = 9, NM = 128;
    for (let j = 0; j < NB; j++) {
        const blood = LIVING.blood[0] * Math.pow(LIVING.blood[1] / LIVING.blood[0], j / (NB - 1));
        for (let i = 0; i < NM; i++) {
            const u = (i + 0.5) / NM, melanin = K.MEL_MAX * u * u;
            const a = albedoAt(lutBytes, K, melanin, blood);
            for (let k = 0; k < NY; k++) {
                const yellow = LIVING.yellow[0] + (LIVING.yellow[1] - LIVING.yellow[0]) * k / (NY - 1);
                const t = yellowTint(yellow), c = [a[0] * t[0], a[1] * t[1], a[2] * t[2]];
                const L = labOf(c);
                const d = Math.hypot(L[0] - want[0], L[1] - want[1], L[2] - want[2]);
                if (!best || d < best.d) best = { d, melanin, blood, yellow, c };
            }
        }
    }
    const out = { melanin: best.melanin, blood: best.blood, yellow: best.yellow, dE: best.d,
        tint: new THREE.Color(...yellowTint(best.yellow)) };
    const C = Math.hypot(want[1], want[2]), h = Math.atan2(want[2], want[1]) * 180 / Math.PI;
    if (C > 14 && (h < 12 || h > 100 || C > 62)) {
        out.beyond = true;
        out.tint = new THREE.Color(...[0, 1, 2].map((i) => tl[i] / Math.max(1e-4, best.c[i] / yellowTint(best.yellow)[i])));
    }
    return out;
}

const slug = (s) => String(s).trim().toLowerCase().replace(/[\s-]+/g, '_');
export function toneOf(t) {
    if (typeof t === 'number') return SKIN_TONES[Math.min(SKIN_TONES.length, Math.max(1, Math.round(t))) - 1];
    const s = slug(t), m = s.match(/^tone_?(\d+)$/);
    if (m) return toneOf(parseInt(m[1], 10));
    return SKIN_TONES.find((r) => r[0] === s) || null;
}

export function nearestTone(melanin) {
    let best = SKIN_TONES[0];
    for (const r of SKIN_TONES) if (Math.abs(r[1] - melanin) < Math.abs(best[1] - melanin)) best = r;
    return best;
}
export const naturalHairOf = (melanin) => nearestTone(melanin)[3];

function parseSkinString(s) {
    const out = {};
    const words = slug(s).split('_');
    for (let i = 0; i < words.length; i++) {
        const two = i + 1 < words.length ? `${words[i]}_${words[i + 1]}` : null;
        if (two && toneOf(two)) { out.tone = two; i++; continue; }
        if (toneOf(words[i])) { out.tone = words[i]; continue; }
        if (UNDERTONES[words[i]]) { out.undertone = words[i]; continue; }
        throw new Error(`[Bestiary] human skin '${s}': '${words[i]}' is neither a tone (${SKIN_TONES.map((r) => r[0]).join(', ')}; tone01..tone${SKIN_TONES.length}) nor an undertone (${Object.keys(UNDERTONES).join(', ')})`);
    }
    return out;
}

export const EYE_SHADOWS = {
    nude: { colour: 0xa87d66, amount: 0.45, shimmer: 0.15 }, brown: { colour: 0x4a2c1d, amount: 0.72, shimmer: 0.10 }, smoky: { colour: 0x141113, amount: 0.92, shimmer: 0.12 },
    rose: { colour: 0x9a5558, amount: 0.55, shimmer: 0.25 }, plum: { colour: 0x45203a, amount: 0.62, shimmer: 0.25 }, bronze: { colour: 0x74482a, amount: 0.65, shimmer: 0.60 },
    gold: { colour: 0x9a7440, amount: 0.62, shimmer: 0.75 }, green: { colour: 0x2b4a36, amount: 0.62, shimmer: 0.35 }, blue: { colour: 0x284163, amount: 0.62, shimmer: 0.35 },
};
export const EYE_LINERS = { black: { colour: 0x070606, amount: 0.95 }, brown: { colour: 0x2a1810, amount: 0.88 }, navy: { colour: 0x0d1530, amount: 0.92 }, white: { colour: 0xd9d4cf, amount: 0.85 } };
export const BLUSHES = { rose: { colour: 0xb05058, amount: 0.22 }, peach: { colour: 0xc07050, amount: 0.22 }, berry: { colour: 0x842a44, amount: 0.22 }, terracotta: { colour: 0x9c4a2c, amount: 0.24 } };
export const MAKEUPS = {
    none: null,
    natural: { shadow: { colour: 'nude', amount: 0.35 }, liner: { colour: 'brown', amount: 0.45, wing: 0, lower: 0 }, blush: { colour: 'peach', amount: 0.13 } },
    everyday: { shadow: { colour: 'brown', amount: 0.50 }, liner: { colour: 'black', amount: 0.80, wing: 0.35, lower: 0 }, blush: { colour: 'rose', amount: 0.15 } },
    evening: { shadow: 'smoky', liner: { colour: 'black', wing: 1, lower: 0.65 }, blush: { colour: 'rose', amount: 0.17 } },
    gold: { shadow: 'gold', liner: { colour: 'black', wing: 0.8, lower: 0.25 }, blush: { colour: 'terracotta', amount: 0.18 } },
};

const numbered = (v) => (typeof v === 'string' && /^\s*#[0-9a-f]{6}\s*$/i.test(v) ? parseInt(v.trim().slice(1), 16) : v);
function paintOf(what, v, table) {
    v = numbered(v);
    if (v == null || v === 'none' || v === false) return null;
    if (typeof v === 'number') return { colour: linOfHex(v), amount: 0.6 };
    if (typeof v === 'string') {
        const p = table[slug(v)];
        if (!p) throw new Error(`[Bestiary] human makeup ${what} '${v}' (have: ${Object.keys(table).join(', ')}; or a colour)`);
        return { ...p, colour: linOfHex(p.colour) };
    }
    const { colour, color, ...rest } = v, base = paintOf(what, colour ?? color ?? Object.keys(table)[0], table);
    return { ...base, ...rest };
}
export function makeupOf(m) {
    if (m == null || m === false) return null;
    if (typeof m === 'string') {
        const k = slug(m);
        if (!(k in MAKEUPS)) throw new Error(`[Bestiary] human makeup '${m}' (have: ${Object.keys(MAKEUPS).join(', ')}; or { shadow, liner, blush })`);
        m = MAKEUPS[k];
        if (!m) return null;
    }
    const out = { shadow: paintOf('shadow', m.shadow, EYE_SHADOWS), liner: paintOf('liner', m.liner, EYE_LINERS), blush: paintOf('blush', m.blush, BLUSHES) };
    return out.shadow || out.liner || out.blush ? out : null;
}
function lipsOf(l) {
    l = numbered(l);
    if (l == null) return {};
    if (typeof l === 'number') return { lipstick: linOfHex(l), lipstickAmount: 0.95, lipGloss: 0.3 };
    if (typeof l === 'string') {
        const k = slug(l);
        if (!(k in LIPSTICKS)) throw new Error(`[Bestiary] human lips '${l}' (have: ${Object.keys(LIPSTICKS).join(', ')}; or a colour)`);
        const p = LIPSTICKS[k];
        return p ? { lipstick: linOfHex(p.colour), lipstickAmount: p.amount, lipGloss: p.gloss } : { lipstickAmount: 0.0, lipGloss: 0.0 };
    }
    const base = l.colour != null || l.color != null ? lipsOf(l.colour ?? l.color) : {};
    const out = { ...base };
    if (l.amount != null) out.lipstickAmount = l.amount;
    if (l.gloss != null) out.lipGloss = l.gloss;
    if (l.level != null) out.lip = l.level;
    if (l.melanin != null) out.lipMel = l.melanin;
    return out;
}
const RING = [0.80, 0.45];
function eyesOf(e) {
    e = numbered(e);
    if (e == null) return {};
    if (typeof e === 'number') return { iris: e, irisInner: [1.0, 1.0, 1.0], irisLimbal: RING };
    if (typeof e === 'string') {
        const p = EYE_COLOURS[slug(e)];
        if (!p) throw new Error(`[Bestiary] human eyes '${e}' (have: ${Object.keys(EYE_COLOURS).join(', ')}; or a colour)`);
        return { iris: p.iris, irisInner: p.irisInner, irisLimbal: p.limbal };
    }

    if (e.left != null || e.right != null) { const L = eyesOf(e.left ?? e.right), Q = eyesOf(e.right ?? e.left); return { ...L, irisR: Q.iris, irisInnerR: Q.irisInner }; }
    const base = e.colour != null || e.color != null ? eyesOf(e.colour ?? e.color)
        : (typeof e.iris === 'string' ? eyesOf(e.iris) : (e.iris != null ? { iris: e.iris, irisInner: [1.0, 1.0, 1.0], irisLimbal: RING } : {}));
    const out = { ...base };
    if (e.irisInner != null) out.irisInner = e.irisInner;
    if (e.limbal != null) out.irisLimbal = e.limbal;
    return out;
}

export function lookIdentity(opts, ctx) {
    const id = {};
    const sk = numbered(opts.skin);
    const so = typeof sk === 'number' ? (sk >= 1 && sk <= SKIN_TONES.length ? { tone: sk } : { hex: sk })
        : typeof sk === 'string' ? parseSkinString(sk) : (sk || {});
    let blood0 = null, yellow = 0.0;
    if (so.hex != null) {
        const s = hexToSkin(numbered(so.hex), ctx.lut, ctx.K);
        Object.assign(id, { melanin: s.melanin, blood: s.blood, tint: s.tint });
        blood0 = s.blood;
        ctx.report?.push(`skin 0x${so.hex.toString(16)}: the nearest living skin, melanin ${s.melanin.toFixed(4)} blood ${s.blood.toFixed(5)} yellow ${s.yellow.toFixed(2)} (dE ${s.dE.toFixed(1)}${s.beyond ? ', beyond human: + tint' : ''})`);
    }
    if (so.tone != null) {
        const t = toneOf(so.tone);
        if (!t) throw new Error(`[Bestiary] human skin tone '${so.tone}' (have: ${SKIN_TONES.map((r) => r[0]).join(', ')}; tone01..tone${SKIN_TONES.length})`);
        Object.assign(id, { melanin: t[1], blood: SKIN_DEFAULT.blood });
        blood0 = SKIN_DEFAULT.blood;
        ctx.report?.push(`skin tone ${t[0]}: melanin ${t[1]}`);
    }

    for (const k of ['melanin', 'blood']) if (so[k] != null) id[k] = so[k];
    if (so.undertone != null) {
        const u = UNDERTONES[slug(so.undertone)];
        if (!u) throw new Error(`[Bestiary] human undertone '${so.undertone}' (have: ${Object.keys(UNDERTONES).join(', ')})`);
        id.blood = (id.blood ?? blood0 ?? SKIN_DEFAULT.blood) * u.blood;
        yellow = u.yellow;
        id.tint = new THREE.Color(...yellowTint(yellow));
        ctx.report?.push(`undertone ${slug(so.undertone)}: blood x${u.blood}, yellow ${u.yellow}`);
    }

    if (so.tint != null) id.tint = id.tint ? id.tint.clone().multiply(new THREE.Color(so.tint)) : so.tint;

    const eo = opts.eyes, noColour = eo == null || (typeof eo === 'object' && ['colour', 'color', 'iris', 'irisInner', 'limbal', 'left', 'right'].every((k) => eo[k] == null));
    const eyes = noColour && ctx.created && id.melanin != null ? nearestTone(id.melanin)[4] : opts.eyes;
    Object.assign(id, lipsOf(so.lips), lipsOf(opts.lips), eyesOf(eyes));
    return id;
}

export function lookDerived(id, ctx) {
    const K = ctx.K, E = K.LOOK && K.LOOK.EYE;
    const mel = id.melanin ?? SKIN_DEFAULT.melanin, blood = id.blood ?? SKIN_DEFAULT.blood;
    const out = { naturalHair: naturalHairOf(mel) };
    if (E) {
        const w = sstep(E.MEL[0], E.MEL[1], mel);
        out.scleraTint = E.SCLERA.map((c) => 1 + (c - 1) * w);

        const a = albedoAt(ctx.lut, K, mel * 1.05, blood * 1.3), a0 = albedoAt(ctx.lut, K, SKIN_DEFAULT.melanin * 1.05, SKIN_DEFAULT.blood * 1.3);
        out.shellTint = K.SHELL_TINT.map((c, i) => c * (1 - E.SHELL + E.SHELL * Math.min(1.25, Math.max(0.03, a[i] / a0[i]))));
    }
    return out;
}

export function applyLook(U, id) {
    for (const k of ['melanin', 'blood', 'lip', 'lipMel', 'lipstickAmount', 'lipGloss', 'freckles', 'moles', 'mottle', 'flush', 'wet']) {
        if (id[k] != null && U[k]) U[k].value = id[k];
    }
    if (id.tint != null && U.tint) U.tint.value.set(id.tint);
    if (id.lipstick != null && U.lipstick) U.lipstick.value.setRGB(...id.lipstick);
    if (id.iris != null) { U.irisL.value.set(id.iris); U.irisR.value.set(id.irisR ?? id.iris); }
    if (id.irisInner != null) { U.irisInnerL.value.setRGB(...id.irisInner); U.irisInnerR.value.setRGB(...(id.irisInnerR ?? id.irisInner)); }
    if (id.irisLimbal != null && U.irisLimbal) U.irisLimbal.value.set(...id.irisLimbal);
    if (id.scleraTint != null && U.scleraTint) U.scleraTint.value.setRGB(...id.scleraTint);
    if (id.shellTint != null && U.shellTint) U.shellTint.value.setRGB(...id.shellTint);
}
