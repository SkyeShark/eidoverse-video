import { adultsOnly, agesIn } from './human_identity.js';
import { mouthOf, SOUNDS, GOALS } from './human_speech.js';
import { setAperture, apertureCalibration } from './human_skin.js';
import { due, through, whole, sliced, Pace } from './human_slices.js';

export const ATTRIBUTION = "GNM Head v3 (c) Google LLC, Apache License 2.0 (https://www.apache.org/licenses/LICENSE-2.0): this head derives from GNM's identity basis and joints, re-expressed on the Bestiary cage (the topology, rings, rig, materials and measured conditioning are the Bestiary's). The body's reference and joint placement use MakeHuman / MPFB2 core assets (CC0 1.0).";
const OPEN = { avatarPermission: 'everyone', commercialUsage: 'corporation', creditNotation: 'unnecessary', allowRedistribution: true, modification: 'allowModificationRedistribution', allowExcessivelyViolentUsage: true, allowExcessivelySexualUsage: true, allowPoliticalOrReligiousUsage: true, allowAntisocialOrHateUsage: true };
export const metaOf = (name) => ({ name, version: '1', authors: ['the Bestiary forge'], copyrightInformation: 'the Bestiary', references: [], thirdPartyLicenses: ATTRIBUTION, licenseUrl: 'https://vrm.dev/licenses/1.0/', otherLicenseUrl: '', ...OPEN });
const PRESETS = ['happy', 'angry', 'sad', 'relaxed', 'surprised', 'aa', 'ih', 'ou', 'ee', 'oh', 'blink', 'blinkLeft', 'blinkRight', 'lookUp', 'lookDown', 'lookLeft', 'lookRight', 'neutral'];

const WIDTH = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 }, KIND = new Map([[Float32Array, 5126], [Uint32Array, 5125], [Uint16Array, 5123], [Uint8Array, 5121]]), POINTS = 34962, CORNERS = 34963;
class Book {
    constructor(asset) { this.j = { asset, scene: 0, scenes: [{ nodes: [] }], nodes: [], meshes: [], skins: [], materials: [], textures: [], samplers: [], images: [], accessors: [], bufferViews: [], buffers: [{ byteLength: 0 }] }; this.parts = []; this.size = 0; }

    view(a, target) { const u = new Uint8Array(a.buffer, a.byteOffset, a.byteLength), at = this.size, pad = -u.length & 3; this.parts.push(u); if (pad) this.parts.push(new Uint8Array(pad)); this.size += u.length + pad; return this.j.bufferViews.push({ buffer: 0, byteOffset: at, byteLength: u.length, ...(target ? { target } : {}) }) - 1; }

    rows(a, type, { target, normalized = false, bounds = false } = {}) { return this.j.accessors.push({ bufferView: this.view(a, target), componentType: KIND.get(a.constructor), ...(normalized ? { normalized } : {}), count: a.length / WIDTH[type], type, ...(bounds ? boundsOf(a, WIDTH[type]) : {}) }) - 1; }

    few(n, ids, v, bounds) {
        if (ids.length * 14 > n * 12) { const a = new Float32Array(3 * n); ids.forEach((i, k) => a.set(v.subarray(3 * k, 3 * k + 3), 3 * i)); return this.rows(a, 'VEC3', { bounds }); }
        const I = n > 65535 ? Uint32Array : Uint16Array, def = { componentType: 5126, count: n, type: 'VEC3' }; if (bounds) Object.assign(def, boundsOf(v, 3, ids.length < n));
        if (ids.length) def.sparse = { count: ids.length, indices: { bufferView: this.view(I.from(ids)), componentType: KIND.get(I) }, values: { bufferView: this.view(v) } }; return this.j.accessors.push(def) - 1;
    }

    picture(bytes, name, { mime = 'image/png', round = false } = {}) {
        const j = this.j, w = round ? 10497 : 33071; let s = j.samplers.findIndex((x) => x.wrapS === w); if (s < 0) s = j.samplers.push({ magFilter: 9729, minFilter: 9987, wrapS: w, wrapT: w }) - 1;
        return j.textures.push({ sampler: s, source: j.images.push({ name, mimeType: mime, bufferView: this.view(bytes) }) - 1, name }) - 1;
    }
    node(o) { return this.j.nodes.push(o) - 1; }
    material(o) { return this.j.materials.push(o) - 1; }
    finish() {
        const { j } = this; j.buffers[0].byteLength = this.size; for (const [k, v] of Object.entries(j)) if (Array.isArray(v) && !v.length) delete j[k];
        const raw = new TextEncoder().encode(JSON.stringify(j)), n = raw.length + (-raw.length & 3), out = new Uint8Array(12 + 8 + n + 8 + this.size), d = new DataView(out.buffer);
        [0x46546C67, 2, out.length, n, 0x4E4F534A].forEach((x, i) => d.setUint32(4 * i, x, true)); out.fill(32, 20, 20 + n); out.set(raw, 20); d.setUint32(20 + n, this.size, true); d.setUint32(24 + n, 0x004E4942, true); let at = 28 + n; for (const p of this.parts) { out.set(p, at); at += p.length; } return out;
    }
}
function boundsOf(a, n, nought = false) { const min = new Array(n).fill(nought ? 0 : Infinity), max = new Array(n).fill(nought ? 0 : -Infinity); for (let i = 0; i < a.length; i++) { const c = i % n; if (a[i] < min[c]) min[c] = a[i]; if (a[i] > max[c]) max[c] = a[i]; } return a.length ? { min, max } : { min: min.fill(0), max: max.fill(0) }; }

let CRC = null;
const crc = (parts) => { CRC ??= Uint32Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xEDB88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; }); let c = 0xFFFFFFFF; for (const p of parts) for (let i = 0; i < p.length; i++) c = CRC[(c ^ p[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
const joined = async (stream) => new Uint8Array(await new Response(stream).arrayBuffer());

export const png = (...a) => whole(pngSteps(...a));
function* pngSteps(a, w, h, n) {
    const row = w * n, raw = new Uint8Array(h * (row + 1)), was = new Uint8Array(row), tries = Array.from({ length: 5 }, () => new Uint8Array(row));
    for (let y = 0; y < h; y++) {
        if (!(y & 7) && due()) yield;
        const at = y * row, up = y ? a.subarray(at - row, at) : was; let best = 0, least = Infinity;
        for (let f = 0; f < 5; f++) {
            const t = tries[f]; let s = 0;
            for (let x = 0; x < row; x++) {
                const v = a[at + x], l = x >= n ? a[at + x - n] : 0, u = up[x]; let q = v;
                if (f === 1) q = v - l; else if (f === 2) q = v - u; else if (f === 3) q = v - ((l + u) >> 1); else if (f === 4) { const c = x >= n ? up[x - n] : 0, p = l + u - c, pa = Math.abs(p - l), pb = Math.abs(p - u), pc = Math.abs(p - c); q = v - (pa <= pb && pa <= pc ? l : pb <= pc ? u : c); }
                q &= 255; t[x] = q; s += q < 128 ? q : 256 - q;
            }
            if (s < least) { least = s; best = f; }
        }
        raw[y * (row + 1)] = best; raw.set(tries[best], y * (row + 1) + 1);
    }
    const body = yield joined(new Blob([raw]).stream().pipeThrough(new CompressionStream('deflate'))), chunk = (name, d) => { const b = new Uint8Array(12 + d.length), v = new DataView(b.buffer), id = new TextEncoder().encode(name); v.setUint32(0, d.length); b.set(id, 4); b.set(d, 8); v.setUint32(8 + d.length, crc([id, d])); return b; };
    const head = new Uint8Array(13), v = new DataView(head.buffer); v.setUint32(0, w); v.setUint32(4, h); head[8] = 8; head[9] = n === 4 ? 6 : 2; return yield joined(new Blob([Uint8Array.of(137, 80, 78, 71, 13, 10, 26, 10), chunk('IHDR', head), chunk('IDAT', body), chunk('IEND', new Uint8Array(0))]).stream());
}

const COARSE = [[16, 11, 10, 16, 24, 40, 51, 61, 12, 12, 14, 19, 26, 58, 60, 55, 14, 13, 16, 24, 40, 57, 69, 56, 14, 17, 22, 29, 51, 87, 80, 62, 18, 22, 37, 56, 68, 109, 103, 77, 24, 35, 55, 64, 81, 104, 113, 92, 49, 64, 78, 87, 103, 121, 120, 101, 72, 92, 95, 98, 112, 100, 103, 99], Array.from({ length: 64 }, (_, i) => ({ 0: 17, 1: 18, 2: 24, 3: 47, 8: 18, 9: 21, 10: 26, 11: 66, 16: 24, 17: 26, 18: 56, 24: 47, 25: 66 })[i] ?? 99)];
const ZIGZAG = Array.from({ length: 15 }, (_, s) => Array.from({ length: 8 }, (_, r) => (s % 2 ? r : 7 - r)).filter((r) => s - r >= 0 && s - r < 8).map((r) => 8 * r + s - r)).flat();

function shortest(many) {
    const f = [...many, 1], size = new Array(257).fill(0), next = new Array(257).fill(-1); for (;;) { let a = -1, b = -1; for (let i = 0; i < 257; i++) if (f[i]) { if (a < 0 || f[i] <= f[a]) { b = a; a = i; } else if (b < 0 || f[i] <= f[b]) b = i; } if (b < 0) break; f[a] += f[b]; f[b] = 0; size[a]++; while (next[a] >= 0) size[a = next[a]]++; next[a] = b; size[b]++; while (next[b] >= 0) size[b = next[b]]++; }
    const of = new Array(260).fill(0); for (const s of size) if (s) of[s]++; for (let i = 259; i > 16; i--) while (of[i] > 0) { let j = i - 2; while (!of[j]) j--; of[i] -= 2; of[i - 1]++; of[j + 1] += 2; of[j]--; } let last = 16; while (!of[last]) last--; of[last]--;
    const signs = []; for (let s = 1; s < 260; s++) for (let v = 0; v < 256; v++) if (size[v] === s) signs.push(v); const code = new Uint32Array(256), bits = new Uint8Array(256); let c = 0, k = 0; for (let l = 1; l <= 16; l++) { for (let i = 0; i < of[l]; i++) { code[signs[k]] = c++; bits[signs[k++]] = l; } c <<= 1; } return { lengths: of.slice(1, 17), signs, code, bits };
}

export const jpeg = (...a) => through(jpegSteps(...a));
function* jpegSteps(a, w, h, quality = 92) {
    const k = quality < 50 ? 5000 / quality : 200 - 2 * quality, Q = quality.even ? [0, 1].map(() => new Array(64).fill(quality.even)) : COARSE.map((t) => t.map((x) => Math.max(1, Math.min(255, Math.floor((x * k + 50) / 100))))), M = Array.from({ length: 64 }, (_, i) => { const u = i >> 3, x = i & 7; return (u ? 0.5 : Math.SQRT1_2 / 2) * Math.cos((2 * x + 1) * u * Math.PI / 16); }), many = [0, 1, 2, 3].map(() => new Uint32Array(256)), signs = [], more = [], was = [0, 0, 0], b = new Float64Array(64), t = new Float64Array(64), z = new Int32Array(64), long = (v) => 32 - Math.clz32(Math.abs(v)), put = (table, sign, v, n) => { many[table][sign]++; signs.push(table << 8 | sign); more.push(v < 0 ? v + (1 << n) - 1 : v); };
    for (let y0 = 0; y0 < h; y0 += 8) for (let x0 = 0; x0 < w; x0 += 8) for (let c = 0; c < 3; c++) {
        if (!c && !(x0 & 127) && due()) yield;
        for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const o = 3 * (Math.min(h - 1, y0 + y) * w + Math.min(w - 1, x0 + x)), r = a[o], g = a[o + 1], l = a[o + 2]; b[8 * y + x] = c === 0 ? 0.299 * r + 0.587 * g + 0.114 * l - 128 : c === 1 ? -0.168736 * r - 0.331264 * g + 0.5 * l : 0.5 * r - 0.418688 * g - 0.081312 * l; }
        for (let y = 0; y < 8; y++) for (let u = 0; u < 8; u++) { let s = 0; for (let x = 0; x < 8; x++) s += M[8 * u + x] * b[8 * y + x]; t[8 * y + u] = s; } const q = Q[c ? 1 : 0]; for (let i = 0; i < 64; i++) { const v = ZIGZAG[i] >> 3, u = ZIGZAG[i] & 7; let s = 0; for (let y = 0; y < 8; y++) s += M[8 * v + y] * t[8 * y + u]; z[i] = Math.round(s / q[ZIGZAG[i]]); }
        const T_ = c ? 2 : 0, d = z[0] - was[c]; was[c] = z[0]; put(T_, long(d), d, long(d)); let run = 0, end = 63; while (end && !z[end]) end--; for (let i = 1; i <= end; i++) { if (!z[i]) { run++; continue; } for (; run > 15; run -= 16) put(T_ + 1, 0xF0, 0, 0); put(T_ + 1, run << 4 | long(z[i]), z[i], long(z[i])); run = 0; } if (end < 63) put(T_ + 1, 0, 0, 0);
    }
    const H = many.map(shortest), out = [0xFF, 0xD8, 0xFF, 0xE0, 0, 16, 74, 70, 73, 70, 0, 1, 1, 0, 0, 1, 0, 1, 0, 0], two = (v) => [v >> 8, v & 255]; Q.forEach((q, i) => out.push(0xFF, 0xDB, 0, 67, i, ...ZIGZAG.map((j) => q[j]))); out.push(0xFF, 0xC0, 0, 17, 8, ...two(h), ...two(w), 3, 1, 0x11, 0, 2, 0x11, 1, 3, 0x11, 1); H.forEach((x, i) => out.push(0xFF, 0xC4, ...two(19 + x.signs.length), (i & 1) << 4 | i >> 1, ...x.lengths, ...x.signs)); out.push(0xFF, 0xDA, 0, 12, 3, 1, 0, 2, 0x11, 3, 0x11, 0, 63, 0);
    const body = new Uint8Array(signs.length * 5 + 16); let at = 0, hold = 0, have = 0; const write = (v, n) => { for (; n > 0;) { const m = Math.min(n, 8 - have); hold = hold << m | (v >>> (n - m)) & ((1 << m) - 1); have += m; n -= m; if (have === 8) { body[at++] = hold; if (hold === 0xFF) body[at++] = 0; hold = have = 0; } } }; for (let i = 0; i < signs.length; i++) { const x = H[signs[i] >> 8], s = signs[i] & 255; write(x.code[s], x.bits[s]); const n = (signs[i] >> 8) & 1 ? s & 15 : s; if (n) write(more[i], n); } if (have) write(0xFF, 8 - have);
    const all = new Uint8Array(out.length + at + 2); all.set(out); all.set(body.subarray(0, at), out.length); all.set([0xFF, 0xD9], out.length + at); return all;
}
const shown = (x) => (x <= 0.0031308 ? 12.92 * x : 1.055 * x ** (1 / 2.4) - 0.055), byte = (x) => Math.max(0, Math.min(255, Math.round(255 * x)));

function* filled(a, w, h) {
    const L = [{ a, w, h }]; while (L.at(-1).w > 1 || L.at(-1).h > 1) { const p = L.at(-1), W = Math.max(1, p.w >> 1), H = Math.max(1, p.h >> 1), b = new Float32Array(4 * W * H); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        if (!x && !(y & 31) && due()) yield; const o = 4 * (y * W + x); for (const dy of p.h > 1 ? [0, 1] : [0]) for (const dx of p.w > 1 ? [0, 1] : [0]) { const q = 4 * ((2 * y + dy) * p.w + 2 * x + dx); for (let c = 0; c < 4; c++) b[o + c] += p.a[q + c]; } const s = b[o + 3]; if (s > 1) for (let c = 0; c < 4; c++) b[o + c] /= s; } L.push({ a: b, w: W, h: H }); }
    for (let k = L.length - 2; k >= 0; k--) { const p = L[k], q = L[k + 1]; for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) { if (!x && !(y & 31) && due()) yield; const o = 4 * (y * p.w + x), s = p.a[o + 3]; if (s >= 1) continue; const u = 4 * (Math.min(q.h - 1, y >> 1) * q.w + Math.min(q.w - 1, x >> 1)), m = q.a[u + 3] || 1; for (let c = 0; c < 3; c++) p.a[o + c] += (1 - s) * q.a[u + c] / m; p.a[o + 3] = 1; } }
    return a;
}

function* bits(a, w, h, { cover = null, as = shown, relief = false, steps = 1 } = {}) {
    const n = cover ? 4 : 3, out = new Uint8Array(n * w * h), had = cover ? Float32Array.from({ length: w * h }, (_, i) => a[4 * i + 3]) : null; yield* filled(a, w, h);
    for (let i = 0; i < w * h; i++) { if (!(i & 32767) && due()) yield; if (relief) { const l = 0.5 / (Math.hypot(a[4 * i], a[4 * i + 1], a[4 * i + 2]) || 1); for (let c = 0; c < 3; c++) out[3 * i + c] = byte(0.5 + l * a[4 * i + c]); } else for (let c = 0; c < 3; c++) out[n * i + c] = byte(as(a[4 * i + c])); if (cover) out[n * i + 3] = byte(cover(had[i])); } if (steps > 1) for (let i = 0; i < out.length; i++) out[i] = Math.min(255, Math.round(out[i] / steps) * steps); return out;
}

let Flat = null;

function flat(src, at, shows, { plain = false } = {}) {
    const T = globalThis.THREE;
    Flat ??= class extends T.NodeMaterial {
        static get type() { return 'HumanFileNodeMaterial'; }

        setup(builder) { builder.context.uniformFlow = true; return super.setup(builder); }
        setupPosition(builder) { return this.src?.isNodeMaterial ? this.src.setupPosition(builder) : super.setupPosition(builder); }

        setupModelViewProjection() { return this.at; }
        setupNormal(builder) { return this.plain || !this.src?.isNodeMaterial ? T.vec3(0, 0, 1) : this.src.setupNormal(builder); }

        customProgramCacheKey() { return `${super.customProgramCacheKey()}:${this.src?.uuid}:${this.plain}`; }
    };
    const m = new Flat(); Object.assign(m, { src, at, fragmentNode: shows, plain, ior: src?.ior ?? 1.5, specularIntensity: src?.specularIntensity ?? 1, specularColor: src?.specularColor ?? new T.Color(1, 1, 1), lights: false, fog: false, toneMapped: false, depthTest: false, depthWrite: false, side: T.DoubleSide, transparent: false, blending: T.NoBlending }); return m;
}

function standIn(mesh, material, how, { joints = null, shapes = mesh.morphTargetInfluences, attributes = null } = {}) {

    const T = globalThis.THREE, g = new T.BufferGeometry(), from = mesh.geometry, seen = new Map();
    for (const [k, a] of Object.entries(attributes ?? from.attributes)) {
        if (a.isInterleavedBufferAttribute) { if (!seen.has(a.data)) { const d = new T.InterleavedBuffer(a.data.array, a.data.stride); d.count = a.data.count; seen.set(a.data, d); } g.setAttribute(k, new T.InterleavedBufferAttribute(seen.get(a.data), a.itemSize, a.offset, a.normalized)); }
        else { const b = new T.BufferAttribute(a.array, a.itemSize, a.normalized); b.gpuType = a.gpuType; b.count = a.count; g.setAttribute(k, b); }
    }
    if (from.morphAttributes.position && shapes) { g.morphAttributes = { ...from.morphAttributes }; g.morphTargetsRelative = from.morphTargetsRelative; } if (how !== 'points') g.setIndex(new T.BufferAttribute(how, 1)); g.userData = from.userData;
    const o = joints ? new T.SkinnedMesh(g, material) : new T.Mesh(g, material); if (joints) o.bind(joints, mesh.bindMatrix.clone()); if (g.morphAttributes.position) { o.morphTargetDictionary = mesh.morphTargetDictionary; o.morphTargetInfluences = shapes; }
    o.frustumCulled = false; o.matrixAutoUpdate = false; if (how === 'points') o.isPoints = true; return o;
}
export class Bench {
    constructor(r, gently = false) { const T = globalThis.THREE; this.r = r; this.gently = gently; this.texts = new Map(); this.scene = new T.Scene(); this.scene.matrixWorldAutoUpdate = true; this.far = new T.PerspectiveCamera(0.01, 1, 0.01, 100); this.still = new T.OrthographicCamera(-1, 1, 1, -1, 0, 10); this.mine = []; }
    target(w, h, { count = 1, type } = {}) { const T = globalThis.THREE, t = new T.RenderTarget(w, h, { count, type: type ?? T.HalfFloatType, format: T.RGBAFormat, minFilter: T.NearestFilter, magFilter: T.NearestFilter, depthBuffer: false, generateMipmaps: false }); this.mine.push(t); return t; }

    draw(target, camera, things, clear = true) { this.lay(target, camera, things, clear, () => this.r.render(this.scene, camera)); }

    *ready(target, camera, things) { if (!this.gently) return; let p; this.lay(target, camera, things, true, () => { p = this.r.compileAsync(this.scene, camera); }); yield p; }

    text(key, make) { if (!this.texts.has(key)) this.texts.set(key, make()); return this.texts.get(key); }
    lay(target, camera, things, clear, f) {
        const { r, scene } = this, T = globalThis.THREE, was = [r.getRenderTarget(), r.getActiveCubeFace(), r.getActiveMipmapLevel(), r.getMRT(), r.getRenderObjectFunction(), r.autoClear, r.getClearColor(new T.Color()), r.getClearAlpha()];
        for (const o of things) { scene.add(o); if (o.isSkinnedMesh) o.skeleton.update(); } camera.updateMatrixWorld();
        try { r.setMRT(null); r.setRenderObjectFunction(null); r.setClearColor(0x000000, 0); r.autoClear = clear; r.setRenderTarget(target); f(); } finally { r.setRenderTarget(was[0], was[1], was[2]); r.setMRT(was[3]); r.setRenderObjectFunction(was[4]); r.autoClear = was[5]; r.setClearColor(was[6], was[7]); scene.clear(); }
    }

    async raw(target, k = 0) { const { DataUtils } = globalThis.THREE, { width: w, height: h } = target, a = await this.r.readRenderTargetPixelsAsync(target, 0, 0, w, h, k), half = a instanceof Uint16Array; return { step: Math.ceil(w * (half ? 8 : 16) / 256) * (half ? 128 : 64), get: half ? (i) => DataUtils.fromHalfFloat(a[i]) : (i) => a[i] }; }

    *read(target, k = 0) {
        const { width: w, height: h } = target, { step, get } = yield this.raw(target, k), out = new Float32Array(4 * w * h);
        for (let y = 0; y < h; y++) { if (!(y & 15) && due()) yield; for (let x = 0; x < 4 * w; x++) out[4 * w * y + x] = get(step * y + x); } return out;
    }

    spot(first, w, h) { const T = globalThis.THREE, i = T.vertexIndex.add(T.uint(first)), x = i.mod(T.uint(w)), y = i.div(T.uint(w)); return T.vec4(T.float(x).add(0.5).div(w).mul(2).sub(1), T.float(1).sub(T.float(y).add(0.5).div(h).mul(2)), 0.5, 1); }

    places(list) {
        const this_ = this, T = globalThis.THREE, W = 256, many = ({ mesh, attributes }) => (attributes ?? mesh.geometry.attributes).position.count; let n = 0; const from = list.map((q) => { const f = n; n += many(q); return f; }), H = Math.max(1, Math.ceil(n / W)), target = this.target(W, H, { count: 2, type: T.FloatType });
        const shows = () => T.outputStruct(T.vec4(T.positionLocal, 1), T.vec4(T.normalViewGeometry, 1)), things = list.map(({ mesh, joints, shapes, attributes }, i) => { const o = standIn(mesh, this.text(`places ${mesh.uuid} ${from[i]} ${W} ${H}`, () => flat(mesh.material, this.spot(from[i], W, H), shows())), 'points', { joints, shapes, attributes }); this.mine.push(o); return o; });
        return { things, ready: (camera = this.far) => this.ready(target, camera, things), draw: (camera = this.far) => this.draw(target, camera, things), read: function* () { const P = yield* this_.read(target, 0), N = yield* this_.read(target, 1); return list.map((l, i) => { const m = many(l), p = new Float32Array(3 * m), q = new Float32Array(3 * m); for (let v = 0; v < m; v++) for (let c = 0; c < 3; c++) { p[3 * v + c] = P[4 * (from[i] + v) + c]; q[3 * v + c] = N[4 * (from[i] + v) + c]; } return { P: p, N: q }; }); } };
    }

    *whole(node, w, h) {
        const T = globalThis.THREE, g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(12), 3)); g.setAttribute('uv', new T.BufferAttribute(Float32Array.of(0, 0, 0, 1, 1, 0, 1, 1), 2)); g.setIndex(new T.BufferAttribute(Uint16Array.of(0, 1, 2, 2, 1, 3), 1)); const o = new T.Mesh(g, flat(null, onChart(T.uv()), node)), t = this.target(w, h); o.frustumCulled = false; this.mine.push(o); this.draw(t, this.still, [o]); return yield* this.read(t);
    }

    tints(mesh, joints, colour, plain = false) {
        const this_ = this, n = mesh.geometry.attributes.position.count, W = 256, H = Math.ceil(n / W), target = this.target(W, H, { type: globalThis.THREE.FloatType }), o = standIn(mesh, flat(mesh.material, this.spot(0, W, H), colour, { plain }), 'points', { joints }); this.mine.push(o);
        return { high: H, ready: (camera = this.far) => this.ready(target, camera, [o]), draw: (camera = this.far) => this.draw(target, camera, [o]), read: function* () { return (yield* this_.read(target)).subarray(0, 4 * n); } };
    }

    chart(list, w, h, count) {
        const T = globalThis.THREE, halves = list.some((q) => q.split < q.order.length) ? 2 : 1, target = this.target(w * halves, h, { count }), side = T.uniform(1), st = T.uv(), at = onChart(T.vec2(st.x.mul(side).add(T.float(1).sub(side).mul(0.5 * halves)).div(halves), st.y));
        const things = list.map((q) => { const s = standIn(q.mesh, flat(q.mesh.material, at, q.shows, { plain: q.plain }), q.order, { joints: q.joints, shapes: q.mesh.morphTargetInfluences?.map(() => 0) }); if (!q.joints && q.W) { s.matrix.copy(q.W); s.matrixWorldNeedsUpdate = true; } this.mine.push(s); return s; });
        return { target, halves, ready: (camera) => this.ready(target, camera, things), draw: (camera) => { for (let k = 0; k < halves; k++) { side.value = k ? -1 : 1; this.draw(target, camera, things.filter((o, i) => { const { order, split } = list[i], many = k ? order.length - split : split; o.geometry.setDrawRange(k ? split : 0, many); return many > 0; }), !k); } } };
    }

    lens(h, mm = 0.4) { const c = this.far.clone(); c.fov = 2 * Math.atan(h * mm / 2400) * 57.29578; c.updateProjectionMatrix(); return c; }

    free(from = 0) { for (const o of this.mine.splice(from)) { if (o.isRenderTarget) o.dispose(); else { o.geometry.dispose(); o.material.dispose(); } } }
}

const onChart = (st) => { const T = globalThis.THREE; return T.vec4(st.x.mul(2).sub(1), T.float(1).sub(st.y.mul(2)), 0.5, 1); };

function faceUp(index, U) { const I = Uint32Array.from(index); for (let t = 0; t < I.length; t += 3) { const a = 2 * I[t], b = 2 * I[t + 1], c = 2 * I[t + 2]; if ((U[b] - U[a]) * (U[c + 1] - U[a + 1]) - (U[c] - U[a]) * (U[b + 1] - U[a + 1]) > 0) { const q = I[t + 1]; I[t + 1] = I[t + 2]; I[t + 2] = q; } } return I; }

function straight(N) { const M = Float32Array.from(N); for (let i = 0; i < M.length; i += 3) { const l = Math.hypot(M[i], M[i + 1], M[i + 2]); if (l > 1e-6) for (let c = 0; c < 3; c++) M[i + c] /= l; else { M[i] = 0; M[i + 1] = 1; M[i + 2] = 0; } } return M; }

export function frames(P, normals, U, index) {
    const N = straight(normals), n = P.length / 3, way = [new Float32Array(3 * n), new Float32Array(3 * n)], hand = new Int8Array(index.length / 3), seen = new Uint8Array(n), C = [0, 0, 0], u = [0, 0, 0], m = [0, 0, 0], x = [0, 0, 0], a = [0, 0, 0], b = [0, 0, 0];
    for (let t = 0; t < hand.length; t++) {
        for (let c = 0; c < 3; c++) C[c] = index[3 * t + c]; const [i, j, k] = C, v1 = U[2 * j + 1] - U[2 * i + 1], v2 = U[2 * k + 1] - U[2 * i + 1], area = (U[2 * j] - U[2 * i]) * v2 - (U[2 * k] - U[2 * i]) * v1, s = area > 0 ? 1 : -1; hand[t] = -s; for (const i_ of C) seen[i_] |= s > 0 ? 2 : 1; if (Math.abs(area) < 1e-13) continue;
        for (let d = 0; d < 3; d++) u[d] = s * (v2 * (P[3 * j + d] - P[3 * i + d]) - v1 * (P[3 * k + d] - P[3 * i + d])); const to = way[s > 0 ? 1 : 0];
        for (let c = 0; c < 3; c++) {
            const p = 3 * C[c], q = 3 * C[(c + 1) % 3], r = 3 * C[(c + 2) % 3], l = Math.hypot(N[p], N[p + 1], N[p + 2]) || 1; let un = 0, an = 0, bn = 0, uu = 0, aa = 0, bb = 0, ab = 0; for (let d = 0; d < 3; d++) { m[d] = N[p + d] / l; a[d] = P[q + d] - P[p + d]; b[d] = P[r + d] - P[p + d]; un += u[d] * m[d]; an += a[d] * m[d]; bn += b[d] * m[d]; }
            for (let d = 0; d < 3; d++) { x[d] = u[d] - un * m[d]; const y = a[d] - an * m[d], z = b[d] - bn * m[d]; uu += x[d] * x[d]; aa += y * y; bb += z * z; ab += y * z; } if (!(uu > 0) || !(aa * bb > 0)) continue; const w = Math.acos(Math.min(1, Math.max(-1, ab / Math.sqrt(aa * bb)))) / Math.sqrt(uu); for (let d = 0; d < 3; d++) to[p + d] += w * x[d];
        }
    }
    const both = new Set(); for (let i = 0; i < n; i++) { if (seen[i] === 3) both.add(i); for (const L of way) { const l = Math.hypot(L[3 * i], L[3 * i + 1], L[3 * i + 2]); if (l > 1e-12) for (let d = 0; d < 3; d++) L[3 * i + d] /= l; else { const p = 3 * i, l_ = Math.hypot(N[p], N[p + 1], N[p + 2]) || 1, e = Math.abs(N[p]) < 0.7 * l_ ? 0 : 1, k = N[p + e] / l_; for (let d = 0; d < 3; d++) L[p + d] = ((d === e ? 1 : 0) - k * N[p + d] / l_) / Math.sqrt(1 - k * k); } } }
    return { way, hand, both };
}

export function chartOf({ P, N, U, outer, inner = [] }) {
    const all = Uint32Array.from([...outer, ...inner]), F = frames(P, N, U, all), many = all.length / 3, rank = (t) => (t < outer.length / 3 ? 0 : 2) + (F.hand[t] < 0 ? 1 : 0), I = new Uint32Array(3 * many), hand = new Int8Array(many), straight = [], turned = [];
    Array.from({ length: many }, (_, t) => t).sort((a, b) => rank(a) - rank(b)).forEach((t, k) => { for (let c = 0; c < 3; c++) I[3 * k + c] = all[3 * t + c]; hand[k] = F.hand[t]; }); for (let k = many - 1; k >= 0; k--) (hand[k] > 0 ? straight : turned).push(I[3 * k], I[3 * k + 1], I[3 * k + 2]);
    return { P, N, U, I, frame: { way: F.way, hand }, order: Uint32Array.from([...straight, ...turned]), split: straight.length };
}

export function* owners(list, w, h) {
    const own = new Int32Array(w * h).fill(-1), E = 1e-5; let base = 0; for (const { U, I } of list) {
        for (let t = 0; t < I.length; t += 3) {
            if (!(t & 1023) && due()) yield; const i = 2 * I[t], j = 2 * I[t + 1], k = 2 * I[t + 2], ax = U[i] * w - 0.5, ay = U[i + 1] * h - 0.5, bx = U[j] * w - 0.5 - ax, by = U[j + 1] * h - 0.5 - ay, cx = U[k] * w - 0.5 - ax, cy = U[k + 1] * h - 0.5 - ay, det = bx * cy - by * cx; if (Math.abs(det) < 1e-9) continue;
            const x0 = Math.max(0, Math.ceil(ax + Math.min(0, bx, cx) - E)), x1 = Math.min(w - 1, Math.floor(ax + Math.max(0, bx, cx) + E)), y0 = Math.max(0, Math.ceil(ay + Math.min(0, by, cy) - E)), y1 = Math.min(h - 1, Math.floor(ay + Math.max(0, by, cy) + E));
            for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const dx = x - ax, dy = y - ay, p = (dx * cy - dy * cx) / det, q = (bx * dy - by * dx) / det; if (p >= -E && q >= -E && p + q <= 1 + E && own[y * w + x] < 0) own[y * w + x] = base + t / 3; }
        } base += I.length / 3;
    } return own;
}

function* each(own, list, w, h, f) {
    const from = []; let n = 0, e = 0; for (const q of list) { from.push(n); n += q.I.length / 3; }
    for (let y = 0; y < h; y++) { if (!(y & 15) && due()) yield; for (let x = 0; x < w; x++) { const o = own[y * w + x]; if (o < 0) continue; while (o < from[e]) e--; while (e + 1 < from.length && o >= from[e + 1]) e++; const t = o - from[e]; f(y * w + x, list[e], t, x, y, list[e].frame.hand[t] > 0 ? x : 2 * w - 1 - x); } }
}

export function* reliefOf(own, list, w, h, { step, get }) {
    const out = new Float32Array(4 * w * h), N = [0, 0, 0], T = [0, 0, 0], B = [0, 0, 0], unit = (v) => { const l = Math.hypot(v[0], v[1], v[2]) || 1; v[0] /= l; v[1] /= l; v[2] /= l; }, cross = (o, a, b) => { o[0] = a[1] * b[2] - a[2] * b[1]; o[1] = a[2] * b[0] - a[0] * b[2]; o[2] = a[0] * b[1] - a[1] * b[0]; }, dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], n = [0, 0, 0], X = [0, 0, 0], Y = [0, 0, 0], Z = [0, 0, 0];
    yield* each(own, list, w, h, (o, { U, I, N: M, frame: { way, hand } }, t, x, y, col) => {
        const s = step * y + 4 * col; if (!(get(s + 3) > 0)) return; const i = I[3 * t], j = I[3 * t + 1], k = I[3 * t + 2], ax = U[2 * i], ay = U[2 * i + 1], bx = U[2 * j] - ax, by = U[2 * j + 1] - ay, cx = U[2 * k] - ax, cy = U[2 * k + 1] - ay, det = bx * cy - by * cx, dx = (x + 0.5) / w - ax, dy = (y + 0.5) / h - ay, p = (dx * cy - dy * cx) / det, q = (bx * dy - by * dx) / det, r = 1 - p - q, W = way[hand[t] > 0 ? 0 : 1];
        for (let d = 0; d < 3; d++) { N[d] = r * M[3 * i + d] + p * M[3 * j + d] + q * M[3 * k + d]; T[d] = r * W[3 * i + d] + p * W[3 * j + d] + q * W[3 * k + d]; n[d] = get(s + d); } unit(N); unit(T); cross(B, N, T); unit(B); if (hand[t] < 0) for (let d = 0; d < 3; d++) B[d] = -B[d];
        cross(X, B, N); cross(Y, N, T); cross(Z, T, B); let a = dot(n, X) / dot(T, X), b = dot(n, Y) / dot(B, Y), c = dot(n, Z) / dot(N, Z); const l = Math.hypot(a, b, c) || 1; a /= l; b /= l; c = Math.max(0.08, c / l); const m = Math.hypot(a, b, c); if (!(m > 0 && m < 2)) return;
        out[4 * o] = a / m; out[4 * o + 1] = b / m; out[4 * o + 2] = c / m; out[4 * o + 3] = 1;
    }); return out;
}

export const PLAIN = { GLEAM: 0.82, SHADE: [0.30, 0.80], CLOTH: 0.5, COIL: 0.7, HAIR: { hair: 0.02, beard: 0.02, brows: 0.5 }, EVEN: { hair: [0.64, 0.01], beard: [1.1, 0.02], brows: [0.8, 0] }, DEEP: 0.5, LIFT: [1.25, 1], PORES: 0.7, LINES: 1 };

const gleamOf = (m) => { const G = globalThis.THREE, T = G.TSL ?? G; return T.Fn((_, builder) => { T.metalness.assign(T.float(m.metalnessNode ?? m.metalness ?? 0)); m.setupSpecular(builder); const c = T.vec3(T.specularColor); return T.vec2(c.r.max(c.g).max(c.b), T.specularF90); })(); };
const inColour = (ao) => { const [a, b] = PLAIN.SHADE, x = Math.min(1, Math.max(0, (ao - a) / (b - a))); return ao + (1 - ao) * x * x * (3 - 2 * x); };

class Aside {
    constructor(h) {
        const root = h.vrm.scene, state = root.userData, la = h.vrm.lookAt, nums = (o) => { const { position: p, quaternion: q, rotation: e, scale: s } = o; return [p.x, p.y, p.z, q._x, q._y, q._z, q._w, e._x, e._y, e._z, s.x, s.y, s.z]; }; this.nodes = []; this.shapes = []; this.values = new Map();
        root.traverse((o) => { this.nodes.push([o, nums(o), o.rotation._order, o.matrix.elements.slice(), o.matrixWorld.elements.slice(), o.matrixWorldNeedsUpdate]); if (o.morphTargetInfluences) this.shapes.push([o.morphTargetInfluences, o.morphTargetInfluences.slice()]); const u = o.material?.userData; if (u) for (const k of ['faceControls', 'gazeFold', 'lidPocket']) this.gather(u[k]); });
        root.traverse((o) => { if (o.userData.overCloth) this.gather(o.userData.overCloth.U); }); this.words = (h.vrm.expressionManager?.expressions ?? []).map((e) => [e, e.weight]); this.gather(h.uniforms); this.gather(state.lashAction); for (const c of [h.coatCtl, h.beardCoat, ...Object.values(h.faceHair ?? {})]) this.gather(c?.uniforms);
        this.state = { ...state }; this.lists = ['liningTurn', 'glance', 'headTurn'].flatMap((k) => (state[k] ? Object.values(state[k]).filter(Array.isArray).concat(Array.isArray(state[k]) ? [state[k]] : []) : [])).map((a) => [a, a.slice()]); this.look = la ? [la, la._yaw, la._pitch, la._needsUpdate, la.applier] : null; this.root = root; this.nums = nums;
    }
    gather(o, deep = 0) {
        if (!o || typeof o !== 'object' || deep > 3) return; if (Array.isArray(o)) { for (const x of o) { if (x?.isVector4 || x?.isVector3 || x?.isVector2) this.values.set(x, x.toArray()); else this.gather(x, deep + 1); } return; }
        if (o.isUniformNode) { const v = o.value; if (typeof v === 'number' || typeof v === 'boolean') this.values.set(o, v); else if (v?.toArray && !v.isTexture) this.values.set(v, v.toArray()); return; } if (o.isNode || o.isTexture || o.isObject3D || o.isBufferAttribute || o.isInterleavedBufferAttribute || ArrayBuffer.isView(o)) return; for (const x of Object.values(o)) this.gather(x, deep + 1);
    }
    back() {
        for (const [o, n, order, m, w, late] of this.nodes) {
            const is = this.nums(o); if (is.some((x, i) => x !== n[i]) || o.rotation._order !== order) { o.position.set(n[0], n[1], n[2]); Object.assign(o.quaternion, { _x: n[3], _y: n[4], _z: n[5], _w: n[6] }); Object.assign(o.rotation, { _x: n[7], _y: n[8], _z: n[9], _order: order }); o.scale.set(n[10], n[11], n[12]); }
            const a = o.matrix.elements, b = o.matrixWorld.elements; for (let i = 0; i < 16; i++) { a[i] = m[i]; b[i] = w[i]; } o.matrixWorldNeedsUpdate = late;
        }
        for (const [a, was] of this.shapes) for (let i = 0; i < was.length; i++) a[i] = was[i]; for (const [e, w] of this.words) e.weight = w; for (const [o, v] of this.values) { if (Array.isArray(v)) o.fromArray(v); else o.value = v; }
        for (const k of Object.keys(this.root.userData)) if (!(k in this.state)) delete this.root.userData[k]; Object.assign(this.root.userData, this.state); for (const [a, was] of this.lists) for (let i = 0; i < was.length; i++) a[i] = was[i]; if (this.look) { const [la, y, p, n, ap] = this.look; la._yaw = y; la._pitch = p; la._needsUpdate = n; la.applier = ap; }
    }
}

export class Joints {
    constructor(h, meshes = []) {
        const T = globalThis.THREE, sk = h.skeleton, M = new T.Matrix4(), named = new Map(Object.entries(h.vrm.humanoid.humanBones).filter(([, b]) => b?.node).map(([n, b]) => [b.node, n])); this.list = []; this.of = new Map(); this.frames = new Map();
        this.rest = new Map(sk.bones.map((b, i) => [b, new T.Vector3().setFromMatrixPosition(M.copy(sk.boneInverses[i]).invert())])); let root = sk.bones[0]; while (root.parent?.isBone) root = root.parent; for (const { skeleton: q } of meshes) if (q && q !== sk) q.bones.forEach((b, i) => { if (/_sleeve/.test(b.name) && !this.rest.has(b)) this.rest.set(b, new T.Vector3().setFromMatrixPosition(M.copy(q.boneInverses[i]).invert())); });
        const stood = (b, up, at) => { if (!/(Thumb|Index|Middle|Ring|Little)/.test(named.get(b) ?? '')) return at.toArray(); const p = new T.Vector3().fromArray(this.list[up].at); for (let q = b; q && q !== this.list[up].bone; q = q.parent) p.add(q.position); return p.toArray(); };
        const walk = (b, up) => { const at = this.rest.get(b), me = at && (up < 0 || named.has(b) || /twist|_sleeve/.test(b.name)) ? this.add(b.name, up, stood(b, up, at), named.get(b), b) : up; this.of.set(b, me); for (const c of b.children) if (c.isBone) walk(c, me); }; walk(root, -1); this.place = new T.Matrix4().copy(h.vrm.scene.matrixWorld).invert();
    }
    add(name, up, at, human = null, bone = null) { return this.list.push({ name, up, at, human, bone }) - 1; }
    no(name) { return this.list.findIndex((j) => j.name === name); }

    frame(mesh) { const T = globalThis.THREE, sk = mesh.skeleton; if (!this.frames.has(sk)) { const i = sk.bones.findIndex((b) => this.rest.has(b)); if (i < 0) throw new Error(`[human file] ${mesh.name} hangs on no joint of the body`); this.frames.set(sk, new T.Matrix4().setPosition(this.rest.get(sk.bones[i])).multiply(sk.boneInverses[i])); } return this.frames.get(sk); }

    at(mesh, i) { const T = globalThis.THREE, b = mesh.skeleton.bones[i], p = this.rest.get(b); return p ? new T.Matrix4().setPosition(p) : new T.Matrix4().copy(mesh.skeleton.boneInverses[i]).invert().premultiply(this.frame(mesh)); }

    still(mesh) { const T = globalThis.THREE, pairs = mesh.skeleton.bones.map((b, i) => { const q = new T.Bone(); q.matrixWorld.copy(this.at(mesh, i)); return [q, b]; }), sk = new T.Skeleton(pairs.map(([q]) => q), mesh.skeleton.boneInverses); sk.pairs = pairs; return sk; }

    live(mesh, fix = () => null) { const sk = this.still(mesh); for (const [q, b] of sk.pairs) { q.matrixWorld.multiplyMatrices(this.place, b.matrixWorld); const m = fix(b); if (m) q.matrixWorld.premultiply(m); } return sk; }
}

class Stand {
    constructor(joints) {

        const T = globalThis.THREE, M = new T.Matrix4(), lives = (j) => new T.Matrix4().multiplyMatrices(joints.place, j.bone.matrixWorld), off = (j, k) => M.makeTranslation(k * j.at[0], k * j.at[1], k * j.at[2]), own = joints.list.map((j) => j.at), moved = []; this.joints = joints; this.now = []; this.aside = new Map(); for (const [i, j] of joints.list.entries()) {
            const up = this.now[j.up], m = lives(j); moved.push(moved[j.up] ?? [0, 0, 0]); j.at = own[i].map((v, c) => v + moved[i][c]); if (up && (!j.human || /^(jaw|leftEye|rightEye)$/.test(j.human))) { this.now.push(up); continue; }
            if (up && /^(spine|chest|upperChest|neck|head)$/.test(j.human)) { j.at = new T.Vector3().setFromMatrixPosition(m).applyMatrix4(new T.Matrix4().copy(up).invert()).toArray(); moved[i] = j.at.map((v, c) => v - own[i][c]); }
            const q = !up || j.human === 'hips' ? m.clone() : new T.Matrix4().extractRotation(m).setPosition(new T.Vector3().fromArray(j.at).applyMatrix4(up)); this.now.push(q.clone().multiply(off(j, -1))); this.aside.set(j.bone, q.multiply(m.invert()));
        }
        const turn = new T.Matrix3().setFromMatrix4(this.now[joints.no('pelvis')]).transpose(), way = (a, b) => this.at(b).sub(this.at(a)).normalize().applyMatrix3(turn).y; this.stands = ['L', 'R'].every((s) => way(`upperarm_${s}`, `lowerarm_${s}`) < -0.78 && way(`lowerarm_${s}`, `hand_${s}`) < -0.6 && way(`thigh_${s}`, `calf_${s}`) < -0.95 && way(`calf_${s}`, `foot_${s}`) < -0.9);
        if (!this.stands) joints.list.forEach((j, i) => { j.at = own[i]; });

        this.rested = joints.list.map((j) => new T.Matrix4().makeTranslation(...joints.rest.get(j.bone).toArray().map((v, c) => v - j.at[c]))); if (!this.stands) this.now = this.rested.slice(); this.head = this.now[joints.no('head')];
    }
    fix(b) { while (b && !this.aside.has(b)) b = b.parent; return b ? this.aside.get(b) : null; }

    live(mesh) { return this.joints.live(mesh, (b) => this.fix(b)); }

    more() { while (this.now.length < this.joints.list.length) this.now.push(this.now[this.joints.list[this.now.length].up]); }

    at(name) { const i = typeof name === 'number' ? name : this.joints.no(name); return new globalThis.THREE.Vector3().fromArray(this.joints.list[i].at).applyMatrix4(this.now[i]); }

    within(name, p) { const i = this.joints.no(name); return p.clone().applyMatrix4(new globalThis.THREE.Matrix4().copy(this.now[i]).invert()).sub(new globalThis.THREE.Vector3().fromArray(this.joints.list[i].at)); }

    back(P, N, { J, W }, now = this.now) {
        const m = now.map((q) => q.elements), s = new Float64Array(12), n = P.length / 3, held = (v, many) => { s.fill(0); for (let c = 0; c < many; c++) { const w = many > 1 ? W[4 * v + c] / 65535 : 1; if (!w) continue; const e = m[J[4 * v + c]]; for (let k = 0; k < 4; k++) for (let r = 0; r < 3; r++) s[3 * k + r] += w * e[4 * k + r]; } return s[0] * (s[4] * s[8] - s[5] * s[7]) + s[1] * (s[5] * s[6] - s[3] * s[8]) + s[2] * (s[3] * s[7] - s[4] * s[6]); };
        for (let v = 0; v < n; v++) {

            if (Math.abs(held(v, 4)) < 0.02) held(v, 1);
            const [a, b, c, d, e, f, g, h, i] = s, A = e * i - f * h, B = f * g - d * i, C = d * h - e * g, D = h * c - i * b, E = i * a - g * c, F = g * b - h * a, G = b * f - c * e, H = c * d - a * f, I = a * e - b * d, det = a * A + b * B + c * C;
            for (const [L, x, y, z] of [[P, P[3 * v] - s[9], P[3 * v + 1] - s[10], P[3 * v + 2] - s[11]], [N, N[3 * v], N[3 * v + 1], N[3 * v + 2]]]) { L[3 * v] = (A * x + B * y + C * z) / det; L[3 * v + 1] = (D * x + E * y + F * z) / det; L[3 * v + 2] = (G * x + H * y + I * z) / det; }
        } return { P, N };
    }
}

const VOWELS = { aa: SOUNDS.AA, ih: SOUNDS.IH, ou: SOUNDS.UW, ee: SOUNDS.IY, oh: SOUNDS.AO }, OVER = 1.45;
class Face {
    constructor(h, joints) {
        const hum = h.vrm.humanoid; Object.assign(this, { h, joints, F: h.faceEval ?? null, head: hum.getRawBoneNode('head'), jaw: hum.getRawBoneNode('jaw'), eyes: [hum.getRawBoneNode('leftEye'), hum.getRawBoneNode('rightEye')] });
        if (!this.F) throw new Error('[human file] this person has no driver of the face (made without a face of the creator): their expressions cannot be written'); this.mouth = mouthOf(h.vrm, h.faceTable, this.F.joints, 0); this.names = h.vrm.expressionManager.expressions.map((e) => e.expressionName);
        this.under = []; const walk = (o) => { for (const k of o.children) { this.under.push(k); walk(k); } }; walk(this.head);
    }

    vowels() {
        const { mouth, h } = this, state = h.vrm.scene.userData; let a = null; return { takes: (n) => { if (!VOWELS[n]) return false; a = VOWELS[n]; return true; }, done: () => { if (!a) return; GOALS.forEach((g, i) => { mouth.v[i] = (a[g] || 0) * (g === 'jaw' || g === 'open' ? OVER : 1); }); mouth.amount = 1; state.talk = mouth; } };
    }

    pose(name, base = null) {
        const T = globalThis.THREE, { h, F, joints } = this, em = h.vrm.expressionManager, state = h.vrm.scene.userData, la = h.vrm.lookAt, rest = joints.rest; for (const e of em.expressions) e.weight = 0; if (name) em.getExpression(name).weight = 1; h.vrm.scene.traverse((o) => o.morphTargetInfluences?.fill(0));
        if (la) { la._yaw = 0; la._pitch = 0; } Object.assign(state, { glance: null, focusPoint: null, smileLift: 0, talk: null, headTurn: null, vowels: this.vowels() }); for (const j of Object.values(F.joints)) j.o.scale.set(1, 1, 1); this.jaw.position.copy(rest.get(this.jaw)).sub(rest.get(this.head)); F.update();
        for (const e of this.eyes) e.quaternion.identity(); this.jaw.quaternion.copy(F.joints.jaw.o.quaternion);
        const W = new Map([[this.head, base ?? new T.Matrix4().setPosition(rest.get(this.head))]]); for (const o of this.under) { if (o.matrixAutoUpdate) o.updateMatrix(); W.set(o, new T.Matrix4().multiplyMatrices(W.get(o.parent), o.matrix)); } for (const [o, m] of W) o.matrixWorld.copy(m); return W;
    }

    during(name, f, base = null) { const aside = new Aside(this.h); try { return f(this.pose(name, base)); } finally { aside.back(); this.F.update(); aside.back(); } }
}

export function partsOf(h) {
    const out = []; h.vrm.scene.traverse((o) => {
        if (!o.isMesh || o.name.endsWith('_ao_share') || o.userData.coatPrepass === true) return; for (let p = o; p && p !== h.vrm.scene.parent; p = p.parent) if (!p.visible) return; const n = o.name, m = o.material?.userData ?? {};
        out.push({ mesh: o, name: n, kind: o.userData.bestiaryCoat ? (m.coatLines ? 'lines' : 'coat') : /^skin_(HEAD|BODY)$|^mouth_lining$/.test(n) ? 'skin' : /^eye_[LR]_mesh$/.test(n) ? 'eye' : /^(teeth|gums|tongue)$/.test(n) ? 'mouth' : /^(eyering|caruncle)_/.test(n) ? 'wet' : n === 'nails' ? 'nails' : n.startsWith('garment_') ? 'cloth' : /^cyborg_/.test(n) ? 'machine' : 'other' });
    }); return out;
}

const rows = (a, k = a.itemSize) => { const o = new Float32Array(k * a.count); for (let i = 0; i < a.count; i++) for (let c = 0; c < k; c++) o[k * i + c] = a.getComponent(i, c); return o; };

export function lent(h, r, mesh, whole) {
    const g = mesh.geometry, c = h.clothes, its = { index: g.index?.array, A: g.attributes };

    if (mesh.name === 'nails') { its.index = h.nailsSeen(whole) ?? its.index; return its; }
    if (whole || mesh.name !== 'skin_BODY' || !c?.covers) return its; const o = { onBeforeRender() {}, onAfterRender() {} }; c.covers(o);
    try { o.onBeforeRender(r, null, null, g, mesh.material, null); try { its.index = g.index.array; its.A = { ...g.attributes }; } finally { o.onAfterRender(r, null, null, g, mesh.material, null); } } finally { c.uncovers(o); } return its;
}

export function ownPlaces(joints, mesh, A = mesh.geometry.attributes) {
    const T = globalThis.THREE, P = rows(A.position, 3), N = A.normal ? rows(A.normal, 3) : new Float32Array(P.length), M = new T.Matrix4(), v = new T.Vector3(), R = new T.Matrix3(); if (mesh.isSkinnedMesh) M.copy(joints.frame(mesh)); else { let o = mesh; while (!joints.rest.has(o)) { if (o.matrixAutoUpdate) o.updateMatrix(); M.premultiply(o.matrix); o = o.parent; if (!o) return null; } M.premultiply(new T.Matrix4().setPosition(joints.rest.get(o))); }
    R.getNormalMatrix(M); for (let i = 0; i < P.length; i += 3) { v.fromArray(P, i).applyMatrix4(M).toArray(P, i); v.fromArray(N, i).applyMatrix3(R).normalize().toArray(N, i); } return { P, N };
}

function four(m, J, W, i) { const L = [...m].sort((a, b) => b[1] - a[1]).slice(0, 4), s = L.reduce((x, [, w]) => x + w, 0); let left = 65535; L.forEach(([j, w], c) => { const x = c ? Math.round(65535 * w / s) : 0; J[4 * i + c] = x || !c ? j : 0; W[4 * i + c] = x; left -= x; }); W[4 * i] = left; }

function holdOf(joints, mesh, A = mesh.geometry.attributes, own = joints.of) {
    const n = A.position.count, J = new Uint16Array(4 * n), W = new Uint16Array(4 * n), up = (b) => { while (b && !own.has(b)) b = b.parent; return b ? own.get(b) : 0; };
    if (!mesh.isSkinnedMesh) { J.fill(0); const j = up(mesh); for (let i = 0; i < n; i++) { J[4 * i] = j; W[4 * i] = 65535; } return { J, W }; }
    const to = mesh.skeleton.bones.map(up), m = new Map(); for (let i = 0; i < n; i++) {
        m.clear(); for (let c = 0; c < 4; c++) { const w = A.skinWeight.getComponent(i, c); if (w > 0) { const j = to[A.skinIndex.getComponent(i, c)]; m.set(j, (m.get(j) || 0) + w); } } if (!m.size) m.set(0, 1); four(m, J, W, i);
    } return { J, W };
}

const TOPS = { tee: 0.062, longsleeve: 0.062, jumper: 0.062, knit: 0.062, sweatshirt: 0.055, hoodie: 0.062, shirt: 0.105, dress: 0.125, ribtop: 0.030, ribtop_open: 0.030 }, LEGS = ['jeans', 'chinos', 'courier', 'skirt', 'dress'], OVERS = ['hoodie', 'jumper', 'knit', 'sweatshirt'], SLEEVELESS = ['ribtop', 'ribtop_open'], OPEN_BACK = { ribtop_open: [0.075, 0.22] }, GREY = [0.16, 0.165, 0.175];

function bareAt(joints, body, list) {
    const T = globalThis.THREE, V = (x, y, z) => new T.Vector3(x, y, z), at = {}; for (const [b, p] of joints.rest) at[b.name] = p; const { float, vec3, min, max, dot, smoothstep } = T, c3 = (v) => vec3(v.x, v.y, v.z), tops = list.filter((k) => k in TOPS), over = tops.filter((k) => OVERS.includes(k)), seen = over.length ? over : tops, top = tops.length ? Math.max(...seen.map((k) => TOPS[k])) : null, legs = list.some((k) => LEGS.includes(k)), arms = tops.length && tops.every((k) => SLEEVELESS.includes(k)) ? -0.03 : 0.075, back = tops.length && tops.every((k) => OPEN_BACK[k]) ? OPEN_BACK[tops[0]] : null;
    const n1 = at.neck_01, up = at.head.clone().sub(n1).normalize(), vest = top !== null, neck = vest ? [n1.clone().addScaledVector(up, -top), up.clone().multiplyScalar(0.90).add(V(0, 0, 0.30)).normalize()] : [n1.clone().addScaledVector(up, 0.014), up.clone().multiplyScalar(0.93).add(V(0, 0, 0.17)).normalize()];
    const arm = (s) => { const a = at['upperarm_' + s], e = at['lowerarm_' + s], w = at['hand_' + s]; if (vest) { const along = e.clone().sub(a).normalize(); return [a.clone().addScaledVector(along, arms), along]; } const along = w.clone().sub(e).normalize(); return [w.clone().addScaledVector(along, -0.012), along]; }, leg = [legs ? at.thigh_L.clone().lerp(at.calf_L, 0.62) : at.foot_L.clone().add(V(0, 0.012, 0)), V(0, -1, 0)];

    const P = body.geometry.attributes.position, v = V(), r = [], q = n1.clone().addScaledVector(up, 0.014), n = up.clone().multiplyScalar(0.93).add(V(0, 0, 0.17)).normalize(); for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i); const s = v.clone().sub(q).dot(n); if (s > 0.012 && s < 0.036 && Math.abs(v.x) < 0.2) { v.sub(n1); r.push(Math.sqrt(Math.max(0, v.lengthSq() - v.dot(up) ** 2))); } } r.sort((a, b) => a - b); const wide = (vest ? 2.35 : 1.6) * (r.length ? r[r.length >> 1] : 0.056);
    const p = T.varying(T.positionGeometry, 'v_fileRest'), past = ([a, b]) => dot(p.sub(c3(a)), c3(b)), edge = (d) => { const w = d.fwidth().mul(0.7).max(1e-6); return smoothstep(w.negate(), w, d); }, off = p.sub(c3(n1)), out = off.sub(c3(up).mul(dot(off, c3(up)))).length(), a = past(neck), b = float(wide).sub(out), k = 0.04, both = float(k).sub(a.sub(b).abs()).max(0).div(k), line = min(a, b).sub(both.mul(both).mul(k / 4));
    const parts = [edge(past(arm('L'))).mul(p.x.greaterThan(0).toFloat()), edge(past(arm('R'))).mul(p.x.lessThan(0).toFloat()), edge(past(leg)), edge(line)]; if (back) parts.push(edge(float(back[0]).sub(p.x.abs())).mul(edge(p.y.sub(at.pelvis.y + back[1] * (n1.y - at.pelvis.y)))).mul(p.z.lessThan(0.02).toFloat())); return parts.reduce((x, y) => max(x, y));
}

const names = (g) => { const pick = (...n) => n.find((x) => g.getAttribute(x)); return { f: pick('_furdata', 'furData', '_FURDATA'), r: pick('_rootdata', 'rootData', '_ROOTDATA') }; };

const inEvenLight = (m, sort = 'hair') => { const c = globalThis.THREE.vec4(m.colorNode).rgb, [much, gleam] = PLAIN.EVEN[sort]; return (m.aoNode ? c.mul(m.aoNode) : c).mul(much).add(gleam); };
export class Coat {
    constructor(ctl, mesh) {
        const g = mesh.geometry, man = ctl.manifest, a = man.atlas, n = names(g); Object.assign(this, { ctl, mesh, man, a, F: rows(g.attributes[n.f], 4), R: rows(g.attributes[n.r], 4), at: n, n: g.attributes.position.count, v5: (Number(a?.version) || 0) >= 5 }); this.slots = this.v5 ? 256 : 32; this.matte = this.v5 ? 65536 : 512; this.entry = new Uint16Array(this.n);
        for (let i = 0; i < this.n; i++) { let w = this.R[4 * i + 3]; if (w >= this.matte - 0.5) w -= this.matte; this.entry[i] = Math.round(w) % this.slots; } this.cap = man.form?.cap ?? -1; this.flow = this.cap >= 0 ? man.form.flow ?? null : null; const p = (man.primitives ?? []).find((q) => q.base_material === mesh.userData.coatBase) ?? man.primitives?.[0], I = g.index.array, end = Math.min(I.length, p?.rank_index_end?.at(-1) ?? I.length, man.lod_rows?.levels?.[0]?.index_start ?? I.length);

        this.cards = []; this.form = []; this.flat = []; const skin = man.beard?.form ? a.tiles.length - 1 : -1; for (let t = 0; t < end; t += 3) { const [x, y, z] = [I[t], I[t + 1], I[t + 2]], is = (e) => this.entry[x] === e && this.entry[y] === e && this.entry[z] === e; if (x === y || y === z || x === z) continue; (this.flow && is(this.cap) ? this.form : is(skin) ? this.flat : this.cards).push(x, y, z); }
    }

    window(e, side, h) { const t = this.a.tiles[Math.min(e, this.a.tiles.length - 1)]; return [t[0] + (side * 0.5 + 0.5) * t[2], t[1] + h * t[3]]; }

    own(n, value, spot, hold, index, joints) {
        const T = globalThis.THREE, floats = Object.entries(this.mesh.geometry.attributes).filter(([k]) => !/^skin/.test(k)), stride = floats.reduce((s, [, a]) => s + a.itemSize, 2), data = new Float32Array(n * stride), si = new Uint32Array(4 * n), sw = new Float32Array(4 * n); let o = 0;
        for (let v = 0; v < n; v++) { for (const [k, a] of floats) for (let c = 0; c < a.itemSize; c++) data[o++] = value(v, k, a, c); const at = spot(v); data[o++] = at[0]; data[o++] = at[1]; for (let c = 0; c < 4; c++) { const [j, w] = hold(v, c); si[4 * v + c] = j; sw[4 * v + c] = w; } }
        const buffer = new T.InterleavedBuffer(data, stride), out = {}; o = 0; for (const [k, a] of floats) { out[k] = new T.InterleavedBufferAttribute(buffer, a.itemSize, o); o += a.itemSize; } out.fileSpot = new T.InterleavedBufferAttribute(buffer, 2, o); out.skinIndex = new T.BufferAttribute(si, 4); out.skinWeight = new T.BufferAttribute(sw, 4); return { attributes: out, index: Uint32Array.from(index), joints: joints.still(this.mesh) };
    }

    strips(list, joints, steps = 8) {
        const floats = Object.entries(this.mesh.geometry.attributes).filter(([k]) => !/^skin/.test(k)), points = [], index = [], head = Math.max(0, this.mesh.skeleton.bones.findIndex((b) => b.name === 'head'));
        for (const { of, fill } of list) {
            const mean = Object.fromEntries(floats.map(([k, a]) => { const m = new Array(a.itemSize).fill(0); for (const i of of) for (let c = 0; c < a.itemSize; c++) m[c] += a.getComponent(i, c) / of.length; if (k === 'normal' || k === 'tangent') { const l = Math.hypot(m[0], m[1], m[2]) || 1; for (let c = 0; c < 3; c++) m[c] /= l; if (k === 'tangent') m[3] = 1; } return [k, m]; })), b = points.length;
            for (let s = 0; s <= steps; s++) for (const side of [-1, 1]) { const h = s / steps, [fd, rd, spot] = fill(side, h, mean); points.push({ spot, m: { ...mean, [this.at.f]: fd, [this.at.r]: rd, position: [mean.position[0] + 0.004 * side, mean.position[1] - 0.06 * h, mean.position[2]] } }); } for (let q = b; q < b + 2 * steps; q += 2) index.push(q, q + 1, q + 2, q + 2, q + 1, q + 3);
        }
        return this.own(points.length, (v, k, a, c) => points[v].m[k][c], (v) => points[v].spot, (v, c) => (c ? [0, 0] : [head, 1]), index, joints);
    }

    cut({ ids, by, uv, draw }, joints) { const { skinIndex: J, skinWeight: W } = this.mesh.geometry.attributes, mix = (a, v, c) => { let s = 0; for (let k = 3 * v; k < 3 * v + 3; k++) if (by[k]) s += by[k] * a.getComponent(ids[k], c); return s; }; return this.own(ids.length / 3, (v, k, a, c) => mix(a, v, c), (v) => [uv[2 * v], uv[2 * v + 1]], (v, c) => [J.getComponent(ids[3 * v], c), W.getComponent(ids[3 * v], c)], draw, joints); }
}

const FINEST = 0.18;
function slender(coat) {
    const { F, R, cards, man } = coat, L = man.lash2?.lines, gain = coat.ctl.uniforms?.covGain?.value ?? 1, pairs = new Map(), cover = new Float32Array(coat.n).fill(1); if (!L) return Object.assign((P) => P, { cover }); for (let t = 0; t < cards.length; t += 3) for (const [a, b] of [[0, 1], [1, 2], [2, 0]]) { const i = cards[t + a], j = cards[t + b]; if (Math.abs(F[4 * i + 3] - F[4 * j + 3]) < 1e-4 && F[4 * i + 2] * F[4 * j + 2] < 0) pairs.set(Math.min(i, j), Math.max(i, j)); }
    const by = [...pairs].map(([i, j]) => { const h = Math.min(1, Math.max(0, F[4 * i + 1])), x = Math.min(1, h / 0.1), half = L.half_mm * R[4 * i + 2] * gain * (0.8 + 0.2 * x * x * (3 - 2 * x)) * (1 - 0.88 * h ** 2.6), wide = Math.max(half, FINEST / 2); cover[i] = cover[j] = half / wide; return [i, j, wide / (1.06 * half + L.bend_mm)]; });
    return Object.assign((P) => { for (const [i, j, k] of by) for (let c = 0; c < 3; c++) { const a = P[3 * i + c], b = P[3 * j + c], m = (a + b) / 2; P[3 * i + c] = m + k * (a - m); P[3 * j + c] = m + k * (b - m); } return P; }, { cover });
}

function calm(ctl, frame = 0, over = false) {
    const U = ctl?.uniforms ?? {}, lies = ctl?.meshes?.map((m) => m.userData.overCloth?.U?.on) ?? [], was = [], set = (u, v) => { if (u?.isUniformNode) { was.push([u, u.value]); u.value = v; } };
    for (const [k, v] of Object.entries({ rankCut: 1e6, widthScale: 1, sway: 0, wind: 0, dither: 1, ditherWalk: 1, aoPass: 0, closeW: 1, frame })) set(U[k], v); if (!over) for (const u of lies) set(u, 0); return () => { for (const [u, v] of was.reverse()) u.value = v; };
}

function* toneOfAll(p) { const s = [0, 0, 0, 0]; for (let i = 0; i < p.length; i += 4) { if (!(i & 131071) && due()) yield; for (let c = 0; c < 4; c++) s[c] += p[i + c]; } return s.slice(0, 3).map((x) => x / (s[3] || 1)); }
function* times(p, by) { for (let i = 0; i < p.length; i += 4) { if (!(i & 131071) && due()) yield; for (let c = 0; c < 3; c++) p[i + c] *= by[c]; } }

const shownOnSheet = (bench, coat, bare = false) => bench.text(`sheet ${coat.mesh.uuid} ${bare}`, () => { const T = globalThis.THREE, src = coat.mesh.material; return Object.assign(flat(bare ? null : src, onChart(T.attribute('fileSpot', 'vec2')), bare ? T.vec4(1, 1, 1, 1) : T.vec4(inEvenLight(src, coat.sort), 1)), { transparent: true, blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: T.OneFactor, blendDst: T.OneFactor, blendSrcAlpha: T.OneFactor, blendDstAlpha: T.OneFactor }); });

function* hairSheet(bench, coat, sets, w, h, { turns = 24, rim = false, far = false } = {}) {
    const sum = bench.target(w, h), many = bench.target(w, h), things = sets.map((g) => { const its = { joints: g.joints, attributes: g.attributes, shapes: null }, a = standIn(coat.mesh, shownOnSheet(bench, coat), g.index, its), b = standIn(coat.mesh, shownOnSheet(bench, coat, true), g.index, its); bench.mine.push(a, b); return [a, b]; });
    const eye = bench.lens(h); yield* bench.ready(sum, eye, [things[0][0]]); yield* bench.ready(many, bench.far, [things[0][1]]); for (let k = 0; k < turns; k++) { const back = calm(coat.ctl, k); try { bench.draw(sum, eye, [things[k % things.length][0]], k === 0); } finally { back(); } if (due()) yield; } bench.draw(many, bench.far, [things[0][1]]);
    const a = yield* bench.read(sum), m = yield* bench.read(many); for (let i = 0; i < w * h; i++) { if (!(i & 16383) && due()) yield; const c = m[4 * i] * turns, cover = c ? a[4 * i + 3] / c : 0, q = a[4 * i + 3] || 1; for (let k = 0; k < 3; k++) a[4 * i + k] = a[4 * i + k] / q * cover; a[4 * i + 3] = cover; }
    for (let turn = rim ? 3 : 0; turn; turn--) { const more = []; for (let y = 0; y < h; y++) { if (!(y & 15) && due()) yield; for (let x = 0; x < w; x++) { if (m[4 * (y * w + x)]) continue; const s = [0, 0, 0, 0]; let k = 0; for (let dy = -1; dy < 2; dy++) for (let dx = -1; dx < 2; dx++) { const q = 4 * ((y + dy) * w + x + dx); if (x + dx < 0 || y + dy < 0 || x + dx >= w || y + dy >= h || !m[q]) continue; k++; for (let c = 0; c < 4; c++) s[c] += a[q + c]; } if (k) more.push([4 * (y * w + x), s.map((v) => v / k)]); } } for (const [q, s] of more) { a.set(s, q); m[q] = 1; } }

    if (!far) { const small = yield* hairSheet(bench, coat, sets, Math.max(8, Math.round(w / 6)), Math.max(8, Math.round(h / 6)), { turns: 8, far: true }), is = yield* toneOfAll(a), be = yield* toneOfAll(small), by = is.map((x, c) => Math.min(1.5, Math.max(0.2, be[c] / (x || 1)))); yield* times(a, by); }
    return a;
}

function* dealt(bench, coat, maps) {
    const T = globalThis.THREE, { F, R, a, form, n } = coat, [W, H] = a.size ?? [1024, 1024], [s0, s1] = coat.flow.share, page = yield* bench.whole(T.vec4(T.texture(coat.mesh.userData.coatSources.src.map, T.uv()).level(0).r, 0, 0, 1), W, H), share = new Float32Array(W * H), pos = coat.mesh.geometry.attributes.position, U = new Float32Array(2 * n);
    for (let i = 0; i < W * H; i++) { const x = Math.min(1, Math.max(0, (page[4 * i] - s0) / (s1 - s0))); share[i] = Math.min(1, 1.06 * x * x * (3 - 2 * x)); } for (const i of new Set(form)) { const [u, v] = coat.window(coat.cap, F[4 * i + 2], F[4 * i + 1]); U[2 * i] = u * W; U[2 * i + 1] = v * H; }

    const many = form.length / 3, least = new Float32Array(many).fill(1), most = new Float32Array(many), flat_ = new Uint8Array(many), seen = Array.from({ length: many }, () => [1e9, 1e9, -1e9, -1e9]), middle = (t, c) => (U[2 * form[3 * t] + c] + U[2 * form[3 * t + 1] + c] + U[2 * form[3 * t + 2] + c]) / 3; let best = form[0], bestOf = -1;
    for (let t = 0; t < many; t++) {
        if (!(t & 63) && due()) yield; const [i, j, k] = [2 * form[3 * t], 2 * form[3 * t + 1], 2 * form[3 * t + 2]], see = (x, y) => { const s = share[Math.min(H - 1, Math.max(0, Math.floor(y))) * W + Math.min(W - 1, Math.max(0, Math.floor(x)))]; if (s < least[t]) least[t] = s; if (s > most[t]) most[t] = s; if (s > 0.05) { const b = seen[t]; b[0] = Math.min(b[0], x); b[1] = Math.min(b[1], y); b[2] = Math.max(b[2], x); b[3] = Math.max(b[3], y); } }, ax = U[i], ay = U[i + 1], bx = U[j] - ax, by = U[j + 1] - ay, cx = U[k] - ax, cy = U[k + 1] - ay, det = bx * cy - by * cx; see(ax + (bx + cx) / 3, ay + (by + cy) / 3); for (const [p, q] of [[0.05, 0.05], [0.9, 0.05], [0.05, 0.9]]) see(ax + p * bx + q * cx, ay + p * by + q * cy);

        flat_[t] = Math.abs(det) < 1; if (flat_[t]) { const x = middle(t, 0), y = middle(t, 1); for (let d = -1.5; d < 2; d++) { see(x + d, y); see(x, y + d); } }
        if (Math.abs(det) > 1e-6) for (let y = Math.floor(ay + Math.min(0, by, cy)); y <= ay + Math.max(0, by, cy); y++) for (let x = Math.floor(ax + Math.min(0, bx, cx)); x <= ax + Math.max(0, bx, cx); x++) { const dx = x + 0.5 - ax, dy = y + 0.5 - ay, p = (dx * cy - dy * cx) / det, q = (bx * dy - by * dx) / det; if (p >= 0 && q >= 0 && p + q <= 1) see(x, y); } if (least[t] + most[t] > bestOf) { bestOf = least[t] + most[t]; best = form[3 * t]; }
    }
    const alive = (t) => most[t] > (flat_[t] ? 0.35 : 0.05), full = (t) => flat_[t] || least[t] > 0.9;

    const up = Int32Array.from({ length: n }, (_, i) => i), root = (i) => { while (up[i] !== i) { up[i] = up[up[i]]; i = up[i]; } return i; }; for (let t = 0; t < many; t++) for (const c of [1, 2]) up[root(form[3 * t + c])] = root(form[3 * t]);
    const edges = (list) => { const lo = [1e9, 1e9], hi = [-1e9, -1e9]; for (const t of list) for (let c = 0; c < 6; c++) { const v = U[2 * form[3 * t + (c >> 1)] + (c & 1)]; if (v < lo[c & 1]) lo[c & 1] = v; if (v > hi[c & 1]) hi[c & 1] = v; } return { lo, hi }; }, pieces = new Map(), windows = []; for (let t = 0; t < many; t++) { const k = root(form[3 * t]); if (!pieces.has(k)) pieces.set(k, []); pieces.get(k).push(t); }
    for (const list of [...pieces.values()].map((t) => ({ t, ...edges(t) })).sort((p, q) => (q.hi[0] - q.lo[0]) * (q.hi[1] - q.lo[1]) - (p.hi[0] - p.lo[0]) * (p.hi[1] - p.lo[1]))) { const w = windows.find((x) => Math.abs(x.lo[0] - list.lo[0]) < 3 && Math.abs(x.hi[0] - list.hi[0]) < 3 && list.lo[1] > x.lo[1] - 3 && list.hi[1] < x.hi[1] + 3); if (w) w.pieces.push(list); else windows.push({ ...list, pieces: [list] }); }

    const metric = (list) => { let A = 0, su = 0, sv = 0, qu = 0, qv = 0; for (const t of list) { const [i, j, k] = [form[3 * t], form[3 * t + 1], form[3 * t + 2]], bx = U[2 * j] - U[2 * i], by = U[2 * j + 1] - U[2 * i + 1], cx = U[2 * k] - U[2 * i], cy = U[2 * k + 1] - U[2 * i + 1], det = Math.abs(bx * cy - by * cx); if (det < 1e-3) continue; const B = [0, 1, 2].map((c) => pos.getComponent(j, c) - pos.getComponent(i, c)), C = [0, 1, 2].map((c) => pos.getComponent(k, c) - pos.getComponent(i, c)), b = R[4 * j + 2] - R[4 * i + 2], c = R[4 * k + 2] - R[4 * i + 2]; A += det; su += Math.hypot(...B.map((v, x) => v * cy - C[x] * by)); sv += Math.hypot(...B.map((v, x) => C[x] * bx - v * cx)); qu += Math.abs(b * cy - c * by); qv += Math.abs(c * bx - b * cx); } if (!A) return { su: 0.1, sv: 0.1, along: -1 }; su /= A; sv /= A; const x = qu / (su || 1), y = qv / (sv || 1); return { su: 1000 * su, sv: 1000 * sv, along: y > 2 * x ? 1 : x > 2 * y ? 0 : -1 }; };
    const charts = [], whole = []; for (const w of windows) {
        if (w.pieces.length > 1) { const use = w.pieces.flatMap((p) => p.t.filter((t) => alive(t) && !flat_[t])), draw = new Set(w.pieces[0].t); if (use.some((t) => draw.has(t))) charts.push({ use, draw, m: metric(w.pieces[0].t) }); continue; }
        const { t: list, lo } = w.pieces[0], m = metric(list), cells = new Map(); for (const t of list) { if (!alive(t)) continue; if (full(t)) { whole.push(form[3 * t], form[3 * t + 1], form[3 * t + 2]); continue; } const k = `${Math.floor((middle(t, 0) - lo[0]) * m.su / 45)} ${Math.floor((middle(t, 1) - lo[1]) * m.sv / 90)}`; if (!cells.has(k)) cells.set(k, []); cells.get(k).push(t); } for (const use of cells.values()) charts.push({ use, draw: new Set(use), m });
    }
    if (!charts.length) return { whole, best, rims: null };

    const high = form.reduce((m, i) => Math.max(m, pos.getY(i)), -1e9), front = form.reduce((m, i) => (high - pos.getY(i) < 0.16 ? Math.max(m, pos.getZ(i)) : m), -1e9), GAP = 5; for (const c of charts) {
        const b = c.use.reduce((q, t) => { const x = seen[t]; return [Math.min(q[0], x[0]), Math.min(q[1], x[1]), Math.max(q[2], x[2]), Math.max(q[3], x[3])]; }, [1e9, 1e9, -1e9, -1e9]), e = edges(c.use); c.lo = [Math.max(e.lo[0], b[0] - 2), Math.max(e.lo[1], b[1] - 2)]; c.hi = [Math.min(e.hi[0], b[2] + 2), Math.min(e.hi[1], b[3] + 2)]; const [dx, dy] = c.m.along < 0 ? [0.2, 0.2] : c.m.along ? [0.1, 0.4] : [0.4, 0.1], du = Math.max(1, c.hi[0] - c.lo[0]), dv = Math.max(1, c.hi[1] - c.lo[1]);
        const before = c.use.every((t) => [0, 1, 2].every((k) => { const i = form[3 * t + k]; return high - pos.getY(i) < 0.18 && pos.getZ(i) > front - 0.06; })) ? 1.7 : 1; c.wide = [du, dv]; c.size = [Math.min(3 * du, before * du * c.m.su / dx), Math.min(3 * dv, before * dv * c.m.sv / dy)];
    } charts.sort((p, q) => q.size[1] - p.size[1]);
    let fine = 1, end = 0; const place = () => { let x = GAP, y = GAP, row = 0; for (const c of charts) { const w = Math.ceil(c.size[0] * fine) + GAP, h = Math.ceil(c.size[1] * fine) + GAP; if (x + w > maps) { x = GAP; y += row; row = 0; } if (x + w > maps || y + h > maps) return false; c.at = [x, y]; x += w; row = Math.max(row, h); } end = y + row; return true; }; while (!place()) fine *= 0.96; const h = [maps / 4, maps / 2, maps].find((x) => x >= end) ?? maps;

    const within = (t, c) => { let out = [0, 1, 2].map((k) => { const i = form[3 * t + k]; return { p: [U[2 * i], U[2 * i + 1]], name: String(i), of: new Map([[i, 1]]) }; }); for (const [x, sign, line] of [[0, 1, c.lo[0]], [0, -1, c.hi[0]], [1, 1, c.lo[1]], [1, -1, c.hi[1]]]) { const was = out; out = []; was.forEach((a, k) => { const b = was[(k + 1) % was.length], da = sign * (a.p[x] - line), db = sign * (b.p[x] - line); if (da >= 0) out.push(a); if ((da >= 0) !== (db >= 0)) { const s = da / (da - db), of = new Map(); for (const [q, r] of [[a, 1 - s], [b, s]]) for (const [i, w] of q.of) of.set(i, (of.get(i) || 0) + r * w); out.push({ p: a.p.map((v, d) => v + s * (b.p[d] - v)), name: `(${[a.name, b.name].sort().join()})${x}${sign}`, of }); } }); } return out; };
    const ids = [], by = [], uv = [], index = [], draw = []; for (const c of charts) { const to = new Map(), at = (q) => { if (!to.has(q.name)) { to.set(q.name, uv.length / 2); const l = [...q.of]; for (let k = 0; k < 3; k++) { ids.push((l[k] ?? l[0])[0]); by.push(l[k]?.[1] ?? 0); } uv.push((c.at[0] + (q.p[0] - c.lo[0]) * c.size[0] * fine / c.wide[0]) / maps, (c.at[1] + (q.p[1] - c.lo[1]) * c.size[1] * fine / c.wide[1]) / h); } return to.get(q.name); }; for (const t of c.use) { const q = within(t, c).map(at); for (let k = 1; k + 1 < q.length; k++) { if (q[0] === q[k] || q[k] === q[k + 1] || q[0] === q[k + 1]) continue; index.push(q[0], q[k], q[k + 1]); if (c.draw.has(t)) draw.push(q[0], q[k], q[k + 1]); } } }
    return { whole, best, rims: { ids: Uint32Array.from(ids), by: Float32Array.from(by), uv: Float32Array.from(uv), index, draw, w: maps, h, fine } };
}

function* together(coat, P, N) {
    const { form } = coat; let high = -1e9, front = -1e9; for (const i of form) high = Math.max(high, P[3 * i + 1]); for (const i of form) if (high - P[3 * i + 1] < 0.16) front = Math.max(front, P[3 * i + 2]); const here = (i, by = 0) => high - P[3 * i + 1] < 0.17 + by && P[3 * i + 2] > front - 0.055 - by, T = [], up = new Map(), beside = new Map(), edge = new Float64Array(9);
    for (let t = 0; t < form.length; t += 3) { const c = [form[t], form[t + 1], form[t + 2]]; if (c.some((i) => here(i, 0.02))) T.push(c); for (let k = 0; k < 3; k++) { if (!here(c[k])) continue; if (!beside.has(c[k])) beside.set(c[k], new Set()); beside.get(c[k]).add(c[(k + 1) % 3]).add(c[(k + 2) % 3]); } }

    const low = (i) => { const x = Math.min(1, Math.max(0, (high - P[3 * i + 1] - 0.04) / 0.03)); return x * x * (3 - 2 * x); }, E = new Float64Array(9 * T.length); T.forEach(([a, b, c], t) => { for (let d = 0; d < 3; d++) { E[9 * t + d] = P[3 * a + d]; E[9 * t + 3 + d] = P[3 * b + d] - P[3 * a + d]; E[9 * t + 6 + d] = P[3 * c + d] - P[3 * a + d]; } });
    for (const i of beside.keys()) {
        if (due()) yield;
        const l = Math.hypot(N[3 * i], N[3 * i + 1], N[3 * i + 2]) || 1, x = N[3 * i] / l, y = N[3 * i + 1] / l, z = N[3 * i + 2] / l; let far = 0, many = 0; for (let t = 0; t < T.length; t++) {
            if (T[t][0] === i || T[t][1] === i || T[t][2] === i) continue; for (let d = 0; d < 9; d++) edge[d] = E[9 * t + d]; const [ax, ay, az, ux, uy, uz, vx, vy, vz] = edge, hx = y * vz - z * vy, hy = z * vx - x * vz, hz = x * vy - y * vx, det = ux * hx + uy * hy + uz * hz; if (Math.abs(det) < 1e-14) continue; const sx = P[3 * i] - ax, sy = P[3 * i + 1] - ay, sz = P[3 * i + 2] - az, u = (sx * hx + sy * hy + sz * hz) / det; if (u < -1e-3 || u > 1.001) continue; const qx = sy * uz - sz * uy, qy = sz * ux - sx * uz, qz = sx * uy - sy * ux, v = (x * qx + y * qy + z * qz) / det; if (v < -1e-3 || u + v > 1.001) continue; const w = (vx * qx + vy * qy + vz * qz) / det; if (w > 4e-4 && w < 0.009) { many++; far = Math.max(far, w); }
        } if (many) up.set(i, Math.max(0, far - 4e-4 * many) * low(i));
    }

    const out = new Map(up); for (let turn = 0; turn < 6; turn++) for (const [i, l] of beside) { if (up.has(i)) continue; let s = 0; for (const k of l) s += out.get(k) ?? 0; out.set(i, s / l.size); } for (const [i, d_] of out) { const d = up.has(i) ? d_ : Math.min(d_, 0.009 * low(i)), l = Math.hypot(N[3 * i], N[3 * i + 1], N[3 * i + 2]) || 1; for (let c = 0; c < 3; c++) P[3 * i + c] += d * N[3 * i + c] / l; }
}

function between({ ids, by }, { P, N, hold: { J, W }, shapes = [] }) {
    const n = ids.length / 3, mix = (a) => { const o = new Float32Array(3 * n); for (let v = 0; v < n; v++) for (let k = 0; k < 3; k++) { const w = by[3 * v + k]; if (w) for (let c = 0; c < 3; c++) o[3 * v + c] += w * a[3 * ids[3 * v + k] + c]; } return o; }, j = new Uint16Array(4 * n), w = new Uint16Array(4 * n), m = new Map();
    for (let v = 0; v < n; v++) { m.clear(); for (let k = 0; k < 3; k++) { const b = by[3 * v + k], i = 4 * ids[3 * v + k]; if (b) for (let c = 0; c < 4; c++) if (W[i + c]) m.set(J[i + c], (m.get(J[i + c]) || 0) + b * W[i + c]); } four(m, j, w, v); } return { P: mix(P), N: mix(N), hold: { J: j, W: w }, shapes: shapes.map(({ name, dP, dN }) => ({ name, dP: mix(dP), dN: mix(dN) })), src: Int32Array.from({ length: n }, (_, v) => (by[3 * v] > 0.9999 ? ids[3 * v] : -1)) };
}

function* coils(bench, coat, lo, hi, w, h) {
    const T = globalThis.THREE, S = coat.mesh.userData.coatSources, at = T.vec2(lo[0], lo[1]).add(T.uv().mul(T.vec2(hi[0] - lo[0], hi[1] - lo[1]))), q = yield* bench.whole(T.vec4(T.texture(S.attributes ?? S.src.emissiveMap, at).level(0).ba, T.texture(S.src.map, at).level(0).r, 1), w, h), out = new Float32Array(4 * w * h);
    for (let i = 0; i < w * h; i++) { if (!(i & 16383) && due()) yield; leaning(q, 4 * i, out); } return out;
}

function leaning(q, o, out) { const b0 = Math.max(-1, Math.min(1, (255 * q[o] - 127.5) / 127.5)), a = Math.max(-1, Math.min(1, (255 * q[o + 1] - 127.5) / 127.5)), s = Math.sqrt(Math.max(0, 1 - a * a - b0 * b0)), b = PLAIN.COIL * b0, l = Math.hypot(a * b, s * b, 1 - b * b) || 1, c = Math.min(1, Math.max(0, q[o + 2])); out[o] = -c * a * b / l; out[o + 1] = c * s * b / l; out[o + 2] = c * (1 - b * b) / l + 1 - c; out[o + 3] = 1; }

function* ropes(bench, coat, g, w, h) {
    const T = globalThis.THREE, S = coat.mesh.userData.coatSources, [x, y, rw, rh] = coat.flow.rect, target = bench.target(w, h), o = standIn(coat.mesh, bench.text(`ropes ${coat.mesh.uuid}`, () => { const q = T.vec2(T.attribute(coat.at.f, 'vec4').x, T.attribute(coat.at.r, 'vec4').z).fract(), a = T.texture(S.attributes ?? S.src.emissiveMap, T.vec2(x, y).add(q.mul(T.vec2(rw, rh)))).level(0); return flat(null, onChart(T.attribute('fileSpot', 'vec2')), T.vec4(T.mix(T.float(0.5), a.b, T.step(q.x, T.float(Number(coat.flow.slope)))), a.a, 1, 1)); }), g.index, { joints: g.joints, attributes: g.attributes, shapes: null });
    bench.mine.push(o); yield* bench.ready(target, bench.far, [o]); bench.draw(target, bench.far, [o]); const q = yield* bench.read(target), out = new Float32Array(4 * w * h); for (let i = 0; i < w * h; i++) { if (!(i & 16383) && due()) yield; if (q[4 * i + 3] > 0) leaning(q, 4 * i, out); } return out;
}

const LOTS = [0.108, 0.3655, 0.6229, 0.8803];

const greying = (coat) => (coat.ctl.uniforms?.grey?.value ?? 0) > 0.02, lotsOf = (coat) => (greying(coat) ? [LOTS[2]] : LOTS);

function* typical(bench, coat, joints) {
    const T = globalThis.THREE, { R, mesh, ctl } = coat, ids = [...new Set([...coat.cards, ...coat.form, ...coat.flat])], ask = bench.tints(mesh, joints.still(mesh), T.vec4(inEvenLight(mesh.material, coat.sort), 1)), sum = new Map(); let all = 0, many = 0, best = null; const got = [];
    const eye = bench.lens(ask.high); yield* ask.ready(eye); for (let k = 0; k < 4; k++) { const back = calm(ctl, k); try { ask.draw(eye); } finally { back(); } got.push(yield* ask.read()); } const light = (i) => { let s = 0, n = 0; for (const a of got) { const x = (a[4 * i] + a[4 * i + 1] + a[4 * i + 2]) / 3; if (a[4 * i + 3] > 0.5 && Number.isFinite(x)) { s += x; n++; } } return n ? s / n : null; };
    for (const i of ids) { const l = light(i); if (l === null) continue; const k = `${Math.floor(12 * R[4 * i])} ${Math.floor(12 * R[4 * i + 1])}`; if (!sum.has(k)) sum.set(k, { l: 0, n: 0, x: 0, y: 0, of: [] }); const c = sum.get(k); c.l += l; c.n++; c.x += R[4 * i]; c.y += R[4 * i + 1]; c.of.push(i); all += l; many++; } if (!many) return [R[4 * ids[0]], R[4 * ids[0] + 1]];
    for (const c of sum.values()) { if (c.n < 0.01 * many) continue; const off = Math.abs(c.l / c.n - all / many); if (!best || off < best.off) best = { off, c }; } const c = best?.c ?? [...sum.values()][0], x = c.x / c.n, y = c.y / c.n, i = c.of.reduce((p, q) => (Math.hypot(R[4 * q] - x, R[4 * q + 1] - y) < Math.hypot(R[4 * p] - x, R[4 * p + 1] - y) ? q : p)); return [R[4 * i], R[4 * i + 1]];
}

function* tonesOf(bench, coat, joints, list, turns = 8) {
    const [cw, ch] = [6, 14], cols = Math.min(170, list.length), w = cols * cw, h = Math.ceil(list.length / cols) * ch, sum = bench.target(w, h), g = coat.strips(list.map(({ of, fill }, k) => ({ of, fill: (side, down, m) => [...fill(side, down, m), [((k % cols) + 0.5 * side + 0.5) * cw / w, (Math.floor(k / cols) + down) * ch / h]] })), joints, 2);
    const o = standIn(coat.mesh, shownOnSheet(bench, coat), g.index, { joints: g.joints, attributes: g.attributes, shapes: null }), eye = bench.lens(h); bench.mine.push(o); yield* bench.ready(sum, eye, [o]);
    for (let k = 0; k < turns; k++) { const back = calm(coat.ctl, k); try { bench.draw(sum, eye, [o], k === 0); } finally { back(); } if (due()) yield; }
    const a = yield* bench.read(sum), out = new Float32Array(3 * list.length); for (let k = 0; k < list.length; k++) { const s = [0, 0, 0, 0], x0 = (k % cols) * cw, y0 = Math.floor(k / cols) * ch; for (let y = y0; y < y0 + ch; y++) for (let x = x0; x < x0 + cw; x++) for (let c = 0; c < 4; c++) s[c] += a[4 * (y * w + x) + c]; if (s[3] > 0) for (let c = 0; c < 3; c++) out[3 * k + c] = s[c] / s[3]; } return out;
}

function* tinted(n, strips, tones, picture, grey = false) {

    if (grey) { const l = (a, k = 0) => 0.2126 * a[3 * k] + 0.7152 * a[3 * k + 1] + 0.0722 * a[3 * k + 2]; tones = Float32Array.from(tones, (_, i) => { const k = Math.floor(i / 3), s = l(strips[k].was); return s > 0 ? strips[k].was[i % 3] * l(tones, k) / s : 0; }); }
    const by = strips.map((s, k) => [0, 1, 2].map((c) => (tones[3 * k + c] > 0 && s.was[c] > 0 ? tones[3 * k + c] / s.was[c] : 0))), all = strips.reduce((m, s, k) => m + (by[k][0] ? s.ids.length : 0), 0); if (!all) return null; const mean = [0, 1, 2].map((c) => strips.reduce((m, s, k) => m + by[k][c] * s.ids.length, 0) / all), far = strips.reduce((m, s, k) => m + (by[k][0] ? Math.abs(by[k][1] / mean[1] - 1) * s.ids.length : 0), 0) / all;

    const even = far < 0.06 && strips.map((s, k) => (by[k][0] ? Math.abs(by[k][1] / mean[1] - 1) : 0)).sort((a, b) => a - b)[Math.floor(0.95 * (strips.length - 1))] < 0.08, top = even ? mean : [0, 1, 2].map((c) => { const l = by.map((b, k) => [b[c], strips[k].ids.length]).filter(([x]) => x > 0).sort((a, b) => a[0] - b[0]); let m = 0; for (const [x, many] of l) { m += many; if (m >= 0.9 * all) return x; } return l.at(-1)[0]; });
    let bright = 0; for (let i = 0; i < picture.length; i += 4) if (!(i & 131071) && due()) yield; else if (picture[i + 3] > 0.5) bright = Math.max(bright, picture[i] / picture[i + 3] * top[0], picture[i + 1] / picture[i + 3] * top[1], picture[i + 2] / picture[i + 3] * top[2]); const k_ = bright > 0.95 ? 0.95 / bright : 1; yield* times(picture, top.map((x) => x * k_)); if (even) return null;
    const tint = new Float32Array(4 * n).fill(1); strips.forEach((s, k) => { const t = by[k][0] ? by[k].map((x, c) => Math.min(1, x / (top[c] * k_))) : mean.map((x, c) => Math.min(1, x / (top[c] * k_))); for (const i of s.ids) for (let c = 0; c < 3; c++) tint[4 * i + c] = t[c]; }); return tint;
}

export function* coatParts(bench, coat, joints, maps, name) {
    const { F, R, a, n } = coat, size = a.size ?? [1024, 1024], out = [], root = yield* typical(bench, coat, joints), fit = (w, h) => { const k = Math.min(1, maps / Math.max(w, h)); return [Math.max(4, Math.round(w * k)), Math.max(4, Math.round(h * k))]; };
    if (coat.cards.length) {
        const by = new Map(); for (const i of new Set(coat.cards)) { const e = coat.entry[i]; if (!by.has(e)) by.set(e, []); by.get(e).push(i); } let lo = [9, 9], hi = [-9, -9]; for (const e of by.keys()) for (const s of [-1, 1]) for (const h of [0, 1]) coat.window(e, s, h).forEach((v, c) => { lo[c] = Math.min(lo[c], v); hi[c] = Math.max(hi[c], v); }); const edge = [4 / size[0], 4 / size[1]]; lo = lo.map((v, c) => v - edge[c]); hi = hi.map((v, c) => v + edge[c]);

        const all = pieces(coat.cards).lists.map((ids) => ({ ids, e: coat.entry[ids[0]], g: 0 })), tones = yield* tonesOf(bench, coat, joints, all.map(({ ids }) => ({ of: ids, fill: (side, down, m) => [[F[4 * ids[0]], down, side, m[coat.at.f][3]], [R[4 * ids[0]], R[4 * ids[0] + 1], m[coat.at.r][2], R[4 * ids[0] + 3]]] })));

        const light = (k) => 0.2126 * tones[3 * k] + 0.7152 * tones[3 * k + 1] + 0.0722 * tones[3 * k + 2], order = all.map((_, k) => k).filter((k) => light(k) > 0).sort((a, b) => light(a) - light(b)), grades = name !== 'brows' && !a.flow && greying(coat) && order.length > 40 ? 4 : 1, wide = (hi[0] - lo[0]) * size[0], tall = (hi[1] - lo[1]) * size[1], [cols, rows_] = grades > 1 ? [[1, 4], [2, 2], [4, 1]].sort((p, q) => Math.max(p[0] * wide, p[1] * tall) - Math.max(q[0] * wide, q[1] * tall))[0] : [1, 1], pick = Array.from({ length: grades }, (_, g) => order[Math.floor((g + 0.5) / grades * order.length)]), roots = grades > 1 ? pick.map((k) => [R[4 * all[k].ids[0]], R[4 * all[k].ids[0] + 1]]) : [root];
        if (grades > 1) all.forEach((q, k) => { const off = (g) => Math.abs(Math.log(Math.max(1e-4, light(k)) / light(pick[g]))); for (let g = 1; g < grades; g++) if (off(g) < off(q.g)) q.g = g; });
        const on = ([x, y], g = 0) => [(g % cols + (x - lo[0]) / (hi[0] - lo[0])) / cols, (Math.floor(g / cols) + (y - lo[1]) / (hi[1] - lo[1])) / rows_], [w, h] = fit(cols * wide, rows_ * tall), uv = new Float32Array(2 * n); for (const { ids, e, g } of all) for (const i of ids) uv.set(on(coat.window(e, F[4 * i + 2], F[4 * i + 1]), g), 2 * i);
        const sets = lotsOf(coat).map((lot) => coat.strips([...by].flatMap(([e, of]) => roots.map((its, g) => ({ of, fill: (side, down, m) => [[lot, down, side, m[coat.at.f][3]], [its[0], its[1], m[coat.at.r][2], (R[4 * of[0] + 3] >= coat.matte - 0.5 ? coat.matte : 0) + e], on(coat.window(e, side, down), g)] }))), joints)), picture = yield* hairSheet(bench, coat, sets, w, h);

        const mean = new Map(), toneOf = (e, g) => { const k = `${e} ${g}`; if (!mean.has(k)) { const q = [[-1, 0], [1, 1]].map(([side, h]) => on(coat.window(e, side, h), g)), x = [0, 1].map((c) => q.map((v) => v[c]).sort((a, b) => a - b)), s = [0, 0, 0, 0]; for (let y = Math.max(0, Math.floor(x[1][0] * h)); y < Math.min(h, Math.ceil(x[1][1] * h)); y++) for (let u = Math.max(0, Math.floor(x[0][0] * w)); u < Math.min(w, Math.ceil(x[0][1] * w)); u++) for (let c = 0; c < 4; c++) s[c] += picture[4 * (y * w + u) + c]; mean.set(k, s.slice(0, 3).map((v) => v / (s[3] || 1))); } return mean.get(k); }; for (const q of all) q.was = toneOf(q.e, q.g);
        const tint = yield* tinted(n, all, tones, picture, greying(coat)); out.push({ name: `${name}_cards`, index: coat.cards, uv, tint, picture, w, h, round: false, bumps: a.flow ? yield* coils(bench, coat, lo, hi, w, h) : null });
    }
    if (coat.flat.length) {

        const ids = [...new Set(coat.flat)], no = new Map(ids.map((i, k) => [i, k])), t = a.tiles.at(-1), [w, h] = fit(t[2] * size[0], t[3] * size[1]), uv = new Float32Array(2 * n), at = (i) => [0.5 * F[4 * i + 2] + 0.5, F[4 * i + 1]]; for (const i of ids) uv.set(at(i), 2 * i);
        const own = coat.cut({ ids: ids.flatMap((i) => [i, i, i]), by: ids.flatMap(() => [1, 0, 0]), uv: ids.flatMap(at), draw: coat.flat.map((i) => no.get(i)) }, joints); out.push({ name: `${name}_form`, index: coat.flat, uv, picture: yield* hairSheet(bench, coat, [own], w, h, { rim: true }), w, h, round: false });
    }
    if (coat.form.length) {
        const { whole, best, rims } = yield* dealt(bench, coat, maps);
        if (whole.length) {
            const ids = [...new Set(whole)], [, , rw, rh] = coat.flow.rect, [w, h] = fit(rw * size[0], rh * size[1]), uv = new Float32Array(2 * n); for (const i of ids) { uv[2 * i] = F[4 * i]; uv[2 * i + 1] = R[4 * i + 2]; }
            const patch = coat.strips([{ of: ids, fill: (side, down, m) => [[0.5 * side + 0.5, F[4 * best + 1], F[4 * best + 2], F[4 * best + 3]], [root[0], root[1], down, coat.cap], [0.5 * side + 0.5, down]] }], joints), picture = yield* hairSheet(bench, coat, [patch], w, h), s = [0, 0, 0, 0]; for (let i = 0; i < picture.length; i++) s[i % 4] += picture[i];

            const was = s.slice(0, 3).map((v) => v / (s[3] || 1)), tones = yield* tonesOf(bench, coat, joints, ids.map((i) => ({ of: [i], fill: (side, down) => [[0.5 * side + 0.5, F[4 * i + 1], F[4 * i + 2], F[4 * i + 3]], [R[4 * i], R[4 * i + 1], down, coat.cap]] }))), tint = yield* tinted(n, ids.map((i) => ({ ids: [i], was })), tones, picture, greying(coat)); out.push({ name: `${name}_form`, index: whole, uv, tint, picture, w, h, round: true, bumps: coat.flow.slope ? yield* ropes(bench, coat, patch, w, h) : null });
        }
        if (rims) { const g = coat.cut(rims, joints); out.push({ name: `${name}_ends`, rims, index: rims.index, uv: rims.uv, picture: yield* hairSheet(bench, coat, [g], rims.w, rims.h, { rim: true }), w: rims.w, h: rims.h, round: false, fine: rims.fine, bumps: coat.flow.slope ? yield* ropes(bench, coat, g, rims.w, rims.h) : null }); }
    }
    return out;
}

function hairChains(h, joints, stand) {
    const c = h.coatCtl, sp = c?.springs, mesh = c?.meshes?.[0]; if (!sp || !mesh) return null; const T = globalThis.THREE, of = new Map(joints.of), chains = [], head = joints.no('head'), bones = mesh.skeleton.bones, home = new T.Matrix4().makeTranslation(...joints.list[head].at).multiply(new T.Matrix4().copy(joints.list[head].bone.matrixWorld).invert()), V = () => new T.Vector3();
    for (const G of sp.groups) for (let j = 0; j < G.g.cols; j++) {
        const row = (k) => G.bones[G.idx(j, k)], first = Array.from({ length: G.g.rows }, (_, k) => k).find((k) => row(k)); if (first === undefined) continue; const at = (k) => (stand.stands ? V().setFromMatrixPosition(row(k).matrixWorld).applyMatrix4(home) : V().setFromMatrixPosition(joints.at(mesh, bones.indexOf(row(k))))), chain = []; let up = head;
        for (let k = Math.max(0, first - 1); k < G.g.rows; k++) { const b = row(k); if (!b && k >= first) break; const p = b ? at(k) : at(first).add(V().fromArray(G.rest, 3 * G.idx(j, k)).sub(V().fromArray(G.rest, 3 * G.idx(j, first)))); up = joints.add(`hair_${G.g.name}_c${String(j).padStart(2, '0')}_r${k}`, up, p.toArray()); chain.push(up); if (b) of.set(b, up); } chains.push({ name: `hair ${G.g.name} ${j}`, joints: chain });
    } return { of, chains };
}

function bodiesFor(joints, stand, all, strands, near) {
    const T = globalThis.THREE, V = (x, y, z) => new T.Vector3(x, y, z), J = (n) => V(...joints.list[joints.no(n)].at), q = V(), v = V(), out = [], line = (p, a, b) => { q.subVectors(b, a); const t = Math.min(1, Math.max(0, ((p.x - a.x) * q.x + (p.y - a.y) * q.y + (p.z - a.z) * q.z) / (q.lengthSq() || 1))); return p.distanceTo(q.multiplyScalar(t).add(a)); };

    const put = (joint, a, b, share, keep) => { const M = new T.Matrix4().copy(stand.now[joints.no(joint)]).invert(), d = []; for (let i = 0; i < all.length; i += 3) { v.fromArray(all, i).applyMatrix4(M); if (keep(v)) d.push(line(v, a, b)); } if (!d.length) return; d.sort((x, y) => x - y); let r = d[Math.floor(share * (d.length - 1))]; for (const s of strands) r = Math.min(r, line(v.copy(s).applyMatrix4(M), a, b) - near - 0.001); if (r > 0.015) out.push({ joint, a: a.clone().sub(J(joint)), b: b === a ? null : b.clone().sub(J(joint)), r }); };
    const head = J('head'), eyes = J('eye_L').add(J('eye_R')).multiplyScalar(0.5), top = V(0, head.y + 0.115, head.z + 0.005), low = V(0, head.y + 0.03, eyes.z - 0.055), n1 = J('neck_01'), c = J('spine_05'); put('head', top, top, 0.12, (p) => p.y > eyes.y + 0.02 && Math.abs(p.x) < 0.12 && p.z < eyes.z + 0.04); put('head', low, low, 0.10, (p) => p.y > head.y - 0.03 && p.y < eyes.y && Math.abs(p.x) < 0.1);
    put('neck_01', n1, head, 0.35, (p) => p.y > n1.y + 0.02 && p.y < head.y - 0.01 && Math.abs(p.x) < 0.09); for (const s of ['L', 'R']) { const a = J('clavicle_' + s), b = J('upperarm_' + s), x = Math.sign(b.x); for (const t of [0.22, 0.45, 0.68, 0.92]) { const m = a.clone().lerp(b, t); put('clavicle_' + s, m, m, 0.35, (p) => Math.abs(p.x - m.x) < 0.018 && p.x * x > 0.02 && p.y > m.y); } }
    put('spine_05', V(0, c.y - 0.02, c.z + 0.045), V(0, c.y - 0.16, c.z + 0.04), 0.2, (p) => p.y < c.y + 0.03 && p.y > c.y - 0.2 && Math.abs(p.x) < 0.05 && p.z > c.z); return out;
}

function* lay(book, skin, part) {

    const { P, N, lists, hold, uv, tint, shapes = [] } = part, many = P.length / 3, hair = part.kind === 'strands', F = part.relief ? frames(P, N, uv, hair ? lists[0].index : Uint32Array.from(lists.flatMap((l) => Array.from(l.index)))) : null, turns = F && hair ? new Int8Array(many).fill(1) : null, to = new Int32Array((F ? 2 : 1) * many).fill(-1), own = [], turned = []; let first = 0; if (turns) lists[0].index.forEach((i, c) => { turns[i] = F.hand[Math.floor(c / 3)]; });
    const corners = lists.map(({ index }) => { const out = new Uint32Array(index.length); for (let c = 0; c < index.length; c++) { const i = index[c], hand = turns ? turns[i] : F ? F.hand[first + Math.floor(c / 3)] : 1, k = hand < 0 && F.both.has(i) ? i + many : i; if (to[k] < 0) { to[k] = own.length; own.push(i); turned.push(hand); } out[c] = to[k]; } first += index.length / 3; return out; }), n = own.length, some = (a, k) => { const o = new a.constructor(k * n); for (let v = 0; v < n; v++) for (let c = 0; c < k; c++) o[k * v + c] = a[k * own[v] + c]; return o; };
    if (due()) yield; const nrm = straight(some(N, 3)), J = some(hold.J, 4), top = J.reduce((a, b) => Math.max(a, b), 0);

    const out = lists.some((l) => l.off) ? outward(P, lists[0].index) : null, known = new Map(), moved = (off) => { if (!known.has(off)) { const q = some(P, 3); for (let v = 0; v < n; v++) for (let c = 0; c < 3; c++) q[3 * v + c] += off * out[3 * own[v] + c]; known.set(off, book.rows(q, 'VEC3', { target: POINTS, bounds: true })); } return known.get(off); }, at = { ...(!out && { POSITION: book.rows(some(P, 3), 'VEC3', { target: POINTS, bounds: true }) }), NORMAL: book.rows(nrm, 'VEC3', { target: POINTS }), JOINTS_0: book.rows(top < 256 ? Uint8Array.from(J) : J, 'VEC4', { target: POINTS }), WEIGHTS_0: book.rows(some(hold.W, 4), 'VEC4', { target: POINTS, normalized: true }) };
    if (F) { const a = new Float32Array(4 * n); own.forEach((i, v) => { const W = F.way[turned[v] > 0 ? 0 : 1]; for (let c = 0; c < 3; c++) a[4 * v + c] = W[3 * i + c]; a[4 * v + 3] = turned[v]; }); at.TANGENT = book.rows(a, 'VEC4', { target: POINTS }); }
    if (uv) at.TEXCOORD_0 = book.rows(some(uv, 2), 'VEC2', { target: POINTS }); const shades = (a) => book.rows(Uint16Array.from(some(a, 4), (x) => Math.max(0, Math.min(65535, Math.round(65535 * x)))), 'VEC4', { target: POINTS, normalized: true }); if (tint) at.COLOR_0 = shades(tint); const targets = [], kept = [];

    const few = (d, least, bounds) => { const ids = []; for (let v = 0; v < n; v++) { const o = 3 * own[v]; if (Math.hypot(d[o], d[o + 1], d[o + 2]) > least) ids.push(v); } const a = new Float32Array(3 * ids.length); ids.forEach((v, k) => { for (let c = 0; c < 3; c++) a[3 * k + c] = d[3 * own[v] + c]; }); return bounds && !ids.length ? null : book.few(n, ids, a, bounds); };
    for (const s of shapes) { if (due()) yield; const at_ = few(s.dP, 1e-5, true); if (at_ === null) continue; targets.push({ POSITION: at_, ...(part.kind !== 'lines' && { NORMAL: few(s.dN, 0.0175, false) }) }); kept.push(s.name); }
    const primitives = lists.map(({ material, off, tint: its }, i) => ({ attributes: out ? { POSITION: moved(off), ...at } : its ? { ...at, COLOR_0: shades(its) } : at, indices: i, material, ...(targets.length && { targets }) })).filter((p) => corners[p.indices].length), mesh = { name: part.name, primitives }; if (kept.length) { mesh.weights = kept.map(() => 0); mesh.extras = { targetNames: kept }; }
    for (const p of primitives) p.indices = book.rows((n > 65535 ? Uint32Array : Uint16Array).from(corners[p.indices]), 'SCALAR', { target: CORNERS }); const node = book.node({ name: part.name, mesh: book.j.meshes.push(mesh) - 1, skin }); book.j.scenes[0].nodes.push(node); return { node, shapes: kept, points: n, triangles: lists.reduce((s, l) => s + l.index.length / 3, 0), src: Int32Array.from(own, (i) => (part.src ? part.src[i] : i)) };
}

function pieces(index) {
    const up = new Map(), top = (i) => { while (up.get(i) !== i) { up.set(i, up.get(up.get(i))); i = up.get(i); } return i; }; for (const i of index) up.set(i, i); for (let t = 0; t < index.length; t += 3) for (const c of [1, 2]) up.set(top(index[t + c]), top(index[t]));
    const no = new Map(), of = new Map(), lists = []; for (const i of up.keys()) { const k = top(i); if (!no.has(k)) { no.set(k, lists.length); lists.push([]); } of.set(i, no.get(k)); lists[no.get(k)].push(i); } return { of, lists };
}

function asBuilt(ctl, { mesh, A }) {
    if (!ctl?.manifest?.form?.turn) return A; const T = globalThis.THREE, { f } = names(mesh.geometry), a = A[f], b = new Float32Array(4 * a.count); for (let i = 0; i < a.count; i++) { b[4 * i] = a.getX(i); b[4 * i + 1] = a.getY(i); b[4 * i + 2] = a.getZ(i); b[4 * i + 3] = Math.min(1, a.getW(i)); } return { ...A, [f]: new T.BufferAttribute(b, 4) };
}

function bushed(coat, { P, N, hold, index, uv, tint }, eyed) {
    const n = P.length / 3, turns = (i) => coat.F[4 * i + 3] > 1.001, thrice = (a) => { const b = new a.constructor(3 * a.length); for (let k = 0; k < 3; k++) b.set(a, k * a.length); return b; }, P3 = thrice(P), out = [], skip = new Set(); P3.set(eyed, 3 * n);
    for (const ids of pieces(index).lists) {
        if (!ids.some(turns)) continue; if (ids.some((i) => isLock(coat, i))) { if (!quarter(coat, eyed, ids, (i, m, s, q) => { for (let c = 0; c < 3; c++) P3[6 * n + 3 * i + c] = m[c] + q[c]; })) for (const i of ids) skip.add(i); continue; }

        const mid = [0, 1, 2].map((c) => ids.reduce((s, i) => s + P[3 * i + c], 0) / ids.length), o = [0, 1, 2].map((c) => ids.reduce((s, i) => s + N[3 * i + c], 0)), l = Math.hypot(...o) || 1, z = o[2] / l, f = [-z * o[0] / l, -z * o[1] / l, 1 - z * z], g = Math.hypot(...f); if (g < 0.2) { for (const i of ids) skip.add(i); continue; }
        for (const i of ids) { const r = Math.hypot(P[3 * i] - mid[0], P[3 * i + 1] - mid[1], P[3 * i + 2] - mid[2]) * Math.SQRT1_2, a = Math.sign(coat.F[4 * i + 2]) * r / g, b = (coat.F[4 * i + 1] > 0.5 ? 1 : -1) * r / l; for (let c = 0; c < 3; c++) P3[6 * n + 3 * i + c] = mid[c] + a * f[c] + b * o[c]; }
    }
    for (let t = 0; t < index.length; t += 3) { const [a, b, c] = [index[t], index[t + 1], index[t + 2]]; if (!isLock(coat, a)) out.push(a, b, c); if (turns(a)) { out.push(n + a, n + b, n + c); if (!skip.has(a)) out.push(2 * n + a, 2 * n + b, 2 * n + c); } }
    return { P: P3, N: thrice(N), hold: { J: thrice(hold.J), W: thrice(hold.W) }, index: out, uv: thrice(uv), tint: tint && thrice(tint), src: Int32Array.from({ length: 3 * n }, (_, i) => (i >= 2 * n ? -1 : i >= n ? i - n : turns(i) ? -1 : i)), shapes: [] };
}
const isLock = (coat, i) => { const w = coat.F[4 * i + 3]; return !!coat.man.form?.turn && w > 1.001 && w <= 2.5; };

function quarter(coat, P, ids, each) {
    const rows = new Map(); for (const i of ids) { const k = coat.F[4 * i + 1].toFixed(4); if (!rows.has(k)) rows.set(k, []); rows.get(k).push(i); } const L = [...rows].map(([h, r]) => ({ h: +h, r, m: [0, 1, 2].map((c) => r.reduce((s, i) => s + P[3 * i + c], 0) / r.length) })).sort((a, b) => a.h - b.h); if (L.length < 2 || L.some(({ r }) => r.length !== 2)) return false;
    L.forEach(({ r, m }, k) => { const a = L[Math.max(0, k - 1)].m, b = L[Math.min(L.length - 1, k + 1)].m, d = [0, 1, 2].map((c) => b[c] - a[c]), l = Math.hypot(...d) || 1; for (const i of r) { const s = [0, 1, 2].map((c) => P[3 * i + c] - m[c]); each(i, m, s, [d[1] * s[2] - d[2] * s[1], d[2] * s[0] - d[0] * s[2], d[0] * s[1] - d[1] * s[0]].map((x) => x / l)); } }); return true;
}

function crossings(coat, P, N) {
    const P2 = Float32Array.from(P), N2 = Float32Array.from(N), has = new Uint8Array(P.length / 3); for (const ids of pieces([...coat.cards, ...coat.form]).lists) { if (!ids.some((i) => isLock(coat, i))) continue; quarter(coat, P, ids, (i, m, s, q) => { const w = Math.hypot(...s) || 1, turn = Math.min(1, Math.max(0, coat.F[4 * i + 3] - 1)) * Math.PI / 2, [c_, s_] = [Math.cos(turn), Math.sin(turn)]; has[i] = 1; for (let c = 0; c < 3; c++) { const x = c_ * s[c] + s_ * q[c]; P2[3 * i + c] = m[c] + x; N2[3 * i + c] = N[3 * i + c] + 0.6 * x / w; N[3 * i + c] += 0.6 * s[c] / w; } }); } return { P: P2, N: N2, has };
}

function doubled({ P, N, hold, index, uv, tint = null }, two, has) {
    const n = P.length / 3, to = new Map(), more = []; for (let t = 0; t < index.length; t += 3) if (has(index[t]) && has(index[t + 1]) && has(index[t + 2])) for (let c = 0; c < 3; c++) { const i = index[t + c]; if (!to.has(i)) to.set(i, n + to.size); more.push(to.get(i)); }
    const all = n + to.size, grow = (a, k, from = a) => { const b = new a.constructor(k * all); b.set(a); for (const [i, j] of to) for (let c = 0; c < k; c++) b[k * j + c] = from[k * i + c]; return b; }; return { P: grow(P, 3, two.P), N: grow(N, 3, two.N), hold: { J: grow(hold.J, 4), W: grow(hold.W, 4) }, index: [...index, ...more], uv: grow(uv, 2), tint: tint && grow(tint, 4), src: Int32Array.from({ length: all }, (_, i) => (i < n ? i : -1)), shapes: [], lock: Uint8Array.from({ length: all }, (_, i) => (i >= n ? 1 : 0)) };
}

function coreOf(joints, P, ids) {
    const at = (n) => joints.list[joints.no(n)].at, [hx, hy, hz] = at('head'), nz = at('neck_01')[2]; let low = hy - 0.05; for (const i of ids) low = Math.min(low, P[3 * i + 1]); const top = [hx, hy + 0.128, hz - 0.01], y = low - top[1], z = nz - top[2], l = y * y + z * z;
    return (P, i, d) => { d[0] = P[3 * i] - top[0]; d[1] = P[3 * i + 1] - top[1]; d[2] = P[3 * i + 2] - top[2]; const s = Math.min(1, Math.max(0, (d[1] * y + d[2] * z) / l)); d[1] -= s * y; d[2] -= s * z; };
}

function ofTheMass(coat, P, N, joints, beard) {
    const ids = new Set(coat.man.form?.turn ? [...coat.cards, ...coat.form] : coat.cards); if (!ids.size || !(coat.man.form?.turn || beard)) return; const from = coreOf(joints, P, ids), a = [0, 0, 0];
    for (const i of ids) { const w = coat.F[4 * i + 3], share = beard ? 0.75 : w > 2.5 ? 0 : Math.min(1, Math.max(0, w - 1)); if (!share) continue; from(P, i, a); const l = Math.hypot(a[0], a[1], a[2]) || 1, m = Math.hypot(N[3 * i], N[3 * i + 1], N[3 * i + 2]) || 1; for (let c = 0; c < 3; c++) N[3 * i + c] = (1 - share) * N[3 * i + c] / m + share * a[c] / l; }
}

function outward(P, index) { const G = new Float32Array(P.length); for (let t = 0; t < index.length; t += 3) { const [a, b, c] = [3 * index[t], 3 * index[t + 1], 3 * index[t + 2]], u = [0, 1, 2].map((k) => P[b + k] - P[a + k]), v = [0, 1, 2].map((k) => P[c + k] - P[a + k]), n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; for (const i of [a, b, c]) for (let k = 0; k < 3; k++) G[i + k] += n[k]; } return straight(G); }

const layers = (index, P, N, from, { cut, soft = null, hangs = null, lock = null }) => {
    const many = index.length / 3, behind = []; for (let t = 0; t < many; t++) if (!hangs || lock?.[index[3 * t]] || (P[3 * index[3 * t] + 1] + P[3 * index[3 * t + 1] + 1] + P[3 * index[3 * t + 2] + 1]) / 3 < hangs) behind.push(index[3 * t], index[3 * t + 2], index[3 * t + 1]); const off = behind.length ? 3e-5 : 0, d = [0, 0, 0], far = new Float32Array(many), over = [];
    if (soft !== null) for (let t = 0; t < many; t++) { const [a, b, c] = [3 * index[3 * t], 3 * index[3 * t + 1], 3 * index[3 * t + 2]], u = [0, 1, 2].map((k) => P[b + k] - P[a + k]), v = [0, 1, 2].map((k) => P[c + k] - P[a + k]), g = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], n = [0, 1, 2].map((k) => N[a + k] + N[b + k] + N[c + k]); if (lock?.[index[3 * t]] || hangs && g[0] * n[0] + g[1] * n[1] + g[2] * n[2] < 0.4 * Math.hypot(...g) * Math.hypot(...n)) continue; for (const i of [a, b, c]) { from(P, i / 3, d); far[t] += Math.hypot(d[0], d[1], d[2]); } over.push(t); }
    over.sort((a, b) => far[a] - far[b] || a - b); const out = [{ index, material: cut, off }]; if (behind.length) out.push({ index: Uint32Array.from(behind), material: cut, off: -off }); if (over.length) out.push({ index: Uint32Array.from(over.flatMap((t) => [index[3 * t], index[3 * t + 1], index[3 * t + 2]])), material: soft, off }); return out;
};

function cardsOut(index, P, N) {
    const { of, lists } = pieces(index), lit = new Float64Array(lists.length);
    for (let t = 0; t < index.length; t += 3) { const [a, b, c] = [3 * index[t], 3 * index[t + 1], 3 * index[t + 2]], u = [0, 1, 2].map((k) => P[b + k] - P[a + k]), v = [0, 1, 2].map((k) => P[c + k] - P[a + k]), n = [0, 1, 2].map((k) => N[a + k] + N[b + k] + N[c + k]), k = of.get(index[t]); lit[k] += (u[1] * v[2] - u[2] * v[1]) * n[0] + (u[2] * v[0] - u[0] * v[2]) * n[1] + (u[0] * v[1] - u[1] * v[0]) * n[2]; }
    for (let t = 0; t < index.length; t += 3) if (lit[of.get(index[t])] < 0) { const q = index[t + 1]; index[t + 1] = index[t + 2]; index[t + 2] = q; } return index;
}

function* under(P, ids, from) {
    const n = ids.length, D = new Float32Array(4 * n), d = [0, 0, 0], step = Math.max(1, Math.ceil(n / 3000)), out = new Float32Array(n); ids.forEach((i, k) => { from(P, i, d); const l = Math.hypot(d[0], d[1], d[2]) || 1e-9; D.set([d[0] / l, d[1] / l, d[2] / l, l], 4 * k); });
    for (let k = 0; k < n; k++) { if (!(k & 63) && due()) yield; const x = D[4 * k], y = D[4 * k + 1], z = D[4 * k + 2], l = D[4 * k + 3] + 0.004; let near = 0, more = 0; for (let q = 0; q < n; q += step) if (x * D[4 * q] + y * D[4 * q + 1] + z * D[4 * q + 2] > 0.985) { near++; if (D[4 * q + 3] > l) more++; } out[k] = near ? more / near : 0; } return out;
}

function* heights(P, ids, on) {
    const S = 0.008, cells = new Map(), key = (x, y, z) => ((x + 512) * 1024 + y + 512) * 1024 + z + 512, c = (v) => Math.floor(v / S), h = new Float32Array(ids.length).fill(NaN), at = new Int32Array(ids.length).fill(-1); for (const i of on.ids) { const k = key(c(on.P[3 * i]), c(on.P[3 * i + 1]), c(on.P[3 * i + 2])), l = cells.get(k); if (l) l.push(i); else cells.set(k, [i]); }
    for (let k = 0; k < ids.length; k++) { if (!(k & 255) && due()) yield; const [x, y, z] = [P[3 * ids[k]], P[3 * ids[k] + 1], P[3 * ids[k] + 2]]; let near = S * S, who = -1; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (let d = -1; d < 2; d++) for (const i of cells.get(key(c(x) + a, c(y) + b, c(z) + d)) ?? []) { const l = (on.P[3 * i] - x) ** 2 + (on.P[3 * i + 1] - y) ** 2 + (on.P[3 * i + 2] - z) ** 2; if (l < near) { near = l; who = i; } }
        if (who >= 0) { const [u, v, w] = [on.N[3 * who], on.N[3 * who + 1], on.N[3 * who + 2]]; h[k] = ((x - on.P[3 * who]) * u + (y - on.P[3 * who + 1]) * v + (z - on.P[3 * who + 2]) * w) / (Math.hypot(u, v, w) || 1); at[k] = who; } } return { h, at };
}

function* sinking(coat, P, ids, tint, head, painted) {
    const U = coat.ctl.uniforms ?? {}, way = U.pdo?.value ?? 0, root = U.pdoRoot?.value ?? -1, tips = U.pdoTip?.value ?? 0; if (!(way > 0) || !painted) return 0; const { h, at } = yield* heights(P, ids, head), soft = (x) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); }; let many = 0;
    ids.forEach((i, k) => { if (at[k] < 0) return; const x = Math.min(painted.k - 1, Math.max(0, Math.floor(head.uv[2 * at[k]] * painted.k))), y = Math.min(painted.k - 1, Math.max(0, Math.floor(head.uv[2 * at[k] + 1] * painted.k))), bare = soft((painted.a[4 * (y * painted.k + x) + 3] / 255 - 0.4) / 0.4); if (!bare) return; const down = Math.min(1, Math.max(0, coat.F[4 * i + 1])), scale = root >= 0 ? root + (way - root) * soft(down / 0.35) : way, left = Math.min(1, Math.max(0, (1.25 * h[k] - way * tips * down) / scale)); if (left < 1) { tint[4 * i + 3] *= 1 - bare * (1 - left); many++; } }); return many;
}

function faced(index, P, N) {
    const I = Uint32Array.from(index), n = [0, 0, 0]; for (let t = 0; t < I.length; t += 3) { const a = 3 * I[t], b = 3 * I[t + 1], c = 3 * I[t + 2], [ux, uy, uz, vx, vy, vz] = [P[b] - P[a], P[b + 1] - P[a + 1], P[b + 2] - P[a + 2], P[c] - P[a], P[c + 1] - P[a + 1], P[c + 2] - P[a + 2]]; for (let k = 0; k < 3; k++) n[k] = N[a + k] + N[b + k] + N[c + k]; if ((uy * vz - uz * vy) * n[0] + (uz * vx - ux * vz) * n[1] + (ux * vy - uy * vx) * n[2] < 0) { const q = I[t + 1]; I[t + 1] = I[t + 2]; I[t + 2] = q; } } return I;
}

function oneTint(tint, index) { const ids = [...new Set(index)], m = [0, 0, 0, 0]; for (const i of ids) for (let c = 0; c < 4; c++) m[c] += tint[4 * i + c] / ids.length; let far = 0; for (const i of ids) for (let c = 0; c < 4; c++) far += Math.abs(tint[4 * i + c] - m[c]) / ids.length / 4; return far < 0.03 ? m.map((x) => +Math.min(1, x).toFixed(4)) : null; }

export const toFile = (h, o = {}) => { const it = o.beat ? timed(fileSteps(h, o), o.beat) : fileSteps(h, o); return o.slices ? sliced(it, new Pace(o.slices)) : whole(it); };

const timed = (it, beat) => { const f = (how) => (x) => { const t = performance.now(); try { return it[how](x); } finally { beat(performance.now() - t); } }; return { next: f('next'), throw: f('throw'), return: (x) => it.return(x) }; };
function* fileSteps(h, o) {
    const T = globalThis.THREE, { kind = 'vrm', level = 0, maps = 1024, skin = 'seen', name = 'A person of the human creator', say = () => {} } = o, r = o.renderer ?? globalThis._r;
    if (kind !== 'vrm' && kind !== 'glb') throw new Error(`[human file] kind '${kind}' (have: vrm, glb)`); if (![512, 1024, 2048, 4096].includes(maps)) throw new Error(`[human file] maps ${maps} (have: 1024, 2048; 512 and 4096 work as well)`); if (level !== 0) throw new Error(`[human file] level ${level}: only the near one, 0, so far`); if (!r?.readRenderTargetPixelsAsync) throw new Error('[human file] a renderer is needed: toFile(h, { renderer })');
    adultsOnly(...agesIn(h.identity ?? null), h.uniforms?.skinWrA?.age);
    const bench = new Bench(r, !!o.slices), wears = h.wears?.()?.wear ?? [], pictures = new Map(), charts = new Map(), told = { parts: {}, charts: {} }, lists = new Map(); bench.still.position.set(0, 0, 5);

    const look = () => {
        const parts = partsOf(h), joints = new Joints(h, parts.map((p) => p.mesh)), face = new Face(h, joints), headAt = joints.rest.get(face.head); bench.far.position.set(headAt.x, headAt.y + 0.05, headAt.z + 1.2);
        const coats = [h.coatCtl, h.beardCoat, ...Object.values(h.faceHair ?? {})].filter(Boolean), ownCoat = (m) => coats.find((c) => c.meshes.includes(m)) ?? null, hair = new Set(h.coatCtl?.meshes ?? []), onFace = parts.filter((p) => (p.kind === 'skin' && p.name !== 'skin_BODY') || p.kind === 'mouth' || p.kind === 'wet' || ((p.kind === 'coat' || p.kind === 'lines') && !hair.has(p.mesh)));
        for (const p of parts) Object.assign(p, lent(h, r, p.mesh, skin === 'whole')); const stand = new Stand(joints), chains = hairChains(h, joints, stand); stand.more();
        const eye = bench.far.clone(); eye.position.applyMatrix4(stand.head); eye.quaternion.setFromRotationMatrix(stand.head); const soft = parts.filter((p) => p.mesh.isSkinnedMesh), seen = [[stand.stands ? soft.filter((p) => !onFace.includes(p)) : soft.filter((p) => hair.has(p.mesh))], [stand.stands ? soft.filter((p) => p.name === 'skin_HEAD') : []]].filter(([l]) => l.length);
        for (const s of seen) { const all = s[0].map((p) => ({ mesh: p.mesh, attributes: hair.has(p.mesh) ? asBuilt(ownCoat(p.mesh), p) : p.A, joints: stand.stands ? stand.live(p.mesh) : joints.still(p.mesh) })); s[2] = s[0].filter((p) => hair.has(p.mesh) && ownCoat(p.mesh)?.manifest.form?.puffs); for (const p of s[2]) all.push({ ...all[s[0].indexOf(p)], attributes: p.A }); s[1] = bench.places(all); s[3] = all; }
        return { parts, joints, face, coats, ownCoat, hair, onFace, stand, chains, eye, seen };
    };
    try {
        if (bench.gently) { say(0, 'getting ready'); const first = look(); for (const [, q] of first.seen) yield* q.ready(first.eye); const q = bench.places(first.onFace.map((p) => ({ mesh: p.mesh, joints: first.joints.still(p.mesh) }))); yield* q.ready(); }

        const { parts, joints, face, coats, ownCoat, hair, onFace, stand, chains, eye, seen } = look(); told.stands = stand.stands;
        for (const [list, q, , all] of seen) { if (list[0].name === 'skin_HEAD') face.during(null, (W) => { for (const { joints: sk } of all) for (const [a, b] of sk.pairs) if (W.has(b)) a.matrixWorld.copy(W.get(b)); q.draw(eye); }, new T.Matrix4().multiplyMatrices(stand.fix(face.head), joints.place).multiply(face.head.matrixWorld)); else { const undo = calm(h.coatCtl, 0, stand.stands); try { q.draw(eye); } finally { undo(); } } }
        const opened = new Map(parts.map((p) => [p, p.mesh.material.userData?.garment?.uniforms?.open?.value?.clone?.()]));

        for (const p of parts) { if (due()) yield; p.hold = holdOf(joints, p.mesh, p.A, hair.has(p.mesh) && chains ? chains.of : joints.of); }
        for (const [list, q, again] of seen) (yield* q.read()).forEach(({ P, N }, i) => { if (i >= list.length) { const p = again[i - list.length]; p.eyed = stand.back(P, N, p.hold).P; return; } const v = new T.Vector3(); for (let k = 0; k < N.length; k += 3) v.fromArray(N, k).applyQuaternion(eye.quaternion).toArray(N, k); const p = list[i]; p.now = P.slice(); Object.assign(p, stand.back(P, N, p.hold), { led: true }); });

        const drawn = onFace.map((p) => ({ mesh: p.mesh, joints: joints.still(p.mesh) })), spots = bench.places(drawn), at = function* (word) { const undo = coats.map((c) => calm(c)); try { face.during(word, (W) => { for (const { joints: sk } of drawn) for (const [q, b] of sk.pairs) if (W.has(b)) q.matrixWorld.copy(W.get(b)); spots.draw(); }); } finally { for (const f of undo.reverse()) f(); } return yield* spots.read(); };
        const thin = onFace.map((p) => (p.kind === 'lines' ? slender(new Coat(ownCoat(p.mesh), p.mesh)) : null)); say(0, 'the face at rest'); const rest = yield* at(null); thin.forEach((f, i) => { f?.(rest[i].P); if (f) onFace[i].tint = Float32Array.from({ length: 4 * f.cover.length }, (_, k) => (k % 4 < 3 ? 1 : f.cover[k >> 2])); }); onFace.forEach((p, i) => { p.shapes = []; if (!p.led) Object.assign(p, stand.back(rest[i].P.slice(), rest[i].N.slice(), p.hold, stand.rested)); });
        for (const [k, word] of face.names.entries()) { say(0.4 * k / face.names.length, `the face: ${word}`); const now = yield* at(word); thin.forEach((f, i) => f?.(now[i].P)); for (const [i, p] of onFace.entries()) { if (due()) yield; const dP = now[i].P, dN = now[i].N; let any = false; for (let c = 0; c < dP.length; c++) { dP[c] -= rest[i].P[c]; dN[c] -= rest[i].N[c]; any ||= Math.abs(dP[c]) > 3e-6; } if (any) p.shapes.push({ name: word, dP, dN }); } }

        for (const p of parts) if (!p.P) { if (due()) yield; const own = p.kind === 'coat' || p.kind === 'lines' ? null : ownPlaces(joints, p.mesh, p.A); Object.assign(p, !own ? { gone: true } : stand.back(own.P, own.N, p.hold, stand.rested)); }

        let painted = null;
        const chart = function* (key, who, camera, close, dark = null) {
            say(0.4 + 0.5 * charts.size / (parts.length + 2), `the chart: ${key}`); const from = bench.mine.length, t0 = performance.now(), list = []; for (const { mesh, outer, inner, asks, plain = false, gleam = false } of who) { if (due()) yield; const own = ownPlaces(joints, mesh); if (due()) yield; list.push({ mesh, gleam, plain, ...chartOf({ ...own, U: rows(mesh.geometry.attributes.uv, 2), outer, inner }), shows: T.outputStruct(...asks), joints: mesh.isSkinnedMesh ? joints.still(mesh) : null }); }

            let skinOf = 0, pageOf = 0; for (const { P, U, I } of list) for (let t = 0; t < I.length; t += 3) { const [i, j, k] = [I[t], I[t + 1], I[t + 2]], e = [0, 1, 2].map((d) => P[3 * j + d] - P[3 * i + d]), f = [0, 1, 2].map((d) => P[3 * k + d] - P[3 * i + d]); skinOf += Math.hypot(e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]); pageOf += Math.abs((U[2 * j] - U[2 * i]) * (U[2 * k + 1] - U[2 * i + 1]) - (U[2 * k] - U[2 * i]) * (U[2 * j + 1] - U[2 * i + 1])); }
            const mm = 1000 * Math.sqrt(skinOf / (pageOf || 1)); let s = maps; while (s > 256 && 2 * mm / s <= 0.7 * 1024 / maps) s /= 2;
            const own = yield* owners(list, s, s), many = who[0].asks.length, c = bench.chart(list, s, s, many); yield* c.ready(camera); let D = null; if (dark) { dark(() => c.draw(camera)); D = yield bench.raw(c.target, 2); } close(() => c.draw(camera));

            const C0 = yield bench.raw(c.target, 0), R = yield bench.raw(c.target, 1), M = yield bench.raw(c.target, 2), matter = new Float32Array(4 * s * s), shade = new Float32Array(s * s).fill(1), left = new Float32Array(s * s), glance = new Float32Array(s * s), cave = new Float32Array(s * s), mean = [0, 0]; let metal = 0, counted = 0;
            yield* each(own, list, s, s, (q, l, t, x, y, col) => {
                const i = M.step * y + 4 * col; if (!(M.get(i + 3) > 0) || !(M.get(i + 1) >= 0)) return; const sky = Math.min(1, Math.max(0, (D ?? M).get(i))), b = (shade[q] = l.plain ? PLAIN.CLOTH + (1 - PLAIN.CLOTH) * inColour(sky) : inColour(sky)), m = M.get(i + 2), pit = m > 0.5 ? 0 : Math.max(0, M.get(i + 3) - 1), straightOn = pit * Math.max(0, R.get(i + 3) - 1) / 16;
                matter[4 * q] = b > 0 ? sky / b : 1; matter[4 * q + 1] = M.get(i + 1) * (l.gleam ? PLAIN.GLEAM : 1); matter[4 * q + 2] = m; matter[4 * q + 3] = 1; if (m > metal) metal = m; if (pit) { left[q] = straightOn; glance[q] = Math.max(0, C0.get(i + 3) - 1); cave[q] = pit; }
            });

            const some = []; for (let q = 0; q < s * s; q += 7) if (left[q]) some.push(glance[q]); some.sort((a, b) => a - b); const most = some.length ? some[Math.floor(0.8 * some.length)] : 1, dull = (q) => glance[q] < 0.6 * most; let dulled = 0; for (let q = 0; q < s * s; q++) { if (!(q & 65535) && due()) yield; if (!left[q]) continue; if (dull(q)) { dulled++; continue; } mean[0] += left[q]; mean[1] += cave[q] * glance[q]; counted++; }
            let strength = null; if (who[0].gleam && dulled > 0.02 * counted) { const k = s / 4, a = new Float32Array(k * k), n = new Float32Array(k * k); strength = new Uint8Array(4 * k * k).fill(255); for (let y = 0; y < s; y++) { if (!(y & 15) && due()) yield; for (let x = 0; x < s; x++) { const q = y * s + x, o = (y >> 2) * k + (x >> 2); if (left[q]) { a[o] += Math.min(1, glance[q] / (0.95 * most)); n[o]++; } } } for (let o = 0; o < k * k; o++) if (n[o]) strength[4 * o + 3] = byte(a[o] / n[o]); }
            const straightOn = counted ? mean[0] / counted : 0.04, atGlance = counted ? Math.min(1, mean[1] / counted) : 1; for (let q = 0; q < s * s; q++) if (matter[4 * q + 3]) matter[4 * q + 1] = Math.min(1, Math.max(0.04, matter[4 * q + 1] * (left[q] ? Math.min(2, (left[q] / straightOn) ** -0.25) : 1)));

            if (strength) for (let q = 0; q < s * s; q++) if (left[q]) matter[4 * q + 1] = 1 - (1 - matter[4 * q + 1]) * Math.min(1, glance[q] / (0.95 * most));
            const relief = yield* reliefOf(own, list, s, s, R), lit = function* (k, by) { const C = k ? yield bench.raw(c.target, k) : C0, a = new Float32Array(4 * s * s); let most = 0; yield* each(own, list, s, s, (q, l, t, x, y, col) => { const i = C.step * y + 4 * col; if (!(C.get(i + 3) > 0)) return; for (let d = 0; d < 3; d++) { const v = Math.max(0, C.get(i + d) || 0) * (by ? by[q] : 1); a[4 * q + d] = v; if (v > most) most = v; } a[4 * q + 3] = 1; }); return [a, most]; };
            const [colour] = yield* lit(0, shade), [light, bright] = many > 3 ? yield* lit(3) : [null, 0]; o.tap?.(key, { s, own, colour, relief, matter, shade, light });
            pictures.set(key, yield* jpegSteps(yield* bits(colour, s, s), s, s, 92)); const R8 = yield* bits(relief, s, s, { relief: true }); pictures.set(`${key}_relief`, key === 'skin_HEAD' ? yield* pngSteps(R8, s, s, 3) : yield* jpegSteps(R8, s, s, { even: 3 }));
            pictures.set(`${key}_matter`, yield* jpegSteps(yield* bits(matter, s, s, { as: (x) => x }), s, s, 88)); if (strength) { pictures.set(`${key}_gleam`, yield* pngSteps(strength, s / 4, s / 4, 4)); if (key === 'skin_HEAD') painted = { a: strength, k: s / 4 }; } if (bright > 0.02) pictures.set(`${key}_light`, yield* jpegSteps(yield* bits(light, s, s), s, s, 92));
            charts.set(key, { gleam: !!strength, metal: metal > 0.05, light: bright > 0.02, straightOn, atGlance, size: s, sky: who[0].inner?.length ? shade.map((x, q) => x * matter[4 * q]) : null }); told.charts[key] = { size: s, mm: +(mm / s).toFixed(3), straightOn: +straightOn.toFixed(4), atGlance: +atGlance.toFixed(3), halves: c.halves, seconds: +((performance.now() - t0) / 1000).toFixed(1) }; bench.free(from);
        };
        const sheet = function* (w, h_, camera, list, close = null) { const target = bench.target(w, h_), things = list.map(({ mesh, colour, index = mesh.geometry.index.array, plain = false, W = null }) => { const U = rows(mesh.geometry.attributes.uv, 2), sk = mesh.isSkinnedMesh ? joints.still(mesh) : null, zero = mesh.morphTargetInfluences ? mesh.morphTargetInfluences.map(() => 0) : undefined, s = standIn(mesh, flat(mesh.material, onChart(T.uv()), colour, { plain }), faceUp(index, U), { joints: sk, shapes: zero }); if (!sk && W) { s.matrix.copy(W); s.matrixWorldNeedsUpdate = true; } bench.mine.push(s); return s; }); yield* bench.ready(target, camera, things); if (close) close(() => bench.draw(target, camera, things)); else bench.draw(target, camera, things); return yield* bits(yield* bench.read(target), w, h_); };

        const shut_ = (f) => face.during(null, (W) => { const by = new Map([...W.keys()].map((o) => [o.name, o])), at = { getWorldScale: (v) => v.set(1, 1, 1), getObjectByName: (n) => { const o = by.get(n); return o && { getWorldPosition: (v) => v.setFromMatrixPosition(W.get(o)), getWorldQuaternion: (q) => q.setFromRotationMatrix(W.get(o)) }; } }; if (h.uniforms.mouthOn) setAperture(h.uniforms, at, apertureCalibration(at)); f(W); });
        const rest_ = (f) => face.during(null, (W) => { if (h.uniforms.mouthOn) h.uniforms.mouthOn.value = 0; f(W); }), skins = parts.filter((p) => p.kind === 'skin'), of = (m) => T.vec4(T.vec4(m.colorNode).rgb, 1), pic = function* (key, make, w, h_) { say(0.4 + 0.5 * charts.size / (parts.length + 2), `the colour: ${key}`); pictures.set(key, yield* jpegSteps(yield* make(), w, h_)); };

        const asksSkin = (m, colour, bare = null) => {
            const S = m.skin ?? {}, own = (x, suit) => (bare ? T.mix(suit, x, bare) : x), lit = S.poreLit ? T.vec4(colour).rgb.mul(T.mix(T.vec3(1), T.vec3(S.poreLit), PLAIN.PORES)) : T.vec4(colour).rgb, g = gleamOf(m);
            return [T.vec4(own(lit, T.vec3(...GREY)), g.y.add(1)), T.vec4(own(PLAIN.LINES < 1 && S.nDiff ? T.mix(S.nDiff[1], T.normalView, PLAIN.LINES).normalize() : T.normalView, T.normalViewGeometry), g.x.mul(16).clamp(0, 0.999).add(1)), T.vec4(own(T.float(m.aoNode ?? 1), T.float(1)), own(T.float(m.roughnessNode ?? m.roughness), T.float(0.9)), 0, own(T.float(S.cavity ?? 1).clamp(0.05, 1), T.float(0)).add(1))];
        };

        const teeth = parts.find((p) => p.name === 'teeth')?.mesh.geometry.attributes.position; let lips = -Infinity; if (teeth) for (let i = 0; i < teeth.count; i++) lips = Math.max(lips, teeth.getZ(i)); const deep = (colour, by = 1) => (teeth ? T.vec4(T.vec4(colour).rgb.mul(by).mul(T.smoothstep(lips - 0.034, lips - 0.002, T.varying(T.positionGeometry.z, 'v_fileDeep')).mul(0.88).add(0.12)), 1) : colour);
        const headSkins = skins.filter((p) => p.name !== 'skin_BODY'), body = skins.find((p) => p.name === 'skin_BODY');
        yield* chart('skin_HEAD', headSkins.map((p) => ({ mesh: p.mesh, outer: p.mesh.geometry.index.array, gleam: true, asks: asksSkin(p.mesh.material, p.name === 'mouth_lining' ? deep(of(p.mesh.material)) : of(p.mesh.material)) })), bench.far, shut_, rest_); for (const p of headSkins) p.picture = 'skin_HEAD';
        if (body) { yield* chart('skin_BODY', [{ mesh: body.mesh, outer: body.mesh.geometry.index.array, gleam: true, asks: asksSkin(body.mesh.material, body.mesh.material.colorNode, skin === 'whole' ? null : bareAt(joints, body.mesh, wears)) }], bench.far, rest_); body.picture = 'skin_BODY'; }

        const laid = (p) => (f) => { const U = p.mesh.material.userData?.garment?.uniforms ?? {}, was = [], set = (u, v) => { if (u?.isUniformNode && v !== undefined) { was.push([u, u.value]); u.value = v; } }; set(U.fuzz, 0); set(U.open, opened.get(p)); try { f(); } finally { for (const [u, v] of was.reverse()) u.value = v; } };
        const asksCloth = (m, g = gleamOf(m)) => [T.vec4(T.vec4(m.colorNode).rgb, g.y.add(1)), T.vec4(m.normalNode ? T.subBuild(T.vec3(m.normalNode), 'NORMAL', 'vec3') : T.normalViewGeometry, g.x.mul(16).clamp(0, 0.999).add(1)), T.vec4(m.aoNode ?? 1, m.roughnessNode ?? m.roughness, m.metalnessNode ?? m.metalness ?? 0, 2), ...(m.emissiveNode ? [T.vec4(T.vec3(m.emissiveNode), 1)] : [])];
        for (const p of parts) {
            const m = p.mesh.material; if (p.gone || p.kind === 'skin') continue;

            if (p.kind === 'cloth' && p.A._pit) { const w = (i) => p.A._pit.getW(i) > 0.5, out = []; p.inner = []; for (let t = 0; t < p.index.length; t += 3) { const [a, b, c] = [p.index[t], p.index[t + 1], p.index[t + 2]]; (w(a) && w(b) && w(c) ? p.inner : out).push(a, b, c); } p.index = out; }
            if (p.kind === 'eye') {

                const W = new T.Matrix4(), cam = new T.PerspectiveCamera(20, 1, 0.01, 10), s = Math.min(512, maps), colour = m.outputNode ? T.Fn(() => { T.output.assign(T.vec4(T.vec4(m.colorNode).rgb, 1)); return T.vec4(T.vec4(m.outputNode).rgb, 1); })() : of(m); face.during(null, (w) => W.copy(w.get(p.mesh))); cam.position.setFromMatrixPosition(W).add(new T.Vector3(0, 0, 0.6));
                yield* pic(p.name, () => sheet(s, s, cam, [{ mesh: p.mesh, colour, W }], rest_), s, s); p.picture = p.name;
            } else if (p.kind === 'mouth') { const s = Math.min(p.name === 'teeth' ? 512 : 256, maps); yield* pic(p.name, () => sheet(s, s, bench.far, [{ mesh: p.mesh, colour: deep(of(m), p.name === 'tongue' ? 0.45 : 1) }], rest_), s, s); p.picture = p.name; }
            else if ((p.kind === 'cloth' || p.kind === 'machine' || p.kind === 'other') && p.mesh.geometry.attributes.uv && m.colorNode) { yield* chart(p.name, [{ mesh: p.mesh, outer: p.index, inner: p.inner, plain: true, asks: asksCloth(m) }], bench.still, laid(p)); p.picture = p.name;

                if (p.inner?.length && m.aoNode) { const { sky, size } = charts.get(p.name), U = p.mesh.geometry.attributes.uv, q = bench.tints(p.mesh, p.mesh.isSkinnedMesh ? joints.still(p.mesh) : null, T.vec4(T.vec3(T.float(m.aoNode)), 1), true); yield* q.ready(); laid(p)(() => q.draw()); const a = yield* q.read(); p.within = new Float32Array(a.length).fill(1); for (const i of new Set(p.inner)) { const s = sky[Math.min(size - 1, Math.max(0, Math.floor(U.getY(i) * size))) * size + Math.min(size - 1, Math.max(0, Math.floor(U.getX(i) * size)))] || 1, x = Math.min(1, Math.max(0.12, a[4 * i] / Math.max(0.05, s))); if (Number.isFinite(x)) p.within.fill(x, 4 * i, 4 * i + 3); } } }
            else if (p.kind === 'wet' || p.kind === 'nails' || p.kind === 'machine' || p.kind === 'other') { const a = m.opacityNode ? T.float(m.opacityNode) : T.float(1), c = m.colorNode ? T.vec4(m.colorNode).rgb : T.vec3(m.color?.r ?? 0.5, m.color?.g ?? 0.5, m.color?.b ?? 0.5), q = bench.tints(p.mesh, p.mesh.isSkinnedMesh ? joints.still(p.mesh) : null, T.vec4(c, a)); yield* q.ready(); face.during(null, () => q.draw()); p.tint = yield* q.read(); if (p.kind === 'wet') for (let i = 0; i < p.tint.length; i += 4) { const x = Math.max(1e-3, p.tint[i + 3]); for (let c_ = 0; c_ < 3; c_++) p.tint[i + c_] = Math.min(1, p.tint[i + c_] / x); } p.one = oneTint(p.tint, p.index); if (p.one) p.tint = null;

                else { const full = [0, 0, 0, 1]; for (const i of p.index) if (p.tint[4 * i + 3] > 0.3) for (let c_ = 0; c_ < 3; c_++) full[c_] = Math.max(full[c_], +Math.min(1, p.tint[4 * i + c_]).toFixed(4)); if (full.every((x) => x > 0)) { for (let i = 0; i < p.tint.length; i++) if (i % 4 < 3) p.tint[i] = Math.min(1, p.tint[i] / full[i % 4]); p.one = full; } } }
        }

        const strands = []; for (const p of parts.filter((x) => x.kind === 'coat' && !x.gone)) { const ctl = ownCoat(p.mesh); p.gone = true; if (!ctl) continue; say(0.9, `the hair: ${p.name}`); const short = hair.has(p.mesh) ? 'hair' : /brow/.test(p.name) ? 'brows' : 'beard'; const coat = new Coat(ctl, p.mesh); coat.sort = short; ofTheMass(coat, p.P, p.N, joints, short === 'beard'); if (hair.has(p.mesh) && coat.form.length) yield* together(coat, p.P, p.N); const two = short === 'hair' && coat.man.form?.turn && !p.eyed ? crossings(coat, p.P, p.N) : null; for (const q of yield* coatParts(bench, coat, joints, maps, short)) { if (q.name === 'hair_cards') { const ids = [...new Set(q.index)], r = yield* under(p.P, ids, coreOf(joints, p.P, ids)), skin_ = parts.find((x) => x.name === 'skin_HEAD'); q.tint ??= new Float32Array(4 * p.P.length / 3).fill(1); if (coat.form.length && !two) { const { h: over } = yield* heights(p.P, ids, { P: p.P, N: p.N, ids: new Set(coat.form) }); over.forEach((x, k) => { if (x === x) r[k] *= Math.min(1, Math.max(0, (x - 0.002) / 0.01)); }); }
                if (skin_?.P) told.sunk = yield* sinking(coat, p.P, ids, q.tint, { P: skin_.P, N: skin_.N, uv: rows(skin_.mesh.geometry.attributes.uv, 2), ids: new Set(skin_.mesh.geometry.index.array) }, painted);
                ids.forEach((i, k) => { const f = two ? PLAIN.LIFT[0] + PLAIN.LIFT[1] * r[k] : 1 - PLAIN.DEEP * r[k]; for (let c = 0; c < 3; c++) q.tint[4 * i + c] *= f; }); const l = [0, 1, 2].map((c) => ids.map((i) => q.tint[4 * i + c]).sort((x, y) => x - y)[Math.floor(0.9 * ids.length)] || 1); for (const i of ids) for (let c = 0; c < 3; c++) q.tint[4 * i + c] = Math.min(1, q.tint[4 * i + c] / l[c]); yield* times(q.picture, l);
                if (p.eyed) Object.assign(q, bushed(coat, { P: p.P, N: p.N, hold: p.hold, index: q.index, uv: q.uv, tint: q.tint }, p.eyed)); }
            const own = q.rims ? between(q.rims, p) : null; if (two) Object.assign(q, q.rims ? doubled({ ...own, index: q.index, uv: q.uv }, between(q.rims, { ...p, P: two.P, N: two.N }), (v) => [0, 1, 2].every((k) => !q.rims.by[3 * v + k] || two.has[q.rims.ids[3 * v + k]])) : doubled({ P: p.P, N: p.N, hold: p.hold, index: q.index, uv: q.uv, tint: q.tint }, two, (v) => two.has[v]));
            strands.push({ ...p, ...own, ...q, gone: false, kind: 'strands', bytes: yield* pngSteps(yield* bits(q.picture, q.w, q.h, { cover: (x) => x, steps: 4 }), q.w, q.h, 4), bumps: q.bumps ? yield* jpegSteps(yield* bits(q.bumps, q.w, q.h, { relief: true }), q.w, q.h, { even: 5 }) : null }); if (q.fine) told.rims = q.fine; } }

        say(0.96, 'writing'); const book = new Book({ version: '2.0', generator: 'the human creator (human_file.js)', copyright: `the Bestiary. ${ATTRIBUTION}` }), number = joints.list.map((j) => book.node({ name: j.name, translation: j.at.map((v, c) => v - (j.up < 0 ? 0 : joints.list[j.up].at[c])) })); joints.list.forEach((j, i) => { if (j.up >= 0) (book.j.nodes[number[j.up]].children ??= []).push(number[i]); }); book.j.scenes[0].nodes.push(number[0]);
        const back = new Float32Array(16 * number.length); joints.list.forEach((j, i) => { back.set([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, -j.at[0], -j.at[1], -j.at[2], 1], 16 * i); }); book.j.skins.push({ name: 'person', joints: number, skeleton: number[0], inverseBindMatrices: book.rows(back, 'MAT4') });
        const texture = new Map(), face_ = (key, bytes, more) => { if (!texture.has(key)) texture.set(key, book.picture(bytes, key, more)); return { index: texture.get(key) }; }, ROUGH = { skin: 0.55, eye: 0.08, mouth: 0.25, nails: 0.35, cloth: 0.92, wet: 0.15, strands: 1, lines: 0.7, machine: 0.45, other: 0.6 }, words = new Map();
        const cut = (p) => p.kind === 'strands' && !/^brows|^beard_form/.test(p.name), rank = (p) => (cut(p) ? 2 : p.kind === 'wet' ? 1 : 0);
        for (const p of [...parts, ...strands].sort((a, b) => rank(a) - rank(b))) {
            if (p.gone) continue; const pbr = { metallicFactor: 0, roughnessFactor: ROUGH[p.kind] }, mat = { name: p.name, pbrMetallicRoughness: pbr }; if (p.kind === 'strands') { pbr.baseColorTexture = face_(p.name, p.bytes, { round: p.round }); mat.extensions = { KHR_materials_specular: { specularFactor: PLAIN.HAIR[p.name.split('_')[0]] } }; if (p.bumps) mat.normalTexture = face_(`${p.name}_relief`, p.bumps, { mime: 'image/jpeg', round: p.round }); Object.assign(mat, cut(p) ? { alphaMode: 'MASK', alphaCutoff: p.bumps || /^beard/.test(p.name) ? 0.3 : 0.45 } : { alphaMode: 'BLEND' });
                } else if (p.picture) { const jpg = (k) => face_(k, pictures.get(k), { mime: pictures.get(k)[0] === 0x89 ? 'image/png' : 'image/jpeg' }), c = charts.get(p.picture); pbr.baseColorTexture = jpg(p.picture); if (c) { Object.assign(pbr, { roughnessFactor: 1, metallicFactor: c.metal ? 1 : 0, metallicRoughnessTexture: jpg(`${p.picture}_matter`) }); mat.normalTexture = jpg(`${p.picture}_relief`); mat.occlusionTexture = jpg(`${p.picture}_matter`); const one = +(c.straightOn / (0.04 * c.atGlance)).toFixed(4); mat.extensions = { KHR_materials_specular: { specularFactor: +c.atGlance.toFixed(4), specularColorFactor: [one, one, one], ...(c.gleam && { specularTexture: jpg(`${p.picture}_gleam`) }) } }; if (c.light) Object.assign(mat, { emissiveTexture: jpg(`${p.picture}_light`), emissiveFactor: [1, 1, 1] }); } }
                else if (p.kind === 'lines') pbr.baseColorFactor = [0.012, 0.009, 0.008, 1]; else if (p.one) pbr.baseColorFactor = p.kind === 'wet' ? p.one : [...p.one.slice(0, 3), 1];
            if (p.kind === 'wet' || p.kind === 'lines') mat.alphaMode = 'BLEND'; if (/^(wet|cloth|nails|machine|other)$/.test(p.kind)) mat.doubleSided = true;
             const own = p.kind === 'lines' ? new Coat(ownCoat(p.mesh), p.mesh).cards : p.index, index = p.kind === 'strands' && /_cards$/.test(p.name) ? cardsOut(Uint32Array.from(own), p.P, p.N) : p.kind === 'lines' || p.kind === 'strands' ? faced(own, p.P, p.N) : own, all = cut(p) ? layers(index, p.P, p.N, coreOf(joints, p.P, index), { cut: book.material(mat), soft: /^beard/.test(p.name) ? null : book.material({ ...mat, name: `${p.name}_soft`, alphaMode: 'BLEND', alphaCutoff: undefined }), hangs: !/_cards$/.test(p.name) ? null : /^beard/.test(p.name) ? -Infinity : (joints.list[joints.no('jaw')] ?? joints.list[joints.no('head')]).at[1], lock: p.lock }) : [{ index, material: book.material(mat) }]; if (p.inner?.length) all.push({ index: p.inner, material: book.material({ ...mat, name: `${p.name}_reverse`, doubleSided: false }), tint: p.within });
            if (due()) yield; const q = yield* lay(book, 0, { ...p, uv: p.uv ?? (p.picture ? rows(p.A.uv, 2) : null), relief: charts.has(p.picture) || !!p.bumps, lists: all }); told.parts[p.name] = { points: q.points, triangles: q.triangles, shapes: q.shapes.length }; lists.set(p.name, { mesh: p.mesh, src: q.src }); q.shapes.forEach((w, i) => { if (!words.has(w)) words.set(w, []); words.get(w).push({ node: q.node, index: i, weight: 1 }); });
        }
        if (kind === 'vrm') {
            const bones = Object.fromEntries(joints.list.map((j, i) => [j.human, { node: number[i] }]).filter(([k]) => k)), word = (w) => ({ morphTargetBinds: words.get(w) ?? [], materialColorBinds: [], textureTransformBinds: [], isBinary: false, overrideBlink: 'none', overrideLookAt: 'none', overrideMouth: 'none' }), la = h.vrm.lookAt, own = h.gltf.parser.json.extensions?.VRMC_vrm?.lookAt ?? {}, map = (m, d) => ({ inputMaxValue: m?.inputMaxValue ?? d, outputScale: m?.outputScale ?? d }), ap = la?.applier;
            const ext = book.j.extensions = { VRMC_vrm: { specVersion: '1.0', meta: metaOf(name), humanoid: { humanBones: bones }, expressions: { preset: Object.fromEntries(PRESETS.map((w) => [w, word(w)])), custom: Object.fromEntries(face.names.filter((w) => !PRESETS.includes(w)).map((w) => [w, word(w)])) }, lookAt: { type: 'bone', offsetFromHeadBone: (la?.offsetFromHeadBone?.toArray() ?? own.offsetFromHeadBone), rangeMapHorizontalInner: map(ap?.rangeMapHorizontalInner ?? own.rangeMapHorizontalInner, 25), rangeMapHorizontalOuter: map(ap?.rangeMapHorizontalOuter ?? own.rangeMapHorizontalOuter, 25), rangeMapVerticalDown: map(ap?.rangeMapVerticalDown ?? own.rangeMapVerticalDown, 25), rangeMapVerticalUp: map(ap?.rangeMapVerticalUp ?? own.rangeMapVerticalUp, 22) }, firstPerson: { meshAnnotations: [] } } }; book.j.extensionsUsed = ['VRMC_vrm'];
            if (chains?.chains.length) {
                const near = 0.008, all = []; for (const p of parts) if (!p.gone && p.P && /^(skin|cloth)$/.test(p.kind)) { const q = p.now ?? p.P; for (const i of new Set(p.index)) all.push(q[3 * i], q[3 * i + 1], q[3 * i + 2]); } const round = bodiesFor(joints, stand, all, chains.chains.flatMap((c) => c.joints.slice(1).map((i) => stand.at(i))), near);
                ext.VRMC_springBone = { specVersion: '1.0', colliders: round.map(({ joint, a, b, r: r_ }) => ({ node: number[joints.no(joint)], shape: b ? { capsule: { offset: a.toArray(), radius: r_, tail: b.toArray() } } : { sphere: { offset: a.toArray(), radius: r_ } } })), colliderGroups: [{ name: 'body', colliders: round.map((_, i) => i) }], springs: chains.chains.map((c) => ({ name: c.name, joints: c.joints.map((i) => ({ node: number[i], hitRadius: near, stiffness: 0.9, gravityPower: 0.12, gravityDir: [0, -1, 0], dragForce: 0.35 })), colliderGroups: [0] })) }; book.j.extensionsUsed.push('VRMC_springBone'); told.springs = chains.chains.length; told.colliders = round;
            }
        }
        if (book.j.materials.some((m) => m.extensions)) (book.j.extensionsUsed ??= []).push('KHR_materials_specular');
        const out = book.finish(); told.joints = number.length; told.expressions = words.size; told.silent = face.names.filter((w) => !words.has(w)); told.bytes = out.length; toFile.said = told; toFile.lists = lists; say(1, 'there'); return out;
    } finally { bench.free(); }
}
