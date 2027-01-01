const THREE = globalThis.THREE;

import { hairTypeLook, hairColourLook, HAIR_COLOURS, HAIR_PIGMENTS, COAT_LOOK, loadCoat } from './coat.js';
import { fileBytes } from './gltf_cache.js';
import { hairOnSkin } from './human_look.js';
import { due, through, whole, Tables, fixed } from './human_slices.js';
import { tooLate } from './human_slices.js';

const W = 'work/bestiary';
export const BROW_SLOTS = {
    dir: `${W}/human_creator/brows795/assets`,
    index: () => `${BROW_SLOTS.dir}/brow_shapes.json`,

    brows: (sex, shape) => shape==='soft_arch' && BROW_SLOTS.dir===`${W}/human_creator/brows2/assets`
        ? `${W}/human_creator/face/soft784/brows_${sex}_soft_arch.glb`
        : `${BROW_SLOTS.dir}/brows_${sex}_${shape}.glb`,
    lashes: (sex) => `${W}/human_creator/brows795/assets/lashes_${sex}.glb`,
};

export const BROW_RANGE = { thickness: [0.6, 1.5, 1], density: [0.35, 1.7, 1], tail: [-5, 6, 0], spacing: [-4, 5, 0],
    height: [-3, 4, 0], arch: [0.4, 1.8, 1], asymmetry: [0, 1, 0] };
export const LASH_RANGE = { length: [0.6, 1.5, 1], density: [0.4, 1.6, 1], curl: [-20, 30, 0] };

const UL = { hairMm: [0.066, 0.043], along: [0.04, 0.62], sigmaMm: 0.64, step: 0.105, zStep: 0.5,
    box: { x: [-32, 46], y: [0, 44] }, zBox: { x: [-36, 50], y: [-4, 48] }, pad: 6, grow: 0.06 };
const RESEAT_MOST = 3.5;

let INDEX = null;
export function browIndex() {
    if (INDEX === null) {
        try { INDEX = JSON.parse(new TextDecoder().decode(fileBytes(BROW_SLOTS.index()))); } catch (_) { INDEX = false; }
    }
    return INDEX || null;
}
export function browShapes(sex) { return Object.keys(browIndex()?.[sex] || {}); }
const clampN = (v, a, b) => (v < a ? a : v > b ? b : v);
const num = (v, [lo, hi, d]) => (typeof v === 'number' && Number.isFinite(v) ? clampN(v, lo, hi) : d);

export function browOptions(o) {
    if (o === false) return false;
    if (o == null || o === true) return {};
    if (typeof o === 'string') return { shape: o };
    const out = {};
    if (typeof o.shape === 'string') out.shape = o.shape;
    for (const k of Object.keys(BROW_RANGE)) if (o[k] != null) out[k] = num(o[k], BROW_RANGE[k]);
    if (o.colour !== undefined || o.color !== undefined) out.colour = o.colour ?? o.color;
    return out;
}
export function lashOptions(o) {
    if (o === false) return false;
    if (o == null || o === true || typeof o !== 'object') return {};
    const out = {};
    for (const k of Object.keys(LASH_RANGE)) if (o[k] != null) out[k] = num(o[k], LASH_RANGE[k]);
    for (const lid of ['upper', 'lower']) {
        if (!o[lid] || typeof o[lid] !== 'object') continue;
        out[lid] = {};
        for (const k of Object.keys(LASH_RANGE)) if (o[lid][k] != null) out[lid][k] = num(o[lid][k], LASH_RANGE[k]);
    }
    if (o.colour !== undefined || o.color !== undefined) out.colour = o.colour ?? o.color;
    return out;
}

export function coatPath(part, sex, opt) {
    const ix = browIndex();
    if (!ix) return null;
    if (part === 'lashes') return ix[`${sex}_lashes`] ? BROW_SLOTS.lashes(sex) : null;
    const want = (typeof opt === 'string' ? opt : opt?.shape) || ix.default;
    if (!ix[sex]?.[want]) {
        if (typeof opt === 'string' || opt?.shape) throw new Error(`[Bestiary] human brows '${want}' (have for ${sex}: ${browShapes(sex).join(', ')})`);
        return null;
    }
    return BROW_SLOTS.brows(sex, want);
}

export const FACE_RULE = {
    brows: { Ls: 0.80, Ld: 0.40, Cs: 0.62, Cr: 0.76, Cmax: 9.2, Cp: 1.6, hue: 50, hw: 0.8, over: 0.8, overR: 0.9, Lmin: 13, Cmin: 3.0 },
    lashes: { Ls: 0.46, Ld: 0.25, Cs: 0.45, Cmax: 10.0, Cp: 1.0, hue: 50, hw: 0.8, over: 0.6, Lmin: 6, Cmin: 1.5 },

    single: { Ls: 0.80, Ld: 0.40, Cs: 0.84, Cr: 0.95, Cmax: 12.0, Cp: 1.15, hue: 52, hw: 0.7, over: 0.8, overR: 0.95, Lmin: 13, Cmin: 3.0 },
};

const SAID = { F: { density: 1.18, near: 1.19, gain: 1.72 }, M: { density: 1.07, near: 1.13, gain: 1.52 } };
const single = (man) => man?.brow2?.laws === 3;

export const SHAVES = true;

const SKIN_AT = [[22.7, .068, .030, .017], [29.9, .115, .050, .027], [41.2, .21, .10, .055], [49.6, .30, .155, .092], [65.3, .50, .31, .225], [72.2, .62, .40, .31]];
const skinOf = (L) => [1, 2, 3].map((c) => { let i = 1; while (i < SKIN_AT.length - 1 && SKIN_AT[i][0] < L) i++; const a = SKIN_AT[i - 1], b = SKIN_AT[i], t = clampN((L - a[0]) / (b[0] - a[0]), 0, 1); return a[c] + (b[c] - a[c]) * t; });

const thins = (q) => (q < 0.05 ? 0.72 + 9.6 * q : q < 0.5 ? 1.2 : q < 0.75 ? 1.2 - 1.2 * (q - 0.5) : 0.9 - 3.36 * (q - 0.75));
const _M3 = [[0.4124564, 0.3575761, 0.1804375], [0.2126729, 0.7151522, 0.0721750], [0.0193339, 0.1191920, 0.9503041]];
const _M3i = [[3.2404542, -1.5371385, -0.4985314], [-0.9692660, 1.8760108, 0.0415560], [0.0556434, -0.2040259, 1.0572252]];
const _WHITE = [0.95047, 1.0, 1.08883];
function linToLab(c) {
    const f = (t) => (t > 216 / 24389 ? Math.cbrt(t) : (24389 / 27 * t + 16) / 116);
    const [fx, fy, fz] = _M3.map((r, i) => f((r[0] * c[0] + r[1] * c[1] + r[2] * c[2]) / _WHITE[i]));
    return [116 * fy - 16, 500 * (fx - fy), 200 * (fy - fz)];
}
function labToLin([L, a, b]) {
    const fy = (L + 16) / 116, fx = fy + a / 500, fz = fy - b / 200;
    const g = (t) => (t * t * t > 216 / 24389 ? t * t * t : (116 * t - 16) / (24389 / 27));
    const xyz = [g(fx) * _WHITE[0], g(fy) * _WHITE[1], g(fz) * _WHITE[2]];
    return _M3i.map((r) => r[0] * xyz[0] + r[1] * xyz[1] + r[2] * xyz[2]);
}
const sstep = (a, b, x) => { const t = clampN((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

export function hairShownLab(L) {
    const eu = L.eumelanin || 0, ph = L.pheomelanin || 0, path = L.pigmentPath ?? 4, t = L.tint || [1, 1, 1];
    const d = L.dye || [0.5, 0.5, 0.5], da = L.dyeAmount || 0;
    const sg = [0.419 * eu + 0.187 * ph, 0.697 * eu + 0.4 * ph, 1.37 * eu + 1.05 * ph];
    return linToLab(sg.map((s, i) => {
        const p = Math.exp(-s * path);
        return Math.sqrt(Math.max(0, (p + (Math.min(1, p * d[i] * 2) - p) * da) * t[i]));
    }));
}
const labToAlbedo = (lab) => labToLin(lab).map((x) => Math.min(1, Math.max(1e-4, x)) ** 2);
export function ruleLab(hairLab, R) {
    const [l, a, b] = hairLab;
    const C = Math.hypot(a, b), h = Math.atan2(b, a) * 180 / Math.PI;
    const l2 = Math.max(R.Lmin ?? 0, l * (R.Ls - R.Ld * Math.max(0, l - 50) / 100));
    const red = sstep(14, 24, C) * (1 - sstep(72, 84, h));
    const red2 = sstep(0.15, 0.6, red);
    const x = C * (R.Cs + ((R.Cr ?? R.Cs) - R.Cs) * red2), cap = R.Cmax * Math.pow(l2 / 50, R.Cp);
    const over = R.over + ((R.overR ?? R.over) - R.over) * red2;
    const C2 = Math.max(Math.min(R.Cmin ?? 0, C), x <= cap ? x : cap + (x - cap) * over * red);
    const h2 = (h + (R.hue - h) * R.hw * (1 - 0.7 * red)) * Math.PI / 180;
    return [l2, C2 * Math.cos(h2), C2 * Math.sin(h2)];
}
function hexToLin(hex) {
    const c = new THREE.Color(typeof hex === 'string' ? (/^[0-9a-f]{6}$/i.test(hex) ? `#${hex}` : hex) : Number(hex));
    return [c.r, c.g, c.b];
}
const isHex = (v) => typeof v === 'number' || (typeof v === 'string' && /^#?[0-9a-f]{6}$/i.test(v));

const NAMED = { ginger: { tint: [0.62, 0.20, 0.05] }, copper: { tint: [0.42, 0.12, 0.04] }, strawberry: { tint: [0.85, 0.42, 0.16] } };
const HAIR_ALIAS = ['dark brown', 'light brown', 'dark blonde', 'dirtyblonde', 'gray'];
export function hairByName(name) {
    const k = String(name).toLowerCase();
    if (NAMED[k]) return { eumelanin: 0.0, pheomelanin: 0.0, pigmentPath: 4.0, dyeAmount: 0.0, ...NAMED[k] };
    if (HAIR_COLOURS?.[k.replace(/ /g, '')] || HAIR_ALIAS.includes(k) || HAIR_PIGMENTS[name]) return hairColourLook(name);
    return null;
}

export const greyAtAge = (age) => 0.75 * sstep(48, 92, Number(age) || 0) ** 1.3;
const LASH_AGE = 0.04;
const GREY_TINT = 0.55;

export function partColour(part, natural, opt, personAge = null, skinL = null, rule = part) {
    const R = FACE_RULE[rule];
    let o = opt;
    if (o == null || o === 'natural') o = {};
    else if (o === 'darker') o = { lighten: -1 };
    else if (o === 'lighter') o = { lighten: 1 };
    else if (o === 'mascara') o = { mascara: 'black' };
    else if (o === 'brown_mascara') o = { mascara: 'brown' };
    else if (isHex(o) || typeof o === 'string') o = { base: o };
    let lab, grey = 0, extra = {}, down = 0;
    const base = o.base;
    if (isHex(base) || (typeof base === 'string' && !hairByName(base))) {

        lab = linToLab(hexToLin(base));
    } else {
        const hair = (typeof base === 'string' ? hairByName(base) : (base && typeof base === 'object' ? base : null)) || natural || {};
        const shown = hairShownLab(hair);
        lab = ruleLab(shown, R);
        if (base == null && skinL != null) {
            const own = lab[0];
            lab = hairOnSkin(lab, shown, skinL, blackLess(own, R));
            down = own - lab[0];
        }

        grey = hair.grey != null ? hair.grey * 0.85 : (Math.hypot(shown[1], shown[2]) < 5 ? 0.85 * sstep(62, 94, shown[0]) : 0);
    }
    if (o.lighten) lab = [clampN(lab[0] + 8 * Number(o.lighten), 4, 92), lab[1], lab[2]];
    if (o.tint != null) {
        const t = linToLab(hexToLin(o.tint)), k = clampN(o.tintAmount ?? 0.5, 0, 1);
        lab = lab.map((x, i) => x + (t[i] - x) * k);
    }
    const age = o.age ?? personAge;
    if (age != null && !isHex(base)) grey = Math.max(grey, greyAtAge(age) * (part === 'lashes' ? LASH_AGE : 1));
    if (o.grey != null) grey = clampN(Number(o.grey) || 0, 0, 1);
    if (part === 'lashes' && o.mascara) {

        lab = o.mascara === 'brown' ? [11, 5, 6] : [4.5, 0.5, 0.5];
        grey = down = 0;
        extra = { covGain: 1.75, specular: 0.3 };
    }
    const albedo = labToAlbedo(lab);

    const ageLash=part==='lashes' && o.grey==null && base==null &&
        grey>0 && grey<=greyAtAge(age)*LASH_AGE && !o.mascara;
    const t = grey > 0 ? Math.max(ageLash ? 0.25 : GREY_TINT, ...albedo) : 1;
    return { albedo, grey, lab, down, look: { tint: [t, t, t], dye: albedo.map((x) => x / (2 * t)), dyeAmount: 1.0, eumelanin: 0, pheomelanin: 0,
        pigment: 1.0, grey, ...extra } };
}

const blackLess = (L, R) => 0.6 + 0.4 * sstep(36, 42, L / R.Ls);

export function partLook(part, man, natural, opt, sexNatural = 'dirtyblonde', personAge = null, skinL = null) {
    const L = hairTypeLook('straight', sexNatural);
    for (const [k, v] of Object.entries(man.look || {})) if (k in COAT_LOOK) L[k] = v;
    const own = part === 'brows' && single(man);
    const col = partColour(part, natural, opt, personAge, skinL, own ? 'single' : part);
    Object.assign(L, col.look);
    if (part === 'lashes' && man.lash2?.lines && col.look.covGain) L.covGain = 1.5;
    if (part === 'lashes' && man.lash2?.lines && col.grey > 0) { const t = L.tint[0]; L.tint = [t, 0.94 * t, 0.83 * t]; L.dye = col.albedo.map((x, i) => x / (2 * L.tint[i])); }
    if (own && col.grey > 0) { const t = L.tint[0]; L.tint = [t, 0.94 * t, 0.83 * t]; L.dye = col.albedo.map((x, i) => x / (2 * L.tint[i])); }
    if(part==='brows' && !own && col.look.covGain==null && L.covGain) L.covGain*=.86;
    L.covLine = own ? man.look.covLine : part === 'brows' ? 3.25 : 3.5;

    L.scatter = (L.scatter ?? 0.45) * blackLess(col.lab[0] + col.down, FACE_RULE[own ? 'single' : part]);
    return { look: L, albedo: col.albedo, grey: col.grey, lab: col.lab };
}

const FIELDS = new Map();
function attrArray(geo, name) {
    const a = geo.attributes[name];
    const n = a.count, k = a.itemSize, out = new Float32Array(n * k);
    for (let i = 0; i < n; i++) { out[k * i] = a.getX(i); out[k * i + 1] = a.getY(i); if (k > 2) out[k * i + 2] = a.getZ(i); }
    return out;
}
const SIDES = ['L', 'R'];

function frontOf(P, nv, eyes, shift = null) {
    const sx = shift ? shift[0] : 0, sy = shift ? shift[1] : 0, sz = shift ? shift[2] : 0;
    return SIDES.map((s) => {
        const e = eyes[s], q = new Float32Array(3 * nv);
        for (let i = 0; i < nv; i++) {
            const dx = (P[3 * i] - sx - e.o[0]) * 1e3, dy = (P[3 * i + 1] - sy - e.o[1]) * 1e3, dz = (P[3 * i + 2] - sz - e.o[2]) * 1e3;
            q[3 * i] = dx * e.x[0] + dy * e.x[1] + dz * e.x[2];
            q[3 * i + 1] = dx * e.y[0] + dy * e.y[1] + dz * e.y[2];
            q[3 * i + 2] = dx * e.g[0] + dy * e.g[1] + dz * e.g[2];
        }
        return q;
    });
}

function facingOf(P, F, nt, eyes) {
    const facing = [new Uint8Array(nt), new Uint8Array(nt)];
    for (let t = 0; t < nt; t++) {
        const a = 3 * F[3 * t], b = 3 * F[3 * t + 1], c = 3 * F[3 * t + 2];
        const ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2];
        const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, nl = Math.hypot(nx, ny, nz) || 1;
        for (let si = 0; si < 2; si++) {
            const g = eyes[SIDES[si]].g;
            facing[si][t] = (nx * g[0] + ny * g[1] + nz * g[2]) / nl > 0.05 ? 1 : 0;
        }
    }
    return facing;
}

function* rasterHeights(front, facing, F, nt) {
    const zb = UL.zBox, zs = UL.zStep;
    const zw = Math.round((zb.x[1] - zb.x[0]) / zs) + 1, zh = Math.round((zb.y[1] - zb.y[0]) / zs) + 1;
    const Z = SIDES.map(() => new Float32Array(zw * zh).fill(-1e9));
    for (let si = 0; si < 2; si++) {
        const q = front[si], zf = Z[si];
        for (let t = 0; t < nt; t++) {
            if (!(t & 2047) && due()) yield;
            if (!facing[si][t]) continue;
            const a = F[3 * t], b = F[3 * t + 1], c = F[3 * t + 2];
            const ax = q[3 * a], ay = q[3 * a + 1], az = q[3 * a + 2], bx = q[3 * b], by = q[3 * b + 1], bz = q[3 * b + 2];
            const cx = q[3 * c], cy = q[3 * c + 1], cz = q[3 * c + 2];
            const den = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay);
            if (Math.abs(az) > 60 || Math.abs(bz) > 60 || Math.abs(cz) > 60 || Math.abs(den) < 1e-9) continue;
            const x0 = Math.max(0, Math.ceil((Math.min(ax, bx, cx) - zb.x[0]) / zs)), x1 = Math.min(zw - 1, Math.floor((Math.max(ax, bx, cx) - zb.x[0]) / zs));
            const y0 = Math.max(0, Math.ceil((Math.min(ay, by, cy) - zb.y[0]) / zs)), y1 = Math.min(zh - 1, Math.floor((Math.max(ay, by, cy) - zb.y[0]) / zs));
            for (let iy = y0; iy <= y1; iy++) {
                const py = zb.y[0] + iy * zs;
                for (let ix = x0; ix <= x1; ix++) {
                    const px = zb.x[0] + ix * zs;
                    const w1 = ((px - ax) * (cy - ay) - (cx - ax) * (py - ay)) / den, w2 = ((bx - ax) * (py - ay) - (px - ax) * (by - ay)) / den;
                    if (w1 < -1e-4 || w2 < -1e-4 || w1 + w2 > 1 + 1e-4) continue;
                    const z = az + w1 * (bz - az) + w2 * (cz - az);
                    if (z > zf[iy * zw + ix]) zf[iy * zw + ix] = z;
                }
            }
        }

        for (let pass = 0; pass < 200; pass++) {
            if (due()) yield;
            let left = 0;
            const nxt = zf.slice();
            for (let iy = 0; iy < zh; iy++) {
                for (let ix = 0; ix < zw; ix++) {
                    const k = iy * zw + ix;
                    if (zf[k] > -1e8) continue;
                    let s = 0, n = 0;
                    if (ix > 0 && zf[k - 1] > -1e8) { s += zf[k - 1]; n++; }
                    if (ix < zw - 1 && zf[k + 1] > -1e8) { s += zf[k + 1]; n++; }
                    if (iy > 0 && zf[k - zw] > -1e8) { s += zf[k - zw]; n++; }
                    if (iy < zh - 1 && zf[k + zw] > -1e8) { s += zf[k + zw]; n++; }
                    if (n) nxt[k] = s / n; else left++;
                }
            }
            zf.set(nxt);
            if (!left) break;
        }
    }
    return { Z, zw, zh };
}
function* headFields(sex, headGeo, eyes, pack, near = null) {
    const key = `${sex}:${headGeo.attributes.position.count}:${eyes.L.o.join(',')}`;
    if (FIELDS.has(key)) return FIELDS.get(key);
    const t0 = performance.now();
    const P = attrArray(headGeo, 'position'), UV = attrArray(headGeo, 'uv'), F = headGeo.index.array;
    const nv = P.length / 3, nt = F.length / 3;
    if (due(2)) yield;
    const front = frontOf(P, nv, eyes), facing = facingOf(P, F, nt, eyes);

    const { Z, zw, zh } = yield* rasterHeights(front, facing, F, nt);

    const boxV = [];
    for (let i = 0; i < nv; i++) {
        for (let si = 0; si < 2; si++) {
            const q = front[si], zb = UL.zBox;
            if (q[3 * i] >= zb.x[0] && q[3 * i] <= zb.x[1] && q[3 * i + 1] >= zb.y[0] && q[3 * i + 1] <= zb.y[1] && Math.abs(q[3 * i + 2]) <= 60) { boxV.push(i); break; }
        }
    }

    const bx_ = UL.box;
    const take = [];
    let u0 = 1e9, u1 = -1e9, v0 = 1e9, v1 = -1e9;
    for (let t = 0; t < nt; t++) {
        if (!(t & 1023) && due()) yield;
        const a = F[3 * t], b = F[3 * t + 1], c = F[3 * t + 2];

        const cxL = (front[0][3 * a] + front[0][3 * b] + front[0][3 * c]) / 3, cxR = (front[1][3 * a] + front[1][3 * b] + front[1][3 * c]) / 3;
        const si = cxL >= cxR ? 0 : 1;
        if (!facing[si][t]) continue;
        const q = front[si];
        const xs = [q[3 * a], q[3 * b], q[3 * c]], ys = [q[3 * a + 1], q[3 * b + 1], q[3 * c + 1]];
        if (Math.max(...xs) < bx_.x[0] || Math.min(...xs) > bx_.x[1] || Math.max(...ys) < bx_.y[0] || Math.min(...ys) > bx_.y[1]) continue;
        if (Math.abs(q[3 * a + 2] + q[3 * b + 2] + q[3 * c + 2]) / 3 > 40) continue;

        const cu = (UV[2 * a] + UV[2 * b] + UV[2 * c]) / 3, cv = (UV[2 * a + 1] + UV[2 * b + 1] + UV[2 * c + 1]) / 3;
        if (near && (cu < near[0] - UL.grow || cu > near[0] + near[2] + UL.grow || cv < near[1] - UL.grow || cv > near[1] + near[3] + UL.grow)) continue;
        take.push(t, si);
        for (const i of [a, b, c]) { u0 = Math.min(u0, UV[2 * i]); u1 = Math.max(u1, UV[2 * i]); v0 = Math.min(v0, UV[2 * i + 1]); v1 = Math.max(v1, UV[2 * i + 1]); }
    }
    const [PW, PH] = pack;
    const rx0 = Math.max(0, Math.floor(u0 * PW) - UL.pad), ry0 = Math.max(0, Math.floor(v0 * PH) - UL.pad);
    const rx1 = Math.min(PW, Math.ceil(u1 * PW) + UL.pad), ry1 = Math.min(PH, Math.ceil(v1 * PH) + UL.pad);
    const tw = rx1 - rx0, th = ry1 - ry0;
    const mapXY = new Float32Array(2 * tw * th), mapS = new Uint8Array(tw * th);
    for (let k = 0; k < take.length; k += 2) {
        if (due()) yield;
        const t = take[k], si = take[k + 1], q = front[si];
        const a = F[3 * t], b = F[3 * t + 1], c = F[3 * t + 2];
        const au = UV[2 * a] * PW, av = UV[2 * a + 1] * PH, bu = UV[2 * b] * PW, bv = UV[2 * b + 1] * PH, cu = UV[2 * c] * PW, cv = UV[2 * c + 1] * PH;
        const den = (bu - au) * (cv - av) - (cu - au) * (bv - av);
        if (Math.abs(den) < 1e-12) continue;
        const x0 = Math.max(rx0, Math.floor(Math.min(au, bu, cu)) - 1), x1 = Math.min(rx1 - 1, Math.ceil(Math.max(au, bu, cu)) + 1);
        const y0 = Math.max(ry0, Math.floor(Math.min(av, bv, cv)) - 1), y1 = Math.min(ry1 - 1, Math.ceil(Math.max(av, bv, cv)) + 1);
        for (let y = y0; y <= y1; y++) {
            for (let x = x0; x <= x1; x++) {
                const px = x + 0.5, py = y + 0.5;
                const w1 = ((px - au) * (cv - av) - (cu - au) * (py - av)) / den, w2 = ((bu - au) * (py - av) - (px - au) * (bv - av)) / den;
                if (w1 < -0.02 || w2 < -0.02 || w1 + w2 > 1.02) continue;
                const j = (y - ry0) * tw + (x - rx0);
                mapXY[2 * j] = q[3 * a] + w1 * (q[3 * b] - q[3 * a]) + w2 * (q[3 * c] - q[3 * a]);
                mapXY[2 * j + 1] = q[3 * a + 1] + w1 * (q[3 * b + 1] - q[3 * a + 1]) + w2 * (q[3 * c + 1] - q[3 * a + 1]);
                mapS[j] = si + 1;
            }
        }
    }

    let zone = null;
    const zj = browZone()?.[sex];
    if (zj) {
        zone = new Float32Array(tw * th).fill(1);
        const zg = [zj.L, zj.R], zx0 = browZone().x0, zy0 = browZone().y0, zst = browZone().step;
        for (let j = 0; j < tw * th; j++) {
            if (!(j & 4095) && due()) yield;
            const si = mapS[j];
            if (!si) continue;
            const gx = clampN((mapXY[2 * j] - zx0) / zst, 0, zj.w - 1.001), gy = clampN((mapXY[2 * j + 1] - zy0) / zst, 0, zj.h - 1.001);
            const ix = Math.floor(gx), iy = Math.floor(gy), tx = gx - ix, ty = gy - iy, g = zg[si - 1], k = iy * zj.w + ix;
            const f = ((g[k] * (1 - tx) + g[k + 1] * tx) * (1 - ty) + (g[k + zj.w] * (1 - tx) + g[k + zj.w + 1] * tx) * ty) / 100;
            zone[j] = 1 / Math.max(1, f);
        }
    }
    const out = { Z, zw, zh, tw, th, mapXY, mapS, zone, rect: [rx0 / PW, ry0 / PH, tw / PW, th / PH], triangles: take.length / 2,
        box: Int32Array.from(boxV) };
    FIELDS.set(key, out);
    console.log(`[human brows] the head's fields for ${sex} (once a head: two height fields ${zw} x ${zh}, the underlay's map ${tw} x ${th} texels `
        + `over ${out.triangles} triangles${zone ? ', the painted zone' : ''}): ${(performance.now() - t0).toFixed(0)} ms`);
    return out;
}

const BEGUN = new WeakSet();
function* paintOf(fld, gw, gh) {
    const n = fld.tw * fld.th, zone = fld.zone, bare = zone ? new Uint8Array(n) : null, reach = [];
    for (let j = 0; j < n; j++) {
        if (!(j & 4095) && due()) yield;
        if (bare) bare[j] = Math.round(255 * (1 - (1 - zone[j]) * (1 - Math.min(1, 3 * 0))));
        if (!fld.mapS[j]) continue;
        const gx = (fld.mapXY[2 * j] - UL.box.x[0]) / UL.step, gy = (fld.mapXY[2 * j + 1] - UL.box.y[0]) / UL.step;
        if (gx >= 0 && gy >= 0 && gx <= gw - 1.001 && gy <= gh - 1.001) reach.push(j);
    }

    const lies = new Float32Array(reach.length);
    for (let q = 0; q < reach.length; q++) { if (!(q & 1023) && due()) yield; const j = reach[q]; lies[q] = 1 - sstep(2.4, 4.4, zSlope(fld, fld.mapS[j] - 1, fld.mapXY[2 * j], fld.mapXY[2 * j + 1])); }
    return { reach: Int32Array.from(reach), bare, lies };
}
let ZONE = null;
function browZone() {
    if (ZONE === null) {
        try { ZONE = JSON.parse(new TextDecoder().decode(fileBytes(`${BROW_SLOTS.dir}/brow_zone.json`))); } catch (_) { ZONE = false; }
    }
    return ZONE || null;
}

function zAt(fld, si, x, y) {
    const zb = UL.zBox, zs = UL.zStep, Zf = fld.Z[si];
    const gx = clampN((x - zb.x[0]) / zs, 0, fld.zw - 1.001), gy = clampN((y - zb.y[0]) / zs, 0, fld.zh - 1.001);
    const ix = Math.floor(gx), iy = Math.floor(gy), tx = gx - ix, ty = gy - iy, k = iy * fld.zw + ix;
    return (Zf[k] * (1 - tx) + Zf[k + 1] * tx) * (1 - ty) + (Zf[k + fld.zw] * (1 - tx) + Zf[k + fld.zw + 1] * tx) * ty;
}
function zSlope(fld, si, x, y) {
    const h = UL.zStep;
    const sx = (zAt(fld, si, x + h, y) - zAt(fld, si, x - h, y)) / (2 * h), sy = (zAt(fld, si, x, y + h) - zAt(fld, si, x, y - h)) / (2 * h);
    return Math.sqrt(1 + sx * sx + sy * sy);
}

function unrolled(fld, si) {
    const have = fld.way || (fld.way = []);
    if (have[si]) return have[si];
    const { zw, zh } = fld, Zf = fld.Z[si], zs = UL.zStep, way = new Float32Array(zw * zh), i0 = Math.round(-UL.zBox.x[0] / zs);
    for (let iy = 0; iy < zh; iy++) {
        const r = iy * zw;
        for (let ix = i0 + 1; ix < zw; ix++) way[r + ix] = way[r + ix - 1] + Math.hypot(zs, Zf[r + ix] - Zf[r + ix - 1]);
        for (let ix = i0 - 1; ix >= 0; ix--) way[r + ix] = way[r + ix + 1] - Math.hypot(zs, Zf[r + ix] - Zf[r + ix + 1]);
    }
    return (have[si] = way);
}
function ontoSkin(fld, si, x, y) {
    const w = unrolled(fld, si), zs = UL.zStep, gx = clampN((x - UL.zBox.x[0]) / zs, 0, fld.zw - 1.001), gy = clampN((y - UL.zBox.y[0]) / zs, 0, fld.zh - 1.001);
    const ix = Math.floor(gx), iy = Math.floor(gy), tx = gx - ix, ty = gy - iy, k = iy * fld.zw + ix;
    return (w[k] * (1 - tx) + w[k + 1] * tx) * (1 - ty) + (w[k + fld.zw] * (1 - tx) + w[k + fld.zw + 1] * tx) * ty;
}
function offSkin(fld, si, s, y) {
    const w = unrolled(fld, si), n = fld.zw, zs = UL.zStep, gy = clampN((y - UL.zBox.y[0]) / zs, 0, fld.zh - 1.001), iy = Math.floor(gy), ty = gy - iy;
    const at = (r) => { let a = 0, b = n - 1; while (b - a > 1) { const m = (a + b) >> 1; if (w[r * n + m] <= s) a = m; else b = m; } return a + clampN((s - w[r * n + a]) / (w[r * n + b] - w[r * n + a] || 1), 0, 1); };
    return UL.zBox.x[0] + zs * (at(iy) * (1 - ty) + at(iy + 1) * ty);
}

function coatGeo(ctl) { return ctl?.meshes?.[0]?.geometry || null; }

function builtRows(T) {
    const n = T.nv / 2, wide = new Float32Array(n), P = T.pos0;
    for (let i = 0; i < n; i++) wide[i] = 0.5 * Math.hypot(P[6 * i] - P[6 * i + 3], P[6 * i + 1] - P[6 * i + 4], P[6 * i + 2] - P[6 * i + 5]);
    return { wide, lift: null };
}
function furCentre(geo) { return geo.attributes._furcenter || geo.attributes.furCenter || null; }

function* cardTable(fh, ctl, tab) {
    const geo = coatGeo(ctl);
    const an = fh.man.anchors;
    if (!geo || !an || !tab) return null;
    const cv = yield fh.cg.parser.getDependency('accessor', an.card_vertices);
    const n = cv.count;
    if (tab.r.length !== n) return null;
    const first = new Int32Array(n), count = new Int32Array(n), i0 = new Int32Array(n), ni = new Int32Array(n);
    let io = 0;
    for (let k = 0; k < n; k++) {
        first[k] = cv.getX(k); count[k] = cv.getY(k);
        i0[k] = io; ni[k] = 6 * (count[k] / 2 - 1); io += ni[k];
    }
    const pos = geo.attributes.position;

    if (io !== geo.index.count || pos.isInterleavedBufferAttribute) return null;
    return { geo, n, first, count, i0, ni, r: Float32Array.from(tab.r), rank: Int32Array.from(tab.rank),
        index0: geo.index.array.slice(), pos0: Float32Array.from(pos.array), nv: pos.count, ctr: furCentre(geo) };
}

function writeIndex(T, ctl, alive) {
    const ranks = ctl.manifest.ranks || 4, prim = ctl.manifest.primitives[0];
    const out = T.geo.index.array;
    let o = 0, cards = 0;
    const pre = [];
    for (let rk = 0; rk < ranks; rk++) {
        for (let k = 0; k < T.n; k++) {
            if (T.rank[k] !== rk || !alive[k]) continue;
            out.set(T.index0.subarray(T.i0[k], T.i0[k] + T.ni[k]), o);
            o += T.ni[k]; cards++;
        }
        pre.push(o);
    }
    out.fill(0, o);
    T.geo.index.needsUpdate = true;
    for (let rk = 0; rk < ranks; rk++) prim.rank_index_end[rk] = pre[rk];
    prim.cards = cards;
    return { cards, triangles: o / 3 };
}

function writeRest(T, rest, api) {
    const rec = api?._identity?.coats?.find((c) => c.geo === T.geo) || null;
    const ctr = T.ctr;
    const mid = (i) => [(rest[3 * i] + rest[3 * (i ^ 1)]) / 2, (rest[3 * i + 1] + rest[3 * (i ^ 1) + 1]) / 2, (rest[3 * i + 2] + rest[3 * (i ^ 1) + 2]) / 2];
    if (rec) {
        rec.pos0.set(rest);
        if (rec.ctr0) for (let i = 0; i < T.nv; i++) { const m = mid(i); rec.ctr0[3 * i] = m[0]; rec.ctr0[3 * i + 1] = m[1]; rec.ctr0[3 * i + 2] = m[2]; }
    }

    T.geo.attributes.position.array.set(rest);
    T.geo.attributes.position.needsUpdate = true;
    if (ctr) { for (let i = 0; i < T.nv; i++) { const m = mid(i); ctr.setXYZ(i, m[0], m[1], m[2]); } ctr.needsUpdate = true; }
    T.geo.boundingSphere = null; T.geo.boundingBox = null;
    return !!rec;
}

function dropCoat(ctl, cg) {
    const seen = new Set();
    const drop = (t) => { if (t && t.isTexture && !seen.has(t)) { seen.add(t); t.dispose(); } };
    const dropMaterial = (m) => {
        if (!m || !m.isMaterial) return;
        for (const k of ['map', 'emissiveMap', 'alphaMap', 'normalMap', 'aoMap', 'roughnessMap', 'metalnessMap']) drop(m[k]);
        m.dispose?.();
    };
    for (const m of ctl?.meshes || []) {
        m.geometry?.dispose?.();
        const s = m.userData?.coatSources;
        if (s) { drop(s.pack); drop(s.attributes); drop(s.tip); dropMaterial(s.src); }
    }
    for (const set of [ctl?.packs, ctl?.tips]) for (const t of Object.values(set || {})) drop(t);
    cg?.scene?.traverse?.((o) => { if (o.isMesh) { o.geometry?.dispose?.(); for (const m of [].concat(o.material || [])) dropMaterial(m); } });
}

const interp = (xs, ys, x) => {
    const n = xs.length;
    if (x <= xs[0]) return ys[0];
    if (x >= xs[n - 1]) return ys[n - 1];
    let lo = 0, hi = n - 1;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (xs[m] <= x) lo = m; else hi = m; }
    return ys[lo] + (ys[hi] - ys[lo]) * (x - xs[lo]) / (xs[hi] - xs[lo]);
};
function hash01(i, seed) {
    let x = (Math.imul(i | 0, 0x9E3779B1) ^ Math.imul(seed | 0, 0x85EBCA77)) >>> 0;
    x ^= x >>> 16; x = Math.imul(x, 0x7FEB352D) >>> 0; x ^= x >>> 15; x = Math.imul(x, 0x846CA68B) >>> 0;
    x ^= x >>> 16;
    return (x >>> 8) / 16777216;
}

function sideOptions(o, si, seed) {
    const a = o.asymmetry || 0;
    if (!a) return o;
    const s = (k) => (2 * hash01(41 + k, seed) - 1) * (si === 0 ? 1 : -1);
    return { ...o, height: o.height + 0.8 * a * s(1), tail: o.tail + 1.2 * a * s(2), arch: o.arch * (1 + 0.10 * a * s(3)),
        thickness: o.thickness * (1 + 0.05 * a * s(4)), density: o.density * (1 + 0.06 * a * s(5)) };
}

function warpPoint(ax, o, x, y, out) {
    const u = (x - ax.xh) / (ax.xt - ax.xh), uc = clampN(u, 0, 1);
    const yA = interp(ax.xs, ax.ax, x);
    let d = (y - yA) * o.thickness;
    const chord = ax.ax[0] + (ax.ax[ax.ax.length - 1] - ax.ax[0]) * uc;
    let nx = x, ny = yA + (yA - chord) * (o.arch - 1) + o.height;
    if (o.tail) { const w = sstep(0.55, 1.0, u); nx += o.tail * w * ax.tailDir[0]; ny += o.tail * w * ax.tailDir[1]; }
    if (o.spacing) { const w = 1 - sstep(0.0, 0.5, u); nx += 0.5 * o.spacing * w * ax.headDir[0]; ny += 0.5 * o.spacing * w * ax.headDir[1]; }
    out[0] = nx; out[1] = ny + d;
}
function axisOf(e) {
    const n = e.xs.length, dir = (i, j) => { const dx = e.xs[j] - e.xs[i], dy = e.ax[j] - e.ax[i], l = Math.hypot(dx, dy) || 1; return [dx / l, dy / l]; };
    return { xh: e.xh, xt: e.xt, xs: e.xs, ax: e.ax, half: e.half, tailDir: dir(Math.round(0.85 * (n - 1)), n - 1), headDir: dir(0, Math.round(0.2 * (n - 1))) };
}

const FALL = { up: { F: { high_arch: 5.6, rounded: 2.6 }, M: { high_arch: 3.4, rounded: 3.0 } }, from: 0.70, end: 1.3 };
function fallOf(e, up) {
    const n = e.xs.length, y = Array.from(e.ax), span = e.xt - e.xh, x0 = e.xh + FALL.from * span, h = span / 40, y0 = interp(e.xs, e.ax, x0), y1 = e.ax[n - 1] + up, w = e.xt - x0;
    const s0 = (interp(e.xs, e.ax, x0 + h) - interp(e.xs, e.ax, x0 - h)) / (2 * h), s1 = FALL.end * (y1 - y0) / w;
    for (let i = 0; i < n; i++) {
        const t = (e.xs[i] - x0) / w, a = t * t * t, b = t * t;
        if (t > 0) y[i] = (2 * a - 3 * b + 1) * y0 + (a - 2 * b + t) * w * s0 + (3 * b - 2 * a) * y1 + (a - b) * w * s1;
    }
    return y;
}

function road(xs, ys) {
    const n = xs.length, s = new Float64Array(n), tx = new Float64Array(n), ty = new Float64Array(n);
    for (let i = 1; i < n; i++) s[i] = s[i - 1] + Math.hypot(xs[i] - xs[i - 1], ys[i] - ys[i - 1]);
    for (let i = 0; i < n; i++) { const a = Math.max(0, i - 1), b = Math.min(n - 1, i + 1), l = Math.hypot(xs[b] - xs[a], ys[b] - ys[a]) || 1; tx[i] = (xs[b] - xs[a]) / l; ty[i] = (ys[b] - ys[a]) / l; }
    return { xs, ys, s, tx, ty, n };
}

function onRoad(R, s, out) {
    let i = 0, hi = R.n - 1;
    while (hi - i > 1) { const m = (i + hi) >> 1; if (R.s[m] <= s) i = m; else hi = m; }
    const l = R.s[i + 1] - R.s[i] || 1e-9, t = (s - R.s[i]) / l, c = clampN(t, 0, 1), past = (t - c) * l;
    let tx = R.tx[i] + (R.tx[i + 1] - R.tx[i]) * c, ty = R.ty[i] + (R.ty[i + 1] - R.ty[i]) * c;
    const q = Math.hypot(tx, ty) || 1; tx /= q; ty /= q;
    out[0] = R.xs[i] + (R.xs[i + 1] - R.xs[i]) * c + past * tx; out[1] = R.ys[i] + (R.ys[i + 1] - R.ys[i]) * c + past * ty;
    out[2] = tx; out[3] = ty; out[4] = i; out[5] = t;
    return out;
}

function besideRoad(R, x, y, out, tmp) {
    let best = Infinity, s = 0;
    for (let i = 0; i + 1 < R.n; i++) {
        const ux = R.xs[i + 1] - R.xs[i], uy = R.ys[i + 1] - R.ys[i], uu = ux * ux + uy * uy || 1e-9;
        const t = clampN(((x - R.xs[i]) * ux + (y - R.ys[i]) * uy) / uu, i ? 0 : -1e6, i + 2 < R.n ? 1 : 1e6), dx = x - R.xs[i] - t * ux, dy = y - R.ys[i] - t * uy, q = dx * dx + dy * dy;
        if (q < best) { best = q; s = R.s[i] + t * Math.sqrt(uu); }
    }
    for (let k = 0; k < 4; k++) { onRoad(R, s, tmp); s += (x - tmp[0]) * tmp[2] + (y - tmp[1]) * tmp[3]; }
    onRoad(R, s, tmp);
    out[0] = s; out[1] = (y - tmp[1]) * tmp[2] - (x - tmp[0]) * tmp[3];
    return out;
}

const FRONTS = new Tables(16), FANS = new Tables(4), PAINT = new Tables(4);

export const bindFaceHair = (ctx) => whole(faceHairSteps(ctx));

export function* faceHairSteps(ctx) {
    const st = { ctx, brows: { shape: null, thickness: 1, density: 1, tail: 0, spacing: 0, height: 0, arch: 1, asymmetry: 0, colour: 'natural' },
        lashes: { length: 1, density: 1, curl: 0, colour: 'natural', upper: {}, lower: {} }, B: null, L: null, said: [] };
    const seed = (ctx.seed | 0) || (ctx.sex === 'M' ? 5 : 3);

    function* tables(only = null) {
        const { faceHair: fh, faceCoats: fc } = ctx;
        const b2 = (!only || only === 'brows') && fh.brows?.man?.brow2, l2 = (!only || only === 'lashes') && fh.lashes?.man?.lash2;
        if (!only || only === 'brows') st.B = null;
        if (!only || only === 'lashes') st.L = null;
        if (b2 && fc.brows) {
            const T = yield* cardTable(fh.brows, fc.brows, b2.cards);
            if (T) {
                T.side = Int8Array.from(b2.cards.side); T.hairs = Int16Array.from(b2.cards.hairs);
                T.fine = Uint8Array.from(b2.cards.fine || b2.cards.side.map(() => 0));
                T.axis = [axisOf(b2.eyes.L), axisOf(b2.eyes.R)];
                T.eyes = [b2.eyes.L, b2.eyes.R];
                T.own = single(fh.brows.man);
                if (T.own) { T.mm2 = Float32Array.from(b2.cards.mm2); T.row = Int32Array.from(b2.cards.row); T.phase = Float32Array.from(b2.cards.phase); { const q = T.geo.attributes._furdata ?? T.geo.attributes.furData; T.rnd = Float32Array.from(T.first, (f) => q.getX(f)); } T.lines = b2.lines; T.stroke = b2.stroke; T.built = builtRows(T); T.wide = T.built.wide; T.lift = T.built.lift; }
                T.fall = T.eyes.map((e) => (T.own ? e.ax : fallOf(e, FALL.up[ctx.sex]?.[b2.shape] || 0)));

                T.innerFan=b2.shape==='soft_arch'
                    && ((ctx.sex==='F' && T.n===1123 && T.nv===7048)
                        || (ctx.sex==='M' && T.n===1007 && T.nv===6758))
                    && BROW_SLOTS.dir===`${W}/human_creator/brows2/assets`
                    && BROW_SLOTS.brows(ctx.sex,'soft_arch')===`${W}/human_creator/face/soft784/brows_${ctx.sex}_soft_arch.glb`;
                T.rMax = b2.r_max || 1;

                T.front = null;
                st.B = T;
                st.brows.shape = b2.shape || null;
            } else st.said.push('brows: the coat\'s card table does not match its cards: no options on it');
        }
        if (l2 && fc.lashes) {
            const T = yield* cardTable(fh.lashes, fc.lashes, l2.cards);
            if (T) { T.lid = Int8Array.from(l2.cards.lid); T.u = Float32Array.from(l2.cards.u); T.rMax = l2.r_max || 1; st.L = T; } else st.said.push('lashes: the coat\'s card table does not match its cards: no options on it');
        }
    }
    function browFront(T) {
        if (T.front) return T.front;
        const fld = ctx.underlay?.fields;
        if (!fld) return null;

        const key = [fld, ctx.sex, !!T.innerFan, ...[T.pos0, T.first, T.count, T.side].map(fixed), JSON.stringify(T.eyes)], known = FRONTS.get(key);
        if (known) return T.front = { ...known, base: known, wx: known.x.slice(), wy: known.y.slice() };
        const x = new Float32Array(T.nv), y = new Float32Array(T.nv), hn = new Float32Array(T.nv), sd = new Uint8Array(T.nv);
        for (let k = 0; k < T.n; k++) {
            const si = T.side[k], e = T.eyes[si];
            for (let i = T.first[k]; i < T.first[k] + T.count[k]; i++) {
                const dx = (T.pos0[3 * i] - e.o[0]) * 1e3, dy = (T.pos0[3 * i + 1] - e.o[1]) * 1e3, dz = (T.pos0[3 * i + 2] - e.o[2]) * 1e3;
                x[i] = dx * e.x[0] + dy * e.x[1] + dz * e.x[2];
                y[i] = dx * e.y[0] + dy * e.y[1] + dz * e.y[2];
                const z = dx * e.g[0] + dy * e.g[1] + dz * e.g[2];
                hn[i] = (z - zAt(fld, si, x[i], y[i])) / zSlope(fld, si, x[i], y[i]);
                sd[i] = si;
            }
        }
        T.front = { x, y, hn, sd };

        const sink = T.front.sink = new Float32Array(T.nv);
        for(let k=0;k<T.n;k++){
            const f=T.first[k], rows=T.count[k]/2, si=T.side[k], ax=T.axis[si];
            const u=((x[f]+x[f+1])*.5-ax.xh)/(ax.xt-ax.xh);
            const end=Math.max(1-sstep(.13,.34,u),sstep(.58,.82,u));
            const take=clampN((hn[f]+hn[f+1])*.5-.012,0,.19)*(.24+.76*end);
            for(let r=0;r<rows;r++){
                const t=r/(rows-1);
                sink[f+r*2]=sink[f+r*2+1]=take*(1-sstep(.03,.39,t));

                const l=f+r*2;
                const lift=sstep(.795,.9,u)*sstep(.18,.74,t);
                const h=.5*(hn[l]+hn[l+1]);
                const center=clampN(h,.12+.39*t,.17+.68*t);
                const roll=clampN(.5*(hn[l+1]-hn[l]),-.09,.09);
                sink[l]+=lift*(hn[l]-center+roll);
                sink[l+1]+=lift*(hn[l+1]-center-roll);
            }
        }
        const base = FRONTS.set(key, T.front);
        return T.front = { ...base, base, wx: x.slice(), wy: y.slice() };
    }

    let theirs=!!ctx.defaultBrow, natural=theirs;
    const settle=()=>{ natural=theirs && !st.B?.own; plainPrint=natural; };

    let firstWear=true, plainPrint=natural;
    const portraitShare=()=>plainPrint && natural
        ? 1 : 0;
    const family=(ctx.seed??seed)|0;
    const q0=hash01(218,family), q1=hash01(212,family);

    const mine=(o,si)=>{ const e=(q1-.5)*(si===0?1:-1); return { ...o, height:o.height+.7*(q0-.5)+.55*e, arch:o.arch*(1+.14*(q0-.5)+.05*e), tail:o.tail+1.6*(q1-.5)-.7*e, thickness:o.thickness*(1+.07*(q1-.5)) }; };
    const options=o=>[sideOptions(o,0,seed),sideOptions(o,1,seed)].map((q,si)=>(st.B?.own && theirs ? mine(q,si) : q));
    function ageWeight(){
        const age=ctx.age?.()??30;
        if(st.B?.own)return .72*sstep(46,84,age);
        return .34+.14*q0+.48*sstep(44,81,age);
    }
    function wear(T,os){
        const alive=new Uint8Array(T.n),F=natural?browFront(T):null, G=natural?null:browFront(T), at=[0,0], tmp=new Array(6);
        if(T.own && G && !T.at){
            T.at=new Float32Array(2*T.n); const Rd=T.axis.map((q)=>road(q.xs,q.ax));
            for(let k=0;k<T.n;k++){ const f=T.first[k],ax=T.axis[T.side[k]],x=.5*(G.x[f]+G.x[f+1]); besideRoad(Rd[T.side[k]],x,.5*(G.y[f]+G.y[f+1]),at,tmp); T.at[2*k]=(x-ax.xh)/(ax.xt-ax.xh); T.at[2*k+1]=at[1]/Math.max(.5,interp(ax.xs,ax.half,x)*tmp[2]); }
        }
        const age=T.ageWeight=ageWeight();
        for(let k=0;k<T.n;k++){
            const side=T.side[k], q=os[side], ax=T.axis[side];
            const grow=Math.pow(Math.max(q.thickness,.3),.85)*(1+.5*Math.max(0,q.tail)/(ax.xt-ax.xh));
            let density=q.density*grow;
            if(T.own && theirs && age>0 && T.at){
                const u=T.at[2*k], d=Math.abs(T.at[2*k+1]);
                density*=(1-.62*age*sstep(.50,.96,u))*(1-.34*age*sstep(.50,1.05,d));
            }
            if(T.own && T.at && q.thickness<1)density*=1-clampN((1-q.thickness)/.4,0,1)*(1-sstep(.02,.09,T.at[2*k]));
            if(F){
                const f=T.first[k],x=.5*(F.x[f]+F.x[f+1]),y=.5*(F.y[f]+F.y[f+1]);
                const u=(x-ax.xh)/(ax.xt-ax.xh);
                const d=Math.abs(y-interp(ax.xs,ax.ax,x))/Math.max(.5,interp(ax.xs,ax.half,x));
                density*= (1-.46*age*sstep(.54,.94,u))*(1-.31*age*sstep(.57,1.06,d)*(1-.72*T.fine[k]));

                const slim=1-sstep(43.5,46.,ax.xt-ax.xh);
                density*=1+slim*sstep(.68,.84,u)*(1-sstep(.45,1.,d))*(T.fine[k] ? .54 : .17);
                density*=1-slim*sstep(.908,.953,u);
            }

            if(G && (!T.own || q.thickness<1)){
                const f=T.first[k],R=T.flat||(T.flat=T.axis.map((q)=>road(q.xs,q.ax))),x=.5*(G.x[f]+G.x[f+1]);
                const u=(x-ax.xh)/(ax.xt-ax.xh),w=sstep(.62,.82,u)*(T.own ? clampN((1-q.thickness)/.4,0,1) : 1);
                if(w>0){
                    const d=Math.abs(besideRoad(R[side],x,.5*(G.y[f]+G.y[f+1]),at,tmp)[1])/Math.max(.5,interp(ax.xs,ax.half,x)*tmp[2]);
                    density*=1+w*(.60-.95*sstep(.25,1.05,d));
                }
            }
            alive[k]=!st.off && T.r[k]<=Math.min(T.rMax,density)?1:0;
        }

        if(natural && plainPrint && T.innerFan && ctx.sex==='M' &&
            T.first[1]===8 && T.side[1]===T.side[22] && alive[1] && T.r[22]<=T.rMax){
            alive[22]=1;
        }
        T.alive=alive;
        return writeIndex(T,ctx.faceCoats.brows,alive);
    }

    function templeFlow(T,F){
        if(F.base.templeFlow)return F.base.templeFlow;
        const tail=[],angles=[[],[]],shift=new Float32Array(T.nv*2);
        for(let k=0;k<T.n;k++){
            const side=T.side[k],ax=T.axis[side],f=T.first[k],last=f+T.count[k]-2;
            const x=.5*(F.x[f]+F.x[f+1]),y=.5*(F.y[f]+F.y[f+1]);
            const span=ax.xt-ax.xh,u=(x-ax.xh)/span;
            if(u<.78)continue;
            const run=.5*(F.x[last]+F.x[last+1])-x, fall=y-.5*(F.y[last]+F.y[last+1]);
            if(run<=0 || fall<=0)continue;
            const slope=fall/run;
            if(u<.94 && run>2. && slope>.15 && slope<.88)angles[side].push(slope);
            if(u>.86 && fall>1.85)tail.push({side,f,last,span,u,run,fall,slope});
        }
        const flow=angles.map(a=>{
            a.sort((x,y)=>x-y);
            return a.length ? clampN(a[a.length>>1],.38,.64) : .52;
        });
        for(const {side,f,last,span,u,run,fall,slope} of tail){

            const tuck=last===f+2 ? (1-sstep(43.5,46.,span))*sstep(.905,.93,u) : 0;
            const cross=Math.max(sstep(.81,1.17,slope),tuck*sstep(.59,.79,slope));
            const ax=T.axis[side],x=.5*(F.x[f]+F.x[f+1]),y=.5*(F.y[f]+F.y[f+1]);
            const height=(y-interp(ax.xs,ax.ax,x))/Math.max(.5,interp(ax.xs,ax.half,x));
            const narrow=1-sstep(43.5,46.,span);
            const lower=last===f+2 ? narrow*sstep(.89,.91,u)*sstep(.47,.72,-height) : 0;
            const top=narrow*sstep(.86,.89,u)*sstep(.12,.35,height)*(1-sstep(.64,.95,height));

            const rim=top*sstep(2.8,3.65,run)*sstep(.87,.89,u);
            const short=last===f+2 ? rim*sstep(.51,.63,slope) : 0;
            const gain=Math.max(short,lower,sstep(.86,.888,u)*sstep(1.85,2.95,fall)*cross);
            if(gain===0)continue;
            const excess=Math.max(0,fall-flow[side]*run);
            const out=gain*(Math.min(.89,.36*excess+.59*tuck+.08*lower)+.14*rim+.37*short);
            const lift=gain*Math.max(2.63*lower,1.06*short,(1-.52*top+.48*rim)*Math.min(1.42,.66*excess+.30*tuck));
            for(let i=f+2;i<=last;i+=2){
                const t=(i-f)/(last-f);
                shift[2*i]=shift[2*i+2]=out*t;
                shift[2*i+1]=shift[2*i+3]=lift*t;
            }
        }
        return F.base.templeFlow=shift;
    }
    function combTemple(T,F,P){
        const shifts=templeFlow(T,F), rows=F.templeRows=new Map();
        const V=THREE.Vector3,a=new V(),b=new V(),c=new V(),forward=new V(),newFace=new V();
        const offset=new V(),span=new V(),along=new V(),normal=new V();
        for(let k=0;k<T.n;k++){
            const root=T.first[k],end=root+T.count[k]-2;
            if(!shifts[2*end])continue;
            const ax=T.axis[T.side[k]],narrow=1-sstep(43.5,46.,ax.xt-ax.xh);
            const e=T.eyes[T.side[k]],dx=shifts[2*end],dy=shifts[2*end+1];

            offset.fromArray(e.x).multiplyScalar(dx).addScaledVector(a.fromArray(e.y),dy)
                .addScaledVector(a.fromArray(e.g),-dx*(1+.73*narrow)).multiplyScalar(.001);
            const step=2/(end-root);
            let gain=1;
            for(let i=root;i<end;i+=2){
                for(const corner of [0,1]){
                    a.fromArray(P,(corner ? i+3 : i)*3);
                    b.fromArray(P,(corner ? i+2 : i+1)*3);
                    c.fromArray(P,(corner ? i : i+3)*3);
                    span.subVectors(b,a);
                    along.subVectors(c,a);
                    normal.crossVectors(span,along);
                    forward.copy(along).addScaledVector(offset,corner?-step:step);
                    newFace.crossVectors(span,forward);
                    const r=normal.dot(newFace)/Math.max(1e-22,normal.lengthSq());
                    if(r<.61)gain=Math.min(gain,.39/(1-r));
                }
            }
            if(gain<.15)continue;
            for(let i=root+2;i<=end;i+=2){
                const t=(i-root)/(end-root)*gain;
                rows.set(i,offset.clone().multiplyScalar(t));
                for(const j of [i,i+1]){
                    F.wx[j]+=t*dx;F.wy[j]+=t*dy;
                    a.fromArray(P,j*3).addScaledVector(offset,t).toArray(P,j*3);
                }
            }
        }
    }

    function* rowsAlong(T, F, fld) {
        if (F.base.rows) return F.base.rows;
        const n = T.nv / 2, L = { x: new Float64Array(n), y: new Float64Array(n), s: new Float64Array(n), d: new Float64Array(n), slope: new Float64Array(n) }, a = [0, 0], m = new Array(6);
        L.from = T.axis.map((ax, si) => road(ax.xs.map((v, i) => ontoSkin(fld, si, v, ax.ax[i])), ax.ax));
        for (let k = 0; k < T.n; k++) {
            if (!(k & 15) && due()) yield;
            const si = T.side[k];
            for (let i = T.first[k], end = i + T.count[k]; i < end; i += 2) {
                const ox = (F.x[i] + F.x[i + 1]) / 2, oy = (F.y[i] + F.y[i + 1]) / 2, q = i >> 1;
                besideRoad(L.from[si], ontoSkin(fld, si, ox, oy), oy, a, m);
                L.x[q] = ox; L.y[q] = oy; L.s[q] = a[0]; L.d[q] = a[1]; L.slope[q] = zSlope(fld, si, ox, oy);
            }
        }
        return F.base.rows = L;
    }
    function* layAlong(T, F, os, fld) {
        const x = new Float32Array(T.nv), y = new Float32Array(T.nv), z = new Float32Array(T.nv), P0 = T.pos0, m = new Array(6), q = [0, 0], L = yield* rowsAlong(T, F, fld), from = L.from;
        const wide = T.wide = new Float32Array(T.nv / 2), lift = T.lift = new Float32Array(T.nv);
        const to = T.axis.map((ax, si) => {
            const line = T.fall?.[si] || ax.ax, n = ax.xs.length, b = axisOf({ ...ax, ax: line }), nx = [], ny = [];

            for (let i = 0; i < n; i++) { warpPoint(b, os[si], ax.xs[i], line[i], q); nx.push(from[si].xs[i] + q[0] - ax.xs[i]); ny.push(q[1]); }
            return road(nx, ny);
        });
        const C = [], G = [], across = [0, 0, 0];
        for (let k = 0; k < T.n; k++) {
            if (!(k & 15) && due()) yield;
            const f = T.first[k], rows = T.count[k] / 2, si = T.side[k], e = T.eyes[si], R = from[si], N = to[si], t = os[si].thickness, long = R.s[R.n - 1];
            let s0 = 0, s1 = 0, d0 = 0, comb = 0, turn = 0;
            for (let r = 0; r < rows; r++) {
                const o = (f >> 1) + r, as = L.s[o], ad = L.d[o];
                if (!r) { s0 = as; d0 = ad; comb = sstep(0.66, 0.92, s0 / long); onRoad(R, s0, m); const j = m[4], c = clampN(m[5], 0, 1); s1 = N.s[j] + (N.s[j + 1] - N.s[j]) * c + (m[5] - c) * (R.s[j + 1] - R.s[j]); }
                onRoad(N, s1 + as - s0, m);

                const g = r / Math.max(1, rows - 1), d = t * (d0 * (1 - 0.52 * comb) + (ad - d0) * (1 - 0.75 * comb)) * (1 - 0.35 * comb * g), v = m[1] + m[2] * d, h = offSkin(fld, si, m[0] - m[3] * d, v);
                C[r] = [h, v, zAt(fld, si, h, v)]; G[r] = [m[2], m[3]];
            }
            for (let r = 0; r < rows; r++) {
                const i = f + 2 * r, p = Math.max(0, r - 1), n = Math.min(rows - 1, r + 1), c = C[r], g = r / Math.max(1, rows - 1);
                const sx = (zAt(fld, si, c[0] + 0.7, c[1]) - zAt(fld, si, c[0] - 0.7, c[1])) / 1.4, sy = (zAt(fld, si, c[0], c[1] + 0.7) - zAt(fld, si, c[0], c[1] - 0.7)) / 1.4, up = Math.sqrt(1 + sx * sx + sy * sy), nx = -sx / up, ny = -sy / up, nz = 1 / up;
                let dx = C[n][0] - C[p][0], dy = C[n][1] - C[p][1], dz = C[n][2] - C[p][2]; const l = Math.hypot(dx, dy, dz) || 1; dx /= l; dy /= l; dz /= l;
                across[0] = ny * dz - nz * dy; across[1] = nz * dx - nx * dz; across[2] = nx * dy - ny * dx;
                const wl = Math.hypot(across[0], across[1], across[2]) || 1, way = Math.sign(dx || 1) * Math.sqrt(Math.max(0, 1 - dy * dy)), along = clampN(way * G[r][0] + dy * G[r][1], -1, 1);
                if (!r) {
                    const u = (f >> 1) + Math.min(rows - 1, 1), vx = L.x[u] - L.x[f >> 1], vy = L.y[u] - L.y[f >> 1];
                    turn = vx * (F.y[i] - F.y[i + 1]) - vy * (F.x[i] - F.x[i + 1]) < 0 ? -1 : 1;
                }
                const half = 0.5 * Math.hypot(P0[3 * i] - P0[3 * i + 3], P0[3 * i + 1] - P0[3 * i + 4], P0[3 * i + 2] - P0[3 * i + 5]) * Math.sqrt(1 - along * along * (1 - t * t)), w = 1e3 * half * turn / wl;

                const h0 = (F.hn[i] + F.hn[i + 1]) / 2, steep = sstep(1.5, 2.6, L.slope[i >> 1]), h1 = clampN(h0, 0.03 + 0.60 * g, 0.25 + (s0 < 0.2 * long ? 2.6 : 1.75) * g), hm = h1 + (0.12 + 1.15 * g - h1) * steep;
                wide[i >> 1] = half;
                for (const [j, b] of [[i, 1], [i + 1, -1]]) {
                    const h = lift[j] = hm + (hm === h0 ? clampN(F.hn[j] - hm, -0.12, 0.12) : 0);
                    x[j] = c[0] + b * w * across[0] + h * nx; y[j] = c[1] + b * w * across[1] + h * ny; z[j] = c[2] + b * w * across[2] + h * nz;
                }
            }
        }
        return { x, y, z };
    }
    let seatStamp = null;
    function* applyBrowShape() {
        const T=st.B, o=st.brows;
        if (!T) return null;
        restoreBrowWeights(T);
        const os=options(o);
        const moved=natural||(!!T.fall && !T.own)||os.some(q=>q.thickness!==1||q.tail!==0||q.spacing!==0||q.height!==0||q.arch!==1);
        if(T.own && !moved && T.built){ T.wide=T.built.wide; T.lift=T.built.lift; }
        const drawn=wear(T,os);
        if (due(1)) yield;
        let rest = T.pos0, carried = false;
        const F = moved || T.front ? browFront(T) : null;
        if(F)F.templeRows=null;
        if (moved && F) {
            const fld = ctx.underlay.fields;
            rest = new Float32Array(T.pos0);

            let lowerBand=null, medial=null;
            if(natural && o.shape==='soft_arch' && o.thickness===1 && o.arch===1
                && !o.height && !o.spacing && !o.tail && !o.asymmetry){
                if(!F.base.lowerBand){
                    const band=F.base.lowerBand=new Float32Array(T.nv);
                    for(let k=0;k<T.n;k++){
                        if(T.count[k]!==4)continue;
                        const f=T.first[k],ax=T.axis[T.side[k]],span=ax.xt-ax.xh;
                        const x=(F.x[f]+F.x[f+1])*.5,y=(F.y[f]+F.y[f+1])*.5;
                        const depth=interp(ax.xs,ax.ax,x)-y;
                        const fall=y-.5*(F.y[f+2]+F.y[f+3]);
                        const low=sstep(.44,.72,depth/Math.max(.5,interp(ax.xs,ax.half,x)));
                        const gain=low*sstep(.89,.91,(x-ax.xh)/span)*(1-sstep(43.5,46.,span));
                        band.fill(.94*gain*sstep(1.5,2.18,fall),f,f+4);
                    }
                }
                lowerBand=F.base.lowerBand;

                if(T.innerFan && ctx.sex==='M'){
                    if(!F.base.medial){
                        F.base.medial=new Float32Array(T.nv);
                        for(const k of [0,48,315,488]){
                            const f=T.first[k],ax=T.axis[T.side[k]];
                            const x=.5*(F.x[f]+F.x[f+1]);
                            if(x>=ax.xh)continue;
                            const long=T.count[k]===8;
                            const shift=(long?1.94:1.14)*(1-sstep(-.56,.09,x-ax.xh)*.43);
                            F.base.medial.fill(shift,f,f+T.count[k]);
                        }
                    }
                    medial=F.base.medial;
                } else if(T.innerFan){

                    if(!F.base.medial){
                        F.base.medial=new Float32Array(T.nv);
                        for(const [k,mm] of [[345,1.56],[902,1.30],[135,.82],[534,.49]]){
                            const f=T.first[k];
                            if(T.side[k]!==0 || .5*(F.x[f]+F.x[f+1])>=T.axis[0].xh)continue;
                            F.base.medial.fill(mm,f,f+T.count[k]);
                        }
                    }
                    medial=F.base.medial;
                }
            }
            const p = [0, 0], laid = natural ? null : yield* layAlong(T, F, os, fld);
            for (let i = 0; i < T.nv; i++) {
                if (!(i & 255) && due()) yield;
                const si = F.sd[i], e = T.eyes[si];
                if (laid) { p[0] = laid.x[i]; p[1] = laid.y[i]; } else warpPoint(T.axis[si], os[si], F.x[i], F.y[i], p);
                if(natural){
                    const ax=T.axis[si],x=F.x[i],u=clampN((x-ax.xh)/(ax.xt-ax.xh),0,1);
                    const h=F.y[i]-interp(ax.xs,ax.ax,x);
                    const sweep=sstep(.32,.83,u), fall=sstep(.73,1,u);
                    const end=sstep(.52,.95,u)*(1-sstep(.80,1,u));
                    const sign=si===0?1:-1;

                    const tuck=sstep(.77,.998,u)*(1-sstep(43.5,46.,ax.xt-ax.xh));
                    const inward=1.68*tuck;
                    p[0]-=inward;
                    if(lowerBand)p[1]+=lowerBand[i];
                    if(medial)p[0]+=medial[i];

                    if(medial && plainPrint && T.innerFan && ctx.sex==='M'){
                        if(i>=T.first[241] && i<T.first[241]+T.count[241]){
                            p[0]-=.16;p[1]+=.76;
                        }
                    }
                    p[1]+=interp(ax.xs,ax.ax,x-inward)-interp(ax.xs,ax.ax,x)-h*.22*tuck;
                    p[1]+=sweep*(.61+.54*q0)+fall*.2-.38*sstep(.02,.34,u)
                        -h*(.04+.29*end)+sign*(q1-.5)*(.23+.69*sweep);
                }

                const drop=natural ? F.sink[i] : 0;

                if(drop>0 && drop<=.19){
                    const x=p[0],y=p[1],h=UL.zStep;
                    const sx=(zAt(fld,si,x+h,y)-zAt(fld,si,x-h,y))/(2*h);
                    const sy=(zAt(fld,si,x,y+h)-zAt(fld,si,x,y-h))/(2*h);
                    const len=Math.hypot(1,sx,sy);
                    p[0]+=drop*sx/len;
                    p[1]+=drop*sy/len;
                }
                F.wx[i] = p[0]; F.wy[i] = p[1];
                const z = (laid ? laid.z[i] : zAt(fld, si, p[0], p[1]) + (F.hn[i]-drop) * zSlope(fld, si, p[0], p[1])) * 1e-3, px = p[0] * 1e-3, py = p[1] * 1e-3;
                rest[3 * i] = e.o[0] + px * e.x[0] + py * e.y[0] + z * e.g[0];
                rest[3 * i + 1] = e.o[1] + px * e.x[1] + py * e.y[1] + z * e.g[1];
                rest[3 * i + 2] = e.o[2] + px * e.x[2] + py * e.y[2] + z * e.g[2];
            }
            if(natural && o.shape==='soft_arch' && o.thickness===1 && o.arch===1
                && !o.height && !o.spacing && !o.tail && !o.asymmetry)combTemple(T,F,rest);
        } else if (F) { F.wx.set(F.x); F.wy.set(F.y); }
        if (moved || T.moved) {
            seatStamp = null;
            carried = writeRest(T, rest, ctx.api?.());
        }
        T.moved = moved;
        if (due(1)) yield;
        yield* drawUnderlay();
        return { ...drawn, moved, carried };
    }

    function* drawUnderlay() {
        const T = st.B, ul = ctx.underlay;
        if (!T || !ul?.fields || !ul.map?.image?.data) return;
        const F = browFront(T), fld = ul.fields, bx = UL.box, s = UL.step;
        const gw = Math.round((bx.x[1] - bx.x[0]) / s) + 1, gh = Math.round((bx.y[1] - bx.y[0]) / s) + 1;
        const tau = [new Float32Array(gw * gh), new Float32Array(gw * gh)];
        const NS = 45, lanes = [-.24, 0, .24];
        const trace = tau.map(g=>new Float32Array(g.length));

        const box = [[gw, gh, -1, -1], [gw, gh, -1, -1]];
        const cx = [], cy = [], hx = [], hy = [], arc = [0];
        const grey = T.greyDrawn = T.own ? greyNow() : 0, early = Math.min(1, 4 * grey), late = Math.max(0, (grey - 0.18 * early) / 0.82);
        for (let k = 0; k < T.n; k++) {
            if (!T.alive[k]) continue;
            if (!(k & 15) && due()) yield;
            const si = T.side[k], g = tau[si], u = trace[si], b4 = box[si], f = T.first[k], rows = T.count[k] / 2;

            for (let r = 0; r < rows; r++) {
                const a = f + 2 * r, b = a + 1;
                cx[r] = (F.wx[a] + F.wx[b]) / 2; cy[r] = (F.wy[a] + F.wy[b]) / 2;
                hx[r] = (F.wx[a] - F.wx[b]) / 2; hy[r] = (F.wy[a] - F.wy[b]) / 2;
                if (r) arc[r] = arc[r - 1] + Math.hypot(cx[r] - cx[r - 1], cy[r] - cy[r - 1]);
            }
            const len = arc[rows - 1];

            if (T.own) {
                const [pic, turned] = T.lines.rows[T.row[k]], M = 40, lie = [];
                for (let r = 0; r < rows; r++) lie[r] = 1 - sstep(3.0, 6.0, zSlope(fld, si, cx[r], cy[r]));

                const wide = 2 * Math.PI * Math.hypot(hx[rows >> 1], hy[rows >> 1]) / T.stroke[0], rnd = T.rnd[k];
                for (const h of T.lines.hairs[pic]) { const share = late + (early - late) * sstep(0.50, 0.65, h[7]), turn = Math.min(0.12, share, 1 - share) + 1e-4, pale = grey > 0 ? 1 - sstep(share - turn, share + turn, Math.abs((h[7] * 2.3 + rnd * 7.31) % 1 * 2 - 1)) : 0, press = Math.max(0.05, 1 + T.stroke[1] * Math.cos(T.phase[k] + wide * turned * h[4])) * (1 - 0.8 * pale * (1 - grey));                                                                                          for (let j = 0; j < M; j++) {
                    const q = (j + 0.5) / M, n = Math.min(3, (4 * q) | 0), off = turned * (h[2 + n] + (h[3 + n] - h[2 + n]) * (4 * q - n)), at = (h[0] + (h[1] - h[0]) * q) * (rows - 1), r = Math.min(rows - 2, at | 0), t = at - r;
                    const fx = (cx[r] + (cx[r + 1] - cx[r]) * t + (hx[r] + (hx[r + 1] - hx[r]) * t) * off - bx.x[0]) / s, fy = (cy[r] + (cy[r + 1] - cy[r]) * t + (hy[r] + (hy[r + 1] - hy[r]) * t) * off - bx.y[0]) / s, x0 = Math.floor(fx), y0 = Math.floor(fy);
                    if (!(x0 > 0 && y0 > 0 && x0 < gw - 2 && y0 < gh - 2)) continue;
                    const xx = fx - x0, yy = fy - y0, p = y0 * gw + x0, w = press * T.mm2[k] * h[8] * thins(q) / (M * s * s) * (lie[r] + (lie[r + 1] - lie[r]) * t);
                    u[p] += w * (1 - xx) * (1 - yy); u[p + 1] += w * xx * (1 - yy); u[p + gw] += w * (1 - xx) * yy; u[p + gw + 1] += w * xx * yy;
                    if (x0 < b4[0]) b4[0] = x0; if (y0 < b4[1]) b4[1] = y0; if (x0 + 1 > b4[2]) b4[2] = x0 + 1; if (y0 + 1 > b4[3]) b4[3] = y0 + 1;
                } }
                continue;
            }
            const wgt = T.hairs[k] * UL.hairMm[T.fine[k] ? 1 : 0] * (UL.along[1] - UL.along[0]) * len / (NS * lanes.length * s * s);
            for (let j = 0; j < NS; j++) {
                const at = (UL.along[0] + (UL.along[1] - UL.along[0]) * (j + 0.5) / NS) * len;
                let r = 1;
                while (r < rows - 1 && arc[r] < at) r++;
                const t = (at - arc[r - 1]) / Math.max(arc[r] - arc[r - 1], 1e-9);
                const px = cx[r - 1] + (cx[r] - cx[r - 1]) * t, py = cy[r - 1] + (cy[r] - cy[r - 1]) * t;
                const qx = hx[r - 1] + (hx[r] - hx[r - 1]) * t, qy = hy[r - 1] + (hy[r] - hy[r - 1]) * t;

                const t0=(j+.5)/NS;

                const flat=natural ? 1 : 1-sstep(1.5,2.8,zSlope(fld,si,px,py));
                const brush=wgt*flat*lanes.length*6*t0*(1-t0);
                const fx=(px-bx.x[0])/s,fy=(py-bx.y[0])/s;
                const x0=Math.floor(fx),y0=Math.floor(fy);
                if(x0>=0 && y0>=0 && x0<gw-1 && y0<gh-1){
                    const xx=fx-x0,yy=fy-y0,p=y0*gw+x0;
                    u[p]+=brush*(1-xx)*(1-yy);u[p+1]+=brush*xx*(1-yy);
                    u[p+gw]+=brush*(1-xx)*yy;u[p+gw+1]+=brush*xx*yy;
                    if(x0<b4[0])b4[0]=x0;if(y0<b4[1])b4[1]=y0;if(x0+1>b4[2])b4[2]=x0+1;if(y0+1>b4[3])b4[3]=y0+1;
                }
                for (let l = 0; l < 3; l++) {
                    const ix = Math.round((px + 2 * lanes[l] * qx - bx.x[0]) / s), iy = Math.round((py + 2 * lanes[l] * qy - bx.y[0]) / s);
                    if (ix >= 0 && iy >= 0 && ix < gw && iy < gh) {
                        g[iy * gw + ix] += wgt * flat;
                        if(ix<b4[0])b4[0]=ix;if(iy<b4[1])b4[1]=iy;if(ix>b4[2])b4[2]=ix;if(iy>b4[3])b4[3]=iy;
                    }
                }
            }
        }
        if (T.own) for (const [si, g] of trace.entries()) {
            const [bx0, by0, bx1, by1] = box[si]; if (bx1 < 0) continue;
            for (const step of [1, gw]) { const was = g.slice(); if (due()) yield; for (let y = Math.max(1, by0 - 2); y <= Math.min(gh - 2, by1 + 2); y++) for (let x = Math.max(1, bx0 - 2), p = y * gw + x; x <= Math.min(gw - 2, bx1 + 2); x++, p++) g[p] = 0.25 * (was[p - step] + was[p + step]) + 0.5 * was[p]; }
        }

        const sg = UL.sigmaMm / s, R = Math.ceil(3 * sg), ker = new Float32Array(2 * R + 1);
        let ks = 0;
        for (let i = -R; i <= R; i++) { ker[i + R] = Math.exp(-0.5 * (i / sg) ** 2); ks += ker[i + R]; }
        for (let i = 0; i < ker.length; i++) ker[i] /= ks;
        for (const [si, g] of T.own ? [] : tau.entries()) {
            const [bx0, by0, bx1, by1] = box[si]; if (bx1 < 0) continue;
            const x0 = Math.max(0, bx0 - R), y0 = Math.max(0, by0 - R), x1 = Math.min(gw - 1, bx1 + R), y1 = Math.min(gh - 1, by1 + R), n = x1 - x0 + 1, tmp = new Float32Array(gw * gh), sum = new Float64Array(n);

            for (let y = by0; y <= by1; y++) {
                if (due()) yield;
                sum.fill(0);
                for (let i = -R; i <= R; i++) { const b = ker[i + R], from = Math.max(x0, bx0 - i), to = Math.min(x1, bx1 - i), r = y * gw + i; for (let x = from; x <= to; x++) sum[x - x0] += g[r + x] * b; }
                for (let q = 0, o = y * gw + x0; q < n; q++) tmp[o + q] = sum[q];
            }
            for (let y = y0; y <= y1; y++) {
                if (due()) yield;
                sum.fill(0);
                for (let yy = Math.max(by0, y - R), e = Math.min(by1, y + R); yy <= e; yy++) { const b = ker[yy - y + R], r = yy * gw + x0; for (let q = 0; q < n; q++) sum[q] += tmp[r + q] * b; }
                for (let q = 0, o = y * gw + x0; q < n; q++) g[o + q] = sum[q];
            }
            box[si] = [x0, y0, x1, y1];
        }

        const data = ul.map.image.data, gain = ul.gain ?? 1.0, zone = fld.zone;

        const portrait=portraitShare();
        if(T.own){ T.line=(ctx.faceHair.brows.man.underlay.print ?? 1)/SAID[ctx.sex==='M'?'M':'F'].gain; }
        const silver=portrait && T.innerFan ? sstep(48,76,ctx.age?.()??30) : 0;
        let sum = 0;

        const { reach, bare, lies } = fld.paint || (fld.paint = yield* paintOf(fld, gw, gh));
        if (!BEGUN.has(ul)) { for (let j = 0, n = fld.tw * fld.th; j < n; j++) { data[4 * j] = 0; data[4 * j + 1] = bare ? bare[j] : 255; } BEGUN.add(ul); if (due(1)) yield; }
        for (let q = 0; q < reach.length; q++) {
            if (!(q & 1023) && due()) yield;
            const j = reach[q], si = fld.mapS[j] - 1, b4 = box[si];
            const gx = (fld.mapXY[2 * j] - bx.x[0]) / s, gy = (fld.mapXY[2 * j + 1] - bx.y[0]) / s, ix = Math.floor(gx), iy = Math.floor(gy);
            if (ix + 1 < b4[0] || ix > b4[2] || iy + 1 < b4[1] || iy > b4[3]) { data[4 * j] = 0; data[4 * j + 1] = bare ? bare[j] : 255; continue; }
            const tx = gx - ix, ty = gy - iy, g = tau[si], k = iy * gw + ix;
            const t = (g[k] * (1 - tx) + g[k + 1] * tx) * (1 - ty) + (g[k + gw] * (1 - tx) + g[k + gw + 1] * tx) * ty;
            const u=trace[si];
            const fine=(u[k]*(1-tx)+u[k+1]*tx)*(1-ty)+(u[k+gw]*(1-tx)+u[k+gw+1]*tx)*ty;

            const w=1-Math.exp(-gain*(1.42*t+.51*fine));
            const backing=T.own ? 1-Math.exp(-gain*T.line*fine) : portrait>0
                ? 1-Math.exp(-gain*((1.42-1.04*portrait-.20*silver)*t+(.51-.15*portrait)*fine))
                : w;
            data[4 * j] = Math.round(255 * backing * lies[q]);
            data[4 * j + 1] = !zone ? 255 : T.own ? Math.round(255 * zone[j]) : Math.round(255 * (1 - (1 - zone[j]) * (1 - Math.min(1, 3 * w))));
            sum += backing * lies[q];
        }
        ul.map.needsUpdate = true;
        st.underlaySum = sum;
    }

    function* applyLashShape() {
        const T = st.L, o = st.lashes;
        if (!T) return null;
        const alone = !!ctx.faceHair.lashes.man.lash2.lines;

        const lid = (k) => {
            const q = T.lid[k] % 2 === 0 ? o.upper : o.lower;
            return { length: clampN(o.length * (q.length ?? 1), 0.4, 2.0), density: o.density * (q.density ?? 1), curl: clampN(o.curl + (q.curl ?? 0), -30, 40) };
        };
        const alive = new Uint8Array(T.n);
        let moved = false;
        const rest = new Float32Array(T.pos0);
        const P0 = T.pos0, c = [], hv = [];

        if (!alone && !T.lowerFan && ctx.faceHair.lashes.man.lash2.upperShadow) {
            const key=[T.pos0,T.first,T.count,T.lid,T.u].map(fixed),known=FANS.get(key);
            if(known)T.lowerFan=known; else {
            const yaw=new Float32Array(T.n),fan=new Float32Array(T.n);
            for(let k=0;k<T.n;k++){
                const a=T.first[k]*3,b=a+3*(T.count[k]-2);
                const diff=d=>P0[b+d]+P0[b+d+3]-P0[a+d]-P0[a+d+3];
                yaw[k]=Math.atan2(diff(0),diff(2));
            }
            for(let k=0;k<T.n;k++){
                let sum=0,mass=0;
                for(let j=0;j<T.n;j++){
                    if(T.lid[j]!==T.lid[k])continue;
                    const t=(T.u[j]-T.u[k])/((T.lid[k]&1)?.046:.036);
                    if(Math.abs(t)>3)continue;
                    const w=Math.exp(-.5*t*t),angle=yaw[j]-yaw[k];
                    sum+=w*Math.atan2(Math.sin(angle),Math.cos(angle));
                    mass+=w;
                }
                fan[k]=sum/Math.max(1,mass);
                if (due()) yield;
            }
            T.lowerFan=FANS.set(key,fan);
            }
        }
        for (let k = 0; k < T.n; k++) {
            if (!(k & 15) && due()) yield;
            const q = lid(k);
            if (!alone && (T.lid[k]&1) && ctx.faceHair.lashes.man.lash2.shadowUV) {
                const t=Math.min(1,Math.max(0,(T.u[k]-.12)/.57));
                q.length*=.71+.32*t*t*(3.-2.*t);
            }
            alive[k] = T.r[k] <= Math.min(T.rMax, q.density) ? 1 : 0;
            const u=T.u[k];
            const band=T.lowerFan && (T.lid[k]&1)?sstep(.19,.28,u)*(1-sstep(.71,.815,u)):0;

            const upper=T.lowerFan && !(T.lid[k]&1) && ctx.faceHair.lashes.man.lash2.sex==='M'
                ? sstep(.27,.455,u)*(1-sstep(.785,.858,u)) : 0;
            const easeCurl=upper*Math.max(0,Math.min(1,q.curl/14));
            const spread=upper ? .27*upper*T.lowerFan[k] : 0;
            if (q.length === 1 && q.curl === 0 && !band && !spread) continue;
            moved = true;
            const f = T.first[k], rows = T.count[k] / 2;

            c.length = 0; hv.length = 0;
            const arc = [0];
            for (let r = 0; r < rows; r++) {
                const a = 3 * (f + 2 * r), b = a + 3;
                c.push([(P0[a] + P0[b]) / 2, (P0[a + 1] + P0[b + 1]) / 2, (P0[a + 2] + P0[b + 2]) / 2]);
                hv.push([(P0[a] - P0[b]) / 2, (P0[a + 1] - P0[b + 1]) / 2, (P0[a + 2] - P0[b + 2]) / 2]);
                if (r) arc.push(arc[r - 1] + Math.hypot(c[r][0] - c[r - 1][0], c[r][1] - c[r - 1][1], c[r][2] - c[r - 1][2]));
            }

            const dx = c[rows - 1][0] - c[0][0], dz = c[rows - 1][2] - c[0][2], dl = Math.hypot(dx, dz) || 1;
            const fx = dx / dl, fz = dz / dl, n = [-fz, 0, fx];
            const sign = T.lid[k] % 2 === 0 ? 1 : -1;
            const out = [c[0].slice()];
            const rot = (v, ang) => {
                const cs = Math.cos(ang), sn = Math.sin(ang), d = n[0] * v[0] + n[1] * v[1] + n[2] * v[2];
                const cr = [n[1] * v[2] - n[2] * v[1], n[2] * v[0] - n[0] * v[2], n[0] * v[1] - n[1] * v[0]];
                return [v[0] * cs + cr[0] * sn + n[0] * d * (1 - cs), v[1] * cs + cr[1] * sn + n[1] * d * (1 - cs), v[2] * cs + cr[2] * sn + n[2] * d * (1 - cs)];
            };
            const pitch=t=>sign*q.curl*Math.PI/180*Math.pow(t,1.25)
                +easeCurl*(-1.8-22.5*Math.pow(t,1.25))*Math.PI/180;
            const hw = [hv[0]];
            for (let r = 1; r < rows; r++) {
                const fm = 0.5 * (arc[r - 1] + arc[r]) / (arc[rows - 1] || 1);
                const ang = pitch(fm);
                const seg = rot([c[r][0] - c[r - 1][0], c[r][1] - c[r - 1][1], c[r][2] - c[r - 1][2]], ang);

                const yaw=t=>spread+band*(.33*T.lowerFan[k]+(T.lid[k]===1?1:-1)*
                    (.057+.16*(.5-t))*(1-sstep(.54,.74,u)));
                const turn=(v,angle)=>{
                    const x=v[0],z=v[2],cs=Math.cos(angle),sn=Math.sin(angle);
                    v[0]=cs*x+sn*z;v[2]=cs*z-sn*x;
                };
                if(band||spread)turn(seg,yaw(fm));
                out.push([out[r - 1][0] + seg[0] * q.length, out[r - 1][1] + seg[1] * q.length, out[r - 1][2] + seg[2] * q.length]);
                const edge=rot(hv[r],pitch(arc[r]/(arc[rows-1]||1)));
                if(band||spread)turn(edge,yaw(arc[r]/(arc[rows-1]||1)));
                hw.push(edge);

            }
            for (let r = 0; r < rows; r++) {
                const a = 3 * (f + 2 * r), b = a + 3;
                for (let d = 0; d < 3; d++) { rest[a + d] = out[r][d] + hw[r][d]; rest[b + d] = out[r][d] - hw[r][d]; }
            }
        }
        const drawn = writeIndex(T, ctx.faceCoats.lashes, alive);
        if (due(1)) yield;
        yield* ctx.underlay?.lashSteps?.(alive) ?? [];
        let carried = false;
        if (moved || T.moved) carried = writeRest(T, moved ? rest : T.pos0, ctx.api?.());
        T.moved = moved;
        if (due(1)) yield;
        T.geo.userData.lashLever?.();
        return { ...drawn, moved, carried };
    }

    function applyColour() {
        const { faceHair: fh, faceCoats: fc } = ctx;
        if((natural || (theirs && st.B?.own)) && st.B && st.B.ageWeight!=null && st.B.ageWeight!==ageWeight()){
            wear(st.B,options(st.brows));
            through(drawUnderlay());
        }
        const hairPigment = ctx.natural();
        const out = {};
        if (st.B?.own && st.B.alive && Math.abs(greyNow() - (st.B.greyDrawn ?? 0)) > 0.012) through(drawUnderlay());
        for (const part of ['brows', 'lashes']) {
            if (!fc[part]) continue;
            const pl = partLook(part, fh[part].man, hairPigment, st[part].colour, ctx.sexNatural, ctx.age?.() ?? null, ctx.skinL?.() ?? null);
            let pale=GREY_TINT;
            if(part==='brows'){
                pl.look.browPortrait=portraitShare();

                const mature=natural && plainPrint && st.B?.innerFan &&
                    st[part].colour==='natural' ? sstep(48,76,ctx.age?.()??30) : 0;
                pl.look.browSilver=mature;
                if(mature>0 && pl.grey>0){
                    const g=pl.grey;
                    const share=g*(1-mature*.35*(1-g)/(1-.44));
                    pl.look.grey=pl.grey=share;
                    pale=Math.max(GREY_TINT*(1-.11*mature),...pl.albedo);
                    pl.look.tint=[pale,pale,pale];
                    pl.look.dye=pl.albedo.map(x=>x/(2*pale));
                }
            }
            fc[part].look(pl.look);
            out[part] = { lab: pl.lab.map((x) => +x.toFixed(1)), grey: +pl.grey.toFixed(2) };
            if (part === 'lashes') ctx.U?.lashRoot?.value.setRGB(...pl.albedo.map((x, i) => Math.min(0.62, (0.7 * Math.max(0, x) + 0.02) / ROOT_LINE.ON[i])));
            if (part === 'brows' && ctx.browUl?.()) {

                const ul = ctx.browUl();
                const g = pl.grey, alb = pl.albedo.map((x) => x * (1 - g) + 0.62 * pale * g);
                const k = alb.map((x, i) => Math.min(1, ul.hair_gain * Math.sqrt(Math.max(0, x)) / ul.skin_ref[i]));
                ul.farHair = k.map((x) => 1 - ul.cover * (1 - x));
                ul.nearHair = ul.idHair.map((a,i)=>Math.max(.34*a+.66*ul.farHair[i],ul.farHair[i]));

                if(st.B?.own){
                    const lit=(a)=>a.reduce((s,x,i)=>s+Math.min(1,ul.hair_gain*Math.sqrt(Math.max(0,x))/ul.skin_ref[i]),0)/3, pale=g*(1-.8*(1-g)), white=Math.pow(pale/(pale+1-g),3);
                    const m=lit(pl.albedo)+white*(lit(alb)-lit(pl.albedo)), u=ctx.faceHair.brows.man.underlay, on=skinOf(ctx.skinL?.() ?? 65);
                    ul.nearHair=[0,1,2].map((i)=>u.gaps[i]+u.gaps[3]*m);
                    const [a0,b0,k0,g0,w0,w1,r0]=u.seen, root=pl.albedo.map((x)=>Math.sqrt(Math.max(0,x))), w=clampN(w0+w1*((root[0]+root[1]+root[2])/3-r0),w0,.6);
                    ul.farHair=root.map((r,i)=>{ const x=(a0+b0*r)/on[i], c=w*ul.nearHair[i]+(1-w)*g0*x/(1+x/k0); return c+white*(u.white[i]/on[i]-c); });
                    ctx.U?.browMid?.value.set(...ul.farHair, u.mid*ul.near/u.near);
                } else ctx.U?.browMid?.value.setW(0);
            }
        }
        return out;
    }

    const greyNow = () => partLook('brows', ctx.faceHair.brows.man, ctx.natural(), st.brows.colour, ctx.sexNatural, ctx.age?.() ?? null, ctx.skinL?.() ?? null).grey || 0;
    function restoreBrowWeights(T){
        if(!T?.skin0)return;
        const {skinWeight:w,skinIndex:i}=T.geo.attributes;
        i.array.set(T.skin0.i); w.array.set(T.skin0.w);
        i.needsUpdate=w.needsUpdate=true;
    }
    function* fitBrowWeights(T,head,rec){
        const {skinWeight:w,skinIndex:i}=T.geo.attributes;
        const {skinWeight:hw,skinIndex:hi}=head.geo.attributes;
        const bh=head.mesh.skeleton?.bones,bc=rec.mesh.skeleton?.bones;
        if(!w||!i||!hw||!hi||!bc||!bh||w.isInterleavedBufferAttribute||i.isInterleavedBufferAttribute)return;
        if(!T.skin0)T.skin0={i:i.array.slice(),w:w.array.slice()};
        const lookup=new Map(bc.map((b,j)=>[b.name,j]));
        const ids=bh.map(b=>lookup.get(b.name));
        const V=THREE.Vector3;
        const p=T.geo.attributes.position.array,h=head.pos.array,t=head.geo.index.array;
        const q=new V(),side=new V(),hit=new V(),bary=new V(),tri=new THREE.Triangle();
        const lo=new V(Infinity,Infinity,Infinity),upper=new V(-Infinity,-Infinity,-Infinity);
        const root=f=>q.fromArray(p,f*3).add(side.fromArray(p,3*f+3)).multiplyScalar(.5);
        for(let k=0;k<T.n;k++){root(T.first[k]);lo.min(q);upper.max(q);}
        const boxes=[];
        const pad=.002;
        for(let j=0;j<t.length;j+=3){
            const a=t[j]*3,b=t[j+1]*3,c=t[j+2]*3;
            const xmin=Math.min(h[a],h[b],h[c])-pad,xmax=Math.max(h[a],h[b],h[c])+pad;
            if(xmax<lo.x||xmin>upper.x)continue;
            const ymin=Math.min(h[a+1],h[b+1],h[c+1])-pad,ymax=Math.max(h[a+1],h[b+1],h[c+1])+pad;
            if(ymax<lo.y||ymin>upper.y)continue;
            const zmin=Math.min(h[a+2],h[b+2],h[c+2])-pad,zmax=Math.max(h[a+2],h[b+2],h[c+2])+pad;
            if(zmax>=lo.z&&zmin<=upper.z)boxes.push({j,xmin,xmax,ymin,ymax,zmin,zmax});
        }
        function nearestSkin(){
            let nearest=-1,dist=pad*pad;
            for(const r of boxes){
                if(q.x<r.xmin||q.x>r.xmax||q.y<r.ymin||q.y>r.ymax||q.z<r.zmin||q.z>r.zmax)continue;
                const j=r.j;
                tri.a.fromArray(h,t[j]*3); tri.b.fromArray(h,t[j+1]*3); tri.c.fromArray(h,t[j+2]*3);
                tri.closestPointToPoint(q,hit);
                const d=q.distanceToSquared(hit);
                if(d<dist&&tri.getArea()>1e-14){
                    nearest=j;dist=d;
                    tri.getBarycoord(hit,bary);
                }
            }
            return nearest;
        }
        function bindRow(nearest){
                const map=new Map();
                for(let a=0;a<3;a++){
                    const v=t[nearest+a],share=bary.getComponent(a);
                    for(let c=0;c<4;c++){
                        const bone=ids[hi.getComponent(v,c)],weight=share*hw.getComponent(v,c);
                        if(bone!=null&&weight>1e-8)map.set(bone,(map.get(bone)||0)+weight);
                    }
                }
                return map;
        }
        const style=st.brows;
        const plain=natural && style.spacing===0 && style.height===0 && style.tail===0
            && style.arch===1 && style.thickness===1 && style.asymmetry===0;

        const plane=new V();
        function penetration(start,tau){
            q.fromArray(p,start*3).multiplyScalar(.20);
            q.addScaledVector(side.fromArray(p,3*start+3),.80-tau);
            q.addScaledVector(side.fromArray(p,3*start+9),tau);
            const j=nearestSkin();
            if(j<0)return 0;
            tri.a.fromArray(h,t[j]*3); tri.b.fromArray(h,t[j+1]*3); tri.c.fromArray(h,t[j+2]*3);
            tri.getNormal(plane);
            return plane.dot(q.sub(tri.a)) * -1000;
        }

        const inner=plain && T.n===1123 && T.nv===7048 ? {"4830": [0.6539867, 0.02830497]} :
            plain && T.n===1007 && T.nv===6758 ? {"1672": [0.72314384, 0.03518949], "3164": [0.25601043, 0.03565624]} : null;
        function seatFirst(f,uv) {
            const [b,c]=uv;
            q.fromArray(p,3*f).multiplyScalar(1-b-c);
            q.addScaledVector(side.fromArray(p,3*f+3),b);
            q.addScaledVector(side.fromArray(p,3*f+9),c);
            const j=nearestSkin();
            if(j<0)return;
            tri.a.fromArray(h,t[j]*3); tri.b.fromArray(h,t[j+1]*3); tri.c.fromArray(h,t[j+2]*3);
            tri.getNormal(plane);
            const air=plane.dot(q.sub(tri.a));
            if(air<=.000062)return;
            root(f);
            const mid=plane.dot(q.sub(tri.a));

            const sink=Math.min(.000105,(air-.000052)/(1-c),mid+.000012);
            if(sink<=0)return;
            for(let a=f;a<f+2;a++)q.fromArray(p,3*a).addScaledVector(plane,-sink).toArray(p,3*a);
        }

        function templeGap(){
            const j=nearestSkin();
            if(j<0)return null;
            tri.a.fromArray(h,t[j]*3);tri.b.fromArray(h,t[j+1]*3);tri.c.fromArray(h,t[j+2]*3);
            tri.getNormal(plane);
            return plane.dot(side.subVectors(q,tri.a));
        }

        function seatCorner(f,corner,a,b){
            q.fromArray(p,3*f).multiplyScalar(a);
            q.addScaledVector(side.fromArray(p,3*f+3),b);
            q.addScaledVector(side.fromArray(p,3*f+9),1-a-b);
            const gap=templeGap();
            if(gap===null || gap<=.000091)return;
            const sink=Math.min(.000055,(gap-.000091)/(corner?b:a));
            const i=3*(f+corner);
            q.fromArray(p,i).addScaledVector(plane,-sink).toArray(p,i);
        }
        function followTemple(start,end,rows,scale=1){
            const shifts=[new V()];
            for(let i=start+2;i<=end;i+=2){
                root(i);
                const air=templeGap();
                if(air===null)return;

                const d=rows.get(i).clone().multiplyScalar(scale).projectOnPlane(plane);
                q.add(d);
                const next=templeGap();
                if(next===null || Math.abs(next-air)>.0005){

                    if(scale>.5)followTemple(start,end,rows,scale*.78);
                    return;
                }
                d.addScaledVector(plane,air-next);
                shifts.push(d);
            }
            const a=new V(),b=new V(),c=new V(),v=new V(),m=new V(),n=new V();
            let gain=1;
            for(let i=start;i<end;i+=2){
                const r=(i-start)/2;
                v.subVectors(shifts[r+1],shifts[r]);

                for(const corner of [0,1]){
                    a.fromArray(p,(corner ? i+3 : i)*3);
                    b.fromArray(p,(corner ? i+2 : i+1)*3).sub(a);
                    c.fromArray(p,(corner ? i : i+3)*3).sub(a);
                    m.crossVectors(b,c);
                    n.crossVectors(b,c.addScaledVector(v,corner?-1:1));
                    const ratio=m.dot(n)/Math.max(1e-22,m.lengthSq());
                    if(ratio<.61)gain=Math.min(gain,.39/(1-ratio));
                }
            }
            if(gain<.15)return;
            for(let i=start+2;i<=end;i+=2){
                const d=shifts[(i-start)/2];
                for(const j of [i,i+1])a.fromArray(p,3*j).addScaledVector(d,gain).toArray(p,3*j);
            }
        }
        function liftMiddle(start){
            const l=start+2, r=l+1, F=T.front;
            const low=F.hn[r]-F.sink[r];
            if(low>.155 || F.hn[l]-F.sink[l]-low<.80)return;
            const depth=penetration(start,.52);
            if(depth<=.046)return;
            const span=penetration(start,.66);
            if(span<=.001)return;

            const mm=Math.min(.22,(depth+.027)/.52)*sstep(.046,.059,depth)*sstep(.001,.006,span);
            q.fromArray(p,3*r);
            const j=nearestSkin();
            if(j<0)return;
            tri.a.fromArray(h,t[j]*3); tri.b.fromArray(h,t[j+1]*3); tri.c.fromArray(h,t[j+2]*3);
            q.addScaledVector(tri.getNormal(plane),mm*.001).toArray(p,3*r);
        }
        for(let k=0;k<T.n;k++){
            if(!(k&3) && due())yield;
            const start=T.first[k], ax=T.axis[T.side[k]];
            const u=((T.front.x[start]+T.front.x[start+1])*.5-ax.xh)/(ax.xt-ax.xh);

            const broad=sstep(43.5,46.,ax.xt-ax.xh);
            const keep=T.count[k]===4 ? .90 : T.count[k]===6 ? .46 : .72;
            const narrow=sstep(.69,.82,u)*(1-(1-keep)*sstep(.74,.82,u));

            const bend=plain && broad>0 ? .15*sstep(.70,.78,u)*(1-sstep(.80,.88,u)) : 0;
            const flex=narrow*(1-broad)+(.65+bend)*sstep(.50,.68,u)*broad;
            if(plain && T.count[k]===6)liftMiddle(start);
            if(plain && T.front.templeRows?.has(start+2))
                followTemple(start,start+T.count[k]-2,T.front.templeRows);
            if(inner && u<.2 && T.count[k]===6 && inner[start])seatFirst(start,inner[start]);

            if(inner && u>.16 && u<.84){
                root(start);
                const gap=templeGap();
                if(gap!==null && gap>.000023){
                    const w=sstep(.16,.25,u)*(1-sstep(.74,.84,u));
                    const sink=Math.min(.000171,gap-.000017)*w;
                    for(let i=start;i<start+2;i++)
                        q.fromArray(p,3*i).addScaledVector(plane,-sink).toArray(p,3*i);
                }
            }
            if(plain && T.innerFan && T.n===1007){
                if(start===1374)seatCorner(start,0,.7552083,.21174);
                if(start===1510)seatCorner(start,1,.2756410,.69379);
                if(start===352)seatCorner(start,0,.7447917,.22250);
            }
            const count=flex>0 ? T.count[k] : 2;
            let base=null;
            for(let f=start;f<start+count;f+=2){
                root(f);
                const nearest=nearestSkin();
                if(nearest<0)continue;
                const map=bindRow(nearest);
                if(f===start)base=map;
                else if(base && flex<1){
                    for(const [bone,value] of map)map.set(bone,value*flex);
                    for(const [bone,value] of base)map.set(bone,(map.get(bone)||0)+value*(1-flex));
                }
                const row=[...map.entries()].sort((a,b)=>b[1]-a[1]).slice(0,4);
                const sum=row.reduce((a,r)=>a+r[1],0);
                if(sum<.99)continue;
                while(row.length<4)row.push([0,0]);
                const indices=row.map(r=>r[0]),weights=row.map(r=>r[1]/sum);

                const limit=f===start ? start+T.count[k] : f+2;
                for(let v=f;v<limit;v++){
                    i.setXYZW(v,...indices); w.setXYZW(v,...weights);
                }

                if(f!==start || !inner || T.count[k]!==6 || u<.77 || u>.95)continue;
                const roll=.47*sstep(.77,.835,u)*(1-sstep(.875,.95,u));
                const pair=[];
                for(let v=start;v<start+2;v++){
                    q.fromArray(p,3*v);
                    const edge=nearestSkin();
                    if(edge<0)break;
                    const blend=bindRow(edge);
                    for(const [bone,value]of blend)blend.set(bone,value*roll);
                    for(const [bone,value]of map)blend.set(bone,(blend.get(bone)||0)+value*(1-roll));
                    const local=[...blend].sort((a,b)=>b[1]-a[1]).slice(0,4);
                    const total=local.reduce((acc,r)=>acc+r[1],0);
                    if(total<.99)break;
                    while(local.length<4)local.push([0,0]);
                    pair.push([local.map(r=>r[0]),local.map(r=>r[1]/total)]);
                }
                if(pair.length===2)for(let j=0;j<2;j++){
                    i.setXYZW(start+j,...pair[j][0]);
                    w.setXYZW(start+j,...pair[j][1]);
                }
            }
        }
        i.needsUpdate=w.needsUpdate=true;
    }
    const reseat = () => through(reseatSteps());
    function* reseatSteps() {
        const T = st.B, idst = ctx.api?.()?._identity, fld0 = ctx.underlay?.fields;
        if (!T || !idst || !fld0?.box?.length || typeof idst.recOf !== 'function') {
            seatStamp = null;
            return null;
        }
        const rec = idst.coats?.find((c) => c.geo === T.geo), head = idst.recOf('skin_HEAD');

        const tick = idst.moveTick, pos = T.geo.attributes.position;
        if (rec?.moved && head?.pos0 && head.geo?.index && tick != null
            && seatStamp?.T === T && seatStamp.idst === idst && seatStamp.tick === tick
            && seatStamp.rec === rec && seatStamp.head === head
            && seatStamp.pos === pos && seatStamp.version === pos.version) return st.reseated;
        seatStamp = null;
        restoreBrowWeights(T);
        if (!rec || !rec.moved || !head?.pos0 || !head.geo?.index) return null;
        const F = browFront(T);
        if (!F) return null;
        const t0 = performance.now();
        const HP = head.pos.array, HP0 = head.pos0, nv = head.n, IX = head.geo.index.array, nt = IX.length / 3;
        const sh = [0, 0, 0];
        for (const v of fld0.box) { sh[0] += HP[3 * v] - HP0[3 * v]; sh[1] += HP[3 * v + 1] - HP0[3 * v + 1]; sh[2] += HP[3 * v + 2] - HP0[3 * v + 2]; }
        for (let c = 0; c < 3; c++) sh[c] /= fld0.box.length;
        const eyes = { L: T.eyes[0], R: T.eyes[1] };
        if (due(2)) yield;
        const fld = yield* rasterHeights(frontOf(HP, nv, eyes, sh), facingOf(HP, IX, nt, eyes), IX, nt);

        const P = T.geo.attributes.position.array, h = UL.zStep;

        if(F.templeRows){
            const v=new THREE.Vector3();
            for(const [i,d] of F.templeRows){
                for(const j of [i,i+1])v.fromArray(P,j*3).sub(d).toArray(P,j*3);
            }
        }
        const moves = new Float32Array(T.nv), slopes = new Float32Array(T.nv);
        for (let i = 0; i < T.nv; i++) {
            if (!(i & 255) && due()) yield;
            const si = F.sd[i], e = T.eyes[si];
            const dx = (P[3 * i] - sh[0] - e.o[0]) * 1e3, dy = (P[3 * i + 1] - sh[1] - e.o[1]) * 1e3, dz = (P[3 * i + 2] - sh[2] - e.o[2]) * 1e3;
            let x = dx * e.x[0] + dy * e.x[1] + dz * e.x[2], y = dx * e.y[0] + dy * e.y[1] + dz * e.y[2], z = dx * e.g[0] + dy * e.g[1] + dz * e.g[2];
            const x0 = x, y0 = y, z0 = z;
            let trust = 1;
            for (let it = 0; it < 2; it++) {
                const sx = (zAt(fld, si, x + h, y) - zAt(fld, si, x - h, y)) / (2 * h), sy = (zAt(fld, si, x, y + h) - zAt(fld, si, x, y - h)) / (2 * h);
                const sl = Math.sqrt(1 + sx * sx + sy * sy);

                if (!it) { slopes[i] = sl; trust = 1 - sstep(3, 5, sl); }
                const d = trust * ((natural ? F.hn[i] - F.sink[i] : T.lift ? T.lift[i] : F.hn[i]) - (z - zAt(fld, si, x, y)) / sl);
                x -= d * sx / sl; y -= d * sy / sl; z += d / sl;
            }
            let mx = (x - x0) * 1e-3, my = (y - y0) * 1e-3, mz = (z - z0) * 1e-3;
            const mm = Math.hypot(mx, my, mz) * 1e3;
            if (mm > RESEAT_MOST) { const k = RESEAT_MOST / mm; mx *= k; my *= k; mz *= k; }
            moves[i] = Math.min(mm, RESEAT_MOST);
            P[3 * i] += mx * e.x[0] + my * e.y[0] + mz * e.g[0];
            P[3 * i + 1] += mx * e.x[1] + my * e.y[1] + mz * e.g[1];
            P[3 * i + 2] += mx * e.x[2] + my * e.y[2] + mz * e.g[2];
        }

        if(natural) for(let k=0;k<T.n;k++){
            if(T.count[k]!==4)continue;
            const f=T.first[k], i=f*3, ax=T.axis[T.side[k]];
            const u=((F.x[f]+F.x[f+1])*.5-ax.xh)/(ax.xt-ax.xh);
            if(u<.78)continue;
            let w=0,v=0,dot=0;
            for(let a=i;a<i+3;a++){
                const root=P[a+3]-P[a], tip=P[a+9]-P[a+6];
                w+=root*root; v+=tip*tip; dot+=root*tip;
            }
            if(w<1e-13 || v<1e-13)continue;
            const spread=Math.sqrt(v/w), align=dot/Math.sqrt(w*v);
            const weight=sstep(.78,.89,u)*Math.max(sstep(1.32,1.82,spread),1-sstep(.05,.47,align));
            if(!weight)continue;
            for(let a=i;a<i+3;a++){
                const origin=(P[a]+P[a+3])*.5, end=(P[a+6]+P[a+9])*.5;
                const center=end+(origin-end)*weight*.23;
                const tip=P[a+9]-P[a+6];
                const width=tip+((P[a+3]-P[a])*.93-tip)*weight;
                P[a+6]=center-width*.5;
                P[a+9]=center+width*.5;
            }
        }

        else for (let k = 0; k < T.n; k++) {
            if (!(k & 15) && due()) yield;
            const f = T.first[k], rows = T.count[k] / 2, e = T.eyes[T.side[k]], si = T.side[k], C = [], W = [];
            let was = 0, is = 0, turn = 0;
            if (!T.wide) break;
            for (let r = 0; r < rows; r++) {
                const i = 3 * (f + 2 * r), v = [P[i] - P[i + 3], P[i + 1] - P[i + 4], P[i + 2] - P[i + 5]];
                C.push([(P[i] + P[i + 3]) / 2, (P[i + 1] + P[i + 4]) / 2, (P[i + 2] + P[i + 5]) / 2]); W.push(v);
                was += 2 * T.wide[(f >> 1) + r]; is += Math.hypot(v[0], v[1], v[2]);
            }
            const grow = clampN(is / (was || 1), 0.85, 1.2), out = [];
            for (let r = 0; r < rows; r++) {
                const a = C[Math.max(0, r - 1)], b = C[Math.min(rows - 1, r + 1)], c = C[r], d = [(c[0] - sh[0] - e.o[0]) * 1e3, (c[1] - sh[1] - e.o[1]) * 1e3, (c[2] - sh[2] - e.o[2]) * 1e3];
                const x = d[0] * e.x[0] + d[1] * e.x[1] + d[2] * e.x[2], y = d[0] * e.y[0] + d[1] * e.y[1] + d[2] * e.y[2];
                const sx = (zAt(fld, si, x + 1, y) - zAt(fld, si, x - 1, y)) / 2, sy = (zAt(fld, si, x, y + 1) - zAt(fld, si, x, y - 1)) / 2;
                const n = [0, 1, 2].map((j) => e.g[j] - sx * e.x[j] - sy * e.y[j]), t = [0, 1, 2].map((j) => b[j] - a[j]);
                const w = [n[1] * t[2] - n[2] * t[1], n[2] * t[0] - n[0] * t[2], n[0] * t[1] - n[1] * t[0]], l = Math.hypot(w[0], w[1], w[2]) || 1;
                out.push([w[0] / l, w[1] / l, w[2] / l]); turn += (w[0] * W[r][0] + w[1] * W[r][1] + w[2] * W[r][2]) / l;
            }
            for (let r = 0; r < rows; r++) {
                const i = 3 * (f + 2 * r), h2 = T.wide[(f >> 1) + r] * grow * (turn < 0 ? -1 : 1);
                for (let j = 0; j < 3; j++) { P[i + j] = C[r][j] + h2 * out[r][j]; P[i + 3 + j] = C[r][j] - h2 * out[r][j]; }
            }
        }
        if (due(1)) yield;
        if(natural)yield* fitBrowWeights(T,head,rec);
        const srt = Float32Array.from(moves).sort(), worst = srt[T.nv - 1] * 1e-3;
        let big = 0, bigSlope = 0;
        for (let i = 0; i < T.nv; i++) if (moves[i] > 2) { big++; bigSlope += slopes[i]; }
        const stat = { p50_mm: +srt[T.nv >> 1].toFixed(2), p99_mm: +srt[Math.floor(0.99 * T.nv)].toFixed(2), over_2mm: big, their_mean_slope: big ? +(bigSlope / big).toFixed(1) : 0 };
        T.geo.attributes.position.needsUpdate = true;
        if (T.ctr) {
            for (let i = 0; i < T.nv; i++) { const j = i ^ 1; T.ctr.setXYZ(i, (P[3 * i] + P[3 * j]) / 2, (P[3 * i + 1] + P[3 * j + 1]) / 2, (P[3 * i + 2] + P[3 * j + 2]) / 2); }
            T.ctr.needsUpdate = true;
        }
        T.geo.boundingSphere = null; T.geo.boundingBox = null;
        st.reseated = { most_mm: +(worst * 1e3).toFixed(2), ...stat, ms: +(performance.now() - t0).toFixed(1) };
        seatStamp = { T, idst, tick, rec, head, pos, version: pos.version };
        return st.reseated;
    }
    const carry = function* (res) {

        const api = ctx.api?.();

        if (res?.carried && api?._identity && api.setIdentity) { if (api.setIdentity.steps) yield* api.setIdentity.steps({}); else yield api.setIdentity({}); }
    };
    yield* tables(); settle();
    const ctl = {
        state: st,
        get brows() { return { ...st.brows, ...(st.off ? { off: true } : {}) }; },
        get lashes() { return { ...st.lashes, upper: { ...st.lashes.upper }, lower: { ...st.lashes.lower } }; },
        colour: applyColour,
        reseat, reseatSteps,

        setBrows: (o) => whole(ctl.setBrowsSteps(o)),
        get still() { return still; },
        * setBrowsSteps(o) {
            const q = browOptions(o);
            if (q === false || o?.off === true) {
                while (still) yield still;
                if (!st.B || st.off) return null;
                tooLate()(); st.off = true; const res = yield* applyBrowShape(); applyColour(); yield* carry(res); return { shape: null, off: true, ...(res || {}) };
            }
            while (still) yield still;
            const api = ctx.api?.(), t0 = performance.now();
            let swapped = null;

            const late = tooLate(), on = () => { if (!late()) return false; firstWear=false; if(q.shape)theirs=!!o.own; settle(); return true; };

            const no = ++words, other = q.shape && q.shape !== st.brows.shape && coatPath('brows', ctx.sex, q.shape);
            if (other) swapped = yield swapBrows(q.shape, api, on);
            else { on(); if (q.shape) swaps++; }
            if (swapped === null && other && Object.keys(q).length === 1 && !o.underlay) return null;
            for (const k of [...Object.keys(BROW_RANGE), 'colour']) if ((k === 'colour' ? q[k] !== undefined : q[k] != null) && !(said[k] > no)) { st.brows[k] = q[k]; said[k] = no; }
            if (o && typeof o === 'object' && o.underlay) {

                const ul = ctx.browUl?.();
                if (ul && o.underlay.near != null) ul.near = Number(o.underlay.near) * (st.B?.own ? ctx.faceHair.brows.man.underlay.near / SAID[ctx.sex==='M'?'M':'F'].near : 1);
                if (ul && o.underlay.far != null) ul.far = Number(o.underlay.far);
                if (ul && Array.isArray(o.underlay.cut)) ul.cut = o.underlay.cut.map(Number);
                if (ul && o.underlay.pow != null) ul.pow = Number(o.underlay.pow);
                if (ctx.underlay && o.underlay.gain != null) ctx.underlay.gain = Number(o.underlay.gain);
            }
            st.off = false; let res, col;
            try { res = yield* applyBrowShape(); col = applyColour(); yield* carry(res); } finally { unveil(); }
            return { shape: st.brows.shape, ...(swapped ? { swapped } : {}), ...(res || {}), colour: col.brows, ms: +(performance.now() - t0).toFixed(1) };
        },
        setLashes: (o) => whole(ctl.setLashesSteps(o)),
        * setLashesSteps(o) {
            const q = lashOptions(o);
            if (q === false) return null;
            while (still) yield still;
            const t0 = performance.now();
            tooLate()();
            for (const k of Object.keys(LASH_RANGE)) if (q[k] != null) st.lashes[k] = q[k];
            for (const lid of ['upper', 'lower']) if (q[lid]) st.lashes[lid] = { ...st.lashes[lid], ...q[lid] };
            if (q.colour !== undefined) st.lashes.colour = q.colour;
            const res = yield* applyLashShape();
            const col = applyColour();
            yield* carry(res);
            return { ...(res || {}), colour: col.lashes, ms: +(performance.now() - t0).toFixed(1) };
        },
    };

    let still = null, swaps = 0, words = 0; const said = {};

    let veiled = null; const unveil = () => { for (const m of veiled || []) m.visible = true; veiled = null; };
    async function swapBrows(shape, api, on) {
        const mine = ++swaps;
        const cg = await loadCoat(fileBytes(coatPath('brows', ctx.sex, shape)));
        if (mine !== swaps) return null;
        const man = cg.userData?.bestiary?.coat || cg.parser?.json?.extras?.bestiary?.coat || {};
        const nw = await ctx.attach('brows', cg, man);
        if (mine !== swaps || !on()) { nw?.dispose?.(); return null; }
        let free; still = new Promise((r) => { free = r; }); try {
        const oldCg = ctx.faceHair.brows?.cg || null; ctx.faceHair.brows = { cg, man };
        const idst = api?._identity || null, old = ctx.faceCoats.brows, mix = idst?.cur?.mix ?? null;
        const cur = idst ? { body: { ...(idst.cur?.body || {}) }, face: idst.cur?.face || null, ...(mix != null ? { mix } : {}) } : null;
        const had = cur && (Object.keys(cur.body).length || cur.face || mix != null);
        const put = ctx.asSheIs || ((id) => api.setIdentity(id, { same: true }));
        if (had) await put({ body: null, face: null, ...(mix != null ? { mix: null } : {}) });
        if (old?.lodForce != null) nw.force(old.lodForce);
        old?.dispose?.();
        dropCoat(old, oldCg);
        ctx.faceCoats.brows = nw; st.brows.shape = shape;
        if (single(man)) { unveil(); veiled = nw.meshes.filter((m) => m.visible); for (const m of veiled) m.visible = false; }
        if (idst) idst.coats = null;
        await whole(tables('brows')); settle();
        if (had) await put(cur);
        return shape;
        } finally { still = null; free(); }
    }
    return ctl;
}

export const underlayFor = (vscene, sex, browsMan) => through(underlaySteps(vscene, sex, browsMan));
export function* underlaySteps(vscene, sex, browsMan) {
    const b2 = browsMan?.brow2, ul = browsMan?.underlay;
    if (!b2 || !ul || !Array.isArray(ul.rect) || !Array.isArray(ul.size)) return null;
    let head = null;
    vscene.traverse((o) => { if (o.isMesh && o.name === 'skin_HEAD') head = o; });
    if (!head?.geometry?.index || !head.geometry.attributes.uv) return null;
    const pack = b2.pack_size || [Math.round(ul.size[0] / ul.rect[2]), Math.round(ul.size[1] / ul.rect[3])];
    const fields = yield* headFields(sex, head.geometry, b2.eyes, pack, ul.rect);

    const px = new Uint8Array(4 * fields.tw * fields.th);
    for (let j = 1; j < px.length; j += 4) px[j] = px[j+2] = 255;
    const map = new THREE.DataTexture(px, fields.tw, fields.th, THREE.RGBAFormat, THREE.UnsignedByteType);
    const own = single(browsMan);
    map.magFilter = THREE.LinearFilter; map.minFilter = own ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter; map.generateMipmaps = own;
    map.wrapS = map.wrapT = THREE.ClampToEdgeWrapping; map.colorSpace = THREE.NoColorSpace; map.flipY = false;
    map.name = 'brow_underlay_drawn'; map.userData.rect = fields.rect;
    map.needsUpdate = true;
    return { map, rect: fields.rect, fields, gain: b2.underlay_gain ?? 1.0, zone: !!fields.zone, lines: own };
}

export const ROOT_LINE = { UV: 1 / 460, SHADE_MM: 0.75, SHADE: [0.30, 0.55, 0.45], ROWS_MM: [0.0, 1.35], SPOT: [0.9, 0.11], ENDS: [0.02, 0.16, 0.95, 1.0], ON: [0.42, 0.34, 0.28], LOWER: [0.12, 0.55] };
const hashed = (k) => { const x = Math.sin(k * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
export const bindLashRoots = (vscene, ul, fh) => whole(lashRootSteps(vscene, ul, fh));
export function* lashRootSteps(vscene, ul, fh) {
    const a = fh.man.anchors, c = fh.man.lash2.cards;
    const uv = vscene.getObjectByName(a.mesh)?.geometry?.attributes?.uv;
    if (!uv || !c) return;
    const [ids, weights] = yield Promise.all([a.verts, a.bary].map(i => fh.cg.parser.getDependency('accessor', i)));
    if (ids.count !== c.r.length || weights.count !== ids.count) throw Error('lash anchor count');
    const roots = c.r.map((_, k) => {
        const visible=fh.man.lash2.shadowUV?.[k];

        let x = 0, y = 0;
        for (const fn of ['getX','getY','getZ']) {
            const id = ids[fn](k), w = weights[fn](k);
            x += w * uv.getX(id); y += w * uv.getY(id);
        }

        const edge=fh.man.lash2.upperShadow?.[k];
        if (visible && edge && !(c.lid[k]&1)) {

            return [x,y,visible[0]-x,visible[1]-y,edge[0]-x,edge[1]-y];
        }
        if (visible && (c.lid[k] & 1)) {
            const du=x-visible[0], dv=y-visible[1];
            if (Math.hypot(du,dv)<.003) return [x-.29*du, y-.29*dv,du,dv];
        }
        return [x, y];
    });
    const xs = roots.map(r => r[0]), ys = roots.map(r => r[1]);
    const x0 = Math.min(...xs)-.007, y0 = Math.min(...ys)-.007;
    const dx = Math.max(...xs)+.007-x0, dy = Math.max(...ys)+.007-y0;
    ul.lashRect = [x0, y0, dx, dy];
    const { width: W, height: H, data } = ul.map.image;

    const arcU = [.12,.30,.48,.62,.765,.876,.925];

    const dryMM = fh.man.lash2.sex==='F' ? [3.4,2.4,2.15,1.8,2.85,2.4,2.7]
                                         : [4,2.7,1.8,1.8,2,2.55,2.85];
    let painted = false;

    const what = [W, H, x0, y0, dx, dy, fh.man.lash2.sex, roots.map((r) => r.length).join(''), fixed(Float64Array.from(roots.flat())), fixed(Float64Array.from(c.lid)), fixed(Float64Array.from(c.u))];
    ul.lashRoots = alive => through(ul.lashSteps(alive));
    ul.lashSettle = () => { if (!painted) ul.lashRoots(null); };
    ul.lashPocket = true;
    ul.lashSteps = function* (alive) {
        const there = Uint8Array.from(roots, (_, k) => (alive ? !alive[k] : c.r[k] > 1) ? 0 : 1), key = [there, ...what];
        let planes = PAINT.get(key);
        if (!planes) {
        const tau = new Float32Array(W*H), tucked = new Float32Array(W*H);
        for (let k = 0; k < roots.length; k++) {
            if (due()) yield;
            if (!there[k]) continue;
            const upper = !(c.lid[k] & 1);
            const x = W * (roots[k][0]-x0) / dx - .5, y = H * (roots[k][1]-y0) / dy - .5;
            if (upper && roots[k].length===6) {
                const [, ,du,dv,ex,ey]=roots[k],u=c.u[k];
                const len=Math.hypot(du,dv)||1,nx=du/len,ny=dv/len;
                const fade=sstep(.045,.21,u)*(1-sstep(.895,.972,u));
                const hood=fh.man.lash2.sex==='F'?sstep(.65,.81,u):sstep(.82,.90,u);

                let h=1;
                while(h<arcU.length-1 && u>arcU[h]) ++h;
                const part=Math.min(1,Math.max(0,(u-arcU[h-1])/(arcU[h]-arcU[h-1])));
                const mm=dryMM[h-1]+part*(dryMM[h]-dryMM[h-1]);
                const t=(mm-.22)/(2.35-.22);
                const cx=x+W*(du+t*(ex-du))/dx, cy=y+H*(dv+t*(ey-dv))/dy;
                const bw=.0018*W/dx,bh=.0018*H/dy;
                for(let j=Math.max(1,Math.ceil(cy-bh));j<=Math.min(H-2,cy+bh);++j)
                    for(let i=Math.max(1,Math.ceil(cx-bw));i<=Math.min(W-2,cx+bw);++i){
                        const a=(i-cx)*dx/(W*.0024),b=(j-cy)*dy/(H*.0024);
                        const across=a*nx+b*ny,along=b*nx-a*ny;
                        tucked[j*W+i]+=.52*fade*Math.exp(-.5*(across*across/.0441+along*along/.0169));
                    }
                const rx=.0068*W/dx,ry=.0068*H/dy;
                for(let j=Math.max(0,Math.ceil(y-ry));j<=Math.min(H-1,y+ry);++j)
                    for(let i=Math.max(0,Math.ceil(x-rx));i<=Math.min(W-1,x+rx);++i){
                        const a=(i-x)*dx/(W*.0024),b=(j-y)*dy/(H*.0024);
                        const across=a*nx+b*ny,along=b*nx-a*ny;
                        const arc=len/.0024;
                        const base=.485*Math.exp(-.5*((across-.12*arc)**2/.1444+along*along/.3025));
                        const root=.79*Math.exp(-.5*((across-.78*arc)**2/.026+along*along/.0169));
                        let shade=0;
                        if(hood>0)for(let m=1;m<=3;m++){
                            const t=hood*m/(3*.0024),x1=a-t*ex,y1=b-t*ey;
                            shade+=.042*hood*Math.exp(-.5*(x1*x1+y1*y1)/.1024);
                        }
                        tau[j*W+i]+=fade*(base+root+shade);
                    }

                const el=Math.hypot(ex,ey)||1,fx=ex/el,fy=ey/el,RL=ROOT_LINE,far=RL.SHADE_MM+3*RL.SHADE[1],own=hashed(k),at=RL.ROWS_MM[0]+(RL.ROWS_MM[1]-RL.ROWS_MM[0])*own;
                const ends=sstep(RL.ENDS[0],RL.ENDS[1],u)*(1-sstep(RL.ENDS[2],RL.ENDS[3],u)), lx=far*RL.UV*W/dx, ly=far*RL.UV*H/dy;
                if(ends>0)for(let j=Math.max(0,Math.ceil(y-ly));j<=Math.min(H-1,y+ly);++j)
                    for(let i=Math.max(0,Math.ceil(x-lx));i<=Math.min(W-1,x+lx);++i){
                        const a=(i-x)*dx/(W*RL.UV),b=(j-y)*dy/(H*RL.UV),up=a*fx+b*fy,side=b*fx-a*fy;
                        const s0=(up-RL.SHADE_MM)/RL.SHADE[1],s1=side/RL.SHADE[2],q0=(up-at)/RL.SPOT[1],q1=side/RL.SPOT[1];
                        tau[j*W+i]+=ends*(RL.SHADE[0]*Math.exp(-.5*(s0*s0+s1*s1))+RL.SPOT[0]*Math.exp(-.5*(q0*q0+q1*q1)));
                    }
                continue;
            }
            if (!upper && roots[k].length===4) {
                const u=c.u[k], [, , du,dv]=roots[k];
                const len=Math.hypot(du,dv)||1, nx=du/len, ny=dv/len;
                const easy=t=>{ t=Math.max(0,Math.min(1,t));return t*t*(3.-2.*t); };

                const amount=(.24+.76*easy((u-.14)/.36))*easy((.98-u)/.16);
                const rx=.0038*W/dx, ry=.0038*H/dy;
                for(let j=Math.max(0,Math.ceil(y-ry));j<=Math.min(H-1,y+ry);++j)
                    for(let i=Math.max(0,Math.ceil(x-rx));i<=Math.min(W-1,x+rx);++i){
                        const a=(i-x)*dx/(W*.0024), b=(j-y)*dy/(H*.0024);
                        const away=a*nx+b*ny, along=b*nx-a*ny;
                        const f=away*away, g=along*along;

                        const base=.33*Math.exp(-.5*(f/.118+g/.27));
                        const spot=.68*Math.exp(-.5*(f/.035+g/.018));
                        tau[j*W+i]+=amount*(ROOT_LINE.LOWER[0]*base+ROOT_LINE.LOWER[1]*spot);
                    }
                continue;
            }
            const r = (upper ? .49 : .48) * .0024;
            const sx = r*W/dx, sy = r*H/dy;
            const strength = (upper ? .42 : .205) * Math.min(1, c.u[k]*4, (1-c.u[k])*9);
            for (let j = Math.ceil(y-3*sy); j <= y+3*sy; ++j)
                for (let i = Math.ceil(x-3*sx); i <= x+3*sx; ++i) {
                    const d2 = ((x-i)/sx)**2 + ((y-j)/sy)**2;
                    tau[j*W+i] += strength*(Math.exp(-.5*d2)+(upper?0:1.9*Math.exp(-3.7*d2)));
                }
        }

        const B = new Uint8Array(W*H), A = new Uint8Array(W*H);
        for (let i=0; i<tau.length; ++i) {
            if (!(i&16383) && due()) yield;
            const t=tau[i], u=tucked[i];
            if (t!==0) B[i] = Math.round(255 * (1-Math.exp(-t)));
            if (u!==0) A[i] = Math.round(255 * (1-Math.exp(-u)));
        }
        planes = PAINT.set(key, { A, B });
        }
        if (due(1)) yield;
        for (let i=0, { A, B } = planes; i<A.length; ++i) { data[4*i+2] = B[i]; data[4*i+3] = A[i]; }
        painted = true;
        ul.map.needsUpdate = true;
    };
}
