// scorpion_shell.js: A THIN WAXY SHELL WITH FLESH BEHIND IT, for any creature whose glb material says extras { bestiary: 'scorpion_shell' }, and her
// BRISTLES { bestiary: 'scorpion_bristles' }. Two materials on one page of three pictures: two draw calls.
//   map            colour
//   normalMap      flat faces, keels with their beads, grains, folds
//   roughnessMap   the PACK: R openness, G roughness, B what lies under the shine: 0 dead black (eyes, needle), .1 .. .7 a shell and how much light it lets through, over .8 soft skin
//                  (in the bristles' strip: R coverage, G roughness, B root to tip)
//
// WHAT MAKES IT A SHELL AND NOT PLASTIC
//   * light goes a little way in: it creeps round the turn from light to dark and comes out warmer, and with the sun behind, thin pieces shine through (U.through). A thin limb does not shade itself: where a surface looks away from
//     the sun its shadow is looked up on the limb's lit side (U.limb: how thick a limb may be for that); what stands farther off, the trunk, another leg, still shades it;
//   * seen along its surface the shell is thicker: colour deepens to amber toward the edges of legs, pincers and tail (U.amber), and thin pieces are lit from inside a little even in the shade;
//   * the shine is a pebbled wax's: every grain a spark near by, a broad dull patch farther off (what is too fine for a picture point becomes roughness, never glitter); no clear coat;
//   * light from all round goes in too (U.glow): pale pieces are lit from inside a little in the shade;
//   * U.ultraviolet 0 .. 1: under ultraviolet light the whole shell glows cyan to green, brightest where it is thin, dark at eyes, needle, dust and soft skin; the bristles stay dim. The same number and the same call as other
//     animals that glow (create({ ultraviolet: 1 }), creature.ultraviolet(v)).
const THREE = globalThis.THREE;

export function scorpionUniforms(opts = {}) {
    const u = THREE.uniform;
    return { ultraviolet: u(opts.ultraviolet ?? 0.0), through: u(opts.through ?? 1.25), shine: u(opts.shine ?? 1.0), relief: u(opts.relief ?? 1.0), tint: u(new THREE.Color(opts.tint ?? 0xffffff)), amber: u(opts.amber ?? 1.0), limb: u(opts.limb ?? 0.066), glow: u(opts.glow ?? 0.62) };
}

function maps(src) {
    if (src.map) src.map.colorSpace = THREE.SRGBColorSpace;
    for (const t of [src.normalMap, src.roughnessMap]) if (t) t.colorSpace = THREE.NoColorSpace;
    for (const t of [src.map, src.normalMap, src.roughnessMap]) if (t) { t.anisotropy = 16; t.needsUpdate = true; }
}

// the scene's sun (its brightest shadow-casting directional light), as the direction TO it, found again as scenes change
const suns = new WeakMap();
function sunDirection(scene, out) {
    let r = suns.get(scene);
    if (!r || --r.wait < 0 || (r.light && !r.light.parent)) {
        let best = null;
        scene.traverse((o) => { if (o.isDirectionalLight && o.castShadow && (!best || o.intensity > best.intensity)) best = o; });
        r = { light: best, wait: 90 };
        suns.set(scene, r);
    }
    if (!r.light) return out.set(0, 0, 0);
    const a = new THREE.Vector3().setFromMatrixPosition(r.light.matrixWorld), b = new THREE.Vector3().setFromMatrixPosition(r.light.target.matrixWorld);
    return out.copy(a.sub(b)).normalize();
}

// what an ultraviolet lamp in the viewer's hand wakes in the shell: teal on thick dark plates, mint where the shell is thin
export function shellGlow(under, open, facing, col) {
    const { vec3, mix } = THREE;
    const shell = under.smoothstep(0.02, 0.10).mul(under.smoothstep(0.72, 0.82).oneMinus());
    const thin = under.smoothstep(0.10, 0.58);
    const c = mix(vec3(0.030, 0.53, 0.47), vec3(0.085, 0.95, 0.53), thin).mul(col.dot(vec3(0.3, 0.6, 0.1)).smoothstep(0.008, 0.075).mul(0.62).add(0.38));      // black grains in the shell swallow it: dark specks on a glowing back
    return c.mul(shell).mul(open.mul(0.62).add(0.38)).mul(facing.mul(0.40).add(0.60));
}

export function shellMaterial(src, U) {
    const { texture, uv, vec3, float, mix, normalMap, positionViewDirection, normalView } = THREE;
    maps(src);
    const st = uv(), pk = texture(src.roughnessMap, st), nt = texture(src.normalMap, st);
    const m = new THREE.MeshPhysicalNodeMaterial();
    const under = pk.b, soft = under.smoothstep(0.74, 0.82), thin = mix(under, float(0.50), soft).mul(U.through).min(0.95);
    const nn = nt.rgb.mul(2.0).sub(1.0);
    const n = normalMap(vec3(nn.xy.mul(U.relief), nn.z).normalize().mul(0.5).add(0.5));
    m.normalNode = n;
    const along = n.dot(positionViewDirection).max(0.0).oneMinus().pow(1.9).mul(thin.smoothstep(0.12, 0.45)).mul(U.amber);          // how far the look runs along inside the shell
    const col = texture(src.map, st).rgb.mul(U.tint).mul(mix(vec3(1.0), vec3(0.98, 0.71, 0.37), along.mul(0.95))).toVar();
    m.colorNode = col.mul(thin.mul(0.20).oneMinus()).mul(U.ultraviolet.mul(0.72).oneMinus());                     // what goes in does not come back at once
    // slopes finer than a picture point become roughness
    const rl = nn.length().min(1.0), dx = THREE.dFdx(n), dy = THREE.dFdy(n);
    const varN = rl.oneMinus().mul(0.9).add(dx.dot(dx).add(dy.dot(dy)).mul(0.3183).min(0.16));
    m.roughnessNode = pk.g.pow(4.0).add(varN).pow(0.25).clamp(0.05, 1.0);
    m.metalnessNode = float(0.0);
    m.aoNode = mix(pk.r, float(1.0), thin.mul(0.50));
    m.iorNode = float(1.54);
    m.specularIntensityNode = U.shine.mul(pk.g.smoothstep(0.30, 0.62).mul(0.30).oneMinus());                      // wax, dust and grain: only worn grains and the eyes mirror; no clear coat over it (that is varnish)
    const facing = n.dot(positionViewDirection).max(0.0);
    const dusty = pk.g.smoothstep(0.50, 0.70).oneMinus();
    // fluorescence: most of it answers the lamp itself (its direction, its shadows), a little the violet light that comes from all round
    const glow = shellGlow(under, pk.r, facing, texture(src.map, st).rgb).mul(dusty).mul(U.ultraviolet).toVar();
    m.emissiveNode = glow.mul(0.30);
    // the light that went in: round the edge of light and dark, and out at the far side of what is thin
    const base = m.setupLightingModel.bind(m);
    m.setupLightingModel = (builder) => {
        const model = base(builder), direct = model.direct.bind(model), all = model.indirect.bind(model);
        // light from all round goes in as well and comes out everywhere: pale thin pieces are bright in the shade too, warmer than the sky that fell on them (U.glow)
        model.indirect = (b, ...rest) => {
            all(b, ...rest);
            const { iblIrradiance, reflectedLight } = b.context;
            if (iblIrradiance) reflectedLight.indirectDiffuse.addAssign(iblIrradiance.mul(col.mul(vec3(1.16, 0.94, 0.62))).mul(thin.mul(thin)).mul(pk.r.mul(0.6).add(0.4)).mul(U.glow).mul(0.3183).mul(U.ultraviolet.mul(0.85).oneMinus()));
        };
        model.direct = (args, b) => {
            direct(args, b);
            const { lightDirection, lightColor, reflectedLight } = args;
            const nl = n.dot(lightDirection), w = thin.mul(0.90);
            const round = nl.add(w).div(w.add(1.0)).max(0.0).sub(nl.max(0.0)).max(0.0);
            const outw = positionViewDirection.dot(lightDirection.negate()).max(0.0).pow(2.5).mul(1.25).add(0.36);
            const back = nl.negate().max(0.0).mul(0.60).add(0.22).mul(outw).mul(thin.mul(thin)).mul(1.35);
            const warm = col.mul(vec3(1.10, 0.86, 0.60)), deep = col.mul(col.sqrt()).mul(vec3(1.55, 1.22, 0.84));
            reflectedLight.directDiffuse.addAssign(lightColor.mul(warm.mul(round).add(deep.mul(back))).mul(0.3183).mul(U.ultraviolet.mul(0.72).oneMinus()));
            reflectedLight.directDiffuse.addAssign(glow.mul(lightColor.b).mul(nl.add(0.35).div(1.35).max(0.0)).mul(0.46));
        };
        return model;
    };
    // a thin limb does not wholly shade itself: the side that looks away from the sun asks for its shadow where the light went in
    const sun = THREE.uniform(new THREE.Vector3()).onRenderUpdate((frame, self) => { if (frame.scene) sunDirection(frame.scene, self.value); });
    // (it goes in on the lit side: as far back along the sun as a round limb is thick there, no farther, or it lands in the next limb and draws a dark leaf)
    const away = THREE.normalWorldGeometry.dot(sun).negate().max(0.0).add(0.06).mul(THREE.normalWorldGeometry.dot(sun).smoothstep(-0.02, 0.10).oneMinus()).mul(thin.smoothstep(0.44, 0.56));
    const size = THREE.modelWorldMatrix.mul(THREE.vec4(1.0, 0.0, 0.0, 0.0)).xyz.length();                                 // (she may stand life size or enlarged)
    m.receivedShadowPositionNode = THREE.positionWorld.add(sun.mul(away.mul(U.limb).mul(size)));
    // and inside the shell light runs on beyond a shadow's edge: what lies in another limb's shadow keeps a warm share of it, the more the thinner the piece
    const leak = vec3(1.0, 0.84, 0.62).mul(thin.smoothstep(0.26, 0.62).mul(0.44)).mul(normalView.dot(positionViewDirection).abs().oneMinus().mul(0.35).add(0.75));
    m.receivedShadowNode = THREE.Fn(([s]) => s.add(s.oneMinus().mul(leak)));
    m.name = (src.name || 'scorpion') + '_shell';
    m.side = THREE.FrontSide;
    return m;
}

export function bristleMaterial(src, U) {
    const { texture, uv, vec3, vec2, float, mix, normalView, positionViewDirection } = THREE;
    maps(src);
    const st = uv(), pk = texture(src.roughnessMap, st), clip = src.userData?.clip ?? [0.5, 0.5, 0.48, 0.41, 0.29, 0.24, 0.15];
    const m = new THREE.MeshPhysicalNodeMaterial();
    m.specularIntensityNode = float(0.55);
    m.specularColorNode = vec3(1.0, 0.62, 0.40);
    const size = src.roughnessMap.image?.width ?? 2048;
    const px = vec2(THREE.dFdx(st).mul(size).length(), THREE.dFdy(st).mul(size).length());
    const lod = px.x.min(px.y).max(1.0).log2().clamp(0.0, clip.length - 1.001);
    const tab = THREE.uniformArray(clip.map(Number), 'float'), l0 = lod.floor();
    const cut = mix(tab.element(THREE.int(l0)), tab.element(THREE.int(l0.add(1.0))), lod.sub(l0));
    m.opacityNode = pk.r.div(cut.max(0.02)).mul(0.5);
    m.alphaTestNode = float(0.5);
    m.transparent = false;
    m.alphaToCoverage = false;
    const col = texture(src.map, st).rgb.mul(U.tint);
    m.colorNode = col.mul(U.ultraviolet.mul(0.6).oneMinus());
    const nn = texture(src.normalMap, st).rg.mul(2.0).sub(1.0);
    m.normalNode = normalView.mul(THREE.frontFacing.select(float(1.0), float(-1.0))).add(vec3(nn.x.mul(0.8), nn.y.mul(-0.8), 0.0)).normalize();
    m.roughnessNode = float(0.46);
    m.metalnessNode = float(0.0);
    m.aoNode = pk.b.mul(0.45).add(0.55);
    m.emissiveNode = vec3(0.004, 0.030, 0.034).mul(pk.b.oneMinus().mul(0.7).add(0.3)).mul(U.ultraviolet);
    const base = m.setupLightingModel.bind(m);
    m.setupLightingModel = (builder) => {
        const model = base(builder), direct = model.direct.bind(model);
        model.direct = (args, b) => {
            direct(args, b);
            const { lightDirection, lightColor, reflectedLight } = args;
            const back = positionViewDirection.dot(lightDirection.negate()).max(0.0);
            reflectedLight.directDiffuse.addAssign(lightColor.mul(col).mul(vec3(2.6, 1.5, 1.0)).mul(back.pow(2.0).mul(0.55).add(0.10)));      // red hair lights up with the sun behind it
        };
        return model;
    };
    m.name = (src.name || 'scorpion') + '_bristles';
    m.side = THREE.DoubleSide;
    return m;
}

export function dressScorpion(o, U) {
    const hair = o.material.userData?.bestiary === 'scorpion_bristles';
    o.material = hair ? bristleMaterial(o.material, U) : shellMaterial(o.material, U);
    o.castShadow = !hair;                                            // a bristle is thinner than any shadow map's grain: its card would throw a square
    o.receiveShadow = true;
    o.frustumCulled = false;
    o.userData.bestiaryScorpion = true;
}
