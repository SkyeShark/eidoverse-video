// tone_coat.js: A PAINTED ANIMAL IN OTHER COATS WHILE HE RUNS. His pages hold every hair with its own lightness; another coat changes only what is broad (which place has which tone), never the hairs. So a coat is one
// small picture a page: how much lighter, darker, redder each place is than he was painted (log2, `range` either way, 128 = as painted). 0.3 MB a coat on the disk, nothing added to a frame: the mixed page takes the place of the glTF
// material's map, so painted skin and every card rooted on it change together.
//
//   const fur = await toneCoat(gltf, { path: '.../coats/', coat: 'wet' });       before the materials are dressed (bestiary.js create: opts.fur; a species' row says fur: { path, kind: 'tones' })
//   stag.fur({ coat: 'summer' });                                                any time later
//   stag.fur({ coat: 'summer', much: .5 });                                      half way there (he changes his coat in May and in September)
// contrast (a coat's own number): how much farther than painted the hairs stand from the mean of their place: 1.25 wet, .85 bleached by the sun.
const THREE = globalThis.THREE;
const LIN = Float32Array.from({ length: 256 }, (_, i) => { const c = i / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; });
const SRGB = Uint8Array.from({ length: 4097 }, (_, i) => { const x = (i / 4096) ** 2; return Math.round(255 * (x <= 0.0031308 ? x * 12.92 : 1.055 * x ** (1 / 2.4) - 0.055)); });
const cl = (x, a, b) => (x < a ? a : x > b ? b : x);

function canvasPixels(img) {
    const c = new OffscreenCanvas(img.width, img.height), x = c.getContext('2d', { willReadFrequently: true });
    x.drawImage(img, 0, 0);
    return { w: img.width, h: img.height, d: x.getImageData(0, 0, img.width, img.height).data };
}
async function pixels(url) {
    if (typeof globalThis.loadImageTexture === 'function') {
        const t = await globalThis.loadImageTexture(Deno.readFileSync(url), { flipY: false });
        return { w: t.image.width, h: t.image.height, d: t.image.data };
    }
    return canvasPixels(await createImageBitmap(await (await fetch(url)).blob(), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }));
}
function lower(m, i) {                                                               // mip i from the one above it
    const a = m[i - 1], b = m[i];
    for (let y = 0; y < b.height; y++) for (let x = 0; x < b.width; x++) for (let c = 0; c < 4; c++) {
        const p = Math.min(a.height - 1, 2 * y) * a.width, q = Math.min(a.height - 1, 2 * y + 1) * a.width, l = Math.min(a.width - 1, 2 * x), r = Math.min(a.width - 1, 2 * x + 1);
        b.data[4 * (y * b.width + x) + c] = (a.data[4 * (p + l) + c] + a.data[4 * (p + r) + c] + a.data[4 * (q + l) + c] + a.data[4 * (q + r) + c] + 2) >> 2;
    }
}

export async function toneCoat(gltf, o) {
    const text = async (f) => (typeof Deno !== 'undefined' ? Deno.readTextFileSync(f) : await (await fetch(f)).text());
    const book = JSON.parse(await text(o.path + 'coat.json')), read = new Map(), pages = [], mats = new Set();
    gltf.scene.traverse((x) => { if (x.isMesh) mats.add(x.material); });
    for (const p of book.pages) {
        const mat = [...mats].find((m) => m.name === p.material);
        if (!mat?.map) continue;
        const old = mat.map, own = old.image?.data ? { d: old.image.data, w: old.image.width, h: old.image.height } : canvasPixels(old.image), { w, h } = own, mips = [];
        for (let W = w, Q = h; ; W = Math.max(1, W >> 1), Q = Math.max(1, Q >> 1)) { mips.push({ data: new Uint8Array(W * Q * 4), width: W, height: Q }); if (W === 1 && Q === 1) break; }
        const t = new THREE.DataTexture(mips[0].data, w, h, THREE.RGBAFormat, THREE.UnsignedByteType);
        t.mipmaps = mips; t.generateMipmaps = false; t.colorSpace = THREE.SRGBColorSpace; t.flipY = false;
        t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 16;
        t.wrapS = old.wrapS; t.wrapT = old.wrapT; t.channel = old.channel;
        gltf.scene.traverse((q) => { if (q.isMesh && q.material?.map === old && q.material !== mat) q.material.map = t; });      // (his antlers wear the head's page: whoever shares it goes along)
        mat.map = t;
        pages.push({ ...p, own: own.d, w, h, mips, t, mean: null });
    }
    // the lightness of a place without its hairs: the page a quarter of its size (asked for only by a coat with a contrast)
    function mean(P) {
        const s = 4, m = P.w / s, a = new Float32Array(m * (P.h / s));
        for (let y = 0; y < P.h; y++) for (let x = 0; x < P.w; x++) { const i = 4 * (y * P.w + x); a[((y / s) | 0) * m + ((x / s) | 0)] += LIN[P.own[i]] + LIN[P.own[i + 1]] + LIN[P.own[i + 2]]; }
        for (let i = 0; i < a.length; i++) a[i] /= 3 * s * s;
        return { a, m };
    }
    async function wear(n = {}) {
        if (typeof n === 'string') n = { coat: n };                                             // (fur('black') as in create({ fur: 'black' }))
        const coat = n.coat ?? book.own, c = book.coats[coat], much = n.much ?? 1;
        if (!c) throw new Error(`tone_coat: no coat '${coat}'; there are ${Object.keys(book.coats).join(', ')}`);
        for (const P of pages) {
            const out = P.mips[0].data;
            if (coat === book.own || much <= 0) out.set(P.own.subarray(0, out.length));
            else {
                const f = `${o.path}${coat}_${P.page}.png`;
                if (!read.has(f)) read.set(f, await pixels(f));
                const R = read.get(f), m = R.w, k = m / P.w, e = much * book.range / 127, g = ((c.contrast ?? 1) - 1) * much, M = g ? (P.mean ??= mean(P)) : null;
                for (let y = 0; y < P.h; y++) {
                    const v = cl((y + 0.5) * k - 0.5, 0, m - 1.001), y0 = v | 0, fy = v - y0;
                    for (let x = 0; x < P.w; x++) {
                        const u = cl((x + 0.5) * k - 0.5, 0, m - 1.001), x0 = u | 0, fx = u - x0, i = 4 * (y * P.w + x), a = 4 * (y0 * m + x0), b = a + 4 * m;
                        let s = 1;
                        if (M) { const l = (LIN[P.own[i]] + LIN[P.own[i + 1]] + LIN[P.own[i + 2]]) / 3; s = (Math.max(l, 1e-4) / Math.max(M.a[(y >> 2) * M.m + (x >> 2)], 1e-4)) ** g; }
                        for (let q = 0; q < 3; q++) {
                            const r = (R.d[a + q] * (1 - fx) + R.d[a + 4 + q] * fx) * (1 - fy) + (R.d[b + q] * (1 - fx) + R.d[b + 4 + q] * fx) * fy - 128;
                            // (a place that keeps its tone keeps it to the bit: eyes, teeth, wet skin, hoofs, antlers)
                            out[i + q] = Math.abs(r) < 0.5 && !M ? P.own[i + q] : SRGB[Math.min(4096, Math.sqrt(LIN[P.own[i + q]] * 2 ** (r * e) * (Math.abs(r) < 0.5 ? 1 : s)) * 4096 + 0.5) | 0];
                        }
                        out[i + 3] = 255;
                    }
                }
            }
            for (let i = 1; i < P.mips.length; i++) lower(P.mips, i);
            P.t.needsUpdate = true;
        }
        wear.now = { coat, much };
        return wear.now;
    }
    const t0 = performance.now();
    await wear(o);
    console.log(`[coat of tones] ${wear.now.coat}: ${pages.length} pages in ${Math.round(performance.now() - t0)} ms`);
    wear.names = Object.keys(book.coats);
    return wear;
}
