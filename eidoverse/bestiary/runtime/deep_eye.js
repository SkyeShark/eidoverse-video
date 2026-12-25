// deep_eye.js: AN EYE FOR THE DEEP, made for the Greenland shark whose own two have gone blind: a thick dome of glass in a ring of titanium, seated in black rubber under his own healed lids.
//
//     const shark = await create({ species: 'greenland_shark', cyborg: { eye: 'both' } });                                  'L' | 'R' | 'both' (his own left and right). On a side that wears one the parasite is gone and the clouding with it
//     const e = shark.cyborgParts[0].eye;
//     e.wear('none')                    his own two eyes again, at once, as they were (and e.wear('both') puts these back); a side alone: 'L', 'R'
//     e.set({ light: 0 .. 1 })          how bright it is at the eye: the blades close; null: it looks for itself (the lamps of the scene).   interest: 0 .. 1 they open a little;   glow: how strongly the last lens shines, 1 as it was meant
//     e.look([x, y, z]) / e.look(null)  both eyes turn to a place in the world as far as they can (14 degrees), slowly; else they follow his own eyes' joints and wander a little by themselves
//
// HOW IT SITS. Nothing of his is cut: his ball and the crustacean on it hang on his eye's joint, whose size goes to nothing; his lids are drawn together to half their old slit and swell a millimetre and a half over the rubber (heal: the points of his own skin, kept to be put back),
// and round them HIS OWN MATERIAL paints the healed skin (healOver: his own soft tone at each place, paler, with folds, a scar's line, the marks of five stitches at the corner that was closed), so there is no edge anywhere between him and it.
// THE GLASS (glassMaterial) is one small dome; everything behind it is reckoned for each point of the picture: the ray bends into the glass (water 1.34, glass 1.52), out of it into the air behind, meets blades, well, last lens; what the inner face throws back goes out again. Beyond 41 degrees it throws
// back everything: that ring is the thickness of the glass, broad under water, gone in air. The camera behind turns about the dome's own middle, so nothing ever touches.
// COST: both eyes 3,200 triangles near by, 900, 190, 110 farther off; one draw for metal, rubber and barnacle, one for the glass; one page of 1024.
const THREE = globalThis.THREE;
const DEG = Math.PI / 180, clamp = (x, a, b) => (x < a ? a : x > b ? b : x), soft = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const V3 = (a) => new THREE.Vector3(a[0], a[1], a[2]), SIDES = { L: ['L'], R: ['R'], both: ['L', 'R'], none: [] };
const hash = (x) => { const v = Math.sin(x * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
const SEEN = [0.62, 0.26, 0.11];                           // where the lighter lists take over (the head's breadth over half the picture's height): the eye is then about 50, 21, 9 points broad at 1080

// ================================================================================================ the glass
export function glassNodes({ P, V, toView, K, water, open, glow, m1, m2, m3, blue = [0.0136, 0.0258, 0.0700], light = [0.10, 0.62, 0.40], metal = [0.40, 0.385, 0.36] }) {
    // THE OPTICS, for any eye of the family. P: the place on the dome's outer face, V: the way to the eye, both in the lens' own axes (its units, origin the dome's middle, z out); toView: a direction of those axes -> the picture's; K: the lens' numbers (rec.lens);
    // water, open, glow: nodes; m1, m2, m3: the axes of the camera behind the glass, in the lens' axes; blue: the blades, light: the last lens (three numbers or a node). -> { color, normal, metalness, roughness, emissive, coat, coatRoughness, coatNormal }
    const { vec2, vec3, float, mix, dot, normalize, sqrt, step, smoothstep, exp, cos, sin, atan, max, min, fract } = THREE;
    const F = (x) => float(x), { Ro, Ri, glass: ng, see } = K, sq = (x) => x.mul(x);
    const bend = (I, N, eta) => { const c = dot(I, N).negate().toVar(), k = F(1).sub(F(eta).mul(eta).mul(F(1).sub(c.mul(c)))).toVar(); return { k, d: normalize(I.mul(eta).add(N.mul(F(eta).mul(c).sub(sqrt(max(k, 0.0)))))).toVar() }; };
    // ---- in through the outer face, on to the inner one
    const n1 = mix(F(1.0), F(K.water), water), N1 = P.div(Ro), T1 = bend(V.negate(), N1, n1.div(ng)).d, b1 = dot(P, T1), q1 = b1.mul(b1).sub(Ro * Ro - Ri * Ri).toVar(), hit = step(0.0, q1);
    const P2 = P.add(T1.mul(b1.negate().sub(sqrt(max(q1, 0.0))))).toVar(), N2 = P2.div(Ri), c3 = dot(T1, N2).negate().clamp(0.0, 1.0).toVar(), k4 = F(1).sub(F(ng * ng).mul(F(1).sub(c3.mul(c3)))).toVar(), goes = step(0.0, k4).mul(hit).toVar(), c4 = sqrt(max(k4, 0.0));
    const T2 = normalize(T1.mul(ng).add(N2.mul(c3.mul(ng).sub(c4)))).toVar();
    const a1 = c3.mul(ng).sub(c4).div(c3.mul(ng).add(c4).add(1e-5)), a2 = c3.sub(c4.mul(ng)).div(c3.add(c4.mul(ng)).add(1e-5)), F2 = mix(F(1.0), sq(a1).add(sq(a2)).mul(0.5), goes).toVar();      // (the share the inner face throws back)
    // ---- the way out of what is thrown back
    const S = mix(P, P2, hit), R = mix(T1, T1.add(N2.mul(c3.mul(2.0))), hit).toVar(), b3 = dot(S, R), P3 = S.add(R.mul(b3.negate().add(sqrt(max(b3.mul(b3).add(Ro * Ro).sub(dot(S, S)), 0.0))))).toVar(), D = bend(R, P3.div(-Ro), F(ng).div(n1)).d;
    const edge = Math.sqrt(Ro * Ro - (see + 0.02) ** 2), seat = step(P3.z, edge), H = normalize(V.add(D)).toVar();      // (as if a mirror stood here with this slope)
    // ---- in the air behind: the camera's own axes
    const own = (d) => vec3(dot(d, m1), dot(d, m2), dot(d, m3)), p = own(P2).toVar(), d = own(T2).toVar(), dz = min(d.z, -0.04).toVar();
    const X = p.xy.add(d.xy.mul(F(K.plane).sub(p.z).div(dz))).toVar(), rho = max(X.length(), 1e-4).toVar(), o = open.toVar(), [r0, r1] = K.ring, n = K.blades, psi = o.mul(0.9).add(0.30), bow = F(0.12).div(max(o, 0.30));
    const C = [], Z = [], s = [], e = [];
    for (let i = 0; i < n; i++) { const a = psi.add(2 * Math.PI * i / n); C[i] = cos(a).toVar(); Z[i] = sin(a).toVar(); s[i] = X.y.mul(C[i]).sub(X.x.mul(Z[i])).toVar(); e[i] = X.x.mul(C[i]).add(X.y.mul(Z[i])).add(bow.mul(sq(s[i]))).sub(o).toVar(); }
    // the blade one sees at this place: the one whose edge lies behind it while its neighbour's does not
    let di = F(0), dn = F(0), ca = F(0), sa = F(0), si = F(0), tone = F(0), inn = e[0];
    for (let i = 0; i < n; i++) { const j = (i + 1) % n, w = step(1e-6, e[i]).mul(step(e[j], 0.0)).toVar(); di = di.add(e[i].mul(w)); dn = dn.sub(e[j].mul(w)); ca = ca.add(C[i].mul(w)); sa = sa.add(Z[i].mul(w)); si = si.add(s[i].mul(w)); tone = tone.add(w.mul(0.90 + 0.20 * hash(i + 4))); if (i) inn = max(inn, e[i]); }
    di = max(di, 0.0).toVar(); dn = max(dn, 0.0).toVar(); ca = ca.toVar(); sa = sa.toVar(); si = si.toVar(); inn = inn.toVar();
    const px = max(X.length().fwidth(), 0.004).toVar(), lip = exp(di.div(-0.022)).toVar(), out = rho.sub(o).div(max(F(r0).sub(o), 0.1)).clamp(0, 1), BLUE = Array.isArray(blue) ? vec3(...blue) : blue, TI = vec3(...metal);
    let slope = vec3(ca.mul(0.8525).sub(sa.mul(0.5227)).mul(0.16).sub(ca.mul(lip).mul(0.9)), sa.mul(0.8525).add(ca.mul(0.5227)).mul(0.16).sub(sa.mul(lip).mul(0.9)), 1.0);
    let ao = exp(dn.div(-0.060)).mul(-0.68).add(1.0).mul(smoothstep(0.0, 0.85, out).mul(0.70).add(0.30)).mul(smoothstep(r0 - 0.17, r0, rho).mul(-0.35).add(1.0));
    let col = BLUE.mul(tone.mul(sin(si.mul(95).add(sin(di.mul(9)).mul(3))).mul(0.045).mul(smoothstep(0.010, 0.030, px).oneMinus()).add(1.0))).mul(lip.mul(1.6).add(1.0)).add(lip.mul(0.055)), met = F(1), rgh = F(0.36);
    // the pins the blades turn on; the camera's black front ring, its scale cut through to bare metal; its shoulder falling away into the dark
    const a = atan(X.y, X.x).toVar(), turn = (k, a0 = 0) => fract(a.sub(a0).div(2 * Math.PI).mul(k).add(0.5)).sub(0.5).abs().mul(2 * Math.PI / k).mul(rho), pd = vec2(turn(n, 0.2), rho.sub(r0 - 0.068)).length().toVar(), pin = smoothstep(0.024, 0.034, pd).oneMinus();
    col = mix(col, TI.mul(0.9), pin); ao = ao.mul(smoothstep(0.034, 0.055, pd).oneMinus().mul(pin.oneMinus()).mul(-0.6).add(1.0));
    const rg = smoothstep(F(r0).sub(px), F(r0).add(px), rho), u = rho.sub(r0).div(r1 - r0).toVar(), long = step(fract(a.div(2 * Math.PI).mul(12).add(0.5)).sub(0.5).abs(), 0.085), tk = smoothstep(F(0.005), F(0.011).add(px), turn(72)).oneMinus().mul(smoothstep(0.10, 0.16, u)).mul(smoothstep(mix(F(0.38), F(0.62), long), mix(F(0.46), F(0.70), long), u).oneMinus());
    const ur = X.div(rho), ei = exp(max(u, 0.0).div(-0.09)), eo = exp(max(u.oneMinus(), 0.0).div(-0.12));
    col = mix(col, mix(vec3(0.050, 0.050, 0.054), TI.mul(0.40), tk), rg); slope = mix(slope, vec3(ur.mul(eo.sub(ei).mul(0.9)), 1.0), rg); ao = mix(ao, smoothstep(0.0, 0.10, max(u, 0.0)).mul(0.5).add(0.45), rg); rgh = mix(rgh, F(0.40), rg);
    const sh = smoothstep(F(r1).sub(px), F(r1).add(px), rho);
    col = mix(col, vec3(0.012, 0.013, 0.015), sh); met = sh.oneMinus(); ao = mix(ao, exp(max(rho.sub(r1), 0.0).div(-0.25)).mul(0.35), sh); slope = mix(slope, vec3(ur.mul(0.9), 1.0), sh);
    // the well: through the pupil down six black steps to the last lens, which is the only thing that shines
    const hole = smoothstep(px.negate(), px, inn).oneMinus().toVar(), [w0, w1, zb] = K.well, zf = K.plane - 0.06, down = (z) => p.xy.add(d.xy.mul(F(z).sub(p.z).div(dz)));
    let wc = vec3(0), wa = F(0), wn = vec3(0), got = F(0);
    for (let j = 1; j < 7; j++) {
        const rj = w0 + (w1 - w0) * (j - 0.5) / 6, rn = w0 + (w1 - w0) * (j + 0.5) / 6, y = down(zf + (zb - zf) * j / 6).toVar(), l = max(y.length(), 1e-4).toVar(), now = step(rn, l).mul(got.oneMinus()).toVar(), x = l.sub(rn).div(Math.max(rj - rn, 1e-3)).clamp(0.0, 2.0), wall = step(1.0, x);
        wc = wc.add(vec3(0.020, 0.021, 0.024).mul(exp(x.div(-0.25)).mul(2.2).add(0.55)).mul(now)); wa = wa.add(now.mul(0.75 ** j).mul(mix(F(1.0), F(0.45), wall))); wn = wn.add(vec3(y.div(l).mul(wall.negate()), mix(F(1.0), F(0.25), wall)).mul(now)); got = got.add(now).toVar();
    }
    const yb = down(zb).toVar(), lb = max(yb.length(), 1e-4).toVar(), last = got.oneMinus();
    wc = wc.add(vec3(0.004, 0.010, 0.009).mul(last)); wa = wa.add(last.mul(0.30)); wn = wn.add(vec3(yb.div(lb).mul(lb.div(K.lens).clamp(0, 1).mul(0.7)), 1.0).mul(last));
    const spark = exp(sq(lb.div(0.62 * K.lens)).negate()).mul(last).add(exp(sq(lb.div(0.42)).negate()).mul(0.10)).mul(hole);
    col = mix(col, wc, hole); slope = mix(slope, wn, hole); ao = mix(ao, wa, hole); met = met.mul(hole.oneMinus()); rgh = mix(rgh, mix(F(0.5), F(0.12), last), hole);
    const back = (v) => m1.mul(v.x).add(m2.mul(v.y)).add(m3.mul(v.z));
    // ---- the glass' own cone where it leans in its bed: the black gasket, a bright line of bare metal over it, a thin one deeper; and the ground bevel at the ring, frosted, it catches the light that runs in the glass
    const vs = F(edge).sub(P3.z).div(0.30), cs = vec3(0.020, 0.022, 0.024).add(vec3(0.30, 0.34, 0.34).mul(exp(sq(vs.sub(0.10).div(0.055)).negate()).add(exp(sq(vs.sub(0.62).div(0.05)).negate()).mul(0.30)))), ns = vec3(P3.xy.div(max(P3.xy.length(), 1e-4)).mul(-0.8), 1.0);
    const thrown = smoothstep(0.22, 0.62, F2).toVar(), bev = smoothstep(see - 0.055, see - 0.030, P.xy.length()).mul(0.75).toVar();
    return {
        color: mix(mix(col.mul(ao), mix(vec3(0.50, 0.595, 0.575), cs, seat), thrown), vec3(0.42, 0.47, 0.46), bev),
        normal: toView(mix(mix(normalize(back(normalize(slope))), mix(H, normalize(ns), seat), thrown), N1, bev)),
        metalness: mix(mix(met, seat.oneMinus(), thrown), F(0.0), bev),
        roughness: mix(mix(rgh, mix(F(0.13), F(0.60), seat), thrown), F(0.55), bev),
        emissive: (Array.isArray(light) ? vec3(...light) : light).mul(spark).mul(glow).mul(F2.oneMinus()).mul(goes).mul(bev.oneMinus()),
        // what the glass itself mirrors before all this: under water the inner face alone (4 per cent), in air the outer one too
        coat: thrown.oneMinus().mul(bev.oneMinus()).mul(goes), coatRoughness: F(0.13), coatNormal: toView(normalize(mix(N1, H, water))),
    };
}

export function glassMaterial(src, rec, U) {
    const { uv, vec3, vec4, mix, dot, normalize, step, positionGeometry, cameraPosition, cameraViewMatrix, modelWorldMatrix, modelWorldMatrixInverse } = THREE, st = uv(), side = step((rec.page.glass_R[1] - 4) / rec.page.size, st.y);
    const pick = (k) => mix(U.L[k], U.R[k], side), e1 = pick('e1').toVar(), e2 = pick('e2').toVar(), e3 = pick('e3').toVar(), into = (d) => vec3(dot(d, e1), dot(d, e2), dot(d, e3));
    const eye = modelWorldMatrixInverse.mul(vec4(cameraPosition, 1.0)).xyz, P = normalize(into(positionGeometry.sub(pick('C')))).mul(rec.lens.Ro).toVar(), V = normalize(into(eye.sub(positionGeometry))).toVar();
    const toView = (v) => normalize(cameraViewMatrix.mul(modelWorldMatrix.mul(vec4(e1.mul(v.x).add(e2.mul(v.y)).add(e3.mul(v.z)), 0.0))).xyz);
    const n = glassNodes({ P, V, toView, K: rec.lens, water: U.water, open: pick('open'), glow: pick('glow'), m1: pick('m1').toVar(), m2: pick('m2').toVar(), m3: pick('m3').toVar() });
    const m = new THREE.MeshPhysicalNodeMaterial();
    Object.assign(m, { colorNode: n.color, normalNode: n.normal, metalnessNode: n.metalness, roughnessNode: n.roughness, emissiveNode: n.emissive, clearcoatNode: n.coat, clearcoatRoughnessNode: n.coatRoughness, clearcoatNormalNode: n.coatNormal });
    m.name = 'deep_eye_glass_bestiary';
    m.userData.page_name = src?.name;
    return m;
}

// ================================================================================================ his healed skin, in his own material
export function healOver(m, page, rec, U) {
    // m: the material his body wears (any whose base colour is a map); page: the eyes' own. Wherever U.<side>.on is 0 it is what it was
    if (m.userData.deepEye) return m;
    const { uv, vec2, vec3, float, int, mix, dot, cross, normalize, texture, normalMap, uniformArray, step, max, abs, atan, floor, fract, positionGeometry, positionView, normalViewGeometry, dFdx, dFdy } = THREE, G = rec.page, size = G.size, own = m.userData.deepEyeOwn ?? {};
    const right = step(positionGeometry.x, 0.0), pick = (k) => mix(U.L[k], U.R[k], right), q = positionGeometry.sub(pick('at')).div(rec.unit), ab = vec2(dot(q, pick('b1')), dot(q, pick('b2'))), h = dot(q, pick('b3'));
    const xy = vec2(ab.x.add(G.mid[0]).mul(G.px), float(G.mid[1]).sub(ab.y).mul(G.px)), [x0, y0, w, h0] = G.round, st = xy.add(vec2(x0, y0)).div(size), here = step(4.0, xy.x).mul(step(xy.x, w - 4.0)).mul(step(4.0, xy.y)).mul(step(xy.y, h0 - 4.0)).mul(step(abs(h), 2.4)).mul(pick('on'));
    const at = st.clamp(vec2((x0 + 2) / size, (y0 + 2) / size), vec2((x0 + w - 2) / size, (y0 + h0 - 2) / size)), orm = texture(page.roughnessMap, at), cover = orm.b.mul(here).toVar(), map = m.userData.deepEyeMap;
    const tone = texture(map, uv()).level(4.2).rgb, healed = tone.mul(texture(page.map, at).rgb.mul(2.0));
    // the folds' slopes: they lie along his eye's own axes, found again on the skin as it stands
    const t = texture(page.normalMap, at).xyz.mul(2.0).sub(1.0), N = normalViewGeometry, p1 = dFdx(positionView), p2 = dFdy(positionView), g1 = dFdx(ab), g2 = dFdy(ab), c1 = cross(p2, N), c2 = cross(N, p1), sg = dot(p1, c1).sign();
    const T = c1.mul(g1.x).add(c2.mul(g2.x)).mul(sg), B = c1.mul(g1.y).add(c2.mul(g2.y)).mul(sg), k = max(dot(T, T), dot(B, B)).max(1e-20).inverseSqrt(), n = normalize(T.mul(k.mul(t.x)).add(B.mul(k.mul(t.y))).add(N.mul(t.z)));
    // what stands on his skin (thorns, pepper) comes back only slowly round a healed place: from the lids' line outward over a centimetre and a half his bare page shows, then his whole skin again
    const rows = uniformArray([...rec.sides.L.own, ...rec.sides.R.own].map((r) => r / rec.unit), 'float'), nr = rec.sides.L.own.length, turn = fract(atan(ab.y, ab.x).div(2 * Math.PI).add(1.0)).mul(nr), r0 = floor(turn), side_ = right.mul(nr), away = ab.length().sub(mix(rows.element(int(r0.add(side_))), rows.element(int(r0.add(1.0).mod(nr).add(side_))), fract(turn)));
    const calm = away.smoothstep(0.15, 1.55).oneMinus().mul(step(abs(h), 2.4)).mul(pick('on')).toVar();
    if (own.relief) m.normalNode = normalize(mix(m.normalNode, normalMap(texture(own.relief, uv())), calm.mul(0.94)));
    let plain = texture(map, uv()).rgb; if (own.tint) plain = plain.mul(own.tint);
    m.colorNode = mix(m.colorNode, plain, calm.mul(0.88));
    m.colorNode = mix(m.colorNode, healed, cover);
    m.normalNode = normalize(mix(m.normalNode, n, cover));
    m.roughnessNode = mix(m.roughnessNode, orm.g, cover);
    m.aoNode = mix(m.aoNode ?? float(1), orm.r, cover);
    m.userData.deepEye = true;
    m.needsUpdate = true;
    return m;
}

// where his lids' line lies round the axis (centimetres), as he was born
function lineOf(S, k = 'own') {
    const R = S[k], n = R.length;
    return (a) => { const x = ((a / (2 * Math.PI)) % 1 + 1) % 1 * n, i = Math.floor(x) % n, f = x - Math.floor(x); return 100 * (R[i] * (1 - f) + R[(i + 1) % n] * f); };
}

// his skin round one eye: which points move, where they were, where they are when it has healed round the seal
function healing(mesh, rec, side) {
    const g = mesh.geometry, P = g.attributes.position, N = g.attributes.normal, I = g.index?.array, S = rec.sides[side], O = rec.heal, n = P.count, line = lineOf(S), high = lineOf(S, 'height'), fit = 100 * S.fit, at = V3(S.at), ax = S.axes.map(V3), sx = Math.sign(S.at[0]) || 1, bm = mesh.bindMatrix, bi = mesh.bindMatrixInverse;
    const si = g.attributes.skinIndex, sw = g.attributes.skinWeight, off = mesh.skeleton.bones.map((b) => /^(eye|guest)_/.test(b.name)), p = new THREE.Vector3(), q = new THREE.Vector3(), A = new Float32Array(3 * n), Z = new Float32Array(3 * n), moved = new Uint8Array(n);
    const closed = (r) => (r > fit ? fit + (r - fit) * O.closed : r), u = 1 / rec.unit;
    for (let i = 0; i < n; i++) {
        p.fromBufferAttribute(P, i).applyMatrix4(bm); p.toArray(A, 3 * i); p.toArray(Z, 3 * i);
        if (p.x * sx <= 0) continue;
        q.copy(p).sub(at).multiplyScalar(u);
        const a = q.dot(ax[0]), b = q.dot(ax[1]), h = q.dot(ax[2]);
        if (Math.abs(h) > 2.2 || h < -0.70) continue;
        const th = Math.atan2(b, a), r = Math.hypot(a, b), R = line(th), f = r - R;
        if (f > 2.2) continue;
        let w0 = 0, k0 = 0; for (let k = 0; k < 4; k++) if (sw.getComponent(i, k) > w0) { w0 = sw.getComponent(i, k); k0 = si.getComponent(i, k); }
        if (off[k0]) continue;
        const w = (f > 0 ? 1 - soft(0.12, O.wide, f) : 1) * (h < -0.25 ? 0.4 : 1), up = w * (O.high * (1 - 0.35 * Math.cos(th - 1.2) * w) + O.lift[2] * clamp(O.lift[0] - high(th), 0, O.lift[1])), pull = R - closed(R), go = (pull + O.tight) * (f > 0 ? 1 - soft(0, 1, f / (0.5 + 1.5 * pull)) : 1);
        if (Math.abs(up) < 1e-6 && go < 1e-6) continue;
        p.addScaledVector(ax[2], up * rec.unit).addScaledVector(ax[0], -a / Math.max(r, 1e-6) * go * rec.unit).addScaledVector(ax[1], -b / Math.max(r, 1e-6) * go * rec.unit);
        p.toArray(Z, 3 * i); moved[i] = 1;
    }
    // slopes: the welded surface's own before and after; each point's normal turns as that does
    const key = new Map(), id = new Int32Array(n), touch = [];
    for (let i = 0; i < n; i++) { const k = `${Math.round(A[3 * i] * 1e6)},${Math.round(A[3 * i + 1] * 1e6)},${Math.round(A[3 * i + 2] * 1e6)}`; if (!key.has(k)) key.set(k, key.size); id[i] = key.get(k); }
    for (let t = 0; t < I.length; t += 3) if (moved[I[t]] || moved[I[t + 1]] || moved[I[t + 2]]) touch.push(t);
    const slopes = (X) => { const m = new Map(), v = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()]; for (const t of touch) { for (let k = 0; k < 3; k++) v[k].fromArray(X, 3 * I[t + k]); v[1].sub(v[0]); v[2].sub(v[0]); v[1].cross(v[2]); for (let k = 0; k < 3; k++) { const j = id[I[t + k]]; if (!m.has(j)) m.set(j, new THREE.Vector3()); m.get(j).add(v[1]); } } for (const x of m.values()) x.normalize(); return m; };
    const before = slopes(A), after = slopes(Z), turn = new THREE.Quaternion(), idx = [], P0 = [], P1 = [], N0 = [], N1 = [], seen = new Uint8Array(n);
    for (const t of touch) for (let k = 0; k < 3; k++) seen[I[t + k]] = 1;
    for (let i = 0; i < n; i++) {
        if (!moved[i] && !seen[i]) continue;
        idx.push(i); P0.push(P.getX(i), P.getY(i), P.getZ(i)); N0.push(N.getX(i), N.getY(i), N.getZ(i));
        p.fromArray(Z, 3 * i).applyMatrix4(bi); P1.push(p.x, p.y, p.z);
        p.fromBufferAttribute(N, i);
        if (seen[i] && before.get(id[i])?.lengthSq() > 0.5 && after.get(id[i])?.lengthSq() > 0.5) p.applyQuaternion(turn.setFromUnitVectors(before.get(id[i]), after.get(id[i])));
        N1.push(p.x, p.y, p.z);
    }
    return { points: idx.length, set(on) { const a = on ? P1 : P0, b = on ? N1 : N0; idx.forEach((i, k) => { P.setXYZ(i, a[3 * k], a[3 * k + 1], a[3 * k + 2]); N.setXYZ(i, b[3 * k], b[3 * k + 1], b[3 * k + 2]); }); (P.data ?? P).needsUpdate = true; (N.data ?? N).needsUpdate = true; } };
}

// ================================================================================================ putting them on
const WORN = new WeakMap();
export async function mount({ group, bones, hostPrims, gltf }, part, pg, dress, U_) {
    // dress(mesh) -> the family's material for this page; U_: the creature's own numbers (U_.shark: the Greenland shark's skin). -> { row, follow }
    const which = SIDES[part.side ?? 'both'] ? part.side ?? 'both' : 'both', had = WORN.get(group);
    if (had) { had.wear([...new Set([...SIDES[had.worn], ...SIDES[which]])].sort().join('') === 'LR' ? 'both' : which); return { row: { kind: 'deep_eye', socket: part.socket, side: which, meshes: had.meshes, eye: had } }; }
    const rec = pg.userData?.bestiary?.eye ?? pg.scene?.userData?.bestiary?.eye, found = {};
    pg.scene.traverse((o) => { if (o.isMesh) found[/glass/.test(o.material.name) ? 'glass' : 'body'] = o; });
    if (!rec || !found.body || !found.glass) throw new Error(`[deep_eye] ${part.path ?? 'this file'} is no such eye`);
    const name = (k, s) => (rec.host[k] || '').replace('%', s), head = bones.get(rec.host.head), eyes = { L: bones.get(name('eye', 'L')), R: bones.get(name('eye', 'R')) }, guests = { L: bones.get(name('guest', 'L')), R: bones.get(name('guest', 'R')) };
    if (!head) throw new Error(`[deep_eye] no joint ${rec.host.head} on this creature`);
    const skin = hostPrims.find((o) => o.skeleton.bones.includes(head)), hi = skin.skeleton.bones.indexOf(head), M = skin.skeleton.boneInverses[hi].clone().multiply(skin.bindMatrix), rot = new THREE.Matrix3().setFromMatrix4(M), unit = rec.unit;
    // ---- his joints' places in the head's own axes
    const uni = (v) => THREE.uniform(v), U = { water: uni(1.0) }, ax = {}, mid = {};
    for (const s of ['L', 'R']) {
        const S = rec.sides[s], e = S.axes.map((v) => V3(v).applyMatrix3(rot).normalize()), c = V3(S.at).addScaledVector(V3(S.axes[2]), rec.lens.mid * unit).applyMatrix4(M);
        ax[s] = e; mid[s] = c;
        U[s] = { C: uni(c), e1: uni(e[0]), e2: uni(e[1]), e3: uni(e[2]), m1: uni(new THREE.Vector3(1, 0, 0)), m2: uni(new THREE.Vector3(0, 1, 0)), m3: uni(new THREE.Vector3(0, 0, 1)), open: uni(0.8), glow: uni(0.05), on: uni(0.0), at: uni(V3(S.at)), b1: uni(V3(S.axes[0])), b2: uni(V3(S.axes[1])), b3: uni(V3(S.axes[2])) };
    }
    // ---- the two meshes, rigid on his skull
    const { body, glass } = found, page = body.material, lists = {};
    for (const [k, m] of Object.entries(found)) { const q = m.geometry.userData.eye_sides; lists[k] = { L: await Promise.all(q.L.map((i) => pg.parser.getDependency('accessor', i))), R: await Promise.all(q.R.map((i) => pg.parser.getDependency('accessor', i))) }; }
    body.material = await dress(body); glass.material = glassMaterial(glass.material, rec, U);
    for (const m of [body, glass]) { m.removeFromParent(); m.position.set(0, 0, 0); m.quaternion.identity(); m.scale.set(1, 1, 1); m.geometry.applyMatrix4(M); m.castShadow = m === body; m.receiveShadow = true; m.userData.cyborgPart = 'deep_eye'; head.add(m); }
    // ---- his own skin: which of his meshes reach the eyes, how they heal
    const heal = { L: [], R: [] };
    for (const o of hostPrims) {
        for (const s of ['L', 'R']) { const h = healing(o, rec, s); if (h.points) heal[s].push(h); }
        if (!heal.L.length && !heal.R.length) continue;
        const as = gltf.parser?.associations?.get(o), mi = as?.meshes !== undefined ? gltf.parser.json.meshes[as.meshes]?.primitives?.[as.primitives ?? 0]?.material : undefined, src = mi !== undefined ? await gltf.parser.getDependency('material', mi) : null, map = src?.map ?? null;
        if (map && o.material?.colorNode && page.map) { for (const t of [page.normalMap, page.roughnessMap]) if (t) t.colorSpace = THREE.NoColorSpace; page.map.colorSpace = THREE.SRGBColorSpace; o.material.userData.deepEyeMap = map; o.material.userData.deepEyeOwn = { relief: src.normalMap ?? null, tint: U_?.shark?.tint ?? null }; healOver(o.material, page, rec, U); }
    }
    const skinWord = U_?.shark?.parasite ? await import('./greenland_skin.js').catch(() => null) : null, wasGuest = skinWord ? [...U_.shark.parasite] : null;

    // ---- which side wears one, and how many triangles at this distance
    const draws = { body: [], glass: [] };
    let level = 0;
    const put = (worn) => {
        for (const [k, m] of Object.entries(found)) {
            const at = [], all = [];
            for (let lv = 0; lv < 4; lv++) { const a = all.length; for (const s of worn) for (const i of lists[k][s][lv].array) all.push(i); at.push([a, all.length - a]); }
            m.geometry.setIndex(new THREE.BufferAttribute(new Uint16Array(all.length ? all : [0, 0, 0]), 1)); draws[k] = at; m.visible = all.length > 0;
            m.geometry.setDrawRange(...at[Math.min(level, 3)]);
        }
    };
    for (const m of [body, glass]) { m.geometry.computeBoundingSphere(); m.geometry.boundingSphere.radius += 0.004; }
    const c_ = new THREE.Vector3(), p_ = new THREE.Vector3();
    let forced = null;
    const size = (camera) => { p_.copy(mid.L).add(mid.R).multiplyScalar(0.5); const r = mid.L.distanceTo(mid.R) / 2 * head.matrixWorld.getMaxScaleOnAxis(); p_.applyMatrix4(head.matrixWorld); return r / (Math.max(1e-4, p_.distanceTo(c_.setFromMatrixPosition(camera.matrixWorld))) * Math.tan(camera.fov * DEG * 0.5) / (camera.zoom || 1)); };
    for (const [k, m] of Object.entries(found)) m.onBeforeRender = (r, s, camera) => {
        if (camera.isPerspectiveCamera) { const x = size(camera); let lv = 0; SEEN.forEach((v, i) => { if (x < v * (level > i ? 1.12 : 1)) lv = i + 1; }); level = forced ?? lv; }
        const a = draws[k][Math.min(level, 3)]; if (a && (m.geometry.drawRange.start !== a[0] || m.geometry.drawRange.count !== a[1])) m.geometry.setDrawRange(...a);
    };

    // ================================================================ every frame
    const rest = { L: eyes.L?.quaternion.clone().invert(), R: eyes.R?.quaternion.clone().invert() }, size0 = { L: eyes.L?.scale.clone(), R: eyes.R?.scale.clone() }, q = new THREE.Quaternion(), v = new THREE.Vector3(), z = new THREE.Vector3(), x = new THREE.Vector3(), y = new THREE.Vector3(), inv = new THREE.Matrix4(), most = (rec.turn ?? 14) * DEG;
    const st = { L: { a: 0, b: 0, va: 0, vb: 0 }, R: { a: 0, b: 0, va: 0, vb: 0 }, t: null, light: null, seen: 0, interest: 0, glow: 1, open: 0.8, target: null, lamps: [], asked: -9 };
    const lampsAt = (s) => {       // how much light falls on that glass: the lamps of the scene it hangs in
        let E = 0;
        head.updateWorldMatrix(true, false); p_.copy(mid[s]).applyMatrix4(head.matrixWorld); z.copy(ax[s][2]).transformDirection(head.matrixWorld);
        for (const l of st.lamps) {
            if (!l.visible) continue;
            const c = l.color ? 0.2126 * l.color.r + 0.7152 * l.color.g + 0.0722 * l.color.b : 1, k = l.intensity * c;
            if (l.isAmbientLight || l.isHemisphereLight) { E += 0.4 * k; continue; }
            l.getWorldPosition(v);
            if (l.isDirectionalLight) { l.target?.getWorldPosition(c_); v.sub(c_); E += k * Math.max(0, v.normalize().dot(z)); continue; }
            v.sub(p_); const d2 = Math.max(1e-3, v.lengthSq()); v.normalize();
            let cone = 1; if (l.isSpotLight) { l.target?.getWorldPosition(c_); l.getWorldPosition(y).sub(c_).normalize(); cone = soft(Math.cos(l.angle), Math.cos(l.angle * (1 - (l.penumbra || 0))) + 1e-4, y.dot(v)); }
            E += k * cone * Math.max(0, v.dot(z)) / d2;
        }
        return clamp((Math.log10(Math.max(E, 1e-4)) + 2.2) / 2.6, 0, 1);
    };
    const state = {
        worn: 'none', meshes: [body], glass, uniforms: U, record: rec, state: st, skin: U_?.shark ?? null,
        get level() { return level; }, force(l) { forced = l ?? null; return state; },
        wear(side) {
            const list = SIDES[side]; if (!list) throw new Error(`[deep_eye] side '${side}' (L, R, both, none)`);
            for (const s of ['L', 'R']) { const on = list.includes(s), was = U[s].on.value > 0; U[s].on.value = on ? 1 : 0; if (on !== was) for (const h of heal[s]) h.set(on); if (eyes[s]) eyes[s].scale.copy(size0[s]).multiplyScalar(on ? 1e-4 : 1); }
            if (skinWord) skinWord.setGuests(U_.shark, Object.fromEntries([...bones]), wasGuest.map((g, i) => (list.includes('LR'[i]) ? 0 : g)));
            state.worn = side; put(list); return state;
        },
        set(o = {}) { if ('light' in o) st.light = o.light == null ? null : clamp(+o.light, 0, 1); for (const k of ['interest', 'glow']) if (typeof o[k] === 'number') st[k] = Math.max(0, o[k]); if (typeof o.water === 'number') U.water.value = clamp(o.water, 0, 1); return state; },
        look(p) { st.target = p ? (p.isVector3 ? p.clone() : V3(p)) : null; return state; },
    };
    const aim = (s, d) => [Math.atan2(d.dot(ax[s][0]), Math.max(d.dot(ax[s][2]), 1e-3)), Math.asin(clamp(d.dot(ax[s][1]) / Math.max(d.length(), 1e-9), -1, 1))];
    const follow = { state: st, update(_, t) {
        const T = t ?? 0, dt = st.t === null || t == null || t < st.t || t - st.t > 0.25 ? null : t - st.t;
        if (state.worn === 'none') { st.t = t ?? null; return false; }
        if (st.light == null && (T - st.asked > 1 || T < st.asked)) { st.asked = T; let r = group; while (r.parent) r = r.parent; st.lamps = []; if (r !== group) r.traverse((o) => { if (o.isLight) st.lamps.push(o); }); }
        let bright = 0;
        for (const s of SIDES[state.worn]) {
            const E = st[s], n = s === 'L' ? 0 : 1;
            // where he looks: his own eye's turn since the bind; now and then a small slow glance of its own (a living one hardly moves its eye); or at what he was told to look at
            v.copy(ax[s][2]); if (eyes[s]) v.applyQuaternion(q.copy(eyes[s].quaternion).multiply(rest[s]));
            let [a, b] = aim(s, v);
            const k = Math.floor(T / 6.5), f = soft(0, 1.5, T - 6.5 * k - 1.2), g = (i, j) => (hash(i * 3.7 + j) - 0.5) * 2;
            a += (g(k, 1) * (1 - f) + g(k + 1, 1) * f) * 3.2 * DEG; b += (g(k, 2) * (1 - f) + g(k + 1, 2) * f) * 2.0 * DEG;
            if (st.target) { head.updateWorldMatrix(true, false); v.copy(st.target).applyMatrix4(inv.copy(head.matrixWorld).invert()).sub(mid[s]); const facing = v.clone().normalize().dot(ax[s][2]); if (facing > 0.25) [a, b] = aim(s, v); }
            const r = Math.hypot(a, b); if (r > most) { a *= most / r; b *= most / r; }
            if (dt === null) { E.a = a; E.b = b; E.va = E.vb = 0; } else { const w = 3.4, m = Math.max(1, Math.ceil(dt / 0.02)), h = dt / m, top = 11 * DEG; for (let i = 0; i < m; i++) { E.va = clamp(E.va + h * (w * w * (a - E.a) - 2 * w * E.va), -top, top); E.a += h * E.va; E.vb = clamp(E.vb + h * (w * w * (b - E.b) - 2 * w * E.vb), -top, top); E.b += h * E.vb; } }      // (an old animal's glance: eleven degrees a second at most)
            z.set(Math.sin(E.a) * Math.cos(E.b), Math.sin(E.b), Math.cos(E.a) * Math.cos(E.b)); x.set(0, 1, 0).cross(z).normalize(); y.crossVectors(z, x);
            U[s].m1.value.copy(x); U[s].m2.value.copy(y); U[s].m3.value.copy(z);
            // the blades: wide in the dark, small when a lamp comes near; never quite still
            const l = st.light ?? lampsAt(s), [lo, hi] = rec.lens.open, want = clamp(hi - (hi - lo) * Math.pow(l, 0.8) + 0.06 * st.interest + 0.006 * Math.sin(T * 0.9 + 2 * n) + 0.004 * Math.sin(T * 2.3 + n), lo, hi);
            E.open = dt === null || E.open == null ? want : E.open + (want - E.open) * (1 - Math.exp(-dt * (want < E.open ? 3.2 : 0.9)));      // (it closes in a third of a second and opens in one or two)
            U[s].open.value = E.open; U[s].glow.value = 0.055 * st.glow * (0.55 + 0.45 * (1 - l)); bright = Math.max(bright, l);
        }
        st.seen = bright; st.t = t ?? null;
        if (U_?.shark?.wet) U.water.value = 1 - clamp(U_.shark.wet.value, 0, 1);         // (lifted out of the sea the glass looks as glass does in air)
        return true;
    } };
    state.wear(which); follow.update(false, null);
    WORN.set(group, state);
    return { row: { kind: 'deep_eye', socket: part.socket, side: which, meshes: [body], eye: state }, follow };
}
