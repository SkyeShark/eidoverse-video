// cat_coat.js: EVERY COAT A HOUSE CAT CAN WEAR, AS NUMBERS WHILE SHE WEARS IT: tabby, black, tuxedo, orange, grey, white, calico, tortoiseshell and all that lies between, over ONE set of pages.
//
//   const fur = await catCoat(gltf, { path: '.../coats/', coat: 'tuxedo' });        before the materials are dressed (bestiary.js create: opts.fur)
//   cat.fur({ coat: 'black' });   cat.fur({ coat: 'calico', seed: 7 });   cat.fur({ white: 0.4 });       any time later: both colour pages are mixed anew, in strips over some frames when `steps` > 1
//
// THE NUMBERS (a coat's name sets all of them, a number given beside it wins)
//   agouti   1 every hair banded with black stripes between (tabby) .. 0 every hair one colour, the stripes a ghost (black, grey)      dilute   0 black, orange .. 1 blue-grey, cream
//   orange   the share of her that is orange (0, 1, or between: tortoiseshell);  brindle 0 in patches .. 1 mixed hair by hair           white    the share of her that is white, spreading from the belly up;  seed: its uneven edge
//   pattern  1, 2, 3 whose stripes, 4 blotched (whorls);  points 1 pale all over, dark only at ears, mask, feet and tail;  clear 1 unbroken .. 0 few, in dashes;  saddle 0 a dark line along the back .. 1 a broad black back;  tone 0 cold .. 1 rust
//   skin     'brick' | 'black' | 'slate' | 'pink' (nose, lips, eye rims, pads; under white fur and orange hair they are pink by themselves);  whiskers 1 white .. 0 black;  eye, blue: for animal_eye.js (fur.now)
//
// THE PAGES beside the glb (read once, nothing of them stays on the graphics card): coat.json and for every skin page nine pictures of 512 (marks, back, ground, skin, kinds, white, patch, lie, more) and one of 2048 (hair: R how light this hair
// is among its neighbours, G how much of the skin it hides, B how light this spot of skin is).
// HOW A BORDER IS MADE: a hair asks the place it is ROOTED in for its colour and throws its own dice (its lightness), so stripes, patches and white end in single hairs.
// The mixed page takes the place of the glTF material's map: painted skin and every card rooted on it change together.
const THREE = globalThis.THREE;
const LIN = Float32Array.from({ length: 256 }, (_, i) => { const c = i / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; });
const SRGB = Uint8Array.from({ length: 4097 }, (_, i) => { const x = (i / 4096) ** 2; return Math.round(255 * (x <= 0.0031308 ? x * 12.92 : 1.055 * x ** (1 / 2.4) - 0.055)); });      // (asked with the square root: black fur needs its steps)
const st = (x) => { const t = x < 0 ? 0 : x > 1 ? 1 : x; return t * t * (3 - 2 * t); };
const lum = (r, g, b) => 0.30 * r + 0.59 * g + 0.11 * b;
const cl = (x, a, b) => (x < a ? a : x > b ? b : x);
// how much lies under x of a normal field (an area share)
const cdf = (x) => { const t = 1 / (1 + 0.2316419 * Math.abs(x)), p = 0.3989423 * Math.exp(-x * x / 2) * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274)))); return x > 0 ? 1 - p : p; };

// a family of cats reads the same pages once (50 MB of the computer's memory until catCoat.forget())
const KEPT = new Map();
const pixels = (url) => { if (!KEPT.has(url)) KEPT.set(url, decoded(url)); return KEPT.get(url); };

async function decoded(url) {
    if (typeof globalThis.loadImageTexture === 'function') {
        const t = await globalThis.loadImageTexture(Deno.readFileSync(url), { flipY: false });
        return { w: t.image.width, h: t.image.height, d: t.image.data };
    }
    const img = await createImageBitmap(await (await fetch(url)).blob(), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
    const c = new OffscreenCanvas(img.width, img.height), x = c.getContext('2d', { willReadFrequently: true });
    x.drawImage(img, 0, 0);
    return { w: img.width, h: img.height, d: x.getImageData(0, 0, img.width, img.height).data };
}

function lower(m, i, y0, y1) {                                                       // rows y0 .. y1 of mip i from the one above it
    const a = m[i - 1], b = m[i];
    for (let y = y0; y < y1; y++) for (let x = 0; x < b.width; x++) for (let c = 0; c < 4; c++) {
        const p = Math.min(a.height - 1, 2 * y) * a.width, q = Math.min(a.height - 1, 2 * y + 1) * a.width, l = Math.min(a.width - 1, 2 * x), r = Math.min(a.width - 1, 2 * x + 1);
        b.data[4 * (y * b.width + x) + c] = (a.data[4 * (p + l) + c] + a.data[4 * (p + r) + c] + a.data[4 * (q + l) + c] + a.data[4 * (q + r) + c] + 2) >> 2;
    }
}

const NQ = 12;                                                                       // what the first stage writes for every small texel: ground of the black side 0..2, of the orange side 3..5, bare skin 6..8, marks 9, white 10, patch 11

export async function catCoat(gltf, o) {
    const text = async (f) => (typeof Deno !== 'undefined' ? Deno.readTextFileSync(f) : await (await fetch(f)).text());
    const book = JSON.parse(await text(o.path + 'coat.json'));
    const pages = [], seen = new Set(), mats = [];
    gltf.scene.traverse((x) => { if (x.isMesh && !seen.has(x.material)) { seen.add(x.material); mats.push(x.material); } });
    for (const p of book.pages) {
        const mat = mats.find((m) => m.name === p.material);
        if (!mat) continue;
        const S = {};
        for (const k of book.layers) S[k] = await pixels(`${o.path}${k}_${p.page}.png`);
        const H = await pixels(`${o.path}hair_${p.page}.jpg`), w = H.w, h = H.h, mips = [];
        for (let W = w, Q = h; ; W = Math.max(1, W >> 1), Q = Math.max(1, Q >> 1)) { mips.push({ data: new Uint8Array(W * Q * 4), width: W, height: Q }); if (W === 1 && Q === 1) break; }
        const t = new THREE.DataTexture(mips[0].data, w, h, THREE.RGBAFormat, THREE.UnsignedByteType);
        t.mipmaps = mips; t.generateMipmaps = false; t.colorSpace = THREE.SRGBColorSpace; t.flipY = false;
        t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 16;
        if (mat.map) { t.wrapS = mat.map.wrapS; t.wrapT = mat.map.wrapT; t.channel = mat.map.channel; }
        mat.map = t;
        const n = S.ground.w * S.ground.h;
        // the mean lightness of nose, rims and pads: another colour keeps their grain
        const mean = p.kinds.map((_, c) => { let a = 0, b = 1e-3; for (let i = 0; i < n; i++) { const q = S.kinds.d[4 * i + c] / 255; a += q * lum(LIN[S.skin.d[4 * i]], LIN[S.skin.d[4 * i + 1]], LIN[S.skin.d[4 * i + 2]]); b += q; } return a / b; });
        const extra = p.pieces ? { ...p.pieces, ...(await pixels(o.path + p.pieces.file)) } : null;      // teeth, tongue and whiskers, texel by texel
        pages.push({ ...p, extra, S, H, w, h, m: S.ground.w, Q: new Float32Array(n * NQ), mips, t, mean });
    }
    let now = { ...book.base };

    // ---- first stage, 512 a side: colours and fields of this coat
    function plan(P, n) {
        const { S, Q, m } = P, D = book.dyes, X = book.stops, T = book.tabby, dl = n.dilute, ag = n.agouti;
        const mixd = (a, b) => ({ ground: D[a].ground.map((c, i) => c.map((v, k) => v + (D[b].ground[i][k] - v) * dl)), mark: D[a].mark.map((v, k) => v + (D[b].mark[k] - v) * dl), rust: D[a].rust.map((v, k) => v + (D[b].rust[k] - v) * dl), band: D[a].band + (D[b].band - D[a].band) * dl, foot: D[a].foot + (D[b].foot - D[a].foot) * dl, pale: D[a].pale + (D[b].pale - D[a].pale) * dl });
        const E = mixd('black', 'blue'), O = mixd('orange', 'cream');
        const tone = [0, 1, 2].map((k) => 1 + (n.tone - 0.5) * T.tone[k]);
        const c0 = cl(n.pattern, 1, 4), i0 = Math.floor(c0) - 1, i1 = Math.min(3, i0 + 1), pf = c0 - 1 - i0, mk = (j, i) => (i < 3 ? S.marks.d[j + i] : S.more ? S.more.d[j + 2] : S.marks.d[j]) / 255, pts = n.points || 0;
        const s1 = Math.cos(n.seed), s2 = Math.sin(n.seed), z1 = Math.cos(n.seed * 1.7 + 0.4), z2 = Math.sin(n.seed * 1.7 + 0.4), amp = 0.046 * (1 - Math.abs(2 * n.white - 1) ** 4);
        const b1 = 1 - 0.74 * n.brindle, b2 = 0.10 + 0.95 * n.brindle, bn = Math.hypot(b1, b2), kinds = P.kinds, base = book.skins[n.skin], pink = book.skins.pink;
        for (let i = 0; i < m * m; i++) {
            const j = 4 * i, q = NQ * i, g = [LIN[S.ground.d[j]], LIN[S.ground.d[j + 1]], LIN[S.ground.d[j + 2]]], l = lum(...g), ruf = S.lie.d[j + 2] / 255;
            let a = 0;
            while (a < 2 && l > X[a + 1]) a++;
            const f = cl((l - X[a]) / (X[a + 1] - X[a]), 0, 1), sd = Math.max((1 - (1 - (S.back.d[j + 2] / 255) ** (1 + 0.4 * cl(n.saddle - 1, 0, 1))) ** Math.max(1, n.saddle)) * Math.min(1, n.saddle) * (1 + 0.22 * cl(n.saddle - 1, 0, 1)), T.line * S.back.d[j + 1] / 255);
            const warm = pts * (S.more ? 1 - S.more.d[j + 1] / 255 : 0), iv = cl(0.82 + 0.9 * l, 0.75, 1.15);                    // a pointed cat: pigment only where she is cool
            for (let k = 0; k < 3; k++) {
                let so = E.ground[a][k] + (E.ground[a + 1][k] - E.ground[a][k]) * f, or = O.ground[a][k] + (O.ground[a + 1][k] - O.ground[a][k]) * f;
                if (n.brindle > 0 && D.mingled) or += (D.mingled.ground[a][k] + (D.mingled.ground[a + 1][k] - D.mingled.ground[a][k]) * f - or) * 0.75 * n.brindle * (1 - dl);
                so += (E.rust[k] - so) * 0.22 * ruf; or += (O.rust[k] - or) * 0.35 * ruf;
                const grey = l * [0.98, 1.0, 1.06][k] * 1.25 + 0.02, tab = (g[k] + (grey - g[k]) * 0.8 * dl) * tone[k];
                Q[q + k] = Math.max(tab * (1 - (1 - T.saddle[k]) * sd), Math.min(tab, T.mark[k] * [1.55, 1.42, 1.30][k])) * ag + so * (1 - 0.25 * sd) * (1 - ag);          // (no hair of a saddle is blacker than a stripe's)
                if (warm > 0) Q[q + k] += (book.ivory[k] * iv - Q[q + k]) * warm;
                Q[q + 3 + k] = or * (1 - 0.30 * sd * [0.6, 1.0, 1.3][k]);
            }
            Q[q + 9] = (mk(j, i0) * (1 - pf) + mk(j, i1) * pf) * (1 - (1 - n.clear) * (1 - S.back.d[j] / 255)) * (1 - warm);
            const ord = S.white.d[j] / 255 + amp * 6 * (s1 * (S.white.d[j + 1] / 255 - 0.5) + s2 * (S.white.d[j + 2] / 255 - 0.5));
            const pat = cdf((6 * (z1 * (S.patch.d[j] / 255 - 0.5) + z2 * (S.patch.d[j + 1] / 255 - 0.5)) * b1 + 6 * (S.patch.d[j + 2] / 255 - 0.5) * b2) / bn);
            Q[q + 10] = ord; Q[q + 11] = pat;
            let pk = n.white >= 1 ? 1 : n.white > 0 ? st((n.white - ord) / 0.10 + 0.5) : 0;
            if (n.orange > 0) pk = Math.max(pk, n.orange >= 1 ? 1 : st((n.orange - pat) / 0.06 + 0.5));
            const sk = [LIN[S.skin.d[j]], LIN[S.skin.d[j + 1]], LIN[S.skin.d[j + 2]]];
            const hy = S.kinds.d[j + 2] / 255;
            if (hy > 0.004) {                                                         // between the hairs one sees more hair, not another cat's skin
                const oo = n.orange >= 1 ? 1 : n.orange > 0 ? st((n.orange - pat) / 0.06 + 0.5) : 0, ww = n.white >= 1 ? 1 : n.white > 0 ? st((n.white - ord) / 0.10 + 0.5) : 0;
                for (let k = 0; k < 3; k++) { let c = Q[q + k] + (Q[q + 3 + k] - Q[q + k]) * oo; c += (D.white.colour[k] - c) * ww; sk[k] += (c * 0.45 - sk[k]) * hy; }
            }
            for (let c = 0; c < kinds.length; c++) {
                const w = S.kinds.d[j + c] / 255;
                if (w < 0.004) continue;
                const r = lum(...sk) / Math.max(P.mean[c], 1e-4), B = base[kinds[c]];
                for (let k = 0; k < 3; k++) {
                    let to = B ? B[k] * cl(r, 0.35, 1.8) : sk[k];
                    to += (pink[kinds[c]][k] * cl(r, 0.45, 1.5) - to) * pk;
                    sk[k] += (to - sk[k]) * w;
                }
            }
            const er = S.more ? S.more.d[j] / 255 : 0;                                  // the thin skin inside the ears
            if (er > 0.004) for (let k = 0; k < 3; k++) sk[k] *= 1 + (base.ear[k] * (1 - pk) + pink.ear[k] * pk - 1) * er;
            Q[q + 6] = sk[0]; Q[q + 7] = sk[1]; Q[q + 8] = sk[2];
        }
        // ---- what every one of the 256 lightnesses of a hair means in this coat
        const lut = (band) => Float32Array.from({ length: 256 }, (_, i) => 2 ** ((i / 255 * 5 - 3) * band));
        const e = (k) => T[k] * ag + E[k] * (1 - ag), W = D.white;
        P.K = { n, dE: lut(T.band * ag + E.band * (1 - ag)), dO: lut(O.band), mE: lut((T.band * ag + E.band * (1 - ag)) * T.calm), mO: lut(O.band * T.calm), dW: lut(W.band), d1: lut(1), fE: e('foot'), pE: e('pale'), fO: O.foot, pO: O.pale, W: W.colour, KO: O.mark, ghost: ag + (book.ghost ?? 1) * (1 - ag),
            KE: [0, 1, 2].map((k) => (T.mark[k] * (1 - dl) + D.blue.mark[k] * 0.6 * dl) * ag + E.mark[k] * (1 - ag)) };
    }

    // ---- second stage, 2048 a side: hair by hair, rows y0 .. y1
    function mix(P, y0, y1) {
        const { S, H, Q, w, m, K, edge, share, own, reach } = P, out = P.mips[0].data, k = m / w, L = S.lie.d, hd = H.d, { n, dE, dO, mE, mO, dW, d1, W, KE, KO } = K, near = book.tabby.drag;
        const orange = n.orange > 0, allO = n.orange >= 1, white = n.white > 0, allW = n.white >= 1, whisk = n.whiskers, dice = 0.10 + 0.62 * n.brindle;
        for (let y = y0; y < y1; y++) {
            const v = cl((y + 0.5) * k - 0.5, 0, m - 1.001), y_ = v | 0, fy = v - y_;
            for (let x = 0; x < w; x++) {
                const u = cl((x + 0.5) * k - 0.5, 0, m - 1.001), x_ = u | 0, fx = u - x_, i = y_ * m + x_, c0 = (1 - fx) * (1 - fy), c1 = fx * (1 - fy), c2 = (1 - fx) * fy, c3 = fx * fy;
                const q0 = NQ * i, q1 = q0 + NQ, q2 = q0 + NQ * m, q3 = q2 + NQ, h = 4 * (y * w + x), a = hd[h + 1] / 255, at = (c) => Q[q0 + c] * c0 + Q[q1 + c] * c1 + Q[q2 + c] * c2 + Q[q3 + c] * c3;
                const s = d1[hd[h + 2]] * (1 - a);
                let r = at(6) * s, g = at(7) * s, b = at(8) * s;
                if (a > 0.01) {
                    const code = hd[h], pen = cl(0.5 + (d1[code] - 1) * 0.60, 0, 1), rr = 2 * reach * (0.6 - pen), j = 4 * i, j2 = j + 4 * m;
                    const lx = (L[j] * c0 + L[j + 4] * c1 + L[j2] * c2 + L[j2 + 4] * c3) / 255 - 0.5, ly = (L[j + 1] * c0 + L[j + 5] * c1 + L[j2 + 1] * c2 + L[j2 + 5] * c3) / 255 - 0.5;
                    // the place where this hair is rooted
                    const ru = cl(u + lx * rr, 0, m - 1.001), rv = cl(v - ly * rr, 0, m - 1.001), rx = ru | 0, ry = rv | 0, gx = ru - rx, gy = rv - ry, z0 = NQ * (ry * m + rx), z1 = z0 + NQ, z2 = z0 + NQ * m, z3 = z2 + NQ;
                    const e0 = (1 - gx) * (1 - gy), e1 = gx * (1 - gy), e2 = (1 - gx) * gy, e3 = gx * gy, root = (c) => Q[z0 + c] * e0 + Q[z1 + c] * e1 + Q[z2 + c] * e2 + Q[z3 + c] * e3;
                    // (a stripe is dragged less than a patch: its edge is ragged by a few millimetres, or it falls into dashes)
                    const su = cl(u + lx * rr * near, 0, m - 1.001), sv = cl(v - ly * rr * near, 0, m - 1.001), sx = su | 0, sy = sv | 0, hx = su - sx, hy = sv - sy, w0 = NQ * (sy * m + sx) + 9, w1 = w0 + NQ * m;
                    const ink = (Q[w0] * (1 - hx) + Q[w0 + NQ] * hx) * (1 - hy) + (Q[w1] * (1 - hx) + Q[w1 + NQ] * hx) * hy, black = ((1 - share) * st((ink - edge[0]) / (edge[1] - edge[0])) + share * st((ink - pen) / 0.12 + 0.5)) * P.ink;
                    const oo = !orange ? 0 : allO ? 1 : st((n.orange * 1.04 - 0.02 - root(11) + dice * (pen - 0.5)) / 0.07 + 0.5);
                    const ww = !white ? 0 : allW ? 1 : st((n.white * 1.02 - 0.01 - root(10) - 0.05 * (pen - 0.5)) / 0.035 + 0.5);
                    let R = 0, G = 0, B = 0;
                    const side = (o3, M, lt, lm, foot, pale, own_, part, black) => {
                        const G0 = at(o3), G1 = at(o3 + 1), G2 = at(o3 + 2), pl = 0.68 * st((lum(G0, G1, G2) - 0.30) / 0.28), d = lt[code] + (dW[code] - lt[code]) * pl, kb = 1 - black, v0 = G0 * kb, v1 = G1 * kb, v2 = G2 * kb, bm = black * lm[code] * part, og = 0.55 * own_, om = 1 - own_;
                        const l = lum(v0, v1, v2), t = d < 1 ? 1 + foot * cl((1 - d) / 0.85, 0, 1) : 1 - pale * cl((d - 1) / 1.6, 0, 1), z = d * part;
                        R += Math.max(0, l + (v0 - l) * t) * z + (M[0] * om + G0 * og) * bm; G += Math.max(0, l + (v1 - l) * t) * z + (M[1] * om + G1 * og) * bm; B += Math.max(0, l + (v2 - l) * t) * z + (M[2] * om + G2 * og) * bm;
                    };
                    if (oo < 1 && ww < 1) side(0, KE, dE, mE, K.fE, K.pE, own, (1 - oo) * (1 - ww), black * K.ghost);
                    if (oo > 0 && ww < 1) side(3, KO, dO, mO, K.fO, K.pO, 0.15, oo * (1 - ww), black);
                    if (ww > 0) { const d = dW[code] * ww; R += W[0] * d; G += W[1] * d; B += W[2] * d; }
                    r += R * a; g += G * a; b += B * a;
                }
                out[h] = SRGB[Math.min(4096, Math.sqrt(r) * 4096 + 0.5) | 0]; out[h + 1] = SRGB[Math.min(4096, Math.sqrt(g) * 4096 + 0.5) | 0]; out[h + 2] = SRGB[Math.min(4096, Math.sqrt(b) * 4096 + 0.5) | 0]; out[h + 3] = 255;
            }
        }
        const e = P.extra;
        if (e) for (let y = Math.max(y0, e.at[1]); y < Math.min(y1, e.at[1] + e.h); y++) for (let x = 0; x < e.w; x++) {
            const q = 4 * ((y - e.at[1]) * e.w + x);
            if (e.d[q] | e.d[q + 1] | e.d[q + 2]) { const h = 4 * (y * w + x + e.at[0]); out[h] = e.d[q]; out[h + 1] = e.d[q + 1]; out[h + 2] = e.d[q + 2]; }
        }
        // the whiskers wear one small strip of the page: white on nearly every cat, dark on a black one
        const wr = P.whisker;
        if (wr && whisk < 1) for (let y = Math.max(y0, wr[1]); y < Math.min(y1, wr[3]); y++) for (let x = wr[0]; x < wr[2]; x++) { const h = 4 * (y * w + x); for (let c = 0; c < 3; c++) out[h + c] = SRGB[(Math.sqrt(LIN[out[h + c]] * (0.035 + 0.965 * whisk)) * 4096 + 0.5) | 0]; }
    }
    let job = 0;
    function wear(n = {}) {
        if (typeof n === 'string') n = { coat: n };                                             // (fur('black') as in create({ fur: 'black' }))
        const name = n.coat !== undefined ? n.coat : null;
        if (name !== null) { if (!book.coats[name]) throw new Error(`cat_coat: no coat '${name}'; there are ${Object.keys(book.coats).join(', ')}`); now = { ...book.base, ...book.coats[name], coat: name }; }
        for (const k of Object.keys(book.base)) if (typeof n[k] === typeof book.base[k]) now[k] = n[k];
        const steps = n.steps || 1, my = ++job, num = { ...now };
        const part = (P, s) => {
            if (s === 0) plan(P, num);
            mix(P, Math.floor(P.h * s / steps), Math.floor(P.h * (s + 1) / steps));
            if (s === steps - 1) { for (let i = 1; i < P.mips.length; i++) lower(P.mips, i, 0, P.mips[i].height); P.t.needsUpdate = true; }
        };
        wear.now = num;
        wear.changed?.(num);
        if (steps === 1) { for (const P of pages) part(P, 0); return num; }
        let i = 0;
        const go = () => { if (my !== job) return; part(pages[(i / steps) | 0], i % steps); if (++i < steps * pages.length) (globalThis.requestAnimationFrame || ((f) => setTimeout(f, 0)))(go); };
        go();
        return num;
    }
    const t0 = performance.now();
    wear({ ...o, steps: 1 });
    console.log(`[coat of numbers] ${now.coat || 'base'} ${JSON.stringify(now)}: ${pages.length} pages mixed in ${Math.round(performance.now() - t0)} ms`);
    wear.names = Object.keys(book.coats);
    catCoat.forget = () => KEPT.clear();
    wear.now = { ...now };
    return wear;
}
