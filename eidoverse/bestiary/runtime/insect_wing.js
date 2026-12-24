// insect_wing.js: AN INSECT'S WING, for any creature that carries one.
//
// A mesh whose material's glTF extras carry `wing: { kind }` is dressed here by itself (bestiary.js's one route, whatever family the creature's
// other materials belong to: a bee, an axolotl that was given a bee's wings), with no scene code.
//
// THE KINDS (WING_KINDS below: a kind is one function (src, uniforms) => material; a new kind is a new row):
//   'clear'   a free film with raised veins: bees, wasps, flies, dragonflies, a beetle's hind wing (this file)
//   'scaled'  a butterfly's or moth's: two sheets, each its own picture, rows of scales, light glowing through (the second half of this file)
//
// WHAT A 'clear' WING'S GLB GIVES, in the slots every loader binds:
//   map            the vein's or the tinted membrane's own colour (opaque RGB: never a texture alpha, the engine's image path divides by it)
//   normalMap      the relief: the veins as tubes, the cells bellying between them, the outer field's ripples, the hairs
//   thicknessMap   THE WING PACK (the KHR_materials_volume slot): R opacity (0 clear membrane .. 1 vein), G the film's thickness (0..1 over
//                  wing.film_nm), B the wing's cover (0 outside its edge: the mesh is cut a little larger than the wing)
//   roughnessMap   (may be absent) ORM: G roughness; without it extras.wing.rough = [the membrane's, a vein's]
//   extras.wing    { kind: 'clear', film_nm: [min, max], film_ior, rough }
//
// THE PHYSICS of 'clear', and what each term is for:
//   * a membrane is a free film of chitin (n 1.56, 0.2-1.2 um) in air. It mirrors by INTERFERENCE of its two faces: nothing at some thicknesses,
//     about 0.17 at others, a pale green / pink / gold that moves with the angle and the thickness (every bee's wing over a dark ground). The
//     reflectance is computed through the spectrum once (filmTable) and read as the lobe's F0; Schlick's rise to the edge stays.
//   * what it does not mirror it lets through. One draw does both: the blend is ONE, ONE_MINUS_SRC_ALPHA, the diffuse premultiplied by the opacity
//     in the shader, so THE MIRRORED LIGHT IS NEVER DIMMED BY THE OPACITY (an ordinary transparent material multiplies its highlight by its alpha:
//     a clear wing at 0.05 loses its shine, and at 0.16 reads as a grey veil).
//   * a vein is a pigmented tube: opaque, F0 of chitin, a little of the light behind it comes through (the SSS lobe).
//   * both faces are the same film: DoubleSide in one pass, the normal turned to the eye.
//   * TOKSVIG + the shading normal's own variance (beetle_cuticle.js's terms): the ripples and hairs are finer than a pixel at most distances, so
//     what the filter averages goes into the lobe's width: a soft broken sheen far off, glints near, no crawl.
//   * its shadow: veins whole, the membrane a light one (a dither the shadow filter smooths).
//   * it leaves the G-buffer's normal and metal-roughness as they are (its AO and SSR belong to what is behind it).
//
// WHAT A 'scaled' WING'S GLB GIVES: ONE page for all four wings, upper and under side, one draw call
//   map               the colour (sRGB), painted scale by scale: a texel belongs to the scale on top there
//   normalMap         the wing's fine form: pleats, veins, the creases at the margin (glTF +Y)
//   roughnessMap      THE PACK: R the ground colour's share (what a remix recolours), G roughness, read also as how much light a place stops
//                     (0.78 a scaled membrane .. 0.48 a vein, the root), B COVERAGE (the fringe's hairs, an eyespot's opening)
//   uv1               the OTHER face at the same place on the same page: what the light brings through
//   _lattice          vec4 (s, T, g, phi): s, T mm, the scale rows' own coordinates (rows are lines of equal s, T counts along a row); g = dT/ds along the
//                     flow; phi the flow's angle on the page; 100 is added to phi on the under side, so one material knows both faces
//   extras.wing       { kind, lattice: [upper, under] 13 numbers each, look: [upper, under], ground_lum: [upper, under], mm_per_uv, mm_per_unit }
//   mesh.extras       { levels: [{ accessor, triangles }], parts } : two lighter index lists over the same vertices (wingLevels, setWingLevel)
//
// THE SCALES. The lattice (the painter of the maps uses the same one, line for line) says which scale lies on top of a
// fragment: rows laid like roof tiles from the hinge, cover and ground scales by turns, each scale drawing its own length, width,
// place, turn, tone and loss from one integer hash. The painter coloured the map through the very same lattice and the very same
// vertex numbers, so the colour read at a scale's middle IS that scale's colour: close by, the fragment takes it whole (one
// scale, one colour, a ragged border), adds the scale's form (a tile leaning up towards its toothed tip, arched across, finely
// ribbed, its rim one thin bright layer, a shadow where it comes out from under the row before) and, as a row shrinks to a few
// pixels, fades to the map itself, which already holds the same scales. Nothing repeats, nothing swims, no texture is spent on it, and
// the search runs only where a row is at least two pixels wide.
//
// THE LIGHT. A wing is a sheet a tenth of a millimetre thick: what falls on one face partly comes out of the other. Per light:
// lightColor * max(0, -N.L) * through / pi, through = what two scale coats in a row let by (one colour twice: that colour; black over
// white: next to nothing), less where a vein blocks; the same for the sky behind the wing (the environment's irradiance at -N). Shadows: the
// sheet must not shade itself, so the shadow is looked up on the side the sun is on (receivedShadowPositionNode, by the scene's
// own sun, found per render).
import { stainedWing } from './stained_wing.js';          // kind 'stained': a skin dyed right through
const THREE = globalThis.THREE;
const N_COS = 32, N_THK = 128;
const ANISOTROPY = 16;
const TOKSVIG_DEAD = 0.0035, SAA_SIGMA2 = 0.15915494, SAA_KAPPA = 0.18;      // beetle_cuticle.js's

// the film's reflectance (linear sRGB, 1 = a white mirror) over (cos of the view angle, thickness): Airy's sum, both polarisations, the visible
// spectrum through the CIE 1931 observer (Wyman's fits), normalised to an equal-energy white
const tables = new Map();
export function filmTable(ior = 1.56, nm0 = 180, nm1 = 1150) {
    const key = `${ior}_${nm0}_${nm1}`;
    if (tables.has(key)) return tables.get(key);
    const g = (x, a, m, s1, s2) => a * Math.exp(-0.5 * ((x - m) / (x < m ? s1 : s2)) ** 2);
    const L = [], X = [], Y = [], Z = [];
    let sx = 0, sy = 0, sz = 0;
    for (let l = 385; l <= 725; l += 5) {
        const x = g(l, 1.056, 599.8, 37.9, 31.0) + g(l, 0.362, 442.0, 16.0, 26.7) + g(l, -0.065, 501.1, 20.4, 26.2);
        const y = g(l, 0.821, 568.8, 46.9, 40.5) + g(l, 0.286, 530.9, 16.3, 31.1);
        const z = g(l, 1.217, 437.0, 11.8, 36.0) + g(l, 0.681, 459.0, 26.0, 13.8);
        L.push(l); X.push(x); Y.push(y); Z.push(z);
        sx += x; sy += y; sz += z;
    }
    const h = THREE.DataUtils.toHalfFloat;
    const data = new Uint16Array(N_COS * N_THK * 4);
    // (equal-energy XYZ -> linear sRGB, each row scaled so a white mirror is 1, 1, 1)
    const M = [[3.2406, -1.5372, -0.4986], [-0.9689, 1.8758, 0.0415], [0.0557, -0.2040, 1.0570]].map((r) => { const s = r[0] + r[1] + r[2]; return r.map((v) => v / s); });
    // the skin is not an optical flat: within a pixel its thickness varies by an eighth, so the high orders wash out to a pale shine and only the
    // thin outer field keeps a colour (a live bee's wing in daylight: white ribbons, a breath of green and rose)
    const SPREAD = [[0, 0.24], [-0.06, 0.2], [0.06, 0.2], [-0.12, 0.12], [0.12, 0.12], [-0.18, 0.06], [0.18, 0.06]];
    for (let j = 0; j < N_THK; j++) {
        const d0 = nm0 + (nm1 - nm0) * j / (N_THK - 1);
        for (let i = 0; i < N_COS; i++) {
            const c = Math.max(0.02, i / (N_COS - 1)), ct = Math.sqrt(1 - (1 - c * c) / (ior * ior));
            const rs = ((c - ior * ct) / (c + ior * ct)) ** 2, rp = ((ior * c - ct) / (ior * c + ct)) ** 2;
            let x = 0, y = 0, z = 0;
            for (let k = 0; k < L.length; k++) {
                const Fs = 4 * rs / ((1 - rs) ** 2 + 1e-9), Fp = 4 * rp / ((1 - rp) ** 2 + 1e-9);
                let R = 0;
                for (const [e, w] of SPREAD) {
                    const s2 = Math.sin(2 * Math.PI * ior * d0 * (1 + e) * ct / L[k]) ** 2;
                    R += 0.5 * w * (Fs * s2 / (1 + Fs * s2) + Fp * s2 / (1 + Fp * s2));
                }
                x += R * X[k]; y += R * Y[k]; z += R * Z[k];
            }
            x /= sx; y /= sy; z /= sz;
            const p = 4 * (j * N_COS + i);
            for (let q = 0; q < 3; q++) data[p + q] = h(Math.min(1, Math.max(0, M[q][0] * x + M[q][1] * y + M[q][2] * z)));
            data[p + 3] = h(1);
        }
    }
    const t = new THREE.DataTexture(data, N_COS, N_THK, THREE.RGBAFormat, THREE.HalfFloatType);
    t.minFilter = t.magFilter = THREE.LinearFilter;
    t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
    t.colorSpace = THREE.NoColorSpace;
    t.generateMipmaps = false;
    t.needsUpdate = true;
    tables.set(key, t);
    return t;
}

export function wingUniforms(opts = {}) {
    return {
        tint: THREE.uniform(new THREE.Color(opts.wingTint ?? 0xffffff)),       // over the veins' and the tinted membrane's colour
        film: THREE.uniform(opts.wingFilm ?? 1.0),                              // the interference: 1 as computed, 0 a plain clear skin
        clear: THREE.uniform(opts.wingClear ?? 1.0),                            // 1 as the glb says; under 1 the membrane thickens toward opaque
        shadow: THREE.uniform(opts.wingShadow ?? 0.35),                         // how much of the light a vein keeps from what lies under it
        // 'scaled': the palette (the ground: a monarch's orange, a luna's green; the pale scales: dots, fringe; the dark), multiplied over the painting
        ground: THREE.uniform(new THREE.Color(opts.wingGround ?? 0xffffff)),
        pale: THREE.uniform(new THREE.Color(opts.wingPale ?? 0xffffff)),
        dark: THREE.uniform(new THREE.Color(opts.wingDark ?? 0xffffff)),
        // a new colour for the ground altogether (a multiplied orange can never turn blue): the painting keeps its light and dark, its borders and dots
        groundTo: THREE.uniform(new THREE.Color(opts.wingGroundTo ?? 0xffffff)),
        groundAmt: THREE.uniform(opts.wingGroundAmt ?? (opts.wingGroundTo != null ? 1.0 : 0.0)),
        trans: THREE.uniform(opts.wingTrans ?? 1.0),                            // the light through the sheet, times the glb's own
        sheen: THREE.uniform(opts.wingSheen ?? 1.0),
        scales: THREE.uniform(opts.wingScales ?? 1.0),                          // 0: the close-range scales off (the map alone)
        shadowLift: THREE.uniform(opts.wingShadowLift ?? 0.6),                  // life mm the shadow is looked up off the sheet, on the sun's side
        // 'clear': how much of the rise toward the edge is left: a wing is no optical flat, its pleats, ripples and hairs hide one another at a low angle; whole (1) it lies on a bee's back as
        // white foil against a bright sky. And a vein's own shine: whole, its two flanks mirror so much that amber reads as white wire
        graze: THREE.uniform(opts.wingGraze ?? 0.27),
        vein: THREE.uniform(opts.wingVeinShine ?? 0.16),
        glow: THREE.uniform(opts.wingGlow ?? 1.0),                              // 'clear': against the light the skin's thousands of fine hairs shine: a wing before the sun is a sheet of pale gold
        there: THREE.uniform(1.0),                                              // 'clear': how much of the whole wing is there (insect_flight.js: at 230 strokes a second it is a ghost in its own blur)
        shadowOpen: THREE.uniform(opts.wingShadowOpen ?? 0.0),                  // how much light falls through the wing onto what lies behind it, in sevenths (a luna 2/7, a monarch 1/7): so many texels of its shadow stay open; for a filter wider than three texels
    };
}

export function clearWing(src, W = wingUniforms()) {
    const spec = src.userData?.wing || {};
    const { texture, uv, vec2, vec3, vec4, float, mix, normalMap, positionViewDirection, screenCoordinate } = THREE;
    const T = THREE.TSL || THREE;
    if (src.map) src.map.colorSpace = THREE.SRGBColorSpace;
    for (const t of [src.normalMap, src.roughnessMap, src.thicknessMap]) if (t) t.colorSpace = THREE.NoColorSpace;
    for (const t of [src.map, src.normalMap, src.roughnessMap, src.thicknessMap]) if (t) { t.anisotropy = ANISOTROPY; t.needsUpdate = true; }
    const [nm0, nm1] = spec.film_nm || [180, 1150];
    const table = filmTable(spec.film_ior ?? 1.56, nm0, nm1);
    const st = uv();
    const pack = texture(src.thicknessMap, st);
    const cover = pack.b.mul(W.there);
    const op = mix(float(1.0), pack.r, W.clear).clamp(0.0, 1.0);                                 // the skin's opacity
    const nt = texture(src.normalMap, st);
    const m = new THREE.MeshSSSNodeMaterial();
    m.side = THREE.DoubleSide;
    m.forceSinglePass = true;
    m.transparent = true;
    m.depthWrite = false;
    m.blending = THREE.CustomBlending;
    m.blendEquation = THREE.AddEquation;
    m.blendSrc = THREE.OneFactor;
    m.blendDst = THREE.OneMinusSrcAlphaFactor;
    m.blendSrcAlpha = THREE.OneFactor;
    m.blendDstAlpha = THREE.OneMinusSrcAlphaFactor;
    const nrm0 = normalMap(nt);
    const nrm = nrm0.add(positionViewDirection.mul(float(1.0e-3).sub(nrm0.dot(positionViewDirection)).max(0.0))).normalize();
    m.normalNode = nrm;
    const nv = nrm.dot(positionViewDirection).clamp(0.0, 1.0);
    // the film's colour at this angle and thickness; a vein mirrors as plain chitin (its two faces are tens of microns apart)
    const film = texture(table, vec2(nv.mul((N_COS - 1) / N_COS).add(0.5 / N_COS), pack.g.mul((N_THK - 1) / N_THK).add(0.5 / N_THK)));
    const f0 = mix(mix(vec3(0.085), film.rgb, W.film), vec3(0.046).mul(W.vein), op).mul(cover);
    const col = texture(src.map, st).rgb.mul(W.tint);
    m.colorNode = col.mul(op).mul(cover);                                                          // premultiplied: the blend adds it whole
    // what is behind is dimmed by the skin's opacity and by what the film mirrors
    const lum = f0.dot(vec3(0.2126, 0.7152, 0.0722));
    const edge = lum.add(cover.mul(W.graze).sub(lum).max(0.0).mul(nv.oneMinus().pow(5.0)));
    m.opacityNode = op.mul(cover).oneMinus().mul(edge.oneMinus()).oneMinus().clamp(0.0, 1.0);
    // Toksvig + the shading normal's variance over the pixel -> the lobe's width
    const rl = nt.rgb.mul(2.0).sub(1.0).length().add(TOKSVIG_DEAD).min(1.0);
    const r2 = rl.mul(rl);
    const dx = THREE.dFdx(nrm), dy = THREE.dFdy(nrm);
    const varN = r2.oneMinus().mul(2.0).div(rl.mul(3.0).sub(r2.mul(rl)).max(1.0e-4)).min(0.5)
        .add(dx.dot(dx).add(dy.dot(dy)).mul(2.0 * SAA_SIGMA2).min(SAA_KAPPA));
    // (its hairs are pigment, so the opacity knows them: two numbers do for a page)
    const [r0, r1] = spec.rough || [0.27, 0.38];
    const r = src.roughnessMap ? texture(src.roughnessMap, st).g : mix(float(r0), float(r1), pack.r);
    m.roughnessNode = r.mul(r).mul(r).mul(r).add(varN).pow(0.25).min(1.0);
    m.metalnessNode = float(0.0);
    m.setupSpecular = function () {
        T.ior.assign(float(1.56));
        T.specularColor.assign(f0);
        T.specularColorBlended.assign(f0);
        T.specularF90.assign(cover.mul(W.graze));
    };
    // a pigmented wall lit from behind glows in its own colour
    m.thicknessColorNode = col.mul(op).mul(0.45).add(vec3(0.088, 0.066, 0.034).mul(op.oneMinus()).mul(W.glow)).mul(cover);
    m.thicknessDistortionNode = float(0.42);                                                   // (by the lean of its pleats: the glow is broken as the skin is)
    m.thicknessAmbientNode = float(0.0);
    m.thicknessAttenuationNode = float(1.0);
    m.thicknessPowerNode = float(2.6);
    m.thicknessScaleNode = float(1.0);
    if (THREE.mrt && !globalThis.EANPA_NO_MRT) {
        // the G-buffer pass merges this into its own outputs (nothing written: what is behind keeps its normal). A render WITHOUT a G-buffer (a
        // forward game, a scene's first frame) uses the node by itself, and its two names are in no target there: an empty output struct, a shader
        // that does not compile. So by itself it is the plain colour.
        const g = THREE.mrt({ normal: vec4(0.0), metalrough: vec4(0.0) });
        const setup = Object.getPrototypeOf(Object.getPrototypeOf(g)).setup;
        g.setup = function (builder) { this.members = [vec4(THREE.output)]; return setup.call(this, builder); };
        m.mrtNode = g;
    }
    // the shadow: the membrane stops about an eighth of the light, a vein somewhat over a third. A vein is an amber tube of a twentieth of a millimetre; its full
    // shadow, as sharp as the map can draw it, would lie on the bee's own back like a net of ink (in life the light comes from a wide sky or lamp)
    if (screenCoordinate) {
        const p = screenCoordinate.xy.floor();
        const ign = p.x.mul(0.06711056).add(p.y.mul(0.00583715)).fract().mul(52.9829189).fract();
        m.maskShadowNode = ign.lessThan(op.mul(W.shadow).add(0.10).mul(cover));
    }
    m.name = (src.name || 'wing') + '_clear';
    m.userData.wingPage = { pack: src.thicknessMap, map: src.map };              // for the blur of a beating wing (insect_blur.js): its own veins
    return m;
}

// ============================================================================================== kind 'scaled'
const NV_MIN = 1.0e-3;                      // the shading normal stays this much on the eye's side (the sheen lobe's NaN: beetle_cuticle.js)

export const LOOKS = {
    // sheen: the coat's soft gloss at a low angle; trans: how much light a scale coat pair passes; tip: the lit rim's strength; tilt: how
    // far a scale leans up towards its tip (radians); deep: how much more pigment the light crosses beside a vein than in the middle of a cell
    scaled: { sheen: 0.36, trans: 0.60, tip: 0.16, tilt: 0.20, deep: 0.8 },
};

const packs = (src) => {
    if (src.map) src.map.colorSpace = THREE.SRGBColorSpace;
    for (const t of [src.normalMap, src.roughnessMap]) if (t) t.colorSpace = THREE.NoColorSpace;
    for (const t of [src.map, src.normalMap, src.roughnessMap]) if (t) { t.anisotropy = ANISOTROPY; t.needsUpdate = true; }
};

// ---------------------------------------------------------------------------------------------- the lattice
let lat = null;
function lattice() {
    if (lat) return lat;
    const { Fn, If, Loop, Break, float, int, uint, vec4, mat4, floor, select, clamp, min, max, abs } = THREE;
    const mix32 = Fn(([x0]) => {
        const x = uint(x0).toVar();
        x.assign(x.bitXor(x.shiftRight(uint(16)))); x.assign(x.mul(uint(0x7feb352d)));
        x.assign(x.bitXor(x.shiftRight(uint(15)))); x.assign(x.mul(uint(0x846ca68b)));
        x.assign(x.bitXor(x.shiftRight(uint(16))));
        return x;
    }).setLayout({ name: 'wing_mix32', type: 'uint', inputs: [{ name: 'x0', type: 'uint' }] });
    const cellHash = Fn(([k, c, f]) => mix32(uint(k).mul(uint(0x8da6b343)).bitXor(uint(c).mul(uint(0xd8163841))).bitXor(uint(f).mul(uint(0xcb1ab31f)))))
        .setLayout({ name: 'wing_cell_hash', type: 'uint', inputs: [{ name: 'k', type: 'int' }, { name: 'c', type: 'int' }, { name: 'f', type: 'int' }] });
    const r01 = (x) => float(x.bitAnd(uint(0xFFFFFF))).div(16777216.0);
    const nxt = (x) => mix32(x.add(uint(0x9e3779b9)));
    // -> mat4: [found, cover, edge mm, shade gap mm], [a, b, La, half width], [ds, db, tone, hue], [lean along, lean across, r, r]
    // P: the thirteen numbers as nodes (the upper or the under side's, by the fragment's face); J: how many rows inward a scale can reach from
    const top = (P, J) => Fn(([s, T, g, face]) => {
        const [h, w, L, ls, turn, wc, rc, nc, tc, wg, lg, ng, tg] = P;
        const k0 = int(floor(s.div(h))).toVar();
        const A = vec4(0.0, 0.0, 0.0, 1.0).toVar(), B = vec4(0.0).toVar(), C = vec4(0.0).toVar(), D = vec4(0.0).toVar();
        Loop({ start: int(0), end: int(J + 1), type: 'int', condition: '<' }, ({ i }) => {
            const k = k0.sub(int(J)).add(i).toVar();
            const off = r01(cellHash(k, int(0x5bd1), face)).mul(2.0).toVar();
            const a = s.sub(float(k).mul(h)).toVar();
            const Tk = T.sub(a.mul(g)).toVar();
            const c = Tk.div(w).add(off).toVar();
            const ci = int(floor(c)).toVar();
            const side = select(c.sub(floor(c)).greaterThan(0.5), int(1), int(-1));
            const even = ci.bitAnd(int(1)).equal(int(0));
            const ce = select(even, ci, ci.add(side)), cg = select(even, ci.add(side), ci);
            for (let q = 0; q < 2; q++) {
                const cover = q === 0;
                If(A.x.lessThan(0.5), () => {
                    const cc = (cover ? ce : cg).toVar();
                    const x = cellHash(k, cc, face).toVar();
                    const r1 = r01(x).toVar(); x.assign(nxt(x));
                    const r2 = r01(x).toVar(); x.assign(nxt(x));
                    const r3 = r01(x).toVar(); x.assign(nxt(x));
                    const r4 = r01(x).toVar();
                    const La = r1.sub(0.5).mul(ls).add(L).mul(cover ? h : h.mul(lg)).toVar();
                    const hw = r2.sub(0.5).mul(0.18).add(1.0).mul(w.mul(cover ? wc : wg).mul(0.5)).toVar();
                    const tn = r4.sub(0.5).mul(turn).toVar();
                    const cx = float(cc).add(0.5).sub(off).mul(w).add(r3.sub(0.5).mul(w.mul(0.22))).toVar();
                    const b = Tk.sub(cx).sub(a.mul(tn)).toVar();
                    const ab = abs(b);
                    const u = a.div(La);
                    const ww = hw.mul(cover ? min(float(1.0), u.mul(1.5).add(0.42)) : min(float(1.0), u.mul(0.95).add(0.30)));
                    const v = min(ab.div(hw), 1.0);
                    const sw = b.div(hw).mul((cover ? tc : tg).mul(0.5)).add(cover ? 0.0 : 0.5);
                    const saw = abs(sw.sub(floor(sw)).sub(0.5)).mul(2.0).toVar();
                    const tip = La.mul(float(1.0).sub(v.mul(v).mul(v).mul(cover ? rc : float(0.03)))).sub((cover ? saw.mul(saw) : saw).mul((cover ? nc : ng).mul(h)));
                    const e = min(ww.sub(ab), tip.sub(a)).toVar();
                    If(e.greaterThan(0.0), () => {
                        const am = La.sub(h.mul(0.5));
                        x.assign(nxt(x)); x.assign(nxt(x));
                        const t1 = r01(x).toVar(); x.assign(nxt(x));
                        const t2 = r01(x).toVar(); x.assign(nxt(x));
                        A.x.assign(1.0); A.y.assign(cover ? 1.0 : 0.0); A.z.assign(e);
                        B.assign(vec4(a, b, La, hw));
                        C.assign(vec4(am.sub(a), cx.add(am.mul(tn)).sub(Tk), t1, t2));
                        D.assign(vec4(r01(x), r01(nxt(x)), r3, r4));
                    }).Else(() => {
                        A.w.assign(min(A.w, e.negate()));      // a scale lying higher ends this near: its shadow falls here
                    });
                });
            }
            If(A.x.greaterThan(0.5), () => { Break(); });
        });
        return mat4(A, B, C, D);
    });
    lat = { top };
    return lat;
}

// ---------------------------------------------------------------------------------------------- a thin sheet's light
// through: the colour light keeps when it crosses the wing (0..1, linear); added to the model's direct and indirect diffuse
function thinSheet(m, through) {
    const { normalView, normalWorld, positionViewDirection, float, materialEnvIntensity } = THREE;
    const base = m.setupLightingModel.bind(m);
    m.setupLightingModel = (builder) => {
        const model = base(builder);
        const direct = model.direct.bind(model);
        model.direct = (args, b) => {
            direct(args, b);
            const back = normalView.dot(args.lightDirection).negate().clamp(0.0, 1.0);
            // a little more towards the light itself: a scale coat scatters forwards
            const ahead = positionViewDirection.negate().dot(args.lightDirection).clamp(0.0, 1.0).pow(5.0).mul(0.9).add(0.82);
            args.reflectedLight.directDiffuse.addAssign(args.lightColor.mul(back.mul(ahead)).mul(through).mul(1.0 / Math.PI));
        };
        const ind = model.indirectDiffuse.bind(model);
        model.indirectDiffuse = (b) => {
            ind(b);
            const env = builder.environmentNode;
            if (env) {
                const n = normalWorld.negate();
                const irr = env.context({ getUV: () => n, getTextureLevel: () => float(1.0) }).mul(Math.PI).mul(materialEnvIntensity ?? 1.0);
                b.context.reflectedLight.indirectDiffuse.addAssign(irr.mul(through).mul(1.0 / Math.PI));
            }
        };
        return model;
    };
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

// ---------------------------------------------------------------------------------------------- kind 'scaled'
export function scaledWing(src, U) {
    const { texture, uv, attribute, vec2, vec3, vec4, mat4, float, int, mix, min, max, clamp, sin, cos, fwidth, smoothstep, select, normalMap, positionViewDirection,
        positionWorld, normalWorld, Fn, If, dot, step } = THREE;
    packs(src);
    const X = src.userData.wing;
    const [Pu, Pn] = X.lattice, looks = [0, 1].map((i) => ({ ...LOOKS.scaled, ...(X.look?.[i] || {}) }));
    const L4 = attribute('_lattice', 'vec4');
    const face = step(50.0, L4.w).toVar('wingFace');                        // 0 the upper side, 1 the under side
    const two = (a, b) => (a === b ? float(a) : mix(float(a), float(b), face));
    const look = (k) => two(looks[0][k], looks[1][k]);
    const P = Pu.map((v, i) => two(v, Pn[i]));
    const J = Math.max(...[Pu, Pn].map((p) => Math.ceil(p[2] + 0.5 * p[3])));
    const h = P[0];
    const st = uv(), sT = L4.xy, phi = L4.w.sub(face.mul(100.0));
    const texMM = (src.map.image?.width || 2048) / X.mm_per_uv;           // texels a life mm
    const m = new THREE.MeshPhysicalNodeMaterial();
    const pack = texture(src.roughnessMap, st);
    const stops = float(0.78).sub(pack.g).div(0.30).clamp(0.0, 1.0);      // how much light a place stops: a vein, the root
    // how many life mm a pixel covers, and how much of the scales it can show
    const px = max(fwidth(sT.x), fwidth(sT.y)).toVar('wingPx');
    const near = float(1.0).sub(smoothstep(h.div(5.0), h.div(1.9), px)).mul(U.scales).toVar('wingNear');
    const cp = cos(phi), sp = sin(phi);
    const top = lattice().top(P, J);
    // (searched only where the scales can be seen: farther off the map alone is read)
    const S = Fn(() => {
        const r = mat4(vec4(0.0, 0.0, 0.0, 1.0), vec4(0.0), vec4(0.0), vec4(0.0)).toVar();
        If(near.greaterThan(0.002), () => { r.assign(top(sT.x, sT.y, L4.z, int(face.add(0.5)))); });
        return r;
    })().toVar('wingScale');
    const A = S.element(0), B = S.element(1), C = S.element(2), D = S.element(3);
    // ---- the colour
    const flat = texture(src.map, st).rgb;
    const colour = Fn(() => {
        const c = flat.toVar();
        If(near.greaterThan(0.002), () => {
            const duv = vec2(C.x.mul(cp).sub(C.y.mul(sp)), C.x.mul(sp).add(C.y.mul(cp)).negate()).div(X.mm_per_uv);
            const lod = max(px.mul(texMM).log2().sub(0.5), 0.0);
            const own = texture(src.map, st.add(duv)).level(lod).rgb;
            // along the bare part 0..1, the rim, the ribs, the shadow of the row above (their mean is 1: a wing keeps its brightness as its scales come
            // into view)
            const along = clamp(B.x.sub(B.z.sub(h)).div(h), 0.0, 1.0);
            const v = B.y.div(max(B.w, 1.0e-4));
            const soft = max(px, 0.0012);
            const rim = float(1.0).sub(smoothstep(0.0, 0.0055, A.z)).mul(float(1.0).sub(smoothstep(0.004, 0.014, px)));
            const rib = sin(B.y.mul(6.2832 / 0.0043)).mul(0.055).mul(float(1.0).sub(smoothstep(0.0012, 0.0028, px)));
            const shade = smoothstep(0.0, 0.026, A.w).mul(0.42).add(0.58);
            // (where a pixel covers a good part of a scale neither its dark outline nor its bright rim can be seen: both give way to their own mean, or the wing
            // would dim by a sixth while the camera comes near and brighten again closer)
            const edge = mix(clamp(A.z.div(soft), 0.0, 1.0).mul(0.30).add(0.70), float(1.04), smoothstep(0.003, 0.013, px));
            const t =along.mul(0.187).add(1.012).mul(float(1.0).sub(v.mul(v).mul(0.10))).mul(rib.add(1.0)).mul(shade).mul(edge).mul(C.z.sub(0.5).mul(0.10).add(1.0));
            const lum = dot(own, vec3(0.3, 0.55, 0.15));
            const lit = own.mul(t).add(own.mul(0.9).add(lum.mul(0.10)).add(0.004).mul(rim).mul(look('tip').mul(4.0)));
            c.assign(mix(c, select(A.x.greaterThan(0.5), lit, own.mul(0.55)), near));
        });
        return c;
    })();
    // the palette over the painting: the ground by the pack, the rest dark or pale by its own light
    const LUM = vec3(0.2126, 0.7152, 0.0722);
    const dye = (c, g, lum0) => {
        const l = dot(c, LUM);
        const pale = smoothstep(0.03, 0.20, l).mul(float(1.0).sub(g));
        const pal = U.ground.mul(g).add(U.pale.mul(pale)).add(U.dark.mul(max(float(1.0).sub(g).sub(pale), 0.0)));
        return mix(c.mul(pal), U.groundTo.mul(l.div(lum0)), g.mul(U.groundAmt));
    };
    const [gu, gn] = X.ground_lum ?? [0.2, 0.2];
    const col = dye(colour, pack.r, two(gu, gn)).toVar('wingColour');
    m.colorNode = vec4(col, 1.0);
    // ---- the fringe's hairs: the coverage cut at its half, one pixel soft
    m.opacityNode = pack.b.sub(0.5).div(max(fwidth(pack.b), 0.0001)).add(0.5).clamp(0.0, 1.0);
    m.alphaTest = 0.5;
    m.userData.noAutoAlphaToCoverage = true;                              // one sample a pixel: alpha-to-coverage would drop the draw (coat.js)
    // ---- the normal: the wing's form, and close by each scale's own
    const nt = texture(src.normalMap, st).xyz.mul(2.0).sub(1.0);
    const lean = Fn(() => {
        const n = nt.toVar();
        If(near.greaterThan(0.002), () => {
            const v = B.y.div(max(B.w, 1.0e-4));
            const along = clamp(B.x.sub(B.z.sub(h)).div(h), 0.0, 1.0);
            const rim = float(1.0).sub(smoothstep(0.0, 0.010, A.z));
            const rib = sin(B.y.mul(6.2832 / 0.0043).add(1.5708)).mul(0.16).mul(float(1.0).sub(smoothstep(0.0012, 0.0028, px)));
            const up = D.x.sub(0.5).mul(0.30).add(look('tilt')).sub(along.mul(along).mul(0.20)).sub(rim.mul(0.35));
            const over = v.mul(v).mul(v).mul(1.0).add(v.mul(0.28)).add(D.y.sub(0.5).mul(0.26)).add(rib);
            const f = vec2(cp, sp), c = vec2(sp.negate(), cp);
            const d = f.mul(up.negate()).add(c.mul(over)).mul(near).mul(A.x);
            n.assign(vec3(n.xy.add(d), n.z));
        });
        return n.normalize();
    })();
    const nrm0 = normalMap(lean.mul(0.5).add(0.5));
    const nrm = nrm0.add(positionViewDirection.mul(float(NV_MIN).sub(nrm0.dot(positionViewDirection)).max(0.0))).normalize();
    m.normalNode = nrm;
    // ---- the surface: matt pigment tiles, their gloss only at a low angle (the sheen). Straight on a scale mirrors next to nothing: the orange of a museum
    // monarch sends back 0.4 % in the blue, a tenth of what a smooth skin would
    const bright = smoothstep(0.02, 0.25, dot(col, vec3(0.3, 0.55, 0.15))).toVar('wingBright');
    m.roughnessNode = pack.g.sub(mix(float(0.06), float(0.20), bright)).sub(near.mul(0.08)).clamp(0.2, 1.0);
    m.metalnessNode = float(0.0);
    // (three r184 never reads specularIntensityNode: the mirror lobe's strength is set where three sets it, as the clear kind does. Left to itself a scale
    // mirrors 2 % of the sky straight on, a grey veil over velvet black and a third of the way to white in the orange's blue)
    const T = THREE.TSL || THREE;
    const gloss = mix(float(0.10), float(0.15), bright).add(stops.mul(0.20));                   // a vein's bare back and the root shine
    m.setupSpecular = function () {
        T.ior.assign(float(1.5));
        T.specularColor.assign(vec3(0.04).mul(gloss));
        T.specularColorBlended.assign(vec3(0.04).mul(gloss));
        T.specularF90.assign(mix(float(0.25), float(0.55), bright).max(gloss));                // at a glancing angle it does mirror: satin streaks along the pleats
    };
    m.sheenNode = mix(vec3(0.60, 0.56, 0.66), vec3(1.0, 0.90, 0.74), bright).mul(U.sheen).mul(look('sheen')).mul(mix(float(0.10), float(1.0), bright));
    m.sheenRoughnessNode = float(0.42);
    // ---- the light through it. Two coats in a row: where both are the same colour the light keeps that colour once; a black coat over a white one
    // stops nearly all (the harmonic mean, less the more the two differ); the veins and the root stop the rest
    const so = uv(1);
    // (the light spreads sideways inside the sheet: the far face is read a third of a millimetre wide, so its spots and veins come through soft)
    const spread = max(px.mul(texMM), float(texMM * 0.34)).log2().max(0.0);
    const other = dye(texture(src.map, so).level(spread).rgb, texture(src.roughnessMap, so).level(spread).r, two(gn, gu)).max(vec3(1.0e-4)).toVar();
    const mine = col.max(vec3(1.0e-4)).toVar();
    const both = mine.mul(other).mul(2.0).div(mine.add(other)).mul(min(mine, other).div(max(mine, other)).sqrt().sqrt());
    // beside a vein the coat is dense and the sheet thick: the light crosses more pigment there and comes out deeper, clearest in the middle of a cell. How
    // near a vein a place lies is the pack's own G read about a millimetre wide (its small mips); the colour is taken to the power of its path
    const wide = (mm) => float(0.78).sub(texture(src.roughnessMap, st).level(Math.max(0, Math.log2(texMM * mm))).g).div(0.30).clamp(0.0, 1.0);
    const beside = wide(0.7).add(wide(1.9).mul(1.6)).mul(1.5).clamp(0.0, 1.0).toVar('wingBeside');
    const path = beside.mul(look('deep')).add(1.0);
    const through = both.pow(path).mul(beside.mul(0.35).oneMinus()).mul(float(1.0).sub(stops)).mul(U.trans).mul(look('trans')).toVar('wingThrough');
    thinSheet(m, through);
    // ---- the sheet does not shade itself: look the shadow up on the side the sun is on
    const mmW = X.mm_per_unit ? 1.0 / X.mm_per_unit : 1.0;                 // metres a life mm
    const sun = THREE.uniform(new THREE.Vector3()).onRenderUpdate((frame, self) => { if (frame.scene) sunDirection(frame.scene, self.value); });
    const sideW = select(normalWorld.dot(sun).lessThan(0.0), float(-1.0), float(1.0));
    m.receivedShadowPositionNode = positionWorld.add(normalWorld.mul(sideW).mul(U.shadowLift).mul(mmW));
    // the shadow it throws has the wing's own edge: the margin's scallops, the fringe, the open lens of an eyespot (not the low's chords)
    const at = THREE.screenCoordinate.xy.floor(), weave = at.x.add(at.y.mul(3.0)).mod(7.0).div(7.0);         // (a knight's lattice: every seventh texel, never two side by side)
    m.maskShadowNode = pack.b.greaterThan(0.5).and(weave.add(0.01).greaterThan(U.shadowOpen));
    m.side = THREE.FrontSide;
    m.shadowSide = THREE.DoubleSide;
    m.name = (src.name || 'wing') + '_scaled';
    return m;
}

// ---------------------------------------------------------------------------------------------- lighter levels
// The glb's two lighter index lists (half, a quarter: whole loops left out, the same vertices). gltf: what GLTFLoader gave; -> the meshes that have them
export async function wingLevels(gltf) {
    const out = [];
    gltf.scene.traverse((o) => { if (o.isMesh && o.userData.levels?.length && o.material?.name?.endsWith('_scaled')) out.push(o); });
    for (const o of out) {
        const L = o.userData.levels.slice(1).map((l) => gltf.parser.getDependency('accessor', l.accessor));
        o.userData.wingIndex = [o.geometry.index, ...(await Promise.all(L))];
    }
    return out;
}
export function setWingLevel(mesh, n) {
    const L = mesh.userData.wingIndex;
    if (!L) return 0;
    const k = Math.max(0, Math.min(L.length - 1, n | 0));
    if (mesh.geometry.index !== L[k]) mesh.geometry.setIndex(L[k]);
    return k;
}
// the level for how large the wings stand on the screen (their bounding sphere's height in pixels)
export function pickWingLevel(mesh, camera, heightPx) {
    if (!mesh.geometry.boundingSphere) mesh.geometry.computeBoundingSphere();
    const c = new THREE.Vector3().setFromMatrixPosition(mesh.matrixWorld), d = c.distanceTo(new THREE.Vector3().setFromMatrixPosition(camera.matrixWorld));
    const r = mesh.geometry.boundingSphere.radius * mesh.matrixWorld.getMaxScaleOnAxis();
    const px = camera.isPerspectiveCamera ? r / Math.max(d, 1e-3) / Math.tan(camera.fov * Math.PI / 360) * heightPx : r / (camera.top - camera.bottom) * 2 * camera.zoom * heightPx;
    return px > 320 ? 0 : px > 110 ? 1 : 2;
}

// THE KINDS: name -> (src, uniforms) => a material
export const WING_KINDS = { clear: clearWing, scaled: scaledWing, stained: stainedWing };

export function wingMaterial(src, W = wingUniforms()) {
    const kind = src.userData?.wing?.kind, build = WING_KINDS[kind];
    if (!build) throw new Error(`[insect_wing] unknown wing kind '${kind}' (have: ${Object.keys(WING_KINDS).join(', ')})`);
    const m = build(src, W);
    m.userData = { ...(src.userData || {}), ...(m.userData || {}), wingUniforms: W };
    return m;
}

// the route: a mesh whose material's extras carry wing: { kind } is dressed; true when it was
export function dressWing(mesh, W) {
    if (!mesh.isMesh || Array.isArray(mesh.material) || !mesh.material?.userData?.wing?.kind) return false;
    mesh.material = wingMaterial(mesh.material, W);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    mesh.renderOrder = (mesh.renderOrder || 0) + 2;                              // after the body's own blended parts (its coat)
    mesh.userData.bestiaryWing = true;
    return true;
}

// every wing under a group (a scene that loads a glb without the Bestiary); returns the shared uniforms
export function dressWings(group, opts = {}) {
    const W = wingUniforms(opts);
    group.traverse((o) => { dressWing(o, W); });
    return W;
}
