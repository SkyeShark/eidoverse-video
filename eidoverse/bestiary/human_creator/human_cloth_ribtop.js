import { regions, MATTER, THREADS } from './human_cloth_regions.js';
export const TILE = THREADS, DYE = 0x21393f;
MATTER.finerib ??= { ...MATTER.rib, shade: 0.07 };

const SHEEN = 1.0, NARROW = 5, PLAIN = 0.747;
export function ribtop(o) {
    const own = (l) => l?.map(([k, turn]) => [k === 'rib' ? 'finerib' : k, turn]), mat = regions({ dye: DYE, name: 'ribtop', ...o, garment: { ...o.garment, matter: own(o.garment?.matter) }, main: 'finerib', thread: 0x2c4a50, top: true }), T = globalThis.THREE, { uv, float, vec2, step, mix, dFdx, dFdy, positionView, positionViewDirection, normalViewGeometry, uniform } = T;

    const st = uv(), b = o.garment?.lying ?? [2, 2, 2, 2], lies = step(b[0], st.x).mul(step(st.x, b[2])).mul(step(b[1], st.y)).mul(step(st.y, b[3])), dx = dFdx(st), dy = dFdy(st), px = dFdx(positionView), py = dFdy(positionView);
    const raw = mix(py.mul(dx.x).sub(px.mul(dy.x)), px.mul(dy.y).sub(py.mul(dx.y)), lies), flat = raw.sub(normalViewGeometry.mul(raw.dot(normalViewGeometry))), along = flat.div(flat.length().max(1e-12)).toVar(), sheen = uniform(SHEEN); mat.userData.garment.uniforms.sheen = sheen;
    const setup = mat.setupLightingModel.bind(mat);
    mat.setupLightingModel = (builder) => {
        const model = setup(builder), direct = model.direct.bind(model);
        model.direct = (args, bd) => { const rl = args.reflectedLight, was = rl.directDiffuse.toVar(); direct(args, bd); const h = positionViewDirection.add(args.lightDirection).normalize(), t = along.dot(h), q = float(1).div(t.mul(t).mul(NARROW).add(1)); rl.directDiffuse.assign(was.add(rl.directDiffuse.sub(was).mul(q.sub(PLAIN).mul(sheen).add(1).max(0.45)))); };
        return model;
    };
    return mat;
}
