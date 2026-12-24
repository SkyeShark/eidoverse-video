// firefly_lantern.js: A SHELL WITH A LIGHT INSIDE IT, for any creature whose glb material says extras { bestiary: 'lantern' }: runtime/velvet_cuticle.js's shell in all its parts, and where the file's emissive picture is
// not black, light that comes up through layered waxy skin.
//
// WHAT MAKES IT A LANTERN and no painted glow:
//   * by day nothing shines: the skin is the matt green cream of the colour map; the light is a LEVEL (0 .. 1) that the animal's life gives (runtime/firefly_life.js: life.light(t)), times the picture, times U.power
//   * the light is born in a layer a tenth of a millimetre and more BELOW the surface: the picture is looked up where the bent line of sight meets that layer, so dimples, dark pores and plate borders lie over the light and move across it
//   * it leaves the skin the way light leaves any thick scattering stuff: strongest straight out, two fifths of it at the rim (Eddington's law of the sun's limb). So the middle is brightest from every side, without a drawn gradient
//   * its colour is the luciferin's 562 nanometres, a yellow green; thick places near the borders eat the green side of it first and go a little amber, the full middle runs toward white in the eye and on film
//   * it falls on what is near: his own legs, belly plates and wing cases (here), and on the leaf he sits on (lanternOn(), for the scene's own materials)
import { velvetMaterial, velvetUniforms } from './velvet_cuticle.js';
const THREE = globalThis.THREE;
const COLOUR = [0.50, 1.0, 0.02], RIM = [0.80, 0.72, 0.02];                          // linear sRGB: the light, and what is left of it where it comes through much skin

export function lanternUniforms(opts = {}, U = {}) {
    return { velvet: velvetUniforms(opts, U), level: THREE.uniform(0), power: THREE.uniform(opts.lantern ?? 7.0), at: THREE.uniform(new THREE.Vector3(0, 0, 0)), dir: THREE.uniform(new THREE.Vector3(0, -1, 0)), mm: THREE.uniform(opts.mm ?? 0.05), depth: THREE.uniform(0.14), throw: THREE.uniform(opts.lanternThrow ?? 2.4) };       // throw: how much more of its light the dark-adapted eye sees on things near it
}

/** what the lantern throws on a place: colour of light over pi (times yellow(the place's own colour) = what one sees). P, N: world place and normal; reach: 1 for things near it */
export function lanternOn(L, P, N) {
    const d = L.at.sub(P).div(L.mm), r2 = d.dot(d), dir = d.div(r2.sqrt().max(0.05)), face = N.dot(dir).add(0.12).div(1.12).max(0.0), from = L.dir.dot(dir.negate()).add(0.25).div(1.25).clamp(0.0, 1.0);
    // a glowing disc of seven square millimetres, a hand's breadth of nothing between: its light grows weaker with the square of the way, but never beyond that of the disc itself
    return THREE.vec3(...COLOUR).mul(L.level).mul(L.power).mul(L.throw).mul(face).mul(from).mul(float1(7.0).div(r2.mul(Math.PI).add(9.0)));
}
const float1 = (v) => THREE.float(v);
/** how much of that one yellow green a colour throws back: its hue stays the light's own, whatever it falls on */
export const yellow = (c) => THREE.vec3(c.x.mul(0.42).add(c.y.mul(0.58)));

export function lanternMaterial(src, L) {
    const { texture, uv, vec3, float, mix, positionWorld, normalWorld, positionViewDirection, normalView } = THREE;
    const m = velvetMaterial(src, L.velvet), glow = src.emissiveMap, st = uv(), col = m.colorNode;
    if (!glow) return m;
    glow.colorSpace = THREE.NoColorSpace; glow.anisotropy = 4; glow.needsUpdate = true;
    // where the line of sight, bent into the skin (n 1.4), meets the shining layer: the picture's own directions from the slopes of place and page
    const dpx = THREE.dFdx(positionWorld), dpy = THREE.dFdy(positionWorld), dux = THREE.dFdx(st), duy = THREE.dFdy(st), N = normalWorld.normalize(), V = THREE.cameraPosition.sub(positionWorld).normalize();
    const nv = N.dot(V).clamp(0.0, 1.0), side = V.sub(N.mul(N.dot(V))).div(1.4).negate(), way = side.div(float(1.0).sub(side.dot(side)).max(0.2).sqrt()).mul(L.depth).mul(L.mm);      // metres sideways on the layer
    const a = dpx.dot(dpx), b = dpx.dot(dpy), c = dpy.dot(dpy), det = a.mul(c).sub(b.mul(b)), e = way.dot(dpx), f = way.dot(dpy), ok = det.greaterThan(1e-24);
    const s = THREE.select(ok, e.mul(c).sub(f.mul(b)).div(det.max(1e-24)), float(0.0)), t = THREE.select(ok, f.mul(a).sub(e.mul(b)).div(det.max(1e-24)), float(0.0));
    const off = dux.mul(s).add(duy.mul(t)).clamp(-0.01, 0.01), g = texture(glow, st.add(off)).b.mul(0.8).add(texture(glow, st).b.mul(0.2)).toVar();                    // (blue: the light inside. Red and green say where the sun comes through horn and soft skin, and in which colour: velvet_cuticle.js, thin)
    const limb = nv.mul(0.6).add(0.4), core = g.mul(limb), skin = col.max(0.02).pow(vec3(0.55));                                      // (the skin above the light keeps its own marks: pores and borders stay dark)
    const hue = mix(vec3(...RIM), vec3(...COLOUR), core.mul(1.9).clamp(0.0, 1.0)), out = hue.mul(core.pow(1.65)).mul(skin).mul(L.level).mul(L.power);
    m.emissiveNode = out.add(yellow(col).mul(lanternOn(L, positionWorld, N)).mul(float(1.0).sub(g.mul(3.0).clamp(0.0, 1.0))));
    return m;
}

export function dressLantern(o, L) {
    o.material = lanternMaterial(o.material, L);
    o.castShadow = true;
    o.receiveShadow = true;
    o.frustumCulled = false;
    o.userData.bestiaryLantern = L;
}

/** each picture: the level, and where the light is now. bone: the belly's end; at, dir in its own frame (metres of the file) */
export function lanternFollow(L, bone, at, dir, level) {
    L.level.value = level; bone.updateWorldMatrix(true, false); L.mm.value = 0.05 * bone.matrixWorld.getMaxScaleOnAxis(); L.at.value.copy(at).applyMatrix4(bone.matrixWorld); L.dir.value.copy(dir).transformDirection(bone.matrixWorld);
}

/** his wings are breathed over with the finest hairs: smoky, hardly a mirror, and least of all at a low angle (a bare skin turns into a ribbon of sky there). k: what is left of the clear skin's own shine */
export function smokyWing(m, k = 0.35) {
    if (!m?.name?.endsWith('_clear') || m.userData.smoky) return;
    m.userData.smoky = k; const T = THREE.TSL || THREE, was = m.setupSpecular;
    m.setupSpecular = function (...a) { was.apply(this, a); const c = T.specularColor.mul(k).toVar(); T.specularColor.assign(c); T.specularColorBlended.assign(c); T.specularF90.assign(T.specularF90.mul(k * 0.6)); };
}
