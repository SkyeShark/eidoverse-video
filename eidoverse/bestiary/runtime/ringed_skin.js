// ringed_skin.js: THE WET SKIN OF A SOFT RINGED BODY that stretches and shortens, from one page of three pictures. three r184 WebGPU / TSL. By a material's extras bestiary 'ringed_skin'.
//   map            his colour straight on (sRGB); a colour a point (COLOR_0) over it
//   normalMap      grooves and furrows at rest (x round the body, y towards the head)
//   roughnessMap   the PACK: R how open a place is, G the roughness of the wet film, B how far one sees into the body (0 thick pigment .. 1 clear skin)
//   _worm          a point's vec4: x its place along the body 0..1, y round it from the middle of the belly 0..1, z a bristle (0 skin, 1 its tip), w the inside of the mouth
//
// WHAT THE TERMS SAY
//   1. STRETCH. How far a place is stretched is read from the joints themselves (the length of the body's own axis after skinning). Long and thin: the grooves are flat, the skin shows its flesh and blood, the bristles are
//      drawn in, the light runs over it in one streak. Short and thick: the grooves close, hundreds of fine folds stand across him and break the light into a row of sparks, the pigment lies dense, the bristles stand out and grip
//   2. THE WET FILM is a clear smooth layer over it all: narrow highlights, wider along the body than round it where the folds are too fine to be seen one by one (what the small pictures average away comes back as width)
//   3. THE SHIMMER. The thin outer skin is woven of two sets of fine fibres that cross: two gratings. Near a light's reflection each throws the colours of the rainbow apart, blue next to the white, green and red farther out;
//      only where the fibres lie in order, in patches, stronger where the skin is pulled smooth between two folds
//   4. ONE SEES INTO HIM: under the skin of the back runs a dark red vessel that beats towards the head, deeper in the gut with earth in it. Both are drawn where the bent line of sight meets them, so they move against the skin
//   5. LIGHT GOES THROUGH: the shade's edge is soft and red, the outline glows against the light
//   6. SOIL sticks to a wet skin: crumbs with a height of their own (soil 0..1)
const THREE = globalThis.THREE;
const TAU = Math.PI * 2;

export function ringedUniforms(opts, host = null) {
    const u = THREE.uniform; opts = opts || {};
    return {
        look: JSON.stringify(opts), own: !!opts.own, t: host?.t || u(0),
        tint: u(new THREE.Color(opts.tint ?? 0xffffff)),
        wet: u(opts.wet ?? 0.8),                     // 0 dull and dry .. 1 running with water
        shimmer: u(opts.shimmer ?? 1.0),             // term 3
        through: u(opts.through ?? 1.0),             // term 5
        inside: u(opts.inside ?? 1.0),               // term 4
        folds: u(opts.folds ?? 1.0),                 // the fine folds of term 1
        soil: u(opts.soil ?? 0.0),                   // term 6
        gloss: u(opts.gloss ?? 1.0),
        lamp: u(opts.lamp ?? 0.022),                 // half the angle a lamp fills, seen from him (radians): the sun in a little haze 0.02, a ring flash close by 0.11: a wet skin shows the lamp's own shape
        veil: u(opts.veil ?? 1.0),                   // the soft violet sheen of the thin outer skin
        sky: u(opts.sky ?? 1.0),                     // how strongly it mirrors a bright sky (a dark wood 1, a white sky over dark earth 2 to 3)
        veilTone: u(new THREE.Color().setRGB(...(opts.veilTone ?? [0.42, 0.40, 0.95]))),
        soilTone: u(new THREE.Color(opts.soilTone ?? 0x5c4635)),
        round: u(opts.round ?? 18.0),                // millimetres round him, for depths under the skin
        long: u(opts.long ?? 175.0),                 // and from end to end
        vessel: u(new THREE.Vector4(...(opts.vessel ?? [0.45, 0.27, 2.6, 0.33]))),       // depth and half width (mm), beats seen along him at once, beats a second
        gut: u(new THREE.Vector4(...(opts.gut ?? [1.0, 0.17, 0.27, 0.93]))),            // depth (mm), half width (share of the round), where it begins and ends along him
    };
}

// ---------------------------------------------------------------- the small repeating pictures, worked out once when the first body is dressed
let _tiles = null;
function tiles() {
    if (_tiles) return _tiles;
    const n = 512, hash = (i, j, s) => { let x = (Math.imul(i, 374761393) + Math.imul(j, 668265263) + Math.imul(s, 1274126177)) | 0; x = Math.imul(x ^ (x >>> 13), 1274126177); return ((x ^ (x >>> 16)) >>> 0) / 4294967296; };
    // noise that repeats after nx by ny cells
    const noise = (u, v, nx, ny, s) => { const x = u * nx, y = v * ny, i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, a = f * f * (3 - 2 * f), b = g * g * (3 - 2 * g), h = (p, q) => hash(((p % nx) + nx) % nx, ((q % ny) + ny) % ny, s); return (h(i, j) * (1 - a) + h(i + 1, j) * a) * (1 - b) + (h(i, j + 1) * (1 - a) + h(i + 1, j + 1) * a) * b - 0.5; };
    // FOLDS: across the picture = round him (3 mm), up = along him (2 mm): thin creases, long round him, each wandering a little and ending somewhere
    const H = new Float32Array(n * n), Q = new Float32Array(n * n), P = new Float32Array(n * n);
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
        const u = i / n, v = j / n, w = 0.020 * noise(u, v, 5, 6, 1) * 2 + 0.008 * noise(u, v, 13, 14, 2) * 2;
        const a = noise(u, v + w, 3, 34, 3), b = noise(u, v + w * 0.8, 5, 61, 4), c = noise(u, v, 9, 110, 5);
        H[j * n + i] = -(Math.max(0, 0.30 - Math.abs(a) * 1.9) * 2.0 + Math.max(0, 0.24 - Math.abs(b) * 1.7) * 1.2 + 0.30 * c) * (0.75 + 0.9 * noise(u, v, 4, 5, 6));
        // FIBRES AND PORES: a skin's own grain, much finer: cells a little longer round him, pin pricks of glands
        const e = noise(u, v, 44, 60, 7), f = noise(u, v, 90, 120, 8), g = noise(u, v, 26, 30, 9);
        Q[j * n + i] = 0.55 * e + 0.35 * f - 1.1 * Math.max(0, g - 0.33) * 4;
        P[j * n + i] = noise(u, v, 4, 5, 11) + 0.6 * noise(u, v, 9, 12, 12) + 0.35 * noise(u, v, 21, 30, 13);
    }
    const D = new Uint8Array(n * n * 4), put = (x) => Math.max(0, Math.min(255, Math.round(127.5 + 127.5 * x)));
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
        const k = j * n + i, l = j * n + (i + n - 1) % n, r = j * n + (i + 1) % n, d = ((j + n - 1) % n) * n + i, t = ((j + 1) % n) * n + i;
        D[4 * k] = put((H[t] - H[d]) * 1.1); D[4 * k + 1] = put((Q[r] - Q[l]) * 1.2); D[4 * k + 2] = put((Q[t] - Q[d]) * 1.2); D[4 * k + 3] = put(P[k] * 1.15);
    }
    const mk = (data, m) => { const t = new THREE.DataTexture(data, m, m, THREE.RGBAFormat, THREE.UnsignedByteType); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.colorSpace = THREE.NoColorSpace; t.needsUpdate = true; return t; };
    const skin = mk(D, n); skin.name = 'ringed_skin_folds';
    // CRUMBS of earth, 9 mm by 9 mm: broken grains of many sizes that hang together in clusters: slopes, height, and how much soil it takes until this one sticks (in the middle of a cluster the least)
    const m = 256, h = new Float32Array(m * m), need = new Float32Array(m * m).fill(2);
    for (let k = 0; k < 640; k++) {
        const g = Math.floor(hash(k, 7, 21) * 11), far = Math.sqrt(-2 * Math.log(1e-4 + (1 - 1e-4) * hash(k, 8, 21))), way = TAU * hash(k, 9, 21), lone = hash(k, 10, 21) < 0.22, wide = 9 + 17 * hash(g, 13, 21);
        const x = lone ? hash(k, 1, 21) * m : hash(g, 11, 21) * m + far * wide * Math.cos(way), y = lone ? hash(k, 2, 21) * m : hash(g, 12, 21) * m + far * wide * 0.7 * Math.sin(way);
        const R = (0.8 + (lone ? 5 : 12) * hash(k, 3, 21) ** 3.6), a = hash(k, 4, 21) * TAU, e = 0.7 + 0.5 * hash(k, 5, 21), c = Math.cos(a), s = Math.sin(a), nd = Math.min(1, lone ? 0.30 + 0.70 * hash(k, 6, 21) : 0.05 + 0.30 * far * (0.5 + hash(g, 14, 21)) + 0.20 * hash(k, 6, 21));
        for (let j = Math.floor(y - R * 1.5); j <= y + R * 1.5; j++) for (let i = Math.floor(x - R * 1.5); i <= x + R * 1.5; i++) {
            const dx = i - x, dy = j - y, p = (dx * c + dy * s) / e, q = (-dx * s + dy * c) * e, an = Math.atan2(q, p), d = Math.hypot(p, q) / (R * (1 + 0.16 * Math.cos(3 * an + k) + 0.10 * Math.cos(5 * an + 2 * k)));
            if (d >= 1) continue; const K = ((j + 2 * m) % m) * m + (i + 2 * m) % m, z = R * Math.min(0.62 + 0.26 * (p * Math.cos(k) + q * Math.sin(k)) / R, Math.sqrt(1 - d * d)); if (z > h[K]) { h[K] = z; need[K] = nd; }
        }
    }
    const C = new Uint8Array(m * m * 4);
    for (let j = 0; j < m; j++) for (let i = 0; i < m; i++) { const k = j * m + i, l = j * m + (i + m - 1) % m, r = j * m + (i + 1) % m, d = ((j + m - 1) % m) * m + i, t = ((j + 1) % m) * m + i; C[4 * k] = put((h[r] - h[l]) * 0.22); C[4 * k + 1] = put((h[t] - h[d]) * 0.22); C[4 * k + 2] = Math.min(255, h[k] * 40); C[4 * k + 3] = Math.max(0, Math.min(255, 255 * (1 - need[k]))); }
    const crumbs = mk(C, m); crumbs.name = 'ringed_skin_crumbs';
    return (_tiles = { skin, crumbs });
}

let _classes = null;
function classes() {
    if (_classes) return _classes;
    // GGX with two widths: X round him (ax), Y along him (ay)
    const lobe = (N, V, L, X, Y, ax, ay, f0) => {
        const { vec3, float } = THREE, H = V.add(L).normalize(), nl = N.dot(L).clamp(0.0, 1.0), nv = N.dot(V).abs().clamp(1e-3, 1.0), nh = N.dot(H).clamp(0.0, 1.0);
        const a2 = ax.mul(ay), q = vec3(ay.mul(X.dot(H)), ax.mul(Y.dot(H)), a2.mul(nh)), w = a2.div(q.dot(q).max(1e-9)), D = a2.mul(w).mul(w).mul(1 / Math.PI);
        const gv = nl.mul(vec3(ax.mul(X.dot(V)), ay.mul(Y.dot(V)), nv).length()), gl = nv.mul(vec3(ax.mul(X.dot(L)), ay.mul(Y.dot(L)), nl).length());
        const F = V.dot(H).oneMinus().clamp(0.0, 1.0).pow(5.0).mul(float(1.0).sub(f0)).add(f0);
        return D.mul(F).mul(nl).mul(float(0.5).div(gv.add(gl).max(1e-5)));
    };
    // the colours a grating of `d` thousandths of a millimetre throws at the sine u: orders one and two
    const rainbow = (u) => {
        const { vec3 } = THREE, one = (x) => { const c = vec3(x).sub(vec3(0.625, 0.535, 0.455)).div(vec3(0.068, 0.060, 0.052)); return c.mul(c).negate().exp().add(vec3(x).sub(vec3(0.43, 0.0, 0.0)).div(0.026).pow(2.0).negate().exp().mul(vec3(0.35, 0.0, 0.0))); };
        return one(u).add(one(u.mul(0.5)).mul(0.45));
    };
    class SkinLight extends THREE.PhysicalLightingModel {
        constructor(m) { super(false, false, false, false, false, false); this.k = m.ringed; }
        direct({ lightDirection: L, lightColor, lightNode, reflectedLight }) {
            const { vec3, float } = THREE, { N, flesh, X, Y, col, see, open, ax, ay, order, thick, core, soil, mouth, pearl, U } = this.k, V = THREE.positionViewDirection, free = lightNode?.baseColorNode ?? lightColor;
            // the flesh: light goes a little round the edge of the shade, red farthest; there it comes from the light itself, for his own shadow would cut it off
            const nl = flesh.dot(L), nl0 = THREE.normalView.dot(L), w = vec3(0.42, 0.20, 0.13).mul(see.mul(0.55).add(0.45)), seen = vec3(nl).add(w).div(w.add(1.0)).clamp(0.0, 1.0).div(w.add(1.0)), edge = nl.smoothstep(-0.02, 0.25).oneMinus();
            const dry = soil.oneMinus();
            reflectedLight.directDiffuse.addAssign(THREE.mix(lightColor.mul(nl.max(0.0)), seen.mul(THREE.mix(lightColor, lightColor.max(free.mul(0.30)), edge)), dry).mul(THREE.diffuseColor.rgb).mul(1 / Math.PI));
            // the wet film: it mirrors the lamp as large as it is (the nearest point of its disc to the mirrored line of sight)
            const R = V.negate().reflect(N), c2r = R.mul(L.dot(R)).sub(L), Lp = L.add(c2r.mul(U.lamp.div(c2r.length().max(1e-4)).clamp(0.0, 1.0))).normalize(), am = ax.mul(ay).sqrt(), dim = am.div(am.add(U.lamp.mul(0.5)).min(1.0)).pow(2.0);
            const front = nl0.smoothstep(-0.03, 0.10);
            reflectedLight.directSpecular.addAssign(lightColor.mul(lobe(N, V, Lp, X, Y, ax, ay, float(0.028))).mul(pearl).mul(dim).mul(front).mul(U.gloss).mul(mouth.mul(0.5).oneMinus()));
            // under it the thin outer skin scatters blue and violet: a soft wide sheen
            reflectedLight.directSpecular.addAssign(lightColor.mul(lobe(flesh, V, L, X, Y, float(0.20), float(0.26), float(0.05))).mul(U.veilTone).mul(U.veil).mul(dry).mul(mouth.oneMinus()).mul(0.55));
            // the shimmer: two sets of fibres that cross, 41 degrees off his length
            const S = L.add(V), c = Math.cos(0.72), s = Math.sin(0.72); let shine = vec3(0.0);
            for (const k of [1, -1]) {
                const along = Y.mul(c).add(X.mul(s * k)), across = Y.mul(s).sub(X.mul(c * k));
                const u = S.dot(across).abs().mul(1.55), off = S.dot(along).div(0.30);
                shine = shine.add(rainbow(u).mul(off.mul(off).negate().exp()));
            }
            const near = N.dot(S.normalize()).clamp(0.0, 1.0).pow(6.0), lit = N.dot(L).clamp(0.0, 1.0).sqrt();
            reflectedLight.directSpecular.addAssign(lightColor.mul(shine).mul(near).mul(lit).mul(order).mul(dry).mul(U.shimmer).mul(0.13));
            // light through him: the less flesh lies on its way the more, and only red gets far
            const way = L.dot(V).negate().mul(0.5).add(0.5).clamp(0.0, 1.0).pow(2.2), back = nl.negate().mul(0.6).add(0.4).clamp(0.0, 1.0);
            reflectedLight.directDiffuse.addAssign(free.mul(vec3(0.80, 0.40, 0.30)).mul(vec3(0.42, 1.00, 1.25).mul(thick).negate().exp()).mul(way).mul(back).mul(open).mul(see.mul(0.7).add(0.3)).mul(core.mul(0.80).oneMinus()).mul(dry).mul(U.through).mul(0.30));
        }
    }
    class SkinMaterial extends THREE.MeshPhysicalNodeMaterial { setupLightingModel() { return new SkinLight(this); } }
    return (_classes = { SkinMaterial });
}

/** how far the body is stretched at a point: the length of its own axis after skinning. (a SkinningNode that is never put on a stack: only its accessors are read, the same uniforms three's own reads) */
function stretchOf(mesh) {
    const { Fn, vec4 } = THREE;
    return Fn(() => {
        const sk = THREE.skinning(mesh), a = sk.bindMatrixNode.mul(vec4(0.0, 0.0, 1.0, 0.0)).toVar();
        let v = null; for (const c of ['x', 'y', 'z', 'w']) { const q = sk.boneMatricesNode.element(sk.skinIndexNode[c]).mul(a).mul(sk.skinWeightNode[c]); v = v ? v.add(q) : q; }
        return sk.bindMatrixInverseNode.mul(vec4(v.xyz, 0.0)).xyz.length();
    })();
}

/** the joints of his middle line at rest: which bones they are and how far one stands from the next, in the mesh's own measure (his front ones stand closer): { first, last, split, near, far }. runtime/crumbs.js asks for it too */
export function middleLine(mesh) {
    const S = mesh?.skeleton; if (!S) return null; if (mesh.userData.middleLine !== undefined) return mesh.userData.middleLine;
    const M = new THREE.Matrix4(), P = [], id = []; S.bones.forEach((b, i) => { if (/^body_\d+$/.test(b.name)) { id.push(i); P.push(new THREE.Vector3().setFromMatrixPosition(M.copy(S.boneInverses[i]).invert())); } });
    if (P.length < 4 || id.some((v, i) => i && v !== id[i - 1] + 1)) return (mesh.userData.middleLine = null);
    const gap = P.slice(1).map((v, i) => v.distanceTo(P[i])), near = gap[1], far = gap.at(-2), k = gap.findIndex((g) => Math.abs(g - far) < Math.abs(g - near)); return (mesh.userData.middleLine = { first: id[0], last: id.at(-1), split: id[0] + (k < 0 ? gap.length : k), near, far });
}
/** A POINT BETWEEN TWO JOINTS LIES ON THE CUBIC THAT LEAVES EACH OF THEM ALONG ITS OWN AXIS. Two rigid frames blended by a soft step swing out between the joints by distance x bend / 8: a stretched worm in a tight coil had corners. What is missing is exactly 2 u^2 (1 - u)^2 L (a1 - a0), a the joints' axes with their
 *  stretch, u the place between them (the weight is u's own soft step, so u comes back from it) */
function rounded(mesh) {
    const Q = middleLine(mesh); if (!Q) return null; const { Fn, vec3, vec4, float } = THREE;
    return Fn(() => {
        const sk = THREE.skinning(mesh), i0 = float(sk.skinIndexNode.x).toVar(), i1 = float(sk.skinIndexNode.y).toVar(), w0 = sk.skinWeightNode.x, w1 = sk.skinWeightNode.y, both = w0.add(w1).toVar(), one = (n, v) => sk.boneMatricesNode.element(n).mul(v).xyz, dir = (x, y, z) => sk.bindMatrixNode.mul(vec4(x, y, z, 0.0));
        const axis = dir(0.0, 0.0, -1.0).toVar(), a = one(sk.skinIndexNode.y, axis).sub(one(sk.skinIndexNode.x, axis)), u = float(0.5).sub(float(1.0).sub(w1.div(both.max(1e-5)).mul(2.0)).clamp(-1.0, 1.0).asin().div(3.0).sin()).toVar(), h = u.mul(u.oneMinus()).toVar();
        const on = i1.sub(i0).sub(1.0).abs().lessThan(0.25).and(i0.greaterThan(Q.first - 0.5)).and(i1.lessThan(Q.last + 0.5)).select(float(1.0), float(0.0)), L = i0.lessThan(Q.split - 0.5).select(float(Q.near), float(Q.far)), d = a.mul(h.mul(h).mul(2.0).mul(L).mul(both).mul(on)).toVar();
        // three bends a point AFTER the material has moved it (r184: read in the program it makes): so what is missing in the bent worm is carried back through the joints' blend first
        const col = (v) => one(sk.skinIndexNode.x, v).mul(w0).add(one(sk.skinIndexNode.y, v).mul(w1)).toVar(), X = col(dir(1.0, 0.0, 0.0)), Y = col(dir(0.0, 1.0, 0.0)), Z = col(dir(0.0, 0.0, 1.0)), yz = Y.cross(Z).toVar(), det = X.dot(yz).toVar();
        return det.abs().greaterThan(1e-9).select(vec3(yz.dot(d), Z.cross(X).dot(d), X.cross(Y).dot(d)).div(det), vec3(0.0));
    })();
}

export function ringedMaterial(src, U, mesh) {
    const { texture, uv, vec2, vec3, vec4, float, attribute, varying, positionLocal, normalLocal, positionViewDirection, mix, normalize } = THREE, opts_ = JSON.parse(U.look);
    if (src.map) src.map.colorSpace = THREE.SRGBColorSpace;
    for (const t of [src.normalMap, src.roughnessMap]) if (t) t.colorSpace = THREE.NoColorSpace;
    for (const t of [src.map, src.normalMap, src.roughnessMap]) if (t && t.anisotropy !== 8) { t.anisotropy = 8; t.needsUpdate = true; }
    const T = tiles(), m = new (classes().SkinMaterial)(), st = uv(), a = attribute('_worm', 'vec4');
    const k_ = mesh?.isSkinnedMesh ? stretchOf(mesh) : float(1.0), k = varying(k_).clamp(0.35, 3.0).toVar(), at = varying(a).toVar();
    // term 1: how short he is here, 0 (stretched) .. 1
    const tight = (x) => float(1.30).sub(x).div(0.62).clamp(0.0, 1.0), tv = tight(k_), tf = tight(k).toVar();
    // the bristles stand out where he grips and are drawn in where he glides (0.24 mm of life, 0.0024 of the file)
    // and his outline swells from ring to ring: a groove's points go in as he shortens (0.09 mm at most)
    const groove = attribute('color', 'vec4').a.oneMinus().mul(tv.mul(0.80).add(0.20)).mul(0.0009 * (opts_.swell ?? 1));
    const round_ = mesh?.isSkinnedMesh && opts_.rounded !== false ? rounded(mesh) : null, lies = positionLocal.sub(normalLocal.mul(tv.mul(0.95).add(0.05).oneMinus().mul(a.z.greaterThan(0.7).select(0.0024, 0.0)).add(groove)));
    m.positionNode = round_ ? lies.add(round_) : lies;
    const inner = at.w.greaterThan(0.5).select(1.0, 0.0).toVar(), hair = at.z.smoothstep(0.02, 0.2).toVar();
    // ---------------------------------------------------------------- the relief: the page's grooves pulled flat or pressed together, the fine folds over them
    const nt = texture(src.normalMap, st).rgb.mul(2.0).sub(1.0).toVar(), g0 = nt.xy.div(nt.z.max(0.2));
    const short = k.pow(-1.5), flat = k.pow(-0.7), deep = tf.mul(0.42).add(0.95);
    const mmR = at.y.mul(U.round), mmL = at.x.mul(U.long), skin = texture(T.skin, vec2(at.y.mul(6.0), mmL.div(2.0))).toVar(), wide = texture(T.skin, vec2(at.y.mul(4.0).add(0.13), mmL.div(4.3).add(0.37))).toVar(), zone = texture(T.skin, vec2(at.y.mul(1.0).add(0.4), mmL.div(17.0))).w.toVar();
    const fold = tf.mul(tf).mul(1.15).add(0.07).mul(U.folds).mul(hair.oneMinus()).mul(inner.mul(0.5).oneMinus()).toVar();
    const f1 = skin.x.mul(2.0).sub(1.0), f2 = wide.x.mul(2.0).sub(1.0), fine = skin.yz.mul(2.0).sub(1.0);
    let gx = g0.x.mul(0.85).add(fine.x.mul(0.10)), gy = g0.y.mul(flat).mul(deep).add(f1.mul(0.014).add(f2.mul(0.050)).mul(fold).mul(zone.mul(1.6).sub(0.1).clamp(0.15, 1.0)).mul(short)).add(fine.y.mul(0.10));
    // term 6: crumbs that stick to him, in some places many, in others none (soil 0.2: he has just come over wet earth; 0.6: he comes out of it); under each it is dark, round a cluster lies a film of mud
    const stc = vec2(at.y.mul(2.0), mmL.div(9.0)), patch = zone.mul(2.1).sub(0.62).clamp(0.0, 1.0), take = U.soil.mul(patch.mul(1.25).add(0.12)).toVar(), sticks = hair.oneMinus().mul(inner.oneMinus());
    const cr = texture(T.crumbs, stc).toVar(), soil = cr.w.sub(take.oneMinus()).mul(9.0).clamp(0.0, 1.0).mul(cr.z.mul(8.0).clamp(0.0, 1.0)).mul(sticks).toVar();
    const cb = texture(T.crumbs, stc.add(vec2(0.006, 0.010))).bias(float(2.4)), under = cb.w.sub(take.oneMinus()).mul(2.6).clamp(0.0, 1.0).mul(cb.z.mul(5.0).clamp(0.0, 1.0)).mul(sticks).mul(soil.oneMinus()).toVar(), which = cr.w.mul(7.0).fract().mul(2.0).sub(1.0).abs();
    const Gc = vec2(gx.mul(0.55), g0.y.mul(flat).mul(deep).mul(0.42).add(f2.mul(0.006).mul(fold)));           // (what stands round him is mirrored in the smooth film that lies over the finest lines)
    gx = mix(gx, cr.x.mul(2.0).sub(1.0).mul(1.6), soil); gy = mix(gy, cr.y.mul(2.0).sub(1.0).mul(1.6), soil);
    const G = vec2(gx, gy).toVar();
    const N0 = THREE.normalViewGeometry ?? THREE.normalView, X0 = THREE.tangentView, Y0 = THREE.bitangentView;
    const toEye = (n) => n.add(positionViewDirection.mul(float(1e-3).sub(n.dot(positionViewDirection)).max(0.0))).normalize();
    const N = toEye(normalize(N0.sub(X0.mul(0.0)).add(X0.mul(G.x)).add(Y0.mul(G.y)))).toVar();
    const Gf = mix(vec2(g0.x.mul(0.30), g0.y.mul(flat).mul(deep).mul(0.22)), G.mul(0.8), soil), flesh = toEye(normalize(N0.add(X0.mul(Gf.x)).add(Y0.mul(Gf.y)))).toVar();                 // (light that has been inside him forgets the fine lines)
    const Ge = mix(Gc, G, soil); m.normalNode = toEye(normalize(N0.add(X0.mul(Ge.x)).add(Y0.mul(Ge.y))));
    // ---------------------------------------------------------------- the width of the highlight: the film's own, and what lies too fine for a pixel, along him more than round him
    const pack = texture(src.roughnessMap, st).toVar(), wet = U.wet.mul(soil.mul(0.75).oneMinus()).toVar();
    const rl = nt.length().min(1.0), lost = rl.oneMinus().mul(2.0).clamp(0.0, 0.5);
    const lod = THREE.fwidth(mmL).mul(256.0).max(1.0).log2().clamp(0.0, 6.0).div(6.0);             // (how many of the fine folds one pixel holds)
    const own = mix(float(0.42), pack.g.mul(0.43), wet).add(soil.mul(0.45)).clamp(0.09, 1.0), o2 = own.pow(4.0);
    const dx = THREE.dFdx(N), dy = THREE.dFdy(N), vx = dx.dot(X0).pow(2.0).add(dy.dot(X0).pow(2.0)), vy = dx.dot(Y0).pow(2.0).add(dy.dot(Y0).pow(2.0));
    const ax = o2.add(vx.mul(0.13).min(0.05)).add(lost.mul(0.15)).min(1.0).sqrt().toVar(), ay = o2.add(vy.mul(0.13).min(0.05)).add(lost.mul(short.min(1.4))).add(fold.mul(lod).mul(0.012)).min(1.0).sqrt().toVar();
    m.roughnessNode = ax.mul(ay).pow(0.25).clamp(0.05, 1.0);
    m.metalnessNode = float(0.0);
    m.ior = 1.37;
{ const v = U.veil.value * 0.9, sk = U.sky.value; m.specularColor.setRGB(1 + (1.85 * sk - 1) * v, 1 + (1.95 * sk - 1) * v, 1 + (3.1 * sk - 1) * v); }          // (what stands round him is mirrored with the same violet; three reads this for the surroundings only, the lamp has its own terms)
    // ---------------------------------------------------------------- the colour: pigment dense where he is short; under it what one sees inside him
    const V = positionViewDirection, vz = V.dot(N0).clamp(0.22, 1.0), vx_ = V.dot(X0).div(vz).div(1.35).clamp(-1.6, 1.6), vy_ = V.dot(Y0).div(vz).div(1.35).clamp(-1.6, 1.6);
    const see = pack.b.mul(hair.oneMinus()).mul(inner.oneMinus()).toVar(), kr = k.sqrt();
    const back = (d) => at.y.sub(0.5).sub(vx_.mul(d).div(U.round));                         // where the line of sight is at depth d: turns from the middle of the back
    const place = (d) => at.x.add(vy_.mul(d).div(U.long));
    const pale = vec3(0.74, 0.50, 0.38), page = texture(src.map, st).rgb.mul(attribute('color', 'vec4').rgb).mul(U.tint).max(1e-4);
    const col0 = pale.mul(page.div(pale).pow(vec3(kr.reciprocal().clamp(0.75, 1.14)))).toVar();
    const beat = place(U.vessel.x).mul(U.vessel.z).add(U.t.mul(U.vessel.w)).mul(TAU).sin().mul(0.5).add(0.5);
    const vw = U.vessel.y.mul(beat.mul(0.7).add(0.65)).div(U.round), vessel = back(U.vessel.x).add(texture(T.skin, vec2(place(U.vessel.x).mul(7.0), 0.61)).w.sub(0.5).mul(0.030)).div(vw).pow(2.0).negate().exp().mul(at.x.smoothstep(0.05, 0.12)).mul(at.x.smoothstep(0.70, 0.95).mul(0.6).oneMinus()).mul(see.mul(1.15).add(0.12)).mul(beat.mul(0.3).add(0.7));
    const gl = place(U.gut.x), mud = texture(T.skin, vec2(gl.mul(5.0).add(U.t.mul(0.002)), back(U.gut.x).mul(1.3).add(0.21))).w, body_ = back(U.gut.x).abs().div(U.gut.y).pow(2.0).negate().exp().mul(gl.smoothstep(U.gut.z, U.gut.z.add(0.05))).mul(gl.smoothstep(U.gut.w.sub(0.05), U.gut.w).oneMinus());
    const gut = body_.mul(mud.mul(2.4).sub(0.55).clamp(0.0, 1.0)).mul(see);
    const knot = mud.mul(2.2).sub(0.35).clamp(0.05, 1.0);                                      // (it swells and thins from ring to ring)
    let col = col0.mul(vec3(0.40, 0.66, 0.46).mul(vessel).mul(knot).mul(U.inside).oneMinus().max(0.05));
    col = col.mul(vec3(0.44, 0.52, 0.56).mul(gut).mul(U.inside).oneMinus().max(0.05));
    // stretched thin he turns clear: one sees through to what is dark in him
    col = col.mul(mix(vec3(1.0), vec3(0.70, 0.74, 0.80), k.sub(1.05).div(0.75).clamp(0.0, 1.0).mul(see).mul(U.inside)));
    // stretched he shows more blood; at his outline one looks through clear skin only: paler, a little violet
    col = col.mul(mix(vec3(1.0), vec3(1.04, 0.93, 0.93), see.mul(tf.oneMinus())));
    const rim = V.dot(N0).clamp(0.0, 1.0).oneMinus().pow(2.4).mul(0.46).mul(inner.oneMinus());
    col = mix(col, col.mul(0.55).add(vec3(0.27, 0.205, 0.20).mul(col0.dot(vec3(0.33)).mul(1.4).add(0.35).min(1.0))), rim);
    // a wet skin is darker and deeper than a dry one
    col = mix(col, col.pow(vec3(0.88)).mul(1.10), U.wet.oneMinus());
    const crumb = U.soilTone.mul(cr.z.mul(0.7).add(0.55)).mul(which.mul(which).mul(1.7).add(0.45)).mul(mix(float(1.25), float(0.85), U.wet));
    col = mix(col, col.mul(vec3(0.50, 0.42, 0.36)).add(U.soilTone.mul(0.12)), under.mul(0.62).add(take.mul(patch).mul(0.35)).min(0.75));
    m.colorNode = vec4(mix(col, crumb, soil).max(0.0), 1.0);
    const open = pack.r.mul(mix(1.0, 0.85, soil)).toVar();
    m.aoNode = open.mul(soil.mul(cr.z.oneMinus()).mul(0.45).oneMinus());
    // the film's own colours: thin layers one over another tint what the lamp leaves on them, a little blue here, green or rose there
    const film = zone.mul(1.5).add(skin.w.mul(0.9)).add(V.dot(N).mul(0.9)), pearl = mix(vec3(1.0), vec3(film).mul(vec3(1.0, 1.17, 1.38)).mul(TAU).cos().mul(0.34).add(0.98), U.shimmer.mul(0.26).min(0.6).mul(soil.oneMinus()).mul(pack.b.smoothstep(0.03, 0.16).mul(0.6).add(0.4))).toVar();
    // his own shadow is looked up a little above his skin, or the few flat faces of the low shade themselves in stripes
    m.receivedShadowPositionNode = THREE.positionWorld.add(THREE.normalWorldGeometry.mul(THREE.modelWorldMatrix.mul(vec4(1.0, 0.0, 0.0, 0.0)).xyz.length().mul(0.0016)));
    // how much flesh lies behind a point: twice his half width where one looks straight on, nothing at the outline (millimetres)
    const thick = V.dot(N0).clamp(0.0, 1.0).mul(U.round.div(Math.PI)).div(kr.max(0.7));
    const core = V.dot(N0).clamp(0.0, 1.0).smoothstep(0.42, 0.88).mul(at.x.smoothstep(0.02, 0.09));          // (through his middle no light comes: there lie the gut and the muscles)
    const order = zone.mul(1.9).sub(0.30).clamp(0.0, 1.0).mul(skin.w.mul(0.8).add(0.35)).mul(mix(1.0, 0.55, tf)).mul(hair.oneMinus()).mul(inner.oneMinus()).mul(page.g.oneMinus().mul(0.8).add(0.3)).mul(pack.b.smoothstep(0.03, 0.16));
    m.ringed = { N, flesh, X: X0, Y: Y0, col, see, open, ax, ay, order, thick, core, soil, mouth: inner, pearl, U };
    m.side = THREE.DoubleSide;
    m.vertexColors = false;
    m.name = (src.name || 'ringed') + '_skin';
    return m;
}

// MANY OF THEM SHARE ONE MATERIAL: the same file with the same look is dressed once (its joints are read by the mesh that is drawn, not by the one it was made for)
const _dressed = new WeakMap();
export function dressRinged(o, U) {
    const src = o.material; if (src?.userData?.bestiary !== 'ringed_skin') return false;
    middleLine(o);                                                               // (known to every one of them, for what rides on him)
    const at = src.map || src, key = `${U.look}|${o.skeleton?.bones.length ?? 0}`;
    let row = U.own ? null : _dressed.get(at); if (!row) { row = new Map(); if (!U.own) _dressed.set(at, row); }
    let q = row.get(key); if (!q) row.set(key, (q = { m: ringedMaterial(src, U, o), U }));
    o.material = q.m; o.castShadow = o.receiveShadow = true; o.frustumCulled = false;
    return q.U;
}
