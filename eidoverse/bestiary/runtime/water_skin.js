// water_skin.js: STILL WATER WITH A SKIN, for whatever stands on it. Feet press dimples into it without breaking it, strokes and landings send rings out, whirls drift away behind a stroke; on the sunlit
// bottom lies what the bent skin makes of the light: thin shadows of the legs, a large dark round spot with a bright rim under every foot. three r184 WebGPU / TSL, for one or for a dozen animals in real time.
//
//     const pond = waterSkin({ mm: 0.05, span: 160, depth: 42, bed: { map, relief, tile: 160, rise: 6 }, sky });      // relief: red, green = slope x, z (+-2), blue = height; mm = scene units a millimetre of life; everything else in millimetres
//     scene.add(pond.group);
//     every frame, before the scene is drawn:
//         pond.centre(x, z); pond.reach(mm);                // where the field lies and how much it covers: 50 mm for a close picture (rims a quarter of a millimetre sharp), 300 to 600 for a whole pond
//         pond.begin(t);
//         pond.foot({ x, z, dx, dz, half, deep });          // a foot lying on the water: its middle, its direction, half its length, how deep it presses (mm; negative lifts the skin)
//         pond.ring({ x, z, age, lift, kick, dx, dz, lean }) // a wave train that started `age` seconds ago: lift = a dimple of that depth let go, kick = a push downward; lean 0..1: stronger toward (dx, dz)
//         pond.whirl({ x, z, r, deep });                    // the little hollow of a whirl
//         pond.shade({ a: [x, y, z], b: [x, y, z], ra, rb }) // a limb or trunk that stands in the sun: a rod with two radii (for its shadow on water and bottom)
//         pond.draw(renderer, camera, { mirror: [objects] }); // the field, the light on the bottom, the mirror image; then draw the scene as usual
//     pond.height(x, z) -> mm: the skin's height there (the same sums on the processor), so that a foot can lie on it.     pond.bed(map, relief): another bottom.     pond.uniforms: sun, sunCol, amb, depth, stain, murk, thick, skyGain, glint ...
//
// HOW IT WORKS. (1) ONE FIELD PICTURE, seen from above, holds slope (x, z), height and shade: every dimple, ring, whirl and rod is one instance of one quad, added up in ONE draw. A dimple is the true shape of a skin of
// surface tension loaded along a short line (small slopes: the sum of K0(r / 2.7 mm) along the foot), kept as a small table; a ring is the true train of capillary and gravity waves that such a dimple sends out when
// it is let go (fine fast ripples ahead, long slow ones behind, the finest eaten by the water's thickness), kept as a table over way and time. Both tables are worked out once when the module starts.
// (2) THE LIGHT: a net of sun rays goes through the field; each ray is bent at the skin and lands on the bottom; where the net is spread out it is dark, where it is drawn together bright (one draw into a light picture). Where a rod stands
// in the sun the ray is missing. So the spots, their rims, the legs' thin shadows bent beside them, and the running lines under every ring come out of one rule.
// (3) THE SHEET bends the eye's ray down to the bed (colour, height, light) and up to the sky and the animal's mirror image, by the angle one looks at it. The bed is pictures, not meshes: under the water nothing else is drawn.
// COST: two small pictures (field 1024, light 1024: 12 MB together), three draws, plus the mirror image of the animals.
const THREE = globalThis.THREE;
const LAMBDA = 2.72;                                // mm: how far a skin of clean water carries a dent
const G = 9810, SIGMA = 72800, NU = 1.0;            // mm / s2, mm3 / s2, mm2 / s
const N_WATER = 1.333;
const NEAR = 4.6;                                   // a dimple's table reaches so many LAMBDA
const HALVES = [0.12, 0.5, 1.1, 2.1];               // half lengths of the feet the table knows, in LAMBDA
const RT = { w: 384, h: 256, tMax: 0.75, v: 640, r0: 14 };          // the rings' table: way = u (r0 + v t)

const half = (a) => { const o = new Uint16Array(a.length); for (let i = 0; i < a.length; i++) o[i] = THREE.DataUtils.toHalfFloat(a[i]); return o; };
// Bessel's functions, as polynomials
const poly = (y, ...c) => { let v = 0; for (let i = c.length - 1; i >= 0; i--) v = v * y + c[i]; return v; };
const i0 = (x) => poly((x / 3.75) ** 2, 1, 3.5156229, 3.0899424, 1.2067492, 0.2659732, 0.0360768, 0.0045813), i1 = (x) => x * poly((x / 3.75) ** 2, 0.5, 0.87890594, 0.51498869, 0.15084934, 0.02658733, 0.00301532, 0.00032411);
const k0 = (x) => (x <= 2 ? -Math.log(x / 2) * i0(x) + poly(x * x / 4, -0.57721566, 0.42278420, 0.23069756, 0.03488590, 0.00262698, 0.00010750, 0.00000740)
    : Math.exp(-x) / Math.sqrt(x) * poly(2 / x, 1.25331414, -0.07832358, 0.02189568, -0.01062446, 0.00587872, -0.00251540, 0.00053208));
const k1 = (x) => (x <= 2 ? Math.log(x / 2) * i1(x) + (1 / x) * poly(x * x / 4, 1, 0.15443144, -0.67278579, -0.18156897, -0.01919402, -0.00110404, -0.00004686)
    : Math.exp(-x) / Math.sqrt(x) * poly(2 / x, 1.25331414, 0.23498619, -0.03655620, 0.01504268, -0.00780353, 0.00325614, -0.00068245));
const j0 = (x) => { if (x < 3) return poly((x / 3) ** 2, 1, -2.2499997, 1.2656208, -0.3163866, 0.0444479, -0.0039444, 0.0002100); const y = 3 / x;
    return poly(y, 0.79788456, -0.00000077, -0.00552740, -0.00009512, 0.00137237, -0.00072805, 0.00013558) * Math.cos(x + poly(y, -0.78539816, -0.04166397, -0.00003954, 0.00262573, -0.00054125, -0.00029333, 0.00013558)) / Math.sqrt(x); };
const j1 = (x) => { if (x < 3) return x * poly((x / 3) ** 2, 0.5, -0.56249985, 0.21092200, -0.03953340, 0.00443319, -0.00031761, 0.00001109); const y = 3 / x;
    return poly(y, 0.79788456, 0.00000156, 0.01659667, 0.00017105, -0.00249511, 0.00113653, -0.00020033) * Math.cos(x + poly(y, -2.35619449, 0.12499612, 0.00005650, -0.00637879, 0.00074348, 0.00079824, -0.00029166)) / Math.sqrt(x); };

// ------------------------------------------------------------------------------------------------ the two tables (made once)
const DN = 96;
let _dent = null, _ring = null;
/** the skin under a foot: slope along, slope across, depth of a line of half length a (in LAMBDA), one quarter of it; depth 1 in the middle */
function dentTable() {
    if (_dent) return _dent;
    const nL = HALVES.length, d = new Float32Array(DN * nL * DN * 4), soft = 0.055, n = 40;
    HALVES.forEach((a, l) => {
        const at = (x, y) => { let s = 0, sx = 0, sy = 0;
            for (let i = 0; i < n; i++) { const e = -a + 2 * a * (i + 0.5) / n, r = Math.sqrt((x - e) ** 2 + y * y + soft * soft), b = k1(r) / r; s += k0(r); sx -= b * (x - e); sy -= b * y; }
            return [s / n, sx / n, sy / n]; };
        const top = at(0, 0)[0];
        for (let j = 0; j < DN; j++) for (let i = 0; i < DN; i++) {
            const x = i / (DN - 1) * (a + NEAR), y = j / (DN - 1) * NEAR, v = at(x, y);
            const far = Math.max(0, Math.hypot(Math.max(x - a, 0), y) / NEAR), w = far >= 1 ? 0 : (1 - far ** 4) ** 2;          // (fades out before the quad ends)
            const o = 4 * (j * DN * nL + l * DN + i);
            d[o] = v[1] / top * w; d[o + 1] = v[2] / top * w; d[o + 2] = v[0] / top * w; d[o + 3] = 1;
        }
    });
    _dent = { data: d, w: DN * nL, h: DN };
    return _dent;
}
/** the rings: for a dimple let go (r, g: height, slope outward) and for a push (b, a) of the same foot; way u = r / (r0 + v t), time t / tMax */
function ringTable() {
    if (_ring) return _ring;
    const { w, h, tMax, v, r0 } = RT, d = new Float32Array(w * h * 4), nk = 150, kA = 0.03, kB = 3.4, K = [], wide = 0.42;
    for (let i = 0; i < nk; i++) { const e = (i + 0.5) / nk, k = kA + (kB - kA) * e ** 1.5, dk = (kB - kA) * 1.5 * e ** 0.5 / nk; const om = Math.sqrt(G * k + SIGMA * k ** 3);
        K.push([k, om, Math.exp(-((k * wide) ** 2) / 2) / (k * k + 1 / LAMBDA ** 2) * k * dk]); }
    let top = 0; for (const q of K) top += q[2];
    // (J0 and J1 from a fine table: sixty thousand looks instead of fifteen million)
    const xM = kB * (r0 + v * tMax), nT = 40000, J0 = new Float32Array(nT + 1), J1 = new Float32Array(nT + 1);
    for (let i = 0; i <= nT; i++) { J0[i] = j0(i / nT * xM); J1[i] = j1(i / nT * xM); }
    const C = new Float32Array(nk), S = new Float32Array(nk), kk = new Float32Array(nk);
    for (let j = 0; j < h; j++) {
        const t = j / (h - 1) * tMax, R = r0 + v * t;
        for (let q = 0; q < nk; q++) { const [k, om, a] = K[q], e = Math.exp(-2 * NU * k * k * t) * a / top; C[q] = Math.cos(om * t) * e; S[q] = Math.sin(om * t) * e; kk[q] = k; }
        for (let i = 0; i < w; i++) {
            const r = i / (w - 1) * R, f = r / xM * nT; let a = 0, b = 0, c = 0, e = 0;
            for (let q = 0; q < nk; q++) { const x = f * kk[q], n = x | 0; if (n >= nT) break; const z = x - n, p = J0[n] + (J0[n + 1] - J0[n]) * z, m = (J1[n] + (J1[n + 1] - J1[n]) * z) * kk[q]; a += C[q] * p; b -= C[q] * m; c += S[q] * p; e -= S[q] * m; }
            const u = i / (w - 1), g = u > 0.86 ? 1 - ((u - 0.86) / 0.14) ** 2 : 1, o = 4 * (j * w + i);
            d[o] = a * g; d[o + 1] = b * g; d[o + 2] = c * g; d[o + 3] = e * g;
        }
    }
    _ring = { data: d, w, h };
    return _ring;
}
const pictureOf = (t) => { const q = new THREE.DataTexture(half(t.data), t.w, t.h, THREE.RGBAFormat, THREE.HalfFloatType); q.minFilter = q.magFilter = THREE.LinearFilter; q.wrapS = q.wrapT = THREE.ClampToEdgeWrapping; q.needsUpdate = true; return q; };
const lerp2 = (T, x, y, o) => { const i = Math.min(T.w - 2, Math.max(0, x | 0)), j = Math.min(T.h - 2, Math.max(0, y | 0)), f = Math.min(1, Math.max(0, x - i)), g = Math.min(1, Math.max(0, y - j)), at = (a, b) => T.data[4 * (b * T.w + a) + o];
    return (at(i, j) * (1 - f) + at(i + 1, j) * f) * (1 - g) + (at(i, j + 1) * (1 - f) + at(i + 1, j + 1) * f) * g; };

/** the same sums on the processor: the height (mm) one foot gives the skin at a place */
function dentHeight(dx, dz, half_) {
    const T = dentTable(), a = half_ / LAMBDA, x = Math.abs(dx) / LAMBDA, y = Math.abs(dz) / LAMBDA;
    let l = 0; while (l < HALVES.length - 2 && a > HALVES[l + 1]) l++;
    const f = Math.min(1, Math.max(0, (a - HALVES[l]) / (HALVES[l + 1] - HALVES[l])));
    const one = (q) => { const X = x / (HALVES[q] + NEAR), Y = y / NEAR; return X > 1 || Y > 1 ? 0 : lerp2(T, q * DN + Math.min(X * (DN - 1), DN - 1.001), Y * (DN - 1), 2); };
    return one(l) * (1 - f) + one(l + 1) * f;
}

export function waterSkin(opts = {}) {
    const o = { mm: 0.05, y: 0, span: 160, size: 1024, light: 1024, net: 384, grid: 288, depth: 42, most: 1024, far: 60, mirror: 1.0, bed: null, sky: null, ...opts };
    const { Fn, If, Loop, int, attribute, varying, positionLocal, positionWorld, cameraPosition, cameraViewMatrix, cameraProjectionMatrix, uniform, texture, vec2, vec3, vec4, float, uv, mix, smoothstep, select, dFdx, dFdy, refract, reflect, screenUV, normalize } = THREE;
    const u = {
        c: uniform(new THREE.Vector2(0, 0)), span: uniform(o.span), mm: uniform(o.mm), y: uniform(o.y), depth: uniform(o.depth), t: uniform(0),
        sun: uniform(new THREE.Vector3(0.3, 0.8, 0.4).normalize()), sunCol: uniform(new THREE.Color(3, 2.9, 2.6)), amb: uniform(new THREE.Color(0.5, 0.55, 0.62)),
        murk: uniform(new THREE.Color(0.10, 0.085, 0.05)), thick: uniform(0.004), stain: uniform(new THREE.Vector3(0.0016, 0.0030, 0.0072)),            // silt that glows, how thick it is a mm, what the water eats of red, green, blue a mm
        breeze: uniform(0.0), way: uniform(0.7), tall: uniform(3.0), skyGain: uniform(1.0), glint: uniform(1.0), soft: uniform(0.0), rough: uniform(0.0),
        tile: uniform(o.bed?.tile ?? 160), rise: uniform(o.bed?.rise ?? 0), bedTurn: uniform(0), bedAt: uniform(new THREE.Vector2(0, 0)), over: uniform(1.0), away: uniform(0.0), px: uniform(o.span / o.size), bump: uniform(1.0), patch: uniform(0.55), mirrorSize: uniform(new THREE.Vector2(1920, 1080)), mean: uniform(new THREE.Vector3(0.26, 0.15, 0.085)),
    };
    const target = (n, s) => { const r = new THREE.RenderTarget(n, s ?? n, { type: THREE.HalfFloatType, format: THREE.RGBAFormat, depthBuffer: false }); r.texture.minFilter = r.texture.magFilter = THREE.LinearFilter; r.texture.generateMipmaps = false; return r; };
    const field = target(o.size), light = target(o.light);
    const dent = pictureOf(dentTable()), rings = pictureOf(ringTable());
    const add = (m) => { m.blending = THREE.CustomBlending; m.blendEquation = THREE.AddEquation; m.blendSrc = THREE.OneFactor; m.blendDst = THREE.OneFactor; m.blendEquationAlpha = THREE.AddEquation; m.blendSrcAlpha = THREE.OneFactor; m.blendDstAlpha = THREE.OneFactor;
        m.transparent = true; m.depthTest = m.depthWrite = false; m.side = THREE.DoubleSide; m.toneMapped = false; m.fog = false; return m; };
    const clipOf = (q) => q.sub(u.c).div(u.span.mul(0.5));                          // mm on the water -> the picture (x right, z up)
    const uvOf = (q) => { const e = q.sub(u.c).div(u.span); return vec2(e.x.add(0.5), float(0.5).sub(e.y)); };

    // ------------------------------------------------------------------------------------------------ 1. the field
    const most = o.most, A = new Float32Array(most * 4), B = new Float32Array(most * 4), C = new Float32Array(most * 4);
    const quad = new THREE.InstancedBufferGeometry();
    quad.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3));
    quad.setIndex([0, 1, 2, 0, 2, 3]);
    const inst = [A, B, C].map((a, i) => { const q = new THREE.InstancedBufferAttribute(a, 4); q.setUsage(THREE.DynamicDrawUsage); quad.setAttribute('i' + 'ABC'[i], q); return q; });
    quad.instanceCount = 0;
    const fm = add(new THREE.MeshBasicNodeMaterial());
    {
        const a = attribute('iA', 'vec4'), b = attribute('iB', 'vec4'), c = attribute('iC', 'vec4');
        const loc = positionLocal.xy.mul(b.xy), wx = a.x.add(loc.x.mul(a.z)).sub(loc.y.mul(a.w)), wz = a.y.add(loc.x.mul(a.w)).add(loc.y.mul(a.z));
        fm.vertexNode = vec4(clipOf(vec2(wx, wz)), 0.5, 1.0);
        const q = varying(loc, 'v_q'), cs = varying(a.zw, 'v_cs'), kind = varying(b.z, 'v_kind'), amp = varying(b.w, 'v_amp'), p = varying(c, 'v_p');
        fm.fragmentNode = Fn(() => {
            const out = vec4(0.0).toVar();
            If(kind.lessThan(0.5), () => {                                          // a foot
                const e = q.abs().div(LAMBDA).toVar(), half_ = p.x.div(LAMBDA).toVar();
                const l = select(half_.lessThan(HALVES[1]), float(0.0), select(half_.lessThan(HALVES[2]), float(1.0), float(2.0))).toVar();
                const lo = select(l.lessThan(0.5), float(HALVES[0]), select(l.lessThan(1.5), float(HALVES[1]), float(HALVES[2]))).toVar(), hi = select(l.lessThan(0.5), float(HALVES[1]), select(l.lessThan(1.5), float(HALVES[2]), float(HALVES[3]))).toVar();
                const f = half_.sub(lo).div(hi.sub(lo)).clamp(0.0, 1.0);
                const look = (n, h) => { const X = e.x.div(h.add(NEAR)), Y = e.y.div(NEAR); const s = texture(dent, vec2(n.mul(DN).add(X.min(1.0).mul(DN - 1)).add(0.5).div(DN * HALVES.length), Y.min(1.0).mul(DN - 1).add(0.5).div(DN))).level(0); return s.mul(select(X.greaterThan(1.0).or(Y.greaterThan(1.0)), float(0.0), float(1.0))); };
                const s = mix(look(l, lo), look(l.add(1.0), hi), f).toVar();
                const g = vec2(s.x.mul(q.x.sign()), s.y.mul(q.y.sign())).mul(amp.negate()).div(LAMBDA);
                out.assign(vec4(g.x.mul(cs.x).sub(g.y.mul(cs.y)), g.x.mul(cs.y).add(g.y.mul(cs.x)), s.z.mul(amp.negate()), 0.0));
            }).ElseIf(kind.lessThan(1.5), () => {                                   // a ring: p = age, kick, lean, reach
                const r = q.length().max(1e-3).toVar(), way = r.div(p.w).toVar(), s = texture(rings, vec2(way.min(1.0).mul(RT.w - 1).add(0.5).div(RT.w), p.x.div(RT.tMax).clamp(0.0, 1.0).mul(RT.h - 1).add(0.5).div(RT.h))).level(0).toVar();
                const on = select(way.greaterThan(1.0), float(0.0), smoothstep(1.0, 0.8, p.x.div(RT.tMax))), dir = float(1.0).add(q.x.div(r).mul(p.z)).toVar();
                const h = s.x.mul(amp.negate()).add(s.z.mul(p.y.negate())).mul(on).mul(dir), sl = s.y.mul(amp.negate()).add(s.w.mul(p.y.negate())).mul(on).mul(dir).toVar();
                const g = q.div(r).mul(sl);
                out.assign(vec4(g.x.mul(cs.x).sub(g.y.mul(cs.y)), g.x.mul(cs.y).add(g.y.mul(cs.x)), h, 0.0));
            }).ElseIf(kind.lessThan(2.5), () => {                                   // a whirl's hollow: p.x its radius
                const e = q.div(p.x), h = e.dot(e).negate().exp().mul(amp.negate()).toVar(), g = e.mul(h).mul(-2.0).div(p.x);
                out.assign(vec4(g.x.mul(cs.x).sub(g.y.mul(cs.y)), g.x.mul(cs.y).add(g.y.mul(cs.x)), h, 0.0));
            }).Else(() => {                                                         // a rod's shade: p = half length, radius at both ends, softness
                const s = q.x.div(p.x.max(1e-3)).mul(0.5).add(0.5).clamp(0.0, 1.0), rr = mix(p.y, p.z, s), d = vec2(q.x.abs().sub(p.x).max(0.0), q.y).length();
                out.assign(vec4(0.0, 0.0, 0.0, smoothstep(rr.add(p.w), rr.sub(p.w).max(0.0), d).mul(amp)));
            });
            return out;
        })();
    }
    const fieldScene = new THREE.Scene(), fieldMesh = new THREE.Mesh(quad, fm);
    fieldMesh.frustumCulled = false; fieldScene.add(fieldMesh);
    const eye = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

    // the breeze: a few trains of small waves, the same for eye and light. -> slope
    const TR = [[0.32, 0.9, 1.0], [0.47, -0.5, 0.8], [0.71, 0.25, 0.62], [0.95, 1.7, 0.5], [1.35, -1.1, 0.36], [1.9, 0.6, 0.24]];           // wave number a mm, turn from the wind, share
    const breeze = (q) => { let gx = float(0.0), gz = float(0.0); for (const [k, a, s] of TR) { const w = Math.sqrt(G * k + SIGMA * k ** 3), th = u.way.add(a * 0.8), d = vec2(th.cos(), th.sin()), ph = q.dot(d).mul(k).sub(u.t.mul(w)).add(a * 7.3), sl = ph.cos().mul(s * 0.030);
        gx = gx.add(sl.mul(d.x)); gz = gz.add(sl.mul(d.y)); } return vec2(gx, gz).mul(u.breeze); };

    // ------------------------------------------------------------------------------------------------ 2. the light on the bottom: a net of rays, bent at the skin, laid down where they land (in the place where a ray through a flat skin came in)
    const ng = o.net, gp = new Float32Array((ng + 1) * (ng + 1) * 3), gi = new Uint32Array(ng * ng * 6);
    for (let j = 0, k = 0; j <= ng; j++) for (let i = 0; i <= ng; i++, k += 3) { gp[k] = i / ng - 0.5; gp[k + 1] = j / ng - 0.5; }
    for (let j = 0, k = 0; j < ng; j++) for (let i = 0; i < ng; i++, k += 6) { const a = j * (ng + 1) + i, b = a + 1, c = a + ng + 1, d = c + 1; gi.set([a, b, d, a, d, c], k); }
    const net = new THREE.BufferGeometry();
    net.setAttribute('position', new THREE.BufferAttribute(gp, 3)); net.setIndex(new THREE.BufferAttribute(gi, 1));
    const eta = float(1 / N_WATER), up = vec3(0.0, 1.0, 0.0);
    const land = (d) => vec2(d.x, d.z).div(d.y.negate().max(0.05));                    // sideways mm a mm of depth
    const lm = add(new THREE.MeshBasicNodeMaterial());
    {
        const q = positionLocal.xy.mul(u.span).mul(1.06).add(u.c), f = texture(field.texture, uvOf(q)).level(0), g = f.xy.add(breeze(q));
        const down = u.sun.negate(), T = refract(down, vec3(g.x.negate(), 1.0, g.y.negate()).normalize(), eta), T0 = refract(down, up, eta);
        lm.vertexNode = vec4(clipOf(q.add(land(T).sub(land(T0)).mul(u.depth))), 0.5, 1.0);
        const vq = varying(q, 'v_ray');
        const dx = dFdx(vq), dy = dFdy(vq), size = float(o.light);
        const gain = dx.x.mul(dy.y).sub(dx.y.mul(dy.x)).abs().div(u.span.div(size).pow(2.0));                    // how much of the water's face lights this texel
        lm.fragmentNode = vec4(gain.mul(texture(field.texture, uvOf(vq)).level(0).a.clamp(0.0, 1.0).oneMinus()), 0.0, 0.0, 1.0);
    }
    const lightScene = new THREE.Scene(), lightMesh = new THREE.Mesh(net, lm);
    lightMesh.frustumCulled = false; lightScene.add(lightMesh);

    // ------------------------------------------------------------------------------------------------ 3. the mirror image of what stands on it
    let mirror = null;
    const MIR = new THREE.PerspectiveCamera(); MIR.matrixAutoUpdate = false;
    const blank = () => { const t = new THREE.DataTexture(new Uint8Array([0, 0, 0, 0]), 1, 1); t.needsUpdate = true; return t; };
    const mirTex = texture(blank()), mirHigh = texture(blank());                     // what the mirror shows, and how high over the water each thing in it is (mm, times its cover)
    const both = THREE.mrt({ output: THREE.output, high: vec4(positionWorld.y.sub(u.y).div(u.mm), 0.0, 0.0, 1.0) });

    // ------------------------------------------------------------------------------------------------ 4. the sheet: a fine net where things happen, wide quads round it
    const n = o.grid, line = [];
    line.push(-o.far); for (let i = 0; i <= n; i++) line.push(i / n - 0.5); line.push(o.far);
    const nl = line.length, sp = new Float32Array(nl * nl * 3), si = new Uint32Array((nl - 1) * (nl - 1) * 6);
    for (let j = 0, k = 0; j < nl; j++) for (let i = 0; i < nl; i++, k += 3) { sp[k] = line[i]; sp[k + 2] = line[j]; }
    for (let j = 0, k = 0; j < nl - 1; j++) for (let i = 0; i < nl - 1; i++, k += 6) { const a = j * nl + i, b = a + 1, c = a + nl, d = c + 1; si.set([a, d, b, a, c, d], k); }
    const sg = new THREE.BufferGeometry();
    sg.setAttribute('position', new THREE.BufferAttribute(sp, 3)); sg.setIndex(new THREE.BufferAttribute(si, 1));
    const sm = new THREE.MeshBasicNodeMaterial(); sm.fog = false; sm.toneMapped = true;
    let ground = null;
    const inside = (q) => { const e = uvOf(q), m = vec2(0.5).sub(e.sub(0.5).abs()); return smoothstep(0.0, 0.02, m.x.min(m.y)); };
    const fieldAt = (q) => texture(field.texture, uvOf(q)).level(0).mul(inside(q));
    {
        const q = positionLocal.xz.mul(u.span).add(u.c), h = fieldAt(q).z;
        sm.positionNode = vec3(q.x.mul(u.mm), h.sub(smoothstep(0.03, 0.45, h.negate()).mul(0.20)).mul(u.mm).add(u.y), q.y.mul(u.mm));          // (a net of flat pieces bridges the sharp bottom of a dent: it lies a fifth of a millimetre lower there, or it would cover the foot; what the water shows is worked out at the true height)
        const vq = varying(q, 'v_sheet');
        const bedUV = (b) => { const a = u.bedTurn, e = b.sub(u.bedAt).div(u.tile); return vec2(e.x.mul(a.cos()).sub(e.y.mul(a.sin())), e.x.mul(a.sin()).add(e.y.mul(a.cos()))).add(0.5); };
        const bed = o.bed?.map ? texture(o.bed.map) : null, tall = o.bed?.relief ? texture(o.bed.relief) : null;
        ground = (m, r) => { if (bed && m) bed.value = m; if (tall && r) tall.value = r; };
        sm.colorNode = Fn(() => {
            const f = fieldAt(vq).toVar(), g = f.xy.add(breeze(vq)).toVar(), P = vec3(vq.x, f.z, vq.y).toVar(), E = cameraPosition.sub(vec3(0.0, u.y, 0.0)).div(u.mm).toVar();
            const N = vec3(g.x.negate(), 1.0, g.y.negate()).normalize().toVar(), V = E.sub(P).normalize().toVar(), nv = N.dot(V).clamp(0.02, 1.0).toVar();
            // ---- down: to the bed, which has a relief of its own
            const T = refract(V.negate(), N, eta).toVar(), way = land(T).toVar(), D = u.depth.toVar(), b = P.xz.add(way.mul(D)).toVar();
            if (tall) for (let i = 0; i < 3; i++) { D.assign(u.depth.sub(tall.sample(bedUV(b)).b.sub(0.3).mul(u.rise))); b.assign(P.xz.add(way.mul(D))); }
            const under = vec3(0.30, 0.22, 0.14).toVar(), bn = vec3(0.0, 1.0, 0.0).toVar();
            if (bed) { const wide = bed.sample(bedUV(b).mul(0.173).add(vec2(0.31, 0.77))).bias(1.5).rgb; under.assign(bed.sample(bedUV(b)).bias(u.away).rgb.mul(mix(vec3(1.0), wide.div(u.mean).clamp(0.45, 1.7), u.patch))); }        // (the same picture six times as large lies over it as light and shade: from far nobody sees it repeat)                       // (away: a close-up lens cannot hold the bed sharp too; so many steps down its small pictures)
            if (tall) { const r2 = tall.sample(bedUV(b)).bias(u.away).rg.sub(0.5).mul(4.0).mul(u.bump).toVar(), a2 = u.bedTurn; bn.assign(vec3(r2.x.mul(a2.cos()).add(r2.y.mul(a2.sin())).negate(), 1.0, r2.x.mul(a2.sin()).sub(r2.y.mul(a2.cos()))).normalize()); }
            const S0 = refract(u.sun.negate(), up, eta), door = b.sub(land(S0).mul(D)).toVar();                        // where this place's sun ray came through a flat skin
            const blur = u.soft.add(D.mul(0.0036)), L = (v) => texture(light.texture, uvOf(door.add(v.mul(blur)))).level(0).r;
            const lit = L(vec2(0.0, 0.0)).mul(2.0).add(L(vec2(0.9, 0.35))).add(L(vec2(-0.35, 0.9))).add(L(vec2(-0.9, -0.35))).add(L(vec2(0.35, -0.9))).div(6.0);
            const sunny = mix(float(1.0), lit, inside(door));
            const slant = bn.dot(S0.negate()).clamp(0.0, 1.0), path = D.div(T.y.negate().max(0.2)).add(D.div(S0.y.negate().max(0.2)));
            const eaten = u.stain.mul(path).negate().exp(), cloud = float(1.0).sub(u.thick.mul(D.div(T.y.negate().max(0.2))).negate().exp());
            const sky2 = u.amb.mul(bn.y.mul(0.5).add(0.5));
            const deep = mix(under.mul(u.sunCol.mul(sunny.mul(slant)).add(sky2)).mul(eaten), u.murk.mul(u.sunCol.mul(sunny.mul(0.35).add(0.35)).add(u.amb)), cloud);
            // ---- up: the sky, and the animal's own mirror image; a light glint of the sun
            const R = reflect(V.negate(), N).toVar(), F = float(0.02).add(float(0.98).mul(nv.oneMinus().pow(5.0))).toVar();
            const Ru = vec3(R.x, R.y.abs().max(0.015), R.z).normalize().toVar();
            const above = (o.sky ? o.sky(Ru, u.rough) : vec3(0.55, 0.62, 0.70)).mul(u.skyGain).toVar();
            const hit = Ru.dot(u.sun).clamp(0.0, 1.0), sparkle = smoothstep(0.99994, 0.999992, hit).mul(1400.0).add(hit.pow(9000.0).mul(12.0)).mul(u.glint);
            // the mirror image is looked up where the bent ray meets the animal: through the flat mirror picture's own camera
            const eyeRay = cameraProjectionMatrix.mul(cameraViewMatrix), Cm = vec3(E.x, E.y.negate(), E.z);
            const where = (h) => { const Q = P.add(Ru.mul(h.sub(P.y).div(Ru.y.max(0.12)))), p2 = Cm.add(Q.sub(Cm).mul(E.y.div(E.y.add(Q.y)))), cp = eyeRay.mul(vec4(p2.x.mul(u.mm), u.y, p2.z.mul(u.mm), 1.0)); return cp.xy.div(cp.w).mul(0.5).add(0.5).clamp(0.001, 0.999); };                 // (the mirror picture stands on its head: see draw())
            const m = vec4(0.0).toVar();
            // how far apart in the picture (texels) the lowest and the highest thing this ray could meet would be looked up: nothing on flat water, half the picture where it is seen low over a dent
            const low = where(P.y).toVar(), wide = where(float(5.2)).sub(low).mul(u.mirrorSize).length().toVar();
            If(wide.lessThan(1.0), () => { m.assign(mirTex.sample(where(u.tall)).level(0)); })                         // a flat skin: whatever its height, a thing stands in the same place of the picture
                .Else(() => {                                                       // a bent one: a leg close over the water hardly moves, a body high over it moves far. So the ray climbs from height to height, a few texels at a time,
                    const steps = wide.div(5.0).add(3.0).clamp(3.0, 60.0).floor().toVar(), at = (i) => i.div(steps.sub(1.0)).pow(1.15).mul(float(5.2).sub(P.y)).add(P.y);           // and only what truly has that height counts, or what it has just gone through
                    const was = float(-1.0).toVar();                                // how far under the thing's skin the step before was (mm; -1: nothing there)
                    Loop({ start: int(0), end: steps.toInt(), type: 'int', condition: '<' }, ({ i }) => {
                        const k = i.toFloat().toVar(), h = at(k).toVar(), e = where(h).toVar(), c = mirTex.sample(e).level(0).toVar(), y = mirHigh.sample(e).level(0).r.div(c.a.max(1e-3)).toVar();
                        const lo = select(k.lessThan(0.5), smoothstep(-0.12, 0.0, y.sub(h)), y.sub(at(k.sub(1.0).max(0.0))).div(h.sub(at(k.sub(1.0).max(0.0))).max(1e-3))), hi = select(k.greaterThan(steps.sub(1.5)), float(1.0), at(k.add(1.0)).sub(y).div(at(k.add(1.0)).sub(h).max(1e-3)));
                        const through = select(was.greaterThan(0.0).and(c.a.greaterThan(0.5)).and(h.greaterThan(y)), float(1.0), float(0.0));
                        m.addAssign(c.mul(lo.min(hi).mul(1.5).clamp(0.0, 1.0).max(through)));
                        was.assign(select(c.a.greaterThan(0.5), y.sub(h), float(-1.0)));
                    });
                    m.divAssign(m.a.max(1.0));
                });
            const on = m.a.mul(u.over).clamp(0.0, 1.0);
            const seen = above.add(u.sunCol.mul(sparkle)).mul(on.oneMinus()).add(m.rgb.mul(u.over));
            return vec4(deep.mul(F.oneMinus()).add(seen.mul(F)), 1.0);
        })();
    }
    const sheet = new THREE.Mesh(sg, sm);
    sheet.frustumCulled = false; sheet.castShadow = sheet.receiveShadow = false; sheet.name = 'water_skin';
    const group = new THREE.Group(); group.name = 'water'; group.add(sheet);

    // ------------------------------------------------------------------------------------------------ the frame's list
    let count = 0, feet = [], waves = [], whirls = [];
    const put = (x, z, c, s, hx, hz, kind, amp, a = 0, b = 0, d = 0, e = 0) => { if (count >= most) return; const k = 4 * count++; A[k] = x; A[k + 1] = z; A[k + 2] = c; A[k + 3] = s; B[k] = hx; B[k + 1] = hz; B[k + 2] = kind; B[k + 3] = amp; C[k] = a; C[k + 1] = b; C[k + 2] = d; C[k + 3] = e; };
    const unit = (x, z) => { const l = Math.hypot(x ?? 1, z ?? 0); return l > 1e-6 ? [x / l, z / l] : [1, 0]; };
    const api = {
        group, sheet, uniforms: u, field, light, lambda: LAMBDA,
        begin(t = 0) { count = 0; feet = []; waves = []; whirls = []; u.t.value = t; },
        foot(f) { const [c, s] = unit(f.dx, f.dz), a = Math.min(f.half ?? 0.3, HALVES.at(-1) * LAMBDA), R = NEAR * LAMBDA; feet.push([f.x, f.z, c, s, a, f.deep]); if (f.deep) put(f.x, f.z, c, s, a + R, R, 0, f.deep, Math.max(a, HALVES[0] * LAMBDA)); },
        ring(f) { if (f.age < 0 || f.age >= RT.tMax) return; const R = RT.r0 + RT.v * f.age, [c, s] = unit(f.dx, f.dz); waves.push(f); put(f.x, f.z, c, s, R, R, 1, f.lift ?? 0, f.age, f.kick ?? 0, f.lean ?? 0, R); },
        whirl(f) { whirls.push(f); put(f.x, f.z, 1, 0, 3 * f.r, 3 * f.r, 2, f.deep, f.r); },
        shade({ a, b, ra, rb = ra, soft = null, share = 1 }) {                       // laid down on the water along the sun
            const S = u.sun.value, k = 1 / Math.max(S.y, 0.08), ax = a[0] - S.x * k * a[1], az = a[2] - S.z * k * a[1], bx = b[0] - S.x * k * b[1], bz = b[2] - S.z * k * b[1];
            const l = Math.hypot(bx - ax, bz - az), [c, s] = unit(bx - ax, bz - az), r = Math.max(ra, rb), e = soft ?? 0.05 + 0.0047 * Math.max(a[1], b[1], 0) * k + 0.6 * u.px.value;
            put((ax + bx) / 2, (az + bz) / 2, c, s, l / 2 + r + e, r + e, 3, share, l / 2, ra, rb, e); },
        /** the skin's height at a place (mm), without rings unless asked for */
        height(x, z, withRings = false, but = -1) {
            let h = 0; feet.forEach(([fx, fz, c, s, a, d], i) => { if (i === but) return; const X = x - fx, Z = z - fz; h -= d * dentHeight(X * c + Z * s, -X * s + Z * c, a); });
            for (const w of whirls) { const e = ((x - w.x) ** 2 + (z - w.z) ** 2) / w.r ** 2; h -= w.deep * Math.exp(-e); }
            if (withRings) for (const f of waves) { const R = RT.r0 + RT.v * f.age, r = Math.hypot(x - f.x, z - f.z) / R; if (r < 1) { const T = ringTable(); h -= (f.lift ?? 0) * lerp2(T, r * (RT.w - 1), f.age / RT.tMax * (RT.h - 1), 0) + (f.kick ?? 0) * lerp2(T, r * (RT.w - 1), f.age / RT.tMax * (RT.h - 1), 2); } }
            return h;
        },
        /** how many millimetres the field covers: little for a close picture (finer dimples, sharper rims), much for a whole pond */
        reach(span) { if (span && span !== u.span.value) { u.span.value = span; u.px.value = span / o.size; } },
        centre(x, z) { const p = u.span.value / o.size * 8; u.c.value.set(Math.round(x / p) * p, Math.round(z / p) * p); },       // (in whole steps, or the field's texels would creep under the picture)
        /** field, light, mirror image. raw: (scene, camera) => draws without the caller's finishing passes; default: the renderer's own */
        draw(renderer, camera, { mirror: list = null, raw = null, scene = null } = {}) {
            const own = renderer.render, go = raw ?? ((a, b) => own.call(renderer, a, b)), keep = { t: renderer.getRenderTarget(), c: renderer.getClearColor(new THREE.Color()).clone(), a: renderer.getClearAlpha(), m: renderer.toneMapping, mrt: renderer.getMRT?.() ?? null };
            for (const q of inst) { q.clearUpdateRanges?.(); q.addUpdateRange?.(0, count * 4); q.needsUpdate = true; }
            quad.instanceCount = Math.max(count, 0); fieldMesh.visible = count > 0;
            if (raw) renderer.render = raw;
            if (keep.mrt) renderer.setMRT(null);
            renderer.toneMapping = THREE.NoToneMapping;
            renderer.setClearColor(0x000000, 0);
            renderer.setRenderTarget(field); go(fieldScene, eye);
            renderer.setRenderTarget(light); go(lightScene, eye);
            if (list?.length && scene) {
                const w = Math.max(16, Math.round((renderer.domElement?.width ?? 1280) * o.mirror)), h = Math.max(16, Math.round((renderer.domElement?.height ?? 720) * o.mirror));
                if (!mirror || mirror.width !== w || mirror.height !== h) {
                    mirror?.dispose(); mirror = new THREE.RenderTarget(w, h, { type: THREE.HalfFloatType, samples: 4, count: 2 });
                    mirror.textures[0].name = 'output'; mirror.textures[1].name = 'high'; mirror.textures[1].format = THREE.RedFormat; mirTex.value = mirror.textures[0]; mirHigh.value = mirror.textures[1]; u.mirrorSize.value.set(w, h);
                }
                const e = camera.matrixWorld.elements, Y = u.y.value, X = (i, k = 1) => new THREE.Vector3(e[i] * k, -e[i + 1] * k, e[i + 2] * k);
                MIR.matrix.makeBasis(X(0), X(4, -1), X(8)).setPosition(e[12], 2 * Y - e[13], e[14]);                     // (seen from under the water, its picture's up turned over: a proper camera, and the picture lies the right way round for the sheet)
                MIR.coordinateSystem = camera.coordinateSystem; MIR.near = camera.near; MIR.far = camera.far; MIR.fov = camera.fov; MIR.zoom = camera.zoom; MIR.aspect = camera.aspect;          // (fov: whoever chooses an animal's level by its size asks for it)
                MIR.projectionMatrix.copy(camera.projectionMatrix); MIR.projectionMatrix.elements[9] *= -1;
                MIR.projectionMatrixInverse.copy(MIR.projectionMatrix).invert();
                MIR.updateMatrixWorld(true);
                const hid = [], bg = scene.background, bn = scene.backgroundNode, want = new Set(list);
                scene.traverseVisible((x) => { if ((x.isMesh || x.isPoints || x.isLine) && ![...want].some((w2) => { for (let y = x; y; y = y.parent) if (y === w2) return true; return false; })) hid.push(x); });
                for (const x of hid) x.visible = false;
                scene.background = null; if (bn !== undefined) scene.backgroundNode = null;
                renderer.setMRT(both); renderer.setRenderTarget(mirror); go(scene, MIR); renderer.setMRT(null);
                scene.background = bg; if (bn !== undefined) scene.backgroundNode = bn;
                for (const x of hid) x.visible = true;
                u.over.value = 1;
            } else u.over.value = 0;
            renderer.setRenderTarget(keep.t); renderer.setClearColor(keep.c, keep.a); renderer.toneMapping = keep.m;
            if (keep.mrt) renderer.setMRT(keep.mrt);
            if (raw) renderer.render = own;
        },
        /** another bottom: its two pictures */
        bed(map, relief) { ground?.(map, relief); },
        count: () => count,
        dispose() { field.dispose(); light.dispose(); mirror?.dispose(); dent.dispose(); rings.dispose(); sg.dispose(); net.dispose(); quad.dispose(); },
    };
    return api;
}
