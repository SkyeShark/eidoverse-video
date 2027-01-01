export const TILE = { path: 'work/bestiary/human_creator/cl_jeans/assets/denim_twill.png', metres: 0.0288 };

const WEFT = { near: 0.168, afar: 0.125 };

export function denim({ page, tile, garment, dye = 0x34486b, name = 'denim', kit, cloth = null }) {
    const T = globalThis.THREE, { texture, uv, vec2, vec3, vec4, float, mix, step, uniform, normalMap, normalView, positionViewDirection, frontFacing, select, fwidth, normalize, smoothstep, attribute } = T;
    const U = { dye: uniform(new T.Color(dye)), thread: uniform(new T.Color(0.560, 0.270, 0.075)), weave: uniform(0.85), fade: uniform(1), folds: uniform(1), nearer: uniform(0.005), open: uniform(new T.Vector4(0, 0, 0, 0)) };

    const own = cloth ? Object.assign(U, { warp: uniform(new T.Color()), heart: uniform(new T.Color()), raw: uniform(new T.Color()), copper: uniform(new T.Color()), nickel: uniform(new T.Color()), worn: uniform(0) }) : null, D = own ? own.warp : U.dye;
    const st = uv(), marks = attribute('_pit', 'vec4'), w = marks.w.toVarying(), z = marks.z.toVarying(), inner = step(0.5, w).toVar(), along = step(1.5, z).toVar(), back = select(frontFacing, float(0), float(1)).toVar();
    const reverse = smoothstep(0.0, 0.10, z).mul(along.oneMinus()).mul(inner).max(back).toVar();

    const flat = st.mul(garment.page_m / TILE.metres), at = mix(flat, vec2(flat.y, flat.x.negate()).div(z.sub(1).max(0.5)), along), k = texture(tile, at), ks = k.xy.mul(2).sub(1), turned = mix(ks, vec2(ks.y.negate(), ks.x), along), px = fwidth(at).x.max(fwidth(at).y).mul(1024), near = float(1).sub(smoothstep(1.5, 10.0, px)).toVar();
    const p = texture(page, st), lying = float(1).sub(kit.calm(U, marks).mul(0.85)).toVar(), dot = ([u, v, r]) => smoothstep(r * 1.06, r * 0.94, st.sub(vec2(u, v)).length()), copper = (garment.rivets ?? []).map(dot).reduce((a, b) => a.max(b), float(0)).toVar(), nickel = (garment.button ? dot(garment.button) : float(0)).toVar(), metal = copper.max(nickel).toVar(), woven = metal.oneMinus().toVar();
    const thread = smoothstep(0.50, 0.74, p.a).mul(woven).toVar(), wear = p.a.div(0.42).min(1).mul(smoothstep(0.42, 0.54, p.a).oneMinus()).toVar(), sky = mix(p.b, float(1).sub(w).div(0.45).clamp(0, 1), inner).toVar(), ndv = normalView.dot(positionViewDirection).abs().clamp(0, 1);
    const slip = p.xy.mul(2).sub(1).mul(mix(lying, float(1), metal)).mul(U.folds).mul(inner.mul(-2).add(1)), nz = float(1).sub(slip.dot(slip)).max(0.01).sqrt(), slope = turned.mul(U.weave).mul(woven).mul(thread.mul(-0.6).add(1));
    const mat = new T.MeshPhysicalNodeMaterial(); mat.normalNode = normalMap(normalize(vec3(slip.add(slope.mul(nz)), nz)).mul(0.5).add(0.5));

    const lum = D.dot(vec3(0.2126, 0.7152, 0.0722)), indigo = vec3(lum).add(D.sub(lum).mul(1.8)).max(0.002).mul(0.92), heart = own ? own.heart : vec3(0.335, 0.430, 0.560), raw = own ? own.raw : mix(vec3(0.500, 0.530, 0.545), D, 0.16), rub = own ? mix(wear.mul(0.3), smoothstep(0.10, 0.50, wear), own.worn).mul(U.fade).min(1).mul(marks.y.abs().mul(smoothstep(-0.04, 0.0, T.positionGeometry.z).oneMinus()).mul(-0.66).add(1).toVarying()).toVar()                                                                                                                                                                                               : wear.mul(U.fade), e = rub.mul(1.05).add(k.a.sub(0.5).mul(near).mul(rub.mul(rub.oneMinus())).mul(3.0)).clamp(0, 1).mul(0.84), warp = mix(indigo, heart.mul(D.mul(0.9).add(0.82)), e);
    const weft = k.b.mul(mix(float(WEFT.afar / WEFT.near), float(1), near)), light = k.a.mul(2), face = mix(warp, raw, weft).mul(light), wrong = mix(raw, D.mul(0.95), weft.oneMinus().mul(0.30)).mul(light.mul(0.6).add(0.4));
    let c = mix(face, wrong, reverse); c = mix(c, U.thread.mul(mix(float(1), light, near.mul(0.5))).mul(wear.mul(0).add(1)), thread.mul(0.94));
    c = c.add(ndv.oneMinus().pow(3).mul(0.05).mul(D.mul(0.6).add(0.10)).mul(woven));
    const rubbed = p.a.div(0.42).min(1); c = mix(c, (own ? own.copper : vec3(0.620, 0.330, 0.210)).mul(rubbed.mul(0.55).add(0.45)), copper); c = mix(c, (own ? own.nickel : vec3(0.430, 0.400, 0.350)).mul(rubbed.mul(0.75).add(0.35)), nickel);
    mat.colorNode = vec4(c.mul(mix(mix(float(1), p.b.mul(0.42).add(0.58), lying), float(1), inner)), 1);
    mat.roughnessNode = mix(float(0.94), mix(float(0.52), float(0.34), rubbed), metal); mat.metalnessNode = metal; mat.aoNode = mix(float(1), sky, mix(lying, float(1), inner)); mat.vertexNode = kit.nearer(T, U.nearer); mat.side = T.DoubleSide; mat.maskNode = frontFacing.or(w.lessThan(0.5)); mat.name = name; mat.userData.garment = { uniforms: U };
    return kit.matte(mat);
}
