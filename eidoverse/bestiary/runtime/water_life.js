// water_life.js: WHAT AN ANIMAL LEAVES IN WATER AND AIR: drops it throws up or shakes off, the air that streams out of its coat, silt and grit where it digs, rings on the water.
// For any creature that says so itself: api.traces() -> { t, born: [{ k: 'drop' | 'mist' | 'bubble' | 'silt' | 'grit' | 'clod', t, x, y, z, vx, vy, vz, size, long, n }], rings: [{ t, x, z, a }], water, ground(x, z), body: [[x, y, z, radius]] (its trunk, for its shadow; may be missing) } in its group's own space
// (runtime/paddler.js). Nothing here is simulated: every bead's place is a function of its age, so any moment can be drawn at once.
//
//     const trail = waterLife(her, scene, { sky: (dir) => node, light: uniform, silt: [r, g, b] });
//     her.update(t);  trail.update(camera);                             after her, before the picture (waterLife(null, ...) and trail.follow(her) later: when the water is built before the animal)
//     normal of your own water: slope = slope.add(trail.ringSlope(positionWorld.xz))        the rings, as a slope to add (metres a metre)
// Cost: five instanced meshes that are drawn only while something of theirs lives: at most 520 drops and 200 bubbles of 80 triangles, 1000 specks of spray and 260 veils of silt of 2, 60 grains.
const THREE = globalThis.THREE;
// (never more than 1000 of a kind: the places of more than 1024 are handed to the card in another way and come one drawing late, and a new speck was a sheet two metres broad for that one drawing. PUFF: specks of spray one 'mist' stands for)
const MOST = { drop: 520, mist: 1000, bubble: 200, silt: 260, grit: 60 }, RINGS = 8, PUFF = 40;
const frac = (x) => x - Math.floor(x), chance = (i, k) => frac(Math.sin(i * 127.1 + k * 311.7 + 0.71) * 43758.5453), clamp = (x, a, b) => Math.max(a, Math.min(b, x));

export function waterLife(her, scene, opts = {}) {
    const { float, vec2, vec3, mix, smoothstep, attribute, uv, normalWorld, positionWorld, cameraPosition, mx_noise_float } = THREE;
    const group = new THREE.Group(); group.name = 'trail'; group.matrixAutoUpdate = false; scene.add(group);
    const sky = opts.sky || ((d) => mix(vec3(0.03, 0.03, 0.025), vec3(0.75, 0.80, 0.90), smoothstep(-0.10, 0.55, d.y)));
    const make = (k, geo, mat) => { const m = new THREE.InstancedMesh(geo, mat, MOST[k]); m.instanceMatrix.array.fill(0); m.count = 0; m.visible = false; m.frustumCulled = false; m.castShadow = m.receiveShadow = false; m.name = 'trail_' + k; group.add(m); return m; };
    const N = normalWorld, V = cameraPosition.sub(positionWorld).normalize(), c = N.dot(V).clamp(0.0, 1.0);

    // a drop is a small lens: it holds the world behind it upside down, bright below, dark above, and one clear spark of the sun
    const dm = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false }); dm.fog = false;
    const through = V.negate().sub(N.mul(c.oneMinus().sqrt().mul(1.25))).normalize(), F = float(0.02).add(c.oneMinus().pow(5.0).mul(0.98)), back = V.negate().reflect(N);
    const sun = opts.sun || THREE.uniform(new THREE.Vector3(0.3, 0.8, 0.4)), sunColour = opts.sunColour || THREE.uniform(new THREE.Color(1, 0.95, 0.9));
    dm.colorNode = sky(through).mul(F.oneMinus()).mul(1.15).add(sky(back).mul(F)).add(sunColour.mul(back.dot(sun.normalize()).clamp(0.0, 1.0).pow(90.0).add(through.dot(sun.normalize()).clamp(0.0, 1.0).pow(24.0).mul(0.9)).mul(1.4)));
    dm.opacityNode = attribute('aFaint', 'float').mul(F.mul(1.6).add(0.55)).clamp(0.0, 1.0);
    const ball = new THREE.IcosahedronGeometry(1, 1), dropBall = new THREE.IcosahedronGeometry(1, 1), faint = new THREE.InstancedBufferAttribute(new Float32Array(MOST.drop).fill(1), 1); faint.setUsage(THREE.DynamicDrawUsage); dropBall.setAttribute('aFaint', faint);          // (a streak is as faint as it is long)
    // air under water is a mirror: beyond a half right angle its skin throws all light back; its middle is clear
    const bm = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false }); bm.fog = false;
    const shell = smoothstep(0.82, 0.42, c), up = N.y.mul(0.5).add(0.5), glow = opts.under || THREE.uniform(new THREE.Color(0.55, 0.62, 0.52));
    bm.colorNode = glow.mul(mix(float(0.10), float(2.1), up.pow(1.6))).add(vec3(1.0).mul(smoothstep(0.90, 0.985, N.dot(vec3(0.30, 0.90, 0.31)))).mul(1.6));
    bm.opacityNode = shell.mul(0.80).add(0.10).add(smoothstep(0.90, 0.985, N.dot(vec3(0.30, 0.90, 0.31)))).clamp(0.0, 1.0);
    // spray: hundreds of specks finer than a hair, thrown with the drops; the air stops them after a hand's breadth, they hang round the coat as a haze and are gone. They light up against the sun, before dark water, hardly anywhere else
    const hm = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }), speck = new THREE.PlaneGeometry(2, 2), pale = new THREE.InstancedBufferAttribute(new Float32Array(MOST.mist), 1); hm.fog = false; pale.setUsage(THREE.DynamicDrawUsage); speck.setAttribute('aPale', pale);
    hm.colorNode = sunColour.mul(V.negate().dot(sun.normalize()).clamp(0.0, 1.0).pow(2.0).mul(5.5).add(0.45)).add(sky(vec3(0.0, 1.0, 0.0)).mul(0.35)); hm.opacityNode = attribute('aPale', 'float').mul(smoothstep(1.0, 0.15, uv().sub(0.5).mul(2.0).length()));
    // silt: soft veils that turn to the eye, torn by a noise of their own
    const sm = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide }), plane = new THREE.PlaneGeometry(2, 2), life = new THREE.InstancedBufferAttribute(new Float32Array(MOST.silt * 3), 3); life.setUsage(THREE.DynamicDrawUsage); plane.setAttribute('aLife', life);
    const L = attribute('aLife', 'vec3'), q = uv().sub(0.5).mul(2.0), torn = mx_noise_float(vec3(q.mul(1.6), L.y.mul(37.0).add(L.z.mul(0.5)))).mul(0.55).add(mx_noise_float(vec3(q.mul(4.2), L.y.mul(91.0).add(L.z.mul(0.8)))).mul(0.30)), dust = opts.siltTone || THREE.uniform(new THREE.Color(...(opts.silt || [0.17, 0.135, 0.085])));
    sm.colorNode = dust.mul(torn.mul(0.35).add(1.0)); sm.opacityNode = smoothstep(1.0, 0.10, q.length().add(torn.mul(0.75))).mul(L.x);
    // grit: small worn stones
    const gm = new THREE.MeshStandardNodeMaterial({ roughness: 0.6, metalness: 0.0 });
    const drop = make('drop', dropBall, dm), mist = make('mist', speck, hm), bubble = make('bubble', ball, bm), silt = make('silt', plane, sm), grit = make('grit', new THREE.DodecahedronGeometry(1, 0), gm); silt.renderOrder = 3; bubble.renderOrder = 4;
    for (let i = 0; i < MOST.grit; i++) grit.setColorAt(i, new THREE.Color().setRGB(...[[0.09, 0.085, 0.08], [0.14, 0.11, 0.08], [0.06, 0.06, 0.062], [0.17, 0.15, 0.12]][i % 4]));

    const rings = THREE.uniformArray(Array.from({ length: RINGS }, () => new THREE.Vector4(0, 0, -1, 0)), 'vec4');
    // each ring: a packet of ripples that runs out, grows longer and dies; uneven round about, so it is no drawn target
    const ringSlope = (xz) => {
        const uneven = mx_noise_float(vec3(xz.mul(8.0), 3.0)).mul(0.55).add(mx_noise_float(vec3(xz.mul(23.0), 9.0)).mul(0.30)).add(1.0).max(0.15); let g = vec2(0.0, 0.0);
        for (let i = 0; i < RINGS; i++) {
            const r = rings.element(i), d = xz.sub(r.xy), l = d.length().add(1e-5), age = r.z.max(0.0), at = age.mul(0.215).add(0.020), wide = age.mul(0.075).add(0.030), k = float(2 * Math.PI).div(age.mul(0.012).add(0.024));
            const amp = r.w.mul(0.62).mul(age.mul(-0.62).exp()).div(at.mul(3.0).add(1.0)).mul(smoothstep(0.0, 0.10, age));
            g = g.add(d.div(l).mul(l.sub(at).div(wide).pow(2.0).negate().exp().mul(l.mul(k).sub(age.mul(k).mul(0.23)).cos()).mul(amp).mul(uneven)));
        }
        return g;
    };

    const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), P = new THREE.Vector3(), W = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0), E = new THREE.Euler(), face = new THREE.Quaternion(), own = new THREE.Quaternion();
    const count = { drop: 0, mist: 0, bubble: 0, silt: 0, grit: 0 }, eye = new THREE.Vector3(), up_ = new THREE.Vector3(), side_ = new THREE.Vector3(), out_ = new THREE.Vector3(), back_ = new THREE.Matrix4(), toSun = new THREE.Vector3();
    function update(camera) {
        if (!her?.traces) return count;
        const T = her.traces(), t = T.t, G = her.group, top = T.water ?? -1e3;
        G.updateWorldMatrix(true, false); group.matrix.copy(G.matrixWorld); group.matrixWorldNeedsUpdate = true; G.matrixWorld.decompose(P, own, S); face.copy(own).invert(); if (camera) face.multiply(camera.getWorldQuaternion(Q));
        for (const k in count) count[k] = 0;
        // in the animal's own shadow a drop has no sun to catch: there it is hardly seen, beside her it is bright (shade: 0 in the sun .. 1 behind her trunk). fine: how broad a point of the picture is, a metre away
        const L = toSun.copy(sun.value).normalize().applyQuaternion(Q.copy(own).invert()), fine = camera ? 2 / (camera.projectionMatrix.elements[5] * (opts.height || 1080)) : 0;
        const shade = (p) => { let k = 0; for (const b of T.body || []) { const x = b[0] - p.x, y = b[1] - p.y, z = b[2] - p.z, u = x * L.x + y * L.y + z * L.z; if (u > 0) k = Math.max(k, clamp((1.12 * b[3] - Math.sqrt(Math.max(0, x * x + y * y + z * z - u * u))) / (0.30 * b[3]), 0, 1)); } return k; };
        for (let j = T.born.length - 1; j >= 0; j--) {                // the youngest first: if there are too many the oldest are left out
            const b = T.born[j], a = t - b.t; if (a < 0 || a > b.long) continue;
            const kind = b.k === 'clod' ? 'grit' : b.k, i = count[kind]; if (i >= MOST[kind]) continue;
            if (kind === 'drop') {
                P.set(b.x + b.vx * a, b.y + b.vy * a - 4.905 * a * a, b.z + b.vz * a); if (P.y < Math.max(top, T.ground(P.x, P.z))) continue;
                W.set(b.vx, b.vy - 9.81 * a, b.vz); const v = W.length(), s = b.size * Math.min(1, a * 40), long_ = 1 + 0.28 * Math.min(v, 2.2) * Math.abs(Math.cos(9 * a + b.n)), way = 0.5 * v * (opts.shutter || 0) / b.size, thin = 1 / Math.sqrt(long_ * (1 + 0.20 * Math.min(way, 5))); faint.setX(i, (1 - 0.78 * shade(P)) / (1 + 0.16 * way)); Q.setFromUnitVectors(Y, W.divideScalar(v || 1)); drop.setMatrixAt(i, M.compose(P, Q, S.set(s * thin, s * (long_ + way), s * thin)));          // (shutter: seconds a film's picture is open; as long as that is its way)
            } else if (kind === 'mist') {
                if (i === 0 && camera) eye.setFromMatrixPosition(camera.matrixWorld).applyMatrix4(back_.copy(G.matrixWorld).invert());
                // (s: a speck is never drawn finer than a point of the picture, but so much fainter: else a far cloud flickers. own_: what makes each speck of this puff another, reckoned once: how soon the air stops it, its share of the throw, its own way and place, its size; low: the ground under the puff)
                const own_ = b.own ??= Float64Array.from({ length: 9 * PUFF }, (_, j) => { const r = chance(b.n * 13.7 + 1.37 * Math.floor(j / 9), 1 + j % 9); return [0.018 + 0.046 * r ** 1.5, 0.45 + 0.95 * r, 1.1 * (r - 0.5), 1.1 * (r - 0.5), 1.1 * (r - 0.5), 0.012 * (r - 0.5), 0.012 * (r - 0.5), 0.012 * (r - 0.5), b.size * (0.6 + 0.9 * r ** 2)][j % 9]; }), low = Math.max(top, b.low ??= T.ground(b.x, b.z)), young = 0.9 * Math.min(1, 60 * a) * Math.pow(1 - a / b.long, 1.3);
                for (let q = 0; q < PUFF && count.mist < MOST.mist; q++) {
                    const o = 9 * q, slow = own_[o], e = Math.exp(-a / slow), go = slow * (1 - e), sp = own_[o + 1], falls = 9.81 * slow, vx = b.vx * sp + own_[o + 2], vy = b.vy * sp + own_[o + 3], vz = b.vz * sp + own_[o + 4];
                    P.set(b.x + own_[o + 5] + vx * go, b.y + own_[o + 6] + vy * go - falls * (a - go), b.z + own_[o + 7] + vz * go); if (P.y < low) continue;
                    W.set(vx * e, vy * e - falls * (1 - e), vz * e); const v = W.length(), s0 = own_[o + 8], way = 0.5 * v * (opts.shutter || 0); up_.copy(W).divideScalar(v || 1); out_.copy(eye).sub(P); const s = Math.max(s0, 0.60 * fine * out_.length()); out_.normalize(); side_.crossVectors(up_, out_).normalize(); out_.crossVectors(side_, up_);
                    pale.setX(count.mist, young * (1 - 0.90 * shade(P)) * (s0 / s) / (1 + 0.5 * way / s)); mist.setMatrixAt(count.mist++, M.makeBasis(side_.multiplyScalar(s), up_.multiplyScalar(s + way), out_).setPosition(P));
                }
                continue;
            } else if (kind === 'bubble') {
                const c0 = 0.3 * (1 - Math.exp(-a / 0.3)), rise = (0.20 + 26 * Math.min(b.size, 0.004)) * (0.85 + 0.3 * chance(b.n, 2)), w = 0.0042 * Math.min(1, 3 * a), free = b.y + rise * (a - 0.12 * (1 - Math.exp(-a / 0.12))), afloat = free > top; if (afloat && (free - top) / rise > 0.35 + 1.1 * chance(b.n, 5)) continue;          // (at the surface it lies a moment, then it is gone)
                const s = b.size * Math.min(1, 9 * a) * (1 + 0.05 * Math.sin(31 * a + b.n)), flat = 0.80 + 0.10 * Math.sin(23 * a + 2 * b.n);
                bubble.setMatrixAt(i, M.compose(P.set(b.x + b.vx * c0 + w * Math.sin(17 * a + b.n), Math.min(free, top + 0.15 * s), b.z + b.vz * c0 + w * Math.cos(14 * a + 1.7 * b.n)), Q.setFromEuler(E.set(0.35 * Math.sin(19 * a + b.n), 0, 0.35 * Math.cos(16 * a + b.n))), S.set(s, s * flat, s)));
            } else if (kind === 'silt') {
                const u = 0.55 * (1 - Math.exp(-a / 0.55)), s = b.size * (1 + 1.9 * Math.pow(a, 0.75)); P.set(b.x + b.vx * u, b.y + b.vy * u - 0.004 * a, b.z + b.vz * u);
                silt.setMatrixAt(i, M.compose(P, Q.copy(face).multiply(own.setFromAxisAngle(W.set(0, 0, 1), 6.28 * chance(b.n, 3))), S.set(s, s, s))); G.getWorldQuaternion(own); life.setXYZ(i, 0.34 * Math.min(1, 9 * a) * Math.pow(1 - a / b.long, 1.4), chance(b.n, 4), a);
            } else {
                const wet = b.y < top, u = wet ? 0.28 * (1 - Math.exp(-a / 0.28)) : a, y = wet ? b.y + b.vy * u - 0.30 * Math.max(0, a - 0.10) : b.y + b.vy * a - 4.9 * a * a; P.set(b.x + b.vx * u, 0, b.z + b.vz * u); P.y = Math.max(y, T.ground(P.x, P.z) + 0.45 * b.size); const s = b.size * Math.min(1, 20 * a) * clamp(6 * (1 - a / b.long), 0, 1);
                grit.setMatrixAt(i, M.compose(P, Q.setFromEuler(E.set(9 * chance(b.n, 1) + 7 * u, 5 * chance(b.n, 2), 6 * chance(b.n, 3) + 5 * u)), S.set(s, 0.72 * s, 0.9 * s)));
            }
            count[kind]++;
        }
        for (const [k, m] of [['drop', drop], ['mist', mist], ['bubble', bubble], ['silt', silt], ['grit', grit]]) { m.count = count[k]; m.visible = count[k] > 0; if (count[k]) m.instanceMatrix.needsUpdate = true; } life.needsUpdate = faint.needsUpdate = pale.needsUpdate = true;
        const R = T.rings.slice(-RINGS), p = new THREE.Vector3(); for (let i = 0; i < RINGS; i++) { const r = R[i]; if (r) { p.set(r.x, 0, r.z).applyMatrix4(G.matrixWorld); rings.array[i].set(p.x, p.z, t - r.t, r.a); } else rings.array[i].set(0, 0, -1, 0); }
        return count;
    }
    return { group, update, follow(who) { her = who; }, rings, ringSlope, meshes: { drop, mist, bubble, silt, grit }, tone: dust, under: glow, sun, sunColour, dispose() { scene.remove(group); for (const m of [drop, mist, bubble, silt, grit]) { m.geometry.dispose(); m.material.dispose(); m.dispose?.(); } } };
}
