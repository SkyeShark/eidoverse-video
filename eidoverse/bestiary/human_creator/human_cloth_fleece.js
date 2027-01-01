export const TILE = { path: 'work/bestiary/human_creator/cl_hoodie/assets/fleece_face.png', metres: 0.056 };

export function fleece({ page, tile, garment, dye = 0x8b8f96, name = 'fleece', kit }) {
    const T = globalThis.THREE, { texture, uv, vec2, vec3, vec4, float, mix, step, uniform, normalMap, normalView, positionViewDirection, frontFacing, select, fwidth, normalize, smoothstep, attribute } = T;
    const hue = new T.Color(dye).getHSL({}, T.SRGBColorSpace), marl = 1 - Math.min(1, hue.s * 2.2);
    const U = { dye: uniform(new T.Color(dye)), knit: uniform(0.62), heather: uniform(0.30 + 0.90 * marl), fuzz: uniform(0.11), folds: uniform(1), shut: uniform(0.90), nearer: uniform(0.013), open: uniform(new T.Vector4(0, 0, 0, 0)), thighs: [0, 1, 2, 3].map(() => uniform(new T.Vector4(0, 1, 0, 0))) };
    const st = uv(), box = (b) => (b ? step(b[0], st.x).mul(step(st.x, b[2])).mul(step(b[1], st.y)).mul(step(st.y, b[3])) : float(0)), R = garment.rib ?? [0, 2, 2];
    const rib = step(R[1], st.y).mul(step(st.x, R[0]).max(step(R[2], st.y))).toVar(), cord = box(garment.cord).toVar(), metal = (garment.metal ?? []).map(box).reduce((a, b) => a.max(b), float(0)).toVar(), knitted = float(1).sub(cord.max(metal)).toVar();

    const at = st.mul(garment.page_m / TILE.metres).div(mix(float(1), float(1.5 * (garment.rib_scale ?? 1)), rib)), k = texture(tile, at), px = fwidth(at).x.max(fwidth(at).y).mul(1024), near = float(1).sub(smoothstep(1.4, 9.0, px)).mul(knitted).toVar();
    const p = texture(page, st), marks = attribute('_pit', 'vec4'), w = marks.w.toVarying(), inner = step(0.5, w).toVar(), brushed = select(frontFacing, float(0), float(1)).toVar(), lying = float(1).sub(kit.calm(U, marks).mul(0.85)).toVar();
    const slip = p.xy.mul(2).sub(1).mul(lying).mul(U.folds).mul(inner.mul(-2).add(1)), nz = float(1).sub(slip.dot(slip)).max(0.01).sqrt(), slope = k.xy.mul(2).sub(1).mul(U.knit).mul(knitted).mul(mix(float(1), float(0.25), brushed));
    const thread = smoothstep(0.55, 0.92, p.a).mul(knitted).toVar(), wear = p.a.mul(2).min(1).mul(thread.oneMinus()).mul(metal.oneMinus()).toVar(), sky = mix(mix(p.b, float(1).sub(w.div(0.45)).clamp(0, 1), brushed), float(1).sub(w).div(0.45).clamp(0, 1), inner).toVar(), ndv = normalView.dot(positionViewDirection).abs().clamp(0, 1);
    const mat = new T.MeshPhysicalNodeMaterial(); mat.normalNode = normalMap(normalize(vec3(slip.add(slope.mul(nz)), nz)).mul(0.5).add(0.5));

    let c = U.dye.mul(k.a.sub(0.5).mul(U.heather).mul(knitted).add(1)).mul(k.b.sub(0.62).mul(0.62).mul(near).add(1));
    c = c.mul(wear.mul(0.24).add(1)).add(wear.mul(0.016)); c = mix(c, U.dye.mul(1.20).add(0.016), thread.mul(0.62)); c = mix(c, U.dye.mul(1.10).add(0.012).mul(p.b.mul(0.75).add(0.30)), cord); c = c.add(ndv.oneMinus().pow(3).mul(U.fuzz).mul(U.dye.mul(0.62).add(0.10)).mul(metal.oneMinus()));

    const shut = smoothstep(0.04, 0.42, sky).oneMinus().mul(mix(lying, float(1), inner.max(brushed))).mul(knitted).toVar(); c = c.mul(shut.mul(U.shut).oneMinus());

    const lets = sky.mul(0.86).add(0.14), back = lets.div(float(1).sub(U.dye.dot(vec3(0.2126, 0.7152, 0.0722)).mul(lets.oneMinus()))), inside = mix(sky, back, shut).div(shut.mul(U.shut).oneMinus()).toVar();
    c = mix(c, vec3(0.560, 0.530, 0.480), metal); mat.colorNode = vec4(c.mul(mix(float(1), float(0.82), brushed)), 1);
    mat.roughnessNode = mix(float(0.95), float(0.34), metal); mat.metalnessNode = metal; mat.aoNode = mix(float(1), inside, mix(lying, float(1), inner.max(brushed))); mat.vertexNode = kit.nearer(T, U.nearer); mat.positionNode = kit.overThighs(T, U.thighs); mat.side = T.DoubleSide;

    mat.receivedShadowPositionNode = T.positionWorld.add(T.normalWorldGeometry.mul(select(frontFacing, float(0.005), float(-0.005))).mul(smoothstep(0.10, 0.55, sky)).mul(smoothstep(0.42, 0.60, w).oneMinus()));
    mat.maskNode = frontFacing.or(w.lessThan(0.5)); mat.name = name; mat.userData.garment = { uniforms: U };
    return kit.matte(mat);
}
