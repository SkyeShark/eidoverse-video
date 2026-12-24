// foot_dust.js: THE DUST A HEAVY FOOT RAISES, for any animal that walks by quadruped.js.
//
//   create({ species: 'elephant', footDust: true })       or footDust: { amount: 1, colour: 0xc6a783 or [r, g, b] linear, wind: [0.25, 0.1], life: 2.8, radius: metres of the sole, ground: 0 }
//   c.footDust.set({ amount: 0.4 })                       amount: 0 none (wet ground), 1 dry earth, 2 powder
//
// A foot that comes down presses the dust out from under its edge: a low ring of puffs that runs outward, slows down within a foot's breadth, swells, rises a little and goes with the wind; a foot that leaves draws a thinner trail after it.
// NOTHING IS REMEMBERED: the last ten footfalls are read from the gait's own list at every picture; where a puff is, how large and how thick, follows from its age alone, on the graphics card. So a picture reached by a jump is the picture
// reached step by step. One draw call, EVENTS x PUFFS small cards (240 triangles), lit like the ground they rose from (their normal looks up): dark in his shadow, bright beside it.
import { hash01 } from './locomotion.js';

const THREE = globalThis.THREE;
const EVENTS = 10, PUFFS = 12;

// four soft clouds on one small page: thick in the middle, torn at the rim, nothing at the edge
function clouds(size = 256) {
    const a = new Uint8Array(size * size * 4), h = size / 2, val = (x, y, s) => hash01((x & 255) + 256 * (y & 255), s);
    const noise = (x, y, s) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g); return (val(i, j, s) * (1 - u) + val(i + 1, j, s) * u) * (1 - v) + (val(i, j + 1, s) * (1 - u) + val(i + 1, j + 1, s) * u) * v; };
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
        const s = 11 + (x < h ? 0 : 1) + (y < h ? 0 : 2), u = ((x % h) + 0.5) / h * 2 - 1, v = ((y % h) + 0.5) / h * 2 - 1;
        let n = 0; for (let k = 0, w = 0.5, f = 2.2; k < 4; k++, w *= 0.5, f *= 2.05) n += w * noise(u * f + 7, v * f + 7, s * 13 + k);
        // (no bright core: a soft hill, eaten into by its own unevenness; twelve of them on each other make the cloud, not one)
        const r = Math.hypot(u, v) + 0.62 * (0.5 - n), d = Math.min(1, Math.max(0, 1 - r / 0.94)), q = d * d * (3 - 2 * d) * Math.min(1, Math.max(0, 0.18 + 1.45 * n)) * Math.max(0, Math.min(1, (0.97 - Math.max(Math.abs(u), Math.abs(v))) * 5));
        const i = 4 * (y * size + x); a[i] = a[i + 1] = a[i + 2] = 255; a[i + 3] = Math.round(255 * q);
    }
    const t = new THREE.DataTexture(a, size, size, THREE.RGBAFormat); t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.needsUpdate = true;
    return t;
}

// api: the creature; gait: its quadMotion (legs with their footfalls, clock)
export function footDust(api, gait, o = {}) {
    o = o === true ? {} : o;
    const { attribute, uniform, uniformArray, vec2, vec3, vec4, float, int, exp, sin, cos, smoothstep, texture, uv, positionLocal, positionWorld, cameraWorldMatrix, cameraViewMatrix } = THREE;
    const n = EVENTS * PUFFS, seed = new Float32Array(n * 4), which = new Float32Array(n * 2);
    for (let i = 0; i < n; i++) { for (let k = 0; k < 4; k++) seed[4 * i + k] = hash01(i * 7 + k, 5); which[2 * i] = Math.floor(i / PUFFS); which[2 * i + 1] = (i % PUFFS) / PUFFS; }
    const geo = new THREE.PlaneGeometry(1, 1);
    geo.setAttribute('dustSeed', new THREE.InstancedBufferAttribute(seed, 4)); geo.setAttribute('dustOf', new THREE.InstancedBufferAttribute(which, 2));
    // a footfall: [x, z, when, how hard] and [the way he goes x, z, 0 came down | 1 left, the sole's radius]
    const where = Array.from({ length: EVENTS }, () => new THREE.Vector4(0, 0, -1e6, 0)), how = Array.from({ length: EVENTS }, () => new THREE.Vector4(0, 1, 0, 0.2));
    const U = { t: uniform(0.0), life: uniform(o.life ?? 2.8), wind: uniform(new THREE.Vector2(...(o.wind ?? [0.22, 0.10]))), amount: uniform(o.amount ?? 1.0), ground: uniform(o.ground ?? 0.0), colour: uniform(new THREE.Color()) };
    const paint = (c) => { if (Array.isArray(c)) U.colour.value.setRGB(...c); else U.colour.value.set(c); };
    paint(o.colour ?? [0.36, 0.265, 0.17]);                               // (a little lighter than the earth it rises from, not white)
    const W = uniformArray(where, 'vec4'), H = uniformArray(how, 'vec4');
    const s = attribute('dustSeed', 'vec4'), of = attribute('dustOf', 'vec2'), a = W.element(int(of.x)), b = H.element(int(of.x));
    const age = U.t.sub(a.z), on = smoothstep(0.0, 0.26, age).mul(float(1.0).sub(smoothstep(0.55, 1.0, age.div(U.life)))), left = b.z, R = b.w;
    const turn = of.y.add(s.x.sub(0.5).mul(0.11)).mul(2 * Math.PI), out = vec2(cos(turn), sin(turn)), slow = (k) => float(1.0).sub(exp(age.max(0.0).mul(-k))).div(k);
    // comes down: from under the edge outward. leaves: from under the toes back along his way, a little to both sides
    const ring = out.mul(R.mul(s.y.mul(0.25).add(0.85)).add(slow(4.2).mul(s.z.mul(1.1).add(0.45)).mul(a.w.sqrt()).mul(R.mul(4.0))));
    const trail = vec2(b.x, b.y).mul(R.mul(0.7).sub(slow(2.6).mul(s.y.mul(0.8).add(0.15)).mul(R.mul(4.0)))).add(out.mul(R.mul(0.55)).mul(s.z));
    const flat = ring.mul(float(1.0).sub(left)).add(trail.mul(left)).add(U.wind.mul(age.sub(slow(1.4))));
    const grow = slow(1.15).mul(1.15), size = R.mul(grow.mul(3.1).add(1.45)).mul(s.w.mul(0.6).add(0.7));
    const high = size.mul(0.15).add(slow(2.0).mul(s.y.mul(0.55).add(0.10)).mul(R.mul(1.3)).mul(left.mul(0.8).add(1.0)));
    const spin = s.x.mul(6.283).add(age.mul(s.z.sub(0.5).mul(0.5))), c_ = cos(spin), s_ = sin(spin), q = vec2(positionLocal.x.mul(c_).sub(positionLocal.y.mul(s_)), positionLocal.x.mul(s_).add(positionLocal.y.mul(c_)));
    const right = cameraWorldMatrix.mul(vec4(1, 0, 0, 0)).xyz, up = cameraWorldMatrix.mul(vec4(0, 1, 0, 0)).xyz, live = age.greaterThan(0.0).and(age.lessThan(U.life)).and(a.w.greaterThan(0.001));
    const mat = new THREE.MeshStandardNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, roughness: 1.0, metalness: 0.0 });
    mat.name = 'foot_dust';
    const heart = vec3(a.x.add(flat.x), U.ground.add(high), a.y.add(flat.y));
    mat.positionNode = heart.add(right.mul(q.x.mul(size)).add(up.mul(q.y.mul(size).mul(0.54))).mul(live.select(float(1.0), float(0.0))));
    // (in his shadow or out of it as a whole, hardly by its places: the shadows of legs and tail drew stripes on the standing cards)
    const core = THREE.varying(heart); mat.receivedShadowPositionNode = core.add(positionWorld.sub(core).mul(0.16));
    mat.normalNode = cameraViewMatrix.mul(vec4(0, 1, 0, 0)).xyz.normalize();
    mat.colorNode = U.colour;
    // thick when it is young and small, thin when it has spread; nothing where it would stand in the ground
    const thick = THREE.varying(on.mul(exp(age.mul(-0.85))).mul(a.w).mul(U.amount).mul(s.y.mul(0.5).add(0.6)).mul(left.mul(-0.45).add(1.0)));
    const tile = THREE.varying(vec2(s.w.mul(37.0).fract().mul(2.0).floor(), s.x.mul(53.0).fract().mul(2.0).floor()));
    const page = texture(clouds(), uv().add(tile).mul(0.5)).a;
    mat.opacityNode = page.mul(thick).mul(o.opacity ?? 0.36).mul(smoothstep(0.0, 0.16, positionWorld.y.sub(U.ground))).sub(0.004).clamp(0.0, 0.85);
    // (as particles.js: seen in the colour, not by the ground's own shading passes; where a scene has no such passes the material must not speak of them, or its shader has no output)
    const apart = THREE.mrt ? THREE.mrt({ normal: vec4(0), metalrough: vec4(0) }) : null, setup = mat.setup;
    mat.setup = function (b) { this.mrtNode = b.renderer.getMRT?.() ? apart : null; return setup.call(this, b); };
    const mesh = new THREE.InstancedMesh(geo, mat, n);
    mesh.name = 'foot_dust'; mesh.frustumCulled = false; mesh.castShadow = false; mesh.receiveShadow = true; mesh.renderOrder = 3;
    Object.assign(mesh.userData, { noSupportCheck: true, noClippingCheck: true, noCameraCollide: true });
    // (it hangs on the creature, so it comes and goes with him, but it lies in the world: dust stays where it rose)
    mesh.updateMatrixWorld = function () { this.matrixWorld.identity(); };
    mesh.updateWorldMatrix = mesh.updateMatrixWorld;
    const eye = new THREE.Matrix4(); for (let i = 0; i < n; i++) mesh.setMatrixAt(i, eye);
    api.group.add(mesh);
    // the middle and the size of a sole beside the place the gait steps on (rec.nose.soles, or a share of the leg's length)
    const rec = gait.G || {}, soles = rec.nose?.soles, legs = gait.legs.map((L) => {
        const k = L.hind ? 'h' : 'f', P = soles?.[k], r = o.radius ?? 0.11 * (L.top?.y ?? 1);
        if (!P) return { L, x: 0, z: -0.5 * r, r };
        const xs = P.map((q) => q[0]), zs = P.map((q) => q[2]), mid = (v) => 0.5 * (Math.min(...v) + Math.max(...v));
        return { L, x: L.side * mid(xs) - L.T0.x, z: mid(zs) - L.T0.z, r: o.radius ?? 0.25 * (Math.max(...xs) - Math.min(...xs) + Math.max(...zs) - Math.min(...zs)) };
    });
    const v = new THREE.Vector3(), d = new THREE.Vector3(), walk = rec.walkSpeed ?? 1;
    function update(t) {
        U.t.value = t;
        const list = [], life = U.life.value;
        for (const g of legs) for (let j = g.L.ev.length - 1; j >= 0; j--) {
            const E = g.L.ev[j];
            if (!E.p || Math.min(E.lo, t) < t - life) break;                    // (older than the dust lives, and so are all before it)
            const hard = (at) => { const s_ = gait.clock.at('v', Math.max(0, at)); return Math.min(2.2, 0.30 + 0.70 * s_ / walk); };
            if (E.td > 0 && E.td <= t && t - E.td < life) list.push([E.td, g, E, 0, hard(E.td)]);
            if (E.lo <= t && t - E.lo < life) list.push([E.lo, g, E, 1, hard(E.lo)]);
        }
        list.sort((p, q_) => q_[0] - p[0]);
        for (let i = 0; i < EVENTS; i++) {
            const e = list[i];
            if (!e) { where[i].set(0, 0, -1e6, 0); continue; }
            const [at, g, E, kind, hard] = e, c = Math.cos(E.p.th ?? 0), s_ = Math.sin(E.p.th ?? 0);
            v.set(E.p.x + g.x * c + g.z * s_, 0, E.p.z - g.x * s_ + g.z * c); d.set(s_, 0, c);
            gait.P.localToWorld(v); d.transformDirection(gait.P.matrixWorld);
            where[i].set(v.x, v.z, at, hard); how[i].set(d.x, d.z, kind, g.r * api.group.scale.x);
        }
    }
    const inner = api.update;
    api.update = (t) => { inner(t); update(t); };
    return { mesh, uniforms: U, update, set: (q_ = {}) => { for (const k of ['amount', 'life', 'ground']) if (q_[k] != null) U[k].value = q_[k]; if (q_.wind) U.wind.value.set(...q_.wind); if (q_.colour != null) paint(q_.colour); } };
}
