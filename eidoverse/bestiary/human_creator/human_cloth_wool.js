const A = 'work/bestiary/human_creator/cl_jumper/assets', LOOPS = [0.072, 0.0726], STITCHES = [16, 22], ROPE = [0.045, 0.066];
export const TILE = { knit: { path: `${A}/wool_knit.png`, metres: LOOPS[0] }, purl: { path: `${A}/wool_purl.png`, metres: LOOPS[0] }, rope: { path: `${A}/wool_cable.png`, metres: ROPE[0] } };

const OPEN = { knit: 0.877, purl: 0.850, rope: 0.818 };

export function wool({ page, tile, garment, dye = 0xd8ccb6, name = 'wool', kit }) {
    const T = globalThis.THREE, { texture, uv, vec2, vec3, vec4, float, mix, step, uniform, normalMap, normalViewGeometry, positionViewDirection, frontFacing, select, dFdx, dFdy, smoothstep, attribute } = T;
    const U = { dye: uniform(new T.Color(dye)), stitch: uniform(1), folds: uniform(1), deep: uniform(1.1), heather: uniform(2.1), fuzz: uniform(0.15), halo: uniform(1.2), nearer: uniform(0.013), open: uniform(new T.Vector4(0, 0, 0, 0)), thighs: [0, 1, 2, 3].map(() => uniform(new T.Vector4(0, 1, 0, 0))) };
    const st = uv(), X = st.mul(garment.page_m).toVar(), dx = dFdx(X).toVar(), dy = dFdy(X).toVar(), marks = attribute('_pit', 'vec4'), w = marks.w.toVarying(), inner = step(0.5, w).toVar(), back = select(frontFacing, float(0), float(1)).toVar(), p = texture(page, st).toVar();
    const purl = smoothstep(0.46, 0.54, p.a).toVar(), rubbed = p.a.sub(purl.mul(0.58)).div(0.42).clamp(0, 1).toVar(), lying = float(1).sub(kit.calm(U, marks).mul(0.85)).toVar();

    let r = vec4(0, 0, 0, 0); for (const [x, top, foot, wound] of garment.ropes ?? []) r = r.add(vec4(x, foot, wound, 1).mul(step(x, X.x).mul(step(X.x, x + ROPE[0])).mul(step(top, X.y)).mul(step(X.y, foot))));
    const at = r.toVar(), wound = mix(float(1), at.z, at.w).toVar(), inside = X.x.sub(at.x).sub(ROPE[0] / 2).abs(), rope = at.w.mul(back.oneMinus()).mul(smoothstep(ROPE[0] / 2 - 0.0002, ROPE[0] / 2 - 0.0016, inside)).mul(smoothstep(0.0002, 0.0036, at.y.sub(X.y))).toVar(), purled = mix(purl, purl.oneMinus(), back).toVar();

    const four = 4 * garment.stitch[0], share = garment.knit ?? 0.5, ribbed = (garment.ribs ?? []).map(([a, b, c, d]) => step(a, X.x).mul(step(X.x, c)).mul(step(b, X.y)).mul(step(X.y, d))).reduce((q, v) => q.max(v), float(0)), start = 0.25 - share / 2, f = X.x.div(four).sub(start), whole = f.floor(), part = f.sub(whole), wide = select(part.lessThan(share), part.div(2 * share), part.sub(share).div(2 * (1 - share)).add(0.5));
    const loops = vec2(mix(X.x, whole.add(wide).mul(four), ribbed), X.y).div(vec2(...LOOPS)).toVar(), lx = dFdx(loops).toVar(), ly = dFdy(loops).toVar();

    const strip = loops.x.mul(4).floor(), any = (n) => { const h = n.mul(0.1031).fract(), g = h.mul(h.add(33.33)); return g.mul(g.add(g)).fract(); }, other = loops.add(vec2(any(strip.add(3)).mul(STITCHES[0]).floor().div(STITCHES[0]), any(strip.add(71)).mul(STITCHES[1]).floor().div(STITCHES[1]))).toVar();
    const k1 = texture(tile.knit, other).grad(lx, ly), k2 = texture(tile.purl, other).grad(lx, ly), turned = vec2(wound, 1), k3 = texture(tile.rope, vec2(X.x.sub(at.x).div(ROPE[0]).sub(0.5).mul(wound).add(0.5), X.y.sub(at.y).div(ROPE[1]))).grad(dx.div(vec2(...ROPE)).mul(turned), dy.div(vec2(...ROPE)).mul(turned));

    const run = dx.length().max(dy.length()).div(garment.stitch[0]).toVar(), near = smoothstep(0.18, 0.55, run).oneMinus().toVar();
    const k = mix(mix(k1, k2, purled), k3, rope).toVar(), mean = mix(mix(float(OPEN.knit), float(OPEN.purl), purled), float(OPEN.rope), rope), slopeOf = (c, least) => { const s = c.xy.mul(2).sub(1).toVar(); return s.div(float(1).sub(s.dot(s)).max(least).sqrt()); };
    const large = slopeOf(p, 0.10).mul(U.folds).mul(lying).mul(back.mul(-2).add(1)), small = slopeOf(k, 0.06).mul(mix(vec2(1, 1), turned, rope)).mul(U.stitch).mul(near), s = large.add(small).toVar(), held = s.mul(float(2.4).div(s.length().max(2.4)));
    const mat = new T.MeshPhysicalNodeMaterial(); mat.normalNode = normalMap(vec3(held, 1).normalize().mul(0.5).add(0.5));

    const gone = (garment.sleeves ?? []).map(([a, b, c, d], i) => step(a, X.x).mul(step(X.x, c)).mul(step(b, X.y)).mul(step(X.y, d)).mul(i ? U.open.y.max(U.open.w) : U.open.x.max(U.open.z))).reduce((q, v) => q.add(v), float(0)), light = smoothstep(0.02, 0.35, gone);
    const sky = mix(mix(float(1), mix(p.b, p.b.max(0.86), light), mix(lying, float(1), inner)), float(0.34), back).toVar(), lies = k.b.sub(mean).mul(U.stitch).mul(near.mul(0.65).add(0.35)).toVar(), hue = U.dye.div(U.dye.r.max(U.dye.g).max(U.dye.b).max(0.002)), depth = lies.negate().mul(1.5).clamp(0, 1);

    const top = U.dye.r.max(U.dye.g).max(U.dye.b), low = U.dye.r.min(U.dye.g).min(U.dye.b), grey = smoothstep(0.12, 0.45, top.sub(low).div(top.max(0.002))).oneMinus().mul(smoothstep(0.25, 0.55, top).oneMinus()), fibres = U.heather.mul(grey.mul(0.6).add(1));
    let c = U.dye.mul(k.a.sub(0.5).mul(fibres).add(1)).mul(lies.mul(U.deep).add(1).max(0.10)).mul(mix(vec3(1, 1, 1), hue.mul(hue), depth)); c = c.mul(rubbed.mul(0.10).add(1)).add(rubbed.mul(0.010));

    const rim = normalViewGeometry.dot(positionViewDirection).abs().clamp(0, 1).oneMinus().toVar(), hair = U.dye.mul(0.88).add(0.055); c = c.add(hair.mul(rim.pow(2.6)).mul(U.fuzz));
    mat.colorNode = vec4(c.mul(sky.mul(0.62).add(0.38)), 1); mat.roughnessNode = float(0.96); mat.metalnessNode = float(0); mat.aoNode = sky.mul(lies.mul(0.6).add(1).clamp(0, 1));
    mat.vertexNode = kit.nearer(T, U.nearer); mat.positionNode = kit.overThighs(T, U.thighs); mat.side = T.DoubleSide; mat.maskNode = frontFacing.or(w.lessThan(0.5)); mat.name = name; mat.userData.garment = { uniforms: U };
    kit.matte(mat); const setup = mat.setupLightingModel.bind(mat);
    mat.setupLightingModel = (builder) => {
        const model = setup(builder), direct = model.direct.bind(model);

        model.direct = (args, b) => { const l = args.lightDirection, over = normalViewGeometry.dot(l), reaches = over.max(0).add(sky.mul(sky).mul(2)).sub(1).clamp(0, 1).toVar(); direct({ ...args, lightColor: args.lightColor.mul(reaches) }, b); const from = positionViewDirection.dot(l).negate().mul(0.5).add(0.5).clamp(0, 1), falls = over.mul(0.5).add(0.5).clamp(0, 1); args.reflectedLight.directDiffuse.addAssign(args.lightColor.mul(hair).mul(rim.pow(3)).mul(from.mul(from)).mul(falls).mul(sky).mul(reaches).mul(U.halo).mul(0.3183)); };
        return model;
    };
    return mat;
}
