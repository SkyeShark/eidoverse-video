// water.js: the lake as a mirror that a breath of wind ruffles. The mirror picture is drawn once a frame from below the water (only the light things of layer 1), then broken into long columns by the waves.
import * as THREE from 'three';
import { Fn, Loop, cameraPosition, clamp, dot, exp, float, int, length, max, min, mix, normalize, positionWorld, pow, screenUV, smoothstep, texture, uniform, vec2, vec3, vec4, abs, fract } from 'three/tsl';
import { lampCount, mode, U, air, develop, skyDiffuse, cloud, hash } from './look.js';
/** a sheet of small waves that repeats: heights from many crossing swells, stored as slopes */
function waves(n = 256) {
  const a = new Float32Array(n * n * 2), R = (() => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
  for (let w = 0; w < 46; w++) {
    const k = 2 + 30 * R() ** 1.7, th = (R() - .5) * 2.3 + .5, kx = Math.round(k * Math.cos(th)), ky = Math.round(k * Math.sin(th)), q = Math.hypot(kx, ky); if (q < 1) continue; const amp = 1 / q ** 1.05, ph = R() * 6.283;
    for (let y = 0, i = 0; y < n; y++) for (let x = 0; x < n; x++, i += 2) { const c = Math.cos(6.28318531 * (kx * x + ky * y) / n + ph) * amp; a[i] += c * kx; a[i + 1] += c * ky; }
  }
  let m = 0; for (const v of a) m = Math.max(m, Math.abs(v)); const b = new Uint8Array(n * n * 4); for (let i = 0; i < n * n; i++) { b[4 * i] = 127.5 + 127.5 * a[2 * i] / m; b[4 * i + 1] = 127.5 + 127.5 * a[2 * i + 1] / m; b[4 * i + 3] = 255; }
  const t = new THREE.DataTexture(b, n, n, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 8; t.needsUpdate = true; return t;
}
export class Lake {
  constructor({ scale = .5, taps = 7 } = {}) {
    this.scale = scale; this.rt = new THREE.RenderTarget(64, 64, { type: THREE.HalfFloatType, depthBuffer: true, samples: 0 }); this.rt.texture.generateMipmaps = false; this.cam = new THREE.PerspectiveCamera(); this.cam.layers.set(1); this.sheet = waves();
    this.vp = uniform(new THREE.Matrix4()); const m = new THREE.NodeMaterial(); m.name = 'lake'; const W = this.sheet, T = U.time, mirror = texture(this.rt.texture); this.mirror = mirror;
    m.fragmentNode = Fn(() => {
      const P = positionWorld, v = P.sub(cameraPosition), s = length(v), d = v.div(s), p = P.xz; const w = (k, x, y, sp) => texture(W, p.mul(1 / k).add(vec2(x, y).mul(T.mul(sp / k)))).xy.sub(.5).mul(2);
      const paw = smoothstep(.38, .66, cloud(p.mul(vec2(.0062, .014)).add(T.mul(.0009))).r).mul(.85).add(.15), far = exp(s.mul(-.012));
      const slope = w(23, .3, .9, .32).mul(.020).add(w(5.7, .8, .5, .22).mul(.030).mul(paw).mul(smoothstep(150, 40, s))).add(w(1.55, .6, -.8, .16).mul(.034).mul(paw).mul(far)).toVar();
      const N = normalize(vec3(slope.x.negate(), 1, slope.y.negate())), nv = clamp(dot(N, d.negate()), .015, 1), F = pow(nv.oneMinus(), 5).mul(.98).add(.02);
      // where the mirror picture is met: sideways by the slope across the look, up and down by the slope along it; many small waves smear it into a column
      const along = normalize(d.xz), calm = mix(1, .06, smoothstep(12, 90, s)), k = dot(slope, along).mul(calm), c = slope.x.mul(along.y).sub(slope.y.mul(along.x)).mul(calm), q4 = this.vp.mul(vec4(P, 1)), base = vec2(q4.x, q4.y.negate()).div(q4.w).mul(.5).add(.5).add(vec2(c.mul(-.35), max(k, 0).mul(1.1).add(min(k, 0).mul(.12)))); const j = hash(vec3(P.x.mul(57), P.z.mul(91), fract(T))).sub(.5), spread = float(.014).add(paw.mul(.050)).mul(smoothstep(4, 30, s).mul(.75).add(.25)).mul(mix(1, .10, smoothstep(30, 95, s))); const sum = vec3(0).toVar(), wt = float(0).toVar();
      Loop({ start: int(0), end: int(taps), type: 'int', condition: '<' }, ({ i }) => { const t = float(i).add(j).add(.5).div(taps), g = exp(t.mul(t).mul(-2.6));      // only away from the horizon: towards it the mirror picture shows what lies under the far shore
        sum.addAssign(min(mirror.sample(clamp(base.add(vec2(0, t.mul(spread).mul(1.7))), .002, .998)).rgb, vec3(12)).mul(g)); wt.addAssign(g); });
      const seen = sum.div(wt), deep = vec3(.0008, .0024, .0025).add(skyDiffuse(vec3(0, 1, 0)).mul(vec3(.020, .055, .055)).mul(U.level.w));
      return vec4(develop(air(mix(deep, seen, F), P)), 1);
    })(); m.fog = false; m.lights = false; m.toneMapped = false; this.material = m;
    const g = new THREE.PlaneGeometry(1, 1, 1, 1); g.rotateX(-Math.PI / 2); g.scale(3000, 1, 3000); this.mesh = new THREE.Mesh(g, m); this.mesh.name = 'lake'; this.mesh.renderOrder = 5; this.mesh.frustumCulled = false; this.plane = new THREE.Plane(); this.q = new THREE.Vector4(); this.to = new THREE.Vector3(); this.size = new THREE.Vector2();
  }
  /** cam: any camera (its world matrix is read); wide: a fixed wide angle for two eyes at once */
  draw(renderer, scene, cam, wide = 0) {
    const c = this.cam, e = cam.matrixWorld.elements; if (wide) this.size.set(1400, 1400); else renderer.getDrawingBufferSize(this.size); const w = Math.max(16, Math.round(this.size.x * this.scale)), h = Math.max(16, Math.round(this.size.y * this.scale)); if (this.rt.width !== w || this.rt.height !== h) this.rt.setSize(w, h);
    c.position.set(e[12], -e[13], e[14]); this.to.set(e[12] - e[8], -(e[13] - e[9]), e[14] - e[10]); c.up.set(e[4], -e[5], e[6]); c.lookAt(this.to); c.fov = wide || cam.fov; c.aspect = wide ? 1 : cam.aspect; c.near = .1; c.far = 3000; c.coordinateSystem = renderer.coordinateSystem; c.updateProjectionMatrix(); c.updateMatrixWorld(); this.vp.value.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse);
    // what lies below the water is cut off by a slanted near plane, so that no surface has to ask for itself
    const p = this.plane.set(new THREE.Vector3(0, 1, 0), -.002).applyMatrix4(c.matrixWorldInverse), m = c.projectionMatrix.elements, q = this.q.set(p.normal.x, p.normal.y, p.normal.z, p.constant), k = 1 / (q.x * (Math.sign(q.x) + m[8]) / m[0] + q.y * (Math.sign(q.y) + m[9]) / m[5] - q.z + q.w * (1 + m[10]) / m[14]); q.multiplyScalar(k * (renderer.coordinateSystem === THREE.WebGPUCoordinateSystem ? 1 : 2)); m[2] = q.x; m[6] = q.y; m[10] = renderer.coordinateSystem === THREE.WebGPUCoordinateSystem ? q.z : q.z + 1; m[14] = q.w; c.projectionMatrixInverse.copy(c.projectionMatrix).invert();
    const lampsNow = lampCount(0); U.film.value = 0; const old = renderer.getRenderTarget(), xr = renderer.xr.enabled; renderer.xr.enabled = false; renderer.setRenderTarget(this.rt); renderer.render(scene, c); renderer.setRenderTarget(old); renderer.xr.enabled = xr; U.film.value = 1; lampCount(lampsNow);
  }
}
