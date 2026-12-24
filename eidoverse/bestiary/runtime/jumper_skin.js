// jumper_skin.js: THE COAT, THE METAL AND THE EYES OF A JUMPING SPIDER in one draw, from one page of three pictures. three r184 WebGPU / TSL. By a material's extras bestiary 'jumper_skin'.
//   map            the scales and hairs as they lie, straight on (sRGB)
//   normalMap      every scale, the metal's wrinkles (y up the page)
//   roughnessMap   the PACK: R how open a place is, G roughness, B what it is made of: 0 hair and scales, 0.5 bare shell, 1 metal
//   _eye           a point's vec4 (bytes): x, y its place on a lens, 0..1 across it in the page's own directions; w which lens: 0 none, 0.6 a side eye, 1 a main eye
//
// WHAT THE TERMS SAY
//   1. SCALES are small flat plates: a dim satin of their own and, seen aslant, a rim of light (sheen in the coat's own colour); what the small pictures average out of their relief comes back as roughness
//   2. THE METAL of the jaws is built of thin layers: its colour runs from the painted green to blue and violet as one looks along it; it mirrors, but broken by the wrinkles
//   3. A LENS is black and deep. Behind it stands the end of a long tube with the retina in it, dark, in a paler ring; the tube swings while she looks about (look: x, y) though the lens stands still: so the dark spot moves behind
//      the glass. The glass itself throws a greenish light back, its rim is clear
//   4. light comes through pale hair from behind
const THREE = globalThis.THREE;
const DEAD = 0.0035;

export function jumperUniforms(opts, host = null) {
    const u = THREE.uniform; opts = opts || {};
    return {
        look: JSON.stringify(opts), own: !!opts.own || !!opts.gaze,
        tint: u(new THREE.Color(opts.tint ?? 0xffffff)),
        satin: u(opts.satin ?? 1.0), sheen: u(opts.sheen ?? 1.0),
        metal: u(opts.metal ?? 1.0),                                            // term 2: 0 dull green shell .. 1
        shift: u(opts.shift ?? 0.0),                                            // -1 the jaws gold green .. 1 blue
        spots: u(new THREE.Color(opts.spots ?? 0xffffff)),                      // the white of her spots, bands and tufts turned (0xff7a30: orange, as the young wear them)
        eye: u(opts.eye ?? 1.0),                                                // how much of the paler ring behind a main lens shows
        window: u(new THREE.Vector2(...(opts.window ?? [0.22, 0.28]))), spark: u(opts.spark ?? 0.55),               // term 5: the window's half size (radians), how bright
        gaze: u(new THREE.Vector4(0, 0, 0, 0)),                                 // where the tubes look: left eye x, y, right eye x, y (-1..1)
    };
}

function pages(src) {
    if (src.map) src.map.colorSpace = THREE.SRGBColorSpace;
    for (const t of [src.normalMap, src.roughnessMap]) if (t) t.colorSpace = THREE.NoColorSpace;
    for (const t of [src.map, src.normalMap, src.roughnessMap]) if (t && t.anisotropy !== 8) { t.anisotropy = 8; t.needsUpdate = true; }
}

// 5. EVERY LENS HOLDS ONE SHARP BRIGHT WINDOW: the lamp's image, as large as a patch of open sky round the sun is (half its breadth and height: window, radians), with a crisp edge at any distance; in the shade there is none
class LensLight extends THREE.PhysicalLightingModel {
    constructor(m) { super(m.useClearcoat, m.useSheen, m.useIridescence, m.useAnisotropy, m.useTransmission, m.useDispersion); this.lens = m.lens; }
    direct(light, builder) {
        super.direct(light, builder);
        const { vec2, vec3, float, positionViewDirection: V } = THREE, { eye, N, half, power } = this.lens, L = light.lightDirection, R = V.negate().reflect(N), a = vec3(0.0, 1.0, 0.0).cross(L).normalize(), b = L.cross(a);
        const q = vec2(R.dot(a), R.dot(b)).abs().sub(half), d = q.max(0.0).length().add(q.x.max(q.y).min(0.0)).sub(0.045), e = d.fwidth().max(0.012), w = d.smoothstep(e.negate(), e).oneMinus().mul(R.dot(L).smoothstep(0.3, 0.6));
        light.reflectedLight.directSpecular.addAssign(light.lightColor.mul(w).mul(eye).mul(power));
    }
}
class LensAndCoat extends THREE.MeshPhysicalNodeMaterial { setupLightingModel() { return this.lens ? new LensLight(this) : super.setupLightingModel(); } }

export function jumperMaterial(src, U) {
    const { texture, uv, vec2, vec3, float, normalMap, mix, attribute, positionViewDirection: V, normalize, select } = THREE;
    pages(src);
    const st = uv(), pack = texture(src.roughnessMap, st).toVar(), nt = texture(src.normalMap, st), e = attribute('_eye', 'vec4').toVar(), m = new LensAndCoat();
    const eye = e.w.smoothstep(0.2, 0.4).toVar(), main = e.w.smoothstep(0.78, 0.92).toVar(), dry = eye.oneMinus();
    const N0 = THREE.normalViewGeometry ?? THREE.normalView, toEye = (n) => n.add(V.mul(float(1e-3).sub(n.dot(V)).max(0.0))).normalize();
    const N = toEye(mix(normalMap(nt), N0, eye).normalize()).toVar(), nv = N.dot(V).clamp(0.0, 1.0).toVar();
    m.normalNode = N;
    const metal = pack.b.smoothstep(0.72, 0.95).mul(dry).toVar(), hair = pack.b.smoothstep(0.18, 0.42).oneMinus().mul(dry).toVar();
    // ---------------------------------------------------------------- colour
    const page = texture(src.map, st).rgb.mul(U.tint).toVar();
    // the pale scales can be dyed: what is light and without colour
    const light = page.r.min(page.g).min(page.b).smoothstep(0.16, 0.40).mul(hair);
    let col = mix(page, page.mul(U.spots), light);
    // term 2: from green to blue and violet toward the edge
    const lie = nv.oneMinus().pow(1.35), flat = N0.dot(V).clamp(0.0, 1.0), turn = lie.mul(0.75).add(flat.oneMinus().mul(0.35)).add(U.shift.mul(0.5)).clamp(-0.6, 1.0);
    const lum = page.dot(vec3(0.35, 0.50, 0.15)), blue = vec3(0.02, 0.42, 0.62).mul(lum.mul(1.5)), violet = vec3(0.14, 0.14, 0.62).mul(lum.mul(1.2)), gold = vec3(0.80, 0.62, 0.08).mul(lum.mul(1.6));
    const sheen_ = mix(mix(mix(page, blue, turn.smoothstep(0.22, 0.80)), violet, turn.smoothstep(0.80, 1.05)), gold, turn.negate().clamp(0.0, 1.0)).mul(lie.mul(-0.8).add(2.0));
    col = mix(col, sheen_, metal);
    // term 3: what one sees through a lens. Straight on the dark end of the tube fills most of it; the line of sight is bent by the glass
    const p0 = e.xy.mul(2.0).sub(1.0), vt = vec2(V.dot(THREE.tangentView), V.dot(THREE.bitangentView)), rho0 = p0.length();
    const side = select(THREE.positionGeometry.x.greaterThan(0.0), U.gaze.xy, U.gaze.zw);
    const q = p0.mul(0.92).sub(vt.div(nv.max(0.30)).mul(0.36)).sub(side.mul(0.34)), rho = q.length();
    const ring = rho.smoothstep(0.40, 0.56).mul(rho.smoothstep(0.86, 1.25).oneMinus()), fibre = q.y.atan(q.x.add(1e-4)).mul(23.0).sin().mul(0.12).add(0.88);
    const deep = vec3(0.0010, 0.0011, 0.0013).add(vec3(0.0075, 0.0135, 0.0110).mul(ring).mul(fibre).mul(U.eye).mul(main)).add(vec3(0.010, 0.007, 0.006).mul(main.oneMinus()).mul(rho0.smoothstep(0.5, 1.0)));
    const clear = rho0.smoothstep(0.885, 0.935);                                   // the lens' clear edge
    col = mix(col, mix(deep, vec3(0.060, 0.056, 0.052), clear.mul(0.75)), eye);
    m.colorNode = THREE.vec4(col.max(0.0), 1.0);
    // ---------------------------------------------------------------- gloss
    const rl = nt.rgb.mul(2.0).sub(1.0).length().add(DEAD).min(1.0), r2 = rl.mul(rl), lost = r2.oneMinus().mul(2.0).div(rl.mul(3.0).sub(r2.mul(rl)).max(1e-4)).min(0.5);
    const dx = THREE.dFdx(N), dy = THREE.dFdy(N), saa = dx.dot(dx).add(dy.dot(dy)).mul(0.3183).min(0.18);
    const own = mix(pack.g, float(0.045), eye);
    m.roughnessNode = own.pow(4.0).add(mix(saa.add(lost), saa.mul(0.05), eye)).min(1.0).pow(0.25).clamp(0.04, 1.0);
    m.metalnessNode = metal.mul(0.88).mul(U.metal);
    // hair keeps a third of the shell's shine; a main lens throws a greenish light back, more than glass does
    m.specularIntensityNode = mix(mix(float(1.0), U.satin.mul(0.45), hair), mix(float(1.0), float(1.0), main), eye);
    m.specularColorNode = mix(vec3(1.0), mix(vec3(1.0), vec3(1.10, 1.40, 1.40), main), eye);
    m.lens = { eye, N, half: U.window, power: U.spark };
    m.iorNode = float(1.5);
    m.sheenNode = page.max(0.030).sqrt().mul(vec3(0.92, 0.97, 1.07)).mul(U.sheen).mul(hair);          // (a black coat of fine hairs is pale at its rim, most against the light)
    m.sheenRoughnessNode = float(0.50);
    m.aoNode = mix(pack.r, float(1.0), eye);
    m.receivedShadowPositionNode = THREE.positionWorld.add(THREE.normalWorldGeometry.mul(THREE.modelWorldMatrix.mul(THREE.vec4(1.0, 0.0, 0.0, 0.0)).xyz.length().mul(0.0030)));
    m.side = THREE.DoubleSide;                                                   // (no light through a joint's rim from any side)
    m.name = (src.name || 'jumper') + '_skin';
    return m;
}

// many of them share one material (the same file with the same look); one whose eyes look about has her own
const _dressed = new WeakMap();
export function dressJumper(o, U) {
    const src = o.material; if (src?.userData?.bestiary !== 'jumper_skin') return false;
    const at = src.map || src; let row = U.own ? null : _dressed.get(at); if (!row) { row = new Map(); if (!U.own) _dressed.set(at, row); }
    let q = row.get(U.look); if (!q) row.set(U.look, (q = { m: jumperMaterial(src, U), U }));
    o.material = q.m; o.castShadow = o.receiveShadow = true; o.frustumCulled = false;
    return q.U;
}
