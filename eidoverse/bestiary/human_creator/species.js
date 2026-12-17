export const SPECIES = {
    octopus: { path: 'work/bestiary/octopus/octopus.glb', asset: 'octopus', motion: 'radial',
        body: { armR0: 0.026, armTipR: 0.0011 } },
    stag_beetle: { path: 'work/bestiary/beetle/out_b58/stag_beetle_rig.glb', asset: 'stag_beetle', motion: 'hexapod',
        materials: 'beetle', lifeScale: 0.1,
        gait: { duty: 0.65, stride: 0.17, fMin: 1.0, fMax: 3.0, lift: 0.024, center: { f: 0.65, h: 0.65 } },
        variants: {
            crystal: { path: 'work/bestiary/beetle/variants/crystal/out/crystal_r3/stag_beetle_crystal_rig.glb',
                asset: 'stag_beetle_crystal' },
            ice: { path: 'work/bestiary/beetle/variants/crystal/out/ice_clear_r3/stag_beetle_crystal_rig.glb',
                asset: 'stag_beetle_ice', opts: { growTrans: 0.9, growIOR: 1.31 } },
            cyborg: { path: 'work/bestiary/beetle/variants/cyborg_stag_beetle_rig.glb', asset: 'stag_beetle_cyborg' },
            cyborg_crystal: { path: 'work/bestiary/beetle/variants/cyborg_crystal/cyborg_crystal_stag_beetle_rig.glb',
                asset: 'stag_beetle_cyborg_crystal' },
        } },
    axolotl: { path: 'work/bestiary/axolotl/ax11/axolotl.glb', asset: 'axolotl', motion: 'salamander',
        materials: 'axolotl', lifeScale: 0.25,
        body: { TL_mm: 241.6, k_mm: 0.004, s_hip: 0.465 },
        gait: { speed: 0.08, stride: 0.18, duty: [0.36, 0.51], phase: { hind_L: 0.0, fore_L: 0.25, hind_R: 0.5, fore_R: 0.75 },
            lift: [2.2, 2.6], yaw: 4.0, jitter: 0.03, accel: 0.12, v_settle: 1.0, pivot: 0.117,
            hinge: { fore: [60.0, 165.0], hind: [65.0, 165.0] } },
        swim: { wavelength: 0.60, amp: 0.097, stride: 0.345, above: 0.25, height: 0.04, blend: 0.6, accel: 0.8, hover: 0.0,
            neck_share: 0.5,
            adpress: { fore: [[0.65, -0.18, -1.0], [0.08, -0.50, -1.0], [0.10, -0.30, -1.0]],
                hind: [[0.42, -0.10, -1.0], [0.10, -0.45, -1.0], [0.30, -0.25, -1.0]] } } },

    human: { path: 'work/bestiary/human_creator/base/human_F.glb', asset: 'human_F',
        variants: { M: { path: 'work/bestiary/human_creator/base/human_M.glb', asset: 'human_M' } } },
};

SPECIES.beetle = SPECIES.stag_beetle;

export function registerSpecies(name, row) {
    if (!row || (!row.path && !row.asset && !row.bytes)) throw new Error(`[Bestiary] register('${name}'): give a path, asset or bytes`);
    SPECIES[name] = { ...row };
    return SPECIES[name];
}

export function extrasOf(gltf) {
    const ex = gltf?.userData?.bestiary || gltf?.parser?.json?.extras?.bestiary || {};
    return ex;
}

export function motionCase(ex) {
    if (ex.motion?.case) return ex.motion.case;
    const fam = ex.family || ex.manifest?.family;
    const chains = ex.chains || [];
    const legs = chains.filter((c) => /^leg/.test(c.kind)).length;
    if (fam === 'radial') return 'radial';
    if (fam === 'arthropod' && legs === 6) return 'hexapod';
    if (legs === 6 && chains.some((c) => c.kind === 'leg' && /^coxa_/.test(c.joints?.[0] || ''))) return 'hexapod';
    if (ex.body_plan === 'sprawl' && ex.species === 'axolotl') return 'salamander';
    if (legs >= 2) return 'limbed';
    return 'none';
}

export function materialsOf(gltf) {
    const ms = gltf?.parser?.json?.materials || [];
    if (ms.some((m) => ['cuticle', 'compound_eye', 'membrane'].includes(m.extras?.bestiary))) return 'beetle';
    if (ms.some((m) => m.extras?.recipe === 'axolotl')) return 'axolotl';
    if (ms.some((m) => String(m.extras?.bestiary || '').startsWith('human_'))) return 'human';
    return null;
}

export function manifestOf(gltf, row = {}, name = null) {
    const ex = extrasOf(gltf);
    const M = ex.motion || {};
    const sockets = [], seats = [];
    gltf.scene?.traverse?.((o) => {
        if (o.name?.startsWith('socket_')) sockets.push(o.name);
        if (o.name?.startsWith('seat_')) seats.push(o.name);
    });
    const sp = {
        species: name || ex.species || ex.manifest?.species || 'creature',
        family: ex.family || ex.manifest?.family || null,
        motion: motionCase(ex),
        lifeScale: ex.life_scale ?? 1.0,
        materials: materialsOf(gltf),
        chains: ex.chains || [],
        sockets, seats,
        ...row,
    };
    if (M.walk) sp.gait = { ...(sp.gait || {}), ...M.walk };
    if (M.swim) sp.swim = { ...(sp.swim || {}), ...M.swim };
    if (M.talk) sp.talk = { ...(sp.talk || {}), ...M.talk };
    if (M.idles) sp.idles = { ...(sp.idles || {}), ...M.idles };
    return sp;
}
