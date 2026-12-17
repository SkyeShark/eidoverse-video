export function updateBrowFold(wr, expression) {
    if (!wr || !Number.isFinite(wr.restBrow)) return;
    const clamp = x => Number.isFinite(x) ? Math.min(1, Math.max(0,x)) : 0;
    const left = clamp(expression?.browDownLeft);
    const right = clamp(expression?.browDownRight);
    const squeeze = Math.min(left,right) * (1-clamp(expression?.browInnerUp));
    const response = squeeze*squeeze*(3-2*squeeze);
    const rest = wr.restBrow;

    const range = Math.max(0, Math.min(.63, 1.23-rest));
    wr.value.y = rest + range*response*clamp(wr.lines ?? 1);
}
