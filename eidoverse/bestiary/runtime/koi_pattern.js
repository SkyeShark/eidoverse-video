// koi_pattern.js: EVERY KOI ANOTHER ANIMAL. What a koi wears, out of a breed and a seed: a small picture of decisions (one for every scale, a finer one for the bare head) and sixteen rows of numbers
// (colours, how strong the net of scales is, metal, fins). No engine in here: koi_skin.js paints with it.
//
//     const w = koiCoat('kohaku', 7, table, { hi: 0xd23a18 })      -> { kind, seed, scales: Uint8Array(48 * 28 * 4), head: Uint8Array(128 * 96 * 4), ink: Uint8Array(128 * 84 * 4), numbers: Float32Array(16 * 4) }
//     KOI_KINDS                                                     every breed by name
//     table: the fish's own measures from his glb (extras.koi): along [[s, scale number], ...], half [[s, half his girth in shares of his length], ...], rows
//
// WHERE THINGS ARE. s: 0 the lips .. 1 the root of the tail. l: the way round him from the middle of the back, + to his left, in shares of his length (his flank's middle is about .20, the belly's middle .40).
// A field is positive inside a patch and tells roughly how far its edge is (in shares of his length).
//
// HOW A PATTERN IS BUILT, after living ones: red lies in PLATES one behind the other; each has a left and a right half that end at different places, so that the edge steps where it crosses the back; it hangs down to the flank's middle and
// leaves nose and tail's root white. A sanke's black are small stones on back and shoulder, never on the head. A showa's and an utsuri's black are broad bands that wrap round the whole body and cross the face. An asagi's red comes up from the belly.

const TAU = Math.PI * 2;
const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
const s01 = (x) => { const u = clamp(x, 0, 1); return u * u * (3 - 2 * u); };
const lin = (h) => [16, 8, 0].map((q) => { const v = ((h >> q) & 255) / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });

export function dice(seed) {
    let a = (Math.imul(seed | 0, 0x9E3779B1) ^ 0x5bd1e995) >>> 0;
    const next = () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    next(); next();
    const r = (lo = 0, hi = 1) => lo + (hi - lo) * next();
    r.one = (...x) => x[Math.min(x.length - 1, Math.floor(next() * x.length))];
    r.is = (p) => next() < p;
    r.bell = () => (next() + next() + next()) / 1.5 - 1;                       // -1 .. 1, mostly near 0
    return r;
}
function noise(seed) {
    const h = (i, j) => { let x = (Math.imul(i | 0, 0x8da6b343) ^ Math.imul(j | 0, 0xd8163841) ^ Math.imul(seed | 0, 0xcb1ab31f)) >>> 0; x ^= x >>> 16; x = Math.imul(x, 0x7FEB352D) >>> 0; x ^= x >>> 15; x = Math.imul(x, 0x846CA68B) >>> 0; return ((x ^ (x >>> 16)) >>> 8) / 8388608 - 1; };
    const at = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = s01(x - i), v = s01(y - j); return (h(i, j) * (1 - u) + h(i + 1, j) * u) * (1 - v) + (h(i, j + 1) * (1 - u) + h(i + 1, j + 1) * u) * v; };
    return (x, y, wide) => at(x / wide + 17.3, y / wide - 4.1) * 0.62 + at(x / wide * 2.07 - 3.7, y / wide * 2.07 + 9.2) * 0.38;
}
const read = (t) => (x) => { if (x <= t[0][0]) return t[0][1]; for (let i = 1; i < t.length; i++) if (x <= t[i][0]) { const [a, b] = t[i - 1], [c, d] = t[i]; return b + (d - b) * (x - a) / (c - a); } return t[t.length - 1][1]; };

// ------------------------------------------------------------------------------------------------ forms of patches
// a plate over the back: left and right half begin (s0), end (s1) and hang down (b) each in its own way
const plate = (L, R, p = 2.8) => (s, l) => {
    const m = s01((l + 0.016) / 0.032), s0 = R[0] + (L[0] - R[0]) * m, s1 = R[1] + (L[1] - R[1]) * m, b = R[2] + (L[2] - R[2]) * m, a = Math.max((s1 - s0) / 2, 1e-3);
    const x = Math.abs(s - (s0 + s1) / 2) / a, y = Math.abs(l) / b;
    return (1 - (x ** p + y ** p) ** (1 / p)) * Math.min(a, b);
};
const spot = (s0, l0, a, b, turn = 0, p = 2.2) => { const c = Math.cos(turn), n = Math.sin(turn); return (s, l) => { const u = (s - s0) * c + (l - l0) * n, v = -(s - s0) * n + (l - l0) * c; return (1 - ((Math.abs(u) / a) ** p + (Math.abs(v) / b) ** p) ** (1 / p)) * Math.min(a, b); }; };
// a band that runs from flank to flank over the back: its middle by the place round him, its half breadth likewise; `from`, `to`: where round him it begins and ends
const band = (mid, half, from = -9, to = 9) => (s, l) => Math.min(half(l) - Math.abs(s - mid(l)), (l - from) * 0.8, (to - l) * 0.8);
const any = (list) => (s, l) => { let v = -1; for (const f of list) v = Math.max(v, f(s, l)); return v; };
const none = () => -1;

// ------------------------------------------------------------------------------------------------ red in plates, as on a kohaku
function plates(r, o = {}) {
    const f = [], steps = o.steps ?? r.one(2, 3, 3, 3, 4, 4), way = r.is(0.16) && steps > 2 ? 'zigzag' : 'steps';
    const hang = () => r(0.17, 0.27);
    if (!o.bareHead) {                                                        // the cap: from behind the nostrils over the shoulders, down to the eyes at most
        const s0 = r(0.050, 0.105), s1 = r(0.30, 0.42), b = r(0.080, 0.118);
        f.push(plate([s0 + 0.012 * r.bell(), s1 + 0.035 * r.bell(), b + 0.018 * r.bell()], [s0 + 0.012 * r.bell(), s1 + 0.035 * r.bell(), b + 0.018 * r.bell()], r(2.3, 3.0)));
        if (r.is(0.30)) f.push(plate([s1 - 0.10, s1 + 0.03, hang()], [s1 - 0.10, s1 + 0.03, hang()]));
    }
    let s = o.from ?? r(0.40, 0.47);
    const last = r(0.86, 0.95), n = Math.max(1, steps - 1);
    for (let k = 0; k < n && s < last - 0.05; k++) {
        const room = last - s, len = clamp(room / (n - k) - r(0.02, 0.09), 0.06, 0.30) * r(0.85, 1.15), e = Math.min(last, s + len), d = way === 'zigzag' ? 0.10 : 0.030;
        const side = way === 'zigzag' ? (k % 2 ? 1 : -1) : r.bell();
        const L = [s + d * r.bell(), e + d * r.bell(), clamp(hang() * (1 + 0.7 * side), 0.07, 0.30)], R = [s + d * r.bell(), e + d * r.bell(), clamp(hang() * (1 - 0.7 * side), 0.07, 0.30)];
        const slim = 1 - 0.45 * s01((s - 0.55) / 0.4);                          // (he grows slender toward the tail, and so do they)
        L[2] *= slim; R[2] *= slim;
        for (const q of [L, R]) if (q[1] - q[0] < 0.05) q[1] = q[0] + 0.05;
        f.push(plate(L, R, r(2.4, 3.2)));
        if (r.is(0.35)) f.push(spot(e + r(0.02, 0.05), r.one(-1, 1) * r(0.05, 0.13) * slim, r(0.018, 0.034), r(0.020, 0.040), r(-0.5, 0.5)));
        s = e + r(0.025, 0.085);
    }
    if (r.is(0.25)) f.push(spot(0.965, r(-0.02, 0.02), 0.016, 0.026));
    if (r.is(o.lips ?? 0.12)) f.push((q, l) => 0.012 - Math.abs(q - 0.012) + 0.02 * s01((0.05 - Math.abs(l)) / 0.03) - 0.008);       // red lips
    return f;
}
// round drops that run into one another: each adds its own hill, the shore lies where the hills together reach one height
const drops = (list) => (s, l) => { let v = 0, m = 0.05; for (const [s0, l0, a] of list) { const d2 = (s - s0) ** 2 + (l - l0) ** 2; v += Math.exp(-d2 / (a * a) * 1.1); m = Math.min(m, a); } const q = v > 1e-9 ? Math.log(v / 0.333) / 1.1 + 1 : -20; return (q > 0 ? Math.sqrt(q) - 1 : -1 - 0.9 * Math.sqrt(-q)) * m * 1.1; };
const stones = (r, n, big = 1) => Array.from({ length: n }, (_, k) => {
    const s0 = r(0.33, 0.90), t = 1 - 0.5 * s01((s0 - 0.5) / 0.45), l0 = r.bell() * 0.19 * t, a = (k < 2 ? r(0.030, 0.052) : r(0.012, 0.030)) * big, q = [[s0, l0, a]];
    for (let i = 0, m = Math.floor(r(0, a > 0.026 ? 4 : 2)); i < m; i++) { const w = r(0, TAU), e = a * r(0.75, 1.25); q.push([s0 + e * Math.cos(w) * 1.25, l0 + e * Math.sin(w), a * r(0.45, 0.80)]); }
    return drops(q);
});
// black like ink that ran: a map of a few large lobes with ragged coasts, drawn out askew over the back, no two alike
function runs(r, wide = 0.17) {
    const a = noise(Math.floor(r(1, 1e6))), b = noise(Math.floor(r(1, 1e6))), c = noise(Math.floor(r(1, 1e6))), lean = 0.9 * r.bell(), w = wide * r(0.85, 1.2);
    return [(s, l) => { const x = s + 0.055 * b(s, l, 0.16), y = 0.72 * l + 0.055 * c(s, l, 0.16); return 0.12 * a(x + lean * y, y, w) + 0.012 * c(s, l, 0.050) + 0.008 * b(s, l, 0.024); }];
}
function bands(r, n, wide) {
    const f = [], at = Array.from({ length: n }, (_, k) => 0.30 + 0.62 * (k + 0.5 + 0.34 * r.bell()) / n);
    for (const s of at) {
        const lean = 0.42 * r.bell(), bow = 1.3 * r.bell(), w = wide * r(0.55, 1.35), ph = r(0, TAU), k = r(7, 15), one = r.is(0.35) ? r.one(-1, 1) : 0;
        f.push(band((l) => s + lean * l + bow * l * l + 0.016 * Math.sin(k * l + ph), (l) => w * (0.70 + 0.5 * Math.sin(k * 0.7 * l + ph * 1.7)) * (1 + 0.8 * Math.abs(l) / 0.3), one > 0 ? -0.05 - r(0, 0.05) : -9, one < 0 ? 0.05 + r(0, 0.05) : 9));
    }
    return f;
}
function mask(r) {                                                            // black across the face: a slanting stroke, a fork, or half the head
    const f = [], a = r.one(-1, 1), way = r.one('stroke', 'stroke', 'arm', 'half'), k = r(0.55, 1.0), s0 = r(0.125, 0.165), w0 = r(0.022, 0.034), ph = r(0, TAU);
    const mid = (l) => s0 + a * k * l + 0.010 * Math.sin(26 * l + ph), wide = (l) => w0 * (1 + 0.30 * Math.sin(17 * l + ph)) + 0.10 * Math.max(0, a * l);          // (it broadens toward the side where it runs back over the cheek)
    if (way !== 'half') f.push(band(mid, wide));
    if (way === 'arm') { const l1 = -a * r(0.01, 0.05), b = r(0.25, 0.6) * -a; f.push((s, l) => Math.min(r0(s, l), 0.34 - s)); function r0(s, l) { const m = l1 + b * (s - mid(l1)); return Math.min(w0 * 0.85 - Math.abs(l - m), s - mid(l1) + 0.01); } }          // one arm runs back from it to the nape
    if (way === 'half') f.push((s, l) => Math.min(a * l + 0.016 * Math.sin(30 * s + ph), 0.33 - s));
    if (r.is(0.35)) f.push(spot(0.018, 0.010 * r.bell(), 0.024, r(0.018, 0.036)));          // the nose
    return f;
}

// how much of what one sees from above a field covers, and the shift of its shore that gives the share a breed should have
function settle(field, share, half, but = null) {
    const at = [];
    for (let s = 0.05; s < 0.96; s += 0.018) for (let l = -0.24; l <= 0.2401; l += 0.024) if (Math.abs(l) < 0.72 * half(s) && !(but && but(s, l) > 0)) at.push(field(s, l));
    at.sort((a, b) => b - a);
    return clamp(-at[clamp(Math.round(share * at.length), 0, at.length - 1)], -0.09, 0.09);
}

// ------------------------------------------------------------------------------------------------ the breeds
// ground, hi, sumi: colours of skin, of the red, of the black; window: the pigment in the middle of each scale and how much of it (on the ground, on the red), from .. to: where round the flank it fades (0 back .. 1 belly); net: how pale the
// rims are; metal: how much the skin shines from within; gin: single scales that glitter; bare: 1 without scales but for two rows; head: the bare head's own tone and how much of it; belly: another colour below and how much; base: black (+)
// or red (-) at the breast fins' root; loud: how plainly one sees the scales; wide: how much of a scale its pigment fills; soft: how softly it ends (0 a net's clear window .. 1); ragged: coasts torn like a map's; rays: how many of the fins' rays are black; ring: the eye's ring
const WHITE = 0xf1e9e4, RED = 0xdf4114, DEEP = 0xc92b0e, SUMI = 0x1f2734;          // (black skin gives back about a tenth of what white skin does; darker he is gone in dark water)
const PLAIN = { ground: WHITE, hi: RED, sumi: SUMI, window: 0xe6cdb6, on: 0.30, onHi: 0.10, from: 0.75, to: 1.0, net: 0.12, loud: 0.09, haze: 0, metal: 0, gin: 0, bare: 0, head: 0xf2e6e6, headIs: 0.35, belly: WHITE, bellyIs: 0, base: 0, rays: 0, ring: 0xa3b8ca, fin: 0xf2ece4 };
const breeds = {
    kohaku: (r) => ({ red: plates(r), much: r(0.36, 0.56), hi: r.one(RED, RED, DEEP, 0xd6431a) }),
    tancho: (r) => ({ red: [spot(r(0.135, 0.155), 0.004 * r.bell(), r(0.052, 0.068), r(0.050, 0.066), 0, 2.1)], hi: r.one(RED, DEEP), rough: 0.35 }),
    sanke: (r) => ({ red: plates(r, { lips: 0.05 }), much: r(0.36, 0.50), black: stones(r, Math.round(r(4, 10))), ragged: 1, clearHead: true, ink: r(0.055, 0.105), haze: 0.5, rays: r(0.0, 0.40), hi: r.one(RED, DEEP) }),
    showa: (r) => ({ red: plates(r, { steps: r.one(3, 4, 4) }), much: 0.50, black: r.is(0.3) ? [...runs(r), ...mask(r)] : runs(r), ragged: 1, ink: r(0.32, 0.45), haze: 0.7, base: r(0.28, 0.55), rays: r(0.1, 0.5), hi: r.one(RED, DEEP) }),
    shiro_utsuri: (r) => ({ black: r.is(0.25) ? [...runs(r, 0.20), ...mask(r)] : runs(r, 0.20), ragged: 1, ink: r(0.36, 0.52), haze: 0.8, base: r(0.30, 0.60), rays: r(0.1, 0.4), headIs: 0.35 }),
    hi_utsuri: (r) => ({ ground: r.one(RED, 0xd24a1c), black: runs(r, 0.20), ragged: 1, ink: r(0.38, 0.55), haze: 0.3, base: r(0.40, 0.8), rays: r(0.3, 0.9), fin: 0xd9682c, headIs: 0, belly: 0xe0651f, bellyIs: 0.5, window: 0x9c2410, on: 0.35, net: 0.35 }),
    ki_utsuri: (r) => ({ ground: 0xe9b43c, black: runs(r, 0.20), ragged: 1, ink: r(0.36, 0.52), haze: 0.3, base: r(0.40, 0.8), rays: r(0.3, 0.9), fin: 0xe6c070, headIs: 0, window: 0xc07a16, on: 0.4, net: 0.4 }),
    bekko: (r) => ({ black: stones(r, Math.round(r(6, 14)), 0.95), ragged: 1, clearHead: true, ink: r(0.06, 0.12), haze: 0.4, rays: r(0.0, 0.35) }),
    asagi: (r) => ({ ground: 0xb2babd, window: 0x2c394a, loud: 0.6, on: 0.88, wide: 1.14, from: 0.50 + 0.06 * r.bell(), to: 0.78, net: 0.85, head: 0xe3e9ee, headIs: 0.92, belly: 0xe6e0d8, bellyIs: 0.8, hi: r.one(0xd9521a, 0xcf4516), low: r(0.190, 0.240), cheeks: true, base: -r(0.45, 0.75), headAlone: true }),
    shusui: (r) => ({ ground: 0xbfc7ca, window: 0x273444, loud: 0.7, on: 0.9, from: 0.9, to: 1.0, net: 0.6, bare: 1, head: 0xe2e4e3, headIs: 0.85, belly: 0xece6de, bellyIs: 0.8, hi: 0xd8541f, low: r(0.10, 0.15), high: r(0.24, 0.30), cheeks: true, base: -r(0.35, 0.6), headAlone: true }),
    kujaku: (r) => ({ red: plates(r, { lips: 0 }), ground: 0xeae7e2, window: 0x2d3338, loud: 0.5, on: 0.80, wide: 1.05, onHi: 0.72, from: 0.50, to: 0.82, net: 0.9, metal: 0.55, hi: r.one(0xdd5a1c, 0xd44a18), headIs: 0.15 }),
    goromo: (r) => ({ red: plates(r), window: 0x2c2030, loud: 0.3, on: 0.10, onHi: 0.72, from: 0.6, to: 1.0, hi: 0xc23a1c }),
    goshiki: (r) => ({ red: plates(r), ground: 0xb7bcc0, window: 0x22262d, loud: 0.4, on: 0.82, onHi: 0.25, from: 0.7, to: 1.0, net: 0.55, hi: DEEP, head: 0xe9e4dd, headIs: 0.8, headAlone: true }),
    ochiba: (r) => ({ red: plates(r, { lips: 0 }), ground: 0xa9b2b5, window: 0x77858c, loud: 0.35, on: 0.45, onHi: 0.25, net: 0.7, hi: r.one(0x9a5f26, 0x8a5424), head: 0xc3c6c2, headIs: 0.6, headAlone: true }),
    hariwake: (r) => ({ red: plates(r, { lips: 0 }), ground: 0xefece6, metal: 0.75, hi: r.one(0xe9a52a, 0xe67a22), window: 0xcfcac2, loud: 0.5, on: 0.35, net: 0.7, headIs: 0.05 }),
    yamabuki: () => ({ ground: 0xf9dc82, metal: 0.55, window: 0xeba91c, loud: 0.6, wide: 1.42, soft: 0.8, on: 0.95, net: 0.95, head: 0xf1b524, headIs: 0.88, belly: 0xf6dd98, bellyIs: 0.5, fin: 0xf8f0d6, ring: 0xe4d3a0 }),          // (lemon gold, the rims of the scales pale)
    platinum: () => ({ ground: 0xeeece6, metal: 0.85, window: 0xc9c7c0, loud: 0.6, on: 0.50, net: 0.9, headIs: 0.05, ring: 0xc6cdd0 }),
    orenji: () => ({ ground: 0xe87a2c, metal: 0.62, window: 0xc04c0c, loud: 0.5, wide: 1.35, soft: 0.8, on: 0.62, net: 0.7, headIs: 0, belly: 0xe89a54, bellyIs: 0.4, fin: 0xf0c090, ring: 0xd9b48a }),
    aka_matsuba: () => ({ ground: 0xd6521c, window: 0x33120a, loud: 0.6, on: 0.90, from: 0.52, to: 0.85, net: 0.45, headIs: 0, belly: 0xdf7a38, bellyIs: 0.5, fin: 0xdf7a40, ring: 0xc79a70 }),
    ki_matsuba: () => ({ ground: 0xe3aa2c, window: 0x33260c, loud: 0.6, on: 0.88, from: 0.52, to: 0.85, net: 0.6, headIs: 0, metal: 0.4, belly: 0xecd084, bellyIs: 0.5, fin: 0xe9cf8a, ring: 0xd2bf94 }),
    gin_matsuba: () => ({ ground: 0xdcdedd, window: 0x1f1c1c, loud: 0.6, on: 0.88, from: 0.50, to: 0.80, net: 0.9, headIs: 0.05, metal: 0.6 }),
    chagoi: () => ({ ground: 0x8a6a3c, window: 0x5a4224, loud: 0.6, wide: 1.25, soft: 0.6, on: 0.55, net: 0.6, head: 0x957344, headIs: 0.5, belly: 0xb99a68, bellyIs: 0.6, fin: 0xa98a58, ring: 0xb09a70 }),
    karashi: () => ({ ground: 0xecc46a, window: 0xdc9c3c, loud: 0.45, wide: 1.40, soft: 0.8, on: 0.80, net: 0.8, head: 0xeab93f, headIs: 0.8, belly: 0xeed9a0, bellyIs: 0.5, fin: 0xeed48c, ring: 0xcdbd94 }),
    soragoi: () => ({ ground: 0x8b969b, window: 0x5c686f, loud: 0.5, on: 0.6, net: 0.7, head: 0x98a2a5, headIs: 0.5, belly: 0xc4c6c2, bellyIs: 0.6, fin: 0xa9b0b0 }),
    benigoi: () => ({ ground: 0xcf3e1a, window: 0x9e220e, on: 0.35, net: 0.35, headIs: 0, belly: 0xd9552a, bellyIs: 0.5, fin: 0xe6b096, ring: 0xc79a86 }),
    shiro_muji: () => ({}),
    karasu: (r) => ({ ground: 0x1d1f24, window: 0x0c0d10, on: 0.6, net: 0.25, headIs: 0, belly: r.one(0xd8d2c8, 0xc9682c), bellyIs: 0.9, fin: 0x26282c, rays: 1, base: 0.7, ring: 0x6c7a86 }),
};
export const KOI_KINDS = Object.keys(breeds);
// how often one meets them in a garden pond (kind: 'any')
const COMMON = { kohaku: 6, sanke: 4, showa: 4, yamabuki: 2, platinum: 2, tancho: 1, shiro_utsuri: 2, hi_utsuri: 1, ki_utsuri: 0.5, bekko: 1, asagi: 1.5, shusui: 1, kujaku: 1.5, goromo: 1, goshiki: 1, ochiba: 1, hariwake: 1.5, orenji: 0.5, aka_matsuba: 0.7, ki_matsuba: 0.7, gin_matsuba: 0.7, chagoi: 1.2, karashi: 1.2, soragoi: 0.6, benigoi: 1.5, shiro_muji: 0.8, karasu: 0.6 };
export function anyKind(seed) { const r = dice(seed * 7 + 3), all = Object.entries(COMMON), t = r(0, all.reduce((a, [, w]) => a + w, 0)); let u = 0; for (const [k, w] of all) { u += w; if (t < u) return k; } return 'kohaku'; }

export const SCALES = [48, 28], HEAD = [128, 96], HEAD_S = [-0.004, 0.360], FIELD = 0.044, SPAN = 0.060, INK = [128, 84], INK_I = 42, REACH = 0.070;          // ink: the trunk's black (and red) once more, three points to a scale's length: its shores bend within a scale      // the head's picture runs from the lips to a finger's breadth behind the gill cover; a field of .030 spans its whole range
export const NUMBERS = 16;

export function koiCoat(kind, seed, table, own = {}) {
    if (kind === 'any' || kind == null) kind = anyKind(seed);
    if (!breeds[kind]) throw new Error(`[Bestiary] no breed of koi is called '${kind}' (have: ${KOI_KINDS.join(', ')})`);
    // (each breed throws its own dice: the same number in two breeds is not the same pattern)
    const salt = kind === 'kohaku' ? 0 : [...kind].reduce((a, q) => (Math.imul(a, 31) + q.charCodeAt(0)) | 0, 7) % 100003, r = dice(seed + salt), B = { ...PLAIN, ...breeds[kind](r), ...own }, n1 = noise((seed + salt) * 13 + 5), n2 = noise((seed + salt) * 13 + 6), n3 = noise((seed + salt) * 13 + 7), wild = B.rough ?? 1;
    const half = read(table.half), sOf = read(table.along.map(([s, i]) => [i, s])), rows = table.rows;
    const red0 = B.red ? any(B.red) : none, black0 = B.black ? any(B.black) : none;
    // edges are never drawn with a ruler: slow bays, finer teeth
    const edge = (s, l, n) => wild * (0.026 * n(s, l, 0.115) + 0.011 * n2(s * 1.3, l * 1.3, 0.034));
    const sumi0 = (s, l) => black0(s, l) + (black0 === none ? 0 : 0.62 * edge(s, l, n3) + (B.ragged ? 0.0075 * n3(s * 1.1, l * 1.1, 0.021) : 0) - (B.clearHead ? 0.8 * Math.max(0, 0.31 - s) : 0)), kb = black0 === none ? 0 : settle(sumi0, B.ink ?? 0.1, half), sumi = (s, l) => sumi0(s, l) + kb;          // (ink: slow round shores)
    const hi0 = (s, l) => red0(s, l) + edge(s, l, n1), kr = red0 === none || B.much == null ? 0 : settle(hi0, B.much, half, black0 === none ? null : sumi);
    let hi = (s, l) => hi0(s, l) + kr;
    // black that lies deeper, under the white: a blue shade without a shore, mostly beside the black itself
    const haze = (s, l) => (B.haze ? B.haze * s01((sumi(s, l) + 0.030 + 0.045 * n2(s, l, 0.13)) / 0.040) * s01(0.35 + 1.1 * n1(s * 0.8, l * 0.8, 0.16)) : 0);
    if (B.low != null) {                                                       // red from below: an asagi's flanks and cheeks; a shusui's stripe
        hi = (s, l) => { const a = Math.abs(l) - B.low * (1 - 0.35 * s01((s - 0.55) / 0.4)) + edge(s, l, n1), c = B.high != null ? Math.min(a, B.high - Math.abs(l) + edge(s, l, n3)) : a, back = Math.min(c, s - 0.335), q = half(s);
            return Math.max(Math.min(back, 0.965 - s), B.cheeks ? Math.min(0.056 - Math.hypot((s - 0.215) * 0.80, Math.abs(l) - 0.165) + 0.9 * edge(s, l, n1), q) : -1); };
    }
    // round the belly left and right run into each other: no pattern ends on his middle line
    const round = (f) => (s, l) => { const h = half(s), a = Math.abs(l) / h; if (a < 0.80) return f(s, l); const w = 0.5 * s01((a - 0.80) / 0.20); return f(s, l) * (1 - w) + f(s, l - 2 * h * Math.sign(l)) * w; };
    const hi_ = round(hi), sumi_ = round(sumi), haze_ = round(haze);
    const byte = (x) => Math.max(0, Math.min(255, Math.round(x * 255)));
    // for every scale how far its middle lies inside (above a half) or outside the red and the black, SPAN of his length from end to end of the byte; now and then a scale that does not do as its neighbours do
    const [W, H] = SCALES, scales = new Uint8Array(W * H * 4);
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
        const row = j - rows, s = sOf(i + 0.5 * (((row % 2) + 2) % 2)), l = (row + 0.5) / rows * half(s), o = 4 * (j * W + i), c = r();
        const odd = c > 0.93 ? 0.006 * (r() - 0.5) : 0;
        scales[o] = byte(0.5 + (hi_(s, l) + odd) / SPAN); scales[o + 1] = byte(0.5 + (sumi_(s, l) + odd) / SPAN); scales[o + 2] = byte(0.5 + 0.5 * n2(s, l, 0.16)); scales[o + 3] = byte(c);
    }
    const [HW, HH] = HEAD, head = new Uint8Array(HW * HH * 4);
    for (let j = 0; j < HH; j++) for (let i = 0; i < HW; i++) {
        const s = HEAD_S[0] + (HEAD_S[1] - HEAD_S[0]) * i / (HW - 1), l = ((j / (HH - 1)) * 2 - 1) * half(s), o = 4 * (j * HW + i);
        head[o] = byte(0.5 + hi_(s, l) / FIELD); head[o + 1] = byte(0.5 + sumi_(s, l) / FIELD); head[o + 2] = byte(0.5 + 0.5 * n2(s, l, 0.10)); head[o + 3] = 255;
    }
    const [KW, KH] = INK, ink = new Uint8Array(KW * KH * 4), fr = new Float32Array(KW * KH), fb = new Float32Array(KW * KH);
    for (let j = 0; j < KH; j++) for (let i = 0; i < KW; i++) {
        const s = sOf(INK_I * i / (KW - 1)), l = ((j / (KH - 1)) * 2 - 1) * half(s), k = j * KW + i, o = 4 * k;
        ink[o] = byte(0.5 + (fr[k] = hi_(s, l)) / REACH); ink[o + 1] = byte(0.5 + (fb[k] = sumi_(s, l)) / REACH); ink[o + 2] = byte(haze_(s, l));
    }
    // (the fourth: does the nearest coast run across the rows, 1, there a patch ends in whole scales, or along them, 0, there the coast itself is drawn)
    for (let j = 0; j < KH; j++) for (let i = 0; i < KW; i++) {
        const k = j * KW + i, f = Math.abs(fr[k]) < Math.abs(fb[k]) ? fr : fb, at = (x, y) => f[Math.min(KH - 1, Math.max(0, y)) * KW + Math.min(KW - 1, Math.max(0, x))], gi = at(i + 1, j) - at(i - 1, j), gr = at(i, j + 1) - at(i, j - 1), c = Math.min(1, Math.max(0, (Math.abs(gi) / Math.max(1e-9, Math.hypot(gi, gr)) - 0.45) / 0.40));
        ink[4 * k + 3] = byte(c * c * (3 - 2 * c));
    }
    const num = new Float32Array(NUMBERS * 4), put = (k, ...v) => num.set(v, 4 * k), c = (h) => (Array.isArray(h) ? h : lin(h));
    // no two of one colour are of one tone: a little lighter or deeper, a little redder or greener (own.tone: how much, 0 .. 1)
    const T = B.tone ?? (B.red || B.black ? 0.35 : 1), t1 = 1 + 0.16 * T * r.bell(), t2 = 0.10 * T * r.bell(), hue = [t1 * (1 + t2), t1, t1 * (1 - 1.6 * t2)], tint = (h, k = 1) => c(h).map((v, i) => Math.min(0.93, v * (1 + k * (hue[i] - 1))));
    put(0, ...tint(B.ground, B.ground === WHITE ? 0.25 : 1), B.metal); put(1, ...tint(B.hi), B.gin); put(2, ...c(B.sumi), B.bare); put(3, ...tint(B.window), B.on);
    put(4, B.onHi, B.from, B.to, B.net); put(5, ...c(B.belly), B.bellyIs); put(6, ...tint(B.head, B.ground === WHITE ? 0.25 : 1), B.headIs); put(7, ...c(B.fin), B.headAlone ? 1 : 0);
    put(8, B.base, B.rays, r(0, 64), B.sashi ?? 1); put(9, ...c(B.ring), B.blush ?? 1); put(10, B.loud, B.wide ?? 1, B.soft ?? 0, 0);
    return { kind, seed, scales, head, ink, numbers: num, weight: 0.75 + 0.5 * r(), size: 0.9 + 0.2 * r() };
}
