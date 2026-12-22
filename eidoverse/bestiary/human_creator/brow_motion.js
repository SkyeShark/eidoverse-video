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

    const both = (a,b) => Math.min(clamp(a),clamp(b)), ease = x => x*x*(3-2*x), lines = clamp(wr.lines ?? 1);
    const raised = Math.max(.8*clamp(expression?.browInnerUp), both(expression?.browOuterUpLeft,expression?.browOuterUpRight));
    const laugh = both(expression?.mouthSmileLeft,expression?.mouthSmileRight)*Math.max(both(expression?.cheekSquintLeft,expression?.cheekSquintRight),both(expression?.eyeSquintLeft,expression?.eyeSquintRight));
    const put = (axis,key,most,top,by) => {
        if(wr[key+'Out'] !== wr.value[axis]) wr[key] = wr.value[axis];
        wr.value[axis] = wr[key] + Math.max(0,Math.min(most,top-wr[key]))*ease(by)*lines;
        wr[key+'Out'] = wr.value[axis];
    };
    put('x','restForehead',.70,1.25,raised);
    put('z','restCrow',.55,1.20,laugh);
}
