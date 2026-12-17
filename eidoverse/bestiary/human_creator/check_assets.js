// Run from the repository root. No native renderer or network is needed.
import { readAsset } from './read_asset.js';
import split from './split_assets.json' with { type: 'json' };

for (const [path, spec] of Object.entries(split)) {
    const data = readAsset(path);
    const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', data));
    const hex = Array.from(digest, x => x.toString(16).padStart(2, '0')).join('');
    if (hex !== spec.sha256) throw new Error('SHA-256 mismatch for ' + path);
    console.log('Verified', path, data.byteLength, 'bytes');
}
