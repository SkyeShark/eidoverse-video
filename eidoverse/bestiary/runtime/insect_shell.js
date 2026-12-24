// insect_shell.js: THE SHELL AND THE BRISTLES OF A SMALL INSECT FROM ONE PAGE OF THREE PICTURES, for animals that come in hundreds. three r184 WebGPU / TSL.
//   map            the pigment as seen straight on (sRGB)
//   normalMap      the grooves, seams, pits and lenses (y up the page, as glTF has it)
//   roughnessMap   the PACK: R how open a place is, G the roughness of the gloss, B how much light passes (0 thick .. 1 thin); on the hairs' tiles B is their coverage
//   _groove        a point's vec4 (four bytes): the way the grooves run on the page as (cos 2a, sin 2a) / 2 + 1/2, how strictly they run that way (0 none .. 1), free
// materials by their extras' key: 'insect_shell' (one draw: plates, links, eyes), 'bristles' (one draw: every hair)
//
// THE SHELL IS COLOURED GLASS OVER FLESH, one diffuse and one gloss, and that is what the terms say:
//   1. THE GLOSS HAS A GRAIN. It wears the grooves of the page. What the mips average out of them comes back as width of the highlight (the length of the averaged normal: the beetle's rule), but only ACROSS the grooves: far
//      away a grooved plate shows the broad silky band that lies square to its lines and slides when she turns; close by the band breaks up into the single lines
//   2. the pigment under it does not see the fine lines: its light comes from the smoothed relief, and red light goes a little round the edge of the shade (a wrap of its own for each colour)
//   3. a slanting look passes more pigment: the colour goes to its own power (Beer), so she is lighter where she faces you and wine dark at her outline
//   4. light from behind comes through thin links, rims and feelers in the pigment's own red: from every light's unshadowed colour, for a thin link's own shadow would kill it
// A BRISTLE is one quad: its tangent runs along the hair, tangent.w is the signed half width; the vertex stage turns it about its own length to the eye and never lets the hair get thinner than about a pixel, taking the
// width it adds back out of the coverage. w = 0: a fringe that lies as it was laid. The coverage is cut against a fine moving grain (temporal anti-aliasing makes it soft; without it a fixed cut).
const THREE = globalThis.THREE;
const HAIR = 0.125;                                 // a hair's share of its tile's width
const DEAD = 0.0035, SAA = 0.15915494 * 2, SAA_MAX = 0.18;

export function insectUniforms(opts, host = null) {
    const u = THREE.uniform;
    opts = opts || {};
    return {
        look: JSON.stringify(opts), own: !!opts.own,
        tint: (opts.own && host?.tint) || u(new THREE.Color(opts.tint ?? 0xffffff)),          // (with shell.own api.palette({ tint }) turns it)
        through: u(opts.through ?? 0.55),            // how strongly thin parts glow against the light
        deep: u(opts.deep ?? 1.8),                   // term 3
        gloss: u(opts.gloss ?? 1.0),
        rim: u(opts.rim ?? 0.45), rimK: opts.rim ?? 0.45,         // what a shell with hairs, pits and dust still mirrors at its very outline (a polished one: 1; at 1 the sand stood round her as an orange line)
        grain: u(opts.grain ?? 1.0),                 // term 1: 0 = the highlight widens alike in all directions
        round: u(new THREE.Vector3(...(opts.round ?? [0.45, 0.16, 0.06]))),      // term 2: how far red, green, blue go round the edge of the shade
        dither: u(opts.dither ?? 0),                 // 1: the bristles' moving grain (with temporal anti-aliasing)
        floor: u(opts.floor ?? 1.35),                // the thinnest a hair is drawn, in pixels
        hair: u(new THREE.Color(opts.hair ?? 0xffffff)),
    };
}

function pages(src) {
    if (src.map) src.map.colorSpace = THREE.SRGBColorSpace;
    for (const t of [src.normalMap, src.roughnessMap]) if (t) t.colorSpace = THREE.NoColorSpace;
    for (const t of [src.map, src.normalMap, src.roughnessMap]) if (t && t.anisotropy !== 8) { t.anisotropy = 8; t.needsUpdate = true; }
}

// the gloss: GGX with two widths (ax across the grooves along X, ay along them along Y), skin reflectance 0.04; the light's cosine is in it
function grainLobe(N, V, L, X, Y, ax, ay, rim) {
    const { vec3, float } = THREE;
    const H = V.add(L).normalize(), nl = N.dot(L).clamp(0.0, 1.0), nv = N.dot(V).abs().clamp(1e-3, 1.0), nh = N.dot(H).clamp(0.0, 1.0);
    const a2 = ax.mul(ay), q = vec3(ay.mul(X.dot(H)), ax.mul(Y.dot(H)), a2.mul(nh)), w = a2.div(q.dot(q).max(1e-9));
    const D = a2.mul(w).mul(w).mul(1 / Math.PI);
    const gv = nl.mul(vec3(ax.mul(X.dot(V)), ay.mul(Y.dot(V)), nv).length()), gl = nv.mul(vec3(ax.mul(X.dot(L)), ay.mul(Y.dot(L)), nl).length());
    const F = V.dot(H).oneMinus().clamp(0.0, 1.0).pow(5.0).mul(rim.sub(0.04)).add(0.04);
    return D.mul(F).mul(nl).mul(float(0.5).div(gv.add(gl).max(1e-5)));
}

let _classes = null;
function classes() {                                 // (made when first used: another build of three may load this file and never draw an insect)
    if (_classes) return _classes;
    class ShellLight extends THREE.PhysicalLightingModel {
        constructor(m) { super(false, false, false, true, false, false); this.k = m.shell; }
        direct({ lightDirection: L, lightColor, lightNode, reflectedLight }) {
            const { vec3, float } = THREE, { flesh, col, thin, open, ax, ay, U } = this.k, V = THREE.positionViewDirection, N = THREE.normalView;
            const free = lightNode?.baseColorNode ?? lightColor;
            const nl = flesh.dot(L), w = U.round;
            const seen = vec3(nl).add(w).div(w.add(1.0)).clamp(0.0, 1.0).div(w.add(1.0));
            // past the edge of the shade her own shadow would cut the red light off: there it comes from the light itself, a third of it
            const edge = nl.smoothstep(-0.02, 0.22).oneMinus();
            reflectedLight.directDiffuse.addAssign(seen.mul(THREE.mix(lightColor, lightColor.max(free.mul(0.34)), edge)).mul(THREE.diffuseColor.rgb).mul(1 / Math.PI));
            const Y = N.cross(THREE.anisotropyT).normalize(), X = Y.cross(N);
            reflectedLight.directSpecular.addAssign(lightColor.mul(grainLobe(N, V, L, X, Y, ax, ay, U.rim)).mul(U.gloss));
            const face = L.dot(V).negate();
            const glow = nl.negate().mul(0.65).add(0.35).clamp(0.0, 1.0).mul(face.mul(0.5).add(0.5).clamp(0.0, 1.0).pow(1.5).mul(1.2).add(0.12));
            reflectedLight.directDiffuse.addAssign(free.mul(col.pow(vec3(1.35))).mul(glow).mul(thin.mul(thin)).mul(open).mul(U.through));
        }
    }
    class ShellMaterial extends THREE.MeshPhysicalNodeMaterial {
        setupLightingModel() { return new ShellLight(this); }
    }
    return (_classes = { ShellMaterial });
}

// crowd: { position, tone } for many in one draw (swarm.js): where a point stands (a node that also turns normalLocal and tangentLocal), and each one's own tone (a node, times the pigment)
export function shellMaterial(src, U, grooved = true, crowd = null) {
    const { texture, uv, vec2, vec3, float, normalMap, positionViewDirection } = THREE;
    pages(src);
    const st = uv(), pack = texture(src.roughnessMap, st), nt = texture(src.normalMap, st);
    const m = new (classes().ShellMaterial)();
    if (crowd) m.positionNode = crowd.position;
    const toEye = (n) => n.add(positionViewDirection.mul(float(1e-3).sub(n.dot(positionViewDirection)).max(0.0))).normalize();
    const skin = toEye(normalMap(nt)), flesh = toEye(normalMap(texture(src.normalMap, st).bias(2.6)));
    m.normalNode = skin;
    const mu = flesh.dot(positionViewDirection).clamp(0.0, 1.0);
    const path = float(1.0).div(float(1.0).sub(mu.mul(mu).oneMinus().div(2.4)).sqrt()).sub(1.0);
    const col = (crowd?.tone ? texture(src.map, st).rgb.mul(crowd.tone) : texture(src.map, st).rgb).mul(U.tint).max(1e-5);
    m.colorNode = col.pow(vec3(path.mul(U.deep).add(1.0)));
    // the width of the highlight: the page's own roughness, and across the grooves what the mips have averaged away
    const rl = nt.rgb.mul(2.0).sub(1.0).length().add(DEAD).min(1.0), r2 = rl.mul(rl);
    const lost = r2.oneMinus().mul(2.0).div(rl.mul(3.0).sub(r2.mul(rl)).max(1e-4)).min(0.5);
    const dx = THREE.dFdx(skin), dy = THREE.dFdy(skin), all = dx.dot(dx).add(dy.dot(dy)), own = pack.g.pow(4.0);
    const gr = grooved ? THREE.attribute('_groove', 'vec4') : THREE.vec4(1.0, 0.5, 0.0, 1.0);
    const q2 = gr.xy.mul(2.0).sub(1.0), ql = q2.length(), g = ql.mul(gr.z).mul(U.grain).clamp(0.0, 1.0).toVar();
    const c2 = q2.x.div(ql.max(1e-4)).clamp(-1.0, 1.0);
    const run = vec2(c2.add(1.0).mul(0.5).sqrt(), c2.oneMinus().mul(0.5).sqrt().mul(THREE.select(q2.y.lessThan(0.0), float(-1.0), float(1.0))));
    // what the relief still does from pixel to pixel widens the highlight too, each way for itself: along the grooves there is little of it, or the bright line across the head would be a cloud
    const way = THREE.tangentView.mul(run.x).add(THREE.bitangentView.mul(run.y)).normalize(), vy = dx.dot(way).pow(2.0).add(dy.dot(way).pow(2.0)), vx = all.sub(vy).max(0.0);
    const bx = THREE.mix(all, vx.mul(2.0), g).mul(SAA).min(SAA_MAX), by = THREE.mix(all, vy.mul(2.0), g).mul(SAA).min(SAA_MAX);
    const ax = own.add(bx).add(lost.mul(g.add(1.0))).min(1.0).sqrt().toVar(), ay = own.add(by).add(lost.mul(g.oneMinus())).min(1.0).sqrt().toVar();
    m.roughnessNode = ax.mul(ay).pow(0.25).clamp(0.03, 1.0);
    // across the grooves. Only the direction is wanted (ShellLight); with a real strength three bends the mirrored surroundings toward the eye, and a soft light stood on her crown in ragged flakes
    m.anisotropyNode = vec2(run.y.negate(), run.x).mul(0.004);
    m.metalnessNode = float(0.0);
    // the surroundings' mirror image with the same rim: straight on 0.04 as ever, at the outline U.rim (three scales both by the intensity, so the index makes up for it; fixed when the material is made)
    const f0 = Math.sqrt(0.04 / U.rimK);
    m.specularIntensity = U.rimK;
    m.ior = (1 + f0) / (1 - f0);
    m.aoNode = pack.r;
    // her own shadow is looked up a little above her shell (0.055 mm of hers): on the few flat faces of the low a light at a slant drew their edges
    m.receivedShadowPositionNode = THREE.positionWorld.add(THREE.normalWorldGeometry.mul(THREE.modelWorldMatrix.mul(THREE.vec4(1.0, 0.0, 0.0, 0.0)).xyz.length().mul(0.0031)));
    m.shell = { flesh, col, thin: pack.b, open: pack.r, ax, ay, U };
    m.name = (src.name || 'shell') + '_shell';
    return m;
}

export function bristleMaterial(src, U, crowd = null) {
    const { texture, uv, vec3, vec4, float, Fn, attribute, positionLocal, normalLocal, tangentLocal, modelViewMatrix, cameraProjectionMatrix, screenSize, positionViewDirection, normalize, cross, varying } = THREE;
    pages(src);
    const st = uv();
    const m = new THREE.MeshSSSNodeMaterial();
    if (crowd) m.positionNode = crowd.position;
    const w = attribute('tangent', 'vec4').w;
    const place = Fn(() => {
        // -> the point in view space and the share of the coverage that is left after widening
        const p = modelViewMatrix.mul(vec4(positionLocal, 1.0)).xyz.toVar();
        const D = modelViewMatrix.mul(vec4(tangentLocal, 0.0)).xyz, N = modelViewMatrix.mul(vec4(normalLocal, 0.0)).xyz;
        const k = D.length(), half = w.mul(k);
        const c = p.sub(normalize(cross(D, N)).mul(half));
        const px = c.z.negate().mul(2.0).div(cameraProjectionMatrix.element(1).y.mul(screenSize.y));
        const now = half.abs().mul(2.0 * HAIR).div(px).max(1e-4);
        const grow = U.floor.div(now).clamp(1.0, 5.0);
        const side = normalize(cross(D, c));
        const q = THREE.select(w.abs().greaterThan(1e-7), c.add(side.mul(half).mul(grow)), p);
        return vec4(q, THREE.select(w.abs().greaterThan(1e-7), float(1.0).div(grow), float(1.0)));
    });
    const at = place();
    m.vertexNode = cameraProjectionMatrix.mul(vec4(at.xyz, 1.0));
    const left = varying(at.w);
    // the hair's own way in view space, a round fibre's normal: the part of the view across it
    const T = normalize(varying(modelViewMatrix.mul(vec4(tangentLocal, 0.0)).xyz));
    const Nf = positionViewDirection.sub(T.mul(T.dot(positionViewDirection))).normalize();
    m.normalNode = Nf;
    const col = texture(src.map, st).rgb.mul(U.hair);
    const cov = texture(src.roughnessMap, st).bias(-0.7).b.mul(1.35).min(1.0).mul(left);              // (what the smaller pages have washed out of a thin hair comes back)
    const ign = THREE.fract(THREE.fract(THREE.screenCoordinate.x.mul(0.06711056).add(THREE.screenCoordinate.y.mul(0.00583715)).add(THREE.float(THREE.frameId).mod(64.0).mul(0.6180339887))).mul(52.9829189));
    m.colorNode = Fn(() => {
        cov.lessThanEqual(THREE.mix(float(0.40), ign.mul(0.92).add(0.04), U.dither)).discard();
        return vec4(col, 1.0);
    })();
    m.roughnessNode = float(0.42);
    m.metalnessNode = float(0.0);
    m.ior = 1.55;
    // a clear thin hair: lit all round, brightest against the light
    m.thicknessColorNode = col.mul(0.55);
    m.thicknessDistortionNode = float(0.0);
    m.thicknessAmbientNode = float(0.35);
    m.thicknessAttenuationNode = float(1.0);
    m.thicknessPowerNode = float(5.0);
    m.thicknessScaleNode = float(1.6);
    m.side = THREE.DoubleSide;
    m.alphaToCoverage = false;
    m.transparent = false;
    m.maskShadowNode = texture(src.roughnessMap, st).b.greaterThan(0.45);
    m.userData.noAutoAlphaToCoverage = true;
    m.name = (src.name || 'bristles') + '_bristles';
    return m;
}

// one mesh of such an animal: its material by the file's key. -> true when it was ours. MANY OF THEM SHARE ONE MATERIAL: the same file with the same look is dressed once (_dressed), so a hundred ants cost one shader
// each for shell and bristles, not two hundred; an ant with a tint of its own (host.tint turned) asks for her own by opts.shell.own
const _dressed = new WeakMap();
export function dressInsect(o, U) {
    const src = o.material, k = src?.userData?.bestiary;
    if (k !== 'insect_shell' && k !== 'bristles') return false;
    const gr = !!o.geometry.getAttribute('_groove'), key = k + U.look + (gr ? ' g' : ''), at = src.map || src;       // (creatures of one file share its pictures: gltf_cache.js)
    let row = U.own ? null : _dressed.get(at);
    if (!row) { row = new Map(); if (!U.own) _dressed.set(at, row); }
    let m = row.get(key);
    if (!m) row.set(key, (m = k === 'bristles' ? bristleMaterial(src, U) : shellMaterial(src, U, gr)));
    o.material = m;
    o.castShadow = o.receiveShadow = true;
    o.frustumCulled = false;
    return true;
}
