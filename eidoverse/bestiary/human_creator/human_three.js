const DONE = new WeakSet();

export function honest(renderer) {
    const B = renderer?.backend; if (!B || DONE.has(B) || typeof B.updateBindings !== 'function' || typeof B.createBindings !== 'function') return; DONE.add(B);
    const own = new Map(), number = (group, index) => {
        if (!(index > 0)) return index; let list = ''; for (const b of group.bindings) if (b.isSampledTexture) list += `${b.texture?.id ?? 0},`;
        let n = own.get(list); if (n === undefined) own.set(list, (n = own.size + 1)); return n;
    };
    for (const what of ['createBindings', 'updateBindings']) { const was = B[what]; B[what] = function (group, all, index, version) { return was.call(this, group, all, number(group, index), version); }; }
}
