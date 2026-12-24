// coat_colours.js: ANY COAT FROM ONE SET OF MASKS AND A ROW OF NUMBERS, for a creature whose painted pages come with them.
//
//   await paintColours(gltf, { path: '.../coats_x/', coat: 'cream' });        before its materials are dressed (bestiary.js create: opts.colours)
//   coat: a name of coats.json's rows, or a row of your own ({ body: [r, g, b], tip, root, pale, pale_tip, pale_root, face, ear, muzzle } in sRGB 0..255, pattern: 'saddle' | 'patches'); keys left out come from the base row
//
// THE MASKS (three small pictures a page, read once and let go): a = the wool's pale share, the place along the hair, its light; b = face, ear, muzzle with eye rings; c = the pale share of the patches' pattern, the marks no coat
// changes, where long wool stands. The page the glb carries is the base row's. A new page of the same size takes its place in the glTF material, so the painted skin and every card rooted on it change together; nothing is added to
// a frame, and no other creature made from the same file is touched.
const THREE = globalThis.THREE;
const LIN = Float32Array.from({ length: 256 }, (_, i) => { const c = i / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; });
const SRGB = Uint8Array.from({ length: 4097 }, (_, i) => { const x = i / 4096; return Math.round(255 * (x <= 0.0031308 ? x * 12.92 : 1.055 * x ** (1 / 2.4) - 0.055)); });
const KEYS = ['body', 'tip', 'root', 'pale', 'pale_tip', 'pale_root', 'face', 'ear', 'muzzle'];
const lin = (c) => c.map((v) => { const x = v / 255; return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; });
const smooth = (x) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); };

function rowOf(book, coat) {
    const base = book.rows[book.base], r = typeof coat === 'string' ? book.rows[coat] : { ...base, ...coat };
    if (!r) throw new Error(`[coat_colours] no coat '${coat}' (have: ${Object.keys(book.rows).join(', ')})`);
    return { pattern: r.pattern || base.pattern, ...Object.fromEntries(KEYS.map((k) => [k, lin(r[k])])) };
}

// the wool's colour for a pale share u and a place t along the hair, as a table of 64 x 64
const N = 64;
function rampTable(K) {
    const out = new Float32Array(N * N * 3), q = (t, e) => smooth((t - e + 0.24) / 0.48);
    for (let i = 0; i < N; i++) {
        const u = i / (N - 1);
        for (let j = 0; j < N; j++) {
            const t = j / (N - 1), q1 = q(t, 0.42 * 0.45), q2 = q(t, 0.42), q3 = q(t, 0.74);
            for (let c = 0; c < 3; c++) {
                const fawn = K.body[c] ** 0.45 * K.pale[c] ** 0.55 * [1.06, 1.0, 0.93][c];
                const base = K.body[c] * (1 - u) ** 2 + 2 * u * (1 - u) * fawn + K.pale[c] * u * u;
                const tip = (K.body[c] + (K.tip[c] - K.body[c]) * 0.7) * (1 - u) + K.pale_tip[c] * u;
                const root = K.root[c] * (1 - u) + K.pale_root[c] * u;
                let v = root + (0.5 * root + 0.5 * base - root) * q1;
                v += (base - v) * q2;
                out[3 * (i * N + j) + c] = v + (tip - v) * q3;
            }
        }
    }
    return out;
}

async function pixels(url) {
    // a picture's bytes, RGBA, first row on top: through the harness's own loader where there is one, else a canvas
    if (typeof globalThis.loadImageTexture === 'function') {
        const t = await globalThis.loadImageTexture(Deno.readFileSync(url), { flipY: false });
        return { w: t.image.width, h: t.image.height, d: t.image.data };
    }
    return canvasPixels(await createImageBitmap(await (await fetch(url)).blob(), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }));
}
function canvasPixels(img) {
    const c = new OffscreenCanvas(img.width, img.height), x = c.getContext('2d', { willReadFrequently: true });
    x.drawImage(img, 0, 0);
    return { w: img.width, h: img.height, d: x.getImageData(0, 0, img.width, img.height).data };
}

function mips(data, w, h) {
    const out = [{ data, width: w, height: h }];
    let src = data;
    while (w > 1 || h > 1) {
        const dw = Math.max(1, w >> 1), dh = Math.max(1, h >> 1), dst = new Uint8Array(dw * dh * 4);
        for (let y = 0; y < dh; y++) for (let x = 0; x < dw; x++) for (let c = 0; c < 4; c++) {
            const a = Math.min(h - 1, 2 * y) * w, b = Math.min(h - 1, 2 * y + 1) * w, l = Math.min(w - 1, 2 * x), r = Math.min(w - 1, 2 * x + 1);
            dst[4 * (y * dw + x) + c] = (src[4 * (a + l) + c] + src[4 * (a + r) + c] + src[4 * (b + l) + c] + src[4 * (b + r) + c] + 2) >> 2;
        }
        out.push({ data: dst, width: dw, height: dh });
        src = dst; w = dw; h = dh;
    }
    return out;
}

const books = new Map();
export async function paintColours(gltf, o = {}) {
    if (!o.path || !o.coat) return null;
    const read = (f) => typeof Deno !== 'undefined' ? Promise.resolve(Deno.readTextFileSync(o.path + f)) : fetch(o.path + f).then((r) => r.text());
    if (!books.has(o.path)) books.set(o.path, JSON.parse(await read('coats.json')));
    const book = books.get(o.path);
    if (o.coat === book.base) return book;
    const K = rowOf(book, o.coat), B = rowOf(book, book.base), T = rampTable(K), mark = book.mark, light = book.light;
    const defs = gltf.parser.json.materials || [];
    for (let i = 0; i < defs.length; i++) {
        const page = defs[i].extras?.page;
        if (!page) continue;
        const mat = await gltf.parser.getDependency('material', i), old = mat.map;
        const src = old.image?.data ? { w: old.image.width, h: old.image.height, d: old.image.data } : canvasPixels(old.image);
        const [a, b, c] = await Promise.all(['a', 'b', 'c'].map((k) => pixels(`${o.path}${page}_${k}.png`)));
        const { w, h, d } = src, out = new Uint8Array(w * h * 4);
        const at = (m, x, y, ch) => {                                         // a mask read between its texels
            const fx = Math.max(0, (x + 0.5) * m.w / w - 0.5), fy = Math.max(0, (y + 0.5) * m.h / h - 0.5), x0 = fx | 0, y0 = fy | 0, x1 = Math.min(m.w - 1, x0 + 1), y1 = Math.min(m.h - 1, y0 + 1), p = fx - x0, q = fy - y0;
            return ((m.d[4 * (y0 * m.w + x0) + ch] * (1 - p) + m.d[4 * (y0 * m.w + x1) + ch] * p) * (1 - q) + (m.d[4 * (y1 * m.w + x0) + ch] * (1 - p) + m.d[4 * (y1 * m.w + x1) + ch] * p) * q) / 255;
        };
        const shown = (R, pale, f, e, z, x, k) => {                          // what short hair shows (linear)
            let v = R.body[k] + (R.pale[k] - R.body[k]) * pale;
            v += (R.face[k] - v) * f; v += (R.ear[k] - v) * e; v += (R.muzzle[k] - v) * z;
            return v + (mark[k] - v) * x;
        };
        for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
            const p = 4 * (y * w + x), long = at(c, x, y, 2), u0 = at(a, x, y, 0), u = K.pattern === 'patches' ? at(c, x, y, 0) : u0;
            const n = 3 * (Math.round(u * (N - 1)) * N + Math.round(at(a, x, y, 1) * (N - 1))), s = at(a, x, y, 2) * light;
            let f = 0, e = 0, z = 0, m = 0;
            if (long < 0.996) { f = at(b, x, y, 0); e = at(b, x, y, 1); z = at(b, x, y, 2); m = at(c, x, y, 1); }
            for (let k = 0; k < 3; k++) {
                let v = T[n + k] * s;
                if (long < 0.996) {
                    const own = LIN[d[p + k]] * shown(K, Math.max(u, f), f, e, z, m, k) / Math.max(1e-3, shown(B, Math.max(u0, f), f, e, z, m, k));
                    v = own + (v - own) * long;
                }
                out[p + k] = SRGB[Math.min(4096, Math.max(0, v * 4096 + 0.5)) | 0];
            }
            out[p + 3] = 255;
        }
        const t = new THREE.DataTexture(out, w, h, THREE.RGBAFormat, THREE.UnsignedByteType);
        t.mipmaps = mips(out, w, h);
        t.generateMipmaps = false;
        t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter;
        t.wrapS = old.wrapS; t.wrapT = old.wrapT; t.anisotropy = old.anisotropy; t.flipY = false; t.channel = old.channel;
        t.colorSpace = THREE.SRGBColorSpace;
        t.name = `${old.name || page}_${typeof o.coat === 'string' ? o.coat : 'own'}`;
        t.needsUpdate = true;
        mat.map = t;
        gltf.scene.traverse((q) => { if (q.isMesh && q.material?.map === old && q.material !== mat) q.material.map = t; });
    }
    return book;
}
