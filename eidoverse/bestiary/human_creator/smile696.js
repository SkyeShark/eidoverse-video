import { sampleSmile659 } from './smile659.js';
import arcs from './smile696.json' with { type: 'json' };

export function sampleSmile696(seconds) {
    const p = sampleSmile659('bright', seconds);
    const f = Math.min(89, Math.max(0, seconds * 30));
    const i = Math.floor(f), j = Math.min(i + 1, 89);
    for (const [key, a] of Object.entries(arcs)) {
        p.expr[key] = a[i] + (a[j] - a[i]) * (f - i);
    }
    return p;
}
