const THREE = globalThis.THREE;

export const COAT_LOOK = {
    browSilver: 0.0,
    browPortrait: 0.0,

    colorMix: 0.0, color: [0.30, 0.22, 0.16], tint: [1.0, 1.0, 1.0],
    rootDark: 0.62, rootDarkEnd: 0.40,
    tipLift: 0.25,
    outerLift: 0.0,

    valueJitter: 0.07, hueJitter: 0.025,
    strandJitter: 0.25,

    strandHue: 0.06,
    band: 0.0, bandCenter: 0.58, bandWidth: 0.12, bandDark: 0.55,

    tipMix: 0.0, tipStart: 0.62, tipEnd: 0.86, tipJitter: 0.12, tipShare: 1.0,
    tipInner: 1.0,

    bandSel: 0.0,
    layerTip: 0.3,

    pigment: 0.0, eumelanin: 0.30, pheomelanin: 0.12, pigmentPath: 4.0, dye: [0.5, 0.5, 0.5], dyeAmount: 0.0, grey: 0.0,

    tipTint: [0.5, 0.5, 0.5], tipAmount: 0.0, tipFrom: 0.35, tipTo: 0.85, streakTint: [0.5, 0.5, 0.5], streakAmount: 0.0, streakShare: 0.0,

    calm: 1.0,
    greyOwn: 0.0, greyTemple: 0.0, greyLock: 0.0, greyZones: null, greyStreak: 0.5, greyStreakLow: 1.0, greyHair: 0.4, greyDeep: 2.2,
    greyCoil: 0.0,

    thin: 0.0,

    roughness: 0.4, specular: 0.5, shift: 0.05, backlit: 0.55, scatter: 0.22,
    trt: 1.0,

    rTint: 0.0,

    darkR: 1.0,
    darkRWidth: 1.0,
    darkRCool: 0.0,
    darkEnv: 1.0,

    darkTerms: 0.0,

    rootSpec: 1.0, rootSpecEnd: 0.2,
    matteFace: 0.0,

    ttBundle: 2.5,

    wrap: 0.40, wrapMix: 0.18,
    tipFree: 0.6, kkGain: 0.55,

    selfShadow: 0.55,
    shadowLift: 0.0,

    layerOcc: 0.0,

    layerRef: 3.0,

    layerFrom: 0.04, layerTo: 0.32,

    capValue: 0.85, capGap: 0.6, capAO: 0.8, capSpec: 0.6,
    shadowSoft: 0.0,

    shadowWide: 0.0,
    depthShadow: 0.5,

    depthScatter: 0.0,

    shadowNear: 0.0,

    depthRef: 1.5,

    depthMean: -1,

    scraggle: 0.3, curl: 0.6,

    roughJitter: 0.35,
    envRoughness: 0.78,
    envSpec: 1.0,
    aoRoot: 0.35, aoDepth: 0.25,
    envFibre: 1.0,

    aoTipGap: 0.0,

    aoTake: 0.5,

    aoTakeTip: 0.6,

    aoTakeFar: 0.88,
    aoFarLo: 0.4, aoFarHi: 0.8,

    aoHostLo: 0.5, aoHostHi: 7.5,

    strandRamp: 0.0,

    ueDiffuse: 0.0,

    tilt: 0.0,

    tiltNoise: 0.0,

    specVar: 0.0,

    glint: 0.0, glintLo: 0.8, glintHi: 0.94,

    lockTilt: 0.0,

    lockSpec: 0.0,

    lockQ: 0.0,

    lampR: 1.0, rHue: 1.0, rTintDark: 0.0,
    lockWave: 0.0, lockLean: 0.0, lockGain: 0.0, lockTone: 0.0, lockRise: 0.0, lockGap: 0.0, lockAcross: 12.0, lockAlong: 85.0,
    lockSoft: 0.45, lockFray: 45.0, lockOdd: 0.25, lockFade: 0.5,
    lampPale: 0.0,
    lampTip: 0.0,
    lampMost: 1e3,

    depthTilt: 0.0,
    covGain: 1.0, covPow: 1.0,

    covLine: 0.0,
    covGainFar: -1.0,

    ditherGain: 1.0,

    pdo: 0.0,

    pdoTip: 0.0,
    pdoRoot: -1.0,

    pdoPrepass: 0.0,

    pdoDepth: 0.0,

    envHair: 0.0,

    scatterTint: 0.0,

    hairTrans: 0.0,

    hairTransLen: 0.03,

    hairTransMax: 0.09,

    hairTransGate: 0.25,

    hairTransPow: 0.5,

    msFill: 0.0,
    msPow: 1.0,

    clampHue: 0.0,

    lightLo: 0.1, lightHi: 0.5,

    cut: 0.34,
    mipBias: 0.0,
    dither: 1.0,

    clipBias: 0.0,

    ditherWalk: 1.0,

    ditherDecor: 1.0,

    covSamples: 0.0,

    taaBias: -1.0,

    attrBias: 0.0,

    lockShade: 0.0,
    lockLevels: 2.0,

    lockBend: 0.9,

    edgeFade: 0.6, edgeLo: 0.05, edgeHi: 0.28,
    shadowCov: 0.0,

    minPx: 1.1, maxWidth: 1.7,
    rankFade: 0.8,
    rootFade: 1.0, rootFadeLo: 0.12, rootFadeHi: 0.45,

    finOnly: 0.0, finLo: 0.22, finHi: 0.50,

    finRim: 0.25,

    finSheen: 0.3,

    finZoneBlur: 3.0,

    finAffixFade: 1.0,

    finEdge: 0.3,

    finPush: 0.015,

    finTake: 0.6,

    sway: 0.0007, wind: 0.0, windSpeed: 0.78, windFreq: 0.9, windK: 6.0, windDir: [1.0, 0.0, 0.35],

    lodBias: 1.0,

    layerNear: 0.80, layerFar: 1.0,
    layerRoughness: 0.80, layerSheen: 0.9, layerSpec: 0.30, layerSSS: 0.25,
    sheen: 1.0, sheenRough: 0.3, sheenTint: 0.25,

    sheenModel: 0.0,
    layerFlat: 1.0,
    layerBump: 0.35,
    layerDetail: 0.35,
    layerSoften: 2.5,

    layerSoftenMm: 3.0,

    layerAOClaim: 0.5,

    layerDeep: 0.7,

    cardLift: 0.35,

    layerInterior: 1.0,

    closeLo: 0.6, closeHi: 1.0,

    cardTone: [1.0, 1.0, 1.0],

    layerTone: [1.0, 1.0, 1.0],

};

const VEC3_KEYS = ['color', 'tint', 'windDir', 'layerTone', 'cardTone', 'dye', 'tipTint', 'streakTint'];

const BUILD_KEYS = ['cut', 'hairTransLen', 'hairTransMax', 'hairTransGate', 'attrBias', 'covSamples', 'depthScatter',
    'shadowNear', 'layerFrom', 'layerTo', 'glintLo', 'glintHi', 'darkTerms', 'shadowWide', 'greyOwn', 'greyZones', 'greyCoil'];

function toColor(v) {
    if (v == null) return null;
    if (Array.isArray(v)) return new THREE.Color().setRGB(v[0], v[1], v[2]);
    return new THREE.Color(v);
}

const FORGE_LOOK = {
    tip_lift: ['tipLift', (v) => v], root_dark: ['rootDark', (v) => 1 - v], value_jitter: ['valueJitter', (v) => v],
    hue_jitter: ['hueJitter', (v) => v], rank_fade: ['rankFade', (v) => v], strand_jitter: ['strandJitter', (v) => v],
    fin_only: ['finOnly', (v) => v],

    strand_ramp: ['strandRamp', (v) => v], clip_bias: ['clipBias', (v) => v], sheen: ['sheen', (v) => v],
    sheen_rough: ['sheenRough', (v) => v], sheen_tint: ['sheenTint', (v) => v], ao_take: ['aoTake', (v) => v],
    layer_tone: ['layerTone', (v) => v],

    ao_take_tip: ['aoTakeTip', (v) => v], layer_ao_claim: ['layerAOClaim', (v) => v],

    strand_hue: ['strandHue', (v) => v], rough_jitter: ['roughJitter', (v) => v], taa_bias: ['taaBias', (v) => v],
    lock_shade: ['lockShade', (v) => v], layer_deep: ['layerDeep', (v) => v], lock_bend: ['lockBend', (v) => v],
    card_tone: ['cardTone', (v) => v], card_lift: ['cardLift', (v) => v], ao_take_far: ['aoTakeFar', (v) => v],
    fin_take: ['finTake', (v) => v],

    tip_mix: ['tipMix', (v) => v], tip_start: ['tipStart', (v) => v], tip_end: ['tipEnd', (v) => v],
    tip_jitter: ['tipJitter', (v) => v], tip_share: ['tipShare', (v) => v], layer_tip: ['layerTip', (v) => v],
    band_sel: ['bandSel', (v) => v], tip_inner: ['tipInner', (v) => v],
};

function lookFromForge(l) {
    if (!l) return null;
    const out = {};
    for (const [k, v] of Object.entries(l)) {
        if (FORGE_LOOK[k]) out[FORGE_LOOK[k][0]] = FORGE_LOOK[k][1](v);
        else if (k in COAT_LOOK) out[k] = v;
    }
    return out;
}

export function coatUniforms(manifestLook, ...looks) {

    const look = Object.assign({}, COAT_LOOK, lookFromForge(manifestLook), ...looks.filter(Boolean));
    const CU = { look };
    for (const [k, v] of Object.entries(look)) {
        if (BUILD_KEYS.includes(k)) continue;
        if (k === 'layerTone' && v && typeof v === 'object' && !Array.isArray(v)) {

            CU.layerToneBy = Object.fromEntries(Object.entries(v).map(([n, c]) => [n, THREE.uniform(toColor(c))]));
            CU[k] = THREE.uniform(new THREE.Color(1, 1, 1));
            continue;
        }
        if (VEC3_KEYS.includes(k)) {
            CU[k] = k === 'windDir' ? THREE.uniform(new THREE.Vector3().fromArray(v).normalize())
                : THREE.uniform(toColor(v));
        } else if (typeof v === 'number') {
            CU[k] = THREE.uniform(v);
        }
    }

    CU.rankCut = THREE.uniform(1e6);
    CU.boxNear = THREE.uniform(1.0);
    CU.widthScale = THREE.uniform(1.0);
    CU.layerW = THREE.uniform(look.layerNear);

    CU.closeW = THREE.uniform(0.0);

    CU.farW = THREE.uniform(0.0);

    CU.finW = THREE.uniform(0.0);

    CU.hostTake = THREE.uniform(1.0);
    CU.windLocal = THREE.uniform(new THREE.Vector3(1, 0, 0));

    CU.frame = THREE.uniform(0.0);
    CU.set = (l = {}) => {
        for (const [k, v] of Object.entries(l)) {
            if (!(k in CU) || v == null || BUILD_KEYS.includes(k)) continue;
            look[k] = v;
            if (k === 'layerTone' && typeof v === 'object' && !Array.isArray(v)) {

                for (const [n, c] of Object.entries(v)) CU.layerToneBy?.[n]?.value.copy(toColor(c));
                continue;
            }
            if (k === 'windDir') CU[k].value.fromArray(v).normalize();
            else if (VEC3_KEYS.includes(k)) CU[k].value.copy(toColor(v));
            else CU[k].value = v;
        }
        for (const f of CU.told) f();
    };
    CU.told = new Set();
    return CU;
}

function hashes(rnd) {
    const { fract, sin } = THREE;
    return [
        fract(sin(rnd.mul(91.7).add(17.3)).mul(43758.5453)),
        fract(sin(rnd.mul(173.3).add(41.1)).mul(24634.6345)),
        fract(sin(rnd.mul(269.5).add(11.7)).mul(56445.2341)),
    ];
}

function lockOf(q, v, along, soft, odd, bend, on, near) {
    const { float, fract, sin, cos, smoothstep, mix } = THREE, w = on.mul(near), die = (i, a, b, c) => fract(sin(i.mul(a).add(b)).mul(c));
    const a = q.add(sin(q.mul(2.1).add(0.5)).mul(0.36)).add(sin(q.mul(5.3).add(1.1)).mul(0.11)).add(sin(v.mul(0.037).add(q.mul(0.6))).mul(0.30)).toVar(), i = a.floor().toVar(), f = a.sub(i);
    const d1 = die(i, 12.9898, 1.7, 437.585).toVar(), d2 = die(i, 78.233, 4.1, 917.31).toVar(), p = v.div(along.mul(d1.add(0.6))).add(d2).add(sin(v.div(along).mul(d2.mul(2.6).add(2.1)).add(d1.mul(17.0))).mul(odd)).mul(2 * Math.PI).toVar();
    return { slope: cos(p).mul(bend).mul(w), height: sin(p).mul(bend).mul(w), one: d1.mul(2.0).sub(1.0).mul(w), two: d2.mul(2.0).sub(1.0).mul(w), edge: mix(soft, float(1).sub(smoothstep(0.0, soft, f.min(f.oneMinus()))), near).mul(on) };
}

const F0_HAIR = ((1 - 1.55) / (1 + 1.55)) ** 2;
const INV_SQRT_2PI = 1 / Math.sqrt(2 * Math.PI);

function hairF(c) {
    return THREE.float(F0_HAIR).add(THREE.float(1 - F0_HAIR).mul(THREE.float(1).sub(c).clamp(0, 1).pow(5)));
}

function hairG(B, x) {
    return x.mul(x).mul(-0.5).div(B.mul(B)).exp().mul(INV_SQRT_2PI).div(B);
}

function velvetDirect(N, V, L, rough, model = null) {

    const { float } = THREE;
    const nl = N.dot(L).clamp(0, 1), nv = N.dot(V).clamp(1e-3, 1);
    const lv = L.add(V);
    const nh = N.dot(lv.div(lv.length().max(1e-4))).clamp(0, 1);
    const a = rough.mul(rough).max(0.01);
    const inv = float(1).div(a);
    const sin2 = float(1).sub(nh.mul(nh)).max(0.0078125);
    let D = float(2).add(inv).mul(sin2.pow(inv.mul(0.5))).mul(1 / (2 * Math.PI));
    if (model) {

        const cot2 = nh.mul(nh).div(sin2);
        const Da = float(1).add(cot2.div(a.mul(a)).negate().exp().mul(4.0).div(sin2.mul(sin2)))
            .div(float(1).add(a.mul(a).mul(4.0)).mul(Math.PI));
        D = THREE.mix(D, Da, model.clamp(0, 1));
    }
    const vis = float(1).div(nl.add(nv).sub(nl.mul(nv)).max(1e-3).mul(4.0));
    return D.mul(vis).mul(nl);
}

function velvetAlbedo(N, V, rough) {
    const { float } = THREE;
    const nv = N.dot(V).clamp(1e-3, 1);
    const r2 = rough.mul(rough), rInv = rough.add(0.1).reciprocal();
    const a = float(-1.9362).add(rough.mul(1.0678)).add(r2.mul(0.4573)).sub(rInv.mul(0.8469));
    const b = float(-0.6014).add(rough.mul(0.5538)).sub(r2.mul(0.4670)).sub(rInv.mul(0.1255));
    return a.mul(nv).add(b).exp().clamp(0, 1);
}

function liftNormal(N, V, floor) {
    const { float } = THREE;
    const nv = N.dot(V);
    const side = N.sub(V.mul(nv)).add(N.mul(1e-4)).normalize();
    const lifted = side.mul(float(1).sub(floor.mul(floor)).max(0.0).sqrt()).add(V.mul(floor));
    return THREE.select(nv.lessThan(floor), lifted, N);
}

const SKULL = { at: [0, 0.1106, 0.012], r: [0.0806, 0.0876, 0.105] };

const FACE_COATS = { brows: { n: [-0.30, 0.02], over: [-0.10, 0.12] }, lashes: { n: [-0.60, -0.15], over: [-0.38, -0.08] }, beard: { n: [-0.35, 0.02] } };
function skullUnder(man) {
    const face = FACE_COATS[man.part];
    if (face) {
        const n = THREE.normalViewGeometry.normalize(); if (!face.over) return { n, face };
        const { attribute, vec3 } = THREE, out = vec3(THREE.positionGeometry.x.mul(13), 0.25, 1).normalize(), a = attribute('normal', 'vec3').normalize(), t0 = attribute('tangent', 'vec4').xyz, t = t0.sub(a.mul(a.dot(t0))).normalize();
        const way = vec3(out.dot(a), out.dot(t), out.dot(a.cross(t))).toVarying('v_coatBrow'), tv0 = THREE.tangentView, tv = tv0.sub(n.mul(n.dot(tv0))).normalize();
        return { n, face, brow: n.mul(way.x).add(tv.mul(way.y)).add(n.cross(tv).mul(way.z)).normalize() };
    }
    if (man.form?.cap === undefined || !String(man.style ?? '').startsWith('human_')) return null;
    const { attribute, vec3, vec4 } = THREE;
    const r = vec3(...SKULL.r), p = THREE.positionGeometry.sub(vec3(...SKULL.at)).div(r), out = p.div(r).normalize();
    const n = attribute('normal', 'vec3').normalize(), t0 = attribute('tangent', 'vec4').xyz, t = t0.sub(n.mul(n.dot(t0))).normalize();
    const way = vec4(out.dot(n), out.dot(t), out.dot(n.cross(t)), THREE.smoothstep(1.10, 1.35, p.length()).oneMinus()).toVarying('v_coatSkull');
    const nv = THREE.normalViewGeometry.normalize(), tv0 = THREE.tangentView, tv = tv0.sub(nv.mul(nv.dot(tv0))).normalize();
    return { n: nv.mul(way.x).add(tv.mul(way.y)).add(nv.cross(tv).mul(way.z)).normalize(), lies: way.w.clamp(0, 1) };
}

const coatLightingModelClass = () => class CoatLightingModel extends THREE.PhysicalLightingModel {
    constructor(material) {
        super(false, false, false, false, false, false);
        this.coat = material.coatNodes;
    }

    direct({ lightDirection: L, lightColor: lightColorIn, lightNode, reflectedLight }, builder) {
        const { float, vec3, max, min, mix, smoothstep, sqrt, exp, pow, dot } = THREE;
        const c = this.coat;

        let lightColor = lightColorIn, dOccNear = null;
        if (c.shadowNear && lightNode?.baseColorNode) {
            dOccNear = coatOccluderDistance(lightNode.light, builder);
            if (dOccNear) {
                lightColor = mix(lightNode.baseColorNode, lightColorIn,
                    smoothstep(c.shadowNear, c.shadowNear.mul(2.0), dOccNear));
            }
        }
        const albedo = THREE.diffuseColor.rgb;
        const N = THREE.normalViewGeometry.normalize();
        const V = THREE.positionViewDirection.normalize();
        const T = c.T.negate();
        const nl = N.dot(L).clamp(-1, 1);
        if (c.shortCut) {

            const compact=c.shortCut;
            const direct=mix(lightColor,lightColorIn,compact.mul(.46));
            const under=smoothstep(.05,.86,nl).oneMinus();
            lightColor=direct.mul(under.mul(compact).mul(.76).oneMinus());
        }

        const nld = c.Nd ? c.Nd.dot(L).clamp(-1, 1) : nl;
        const w = c.wrap, k = c.wrapMix;
        const D = nld.clamp(0, 1);
        const W = nld.add(w).div(float(1).add(w)).clamp(0, 1);
        const Dwrap = mix(D, W, k).div(float(1).add(k.mul(w)));
        const sinL = dot(T, L).clamp(-1, 1), sinV = dot(T, V).clamp(-1, 1);

        const free = c.free ?? float(0.0);
        const kk = sqrt(float(1).sub(sinL.mul(sinL)).max(0)).mul(c.kkGain ?? 0.55);
        const Dfur = mix(Dwrap, kk, free);

        const ue = c.ue ?? null;
        const vis0 = mix(smoothstep(-0.25, 0.30, nl), float(1), free);
        const visTT0 = mix(smoothstep(-0.65, 0.05, nl), float(1), free);
        let vis = ue ? mix(vis0, float(1), ue) : vis0;
        let visTT = ue ? mix(visTT0, float(1), ue) : visTT0;

        if (c.skull?.face) {
            const { n: own, over } = c.skull.face; let open = smoothstep(own[0], own[1], c.skull.n.dot(L)); if (over) open = open.mul(smoothstep(over[0], over[1], c.skull.brow.dot(L)));
            visTT = visTT.mul(open); vis = vis.mul(open);
        } else if (c.skull) {
            const sl = c.skull.n.dot(L), sv = c.skull.n.dot(V).max(0), in_ = sl.max(0);
            const soft = mix(float(1), smoothstep(-0.15, 0.75, sl), c.skull.lies);
            visTT = visTT.mul(mix(float(1), in_.div(in_.add(sv).add(0.03)), c.skull.lies)).mul(soft);
            vis = vis.mul(soft);
        }
        let body = albedo.mul(Dfur).mul(1 / Math.PI).mul(c.shadowH).mul(c.ndComp ?? float(1.0));
        if (ue) body = body.mul(float(1).sub(ue));

        const kd = float(1).sub(sinL.abs());
        const Nf = V.sub(T.mul(sinV)).normalize();
        const NoLf = Nf.dot(L).add(1).div(4).clamp(0, 1);
        let scat = sqrt(albedo.max(0)).mul(mix(NoLf, kd, 0.33)).mul(1 / Math.PI).mul(c.scatterW).mul(vis);

        if (c.scatterTint && lightNode?.baseColorNode) {
            const lumW = vec3(0.2126, 0.7152, 0.0722);
            const sh = dot(lightColor, lumW).div(dot(lightNode.baseColorNode, lumW).max(1e-6)).clamp(0, 1);
            const lumA = dot(albedo, lumW).max(1e-4);
            const tintS = pow(albedo.max(1e-5).div(lumA), vec3(float(1).sub(sh)));
            scat = scat.mul(mix(vec3(1.0), tintS, c.scatterTint));
        }

        if (c.ms) scat = scat.add(pow(albedo.max(1e-5), vec3(c.ms.p)).mul(c.ms.gain).mul(c.light).mul(mix(NoLf, kd, 0.33))
            .mul(1 / Math.PI).mul(vis));

        if (c.depthLit) scat = scat.mul(c.depthLit);

        if (c.trans && lightNode?.baseColorNode) {
            const lumT = vec3(0.2126, 0.7152, 0.0722);
            const shT = dot(lightColor, lumT).div(dot(lightNode.baseColorNode, lumT).max(1e-6)).clamp(0, 1);
            const aF = pow(albedo.max(1e-5), vec3(c.trans.p)).mul(c.trans.k).mul(c.light).clamp(0, 0.95);
            const dOcc = dOccNear ?? coatOccluderDistance(lightNode.light, builder);
            let lit = vec3(shT);
            if (dOcc) {
                const ell = aF.mul(c.trans.len).max(1e-5);
                const Tr = exp(dOcc.max(1e-3).negate().div(ell))
                    .mul(float(1).sub(smoothstep(c.trans.max.mul(0.55), c.trans.max, dOcc)))
                    .mul(smoothstep(0.0, c.trans.gate, shT));
                lit = mix(Tr, vec3(1.0), shT);
            }
            reflectedLight.directDiffuse.addAssign(lightColor.mul(body.mul(float(1).sub(c.scatterW)))
                .add(lightNode.baseColorNode.mul(lit).mul(scat)));
        } else {
            reflectedLight.directDiffuse.addAssign(lightColor.mul(body.mul(float(1).sub(c.scatterW)).add(scat)));
        }

        const cosL = sqrt(float(1).sub(sinL.mul(sinL)).max(0));
        const cosV = sqrt(float(1).sub(sinV.mul(sinV)).max(0));
        const cosThetaD = sqrt(cosV.mul(cosL).add(sinV.mul(sinL)).mul(0.5).add(0.5).clamp(1e-3, 1));
        const Lp = L.sub(T.mul(sinL)), Vp = V.sub(T.mul(sinV));
        const cosPhi = dot(Lp, Vp).div(sqrt(dot(Lp, Lp).mul(dot(Vp, Vp)).add(1e-4)));
        const cosHalfPhi = sqrt(cosPhi.mul(0.5).add(0.5).clamp(0, 1));
        const VoL = dot(V, L);
        const r2 = c.rough.mul(c.rough).max(0.0025);
        const sumSin = sinL.add(sinV);

        const aR = c.shift.mul(-2.0);
        const sa = aR.sin(), ca = aR.cos();
        const shiftR = sa.mul(2.0).mul(ca.mul(cosHalfPhi).mul(cosV).add(sa.mul(sinV)));

        const lumD = dot(albedo, vec3(0.2126, 0.7152, 0.0722));
        const darkW = c.dark ? float(1).sub(smoothstep(0.012, 0.07, lumD)) : float(0.0);
        const r2R = c.dark ? r2.mul(mix(float(1), c.dark.width.mul(c.dark.width), darkW)).max(0.0016) : r2;
        const matteK = c.matte ? float(1).sub(c.matte.mul(c.matteFace).clamp(0, 1)) : float(1.0);
        const Mr = hairG(r2R.mul(Math.SQRT2).mul(cosHalfPhi).max(0.02), sumSin.sub(shiftR));
        const Rl0 = Mr.mul(cosHalfPhi.mul(0.25)).mul(hairF(sqrt(VoL.mul(0.5).add(0.5).clamp(0, 1))))
            .mul(c.specular.mul(2.0)).mul(mix(float(1), c.backlit, VoL.negate().clamp(0, 1)))
            .mul(c.dark ? mix(float(1), c.dark.gain, darkW) : float(1.0)).mul(matteK)
            .mul(c.specK ?? float(1.0));

        const Rl = c.lampR ? Rl0.mul(mix(float(1), c.lampR, smoothstep(-0.62, -0.20, VoL))) : Rl0;

        const nPrime = float(1.19).div(cosThetaD).add(cosThetaD.mul(0.36));
        const a = float(1).div(nPrime);
        const hh = cosHalfPhi.mul(float(1).add(a.mul(float(0.6).sub(cosPhi.mul(0.8)))));
        const fTT = hairF(cosThetaD.mul(sqrt(float(1).sub(hh.mul(hh)).max(0))));
        const Mtt = hairG(r2.mul(0.5).max(0.02), sumSin.sub(c.shift));

        const Ttt = pow(albedo.max(1e-4), vec3(sqrt(float(1).sub(hh.mul(a).pow(2)).max(0)).mul(0.5).div(cosThetaD).mul(c.ttBundle ?? float(1.0))));
        const TT = Ttt.mul(Mtt.mul(exp(cosPhi.mul(-3.65).sub(3.98))).mul(float(1).sub(fTT).pow(2)))
            .mul(c.backlit).mul(c.ttMask);

        const fTRT = hairF(cosThetaD.mul(0.5));
        const Mtrt = hairG(r2.mul(2.0), sumSin.sub(c.shift.mul(4.0)));
        const Ttrt = pow(albedo.max(1e-4), vec3(float(0.8).div(cosThetaD)));
        const TRT = Ttrt.mul(Mtrt.mul(exp(cosPhi.mul(17.0).sub(16.78))).mul(float(1).sub(fTRT).pow(2).mul(fTRT)))
            .mul(c.trt ?? float(1.0));

        const hue = albedo.div(max(albedo.x, max(albedo.y, albedo.z)).max(1e-4));
        const lum = dot(albedo, vec3(0.2126, 0.7152, 0.0722));
        const lightW = smoothstep(0.012, 0.07, lum), hueR = c.rHue ? pow(hue.max(1e-4), vec3(c.rHue)) : hue, tintW = c.rTintDark ? mix(lightW, float(1.0), c.rTintDark) : lightW;

        const Rcol0 = c.rTint ? mix(vec3(1.0), hueR, c.glintW
            ? c.rTint.clamp(0, 1).mul(tintW).mul(float(1).sub(c.glintW)) : c.rTint.clamp(0, 1).mul(tintW)) : vec3(1.0);

        const Rcol = c.dark ? mix(Rcol0, vec3(0.82, 0.90, 1.0), c.dark.cool.mul(darkW)) : Rcol0;

        const trtW = c.rTint ? mix(float(1.0), c.trt ?? float(1.0), lightW).div((c.trt ?? float(1.0)).max(1e-3)) : float(1.0);
        const spec = Rcol.mul(Rl).add(TRT.mul(trtW).mul(matteK)).mul(vis).mul(c.shadowH.sqrt()).add(TT.mul(visTT));
        reflectedLight.directSpecular.addAssign(lightColor.mul(max(spec, vec3(0.0))));
        if (c.lampPale) reflectedLight.directSpecular.addAssign(vec3(min(lightColor.x, min(lightColor.y, lightColor.z))).sub(lightColor).mul(c.lampPale).mul(Rcol).mul(Rl.mul(vis).mul(c.shadowH.sqrt())));

        if (c.velvet) {
            const sc = mix(albedo, vec3(1.0), c.velvet.tint).mul(c.velvet.gain);
            reflectedLight.directSpecular.addAssign(lightColor.mul(sc).mul(velvetDirect(N, V, L, c.velvet.rough, c.velvet.model)));
        }
    }

    indirectSpecular(builder) {

        const { radiance, iblIrradiance, reflectedLight } = builder.context;
        const c = this.coat;
        let envR = radiance.mul(c.specular.mul(2.0 * F0_HAIR)).mul(c.envSpec ?? THREE.float(1.0));

        if (c.dark) {
            const lumD = THREE.dot(THREE.diffuseColor.rgb, THREE.vec3(0.2126, 0.7152, 0.0722));
            envR = envR.mul(THREE.mix(THREE.float(1), c.dark.env, THREE.float(1).sub(THREE.smoothstep(0.012, 0.07, lumD))));
        }
        if (c.matte) envR = envR.mul(THREE.float(1).sub(c.matte.mul(c.matteFace).clamp(0, 1)));
        let envD = THREE.diffuseColor.rgb.mul(iblIrradiance.mul((1 - F0_HAIR) / Math.PI));

        if (c.envHair) {
            const { float, vec3, sqrt, exp, pow, dot, min } = THREE;
            const albedo = THREE.diffuseColor.rgb;
            const V = THREE.positionViewDirection.normalize();
            const T = c.T.negate();
            const sinV = dot(T, V).clamp(-1, 1);
            const cosV = sqrt(float(1).sub(sinV.mul(sinV)).max(0));

            const cosThetaD = sqrt(cosV.mul(0.5).add(0.5).clamp(1e-3, 1));
            const area = 0.2;
            const r2 = c.rough.mul(c.rough).max(0.0025);
            const aR = c.shift.mul(-2.0), sa = aR.sin(), ca = aR.cos();
            const shiftR = sa.mul(2.0).mul(ca.mul(cosV).add(sa.mul(sinV)));
            const Rl = hairG(r2.add(area).mul(Math.SQRT2), sinV.sub(shiftR)).mul(0.25)
                .mul(hairF(sqrt(cosV.mul(0.5).add(0.5).clamp(0, 1)))).mul(c.specular.mul(2.0)).mul(c.specKEnv ?? c.specK ?? float(1.0));
            const fTRT = hairF(cosThetaD.mul(0.5));
            const TRT = pow(albedo.max(1e-4), vec3(float(0.8).div(cosThetaD)))
                .mul(hairG(r2.mul(2.0).add(area), sinV.sub(c.shift.mul(4.0))).mul(Math.exp(17.0 - 16.78))
                    .mul(float(1).sub(fTRT).pow(2).mul(fTRT))).mul(c.trt ?? float(1.0));

            let KK = sqrt(albedo.max(0)).mul(1 / Math.PI).mul(0.5 + (1 - 0.5) * 0.33).mul(c.scatterW);

            if (c.ms) KK = KK.add(pow(albedo.max(1e-5), vec3(c.ms.p)).mul(c.ms.gain).mul(c.light).mul(1 / Math.PI)
                .mul(0.5 + (1 - 0.5) * 0.33));

            const RlD = c.dark ? Rl.mul(THREE.mix(float(1), c.dark.env,
                float(1).sub(THREE.smoothstep(0.012, 0.07, dot(albedo, vec3(0.2126, 0.7152, 0.0722)))))) : Rl;
            const Xs = vec3(RlD).add(TRT).add(KK).mul(2 * Math.PI);
            const X = c.ms ? Xs.div(THREE.max(float(1.0), THREE.max(Xs.x, THREE.max(Xs.y, Xs.z)))) : min(vec3(1.0), Xs);
            const envU = iblIrradiance.mul(1 / Math.PI).mul(X);
            envR = envR.mul(float(1).sub(c.envHair));
            envD = THREE.mix(envD, envU, c.envHair);
        }
        reflectedLight.indirectSpecular.addAssign(envR);
        if (c.shortCut) {

            const view=THREE.normalViewGeometry.normalize().dot(THREE.positionViewDirection).abs();
            const skim=THREE.smoothstep(.61,.98,view).oneMinus();
            const vis=c.shortCut.mul(skim.mul(.54).add(.07)).oneMinus();
            envR=envR.mul(vis);
            envD=envD.mul(vis);
        }
        reflectedLight.indirectDiffuse.addAssign(envD);

        if (c.velvet) {
            const N = THREE.normalViewGeometry.normalize(), V = THREE.positionViewDirection.normalize();
            const sc = THREE.mix(THREE.diffuseColor.rgb, THREE.vec3(1.0), c.velvet.tint).mul(c.velvet.gain);
            reflectedLight.indirectSpecular.addAssign(iblIrradiance.mul(1 / Math.PI).mul(sc).mul(velvetAlbedo(N, V, c.velvet.rough)));
        }
    }
};

const coatNodeMaterialClass = (CoatLightingModel) => class CoatNodeMaterial extends THREE.MeshStandardNodeMaterial {
    static get type() { return 'CoatNodeMaterial'; }
    setupLightingModel() { return new CoatLightingModel(this); }
};

let COAT_CLASSES = null;
export function coatClasses() {

    if (!COAT_CLASSES) {
        const CoatLightingModel = coatLightingModelClass();
        COAT_CLASSES = { CoatLightingModel, CoatNodeMaterial: coatNodeMaterialClass(CoatLightingModel) };
    }
    return COAT_CLASSES;
}

const lineHalf = (lines, h, thick, CU) => THREE.float(Number(lines.half_mm) * 1e-3).mul(thick).mul(CU.covGain).mul(CU.widthScale)
    .mul(THREE.mix(THREE.float(0.8), THREE.float(1.0), THREE.smoothstep(0.0, 0.1, h)).mul(THREE.float(1.0).sub(h.clamp(0, 1).pow(2.6).mul(0.88))));
const LINE_POINT = 0.62;

const lineRun = (CU) => (CU.lineRun ??= THREE.varyingProperty('vec2', 'lashRun'));
export function coatAttributeNames(geometry) {

    const pick = (...n) => n.find((x) => geometry?.getAttribute?.(x)) || n[0];
    return {
        furData: pick('_furdata', 'furData', '_FURDATA'),
        rootData: pick('_rootdata', 'rootData', '_ROOTDATA'),
        furCenter: pick('_furcenter', 'furCenter', '_FURCENTER'),
    };
}

export function vertexBufferCount(geometry) {

    const seen = new Set();
    for (const a of Object.values(geometry.attributes)) seen.add(a.isInterleavedBufferAttribute ? a.data : a);
    return seen.size;
}

const _coverageR8 = new WeakMap();
function coverageR8(tex) {

    const img = tex?.image;
    if (!tex?.isDataTexture || !img?.data || img.data.length !== img.width * img.height * 4) return tex;
    const built = _coverageR8.get(tex);
    if (built) return built;
    const w = img.width, h = img.height;
    const r = new Uint8Array(w * h);
    for (let i = 0; i < w * h; i++) r[i] = img.data[4 * i];
    const levels = [{ data: r, width: w, height: h }];
    let sw = w, sh = h, src = r;
    while (sw > 1 || sh > 1) {
        const dw = Math.max(1, sw >> 1), dh = Math.max(1, sh >> 1);
        const dst = new Uint8Array(dw * dh);
        for (let y = 0; y < dh; y++) {
            const y0 = Math.min(sh - 1, 2 * y) * sw, y1 = Math.min(sh - 1, 2 * y + 1) * sw;
            for (let x = 0; x < dw; x++) {
                const x0 = Math.min(sw - 1, 2 * x), x1 = Math.min(sw - 1, 2 * x + 1);
                dst[y * dw + x] = (src[y0 + x0] + src[y0 + x1] + src[y1 + x0] + src[y1 + x1] + 2) >> 2;
            }
        }
        levels.push({ data: dst, width: dw, height: dh });
        sw = dw; sh = dh; src = dst;
    }
    const t = new THREE.DataTexture(r, w, h, THREE.RedFormat, THREE.UnsignedByteType);
    t.mipmaps = levels;
    t.generateMipmaps = false;
    t.minFilter = THREE.LinearMipmapLinearFilter;
    t.magFilter = THREE.LinearFilter;
    t.anisotropy = Math.max(8, tex.anisotropy || 1);
    t.wrapS = tex.wrapS; t.wrapT = tex.wrapT;
    t.flipY = false;
    t.colorSpace = THREE.NoColorSpace;
    t.name = `${tex.name || 'coverage'}_r8`;
    t.needsUpdate = true;
    _coverageR8.set(tex, t);
    return t;
}

function rootColour(base, U, rootUV, rootLod, opts, zoneLod = rootLod) {

    const { texture, vec4 } = THREE;
    let col = texture(base.map, rootUV).level(rootLod).rgb;
    const masks = base.thicknessMap ? texture(base.thicknessMap, rootUV).level(zoneLod) : vec4(0.0, 0.0, 0.0, 0.5);
    const disp = base.emissiveMap ? texture(base.emissiveMap, rootUV).level(zoneLod) : vec4(0.0, 0.0, 0.0, 0.5);
    if (opts.remap) col = opts.remap(col, { masks, display: disp });
    if (U?.tint) col = col.mul(U.tint);
    if (opts.display && U) {

        const pg = THREE.positionGeometry || THREE.positionLocal;
        if (opts.display.masks) col = opts.display.masks(col, U, disp);
        if (opts.display.clouds && U.clouds) col = opts.display.clouds(col, U, disp, masks, pg).col;
    }
    return col;
}

function whiteHair(id, rnd, grey) {
    const { float, fract, smoothstep, mix, min, max, step } = THREE, early = min(float(1), grey.mul(4)), share = mix(max(float(0), grey.sub(early.mul(0.18)).div(0.82)), early, smoothstep(0.50, 0.65, id)), turn = min(float(0.12), min(share, share.oneMinus())).add(1e-4);
    return smoothstep(share.sub(turn), share.add(turn), fract(id.mul(2.3).add(rnd.mul(7.31))).mul(2.0).sub(1.0).abs()).oneMinus().mul(step(1e-4, grey));
}
let _coatDepthCopy = null;
function coatDepthCopy() {
    if (!_coatDepthCopy) _coatDepthCopy = THREE.viewportDepthTexture(THREE.screenUV, null, new THREE.DepthTexture());
    return _coatDepthCopy;
}

let _coatStill = null;
function fixedTable(values, type) {
    const n = THREE.uniformArray(values, type);
    n.setGroup(_coatStill ??= THREE.uniformGroup('object', 1, 'none'));
    n.updateType = 'none';
    return n;
}

let _CoatSampleMaskNode = null;
function coatSampleMask(isOut) {
    if (!_CoatSampleMaskNode) {
        _CoatSampleMaskNode = class CoatSampleMaskNode extends THREE.Node {
            static get type() { return 'CoatSampleMaskNode'; }
            constructor(out) { super('uint'); this.isOut = out; }
            generate(builder) {
                return this.isOut ? 'output.' + builder.getBuiltin('sample_mask', 'coatSampleOut', 'u32', 'output')
                    : builder.getBuiltin('sample_mask', 'coatSampleIn', 'u32');
            }
        };
    }
    return THREE.nodeObject(new _CoatSampleMaskNode(!!isOut));
}

const CAP_WINS = 0.0025;
function coatWinnerLose(builder, m, pdoZ, eps, CU, cs = null) {
    if (builder.material !== m) return null;
    const copy = coatDepthCopy();
    let n = 1;
    try {
        n = builder.renderer?.backend?.utils?.getTextureSampleData?.(copy.value)?.primarySamples ?? 1;
    } catch (_) {
        n = 1;
    }
    const notAO = CU.aoPass.lessThan(0.5);
    if (!(n > 1)) {
        const stored = THREE.perspectiveDepthToViewZ(copy, THREE.cameraNear, THREE.cameraFar);
        return stored.sub(pdoZ).abs().greaterThan(eps).and(notAO);
    }
    const cov = coatSampleMask(false);
    let won = THREE.uint(0);
    for (let s = 0; s < n; s++) {

        const st = THREE.perspectiveDepthToViewZ(copy.level(THREE.int(s)), THREE.cameraNear, THREE.cameraFar);
        won = won.bitOr(THREE.select(st.sub(pdoZ).abs().lessThanEqual(eps), THREE.uint(1 << s), THREE.uint(0)));
    }
    const mask = (cs ? won.bitAnd(cov).bitAnd(cs.mask) : won.bitAnd(cov)).toVar();
    coatSampleMask(true).assign(THREE.select(notAO, mask, cov));
    return mask.equal(THREE.uint(0)).and(notAO);
}

function coatCoverageSamples(builder, materials, frac, thrD, rnd, CU, nClip, levels = 4) {
    if (!materials.includes(builder.material)) return null;
    let samples = 1;
    try {

        const r = builder.renderer, rt = r?.getRenderTarget?.();
        samples = (rt ? rt.samples : r?.currentSamples) || 1;
    } catch (_) {
        samples = 1;
    }
    if (samples !== 4) return null;
    const { float, uint, vec2, fract, select } = THREE;
    const step = 4 / levels;
    const n = select(CU.dither.greaterThan(0.5), frac.mul(levels).add(thrD).floor().clamp(0.0, levels).mul(step), nClip).toVar();
    const pix = THREE.screenCoordinate.xy.floor().add(vec2(rnd.mul(389.0).floor(), rnd.mul(631.0).floor()));
    const ign = fract(float(52.9829189).mul(fract(pix.x.mul(0.06711056).add(pix.y.mul(0.00583715)))));
    const q = fract(ign.add(fract(CU.frame.mul(0.25)).mul(CU.ditherWalk))).mul(4.0).floor();

    const one = select(q.lessThan(0.5), uint(1), select(q.lessThan(1.5), uint(8), select(q.lessThan(2.5), uint(2), uint(4))));
    const two = select(fract(q.mul(0.5)).lessThan(0.25), uint(9), uint(6));
    const mask = select(n.lessThan(0.5), uint(0), select(n.lessThan(1.5), one, select(n.lessThan(2.5), two,
        select(n.lessThan(3.5), one.bitXor(uint(15)), uint(15))))).toVar();
    return { mask, none: n.lessThan(0.5) };
}

const _coatShadowStandIn = new WeakMap();
function coatOccluderDistance(light, builder) {
    const sh = light?.shadow;
    if (!light?.isDirectionalLight || !light.castShadow || !sh?.camera?.isOrthographicCamera) return null;
    let ph = _coatShadowStandIn.get(light);
    if (!ph) {
        const rt = new THREE.RenderTarget(1, 1, { depthBuffer: true });
        rt.depthTexture = new THREE.DepthTexture(1, 1);
        ph = rt.depthTexture;
        _coatShadowStandIn.set(light, ph);
    }
    const { vec2, vec4, ivec2 } = THREE;
    const sp = THREE.lightShadowMatrix(light).mul(vec4(THREE.positionWorld, 1.0));
    const c3 = sp.xyz.div(sp.w);
    const size = THREE.reference('mapSize', 'vec2', sh);
    const uv = vec2(c3.x, c3.y.oneMinus()).clamp(0, 1);
    const zOcc = THREE.textureLoad(ph, ivec2(uv.mul(size).floor().min(size.sub(1))));
    zOcc.updateBeforeType = 'object';
    zOcc.updateBefore = function () {
        const t = sh.map?.depthTexture;
        if (t && this.value !== t) this.value = t;
    };
    const near = THREE.reference('near', 'float', sh.camera), far = THREE.reference('far', 'float', sh.camera);
    const dz = builder?.renderer?.reversedDepthBuffer ? zOcc.sub(c3.z) : c3.z.sub(zOcc);
    return dz.mul(far.sub(near)).max(0.0);
}

function tipColour(base, U, tipTex, rootUV, zoneLod, opts) {

    const { texture, vec3, vec4 } = THREE;
    tipTex.colorSpace = THREE.NoColorSpace;
    const tp = texture(tipTex, rootUV).level(zoneLod);
    let col = tp.rgb.max(0.0).pow(vec3(2.2));
    if (opts.remap || (opts.display && U)) {
        const masks = base.thicknessMap ? texture(base.thicknessMap, rootUV).level(zoneLod) : vec4(0.0, 0.0, 0.0, 0.5);
        const disp = base.emissiveMap ? texture(base.emissiveMap, rootUV).level(zoneLod) : vec4(0.0, 0.0, 0.0, 0.5);
        if (opts.remap) col = opts.remap(col, { masks, display: disp });
        if (U?.tint) col = col.mul(U.tint);
        if (opts.display && U) {
            const pg = THREE.positionGeometry || THREE.positionLocal;
            if (opts.display.masks) col = opts.display.masks(col, U, disp);
            if (opts.display.clouds && U.clouds) col = opts.display.clouds(col, U, disp, masks, pg).col;
        }
    } else if (U?.tint) col = col.mul(U.tint);
    return { col, share: tp.a };
}

export function coatMaterial(base, coatSrc, geometry, U, CU, man = {}, opts = {}) {

    const { attribute, texture, uniformArray, float, int, vec2, vec3, vec4, mix, smoothstep, max, dFdx, dFdy } = THREE;
    const names = coatAttributeNames(geometry);
    const fd = attribute(names.furData, 'vec4');
    const rdRaw = attribute(names.rootData, 'vec4');

    const its = (v) => THREE.uniform(Number(v)), capNo = man.form?.cap !== undefined ? its(man.form.cap) : null;
    const onCap = man.form?.flow ? THREE.step(rdRaw.w.mod(256.0).sub(capNo).abs(), float(0.5)) : null;
    const rd = onCap ? vec4(rdRaw.xy, mix(rdRaw.z, float(man.form.flow.mip), onCap), rdRaw.w) : rdRaw;

    const one_ = !(onCap && man.form.own) ? null : (() => { const q = rdRaw.xy.mul(2048.0).add(0.5).floor(); return mix(float(0.5), THREE.fract(THREE.sin(q.x.mul(0.12989).add(q.y.mul(0.78233))).mul(437.585)), THREE.step(1.5, fd.w)); })();
    const rnd = onCap ? mix(fd.x.clamp(0, 1), one_ ?? float(0.5), onCap) : fd.x.clamp(0, 1);
    let h = fd.y.clamp(0, 1);
    let signedSide = fd.z.clamp(-1, 1);
    let side = signedSide.abs();
    let cap = null;
    let patchX = fd.x;
    let boxRun = null;
    let boxShare = null, boxDim = null;
    let boxGleam = null;
    let farther = null;
    let thinEnd = null;
    const flex = man.lash2?.lines ? float(Number(man.lash2.lines.flex)) : fd.w.clamp(0, 1);

    const v5 = (Number(man.atlas?.version) || 0) >= 5;
    const SLOTS = v5 ? 256.0 : 32.0;
    const MATTE = v5 ? 65536.0 : 512.0;
    const matteFlag = THREE.step(MATTE - 0.5, rd.w);

    const rdw0 = rd.w.sub(matteFlag.mul(MATTE));
    const rdw = v5 ? rdw0.add(0.5).floor() : rdw0;
    const rank = rdw.div(SLOTS).floor();
    const tile = rdw.sub(rank.mul(SLOTS));
    const [r1, r2, r3] = hashes(rnd);

    const rndL = CU.look.lockQ > 0 ? rnd.mul(CU.lockQ).floor().add(0.5).div(CU.lockQ) : rnd;
    const [, r2L, r3L] = CU.look.lockQ > 0 ? hashes(rndL) : [r1, r2, r3];
    const cut = CU.look.cut ?? 0.34;
    const lines = man.lash2?.lines && !opts.uvAtlas ? man.lash2.lines : null;

    const atlas = man.atlas && coatSrc?.map ? man.atlas : null;
    let alpha, frac, strandId = r2, depth = float(0.0), depthC = float(0.0), sideways = float(0.0), hStrand = null, lockDensity = null;
    let idWide = null, idLevel = null;
    let lock = null;
    let idSeen = null, seenOne = null;
    let rowV5 = null;
    let flow = null;
    let fracS = null;

    const attrTex = opts.attributes || coatSrc?.emissiveMap || null;
    if (atlas) {
        for (const t of [coatSrc.map, attrTex]) if (t) t.colorSpace = THREE.NoColorSpace;

        const covTex = coatSrc.userData.coatCoverageR8 || (coatSrc.userData.coatCoverageR8 = coverageR8(coatSrc.map));
        const tiles = atlas.tiles.map((r) => new THREE.Vector4(r[0], r[1], r[2], r[3]));
        while (tiles.length < SLOTS) tiles.push(tiles[tiles.length - 1] || new THREE.Vector4(0, 0, 1, 1));
        const rect = fixedTable(tiles, 'vec4').element(int(tile.clamp(0, SLOTS - 1)));

    let atlasH = man.lash2 && man.style==='human_lashes' && !opts.uvAtlas
        ? h.mul(mix(float(.88),float(.92),THREE.step(19.5,tile))) : h;

    if (v5 && man.style==='human_brows' && man.brow2?.shape==='soft_arch' && !opts.uvAtlas) {
        const female=man.brow2.sex==='F';
        const rows=female ? [0.05625, 0.028125, 0.065625, 0.08125, 0.08125, 0.03125, 0.08125, 0.046875, 0.08125, 0.071875, 0.0125, 0.01875, 0.028125, 0.05625, 0.05, 0.065625, 0.03125, 0.0125, 0.05, 0.01875, 0.071875, 0.021875, 0.021875, 0.015625, 0.046875, 0.05, 0.05625, 0.05625, 0.053125, 0.146875, 0.05625, 0.05625, 0.146875, 0.053125, 0.053125, 0.18125, 0.053125, 0.18125, 0.128125, 0.128125] :
            [0.05625, 0.065625, 0.028125, 0.0125, 0.03125, 0.08125, 0.065625, 0.015625, 0.08125, 0.0125, 0.028125, 0.01875, 0.03125, 0.071875, 0.071875, 0.01875, 0.05625, 0.05, 0.046875, 0.08125, 0.021875, 0.05625, 0.08125, 0.021875, 0.05, 0.046875, 0.015625, 0.05, 0.05, 0.05625, 0.146875, 0.05625, 0.05625, 0.053125, 0.18125, 0.146875, 0.18125, 0.053125, 0.128125, 0.053125, 0.128125, 0.053125];
        if(atlas.tiles.length===36+rows.length) {
            const rootBias=fixedTable(rows,'float').element(int(tile.sub(36).clamp(0,rows.length-1)));
            atlasH=h.add(rootBias.mul(smoothstep(0.,.52,h).oneMinus()).mul(smoothstep(35.,36.,tile)));
        }
    }
    const auv = opts.uvAtlas ? THREE.uv() : rect.xy.add(vec2(signedSide.mul(0.5).add(0.5), atlasH).mul(rect.zw));

        const dz = CU.dither.clamp(0, 1);
        const bias = CU.mipBias.add(CU.clipBias.mul(float(1).sub(dz))).add(CU.taaBias.mul(dz));
        const cov = texture(covTex, auv).bias(bias).r;
        frac = cov;
        fracS = cov;

        if (CU.look.covGain !== 1 || CU.look.covPow !== 1 || CU.look.ditherGain !== 1) {
            let gain = CU.covGain;

            if (CU.look.covGainFar >= 0 && CU.look.covGainFar !== CU.look.covGain) {
                const p11 = THREE.cameraProjectionMatrix.element(1).y;
                const pxPerM = THREE.screenSize.y.mul(0.5).mul(p11).div(THREE.positionView.z.negate().max(1e-3));
                gain = mix(CU.covGainFar, CU.covGain, pxPerM.mul(1e-4).clamp(0, 1));

                if(man.style==='human_brows' && man.brow2?.shape==='soft_arch' && !opts.uvAtlas){
                    const held=CU.browPortrait.mul(smoothstep(.065,.225,pxPerM.mul(.0001)));
                    gain=mix(gain,gain.min(1.19),held);
                    gain=gain.mul(CU.browSilver.mul(.17).mul(held).oneMinus());
                }
            }
            frac = gain.mul(frac).max(1e-6).pow(CU.covPow).mul(CU.ditherGain).clamp(0, 1);

            if (CU.look.covLine > 0) {
                const px = THREE.screenSize.y.mul(0.5).mul(THREE.cameraProjectionMatrix.element(1).y).div(THREE.positionView.z.negate().max(1e-3));
                let line = CU.covLine;
                if (man.style === 'human_brows' && man.brow2?.shape === 'soft_arch' && !opts.uvAtlas) line = line.mul(mix(float(1), float(0.83), CU.browPortrait)).mul(CU.browSilver.mul(0.09).oneMinus());
                frac = mix(cov.mul(line).clamp(0, 1), frac, smoothstep(900.0, 2600.0, px));
            }
        }

        if (CU.look.lockShade > 0) {
            lockDensity = texture(covTex, auv).bias(bias.add(CU.lockLevels)).r
                .sub(texture(covTex, auv).bias(bias.add(CU.lockLevels).add(3.0)).r);
        }

        const byRow = Array.isArray(atlas.clip_by_row) && atlas.clip_by_row.length && Array.isArray(atlas.rows);
        const byBand = byRow && Array.isArray(atlas.clip_by_band) && atlas.clip_by_band.length
            && Array.isArray(atlas.clip_by_band[0]?.[0]);
        const nRows = byRow ? atlas.rows.length : 1;
        const nBands = byBand ? atlas.clip_by_band[0][0].length : 1;
        const table = byBand ? atlas.clip_by_band.map((m) => m.flat())
            : byRow ? atlas.clip_by_row : ((atlas.clip && atlas.clip.length) ? atlas.clip.map((c) => [c]) : [[cut]]);
        const nMips = table.length;
        const perRow = byRow ? Math.max(1, Math.round(atlas.tiles.length / nRows)) : 1;

        const rowsV5 = v5 && byRow && Array.isArray(atlas.tile_rows) && atlas.tile_rows.length
            ? fixedTable(Array.from({ length: SLOTS }, (_, i) => Number(atlas.tile_rows[Math.min(i, atlas.tile_rows.length - 1)]) || 0), 'float')
            : null;
        const row = rowsV5 ? rowsV5.element(int(tile.clamp(0, SLOTS - 1))).clamp(0, nRows - 1)
            : byRow ? tile.div(perRow).floor().clamp(0, nRows - 1) : float(0);
        if (rowsV5) rowV5 = row;
        const band = byBand ? atlasH.mul(nBands).floor().min(nBands - 1) : float(0);
        const cell = row.mul(nBands).add(band);
        const sz = atlas.size || [1024, 1024];
        const px = auv.mul(vec2(sz[0], sz[1]));

        const rx = vec2(dFdx(px.x), dFdx(px.y)).length(), ry = vec2(dFdy(px.x), dFdy(px.y)).length();
        const rMax = max(rx, ry).max(1e-6), rMin = THREE.min(rx, ry).max(1e-6);
        const aniso = Math.max(1, covTex.anisotropy || 1);
        const lod = rMax.div(rMax.div(rMin).clamp(1.0, aniso)).log2().add(bias).clamp(0, nMips - 1);
        const clipArr = fixedTable(table.flat().map(Number), 'float');
        const per = nRows * nBands;
        const l0 = lod.floor();
        const l1 = l0.add(1).min(nMips - 1);
        const c0 = clipArr.element(int(l0.mul(per).add(cell)));
        const c1 = clipArr.element(int(l1.mul(per).add(cell)));
        const thr = mix(c0, c1, lod.sub(l0)).max(0.02);
        alpha = cov.mul(float(cut).div(thr));

        if(man.style==='human_lashes' && (man.lash2?.sex==='M'||man.lash2?.sex==='F') && !opts.uvAtlas){
            const longer=man.lash2.sex==='F';
            const px=THREE.cameraProjectionMatrix.element(1).y.mul(THREE.screenSize.y)
                .mul(.00005).div(THREE.positionView.z.negate().max(.0001));
            let tip=THREE.smoothstep(longer?.32:.18,longer?.88:.82,h)
                .mul(THREE.step(19.5,tile).oneMinus()).mul(THREE.smoothstep(.32,1.15,px));

            if(longer && opts.blinkLash){
                const state=opts.blinkLash.now;
                const left=THREE.step(0.,THREE.positionGeometry.x);
                const level=mix(state.w,state.z,left), close=mix(state.y,state.x,left);
                tip=tip.mul(level.mul(close.oneMinus()).oneMinus());
            }
            const filtered=cov.mul(1.22).min(1.);
            frac=mix(frac,filtered,tip.mul(longer?.76:.86));
            alpha=alpha.mul(tip.mul(longer?.185:.22).oneMinus());

            if(opts.blinkLash?.stockFan){
                const shaft=THREE.step(19.5,tile).oneMinus()
                    .mul(THREE.smoothstep(.20,.78,h)).mul(THREE.smoothstep(.13,.47,px));
                frac=mix(frac,cov.mul(.83).min(1.),shaft.mul(.73));
                alpha=alpha.mul(shaft.mul(.23).oneMinus());
            }
        }
        if (atlas.attributes && attrTex) {

            const at = texture(attrTex, auv).bias(CU.look.attrBias ? bias.add(float(CU.look.attrBias)) : bias);

            const dmm = Number(atlas.depth_mm) || 0;
            const dGain = dmm > 0 ? THREE.select(CU.depthRef.greaterThan(0.0), float(dmm).div(CU.depthRef.max(1e-3)), float(1.0))
                : float(1.0);
            depth = float(0.5).sub(at.r).mul(2.0).mul(dGain).clamp(0, 1);

            depthC = (CU.look.depthMean >= 0 ? CU.depthMean : float(Number(atlas.depth_mean) || 0.0)).mul(dGain).clamp(0, 1);
            strandId = at.g;

            if (Number(CU.look.greyOwn) > 0) {
                idLevel = rMax.log2();
                idWide = texture(attrTex, auv).level(idLevel.max(man.style === 'human_crop_side_part' && man.scalp_pack?.opts?.rootPaintBA ? 1.35 : 2.5)).g;
            }
            if (atlas.version === 'depthHeight') {

                depth = float(1).sub(at.r).clamp(0, 1);
                depthC = float(Number(atlas.depth_mean) || 0.0);
                hStrand = at.b;
            } else if (v5) {

                depth = float(1).sub(at.r).mul(dGain).clamp(0, 1);
                depthC = (CU.look.depthMean >= 0 ? CU.depthMean : float(Number(atlas.depth_mean) || 0.0)).mul(dGain).clamp(0, 1);
                hStrand = at.b;

                if (man.form?.cap !== undefined) {
                    const on = THREE.step(capNo.sub(0.5), tile);
                    cap = { on, alpha, frac, fracS };
                    h = mix(h, at.b, on);
                    signedSide = mix(signedSide, float(0), on);
                    side = signedSide.abs();

                    if (onCap) {
                        const F = man.form.flow, R = F.rect, S = vec2(R[2], R[3]), B = man.form.boxes;
                        let q = vec2(fd.x, rdRaw.z), qx = vec2(dFdx(q.x), dFdx(q.y)), qy = vec2(dFdy(q.x), dFdy(q.y));

                        if (B) {
                            const box = THREE.step(fd.w, float(0.5)), k = vec2(F.mm[0], F.mm[1]).div(B.scale), p = q.sub(vec2(B.mid, 0)).mul(k), r2 = p.dot(p).max(0.04), r = r2.sqrt();

                            const own = fd.w.div(B.own), way = THREE.atan(p.y, p.x).div(2 * Math.PI).add(own), lock = way.mul(26.0);
                            const high = THREE.fract(THREE.sin(lock.floor().mod(26.0).mul(12.9898).add(own.mul(78.233))).mul(437.585)), inner = THREE.step(r, high.mul(3.4).add(4.6).sub(lock.fract().mul(2.0).sub(1.0).abs().mul(2.0)));

                            if (B.grow) {
                                const G = B.grow, dark = fd.z.add(1.002).div(4.0).floor(), tooth = way.mul(G.teeth), fine = THREE.fract(THREE.sin(tooth.floor().mod(G.teeth).mul(39.346).add(own.mul(12.9898))).mul(437.585));
                                const from_ = fd.y.mul(256.0).sub(4.0).div(248.0 * 0.90).mul(fd.z.add(1.0).sub(dark.mul(4.0)).mul(8.0)).sub(G.over), u = G.page ? from_ : from_.add(high.sub(0.5).mul(G.uneven[0])).add(fine.sub(0.5).mul(G.uneven[1]));
                                boxShare = { on: box, share: mix(u.div(G.over).add(1.0).max(0.0).mul(G.few), float(1.0).sub(u.negate().exp().mul(float(1.0).sub(G.few))), THREE.step(0.0, u)) };
                                boxDim = mix(float(1.0), float(1.0).sub(dark.div(15.0)), box);
                                if (B.gleam) boxGleam = mix(float(1.0), float(Number(B.gleam)), box);
                            }
                            const wide = B.wide - 0.01, rounds = mix(float(B.rounds), float(B.rounds / 2), inner), turned = way.mul(rounds).fract().mul(2.0).sub(1.0).abs();
                            const step = (d) => vec2(p.x.mul(d.y).sub(p.y.mul(d.x)).div(r2).mul(rounds).mul(wide / Math.PI), p.dot(d).div(r).div(F.mm[1]));

                            const dx = THREE.positionView.dFdx(), dy = THREE.positionView.dFdy(), a = qx.mul(k), b = qy.mul(k), det = a.x.mul(b.y).sub(a.y.mul(b.x)), whole = THREE.select(det.abs().greaterThan(1e-9), det, float(1e-9));
                            boxRun = { on: box, run: dx.mul(p.y.mul(b.x).sub(p.x.mul(b.y))).add(dy.mul(p.x.mul(a.y).sub(p.y.mul(a.x)))).div(whole.mul(r)) };
                            qx = mix(qx, step(a), box);
                            qy = mix(qy, step(b), box);
                            q = mix(q, vec2(turned.mul(wide).add(B.mid - 0.5 * wide), r.div(F.mm[1]).add(own.mul(0.6)).add(inner.mul(0.31))), box);
                            patchX = q.x;
                        }

                        if (man.form.skirts) {
                            const K = man.form.skirts, G = K.grow, on_ = THREE.step(5.5, rdw.div(SLOTS).floor()), a = q.x.mul(F.mm[0] / K.scale), dark = fd.z.add(1.002).div(4.0).floor(), dice = (n) => THREE.fract(THREE.sin(n.floor().mod(997.0).mul(12.9898)).mul(437.585));
                            const from_ = fd.y.mul(256.0).sub(4.0).div(248.0 * 0.90).mul(fd.z.add(1.0).sub(dark.mul(4.0)).mul(8.0)).sub(G.over), u = G.page ? from_ : from_.add(dice(a.div(K.broad_mm)).sub(0.5).mul(G.uneven[0])).add(dice(a.div(K.narrow_mm).add(31.0)).sub(0.5).mul(G.uneven[1]));
                            boxShare = { on: on_, share: mix(u.div(G.over).add(1.0).max(0.0).mul(G.few), float(1.0).sub(u.negate().exp().mul(float(1.0).sub(G.few))), THREE.step(0.0, u)) };
                            boxDim = mix(float(1.0), float(1.0).sub(dark.div(15.0)), on_);
                            if (K.gleam) boxGleam = mix(float(1.0), float(Number(K.gleam)), on_);
                            q = mix(q, vec2(q.x.div(2 * K.wide).fract().mul(2.0).sub(1.0).abs().mul(K.wide - 0.01).add(K.mid - 0.5 * (K.wide - 0.01)), q.y), on_);
                            patchX = q.x;
                        }
                        const gx = qx.mul(S), gy = qy.mul(S);

                        const fine = float(F.fine ?? 0.4), foot = max(gx.mul(vec2(sz[0], sz[1])).length(), gy.mul(vec2(sz[0], sz[1])).length());
                        const puv = vec2(R[0], R[1]).add(q.fract().mul(S));

                        const hairs = texture(covTex, puv).grad(gx.mul(fine), gy.mul(fine)).r, one = texture(attrTex, puv).grad(gx.mul(fine), gy.mul(fine)), rank = F.first ? float(1).sub(smoothstep(its(F.first.high[0]), its(F.first.high[1]), one.r)) : one.g;
                        let share = smoothstep(F.share[0], F.share[1], cov).mul(1.06);
                        if (boxShare) share = mix(share, boxShare.share.mul(1.06), boxShare.on);

                        if (Array.isArray(man.scalp_pack?.opts?.shaved)) thinEnd = mix(float(1), smoothstep(0.30, 0.90, share), on);

                        const left = CU.look.greyZones?.isTexture && !man.form.turn ? float(1).sub(thinShare(CU, rd.xy).mul(1.42).min(0.97)) : null;
                        if (left) share = share.mul(left);
                        let there = hairs.mul(mix(smoothstep(rank.sub(0.04), rank.add(0.04), share), share.min(1.0), smoothstep(5.0, 11.0, foot))), own = one;
                        if (F.first) {

                            const Q = F.first.rect, few = smoothstep(F.first.share[0], F.first.share[1], cov).mul(1.06).mul(left ?? 1);
                            const f1 = texture(attrTex, vec2(Q[0], Q[1]).add(q.mul(vec2(R[2] / Q[2], R[3] / Q[3])).fract().mul(vec2(Q[2], Q[3])))).grad(gx.mul(fine), gy.mul(fine));
                            const thin = f1.r.mul(mix(smoothstep(f1.g.sub(0.05), f1.g.add(0.05), few), few.min(1.0), smoothstep(5.0, 11.0, foot)));
                            own = mix(one, vec4(float(0.45), f1.g.mul(7.0).fract().mul(2.0).sub(1.0).abs(), f1.b, f1.a), THREE.step(there, thin));
                            there = float(1).sub(float(1).sub(there).mul(float(1).sub(thin)));
                        } else if (Number(CU.look.greyOwn) > 0 && geometry.hasAttribute('formEdge')) {

                            const w = smoothstep(0.05, 0.3, CU.grey), far = attribute('formEdge', 'float'), out = smoothstep(1.0, 14.0, far), more = share.max(out.mul(1.06).mul(left ?? 1)), tall = float(1).sub(smoothstep(0.12, 0.68, one.r));
                            there = mix(there, hairs.mul(mix(smoothstep(tall.sub(0.04), tall.add(0.04), more), more.min(1.0), smoothstep(5.0, 11.0, foot))), w);
                        }
                        cap = { on, alpha: there, frac: there.mul(F.gain ?? 1.15).clamp(0, 1), fracS: there };

                        let climb = null;
                        if (F.slope) { const plait = THREE.step(q.x.fract(), float(Number(F.slope))).mul(on); climb = own.b.mul(2.0).sub(1.0).mul(plait); own = vec4(own.r, own.g, mix(own.b, float(0.77), plait), own.a); }
                        if (F.far) farther = smoothstep(6.0, 36.0, foot).mul(on);
                        const asLocks = CU.look.lockWave > 0 && F.mm && !man.form.turn && !man.form.boxes && !man.form.skirts && !man.form.puffs;
                        h = mix(h, own.b, on);
                        hStrand = mix(hStrand, own.b, on);

                        const hairsSeen = max(gx.x.abs(), gy.x.abs()).mul(sz[0]).mul((F.mm?.[0] ?? 75.6) / (R[2] * sz[0]) / 0.088).max(1.0), calm = mix(float(1), hairsSeen.inverseSqrt(), CU.calm.clamp(0, 1));

                        const cardCalm = man.form.drawn ? mix(float(1), THREE.positionView.z.negate().mul(2000.0).div(THREE.screenSize.y.mul(THREE.cameraProjectionMatrix.element(1).y)).div(0.088).max(1.0).inverseSqrt(), CU.calm.clamp(0, 1)) : null;
                        if (asLocks) lock = lockOf(q.x.mul(F.mm[0]).div(CU.lockAcross), q.y.mul(F.mm[1]).add(own.g.sub(0.5).mul(CU.lockFray)), CU.lockAlong, CU.lockSoft, CU.lockOdd, float(1).sub(CU.lockFade.mul(smoothstep(0.35, 0.95, own.b))), on, float(1).sub(smoothstep(22.0, 56.0, hairsSeen)));
                        idSeen = mix(cardCalm ? strandId.sub(0.5).mul(cardCalm).add(0.5) : strandId, own.g.sub(0.5).mul(calm).add(0.5), on);
                        seenOne = cardCalm ? { on: float(1), var: mix(cardCalm, calm, on).pow2().mul(0.0833) } : { on, var: calm.mul(calm).mul(0.0833) };
                        strandId = mix(strandId, own.g, on);
                        const low = float(1).sub(own.r).mul(its(F.deep ?? 0.9)).add(float(1).sub(at.r).mul(its(F.lock ?? 0.35))).mul(dGain).clamp(0, 1);
                        depth = mix(depth, low, on);

                        if (man.form.shade) { const past = float(1.0).sub(fd.w.sub(2.0).div(0.49).clamp(0, 1)); depth = depth.oneMinus().mul(past).oneMinus(); boxDim = boxDim ? boxDim.mul(past.sqrt()) : past.sqrt(); }

                        if (man.form.shade) boxGleam = boxGleam ? boxGleam.mul(depth.oneMinus()) : depth.oneMinus();
                        if (idWide) idWide = man.form.drawn ? idSeen : mix(idWide, idSeen, on);

                        if (F.wave) { const lean = F.cards ? mix(at.a.mul(2.0).sub(1.0).mul(THREE.sign(rect.z)), own.a.mul(2.0).sub(1.0), on) : own.a.mul(2.0).sub(1.0).mul(on); flow = vec2(lean.mul(F.wave), F.rise ? lean.mul(F.rise) : climb ?? float(0)); }
                    }
                }

                if (atlas.flow) {
                    flow = vec2(at.a.mul(255.0).sub(127.5).div(127.5).mul(THREE.sign(rect.z)), at.b.mul(255.0).sub(127.5).div(127.5));
                    hStrand = null;
                }
            } else if ((Number(atlas.version) || 0) >= 3) {

                sideways = at.b.sub(0.5).mul(2.0);
            } else {
                sideways = at.a.sub(0.5).mul(2.0);
                hStrand = at.b;
            }
        }
    } else {
        const rootAlpha = smoothstep(0.04, 0.14, h);
        const widthAlpha = float(1).sub(smoothstep(0.68, 0.98, side));
        const tipAlpha = float(1).sub(smoothstep(0.90, 1.00, h));
        alpha = rootAlpha.mul(widthAlpha).mul(tipAlpha);
        frac = alpha;
        fracS = alpha;
    }
    const fade = (f) => { alpha = alpha.mul(f); frac = frac.mul(f); fracS = fracS.mul(f); };

    if (CU.look.greyZones?.isTexture && !man.form?.turn) fade(THREE.step(thinShare(CU, rd.xy).mul(1.10), rnd.mul(7.77).add(0.13).fract()));

    if (man.form?.cap !== undefined && rowV5 !== null) {
        const own = strandId.mul(0.34);
        fade(mix(float(1), smoothstep(own, own.add(0.07), h), THREE.step(2.5, rowV5)));
    }

    let strandEnds = null;
    if (man.form?.ends !== undefined && rowV5 !== null) {
        const E = man.form.ends, lock = man.form.from === undefined ? null : THREE.step(man.form.from - 0.5, tile), soft = float(E.soft);
        const of = (q) => (lock ? mix(float(q[0]), float(q[1]), lock) : float(q[0]));
        const start = strandId.mul(of(E.root));
        const stop = float(1).sub(strandId.mul(7.13).fract().mul(of(E.tip)));
        strandEnds = mix(float(1), smoothstep(start, start.add(soft), h), THREE.step(1e-4, start)).mul(float(1).sub(smoothstep(stop.sub(soft), stop, h)));
        if (E.cardsOnly && cap) strandEnds = mix(strandEnds, float(1), cap.on);
        fade(strandEnds);
    }

    const pvFin = CU.look.finOnly > 0 || opts.overCloth ? THREE.positionView.toVarying('v_coatPv') : null;
    const cardFacing = (pvFin ? pvFin.dFdx().cross(pvFin.dFdy()).normalize() : THREE.normalFlat)
        .dot(THREE.positionViewDirection).abs().clamp(0, 1);
    fade(mix(float(1), smoothstep(CU.edgeLo, CU.edgeHi, cardFacing), CU.edgeFade));
    if (man.form?.turn) {

        const [e0, e1] = man.form.end ?? [0.24, 0.55];
        const end = THREE.tangentView.normalize().cross(THREE.positionViewDirection.normalize()).length();
        fade(mix(float(1), smoothstep(e0, e1, end), fd.w.sub(1.0).clamp(0, 1).mul(THREE.step(fd.w, 2.5))));
    }

    if (man.style === 'human_crop_side_part' && man.scalp_pack?.opts?.rootPaintBA && !man.form?.drawn) {
        const begin = float(0.48).add(strandId.mul(0.24)).sub(side.mul(side).mul(0.18));
        const ramp = smoothstep(begin, begin.add(0.27), h);
        const taper = float(1).sub(ramp);

        const spine = attribute(names.furCenter,'vec3');

        const grown = man.scalp_pack?.opts?.grown === true;
        const flank = smoothstep(.044,.067,spine.x.abs())
            .mul(float(1).sub(smoothstep(.150,.171,spine.y)))
            .mul(grown ? mix(smoothstep(.079,.094,spine.y), smoothstep(.040,.052,spine.y), smoothstep(.004,.014,spine.z)) : smoothstep(.079,.094,spine.y))
            .mul(float(1).sub(grown ? smoothstep(.076,.090,spine.z) : smoothstep(.044,.071,spine.z)));
        const combEnd = h.add(side.mul(side).mul(.07)).sub(strandId.sub(.5).mul(.21));
        const tip = float(1).sub(smoothstep(.69,.998,combEnd));
        fade(mix(taper.mul(taper),tip,flank));

        if(rowV5!==null){
            const guide=attribute('cropGuide','vec3');

            const frontStep=guide.y.sub(.088).max(0.);
            const limit=frontStep.mul(.135).add(frontStep.pow2().mul(5.2)).add(.03565);
            const templeEdge=smoothstep(.061,.069,guide.x.abs())
                .mul(smoothstep(.077,.086,guide.y))
                .mul(smoothstep(.122,.145,guide.y).oneMinus());
            const outer=guide.z.sub(limit);
            const trace=smoothstep(-.0025,.0031,outer);
            const loose=smoothstep(.0001,.0028,outer);
            const tuft=smoothstep(.12,.56,fracS);
            const through=trace.mul(tuft.mul(-.34).add(.66)).max(loose.mul(.97));
            if(!grown) fade(float(1).sub(templeEdge.mul(through)));

            const returnBand=smoothstep(.067,.074,guide.x.abs())
                .mul(smoothstep(.045,.053,guide.y))
                .mul(smoothstep(.061,.071,guide.y).oneMinus())
                .mul(smoothstep(-.010,-.005,guide.z).oneMinus());
            const along=guide.z.add(.0155).sub(guide.y.sub(.057).mul(.25));
            const fringe=smoothstep(-.0011,.0018,along);
            if(!grown) fade(float(1).sub(returnBand.mul(fringe).mul(.96)));

            const rim = smoothstep(.064,.070,guide.x.abs())
                .mul(smoothstep(-.016,-.005,guide.z))
                .mul(float(1).sub(smoothstep(.017,.023,guide.z)))
                .mul(float(1).sub(smoothstep(.088,.097,guide.y)));
            const tail = h.add(side.mul(side).mul(.13)).add(strandId.sub(.5).mul(.68));
            const earOffset = guide.z.sub(.009);
            const altitude = guide.y.sub(.08735).add(earOffset.mul(earOffset).mul(21.));
            const brush = altitude.add(strandId.sub(.5).mul(.007)).sub(side.mul(side).mul(.002));
            const trim = float(1).sub(smoothstep(-.0022,.0065,brush));
            fade(float(1).sub(trim.mul(rim).mul(.73)));
            fade(float(1).sub(rim.mul(smoothstep(.54,.98,tail)).mul(.81)));

            const temple=smoothstep(.057,.067,guide.x.abs())
                .mul(smoothstep(.009,.016,guide.z)).mul(float(1).sub(smoothstep(.039,.047,guide.z)));
            const level=guide.y.add(guide.z.sub(.028).mul(.46)).add(strandId.sub(.5).mul(.006));
            const shortEnds=smoothstep(.061,.083,level).mul(.82).add(smoothstep(.080,.092,level).mul(.18));
            if(!grown) fade(mix(float(1),shortEnds,temple));

            const point=guide;
            const gate=smoothstep(.057,.067,guide.x.abs())
                .mul(smoothstep(.015,.019,point.z))
                .mul(float(1).sub(smoothstep(.042,.048,point.z)))
                .mul(float(1).sub(smoothstep(.080,.088,guide.y)));
            const reach=point.y.add(strandId.sub(.5).mul(.009));
            const rear=float(.026).sub(point.z).max(0.).mul(1.49);
            const front=point.z.sub(.026).max(0.).mul(1.62);
            const margin=reach.sub(rear).sub(front);
            const feather=smoothstep(.063,.076,margin);
            if(!grown) fade(mix(float(1.),feather,gate));

            const fans=smoothstep(.057,.067,guide.x.abs())
                .mul(smoothstep(.016,.022,guide.z))
                .mul(float(1).sub(smoothstep(.039,.046,guide.z)))
                .mul(float(1).sub(smoothstep(.070,.090,guide.y)));
            const thin=smoothstep(.10,.94,h.add(side.mul(side).mul(.29)));
            const tuftEnd=smoothstep(.04,.32,fracS);
            const tipVeil=thin.mul(.57).add(.15).add(tuftEnd.oneMinus().mul(.18));
            if(!grown) fade(float(1).sub(fans.mul(tipVeil)));

            const inner=smoothstep(.012,.019,point.z)
                .mul(smoothstep(.025,.034,point.z).oneMinus())
                .mul(smoothstep(.066,.075,point.x.abs()))
                .mul(smoothstep(.077,.097,point.y).oneMinus());
            if(!grown) fade(float(1).sub(inner.mul(tail.mul(.56).add(.17).clamp(.0,.84))));
            const centre=attribute(names.furCenter,'vec3');
            const crown=smoothstep(.174,.199,centre.y);
            const broad=float(1).sub(rowV5.sub(1).abs().clamp())
                .mul(smoothstep(.77,.98,flex)).mul(smoothstep(21.,24.,tile));
            const end=smoothstep(.34,.60,h);
            const wing=smoothstep(.27,.92,side);
            const breakUp=smoothstep(.18,.87,strandId);
            const veil=wing.mul(.77).add(breakUp.mul(.27)).add(.098).clamp();

            const dist=centre.xz.sub(vec2(.030,-.022)).mul(vec2(84.,49.)).length();
            const arc=float(1).sub(smoothstep(.42,1.14,dist))
                .mul(smoothstep(.188,.199,centre.y)).mul(smoothstep(.08,.31,h))
                .mul(float(1).sub(smoothstep(2.,2.5,rowV5)));
            const taperArc=arc.mul(wing.mul(.33).add(breakUp.mul(.26)).add(.74)).clamp();
            fade(float(1).sub(broad.mul(crown).mul(end).mul(veil).mul(.89).max(taperArc)));
        }

        if(rowV5!==null){
            const v=THREE.positionViewDirection.normalize();
            const across=THREE.normalViewGeometry.normalize().dot(v).abs();
            const ends=THREE.tangentView.normalize().dot(v).abs();
            const band=float(1).sub(rowV5.sub(1).abs().clamp())
                .mul(smoothstep(.83,.97,flex)).mul(smoothstep(22.,24.,tile));
            const edge=band.mul(smoothstep(.27,.48,h)).mul(smoothstep(.89,.98,ends));
            const keep=smoothstep(.16,.55,across.add(strandId.sub(.5).mul(.42)).sub(side.mul(side).mul(.14)));
            fade(float(1).sub(edge.mul(float(1).sub(keep)).mul(.88)));
        }
    }

    if (man.style==='human_long_side_part' && man.scalp_pack?.partTaper && rowV5!==null) {
        const back=smoothstep(7.,8.,tile).mul(float(1).sub(smoothstep(11.,12.,tile)));
        const dense=float(1).sub(rowV5.clamp());
        const end=h.add(side.mul(side).mul(.041)).add(strandId.sub(.5).mul(.042));
        fade(float(1).sub(back.mul(dense).mul(smoothstep(.94,.999,end))));
    }

    let fineFront=null;
    if (man.scalp_pack?.partTaper && rowV5 !== null) {
        const radius = rd.xy.sub(THREE.vec2(0.313, 0.898)).mul(THREE.vec2(0.85, 1.0)).length();
        const part = float(1).sub(smoothstep(0.019, 0.049, radius));
        const dense = float(1).sub(smoothstep(1.05, 1.95, rowV5));
        const tip = float(1).sub(smoothstep(0.001, 0.023, h));

        const shaft = attribute(names.furCenter, 'vec3');
        const where = shaft.z.add(.045).div(.097).clamp();
        const dx = shaft.x.sub(where.mul(.024).add(.018)).abs();
        const reach = smoothstep(-.049,-.026,shaft.z).mul(float(1).sub(smoothstep(.035,.051,shaft.z)))
            .mul(smoothstep(.153,.172,shaft.y)).mul(float(1).sub(smoothstep(.006,0.022,dx)));
        const into = float(1).sub(smoothstep(0.01,float(0.033).add(strandId.mul(.010)),h));
        const feet = part.mul(tip).mul(.96).max(reach.mul(into).mul(.997));

        const bind = THREE.positionGeometry;
        const axis = bind.z.add(.045).div(.097).clamp().mul(.024).add(.018);

        const guideDir = attribute('tangent','vec4');
        const right = smoothstep(-.18,.18,guideDir.x.sub(guideDir.z.mul(.24742)));
        const tail = bind.x.sub(axis);
        const offset = mix(tail.negate(),tail,right).add(right.mul(0.0018)).max(tail.abs().sub(.014));
        const sliver = float(1).sub(smoothstep(-0.00055,float(0.00245).add(strandId.mul(.0014)),offset));
        const rootSpan = float(1).sub(smoothstep(.083,.141,h));
        const region = smoothstep(-.046,-.025,bind.z).mul(float(1).sub(smoothstep(.037,.050,bind.z)))
            .mul(smoothstep(.154,.166,bind.y));
        const enough = mix(float(0.7),float(1),dense);
        const channel = region.mul(sliver).mul(rootSpan).mul(enough);

        const hairBed = right.mul(float(1).sub(smoothstep(.35,1.75,rowV5)))
            .mul(region).mul(smoothstep(.0005,.005,tail));
        const baseFade = feet.mul(dense).mul(float(1).sub(hairBed.mul(0.53)));
        fade(float(1).sub(baseFade.max(channel.mul(0.93))));

        if (opts.longForehead && man.style==='human_long_side_part' && geometry.hasAttribute('longFront')) {
            const point=attribute('longFront','vec3').mul(1000.);
            const {gate,inside}=longForeheadBand(point,CU);
            const sweep=float(1.).sub(rowV5.sub(1.).abs().clamp());
            const fine=float(1.).sub(rowV5.sub(2.).abs().clamp());
            const broadRise=smoothstep(-.4,8.8,inside).oneMinus();
            const wide=sweep.mul(broadRise).mul(smoothstep(.19,.36,h).oneMinus());
            const early=smoothstep(.025,.31,h).oneMinus();
            const local=fine.mul(smoothstep(-1.4,7.3,inside).oneMinus())
                .mul(smoothstep(.36,.62,h).oneMinus());

            const core=smoothstep(.14,.59,fracS);
            const comb=early.mul(.54).add(.42).mul(core.mul(-.42).add(1.));
            fade(float(1.).sub(gate.mul(wide.mul(.965).add(local.mul(comb)))));
            fineFront=gate.mul(local.mul(early.mul(.42).add(.56)).add(wide.mul(.53)));
        }
    }

    if (opts.pack) {

        const pw = opts.pack.image?.width || 0, bw = base.map?.image?.width || 0;
        const step = (pw > 0 && bw > 0 ? Math.max(0, Math.log2(bw / pw)) : 0) + 2;
        const rootSample = texture(opts.pack, rd.xy.clamp(0, 1)).level(rd.z.sub(step).clamp(0, 12));
        let keep = smoothstep(CU.rootFadeLo, CU.rootFadeHi.max(CU.rootFadeLo.add(1e-3)), rootSample.r);

        if (man.style==='human_crop_side_part' && man.scalp_pack?.opts?.rootPaintBA && !man.scalp_pack.opts.grown && rowV5!==null) {
            const region=smoothstep(.300,.325,rd.x).mul(float(1).sub(smoothstep(.628,.659,rd.x)))
                .mul(smoothstep(.610,.644,rd.y))
                .mul(smoothstep(.018,.038,rd.xy.sub(vec2(.304,.880)).length()));
            const layer=n=>float(1).sub(rowV5.sub(n).abs().clamp());
            const tips=keep.max(smoothstep(.07,.70,rootSample.b).mul(.6));
            const clumps=keep.mul(smoothstep(.20,.93,rootSample.b).mul(.80).add(.20));
            const next=mix(mix(keep,tips,layer(3)),clumps,layer(1));
            keep=mix(keep,next,region);
        }

        if (cap && man.form?.line?.core) {
            const [a, b] = man.form.line.core, [lo, hi, unit] = man.form.line.slot, inside = fd.w.div(unit).mul(hi - lo).add(lo), core = smoothstep(a, b, inside.add(cap.frac.sub(0.5).mul(5.0)));
            cap = { on: cap.on, alpha: cap.alpha.mul(core), frac: cap.frac.mul(core), fracS: cap.fracS.mul(core) };
        }
        fade(mix(float(1), keep, CU.rootFade));
    }

    let finRim = null;
    if (CU.look.finOnly > 0) {
        const ndvR = THREE.normalViewGeometry.normalize().dot(THREE.positionViewDirection).abs();
        const fin = float(1).sub(smoothstep(CU.finLo, CU.finHi.max(CU.finLo.add(1e-3)), ndvR));
        fade(mix(float(1), fin, CU.finOnly));
        finRim = float(1).sub(ndvR.clamp(0, 1)).pow(2.5).mul(CU.layerSheen).mul(CU.finOnly).mul(CU.finRim);
    }

    const rankShare = CU.rankCut.sub(rank.add(rnd)).div(CU.rankFade.max(1e-3)).clamp(0, 1);
    fade(rankShare);

    const ssaa = CU.ssaa || (CU.ssaa = THREE.uniform(globalThis.SSAA_FACTOR ?? 1.0));
    const sideGrad = vec2(dFdx(signedSide), dFdy(signedSide)).length().max(1e-4);
    const cardPx = float(2.0).div(sideGrad).div(ssaa);
    const resolved = smoothstep(0.55, 1.10, cardPx);
    alpha = alpha.sub(float(1).sub(resolved).mul(1.0 - cut)).clamp(0, 1);
    frac = frac.mul(resolved).clamp(0, 1);
    fracS = fracS.mul(resolved).clamp(0, 1);

    if (man.form?.from !== undefined) {
        const F = man.form;
        const S = F.side || [0.8, 1.0];
        let solid = THREE.step(F.from - 0.5, tile).mul(smoothstep(F.root[0], F.root[1], h)).mul(float(1).sub(smoothstep(F.tip[0], F.tip[1], h)))
            .mul(float(1).sub(smoothstep(S[0], S[1], fd.z.abs())));
        if (strandEnds) solid = solid.mul(strandEnds);
        alpha = alpha.max(solid);
        frac = frac.max(solid);
        fracS = fracS.max(solid);
    }
    if (cap) {
        if (onCap) { const stays = mix(rankShare, float(1), THREE.step(rank, 0.5)); cap = { on: cap.on, alpha: cap.alpha.mul(stays), frac: cap.frac.mul(stays), fracS: cap.fracS.mul(stays) }; }
        alpha = mix(alpha, cap.alpha, cap.on);
        frac = mix(frac, cap.frac, cap.on);
        fracS = mix(fracS, cap.fracS, cap.on);
    }

    const pix = THREE.screenCoordinate.xy.floor();
    const ign = THREE.fract(float(52.9829189).mul(THREE.fract(pix.x.mul(0.06711056).add(pix.y.mul(0.00583715)))));
    const thrD = THREE.fract(ign.add(CU.frame.mul(0.6180339887).mul(CU.ditherWalk)).add(rnd.mul(CU.ditherDecor)));

    if (man.brow2?.laws === 3 && v5 && atlas.attributes && attrTex && !opts.uvAtlas) {
        const px = THREE.screenSize.y.mul(0.5).mul(THREE.cameraProjectionMatrix.element(1).y).div(THREE.positionView.z.negate().max(1e-3));
        frac = frac.mul(mix(float(1), mix(float(man.brow2.white ?? 1), float(1), px.mul(1.2e-4).clamp(0, 1)), whiteHair(strandId, rnd, CU.grey))).clamp(0, 1);
    }
    if (lines) {
        const px = THREE.screenSize.y.mul(0.5).mul(THREE.cameraProjectionMatrix.element(1).y).div(THREE.positionView.z.negate().max(1e-4));
        const run = lineRun(CU), row = fd.w, g = vec2(dFdx(signedSide), dFdy(signedSide)), gl = g.length().max(1e-6), n = g.div(gl), gr = vec2(dFdx(row), dFdy(row)), e0 = vec2(n.y.negate(), n.x), e = e0.mul(THREE.select(e0.dot(gr).lessThan(0.0), float(-1.0), float(1.0)));
        const rows = gr.dot(e).max(1e-6), s = THREE.fract(row), turn = dFdx(run).mul(e.x).add(dFdy(run).mul(e.y)).div(rows), leans = (t) => t.dot(n).div(t.dot(e).max(0.3)).clamp(-0.7, 0.7).mul(smoothstep(0.1, 0.4, t.dot(e)));

        const bent = leans(run.sub(turn.mul(s))).sub(leans(run.add(turn.mul(s.oneMinus())))).mul(0.5).mul(s).mul(s.oneMinus()).div(rows);
        const r = lineHalf(lines, h, rdRaw.z, CU).mul(px), d = signedSide.div(gl).sub(bent).abs(), P = float(LINE_POINT);
        frac = THREE.min(P, r.sub(d)).add(THREE.min(P, r.add(d))).div(LINE_POINT * 2).clamp(0, 1).mul(rankShare);
        alpha = frac; fracS = frac;
    }
    const alphaD = lines ? frac : THREE.select(frac.greaterThan(thrD), float(1.0), float(0.0));

    const alphaAO = mix(alpha, THREE.select(frac.greaterThan(0.05), float(1.0), float(0.0)), CU.dither.clamp(0, 1));
    const alphaClip = alpha;
    alpha = mix(alpha, alphaD, CU.dither.clamp(0, 1));

    const covMats = [];
    const covLevels = Number(CU.look.covSamples) || 0;
    const covSamples = covLevels === 4 || covLevels === 2
        ? (builder) => coatCoverageSamples(builder, covMats, frac, thrD, rnd, CU,
            THREE.select(alphaClip.greaterThan(float(cut)), float(4.0), float(0.0)), covLevels)
        : null;

    const zoneLod = CU.look.finOnly > 0 && CU.look.finZoneBlur > 0 ? rd.z.add(CU.finZoneBlur).clamp(0, 12) : rd.z.clamp(0, 12);

    let col = base.map ? rootColour(base, U, rd.xy.clamp(0, 1), rd.z.clamp(0, 12), opts, zoneLod) : vec3(CU.color);
    col = mix(col, CU.color, CU.colorMix);

    if (CU.look.pigment > 0) {
        const sigma = vec3(0.419, 0.697, 1.37).mul(CU.eumelanin).add(vec3(0.187, 0.4, 1.05).mul(CU.pheomelanin));
        let pig = THREE.exp(sigma.mul(CU.pigmentPath).negate());
        pig = mix(pig, pig.mul(CU.dye).mul(2.0).clamp(0, 1), CU.dyeAmount);

        const brushed = man.brow2 && man.style==='human_brows' &&
            man.brow2.shape==='soft_arch' && v5 && atlas.attributes && attrTex && !opts.uvAtlas;
        const silverResponse = brushed
            ? smoothstep(.16,.78,mix(strandId,strandId.oneMinus(),THREE.step(.5,r3)))
                .mul(.91).add(.09)
            : float(1);

        const ownHairs = man.brow2?.laws === 3 && v5 && atlas.attributes && attrTex && !opts.uvAtlas;
        if (ownHairs) pig = pig.max(1e-5).pow(mix(float(man.brow2.pigment[0]), float(man.brow2.pigment[1]), strandId));
        const greyHair = ownHairs ? whiteHair(strandId, rnd, CU.grey)
            : man.brow2 ? mix(THREE.step(rnd,CU.grey), CU.grey,
                float(.19).sub(CU.browSilver.mul(.145))).mul(
                CU.browSilver.mul(smoothstep(.04,.51,h).oneMinus()).mul(.44).oneMinus())
                .mul(mix(float(1),silverResponse,CU.browSilver))
            : man.lash2 ? THREE.step(rnd, CU.grey)
            : THREE.step(THREE.fract(strandId.mul(7.31).add(r1.mul(3.17))), CU.grey);
        if (!(Number(CU.look.greyOwn) > 0)) pig = mix(pig, vec3(0.62, 0.60, 0.57), greyHair);
        col = mix(col, pig, CU.pigment);
    }
    col = col.mul(CU.tint);

    if (Number(CU.look.greyOwn) > 0) {
        const own = idWide ?? strandId, ragged = own.sub(0.5), card = man.form?.turn ? rnd.mul(61.0) : signedSide.mul(2.3).add(2.3).add(rnd.mul(61.0));
        const across = onCap ? mix(card, patchX.mul((man.form.flow.mm?.[0] ?? 75.6) / 3.0), onCap) : card, slot = across.add(ragged.mul(man.form?.turn ? 0.0 : 1.3)), cell = slot.floor();
        const roll = (c, a, b) => THREE.fract(THREE.sin(c.mul(a).add(4.1)).mul(b)), on = (c) => THREE.step(roll(c, 12.9898, 43758.5453), CU.streakShare).mul(roll(c, 78.233, 24634.6345).mul(0.6).add(0.4));
        const streak = mix(on(cell), on(cell.add(1.0)), smoothstep(0.25, 0.75, slot.sub(cell))).mul(smoothstep(0.08, 0.36, own)), far = smoothstep(0.35, 1.1, THREE.fwidth(across));
        col = mix(col, CU.streakTint, mix(streak, CU.streakShare.mul(0.62), far).mul(smoothstep(0.02, 0.18, h)).mul(CU.streakAmount));
        const box = geometry.boundingBox || (geometry.computeBoundingBox(), geometry.boundingBox), hangs = box.max.y - box.min.y > 0.27 && !(man.atlas?.hair_type === 'coily' && !man.form?.turn);
        let down = h;
        if (hangs || man.springs) {
            const long = its(hangs ? 1 : 0);
            {
            let seen = -1; const span = THREE.uniform(new THREE.Vector2(box.max.y, box.max.y - box.min.y)).onObjectUpdate(({ object }) => {
                const g = object?.geometry, P = g?.attributes?.position; if (!P || P.version === seen) return; seen = P.version;
                let lo = 1e9, hi = -1e9; for (let i = 0; i < P.count; i++) { const y = P.getY(i); if (y < lo) lo = y; if (y > hi) hi = y; } span.value.set(hi, Math.max(0.05, hi - lo));
            });
            down = mix(h, span.x.sub(THREE.positionGeometry.y).div(span.y), long);
        } }
        col = mix(col, CU.tipTint, smoothstep(CU.tipFrom, CU.tipTo.max(CU.tipFrom.add(0.01)), down.add(ragged.mul(0.16)).add(rnd.sub(0.5).mul(0.12))).mul(CU.tipAmount));
    }

    let greyQ = null, greySalt = null, greyWeight = null;

    let silverValue = idSeen ?? strandId;
    const longSilver = opts.longForehead && man.style==='human_long_side_part'
        && man.scalp_pack?.partTaper && geometry.hasAttribute('longFront')
        && v5 && attrTex && idWide && !opts.uvAtlas;

    if (Number(CU.look.greyOwn) > 0) {
        const g0 = greyShare(CU, rd.xy);
        const coil = Number(CU.look.greyCoil) > 0 ? Number(CU.look.greyCoil) : (man.atlas?.hair_type === 'coily' ? 8.0 : 0.0);
        let q;
        if (coil > 0 && atlas.flow) {

            q = g0.max(1e-5).pow(float(1.5).div(CU.greyDeep)).clamp(0, 1);
            const facing = THREE.normalViewGeometry.normalize().dot(THREE.positionViewDirection.normalize()).abs();
            const amp = smoothstep(0.10, 0.55, facing).mul(float(1).sub(smoothstep(1.0, 3.0, idLevel ?? float(1.0)).mul(0.6)));
            greySalt = float(1).add((idWide ?? strandId).sub(0.5).mul(3.2).clamp(-1, 1).mul(0.25).mul(amp)).mul(float(1).add(rnd.sub(0.5).mul(0.50).mul(amp)));
            greyWeight = smoothstep(0.02, 0.16, g0).mul(THREE.step(1e-4, CU.grey));
            depth = mix(depth, depthC.add(depth.sub(depthC).mul(float(1).sub(q.mul(0.55)))), THREE.step(1e-4, CU.grey));
        } else if (coil > 0) {
            const room0 = THREE.min(g0, float(1).sub(g0));
            const gL = g0.add(room0.mul(CU.greyLock).mul(r2L.sub(0.5).mul(2.0).add(r1.sub(0.5)))).clamp(0, 1);
            const t = THREE.fract(strandId.mul(2.0).add(r1)).mul(2.0).sub(1.0).abs();
            const w = THREE.min(float(1.0 / coil), THREE.min(gL, float(1).sub(gL)).mul(2.0)).max(1e-4);
            q = t.sub(1.0).add(gL).div(w).add(0.5).clamp(0, 1);
        } else {

            const amp0 = CU.greyStreak.mul(8.0);
            const amp = float(1).add(CU.greyStreakLow.mul(float(1).sub(smoothstep(0.25, 0.6, g0)))).mul(amp0);
            const idVar = THREE.exp2((idLevel ?? float(2.5)).max(man.style === 'human_crop_side_part' && man.scalp_pack?.opts?.rootPaintBA ? 1.35 : 2.5).mul(-0.5353)).mul(0.0718);
            const zBias = amp.mul(amp).sub(amp0.mul(amp0)).mul(seenOne ? mix(idVar, seenOne.var, seenOne.on) : idVar).mul(CU.greyDeep).mul(0.25)
                .mul(float(1).sub(g0.mul(1.33)).clamp(-0.1, 1.0));
            let field=idWide ?? strandId, offset=zBias;
            if (longSilver) {

                const age=smoothstep(.10,.36,CU.grey);
                const broad=idWide.sub(.5);
                const within=strandId.sub(idWide);

                const detail=smoothstep(.70,2.70,idLevel).oneMinus();
                field=mix(idWide,broad.mul(.31).add(within.mul(detail.mul(.38).add(.80))).add(.5),age);
                offset=zBias.mul(age.mul(-.39).add(1.));
                const valueDetail=within.mul(detail.mul(.18).add(.04));
                silverValue=strandId.add(valueDetail.sub(broad.mul(.72)).mul(age)).clamp();
            }
            const z = r2L.sub(0.5).mul(3.46).add(r1.sub(0.5).mul(1.73)).mul(CU.greyLock)
                .add(field.sub(0.5).mul(amp))
                .add((idSeen ?? strandId).sub(0.5).mul(2.0).mul(man.form?.drawn ? float(1) : THREE.step(0.5, r3).mul(2.0).sub(1.0)).mul(CU.greyHair))
                .sub(offset);
            const odds = g0.div(float(1.0001).sub(g0)).mul(THREE.exp(z));
            q = odds.div(odds.add(1.0));
        }
        greyQ = q.mul(THREE.step(1e-4, CU.grey));

        col = mix(col, greyMass(col, greyQ, CU.greyDeep), THREE.step(1e-4, CU.grey));
    }

    const hc = hStrand ? mix(h, hStrand, CU.strandRamp.clamp(0, 1)) : h;

    const hR = v5 && hStrand ? hc : h;
    let rootDark = mix(CU.rootDark, float(1), smoothstep(0.0, CU.rootDarkEnd.max(1e-3), hc));

    if (greyQ) rootDark = mix(rootDark, rootDark.max(0.95), greyQ);
    const tipLift = float(1).add(CU.tipLift.mul(smoothstep(0.35, 1.0, hc)));
    let vj = float(1).add(r3L.sub(0.5).mul(2.0).mul(CU.valueJitter))
        .mul(float(1).add(silverValue.sub(0.5).mul(2.0).mul(CU.strandJitter)));
    if (man.form?.drawn) {
        const fair = col.dot(vec3(0.2126, 0.7152, 0.0722)).max(1e-4).div(0.0075).log2().div(5.32).clamp(0, 1), own = greyQ ? float(1).sub(greyQ) : float(1);
        depth = mix(depth, depthC, fair.mul(own).mul(0.45));
        vj = vj.mul(float(1).add((idSeen ?? strandId).sub(0.5).mul(own).mul(fair.mul(0.8).add(0.1))));
    }
    if (greySalt) vj = mix(vj, greySalt, greyWeight);

    const hj = r2L.sub(0.5).mul(2.0).mul(CU.hueJitter).add((idSeen ?? strandId).sub(0.5).mul(2.0).mul(CU.strandHue));
    const temp = vec3(float(1).add(hj), float(1), float(1).sub(hj));

    let tipW = null, tipCol = null;
    if (opts.tip && CU.look.tipMix > 0) {

        const bw = base.map?.image?.width || 0, tw = opts.tip.image?.width || 0;
        const tipStep = bw > 0 && tw > 0 ? Math.max(0, Math.log2(bw / tw)) : 0;
        const tc = tipColour(base, U, opts.tip, rd.xy.clamp(0, 1), zoneLod.sub(tipStep).max(0.0), opts);
        tipCol = mix(tc.col, CU.color, CU.colorMix).mul(CU.tint);

        const nRowsT = atlas && Array.isArray(atlas.rows) ? atlas.rows.length : 4;
        const perRowT = atlas ? Math.max(1, Math.round(atlas.tiles.length / nRowsT)) : 8;
        const rowT = tile.div(perRowT).floor().clamp(0, nRowsT - 1);
        const layerW = mix(CU.tipInner, float(1), rowT.div(Math.max(1, nRowsT - 1)));
        const share = tc.share.mul(CU.tipShare).mul(layerW).clamp(0, 1);
        const pick = THREE.fract(strandId.add(r1));
        const sel = float(1).sub(smoothstep(share.sub(0.02), share.add(0.02), pick)).mul(smoothstep(0.0, 0.04, share));
        const jit = THREE.fract(strandId.mul(7.31).add(r3.mul(3.17))).sub(0.5).mul(2.0).mul(CU.tipJitter);
        const t0 = CU.tipStart.add(jit);
        const w = smoothstep(t0, t0.add(CU.tipEnd.sub(CU.tipStart).max(0.02)), hc).mul(sel).mul(CU.tipMix.clamp(0, 1));
        tipW = { w, sel };
    }

    const bandC = CU.bandCenter.add(r1.sub(0.5).mul(0.16));
    let band = float(1).sub(smoothstep(CU.bandWidth, CU.bandWidth.add(0.03), hc.sub(bandC).abs())).mul(CU.band);
    if (tipW && CU.look.bandSel > 0) band = band.mul(mix(float(1), tipW.sel, CU.bandSel.clamp(0, 1)));
    const bandTint = mix(float(1), CU.bandDark, band);

    const colRamp = tipW ? mix(col.mul(tipLift), tipCol, tipW.w).mul(rootDark) : col.mul(rootDark).mul(tipLift);
    let rgb = colRamp.mul(vj).mul(temp).mul(bandTint).mul(CU.cardTone)
        .mul(float(1).add(CU.cardLift.mul(CU.closeW)));
    if (finRim) rgb = rgb.mul(float(1).add(finRim));
    if (lockDensity) rgb = rgb.mul(float(1).add(lockDensity.mul(CU.lockShade).mul(2.0)).clamp(0.5, 1.5));

    if (CU.look.outerLift > 0) {
        const nRowsO = atlas && Array.isArray(atlas.rows) ? atlas.rows.length : 4;
        const perRowO = atlas ? Math.max(1, Math.round(atlas.tiles.length / nRowsO)) : 8;
        const rowO = rowV5 ?? tile.div(perRowO).floor().clamp(0, nRowsO - 1);
        rgb = rgb.mul(float(1).add(CU.outerLift.mul(rowO.div(Math.max(1, nRowsO - 1)).min(0.6667).mul(1.5))
            .mul(smoothstep(0.1, 0.5, hc))));
    }

    rgb = CU.look.clampHue > 0
        ? rgb.max(0.0).div(THREE.max(float(1.0), THREE.max(rgb.x, THREE.max(rgb.y, rgb.z)).div(0.98)))
        : rgb.clamp(0, 0.98);

    const nRowsA = atlas && Array.isArray(atlas.rows) ? atlas.rows.length : 4;
    const perRowA = atlas ? Math.max(1, Math.round(atlas.tiles.length / nRowsA)) : 8;
    const rowA = rowV5 ?? tile.div(perRowA).floor().clamp(0, nRowsA - 1);

    const layerOcc = CU.look.layerRef < 3
        ? mix(float(1.0), float(1).sub(CU.layerOcc.mul(CU.layerRef.div(3.0).sub(rowA.div(nRowsA - 1))))
            .min(float(1).add(CU.layerOcc.mul(float(2.0).sub(CU.layerRef).max(0.0).div(3.0)))),
            smoothstep(CU.look.layerFrom ?? 0.04, CU.look.layerTo ?? 0.32, hc))
        : float(1).sub(CU.layerOcc.mul(float(1).sub(rowA.div(nRowsA - 1))));

    const N = THREE.normalViewGeometry.normalize();
    let T = THREE.tangentView.normalize();
    if (boxRun) T = mix(T, boxRun.run.normalize(), boxRun.on).normalize();
    const S = N.cross(T).normalize();
    T = T.add(S.mul(sideways.mul(CU.curl))).add(N.mul(strandId.sub(0.5).mul(2.0).mul(CU.scraggle)));
    if (flow) {

        const Ve = THREE.positionViewDirection.normalize();
        if (man.form?.puffs) {
            const v = N.cross(Ve);
            const Tp = T.add(v.cross(T)).add(v.cross(v.cross(T)).div(N.dot(Ve).add(1.0).max(0.08)));
            T = mix(T, Tp, THREE.step(2.5, fd.w)).normalize();
        }
        const E0 = man.form?.turn ? mix(N, Ve, fd.w.sub(1.0).clamp(0, 1)) : N;
        const E = E0.sub(T.mul(T.dot(E0))).normalize();
        const X = E.cross(T).normalize();
        const along = float(1).sub(flow.dot(flow)).max(0.0).sqrt();
        T = T.mul(along).add(X.mul(flow.x)).add(E.mul(flow.y)).normalize();
    }

    if (CU.look.tilt > 0 || CU.look.tiltNoise > 0) {
        const nz = THREE.fract(THREE.sin(strandId.mul(91.3458).add(rnd.mul(47.71))).mul(43758.5453));
        T = T.add(N.mul(CU.tilt.mul(float(1).sub(strandId.mul(2.0))).add(nz.mul(CU.tiltNoise))))
            .add(S.mul(nz.sub(0.5).mul(CU.tiltNoise)));
    }

    if (CU.look.depthTilt > 0) T = T.add(N.mul(CU.depthTilt.mul(depth.sub(depthC).mul(2.0))));

    const lockR = (CU.look.lockTilt > 0 || CU.look.lockSpec > 0)
        ? [THREE.fract(THREE.sin(rndL.mul(311.7).add(5.3)).mul(31415.9265)), THREE.fract(THREE.sin(rndL.mul(127.1).add(73.9)).mul(27182.8183))]
        : null;
    if (CU.look.lockTilt > 0) T = T.add(N.mul(CU.lockTilt.mul(lockR[0].sub(0.5).mul(2.0))));
    if (lock) T = T.add(N.mul(CU.lockWave.mul(lock.slope).add(CU.lockLean.mul(lock.one))));
    const lockLit = lock ? float(1).sub(CU.lockGap.mul(lock.edge)).mul(float(1).add(CU.lockTone.mul(lock.one))).mul(float(1).add(CU.lockRise.mul(lock.height))).max(0.05) : null;
    T = T.normalize();

    const lockOn = CU.look.lockBend > 0 && !(CU.look.finOnly > 0);
    const Nd = lockOn ? N.add(S.mul(signedSide.mul(CU.lockBend))).normalize() : null;
    const kB = CU.lockBend.max(1e-3);
    const ndComp = lockOn ? kB.div(kB.add(kB.mul(kB).add(1.0).sqrt()).log()) : null;

    const scalpLook = man.scalp_pack?.opts?.rootPaintBA && CU.look.glint > 0;
    const flashId = man.form?.flow?.rise ? idSeen : strandId;
    const reflectId = scalpLook
        ? float(0.5).add(flashId.sub(0.5).mul(r2L.sub(0.5).mul(5).clamp(-1,1))) : flashId;
    const glintW = CU.look.glint > 0
        ? smoothstep(CU.look.glintLo ?? 0.8, CU.look.glintHi ?? 0.94, float(1).sub(reflectId))
            .mul(scalpLook ? smoothstep(0.0,0.26,hc).mul(0.64) : float(1)) : null;
    const specK1 = CU.look.lockSpec > 0
        ? (CU.look.specVar > 0 ? float(1).add(CU.specVar.mul(float(1).sub(strandId.mul(2.0)))) : float(1.0))
            .mul(float(1).add(CU.lockSpec.mul(lockR[1].sub(0.5).mul(2.0))))
        : CU.look.specVar > 0 ? float(1).add(CU.specVar.mul(float(1).sub(strandId.mul(2.0)))) : null;

    let shortCut = null;

    let shallow = null;
    let panelGain = null, panelWidth = null;
    if (fineFront) {

        panelGain=float(1.).sub(fineFront.mul(.72));
        panelWidth=float(1.).add(fineFront.mul(.19));
    }
    if (scalpLook && man.style === 'human_crop_side_part' && !man.form?.drawn) {

        const q = attribute(names.furCenter,'vec3');
        const sideCut = smoothstep(.040,.063,q.x.abs())
            .mul(float(1).sub(smoothstep(.151,.177,q.y)));
        if (man.scalp_pack?.opts?.grown) {
            shallow = float(1).sub(smoothstep(.151,.177,q.y)).mul(float(1).sub(smoothstep(.040,.062,q.z))).mul(-.5).add(1.);
        }
        const guide = attribute('cropGuide','vec3');
        const tight = float(1).sub(smoothstep(.088,.134,guide.y));
        if (man.scalp_pack?.opts?.rootPaintBA) {

            const altitude=guide.y.sub(.08735).add(guide.z.sub(.009).pow2().mul(21.));
            const base=smoothstep(.063,.072,guide.x.abs())
                .mul(smoothstep(-.024,-.003,guide.z))
                .mul(smoothstep(.014,.035,guide.z).oneMinus())
                .mul(smoothstep(.004,.021,altitude).oneMinus())
                .mul(smoothstep(-.009,.001,altitude));
            const pigment=col.dot(vec3(.2126,.7152,.0722));
            shortCut=base.mul(smoothstep(.065,.19,pigment).oneMinus())
                .mul(smoothstep(.025,.21,CU.grey).oneMinus());
        }
        panelGain = mix(float(1),float(.88).sub(tight.mul(.66)),sideCut);
        panelWidth = sideCut.mul(tight.mul(.20).add(.036)).add(1.);

        const low = guide.x.sub(guide.z.add(.035).mul(13./94.).add(.032));
        const sweep = smoothstep(0.,.012,low).mul(smoothstep(.102,.146,guide.y))
            .mul(float(1).sub(smoothstep(.18,.197,guide.y)))
            .mul(smoothstep(-.074,-.037,guide.z))
            .mul(float(1).sub(smoothstep(.055,.083,guide.z)));
        panelWidth = panelWidth.add(sweep.mul(.24));
        panelGain = panelGain.mul(float(1).sub(sweep.mul(.24)));
    }
    if (thinEnd) panelGain = (panelGain ?? float(1)).mul(thinEnd);
    const specK0 = (CU.look.rootSpec < 1 || CU.look.darkTerms > 0)
        ? (specK1 ?? float(1.0)).mul(mix(CU.rootSpec, float(1.0), smoothstep(0.0, CU.rootSpecEnd, hc))) : specK1;

    const specK0K = lock ? (specK0 ?? float(1.0)).mul(float(1).add(CU.lockGain.mul(lock.two))).mul(float(1).sub(CU.lockGap.mul(lock.edge))) : specK0, lampK = (k) => { const m = k && CU.look.lampMost < 100 ? k.min(CU.lampMost) : k; return CU.look.lampTip > 0 ? (m ?? float(1.0)).mul(float(1).sub(CU.lampTip.mul(smoothstep(0.35, 1.0, hc)))) : m; };
    const { CoatNodeMaterial } = coatClasses();
    const m = new CoatNodeMaterial({
        metalness: 0, roughness: CU.look.envRoughness, side: THREE.DoubleSide, shadowSide: THREE.DoubleSide,
        transparent: false, depthWrite: true, alphaTest: 0.001, alphaToCoverage: false,
        blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor,
        blendDst: THREE.ZeroFactor, blendEquationAlpha: THREE.AddEquation, blendSrcAlpha: THREE.OneFactor,
        blendDstAlpha: THREE.ZeroFactor,
    });
    if (lines) {
        m.transparent = true; m.depthWrite = false; m.alphaTest = 0; m.blending = THREE.NormalBlending; m.forceSinglePass = true; m.userData.coatLines = lines;
    }
    m.coatNodes = {

        shortCut,
        T, h, rough: ((r) => (farther ? mix(r, r.max(float(Number(man.form.flow.far))), farther) : r))(panelWidth ? CU.roughness.mul(panelWidth) : CU.roughness).mul(float(1).add(strandId.sub(0.5).mul(2.0).mul(CU.roughJitter))).max(0.05),

        specular: ((s) => (boxGleam ? s.mul(boxGleam) : s))(opts.overCloth ? CU.specular.mul(float(1).sub(smoothstep(0.30, 0.75, opts.overCloth.share).mul(man.form?.turn ? float(0.75) : smoothstep(0.70, 0.95, h).mul(0.6)))) : CU.specular),
        shift: CU.shift, backlit: CU.backlit, envSpec: CU.envSpec, trt: CU.trt, ttBundle: CU.ttBundle, Nd, ndComp,

        rTint: CU.look.rTint ? CU.rTint : null,

        dark: (CU.look.darkR !== 1 || CU.look.darkRWidth !== 1 || CU.look.darkRCool !== 0 || CU.look.darkEnv !== 1
            || CU.look.darkTerms > 0)
            ? { gain: CU.darkR, width: CU.darkRWidth, cool: CU.darkRCool, env: CU.darkEnv } : null,
        matte: CU.look.matteFace > 0 ? matteFlag : null, matteFace: CU.matteFace,

        ue: CU.look.ueDiffuse > 0 ? CU.ueDiffuse : null,
        envHair: CU.look.envHair > 0 ? CU.envHair : null,

        specK: lampK(glintW ? (specK0K ?? float(1.0)).add(CU.glint.mul(glintW)).mul(panelGain ?? float(1)) : specK0K),
        ...(glintW ? { glintW } : {}), ...(glintW || lock || CU.look.lampR !== 1 || CU.look.lampTip > 0 ? { specKEnv: specK0 ?? float(1.0) } : {}),
        rHue: CU.look.rHue !== 1 ? CU.rHue : null, lampPale: CU.look.lampPale > 0 ? CU.lampPale : null, lampR: CU.look.lampR !== 1 ? CU.lampR : null, rTintDark: CU.look.rTintDark > 0 ? CU.rTintDark : null,
        scatterTint: CU.look.scatterTint > 0 ? CU.scatterTint : null,

        trans: CU.look.hairTrans > 0 ? { k: CU.hairTrans, p: CU.hairTransPow, len: float(CU.look.hairTransLen ?? 0.03),
            max: float(CU.look.hairTransMax ?? 0.09), gate: float(Math.max(1e-3, CU.look.hairTransGate ?? 0.25)) } : null,
        ms: CU.look.msFill > 0 ? { gain: CU.msFill, p: CU.msPow } : null,
        light: (CU.look.hairTrans > 0 || CU.look.msFill > 0)
            ? smoothstep(CU.lightLo, CU.lightHi.max(CU.lightLo.add(1e-3)), THREE.dot(col, vec3(0.2126, 0.7152, 0.0722))) : null,

        scatterW: CU.look.ueDiffuse > 0
            ? mix(CU.scatter.mul(smoothstep(0.02, 0.35, THREE.dot(rgb, vec3(0.2126, 0.7152, 0.0722))).mul(0.7).add(0.3)), CU.scatter, CU.ueDiffuse)
            : CU.scatter.mul(smoothstep(0.02, 0.35, THREE.dot(rgb, vec3(0.2126, 0.7152, 0.0722))).mul(0.7).add(0.3)),
        wrap: CU.wrap, wrapMix: CU.wrapMix,

        shadowH: mix(CU.selfShadow, float(1), smoothstep(0.0, 0.9, hR))
            .mul(float(1).sub(depth.sub(depthC).mul(shallow ? CU.depthShadow.mul(shallow) : CU.depthShadow)).clamp(0.2, 1.3)).mul(boxDim ? layerOcc.mul(boxDim) : layerOcc),

        depthLit: Number(CU.look.depthScatter) > 0
            ? float(1).sub(depth.sub(depthC).mul(shallow ? shallow.mul(Number(CU.look.depthScatter)) : float(Number(CU.look.depthScatter)))).clamp(0.2, 1.3) : null,

        shadowNear: Number(CU.look.shadowNear) > 0 ? float(Number(CU.look.shadowNear)) : null,
        ttMask: smoothstep(0.15, 0.90, hR),
        skull: skullUnder(man),

        free: CU.tipFree.mul(smoothstep(0.30, 0.95, hR)), kkGain: CU.kkGain,

        velvet: CU.look.finOnly > 0 ? { gain: CU.sheen.mul(CU.finOnly).mul(CU.finSheen), rough: CU.sheenRough, tint: CU.sheenTint,
            model: CU.look.sheenModel > 0 ? CU.sheenModel : null } : null,
    };
    if (lockLit) { const n = m.coatNodes; n.shadowH = n.shadowH.mul(lockLit); n.depthLit = n.depthLit ? n.depthLit.mul(lockLit) : lockLit; }

    CU.aoPass ??= THREE.uniform(0.0);

    const tipTake = CU.aoTakeTip.mul(float(1).sub(CU.finOnly.clamp(0, 1)));

    let take = mix(mix(CU.aoTake, tipTake, smoothstep(0.0, 0.75, h)), CU.aoTakeFar, CU.farW).clamp(0, 1)
        .mul(CU.hostTake);

    if (CU.shortHair && CU.shortHair !== 'mass' && Number(CU.look.greyOwn) > 0) take = take.mul(float(1).sub(smoothstep(0.0, 0.35, CU.grey)));

    if (CU.look.finOnly > 0 && CU.look.finTake >= 0) take = mix(take, CU.finTake.clamp(0, 1), CU.finOnly.clamp(0, 1));

    let faceY = null, nearSand = null;
    if (typeof opts.groundOcclusion === 'function' && U?.groundAO && U?.groundY) {
        const nwr = THREE.positionWorld.dFdx().cross(THREE.positionWorld.dFdy());
        const toCam = THREE.cameraPosition.sub(THREE.positionWorld);
        const fs = THREE.select(nwr.dot(toCam).greaterThanEqual(0.0), float(1.0), float(-1.0));
        faceY = nwr.y.mul(fs).div(nwr.length().max(1e-20));
        const hg = THREE.positionWorld.y.sub(U.groundY);
        nearSand = float(0.01).div(hg.mul(hg).add(0.01));
    }

    if (faceY) {
        const nearG = nearSand.mul(U.groundAO).mul(float(1).sub(smoothstep(0.0, 0.35, faceY)))
            .mul(float(1).sub(CU.finOnly.clamp(0, 1)));
        take = THREE.max(take, nearG.clamp(0, 1));
    }

    const gapW = CU.look.aoTipGap > 0 ? smoothstep(0.5, 0.75, h).mul(CU.aoTipGap.clamp(0, 1)) : null;
    const inGapAO = alphaAO.lessThanEqual(float(cut));
    const claimAO = gapW ? THREE.select(inGapAO, gapW, float(1).sub(take)) : float(1).sub(take);
    const outA = mix(float(1), claimAO, CU.aoPass);
    const colourOut = vec4(rgb, outA);

    let pdoZ = null, pdoLose = null;
    if (CU.look.pdo > 0) {
        const thrP = THREE.fract(thrD.add(0.5).add(rnd.mul(0.37)));

        const hTip = hStrand || h;
        let push = CU.pdo.mul(depth.add(thrP).sub(0.5).add(CU.pdoTip.mul(hTip))).max(0.0);

        if (CU.look.pdoRoot >= 0) {
            const hP = hStrand || h;
            const scale = mix(CU.pdoRoot, CU.pdo, smoothstep(0.0, 0.35, hP));
            push = scale.mul(depth.add(thrP).sub(0.5)).add(CU.pdo.mul(CU.pdoTip).mul(hTip)).max(0.0);
        }

        if (cap) push = mix(push, float(-CAP_WINS), cap.on);
        pdoZ = THREE.positionView.z.sub(push);
        if (CU.look.pdoPrepass > 0) {
            const eps = float(1e-5).add(pdoZ.mul(pdoZ).mul(2.4e-7).div(THREE.cameraNear));

            pdoLose = (builder, cs) => coatWinnerLose(builder, m, pdoZ, eps, CU, cs);
        }
    }
    covMats.push(m);
    const shadowCovOn = (CU.look.shadowCov ?? 0) > 0 && !!CU.shadowCov;
    m.colorNode = THREE.Fn((builder) => {

        if (opts.overCloth) THREE.positionView.toVar();
        if (lines) {
            const fair = smoothstep(0.045, 0.26, THREE.dot(col, vec3(0.2126, 0.7152, 0.0722))), a = frac.mul(float(1).sub(fair.mul(smoothstep(0.25, 1.0, h)).mul(0.72))).toVar();
            if (builder.material?.isShadowPassMaterial === true) { a.lessThanEqual(0.5).discard(); return vec4(rgb, 1.0); }
            a.lessThanEqual(0.02).discard();
            return vec4(rgb, a);
        }
        const c = colourOut.toVar();

        if (shadowCovOn && builder.material?.isShadowPassMaterial === true && fracS) {
            fracS.mul(CU.shadowCov).lessThanEqual(thrD).discard();
            return c;
        }

        const cs = covSamples ? covSamples(builder) : null;
        const lose = pdoLose ? pdoLose(builder, cs) : null;
        const alphaL = cs ? THREE.select(cs.none, float(0.0), float(1.0)) : alpha;
        if (cs && !lose) coatSampleMask(true).assign(THREE.select(CU.aoPass.lessThan(0.5), cs.mask, coatSampleMask(false)));
        if (gapW) {
            const out = THREE.select(CU.aoPass.greaterThan(0.5), inGapAO.and(gapW.lessThanEqual(0.001)), alphaL.lessThanEqual(float(cut)));
            (lose ? out.or(lose) : out).discard();
        } else if (lose) {
            THREE.select(CU.aoPass.greaterThan(0.5), alphaAO, alphaL).lessThanEqual(float(cut)).or(lose).discard();
        } else {
            THREE.select(CU.aoPass.greaterThan(0.5), alphaAO, alphaL).lessThanEqual(float(cut)).discard();
        }
        return c;
    })();

    if (CU.look.pdoPrepass > 0) {
        const dm = new THREE.MeshBasicNodeMaterial({ side: THREE.DoubleSide, colorWrite: false, depthWrite: true,
            transparent: false, alphaTest: 0.0, alphaToCoverage: false, fog: false, toneMapped: false });
        covMats.push(dm);
        dm.colorNode = covSamples ? THREE.Fn((builder) => {
            if (opts.overCloth) THREE.positionView.toVar();

            const cs = covSamples(builder);
            if (cs) {
                cs.none.discard();
                coatSampleMask(true).assign(cs.mask);
            } else {
                alpha.lessThanEqual(float(cut)).discard();
            }
            return vec4(0.0, 0.0, 0.0, 1.0);
        })() : THREE.Fn(() => {
            if (opts.overCloth) THREE.positionView.toVar();
            alpha.lessThanEqual(float(cut)).discard();
            return vec4(0.0, 0.0, 0.0, 1.0);
        })();
        if (pdoZ) dm.depthNode = THREE.viewZToPerspectiveDepth(pdoZ, THREE.cameraNear, THREE.cameraFar);
        dm.userData.noAutoAlphaToCoverage = true;
        dm.userData.coat = true;
        dm.userData.coatPrepass = true;
        m.coatDepthMaterial = dm;

        m.depthWrite = !!pdoZ && CU.look.pdoDepth > 0;
        if (cap && pdoZ) m.depthNode = THREE.viewZToPerspectiveDepth(THREE.select(cap.on.greaterThan(0.5), pdoZ.add(float(2e-5).add(pdoZ.mul(pdoZ).mul(4.0e-7).div(THREE.cameraNear))), THREE.positionView.z), THREE.cameraNear, THREE.cameraFar);

        if (m.depthNode) {

            const eye = m.depthNode;
            m.depthNode = THREE.Fn((b) => { if (!b.material.isShadowPassMaterial && !b.camera.isOrthographicCamera) return eye; const c = THREE.cameraProjectionMatrix.mul(THREE.vec4(THREE.positionView.xyz, 1)); return c.z.div(c.w); })();
        }
        m.addEventListener('dispose', () => dm.dispose());
    } else if (pdoZ) {
        m.depthNode = THREE.Fn((b) => { if (!b.material.isShadowPassMaterial && !b.camera.isOrthographicCamera) return THREE.viewZToPerspectiveDepth(pdoZ, THREE.cameraNear, THREE.cameraFar); const c = THREE.cameraProjectionMatrix.mul(THREE.vec4(THREE.positionView.xy, pdoZ, 1)); return c.z.div(c.w); })();
    }
    m.normalNode = Nd || THREE.normalViewGeometry;

    if (CU.look.envFibre > 0 && !(CU.look.finOnly > 0)) {
        const Vf = THREE.positionViewDirection.normalize();
        const Nf = Vf.sub(T.mul(T.dot(Vf))).add(N.mul(1e-3)).normalize();
        m.normalNode = mix(m.normalNode, Nf, CU.envFibre).normalize();
    }
    m.roughnessNode = CU.envRoughness;
    m.metalnessNode = float(0.0);
    const rootMask = float(1).sub(smoothstep(0.08, 0.42, hR));
    m.aoNode = float(1).sub(rootMask.mul(CU.aoRoot).mul(flex.mul(0.4).add(0.6)))
        .mul(float(1).sub(depth.sub(depthC).mul(shallow ? CU.aoDepth.mul(shallow) : CU.aoDepth))).clamp(0.45, 1.15).mul(boxDim ? layerOcc.mul(boxDim) : layerOcc);
    if (lockLit) m.aoNode = m.aoNode.mul(mix(float(1), lockLit, 0.7));

    if (typeof opts.groundOcclusion === 'function' && U) {
        const ventral = base?.thicknessMap ? texture(base.thicknessMap, rd.xy.clamp(0, 1)).level(rd.z.clamp(0, 12)).g : rd.z.mul(0.0);
        let go = opts.groundOcclusion(U, ventral);

        if (faceY) {
            const down = smoothstep(-0.35, 1.0, faceY.negate());
            go = THREE.min(go, float(1.0).sub(down.mul(nearSand).mul(mix(float(0.5), float(1.0), ventral)).mul(U.groundAO)));
        }
        m.aoNode = m.aoNode.mul(go);
    }
    m.maskShadowNode = alpha.greaterThan(float(lines ? 0.5 : cut));

    if (CU.look.shadowLift > 0) {
        m.receivedShadowPositionNode = THREE.positionWorld.add(THREE.normalWorldGeometry.mul(CU.shadowLift));
    }

    if (cap) m.receivedShadowPositionNode = (m.receivedShadowPositionNode || THREE.positionWorld).add(THREE.normalWorldGeometry.mul(cap.on.mul(0.005)));
    if (CU.look.shadowSoft > 0) m.receivedShadowNode = THREE.Fn(([s]) => mix(s, float(1.0), CU.shadowSoft.clamp(0, 1)));

    if (Number(CU.look.shadowWide) > 0) {
        const fw = CU.frame.mul(CU.ditherWalk);
        const j1 = THREE.fract(ign.add(fw.mul(0.7548776662)).add(rnd.mul(0.37)));
        const j2 = THREE.fract(ign.mul(3.0).add(fw.mul(0.5698402910)).add(rnd.mul(0.71)));
        const j3 = THREE.fract(ign.mul(7.0).add(fw.mul(0.8191725134)).add(rnd.mul(0.13)));
        const jit = vec3(j1, j2, j3).sub(0.5).mul(2.0 * Number(CU.look.shadowWide));
        m.receivedShadowPositionNode = (m.receivedShadowPositionNode || THREE.positionWorld).add(jit);
    }
    m.userData.noAutoAlphaToCoverage = true;
    m.userData.coat = true;
    if (man.form?.turn) {
        for (const q of [m, m.coatDepthMaterial]) if (q) { q.userData.coatTurn = true; q.userData.coatPuffs = !!man.form.puffs; if (man.form.body) q.userData.coatBody = Number(man.form.body); }
    }
    m.coatCut = cut;
    m.coatAlpha = alpha;
    m.name = `coat_${man.style || 'coat'}_${coatSrc?.userData?.base_material || base?.name || 'base'}`;
    if (m.coatDepthMaterial) m.coatDepthMaterial.name = `${m.name}_prepass`;

    const aoM = new THREE.MeshBasicNodeMaterial({
        side: THREE.DoubleSide, transparent: false, depthWrite: true, alphaTest: 0.001, alphaToCoverage: false,
        blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor,
        blendDst: THREE.ZeroFactor, blendEquationAlpha: THREE.AddEquation, blendSrcAlpha: THREE.OneFactor,
        blendDstAlpha: THREE.ZeroFactor, forceSinglePass: true, fog: false, toneMapped: false,
    });
    if (gapW) {

        aoM.depthWrite = false;
        aoM.blendEquationAlpha = THREE.MaxEquation;
    }
    aoM.colorNode = THREE.Fn(() => {
        if (gapW) inGapAO.and(gapW.lessThanEqual(0.001)).discard();
        else alphaAO.lessThanEqual(float(cut)).discard();
        return vec4(0.0, 0.0, 0.0, claimAO);
    })();
    aoM.userData.noAutoAlphaToCoverage = true;
    aoM.userData.coat = true;
    aoM.name = `${m.name}_ao`;
    m.coatAOMaterial = aoM;
    m.addEventListener('dispose', () => aoM.dispose());
    return m;
}

const _coatLODUpdate = new WeakMap();
export function coatDepthPrepass(mesh, CU, opts = {}) {
    const dm = mesh?.material?.coatDepthMaterial;
    if (!dm) return null;
    const pre = mesh.isSkinnedMesh ? new THREE.SkinnedMesh(mesh.geometry, dm) : new THREE.Mesh(mesh.geometry, dm);
    pre.name = `${mesh.name}_prepass`;
    pre.frustumCulled = mesh.frustumCulled;
    pre.castShadow = false;
    pre.receiveShadow = false;
    pre.userData.coatPrepass = true;
    pre.position.copy(mesh.position); pre.quaternion.copy(mesh.quaternion); pre.scale.copy(mesh.scale);
    mesh.renderOrder = (mesh.renderOrder || 0) + 1;
    pre.renderOrder = mesh.renderOrder - 1;
    (mesh.parent || opts.parent)?.add(pre);
    if (mesh.isSkinnedMesh) {
        pre.bind(mesh.skeleton, mesh.bindMatrix);
        coatPosition(dm, pre, CU, { ...opts, motionVectors: false });
    }

    Object.defineProperty(pre, 'visible', { get() { return mesh.visible; }, set() {                      }, configurable: true });
    pre.onBeforeRender = function (renderer, scene, camera) { _coatLODUpdate.get(mesh)?.(renderer, camera); };
    return pre;
}

export const HAIR_COMMON = {
    ueDiffuse: 1.0, scatter: 0.45, scatterTint: 1.0, envHair: 1.0, envSpec: 0.15, envFibre: 1.0,
    rTint: 0.0, trt: 1.0, shift: 0.035, scraggle: 0.0, curl: 0.0,
    strandRamp: 1.0,
    darkR: 1.0, darkRWidth: 1.0, darkRCool: 0.0, darkEnv: 1.0,
    strandJitter: 0.7, strandHue: 0.0, valueJitter: 0.0, hueJitter: 0.0,
    backlit: 0.6,
    covGain: 2.0, covPow: 0.5, ditherGain: 1.2, covGainFar: -1.0,
    edgeLo: 0.22, edgeHi: 0.44, edgeFade: 1.0,
    shadowLift: 0.0, shadowSoft: 0.0, layerOcc: 0.0, depthShadow: 0.0,
    lockBend: 0.0, tipFree: 0.0, pdo: 0.003, pdoTip: 0.5, pdoPrepass: 1.0, pdoRoot: 0.002, pdoDepth: 1.0,

    aoTake: 0.5, aoTakeTip: 0.5, aoTakeFar: 0.5, aoHostLo: 0.001, aoHostHi: 0.002, aoTipGap: 0.0, aoDepth: 0.6,
    hairTrans: 0.8, hairTransPow: 0.5, msFill: 0.7, msPow: 1.0, lightLo: 0.1, lightHi: 0.5, clampHue: 1.0,
    covSamples: 4.0,

};
export const HAIR_LOOKS = {

    straight: { roughness: 0.45, roughJitter: 0.3, specular: 0.3, specVar: 0.25, tilt: 0.3, tiltNoise: 0.15 },

    straight_sleek: { roughness: 0.30, roughJitter: 0.35, specular: 0.36, specVar: 0.2, tilt: 0.06, tiltNoise: 0.04,
        selfShadow: 0.9, depthShadow: 0.5, depthScatter: 0.5, shadowNear: 0.007, lockTilt: 0.03, lockSpec: 0.25,
        depthTilt: 0.05 },

    straight_fine: { roughness: 0.27, roughJitter: 0.35, specular: 0.36, specVar: 0.5, tilt: 0.06, tiltNoise: 0.04,
        selfShadow: 0.9, depthShadow: 0.9, depthScatter: 0.8, shadowNear: 0.007, lockTilt: 0.0, lockSpec: 0.0,
        depthTilt: 0.08, covGain: 1.3, covPow: 0.8, ditherGain: 1.0, layerOcc: 0.85, layerRef: 1.5, aoDepth: 0.9,
        valueJitter: 0.0, hueJitter: 0.0, strandJitter: 0.6, shadowCov: 0.7, edgeLo: 0.05, edgeHi: 0.2, edgeFade: 0.8,
        shadowWide: 0.010 },
    wavy: { roughness: 0.5, roughJitter: 0.3, specular: 0.28, specVar: 0.25, tilt: 0.3, tiltNoise: 0.2 },

    curly: { roughness: 0.65, roughJitter: 0.3, specular: 0.18, specVar: 0.3, tilt: 0.3, tiltNoise: 0.35, scatter: 0.5,
        pdo: 0.004 },
    coily: { roughness: 0.8, roughJitter: 0.25, specular: 0.1, specVar: 0.3, tilt: 0.3, tiltNoise: 0.58, scatter: 0.55,
        pdo: 0.004 },
};

const GLEAM = {
    hangs: { lampR: 3.0, rHue: 0.5, lampMost: 2.6, lampTip: 0.35, specVar: 0.6, glint: 1.2, lockWave: 0.08, lockLean: 0.07, lockGain: 0.7, lockTone: 0.30, lockRise: 0.10, lockGap: 0.5, lockAcross: 14.0, lockAlong: 85.0 },
    waves: { lampR: 2.0, rHue: 0.5, lampMost: 2.6, lampTip: 0.35, specVar: 0.6, glint: 1.0, lockWave: 0.03, lockLean: 0.05, lockGain: 0.8, lockTone: 0.30, lockRise: 0.10, lockGap: 0.6, lockAcross: 7.0, lockAlong: 85.0 },
    tied: { lampR: 2.0, rHue: 0.5, lampMost: 2.4, specVar: 0.6, glint: 1.4, lockWave: 0.06, lockLean: 0.05, lockGain: 0.75, lockTone: 0.20, lockRise: 0.08, lockGap: 0.6, lockAcross: 8.0, lockAlong: 60.0 },
    short: { lampR: 2.4, rHue: 0.5, lampMost: 2.4, specVar: 0.6, glint: 2.0, lockWave: 0.05, lockLean: 0.05, lockGain: 0.5, lockTone: 0.15, lockRise: 0.05, lockGap: 0.3, lockAcross: 7.0, lockAlong: 45.0 },
    turned: { lampR: 1.6, rHue: 0.5 },
};

const BLACK = { hangs: { lampR: 2.49 }, waves: { lampR: 1.4 }, tied: { lampR: 1.001, glint: 1.0, lockGain: 0.85, lockGap: 0.7 }, short: { lampR: 1.001, glint: 1.0, lockGain: 0.85, lockGap: 0.6 }, turned: { lampR: 1.33 } };

export function hairGleam(man, look = {}) {
    const f = man?.form ?? {}, kind = f.turn ? 'turned' : f.drawn ? 'short' : f.curtain ? (f.flow?.lock > 0.8 ? 'waves' : 'hangs') : f.flow ? 'tied' : null;
    if (!kind) return {};
    const t = Array.isArray(look.tint) ? look.tint : null, lum = t ? 0.2126 * t[0] + 0.7152 * t[1] + 0.0722 * t[2] : 1, most = t ? Math.max(...t, 1e-4) : 1, full = t ? 1 - Math.min(...t) / most : 0, S = (a, b, x) => { const q = Math.min(1, Math.max(0, (x - a) / (b - a))); return q * q * (3 - 2 * q); };
    const black = 1 - S(0.010, 0.035, lum);
    const own = { ...GLEAM[kind] }; for (const [k, v] of Object.entries(BLACK[kind])) own[k] += (v - own[k]) * black;
    return { ...own, lampPale: Math.max(1e-3, 0.8 * black), rTintDark: Math.max(1e-3, S(0.55, 0.85, full)),
        rTint: Math.max(look.rTint ?? 0, 0.7 * S(0.80, 0.88, full)) };
}
export function hairTypeLook(type = 'straight', colour = null) {

    const look = { ...HAIR_COMMON, ...(HAIR_LOOKS[type] || HAIR_LOOKS.straight) };
    const pig = colour ? HAIR_PIGMENTS[colour] : null;
    if (!pig) return look;
    const out = { ...look, ...pig, pigment: 1.0 };
    if (pig.scatter !== undefined) out.scatter = pig.scatter * (look.scatter / HAIR_COMMON.scatter);
    return out;
}

export const HAIR_PIGMENTS = {
    brown: { eumelanin: 0.4049, pheomelanin: 0.0, pigmentPath: 4.0, dyeAmount: 0.0, tint: [0.29677, 0.23484, 0.28126], rootDark: 0.552, rootDarkEnd: 0.4, tipLift: 0.0 },
    darkbrown: { eumelanin: 0.4559, pheomelanin: 0.0, pigmentPath: 4.0, dyeAmount: 0.0, tint: [0.19887, 0.14031, 0.18258], rootDark: 0.605, rootDarkEnd: 0.4, tipLift: 0.0 },
    black: { eumelanin: 0.0, pheomelanin: 0.0, pigmentPath: 4.0, dyeAmount: 0.0, tint: [0.01001, 0.0099, 0.01156], rootDark: 0.457, rootDarkEnd: 0.4, tipLift: 0.0 },
    blonde: { eumelanin: 0.2838, pheomelanin: 0.0, pigmentPath: 4.0, dyeAmount: 0.0, tint: [1.12742, 0.94895, 1.08405], rootDark: 0.896, rootDarkEnd: 0.4, tipLift: 0.0 },
    lightblonde: { eumelanin: 0.2769, pheomelanin: 0.0, pigmentPath: 4.0, dyeAmount: 0.0, tint: [1.5587, 1.36115, 1.51449], rootDark: 0.719, rootDarkEnd: 0.4, tipLift: 0.0 },
    sandy: { eumelanin: 0.0, pheomelanin: 0.0, pigmentPath: 4.0, dyeAmount: 0.0, tint: [0.414, 0.21, 0.085], rootDark: 0.75, rootDarkEnd: 0.4, tipLift: 0.05 },
    golden: { eumelanin: 0.0, pheomelanin: 0.0, pigmentPath: 4.0, dyeAmount: 0.0, tint: [0.9, 0.58, 0.285], rootDark: 0.62, rootDarkEnd: 0.4, tipLift: 0.05 },
    dirtyblonde: { eumelanin: 0.0, pheomelanin: 0.0, pigmentPath: 4.0, dyeAmount: 0.0, tint: [0.283, 0.177, 0.088], rootDark: 0.7, rootDarkEnd: 0.4, tipLift: 0.03 },
};

const HAIR_COLOUR_KEYS = { pigment: 1.0, eumelanin: 0.0, pheomelanin: 0.0, pigmentPath: 4.0, dye: [0.5, 0.5, 0.5], dyeAmount: 0.0,
    grey: 0.0, tint: [0.283, 0.177, 0.088], rootDark: 0.7, rootDarkEnd: 0.3, tipLift: 0.12, outerLift: 0.1, specular: 0.9,
    rTint: 0.8, trt: 1.0, scatter: 0.45, msFill: 0.7, strandJitter: 0.8, backlit: 0.6,
    darkTerms: 1.0, darkEnv: 1.0, darkR: 1.0, darkRWidth: 1.0, darkRCool: 0.0, rootSpec: 1.0, rootSpecEnd: 0.2,
    tipAmount: 0.0, streakAmount: 0.0, streakShare: 0.0 };

export const HAIR_COLOURS = {
    black: { tint: [0.010, 0.007, 0.005], rootDark: 0.9, tipLift: 0.04, outerLift: 0.04, specular: 0.7, rTint: 0.3, trt: 0.6,
        scatter: 0.25, msFill: 0.4, backlit: 0.25, darkEnv: 0.3, darkR: 0.75, darkRWidth: 0.65, darkRCool: 0.3, rootSpec: 0.15 },
    darkbrown: { tint: [0.026, 0.013, 0.007], rootDark: 0.8, tipLift: 0.1, outerLift: 0.08, specular: 0.7, rTint: 0.6,
        scatter: 0.35, backlit: 0.35, darkEnv: 0.4, darkR: 0.85, darkRWidth: 0.75, darkRCool: 0.1, rootSpec: 0.25 },
    brown: { tint: [0.085, 0.042, 0.018], rootDark: 0.72, tipLift: 0.14, outerLift: 0.1, specular: 0.75, rTint: 0.75, backlit: 0.5,
        darkEnv: 0.6, rootSpec: 0.6 },
    lightbrown: { tint: [0.200, 0.115, 0.055], rootDark: 0.65, tipLift: 0.18, outerLift: 0.14, specular: 0.9, rTint: 0.8 },

    darkblonde: { tint: [0.283, 0.177, 0.088], rootDark: 0.55, tipLift: 0.22, outerLift: 0.18, specular: 1.1, rTint: 0.85 },
    blonde: { tint: [0.56, 0.37, 0.19], rootDark: 0.5, tipLift: 0.2, outerLift: 0.18, specular: 1.5, rTint: 0.85, scatter: 0.5, msFill: 1.0 },

    red: { tint: [0.38, 0.110, 0.030], rootDark: 0.7, tipLift: 0.16, outerLift: 0.12, specular: 0.9, rTint: 0.35 },
    auburn: { tint: [0.085, 0.022, 0.010], rootDark: 0.75, tipLift: 0.12, outerLift: 0.1, specular: 0.75, rTint: 0.25, darkEnv: 0.6 },
    grey: { tint: [0.30, 0.29, 0.29], rootDark: 0.9, tipLift: 0.05, outerLift: 0.08, specular: 1.1, rTint: 0.2, strandJitter: 1.0 },
    white: { tint: [0.78, 0.76, 0.72], rootDark: 0.95, tipLift: 0.03, outerLift: 0.05, specular: 1.2, rTint: 0.2, scatter: 0.55, msFill: 1.0 },
};
const HAIR_COLOUR_ALIAS = { 'dark brown': 'darkbrown', 'light brown': 'lightbrown', 'dark blonde': 'darkblonde',
    dirtyblonde: 'darkblonde', gray: 'grey', ginger: 'red' };

export function hairColourLook(colour) {
    if (colour == null) return null;
    if (typeof colour === 'object' && !colour.isColor) return { ...HAIR_COLOUR_KEYS, ...colour };
    if (typeof colour === 'string') {
        const k = HAIR_COLOUR_ALIAS[colour.toLowerCase()] || colour.toLowerCase();
        if (HAIR_COLOURS[k]) return { ...HAIR_COLOUR_KEYS, ...HAIR_COLOURS[k] };
        if (HAIR_PIGMENTS[colour]) return { ...HAIR_COLOUR_KEYS, ...HAIR_PIGMENTS[colour] };

        if (!/^#[0-9a-f]{3,8}$|^(rgb|hsl)a?\(/i.test(colour.trim()) && !(colour.toLowerCase() in (THREE.Color.NAMES || {}))) return null;
    }
    let c;
    try { c = colour.isColor ? colour : new THREE.Color(colour); } catch (_) { return null; }
    if (![c.r, c.g, c.b].every(Number.isFinite)) return null;
    const lum = 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b;
    const w = Math.min(1, Math.max(0, (lum - 0.01) / 0.39));
    return { ...HAIR_COLOUR_KEYS, tint: [c.r, c.g, c.b], rootDark: 0.5, rootDarkEnd: 0.12, tipLift: 0.1, outerLift: 0.1,
        specular: 0.55 + 0.95 * w * w * (3 - 2 * w), rTint: 0.7, scatter: 0.45 + 0.1 * w, msFill: 0.7 + 0.4 * w };
}

function greyLead(CU, at) {

    if (CU.look.greyZones?.isTexture) return THREE.texture(CU.look.greyZones, at).r.mul(CU.greyTemple).clamp(0, 1);
    let lead = THREE.float(0);
    for (const z of (CU.look.greyZones || [])) {
        const du = at.x.sub(z[0]).div(z[2]), dv = at.y.sub(z[1]).div(z[3]);
        lead = THREE.max(lead, THREE.exp(du.mul(du).add(dv.mul(dv)).mul(-0.5)).mul(z[4] ?? 1));
    }
    return lead.mul(CU.greyTemple).clamp(0, 1);
}

export function hairSecondColours(o = {}) {
    const read = (v) => (v == null || v === false || v === 'none' ? null : typeof v === 'object' && !v.isColor && !Array.isArray(v) ? { ...v, colour: v.colour ?? v.color } : { colour: v }), num = (v, d, lo = 0, hi = 1) => (Number.isFinite(+v) && v != null ? Math.min(hi, Math.max(lo, +v)) : d);
    const out = { tipAmount: 0.0, streakAmount: 0.0, streakShare: 0.0 }, t = read(o.tips), s = read(o.highlights), tc = t && hairColourLook(t.colour), sc = s && hairColourLook(s.colour);
    if (tc) Object.assign(out, { tipTint: tc.tint, tipAmount: num(t.amount, 1), tipFrom: num(t.from, 0.35), tipTo: num(t.to, 0.85) });
    if (sc) Object.assign(out, { streakTint: sc.tint, streakAmount: num(s.amount, 0.85), streakShare: num(s.share, 0.3) });
    return out;
}

export function hairColourIsNatural(colour) {
    if (typeof colour !== 'string') return false;
    const k = HAIR_COLOUR_ALIAS[colour.toLowerCase()] || colour.toLowerCase();
    return !!(HAIR_COLOURS[k] || HAIR_PIGMENTS[colour]);
}

const GREY_HAIR = [0.78, 0.76, 0.72];
function greyMass(col, q, deep) {
    return THREE.mix(col, THREE.vec3(...GREY_HAIR), q.max(1e-5).pow(deep));
}

function greyShare(CU, at) {
    const { float, smoothstep } = THREE;
    const s = CU.grey.clamp(1e-5, 0.9999);
    const lead = greyLead(CU, at).sub(0.2).mul(float(1).sub(smoothstep(0.45, 0.9, s)));
    const odds = s.div(float(1).sub(s)).mul(THREE.exp(lead.mul(1.2)));
    return odds.div(odds.add(1.0)).mul(THREE.step(1e-4, CU.grey));
}

function thinShare(CU, at) {
    return THREE.texture(CU.look.greyZones, at).g.mul(CU.thin).clamp(0, 1);
}

export function greyZoneMap(geometry, n = 96) {
    const P = geometry?.attributes?.position, UV = geometry?.attributes?.uv;
    if (!P || !UV) return null;
    let top = -Infinity;
    for (let i = 0; i < P.count; i++) top = Math.max(top, P.getY(i));
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
    for (let i = 0; i < P.count; i++) {
        if (P.getY(i) < top - 0.08) continue;
        x0 = Math.min(x0, P.getX(i)); x1 = Math.max(x1, P.getX(i)); z0 = Math.min(z0, P.getZ(i)); z1 = Math.max(z1, P.getZ(i));
    }
    const cx = 0.5 * (x0 + x1), cy = top - 0.074, cz = 0.5 * (z0 + z1);
    const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

    const I = geometry.index;
    if (I) n = Math.max(n, 256);
    let g = new Float32Array(n * n).fill(-1), thin = new Float32Array(n * n).fill(-1);
    const G0 = I && new Float32Array(P.count), T0 = I && new Float32Array(P.count);
    for (let i = 0; i < P.count; i++) {
        const dx = P.getX(i) - cx, dy = P.getY(i) - cy, dz = P.getZ(i) - cz;
        const f = dz / Math.max(Math.hypot(dx, dz), 1e-6), up = dy / Math.max(Math.hypot(dx, dy, dz), 1e-6);
        const temple = sm(-0.15, 0.2, f) * (1 - sm(0.6, 0.85, f)) * (1 - sm(0.2, 0.5, up));
        const side = 0.6 * sm(-0.8, -0.45, f) * (1 - sm(-0.15, 0.2, f)) * (1 - sm(0.15, 0.45, up));
        const front = 0.35 * sm(0.5, 0.85, f) * (1 - sm(0.55, 0.8, up));

        const lost = sm(0.42, 0.80, up) * (0.62 + 0.38 * sm(0.55, -0.35, f * Math.sqrt(1 - up * up) * 1.6)) * (1 - 0.6 * sm(0.45, 0.75, f * Math.sqrt(1 - up * up) * 1.6));
        if (I) { G0[i] = Math.max(temple, side, front); T0[i] = lost; continue; }
        const u = Math.min(n - 1, Math.max(0, Math.floor(UV.getX(i) * n))), v = Math.min(n - 1, Math.max(0, Math.floor(UV.getY(i) * n)));
        g[v * n + u] = Math.max(g[v * n + u], temple, side, front);
        thin[v * n + u] = Math.max(thin[v * n + u], lost);
    }
    for (let t = 0; I && t + 2 < I.count; t += 3) {
        const a = I.getX(t), b = I.getX(t + 1), c = I.getX(t + 2);
        const ax = UV.getX(a) * n - 0.5, ay = UV.getY(a) * n - 0.5, bx = UV.getX(b) * n - 0.5 - ax, by = UV.getY(b) * n - 0.5 - ay, qx = UV.getX(c) * n - 0.5 - ax, qy = UV.getY(c) * n - 0.5 - ay, det = bx * qy - by * qx;
        if (Math.abs(det) < 1e-9) continue;
        const u1 = Math.min(n - 1, Math.floor(ax + Math.max(0, bx, qx))), v1 = Math.min(n - 1, Math.floor(ay + Math.max(0, by, qy)));
        for (let v = Math.max(0, Math.ceil(ay + Math.min(0, by, qy))); v <= v1; v++) for (let u = Math.max(0, Math.ceil(ax + Math.min(0, bx, qx))); u <= u1; u++) {
            const p = ((u - ax) * qy - (v - ay) * qx) / det, q = (bx * (v - ay) - by * (u - ax)) / det;
            if (p < -1e-4 || q < -1e-4 || p + q > 1.0001) continue;
            g[v * n + u] = G0[a] + p * (G0[b] - G0[a]) + q * (G0[c] - G0[a]);
            thin[v * n + u] = T0[a] + p * (T0[b] - T0[a]) + q * (T0[c] - T0[a]);
        }
    }
    const fill = (g) => {
        for (let pass = 0; pass < (I ? 8 : 9); pass++) {
            const h = g.slice();
            for (let v = 0; v < n; v++) for (let u = 0; u < n; u++) {
                if (pass < 8 && g[v * n + u] >= 0) continue;
                let s = 0, w = 0;
                for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) {
                    const q = g[Math.min(n - 1, Math.max(0, v + b)) * n + Math.min(n - 1, Math.max(0, u + a))];
                    if (q >= 0) { s += q; w++; }
                }
                if (w) h[v * n + u] = s / w;
            }
            g = h;
        }
        return g;
    };
    g = fill(g); thin = fill(thin);
    const tex = new THREE.DataTexture(Uint8Array.from({ length: 2 * n * n }, (_, i) => Math.round(255 * Math.min(1, Math.max(0, (i & 1 ? thin : g)[i >> 1])))), n, n, THREE.RGFormat);
    tex.colorSpace = THREE.NoColorSpace;
    tex.minFilter = THREE.LinearFilter; tex.magFilter = THREE.LinearFilter; tex.generateMipmaps = false;
    tex.needsUpdate = true;
    return tex;
}

export function hairGreyLook(look, white, share, opts = {}) {
    const g = Math.min(1, Math.max(0, +share || 0));
    const keep = new Set(opts.keep || []);
    const out = { ...look, greyOwn: 1, greyZones: opts.zones || null, grey: g };
    if (!keep.has('greyTemple')) out.greyTemple = (opts.temple ?? 1) * (opts.coily ? 0.4 : 1);
    if (!keep.has('greyLock')) out.greyLock = opts.lock ?? 0.2;
    out.thin = Math.min(1, Math.max(0, +opts.thin || 0));
    if (!white || g <= 0) return out;
    const w = Math.pow(g, Number(out.greyDeep ?? COAT_LOOK.greyDeep));
    const skip = new Set(['tint', 'rootDark', 'rootDarkEnd', 'darkEnv', 'darkR', 'darkRWidth', 'darkRCool', 'rootSpec', 'rootSpecEnd',
        'grey', 'greyOwn', 'greyTemple', 'greyLock', 'greyStreak', 'greyStreakLow', 'greyHair', 'greyDeep', 'greyCoil',
        'tipAmount', 'tipFrom', 'tipTo', 'streakAmount', 'streakShare', ...keep]);
    for (const [k, v] of Object.entries(white)) {
        if (skip.has(k) || typeof v !== 'number' || typeof look[k] !== 'number' || BUILD_KEYS.includes(k)) continue;
        out[k] = look[k] + (v - look[k]) * w;
    }
    return out;
}

export function studyCapMaterial(alphaTex, dirTex, CU, opts = {}) {
    const { texture, uv, float, vec3, vec4, mix } = THREE;
    for (const t of [alphaTex, dirTex]) if (t) t.colorSpace = THREE.NoColorSpace;
    const a = texture(alphaTex, uv()).bias(CU.mipBias).r;
    const d = texture(dirTex, uv()).bias(CU.mipBias);
    const id = d.g, depthR = d.r;
    const N = THREE.normalViewGeometry.normalize();
    const V = THREE.positionViewDirection.normalize();
    const ndv = N.dot(V).abs().clamp(0, 1);
    const edge = mix(ndv.mul(1.5).clamp(0, 1), float(1), depthR.mul(depthR));
    const op = a.mul(opts.opacity ?? 0.5).mul(edge).clamp(0, 1);
    let col = vec3(CU.color);
    if (CU.look.pigment > 0) {
        const sigma = vec3(0.419, 0.697, 1.37).mul(CU.eumelanin).add(vec3(0.187, 0.4, 1.05).mul(CU.pheomelanin));
        let pig = THREE.exp(sigma.mul(CU.pigmentPath).negate());
        pig = mix(pig, pig.mul(CU.dye).mul(2.0).clamp(0, 1), CU.dyeAmount);
        col = mix(col, pig, CU.pigment);
    }
    col = col.mul(CU.tint).mul(CU.rootDark).mul(float(1).add(id.sub(0.5).mul(2.0).mul(CU.strandJitter))).clamp(0, 0.98);
    const f = float(1).sub(ndv);
    const aoMin = opts.aoMin ?? 0.45;
    const ao = float(aoMin).add(float(1.2 - aoMin).mul(float(1).add(depthR.sub(1.0).mul(float(1).sub(f)).mul(0.7))))
        .clamp(0, 1);
    const { CoatNodeMaterial } = coatClasses();
    const m = new CoatNodeMaterial({ metalness: 0, roughness: 0.6, side: THREE.FrontSide, transparent: true, depthWrite: false,
        alphaToCoverage: false });
    m.coatNodes = {
        T: N, h: float(0.0), rough: float(opts.roughness ?? 0.37), specular: float(0.5), shift: CU.shift,
        backlit: float(0.0), envSpec: CU.envSpec, trt: float(1.0), ttBundle: CU.ttBundle, Nd: null, ndComp: null,
        rTint: null, dark: null, matte: null, matteFace: CU.matteFace, ue: float(1.0), specK: null,
        scatterW: float(opts.scatter ?? 0.4), wrap: CU.wrap, wrapMix: CU.wrapMix, shadowH: float(1.0), ttMask: float(0.0),
        free: float(0.0), kkGain: CU.kkGain, velvet: null,
    };
    m.colorNode = vec4(col, op);
    m.normalNode = THREE.normalViewGeometry;
    m.aoNode = ao;
    m.roughnessNode = CU.envRoughness;
    m.metalnessNode = float(0.0);
    m.userData.noAutoAlphaToCoverage = true;
    m.name = 'depth_height_haircap';
    return m;
}

export function capMaterial(capTex, CU, opts = {}) {
    const { texture, uv, float, vec3, vec4, mix, smoothstep } = THREE;
    capTex.colorSpace = THREE.NoColorSpace;
    const c = texture(capTex, uv()).bias(CU.mipBias);
    const cover = c.r, val = c.g, rootW = c.b;
    let col = vec3(CU.color);
    if (CU.look.pigment > 0) {
        const sigma = vec3(0.419, 0.697, 1.37).mul(CU.eumelanin).add(vec3(0.187, 0.4, 1.05).mul(CU.pheomelanin));
        let pig = THREE.exp(sigma.mul(CU.pigmentPath).negate());
        pig = mix(pig, pig.mul(CU.dye).mul(2.0).clamp(0, 1), CU.dyeAmount);
        col = mix(col, pig, CU.pigment);
    }
    col = col.mul(CU.tint);
    const rootDark = mix(CU.rootDark, float(1), rootW);
    const rgb = col.mul(rootDark).mul(mix(CU.capGap, float(1.0), val)).mul(CU.capValue).clamp(0, 0.98);
    const T = THREE.tangentView.normalize();
    const lum = THREE.dot(rgb, vec3(0.2126, 0.7152, 0.0722));
    const { CoatNodeMaterial } = coatClasses();
    const m = new CoatNodeMaterial({ metalness: 0, roughness: CU.look.envRoughness, side: THREE.FrontSide,
        transparent: false, depthWrite: true, alphaTest: opts.alphaCut ?? 0.5, alphaToCoverage: false });
    m.coatNodes = {
        T, h: float(0.1), rough: CU.roughness, specular: CU.specular.mul(CU.capSpec), shift: CU.shift,
        backlit: float(0.0), envSpec: CU.envSpec, trt: CU.trt, ttBundle: CU.ttBundle, Nd: null, ndComp: null,
        rTint: CU.look.rTint ? CU.rTint : null, dark: null, matte: null, matteFace: CU.matteFace,
        ue: CU.look.ueDiffuse > 0 ? CU.ueDiffuse : null, envHair: CU.look.envHair > 0 ? CU.envHair : null, specK: null,
        scatterTint: CU.look.scatterTint > 0 ? CU.scatterTint : null,
        ms: CU.look.msFill > 0 ? { gain: CU.msFill, p: CU.msPow } : null,
        light: CU.look.msFill > 0 ? smoothstep(CU.lightLo, CU.lightHi.max(CU.lightLo.add(1e-3)), THREE.dot(col, vec3(0.2126, 0.7152, 0.0722))) : null,
        scatterW: CU.look.ueDiffuse > 0
            ? mix(CU.scatter.mul(smoothstep(0.02, 0.35, lum).mul(0.7).add(0.3)), CU.scatter, CU.ueDiffuse)
            : CU.scatter.mul(smoothstep(0.02, 0.35, lum).mul(0.7).add(0.3)),
        wrap: CU.wrap, wrapMix: CU.wrapMix, shadowH: CU.selfShadow, ttMask: float(0.0), free: float(0.0),
        kkGain: CU.kkGain, velvet: null,
    };
    m.colorNode = vec4(rgb, cover);
    m.normalNode = THREE.normalViewGeometry;
    m.aoNode = CU.capAO;
    m.roughnessNode = CU.envRoughness;
    m.metalnessNode = float(0.0);
    m.userData.noAutoAlphaToCoverage = true;
    m.name = 'hair_cap';
    return m;
}

export function coatPosition(m, mesh, CU, opts = {}) {

    const { attribute, float, vec4, sin, max } = THREE;
    const names = coatAttributeNames(mesh.geometry);
    const fd = attribute(names.furData, 'vec4');
    const h = fd.y.clamp(0, 1);
    const rnd = fd.x.clamp(0, 1);
    const flex = m.userData?.coatLines ? THREE.float(Number(m.userData.coatLines.flex)) : fd.w.clamp(0, 1);
    const N = THREE.normalLocal.normalize();
    const T0 = THREE.tangentLocal;
    const T = T0.sub(N.mul(N.dot(T0))).normalize();
    const B = N.cross(T).normalize();
    const P0 = THREE.positionLocal;
    const centre = attribute(names.furCenter, 'vec3');
    const sk = THREE.skinning(mesh);
    const C0 = sk.getSkinnedPosition(undefined, centre);
    const Ps = sk.getSkinnedPosition(undefined, P0);
    const skinNT = sk.getSkinnedNormalAndTangent();
    const Ns = skinNT.skinNormal.normalize();
    const Ts = skinNT.skinTangent.sub(Ns.mul(Ns.dot(skinNT.skinTangent))).normalize();
    const Bs = Ns.cross(Ts).normalize();
    const t = THREE.time;

    const dispAt = (tt, Cc) => {

        const phase = tt.mul(CU.windSpeed).add(rnd.sub(0.5).mul(0.35)).add(Cc.z.mul(1.70)).add(Cc.x.mul(0.43));
        const gust0 = sin(tt.mul(0.23).add(Cc.x.mul(1.13)).sub(Cc.z.mul(0.71)));
        const sway = T.mul(sin(phase).mul(0.35).add(gust0.mul(0.65))).add(B.mul(sin(phase.mul(1.37).add(2.10)).mul(0.18)))
            .mul(CU.sway);

        const Wl = CU.windLocal;
        const Wt = Wl.sub(Ns.mul(Ns.dot(Wl)));
        const gust = sin(tt.mul(CU.windFreq).sub(Cc.dot(Wl).mul(CU.windK))).mul(0.5).add(0.5);
        const flutter = sin(tt.mul(CU.windFreq.mul(3.1)).add(rnd.mul(6.2832)).sub(Cc.dot(Wl).mul(CU.windK.mul(2.3))));
        const windS = Wt.mul(gust.mul(0.75).add(0.25)).add(Bs.mul(flutter.mul(0.12))).mul(CU.wind);
        const wind = T.mul(windS.dot(Ts)).add(B.mul(windS.dot(Bs)));
        return sway.add(wind).mul(h.mul(h)).mul(flex);
    };

    const lash = opts.blinkLash;
    const lever = lash ? THREE.attribute('_lashlever','vec4') : null, swung = {};
    const bend = (state) => {
        const right=THREE.step(0.,lever.w);
        const level=THREE.mix(state.z,state.w,right);
        const cut=lever.w.abs().sub(1.).clamp(0.,1.).mul(level);

        const close=THREE.mix(state.x,state.y,right);
        const fit=THREE.attribute('_lashrelief','vec4');
        const away=fit.x;
        const track=state===lash.prev?lash.trackPrev:lash.track;
        const seat=track?track.element(THREE.int(fit.y.negate().max(0))):null;
        const outer=THREE.step(.000001,fit.y);

        const inner=THREE.float(1).sub(outer);
        const lower=THREE.step(.000001,lever.z).mul(inner);
        const topTurn=THREE.mix(THREE.float(1).sub(cut),level.mul(.46).add(.54),outer);
        const turn=THREE.mix(topTurn,level.mul(.84).add(.16),lower);
        const release=THREE.float(1).sub(level.mul(THREE.float(1).sub(close)));
        let a=close.mul(lever.z).mul(turn).sub(away.mul(release));
        if(lash.medial){
            const nasal=state===lash.prev?lash.medialPrev:lash.medial;
            const down=lever.w.abs().sub(1).clamp(0,1);
            const scale=THREE.mix(down,THREE.float(1),THREE.smoothstep(.12,.95,level));
            const angle=fit.z.max(0).add(fit.z.negate().max(0).mul(scale));
            a=a.add(angle.mul(inner).mul(THREE.mix(nasal.x,nasal.y,right)));
        }
        if(seat)a=a.add(seat.z);
        const c = THREE.cos(a).sub(1), s = THREE.sin(a);
        const dy=lever.x.mul(c).sub(lever.y.mul(s));
        const phase=state===lash.prev?lash.fanPrev:lash.fan;
        const progress=THREE.mix(phase.x,phase.y,right);
        const extra=fit.y.sub(1).max(0).mul(right.mul(2).sub(1))
            .mul(level.mul(.72).add(.28)).mul(progress).mul(THREE.float(1).sub(close.mul(.52)));
        const tilt=fit.w.mul(close).add(extra);
        const ct=THREE.cos(tilt).sub(1), st=THREE.sin(tilt);
        const y1=lever.x.add(dy);
        const turned=swung[state===lash.prev?'prev':'now']={a,tilt,open:null};
        let offset=THREE.vec3(fit.z.mul(ct).sub(y1.mul(st)),
            dy.add(fit.z.mul(st)).add(y1.mul(ct)),lever.x.mul(s).add(lever.y.mul(c)));
        if(lash.lift){
            const drawn=state===lash.prev?lash.liftPrev:lash.lift, left=THREE.step(0.,THREE.positionGeometry.x), at=n=>THREE.attribute(n,'vec3');
            const open=THREE.mix(state.w,state.z,left).mul(THREE.smoothstep(lash.hold[0],lash.hold[1],THREE.mix(state.y,state.x,left)).oneMinus());
            turned.open=open;
            offset=offset.add(at('_lashrest').add(at('_lashup').mul(THREE.mix(drawn.y,drawn.x,left))).add(at('_lashwide').mul(THREE.mix(drawn.w,drawn.z,left))).mul(open));
        }
        return seat?offset.add(THREE.vec3(seat.w,seat.x,seat.y)):offset;
    };
    const disp = lash ? dispAt(t,C0).add(bend(lash.now)) : dispAt(t, C0);
    const P = P0.add(disp);

    const ndc = (q) => {
        const clip = THREE.cameraProjectionMatrix.mul(THREE.modelViewMatrix.mul(vec4(q, 1.0)));
        return clip.xy.div(clip.w.abs().max(1e-5));
    };
    const ssaa = CU.ssaa || (CU.ssaa = THREE.uniform(globalThis.SSAA_FACTOR ?? 1.0));

    let off = P0.sub(centre), offPosed = null;
    if (m.userData?.coatTurn) {
        const turn = fd.w.sub(1.0).clamp(0, 1);
        const sgn = THREE.sign(fd.z);
        const half = off.length();
        const rest = off.mul(sgn).div(half.max(1e-6));
        const eye = THREE.modelWorldMatrixInverse.mul(vec4(THREE.cameraPosition, 1.0)).xyz.sub(C0);
        const W0 = eye.cross(Ts);
        const W = W0.div(W0.length().max(1e-6));
        const toBind = (q) => N.mul(q.dot(Ns)).add(T.mul(q.dot(Ts))).add(B.mul(q.dot(Bs)));
        const toPosed = (q) => Ns.mul(q.dot(N)).add(Ts.mul(q.dot(T))).add(Bs.mul(q.dot(B)));
        const d0 = THREE.mix(toPosed(rest), W, turn);

        const endOn = W0.length().div(eye.length().mul(Ts.length()).max(1e-6)), slim = THREE.mix(THREE.float(0.45), THREE.float(1.0), THREE.smoothstep(0.08, 0.55, endOn));
        let d = d0.div(d0.length().max(1e-6)).mul(half.mul(slim)).mul(sgn);

        if (m.userData.coatPuffs) {
            const E = eye.div(eye.length().max(1e-6));
            const v = Ns.cross(E), o = toPosed(off);
            const f = o.add(v.cross(o)).add(v.cross(v.cross(o)).div(Ns.dot(E).add(1.0).max(0.08)));
            d = THREE.mix(d, f, THREE.step(2.5, fd.w));
        }
        const still = THREE.step(turn, 1e-3);
        offPosed = THREE.mix(d, Ps.sub(C0), still);
        off = THREE.mix(toBind(d), off, still);
    }

    const lines = m.userData?.coatLines ?? null;
    if (lines) {
        const q = swung.now ?? null, rest = q?.open && lash.way ? T0.add(attribute('_lashway', 'vec3').mul(q.open)) : T0;
        let way = rest;
        if (q) { const ca = THREE.cos(q.a), sa = THREE.sin(q.a), ct = THREE.cos(q.tilt), st = THREE.sin(q.tilt), y = rest.y.mul(ca).sub(rest.z.mul(sa)), z = rest.y.mul(sa).add(rest.z.mul(ca)); way = THREE.vec3(rest.x.mul(ct).sub(y.mul(st)), rest.x.mul(st).add(y.mul(ct)), z); }
        const posed = Ns.mul(way.dot(N)).add(Ts.mul(way.dot(T))).add(Bs.mul(way.dot(B))), C1 = sk.getSkinnedPosition(undefined, centre.add(disp));
        const W0 = THREE.modelWorldMatrixInverse.mul(vec4(THREE.cameraPosition, 1.0)).xyz.sub(C1).cross(posed), W = W0.div(W0.length().max(1e-9));
        const px = THREE.screenSize.y.mul(0.5).mul(THREE.cameraProjectionMatrix.element(1).y).div(THREE.modelViewMatrix.mul(vec4(C1, 1.0)).z.negate().max(1e-4));
        const half = lineHalf(lines, h, attribute(names.rootData, 'vec4').z, CU).add(float(LINE_POINT + 0.35).div(px)).mul(1.06).add(Number(lines.bend_mm) * 1e-3);
        const at = THREE.cameraProjectionMatrix.mul(THREE.modelViewMatrix.mul(vec4(C1, 1.0))), to = THREE.cameraProjectionMatrix.mul(THREE.modelViewMatrix.mul(vec4(posed, 0.0))), run = to.xy.mul(at.w).sub(at.xy.mul(to.w)).mul(THREE.screenSize);
        mesh.userData.lineRun = run.div(run.length().max(1e-12));
        offPosed = W.mul(half).mul(THREE.sign(fd.z));
        off = N.mul(offPosed.dot(Ns)).add(T.mul(offPosed.dot(Ts))).add(B.mul(offPosed.dot(Bs)));
    }
    const halfPx = ndc(offPosed ? C0.add(offPosed) : Ps).sub(ndc(C0)).mul(THREE.screenSize.mul(0.5)).length().max(0.05);
    const floorScale = CU.minPx.mul(ssaa).mul(0.5).div(halfPx).clamp(1.0, CU.maxWidth);
    let scale = lines ? float(1.0) : max(floorScale, CU.widthScale);
    if (CU.look.finOnly > 0) {

        const nV = THREE.modelViewMatrix.mul(vec4(Ns, 0.0)).xyz.normalize();
        const vV = THREE.modelViewMatrix.mul(vec4(C0, 1.0)).xyz.normalize().negate();
        const faceOn = THREE.step(CU.finHi.add(0.12), nV.dot(vV).abs()).mul(THREE.step(0.5, CU.finOnly));
        scale = scale.mul(float(1).sub(faceOn));
    }

    const over = opts.overCloth ?? null, flat = over && offPosed ? THREE.step(fd.w.sub(1.0), 1e-3) : null;

    const wide = flat ? (m.userData.coatBody ? off.length().mul(m.userData.coatBody) : off.length()).toVar() : null, askedFirst = () => { wide?.toStack(); };
    const word = !over ? null : (flat ? over.last(THREE.mix(C0, Ps, flat), THREE.mix(wide.add(over.round), float(over.keeps), flat)) : over.last(Ps, float(over.keeps))).toVar();
    const outOf = word ? N.mul(word.xyz.dot(Ns)).add(T.mul(word.xyz.dot(Ts))).add(B.mul(word.xyz.dot(Bs))) : null;

    const pos = word ? centre.add(off.mul(scale)).add(disp).add(outOf) : centre.add(off.mul(scale)).add(disp);

    if (opts.motionVectors === false) {
        m.positionNode = lines ? THREE.Fn(() => { lineRun(CU).assign(mesh.userData.lineRun); return pos; })() : word ? THREE.Fn(() => { askedFirst(); over.share.assign(word.w); return pos; })() : pos;
    } else {
        const nBones = mesh.skeleton?.bones?.length || 0;
        m.positionNode = THREE.Fn((builder) => {
            askedFirst();
            if (nBones > 0 && builder.needsPreviousData()) {
                const prevBones = THREE.referenceBuffer('skeleton.previousBoneMatrices', 'mat4', nBones);
                const Cp0 = sk.getSkinnedPosition(prevBones, centre);
                let dp = dispAt(t.sub(THREE.deltaTime), Cp0);
                if(lash) dp=dp.add(bend(lash.prev));
                if (word) dp = dp.add(outOf);
                THREE.positionPrevious.assign(centre.add((offPosed ? off : THREE.positionPrevious.sub(centre)).mul(scale)).add(dp));
            }
            if (word) over.share.assign(word.w);
            if (lines) lineRun(CU).assign(mesh.userData.lineRun);
            return pos;
        })();
    }

    if (CU.look.finOnly > 0 && CU.finPush) {
        m.vertexNode = THREE.Fn(() => {
            const Pm = THREE.cameraProjectionMatrix;
            const clip = Pm.mul(vec4(THREE.positionView, 1.0)).toVar();
            const t = CU.finPush.mul(CU.finOnly.clamp(0, 1));
            const back = t.div(THREE.positionView.length().add(t));
            const dz = Pm.element(3).element(2).mul(back).mul(float(1).sub(Pm.element(3).element(3)));
            return vec4(clip.x, clip.y, clip.z.sub(dz), clip.w);
        })();
    }

    if (word && !m.vertexNode) {
        const v = THREE.positionView, by = over.U.by.mul(over.share), Pm = THREE.cameraProjectionMatrix;
        m.vertexNode = Pm.mul(vec4(v.mul(float(1).sub(by.div(v.length().max(0.2)).mul(float(1).sub(Pm.element(3).element(3))))), 1));
    }
    if (over) mesh.userData.overCloth = over;

    m.castShadowPositionNode = offPosed ? centre.add(off).add(disp) : P;
    if (word) { const p = m.castShadowPositionNode; m.castShadowPositionNode = THREE.Fn(() => { askedFirst(); over.share.assign(word.w); return p.add(outOf); })(); }

    if (m.coatAOMaterial) {
        m.coatAOMaterial.positionNode = m.positionNode;
        if (m.vertexNode) m.coatAOMaterial.vertexNode = m.vertexNode;
    }
    return m;
}

export function coatNdv() {

    return THREE.normalViewGeometry.dot(THREE.positionViewDirection).abs().clamp(0.0, 1.0);
}

export function setCoatOpacity(m, opacity) {

    m.transparent = true;
    m.blending = THREE.NormalBlending;
    m.forceSinglePass = true;
    m.depthWrite = true;
    m.opacityNode = opacity;
    m.alphaTestNode = THREE.float(0.001).mul(opacity);
    m.needsUpdate = true;

    const a = m.coatAOMaterial;
    if (a) {
        a.transparent = true;
        a.blending = THREE.NormalBlending;
        a.forceSinglePass = true;
        a.depthWrite = true;
        a.opacityNode = opacity;
        a.alphaTestNode = THREE.float(0.001).mul(opacity);
        a.needsUpdate = true;
    }
    return m;
}

export function coatSkinLayer(m, pack, CU, baseMap = null, tip = null) {

    const { texture, uv, float, mix, smoothstep, vec3 } = THREE;
    if (!pack) return m;
    pack.colorSpace = THREE.NoColorSpace;
    const pk = texture(pack, uv());
    const dens = pk.r.mul(CU.layerW).clamp(0, 1);

    if (CU.look.layerFlat > 0 || CU.look.layerBump > 0) {
        const skinN = m.normalNode || THREE.normalView;
        const furN = CU.look.layerBump > 0 ? THREE.bumpMap(texture(pack, uv()).g, CU.layerBump) : THREE.normalView;
        m.normalNode = mix(skinN, furN, dens.mul(CU.layerFlat).clamp(0, 1)).normalize();
    }
    const skinCol = m.colorNode ? vec3(m.colorNode.xyz ?? m.colorNode) : vec3(0.2);

    const hRep = 0.72;
    const tipW = ((x) => x * x * (3 - 2 * x))(Math.min(1, Math.max(0, (hRep - 0.35) / 0.65)));
    const avg = mix(CU.rootDark, float(1), smoothstep(0.0, CU.rootDarkEnd.max(1e-3), float(hRep)))
        .mul(float(1).add(CU.tipLift.mul(tipW)));

    const detail = float(1).add(pk.g.sub(0.45).mul(2.0).mul(CU.layerDetail)).clamp(0.4, 1.6);

    let under = skinCol;
    if (baseMap && CU.look.layerSoften > 0) {

        const { dFdx, dFdy, max, vec2: v2 } = THREE;
        const W = baseMap.image?.width || 1024, H = baseMap.image?.height || W;
        const tuv = uv().mul(v2(W, H));
        const tpp = max(v2(dFdx(tuv.x), dFdx(tuv.y)).length(), v2(dFdy(tuv.x), dFdy(tuv.y)).length()).max(1e-6);
        const lod0 = tpp.log2();
        const mpp = max(dFdx(THREE.positionWorld).length(), dFdy(THREE.positionWorld).length()).max(1e-9);
        const lodSoft = CU.layerSoftenMm.mul(1e-3).mul(tpp).div(mpp).max(1e-6).log2();
        const lod1 = lodSoft.clamp(lod0, lod0.add(CU.layerSoften));
        const wS = smoothstep(0.0, 1.0, lod1.sub(lod0));
        const a0 = texture(baseMap, uv()).rgb.max(0.02);
        const a1 = texture(baseMap, uv()).level(lod1.max(0.0)).rgb;
        under = mix(skinCol, skinCol.mul(a1.div(a0).clamp(0.5, 2.0)), wS);
    }

    const setName = String(m.name || '').replace(/_(bestiary|remix)$/, '');
    const tone = CU.layerToneBy?.[setName] ?? CU.layerTone ?? vec3(1.0);
    let furCol = mix(under, CU.color, CU.colorMix).mul(CU.tint).mul(tone).mul(avg).mul(detail).clamp(0, 0.98);

    if (tip && CU.look.tipMix > 0) {
        tip.colorSpace = THREE.NoColorSpace;
        const tp = texture(tip, uv());
        const tipCol = mix(tp.rgb.max(0.0).pow(vec3(2.2)), CU.color, CU.colorMix).mul(CU.tint).mul(tone).mul(detail);
        const wT = tp.a.mul(CU.tipShare).mul(CU.tipMix).mul(CU.layerTip).mul(float(1).sub(CU.closeW)).clamp(0, 1);
        furCol = mix(furCol, tipCol, wT).clamp(0, 0.98);
    }

    const ndv0 = THREE.normalView.dot(THREE.positionViewDirection).clamp(0.0, 1.0);

    const finCoat = CU.look.finOnly > 0;
    const edgeFloor = finCoat ? CU.finEdge.mul(CU.finW).clamp(0, 0.95) : null;
    const ndv = finCoat ? ndv0.max(edgeFloor) : ndv0;

    const inW = CU.layerInterior.mul(pk.r).mul(CU.closeW).clamp(0, 1);
    const topW = float(1).sub(inW);
    const rim = float(1).sub(ndv).pow(2.5).mul(CU.layerSheen).mul(topW);

    const deep = float(1).sub(CU.layerDeep.mul(pk.r).mul(CU.closeW).clamp(0, 1));
    m.colorNode = mix(skinCol, furCol.add(furCol.mul(rim)).mul(deep).clamp(0, 0.98), dens);

    if (typeof m.setupLightingModel === 'function') {

        const specK = mix(float(1.0), CU.layerSpec.mul(topW), dens);
        const sheenCol = CU.look.sheen > 0 ? mix(furCol, vec3(1.0), CU.sheenTint).mul(CU.sheen).mul(dens).mul(topW) : null;

        const lobeN = finCoat ? liftNormal(THREE.normalView, THREE.positionViewDirection, edgeFloor) : THREE.normalView;
        const orig = m.setupLightingModel;
        m.setupLightingModel = function (builder) {
            const lm = orig.call(this, builder);
            const direct = lm.direct.bind(lm);
            lm.direct = (input, b) => {
                const s0 = input.reflectedLight.directSpecular.toVar();
                direct(input, b);
                input.reflectedLight.directSpecular.assign(s0.add(input.reflectedLight.directSpecular.sub(s0).mul(specK)));
                if (!sheenCol) return;
                const N = lobeN, V = THREE.positionViewDirection;
                input.reflectedLight.directSpecular.addAssign(input.lightColor.mul(sheenCol)
                    .mul(velvetDirect(N, V, input.lightDirection, CU.sheenRough, CU.look.sheenModel > 0 ? CU.sheenModel : null)));
            };
            if (typeof lm.indirectSpecular !== 'function') return lm;
            const ind = lm.indirectSpecular.bind(lm);
            lm.indirectSpecular = (b) => {
                const { iblIrradiance, reflectedLight } = b.context;
                const s0 = reflectedLight.indirectSpecular.toVar();
                ind(b);
                reflectedLight.indirectSpecular.assign(s0.add(reflectedLight.indirectSpecular.sub(s0).mul(specK)));
                if (!sheenCol) return;
                reflectedLight.indirectSpecular.addAssign(iblIrradiance.mul(1 / Math.PI).mul(sheenCol)
                    .mul(velvetAlbedo(lobeN, THREE.positionViewDirection, CU.sheenRough)));
            };
            return lm;
        };
    }
    if (m.roughnessNode) m.roughnessNode = mix(m.roughnessNode, CU.layerRoughness, dens);
    else m.roughnessNode = mix(float(m.roughness ?? 0.5), CU.layerRoughness, dens);

    if (m.thicknessColorNode) m.thicknessColorNode = m.thicknessColorNode.mul(float(1).sub(dens.mul(float(1).sub(CU.layerSSS))));

    if (CU.look.layerAOClaim > 0) {
        const aoS = new THREE.MeshBasicNodeMaterial({
            side: m.side, transparent: false, depthWrite: true, alphaToCoverage: false,
            blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor,
            blendDst: THREE.ZeroFactor, blendEquationAlpha: THREE.AddEquation, blendSrcAlpha: THREE.OneFactor,
            blendDstAlpha: THREE.ZeroFactor, forceSinglePass: true, fog: false, toneMapped: false,
        });
        aoS.colorNode = THREE.vec4(0.0, 0.0, 0.0, CU.layerAOClaim.mul(pk.r).mul(CU.closeW).clamp(0, 1));
        aoS.userData.noAutoAlphaToCoverage = true;
        aoS.userData.coat = true;
        aoS.name = `${m.name || 'skin'}_coat_ao`;
        m.coatAOMaterial = aoS;
        m.addEventListener('dispose', () => aoS.dispose());
    }
    m.userData.coatLayer = true;
    m.needsUpdate = true;
    return m;
}

function lodAt(table, screen) {

    if (!table || !table.length) return { cut: 1e6, width: 1.0 };
    const s = Math.max(screen, 1e-6);
    if (s >= table[0].screen) return { cut: table[0].cut, width: table[0].width ?? 1.0 };
    for (let i = 0; i < table.length - 1; i++) {
        const a = table[i], b = table[i + 1];
        if (s <= a.screen && s >= b.screen) {
            const f = Math.log(s / b.screen) / Math.log(a.screen / b.screen);
            return { cut: b.cut + (a.cut - b.cut) * f, width: (b.width ?? 1) + ((a.width ?? 1) - (b.width ?? 1)) * f };
        }
    }
    const z = table[table.length - 1];
    return { cut: 0.0, width: z.width ?? 1.0 };
}

export function coatLOD(meshes, man, CU, opts = {}) {

    const ranks = man.ranks || 1;
    const prims = new Map((man.primitives || []).map((p) => [p.base_material, p]));
    const sphere = new THREE.Sphere();
    const tmp = new THREE.Vector3(), camP = new THREE.Vector3();
    const ctl = { screen: 0, cut: 1e6, width: 1, force: opts.force ?? null, frame: -1, camId: -1, drawn: 0,
        aoMaterial: opts.aoMaterial !== false };

    const rowsMan = man.lod_rows && (man.primitives || []).length === 1 ? man.lod_rows : null;
    if (rowsMan) { ctl.forceRows = opts.forceRows ?? null; ctl.rowLevel = 0; }
    let r0 = 0;
    for (const o of meshes) {
        o.geometry.computeBoundingSphere();
        r0 = Math.max(r0, o.geometry.boundingSphere.radius);
    }
    sphere.copy(meshes[0].geometry.boundingSphere);

    const rigidHead = man.style === 'human_crop_side_part' && meshes.length === 1 &&
        meshes[0].isSkinnedMesh && meshes[0].skeleton.bones.length === 1 &&
        meshes[0].skeleton.bones[0].name === 'head';

    const headAt = meshes[0].isSkinnedMesh && /^human_/.test(man.style ?? '') ? meshes[0].skeleton.bones.findIndex((b) => b.name === 'head') : -1;
    const boundFrame = headAt >= 0 ? new THREE.Matrix4() : null;

    const whipOn = !!opts.whip && !!CU.dither, whipPx = (opts.whip && opts.whip.px) || [0.006, 0.011];
    if (whipOn) { ctl.whipW = new Float64Array(12); ctl.whipV = new Float64Array(8); ctl.whipTick = 0; ctl.whipSeen = -1; ctl.whip = 0; ctl.whipHas = false; }
    function update(renderer, camera, mesh) {
        const frame = renderer?.info?.frame ?? 0;
        if (ctl.frame === frame && ctl.camId === camera.id) return;

        if (!(camera.isPerspectiveCamera || camera.userData?.coatLOD)) return;
        ctl.frame = frame;
        ctl.camId = camera.id;

        if (CU.frame) CU.frame.value = frame % 4096;
        mesh.updateWorldMatrix(true, false);
        let frameToWorld = mesh.matrixWorld;
        if (boundFrame) {
            const m = rigidHead ? mesh : meshes[0], sk = m.skeleton;

            if (rigidHead) {
                if (!mesh.geometry.boundingSphere) mesh.geometry.computeBoundingSphere();
                sphere.copy(mesh.geometry.boundingSphere);
                r0 = sphere.radius;
            }
            if (m !== mesh) m.updateWorldMatrix(true, false);
            frameToWorld = boundFrame.copy(m.matrixWorld).multiply(m.bindMatrixInverse)
                .multiply(sk.bones[headAt].matrixWorld).multiply(sk.boneInverses[headAt]).multiply(m.bindMatrix);
        }
        const s = frameToWorld.getMaxScaleOnAxis();
        tmp.copy(sphere.center).applyMatrix4(frameToWorld);
        const d = Math.max(1e-4, tmp.distanceTo(camera.getWorldPosition(camP)));
        const halfH = d * Math.abs(Math.tan(THREE.MathUtils.degToRad(camera.fov) * 0.5)) / (camera.zoom || 1);
        ctl.screen = (r0 * s) / halfH * (CU.lodBias?.value ?? 1.0);
        if (whipOn && ctl.whipTick !== ctl.whipSeen && ctl.whipTick > 0) {

            ctl.whipSeen = ctl.whipTick;
            camera.updateMatrixWorld();
            const e = camera.matrixWorldInverse.elements, Ww = ctl.whipW, Vv = ctl.whipV, k = 0.5 / halfH;
            let sp = 0;
            for (let q = 0; q < 4; q++) {
                const x = Ww[3 * q], y = Ww[3 * q + 1], z = Ww[3 * q + 2];
                const vx = e[0] * x + e[4] * y + e[8] * z + e[12], vy = e[1] * x + e[5] * y + e[9] * z + e[13];
                if (ctl.whipHas) sp = Math.max(sp, Math.hypot(vx - Vv[2 * q], vy - Vv[2 * q + 1]) * k);
                Vv[2 * q] = vx; Vv[2 * q + 1] = vy;
            }
            ctl.whipHas = true;
            if (ctl.whipOver > 1) sp /= ctl.whipOver;

            const xw = sp > (opts.whip.cut ?? 0.08) ? 0 : Math.min(1, Math.max(0, (sp - whipPx[0]) / Math.max(whipPx[1] - whipPx[0], 1e-6))), now = xw * xw * (3 - 2 * xw);

            if (now >= ctl.whip) { ctl.whip = now; ctl.whipHeld = opts.whip.hold ?? 4; }
            else if (ctl.whipHeld > 0) ctl.whipHeld--;
            else ctl.whip = Math.max(now, ctl.whip - 1 / (opts.whip.fall ?? 4));
            if (ctl.whip < 0.02) ctl.whip = 0;
            ctl.whipSpeed = sp;
            CU.dither.value = (CU.look.dither ?? 1) * (1 - ctl.whip);
        }
        let L = lodAt(man.lod, ctl.screen);

        if (man.form && !(L.cut >= 1) && man.lod?.length) L = man.lod[man.lod.length - 1];
        if (ctl.force != null) L = typeof ctl.force === 'number' ? { cut: ctl.force, width: lodAt(man.lod, 1e6).width } : ctl.force;
        ctl.cut = Math.min(ranks, Math.max(0, L.cut));
        ctl.width = L.width ?? 1.0;

        const fadeW = CU.rankFade?.value ?? 0.8;
        const cutEff = ctl.cut * (1 + fadeW / ranks);
        CU.rankCut.value = cutEff;
        CU.widthScale.value = ctl.width;

        const finCoat = (CU.finOnly?.value ?? CU.look.finOnly ?? 0) > 0;
        const lo = CU.closeLo?.value ?? 0.6, hi = Math.max(lo + 1e-3, CU.closeHi?.value ?? 1.0);
        const x = finCoat ? 0 : Math.min(1, Math.max(0, (ctl.cut / ranks - lo) / (hi - lo)));
        CU.closeW.value = x * x * (3 - 2 * x);

        const loF = CU.aoFarLo?.value ?? 0.4, hiF = Math.max(loF + 1e-3, CU.aoFarHi?.value ?? 0.8);
        const xF = finCoat ? 0 : Math.min(1, Math.max(0, (hiF - ctl.cut / ranks) / (hiF - loF)));
        CU.farW.value = xF * xF * (3 - 2 * xF);

        CU.finW.value = finCoat ? Math.min(1, Math.max(0, ctl.cut / ranks)) : 0;

        const aoR = Number(globalThis._n8ao?.configuration?.aoRadius);
        const coatLen = Number(man.look?.length_m) || 0.04;
        if (Number.isFinite(aoR) && aoR > 0) {
            const hLo = Math.max(1e-3, CU.aoHostLo?.value ?? 0.5), hHi = Math.max(hLo * 1.01, CU.aoHostHi?.value ?? 7.5);
            const xH = Math.min(1, Math.max(0, Math.log(aoR / coatLen / hLo) / Math.log(hHi / hLo)));
            CU.hostTake.value = xH * xH * (3 - 2 * xH);
            if (ctl.hostTakeLogged !== CU.hostTake.value) {
                ctl.hostTakeLogged = CU.hostTake.value;
                console.log(`[coat] the host's AO radius ${aoR} m over the coat's length ${coatLen} m: the cards' AO takes x ${CU.hostTake.value.toFixed(3)}`);
            }
        }

        CU.layerW.value = CU.look.layerFar + (CU.look.layerNear - CU.look.layerFar) * CU.closeW.value;

        const k = Math.min(ranks, Math.ceil(cutEff - 1e-6));
        let drawn = 0;

        let level = 0;
        if (rowsMan) {
            if (ctl.forceRows != null) level = Math.max(0, Math.min(rowsMan.levels.length, ctl.forceRows | 0));
            else for (let L = 0; L < rowsMan.levels.length; L++) if (ctl.screen < rowsMan.screen[L]) level = L + 1;
            ctl.rowLevel = level;
        }
        if (CU.boxNear) CU.boxNear.value = level > 0 ? 0 : Math.min(1, Math.max(0, (cutEff - 6.03) / fadeW));
        for (const o of meshes) {
            const p = prims.get(o.userData.coatBase);
            const idx = o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count;
            if (level > 0) {
                const Lv = rowsMan.levels[level - 1];
                const end = k <= 0 ? Lv.index_start : Lv.rank_index_end[Math.min(k, Lv.rank_index_end.length) - 1];
                o.geometry.setDrawRange(Lv.index_start, end - Lv.index_start);
                drawn += (end - Lv.index_start) / 3;
                continue;
            }
            const n = k <= 0 ? 0 : (p?.rank_index_end ? p.rank_index_end[k - 1] : idx);
            o.geometry.setDrawRange(0, n);
            drawn += n / 3;
        }
        ctl.drawn = drawn;
    }
    for (const o of meshes) {
        const prev = o.onBeforeRender, prevAfter = o.onAfterRender;
        let swapped = null;

        _coatLODUpdate.set(o, (renderer, camera) => update(renderer, camera, o));
        o.onBeforeRender = function (renderer, scene, camera, geometry, material, group) {
            if (!scene?.overrideMaterial?.isShadowPassMaterial) update(renderer, camera, o);

            const aoNow = renderer?.getRenderTarget?.()?.texture?.name === 'N8AO.TransparencyDepthWriteFalse';
            if (CU.aoPass) CU.aoPass.value = aoNow ? 1 : 0;
            if (prev) prev.call(this, renderer, scene, camera, geometry, material, group);

            if (aoNow && ctl.aoMaterial && material?.coatAOMaterial && scene && scene.overrideMaterial == null) {
                scene.overrideMaterial = material.coatAOMaterial;
                swapped = scene;
                if (!ctl.aoLogged) {
                    ctl.aoLogged = true;
                    console.log('[coat] N8AO transparency pass: the cards draw their AO-only material there');
                }
            }
        };
        o.onAfterRender = function (renderer, scene, camera, geometry, material, group) {
            if (swapped) { swapped.overrideMaterial = null; swapped = null; }
            if (prevAfter) prevAfter.call(this, renderer, scene, camera, geometry, material, group);
        };
    }
    ctl.update = update;
    return ctl;
}

export async function loadCoat(bytes) {

    const buf = bytes instanceof ArrayBuffer ? bytes : bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
    const gltf = await new globalThis.GLTFLoader().parseAsync(buf, '');

    gltf.scene.traverse((o) => { for (const a of Object.values(o.geometry?.attributes ?? {})) if (!a.isInterleavedBufferAttribute && !a.normalized && (a.array.constructor === Uint16Array || a.array.constructor === Uint8Array)) a.array = new Uint32Array(a.array); });
    return gltf;
}

async function packTexture(gltf, index, wrap = THREE.ClampToEdgeWrapping) {

    const parser = gltf.parser;
    const img = parser.json.images?.[parser.json.textures?.[index]?.source];
    if (typeof globalThis.loadImageTexture === 'function' && img && img.bufferView !== undefined) {
        const bv = await parser.getDependency('bufferView', img.bufferView);
        const t = await globalThis.loadImageTexture(new Uint8Array(bv), { flipY: false, wrap });
        t.colorSpace = THREE.NoColorSpace;
        return t;
    }
    const t = await parser.getDependency('texture', index);
    t.wrapS = t.wrapT = wrap;
    return t;
}

function tileClip(tex, cut, levels = 8) {

    const mips = tex.mipmaps?.length ? tex.mipmaps : (tex.image?.data ? [tex.image] : null);
    if (!mips) return [cut];
    const alphaOf = (m) => { const a = new Float32Array(m.width * m.height); for (let i = 0; i < a.length; i++) a[i] = m.data[4 * i + 3] / 255; return a; };
    const a0 = alphaOf(mips[0]);
    let n0 = 0;
    for (let i = 0; i < a0.length; i++) if (a0[i] > cut) n0++;
    const f0 = n0 / a0.length;
    const out = [cut];
    for (let k = 1; k < Math.min(levels, mips.length); k++) {
        const a = alphaOf(mips[k]).sort();
        out.push(Math.min(cut, Math.max(0.02, a[Math.min(a.length - 1, Math.floor((1 - f0) * a.length))])));
    }
    return out;
}

function furredIndex(geometry, pack, threshold = 0.02) {

    const idx = geometry.index;
    const img = pack?.image;
    if (!idx || !img?.data || !geometry.attributes.uv) return idx;
    const uv = geometry.attributes.uv, W = img.width, H = img.height, D = img.data;
    const R = (i) => {
        const x = Math.min(W - 1, Math.max(0, Math.floor(uv.getX(i) * W)));
        const y = Math.min(H - 1, Math.max(0, Math.floor(uv.getY(i) * H)));
        return D[4 * (y * W + x)] / 255;
    };
    const s = idx.array, keep = [];
    const start = geometry.groups?.length ? 0 : 0;
    for (let t = start; t + 2 < s.length; t += 3) {
        if (R(s[t]) > threshold || R(s[t + 1]) > threshold || R(s[t + 2]) > threshold) keep.push(s[t], s[t + 1], s[t + 2]);
    }
    return new THREE.BufferAttribute(new Uint32Array(keep), 1);
}

export function shellMaterial(base, shell, pack, U, CU, spec, uvPerTile, opts = {}) {

    const { texture, uv, float, vec2, vec3, vec4, mix, smoothstep, max, int, dFdx, dFdy, uniformArray } = THREE;
    const st = uv();
    const layers = CU.shellLayers;
    const hk = float(THREE.instanceIndex).add(1.0).div(layers);
    const pkV = texture(pack, st).level(0);
    const heightM = float(CU.look.heightM ?? 0.0036);
    const { CoatNodeMaterial } = coatClasses();
    const m = new CoatNodeMaterial({
        metalness: 0, roughness: CU.look.envRoughness, side: THREE.DoubleSide, transparent: false, depthWrite: true,
        alphaTest: CU.look.cut ?? 0.34, alphaToCoverage: false,
    });
    const H = pkV.g.mul(heightM);
    const N = THREE.normalLocal.normalize();
    m.positionNode = THREE.positionLocal.add(N.mul(hk.mul(H)));

    const pk = texture(pack, st);
    const comb = vec2(pk.b, pk.a).sub(0.5).mul(2.0);
    const tileMm = spec.tile_mm || 10.0;
    const tuv0 = st.div(uvPerTile);
    const lean0 = texture(shell, tuv0).b;
    const leanTiles = comb.mul(lean0.mul(2.0).mul(hk).mul(pk.g.mul(heightM)).div(tileMm * 1e-3));
    const tuv = tuv0.add(leanTiles);
    const tl = texture(shell, tuv);

    const clip = tileClip(shell, CU.look.cut ?? 0.34);
    const sz = [shell.image?.width || 512, shell.image?.height || 512];
    const px = tuv.mul(vec2(sz[0], sz[1]));
    const rx = vec2(dFdx(px.x), dFdx(px.y)).length(), ry = vec2(dFdy(px.x), dFdy(px.y)).length();
    const rMax = max(rx, ry).max(1e-6), rMin = THREE.min(rx, ry).max(1e-6);
    const aniso = Math.max(1, shell.anisotropy || 1);
    const lod = rMax.div(rMax.div(rMin).clamp(1.0, aniso)).log2().clamp(0, clip.length - 1);
    const clipArr = fixedTable(clip.map(Number), 'float');
    const l0 = lod.floor();
    const thr = mix(clipArr.element(int(l0)), clipArr.element(int(l0.add(1).min(clip.length - 1))), lod.sub(l0)).max(0.02);
    let alpha = tl.a.mul(float(CU.look.cut ?? 0.34).div(thr))
        .mul(smoothstep(hk.sub(0.06), hk, tl.r))
        .mul(smoothstep(0.02, 0.25, pk.r))
        .mul(CU.shellFade);

    const masks = base.thicknessMap ? texture(base.thicknessMap, st) : vec4(0.0, 0.0, 0.0, 0.5);
    const disp = base.emissiveMap ? texture(base.emissiveMap, st) : vec4(0.0, 0.0, 0.0, 0.5);
    let col = texture(base.map, st).rgb;
    if (opts.remap) col = opts.remap(col, { masks, display: disp });
    if (U?.tint) col = col.mul(U.tint);
    if (opts.display && U) {
        const pg = THREE.positionGeometry || THREE.positionLocal;
        if (opts.display.masks) col = opts.display.masks(col, U, disp);
        if (opts.display.clouds && U.clouds) col = opts.display.clouds(col, U, disp, masks, pg).col;
    }
    col = mix(col, CU.color, CU.colorMix).mul(CU.tint);
    const rootDark = mix(CU.rootDark, float(1), smoothstep(0.0, CU.rootDarkEnd.max(1e-3), hk));
    const tipLift = float(1).add(CU.tipLift.mul(smoothstep(0.35, 1.0, hk)));
    const vj = float(1).add(tl.g.sub(0.5).mul(2.0).mul(CU.strandJitter));
    const rgb = col.mul(rootDark).mul(tipLift).mul(vj).clamp(0, 0.98);

    const Nv = THREE.normalViewGeometry.normalize();
    const T = THREE.tangentView.mul(comb.x).add(THREE.bitangentView.mul(comb.y)).add(Nv.mul(0.35)).normalize();
    m.coatNodes = {
        T, h: hk, rough: CU.roughness, specular: CU.specular, shift: CU.shift, backlit: CU.backlit, envSpec: CU.envSpec, ttBundle: CU.ttBundle,
        scatterW: CU.scatter, wrap: CU.wrap, wrapMix: CU.wrapMix,
        shadowH: mix(CU.selfShadow, float(1), smoothstep(0.0, 0.9, hk)), ttMask: smoothstep(0.15, 0.90, hk),
    };
    m.colorNode = vec4(rgb, alpha);
    m.normalNode = THREE.normalViewGeometry;
    m.roughnessNode = CU.envRoughness;
    m.metalnessNode = float(0.0);
    m.aoNode = float(1).sub(float(1).sub(hk).mul(CU.aoRoot)).clamp(0.45, 1.0);

    if (typeof opts.groundOcclusion === 'function' && U) m.aoNode = m.aoNode.mul(opts.groundOcclusion(U, masks.g));
    m.userData.noAutoAlphaToCoverage = true;
    m.userData.coat = true;
    m.coatCut = CU.look.cut ?? 0.34;
    m.name = `coat_shells_${base?.name || 'base'}`;
    return m;
}

export async function coatShells(api, ctl, shellTex, opts = {}) {

    const man = ctl.manifest, spec = man.shells, CU = ctl.uniforms;
    if (!spec || !shellTex) return null;
    CU.look.heightM = man.look?.height_m ?? CU.look.heightM ?? 0.0036;
    CU.shellLayers ??= THREE.uniform(opts.layers ?? spec.layers ?? 8);
    CU.shellFade ??= THREE.uniform(1.0);
    const from = opts.from ?? man.short_end?.shells_from_screen ?? 4.0;
    const meshes = [];
    let baseSk = null;
    api.group.traverse((o) => { if (o.isSkinnedMesh && !baseSk && !o.userData?.bestiaryCoat) baseSk = o; });
    api.group.traverse((o) => {
        if (!o.isMesh || o.userData?.bestiaryCoat || o.userData?.coatShell) return;
        const nm = String(o.material?.name || '').replace(/_(bestiary|remix)$/, '');
        const pack = ctl.packs?.[nm], upt = spec.uv_per_tile?.[nm];
        if (!pack || !upt) return;
        meshes.push({ o, nm, pack, upt });
    });
    const out = [];
    for (const { o, nm, pack, upt } of meshes) {
        const g = new THREE.InstancedBufferGeometry();
        for (const k of ['position', 'normal', 'tangent', 'uv', 'skinIndex', 'skinWeight']) {
            if (o.geometry.attributes[k]) g.setAttribute(k, o.geometry.attributes[k]);
        }
        g.setIndex(furredIndex(o.geometry, pack));
        g.instanceCount = Math.round(CU.shellLayers.value);
        g.boundingSphere = o.geometry.boundingSphere;
        const base = await baseSource(api, nm);
        if (!base) continue;
        const mat = shellMaterial(base, shellTex, pack, api.uniforms, CU, spec, upt, opts);
        const mesh = new THREE.SkinnedMesh(g, mat);
        mesh.name = `coat_shells_${nm}`;
        mesh.userData.bestiaryCoat = true;
        mesh.userData.coatShell = true;
        mesh.userData.coatShellSources = { base, pack, upt, tex: shellTex, spec };
        mesh.frustumCulled = false;
        mesh.castShadow = false;
        mesh.receiveShadow = true;
        api.group.add(mesh);
        mesh.bind(baseSk.skeleton, baseSk.bindMatrix);
        out.push(mesh);
    }

    const ctlS = { meshes: out, force: opts.force ?? null, from };
    for (const mesh of out) {
        const prev = mesh.onBeforeRender;
        mesh.onBeforeRender = function (renderer, scene, camera, geometry, material, group) {
            ctl.lodUpdate?.(renderer, camera, mesh);
            const s = ctl.lod.screen;
            const f = ctlS.force === true ? 1 : ctlS.force === false ? 0 : Math.min(1, Math.max(0, (s - from * 0.8) / (from * 0.2)));
            CU.shellFade.value = f;
            geometry.instanceCount = f > 0 ? Math.round(CU.shellLayers.value) : 0;
            if (prev) prev.call(this, renderer, scene, camera, geometry, material, group);
        };
    }
    return ctlS;
}

async function baseSource(api, name) {

    const parser = api.gltf?.parser;
    const defs = parser?.json?.materials || [];
    const k = defs.findIndex((d) => d.name === name);
    if (k < 0) return null;
    return await parser.getDependency('material', k);
}

function sameSkeleton(skA, namesB, inversesB) {
    if (skA.bones.length !== namesB.length) return false;
    for (let i = 0; i < namesB.length; i++) {
        if (skA.bones[i].name !== namesB[i]) return false;
        const a = skA.boneInverses[i].elements, b = inversesB[i].elements;
        for (let j = 0; j < 16; j++) if (Math.abs(a[j] - b[j]) > 1e-5) return false;
    }
    return true;
}

function longForeheadBand(point, CU) {
    const {vec2, float, smoothstep} = THREE;
    const x=point.x.abs(), z=point.z.sub(8.452);
    const slope=x.div(z.max(30.));
    const rise=float(.64941).add(slope.div(.36397).clamp().mul(.01248))
        .add(slope.sub(.36397).div(.36257).clamp().mul(.03832));
    const margin=point.y.sub(117.740).sub(vec2(x,z).length().mul(rise)).mul(.834);
    const flank=smoothstep(2.,17.,x).mul(smoothstep(21.,37.,x).oneMinus());
    const gate=smoothstep(42.,56.,z).mul(smoothstep(31.,43.,x).oneMinus())
        .mul(smoothstep(141.,155.,point.y)).mul(smoothstep(1.4,4.6,CU.rankCut));
    const inside=margin.sub(flank.mul(2.85));
    return {margin,gate,inside};
}

const PAINTED = ['colorNode', 'roughnessNode', 'normalNode', 'specularIntensityNode', 'specularColorNode'], PAINTED_SKIN = ['diffuse', 'curv', 'thickMM', 'fuzz'], PAINT_READS = ['eumelanin', 'pheomelanin', 'pigmentPath', 'dye', 'dyeAmount', 'tint', 'rootDark', 'grey', 'greyDeep', 'greyTemple', 'thin'];
let Door = null;
const door = (node) => { Door ??= class extends THREE.Node { static get type() { return 'ScalpDoor'; } constructor(n) { super(); this.node = n; } getNodeType(builder) { return this.node.getNodeType(builder); } setup() { return this.node; } }; return THREE.nodeObject(new Door(node)); };

export function scalpBed(m) {
    if (m.userData.scalpBed) return m.userData.scalpBed; const all = (f) => { for (const k of PAINTED) f(m, k); if (m.skin) for (const k of PAINTED_SKIN) f(m.skin, k); }, bed = new Map(), doors = new Map(), at = (o, k) => (o === m ? k : `skin.${k}`);
    m.colorNode ||= THREE.vec3(m.color?.r ?? 0.5, m.color?.g ?? 0.5, m.color?.b ?? 0.5); all((o, k) => { if (o[k]?.isNode) { bed.set(at(o, k), o[k]); doors.set(at(o, k), door(o[k])); } }); all((o, k) => { if (doors.has(at(o, k))) o[k] = doors.get(at(o, k)); });
    const B = { kind: '', pages: [], picture: { value: null }, U: null, from: null, num: {}, copy() { for (const k of PAINT_READS) { const a = B.U[k], b = B.from[k]; if (a && b) { if (b.value?.isColor) a.value.copy(b.value); else a.value = b.value; } } },

        wear(CU, o) {
            if (B.from) B.from.told.delete(B.copy); B.from = CU; if (!B.U) { B.U = {}; for (const k of PAINT_READS) if (CU[k]) B.U[k] = THREE.uniform(CU[k].value?.isColor ? CU[k].value.clone() : CU[k].value); B.U.rankCut = THREE.uniform(1e6).onObjectUpdate(() => B.from?.rankCut.value ?? 1e6); B.U.boxNear = THREE.uniform(0).onObjectUpdate(() => B.from?.boxNear?.value ?? 0); }
            B.U.look = CU.look; CU.told.add(B.copy); B.copy(); const N = { gap: Number(o.gap ?? 0.7), value: Number(o.value ?? 1), sat: Number(o.sat ?? 1), strength: Number(o.strength ?? 1), rough: Number(o.rough ?? 0), roughVar: Number(o.roughVar ?? 0.15), sheen: Number(o.sheen ?? 0.2), down: Number(o.down ?? 0), edge: Number(o.edge) || 0, pale: Number(o.pale ?? 0.5), stand: Number(o.stand ?? 0), short: CU.shortHair ? 1 : 0, shortEdge: CU.shortHair === 'edge' ? 1 : 0 };
            for (const [k, v] of Object.entries(N)) if (B.num[k]) B.num[k].value = v; else B.num[k] = THREE.uniform(v);
        },

        lay(f) { const over = new Map(); all((o, k) => { over.set(at(o, k), o[k]); o[k] = bed.get(at(o, k)); }); if (m.skin) m.skin.rootSheen = undefined; B.pages = []; f?.(); all((o, k) => { const n = at(o, k), d = doors.get(n); if (d) { d.node = o[k]; o[k] = over.get(n); } }); },

        bare() { if (B.from) B.from.told.delete(B.copy); B.from = null; if (!B.kind) return; B.kind = ''; B.lay(null); m.scalpKind = ''; m.needsUpdate = true; } };
    m.scalpKind = ''; return (m.userData.scalpBed = B);
}

const paintKind = (CU, o) => Object.entries({ ba: o.rootPaintBA === true || o.grown === true, grown: o.grown === true, shaved: Array.isArray(o.shaved) && (o.rootPaintBA === true || o.grown === true) && o.shaved.join('/'), edge: !!o.edge, rows: !!o.rows, groove: !!(o.rows && o.grown === true && o.groove), crop: !!(o.cropCoverage && o.rootPaintBA), forehead: !!(o.longForehead && o.rootPaintBA), bridge: o.rootPaintBA === true && o.grown !== true, tone: o.value !== undefined || o.sat !== undefined,
    rough: (o.rough ?? 0) > 0, grey: Number(CU.look.greyOwn) > 0, zones: !!CU.look.greyZones?.isTexture }).filter(([, v]) => v).map(([k, v]) => (v === true ? k : `${k} ${v}`)).join(', ') || 'plain';
export function scalpLayer(m, pack, CU, opts = {}) {
    if (!m || !pack) return false;
    const B = scalpBed(m), kind = paintKind(CU, opts); pack.colorSpace = THREE.NoColorSpace; B.picture.value = pack; B.wear(CU, opts);
    if (B.kind === kind) { for (const t of B.pages) t.value = pack; return true; }
    for (const t of B.pages) t.value = pack;
    B.kind = kind; B.lay(() => paintScalp(m, pack, Object.assign(Object.create(CU), B.U), opts, B)); m.scalpKind = kind;
    m.userData.scalpLayer = true; m.needsUpdate = true; return true;
}
function paintScalp(m, pack, CU, opts, B) {
    const { texture, uv, vec3, mix, float } = THREE, N = B.num, page = () => { const t = texture(pack, uv()); t.exchanged = B.picture; B.pages.push(t); return t; };

    const rawPaint = page();

    let p = opts.rootPaintBA === true || opts.grown === true ? rawPaint.ba : rawPaint;

    const groove = opts.rows && opts.grown === true && opts.groove ? { light: rawPaint.r.div(0.9).min(1.0), among: THREE.smoothstep(0.90, 0.985, rawPaint.r).oneMinus(), pale: N.pale } : null;
    if (groove) {

        const cos = THREE.normalViewGeometry.normalize().dot(THREE.positionViewDirection.normalize()).abs().clamp(0.1, 1.0), low = float(1.0).sub(cos.mul(cos)).max(0.0).sqrt().div(cos.mul(cos));
        const flat = mix(rawPaint.b, rawPaint.g, CU.boxNear ?? float(0)), bare = flat.oneMinus().max(1e-3).pow(cos.reciprocal()).mul(low.mul(N.stand).negate().exp());
        p = THREE.vec2(mix(flat, bare.oneMinus(), groove.among), rawPaint.a);
    }

    const shaved = Array.isArray(opts.shaved) && (opts.rootPaintBA === true || opts.grown === true) ? rawPaint.g : null;
    if (opts.longForehead && opts.rootPaintBA && m.skin?.combPoint) {
        const point=m.skin.combPoint.sub(vec3(0.,1434.5971,43.6509));
        const {margin,gate,inside}=longForeheadBand(point,CU);

        const mean=THREE.smoothstep(-1.1,4.5,margin).mul(.34).add(.305);
        const mark=THREE.smoothstep(-.055,.145,p.g.sub(mean));
        const edge=gate.mul(THREE.smoothstep(-.8,7.1,inside).oneMinus());
        const retain=float(1.).sub(edge.mul(mark.mul(-.76).add(.88)));
        p=THREE.vec2(p.r.mul(retain),p.g);
    }
    if (opts.rootPaintBA === true && opts.grown !== true && m.skin?.combPoint) {

        const q=m.skin.combPoint.sub(vec3(0.,1556.8873,40.5637));
        const bridge=THREE.smoothstep(64.,69.,q.x.abs())
            .mul(THREE.smoothstep(6.,15.,q.z))
            .mul(float(1).sub(THREE.smoothstep(21.,27.,q.z)))
            .mul(THREE.smoothstep(67.,75.,q.y))
            .mul(float(1).sub(THREE.smoothstep(90.,99.,q.y)))
            .mul(THREE.smoothstep(1.,5.,CU.rankCut));
        const mean=page().level(2.25).ba;
        const mask=bridge.mul(THREE.smoothstep(.008,.22,mean.r));

        const comb=q.z.sub(q.y.sub(87.).mul(.33)).add(q.z.sub(8.).pow2().mul(.006));
        const sharp=float(1).sub(THREE.smoothstep(.145,.36,THREE.fwidth(comb)));
        const mark=THREE.mx_noise_float(vec3(comb.mul(3.42),q.y.mul(.27),q.x.mul(.22)));
        const rooted=THREE.smoothstep(.07,.43,mean.r);
        const light=mark.mul(sharp).mul(.80).add(.04).mul(rooted);
        const brush=mean.add(THREE.vec2(.58,.83).mul(light)).clamp();
        p=mix(p,brush,mask.mul(.91));
    }
    const sigma = vec3(0.419, 0.697, 1.37).mul(CU.eumelanin).add(vec3(0.187, 0.4, 1.05).mul(CU.pheomelanin));
    let hair = THREE.exp(sigma.mul(CU.pigmentPath).negate());
    hair = mix(hair, hair.mul(CU.dye).mul(2.0).clamp(0, 1), CU.dyeAmount).mul(CU.tint);

    let rootK = CU.rootDark, coverK = null, share = null;
    if (Number(CU.look.greyOwn) > 0) {
        let gP = greyShare(CU, uv());
        share = gP;

        if (opts.edge) {
            const th = float(0.36).sub(gP.sub(0.5).mul(0.46));
            const even = THREE.smoothstep(0.82, 0.94, p.r);

            let stroke = THREE.smoothstep(th.sub(0.07), th.add(0.07), p.g);
            stroke = mix(stroke, gP.mul(p.g.sub(0.36).mul(THREE.smoothstep(0.02, 0.15, p.r)).mul(6.0).add(0.92).clamp(0.1, 2.5)).min(1), THREE.step(1e-4, CU.grey).mul(N.short));
            gP = mix(stroke, gP, shaved ? even.max(THREE.smoothstep(0.0, 0.05, shaved)) : even);
        }
        hair = mix(hair, greyMass(hair, gP, CU.greyDeep), THREE.step(1e-4, CU.grey));
        rootK = mix(rootK, rootK.max(0.95), gP);
        coverK = float(1).sub(gP.max(1e-5).pow(CU.greyDeep).mul(0.6).mul(THREE.step(1e-4, CU.grey)));
    }
    const root = hair.mul(rootK);
    let strands = mix(root.mul(N.gap), hair, p.g);

    if (opts.value !== undefined || opts.sat !== undefined) {
        const lum = strands.dot(vec3(0.2126, 0.7152, 0.0722));

        const pale = opts.grown === true ? mix(float(0.65), float(0.95), THREE.smoothstep(0.18, 0.36, hair.dot(vec3(0.2126, 0.7152, 0.0722)))) : float(1);
        strands = mix(vec3(lum), strands, N.sat.mul(pale)).mul(N.value);
    }

    let edgeGloss = null;
    const fair = THREE.smoothstep(0.012, 0.038, hair.dot(vec3(0.2126, 0.7152, 0.0722)));
    if (opts.rows || opts.edge) edgeGloss = mix(float(0.3), float(1), fair);
    if (opts.edge) {
        const own = mix(float(0.28), float(1), fair);
        const pale = Number(CU.look.greyOwn) > 0 ? mix(float(1), N.edge, greyShare(CU, uv()).mul(THREE.step(1e-4, CU.grey))) : float(1);
        strands = strands.mul(mix(own.mul(pale), float(1), THREE.smoothstep(shaved ? 0.86 : 0.95, 1.0, p.r)));
    }

    let cover = p.r.mul(N.strength).mul(mix(float(0.92), float(1.0), p.g));
    if (coverK) cover = cover.mul(coverK);

    if (share) cover = cover.mul(mix(float(1), p.r.mul(p.r).mul(THREE.smoothstep(0.0, 0.25, rawPaint.g).mul(float(1).sub(0.25)).add(0.25)), THREE.smoothstep(0.0, 0.3, share).mul(N.shortEdge)));

    if (opts.rows && coverK) cover = cover.mul(coverK.mul(1.2).sub(0.2).clamp(0.5, 1.0));
    if (CU.look.greyZones?.isTexture) cover = cover.mul(float(1).sub(thinShare(CU, uv()).mul(1.30).min(0.95)));
    if (opts.cropCoverage && opts.rootPaintBA) {

        const retired = float(1).sub(THREE.smoothstep(.2, 6.8, CU.rankCut));
        const dense = THREE.smoothstep(.25, .94, p.r);
        const support = dense.mul(retired.mul(.24).add(.76));
        cover = mix(cover, p.r.mul(N.strength).clamp(0,1), support);
        const combBase = strands;
        strands = strands.mul(float(1).add(p.g.sub(.52).mul(1.45).mul(support)));
        const bare = float(1).sub(THREE.smoothstep(0., 2.6, CU.rankCut));
        const silver = coverK ? float(1).sub(coverK).mul(1.667).clamp() : float(0);
        const occluded = float(1).sub(bare.mul(dense).mul(silver.div(silver.add(.09)).mul(.405).add(.035)));
        strands = strands.mul(occluded);
        if (m.skin?.combPoint) {

            const near = THREE.smoothstep(1., 5., CU.rankCut);

            const at=m.skin.combPoint.sub(vec3(0.,1556.8873,40.5637));
            const rise=at.y.sub(87.35).add(at.z.sub(9.).pow2().mul(.021));
            const contour=THREE.smoothstep(64.,70.,at.x.abs())
                .mul(THREE.smoothstep(-15.,-3.,at.z))
                .mul(float(1).sub(THREE.smoothstep(18.,25.,at.z)))
                .mul(THREE.smoothstep(-2.8,.3,rise))
                .mul(float(1).sub(THREE.smoothstep(6.,14.,rise)))
                .mul(near);
            const ledge=contour.mul(THREE.smoothstep(.18,.75,p.r));

            const line=at.z.sub(at.y.sub(87.).mul(.33)).add(at.z.sub(8.).pow2().mul(.006));
            const detail=float(1).sub(THREE.smoothstep(.23,.64,THREE.fwidth(line)));
            const a=THREE.mx_noise_float(vec3(line.mul(2.45),at.y.mul(.17),at.x.mul(.21)));
            const clump=a.mul(.68).add(p.g.sub(.5).mul(1.74)).clamp(-.6,1.);

            const ash=THREE.smoothstep(.015,.22,silver);
            const fine=float(1).sub(THREE.smoothstep(.14,.37,THREE.fwidth(line)));
            const stroke=THREE.mx_noise_float(vec3(line.mul(4.25),at.y.mul(.31),at.x.mul(.25)));
            const greyInk=stroke.mul(.58).mul(fine).add(clump.mul(.36).mul(detail)).add(.23);
            const fibre=mix(clump.mul(detail).add(.34),greyInk,ash);

            const darkComb=THREE.smoothstep(.08,.28,hair.dot(vec3(.2126,.7152,.0722))).oneMinus()
                .mul(THREE.smoothstep(.03,.24,CU.grey).oneMinus()).mul(ash.oneMinus());
            const combBand=THREE.smoothstep(-.2,2.6,rise)
                .mul(THREE.smoothstep(5.7,9.2,rise).oneMinus())
                .mul(THREE.smoothstep(-12.,-4.,at.z))
                .mul(THREE.smoothstep(15.,23.,at.z).oneMinus()).mul(darkComb);
            const evenComb=fibre.add(combBand.mul(clump.mul(detail).mul(-.58).add(.56)));
            strands=strands.mul(float(1).add(evenComb.mul(ledge)));

            const exposed=ledge.mul(darkComb)
                .mul(THREE.smoothstep(78.9,80.3,at.x.abs()).oneMinus())
                .mul(THREE.smoothstep(-.85,1.6,rise))
                .mul(THREE.smoothstep(6.1,9.2,rise).oneMinus());
            const rootLight=combBase.dot(vec3(.2126,.7152,.0722));
            const baseColour=mix(combBase,vec3(rootLight),.23);
            const acrossComb=stroke.mul(fine).mul(.39).add(a.mul(detail).mul(.26));
            const brushLight=p.g.sub(.46).mul(.37).mul(support).add(acrossComb);
            const value=THREE.smoothstep(.1,3.3,rise).mul(1.08).add(1.27);
            const localRoot=baseColour.mul(occluded).mul(value).mul(brushLight.add(1.));
            strands=mix(strands,localRoot,exposed);

            const local=page().level(2.25).b;
            const gate=contour.mul(detail).mul(THREE.smoothstep(.02,.24,p.r))
                .mul(float(1).sub(THREE.smoothstep(.64,.99,p.r)));
            cover=mix(cover,cover.add(p.r.mul(.09)).clamp(),ledge);
            cover=mix(cover,local.add(a.mul(.086)).clamp(),gate.mul(.84));

            const down=at.y.sub(65.);
            const across=at.z.sub(26.).sub(down.mul(.16)).sub(down.pow2().mul(.011));
            const sideInk=THREE.smoothstep(60.,68.,at.x.abs())
                .mul(THREE.smoothstep(15.,22.,at.z))
                .mul(float(1).sub(THREE.smoothstep(40.,48.,at.z)))
                .mul(THREE.smoothstep(55.,63.,at.y))
                .mul(float(1).sub(THREE.smoothstep(79.,94.,at.y)))
                .mul(THREE.smoothstep(.015,.19,p.r)).mul(near).mul(opts.grown === true ? 0 : 1);
            const sharp=float(1).sub(THREE.smoothstep(.17,.42,THREE.fwidth(across)));
            const trace=THREE.mx_noise_float(vec3(across.mul(3.65),at.y.mul(.155),at.x.mul(.25)));
            const strokes=trace.mul(sharp).add(p.g.sub(.5).mul(.48));
            const tint=mix(float(.70),float(.51),ash);
            strands=strands.mul(float(1).add(strokes.mul(tint).mul(sideInk)));
            const split=strokes.mul(.44).add(.84).clamp(.34,1.26);
            cover=mix(cover,cover.mul(split).clamp(),sideInk);

            const rootBand=THREE.smoothstep(69.,74.,at.x.abs())
                .mul(THREE.smoothstep(78.72,80.29,at.x.abs()).oneMinus())
                .mul(THREE.smoothstep(-16.,-5.,at.z))
                .mul(THREE.smoothstep(12.,27.,at.z).oneMinus())
                .mul(THREE.smoothstep(-8.,-6.7,rise))
                .mul(THREE.smoothstep(3.,9.,rise).oneMinus());
            const flow=stroke.mul(fine).mul(.46).add(a.mul(detail).mul(.72));
            const forward=THREE.smoothstep(8.,23.,at.z);
            const back=THREE.smoothstep(-9.,5.,at.z).oneMinus();
            const curve=rise.add(back.mul(.68)).sub(forward.mul(1.35));
            const combLine=THREE.smoothstep(-6.95,.64,curve.add(flow.mul(1.84)));
            const fill=combLine.mul(flow.mul(.016).add(.979)).clamp();
            cover=mix(cover,cover.max(fill),rootBand);
            p=THREE.vec2(p.r.max(fill.mul(rootBand)),p.g);
            const tone=flow.mul(.40).add(mix(float(.28),float(.12),ash));
            strands=strands.mul(float(1).add(rootBand.mul(tone).mul(near)));

            m.skin.rootSheen = THREE.smoothstep(.50,.97,p.r).mul(near)
                .mul(p.g.mul(.72).add(.64)).mul(.036);
        }
    }
    let c0 = m.colorNode || vec3(m.color?.r ?? 0.5, m.color?.g ?? 0.5, m.color?.b ?? 0.5);
    if (groove) {

        const own = vec3(c0).dot(vec3(0.2126, 0.7152, 0.0722)), light = THREE.smoothstep(0.14, 0.38, own), grey = mix(vec3(1.0), vec3(1.88, 1.62, 1.60), light).mul(own);

        const come = (own) => { const o = groove.light; return o.mul(own.mul(2.0404).sub(0.3324)).add(own.mul(-4.7951).add(0.6417)).mul(o).add(own.mul(2.7552).add(0.6903)).mul(o).max(vec3(o)); };

        const inside = THREE.smoothstep(0.38, 0.68, page().level(4.5).b);
        c0 = mix(vec3(c0), grey, groove.among.mul(groove.pale).mul(inside)); c0 = c0.mul(come(c0));
        strands = strands.mul(come(vec3(strands).clamp(0.0, 0.9)));
    }

    if (shaved) {
        const back = vec3(...opts.shaved).mul(vec3(c0).dot(vec3(0.2126, 0.7152, 0.0722)));
        strands = mix(strands, strands.max(share ? mix(back, vec3(...GREY_HAIR).mul(opts.edge ? N.edge : 0.55), share.max(1e-4).pow(1.6)) : back), shaved);
    }
    m.colorNode = mix(opts.shade ? vec3(c0).mul(mix(vec3(1), vec3(...opts.shade), p.r.clamp(0, 1))) : c0, strands, cover);
    if (m.skin) m.skin.diffuse = m.colorNode;

    if ((opts.rough ?? 0) > 0) {
        let cv = p.r.mul(N.strength).clamp(0, 1);

        if (opts.rows) cv = cover.clamp(0, 1);
        else if (CU.look.greyZones?.isTexture) cv = cv.mul(float(1).sub(thinShare(CU, uv()).mul(1.30).min(0.95)));
        const rH = N.rough.sub(p.g.sub(0.5).mul(N.roughVar)).clamp(0.05, 1.0);

        if (edgeGloss && m.specularIntensityNode) m.specularIntensityNode = m.specularIntensityNode.mul(mix(float(1), edgeGloss, cv));

        if (opts.rows || opts.edge) {

            const among = opts.rows ? cv.max((groove ? groove.among : THREE.smoothstep(0.30, 0.62, page().level(4.5).b)).mul(0.9)) : cv;
            const left = mix(float(1), N.sheen, among);
            if (m.specularIntensityNode && m.specularColorNode) {
                m.specularIntensityNode = m.specularIntensityNode.mul(left);
                m.specularColorNode = vec3(m.specularColorNode).div(left);
            }
            if (m.skin?.fuzz) m.skin.fuzz = m.skin.fuzz.mul(mix(float(1), N.down, among));
        }
        if (m.roughnessNode) m.roughnessNode = mix(m.roughnessNode, rH, cv);
        else m.roughnessNode = mix(float(m.roughness ?? 0.5), rH, cv);
        if (m.skin) {
            if (m.skin.curv) m.skin.curv = m.skin.curv.mul(float(1).sub(cv));
            if (m.skin.thickMM) m.skin.thickMM = mix(m.skin.thickMM, float(30.0), cv);
            if (m.skin.nGeo && m.normalNode) m.normalNode = mix(m.normalNode, m.skin.nGeo, cv).normalize();
        }
    }
}

function springJointsFor(spec, o, boneByName) {
    const parent = boneByName.get(spec.parent);
    if (!parent) throw new Error(`[coat] springs: the creature has no joint '${spec.parent}'`);
    const own = new Map(o.skeleton.bones.map((b) => [b.name, b]));
    const out = new Map();
    for (const name of spec.joints) {
        const src = own.get(name);
        if (!src) throw new Error(`[coat] springs: the coat's skin has no joint '${name}'`);
        const b = new THREE.Bone();
        b.name = name;
        b.position.copy(src.position);
        b.userData.coatJoint = true;
        parent.add(b);
        out.set(name, b);
    }
    parent.updateMatrixWorld(true);
    return out;
}

export function springGrid(phi, meta) {
    const [nx, ny, nz] = meta.dims, lo = meta.lo, h = meta.h;
    const at = (i, j, k) => phi[(i * ny + j) * nz + k];

    const open = [[false, false], [false, false], [false, false]];
    for (let j = 0; j < ny; j++) for (let k = 0; k < nz; k++) { if (at(0, j, k) < 0) open[0][0] = true; if (at(nx - 1, j, k) < 0) open[0][1] = true; }
    for (let i = 0; i < nx; i++) for (let k = 0; k < nz; k++) { if (at(i, 0, k) < 0) open[1][0] = true; if (at(i, ny - 1, k) < 0) open[1][1] = true; }
    for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { if (at(i, j, 0) < 0) open[2][0] = true; if (at(i, j, nz - 1) < 0) open[2][1] = true; }
    const hx = nx - 1.001, hy = ny - 1.001, hz = nz - 1.001;
    function sample(x, y, z, g) {
        let gx = (x - lo[0]) / h, gy = (y - lo[1]) / h, gz = (z - lo[2]) / h;
        if (gx < 0 || gy < 0 || gz < 0 || gx > hx || gy > hy || gz > hz) {
            if ((gx < 0 && !open[0][0]) || (gx > hx && !open[0][1]) || (gy < 0 && !open[1][0]) || (gy > hy && !open[1][1])
                || (gz < 0 && !open[2][0]) || (gz > hz && !open[2][1])) return 1e3;
            gx = gx < 0 ? 0 : gx > hx ? hx : gx; gy = gy < 0 ? 0 : gy > hy ? hy : gy; gz = gz < 0 ? 0 : gz > hz ? hz : gz;
        }
        const i = Math.floor(gx), j = Math.floor(gy), k = Math.floor(gz);
        const fx = gx - i, fy = gy - j, fz = gz - k;
        const c000 = at(i, j, k), c100 = at(i + 1, j, k), c010 = at(i, j + 1, k), c110 = at(i + 1, j + 1, k);
        const c001 = at(i, j, k + 1), c101 = at(i + 1, j, k + 1), c011 = at(i, j + 1, k + 1), c111 = at(i + 1, j + 1, k + 1);
        const x00 = c000 + (c100 - c000) * fx, x10 = c010 + (c110 - c010) * fx;
        const x01 = c001 + (c101 - c001) * fx, x11 = c011 + (c111 - c011) * fx;
        const y0 = x00 + (x10 - x00) * fy, y1 = x01 + (x11 - x01) * fy;
        if (g) {

            const dy0 = ((c100 - c000) * (1 - fy) + (c110 - c010) * fy), dy1 = ((c101 - c001) * (1 - fy) + (c111 - c011) * fy);
            g[0] = dy0 * (1 - fz) + dy1 * fz;
            g[1] = (x10 - x00) * (1 - fz) + (x11 - x01) * fz;
            g[2] = y1 - y0;
        }
        return y0 + (y1 - y0) * fz;
    }
    return { sample, meta, open };
}

export function coatSprings(spec, bones, parent, opts = {}) {
    const P = { ...spec.params, ...(opts.params || {}) };
    const H = P.substep || 1 / 120;
    const groups = [];
    let nAll = 0;

    const hash01 = (a, b, c) => { let x = Math.imul(a + 1, 73856093) ^ Math.imul(b + 1, 19349663) ^ Math.imul(c + 1, 83492791); x = Math.imul(x ^ (x >>> 13), 1274126177); return ((x ^ (x >>> 16)) >>> 0) / 4294967296; };
    for (let gi = 0; gi < spec.groups.length; gi++) {
        const g = spec.groups[gi];
        const n = g.cols * g.rows;

        const PG = P.groups || {};
        const D = g.dyn ? { ...g.dyn, ...(PG['*'] || {}), ...(PG[g.name] || {}) } : null;
        const G = { g, n, base: nAll, rest: new Float64Array(g.rest.flat()), pinned: Uint8Array.from(g.pinned),
            maxd: Float64Array.from(g.max_dist), clear: Float64Array.from(g.clear), bones: new Array(n).fill(null),
            edges: [], restQ: [], idx: (j, k) => j * g.rows + k, D,
            drive: new Float64Array(n).fill(P.drive ?? 0.02), damp: new Float64Array(n).fill(P.damping ?? 0.03),
            air: new Float64Array(n), phase: new Float64Array(n), om: new Float64Array(n), zt: new Float64Array(n),
            out: g.out ? Float64Array.from(g.out.flat()) : null, back: g.out && g.backstop ? Float64Array.from(g.backstop) : null };

        for (let j = 0; j < g.cols; j++) for (let k = 1; k < g.rows; k++) {
            const nm = `hair_${g.name}_c${String(j).padStart(2, '0')}_r${k}`;
            G.bones[G.idx(j, k)] = bones.get(nm) || null;
        }
        if (D) {

            const sLast = g.row_m[g.rows - 1];
            for (let j = 0; j < g.cols; j++) {
                const fv = 1 + (D.col_var ?? 0.15) * (2 * hash01(gi, j, 1) - 1), zv = 1 + (D.zeta_var ?? 0.2) * (2 * hash01(gi, j, 2) - 1);

                const lenK = g.col_len ? g.col_len[j] / sLast : 1;
                for (let k = 1; k < g.rows; k++) {
                    const q = G.idx(j, k), s = Math.max(1e-3, g.row_m[k] * lenK);
                    const f = Math.min(D.f_root ?? 3.0, (D.f_tip ?? 1.25) * Math.sqrt(sLast / s)) * fv;
                    const w = 2 * Math.PI * f * H;
                    G.drive[q] = Math.min(0.5, w * w);
                    G.damp[q] = Math.min(0.5, 2 * (D.zeta ?? 0.3) * zv * w);

                    G.om[q] = 2 * Math.PI * f;
                    G.zt[q] = (D.zeta ?? 0.3) * zv;
                    G.air[q] = (D.wind ?? 1.0) * (0.25 + 0.75 * g.row_m[k] / sLast);
                    G.phase[q] = 2 * Math.PI * hash01(gi, j, 3);

                    if (D.hang) { if (!G.kg) G.kg = new Float64Array(n).fill(1); G.kg[q] = G.om[q] * G.om[q] * s / 9.81; }
                }
            }
        }

        const link = (a, b, s, slack = 0, kind = 0) => { if (s > 0) G.edges.push([a, b, s, 0, slack, kind]); };
        const sl = D ? (D.slack || [0.15, 0.6]) : [0, 0];
        for (let j = 0; j < g.cols; j++) for (let k = 0; k < g.rows; k++) {
            const i = G.idx(j, k);
            const play = sl[0] + (sl[1] - sl[0]) * (g.rows > 2 ? (k - 1) / (g.rows - 2) : 0);
            if (k + 1 < g.rows) link(i, G.idx(j, k + 1), P.stretch ?? 1.0, 0, 0);
            if (k + 2 < g.rows) link(i, G.idx(j, k + 2), D ? (D.bend ?? 0.3) : (P.bend ?? 0.25), 0, 1);
            if (j + 1 < g.cols && k > 0) link(i, G.idx(j + 1, k), D ? (D.lateral ?? 0.35) : (P.lateral ?? 0.5), play, 2);
            if (j + 1 < g.cols && k + 1 < g.rows) {
                const sh = D ? (D.shear ?? 0.0) : (P.shear ?? 0.2);
                link(i, G.idx(j + 1, k + 1), sh, play, 3);
                link(G.idx(j + 1, k), G.idx(j, k + 1), sh, play, 3);
            }
        }

        const live = G.edges.filter((e) => !(G.pinned[e[0]] && G.pinned[e[1]]));
        G.E = { n: live.length, a: Int32Array.from(live, (e) => e[0]), b: Int32Array.from(live, (e) => e[1]),
            s: Float64Array.from(live, (e) => e[2]), rest: new Float64Array(live.length), slack: Float64Array.from(live, (e) => e[4]),
            wa: Float64Array.from(live, (e) => (G.pinned[e[0]] ? 0 : 1)), wb: Float64Array.from(live, (e) => (G.pinned[e[1]] ? 0 : 1)), ready: false };

        if (g.vprobes && g.vprobes.length) {
            const np = g.vprobes.length;
            const V = { n: np, p: new Float64Array(3 * np), clr: new Float64Array(np), q: new Int32Array(4 * np).fill(-1),
                w: new Float64Array(4 * np), r: new Float64Array(12 * np), wh: new Float64Array(np), k: new Float64Array(np) };
            for (let v = 0; v < np; v++) {
                const e = g.vprobes[v];
                V.p[3 * v] = e[0]; V.p[3 * v + 1] = e[1]; V.p[3 * v + 2] = e[2]; V.clr[v] = e[3];
                let m = 0, sw = 0, sw2 = 0;
                for (let s = 0; s < 4; s++) {
                    const q = e[4 + 2 * s], w = e[5 + 2 * s];
                    if (!(q >= 0) || !(w > 0) || G.pinned[q]) continue;
                    V.q[4 * v + m] = q; V.w[4 * v + m] = w;
                    for (let a = 0; a < 3; a++) V.r[12 * v + 3 * m + a] = e[a] - G.rest[3 * q + a];
                    m++; sw += w; sw2 += w * w;
                }
                V.wh[v] = Math.max(0, 1 - sw); V.k[v] = sw2 > 0 ? 1 / sw2 : 0;
            }

            if (g.vprobe_clear_sets) V.clrSets = Object.fromEntries(Object.entries(g.vprobe_clear_sets).map(([k, a]) => [k, Float64Array.from(a)]));
            G.vp = V;
        }

        if (g.clear_sets) G.clearSets = Object.fromEntries(Object.entries(g.clear_sets).map(([k, a]) => [k, Float64Array.from(a)]));
        groups.push(G);
        nAll += n;
    }
    const cur = new Float64Array(3 * nAll), prev = new Float64Array(3 * nAll);
    const tgt0 = new Float64Array(3 * nAll), tgt1 = new Float64Array(3 * nAll), tgt = new Float64Array(3 * nAll);
    const M = new THREE.Matrix4(), Mi = new THREE.Matrix4(), v3 = new THREE.Vector3();
    const qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), mb = new THREE.Matrix4();
    const ax = new THREE.Vector3(), ay = new THREE.Vector3(), az = new THREE.Vector3();
    const down = new THREE.Vector3(0, -1, 0), gRest = new THREE.Vector3(...(spec.gravity_rest || [0, -1, 0]));
    const acc = new THREE.Vector3();
    let last = null, scale = 1.0;

    const stats = { frames: 0, resets: 0, maxMove: 0, maxMoveFrame: 0, pushes: 0, clamped: 0, backstops: 0, probePushes: 0, probeReads: 0,
        yields: 0, stuck: 0, steps: 0, cpuMs: 0, ms: { integrate: 0, links: 0, collide: 0, bones: 0, probes: 0 } };

    const ctl = { params: P, colliders: [], stats, groups, enabled: true, wind: null, parent };
    groups.reduce((s, G, i) => { G.no = i; if (G.vp) { G.vp.first = s; s += G.vp.n; } return s; }, nAll);

    function frameAt(G, X, j, k, out) {
        const g = G.g, o = 3 * G.base;
        const p = (jj, kk) => o + 3 * G.idx(jj, kk);
        const k0 = k > 0 ? k - 1 : k, k1 = k + 1 < g.rows ? k + 1 : k;
        const j0 = j > 0 ? j - 1 : j, j1 = j + 1 < g.cols ? j + 1 : j;
        ay.set(X[p(j, k1)] - X[p(j, k0)], X[p(j, k1) + 1] - X[p(j, k0) + 1], X[p(j, k1) + 2] - X[p(j, k0) + 2]).normalize();
        if (j1 !== j0) ax.set(X[p(j1, k)] - X[p(j0, k)], X[p(j1, k) + 1] - X[p(j0, k) + 1], X[p(j1, k) + 2] - X[p(j0, k) + 2]);
        else ax.set(1, 0, 0);
        ax.addScaledVector(ay, -ax.dot(ay)).normalize();
        az.crossVectors(ax, ay);
        mb.makeBasis(ax, ay, az);
        return out.setFromRotationMatrix(mb);
    }

    const restFlat = new Float64Array(3 * nAll);
    for (const G of groups) restFlat.set(G.rest, 3 * G.base);
    for (const G of groups) for (let j = 0; j < G.g.cols; j++) for (let k = 0; k < G.g.rows; k++) {
        G.restQ[G.idx(j, k)] = frameAt(G, restFlat, j, k, new THREE.Quaternion()).invert();
    }

    const vFrom = new THREE.Vector3(), vTo = new THREE.Vector3();
    function lockDir(G, X, j, k, out) {
        const g = G.g, o = 3 * G.base;
        const k0 = k > 0 ? k - 1 : k, k1 = k + 1 < g.rows ? k + 1 : k;
        const a = o + 3 * G.idx(j, k0), b = o + 3 * G.idx(j, k1);
        return out.set(X[b] - X[a], X[b + 1] - X[a + 1], X[b + 2] - X[a + 2]).normalize();
    }
    for (const G of groups) {
        G.restDown = new Float64Array(3 * G.n);
        for (let j = 0; j < G.g.cols; j++) for (let k = 0; k < G.g.rows; k++) {
            lockDir(G, restFlat, j, k, vFrom);
            G.restDown.set([vFrom.x, vFrom.y, vFrom.z], 3 * G.idx(j, k));
        }
    }

    const poseFlat = Float64Array.from(restFlat);
    function targets(out) {

        parent.updateWorldMatrix(true, false);
        M.copy(parent.matrixWorld);
        scale = M.getMaxScaleOnAxis();
        for (let i = 0; i < nAll; i++) {
            v3.set(poseFlat[3 * i], poseFlat[3 * i + 1], poseFlat[3 * i + 2]).applyMatrix4(M);
            out[3 * i] = v3.x; out[3 * i + 1] = v3.y; out[3 * i + 2] = v3.z;
        }
    }

    let poseOff = null;

    let ownOff = null, overOff = null, cloth = null;
    const both = () => { if (!overOff) return ownOff; if (!ownOff) return overOff; const o = Float64Array.from(ownOff); for (let i = 0; i < o.length; i++) o[i] += overOff[i]; return o; };
    ctl.setPoseOffset = (D) => {
        ownOff = D && D.length === 3 * nAll ? Float64Array.from(D) : null;
        poseOff = both();
        for (const G of groups) G.E.ready = false;
        ctl.reset();
    };
    ctl.setOver = (o) => {
        if (!o && !overOff && !cloth) return;
        const was = poseOff;
        overOff = o?.D && o.D.length === 3 * nAll ? Float64Array.from(o.D) : null;
        poseOff = both();
        if (cloth) { const i = ctl.colliders.indexOf(cloth); if (i >= 0) ctl.colliders.splice(i, 1); cloth = null; }
        if (o?.collider) { cloth = o.collider; cloth.M0 = null; ctl.colliders.unshift(cloth); }
        for (const G of groups) { G.E.ready = false; if (G.vp) { G.vp.over = o?.probes?.[G.no] ?? null; G.vp.seen = null; } }
        seen = null;
        if (last === null) { ctl.reset(); return; }
        parent.updateWorldMatrix(true, false);
        const e = parent.matrixWorld.elements;
        for (let i = 0; i < nAll; i++) {
            const a = 3 * i, x = (poseOff ? poseOff[a] : 0) - (was ? was[a] : 0), y = (poseOff ? poseOff[a + 1] : 0) - (was ? was[a + 1] : 0), z = (poseOff ? poseOff[a + 2] : 0) - (was ? was[a + 2] : 0);
            if (x === 0 && y === 0 && z === 0) continue;
            poseFlat[a] = restFlat[a] + (poseOff ? poseOff[a] : 0); poseFlat[a + 1] = restFlat[a + 1] + (poseOff ? poseOff[a + 1] : 0); poseFlat[a + 2] = restFlat[a + 2] + (poseOff ? poseOff[a + 2] : 0);
            const u = e[0] * x + e[4] * y + e[8] * z, v = e[1] * x + e[5] * y + e[9] * z, w = e[2] * x + e[6] * y + e[10] * z;
            for (const L of [cur, prev, tgt0, tgt1]) { L[a] += u; L[a + 1] += v; L[a + 2] += w; }
        }
        for (const C of ctl.colliders) if (!C.M0) { C.object.updateWorldMatrix(true, false); C.M0 = C.object.matrixWorld.clone(); }

        for (const G of groups) for (let q = 0; q < G.n; q++) { const b = G.bones[q], a = 3 * (G.base + q); if (b && !G.pinned[q]) b.position.set(b.position.x + ((poseOff ? poseOff[a] : 0) - (was ? was[a] : 0)), b.position.y + ((poseOff ? poseOff[a + 1] : 0) - (was ? was[a + 1] : 0)), b.position.z + ((poseOff ? poseOff[a + 2] : 0) - (was ? was[a + 2] : 0))); }
    };

    ctl.poseAt = (D = null) => {
        const at = Float64Array.from(restFlat);
        for (const o of [ownOff, D]) if (o) for (let i = 0; i < at.length; i++) at[i] += o[i];
        let turn = null;
        for (const G of groups) { const tw = G.D ? (G.D.twist ?? 0) : 1; if (tw > 0 || (G.D.turn ?? 1) > 0) { if (!turn) { turn = new Float64Array(4 * nAll); for (let i = 0; i < nAll; i++) turn[4 * i + 3] = 1; } turnsOf(G, at, turn); } }
        return { at, turn };
    };
    function reset() {
        poseFlat.set(restFlat);
        if (poseOff) for (let i = 0; i < 3 * nAll; i++) poseFlat[i] += poseOff[i];
        targets(tgt1);
        tgt0.set(tgt1); cur.set(tgt1); prev.set(tgt1);
        poseVy.fill(0);
        if (poseVxz) poseVxz.fill(0);
        for (const C of ctl.colliders) { C.object.updateWorldMatrix(true, false); C.M0 = C.object.matrixWorld.clone(); }
        stats.resets++;
    }

    const poseVy = new Float64Array(nAll);

    const poseVxz = groups.some((G) => G.D && G.D.ride > 0) ? new Float64Array(2 * nAll) : null;
    function ridePose(dt, n) {
        const gmax = 9.81 * (P.gravity ?? 1.0) * dt;
        for (const G of groups) {
            const tk = G.D ? (G.D.taut ?? 0) : 0, ride = G.D ? (G.D.ride ?? 0) : 0;
            for (let q = 0; q < G.n; q++) {
                const i = G.base + q, y = 3 * i + 1;
                const vy = (tgt1[y] - tgt0[y]) / dt, dv = vy - poseVy[i];
                poseVy[i] = vy;
                if (tk > 0 && !G.pinned[q]) prev[y] -= tk * Math.max(dv, -gmax) * (dt / n);
                if (ride > 0) {
                    const vx = (tgt1[y - 1] - tgt0[y - 1]) / dt, vz = (tgt1[y + 1] - tgt0[y + 1]) / dt;
                    const ex = vx - poseVxz[2 * i], ez = vz - poseVxz[2 * i + 1], m = Math.hypot(ex, ez), lim = ride * dt;
                    poseVxz[2 * i] = vx; poseVxz[2 * i + 1] = vz;
                    if (m > lim && !G.pinned[q]) { const k = (1 - lim / m) * (dt / n); prev[y - 1] -= ex * k; prev[y + 1] -= ez * k; }
                }
            }
        }
    }
    const gvec = [0, 0, 0];

    let seen = null;

    const trust = (C, room) => (cloth ? Math.min(0.01, 0.3 * room) : room) - 1e-4, covered = (C, i, clear) => (cloth && C === cloth.over ? Math.min(cloth.mo[i], clear) : clear);
    function collide(i, G, q, more, Ms) {

        const nc = ctl.colliders.length;
        if (!seen || seen.length !== 4 * nAll * nc) seen = new Float64Array(4 * nAll * nc).fill(-1e9);
        let under = null;
        for (let c = 0; c < nc; c++) {
            const C = ctl.colliders[c], m = Ms[c], s = 4 * (i * nc + c);
            if (C === under) continue;
            const clearLocal = C.cl ? Math.min(C.mo[i], C.cl[i] + more) : covered(C, i, (C.set && G.clearSets && G.clearSets[C.set] ? G.clearSets[C.set][q] : G.clear[q]) + more);
            v3.set(cur[3 * i], cur[3 * i + 1], cur[3 * i + 2]).applyMatrix4(m.inv);
            const mx = v3.x - seen[s], my = v3.y - seen[s + 1], mz = v3.z - seen[s + 2];
            const gone = C.drift ?? 0, room = trust(C, seen[s + 3] - gone - clearLocal);
            if (room > 0 && mx * mx + my * my + mz * mz < room * room) { if (C.read && seen[s + 3] - gone < C.mo[i]) under = C.over; continue; }

            const d0 = C.read ? C.read(i, v3.x, v3.y, v3.z, gvec) : C.grid.sample(v3.x, v3.y, v3.z, null);
            if (C.read && d0 < C.mo[i]) under = C.over;

            seen[s] = v3.x; seen[s + 1] = v3.y; seen[s + 2] = v3.z; seen[s + 3] = (d0 < 1e2 ? d0 : clearLocal) + gone;
            if (d0 >= clearLocal) continue;
            const d = C.push ? C.push(v3.x, v3.y, v3.z, clearLocal, gvec) : C.grid.sample(v3.x, v3.y, v3.z, gvec);
            const gl = Math.sqrt(gvec[0] * gvec[0] + gvec[1] * gvec[1] + gvec[2] * gvec[2]) || 1;
            const push = C.push ? gl : clearLocal - d;
            v3.x += gvec[0] / gl * push; v3.y += gvec[1] / gl * push; v3.z += gvec[2] / gl * push;
            seen[s] = v3.x; seen[s + 1] = v3.y; seen[s + 2] = v3.z; seen[s + 3] = clearLocal + gone;
            v3.applyMatrix4(m.M);
            cur[3 * i] = v3.x; cur[3 * i + 1] = v3.y; cur[3 * i + 2] = v3.z;
            stats.pushes++;
        }
    }

    const yv = new THREE.Vector3();
    function yieldShare(G, q, ox, oy, oz, nx, ny, nz, more, Ms) {
        let t = 1;
        for (let c = 0; c < Ms.length; c++) {
            const C = ctl.colliders[c], m = Ms[c];
            const cl = C.cl ? Math.min(C.mo[G.base + q], C.cl[G.base + q] + more) : (C.set && G.clearSets && G.clearSets[C.set] ? G.clearSets[C.set][q] : G.clear[q]) + more;
            yv.set(nx, ny, nz).applyMatrix4(m.inv);
            const dNew = C.read ? C.read(G.base + q, yv.x, yv.y, yv.z, null) : C.grid.sample(yv.x, yv.y, yv.z, null);
            if (dNew >= cl) continue;
            yv.set(ox, oy, oz).applyMatrix4(m.inv);
            const dNow = C.read ? C.read(G.base + q, yv.x, yv.y, yv.z, null) : C.grid.sample(yv.x, yv.y, yv.z, null);
            const floor = Math.min(cl, dNow);
            if (dNew >= floor) continue;
            t = Math.min(t, dNow > floor ? (dNow - floor) / (dNow - dNew) : 0);
        }
        if (t < 1) stats.yields++;
        return t;
    }

    const wU = [0, 0, 0];
    function airAt(W, x, y, z, tNow, ph) {
        const U = W.velocity || [0, 0, 0];
        const sp = Math.hypot(U[0], U[1], U[2]);
        if (sp < 1e-6) { wU[0] = wU[1] = wU[2] = 0; return; }
        const dx = U[0] / sp, dz = U[2] / sp, hz = W.gustHz ?? 0.45;
        const along = x * dx + z * dz, across = -x * dz + z * dx;
        const n = 0.6 * Math.sin(2 * Math.PI * (hz * tNow - along / 0.6) + ph) + 0.4 * Math.sin(2 * Math.PI * (2.3 * hz * tNow - across / 0.25) + 1.7 * ph);
        const m = 1 + (W.gust ?? 0.5) * n, c = sp * (W.flutter ?? 0.2) * Math.sin(2 * Math.PI * 3.1 * hz * tNow + 2.3 * ph);
        wU[0] = U[0] * m - dz * c; wU[1] = U[1] * m; wU[2] = U[2] * m + dx * c;
    }
    function substep(h, f, Ms, tNow, inv = 1) {
        const damp0 = 1 - Math.pow(1 - (P.damping ?? 0.03), h / H);
        const drive0 = 1 - Math.pow(1 - (P.drive ?? 0.02), h / H);

        acc.copy(gRest).applyMatrix4(mb.extractRotation(M)).normalize();
        acc.subVectors(down, acc).multiplyScalar(9.81 * (P.gravity ?? 1.0) * h * h);
        for (let i = 0; i < nAll; i++) {
            const x = 3 * i;
            for (let a = 0; a < 3; a++) tgt[x + a] = tgt0[x + a] + (tgt1[x + a] - tgt0[x + a]) * f;
        }
        const W = ctl.wind;
        for (const G of groups) {
            const flex = !!G.D, same = Math.abs(h - H) < 1e-9, c0 = performance.now();
            for (let q = 0; q < G.n; q++) {
                const i = G.base + q, x = 3 * i;
                if (G.pinned[q]) { for (let a = 0; a < 3; a++) { cur[x + a] = tgt[x + a]; prev[x + a] = tgt[x + a]; } continue; }

                let damp = damp0, drive = drive0;
                if (flex) { const w = G.om[q] * h; drive = Math.min(0.5, w * w); damp = Math.min(0.5, 2 * G.zt[q] * w); }
                let ax = acc.x, ay = acc.y, az = acc.z;
                if (G.kg) { const kg = G.kg[q]; ax *= kg; ay *= kg; az *= kg; }
                if (W && flex) {

                    airAt(W, cur[x], cur[x + 1], cur[x + 2], tNow, G.phase[q]);
                    const rx = wU[0] - (cur[x] - prev[x]) / h, ry = wU[1] - (cur[x + 1] - prev[x + 1]) / h, rz = wU[2] - (cur[x + 2] - prev[x + 2]) / h;
                    const kq = (W.drag ?? 0.33) * G.air[q] * Math.sqrt(rx * rx + ry * ry + rz * rz) * h * h;
                    ax += kq * rx; ay += kq * ry; az += kq * rz;
                }

                if (flex && G.D.drag > 0) {
                    const rx = cur[x] - prev[x] - (tgt1[x] - tgt0[x]) * inv, ry = cur[x + 1] - prev[x + 1] - (tgt1[x + 1] - tgt0[x + 1]) * inv,
                        rz = cur[x + 2] - prev[x + 2] - (tgt1[x + 2] - tgt0[x + 2]) * inv;
                    damp = Math.min(0.5, damp + G.D.drag * G.air[q] * Math.sqrt(rx * rx + ry * ry + rz * rz));
                }
                for (let a = 0; a < 3; a++) {

                    const dT = flex ? (tgt1[x + a] - tgt0[x + a]) * inv : 0;
                    const v = dT + (cur[x + a] - prev[x + a] - dT) * (1 - damp);
                    prev[x + a] = cur[x + a];
                    cur[x + a] += v + (a === 0 ? ax : a === 1 ? ay : az);
                    cur[x + a] += (tgt[x + a] - cur[x + a]) * drive;
                }
            }
            const E = G.E, ne = E.n, b3 = 3 * G.base, iters = P.iterations ?? 3, c1 = performance.now();

            let ES = E.s;
            if (flex && !same) {
                if (E.shFor !== h) {
                    if (!E.sh) E.sh = new Float64Array(ne);
                    for (let q = 0; q < ne; q++) E.sh[q] = 1 - Math.pow(1 - E.s[q], h / H);
                    E.shFor = h;
                }
                ES = E.sh;
            }
            if (!E.ready) {

                for (let q = 0; q < ne; q++) {
                    const ra = 3 * E.a[q], rb = 3 * E.b[q];
                    let x = G.rest[rb] - G.rest[ra], y = G.rest[rb + 1] - G.rest[ra + 1], z = G.rest[rb + 2] - G.rest[ra + 2];
                    if (poseOff) {
                        const oa = 3 * G.base + ra, ob = 3 * G.base + rb;
                        x += poseOff[ob] - poseOff[oa]; y += poseOff[ob + 1] - poseOff[oa + 1]; z += poseOff[ob + 2] - poseOff[oa + 2];
                    }
                    E.rest[q] = Math.sqrt(x * x + y * y + z * z) * scale;
                }
                E.ready = true;
            }
            for (let it = 0; it < iters; it++) {
                for (let q = 0; q < ne; q++) {
                    const a = b3 + 3 * E.a[q], b = b3 + 3 * E.b[q];
                    const dx = cur[b] - cur[a], dy = cur[b + 1] - cur[a + 1], dz = cur[b + 2] - cur[a + 2];
                    const d = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-9;

                    let want = E.rest[q];
                    const play = E.slack[q];
                    if (play > 0) {
                        const lo = want * (1 - play), hi = want * (1 + play);
                        if (d >= lo && d <= hi) continue;
                        want = d < lo ? lo : hi;
                    }
                    const wa = E.wa[q], wb = E.wb[q];
                    const k = ES[q] * (d - want) / d / (wa + wb);
                    cur[a] += wa * k * dx; cur[a + 1] += wa * k * dy; cur[a + 2] += wa * k * dz;
                    cur[b] -= wb * k * dx; cur[b + 1] -= wb * k * dy; cur[b + 2] -= wb * k * dz;
                }
            }
            const c2 = performance.now();
            stats.ms.integrate += c1 - c0; stats.ms.links += c2 - c1;
            for (let q = 0; q < G.n; q++) {
                if (G.pinned[q]) continue;
                const i = G.base + q, x = 3 * i;

                let md = G.maxd[q] * scale;

                let tx = tgt[x], ty = tgt[x + 1], tz = tgt[x + 2];
                const sw = flex && G.D.swing;
                if (sw) {
                    const w = G.om[q] * h, ke = (G.kg ? G.kg[q] : 1) * (1 / Math.min(0.5, w * w) - 1);
                    tx += acc.x * ke; ty += acc.y * ke; tz += acc.z * ke;
                }
                let ext = 0;
                if (flex && G.clearSets) {
                    for (let c = 0; c < Ms.length; c++) {
                        const C = ctl.colliders[c], cs = C.set ? G.clearSets[C.set] : null;
                        if (!cs) continue;
                        v3.set(tx, ty, tz).applyMatrix4(Ms[c].inv);
                        const d0 = C.grid.sample(v3.x, v3.y, v3.z, null);
                        if (d0 >= cs[q]) continue;
                        const e = Ms[c].M.elements;
                        ext = Math.max(ext, (cs[q] - d0) * Math.sqrt(e[0] * e[0] + e[1] * e[1] + e[2] * e[2]));
                    }
                    md += ext;
                }
                const dx = cur[x] - tx, dy = cur[x + 1] - ty, dz = cur[x + 2] - tz;
                let d = Math.sqrt(dx * dx + dy * dy + dz * dz);

                const s0 = flex && G.D.soft < 1 ? G.D.soft * (md - ext) + ext : md;
                if (d > s0) {
                    const dn = s0 < md ? s0 + (md - s0) * (1 - Math.exp(-(d - s0) / (md - s0))) : md;
                    let s = dn / d, t = 1;

                    if (flex && G.D.yield && Ms.length) {

                        const dl = sw ? Math.hypot(cur[x] - tgt[x], cur[x + 1] - tgt[x + 1], cur[x + 2] - tgt[x + 2]) : d;
                        t = yieldShare(G, q, cur[x], cur[x + 1], cur[x + 2], tx + dx * s, ty + dy * s, tz + dz * s,
                            (G.D.lift ?? 0) * Math.max(0, dl - ext) / scale, Ms);
                        if (t < 1) s = 1 - t * (1 - s);
                    }
                    cur[x] = tx + dx * s; cur[x + 1] = ty + dy * s; cur[x + 2] = tz + dz * s;
                    if (d > md) stats.clamped++;
                    d = t < 1 ? d * s : dn;
                }
                if (G.back) {

                    const ox = G.out[3 * q], oy = G.out[3 * q + 1], oz = G.out[3 * q + 2], r = mb.elements;
                    const nx = r[0] * ox + r[4] * oy + r[8] * oz, ny = r[1] * ox + r[5] * oy + r[9] * oz, nz = r[2] * ox + r[6] * oy + r[10] * oz;

                    const give = sw && G.D.sag ? Math.max(0, -((tx - tgt[x]) * nx + (ty - tgt[x + 1]) * ny + (tz - tgt[x + 2]) * nz)) : 0;
                    const inw = -((cur[x] - tgt[x]) * nx + (cur[x + 1] - tgt[x + 1]) * ny + (cur[x + 2] - tgt[x + 2]) * nz) - G.back[q] * scale - give;
                    if (inw > 0) { cur[x] += nx * inw; cur[x + 1] += ny * inw; cur[x + 2] += nz * inw; stats.backstops++; }
                }

                if (sw) d = Math.hypot(cur[x] - tgt[x], cur[x + 1] - tgt[x + 1], cur[x + 2] - tgt[x + 2]);
                if (Ms.length) collide(i, G, q, flex ? (G.D.lift ?? 0) * Math.max(0, d - ext) / scale : 0, Ms);
            }
            stats.ms.collide += performance.now() - c2;
        }
    }
    const loc = new Float64Array(3 * nAll), MsBuf = [], quat = new Float64Array(4 * nAll);
    const anyProbes = groups.some((G) => G.vp);
    const stickAny = groups.some((G) => G.vp && G.D && G.D.stick);

    let subInv = 0;

    function probePass() {
        const nc = ctl.colliders.length, pw = parent.matrixWorld.elements;
        for (let c = 0; c < nc; c++) {
            const C = ctl.colliders[c];
            if (!C._pm) { C._pm = new THREE.Matrix4(); C._pmi = new THREE.Matrix4(); }
            C.object.updateWorldMatrix(true, false);
            C._pm.copy(C.object.matrixWorld).invert().multiply(parent.matrixWorld);
            C._pmi.copy(C._pm).invert();
            const e = C._pm.elements;
            C._psc = Math.sqrt(e[0] * e[0] + e[1] * e[1] + e[2] * e[2]);
        }
        for (const G of groups) {
            const V = G.vp;
            if (!V) continue;
            const b = G.base, stick = !!(G.D && G.D.stick);
            const O = V.over, Vp = O ? O.p : V.p, Vr = O ? O.r : V.r, level = !!G.D && !((G.D.twist ?? 0) > 0) && !((G.D.turn ?? 1) > 0) && !cloth?.lie;

            if (!V.seen || V.seen.length !== 4 * V.n * nc) V.seen = new Float64Array(4 * V.n * nc).fill(-1e9);
            const seenP = V.seen;
            for (let v = 0; v < V.n; v++) {
                const wh = V.wh[v];
                let x = wh * Vp[3 * v], y = wh * Vp[3 * v + 1], z = wh * Vp[3 * v + 2];
                for (let s = 0; s < 4; s++) {
                    const q = V.q[4 * v + s];
                    if (q < 0) break;
                    const i = b + q, w = V.w[4 * v + s], o = 12 * v + 3 * s;
                    const rx = Vr[o], ry = Vr[o + 1], rz = Vr[o + 2];
                    if (level) { x += w * (loc[3 * i] + rx); y += w * (loc[3 * i + 1] + ry); z += w * (loc[3 * i + 2] + rz); continue; }
                    const qx = quat[4 * i], qy = quat[4 * i + 1], qz = quat[4 * i + 2], qw = quat[4 * i + 3];

                    const tx = 2 * (qy * rz - qz * ry), ty = 2 * (qz * rx - qx * rz), tz = 2 * (qx * ry - qy * rx);
                    x += w * (loc[3 * i] + rx + qw * tx + (qy * tz - qz * ty));
                    y += w * (loc[3 * i + 1] + ry + qw * ty + (qz * tx - qx * tz));
                    z += w * (loc[3 * i + 2] + rz + qw * tz + (qx * ty - qy * tx));
                }
                let under = null;
                for (let c = 0; c < nc; c++) {
                    const C = ctl.colliders[c], e = C._pm.elements, ei = C._pmi.elements;
                    if (C === under) continue;
                    const clr = (C.pcl ? C.pcl[G.no][v] : C.set && V.clrSets && V.clrSets[C.set] ? V.clrSets[C.set][v] : V.clr[v]) * C._psc;
                    const cx = e[0] * x + e[4] * y + e[8] * z + e[12], cy = e[1] * x + e[5] * y + e[9] * z + e[13],
                        cz = e[2] * x + e[6] * y + e[10] * z + e[14];
                    const sn = 4 * (v * nc + c), gone = C.drift ?? 0, room = trust(C, seenP[sn + 3] - gone - clr);
                    const sx = cx - seenP[sn], sy = cy - seenP[sn + 1], sz = cz - seenP[sn + 2];
                    if (room > 0 && sx * sx + sy * sy + sz * sz < room * room) { if (C.read && seenP[sn + 3] - gone < C.most) under = C.over; continue; }
                    const d = C.read ? C.read(V.first + v, cx, cy, cz, gvec) : C.grid.sample(cx, cy, cz, null);
                    if (C.read && d < C.most) under = C.over;
                    stats.probeReads++;

                    seenP[sn] = cx; seenP[sn + 1] = cy; seenP[sn + 2] = cz; seenP[sn + 3] = (d < 1e2 ? d : clr) + gone;
                    if (d >= clr) continue;
                    if (C.push) C.push(cx, cy, cz, clr, gvec); else C.grid.sample(cx, cy, cz, gvec);
                    const gl = Math.sqrt(gvec[0] * gvec[0] + gvec[1] * gvec[1] + gvec[2] * gvec[2]) || 1, push = C.push ? 1 : (clr - d) / gl;
                    const vx = gvec[0] * push, vy = gvec[1] * push, vz = gvec[2] * push;
                    seenP[sn] = cx + vx; seenP[sn + 1] = cy + vy; seenP[sn + 2] = cz + vz; seenP[sn + 3] = clr + gone;
                    const ux = ei[0] * vx + ei[4] * vy + ei[8] * vz, uy = ei[1] * vx + ei[5] * vy + ei[9] * vz,
                        uz = ei[2] * vx + ei[6] * vy + ei[10] * vz;
                    for (let s = 0; s < 4; s++) {
                        const q = V.q[4 * v + s];
                        if (q < 0) break;

                        const i = b + q, f = V.w[4 * v + s] * V.k[v];
                        const mx = ux * f, my = uy * f, mz = uz * f;
                        loc[3 * i] += mx; loc[3 * i + 1] += my; loc[3 * i + 2] += mz;
                        const wx = pw[0] * mx + pw[4] * my + pw[8] * mz, wy = pw[1] * mx + pw[5] * my + pw[9] * mz,
                            wz = pw[2] * mx + pw[6] * my + pw[10] * mz;
                        cur[3 * i] += wx; cur[3 * i + 1] += wy; cur[3 * i + 2] += wz;
                        if (stick) {

                            prev[3 * i] += wx; prev[3 * i + 1] += wy; prev[3 * i + 2] += wz;
                            const wl = Math.sqrt(wx * wx + wy * wy + wz * wz);
                            if (wl > 1e-12) {
                                const nx = wx / wl, ny = wy / wl, nz = wz / wl, x3 = 3 * i;
                                const dTx = (tgt1[x3] - tgt0[x3]) * subInv, dTy = (tgt1[x3 + 1] - tgt0[x3 + 1]) * subInv,
                                    dTz = (tgt1[x3 + 2] - tgt0[x3 + 2]) * subInv;
                                const vn = (cur[x3] - prev[x3] - dTx) * nx + (cur[x3 + 1] - prev[x3 + 1] - dTy) * ny
                                    + (cur[x3 + 2] - prev[x3 + 2] - dTz) * nz;
                                if (vn < 0) { prev[x3] += vn * nx; prev[x3 + 1] += vn * ny; prev[x3 + 2] += vn * nz; }
                            }
                            stats.stuck++;
                        }
                    }
                    x += ux; y += uy; z += uz;
                    stats.probePushes++;
                }
            }
        }
    }

    const qh = new THREE.Quaternion(), qc = new THREE.Quaternion(), one = new THREE.Quaternion(), qt = new THREE.Quaternion(), up1 = new THREE.Vector3(0, 1, 0), at1 = new THREE.Vector3();
    function lying() {
        parent.getWorldQuaternion(qh).invert(); cloth.object.getWorldQuaternion(qc).premultiply(qh);
        if (Math.abs(qc.w) > 0.9999999999) return;

        const yaw = Math.abs(2 * Math.atan2(qc.y, qc.w)), far = cloth.from ? Math.min(1, Math.max(0, (Math.min(yaw, 2 * Math.PI - yaw) - 0.436) / 0.349)) : 0, f = far * far * (3 - 2 * far); if (f > 0) qh.copy(qc).invert();
        for (let i = 0; i < nAll; i++) { const w = cloth.lie[i]; if (w < 0.004) continue; qt.copy(qc); if (f > 0) { at1.set(loc[3 * i], loc[3 * i + 1], loc[3 * i + 2] + 0.012).applyQuaternion(qh); let a = Math.atan2(at1.x, at1.z) - cloth.from[i]; if (a > Math.PI) a -= 2 * Math.PI; else if (a < -Math.PI) a += 2 * Math.PI; qt.multiply(qb.setFromAxisAngle(up1, a * f)); }
            qa.copy(one).slerp(qt, w).multiply(qb.set(quat[4 * i], quat[4 * i + 1], quat[4 * i + 2], quat[4 * i + 3])); quat[4 * i] = qa.x; quat[4 * i + 1] = qa.y; quat[4 * i + 2] = qa.z; quat[4 * i + 3] = qa.w; }
    }

    function turnsOf(G, X, out) {
        const tw = G.D ? (G.D.twist ?? 0) : 1, swing = G.D ? (G.D.turn ?? 1) > 0 : true;
        for (let j = 0; j < G.g.cols; j++) for (let k = 1; k < G.g.rows; k++) {
            const q = G.idx(j, k), i = G.base + q;
            if (tw >= 1) frameAt(G, X, j, k, qa).multiply(G.restQ[q]);
            else if (!swing) qa.identity();
            else {
                vFrom.set(G.restDown[3 * q], G.restDown[3 * q + 1], G.restDown[3 * q + 2]);
                lockDir(G, X, j, k, vTo);
                qa.setFromUnitVectors(vFrom, vTo);
                if (tw > 0) { frameAt(G, X, j, k, qb).multiply(G.restQ[q]); qa.slerp(qb, tw); }
            }
            out[4 * i] = qa.x; out[4 * i + 1] = qa.y; out[4 * i + 2] = qa.z; out[4 * i + 3] = qa.w;
        }
    }
    function writeBones() {

        const m = Mi.copy(parent.matrixWorld).invert().elements;
        for (let i = 0; i < nAll; i++) {
            const x = cur[3 * i], y = cur[3 * i + 1], z = cur[3 * i + 2];
            loc[3 * i] = m[0] * x + m[4] * y + m[8] * z + m[12];
            loc[3 * i + 1] = m[1] * x + m[5] * y + m[9] * z + m[13];
            loc[3 * i + 2] = m[2] * x + m[6] * y + m[10] * z + m[14];
        }

        for (const G of groups) turnsOf(G, loc, quat);
        if (cloth?.lie) lying();
        if (anyProbes && ctl.colliders.length && !ctl.noProbes) {
            const c0 = performance.now();

            const passes = P.probePasses ?? (ctl.colliders.some((C) => C.set) ? 2 : 1);
            let pushed = stats.probePushes;
            for (let p = 0; p < passes; p++) { pushed = stats.probePushes; probePass(); }

            if (stickAny) for (let p = 0; p < 2 && stats.probePushes > pushed; p++) { pushed = stats.probePushes; probePass(); }
            stats.ms.probes += performance.now() - c0;
        }
        let mv = 0;
        for (const G of groups) for (let j = 0; j < G.g.cols; j++) for (let k = 1; k < G.g.rows; k++) {
            const q = G.idx(j, k), b = G.bones[q];
            if (!b) continue;
            const i = G.base + q;
            b.position.set(loc[3 * i], loc[3 * i + 1], loc[3 * i + 2]);
            b.quaternion.set(quat[4 * i], quat[4 * i + 1], quat[4 * i + 2], quat[4 * i + 3]);
            const ex = loc[3 * i] - G.rest[3 * q], ey = loc[3 * i + 1] - G.rest[3 * q + 1], ez = loc[3 * i + 2] - G.rest[3 * q + 2];
            mv = Math.max(mv, Math.sqrt(ex * ex + ey * ey + ez * ez));
        }

        if (P.syncWorld) parent.updateMatrixWorld(true);
        stats.maxMoveFrame = mv;
        stats.maxMove = Math.max(stats.maxMove, mv);
    }

    function settle() {
        const nc = ctl.colliders.length;
        MsBuf.length = nc;
        for (let c = 0; c < nc; c++) {
            const C = ctl.colliders[c];
            if (!C._m1) { C._m1 = new THREE.Matrix4(); C._s = { M: new THREE.Matrix4(), inv: new THREE.Matrix4() }; }
            C._m1.copy(C.M0);
            C._s.M.copy(C.M0); C._s.inv.copy(C.M0).invert();
            MsBuf[c] = C._s;
        }
        const n = P.settle ?? 60;
        for (let s = 0; s < n; s++) {
            substep(H, 1, MsBuf, 0, 1);
            writeBones();
            prev.set(cur);
        }

        for (const G of groups) for (let q = 0; q < G.n; q++) {
            if (G.pinned[q]) continue;
            const i = G.base + q;
            poseFlat[3 * i] = loc[3 * i]; poseFlat[3 * i + 1] = loc[3 * i + 1]; poseFlat[3 * i + 2] = loc[3 * i + 2];
        }
        targets(tgt1);
        tgt0.set(tgt1);
        stats.settles = (stats.settles || 0) + 1;
    }

    function calm() {
        MsBuf.length = ctl.colliders.length;
        ctl.colliders.forEach((C, c) => { if (!C._m1) { C._m1 = new THREE.Matrix4(); C._s = { M: new THREE.Matrix4(), inv: new THREE.Matrix4() }; } C._m1.copy(C.M0); C._s.M.copy(C.M0); C._s.inv.copy(C.M0).invert(); MsBuf[c] = C._s; });
        for (let s = 0; s < 40; s++) { substep(H, 1, MsBuf, 0, 1); writeBones(); let far = 0; for (let i = 0; i < 3 * nAll; i++) far = Math.max(far, Math.abs(cur[i] - prev[i])); prev.set(cur); if (far < 1e-4) break; }
    }
    ctl.reset = () => { reset(); writeBones(); last = null; };
    ctl.step = (t) => {

        if (!ctl.enabled) return;
        stats.frames++;
        if (last === null || !(t > last) || t - last > (P.maxGap ?? 0.25)) {
            reset();
            subInv = 0;
            last = t;
            if (ctl.colliders.some((C) => C.set)) settle();
            else if (cloth) calm();
            writeBones();
            return;
        }
        const dt = t - last, t0 = last, c0 = performance.now();
        last = t;
        tgt0.set(tgt1);
        targets(tgt1);

        const nc = ctl.colliders.length;
        MsBuf.length = nc;
        for (let c = 0; c < nc; c++) {
            const C = ctl.colliders[c];
            C.object.updateWorldMatrix(true, false);
            if (!C._m1) { C._m1 = new THREE.Matrix4(); C._s = { M: new THREE.Matrix4(), inv: new THREE.Matrix4() }; }
            C._m1.copy(C.object.matrixWorld);
            if (!C.M0) C.M0 = C._m1.clone();
            MsBuf[c] = C._s;
        }
        const n = Math.max(1, Math.round(dt / H));
        subInv = 1 / n;
        ridePose(dt, n);
        for (let s = 1; s <= n; s++) {
            const f = s / n;
            for (let c = 0; c < nc; c++) {
                const C = ctl.colliders[c], m0 = C.M0.elements, m1 = C._m1.elements, m = C._s.M.elements;
                for (let e = 0; e < 16; e++) m[e] = m0[e] + (m1[e] - m0[e]) * f;
                C._s.inv.copy(C._s.M).invert();
            }
            substep(dt / n, f, MsBuf, t0 + dt * f, 1 / n);
        }
        for (let c = 0; c < nc; c++) ctl.colliders[c].M0.copy(ctl.colliders[c]._m1);
        const cb = performance.now();
        writeBones();
        stats.steps++;
        stats.ms.bones += performance.now() - cb;
        stats.cpuMs += performance.now() - c0;
    };

    ctl.state = () => {
        const out = [];
        for (const name of spec.joints) {
            const b = bones.get(name);
            out.push(b.position.x, b.position.y, b.position.z, b.quaternion.x, b.quaternion.y, b.quaternion.z, b.quaternion.w);
        }
        return out;
    };

    ctl.helper = (color = 0xff3060) => {
        const segs = [];
        for (const G of groups) for (const e of G.edges) if (e[5] === 0 || e[5] === 2) segs.push(G.base + e[0], G.base + e[1]);
        const geo = new THREE.BufferGeometry();
        const pos = new Float32Array(segs.length * 3);
        geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
        const line = new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color, depthTest: false, transparent: true }));
        line.renderOrder = 999;
        line.frustumCulled = false;
        line.onBeforeRender = () => {
            for (let s = 0; s < segs.length; s++) for (let a = 0; a < 3; a++) pos[3 * s + a] = cur[3 * segs[s] + a];
            geo.attributes.position.needsUpdate = true;
        };
        return line;
    };
    reset();
    writeBones();
    return ctl;
}

function formEdge(geo, cap) {
    const P = geo.attributes.position, tile = geo.attributes[coatAttributeNames(geo).rootData], I = geo.index, n = P.count, place = new Map(), of = new Uint32Array(n), out = new Float32Array(n), tris = new Map(), sides = new Map(), open = [], inner = new Set();
    for (let v = 0; v < n; v++) {
        if (Math.abs(tile.getW(v) % 256 - cap) > 0.5) continue;
        const k = `${Math.round(P.getX(v) * 1e5)},${Math.round(P.getY(v) * 1e5)},${Math.round(P.getZ(v) * 1e5)}`; if (!place.has(k)) place.set(k, v + 1); of[v] = place.get(k);
    }
    for (let i = 0; i + 2 < I.count; i += 3) {
        const t = [of[I.getX(i)], of[I.getX(i + 1)], of[I.getX(i + 2)]].sort((x, y) => x - y), k = `${t}`; if (!t[0] || tris.has(k)) continue; tris.set(k, t);
        for (const [a, b] of [[0, 1], [1, 2], [0, 2]]) { const e = t[a] * (n + 1) + t[b]; sides.set(e, (sides.get(e) ?? 0) + 1); }
    }
    for (const [e, k] of sides) if (k === 1) for (const v of [Math.floor(e / (n + 1)) - 1, e % (n + 1) - 1]) open.push(P.getX(v), P.getY(v), P.getZ(v));
    for (const v of place.values()) {
        const x = P.getX(v - 1), y = P.getY(v - 1), z = P.getZ(v - 1); let d = 1;
        for (let j = 0; j < open.length; j += 6) {
            const wx = x - open[j], wy = y - open[j + 1], wz = z - open[j + 2], ux = open[j + 3] - open[j], uy = open[j + 4] - open[j + 1], uz = open[j + 5] - open[j + 2], s = Math.min(1, Math.max(0, (wx * ux + wy * uy + wz * uz) / Math.max(1e-12, ux * ux + uy * uy + uz * uz)));
            d = Math.min(d, (wx - s * ux) ** 2 + (wy - s * uy) ** 2 + (wz - s * uz) ** 2);
        }
        out[v - 1] = Math.sqrt(d) * 1e3;
    }

    for (const t of tris.values()) if (t.some((v) => out[v - 1] > 0.01)) for (const v of t) inner.add(v);
    for (const t of tris.values()) for (const v of t) if (!inner.has(v)) out[v - 1] = 3;
    for (let v = 0; v < n; v++) if (of[v]) out[v] = out[of[v] - 1];
    return new THREE.BufferAttribute(out, 1);
}
const JOINTS = 96;
export async function attachCoat(api, coatGltf, opts = {}) {

    const man = coatGltf.userData?.bestiary?.coat || coatGltf.parser?.json?.extras?.bestiary?.coat || {};

    const taa = opts.temporalAA ?? (globalThis._taa === true);
    const CU = coatUniforms(man.look, taa ? null : { ditherWalk: 0.0, taaBias: 0.0 }, opts.look);
    const U = api.uniforms || null;

    let baseSk = null, most = -1; const asks = new Set();
    coatGltf.scene.traverse((o) => { if (o.isSkinnedMesh) for (const b of o.skeleton.bones) asks.add(b.name); });
    api.group.traverse((o) => { if (!o.isSkinnedMesh || o.userData?.bestiaryCoat || o.skeleton.bones.some((b) => b.userData.coatJoint)) return; let n = 0;                                                                                                                                                                            for (const b of o.skeleton.bones) if (asks.has(b.name)) n++; if (n > most) { most = n; baseSk = o; } });
    if (!baseSk) throw new Error('[coat] the creature has no skinned mesh to ride');
    const boneByName = new Map(baseSk.skeleton.bones.map((b) => [b.name, b]));
    const src = [];
    coatGltf.scene.traverse((o) => { if (o.isMesh && (o.material?.userData?.bestiary === 'coat' || /coat/.test(o.material?.name || ''))) src.push(o); });
    if (!src.length) throw new Error('[coat] the glb has no coat primitive (material extras bestiary: coat)');
    const meshes = [];
    const report = [];
    let shared = null;
    let springBones = null;

    const packTex = {};
    for (const [name, ti] of Object.entries(man.coat_pack || {})) {
        try { packTex[name] = await packTexture(coatGltf, ti); } catch (e) { report.push(`coat pack ${name}: ${e.message}`); }
    }

    const tipTex = {};
    if (CU.look.tipMix > 0) {
        for (const [name, ti] of Object.entries(man.tip_pack || {})) {
            try { tipTex[name] = await packTexture(coatGltf, ti); } catch (e) { report.push(`tip pack ${name}: ${e.message}`); }
        }
    }

    const attrPages = new Map();
    const parserJson = coatGltf.parser?.json;
    async function attributePage(material) {
        const k = coatGltf.parser?.associations?.get(material)?.materials;
        const ti = k !== undefined ? parserJson?.materials?.[k]?.emissiveTexture?.index : undefined;
        if (ti === undefined || !material.emissiveMap) return null;
        if (!attrPages.has(ti)) {
            attrPages.set(ti, (async () => {
                const t = await packTexture(coatGltf, ti, material.emissiveMap.wrapS ?? THREE.ClampToEdgeWrapping);
                if (t !== material.emissiveMap) {
                    t.anisotropy = Math.max(t.anisotropy || 1, material.emissiveMap.anisotropy || 1);
                    t.name = `${material.emissiveMap.name || 'attributes'}_stored`;
                }
                return t;
            })().catch((e) => { report.push(`attribute page: ${e.message} (the material's own kept)`); return null; }));
        }
        return await attrPages.get(ti);
    }
    for (const o of src) {
        const baseName = o.material.userData?.base_material || man.primitives?.[0]?.base_material;
        const base = await baseSource(api, baseName);
        if (!base) { report.push(`no base material '${baseName}': coat primitive skipped`); continue; }
        const nvb = vertexBufferCount(o.geometry);
        if (nvb > 8) report.push(`${o.name}: ${nvb} vertex buffers (> 8 drops the draw silently): interleave _furdata/_rootdata/_furcenter`);

        let skeleton;
        if (o.isSkinnedMesh) {
            const names = o.skeleton.bones.map((b) => b.name);
            if (sameSkeleton(baseSk.skeleton, names, o.skeleton.boneInverses)) skeleton = baseSk.skeleton;
            else {

                if (man.springs && !springBones) springBones = springJointsFor(man.springs, o, boneByName);
                const bones = names.map((n) => boneByName.get(n) || springBones?.get(n));
                const miss = names.filter((n, i) => !bones[i]);
                if (miss.length) throw new Error(`[coat] joints missing on the creature: ${miss.slice(0, 5).join(', ')}`);
                skeleton = shared && sameSkeleton(shared, names, o.skeleton.boneInverses) ? shared
                    : new THREE.Skeleton(bones, o.skeleton.boneInverses.map((m) => m.clone()));
                shared = skeleton;

                if (man.springs) while (skeleton.bones.length < JOINTS) { skeleton.bones.push(skeleton.bones[0]); skeleton.boneInverses.push(skeleton.boneInverses[0].clone()); }
                if (man.springs) skeleton.init();
            }
        } else {
            skeleton = baseSk.skeleton;
        }
        const geo = o.geometry;
        const pack = packTex[baseName] || null;
        if (man.style === 'human_crop_side_part' && man.scalp_pack?.opts?.rootPaintBA && !man.form?.drawn &&
                !geo.hasAttribute('cropGuide')) {
            geo.setAttribute('cropGuide', geo.attributes.position.clone());
        }
        CU.shortHair = man.form?.cap !== undefined && Number(man.look?.length_m) < 0.03 ? (man.form.flow ? (man.form.flow.first ? 'own' : 'edge') : 'mass') : null;
        if (CU.shortHair === 'edge' && !geo.hasAttribute('formEdge')) geo.setAttribute('formEdge', formEdge(geo, man.form.cap));

        if (opts.longForehead && man.style==='human_long_side_part' &&
                man.scalp_pack?.partTaper && !geo.hasAttribute('longFront')) {
            geo.setAttribute('longFront',geo.attributes.position.clone());
        }
        const tip = tipTex[baseName] || null;
        const attributes = await attributePage(o.material);
        const mat = coatMaterial(base, o.material, geo, U, CU, man, { ...opts, pack, attributes, tip });
        const mesh = new THREE.SkinnedMesh(geo, mat);
        mesh.name = `coat_${man.style || 'coat'}_${baseName}`;
        mesh.userData.bestiaryCoat = true;
        mesh.userData.coatBase = baseName;
        mesh.userData.coatSources = { base, src: o.material, pack, attributes, tip };

        mesh.userData.cannotReceiveAO = opts.receiveAO !== true;
        if (mat.userData.coatLines) mesh.renderOrder = 4;
        mesh.frustumCulled = false;
        mesh.castShadow = opts.shadows === true;
        mesh.receiveShadow = true;
        api.group.add(mesh);
        mesh.bind(skeleton, baseSk.bindMatrix);
        coatPosition(mat, mesh, CU, opts);

        const pre = coatDepthPrepass(mesh, CU, opts);
        if (pre) mesh.userData.coatPrepass = pre;
        meshes.push(mesh);

        let p = o.parent;
        while (p && p !== api.group) p = p.parent;
        if (p === api.group && o !== mesh) o.parent.remove(o);
    }

    const layered = [];
    const baseMaps = {};
    if (opts.skinLayer !== false && man.coat_pack) {
        const todo = [];
        api.group.traverse((o) => {
            if (!o.isMesh || o.userData?.bestiaryCoat || !o.material) return;
            const nm = String(o.material.name || '').replace(/_(bestiary|remix)$/, '');
            if (packTex[nm] && !o.material.userData?.coatLayer) todo.push([o, nm]);
        });
        for (const [o, nm] of todo) {
            if (!(nm in baseMaps)) baseMaps[nm] = (await baseSource(api, nm))?.map || null;
            coatSkinLayer(o.material, packTex[nm], CU, baseMaps[nm], tipTex[nm] || null);
            layered.push(o);
        }
    }

    let cap = null;
    if (man.cap && opts.cap !== false) {
        try {
            let capSrc = null;
            coatGltf.scene.traverse((o) => { if (o.isMesh && !capSrc && (o.name === man.cap.mesh || o.material?.name === 'hair_cap')) capSrc = o; });
            if (!capSrc) throw new Error(`no mesh '${man.cap.mesh}' in the coat glb`);
            const capTex = await packTexture(coatGltf, man.cap.texture);
            capTex.anisotropy = Math.max(capTex.anisotropy || 1, 8);
            cap = new THREE.SkinnedMesh(capSrc.geometry, capMaterial(capTex, CU, { alphaCut: man.cap.alpha_cut ?? 0.5 }));
            cap.name = `coat_${man.style || 'coat'}_cap`;
            cap.userData.bestiaryCoat = true;
            cap.userData.coatCap = true;
            cap.frustumCulled = false;
            cap.castShadow = false;
            cap.receiveShadow = true;
            api.group.add(cap);
            cap.bind(meshes.length ? meshes[0].skeleton : baseSk.skeleton, baseSk.bindMatrix);
        } catch (e) { report.push(`cap: ${e.message}`); cap = null; }
    }
    const lod = coatLOD(meshes, man, CU, opts);

    const springs = man.springs && springBones
        ? coatSprings(man.springs, springBones, boneByName.get(man.springs.parent), opts.springs || {}) : null;
    if (man.springs && !springs) report.push('springs: the manifest has cages but no joint was made (no skinned primitive)');

    const skinClaim = CU.look.layerAOClaim > 0 && layered.length > 0;
    let skinAncestors = false;
    if (skinClaim) {
        for (const o of layered) {
            const prev = o.onBeforeRender, prevAfter = o.onAfterRender;
            let swapped = null;
            o.onBeforeRender = function (renderer, scene, camera, geometry, material, group) {
                if (prev) prev.call(this, renderer, scene, camera, geometry, material, group);
                if (material?.coatAOMaterial && scene && scene.overrideMaterial == null
                    && renderer?.getRenderTarget?.()?.texture?.name === 'N8AO.TransparencyDepthWriteFalse') {
                    scene.overrideMaterial = material.coatAOMaterial;
                    swapped = scene;
                }
            };
            o.onAfterRender = function (renderer, scene, camera, geometry, material, group) {
                if (swapped) { swapped.overrideMaterial = null; swapped = null; }
                if (prevAfter) prevAfter.call(this, renderer, scene, camera, geometry, material, group);
            };
        }
    }
    const wv = new THREE.Vector3(), q = new THREE.Quaternion();
    let aoAsked = false;

    const whipB = opts.whip && lod.whipW ? (boneByName.get(opts.whip.bone || man.springs?.parent || 'head') || null) : null;
    const ctl = {
        meshes, manifest: man, uniforms: CU, report, layered, packs: packTex, tips: tipTex, shells: null, springs, cap,
        get lod() { return { screen: lod.screen, cut: lod.cut, width: lod.width, triangles: lod.drawn, rows: lod.rowLevel, ...(lod.whipW ? { whip: lod.whip } : {}) }; },

        forceRows(k) { lod.forceRows = k; lod.frame = -1; },
        lodUpdate: (renderer, camera, mesh) => lod.update(renderer, camera, mesh),
        force(cut) { lod.force = cut; lod.frame = -1; },
        look(l = {}) { CU.set(l); },
        shownEvery(n) { lod.whipOver = n; },

        get aoMaterial() { return lod.aoMaterial; },
        set aoMaterial(v) { lod.aoMaterial = v !== false; },
        update() {

            api.group.updateWorldMatrix(true, false);
            api.group.getWorldQuaternion(q).invert();
            wv.copy(CU.windDir.value).applyQuaternion(q).normalize();
            CU.windLocal.value.copy(wv);

            if (whipB) {
                whipB.updateWorldMatrix(true, false);
                for (let k = 0; k < 4; k++) {
                    wv.set(k === 0 ? 0.09 : k === 1 ? -0.09 : 0, 0.1, k === 2 ? 0.09 : k === 3 ? -0.09 : 0).applyMatrix4(whipB.matrixWorld);
                    lod.whipW[3 * k] = wv.x; lod.whipW[3 * k + 1] = wv.y; lod.whipW[3 * k + 2] = wv.z;
                }
                lod.whipTick++;
            }

            if (skinClaim) {

                const on = lod.aoMaterial && CU.layerAOClaim.value > 0 && CU.closeW.value > 0;
                for (const o of layered) o.userData.cannotReceiveAO = on && !!o.material?.coatAOMaterial;
                if (on && !skinAncestors) {
                    skinAncestors = true;
                    for (const o of layered) for (let p = o.parent; p; p = p.parent) if (!p.isMesh) p.userData.cannotReceiveAO = true;
                }
            }

            const n8 = globalThis._n8ao;
            if (!aoAsked && n8?.configuration && meshes.some((m) => m.userData.cannotReceiveAO)) {
                aoAsked = true;
                for (const m of meshes) {
                    if (!m.userData.cannotReceiveAO) continue;
                    for (let p = m.parent; p; p = p.parent) if (!p.isMesh) p.userData.cannotReceiveAO = true;
                }
                if (!n8.configuration.transparencyAware) {
                    n8.configuration.transparencyAware = true;
                    console.log('[coat] the cards opt out of the screen-space AO: N8AO transparencyAware on (cannotReceiveAO)');
                }
            }
        },

        relayer(m) {
            const nm = String(m.name || '').replace(/_(bestiary|remix)$/, '');
            return coatSkinLayer(m, packTex[nm], CU, baseMaps[nm] || null, tipTex[nm] || null);
        },
        rebuild(o2 = {}) {

            for (const mesh of meshes) {
                const old = mesh.material;
                const { base, src: s, pack, attributes, tip } = mesh.userData.coatSources;
                const m = coatMaterial(base, s, mesh.geometry, U, CU, man, { ...opts, ...o2, pack, attributes, tip });
                coatPosition(m, mesh, CU, { ...opts, ...o2 });
                if (o2.affix) {
                    const e0 = m.emissiveNode;
                    o2.affix(m, coatNdv());

                    if (CU.look.finOnly > 0 && CU.look.finAffixFade > 0 && m.emissiveNode && m.emissiveNode !== e0) {
                        const add = e0 ? m.emissiveNode.sub(e0) : m.emissiveNode;
                        const fade = THREE.float(1).sub(THREE.smoothstep(0.0, 1.0, m.coatNodes.h).mul(CU.finAffixFade));
                        m.emissiveNode = e0 ? e0.add(add.mul(fade)) : add.mul(fade);
                    }
                }
                mesh.material = m;

                const pre = mesh.userData.coatPrepass;
                if (pre && m.coatDepthMaterial) {
                    pre.material = m.coatDepthMaterial;
                    coatPosition(pre.material, pre, CU, { ...opts, ...o2, motionVectors: false });
                }
                old.dispose?.();
            }

            for (const sm of ctl.shells?.meshes || []) {
                const S = sm.userData.coatShellSources;
                const old = sm.material;
                const m = shellMaterial(S.base, S.tex, S.pack, U, CU, S.spec, S.upt, { ...opts, ...o2 });
                if (o2.affix) o2.affix(m, coatNdv());
                sm.material = m;
                old.dispose?.();
            }
        },
        dispose() {
            for (const m of meshes) {
                const pre = m.userData.coatPrepass;
                if (pre) pre.parent?.remove(pre);
                m.parent?.remove(m); m.material?.dispose?.();
            }
        },
    };

    if (man.shells && opts.shells && man.shells.tile !== undefined) {
        try {
            const tile = await packTexture(coatGltf, man.shells.tile, THREE.RepeatWrapping);
            ctl.shells = await coatShells(api, ctl, tile, { ...(typeof opts.shells === 'object' ? opts.shells : {}),
                remap: opts.remap, display: opts.display, groundOcclusion: opts.groundOcclusion });
        } catch (e) { report.push(`shells: ${e.message}`); }
    }
    ctl.update();
    if (opts.auto !== false) (globalThis._autoCreatures || (globalThis._autoCreatures = [])).push(() => ctl.update());
    for (const r of report) console.warn(`[coat] ${r}`);
    const tris = meshes.reduce((s, m) => s + (m.geometry.index ? m.geometry.index.count / 3 : 0), 0);
    console.log(`[coat] ${man.style || 'coat'}: ${meshes.length} primitives, ${(man.primitives || []).reduce((s, p) => s + (p.cards || 0), 0)} cards, ${tris} triangles, ${man.ranks || 1} ranks; skin layer on ${layered.length} meshes` +
        ` (packs: ${Object.entries(packTex).map(([k, t]) => `${k} ${t.image?.width}x${t.image?.height}${t.isDataTexture ? ' data' : ' bitmap'}`).join(', ') || 'none'})` +
        ` (tip packs: ${Object.entries(tipTex).map(([k, t]) => `${k} ${t.image?.width}x${t.image?.height}`).join(', ') || 'none'}; tipMix ${CU.look.tipMix})`);
    return ctl;
}
