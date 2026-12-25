export const TILE = { path: 'work/bestiary/human_creator/cl_sneakers/assets/weave_canvas.png', metres: 0.024 };

const WHAT = {
    canvas: { rough: 0.94, f0: 0.022, f90: 0.10 }, tape: { rough: 0.92, f0: 0.022, f90: 0.10 },
    rubber: { colour: [0.80, 0.77, 0.685], rough: 0.58, f0: 0.040, f90: 0.50 }, tread: { colour: [0.66, 0.62, 0.535], rough: 0.72, f0: 0.040, f90: 0.35 },
    lace: { colour: [0.93, 0.925, 0.90], rough: 0.90, f0: 0.022, f90: 0.10 }, tip: { colour: [0.74, 0.735, 0.70], rough: 0.32, f0: 0.045, f90: 0.90 },
    metal: { colour: [0.660, 0.609, 0.526], rough: 0.30, f0: 0.045, f90: 1.0 }, lining: { colour: [0.60, 0.565, 0.485], rough: 0.95, f0: 0.022, f90: 0.08 }, insole: { colour: [0.47, 0.435, 0.37], rough: 0.95, f0: 0.022, f90: 0.08 },
};

export function canvas_shoe({ page, tile, garment, dye = 0xe6e2d8, name = 'canvas_shoe', kit }) {
    const T = globalThis.THREE, { texture, uv, vec3, vec4, float, mix, step, uniform, normalMap, normalView, positionViewDirection, frontFacing, select, fwidth, normalize, smoothstep } = T;
    const U = { dye: uniform(new T.Color(dye)), thread: uniform(new T.Color(0.72, 0.69, 0.61)), weave: uniform(0.75), heather: uniform(0.36), folds: uniform(1.0), dirt: uniform(0.55), nearer: uniform(0.003), open: uniform(new T.Vector4(0, 0, 0, 0)) };
    const st = uv(), box = ([a, b, c, d]) => step(a, st.x).mul(step(st.x, c)).mul(step(b, st.y)).mul(step(st.y, d)), is = Object.fromEntries(Object.keys(WHAT).map((k) => [k, (garment.parts?.[k] ?? []).map(box).reduce((a, b) => (a ? a.max(b) : b), null)?.toVar() ?? null]));

    const each = (f) => Object.keys(WHAT).reduce((v, k) => (k === 'canvas' || !is[k] ? v : mix(v, f(k, WHAT[k]), is[k])), f('canvas', WHAT.canvas)), not = (...k) => k.reduce((v, q) => (is[q] ? v.mul(float(1).sub(is[q])) : v), float(1)), woven = not('rubber', 'tread', 'lace', 'metal', 'tip');

    const fine = mix(mix(float(1), float(1.55), is.tape ?? float(0)), float(1.8), (is.lining ?? float(0)).max(is.insole ?? 0)), scale = mix(fine, float(2.6), is.lace ?? float(0)), at = st.mul(garment.page_m / TILE.metres).mul(scale.div(1)), k = texture(tile, at), p = texture(page, st);
    const thread = smoothstep(0.55, 0.95, p.a), wear = p.a.mul(2).min(1).mul(float(1).sub(thread)), px = fwidth(at).x.max(fwidth(at).y).mul(1024), near = float(1).sub(smoothstep(2.0, 9.0, px)), slip = p.xy.mul(2).sub(1).mul(float(1).sub(smoothstep(0.30, 0.80, p.a).mul(0.60))), n = vec3(slip, float(1).sub(slip.dot(slip)).max(0.01).sqrt());
    const slope = k.xy.mul(2).sub(1).mul(U.weave).mul(woven.mul(float(1).sub(thread)).max((is.lace ?? float(0)).mul(0.25)));
    const mat = new T.MeshPhysicalNodeMaterial(), ndv = normalView.dot(positionViewDirection).abs().clamp(0, 1), metal = is.metal ?? float(0), mark = T.attribute('_pit', 'vec4').toVarying(), open = p.b.mul(float(1).sub(mark.x.clamp(0, 1).mul(0.55)));
    mat.normalNode = normalMap(normalize(vec3(n.xy.mul(U.folds).add(slope.mul(n.z)), n.z)).mul(0.5).add(0.5));

    const yarn = k.a.sub(0.5).mul(U.heather).add(1).mul(mix(float(1), k.b.mul(0.55).add(0.68), near)), cloth = U.dye.mul(yarn), worn = mix(cloth, cloth.mul(1.18).add(0.055), wear.mul(0.75));
    const sewn = mix(worn, U.dye.mul(0.45).add(U.thread.mul(0.62)).mul(mix(float(1), k.a.mul(0.5).add(0.75), near)), smoothstep(0.42, 0.85, p.a).mul(0.95)), ground = float(1).sub(wear.mul(U.dirt).mul(0.62)), soil = vec3(1.0, 0.955, 0.87);
    let c = each((w, m) => (w === 'canvas' ? sewn : w === 'tape' ? sewn.mul(0.93) : w === 'rubber' || w === 'tread' ? vec3(...m.colour).mul(ground).mul(mix(vec3(1), soil, wear.mul(U.dirt))) : w === 'metal' || w === 'tip' ? vec3(...m.colour) : vec3(...m.colour).mul(k.a.sub(0.5).mul(0.9).add(1)).mul(mix(float(1), k.b.mul(0.35).add(0.78), near.mul(woven)))));
    c = c.mul(mix(smoothstep(0.0, 0.62, open).mul(0.55).add(0.45), float(1), metal.mul(0.7).max(smoothstep(0.30, 0.60, p.a)))).mul(mix(float(0.03), float(1), smoothstep(0.02, 0.20, p.b))).mul(mix(float(1), float(0.04), smoothstep(0.35, 0.95, mark.y))).add(float(1).sub(ndv).pow(3).mul(0.05).mul(woven).mul(c.add(0.08)));
    mat.colorNode = vec4(c.mul(select(frontFacing, float(1), mix(float(0.62), float(0.42), is.lace ?? float(0)))), 1); mat.roughnessNode = each((w, m) => float(m.rough)).add(wear.mul(0.12).mul(float(1).sub(woven))).clamp(0.05, 1); mat.metalnessNode = metal; mat.aoNode = mix(open, open.max(0.55), smoothstep(0.30, 0.60, p.a));
    mat.vertexNode = kit.nearer(T, U.nearer); mat.side = T.DoubleSide; mat.name = name; mat.userData.garment = { uniforms: U };
    return shine(mat, each((w, m) => float(m.f0)), each((w, m) => float(m.f90)), metal);
}

function shine(m, f0, f90, metal) {
    const G = globalThis.THREE, T = G.TSL || G, { vec3, float, mix, positionViewDirection } = G;
    m.setupSpecular = function () { T.ior.assign(float(1.5)); T.specularColor.assign(vec3(f0)); T.specularColorBlended.assign(mix(T.specularColor, T.diffuseColor.rgb, T.metalness)); T.specularF90.assign(mix(f90, float(1), metal)); };
    const setup = m.setupLightingModel.bind(m);
    m.setupLightingModel = (builder) => {
        const model = setup(builder), direct = model.direct.bind(model);
        model.direct = (args, b) => { const rl = args.reflectedLight, was = rl.directSpecular.toVar(); direct(args, b); const s5 = float(1).sub(positionViewDirection.dot(positionViewDirection.add(args.lightDirection).normalize()).clamp(0, 1)).pow(5); rl.directSpecular.assign(was.add(rl.directSpecular.sub(was).mul(mix(s5.mul(f90.sub(f0)).add(f0).div(s5.mul(float(1).sub(f0)).add(f0)), float(1), metal)))); };
        return model;
    };
    return m;
}
