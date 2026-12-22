import { readAsset } from './read_asset.js';

const caches = new Map();

export async function parseShared(bytes, key = null, { vrm = false, skip = null } = {}) {
    const loader = new globalThis.GLTFLoader();
    if (vrm && globalThis.VRMLoaderPlugin) loader.register((p) => new globalThis.VRMLoaderPlugin(p));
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
        loader.register((parser) => ({
            name: 'BESTIARY_SHARED_TEXTURES',
            loadTexture(i) {
                if (skip && !skips) skips = skip(parser.json) || new Set();
                if (!cache.has(i)) cache.set(i, skips && skips.has(i) ? Promise.resolve(standIn()) : parser.loadTexture(i));
                return cache.get(i);
            },
        }));
    }

    const whole = bytes.byteOffset === 0 && bytes.byteLength === bytes.buffer.byteLength;
    const buf = whole ? bytes.buffer : bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
    return await new Promise((res, rej) => loader.parse(buf, '', res, rej));
}

export function letGo(gltf, bytes) {
    const p = gltf?.parser, b = p?.extensions?.KHR_binary_glTF;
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
