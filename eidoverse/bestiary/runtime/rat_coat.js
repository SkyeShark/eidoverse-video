// rat_coat.js: EVERY COLOUR A RAT COMES IN, AS NUMBERS, over ONE set of maps: wild brown, black, pale grey, white with dark eyes, hooded, and all that lies between.
//
//   const fur = await ratCoat(gltf, { path: '.../brown_rat_places.png', coat: 'hooded' });      before the materials are dressed (bestiary.js create: opts.fur)
//   rat.fur({ coat: 'black' });   rat.fur({ white: 0.3 });   rat.fur({ coat: 'wild' });          any time later: the page is mixed anew
//
// A ROW: { back, flank, belly: the hair's colours (sRGB 0..255), or null: the page's own;  keep: how much of the painted contrast between single hairs stays (1 all, 0 none);  white: the share of him that is white, spreading from the feet and the belly up, the hood last;
//          skin: what the bare parts are multiplied with (feet, ears, nose), tail: the same for the tail;  tip: colour and strength of the ends of the hair cards' strands (the page's own are pale ochre over a dark under fur);  whisk: whiskers and guard hairs (pale 1 .. 0 as painted);  eye: { pupil, colour } for animal_eye.js }
// THE PLACES (one small picture beside the glb, 512): R how high up the flank (0 belly .. 1 spine), G in which order white takes him (0 first), B bare parts (0 hair, .5 feet, ears, nose, 1 tail).
// The mixed page takes the place of the glb's own: painted skin and every hair card rooted on it change together.
const THREE = globalThis.THREE;
const LIN = Float32Array.from({ length: 256 }, (_, i) => { const c = i / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; });
const SRGB = Uint8Array.from({ length: 4097 }, (_, i) => { const x = (i / 4096) ** 2; return Math.round(255 * (x <= 0.0031308 ? x * 12.92 : 1.055 * x ** (1 / 2.4) - 0.055)); });
const lum = (r, g, b) => 0.30 * r + 0.59 * g + 0.11 * b, cl = (x, a, b) => (x < a ? a : x > b ? b : x), st = (x) => { const t = cl(x, 0, 1); return t * t * (3 - 2 * t); };
const lin3 = (c) => c.map((v) => LIN[Math.round(cl(v, 0, 255))]);

export const COATS = {
    wild: { back: null, flank: null, belly: null, keep: 1, white: 0, skin: [1, 1, 1], tail: [1, 1, 1], tip: null, whisk: 0 },
    black: { back: [41, 36, 34], flank: [50, 43, 40], belly: [70, 62, 57], keep: 0.42, white: 0, skin: [0.66, 0.60, 0.60], tail: [0.52, 0.50, 0.52], tip: [30, 25, 24, 0.40], whisk: 0 },
    grey: { back: [138, 137, 141], flank: [158, 157, 159], belly: [206, 204, 201], keep: 0.32, white: 0, skin: [1.02, 0.98, 0.99], tail: [1.12, 1.06, 1.06], tip: [192, 192, 197, 0.42], whisk: 0.7 },
    white: { back: [214, 208, 196], flank: [219, 213, 202], belly: [224, 220, 211], keep: 0.20, white: 1, skin: [1.30, 1.13, 1.08], tail: [1.90, 1.52, 1.46], tip: [216, 210, 198, 0.0], whisk: 1 },
    hooded: { back: [43, 37, 35], flank: [52, 45, 41], belly: [60, 52, 48], keep: 0.42, white: 0.50, skin: [1.16, 1.03, 1.00], tail: [1.62, 1.36, 1.32], tip: [30, 25, 24, 0.40], whisk: 0.6, hoodPins: 0 },
};
const WHITE = [219, 213, 203];

async function pixels(src) {
    // a file, or a texture the loader has already read
    if (typeof src === 'string') {
        if (typeof globalThis.loadImageTexture === 'function' && typeof Deno !== 'undefined') { const t = await globalThis.loadImageTexture(Deno.readFileSync(src), { flipY: false }); return { w: t.image.width, h: t.image.height, d: t.image.data }; }
        src = await createImageBitmap(await (await fetch(src)).blob(), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
    }
    if (src.data) return { w: src.width, h: src.height, d: src.data };
    const c = new OffscreenCanvas(src.width, src.height), x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(src, 0, 0); return { w: src.width, h: src.height, d: x.getImageData(0, 0, src.width, src.height).data };
}
function lower(m, i) {
    const a = m[i - 1], b = m[i];
    for (let y = 0; y < b.height; y++) for (let x = 0; x < b.width; x++) for (let c = 0; c < 4; c++) { const p = Math.min(a.height - 1, 2 * y) * a.width, q = Math.min(a.height - 1, 2 * y + 1) * a.width, l = Math.min(a.width - 1, 2 * x), r = Math.min(a.width - 1, 2 * x + 1); b.data[4 * (y * b.width + x) + c] = (a.data[4 * (p + l) + c] + a.data[4 * (p + r) + c] + a.data[4 * (q + l) + c] + a.data[4 * (q + r) + c] + 2) >> 2; }
}

export async function ratCoat(gltf, o = {}) {
    let mat = null; gltf.scene.traverse((x) => { if (x.isMesh && !mat && x.material.map && !/eye/.test(x.material.name)) mat = x.material; });
    if (!mat) return null;
    const base = await pixels(mat.map.image), pack = await pixels((mat.roughnessMap || mat.metalnessMap || mat.aoMap).image), pl = await pixels(o.path), w = base.w, h = base.h, m = pl.w, n = w * h, mips = [];
    for (let W = w, Q = h; ; W = Math.max(1, W >> 1), Q = Math.max(1, Q >> 1)) { mips.push({ data: new Uint8Array(W * Q * 4), width: W, height: Q }); if (W === 1 && Q === 1) break; }
    const old = mat.map, t = new THREE.DataTexture(mips[0].data, w, h, THREE.RGBAFormat, THREE.UnsignedByteType);
    t.mipmaps = mips; t.generateMipmaps = false; t.colorSpace = THREE.SRGBColorSpace; t.flipY = old.flipY; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 16; t.wrapS = old.wrapS; t.wrapT = old.wrapT; t.channel = old.channel; mat.map = t;
    // how light the hair is on the average round every place (32 texels a side of the page's finest level), only where hair grows
    const B = 32, bw = w / B, bh = h / B, Lm = new Float32Array(bw * bh), Wt = new Float32Array(bw * bh), pk = pack.w / w;
    for (let y = 0; y < h; y += 2) for (let x = 0; x < w; x += 2) { const i = 4 * (y * w + x), j = 4 * (((y * pk) | 0) * pack.w + ((x * pk) | 0)), a = pack.d[j + 2] / 255, b = ((y / B) | 0) * bw + ((x / B) | 0); Lm[b] += a * lum(LIN[base.d[i]], LIN[base.d[i + 1]], LIN[base.d[i + 2]]); Wt[b] += a; }
    for (let i = 0; i < Lm.length; i++) Lm[i] = Wt[i] > 2 ? Lm[i] / Wt[i] : 0;
    const mean = (u, v) => { const x = cl(u / B - 0.5, 0, bw - 1.001), y = cl(v / B - 0.5, 0, bh - 1.001), x0 = x | 0, y0 = y | 0, fx = x - x0, fy = y - y0; let s = 0, k = 0; for (const [i, q] of [[y0 * bw + x0, (1 - fx) * (1 - fy)], [y0 * bw + x0 + 1, fx * (1 - fy)], [(y0 + 1) * bw + x0, (1 - fx) * fy], [(y0 + 1) * bw + x0 + 1, fx * fy]]) if (Lm[i] > 0) { s += Lm[i] * q; k += q; } return k > 0 ? s / k : 0.12; };
    let now = null;
    function wear(q = {}) {
        if (typeof q === 'string') q = { coat: q };                                             // (fur('black') as in create({ fur: 'black' }))
        const name = q.coat ?? now?.coat ?? 'wild'; if (!COATS[name]) throw new Error(`rat_coat: no coat '${name}'; there are ${Object.keys(COATS).join(', ')}`);
        const C = { ...COATS[name], ...(q.coat ? {} : now || {}), ...q, coat: name }; now = C;
        const out = mips[0].data, own = !C.back, bk = own ? null : lin3(C.back), fl = own ? null : lin3(C.flank), be = own ? null : lin3(C.belly), wh = lin3(WHITE), s = m / w;
        for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
            const i = 4 * (y * w + x), j = 4 * (((y * pk) | 0) * pack.w + ((x * pk) | 0)), p = 4 * (((y * s) | 0) * m + ((x * s) | 0)), r = LIN[base.d[i]], g = LIN[base.d[i + 1]], b = LIN[base.d[i + 2]], v = pl.d[p] / 255, ord = pl.d[p + 1] / 255, bare = pl.d[p + 2] / 255, hair = pack.d[j + 2] / 255;
            let R = r, G = g, Bb = b;
            if (hair > 0.02 && (!own || C.white > 0)) {
                const l = lum(r, g, b), k = cl(l / Math.max(mean(x, y), 1e-3), 0.12, 3.2); let hr, hg, hb;
                if (own) { hr = r; hg = g; hb = b; } else {
                    const a = st((v - 0.10) / 0.40), c = st((v - 0.55) / 0.35), z = Math.pow(C.white >= 1 ? Math.max(k, 0.45) : k, C.keep); hr = (be[0] + (fl[0] - be[0]) * a) * (1 - c) + bk[0] * c; hg = (be[1] + (fl[1] - be[1]) * a) * (1 - c) + bk[1] * c; hb = (be[2] + (fl[2] - be[2]) * a) * (1 - c) + bk[2] * c; hr *= z; hg *= z; hb *= z;
                }
                if (C.white > 0) { const u = C.white >= 1 ? 1 : st((C.white * 1.02 - 0.01 - ord - 0.030 * (k - 1)) / 0.022 + 0.5), z = Math.pow(Math.max(k, 0.45), 0.22); hr += (wh[0] * z - hr) * u; hg += (wh[1] * z - hg) * u; hb += (wh[2] * z - hb) * u; }
                R += (hr - r) * hair; G += (hg - g) * hair; Bb += (hb - b) * hair;
            }
            if (hair < 0.98 && bare > 0.02) { const f = (1 - hair) * st(bare * 2.2), a = st(bare * 2 - 1); R *= 1 + (C.skin[0] * (1 - a) + C.tail[0] * a - 1) * f; G *= 1 + (C.skin[1] * (1 - a) + C.tail[1] * a - 1) * f; Bb *= 1 + (C.skin[2] * (1 - a) + C.tail[2] * a - 1) * f; }
            out[i] = SRGB[Math.min(4096, Math.sqrt(R) * 4096 + 0.5) | 0]; out[i + 1] = SRGB[Math.min(4096, Math.sqrt(G) * 4096 + 0.5) | 0]; out[i + 2] = SRGB[Math.min(4096, Math.sqrt(Bb) * 4096 + 0.5) | 0]; out[i + 3] = 255;
        }
        // whiskers and guard hairs wear three small fields of the page (extras.bestiary.pins: x0, y0, x1, y1 in shares of the page, one after the other: pale; black, guard hairs of head and hood; dark at the root; black, guard hairs of the rest)
        const P = gltf.userData?.bestiary?.pins ?? gltf.scene.userData?.bestiary?.pins; wear.pins = P;
        if (P) for (const [f, dark, w_] of [[P[1], 1, C.hoodPins ?? C.whisk], [P[2], 0, C.whisk], ...(P[3] ? [[P[3], 1, C.white > 0.45 ? 1 : C.whisk]] : [])]) for (let y = Math.floor(f[1] * h); y < Math.ceil(f[3] * h); y++) for (let x = Math.floor(f[0] * w); x < Math.ceil(f[2] * w); x++) { const i = 4 * (y * w + x), to = dark && name === 'black' ? [20, 17, 17] : WHITE; for (let c = 0; c < 3; c++) out[i + c] = Math.round(out[i + c] + (to[c] - out[i + c]) * (dark && name === 'black' ? 1 : w_)); }
        for (let i = 1; i < mips.length; i++) lower(mips, i);
        t.needsUpdate = true; wear.now = C; wear.dress(); return C;
    }
    // the hairs' ends: the coat file's small picture of the tips, recoloured in place
    let tips = null; wear.tips = (texs) => { tips = Object.values(texs || {}).filter((x) => x?.image?.data).map((x) => ({ x, L: x.mipmaps?.length ? x.mipmaps : [x.image], d: Uint8Array.from((x.mipmaps?.[0] ?? x.image).data) })); wear.dress(); };
    wear.dress = () => {
        if (!tips || !now) return; const T = now.tip, whiteAt = now.white;
        for (const { x, L, d } of tips) { const e = L[0].data, W = L[0].width, H = L[0].height; for (let y = 0; y < H; y++) for (let u = 0; u < W; u++) { const i = 4 * (y * W + u), p = 4 * (((y * m / H) | 0) * m + ((u * m / W) | 0)), ww = whiteAt >= 1 ? 1 : whiteAt > 0 ? st((whiteAt - pl.d[p + 1] / 255) / 0.03 + 0.5) : 0; for (let c = 0; c < 3; c++) e[i + c] = T ? T[c] : d[i + c]; e[i + 3] = (T ? Math.min(255, d[i + 3] * T[3] * 1.6) : d[i + 3]) * (1 - ww); } if (x.image.data !== e) x.image.data.set(e); for (let i = 1; i < L.length; i++) lower(L, i); x.needsUpdate = true; }                  // (the harness makes the smaller copies itself, and the cards read the third of them: they are made anew too)
    };
    const t0 = globalThis.performance.now(); wear({ coat: 'wild', ...Object.fromEntries(Object.entries(o).filter(([k]) => k !== 'path')) });
    console.log(`[coat of numbers] ${now.coat}: a page of ${w} mixed in ${Math.round(globalThis.performance.now() - t0)} ms`);
    wear.names = Object.keys(COATS); return wear;
}
