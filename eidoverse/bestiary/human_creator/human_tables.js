import { stamp } from './human_slices.js';

const SAYS = 'QTB2';

export const folder = () => globalThis.CLOTHES_TABLES ?? '';

export const short = (path) => String(path).split('/').pop().replace(/\.glb$/, '').replace(/^coat_human_/, '').replace(/_[FM]$/, '');
export const planPath = (sex, kinds) => `${folder()}/plan_${sex}_${kinds.join('_')}.bin`;
export const hairPath = (sex, cut, tops) => `${folder()}/hair_${sex}_${cut}_${tops.join('_')}.bin`;

export function markOf(...things) {
    const out = []; const one = (x) => {
        if (x == null) out.push('-'); else if (typeof x === 'string') out.push(words(x)); else if (typeof x === 'number' || typeof x === 'boolean') out.push(String(x)); else if (x.isInterleavedBufferAttribute) out.push(`${stamp(x.data.array)}/${x.data.stride}/${x.offset}/${x.itemSize}/${+x.normalized}`); else if (x.isBufferAttribute) out.push(`${stamp(x.array)}/${x.itemSize}/${+x.normalized}`);
        else if (ArrayBuffer.isView(x)) out.push(`${x.length}:${stamp(x)}`); else if (Array.isArray(x)) x.forEach(one); else out.push(words(JSON.stringify(x)));
    }; things.forEach(one); return words(out.join()).toString(36);
}

function words(s) { let g = 0x5bd1e995 | 0, h = 0x9747b28c | 0; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); h = Math.imul(h ^ c, 0x01000193); h = (h << 13) | (h >>> 19); g = Math.imul(g ^ c, 0x5bd1e995); g ^= g >>> 15; } return (h >>> 0) * 2097152 + (g >>> 11); }
const texts = new Map();

export function textMark(url) {
    if (!texts.has(url)) texts.set(url, (async () => {
        const t = await (await fetch(url)).text();
        return words(t.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/(^|[\s;{}),])\/\/.*$/gm, '$1').replace(/\s+/g, ' ')).toString(36);
    })().catch((e) => { console.warn(`[tables] ${url} cannot be read (${e.message}): no table of its is used`); return null; }));
    return texts.get(url);
}

const KIND = { u8: Uint8Array, i8: Int8Array, u16: Uint16Array, i16: Int16Array, i32: Int32Array, f32: Float32Array, f64: Float64Array };

const fits = (a) => { let lo = 0, hi = 0; for (const x of a) { if (x < lo) lo = x; if (x > hi) hi = x; } return lo >= 0 ? (hi < 256 ? 'u8' : hi < 65536 ? 'u16' : 'i32') : lo >= -128 && hi < 128 ? 'i8' : lo >= -32768 && hi < 32768 ? 'i16' : 'i32'; };

export async function pack(of, say, lists) {
    const heads = [], parts = []; let bytes = 0; for (const [name, l] of Object.entries(lists)) {
        const src = l?.raw ?? l; let kind, data, less = 0;
        if (l?.raw) { kind = src instanceof Float64Array ? 'f64' : 'f32'; data = KIND[kind].from(src); }
        else {
            const whole = Array.from(src), diff = whole.map((x, i) => (i ? x - whole[i - 1] : x)); const size = (k) => KIND[k].BYTES_PER_ELEMENT;
            kind = fits(whole); const other = fits(diff); if (whole.length > 8 && size(other) <= size(kind)) { less = 1; kind = other; } data = KIND[kind].from(less ? diff : whole);
        }
        heads.push([name, kind, data.length, less]); const n = data.BYTES_PER_ELEMENT, b = new Uint8Array(data.buffer), o = new Uint8Array(b.length); for (let i = 0, m = data.length; i < m; i++) for (let k = 0; k < n; k++) o[k * m + i] = b[i * n + k]; parts.push(o); bytes += o.length;
    }
    const body = new Uint8Array(bytes); let at = 0; for (const p of parts) { body.set(p, at); at += p.length; } const thin = new Uint8Array(await new Response(new Blob([body]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer());
    const head = new TextEncoder().encode(JSON.stringify({ of, say, lists: heads })), out = new Uint8Array(8 + head.length + thin.length); out.set(new TextEncoder().encode(SAYS)); new DataView(out.buffer).setUint32(4, head.length, true); out.set(head, 8); out.set(thin, 8 + head.length); return out;
}

export function headOf(b) { if (b.length < 12 || String.fromCharCode(...b.subarray(0, 4)) !== SAYS) return null; const n = new DataView(b.buffer, b.byteOffset, 8).getUint32(4, true); return { ...JSON.parse(new TextDecoder().decode(b.subarray(8, 8 + n))), at: 8 + n }; }

export async function unpack(b, head = headOf(b)) {
    const body = new Uint8Array(await new Response(new Blob([b.subarray(head.at)]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer()), lists = {}; let at = 0;
    for (const [name, kind, m, less] of head.lists) {
        const a = new KIND[kind](m), n = a.BYTES_PER_ELEMENT, o = new Uint8Array(a.buffer); for (let k = 0; k < n; k++) for (let i = 0; i < m; i++) o[i * n + k] = body[at++]; if (kind[0] === 'f') { lists[name] = a; continue; }
        if (less) { const w = (lists[name] = new Int32Array(m)); let v = 0; for (let i = 0; i < m; i++) w[i] = v += a[i]; } else lists[name] = kind === 'i32' ? a : Int32Array.from(a);
    }
    return { of: head.of, say: head.say, lists };
}

let none = false; const said = new Set(), tell = (path, why) => { if (!said.has(path)) { said.add(path); console.warn(`[tables] ${path.split('/').pop()}: ${why}: it is worked out here (tables.py makes it anew)`); } };
const exists = (path) => { try { return !!Deno.statSync(path)?.isFile; } catch { return false; } };

export function* tableOf(path, of) {
    if (!folder() || Object.values(of).some((m) => m == null)) return null; if (!exists(path)) { if (!none) { none = true; tell(path, 'there is no such table (nor perhaps for other outfits: this is said once)'); } return null; }
    try {
        const b = Deno.readFileSync(path), head = headOf(b); if (!head) { tell(path, 'this is no table'); return null; }
        const other = Object.keys({ ...of, ...head.of }).filter((k) => of[k] !== head.of[k]); if (other.length) { tell(path, `made of another ${other.join(', ')}`); return null; }
        return yield unpack(b, head);
    } catch (e) { tell(path, e.message); return null; }
}

export const those = (paths) => (folder() ? paths.filter(exists) : []);

export const bitsOf = (n, is) => { const b = new Uint8Array((n + 7) >> 3); for (let i = 0; i < n; i++) if (is(i)) b[i >> 3] |= 1 << (i & 7); return b; };
export const isIn = (b, i) => (b[i >> 3] >> (i & 7)) & 1;
