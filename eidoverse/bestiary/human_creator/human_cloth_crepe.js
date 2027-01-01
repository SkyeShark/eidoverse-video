const A = 'work/bestiary/human_creator/cl_dress/assets';
export const TILE = { grain: { path: `${A}/crepe_grain.png`, metres: 0.0512 }, print: { path: `${A}/crepe_print.png`, metres: 0.2048 } };

const OPEN = 0.768;

const WHITE = 0.79;

export function crepe({ page, tile, garment, dye = 0x7c2f3a, name = 'crepe', kit }) {
    const T = globalThis.THREE, { texture, uv, vec2, vec3, vec4, float, mix, step, uniform, normalMap, normalView, normalViewGeometry, positionGeometry, transformNormalToView, positionViewDirection, frontFacing, select, smoothstep, attribute } = T, ink = (c) => uniform(new T.Color(c));
    const U = { dye: ink(dye), print: uniform(garment.print ?? 0), blossom: ink(0xddd0bd), leaf: ink(0x6f7c58), heart: ink(0xb9772e), weave: uniform(1), folds: uniform(1), deep: uniform(0.85), bounce: uniform(0.8), soft: uniform(0.09), sheen: uniform(1), fuzz: uniform(0.060), through: uniform(1), nearer: uniform(0.009), open: uniform(new T.Vector4(0, 0, 0, 0)) };
    if (garment.legs) U.legs = Array.from({ length: 8 }, () => uniform(new T.Vector4(0, 1, 0, 0)));
    const st = uv(), marks = attribute('_pit', 'vec4'), w = marks.w.toVarying(), turned = select(frontFacing, float(1), float(-1)).toVar(), back = turned.mul(-0.5).add(0.5), inside = step(0.5, w).max(back).toVar(), lying = float(1).sub(kit.calm(U, marks).mul(0.85)).toVar(), p = texture(page, st);

    const [from, size] = garment.gores ?? [2, 1], flat = st.mul(garment.page_m).div(mix(float(1), float(size), step(from, st.y))), along = (garment.along ?? []).map(([a, b, c, d]) => step(a, st.x).mul(step(st.x, c)).mul(step(b, st.y)).mul(step(st.y, d))).reduce((q, v) => q.max(v), float(0)).toVar(), cloth = mix(flat, vec2(flat.y, flat.x.negate()), along), k = texture(tile.grain, cloth.div(TILE.grain.metres)), m = texture(tile.print, cloth.div(TILE.print.metres));
    const thread = smoothstep(0.50, 0.74, p.a).toVar(), thin = p.a.div(0.42).min(1).toVar(), slope = (c, least) => { const s = c.xy.mul(2).sub(1).toVar(); return s.div(float(1).sub(s.dot(s)).max(least).sqrt()); };

    const large = slope(p, 0.10).mul(U.folds).mul(lying).toVar(), yarn = slope(k, 0.10), grain = mix(yarn, vec2(yarn.y.negate(), yarn.x), along).mul(U.weave).mul(thread.mul(-0.7).add(1)), s = large.mul(inside.mul(-2).add(1)).add(grain).toVar(), held = s.mul(float(2.6).div(s.length().max(2.6)));
    const mat = new T.MeshPhysicalNodeMaterial(); mat.normalNode = normalMap(vec3(held, 1).normalize().mul(0.5).add(0.5));

    const top = U.dye.r.max(U.dye.g).max(U.dye.b), dyed = U.dye.mul(float(1).sub(top.mul(top).mul(1 - WHITE))).toVar(), lum = dyed.dot(vec3(0.2126, 0.7152, 0.0722)).toVar(), least = float(0.20).sub(lum.mul(0.14)).max(0.10).toVar(), seen = mix(mix(float(1), p.b, lying), thin.mul(0.46).add(0.34), inside).mul(least.oneMinus()).add(least).toVar(), sky = seen.div(float(1).sub(lum.mul(0.62).mul(seen.oneMinus()))).toVar(), pure = U.dye.div(top.max(0.002));

    const weave = k.b.sub(OPEN).mul(0.50).add(1).mul(k.a.sub(0.5).mul(1.1).add(1)), prints = U.print.mul(mix(float(1), float(0.34), inside)).mul(thread.mul(-0.6).add(1)), lie = m.a.sub(0.5).mul(0.34).add(0.90), deep = m.a.mul(0.42).add(0.79); let c = vec3(dyed); c = mix(c, U.leaf.mul(deep), m.g.mul(lie).mul(prints)); c = mix(c, U.blossom.mul(deep), m.r.mul(lie).mul(prints)); c = mix(c, U.heart.mul(deep), m.b.mul(lie).mul(prints)); const hue = c.toVar();
    c = mix(hue.mul(weave), dyed.mul(1.08).add(0.010), thread.mul(0.55)).mul(mix(vec3(1, 1, 1), pure, seen.oneMinus().mul(0.10)));
    c = c.add(normalView.dot(positionViewDirection).abs().clamp(0, 1).oneMinus().pow(3).mul(U.fuzz).mul(dyed.mul(0.6).add(0.12)));
    mat.colorNode = vec4(c, 1); mat.roughnessNode = float(0.82); mat.metalnessNode = float(0); mat.aoNode = sky; mat.vertexNode = kit.nearer(T, U.nearer); if (U.legs) mat.positionNode = kit.overLegs(T, U.legs); mat.side = T.DoubleSide; mat.maskNode = frontFacing.or(w.lessThan(0.5)); mat.name = name; mat.userData.garment = { uniforms: U };
    kit.matte(mat, 0.014, 0.10); const setup = mat.setupLightingModel.bind(mat), face = normalViewGeometry.mul(turned);

    const tilt = large.dot(large).min(2.0).mul(0.42).toVar(), shut = seen.oneMinus().clamp(0, 1).toVar(), away = transformNormalToView(vec3(positionGeometry.x, float(0), positionGeometry.z.sub(0.04)).normalize()).toVarying(), gathers = garment.legs || garment.hangs ? 0.35 : 1;
    mat.setupLightingModel = (builder) => {
        const model = setup(builder), direct = model.direct.bind(model);
        model.direct = (args, b) => {
            const l = args.lightDirection, over = face.dot(l).toVar(), low = over.max(0.03), t2 = float(1).div(low.mul(low)).sub(1), shade = float(2).div(tilt.mul(t2).add(1).sqrt().add(1)).mul(smoothstep(-0.06, 0.10, over)), edge = shut.sqrt(), reaches = mix(float(1), smoothstep(edge.sub(0.40), edge.add(0.15), over), shut.mul(gathers)), share = mix(float(1), shade.mul(reaches), U.deep.mul(inside.mul(-0.5).add(1))).toVar(), rl = args.reflectedLight, spec = rl.directSpecular.toVar(), lamp = args.lightNode?.baseColorNode ?? args.lightColor;
            direct({ ...args, lightColor: args.lightColor.mul(share) }, b); rl.directSpecular.assign(spec.add(rl.directSpecular.sub(spec).mul(U.sheen)));
            const n = normalView.dot(l), round = n.add(U.soft).div(U.soft.add(1)).clamp(0, 1).sub(n.clamp(0, 1)).max(0); rl.directDiffuse.addAssign(args.lightColor.mul(hue).mul(round).mul(smoothstep(-0.10, 0.18, over)).mul(reaches).mul(0.3183));
            rl.directDiffuse.addAssign(lamp.mul(hue.mul(hue)).mul(shut).mul(away.normalize().dot(l).clamp(0, 1)).mul(inside.oneMinus()).mul(U.bounce).mul(0.3183 * 0.5));
            rl.directDiffuse.addAssign(lamp.mul(hue.mul(hue.sqrt())).mul(over.negate().clamp(0, 1)).mul(thin).mul(mix(float(0.05), float(0.42), back)).mul(U.through).mul(0.3183));
        };
        return model;
    };
    return mat;
}
