// wolf_coat.js: EVERY COAT A WOLF CAN WEAR, AS NUMBERS WHILE HE WEARS IT: grey, rust, dark, black, white and what lies between, out of ONE set of pages. Made after the horse's (horse_coat.js) and the cat's: the same door,
// the same two stages.
//
//   const fur = await wolfCoat(gltf, { path: '.../coats/', coat: 'black' });          before the materials are dressed (bestiary.js create: opts.fur)
//   fur.ends(coat.tips);                                                              once his hair cards hang on him: their black ends go with the coat
//   wolf.fur({ coat: 'white' });   wolf.fur({ warm: 0.4 });   wolf.fur({ coat: 'black', keep: 0.9, steps: 12 });      any time later: both colour pages and the cards' ends are mixed anew, in strips over some frames when `steps` > 1
//
// THE NUMBERS (a coat's name sets all of them, a number given beside it wins)
//   warm     0 the grey ground .. 1 the rust one                 dye, amount   four colours (linear) for places as light as .10, .30, .50, .78 of that ground, and how much of them (0 .. 1)
//   keep     how much of muzzle, chin and cheeks stays pale under a dye (a black wolf goes grizzled there first);  spot   the same for the breast
//   legs     how light the legs below elbow and stifle are (times)
//   share    how many hairs end black (times), more (plus), saddle (plus, on back and mane);  ink   the black end's colour (linear);  clear   how much light and dark there is from hair to hair
//
// THE PAGES beside the glb (read once, nothing of them stays on the graphics card): coat.json and for every skin page four pictures of 512 (grey, rust, fields, more) and one of 2048 (hair).
// Eyes, teeth, tongue, nose leather and pads are left as the file has them. The mixed page takes the place of the glTF material's map: painted skin and every card rooted on it change together,
// nothing is added to a frame.
const THREE = globalThis.THREE;
const LIN = Float32Array.from({ length: 256 }, (_, i) => { const c = i / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; });
const SRGB = Uint8Array.from({ length: 4097 }, (_, i) => { const x = (i / 4096) ** 2; return Math.round(255 * (x <= 0.0031308 ? x * 12.92 : 1.055 * x ** (1 / 2.4) - 0.055)); });      // (asked with the square root: black hair needs its steps)
const st = (x) => { const t = x < 0 ? 0 : x > 1 ? 1 : x; return t * t * (3 - 2 * t); };
const cl = (x, a, b) => (x < a ? a : x > b ? b : x);
const code = (v) => SRGB[Math.min(4096, Math.sqrt(v) * 4096 + 0.5) | 0];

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

const NQ = 8;                   // what the first stage writes for every small texel: the pale part of the hair 0..2, how many hairs end black 3, that end's colour 4..6, where hair is long enough for one 7

export async function wolfCoat(gltf, o) {
    const text = async (f) => (typeof Deno !== 'undefined' ? Deno.readTextFileSync(f) : await (await fetch(f)).text());
    const book = JSON.parse(await text(o.path + 'coat.json'));
    const pages = [], seen = new Set(), mats = [];
    gltf.scene.traverse((x) => { if (x.isMesh && !seen.has(x.material)) { seen.add(x.material); mats.push(x.material); } });
    for (const p of book.pages) {
        const mat = mats.find((m) => m.name === p.material);
        if (!mat) continue;
        const S = {};
        for (const k of ['grey', 'rust', 'fields', 'more']) S[k] = await pixels(`${o.path}${k}_${p.page}.png`);
        const H = await pixels(`${o.path}hair_${p.page}.jpg`), w = H.w, h = H.h, mips = [], old = mat.map;
        const own = old.image?.data ? { d: old.image.data } : canvasPixels(old.image);             // his own page: what is not hair is copied from it
        for (let W = w, Q = h; ; W = Math.max(1, W >> 1), Q = Math.max(1, Q >> 1)) { mips.push({ data: new Uint8Array(W * Q * 4), width: W, height: Q }); if (W === 1 && Q === 1) break; }
        const t = new THREE.DataTexture(mips[0].data, w, h, THREE.RGBAFormat, THREE.UnsignedByteType);
        t.mipmaps = mips; t.generateMipmaps = false; t.colorSpace = THREE.SRGBColorSpace; t.flipY = false;
        t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 16;
        t.wrapS = old.wrapS; t.wrapT = old.wrapT; t.channel = old.channel;
        gltf.scene.traverse((q) => { if (q.isMesh && q.material?.map === old && q.material !== mat) q.material.map = t; });
        mat.map = t;
        pages.push({ ...p, S, H, own: own.d, w, h, m: S.grey.w, Q: new Float32Array(S.grey.w * S.grey.h * NQ), mips, t });
    }
    let now = { ...book.base }, tips = null;

    // ---- first stage, 512 a side: the colours of this coat, place by place
    function plan(P, n) {
        const { S, Q, m } = P, X = book.stops, dye = n.dye, am = dye ? n.amount : 0;
        for (let i = 0; i < m * m; i++) {
            const j = 4 * i, q = NQ * i, g = [0, 1, 2].map((k) => { const a = LIN[S.grey.d[j + k]]; return a + (LIN[S.rust.d[j + k]] - a) * n.warm; });
            const share = S.fields.d[j] / 255, back = S.more.d[j + 1] / 255;
            if (am > 0) {
                const l = 0.30 * g[0] + 0.55 * g[1] + 0.15 * g[2], w = am * (1 - Math.max(n.keep * S.fields.d[j + 2] / 255, n.spot * S.more.d[j] / 255));
                let a = 0;
                while (a < 2 && l > X[a + 1]) a++;
                const f = cl((l - X[a]) / (X[a + 1] - X[a]), 0, 1);
                for (let k = 0; k < 3; k++) g[k] += (dye[a][k] + (dye[a + 1][k] - dye[a][k]) * f - g[k]) * w;
            }
            if (n.legs !== 1) { const f = 1 - (1 - n.legs) * S.more.d[j + 2] / 255; g[0] *= f; g[1] *= f; g[2] *= f; }
            const s = cl(share * n.share + (n.more + n.saddle * back) * st(share / 0.06), 0, 0.98), k1 = st((s - 0.22) / 0.50), gray = 0.09 * (1 - st((s - 0.90) / 0.06));
            for (let k = 0; k < 3; k++) { const e = g[k] * 0.30 * (1 - k1) + n.ink[k] * k1; Q[q + k] = g[k]; Q[q + 4 + k] = e + (g[k] - e) * gray; }         // (where few ends are dark they are a deeper shade of the hair, black where nearly all are)
            Q[q + 3] = s; Q[q + 7] = S.fields.d[j + 1] / 255;
        }
        const e = n.clear;
        P.light = Float32Array.from({ length: 256 }, (_, i) => 2 ** ((i / 255 * 5 - 3) * e));
    }

    // ---- second stage, 2048 a side: hair by hair, rows y0 .. y1
    function mix(P, y0, y1) {
        const { H, Q, w, m, own, light } = P, out = P.mips[0].data, k = m / w, hd = H.d, V = new Float32Array(NQ), skin = book.skin;
        for (let y = y0; y < y1; y++) {
            const v = cl((y + 0.5) * k - 0.5, 0, m - 1.001), y_ = v | 0, fy = v - y_;
            for (let x = 0; x < w; x++) {
                const h = 4 * (y * w + x), p = hd[h + 2] / 255;
                out[h + 3] = 255;
                if (p < 0.01) { out[h] = own[h]; out[h + 1] = own[h + 1]; out[h + 2] = own[h + 2]; continue; }
                const u = cl((x + 0.5) * k - 0.5, 0, m - 1.001), x_ = u | 0, fx = u - x_, q0 = NQ * (y_ * m + x_), q2 = q0 + NQ * m, c0 = (1 - fx) * (1 - fy), c1 = fx * (1 - fy), c2 = (1 - fx) * fy, c3 = fx * fy;
                for (let c = 0; c < NQ; c++) V[c] = Q[q0 + c] * c0 + Q[q0 + NQ + c] * c1 + Q[q2 + c] * c2 + Q[q2 + NQ + c] * c3;
                const s = V[3], T = hd[h + 1] / 204, soft = s * cl(1.15 - T, 0, 1) * 0.95, hard = st((s - T) / 0.30 + 0.5), D = 0.93 * (soft + (hard - soft) * st((s - 0.30) / 0.32)) * V[7], L = light[hd[h]];
                for (let c = 0; c < 3; c++) { const f = cl((V[c] * (1 - D) + V[4 + c] * D) * L, 0.0015, 0.92); out[h + c] = code(f * p + skin[c] * (1 - p)); }
            }
        }
    }

    // ---- the small page that tells the hair cards which of them end black, and in which colour
    function ends(P) {
        const t = tips?.[P.material];
        if (!t) return;
        const { Q, m } = P, W = t.image.width, Hh = t.image.height, k = m / W, a = t.image.data ? null : new Uint8ClampedArray(W * Hh * 4), M = t.mipmaps?.length ? t.mipmaps : null, d = a || (M ? M[0].data : t.image.data);
        for (let y = 0; y < Hh; y++) for (let x = 0; x < W; x++) {
            const q = NQ * (Math.min(m - 1, Math.floor((y + 0.5) * k)) * m + Math.min(m - 1, Math.floor((x + 0.5) * k))), j = 4 * (y * W + x);
            for (let c = 0; c < 3; c++) d[j + c] = code(Q[q + 4 + c]);
            d[j + 3] = Math.round(255 * Q[q + 3] * Q[q + 7]);
        }
        if (a) { const c = new OffscreenCanvas(W, Hh); c.getContext('2d').putImageData(new ImageData(a, W, Hh), 0, 0); t.image = c; } else if (M) for (let i = 1; i < M.length; i++) lower(M, i);
        t.needsUpdate = true;
    }

    let job = 0;
    function wear(n = {}) {
        if (typeof n === 'string') n = { coat: n };                                             // (fur('black') as in create({ fur: 'black' }))
        if (n.coat !== undefined) {
            if (!book.coats[n.coat]) throw new Error(`wolf_coat: no coat '${n.coat}'; there are ${Object.keys(book.coats).join(', ')}`);
            now = { ...book.base, ...book.coats[n.coat], coat: n.coat };
        }
        for (const k of Object.keys(book.base)) if (n[k] !== undefined) now[k] = n[k];
        const steps = n.steps || 1, my = ++job, num = { ...now };
        const part = (P, s) => {
            if (s === 0) plan(P, num);
            mix(P, Math.floor(P.h * s / steps), Math.floor(P.h * (s + 1) / steps));
            if (s === steps - 1) { for (let i = 1; i < P.mips.length; i++) lower(P.mips, i); P.t.needsUpdate = true; ends(P); }
        };
        wear.now = num;
        if (steps === 1) { for (const P of pages) part(P, 0); return num; }
        let i = 0;
        const go = () => { if (my !== job) return; part(pages[(i / steps) | 0], i % steps); if (++i < steps * pages.length) (globalThis.requestAnimationFrame || ((f) => setTimeout(f, 0)))(go); };
        go();
        return num;
    }
    const t0 = performance.now();
    wear({ coat: 'grey', ...o, steps: 1 });
    console.log(`[coat of numbers] wolf, ${now.coat}: ${pages.length} pages mixed in ${Math.round(performance.now() - t0)} ms`);
    wear.names = Object.keys(book.coats);
    wear.ends = (T) => { tips = T; for (const P of pages) ends(P); };
    return wear;
}
