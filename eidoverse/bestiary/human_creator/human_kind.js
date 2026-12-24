const NAMES = /\bNodeBuffer_(\d+)/g, counted = (text) => { if (!text || !text.includes('NodeBuffer_')) return text; const at = new Map(); return text.replace(NAMES, (_, n) => { let i = at.get(n); if (i === undefined) at.set(n, (i = at.size)); return `NodeBuffer_${i}`; }); };
const done = new WeakSet();

export function sameTexts(renderer) {
    const nodes = renderer?._nodes; if (!nodes) return false;
    if (done.has(nodes)) return true;
    const make = nodes._createNodeBuilderState; if (typeof make !== 'function') return false;
    nodes._createNodeBuilderState = function (...a) {
        const st = make.apply(this, a);
        for (const k of ['vertexShader', 'fragmentShader', 'computeShader']) if (typeof st?.[k] === 'string') st[k] = counted(st[k]);
        return st;
    };
    done.add(nodes); return true;
}
