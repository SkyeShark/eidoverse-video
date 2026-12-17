import split from './split_assets.json' with { type: 'json' };

// The two base meshes and the two full-resolution skin packs are stored in
// sequential parts. Fill the final buffer directly to avoid another full copy.
export function readAsset(path) {
    if (!Object.hasOwn(split, path)) return Deno.readFileSync(path);
    const { bytes, parts } = split[path];
    const data = new Uint8Array(bytes);
    let offset = 0;
    for (const [index, length] of parts.entries()) {
        const name = path + '.part' + String(index).padStart(2, '0');
        const file = Deno.openSync(name, { read: true });
        try {
            const end = offset + length;
            if (file.statSync().size !== length || end > bytes) {
                throw new Error('Wrong asset size for ' + name);
            }
            while (offset < end) {
                const n = file.readSync(data.subarray(offset, end));
                if (!n) throw new Error('Unexpected end of ' + name);
                offset += n;
            }
        } finally {
            file.close();
        }
    }
    if (offset !== bytes) throw new Error('Incomplete asset ' + path);
    return data;
}
