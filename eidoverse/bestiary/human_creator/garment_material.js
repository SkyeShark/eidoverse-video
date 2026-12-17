export async function garmentMaterial(o, gltf, opts = {}) {
    const { texture, uv, vec3, vec4, float, mix, normalMap, normalView, positionViewDirection, pow, normalize } = THREE;
    const src = o.material;
    const ex = src.userData || {};
    const st = uv();
    if (src.map) src.map.colorSpace = THREE.SRGBColorSpace;
    for (const t of [src.normalMap, src.roughnessMap, src.emissiveMap]) {
        if (t) { t.colorSpace = THREE.NoColorSpace; t.needsUpdate = true; }
    }
    const lin = (c, d) => new THREE.Color(c ?? d);
    const U = {
        dye: THREE.uniform(lin(opts.dye, 0x3a6ea8)),
        trim: THREE.uniform(lin(opts.trim, 0xe6e2da)),
        third: THREE.uniform(lin(opts.third, 0x1c1a18)),
        fuzz: THREE.uniform(opts.fuzz ?? (ex.fabric === 'leather' ? 0.0 : 0.10)),
        weaveStrength: THREE.uniform(opts.weave ?? 0.4),
    };
    const m = new THREE.MeshPhysicalNodeMaterial();
    const alb = texture(src.map, st);
    const orm = texture(src.roughnessMap || src.aoMap, st);
    const masks = src.emissiveMap ? texture(src.emissiveMap, st) : vec4(1, 0, 0, 0);
    const zone = U.dye.mul(masks.r).add(U.trim.mul(masks.g)).add(U.third.mul(masks.b));
    let col = alb.rgb.mul(zone.div(masks.r.add(masks.g).add(masks.b).max(1e-3)));

    const ndv = normalView.dot(positionViewDirection).clamp(0.0, 1.0);
    col = col.add(pow(float(1.0).sub(ndv), 2.0).mul(U.fuzz).mul(zone.add(0.15)));
    m.colorNode = col;

    let nrm = texture(src.normalMap, st).xyz.mul(2.0).sub(1.0);
    if (ex.weave_texture != null && ex.weave_tile_mm && !opts.noWeave) {
        const wt = await gltf.parser.getDependency('texture', ex.weave_texture);
        wt.colorSpace = THREE.NoColorSpace;
        wt.wrapS = wt.wrapT = THREE.RepeatWrapping;
        wt.generateMipmaps = true;
        wt.minFilter = THREE.LinearMipmapLinearFilter;
        wt.anisotropy = 8;
        wt.needsUpdate = true;
        const rep = (ex.size / (ex.texel_px_per_m || 3600.0)) * 1000.0 / ex.weave_tile_mm;
        const wuv = st.mul(rep);
        let nd = texture(wt, wuv).xyz.mul(2.0).sub(1.0);
        if (opts.weaveFlip) nd = nd.mul(vec3(opts.weaveFlip[0], opts.weaveFlip[1], 1.0));

        const fp = THREE.fwidth(wuv);
        const fade = float(1.0).sub(fp.x.max(fp.y).sub(0.04).div(0.12)).clamp(0.0, 1.0);
        nrm = normalize(vec3(nrm.xy.add(nd.xy.mul(U.weaveStrength).mul(fade)), nrm.z));
    }
    if (!opts.noNormal) m.normalNode = normalMap(nrm.mul(0.5).add(0.5));
    m.roughnessNode = orm.g;
    m.metalnessNode = float(0.0);
    m.aoNode = orm.r;
    if (ex.fabric === 'leather') {
        m.clearcoatNode = float(0.25).mul(masks.r);
        m.clearcoatRoughnessNode = float(0.35);
    }

    m.side = THREE.DoubleSide;
    m.name = (src.name || 'garment') + '_b2';
    m.userData.garment = { uniforms: U, extras: ex };
    return m;
}
