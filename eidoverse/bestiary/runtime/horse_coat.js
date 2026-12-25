// horse_coat.js: EVERY COAT A HORSE CAN WEAR, AS NUMBERS WHILE HE WEARS IT: bay, dark bay, black, chestnut, flaxen chestnut, palomino, buckskin, dun, dapple grey, white grey, bay roan, blue roan, pinto, and white
// marks over any of them, out of ONE set of pages. Made after the cat's (cat_coat.js): the same door, the same two stages, the same hair that throws its own dice.
//
//   const fur = await horseCoat(gltf, { path: '.../coats/', coat: 'palomino', face: .6, hind: .34 });        before the materials are dressed (bestiary.js create: opts.fur)
//   horse.fur({ coat: 'black' });   horse.fur({ marks: ['star', 'socks'] });   horse.fur({ grey: .8 });         any time later: both colour pages are mixed anew, in strips over some frames when `steps` > 1
//
// THE NUMBERS (a coat's name sets all of them, a number given beside it wins)
//   colours  body, deep, pale (his three tones: middle, dark along the back, gold in flank and folds), points and burnt (legs, ear rims; burnt by the sun), mane (mane, forelock, tail), muzzle, skin, hoof, white, pink, pale_hoof, silver
//   point    1 black legs of their own colour .. 0 legs as the body      stripe  a dun's line down the back, shoulder bar and leg bars      mask  how much darker his face is
//   grey     the share of white hairs, 0 a foal .. 1 an old white horse; dapple  how far they stand in rings; lag  how much later legs and mane turn      roan  white hairs from the first day, none on head and legs
//   face     .21 a star, .42 a strip, .6 a blaze, .9 a bald face         fore, hind  .14 the coronet, .32 socks, .7 stockings (both legs of a pair share their texels: they are alike)       pinto  the share of him that is white
//   eye      what the iris is multiplied with
// UNDER A WHITE MARK the skin is pink, and the hoof below a white coronet is pale.
//
// THE PAGES beside the glb (read once, nothing of them stays on the graphics card): coat.json and for every skin page five pictures of 512 (shade, skin, white, marks, lie) and one of 2048 (hair).
// Eyes, teeth, tongue and wet rims are left as the file has them. The mixed page takes the place of the glTF material's map: painted skin and every card rooted on it change
// together, nothing is added to a frame.
const THREE = globalThis.THREE;
const LIN = Float32Array.from({ length: 256 }, (_, i) => { const c = i / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; });
const SRGB = Uint8Array.from({ length: 4097 }, (_, i) => { const x = (i / 4096) ** 2; return Math.round(255 * (x <= 0.0031308 ? x * 12.92 : 1.055 * x ** (1 / 2.4) - 0.055)); });      // (asked with the square root: black hair needs its steps)
const st = (x) => { const t = x < 0 ? 0 : x > 1 ? 1 : x; return t * t * (3 - 2 * t); };
const cl = (x, a, b) => (x < a ? a : x > b ? b : x);

async function pixels(url) {
    if (typeof globalThis.loadImageTexture === 'function') {
        const t = await globalThis.loadImageTexture(Deno.readFileSync(url), { flipY: false });
        return { w: t.image.width, h: t.image.height, d: t.image.data };
    }
    const img = await createImageBitmap(await (await fetch(url)).blob(), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
    return canvasPixels(img);
}
function canvasPixels(img) {
    const c = new OffscreenCanvas(img.width, img.height), x = c.getContext('2d', { willReadFrequently: true });
    x.drawImage(img, 0, 0);
    return { w: img.width, h: img.height, d: x.getImageData(0, 0, img.width, img.height).data };
}

function lower(m, i) {                                                               // mip i from the one above it
    const a = m[i - 1], b = m[i];
    for (let y = 0; y < b.height; y++) for (let x = 0; x < b.width; x++) for (let c = 0; c < 4; c++) {
        const p = Math.min(a.height - 1, 2 * y) * a.width, q = Math.min(a.height - 1, 2 * y + 1) * a.width, l = Math.min(a.width - 1, 2 * x), r = Math.min(a.width - 1, 2 * x + 1);
        b.data[4 * (y * b.width + x) + c] = (a.data[4 * (p + l) + c] + a.data[4 * (p + r) + c] + a.data[4 * (q + l) + c] + a.data[4 * (q + r) + c] + 2) >> 2;
    }
}

const NQ = 13;                  // what the first stage writes for every small texel: body 0..2, points 3..5, ink 6, mane 7, muzzle 8, white hairs' share 9, how far inside a white mark 10, horn 11, pale horn 12

export async function horseCoat(gltf, o) {
    const text = async (f) => (typeof Deno !== 'undefined' ? Deno.readTextFileSync(f) : await (await fetch(f)).text());
    const book = JSON.parse(await text(o.path + 'coat.json'));
    const pages = [], seen = new Set(), mats = [];
    gltf.scene.traverse((x) => { if (x.isMesh && !seen.has(x.material)) { seen.add(x.material); mats.push(x.material); } });
    for (const p of book.pages) {
        const mat = mats.find((m) => m.name === p.material);
        if (!mat) continue;
        const S = {};
        for (const k of book.layers) S[k] = await pixels(`${o.path}${k}_${p.page}.png`);
        const H = await pixels(`${o.path}hair_${p.page}.jpg`), w = H.w, h = H.h, mips = [], old = mat.map;
        const own = old.image?.data ? { d: old.image.data } : canvasPixels(old.image);             // his own page: what is neither hair nor horn is copied from it
        for (let W = w, Q = h; ; W = Math.max(1, W >> 1), Q = Math.max(1, Q >> 1)) { mips.push({ data: new Uint8Array(W * Q * 4), width: W, height: Q }); if (W === 1 && Q === 1) break; }
        const t = new THREE.DataTexture(mips[0].data, w, h, THREE.RGBAFormat, THREE.UnsignedByteType);
        t.mipmaps = mips; t.generateMipmaps = false; t.colorSpace = THREE.SRGBColorSpace; t.flipY = false;
        t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 16;
        t.wrapS = old.wrapS; t.wrapT = old.wrapT; t.channel = old.channel;
        gltf.scene.traverse((q) => { if (q.isMesh && q.material?.map === old && q.material !== mat) q.material.map = t; });      // (a stag's antlers wear the head's page: whoever shares it goes along)
        mat.map = t;
        pages.push({ ...p, S, H, own: own.d, w, h, m: S.shade.w, Q: new Float32Array(S.shade.w * S.shade.h * NQ), mips, t });
    }
    let now = { ...book.base };

    // ---- first stage, 512 a side: the colours and shares of this coat at every place
    function plan(P, n) {
        const { S, Q, m } = P, D = (p, i) => p.d[i] / 255;
        const pf = st((n.fore - 0.06) / 0.08), ph = st((n.hind - 0.06) / 0.08);
        for (let i = 0; i < m * m; i++) {
            const j = 4 * i, q = NQ * i, t = 2 * D(S.shade, j) - 1, ink = D(S.shade, j + 1), mane = D(S.shade, j + 2), muz = D(S.skin, j), burn = cl(0.5 + 0.9 * t, 0, 1);
            const line = cl(D(S.marks, j + 2) * n.stripe, 0, 1), face = n.mask * (1 - st((D(S.white, j) - 0.95) / 0.05));
            for (let k = 0; k < 3; k++) {
                let v = t < 0 ? n.body[k] + (n.deep[k] - n.body[k]) * -t : n.body[k] + (n.pale[k] - n.body[k]) * t;
                v += (n.stripes[k] - v) * line;
                Q[q + k] = v + (n.deep[k] - v) * face;
                Q[q + 3 + k] = n.points[k] + (n.burnt[k] - n.points[k]) * burn;
            }
            const dark = Math.max(ink, 0.85 * mane), dv = 2 * D(S.marks, j + 1) - 1;
            Q[q + 6] = ink; Q[q + 7] = mane; Q[q + 8] = muz;
            Q[q + 9] = n.roan || n.grey ? n.roan * D(S.skin, j + 2) * (1 - 0.9 * mane) + n.grey * (1 - n.lag * dark) * (1 - 0.55 * muz) - n.dapple * dv * (1 - dark) : 0;
            const of = D(S.white, j + 1), oh = D(S.white, j + 2);
            Q[q + 10] = Math.max(n.face > 0 ? n.face - D(S.white, j) : -1, n.fore > 0 ? n.fore - of : -1, n.hind > 0 ? n.hind - oh : -1, n.pinto > 0 ? 0.5 * (n.pinto - D(S.marks, j)) : -1);      // (a pinto's patch ends in two fingers of mixed hairs, a sock in one)
            Q[q + 11] = D(S.skin, j + 1); Q[q + 12] = of < 0.5 ? pf : ph;
        }
        P.n = n;
    }

    // ---- second stage, 2048 a side: hair by hair, rows y0 .. y1
    const LIGHT = Float32Array.from({ length: 256 }, (_, i) => 2 ** (i / 255 * 5 - 3)), LESS = Float32Array.from(LIGHT, (v) => v ** 0.55);
    const hard = (m, pen) => st((m + 1.6 * m * (1 - m) * (1 - 2 * pen) - 0.06) / 0.88);          // (where two tones meet, dark hairs and light ones stand between one another)
    function mix(P, y0, y1) {
        const { S, H, Q, w, m, n, own } = P, out = P.mips[0].data, k = m / w, L = S.lie.d, hd = H.d, reach = book.reach / 127.5, mixed = n.roan > 0 || n.grey > 0, V = new Float32Array(NQ);
        const ex = book.eye.page === P.page ? book.eye.at[0] * w : -1e9, ey = book.eye.at[1] * P.h, er = (book.eye.r * w) ** 2;
        for (let y = y0; y < y1; y++) for (let x = 0; x < w; x++) {
            const h = 4 * (y * w + x), a = hd[h + 1] / 255, u = cl((x + 0.5) * k - 0.5, 0, m - 1.001), v = cl((y + 0.5) * k - 0.5, 0, m - 1.001), i0 = NQ * (Math.round(v) * m + Math.round(u)), horn = Q[i0 + 11] > 0.5;
            if (a < 0.01 && !horn) {
                const e = (x + 0.5 - ex) ** 2 + (y + 0.5 - ey) ** 2 < er;
                for (let c = 0; c < 3; c++) out[h + c] = e ? SRGB[Math.min(4096, Math.sqrt(LIN[own[h + c]] * n.eye[c]) * 4096 + 0.5) | 0] : own[h + c];
                out[h + 3] = 255;
                continue;
            }
            const g = LIGHT[hd[h]];
            let r = 0, gr = 0, b = 0;
            if (horn) {
                const p = Q[i0 + 12];
                r = (n.hoof[0] + (n.pale_hoof[0] - n.hoof[0]) * p) * g; gr = (n.hoof[1] + (n.pale_hoof[1] - n.hoof[1]) * p) * g; b = (n.hoof[2] + (n.pale_hoof[2] - n.hoof[2]) * p) * g;
            } else {
                const pen = cl(0.5 + (g - 1) * 1.7, 0, 1), rr = reach * (0.6 - pen), l = 4 * ((v | 0) * m + (u | 0));
                // the place this hair is rooted in decides what colour it is: a mark's edge is dragged along the hair
                const ru = cl(u + (L[l] - 127.5) * rr, 0, m - 1.001), rv = cl(v + (L[l + 1] - 127.5) * rr, 0, m - 1.001), x_ = ru | 0, y_ = rv | 0, fx = ru - x_, fy = rv - y_;
                const q0 = NQ * (y_ * m + x_), q1 = q0 + NQ, q2 = q0 + NQ * m, q3 = q2 + NQ, c0 = (1 - fx) * (1 - fy), c1 = fx * (1 - fy), c2 = (1 - fx) * fy, c3 = fx * fy;
                for (let c = 0; c < 11; c++) V[c] = Q[q0 + c] * c0 + Q[q1 + c] * c1 + Q[q2 + c] * c2 + Q[q3 + c] * c3;
                const k1 = V[6] > 0.004 ? hard(V[6], pen) * n.point : 0, k2 = V[7] > 0.004 ? hard(V[7], pen) : 0, z = V[8];
                let wh = 0;
                if (mixed && V[9] > 0) { const s = Math.min(1, V[9]); wh = cl(s + (pen - 0.5) * 0.55 * Math.min(1, 4 * s * (1 - s) + 0.15), 0, 1); }       // (a texel is ten hairs: their mean leans to white or dark, it is seldom one or the other)
                const W = V[10] > -0.1 ? st(V[10] / 0.055 + 0.5 + (pen - 0.5) * 0.8) : 0, light = W > 0 ? g + (LESS[hd[h]] - g) * W : g, s = hd[h + 2] / 127.5;
                for (let c = 0; c < 3; c++) {
                    let q = V[c] + (V[3 + c] - V[c]) * k1;
                    q += (n.mane[c] - q) * k2;
                    q += (n.muzzle[c] - q) * z;
                    q += (n.silver[c] - q) * wh;
                    q += (n.white[c] - q) * W;
                    const skin = n.skin[c] * (1 + 0.9 * z), f = q * light * a + (skin + (n.pink[c] - skin) * W) * s * (1 - a);
                    if (c === 0) r = f; else if (c === 1) gr = f; else b = f;
                }
            }
            out[h] = SRGB[Math.min(4096, Math.sqrt(r) * 4096 + 0.5) | 0]; out[h + 1] = SRGB[Math.min(4096, Math.sqrt(gr) * 4096 + 0.5) | 0]; out[h + 2] = SRGB[Math.min(4096, Math.sqrt(b) * 4096 + 0.5) | 0]; out[h + 3] = 255;
        }
    }

    let job = 0;
    function wear(n = {}) {
        if (typeof n === 'string') n = { coat: n };                                             // (fur('black') as in create({ fur: 'black' }))
        if (n.coat !== undefined) {
            if (!book.coats[n.coat]) throw new Error(`horse_coat: no coat '${n.coat}'; there are ${Object.keys(book.coats).join(', ')}`);
            now = { ...book.base, ...book.coats[n.coat], coat: n.coat };
        }
        for (const m of n.marks || []) { if (!book.marks[m]) throw new Error(`horse_coat: no mark '${m}'; there are ${Object.keys(book.marks).join(', ')}`); Object.assign(now, book.marks[m]); }
        for (const k of Object.keys(book.base)) if (typeof n[k] === typeof book.base[k]) now[k] = n[k];
        const steps = n.steps || 1, my = ++job, num = { ...now };
        const part = (P, s) => {
            if (s === 0) plan(P, num);
            mix(P, Math.floor(P.h * s / steps), Math.floor(P.h * (s + 1) / steps));
            if (s === steps - 1) { for (let i = 1; i < P.mips.length; i++) lower(P.mips, i); P.t.needsUpdate = true; }
        };
        wear.now = num;
        if (steps === 1) { for (const P of pages) part(P, 0); return num; }
        let i = 0;
        const go = () => { if (my !== job) return; part(pages[(i / steps) | 0], i % steps); if (++i < steps * pages.length) (globalThis.requestAnimationFrame || ((f) => setTimeout(f, 0)))(go); };
        go();
        return num;
    }
    const t0 = performance.now();
    wear({ ...o, steps: 1 });
    console.log(`[coat of numbers] horse, ${now.coat || 'bay'}: ${pages.length} pages mixed in ${Math.round(performance.now() - t0)} ms`);
    wear.names = Object.keys(book.coats);
    wear.marks = Object.keys(book.marks);
    return wear;
}
