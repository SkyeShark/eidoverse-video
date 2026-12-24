// firefly_meadow.js: A MEADOW FULL OF FIREFLIES FOR NEXT TO NOTHING. Two hundred males (and a few females in the grass), each with its own way, its own beat of five to six seconds and the J of its kind; two draw calls, no
// work on the processor but for the few that are near, and those are whole animals.
//
//     const M = fireflyMeadow({ count: 200, area: [16, 16], centre: [0, -4], ground: (x, z) => 0, grass: 0.45 });           // metres, seconds, true size
//     scene.add(M.group);                                                   // the points of light: one draw
//     grass.material.emissiveNode = grass.material.emissiveNode.add(M.on(positionWorld).mul(grass.material.colorNode));      // what they throw on the grass, from one small picture
//     M.whole([creature, creature, ...]);                                   // whole fireflies (create({ species: 'firefly', auto: false })): each flies the way of one of the nearest, whose point goes out meanwhile
//     every frame, before the scene is drawn:   M.update(t, renderer, camera, height)
//     M.at(i, t) -> { p, yaw, light }                                       the same sums on the processor
//
// THE LIGHT ON THE GRASS: one picture of the meadow from above (128 texels a side); every one that is alight lays a soft round of light into it, all in one draw; the grass looks its own place up once. So the cost does not grow with their number.
// A POINT is never smaller than the picture's own grain (opts.grain: pixels in a picture 1080 high), and as much dimmer as it is drawn too large: it neither flickers nor grows with distance. A lens blur after it must be told to leave it alone:
// a point writes no depth, so such a blur takes it for the sky behind it and smears it into a dull disc.
import { jay, glow, HABITS } from './firefly_life.js';
const THREE = globalThis.THREE, TAU = Math.PI * 2, COLOUR = [0.50, 1.0, 0.02];
const LEAD = 0.9, W = 0.22;                          // seconds of the beat before the light; the slow wandering (radians a second)

export function fireflyMeadow(opts = {}) {
    const o = { count: 200, area: [16, 16], centre: [0, 0], ground: () => 0, grass: 0.45, high: [0.25, 1.5], females: 0.10, seed: 5, size: 0.21, field: 128, power: 9.0, spill: 30.0, points: 8.0, near: 2.2, grain: 2.2, lantern: 0.0021, unit: 1, ...opts };                 // unit: scene units a metre (50 in a scene built at fifty times life)
    const { uniform, attribute, float, vec2, vec3, vec4, texture, varying, positionLocal, cameraViewMatrix, cameraProjectionMatrix, cameraPosition, mix, smoothstep, select, fract, floor, sin, cos, exp } = THREE;
    let s = o.seed * 9301 + 49297; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 9; i++) rnd();
    const N = o.count, A = new Float32Array(N * 4), B = new Float32Array(N * 4), C = new Float32Array(N * 4);
    for (let i = 0; i < N; i++) {
        const f = rnd() < o.females ? 1 : 0, x = o.centre[0] + (rnd() - 0.5) * o.area[0], z = o.centre[1] + (rnd() - 0.5) * o.area[1], g = o.ground(x, z), h = o.high[0] + (o.high[1] - o.high[0]) * rnd() ** 1.7;
        A.set([x, g + (f ? o.grass * (0.45 + 0.35 * rnd()) : o.grass + h), z, rnd()], 4 * i);                       // home, phase of the beat
        B.set([HABITS.cadence * (0.90 + 0.22 * rnd()), rnd() * TAU, rnd() * TAU, f ? 0 : 0.45 + 0.75 * rnd()], 4 * i);  // seconds a beat, two phases of the way, how far it wanders
        C.set([1, f, 0, 0], 4 * i);                                                                               // 1: drawn as a point; female; free
    }
    // ------------------------------------------------------------------------------------------------ the way, on the processor
    function at(i, t) {
        const a = 4 * i, R = B[a + 3], p1 = B[a + 1], p2 = B[a + 2], w = W, T = B[a], x = A[a] + R * (0.62 * Math.sin(w * t + p1) + 0.38 * Math.sin(1.73 * w * t + p2)), z = A[a + 2] + R * (0.62 * Math.cos(0.91 * w * t + p2) + 0.38 * Math.sin(1.41 * w * t + 1.3 * p1));
        const vx = R * w * (0.62 * Math.cos(w * t + p1) + 0.38 * 1.73 * Math.cos(1.73 * w * t + p2)), vz = R * w * (-0.62 * 0.91 * Math.sin(0.91 * w * t + p2) + 0.38 * 1.41 * Math.cos(1.41 * w * t + 1.3 * p1)), v = Math.hypot(vx, vz) || 1;
        const q = t / T + A[a + 3], u = (q - Math.floor(q)) * T - LEAD, f = C[a + 1], on = hash1(Math.floor(q) + 17.3 * i) > 0.10 ? 1 : 0, J = jay(u), k = f ? 0 : o.size;
        return { p: [x + k * J.z * vx / v, A[a + 1] + (f ? 0 : 0.09 * Math.sin(0.55 * t + p1)) + k * J.y, z + k * J.z * vz / v], yaw: Math.atan2(vx, vz), light: on * glow(f ? (u - 1.6) / 1.25 : u), u };
    }
    const hash1 = (x) => { const v = Math.sin(x * 12.9898) * 43758.5453; return v - Math.floor(v); };
    // ------------------------------------------------------------------------------------------------ and on the card, word for word
    const U = { t: uniform(0), px: uniform(0.001), grain: uniform(o.grain), power: uniform(o.power), spill: uniform(o.spill), points: uniform(o.points) };        // points: how much more the eye in the dark makes of a point than a camera would
    const a = attribute('aHome', 'vec4'), b = attribute('aWay', 'vec4'), c = attribute('aKind', 'vec4'), sm = (x) => { const y = x.clamp(0.0, 1.0); return y.mul(y).mul(float(3.0).sub(y.mul(2.0))); }, s5 = (x) => { const y = x.clamp(0.0, 1.0); return y.mul(y).mul(y).mul(y.mul(y.mul(6.0).sub(15.0)).add(10.0)); }, sq = (x) => x.mul(x);
    /** where one is and how bright: built anew for each of the two materials (no select() round u: what is first worked out inside one branch is not there in the other) */
    const flight = () => {
        const w = W, tt = U.t, R = b.w, X = R.mul(sin(tt.mul(w).add(b.y)).mul(0.62).add(sin(tt.mul(1.73 * w).add(b.z)).mul(0.38))), Z = R.mul(cos(tt.mul(0.91 * w).add(b.z)).mul(0.62).add(sin(tt.mul(1.41 * w).add(b.y.mul(1.3))).mul(0.38)));
        const VX = cos(tt.mul(w).add(b.y)).mul(0.62).add(cos(tt.mul(1.73 * w).add(b.z)).mul(0.38 * 1.73)), VZ = sin(tt.mul(0.91 * w).add(b.z)).mul(-0.62 * 0.91).add(cos(tt.mul(1.41 * w).add(b.y.mul(1.3))).mul(0.38 * 1.41)), VL = VX.mul(VX).add(VZ.mul(VZ)).sqrt().max(1e-3);
        const beat = tt.div(b.x).add(a.w), n = floor(beat), u = fract(beat).mul(b.x).sub(LEAD), G = HABITS.glow, id = attribute('aId', 'float'), on = select(fract(sin(n.add(id.mul(17.3)).mul(12.9898)).mul(43758.5453)).greaterThan(0.10), float(1.0), float(0.0));
        const lightOf = (x) => sm(x.div(G.rise)).mul(select(x.lessThan(G.rise + G.hold), float(1.0).sub(x.sub(G.rise).div(G.hold).clamp(0.0, 1.0).mul(0.12)), exp(sq(x.sub(G.rise + G.hold).div(G.fall)).mul(-2.2)).mul(0.88))).mul(select(x.greaterThan(0.0), float(1.0), float(0.0)));
        const light = lightOf(mix(u, u.sub(1.6).div(1.25), c.y)).mul(on), male = float(1.0).sub(c.y), k = male.mul(o.size);
        const jy = s5(u.sub(0.02)).mul(1.40).sub(s5(u.add(0.80).div(0.80)).mul(0.40)).sub(s5(u.sub(0.95).div(2.20))), jz = s5(u.add(0.30).div(0.80)).sub(s5(u.sub(0.50).div(2.40))).mul(0.62);          // (jay() of firefly_life.js)
        const place = vec3(a.x.add(X).add(k.mul(jz).mul(VX).div(VL)), a.y.add(male.mul(sin(tt.mul(0.55).add(b.y)).mul(0.09))).add(k.mul(jy)), a.z.add(Z).add(k.mul(jz).mul(VZ).div(VL)));
        return { place, light };
    };
    const quad = () => { const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('aHome', home); g.setAttribute('aWay', way); g.setAttribute('aKind', kind); g.setAttribute('aId', ids); g.instanceCount = N; return g; };
    const home = new THREE.InstancedBufferAttribute(A, 4), way = new THREE.InstancedBufferAttribute(B, 4), kind = new THREE.InstancedBufferAttribute(C, 4), ids = new THREE.InstancedBufferAttribute(new Float32Array(N).map((_, i) => i), 1); kind.setUsage?.(THREE.DynamicDrawUsage);
    const group = new THREE.Group();
    {   // the points
        const { place, light } = flight();
        const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
        const view = cameraViewMatrix.mul(vec4(place.mul(o.unit), 1.0)), big = o.lantern * o.unit, far = view.z.negate().max(0.01), r = far.mul(U.px).mul(U.grain).max(big).toVar(), wide = 7.0, dim = float(big).div(r).pow(2.0), shown = select(light.mul(c.x).greaterThan(0.002), r.mul(wide), float(0.0));
        m.vertexNode = cameraProjectionMatrix.mul(vec4(view.xy.add(positionLocal.xy.mul(shown)), view.z.add(0.004), 1.0));
        const q = varying(positionLocal.xy, 'v_ff'), e = varying(light.mul(dim), 'v_ffl'), d = q.dot(q).mul(wide * wide);
        const s = d.sqrt(), round = exp(d.mul(-1.6)).mul(1.36).add(float(1.0).sub(s.div(wide)).max(0.0).pow(2.0).div(d.mul(0.5).add(1.0)).mul(0.060));      // a small core and the wide soft glare round it, together as much light as the lantern gives
        m.colorNode = vec3(...COLOUR).mul(round).mul(e).mul(U.power).mul(U.points); m.opacityNode = float(1.0);
        const pts = new THREE.Mesh(quad(), m); pts.frustumCulled = false; pts.renderOrder = 5; pts.name = 'fireflies_far'; group.add(pts);
    }
    // the light they throw on the grass
    const field = new THREE.RenderTarget(o.field, o.field, { type: THREE.HalfFloatType, format: THREE.RGBAFormat, depthBuffer: false }), pic = texture(field.texture), eye = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), scene = new THREE.Scene(), pad = 1.2, SX = o.area[0] + 2 * pad, SZ = o.area[1] + 2 * pad;
    {
        const { place, light } = flight();
        const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, fog: false, toneMapped: false, side: THREE.DoubleSide }), reach = 0.95, shown = select(light.greaterThan(0.004), float(reach), float(0.0));
        const xz = place.xz.add(positionLocal.xy.mul(shown)), h = place.y.sub(a.y.sub(0.0)).add(select(c.y.greaterThan(0.5), float(0.05), float(o.high[0]).mul(0.5).add(a.y.sub(o.grass).max(0.0).mul(0.35)))).max(0.05);
        m.vertexNode = vec4(xz.x.sub(o.centre[0]).div(SX / 2), xz.y.sub(o.centre[1]).div(SZ / 2).negate(), 0.5, 1.0);
        const q = varying(positionLocal.xy.mul(reach), 'v_fg'), e = varying(vec2(light, h), 'v_fgl'), r2 = q.dot(q), hh = e.y.mul(e.y);
        m.colorNode = vec4(vec3(...COLOUR).mul(e.x).mul(e.y.div(r2.add(hh).pow(1.5))).mul(float(1.0).sub(smoothstep(reach * 0.55, reach, r2.sqrt()))), 1.0).rgb; m.opacityNode = float(1.0);
        const f = new THREE.Mesh(quad(), m); f.frustumCulled = false; scene.add(f);
    }
    /** light over pi on a place in the grass: times the grass's own colour */
    const onGrass = (Q) => { const P = Q.div(o.unit), e = vec2(P.x.sub(o.centre[0]).div(SX).add(0.5), P.z.sub(o.centre[1]).div(SZ).add(0.5)), inside = smoothstep(0.0, 0.03, vec2(0.5).sub(e.sub(0.5).abs()).x.min(vec2(0.5).sub(e.sub(0.5).abs()).y)); return pic.sample(e).level(0).rgb.mul(U.spill).mul(U.power).mul(o.lantern * o.lantern).mul(inside); };
    // ------------------------------------------------------------------------------------------------ the near ones, whole
    let herd = [], whose = [];
    function hand(t, camera) {
        if (!herd.length) return; const e = camera.position.clone().divideScalar(o.unit), fwd = new THREE.Vector3(0, 0, -1).transformDirection(camera.matrixWorld), L = [];
        for (let i = 0; i < N; i++) { if (C[4 * i + 1]) continue; const p = at(i, t).p, dx = p[0] - e.x, dy = p[1] - e.y, dz = p[2] - e.z, d = Math.hypot(dx, dy, dz), ahead = (dx * fwd.x + dy * fwd.y + dz * fwd.z) / d; L.push([d * (ahead > 0.6 ? 1 : 2.5) * (whose.includes(i) ? 0.80 : 1), i]); }          // (who is whole already stays so a while)
        L.sort((x, y) => x[0] - y[0]); const want = L.slice(0, herd.length).filter((x) => x[0] < o.near).map((x) => x[1]);
        for (let j = 0; j < herd.length; j++) if (whose[j] != null && !want.includes(whose[j])) { C[4 * whose[j]] = 1; whose[j] = null; }
        for (const i of want) if (!whose.includes(i)) { const j = whose.indexOf(null); if (j >= 0) { whose[j] = i; C[4 * i] = 0; herd[j].life.follow((q) => { const r = at(i, q); return { p: r.p.map((v) => v * 1000), yaw: r.yaw, light: r.light }; }); } }
        kind.needsUpdate = true;
        herd.forEach((h, j) => { h.group.visible = whose[j] != null; if (h.group.visible) h.update(t); });
    }
    return {
        group, uniforms: U, field, at, count: N, on: onGrass, near: () => whose.slice(),
        whole(list) { herd = list; whose = list.map(() => null); for (const h of list) { h.group.scale.setScalar(0.02 * o.unit); h.group.visible = false; } return this; },
        update(t, renderer, camera, height = 1080) {
            U.t.value = t; U.px.value = 2 * Math.tan(camera.fov * Math.PI / 360) / height; U.grain.value = Math.max(1.2, o.grain * height / 1080); hand(t, camera);
            const keep = { t: renderer.getRenderTarget(), c: renderer.getClearColor(new THREE.Color()).clone(), a: renderer.getClearAlpha(), m: renderer.toneMapping, r: renderer.getMRT?.() ?? null };
            if (keep.r) renderer.setMRT(null); renderer.toneMapping = THREE.NoToneMapping; renderer.setClearColor(0x000000, 0); renderer.setRenderTarget(field); (globalThis._rawRender ?? renderer.render.bind(renderer))(scene, eye);
            renderer.setRenderTarget(keep.t); renderer.setClearColor(keep.c, keep.a); renderer.toneMapping = keep.m; if (keep.r) renderer.setMRT(keep.r);
        },
        dispose() { field.dispose(); },
    };
}
