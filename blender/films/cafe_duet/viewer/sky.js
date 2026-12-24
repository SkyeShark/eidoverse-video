// sky.js: our own sky (nothing of the film's): blue hour, moonlit night, and the first light of a morning, each a handful of numbers that anyone may change.
import * as THREE from 'three';
import { Fn, abs, atan, cameraPosition, clamp, dot, exp, float, floor, fract, fwidth, max, mix, normalize, positionWorld, pow, select, smoothstep, step, vec2, vec3, vec4, sin } from 'three/tsl';
import { U, develop, hash, cloud, skyLight } from './look.js';
const V = (...a) => new THREE.Vector3(...a), deg = Math.PI / 180, bearing = (az, el) => V(Math.sin(az * deg) * Math.cos(el * deg), Math.sin(el * deg), -Math.cos(az * deg) * Math.cos(el * deg));      // 0 = through the moon gate, right positive
export const SKIES = {      // sky: how much of the open sky's light reaches the place (the mountains take the rest)
  'blue hour': { zenith: V(.026, .058, .150), horizon: V(.085, .115, .200), glow: V(.30, .135, .085), glowAt: bearing(-34, 0), moon: V(0, 0, 0), moonAt: bearing(0, 10.5), stars: .35, haze: .0011, mist: .0085, airglow: 1, exposure: 1.27, sky: .42 },
  'night': { zenith: V(.0046, .0095, .025), horizon: V(.014, .021, .041), glow: V(.020, .024, .036), glowAt: bearing(0, 0), moon: V(.95, .93, .86), moonAt: bearing(0, 10.5), stars: 1, haze: .0010, mist: .0080, airglow: 1.05, exposure: 1.36, sky: .65 },
  'first light': { zenith: V(.075, .135, .27), horizon: V(.34, .29, .33), glow: V(.70, .31, .16), glowAt: bearing(150, 0), moon: V(0, 0, 0), moonAt: bearing(0, 10.5), stars: 0, haze: .0020, mist: .026, airglow: .45, exposure: 1.05, sky: .55 }
};
export let now = 'blue hour';
export function setSky(name) { const s = SKIES[now = name]; for (const k of ['zenith', 'horizon', 'glow', 'glowAt', 'moon', 'moonAt']) U[k].value.copy(s[k]); for (const k of ['stars', 'haze', 'mist', 'airglow', 'exposure']) U[k].value = s[k]; U.level.value.w = s.sky; return s; }
export function dome() {
  const m = new THREE.NodeMaterial(); m.name = 'sky'; m.side = THREE.BackSide; m.depthWrite = false;
  m.fragmentNode = Fn(() => {
    const d = normalize(positionWorld.sub(cameraPosition)); let c = skyLight(d);
    // stars: one possible star in each small cell of a cube round us, its own brightness, colour and slow tremble
    const q = d.mul(130), id = floor(q), h = hash(id), h2 = hash(id.add(17.3)), at = fract(q).sub(vec3(.5).add(vec3(h, h2, hash(id.add(5.1))).sub(.5).mul(.6))), r = dot(at, at), big = pow(h2, 22), tw = sin(U.time.mul(h.mul(3).add(1.2)).add(h2.mul(60))).mul(.18).add(.82);
    c = c.add(mix(vec3(.75, .85, 1), vec3(1, .86, .68), h).mul(exp(r.mul(-190)).mul(step(.90, h)).mul(big.mul(2.6).add(.10)).mul(tw)).mul(U.stars).mul(smoothstep(.02, .35, d.y)));
    // thin high cloud, drifting
    const k = d.xz.div(max(d.y, .06).add(.12)), f = cloud(k.mul(vec2(.05, .11)).add(U.time.mul(.0002))).r.mul(.7).add(cloud(k.mul(vec2(.17, .33)).add(U.time.mul(.0004))).g.mul(.3)), veil = smoothstep(.50, .86, f).mul(smoothstep(.0, .16, d.y)).mul(.55);
    c = mix(c, skyLight(normalize(vec3(d.x, .02, d.z))).mul(.85).add(U.moon.mul(.10).mul(pow(max(dot(d, U.moonAt), 0), 10))), veil);
    // heaps of cloud standing over the mountains, dark against the last light, their rims still warm where the sun went. The picture of noise goes round the horizon a whole number of times (3, 10, 29), and of the two ways to count the angle the one without a jump is taken: so the ring closes without a seam
    const t1 = atan(d.x, d.z.negate()).div(2 * Math.PI), t2 = fract(t1), t = select(fwidth(t1).lessThan(fwidth(t2).add(1e-5)), t1, t2), h_ = d.y.mul(1.15), ring = (n, v) => vec2(t.mul(n), h_.mul(v));
    const p1 = cloud(ring(3, 1.5).add(vec2(U.time.mul(.00022).add(.13), .07))).r, p2 = cloud(ring(10, 3.9).add(vec2(U.time.mul(.0003), .4))).g, p3 = cloud(ring(29, 10.5).add(.2)).r, heap = p1.mul(.62).add(p2.mul(.27)).add(p3.mul(.11)).add(smoothstep(.55, .05, d.y).mul(.035)), body = smoothstep(.560, .625, heap).mul(smoothstep(.02, .10, d.y)).mul(smoothstep(.95, .45, d.y)), rim = smoothstep(.560, .600, heap).mul(smoothstep(.700, .610, heap)), sun = max(dot(normalize(vec3(d.x, 0, d.z).add(1e-5)), U.glowAt).mul(.5).add(.5), 0);
    c = mix(c, U.zenith.mul(.42).add(U.horizon.mul(.16)).add(U.glow.mul(rim.mul(pow(sun, 3)).mul(.27).add(pow(sun, 4).mul(.05)))).add(U.moon.mul(rim.mul(pow(max(dot(d, U.moonAt), 0), 34)).mul(.13).add(rim.mul(.006)))), body.mul(.90));
    const g = dot(d, U.moonAt), disc = smoothstep(.999952, .999962, g), maria = cloud(d.sub(U.moonAt).xy.mul(9).add(.31)).r.mul(.45).add(.62); c = c.add(U.moon.mul(body.mul(.85).oneMinus()).mul(disc.mul(pow(maria, 1.6)).mul(1.15).add(pow(max(g, 0), 2600).mul(.20)).add(pow(max(g, 0), 260).mul(.05)).add(pow(max(g, 0), 40).mul(.018))));
    return vec4(develop(c), 1);
  })(); m.fog = false; m.lights = false; m.toneMapped = false;
  const o = new THREE.Mesh(new THREE.SphereGeometry(2400, 32, 20), m); o.name = 'sky'; o.frustumCulled = false; o.renderOrder = 4; o.layers.enable(1); return o;
}
