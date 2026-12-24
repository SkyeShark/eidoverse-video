// scaled_skin.js: A SKIN OF HORNY SCALES for any creature whose glb material says extras { bestiary: 'scaled_skin', page_mm: <how many millimetres its page is wide> }.
// One material a page: scales, bare skin of lids and lips, claws, eyes, mouth and tongue share it (their roughness tells them apart: under 0.12 it is wet, an eye).
//   map            colour (sRGB), decided scale by scale
//   normalMap      folds, muscles, scales
//   roughnessMap   the PACK: R openness, G roughness, B the relief's height ((mm + 0.8) / 3.6)
//
// WHAT MAKES IT A HIDE AND NOT PLASTIC
//   * two stuffs: caps of horn, worn, with fine pits and scratches, a little polished; between them a dull skin of tiny grains. A tile made here (no file) carries both, sampled in millimetres, so it is as fine on a finger as on the back;
//   * seen from afar the fine slopes become roughness, so nothing sparkles when he walks;
//   * EVERY BEAD THROWS ITS OWN SHADOW: from each point five steps over the relief toward the sun; where a bead stands higher than the ray, the sun's light (only the sun's) is kept out. Far away the relief
//     is flat in the smaller mips and the shadows are gone by themselves. U.sun is the direction to the light: dress() takes it from the scene's first shadow-casting sun, frame by frame; U.beads 0 .. 1 how dark;
//   * dust lies between the caps first and on what looks up (U.dust), and takes the shine away where it lies.
// U.dust 0 as painted .. 1 rolled in it;  U.wet 0 dry .. 1 out of the water (darker, shining);  U.grain how strong the fine tile is;  U.tint
//
// HIS HIDE ON SOMEBODY ELSE:   await wearScales(body, 'komodo', { keep: .4 })        or create({ species: 'red_deer', hide: 'komodo', coat: false })
//   a seamless square of it (komodo_hide_WIP.glb: the same scales and colours) is laid over any body in its resting shape from the side, from above and from in front; where two sides
//   meet the higher bead wins, so the border runs between beads and is no blur. Nothing is baked, the wearer's page is not touched: his own muscles and folds stay under it, eyes and wet mouth stay bare, and it moves with his skin.
const THREE = globalThis.THREE;
const TILE_MM = 26;

function tile(S = 512, seed = 5) {
    // xy: slopes of the grains between the scales; z: their light and dark; w: the horn's own surface (0.5 plain, dark in pits and scratches)
    let a = seed;
    const rnd = () => { a = (Math.imul(a, 1664525) + 1013904223) >>> 0; return a / 4294967296; };
    const n = 25, h = new Float32Array(S * S), c = S / n, pt = [];
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) pt.push([(i + 0.5 * (j % 2) + 0.5 + 0.8 * (rnd() - 0.5)) * c, (j + 0.5 + 0.8 * (rnd() - 0.5)) * c, 0.75 + 0.5 * rnd(), rnd()]);
    const tone = new Float32Array(S * S);
    for (let v = 0; v < S; v++) for (let u = 0; u < S; u++) {
        const gi = Math.floor(u / c), gj = Math.floor(v / c);
        let f1 = 1e9, f2 = 1e9, t = 0;
        for (let q = gj - 2; q <= gj + 2; q++) for (let p = gi - 2; p <= gi + 2; p++) {
            const e = pt[((q + n) % n) * n + ((p + n) % n)], x = e[0] + (p < 0 ? -S : p >= n ? S : 0), y = e[1] + (q < 0 ? -S : q >= n ? S : 0), d = Math.hypot(u + 0.5 - x, v + 0.5 - y) / e[2];
            if (d < f1) { f2 = f1; f1 = d; t = e[3]; } else if (d < f2) f2 = d;
        }
        const e = Math.min(1, (f2 - f1) / (0.55 * c));
        h[v * S + u] = Math.sqrt(e * (2 - e));
        tone[v * S + u] = t;
    }
    // the horn: pits and short scratches that run mostly one way
    const horn = new Float32Array(S * S);
    for (let k = 0; k < 900; k++) {
        const x = rnd() * S, y = rnd() * S, r = 1.2 + 2.6 * rnd() * rnd(), s = 0.25 + 0.5 * rnd();
        for (let v = Math.floor(y - 3 * r); v <= y + 3 * r; v++) for (let u = Math.floor(x - 3 * r); u <= x + 3 * r; u++) horn[((v + S) % S) * S + ((u + S) % S)] -= s * Math.exp(-((u - x) ** 2 + (v - y) ** 2) / (r * r));
    }
    for (let k = 0; k < 420; k++) {
        const w = (rnd() - 0.5) * 1.1, l = 10 + 46 * rnd(), s = 0.12 + 0.3 * rnd(), g = rnd() < 0.5 ? 1 : -1;
        let x = rnd() * S, y = rnd() * S;
        for (let q = 0; q < l; q++) {
            x += Math.cos(w); y += Math.sin(w) + 0.05 * Math.sin(q * 0.3);
            const e = Math.sin(Math.PI * q / l) * s * g;
            for (let o = -1; o <= 1; o++) horn[((Math.floor(y + o) + S) % S) * S + ((Math.floor(x) + S) % S)] += e * (o ? 0.45 : 1);
        }
    }
    const o = new Uint8Array(S * S * 4);
    for (let v = 0; v < S; v++) for (let u = 0; u < S; u++) {
        const q = v * S + u, at = (x, y) => h[((y + S) % S) * S + ((x + S) % S)];
        const gx = (at(u + 1, v) - at(u - 1, v)) * 3.2, gy = (at(u, v + 1) - at(u, v - 1)) * 3.2, l = Math.hypot(gx, gy, 1);
        o[4 * q] = 127.5 - 127.5 * gx / l;
        o[4 * q + 1] = 127.5 - 127.5 * gy / l;
        o[4 * q + 2] = Math.max(0, Math.min(255, 128 + 150 * (h[q] - 0.72) + 60 * (tone[q] - 0.5)));
        o[4 * q + 3] = Math.max(0, Math.min(255, 128 + 96 * horn[q]));
    }
    const t = new THREE.DataTexture(o, S, S, THREE.RGBAFormat);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.minFilter = THREE.LinearMipmapLinearFilter;
    t.magFilter = THREE.LinearFilter;
    t.generateMipmaps = true;
    t.anisotropy = 8;
    t.needsUpdate = true;
    return t;
}
let TILE = null;

export function scaledUniforms(o = {}) {
    return { dust: THREE.uniform(o.dust ?? 0.0), wet: THREE.uniform(o.wet ?? 0.0), grain: THREE.uniform(o.grain ?? 1.0), sun: THREE.uniform(new THREE.Vector3(0.3, 0.9, 0.3).normalize()), beads: THREE.uniform(o.beads ?? 0.9), relief: THREE.uniform(o.relief ?? 1.0), fold: THREE.uniform(new THREE.Vector3(0, 0, 0)), glint: THREE.uniform(o.glint ?? 1.0), tint: THREE.uniform(new THREE.Color(o.tint ?? 0xffffff)), dustColor: THREE.uniform(new THREE.Color(o.dustColor ?? 0xa8926f)) };
}

export function scaledMaterial(src, U) {
    const { texture, uv, vec2, vec3, float, mix, normalMap } = THREE;
    TILE ??= tile();
    if (src.map) src.map.colorSpace = THREE.SRGBColorSpace;
    for (const t of [src.normalMap, src.roughnessMap]) if (t) t.colorSpace = THREE.NoColorSpace;
    for (const t of [src.map, src.normalMap, src.roughnessMap]) if (t) { t.anisotropy = 16; t.needsUpdate = true; }
    const st = uv(), pk = texture(src.roughnessMap, st), nt = texture(src.normalMap, st).rgb.mul(2.0).sub(1.0);
    const m = new THREE.MeshPhysicalNodeMaterial();
    const dry = pk.g.smoothstep(0.20, 0.34);                                                     // eyes, mouth and tongue have neither grain nor dust
    const k = (src.userData?.page_mm ?? 1100) / TILE_MM;
    const g = texture(TILE, st.mul(k)), g2 = texture(TILE, vec2(st.y, st.x).mul(k * 0.61).add(0.37));
    const cap = pk.g.smoothstep(0.84, 0.66), between = cap.oneMinus().mul(dry);
    const fine = U.grain.mul(dry);
    // slopes: the baked ones, grains between the caps, pits and scratches on them
    // (the neck's baked folds deepen by up to three quarters as it lifts, turns or is pressed)
    const NF = src.userData?.folds, more = NF ? THREE.positionGeometry.z.smoothstep(NF.from - 0.06, NF.from + 0.02).mul(THREE.positionGeometry.z.smoothstep(NF.to - 0.02, NF.to + 0.03).oneMinus()).mul(U.fold.z).mul(0.75).add(1.0) : 1.0;
    const sl = nt.xy.div(nt.z.max(0.06)).mul(U.relief).mul(more), gs = g.xy.mul(2.0).sub(1.0).mul(between.mul(0.52).add(cap.mul(0.10))).add(g2.xy.mul(2.0).sub(1.0).mul(cap.mul(0.13))).mul(fine);
    const nn = vec3(sl.add(gs), 1.0).normalize();
    let n = normalMap(nn.mul(0.5).add(0.5)), crease = null;
    // a neck that bends or is pressed lays its loose skin in folds on that side: rolls round it, narrow dark creases between (extras folds: { from, to: where along the resting body, every: metres from crease to crease, deep })
    const FO = src.userData?.folds;
    if (FO) {
        const { dFdx, dFdy, positionGeometry: P, positionView, normalGeometry: N } = THREE, a = U.fold;
        const side = N.x.mul(a.x).add(N.y.mul(a.y)).smoothstep(-0.15, 0.75).mul(a.z).mul(P.z.smoothstep(FO.from, FO.from + 0.07)).mul(P.z.smoothstep(FO.to - 0.05, FO.to).oneMinus()).toVar();
        const w = THREE.mx_noise_float(P.mul(17.0)), w2 = THREE.mx_noise_float(P.mul(41.0).add(7.0));
        // (they run aslant, down and back from behind the jaw, never quite alike; some are deep, some hardly there)
        const at = P.z.add(P.y.mul(0.30)).add(w.mul(0.0085)).add(w2.mul(0.0022)).div(FO.every).toVar(), c = at.mul(6.2831853).cos().mul(0.5).add(0.5), k = c.pow(5.0).mul(w.mul(0.9).add(0.75).clamp(0.15, 1.0)).mul(side).toVar();
        crease = k;
        const h = k.mul(-FO.deep).add(c.oneMinus().mul(side).mul(0.35 * FO.deep)).toVar(), n0 = n.toVar(), px = dFdx(positionView).toVar(), py = dFdy(positionView).toVar(), r1 = py.cross(n0).toVar(), r2 = n0.cross(px).toVar(), det = px.dot(r1).toVar();
        n = n0.mul(det.abs()).sub(r1.mul(dFdx(h)).add(r2.mul(dFdy(h))).mul(det.sign())).normalize().toVar();
    }
    m.normalNode = n;
    // colour: each grain a little lighter or darker, pits of the horn dark, scratches pale
    const pepper = g.z.sub(0.5).mul(between.mul(0.75)).add(g.w.sub(0.5).mul(cap.mul(0.85))).mul(fine).add(1.0);
    let col = texture(src.map, st).rgb.mul(U.tint).mul(pepper);
    const upw = THREE.normalWorldGeometry.y.smoothstep(-0.2, 0.75), du = between.mul(0.55).add(0.45).mul(upw.mul(0.75).add(0.25)).mul(U.dust).mul(dry).mul(g2.z.mul(0.5).add(0.75)).clamp(0.0, 1.0);
    col = mix(col, vec3(U.dustColor), du.mul(0.8));
    if (crease) col = col.mul(crease.mul(0.72).oneMinus());
    m.colorNode = mix(col, col.mul(col.mul(0.6).add(0.4)), U.wet.mul(dry));
    // slopes finer than a picture point become roughness
    const rl = nt.length().min(1.0), dx = THREE.dFdx(n), dy = THREE.dFdy(n);
    const lost = rl.oneMinus().mul(0.8).add(dx.dot(dx).add(dy.dot(dy)).mul(0.25).min(0.14)).mul(dry);
    let r = pk.g.add(g.w.sub(0.5).mul(cap).mul(-0.22).mul(fine)).add(du.mul(0.35));
    r = mix(r, r.mul(0.34), U.wet.mul(dry));
    m.roughnessNode = r.clamp(0.04, 1.0).pow(4.0).add(lost).pow(0.25).clamp(0.05, 1.0);
    m.metalnessNode = float(0.0);
    // a wet eye always holds a small light: the bright sky over the looker's shoulder, seen in the eyeball (and a weaker one beside it), wherever the sun stands; none under a closed lid
    {
        const N = THREE.normalView, V = THREE.positionViewDirection, R = V.negate().reflect(N), wet = pk.g.smoothstep(0.125, 0.10), spot = (x, y, z, e) => R.dot(vec3(x, y, z).normalize()).max(0.0).pow(e);
        m.emissiveNode = vec3(0.86, 0.93, 1.0).mul(spot(-0.42, 0.62, 0.66, 420.0).mul(1.25).add(spot(0.30, 0.42, 0.85, 90.0).mul(0.10)).add(spot(0.0, 0.92, 0.38, 14.0).mul(0.035))).mul(wet).mul(U.glint);
    }
    {
        const per = 1.0 / (src.userData?.page_mm ?? 1100), H = 3.6;
        const l = vec3(U.sun.dot(THREE.tangentWorld.normalize()), U.sun.dot(THREE.bitangentWorld.normalize()), U.sun.dot(THREE.normalWorldGeometry).max(0.07));
        const go = l.xy.div(l.z), run = go.length().max(0.001).toVar(), dir = go.div(run).toVar(), len = run.mul(H * 0.62).min(7.5).toVar(), h0 = pk.b.mul(H).toVar();
        let hid = float(0.0);
        for (let i = 1; i <= 5; i++) {
            const s = len.mul(i / 5), h = texture(src.roughnessMap, st.add(vec2(dir.x, dir.y.negate()).mul(s.mul(per)))).b.mul(H);
            hid = hid.max(h.sub(h0.add(s.div(run))).div(s.mul(0.06).add(0.20)));
        }
        // (where the body itself turns away from the sun no bead's flank may catch it: without this the shaded side of an arm showed streaks like hair)
        const ng = U.sun.dot(THREE.normalWorldGeometry), turned = ng.smoothstep(-0.03, 0.17);
        // (and where it only grazes him a fold's wall that happens to face it gets no more than a grazed skin can get altogether: a bent wrist's creases had shone in white streaks)
        const facing = nn.dot(vec3(l.x, l.y, ng)).max(0.02), even = ng.mul(2.4).add(0.14).div(facing).clamp(0.0, 1.0);
        const bead = hid.clamp(0.0, 1.0).mul(U.beads).mul(dry).oneMinus().mul(turned).mul(even).toVar();
        m.receivedShadowNode = THREE.Fn(([shadow]) => shadow.mul(bead));
    }
    m.aoNode = crease ? pk.r.mul(crease.mul(0.6).oneMinus()) : pk.r;
    m.ior = 1.52;                                                                               // horn
    m.name = (src.name || 'animal') + '_scales';
    m.side = THREE.FrontSide;
    m.userData = src.userData;
    return m;
}

const SHARED = scaledUniforms();
export function dress(o, U = SHARED) {
    if (o.material?.userData?.bestiary !== 'scaled_skin') return null;
    o.material = scaledMaterial(o.material, U);
    o.castShadow = o.receiveShadow = true;
    followSun(o, U);
    return U;
}
// U.sun: the direction to the scene's first shadow-casting sun, frame by frame; U.fold: where the motion says his neck's skin is pressed (group.userData.fold)
function followSun(o, U) {
    const before = o.onBeforeRender;
    let sun = null, whole;
    o.onBeforeRender = function (renderer, scene, ...rest) {
        if (whole === undefined) for (whole = o; whole && !whole.userData?.fold; whole = whole.parent);
        if (whole && U.fold) U.fold.value.fromArray(whole.userData.fold);
        if (!sun?.parent) scene.traverse((q) => { if (!sun?.parent && q.isDirectionalLight && q.castShadow) sun = q; });
        if (sun) U.sun.value.copy(sun.position).sub(sun.target.position).normalize();
        before?.call(this, renderer, scene, ...rest);
    };
}

// ------------------------------------------------------------------------------------------------ his hide on somebody else
export const HIDES = { komodo: 'work/bestiary/animals_in_progress/models/komodo_hide_WIP.glb' };
const BARE = /^(eye|eyes|cornea|lens|claw|claws|hoof|hooves|horn|horns|antler|antlers|tooth|teeth|tongue|mouth|gum|nail|nails|hair|coat|cards|locks|mane|whiskers|feather|feathers|wing|wings)$/i;
// body: an animal's group; hide: a name of HIDES, a path, or a parsed glb whose material says { bestiary: 'scaled_skin', page_mm, tile: true }
//   size    how big the scales are against the hide's own (default: as the body's length stands to his: a cat wears small ones)
//   keep    0 his colours .. 1 the wearer's own pattern shining through them;  belly 0 .. 1 how much paler and rustier it gets below;  relief, beads, dust, wet, tint as above
//   skip    /words/ of materials that stay as they are, more than BARE
// -> { uniforms, meshes, off() }
export async function wearScales(body, hide = 'komodo', o = {}) {
    if (typeof hide === 'string') {
        const { parseShared, fileBytes } = await import('./gltf_cache.js'), path = HIDES[hide] ?? hide;
        hide = await parseShared(fileBytes(path), path);
    }
    let H = null;
    (hide.scene ?? hide).traverse((q) => { if (!H && q.material?.userData?.tile) H = q.material; });
    if (!H) throw new Error('wearScales: this glb holds no hide');
    for (const t of [H.map, H.normalMap, H.roughnessMap]) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 16; t.colorSpace = t === H.map ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.needsUpdate = true; }
    const meshes = [], box = new THREE.Box3();
    body.traverse((q) => {
        const m = q.material;
        if (!q.isMesh || !m || Array.isArray(m) || m.transparent || m.alphaTest > 0 || BARE.test(String(m.name || '').split('_').at(-1)) || BARE.test(String(q.name || '').split('_').at(-1)) || o.skip?.test(m.name || '')) return;
        q.geometry.computeBoundingBox();
        box.union(q.geometry.boundingBox);
        meshes.push(q);
    });
    const e = box.getSize(new THREE.Vector3()), U = scaledUniforms(o), was = new Map(), made = new Map();
    U.size = THREE.uniform(o.size ?? Math.max(e.x, e.y, e.z) / 2.4);
    U.keep = THREE.uniform(o.keep ?? 0);
    U.belly = THREE.uniform(o.belly ?? 0.6);
    for (const q of meshes) {
        was.set(q, q.material);
        if (!made.has(q.material)) made.set(q.material, scalesOver(q.material, H, U));
        q.material = made.get(q.material);
        q.castShadow = q.receiveShadow = true;
        followSun(q, U);
    }
    return { uniforms: U, meshes, off() { for (const [q, m] of was) q.material = m; } };
}

function scalesOver(src, H, U) {
    const { texture, uv, vec2, vec3, float, mix, dFdx, dFdy, positionGeometry: P, normalGeometry, positionView } = THREE;
    const m = new THREE.MeshPhysicalNodeMaterial(), mm = (H.userData.page_mm ?? 256) / 1000, S = H.normalMap.image?.width ?? 1024, st = uv();
    const per = float(1 / mm).div(U.size), N0 = normalGeometry.normalize().toVar(), an = N0.abs().pow(vec3(5.0)), w = an.div(an.x.add(an.y).add(an.z)).toVar();
    // three looks at the resting body (u runs tailward, or outward on breast and rump; a picture's rows run down)
    const at = (p) => [vec2(p.z.negate(), p.y.negate()), vec2(p.z.negate(), p.x), vec2(p.x, p.y.negate())].map((q) => q.mul(per));
    const uvs = at(P), pk = uvs.map((q) => texture(H.roughnessMap, q)), t = w.add(vec3(pk[0].b, pk[1].b, pk[2].b).mul(0.42)), top = t.x.max(t.y).max(t.z).sub(0.10);
    const b0 = t.sub(top).max(0.0), b = b0.div(b0.x.add(b0.y).add(b0.z)).toVar(), B = [b.x, b.y, b.z], sum = (f) => f(0).mul(B[0]).add(f(1).mul(B[1])).add(f(2).mul(B[2]));
    const pack = sum((i) => pk[i].rgb).toVar();
    // the relief's slope as a direction of the resting body
    const AX = [[vec3(0, 0, -1), vec3(0, 1, 0)], [vec3(0, 0, -1), vec3(-1, 0, 0)], [vec3(1, 0, 0), vec3(0, 1, 0)]];
    const G = sum((i) => { const n = texture(H.normalMap, uvs[i]).rgb.mul(2.0).sub(1.0), k = n.z.max(0.10); return AX[i][0].mul(n.x.div(k).negate()).add(AX[i][1].mul(n.y.div(k).negate())); });
    // the wearer's own page: eyes and a wet mouth stay bare
    const own = src.map ? texture(src.map, st).rgb : vec3(0.10), pg = src.roughnessMap ? texture(src.roughnessMap, st) : vec3(1.0, 0.8, 0.0), live = pg.g.smoothstep(0.16, 0.30).toVar();
    const n0 = (src.normalMap ? THREE.normalMap(texture(src.normalMap, st)) : THREE.normalView).toVar();
    const dPx = dFdx(P).toVar(), dPy = dFdy(P).toVar(), px = dFdx(positionView).toVar(), py = dFdy(positionView).toVar(), r1 = py.cross(n0).toVar(), r2 = n0.cross(px).toVar(), det = px.dot(r1).toVar();
    const grad = r1.mul(G.dot(dPx)).add(r2.mul(G.dot(dPy))).mul(det.sign()).mul(U.relief).mul(live), n = n0.mul(det.abs()).sub(grad).normalize().toVar();
    m.normalNode = n;
    let col = sum((i) => texture(H.map, uvs[i]).rgb).mul(U.tint);
    const low = N0.y.smoothstep(-0.05, -0.85).mul(U.belly);
    col = mix(col, col.mul(vec3(1.75, 1.45, 1.20)).add(vec3(0.085, 0.045, 0.020)), low);
    col = col.mul(mix(vec3(1.0), own.div(0.09).clamp(0.28, 2.6), U.keep));
    const cap = pack.g.smoothstep(0.84, 0.66), upw = THREE.normalWorldGeometry.y.smoothstep(-0.2, 0.75), du = cap.oneMinus().mul(0.55).add(0.45).mul(upw.mul(0.75).add(0.25)).mul(U.dust).clamp(0.0, 1.0);
    col = mix(col, vec3(U.dustColor), du.mul(0.8));
    col = mix(col, col.mul(col.mul(0.6).add(0.4)), U.wet);
    m.colorNode = mix(own, col, live);
    // slopes finer than a picture point become roughness
    const dx = dFdx(n), dy = dFdy(n), lost = dx.dot(dx).add(dy.dot(dy)).mul(0.25).min(0.16).mul(live);
    let r = pack.g.add(du.mul(0.35));
    r = mix(r, r.mul(0.34), U.wet);
    m.roughnessNode = mix(pg.g, r, live).clamp(0.04, 1.0).pow(4.0).add(lost).pow(0.25).clamp(0.05, 1.0);
    m.metalnessNode = float(0.0);
    m.aoNode = src.roughnessMap || src.aoMap ? texture(src.aoMap ?? src.roughnessMap, st).r.mul(mix(float(1.0), pack.r, live)) : pack.r;
    // every bead its own shadow: from the point four steps toward the sun over the relief, on the side that shows here most
    {
        const HI = 0.0036, L = THREE.cameraViewMatrix.mul(THREE.vec4(U.sun, 0.0)).xyz.normalize().toVar(), up = L.dot(n0).toVar(), lt = L.sub(n0.mul(up)).toVar(), far = lt.length().max(0.001).toVar();
        const go = dPx.mul(lt.dot(r1)).add(dPy.mul(lt.dot(r2))).div(det.abs().max(1e-12).mul(det.sign())).div(far).toVar(), run = far.div(up.max(0.07)).toVar(), hi = U.size.mul(HI), len = run.mul(hi).mul(0.62).min(U.size.mul(0.0075)).toVar();
        const pick = (p) => { const q = at(p); return THREE.select(w.x.greaterThan(w.y.max(w.z)), q[0], THREE.select(w.y.greaterThan(w.z), q[1], q[2])); };
        const lod = dPx.length().max(dPy.length()).mul(per).mul(S).max(1e-6).log2().max(0.0).toVar(), h0 = pack.b.mul(hi);
        let hid = float(0.0);
        for (let i = 1; i <= 4; i++) {
            const s = len.mul(i / 4), h = texture(H.roughnessMap, pick(P.add(go.mul(s)))).level(lod).b.mul(hi);
            hid = hid.max(h.sub(h0.add(s.div(run))).div(s.mul(0.06).add(U.size.mul(0.0002))));
        }
        const ng = U.sun.dot(THREE.normalWorldGeometry), turned = ng.smoothstep(-0.03, 0.17), facing = n.dot(L).max(0.02), even = ng.mul(2.4).add(0.14).div(facing).clamp(0.0, 1.0);
        const bead = mix(float(1.0), hid.clamp(0.0, 1.0).mul(U.beads).oneMinus().mul(turned).mul(even), live).toVar();
        m.receivedShadowNode = THREE.Fn(([shadow]) => shadow.mul(bead));
    }
    m.ior = 1.52;
    m.name = (src.name || 'body') + '_in_scales';
    m.side = src.side;
    m.userData = { ...src.userData, bestiary: 'worn_scales' };
    return m;
}
