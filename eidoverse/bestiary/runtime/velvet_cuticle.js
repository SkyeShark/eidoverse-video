// velvet_cuticle.js: A SHORT, DENSE COAT PAINTED INTO A BODY'S OWN MAPS, for any creature whose glb material says
// extras { bestiary: 'velvet' } (a tarantula's shell; a bee's or a moth's thorax can wear it). One material for the hairy and the bare parts of a body, so
// the whole animal is one draw call.
//   map            the painted coat (sRGB)
//   normalMap      the clay's forms, the hairs' lie and round sections, the bare skin's creases
//   roughnessMap   the PACK: R occlusion, G roughness, B the pile (1 hair, 0 bare: fangs, eyes, joints' skin, bare lines)
//
// WHAT MAKES IT VELVET, and what it leaves out:
//   * no shine of its own where hair grows: the skin's one dielectric lobe (F0 0.04) fades with the pile to PILE_SPEC of itself: light that enters a pile is
//     caught between the hairs. Bare parts keep the whole lobe at their baked roughness (an eye 0.07, a fang 0.2): glossy without a clear coat;
//   * a SHEEN toward the edge: seen aslant one looks along the sides and tips of many hairs. three's Charlie lobe, its colour the coat's own (the square root
//     of the painted colour, so a black thigh gets a dim grey rim and a flame a warm one), times U.sheen;
//   * light THROUGH the tips at the rim, against the sun: a cheap wrap of the hairs' colour (U.glow), nothing on bare parts;
//   * A SLEEK COAT (a horse's, extras { satin: { tint, white, along, sky, base, edge, sheen } }) is the other way round: hair that lies flat shines like silk. The dielectric lobe stays whole where hair grows, and every lamp and the sun get a second
//     lobe in the hair's own colour (light that went once through a hair comes back gold from a red one: tint x the painted colour to the 0.7), drawn out along the lie of the hair, a direction every point of the mesh
//     carries (_LIE, two numbers in the tangent plane; their length says how far, 0 where the lie turns too quickly): long soft streaks over croup, barrel and neck instead of round spots. Lamps only: the sky's mirror image, drawn
//     out the same way, would change its tone in patches wherever the lie turns;
//   * the hairs' relief finer than a pixel becomes roughness (Toksvig over the mips and the shading normal's own spread, as beetle_cuticle.js does), so a
//     walking animal does not glitter.
//   * SINGLE HAIRS close by (extras { hair } and a page that says which way they lie): runtime/fine_hair.js. They tilt the light, give every hair its own tone, and break the silk shine into hairs along its edges.
import { fineHair } from './fine_hair.js';
const THREE = globalThis.THREE;
const ANISOTROPY = 16;
const PILE_SPEC = 0.12;
const NV_MIN = 1.0e-3;                          // (the sheen lobe has no floor at N.V = N.L = 0: beetle_cuticle.js, SHEEN_NV_MIN)
const TOKSVIG_DEAD = 0.0035;
const LEAF = 0.0045;                            // metres: thicker than an ear, thinner than its distance to the head

export function velvetUniforms(opts = {}, U = {}) {
    return {
        tint: U.tint ?? THREE.uniform(new THREE.Color(opts.tint ?? 0xffffff)),
        sheen: THREE.uniform(opts.velvetSheen ?? 0.16),
        glow: THREE.uniform(opts.velvetGlow ?? 0.08),
        gloss: THREE.uniform(opts.velvetGloss ?? PILE_SPEC),      // how much of the skin's own shine shows between the hairs: .12 velvet .. .9 a black cat in the sun
        smooth: THREE.uniform(opts.velvetSmooth ?? 1.0),            // and how smooth her hairs lie: 1 as painted, .7 sleek
        bounce: THREE.uniform(opts.velvetBounce ?? 0.0),            // 1: light bounces on between pale hairs, so the shade in white fur is shallow and in black fur deep
        ...(opts.velvetEye > 0 ? { eye: THREE.uniform(opts.velvetEye) } : {}),        // A LIGHT IN THE EYES: how many times stronger bare parts as smooth as an eye (roughness under .1) mirror sky and sun
        through: THREE.uniform(opts.velvetThrough ?? 1.0),        // how much of the sun comes through thin skin: a page's emissive picture says where and in which colour (an ear with its veins); its factor stays 0
    };
}

export function velvetMaterial(src, U, geometry = null) {
    const { texture, uv, vec3, float, mix, normalMap, positionViewDirection } = THREE;
    const T = THREE.TSL || THREE;
    if (src.map) src.map.colorSpace = THREE.SRGBColorSpace;
    for (const t of [src.normalMap, src.roughnessMap]) if (t) t.colorSpace = THREE.NoColorSpace;
    for (const t of [src.map, src.normalMap, src.roughnessMap]) if (t) { t.anisotropy = ANISOTROPY; t.needsUpdate = true; }
    const st = uv(), satin = src.userData?.satin ?? null, fine = fineHair(src, st);
    const col = fine ? texture(src.map, st).rgb.mul(U.tint).mul(fine.tone).toVar() : texture(src.map, st).rgb.mul(U.tint);
    const pk = texture(src.roughnessMap, st);
    const pile = pk.b;
    const nt = texture(src.normalMap, st);
    const m = new THREE.MeshPhysicalNodeMaterial();
    m.colorNode = col;
    const facing = (v) => v.add(positionViewDirection.mul(float(NV_MIN).sub(v.dot(positionViewDirection)).max(0.0))).normalize();
    const nb = facing(normalMap(nt));
    const n = fine ? facing(normalMap(vec3(nt.rg.add(fine.slope.mul(0.5)), nt.b))).toVar() : nb;
    m.normalNode = n;
    const rl = nt.rgb.mul(2.0).sub(1.0).length().add(TOKSVIG_DEAD).min(1.0);
    const r2 = rl.mul(rl);
    const dx = THREE.dFdx(nb), dy = THREE.dFdy(nb);                              // (of the page alone: the fine hairs are to be seen, not to be taken for roughness)
    const varN = r2.oneMinus().mul(2.0).div(rl.mul(3.0).sub(r2.mul(rl)).max(1.0e-4)).min(0.5).add(dx.dot(dx).add(dy.dot(dy)).mul(0.3183).min(0.18));
    const pg = pk.g.mul(U.smooth ? mix(float(1.0), U.smooth, pile) : float(1.0));
    const rough = pg.mul(pg).mul(pg).mul(pg).add(varN).pow(0.25).min(1.0);
    m.roughnessNode = rough;
    m.metalnessNode = float(0.0);
    const ao = pk.r, lb = col.dot(vec3(0.2126, 0.7152, 0.0722)).mul(pile).mul(U.bounce ?? float(0.0));      // (openness and lightness to the light that gets out again, the usual polynomial; at bounce 0 it is ao itself)
    m.aoNode = ao.max(ao.mul(lb.mul(2.0404).sub(0.3324)).add(lb.mul(-4.7951).add(0.6417)).mul(ao).add(lb.mul(2.7552).add(0.6903)).mul(ao)).min(1.0);
    m.sheenNode = col.max(0.0).sqrt().mul(vec3(0.97, 0.96, 1.0)).mul(U.sheen).mul(satin ? pile.mul(satin.sheen ?? 0.35) : pile);
    m.sheenRoughnessNode = float(0.42);
    // the one dielectric lobe, dimmed where the pile stands (three reads only the material's property for this: setupSpecular replaced, as
    // beetle_cuticle.js's flatBaseFresnel does)
    const eye = U.eye ? THREE.smoothstep(0.12, 0.30, pk.g).oneMinus().mul(pile.oneMinus()).mul(U.eye).add(1.0) : null;
    const shine = satin ? float(satin.edge ?? 0.35) : U.gloss ?? float(PILE_SPEC), k = eye ? mix(eye, shine, pile) : mix(float(1.0), shine, pile);          // gloss; (the horse) satin.edge
    // (satin.sky: how much of the sky lies on the coat in the hair's own colour, from every side; satin.base: the plain white share, about half of a smooth skin's, for hairs stand in one another's way: whole, it greyed a red horse)
    const f0 = satin ? mix(vec3(0.04).mul(eye ?? float(1.0)), vec3(satin.base ?? 0.04), pile).add(col.max(0.0).sqrt().mul(satin.sky ?? 0.0).mul(pile)) : vec3(k.mul(0.04));
    // the silk lobe (an anisotropic GGX in the hair's colour): the light's half vector against the lie of the hair and the way across it
    let silk = null;
    if (satin && geometry?.hasAttribute('_lie')) {
        const q = T.attribute('_lie', 'vec2');
        const lie = T.tangentView.mul(q.x).add(T.bitangentView.mul(q.y));
        const nPlain = n, shone = fine ? n.add(lie.mul(fine.own.mul(src.userData.hair.shift ?? 0.45))).normalize().toVar() : n;
        const far = q.length().min(1.0), F = col.max(1.0e-5).pow(0.7).mul(satin.tint ?? 0.23).add(col.dot(vec3(0.30, 0.59, 0.11)).mul(-25.0).exp().mul(satin.white ?? 0.012));           // (golden on a red horse, as his shine is in life; the hair's own white mirror tells on dark coats only)
        silk = (L) => {
            const V = positionViewDirection, H = L.add(V).normalize();
            // (every hair lies a little steeper or flatter than its neighbour: the shine's edge is made of single hairs)
            const n = fine ? shone : nPlain;
            const t = lie.sub(n.mul(n.dot(lie))).add(vec3(1.0e-5, 0.0, 0.0)).normalize(), b = n.cross(t);
            const one = fine ? fine.own.abs().mul(1.7).min(0.85).oneMinus() : float(1.0);                    // (seen one by one, some hairs glint: a narrow mirror each)
            const ab = rough.mul(rough).mul(one), at = mix(ab, float(satin.along ?? 0.55), far);
            const nh = n.dot(H).clamp(0.0, 1.0), nl = n.dot(L).clamp(0.0, 1.0), nv = n.dot(V).clamp(1.0e-3, 1.0);
            const a2 = at.mul(ab), v = vec3(ab.mul(t.dot(H)), at.mul(b.dot(H)), a2.mul(nh));
            const w2 = a2.div(v.dot(v).max(1.0e-9));
            const D = a2.mul(w2.mul(w2)).mul(1.0 / Math.PI);
            const gv = nl.mul(vec3(at.mul(t.dot(V)), ab.mul(b.dot(V)), nv).length()), gl = nv.mul(vec3(at.mul(t.dot(L)), ab.mul(b.dot(L)), nl).length());
            return F.mul(D).mul(float(0.5).div(gv.add(gl).max(1.0e-4))).mul(nl).mul(pile);
        };
    }
    m.setupSpecular = function () {
        T.ior.assign(float(1.5));
        T.specularColor.assign(f0);
        T.specularColorBlended.assign(mix(T.specularColor, T.diffuseColor.rgb, T.metalness));
        T.specularF90.assign(eye ? k.min(1.0) : k);
    };
    // THE SUN THROUGH AN EAR: light that falls on the far side of a thin leaf comes out on this one, in the colour of its blood, the vessels dark in it. The leaf's own far side must not shade it: in the light's own picture
    // thin skin stands LEAF behind its place, so an ear shades the neck behind it and never itself
    const thin = src.emissiveMap && !src.userData?.hair ? texture(src.emissiveMap, st).rgb.toVar() : null;                    // (a material with extras.hair keeps the lie of its hair in this slot: fine_hair.js)
    if (thin && THREE.cameraWorldMatrix && THREE.modelWorldMatrixInverse && THREE.positionLocal) {
        src.emissiveMap.colorSpace = THREE.SRGBColorSpace; src.emissiveMap.needsUpdate = true;
        const ahead = THREE.modelWorldMatrixInverse.mul(THREE.vec4(THREE.cameraWorldMatrix.mul(THREE.vec4(0, 0, -1, 0)).xyz, 0)).xyz.normalize();
        m.castShadowPositionNode = THREE.positionLocal.add(ahead.mul(texture(src.emissiveMap, st).level(3).r.mul(4.0).min(1.0).mul(LEAF)));
    }
    // light through the tips: each light's share behind the surface, at the limb only
    const base = m.setupLightingModel.bind(m);
    m.setupLightingModel = (builder) => {
        const model = base(builder);
        const direct = model.direct.bind(model);
        model.direct = (args, b) => {
            direct(args, b);
            const nl = n.dot(args.lightDirection), rim = n.dot(positionViewDirection).oneMinus().clamp(0.0, 1.0).pow(3.0);
            const back = nl.add(0.45).div(1.45).clamp(0.0, 1.0).sub(nl.clamp(0.0, 1.0)).max(0.0);
            args.reflectedLight.directDiffuse.addAssign(args.lightColor.mul(col.max(0.0).sqrt()).mul(back.mul(rim)).mul(pile).mul(U.glow));
            if (thin) args.reflectedLight.directDiffuse.addAssign(args.lightColor.mul(thin).mul(nl.negate().add(0.12).div(1.12).clamp(0.0, 1.0)).mul(U.through ?? float(1.0)).mul(1 / Math.PI));
            if (silk) args.reflectedLight.directSpecular.addAssign(args.lightColor.mul(silk(args.lightDirection)));
        };
        return model;
    };
    m.name = (src.name || 'velvet') + '_velvet';
    return m;
}

// dress a mesh whose material carries the key (bestiary.js's mesh walk, before every family's own route)
export function dressVelvet(o, U) {
    o.material = (o.material.userData?.velvet?.whole ? wholeMaterial : velvetMaterial)(o.material, U, o.geometry);
    o.castShadow = true;
    o.receiveShadow = true;
    o.frustumCulled = false;                       // (skinned: the bind pose's bounds would cull a stretched leg)
    o.userData.bestiaryVelvet = true;
}

// ============================================================================================== a whole small animal on one page (the yucca moth)
// A moth 10 mm long that comes in numbers wears ONE material and is ONE draw call: body, wings and hair cards share one skinned mesh and the same three images. Its glb says
//   extras.velvet   { whole: true, gloss, sheen, thin, silk, pearl }      (without the key a velvet body is what it was above). gloss: how much of the skin's mirror lobe a scale keeps (over 1: a fresh satin
//                   scale is a stack of thin films and throws back more than plain skin does); silk: its
//                   roughness, times the painted one; pearl: how far the mirrored light of single scales wanders in hue (a fresh white wing glints rose, green and gold where it is brightest)
//   map             the colour, painted scale by scale (sRGB)
//   normalMap       forms, scales, hairs (glTF +Y)
//   roughnessMap    R occlusion, G roughness, B COVERAGE (the wings' fringe, the cards' hairs: alpha test). Where scales stand is read from the roughness itself:
//                   under 0.40 bare skin that shines (eyes, tongue, pollen), over 0.46 scales
//   _tint           vec4 a point: rgb a colour multiplied over the map (the cards' tiles are white: head, shoulder and shin hair wear one drawing in their own colours); a how thin the
//                   place is: 0 solid, up to 1 a sheet of skin that lets light through, and UNDER 0 a hair card (its normal is the coat's it stands in, on both of its sides)
//                   satin: how much longer the mirrored light is ACROSS the scales than along them (0 round .. 1), on the thin parts alone (wings, plates: there the page's u runs with the scales): the long soft light of silk
//                   deep: how much its own colour deepens on the way through (the colour to this power: 1.5 a dry scale, 3 the wet flesh of a petal: cream goes to butter, faint veins come out against the light)
//                   wrap: how far light creeps round a soft body past the edge of its shade (0 hard; 0.35 a fleshy stamen)
//                   flash, even, lean, soft: SILK, on the sheets alone (_tint a from 0.74 on; below 0.62 nothing of it). A white moth's wing is not white paint: it falls to grey wherever the light does not run over it, and is brighter than anything where it does. So its
//                   scales throw only `even` of the light back evenly (0.6), and the rest as one broad mirror lobe of the strength `flash` (0.34: the share at its middle; 0 = none of this), as rough as `soft` says (0.42); lean: how many times its painted lean a scale stands
//                   askew in it (single scales light up and go out). Uniforms of the material (userData.silk): a scene may turn them
export const WHOLE = { gloss: 0.9, sheen: 0.10, thin: 0.55, silk: 0.90, pearl: 0.30, satin: 0, deep: 1.5, wrap: 0, flash: 0, even: 1, lean: 1, soft: 0.5 };
export function wholeMaterial(src, U) {
    const { texture, uv, attribute, vec3, float, mix, step, smoothstep, fwidth, dFdx, dFdy, positionViewDirection, normalViewGeometry, tangentView, bitangentView, faceDirection, normalWorld, materialEnvIntensity } = THREE;
    const T = THREE.TSL || THREE, X = { ...WHOLE, ...(src.userData?.velvet || {}) };
    if (src.map) src.map.colorSpace = THREE.SRGBColorSpace;
    for (const t of [src.normalMap, src.roughnessMap]) if (t) t.colorSpace = THREE.NoColorSpace;
    for (const t of [src.map, src.normalMap, src.roughnessMap]) if (t) { t.anisotropy = ANISOTROPY; t.needsUpdate = true; }
    const st = uv(), tint = attribute('_tint', 'vec4');
    const hair = step(tint.w, -0.01).toVar('wholeHair'), thin = tint.w.abs().mul(X.thin).toVar('wholeThin');
    const pk = texture(src.roughnessMap, st).toVar('wholePack');
    const pile = smoothstep(0.40, 0.46, pk.g);
    const col = texture(src.map, st).rgb.mul(tint.rgb).mul(U.tint).toVar('wholeColour');
    const m = new THREE.MeshPhysicalNodeMaterial();
    m.side = THREE.DoubleSide;
    m.shadowSide = THREE.DoubleSide;
    const K = X.flash > 0 ? Object.fromEntries(['flash', 'even', 'lean', 'soft'].map((k) => [k, THREE.uniform(X[k])])) : null, sheet = K ? pile.mul(hair.oneMinus()).mul(smoothstep(0.62, 0.74, tint.w)).toVar('wholeSheet') : null;
    if (K) Object.defineProperty(m.userData, 'silk', { value: K, enumerable: false });          // (not to be seen by a clone, which sends userData through JSON)
    m.colorNode = K ? col.mul(mix(float(1.0), K.even, sheet)) : col;
    // the coverage cut one pixel soft; farther off, where a hair is thinner than a texel of the mip that is read, the cut sinks so that fringe and tuft keep their size
    const size = src.map.image?.width || 2048;
    const lod = dFdx(st).length().max(dFdy(st).length()).mul(size).log2().clamp(0.0, 4.0);
    const cut = float(0.5).sub(lod.mul(0.085));
    m.opacityNode = pk.b.sub(cut).div(fwidth(pk.b).max(1.0e-4)).add(0.5).clamp(0.0, 1.0);
    m.alphaTest = 0.5;
    m.userData.noAutoAlphaToCoverage = true;
    // one frame for sheets and cards: a sheet's back turns its normal to the eye, a card's does not
    const nt0 = texture(src.normalMap, st).xyz.mul(2.0).sub(1.0), nt = (K ? nt0.mul(vec3(mix(float(1.0), K.lean, sheet), mix(float(1.0), K.lean, sheet), 1.0)).normalize().mul(nt0.length()) : nt0).toVar('wholeNt');
    const up = normalViewGeometry.normalize().mul(mix(faceDirection, float(1.0), hair));
    const n0 = tangentView.normalize().mul(nt.x).add(bitangentView.normalize().mul(nt.y)).add(up.mul(nt.z)).normalize();
    const n = n0.add(positionViewDirection.mul(float(NV_MIN).sub(n0.dot(positionViewDirection)).max(0.0))).normalize().toVar('wholeN');
    m.normalNode = n;
    const rl = nt.length().add(TOKSVIG_DEAD).min(1.0), r2 = rl.mul(rl), dx = dFdx(n), dy = dFdy(n);
    const varN = r2.oneMinus().mul(2.0).div(rl.mul(3.0).sub(r2.mul(rl)).max(1.0e-4)).min(0.5).add(dx.dot(dx).add(dy.dot(dy)).mul(0.3183).min(0.18));
    const rg0 = pk.g.mul(mix(float(1.0), float(X.silk), pile)), rg = K ? mix(rg0, K.soft, sheet) : rg0;
    m.roughnessNode = rg.mul(rg).mul(rg).mul(rg).add(varN).pow(0.25).min(1.0);
    m.metalnessNode = float(0.0);
    m.aoNode = pk.r;
    if (X.satin) m.anisotropyNode = THREE.vec2(0.0, pile.mul(smoothstep(0.08, 0.30, tint.w)).mul(X.satin));
    m.sheenNode = col.max(0.0).sqrt().mul(X.sheen).mul(pile);
    m.sheenRoughnessNode = float(0.42);
    // satin: a scale keeps `gloss` of the skin's mirror lobe (velvet, above, an eighth), a hair card half of that
    const k = mix(float(1.0), float(X.gloss), pile).mul(hair.mul(0.5).oneMinus());
    const ph = nt.x.mul(11.0).add(nt.y.mul(8.0)).add(n.dot(positionViewDirection).mul(5.0));
    const pearl = vec3(ph.cos(), ph.add(2.09).cos(), ph.add(4.19).cos()).mul(pile.mul(X.pearl)).add(1.0);
    m.setupSpecular = function () {
        T.ior.assign(float(1.5));
        T.specularColor.assign(pearl.mul(K ? mix(k.mul(0.04), K.flash.mul(col.dot(vec3(0.2126, 0.7152, 0.0722)).max(0.0).sqrt()), sheet) : k.mul(0.04)));
        T.specularColorBlended.assign(mix(T.specularColor, T.diffuseColor.rgb, T.metalness));
        T.specularF90.assign(K ? mix(k.min(1.0), float(1.0), sheet) : k.min(1.0));
    };
    // the light through a wing and through the tips of the hair
    const through = (X.deep === 1.5 ? col.max(0.0).mul(col.max(0.0).sqrt()) : col.max(1.0e-4).pow(vec3(X.deep))).mul(thin).toVar('wholeThrough');
    const base = m.setupLightingModel.bind(m);
    m.setupLightingModel = (builder) => {
        const model = base(builder);
        const direct = model.direct.bind(model);
        model.direct = (args, b) => {
            direct(args, b);
            const nl = n.dot(args.lightDirection);
            let back = nl.negate().clamp(0.0, 1.0);
            if (X.wrap) back = back.add(nl.add(X.wrap).div(1 + X.wrap).clamp(0.0, 1.0).sub(nl.clamp(0.0, 1.0)).max(0.0));
            args.reflectedLight.directDiffuse.addAssign(args.lightColor.mul(back).mul(through).mul(1.0 / Math.PI));
        };
        const ind = model.indirectDiffuse.bind(model);
        model.indirectDiffuse = (b) => {
            ind(b);
            const env = builder.environmentNode;
            if (env) {
                const nb = normalWorld.negate();
                const irr = env.context({ getUV: () => nb, getTextureLevel: () => float(1.0) }).mul(Math.PI).mul(materialEnvIntensity ?? 1.0);
                b.context.reflectedLight.indirectDiffuse.addAssign(irr.mul(through).mul(1.0 / Math.PI));
            }
        };
        return model;
    };
    m.maskShadowNode = pk.b.greaterThan(0.45);
    m.name = (src.name || 'whole') + '_whole';
    return m;
}
