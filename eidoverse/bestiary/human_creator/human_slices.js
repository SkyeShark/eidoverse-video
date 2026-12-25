let until = Infinity, running = null;

export const due = (needs = 0) => until !== Infinity && performance.now() + needs >= until;

export const tooLate = () => { const p = running?.change ? running : null; return () => { if (p?.signal?.aborted) return false; if (p) p.signal = null; return true; }; };

function stretch(it, how, x, end, pace = null) {
    const was = until, who = running;
    until = end; running = pace;
    try { return it[how](x); } finally { until = was; running = who; }
}

export function through(it) {
    for (;;) {
        const r = stretch(it, 'next', undefined, Infinity);
        if (r.done) return r.value;
        if (r.value !== undefined) throw new Error('[human_slices] this part has to wait for something: whole(), not through()');
    }
}

export async function whole(it) {
    let how = 'next', x;
    for (;;) {
        const r = stretch(it, how, x, Infinity);
        if (r.done) return r.value;
        how = 'next'; x = undefined;
        if (r.value !== undefined) try { x = await r.value; } catch (e) { how = 'throw'; x = e; }
    }
}

export class Pace {
    constructor(o = {}) {
        const { ms = 6, breathe = null, signal = null } = o === true ? {} : o;
        Object.assign(this, { ms, signal, breathe, end: -Infinity, port: null, breath: null });
        if (breathe) return;

        const { port1, port2 } = new MessageChannel(), waiting = [];
        port1.onmessage = () => waiting.shift()?.(); this.port = port1;
        this.breathe = () => new Promise((r) => { waiting.push(r); port2.postMessage(0); });
    }

    async rest(needs = 0) {

        if (performance.now() + needs >= this.end) await (this.breath ||= Promise.resolve(this.breathe()).finally(() => { this.breath = null; this.end = performance.now() + this.ms; }));
        if (this.signal?.aborted) throw this.signal.reason ?? new DOMException('nobody waits for this person any more', 'AbortError');
    }
    close() { this.port?.close(); }
}

export async function sliced(it, pace) {
    let how = 'next', x, done = false;
    try {
        for (;;) {
            await pace.rest();
            const r = stretch(it, how, x, pace.end, pace);
            if (r.done) { done = true; return r.value; }
            how = 'next'; x = undefined;

            if (r.value === undefined) pace.end = -Infinity; else try { x = await r.value; } catch (e) { how = 'throw'; x = e; }
        }
    } finally {
        if (!done) it.return?.();
        pace.close();
    }
}

export const UNTOUCHED = new WeakSet();

export const clear = (a) => { if (!UNTOUCHED.delete(a)) a.fill(0); };
const ROOMS = {};

export const roomFor = (name, n) => (ROOMS[name]?.length >= n ? ROOMS[name] : (ROOMS[name] = new Float64Array(n)));

export const rowsOf = (a) => (a.isInterleavedBufferAttribute || a.normalized ? Float64Array.from({ length: a.count * a.itemSize }, (_, k) => a.getComponent(Math.floor(k / a.itemSize), k % a.itemSize)) : a.array);

export function stamp(a, from = 0, to = a.length) {
    const size = a.BYTES_PER_ELEMENT, at = a.byteOffset + from * size, many = (to - from) * size, W = at % 4 || many % 4 ? a.subarray(from, to) : new Uint32Array(a.buffer, at, many / 4);
    let g = 0x5bd1e995 | 0, h = 0x9747b28c | 0;
    for (let i = 0; i < W.length; i++) {
        let k = Math.imul(W[i], 0xcc9e2d51), q = Math.imul(W[i], 0x239b961b);
        k = Math.imul((k << 15) | (k >>> 17), 0x1b873593); q = Math.imul((q << 16) | (q >>> 16), 0xab0e9789);
        h ^= k; h = (Math.imul((h << 13) | (h >>> 19), 5) + 0xe6546b64) | 0;
        g ^= q; g = (Math.imul((g << 17) | (g >>> 15), 5) + 0x561ccd1b) | 0;
    }
    return (h >>> 0) * 2097152 + (g >>> 11);
}

const words = (a) => (a.byteOffset & 3 || a.byteLength & 3 ? null : new Uint32Array(a.buffer, a.byteOffset, a.byteLength >> 2));
function sameWords(a, b) { for (let i = 0, n = a.length; i < n; i++) if (a[i] !== b[i]) return false; return true; }
const alike = (a, b) => {
    if (a === b) return true;
    if (!ArrayBuffer.isView(a) || !ArrayBuffer.isView(b) || a.length !== b.length || a.constructor !== b.constructor) return false;
    const p = words(a), q = words(b);
    if (p && q) return sameWords(p, q);
    for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false;
    return true;
};

const FIRST = new WeakMap(), LIKES = [];
export function fixed(a) {
    if (!a) return a;
    let c = FIRST.get(a); if (c) return c;
    const i = LIKES.findIndex((l) => alike(l, a));
    if (i >= 0) [c] = LIKES.splice(i, 1); else c = a;
    LIKES.unshift(c); if (LIKES.length > 64) LIKES.pop();
    FIRST.set(a, c);
    return c;
}
const quick = (a, b) => a === b || (ArrayBuffer.isView(a) && ArrayBuffer.isView(b) && a.length === b.length);
export class Tables {
    constructor(most = 8) { this.most = most; this.rows = []; }
    get(key) {

        const i = this.rows.findIndex((r) => r.key.length === key.length && r.key.every((k, j) => quick(k, key[j])) && r.key.every((k, j) => alike(k, key[j])));
        if (i < 0) return undefined;
        const [r] = this.rows.splice(i, 1);
        this.rows.unshift(r);
        return r.value;
    }

    set(key, value) { this.rows.unshift({ key, value }); if (this.rows.length > this.most) this.rows.pop(); return value; }
}
