export const TILE = { path: 'work/bestiary/human_creator/clothes/assets/knit_jersey.png', metres: 0.060 };

export function sock({ page, tile, garment, dye = 0xefeeea, name = 'sock', kit }) {
    const T = globalThis.THREE, { texture, uv, vec3, vec4, float, mix, uniform, normalMap, normalView, positionViewDirection, frontFacing, select, fwidth, normalize, smoothstep, attribute } = T;
    const U = { dye: uniform(new T.Color(dye)), knit: uniform(0.55), heather: uniform(0.9), fuzz: uniform(0.10), folds: uniform(1.0), nearer: uniform(0.0015), open: uniform(new T.Vector4(0, 0, 0, 0)) };
    const st = uv(), at = st.mul(garment.page_m / (TILE.metres * 1.25)), k = texture(tile, at), p = texture(page, st), wear = p.a.mul(2).min(1), px = fwidth(at).x.max(fwidth(at).y).mul(1024), near = float(1).sub(smoothstep(1.2, 7.0, px)), slip = p.xy.mul(2).sub(1), n = vec3(slip, float(1).sub(slip.dot(slip)).max(0.01).sqrt());
    const mat = new T.MeshPhysicalNodeMaterial(), ndv = normalView.dot(positionViewDirection).abs().clamp(0, 1), slope = k.xy.mul(2).sub(1).mul(U.knit).mul(p.b.mul(0.7).add(0.3));
    mat.normalNode = normalMap(normalize(vec3(n.xy.mul(U.folds).add(slope.mul(n.z)), n.z)).mul(0.5).add(0.5));
    let c = U.dye.mul(k.a.sub(0.5).mul(U.heather).add(1)).mul(mix(float(1), k.b.mul(0.35).add(0.82), near)).mul(p.b.mul(0.42).add(0.58)); c = c.mul(wear.mul(0.10).add(1)); c = c.add(float(1).sub(ndv).pow(3).mul(U.fuzz).mul(U.dye.mul(0.6).add(0.1)));
    mat.colorNode = vec4(c.mul(select(frontFacing, float(1), float(0.72))), 1); mat.roughnessNode = float(0.95); mat.metalnessNode = float(0); mat.aoNode = p.b; mat.vertexNode = kit.nearer(T, U.nearer); mat.side = T.DoubleSide; mat.maskNode = frontFacing.or(attribute('_pit', 'vec4').w.toVarying().lessThan(0.5)); mat.name = name; mat.userData.garment = { uniforms: U };
    return kit.matte(mat);
}
