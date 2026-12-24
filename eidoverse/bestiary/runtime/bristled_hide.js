// bristled_hide.js: BARE SKIN UNDER SPARSE BRISTLES, for any creature whose glb material says extras { bestiary: 'bristled_hide', hide: { look: { numbers } } }: pig, boar, entelodont.
// One set of maps, painted as the palest animal there is; EVERY COAT IS A ROW OF NUMBERS over it (nothing is compiled anew when one is changed while the animal walks).
//   map            colour (sRGB): pale skin: where the blood shows, where it is thick and grey, stains of old dirt
//   normalMap      R, G the tangent normal's x and y; B = 0.75 + 0.25 x how open a place is (1 on a crown, 0 deep in a fold)
//   roughnessMap   the PACK: R wide occlusion, G roughness, B thin (1: light comes through: the ears)
//   _WAY           for each point: x, y the lie of the bristles in the page's own frame (to the right, up), z how many grow there (0 .. 1.4; -1: no hide at all: teeth, tongue, mouth), w metres one page covers there
// THE BRISTLES of the skin are one small tile drawn here once (no file): fine net of the skin, single bristles of 45 mm that lie over one another, laid everywhere along the lie by one of 24 stiff turns (after fine_hair.js), two reads. Where fewer grow,
// hairs are missing, they do not turn pale. Far away the tile turns to its mean by itself.
//
// NUMBERS (extras.hide.look, or opts.hide, or api.hide.set({ ... })):
//   pigment 0 .. 1 the dark coat's share everywhere;  skin [r, g, b] its skin, hair [r, g, b] its bristles (linear);  pale [r, g, b] the bristles of the light places
//   belt 0 | 1: a light band round shoulders and forelegs: beltAt (metres before the hip joint), beltWide (half, metres), beltLean;   points 0 | 1: white feet, nose, tail's end
//   spots 0 .. 1 their share, spotSize metres, spotSeed;   bristles 0 .. 1.5 how many;   long 1 the tile's size;   blush how pink the pale skin is
//   alike 0 .. 1: how little the pale bristles differ from each other in brightness (a white pig's: 1);   fuzz 0 .. 1.5: the shine of fine lying hair where the skin turns away from the eye, white against the light (0: none);
//   mud 0 .. 1, mudLine (metres over the ground: how high it is caked), mudColour, splash;   rooted 0 .. 1: earth on the nose (noseAt: where the nose begins, metres before the hip joint);   wet 0 .. 1, wetLine;   dust 0 .. 1;   through: light through the ears;   soft: the red edge of a shadow on pale skin;   glow: blood-warm light in the shadows on it;   penumbra: metres over which a shadow's border is spread;   shade 0 .. 1: how much light an ear lets through onto the face under it, round shadeAt (metres, as she was built), shadeWide far;   shadowLift: metres over the skin where her own shadow is asked for
//   flesh 0 .. 1: how much a hollow of pale skin keeps its red while it loses green and blue (light goes in beside it and comes out red: a fold is rosy, never grey);   clear 0 .. 1: how much light goes through and round a pale standing hair (a rim of hair before the sky is as bright as the sky).   lying 0 .. 1: how much a hair card that lies on the skin (its _ROOT's w less 4) gives way where its hairs are thinner than a pixel: the painted hide under it carries them there, and grains of them would stand on pale skin as white scabs.   All three are asked once, when the animal is dressed: given then as more than 0 they may be changed later
//   mudSoft: metres over which the caked mud ends;   stain 0 .. 1, stainLine (metres over the ground), stainColour (what the skin is multiplied by): the brown of old dirt on feet and shins;   veil: how much a standing hair covers where it is thinner than a pixel (1.25 pale and sparse, 2 a dark mane);   fringe: the colour of the long hairs under belly, throat and jaw
const THREE = globalThis.THREE;
const N = 1024, MM = 0.145, TURNS = 24;                                  // the tile: 1024 texels of .145 mm = 148 mm of skin
let tile = null;

function hideTile() {
    if (tile) return tile;
    let seed = 20261223;
    const rnd = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
    const H = new Float32Array(N * N), cov = new Float32Array(N * N), own = new Float32Array(N * N).fill(0.5), wrap = (v) => ((v % N) + N) % N;
    // the skin's own net: small cells of 2 to 3 mm, longer along the lie than across it, with finer ones inside
    for (const [nx, ny, amp, wide] of [[46, 62, 1.0, 0.16], [104, 140, 0.42, 0.22]]) {
        const sx = new Float32Array(nx * ny), sy = new Float32Array(nx * ny), cw = N / nx, ch = N / ny;
        for (let i = 0; i < nx * ny; i++) { sx[i] = (i % nx + 0.10 + 0.80 * rnd()) * cw; sy[i] = (Math.floor(i / nx) + 0.10 + 0.80 * rnd()) * ch; }
        for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
            const cx = Math.floor(x / cw), cy = Math.floor(y / ch); let a = 1e9, b = 1e9;
            for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
                const k = ((cy + j + ny) % ny) * nx + (cx + i + nx) % nx; let dx = Math.abs(x + 0.5 - sx[k]), dy = Math.abs(y + 0.5 - sy[k]);
                if (dx > N / 2) dx = N - dx; if (dy > N / 2) dy = N - dy;
                const d = Math.hypot(dx / cw, dy / ch * 1.1); if (d < a) { b = a; a = d; } else if (d < b) b = d;
            }
            H[y * N + x] += amp * Math.min(1, (b - a) / wide * 0.5) ** 0.7;
        }
    }
    // bristles: 25 to 55 mm, a quarter of a millimetre thick, all one way with a little spread, in loose locks of a few, skin between them; each lies over the ones drawn before it
    const hair = (x0, y0, a, bend, len, wide, w) => {
        const steps = Math.ceil(len * 1.2), ca = Math.cos(a), sa = Math.sin(a);
        for (let i = 0; i <= steps; i++) {
            const s = i / steps, x = x0 + ca * len * s - sa * bend * len * s * s * 0.5, y = y0 + sa * len * s + ca * bend * len * s * s * 0.5, hw = 0.5 * wide * (s < 0.4 ? 1 : 1 - 0.80 * (s - 0.4) / 0.6) + 0.22, xi = wrap(Math.floor(x));
            for (let yy = Math.floor(y - hw - 0.5); yy <= y + hw + 0.5; yy++) {
                const o = (yy + 0.5 - y) / hw, k = wrap(yy) * N + xi, c = Math.min(1, Math.max(0, (hw - Math.abs(yy + 0.5 - y)) + 0.5));
                if (c <= 0) continue;
                cov[k] = Math.max(cov[k] * (1 - c), c); own[k] = own[k] * (1 - c) + w * c; H[k] = H[k] * (1 - c) + c * (1.5 + 0.9 * Math.sqrt(Math.max(0, 1 - Math.min(1, o * o))) + 0.4 * w);
            }
        }
    };
    for (let c = 0; c < 768; c++) {                                  // (roots on a loose lattice: no bald places a hand wide that would show as a pattern; a hair's number is mostly its own, so that far off no lock reads as a stripe)
        const cx = (c % 24 + rnd()) * N / 24, cy = (Math.floor(c / 24) + rnd()) * N / 32, a = (rnd() + rnd() - 1) * 0.22, w = rnd(), n = 2 + Math.floor(rnd() * 3);
        for (let i = 0; i < n; i++) hair(cx + (rnd() - 0.5) * 120, cy + (rnd() - 0.5) * 34, a + (rnd() + rnd() - 1) * 0.20, (rnd() - 0.5) * 0.50, 290 * (0.55 + 0.75 * rnd()), 1.7 * (0.7 + 0.6 * rnd()), Math.min(0.98, Math.max(0.02, 0.58 * w + 0.42 * rnd())));
    }
    const d = new Uint8Array(N * N * 4), q = (v) => Math.max(0, Math.min(255, Math.round(v)));
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
        const k = y * N + x, dx = H[y * N + wrap(x + 1)] - H[y * N + wrap(x - 1)], dy = H[wrap(y + 1) * N + x] - H[wrap(y - 1) * N + x];
        d[4 * k] = q(127.5 - 127.5 * Math.max(-1, Math.min(1, dx * 0.42))); d[4 * k + 1] = q(127.5 - 127.5 * Math.max(-1, Math.min(1, dy * 0.42))); d[4 * k + 2] = q(255 * cov[k]); d[4 * k + 3] = q(255 * own[k]);
    }
    tile = new THREE.DataTexture(d, N, N, THREE.RGBAFormat, THREE.UnsignedByteType);
    tile.wrapS = tile.wrapT = THREE.RepeatWrapping; tile.minFilter = THREE.LinearMipmapLinearFilter; tile.magFilter = THREE.LinearFilter; tile.generateMipmaps = true; tile.anisotropy = 8; tile.colorSpace = THREE.NoColorSpace; tile.name = 'bristles'; tile.needsUpdate = true;
    return tile;
}

const BASE = { pigment: 0, skin: [0.052, 0.045, 0.043], hair: [0.030, 0.026, 0.024], pale: [0.84, 0.750, 0.640], shadowLift: 0.011, noseAt: 1.40, belt: 0, beltAt: 0.90, beltWide: 0.17, beltLean: 0.10, points: 0, spots: 0, spotSize: 0.22, spotSeed: 0, bristles: 1, long: 1, blush: 1, micro: 1, cracks: 1,
    mud: 0, mudLine: 0.35, mudSoft: 0.10, mudColour: [0.150, 0.108, 0.073], splash: 0.5, rooted: 0, stain: 0, stainLine: 0.30, stainColour: [0.62, 0.40, 0.25], wet: 0, wetLine: 9, dust: 0.15, dustColour: [0.330, 0.262, 0.190], through: 0.55, throughColour: [0.86, 0.26, 0.15], soft: 0.5, glow: 0.6, penumbra: 0.012, veil: 1.25, fringe: [0.62, 0.50, 0.36], shade: 0, shadeAt: [0.082, 0.736, 1.272], shadeWide: 0.21, alike: 0, fuzz: 0, flesh: 0, lying: 0, clear: 0 };

export function bristledUniforms(opts = {}) {
    const U = {};
    for (const [k, v] of Object.entries({ ...BASE, ...opts })) if (k in BASE) U[k] = THREE.uniform(Array.isArray(v) ? new THREE.Vector3(...v) : +v);
    U.set = (o = {}) => { for (const [k, v] of Object.entries(o)) if (U[k]?.isNode || U[k]?.value !== undefined) { if (Array.isArray(v)) U[k].value.set(...v); else U[k].value = +v; } return U; };
    U.numbers = () => Object.fromEntries(Object.keys(BASE).map((k) => [k, U[k].value.isVector3 ? U[k].value.toArray() : U[k].value]));
    return U;
}

// WHERE THE DARK COAT IS (0 .. 1), for a place on the animal as she was built (metres, before any joint moved); ragged: -.5 .. .5, a number each hair has of its own, so that a border ends in hairs
function dark(p, ragged, U) {
    const { float, vec3, smoothstep, mx_noise_float, max } = THREE;
    const side = p.x.sign().mul(3.7), slow = mx_noise_float(vec3(p.x.mul(5).add(side), p.y.mul(5), p.z.mul(5)));
    const fine = mx_noise_float(vec3(p.x.mul(23).add(side), p.y.mul(23), p.z.mul(9))), q = p.z.sub(U.beltAt.add(p.y.sub(0.5).mul(U.beltLean))).abs().add(slow.mul(0.045)).add(fine.mul(0.013)).add(ragged.mul(0.050)), band = float(1).sub(smoothstep(U.beltWide.sub(0.005), U.beltWide.add(0.005), q)).mul(U.belt);       // (its border runs out in single hairs, a finger or two long)
    const feet = float(1).sub(smoothstep(0.13, 0.145, p.y.add(slow.mul(0.05)).add(ragged.mul(0.02)))), nose = smoothstep(U.noseAt.add(0.02), U.noseAt.add(0.035), p.z.add(slow.mul(0.05)).add(ragged.mul(0.02))), end = smoothstep(0.30, 0.32, p.z.negate());
    const pts = max(feet, max(nose, end)).mul(U.points);
    const s = p.div(U.spotSize).add(vec3(U.spotSeed.mul(7.31).add(side), U.spotSeed.mul(3.17), U.spotSeed.mul(5.53))), n = mx_noise_float(s).add(mx_noise_float(s.mul(2.3)).mul(0.34)).add(mx_noise_float(s.mul(6.1)).mul(0.10));
    const spot = smoothstep(0.0, 0.05, n.sub(float(0.62).sub(U.spots.mul(1.25))).add(fine.mul(0.035)).add(ragged.mul(0.13))).mul(smoothstep(0.0, 0.02, U.spots));
    return max(U.pigment.mul(float(1).sub(max(band, pts))), spot).clamp(0, 1);
}

// MUD on the animal as she was built: thick below a ragged line, splashes above it; ragged by what stands out of the skin
function muddy(p, up, U) {
    const { float, smoothstep, mx_noise_float } = THREE;
    const a = mx_noise_float(p.mul(4.3)), b = mx_noise_float(p.mul(15.0)), c = mx_noise_float(p.mul(52.0));
    const h = U.mudLine.sub(p.y).div(U.mudSoft).add(a.mul(1.2)).add(b.mul(0.7)).add(c.mul(0.35)).add(up.mul(0.5)), thrown = b.add(c.mul(0.6)).add(a.mul(0.5)).sub(float(1.12).sub(U.splash.mul(0.5))).mul(4.0).sub(smoothstep(0.0, 0.35, p.y.sub(U.mudLine).sub(0.10)).mul(1.4));
    const snout = p.z.sub(U.noseAt).div(0.05).add(b.mul(0.9)).add(c.mul(0.4)).sub(0.2);                                    // (rooted: earth on the nose)
    const crumb = mx_noise_float(p.mul(170.0)).mul(0.30).add(c.mul(0.25));                                                    // (its border breaks into crumbs, thin mud lets the skin through)
    return smoothstep(-0.12, 0.62, h.max(thrown).add(crumb)).mul(U.mud).max(smoothstep(-0.10, 0.75, snout.add(crumb)).mul(U.rooted)).clamp(0, 1);
}

export function bristledMaterial(src, U) {
    const { texture, uv, vec2, vec3, float, mix, normalMap, normalWorld, positionViewDirection, positionGeometry, smoothstep, max, materialEnvIntensity, attribute } = THREE, T = THREE.TSL || THREE;
    if (src.map) src.map.colorSpace = THREE.SRGBColorSpace;
    for (const t of [src.normalMap, src.roughnessMap]) if (t) t.colorSpace = THREE.NoColorSpace;
    for (const t of [src.map, src.normalMap, src.roughnessMap]) if (t) { t.anisotropy = 16; t.needsUpdate = true; }
    const st = uv(), pk = texture(src.roughnessMap, st), nt = texture(src.normalMap, st), open = nt.b.sub(0.75).mul(4.0).clamp(0.0, 1.0), thin = pk.b, g = positionGeometry || THREE.positionLocal;
    const way = T.varying(attribute('_way', 'vec4')), isHide = smoothstep(-0.6, -0.4, way.z), much = way.z.max(0.0).mul(U.bristles);
    // ---- skin net and bristles along the lie
    const p = st.mul(way.w).div(U.long.mul(N * MM * 1e-3)), px = T.dFdx(p), py = T.dFdy(p), t = hideTile(), turn = T.atan(way.y, way.x).mul(TURNS / (2 * Math.PI));
    const even = turn.mul(0.5).round().mul(2.0), odd = turn.mul(0.5).floor().mul(2.0).add(1.0), w = smoothstep(float(0.36), float(0.64), turn.sub(even).abs()).oneMinus();
    // (a page's v runs down, the lie's y up: the tile's place is taken with v turned up, its slope comes out in the normal map's own frame)
    const laid = (k) => {
        const a = k.mul((2 * Math.PI) / TURNS), c = a.cos(), s = a.sin(), on = (v) => vec2(v.x.mul(c).sub(v.y.mul(s)), v.y.negate().mul(c).sub(v.x.mul(s)));
        const r = texture(t, on(p)).grad(on(px), on(py)), q = r.rg.mul(2.0).sub(1.0);
        return { slope: vec2(q.x.mul(c).sub(q.y.mul(s)), q.x.mul(s).add(q.y.mul(c))), hair: r.b, own: r.a };
    };
    const A = laid(even), B = laid(odd), own = mix(B.own, A.own, w).toVar(), grows = much.sub(own).mul(5.0).add(0.5).clamp(0.0, 1.0), hair = mix(B.hair, A.hair, w).mul(grows).mul(isHide).toVar('bristle');
    const slope = mix(B.slope, A.slope, w).mul(isHide).mul(U.micro);
    // ---- colours
    const page = texture(src.map, st).rgb, lum = page.dot(vec3(0.30, 0.55, 0.15)), P = dark(g, own.sub(0.5).mul(hair), U).mul(isHide).toVar('darkCoat');
    const grey = vec3(lum).mul(vec3(1.10, 1.0, 0.90)), paleSkin = mix(grey, page, U.blush), coarse = lum.div(0.535).pow(4.0).clamp(0.40, 2.1), darkSkin = U.skin.mul(coarse).mul(1.25);                          // (the page's strokes of the coat, five in a hundred on pale skin, count four times as much where bristles are dark)
    const pit = mix(float(1.0), open.mul(0.70).add(0.30), U.cracks), live = U.flesh.value > 0 ? U.flesh.mul(P.oneMinus()).mul(isHide.mul(0.6).add(0.4)) : null, skinC = mix(paleSkin, darkSkin, P).mul(live ? mix(vec3(pit), vec3(pit.pow(0.42), pit.pow(0.92), pit.pow(1.03)), live) : pit);                    // (an animal without flesh gets none of its code: its picture stays the same to the last digit)
    const hairC = mix(U.pale, U.hair, P).mul(own.mul(float(0.95).sub(U.alike.mul(P.oneMinus()).mul(0.55))).add(float(0.50).add(U.alike.mul(P.oneMinus()).mul(0.26)))).mul(pit.mul(0.4).add(0.6)).mul(mix(lum.mul(1.1).add(0.42).clamp(0.6, 1.25), coarse, P));                          // (lum: the page's strokes along the lie: they show where a single hair is thinner than a pixel)
    const foul = float(1.0).sub(smoothstep(float(0.0), U.stainLine, g.y.add(THREE.mx_noise_float(g.mul(9.0)).mul(0.07)))).mul(U.stain).mul(isHide);                          // (feet and shins: brown from many days' dirt, less and less upward)
    const M = muddy(g, slope.x.add(slope.y).mul(0.5).add(hair.mul(0.6)), U).mul(isHide).toVar('mudOn'), lumps = THREE.mx_noise_float(g.mul(38.0)).mul(0.22).add(THREE.mx_noise_float(g.mul(11.0)).mul(0.24)), cake = U.mudColour.mul(open.mul(0.35).add(0.72)).mul(slope.x.add(slope.y).mul(0.22).add(1.0)).mul(lumps.add(1.0)).mul(mix(float(1.25), float(0.92), M));
    const D = U.dust.mul(isHide).mul(float(1.0).sub(open.mul(0.45))).mul(smoothstep(0.95, 0.10, g.y).mul(0.6).add(0.4)).clamp(0, 1);
    const damp = float(1.0).sub(smoothstep(U.wetLine.sub(0.05), U.wetLine.add(0.12), g.y)).mul(U.wet).mul(isHide).clamp(0.0, 1.0);
    const col = mix(mix(mix(skinC, hairC, hair.mul(0.80)).mul(mix(vec3(1.0), U.stainColour, foul)), U.dustColour, D.mul(0.55)), cake, M.mul(0.94)).mul(mix(float(1.0), float(0.52), damp)).toVar('hideColour');
    // ---- relief
    const xy = nt.rg.mul(2.0).sub(1.0).mul(float(1.0).sub(M.mul(0.30))).add(slope.mul(mix(float(0.55), float(1.0), hair)).mul(open.mul(0.6).add(0.4)).mul(float(1.0).sub(M.mul(0.55))).mul(0.62)).toVar(), z = float(1.0).sub(xy.dot(xy)).max(0.03).sqrt();
    const m = new THREE.MeshPhysicalNodeMaterial(), n0 = normalMap(vec3(xy.mul(0.5).add(0.5), z.mul(0.5).add(0.5))), n = n0.add(positionViewDirection.mul(float(1.0e-3).sub(n0.dot(positionViewDirection)).max(0.0))).normalize();
    m.colorNode = col; m.normalNode = n;
    // (a shadow's border on living skin is soft, for light goes on under the skin: every pixel asks a finger's breadth beside itself, elsewhere in every picture; the temporal filter or a still's mean makes the soft edge of it)
    const wn = THREE.normalWorldGeometry, wt = wn.cross(vec3(0.31, 0.17, 0.94)).normalize(), wb = wn.cross(wt), px_ = THREE.screenCoordinate.xy.floor().add(float((T.frameId ?? THREE.frameId).mod(64)).mul(5.588238)), g1 = px_.dot(vec2(0.06711056, 0.00583715)).fract().mul(52.9829189).fract(), g2 = px_.add(vec2(37.0, 17.0)).dot(vec2(0.00583715, 0.06711056)).fract().mul(52.9829189).fract();
    const aside = wt.mul(g1.mul(2 * Math.PI).cos()).add(wb.mul(g1.mul(2 * Math.PI).sin())).mul(g2.sqrt()).mul(U.penumbra).mul(float(1.0).sub(P.mul(0.6)));
    m.receivedShadowPositionNode = THREE.positionWorld.add(wn.mul(U.shadowLift)).add(aside);          // (a few flat faces make a round ham: her own shadow is asked for a finger's breadth over the skin, or its border runs in teeth along their edges)
    const dx = T.dFdx(n), dy = T.dFdy(n), spread = dx.dot(dx).add(dy.dot(dy)).mul(0.3183).min(0.16), r0 = mix(mix(pk.g, float(0.74), P.mul(0.8)), mix(float(0.50), float(0.40), P), hair.mul(0.8)), rough = mix(mix(mix(r0, float(0.92), D.mul(0.5)), float(0.90), M), float(0.26), damp.mul(0.8)), a2 = rough.mul(rough);
    m.roughnessNode = a2.mul(a2).add(spread).pow(0.25).clamp(0.04, 1.0);
    m.metalnessNode = float(0.0);
    m.aoNode = pk.r.mul(open.mul(0.45).add(0.55));
    const lid_ = live ? pk.r.mul(open.mul(0.45).add(0.55)).clamp(0.10, 1.0) : null, shut = live ? vec3(lid_.pow(-0.52), lid_.pow(-0.10), lid_.pow(0.04)) : null;
    const k = max(open.mul(open).mul(float(1.0).sub(M.mul(0.7))).mul(float(1.0).sub(P.mul(0.55).mul(isHide).mul(float(1.0).sub(hair)))), damp.mul(0.8));                    // (no shine from the bottom of a fold, little from dry mud; dark skin under dark bristles is matt, no leather)
    m.setupSpecular = function () {
        T.ior.assign(float(1.45));
        T.specularColor.assign(vec3(k.mul(0.036)));
        T.specularColorBlended.assign(mix(T.specularColor, T.diffuseColor.rgb, T.metalness));
        T.specularF90.assign(k);
    };
    // ---- light through the ears; the soft red edge of a shadow on pale skin
    const clean = float(1.0).sub(P.mul(0.86)).mul(float(1.0).sub(M)), through = U.throughColour.mul(col.max(0.0).sqrt()).mul(thin).mul(U.through).mul(clean), bleed = vec3(1.0, 0.30, 0.17).mul(col).mul(U.soft).mul(clean).mul(isHide.mul(0.7).add(0.3));
    // a shadow on pale skin is never grey: blood-warm light comes back from the skin round it and through the ear that throws it, and its border reddens before it darkens
    const underEar = vec3(0.40, 0.235, 0.175).mul(U.shade).mul(float(1.0).sub(smoothstep(0.45, 1.0, vec3(g.x.abs(), g.y, g.z).sub(U.shadeAt).length().div(U.shadeWide))));                    // (thin ears are lamp shades: what lies under them is lit through them, rose)
    m.receivedShadowNode = (node) => { const s = vec3(node).clamp(0.0, 1.0), edge = mix(s, vec3(s.x.pow(0.60), s.y.pow(0.94), s.z.pow(1.06)), clean.mul(U.soft)); return edge.add(edge.oneMinus().mul(vec3(0.230, 0.092, 0.048).mul(U.glow).add(underEar)).mul(clean)); };
    const along = n.dot(positionViewDirection).clamp(0.0, 1.0).oneMinus().pow(3.0).mul(much.clamp(0.0, 1.0)).mul(isHide).mul(float(1.0).sub(M)).mul(U.fuzz), down = mix(U.pale, U.hair, P).mul(along);
    const base = m.setupLightingModel.bind(m);
    m.setupLightingModel = (builder) => {
        const model = base(builder), direct = model.direct.bind(model);
        model.direct = (args, b) => {
            direct(args, b);
            const nl = n.dot(args.lightDirection), back = nl.negate().add(0.12).div(1.12).clamp(0.0, 1.0), ahead = positionViewDirection.negate().dot(args.lightDirection).clamp(0.0, 1.0).pow(4.0).mul(0.8).add(0.85), wrapped = nl.add(0.30).div(1.30).clamp(0.0, 1.0).pow(2.0).sub(nl.clamp(0.0, 1.0)).max(0.0);
            args.reflectedLight.directDiffuse.addAssign(args.lightColor.mul(through.mul(back.mul(ahead)).add(bleed.mul(wrapped))).mul(1.0 / Math.PI));
            args.reflectedLight.directDiffuse.addAssign(args.lightColor.mul(down).mul(nl.mul(0.5).add(0.5).clamp(0.0, 1.0).add(ahead.sub(0.85).mul(1.2))).mul(1.0 / Math.PI));                    // (hair lies on the skin like down: seen along it, one looks through many hairs at once, and those let the light through)
        };
        const ind = model.indirectDiffuse.bind(model);
        model.indirectDiffuse = (b) => {
            ind(b);
            b.context.reflectedLight.indirectDiffuse.mulAssign(along.mul(0.45).add(1.0));
            if (live) b.context.reflectedLight.indirectDiffuse.mulAssign(mix(vec3(1.0), shut, live));                    // (the occlusion that follows takes all three alike: its red is given back)
            const env = builder.environmentNode;
            if (env) { const back = normalWorld.negate(); b.context.reflectedLight.indirectDiffuse.addAssign(env.context({ getUV: () => back, getTextureLevel: () => float(1.0) }).mul(Math.PI).mul(materialEnvIntensity ?? 1.0).mul(through).mul(float(0.35).add(n.dot(positionViewDirection).clamp(0.0, 1.0).oneMinus().pow(3.0).mul(0.9))).mul(1.0 / Math.PI)); }
        };
        return model;
    };
    m.name = (src.name || 'hide') + '_bristled'; m.userData = src.userData;
    return m;
}

// THE STANDING BRISTLES: cards (crest, back, ears' hem, chin, tail, lashes) in the colours of the skin they grow from (_ROOT: its place on the animal as she was built). Close by a clean cut-out, its edge one pixel soft. Where a hair is thinner than a pixel no cut
// is right (it breaks into dots or vanishes): there a pixel is hair as often as hair covers it, by a pattern that changes with every picture: the temporal filter, or the mean of a still, makes the fine veil of it that an eye sees. They throw no shadow of their own
export function bristleCards(src, U) {
    const { texture, uv, float, vec2, fwidth, max, log2, mix, attribute, smoothstep, screenCoordinate } = THREE, T = THREE.TSL || THREE, map = src.map;
    map.anisotropy = 8; map.colorSpace = THREE.NoColorSpace; map.needsUpdate = true;                                       // (its red is a hair's own shade, two thirds of it: no colour)
    const m = new THREE.MeshPhysicalNodeMaterial({ metalness: 0.0, side: THREE.DoubleSide, alphaTest: 0.5 }), size = vec2(map.image.width, map.image.height), px = uv().mul(size), rate = max(T.dFdx(px).dot(T.dFdx(px)), T.dFdy(px).dot(T.dFdy(px))), mip = log2(rate.max(1.0)).mul(0.5), q = texture(map);
    const root = T.varying(attribute('_root', 'vec4')), P = dark(root.xyz, float(0.0), U), M = muddy(root.xyz, float(0.0), U), lies = U.lying.value > 0 ? smoothstep(float(-2.5), float(-1.5), root.w).oneMinus() : null, rw = lies ? root.w.add(lies.mul(4.0)) : root.w, lash = rw.max(0.0);                     // (w: how dark this hair is whatever the coat: a pale pig's lashes are pale, 0; below 0: one of the fringe, in the fringe's own colour)
    const c = mix(mix(mix(U.pale, U.hair, max(P, lash)), U.fringe, rw.negate().max(0.0)).mul(q.rgb.mul(1.5)), U.mudColour, M.mul(0.75));
    m.colorNode = c; m.roughnessNode = float(0.70);
    m.setupSpecular = function () {                                                                                            // (a whole side of a mane wears one normal: with a full gloss the sun lies on it as a grey patch)
        T.ior.assign(float(1.45)); T.specularColor.assign(THREE.vec3(0.012)); T.specularColorBlended.assign(mix(T.specularColor, T.diffuseColor.rgb, T.metalness)); T.specularF90.assign(float(0.30));
    };
    m.normalNode = THREE.normalViewGeometry.normalize();                                                                       // (the skin's normal under it on both of its sides: three would turn it round on the back and light it from behind)
    m.receivedShadowPositionNode = THREE.positionWorld.add(THREE.normalWorldGeometry.mul(U.shadowLift.mul(1.6)));
    const at = screenCoordinate.xy.floor().add(float((T.frameId ?? THREE.frameId).mod(64)).mul(5.588238)), grain = at.dot(vec2(0.06711056, 0.00583715)).fract().mul(52.9829189).fract();
    m.opacityNode = mix(q.a.sub(0.42).div(max(fwidth(q.a), float(0.08))).add(0.5), (lies ? q.a.mul(U.veil).mul(smoothstep(float(0.5), float(1.7), mip).mul(lies).mul(U.lying).oneMinus()) : q.a.mul(U.veil)).sub(grain).add(0.5), smoothstep(float(0.0), float(1.1), mip)).clamp(0.0, 1.0);
    // a card is lit as the skin under it (its normal is the skin's), and the sun comes through single hairs
    const base = m.setupLightingModel.bind(m);
    m.setupLightingModel = (builder) => {
        const model = base(builder), direct = model.direct.bind(model);
        model.direct = (args, b) => { direct(args, b); const against = positionAgainst(args); args.reflectedLight.directDiffuse.addAssign(args.lightColor.mul(c).mul(against).mul(0.55 / Math.PI)); };
        if (U.clear.value > 0) {                                                                                           // (a thin pale hair shows what lies behind it as well as what lies before it; an animal without this number gets none of its code)
            const plain = model.direct, ind = model.indirectDiffuse.bind(model);
            model.direct = (args, b) => { plain(args, b); args.reflectedLight.directDiffuse.addAssign(args.lightColor.mul(c).mul(U.clear).mul(0.20 / Math.PI)); };
            model.indirectDiffuse = (b) => {
                ind(b);
                const env = builder.environmentNode;
                if (env) { const on = THREE.positionWorld.sub(THREE.cameraPosition).normalize(); b.context.reflectedLight.indirectDiffuse.addAssign(env.context({ getUV: () => on, getTextureLevel: () => float(0.7) }).mul(THREE.materialEnvIntensity ?? 1.0).mul(c).mul(U.clear).mul(0.55)); }
            };
        }
        return model;
    };
    m.name = src.name; m.userData = src.userData;
    return m;
}
const positionAgainst = (args) => THREE.positionViewDirection.negate().dot(args.lightDirection).clamp(0.0, 1.0).pow(6.0);

// dress a mesh whose material carries the key (bestiary.js's walk over the meshes, before every family's own route)
export function dressBristled(o, U) {
    const cards = o.material.userData.bestiary === 'bristle_cards';
    if (!o.userData.bristled) { o.material = cards ? bristleCards(o.material, U) : bristledMaterial(o.material, U); o.userData.bristled = true; }
    o.castShadow = !cards; o.receiveShadow = true;
    o.frustumCulled = false;
}
