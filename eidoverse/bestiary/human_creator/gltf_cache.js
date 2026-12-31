import { readAsset } from './read_asset.js';

import { due } from './human_slices.js';

export function wide(gltf) {
    const seen = new Set(), one = (a) => { if (!a || a.isInterleavedBufferAttribute || a.normalized || seen.has(a)) return; seen.add(a); const C = a.array.constructor; if (C === Uint16Array || C === Uint8Array || C === Uint8ClampedArray) a.array = new Uint32Array(a.array); else if (C === Int16Array || C === Int8Array) a.array = new Int32Array(a.array); };
    (gltf?.scene ?? gltf)?.traverse?.((o) => { const g = o.geometry; if (!g) return; Object.values(g.attributes).forEach(one); Object.values(g.morphAttributes ?? {}).flat().forEach(one); }); return gltf;
}
const caches = new Map();

const words = new Map(), READ_ONLY = ['rings'];
function wordsOf(bytes, key) {
    let w = words.get(key);
    if (!w || w.bytes !== bytes) {
        const d = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
        if (d.getUint32(0, true) !== 0x46546C67 || d.getUint32(16, true) !== 0x4E4F534A) return null;
        const n = d.getUint32(12, true);
        w = { bytes, text: new TextDecoder().decode(bytes.subarray(20, 20 + n)), kept: null, at: bytes.byteOffset + 20 + n + 8, size: 20 + n + 8 <= bytes.byteLength ? d.getUint32(20 + n, true) : 0 };
        for (const name of READ_ONLY) {
            const mark = `"${name}":`, at = w.text.indexOf(mark);
            if (at < 0 || w.text.indexOf(mark, at + 1) >= 0) continue;
            let i = at + mark.length, deep = 0, quoted = false;
            while (w.text.charCodeAt(i) === 32) i++;
            const from = i;
            for (;; i++) {
                const c = w.text.charCodeAt(i);
                if (quoted) { if (c === 92) i++; else if (c === 34) quoted = false; } else if (c === 34) quoted = true; else if (c === 123 || c === 91) deep++; else if (c === 125 || c === 93) deep--;
                if (!deep || i >= w.text.length) break;
            }
            const value = JSON.parse(w.text.slice(from, i + 1)), text = w.text.slice(0, from) + 'null' + w.text.slice(i + 1);
            if (JSON.parse(text).extras?.bestiary?.[name] !== null) continue;
            w.text = text; (w.kept ||= {})[name] = value;
        }
        words.set(key, w);
    }
    const json = JSON.parse(w.text);
    if (w.kept) Object.assign(json.extras.bestiary, w.kept);
    return { json, at: w.at, size: w.size };
}
export async function parseShared(bytes, key = null, { vrm = false, skip = null, pace = null } = {}) {
    const loader = new globalThis.GLTFLoader();
    if (vrm && globalThis.VRMLoaderPlugin) loader.register((p) => new globalThis.VRMLoaderPlugin(p));
    let own = null;
    if (key) {
        if (!caches.has(key)) caches.set(key, new Map());
        const cache = caches.get(key);
        let skips = null;
        const standIn = () => {
            const T = globalThis.THREE;
            const t = new T.DataTexture(new Uint8Array([128, 128, 255, 255]), 1, 1, T.RGBAFormat, T.UnsignedByteType);
            t.needsUpdate = true;
            return t;
        };
        await pace?.rest(3);
        own = wordsOf(bytes, key);
        loader.register((parser) => ({
            name: 'BESTIARY_SHARED_TEXTURES',
            loadTexture(i) {
                if (skip && !skips) skips = skip(parser.json) || new Set();
                if (!cache.has(i)) cache.set(i, skips && skips.has(i) ? Promise.resolve(standIn()) : parser.loadTexture(i));
                return cache.get(i);
            },
            ...(own ? {

                _markDefs() { parser.extensions.KHR_binary_glTF ||= { name: 'KHR_binary_glTF', cut: true, get body() { return bytes.buffer.slice(own.at, own.at + own.size); } }; },
                loadBufferView(i) {
                    const v = parser.json.bufferViews[i];
                    if (v.buffer !== 0 || parser.json.buffers[0].uri !== undefined) return null;
                    const a = own.at + (v.byteOffset || 0);
                    return Promise.resolve(bytes.buffer.slice(a, a + (v.byteLength || 0)));
                },
            } : {}),
            ...(pace ? { beforeRoot: () => pace.rest(4), afterRoot: () => pace.rest() } : {}),
        }));
    }
    if (own) return wide(await new Promise((res, rej) => loader.parse(own.json, '', res, rej)));

    const whole = bytes.byteOffset === 0 && bytes.byteLength === bytes.buffer.byteLength;
    const buf = whole ? bytes.buffer : bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
    return wide(await new Promise((res, rej) => loader.parse(buf, '', res, rej)));
}

export function letGo(gltf, bytes) {
    const p = gltf?.parser, b = p?.extensions?.KHR_binary_glTF;
    if (b?.cut) { p.cache?.removeAll?.(); return true; }
    if (!b?.body || !bytes) return false;
    const size = b.body.byteLength, at = bytes.byteOffset + 20 + new DataView(bytes.buffer, bytes.byteOffset, 20).getUint32(12, true) + 8;
    if (at + size > bytes.byteOffset + bytes.byteLength) return false;
    p.cache?.removeAll?.();
    Object.defineProperty(b, 'body', { configurable: true, get: () => bytes.buffer.slice(at, at + size) });
    return true;
}

const files = new Map();
export function fileBytes(path) {
    if (!files.has(path)) files.set(path, readAsset(path));
    return files.get(path);
}

export function* fileSteps(path) {
    if (due(Infinity) && !files.has(path) && Deno.open) yield aside(path).then((b) => { if (!files.has(path)) files.set(path, b); }, () => {});
    return fileBytes(path);
}

async function aside(path) {
    const f = await Deno.open(path);
    try {
        const b = new Uint8Array((await f.stat()).size);
        for (let at = 0; at < b.length;) { const n = await f.read(b.subarray(at, at + 4194304)); if (!n) throw new Error(`${path} ends early`); at += n; }
        return b;
    } finally { f.close(); }
}
