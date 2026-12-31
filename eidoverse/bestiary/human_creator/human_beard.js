const THREE = globalThis.THREE;

import { due, through, whole, Tables, rowsOf, fixed } from './human_slices.js';
import { attachCoat, loadCoat, hairTypeLook, hairColourLook, hairGreyLook, hairColourIsNatural } from './coat.js';
import { fileBytes, fileSteps } from './gltf_cache.js';
import { labOf, linOfLab, hairOnSkin } from './human_look.js';

const A = 'work/bestiary/human_creator/beard/assets';
export const BEARD_SLOTS = { pack: (sex) => `${A}/beard_${sex}.bdk`, cards: (sex) => `${A}/beard_${sex}.glb`, sexes: ['M'],

    seat: { F: 'work/bestiary/human_creator/mix791/assets/beard_seat_F.bin' } };

export function beardFiles(sex, style = 'shaved') {
    if (!style || style === 'none') return [];
    const own = BEARD_SLOTS.sexes.includes(sex), from = own ? sex : BEARD_SLOTS.sexes[0];
    return [BEARD_SLOTS.pack(from), ...(BEARD_STYLES[style]?.cards ? [BEARD_SLOTS.cards(from)] : []), ...(own ? [] : [BEARD_SLOTS.seat[sex]])];
}
export const BEARD_STYLES = {
    none: {}, shaved: { shave: 1 }, stubble: { shave: 0.5, paint: 'all', mm: 2.0 }, short: { paint: 'all', cards: 'all', mm: 11.0 },
    moustache: { shave: 1, paint: 'mou', cards: 'mou', mm: 11.5 }, goatee: { shave: 1, paint: 'goat', cards: 'goat', mm: 11.0 },
};

const HEAD_MM = [0.0, 1556.8873, 40.5637];

const SHADE = [0.46, 0.33, 0.215], LIP = 0.62, CUT = [0.80, 0.76, 0.70];

const LIP_EDGE = 1.9;
const UNDER = 0.55;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const sm = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };

const packs = new Map();
export function readBeardPack(bytes, key = null) {
    if (key && packs.has(key)) return packs.get(key);
    const u8 = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
    if (String.fromCharCode(u8[0], u8[1], u8[2], u8[3]) !== 'BRD1') throw new Error('[human_beard] not a beard pack (BRD1)');
    const jl = new DataView(u8.buffer, u8.byteOffset, 8).getUint32(4, true);
    const meta = JSON.parse(new TextDecoder().decode(u8.subarray(8, 8 + jl))), base = 8 + jl;
    const out = { meta, tex: {}, arr: {} };
    for (const [n, a] of Object.entries(meta.arrays || {})) {
        const raw = u8.slice(base + a.offset, base + a.offset + 4 * a.count).buffer;
        out.arr[n] = a.type === 'u32' ? new Uint32Array(raw) : new Float32Array(raw);
    }
    for (const r of meta.textures) {
        const mips = r.mips.map((m) => ({ data: u8.subarray(base + m.offset, base + m.offset + m.length), width: m.width, height: m.height }));
        const t = new THREE.DataTexture(mips[0].data, r.width, r.height, THREE.RGBAFormat, THREE.UnsignedByteType);
        t.mipmaps = mips; t.generateMipmaps = false;
        t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter;
        t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
        t.flipY = false; t.unpackAlignment = 1; t.colorSpace = THREE.NoColorSpace; t.anisotropy = 1;
        t.name = `beard_${r.name}`; t.needsUpdate = true;
        out.tex[r.name] = t;
    }
    if (key) packs.set(key, out);
    return out;
}

const seats = new Map();
function readSeat(sex) {
    if (!seats.has(sex)) {
        const b = fileBytes(BEARD_SLOTS.seat[sex]), u8 = b instanceof Uint8Array ? b : new Uint8Array(b), jl = new DataView(u8.buffer, u8.byteOffset, 8).getUint32(4, true);
        if (String.fromCharCode(u8[0], u8[1], u8[2], u8[3]) !== 'BRS1') throw new Error('[human_beard] not a beard seat (BRS1)');
        const J = JSON.parse(new TextDecoder().decode(u8.subarray(8, 8 + jl))), at = 8 + jl, get = (T, k) => { const [o, n] = J.blocks[k]; return new T(u8.slice(at + o, at + o + n * T.BYTES_PER_ELEMENT).buffer); };
        const P = Float32Array.from(get(Int16Array, 'rest'), (v, i) => 1e-3 * (J.mid[i % 3] + v * J.step)), N = Float32Array.from(get(Int16Array, 'normal'), (v) => v / 32767);
        seats.set(sex, { points: J.points, P, N, foot_v: Uint32Array.from(get(Uint16Array, 'foot_v')), root_v: Uint32Array.from(get(Uint16Array, 'root_v')) });
    }
    return seats.get(sex);
}

function wearSeat(hg, seat) {
    if (hg.attributes._beardrest) return;
    const a = hg.attributes._restbase, n = hg.attributes.position.count;
    if (n !== seat.points) throw new Error(`[human_beard] the seat is for a head of ${seat.points} points, this one has ${n}`);
    if (!a?.isInterleavedBufferAttribute) { hg.setAttribute('_beardrest', new THREE.BufferAttribute(seat.P.slice(), 3)); return; }
    const was = a.data, k = was.stride, buf = new Float32Array(n * (k + 3));
    for (let i = 0; i < n; i++) { for (let c = 0; c < k; c++) buf[i * (k + 3) + c] = was.array[i * k + c]; for (let c = 0; c < 3; c++) buf[i * (k + 3) + k + c] = seat.P[3 * i + c]; }
    const ib = new THREE.InterleavedBuffer(buf, k + 3);
    for (const [name, q] of Object.entries(hg.attributes)) if (q.isInterleavedBufferAttribute && q.data === was) hg.setAttribute(name, new THREE.InterleavedBufferAttribute(ib, q.itemSize, q.offset, q.normalized));
    hg.setAttribute('_beardrest', new THREE.InterleavedBufferAttribute(ib, 3, k));
}

function ownGrowth(seed) {
    if (!seed) return { cheek: [0, -0.8], full: 1, patch: 0.12, ph: 0.6, own: [0.9, 0.9, 1] };
    const r = [0, 1, 2, 3, 4, 5, 6, 7].map((k) => { const x = Math.sin(seed * 12.9898 + k * 78.233 + 1.7) * 43758.5453; return x - Math.floor(x); });
    const c = -9 + 17.5 * r[0];
    return { cheek: [c, c + 4 * (r[1] - 0.5)], full: 0.66 + 0.52 * r[2], patch: 0.05 + 0.6 * Math.pow(r[3], 1.7), ph: 6.28 * r[4],
        own: [0.22 + 0.78 * sm(0.1, 0.6, r[5]), Math.min(1, 0.35 + 0.75 * r[6]), Math.min(1.1, 0.7 + 0.45 * r[7])] };
}

function hum(x, y, z, k, ph) {
    x *= k; y *= k; z *= k;
    return (Math.sin(x + 1.3 * Math.sin(1.1 * y + ph) + 2.1 * ph) + Math.sin(0.9 * y + 1.2 * Math.sin(z + 1.7 * ph) + 4.0 * ph)
        + Math.sin(1.05 * z + 1.4 * Math.sin(0.8 * x + 2.3 * ph))) / 3;
}

function wanted(S, R, x, y, z, dc, lo, hi, w) {
    const line = dc + (x > 0 ? S.cheek[0] : S.cheek[1]) + 1.9 * hum(x, y, z, 1 / 7, S.ph) + 0.9 * hum(x, y, z, 1 / 2.6, S.ph + 1);
    const e = Math.min(1, sm(lo, hi, line) / Math.max(sm(lo, hi, dc + R.cheek_mm), 1e-3));
    const thin = S.patch * sm(0, 0.6, hum(x, y, z, 1 / 5.5, S.ph + 3)) * (1 - clamp(w[2] + w[3])) * (1 - sm(13, 24.5, dc));
    return clamp(S.full / R.fuller * e * (1 - thin) * (1 - w[0] * (1 - S.own[0])) * (1 - w[1] * (1 - S.own[1])) * (1 - w[3] * (1 - S.own[2])));
}

export function beardOptions(o, sex, seed = 0) {
    const w = o == null ? {} : typeof o === 'string' ? { style: o } : { ...o };
    const style = w.style || (sex === 'M' ? 'shaved' : 'none');
    const D = BEARD_STYLES[style];
    if (!D) throw new Error(`[Bestiary] beard '${style}' (have: ${Object.keys(BEARD_STYLES).join(', ')})`);
    const own = ownGrowth(Number(w.seed ?? seed) || 0), num = (v, d, a, b) => (Number.isFinite(+v) && v != null ? clamp(+v, a, b) : d);
    const mm = D.cards ? num(w.length_mm, D.mm, 5, 14) : num(w.length_mm, D.mm || 0, 0.4, 4);
    const line = num(w.line_mm, 0, -10, 9);
    return { style, shave: (D.shave || 0) * num(w.shade, 1, 0, 2), paint: D.paint || null, cards: D.cards || null, mm, colour: w.colour ?? w.color ?? 'natural',
        grey: w.grey == null ? null : clamp(+w.grey), full: Math.min(1.25, own.full * num(w.density, 1, 0.2, 1.6)),
        cheek: own.cheek.map((c) => Math.min(9, c + line)), patch: num(w.patches, own.patch, 0, 1), ph: own.ph,
        own: style === 'goatee' ? [Math.max(own.own[0], 0.9), own.own[1], own.own[2]] : own.own };
}

function beardTint(t) {
    const l = clamp((0.2126 * t[0] + 0.7152 * t[1] + 0.0722 * t[2] - 0.01) / 0.25);

    const k = [0.86 - 0.28 * l, 0.78 - 0.33 * l, 0.75 - 0.42 * l];
    return t.map((v, i) => v * k[i]);
}

const ON_SKIN = 0.3;
function beardOnSkin(t, skinL) {
    const own = labOf(t.map((v) => Math.sqrt(Math.max(0, v)))), on = hairOnSkin(own, own, skinL, ON_SKIN);
    return on[0] < own[0] ? linOfLab(on).map((v) => Math.min(1, Math.max(0, v)) ** 2) : t;
}

const STUBS = { KEY: [0.24, 0.42], FULL: 0.35, LESS: 0.60 };

function beardLayer(m, pack, U, B, seated = false) {
    const { texture, vec2, vec3, float, mix, smoothstep, sin, atan } = THREE;
    const ch = pack.meta.chart, R = pack.meta.reserve, V = (a) => vec3(...a);
    const P = (seated ? THREE.attribute('_beardrest', 'vec3').mul(1000.0) : m.skin.combPoint).sub(V(HEAD_MM)).toVar();
    const d = P.sub(V(ch.centre)).normalize().toVar();
    const c = d.dot(V(ch.axis)).clamp(-0.99999, 0.99999).toVar();
    const s = c.mul(c).oneMinus().max(1e-9).sqrt();
    const k = atan(s, c).mul(180 / Math.PI).div(s);

    const q = vec2(k.mul(d.x).sub(ch.mid[0]).div(ch.half[0]), k.mul(d.dot(V(ch.up))).sub(ch.mid[1]).div(ch.half[1])).toVar();
    const at = q.mul(1 + ch.a).div(q.abs().mul(ch.a).add(1.0)).mul(vec2(0.5, -0.5)).add(0.5).toVar();

    const near = smoothstep(84.0, 80.0, P.y).mul(smoothstep(-10.0, -6.0, P.z)).mul(smoothstep(76.0, 73.0, P.x.abs()))
        .mul(smoothstep(46.5, 48.5, P.y).mul(smoothstep(60.0, 70.0, P.z)).oneMinus()).mul(smoothstep(0.995, 0.975, q.x.abs().max(q.y.abs()))).toVar();

    const H = pack.tex.hairs, tx = at.mul(vec2(H.image.width, H.image.height)).toVar();
    const fx = tx.dFdx().length(), fy = tx.dFdy().length();
    const lod = fx.max(fy).min(fx.min(fy).mul(4.0)).max(0.25).log2().sub(0.35).max(0.0).toVar();
    const hair = texture(H, at).level(lod).toVar();
    const f = texture(pack.tex.fields, at).level(0.0).toVar(), wide = U.skinCloud ? U.skinCloud.z.mul(LIP_EDGE).mul(smoothstep(11.0, 21.0, P.x.abs())).mul(smoothstep(22.0, 30.0, P.y)).mul(smoothstep(40.0, 52.0, P.z)).add(1.9) : 1.9;
    const fs = texture(pack.tex.fields, at).level(wide).toVar();
    const hum_ = (q, w, ph) => {
        const x = q.x.mul(w), y = q.y.mul(w), z = q.z.mul(w);
        return sin(x.add(sin(y.mul(1.1).add(ph)).mul(1.3)).add(ph.mul(2.1))).add(sin(y.mul(0.9).add(sin(z.add(ph.mul(1.7))).mul(1.2)).add(ph.mul(4.0))))
            .add(sin(z.mul(1.05).add(sin(x.mul(0.8).add(ph.mul(2.3))).mul(1.4)))).div(3.0);
    };
    const [lo, hi] = pack.meta.cheek_fade;
    const shift = mix(B.cheek.y, B.cheek.x, smoothstep(-1.0, 1.0, P.x)).add(hum_(P, 1 / 7, B.ph).mul(1.9)).add(hum_(P, 1 / 2.6, B.ph.add(1.0)).mul(0.9)).toVar();

    const pt = texture(pack.tex.parts, at).level(0.0).toVar();
    const his = pt.r.mul(B.own.x.oneMinus()).oneMinus().mul(pt.g.mul(B.own.y.oneMinus()).oneMinus()).mul(f.b.mul(B.own.z.oneMinus()).oneMinus())
        .mul(smoothstep(0.0, 0.6, hum_(P, 1 / 5.5, B.ph.add(3.0))).mul(B.patch).mul(pt.b.add(f.b).clamp(0.0, 1.0).oneMinus())
            .mul(smoothstep(13.0, 24.5, f.g.sub(0.5).mul(50.0)).oneMinus()).oneMinus()).mul(B.full).toVar();
    const share = (dc) => smoothstep(lo, hi, dc.add(shift)).div(smoothstep(lo, hi, dc.add(R.cheek_mm)).max(1e-3)).min(1.0).mul(his).div(R.fuller).clamp(0.0, 1.0);
    const want = share(f.g.sub(0.5).mul(50.0)).toVar();

    const grows = (dc) => smoothstep(lo, hi, dc.add(shift)).mul(his);
    const now = grows(f.g.sub(0.5).mul(50.0)).toVar(), nowS = grows(fs.g.sub(0.5).mul(50.0));
    const soft = lod.mul(0.13).add(0.02).clamp(0.02, 0.5).toVar();
    const drawn = (w) => smoothstep(w.sub(soft), w.add(soft), hair.g).oneMinus();

    const part = B.part.x.add(smoothstep(0.35, 0.75, f.b).mul(B.part.y)).add(smoothstep(0.35, 0.75, f.a).mul(B.part.z)).clamp(0.0, 1.0).toVar();
    const partS = B.part.x.add(smoothstep(0.3, 0.7, fs.b).mul(B.part.y)).add(smoothstep(0.3, 0.7, fs.a).mul(B.part.z)).clamp(0.0, 1.0);
    let alb = m.colorNode;

    const shaved = B.shave.mul(partS.mul(B.cards).oneMinus()).mul(smoothstep(66.0, 48.0, P.y)).mul(B.dark).mul(near)
        .mul(smoothstep(35.5, 47.0, P.y).mul(smoothstep(60.0, 70.0, P.z)).oneMinus()).toVar();
    const a = fs.r.mul(nowS).mul(1.15).negate().exp().oneMinus().mul(fs.b.mul(1 - LIP).oneMinus()).mul(shaved);
    alb = alb.mul(V(SHADE).mul(a).oneMinus());
    const stubs = smoothstep(0.0, STUBS.FULL, a.div(B.dark.max(0.05))).mul(smoothstep(STUBS.KEY[0], STUBS.KEY[1], U.melanin)).mul(STUBS.LESS);
    const cut = hair.r.mul(drawn(want)).mul(smoothstep(0.08, 0.26, hair.b).oneMinus()).mul(shaved).min(1.0);
    alb = alb.mul(V(CUT).mul(cut).oneMinus());

    const wn = want.mul(part).toVar();
    const len = smoothstep(B.len.sub(soft.mul(0.2).add(0.05)), B.len.add(soft.mul(0.2).add(0.05)), hair.b).oneMinus();
    const ink = hair.r.mul(drawn(wn)).mul(len).mul(B.on).mul(near).mul(1.25).clamp(0.0, 0.94).toVar();

    const dens = f.r.mul(100 / 69).mul(now).toVar(), deep = smoothstep(2.0, 14.0, f.g.sub(0.5).mul(50.0)).mul(dens).min(1.2);
    const occ = dens.mul(0.10).mul(B.len.mul(2.0)).min(0.3).max(deep.mul(UNDER).mul(B.cards)).mul(part).mul(B.on).mul(near);
    alb = alb.mul(occ.oneMinus());
    const greyHere = B.grey.mul(mix(float(0.75), float(1.35), smoothstep(6.0, -8.0, P.y).mul(smoothstep(46.0, 30.0, P.x.abs())))).clamp(0.0, 1.0);
    const white = smoothstep(greyHere.sub(0.04), greyHere.add(0.04), hair.a).oneMinus().mul(THREE.step(1e-3, B.grey));
    const WHITE = vec3(0.44, 0.425, 0.405);
    const ownC = mix(B.tint, WHITE, white).mul(hair.a.mul(7.13).fract().mul(0.5).add(0.75));
    alb = mix(alb, ownC, ink);
    const far = f.r.mul(now).mul(part).mul(2.0).negate().exp().oneMinus().mul(B.far).mul(near).toVar();
    alb = mix(alb, mix(B.tint, WHITE, greyHere.pow(2.2)), far);
    m.colorNode = alb;
    if (m.skin) m.skin.diffuse = m.colorNode;

    const cover = ink.max(far).max(occ.mul(0.9)).toVar();
    if (m.roughnessNode) m.roughnessNode = mix(m.roughnessNode, float(0.78), cover.mul(0.85));

    if (m.specularIntensityNode) m.specularIntensityNode = m.specularIntensityNode.mul(cover.mul(B.dull).oneMinus()).mul(stubs.oneMinus());
    m.userData.beardLayer = true;
    m.needsUpdate = true;
}

function chartUV(ch, x, y, z) {
    let a = x - ch.centre[0], b = y - ch.centre[1], c = z - ch.centre[2];
    const l = 1 / (Math.hypot(a, b, c) || 1); a *= l; b *= l; c *= l;
    const co = clamp(a * ch.axis[0] + b * ch.axis[1] + c * ch.axis[2], -0.99999, 0.99999), s = Math.sqrt(1 - co * co), k = Math.atan2(s, co) * 180 / Math.PI / s;
    const w = (t) => t * (1 + ch.a) / (1 + ch.a * Math.abs(t));
    return [0.5 + 0.5 * w((k * a - ch.mid[0]) / ch.half[0]), 0.5 - 0.5 * w((k * (a * ch.up[0] + b * ch.up[1] + c * ch.up[2]) - ch.mid[1]) / ch.half[1])];
}

const CHINS = new Tables(4);
function chinFirst(P, ch, n = 96) {
    const key = [fixed(P), JSON.stringify(ch), n], data = CHINS.get(key) || CHINS.set(key, chinMap(P, ch, n));
    const t = new THREE.DataTexture(data.slice(), n, n, THREE.RedFormat);
    t.colorSpace = THREE.NoColorSpace; t.minFilter = t.magFilter = THREE.LinearFilter; t.generateMipmaps = false; t.needsUpdate = true;
    return t;
}
function chinMap(P, ch, n) {
    let g = new Float32Array(n * n).fill(-1);
    for (let i = 0; i < P.length / 3; i++) {
        const X = 1e3 * P[3 * i], x = Math.abs(X), y = 1e3 * P[3 * i + 1] - HEAD_MM[1], z = 1e3 * P[3 * i + 2] - HEAD_MM[2];
        if (y > 84 || z < -20 || x > 74 || (y > 47 && z > 65)) continue;
        const chin = sm(9, -4, y) * sm(46, 28, x) * sm(40, 62, z), lip = 0.7 * sm(52, 46, y) * sm(-2, 8, y) * sm(50, 36, x) * sm(80, 92, z);
        const v = Math.max(chin, lip, 0.25), at = chartUV(ch, X, y, z);
        const a = clamp(Math.floor(at[0] * n), 0, n - 1), b = clamp(Math.floor(at[1] * n), 0, n - 1);
        g[b * n + a] = Math.max(g[b * n + a], v);
    }
    for (let pass = 0; pass < 9; pass++) {
        const h = g.slice();
        for (let v = 0; v < n; v++) for (let u = 0; u < n; u++) {
            if (pass < 8 && g[v * n + u] >= 0) continue;
            let s = 0, w = 0;
            for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) {
                const q = g[clamp(v + b, 0, n - 1) * n + clamp(u + a, 0, n - 1)];
                if (q >= 0) { s += q; w++; }
            }
            if (w) h[v * n + u] = s / w;
        }
        g = h;
    }
    return Uint8Array.from(g, (x) => Math.round(255 * clamp(x)));
}

function footFrame(P, N, V, W, i, o) {
    const a = 3 * V[3 * i], b = 3 * V[3 * i + 1], c = 3 * V[3 * i + 2], u = W[3 * i], v = W[3 * i + 1], w = W[3 * i + 2];
    let nx = u * N[a] + v * N[b] + w * N[c], ny = u * N[a + 1] + v * N[b + 1] + w * N[c + 1], nz = u * N[a + 2] + v * N[b + 2] + w * N[c + 2];
    let l = 1 / (Math.hypot(nx, ny, nz) || 1); nx *= l; ny *= l; nz *= l;
    let ex = P[b] - P[a], ey = P[b + 1] - P[a + 1], ez = P[b + 2] - P[a + 2];
    const k = ex * nx + ey * ny + ez * nz; ex -= k * nx; ey -= k * ny; ez -= k * nz;
    l = 1 / (Math.hypot(ex, ey, ez) || 1); ex *= l; ey *= l; ez *= l;
    o[0] = u * P[a] + v * P[b] + w * P[c]; o[1] = u * P[a + 1] + v * P[b + 1] + w * P[c + 1]; o[2] = u * P[a + 2] + v * P[b + 2] + w * P[c + 2];
    o[3] = ex; o[4] = ey; o[5] = ez;
    o[6] = ny * ez - nz * ey; o[7] = nz * ex - nx * ez; o[8] = nx * ey - ny * ex;
    o[9] = nx; o[10] = ny; o[11] = nz;
    return o;
}
const plain = (a) => { const n = a.count, r = new Float32Array(3 * n); for (let i = 0; i < n; i++) { r[3 * i] = a.getX(i); r[3 * i + 1] = a.getY(i); r[3 * i + 2] = a.getZ(i); } return r; };

const SMILE = ['smileLift', 'smileJaw', 'smileJaw2', 'smileLiftWide', 'smileJawWide', 'smileJaw2Wide', 'smileArch', 'cheekRiseLeft', 'cheekRiseRight', 'lipRelease', 'cheekPuff',
    'mouthSmileLeft', 'mouthSmileRight', 'mouthFrownLeft', 'mouthFrownRight', 'mouthStretchLeft', 'mouthStretchRight', 'mouthPucker', 'jawOpen'];

function targetTextures(T, g) {
    const held = T.morphTex || (T.morphTex = []), fn = (g._listeners?.dispose || []).find((f) => f.name === 'disposeTexture');
    if (!fn) return held;
    const protos = [THREE.DataArrayTexture?.prototype, THREE.Texture.prototype].filter(Boolean);
    const was = protos.map((p) => (Object.prototype.hasOwnProperty.call(p, 'dispose') ? p.dispose : null));
    let got = null;
    for (const p of protos) p.dispose = function () { got = this; };
    try { fn.call(g, { type: 'dispose', target: g }); } finally { protos.forEach((p, i) => { if (was[i]) p.dispose = was[i]; else delete p.dispose; }); }
    if (got?.image?.data instanceof Float32Array) { held.push(got); g.addEventListener('dispose', () => got.dispose()); }
    return held;
}

export const bindBeard = (ctx, first) => whole(beardSteps(ctx, first));

export function* beardSteps(ctx, first) {
    const { sex, vscene, U, report } = ctx;
    if (!BEARD_SLOTS.sexes.includes(sex) && !BEARD_SLOTS.seat?.[sex]) return null;
    let head = null;
    vscene.traverse((o) => { if (o.isMesh && o.name === 'skin_HEAD') head = o; });
    if (!head?.material?.skin?.combPoint) { report.push('beard: none (no skin_HEAD of the kit\'s skin)'); return null; }

    const hg = head.geometry, base = BEARD_SLOTS.sexes.includes(sex) ? { P: plain(hg.attributes._restbase || hg.attributes.position), N: plain(hg.attributes.normal) } : null;
    const wish = first == null ? {} : typeof first === 'string' ? { style: first } : { ...first };
    if (beardOptions(wish, sex, ctx.seed).style !== 'none') return yield* growBeard(ctx, wish, head, base);

    if (U.skinBeard) U.skinBeard.value = 0;
    let real = null, growing = null;
    const bare = {
        set: (o) => whole(bare.setSteps(o)),
        * setSteps(o) {
            while (growing) yield growing;
            if (real?.state.said.opt) return yield* real.setSteps(o);
            const had = { ...wish }; let done = false, grown; growing = new Promise((r) => { grown = r; });
            Object.assign(wish, typeof o === 'string' ? { style: o } : o || {});
            try {
                if (beardOptions(wish, sex, ctx.seed).style !== 'none') { if (real) yield* real.setSteps({ ...wish }); else real = yield* growBeard(ctx, wish, head, base, (api) => { real = api; }); }
                done = true;
            } finally { if (!done) { for (const k of Object.keys(wish)) delete wish[k]; Object.assign(wish, had); } growing = null; grown(); }
            return bare.worn;
        },
        colour() { real?.colour(); }, reseat() { return real?.reseat() ?? null; }, * reseatSteps(only) { return real ? yield* real.reseatSteps(only) : null; }, update() { real?.update(); },
        get state() { return real?.state; },
        get worn() { return real?.state.said.opt ? real.worn : { style: 'none', triangles: 0 }; },
    };
    return bare;
}
function* growBeard(ctx, first, head, base, born = null) {
    const { sex, vscene, U, report } = ctx, own = BEARD_SLOTS.sexes.includes(sex), from = own ? sex : BEARD_SLOTS.sexes[0];
    let pack, seat = null;
    try {
        pack = readBeardPack(yield* fileSteps(BEARD_SLOTS.pack(from)), BEARD_SLOTS.pack(from));
        if (!own) { seat = readSeat(sex); base = seat; pack = { ...pack, arr: { ...pack.arr, foot_v: seat.foot_v, root_v: seat.root_v } }; wearSeat(head.geometry, seat); }
    } catch (e) { report.push(`beard: none (${e.message})`); return null; }
    if (due(1)) yield;
    const hg = head.geometry, R = pack.meta.reserve;
    const u = (v) => THREE.uniform(v);
    const B = { shave: u(0), on: u(0), cards: u(0), far: u(0), len: u(1), part: u(new THREE.Vector3(1, 0, 0)), full: u(1), patch: u(0), ph: u(0.6),
        cheek: u(new THREE.Vector2()), own: u(new THREE.Vector3(1, 1, 1)), tint: u(new THREE.Color(0.026, 0.013, 0.007)), dark: u(1), grey: u(0), dull: u(0.6) };
    beardLayer(head.material, pack, U, B, !!seat);
    if (U.skinBeard) U.skinBeard.value = 0;
    const st = { opt: null, coat: null, T: null, zones: null, drawn: 0, seated: null, said: [] };

    let building = null;
    function* needCards() {
        while (building) yield building;
        if (st.coat) return st.coat;

        let hung = null, ready = false, built; building = new Promise((r) => { built = r; }); try {
        const cg = yield loadCoat(yield* fileSteps(BEARD_SLOTS.cards(from)));
        ctx.rideMissing?.(cg, ctx.have);
        st.zones = chinFirst(base.P, pack.meta.chart);
        if (due(3)) yield;
        st.coat = yield attachCoat({ group: vscene, gltf: ctx.gltf, uniforms: null }, cg, { look: cardLook(), skinLayer: false,
            temporalAA: globalThis._taa === true, receiveAO: false, auto: false, whip: {} }).then((c) => { hung = c; for (const m of c.meshes) m.visible = false; return c; });
        const mesh = st.coat.meshes[0]; if (seat || mesh.skeleton !== head.skeleton) mesh.bind(head.skeleton, head.bindMatrix);
        const g = mesh.geometry, man = st.coat.manifest, cd = man.beard.cards, fo = man.beard.form;
        mesh.castShadow = true; mesh.receiveShadow = true;

        const n = g.attributes.position.count, nc = cd.rows.length, nr = nc + fo.vertices, pa = pack.arr;
        if (pa.foot_v?.length !== 3 * n || pa.root_v?.length !== 3 * nr) throw new Error('[human_beard] the cards and the pack are not of one build');

        const X = plain(g.attributes.position), N0 = plain(g.attributes.normal), T0 = plain(g.attributes.tangent), o = new Float64Array(12);
        const off = new Float32Array(9 * n), roff = new Float32Array(3 * nr);
        for (let i = 0; i < n; i++) {
            if (!(i & 255) && due()) yield;
            footFrame(base.P, base.N, pa.foot_v, pa.foot_b, i, o);
            const v = [X[3 * i] - o[0], X[3 * i + 1] - o[1], X[3 * i + 2] - o[2], N0[3 * i], N0[3 * i + 1], N0[3 * i + 2], T0[3 * i], T0[3 * i + 1], T0[3 * i + 2]];
            for (let q = 0; q < 3; q++) for (let r = 0; r < 3; r++) off[9 * i + 3 * q + r] = v[3 * q] * o[3 + 3 * r] + v[3 * q + 1] * o[4 + 3 * r] + v[3 * q + 2] * o[5 + 3 * r];
        }
        const first_ = new Uint32Array(nc);
        for (let k = 1; k < nc; k++) first_[k] = first_[k - 1] + 2 * cd.rows[k - 1];
        const root0 = new Float32Array(3 * nr);
        for (let k = 0; k < nr; k++) {
            footFrame(base.P, base.N, pa.root_v, pa.root_b, k, o);
            if (k >= nc) { for (let q = 0; q < 3; q++) root0[3 * k + q] = o[q]; continue; }
            const f = 3 * first_[k];
            for (let q = 0; q < 3; q++) root0[3 * k + q] = 0.5 * (X[f + q] + X[f + 3 + q]);
            const v = [root0[3 * k] - o[0], root0[3 * k + 1] - o[1], root0[3 * k + 2] - o[2]];
            for (let r = 0; r < 3; r++) roff[3 * k + r] = v[0] * o[3 + 3 * r] + v[1] * o[4 + 3 * r] + v[2] * o[5 + 3 * r];
        }
        st.T = { mesh, g, man, cd, fo, n, nc, nr, off, roff, root0, first: first_, index0: g.index.array.slice(), mm0: man.beard.mm, k: null };

        if (due(2)) yield;
        for (const [nm, size] of [['position', 3], ['normal', 3], ['tangent', 4], ['skinWeight', 4]]) g.setAttribute(nm, new THREE.BufferAttribute(new Float32Array(rowsOf(g.attributes[nm])), size));
        g.setAttribute('skinIndex', new THREE.BufferAttribute(new Uint32Array(rowsOf(g.attributes.skinIndex)), 4));
        g.setAttribute('beardWorn', new THREE.BufferAttribute(new Float32Array(2 * n).fill(2), 2));
        if (due(1)) yield;
        wearForm(mesh, man);
        report.push(`beard: the form ${fo.triangles} triangles, ${nc} cards (${(st.T.index0.length / 3) - fo.triangles}); one mesh; every vertex on its own foot of skin_HEAD`);
        ready = true; return st.coat;
        } finally { if (!ready) { hung?.dispose(); st.coat = st.T = null; } building = null; built(); }
    }

    function wearForm(mesh, man) {
        const { attribute, texture, vec2, float } = THREE;
        const page = mesh.userData.coatSources?.attributes || mesh.userData.coatSources?.src?.emissiveMap;
        const names = ['_furdata', 'furData', '_FURDATA'].find((k) => mesh.geometry.attributes[k]);
        if (!page || !names) { report.push('beard: the form is worn whole (no page)'); return; }
        const fd = attribute(names, 'vec4'), worn = attribute('beardWorn', 'vec2'), at = man.atlas.tiles[man.atlas.tiles.length - 1];
        const q = texture(page, vec2(fd.z.mul(0.5).add(0.5).mul(at[2]).add(at[0]), fd.y.mul(at[3]).add(at[1])));
        const gone = () => worn.x.lessThan(1.5).and(q.r.oneMinus().div(man.beard.stack).greaterThan(worn.x).or(q.b.greaterThan(worn.y)));
        const M = mesh.material;
        for (const m of [M, M.coatAOMaterial, M.coatDepthMaterial]) {
            if (!m?.colorNode) continue;
            const inner = m.colorNode;
            m.colorNode = THREE.Fn(() => { gone().discard(); return inner; })();
            m.needsUpdate = true;
        }
        if (M.maskShadowNode) M.maskShadowNode = M.maskShadowNode.and(gone().not());
        void float;
    }

    function* writeWeights(k) {
        const T = st.T, pa = pack.arr, hs = rowsOf(hg.attributes.skinIndex), hw = rowsOf(hg.attributes.skinWeight), si = T.g.attributes.skinIndex.array, sw = T.g.attributes.skinWeight.array;
        const names = T.mesh.skeleton.bones.map((b) => b.name), to = head.skeleton.bones.map((b) => names.indexOf(b.name));
        const s = clamp(k), ids = new Int32Array(24), sum = new Float64Array(24), feet = [[pa.foot_v, pa.foot_b, s], [pa.root_v, pa.root_b, 1 - s]], top = [0, 0, 0, 0], much = [0, 0, 0, 0];
        for (let i = 0; i < T.n; i++) {
            if (!(i & 255) && due()) yield;
            let m = 0;
            for (let h = 0; h < 2; h++) {
                const [VV, WW, f] = feet[h], j = 3 * (h ? pa.card[i] : i);
                if (f <= 0) continue;
                for (let a = j; a < j + 3; a++) {
                    const v = 4 * VV[a], w = f * WW[a];
                    for (let b = v; b < v + 4; b++) {
                        const q = w * hw[b];
                        if (q > 0) { const id = hs[b]; let e = 0; while (e < m && ids[e] !== id) e++; if (e === m) { ids[m] = id; sum[m++] = 0; } sum[e] += q; }
                    }
                }
            }

            let tot = 0;
            for (let b = 0; b < 4; b++) {
                let best = -1; for (let e = 0; e < m; e++) if (sum[e] >= 0 && (best < 0 || sum[e] > sum[best])) best = e;
                top[b] = best; if (best >= 0) { much[b] = sum[best]; tot += much[b]; sum[best] = -1; }
            }
            tot = tot || 1;
            for (let b = 0; b < 4; b++) { si[4 * i + b] = top[b] >= 0 ? Math.max(0, to[ids[top[b]]]) : 0; sw[4 * i + b] = top[b] >= 0 ? much[b] / tot : 0; }
        }
        T.g.attributes.skinIndex.needsUpdate = T.g.attributes.skinWeight.needsUpdate = true;
    }

    const reseat = () => through(reseatSteps());
    function* reseatSteps(only = false) {
        const T = st.T;
        if (!T || !st.opt?.cards) return null;
        const t0 = performance.now(), P = hg.attributes.position.array, N = hg.attributes.normal.array, pa = pack.arr, k = st.opt.mm / T.mm0, o = new Float64Array(12);
        const pos = T.g.attributes.position.array, nor = T.g.attributes.normal.array, tan = T.g.attributes.tangent.array, ctr = T.g.attributes._furcenter || T.g.attributes.furCenter;
        const root = new Float64Array(3 * T.nr);
        if (!only) {
        for (let c = 0; c < T.nr; c++) {
            if (!(c & 255) && due()) yield;
            footFrame(P, N, pa.root_v, pa.root_b, c, o);
            for (let q = 0; q < 3; q++) root[3 * c + q] = o[q] + T.roff[3 * c] * o[3 + q] + T.roff[3 * c + 1] * o[6 + q] + T.roff[3 * c + 2] * o[9 + q];
        }
        for (let i = 0; i < T.n; i++) {
            if (!(i & 255) && due()) yield;
            footFrame(P, N, pa.foot_v, pa.foot_b, i, o);
            const f = 9 * i, c = 3 * pa.card[i];
            for (let q = 0; q < 3; q++) {
                const x = o[q] + T.off[f] * o[3 + q] + T.off[f + 1] * o[6 + q] + T.off[f + 2] * o[9 + q];
                pos[3 * i + q] = root[c + q] + (x - root[c + q]) * k;
                nor[3 * i + q] = T.off[f + 3] * o[3 + q] + T.off[f + 4] * o[6 + q] + T.off[f + 5] * o[9 + q];
                tan[4 * i + q] = T.off[f + 6] * o[3 + q] + T.off[f + 7] * o[6 + q] + T.off[f + 8] * o[9 + q];
            }
        }
        for (let i = 0; i < T.fo.first; i += 2) {
            const m = [0, 1, 2].map((q) => 0.5 * (pos[3 * i + q] + pos[3 * i + 3 + q]));
            ctr.setXYZ(i, ...m); ctr.setXYZ(i + 1, ...m);
        }
        for (let i = T.fo.first; i < T.n; i++) ctr.setXYZ(i, pos[3 * i], pos[3 * i + 1], pos[3 * i + 2]);
        for (const a of ['position', 'normal', 'tangent']) T.g.attributes[a].needsUpdate = true;
        ctr.needsUpdate = true;
        if (T.k !== k) { yield* writeWeights(k); T.k = k; }
        }

        const d = head.morphTargetDictionary || {}, mp = hg.morphAttributes?.position || [], have = SMILE.filter((nm) => mp[d[nm]]);
        const s = clamp(k), out = [];
        for (const nm of have) {
            if (due(1)) yield;
            const src = mp[d[nm]].array, a = new Float32Array(3 * T.n);
            for (let i = 0; i < T.n; i++) {
                const c = pa.card[i];
                for (let v = 0; v < 3; v++) {
                    const x = 3 * pa.foot_v[3 * i + v], w = s * pa.foot_b[3 * i + v], y = 3 * pa.root_v[3 * c + v], z = (1 - s) * pa.root_b[3 * c + v];
                    a[3 * i] += w * src[x] + z * src[y]; a[3 * i + 1] += w * src[x + 1] + z * src[y + 1]; a[3 * i + 2] += w * src[x + 2] + z * src[y + 2];
                }
            }
            const at = new THREE.BufferAttribute(a, 3);
            at.name = nm;
            out.push(at);
        }
        if (out.length) {
            const was = T.g.morphAttributes.position;
            if (was?.length === out.length) {
                was.forEach((w, i) => { w.array.set(out[i].array); w.needsUpdate = true; });

                for (const tex of targetTextures(T, T.g)) {
                    const im = tex.image, per = im.width * im.height * 4, D = im.data;
                    out.forEach((w, i) => { for (let v = 0; v < T.n; v++) for (let q = 0; q < 3; q++) D[i * per + 4 * v + q] = w.array[3 * v + q]; });
                    tex.needsUpdate = true;
                }
            } else {
                T.g.morphAttributes.position = out; T.g.morphTargetsRelative = true;
                T.mesh.updateMorphTargets();

                const twin = T.mesh.userData.coatPrepass;
                if (twin?.isMesh) { twin.morphTargetDictionary = T.mesh.morphTargetDictionary; twin.morphTargetInfluences = T.mesh.morphTargetInfluences; }
                ctx.rescan?.();
            }
        }
        T.g.boundingSphere = null; T.g.boundingBox = null;
        T.g.computeBoundingSphere();
        return (st.seated = { ms: +(performance.now() - t0).toFixed(1), targets: have.length });
    }

    function writeIndex() {
        const T = st.T, S = st.opt, cd = T.cd, fo = T.fo, out = T.g.index.array, prim = T.man.primitives[0], pre = new Array(T.man.ranks || 4).fill(0);
        const worn = T.g.attributes.beardWorn, share = new Float32Array(fo.vertices);
        const at_ = (c) => [1e3 * T.root0[3 * c] - HEAD_MM[0], 1e3 * T.root0[3 * c + 1] - HEAD_MM[1], 1e3 * T.root0[3 * c + 2] - HEAD_MM[2]];
        const part_ = (q, c) => (S.cards === 'all' ? 1 : sm(0.35, 0.65, S.cards === 'mou' ? q.mou[c] : q.goat[c]));
        const long = S.mm < T.mm0 ? S.mm / T.man.beard.along_mm : 2;
        for (let c = 0; c < fo.vertices; c++) {
            share[c] = part_(fo, c) * wanted(S, R, ...at_(T.nc + c), fo.dc[c], fo.inside[0], fo.inside[1], [fo.strip[c], fo.tuft[c], fo.chin[c], fo.mou[c]]);
            worn.setXY(fo.first + c, share[c], long);
        }
        worn.needsUpdate = true;
        let o = 0, at = 0, n = 0, hairs = 0;
        for (; at < 3 * fo.triangles; at += 3) {
            const t = T.index0.subarray(at, at + 3);
            if (Math.max(share[t[0] - fo.first], share[t[1] - fo.first], share[t[2] - fo.first]) > 0.03) { out.set(t, o); o += 3; }
        }
        const form = o / 3;
        pre.fill(o);
        for (let c = 0; c < T.nc; c++) {
            const ni = 6 * (cd.rows[c] - 1), part = part_(cd, c);
            if (cd.key[c] < part * wanted(S, R, ...at_(c), cd.dc[c], cd.inside[c][0], cd.inside[c][1], [cd.strip[c], cd.tuft[c], cd.chin[c], cd.mou[c]])) {
                out.set(T.index0.subarray(at, at + ni), o);
                o += ni; n++; hairs += cd.hairs[c];
                for (let r = cd.rank[c]; r < pre.length; r++) pre[r] = o;
            }
            at += ni;
        }
        T.g.index.needsUpdate = true;
        for (let r = 0; r < pre.length; r++) prim.rank_index_end[r] = pre[r];
        prim.cards = n;
        st.drawn = o / 3;
        return { form, cards: n, triangles: o / 3, hairs };
    }

    function tintNow() {
        const S = st.opt, byName = S && S.colour !== 'natural' ? hairColourLook(S.colour) : null;
        let L = byName || ctx.natural();

        if (!L?.tint || Number(L.eumelanin) > 0 || Number(L.pheomelanin) > 0) L = hairColourLook(ctx.naturalName?.()) || hairColourLook('darkbrown');
        const t = L.tint.isColor ? L.tint.toArray() : Array.from(L.tint);
        return byName ? (hairColourIsNatural(S.colour) ? beardTint(t) : t) : beardOnSkin(beardTint(t), ctx.skinL?.());
    }
    const greyNow = () => (st.opt?.grey != null ? st.opt.grey : clamp(ctx.greyAtAge(ctx.age()) * 1.1));
    function cardLook() {
        const t = tintNow(), name = st.opt && st.opt.colour !== 'natural' ? st.opt.colour : ctx.naturalName?.();
        const C = hairColourLook(name) || hairColourLook('darkbrown');

        const lum = 0.3 * t[0] + 0.5 * t[1] + 0.2 * t[2], shine = 0.36 + 0.64 * sm(0.006, 0.042, lum);
        const own = { ...hairTypeLook('straight_fine'), ...C, tint: t, specular: 0.26 * (C.specular ?? 0.7) * shine, roughness: 0.60, roughJitter: 0.5, specVar: 0.6, tilt: 0.24,

            tiltNoise: 0.26, depthTilt: 0.0, strandRamp: 1.0, rootDark: 0.60, rootDarkEnd: 0.45, tipLift: 0.08, outerLift: 0.0, strandJitter: 0.9, selfShadow: 0.8, layerOcc: 0.3, layerRef: 1.5,
            depthShadow: 0.85, depthScatter: 0.8, aoDepth: 0.9, lockBend: 0.0, pdo: 0, pdoTip: 0, pdoRoot: -1, pdoPrepass: 0,

            edgeLo: 0.03, edgeHi: 0.13, edgeFade: 0.35,

            msFill: 0.25 * (C.msFill ?? 0.7), scatter: Math.min(0.35, C.scatter ?? 0.45),
            backlit: 0.22, rTint: 0.92, covGain: 1.12, covPow: 0.9, ditherGain: 1.0, shadowNear: 0.004, shadowWide: 0.004 };

        const { backlit, rTint, scatter, msFill } = own, W = { ...own, ...hairColourLook('white'), backlit, rTint, scatter, msFill, specular: 0.40 };

        const g = greyNow(), k = 1 - 0.52 * g * g;
        return { ...hairGreyLook(own, W, g, { zones: st.zones, lock: 0.069 }), cardTone: [k, k, k] };
    }
    function colour() {
        const t = tintNow(), g = greyNow(), lum = 0.3 * t[0] + 0.5 * t[1] + 0.2 * t[2];
        B.tint.value.setRGB(...t);
        B.grey.value = g;
        B.dull.value = 0.85 - 0.45 * sm(0.006, 0.10, lum * (1 - g) + 0.4 * g);

        B.dark.value = clamp((0.62 - Math.sqrt(Math.max(lum, 0))) / 0.45) * (1 - Math.pow(g, 1.6)) * (1 - 0.62 * sm(0.16, 0.55, U.melanin?.value ?? 0.1));
        st.coat?.look(cardLook());
    }
    let on = null, turn = 0;
    const api = {
        state: st,

        set: (o) => whole(api.setSteps(o)),

        * setSteps(o) {
            const mine = ++turn; let done = false;
            try { const r = yield* api.changeSteps(o); done = true; return r; } finally {
                if (!done && mine === turn) { const was = on; st.said.opt = null; through(api.changeSteps(was ? { ...was } : { style: 'none' })); st.said.opt = on = was; }
            }
        },
        * changeSteps(o) {
            const was = st.said.opt || {};
            const w = o == null ? {} : { ...was, ...(typeof o === 'string' ? { style: o } : o) };
            if (w.style !== was.style && !(typeof o === 'object' && o?.length_mm != null)) delete w.length_mm;
            st.said.opt = w;
            const S = st.opt = beardOptions(w, sex, ctx.seed);
            B.shave.value = S.shave; B.on.value = S.paint ? 1 : 0; B.cards.value = S.cards ? 1 : 0;
            B.len.value = Math.min(1, S.mm / pack.meta.stroke_mm);
            B.part.value.set(S.paint === 'all' ? 1 : 0, S.paint === 'mou' ? 1 : 0, S.paint === 'goat' ? 1 : 0);
            B.full.value = S.full; B.patch.value = S.patch; B.ph.value = S.ph; B.cheek.value.set(...S.cheek); B.own.value.set(...S.own);
            if (S.cards) {
                yield* needCards();
                if (st.opt !== S) return api.worn;
                if (due(1)) yield;
                const d = writeIndex();
                yield* reseatSteps();
                report.push(`beard '${S.style}': ${S.mm} mm, ${d.triangles} triangles (the form ${d.form}, ${d.cards} cards), one draw; ${st.seated?.targets ?? 0} smile targets`);
            }
            if (st.coat) for (const m of st.coat.meshes) m.visible = !!S.cards;
            colour(); on = w;
            return api.worn;
        },
        colour, reseat, reseatSteps,

        update() {
            if (!st.coat || !st.opt?.cards) { B.far.value = 0; return; }
            st.coat.update();

            B.far.value = 1 - sm(0.1, 0.9, Math.min(1, st.coat.lod.cut));
        },
        get worn() { const S = st.opt; return S && { style: S.style, length_mm: S.mm, density: S.full, colour: S.colour, tint: tintNow(), grey: greyNow(), line_mm: S.cheek, patches: S.patch, own: S.own, triangles: S.cards ? st.drawn : 0 }; },
    };
    born?.(api);
    yield* api.setSteps(first);
    return api;
}
