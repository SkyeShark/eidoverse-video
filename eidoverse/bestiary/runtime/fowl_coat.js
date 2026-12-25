// fowl_coat.js: A FOWL'S FLESH, AND ALL HER PLUMAGES OVER ONE PAIR OF PAGES. For a glb whose plumage materials carry `fowl` in their extras (chicken: hen, rooster, chick); called after plumage.js has dressed the mesh.
//   create({ species: 'chicken_hen', plumage: 'white' })      'brown' (as painted) | 'white' | 'black' | 'barred' | 'buff' | 'silver' | 'speckled' | 'red_rooster' | 'golden_rooster' | 'white_rooster'; or a row of your own (see PLUMAGES)
//   create({ .., legs: 'yellow' | 'white' | 'slate' | 'willow' | [r, g, b], lobes: 'red' | 'white' | [r, g, b] })            c.plumage('black') changes a living one between two pictures
// THE FLESH: comb, wattles, lobes and the naked face are skin over blood: they shine as skin does, and where they are thin the sun comes through them red (page blue: under a half: how much light a feather lets through; a half and more: bare; from a half to one: how thin the flesh is).
// A PLUMAGE IS A ROW OF NUMBERS: every point says to which region it belongs (TEXCOORD_1 x: the number of the region, its rest a number of the feather's own) and how many mm it lies from its feather's tip (y). The painted brown is read as light and shade only (extras.fowl.regions: how
// dark, how middling, how bright the painted feathers of a region are) and that becomes dark, middle and pale of the row; bars are drawn across every feather by its own millimetres, so they are sharp at any distance; black feathers throw back green. Nothing is added when she wears the brown one.
const THREE = globalThis.THREE;
export const REGIONS = ['bare', 'head', 'neck', 'breast', 'belly', 'under', 'bow', 'back', 'saddle', 'rump', 'bar', 'second', 'primary', 'tail'];

// dark, mid, pale: sRGB 0 .. 1 (shade and marks, the ground, rims and shafts). bars: { col, step (mm), wide (share), k }; gloss: [amount, r, g, b straight on, r, g, b at a flat angle]; keep: how much of the painted light and shade stays on top
const BLACK = { dark: [0.030, 0.030, 0.034], mid: [0.060, 0.058, 0.062], pale: [0.105, 0.100, 0.100], gloss: [1.0, 0.030, 0.120, 0.060, 0.110, 0.060, 0.120], keep: 0.35 };
const DUSK = { dark: [0.055, 0.050, 0.050], mid: [0.105, 0.095, 0.092], pale: [0.180, 0.165, 0.155], gloss: [0.25, 0.030, 0.090, 0.050, 0.070, 0.050, 0.080], keep: 0.35 };
const GOLD = { dark: [0.420, 0.150, 0.040], mid: [0.830, 0.430, 0.090], pale: [0.960, 0.680, 0.240], gloss: [0.35, 0.100, 0.055, 0.020, 0.130, 0.070, 0.020], keep: 0.5 };
const MAHOGANY = { dark: [0.180, 0.050, 0.028], mid: [0.400, 0.110, 0.048], pale: [0.580, 0.210, 0.085], gloss: [0.40, 0.080, 0.030, 0.025, 0.090, 0.030, 0.050], keep: 0.5 };
export const PLUMAGES = {
    brown: null,
    white: { all: { dark: [0.690, 0.665, 0.625], mid: [0.895, 0.880, 0.845], pale: [0.965, 0.958, 0.940], keep: 0.30 }, neck: { dark: [0.740, 0.700, 0.630], mid: [0.905, 0.885, 0.835], pale: [0.970, 0.955, 0.925], keep: 0.30 }, legs: 'yellow' },
    black: { all: BLACK, belly: DUSK, under: DUSK, legs: 'slate' },
    buff: { all: { dark: [0.600, 0.340, 0.130], mid: [0.830, 0.570, 0.280], pale: [0.930, 0.740, 0.460], keep: 0.45 }, neck: { dark: [0.620, 0.310, 0.090], mid: [0.850, 0.530, 0.190], pale: [0.940, 0.690, 0.330], gloss: [0.2, 0.08, 0.05, 0.02, 0.10, 0.06, 0.02], keep: 0.45 }, belly: { dark: [0.690, 0.460, 0.240], mid: [0.880, 0.680, 0.430], pale: [0.950, 0.810, 0.600], keep: 0.4 }, legs: 'white' },
    barred: { all: { dark: [0.085, 0.088, 0.098], mid: [0.150, 0.153, 0.165], pale: [0.230, 0.232, 0.245], bars: { col: [0.660, 0.668, 0.672], step: 13.0, wide: 0.46, k: 0.88 }, keep: 0.45 }, head: { bars: { step: 5.2, wide: 0.50 } }, neck: { bars: { step: 8.6, wide: 0.50 } }, belly: { dark: [0.190, 0.192, 0.200], mid: [0.270, 0.272, 0.280], pale: [0.360, 0.360, 0.365], bars: { col: [0.610, 0.612, 0.612], step: 14.5, wide: 0.44, k: 0.66 } },
        back: { bars: { step: 13.0 } }, saddle: { bars: { step: 13.5 } }, rump: { bars: { step: 15 } }, second: { bars: { step: 17 } }, primary: { bars: { step: 18 } }, tail: { bars: { step: 21, wide: 0.42 } }, under: { dark: [0.300, 0.300, 0.310], mid: [0.400, 0.400, 0.405], pale: [0.500, 0.500, 0.500], bars: { k: 0.5 } }, legs: 'yellow' },
    silver: { all: { ...BLACK, gloss: [0.6, 0.03, 0.10, 0.05, 0.09, 0.05, 0.10] }, head: { dark: [0.660, 0.640, 0.600], mid: [0.880, 0.870, 0.840], pale: [0.960, 0.955, 0.940], keep: 0.3 }, neck: { dark: [0.070, 0.070, 0.075], mid: [0.760, 0.750, 0.720], pale: [0.965, 0.960, 0.945], keep: 0.35 }, belly: DUSK, legs: 'white' },
    speckled: { all: { dark: [0.100, 0.045, 0.028], mid: [0.330, 0.140, 0.065], pale: [0.830, 0.780, 0.700], keep: 0.55 }, belly: { dark: [0.330, 0.170, 0.095], mid: [0.520, 0.310, 0.190], pale: [0.800, 0.690, 0.560], keep: 0.5 }, tail: BLACK, primary: DUSK, legs: 'white' },
    red_rooster: { all: BLACK, head: { ...GOLD, dark: [0.360, 0.110, 0.030], mid: [0.720, 0.300, 0.060], pale: [0.880, 0.500, 0.140] }, neck: GOLD, saddle: { ...GOLD, dark: [0.360, 0.100, 0.030], mid: [0.740, 0.310, 0.060], pale: [0.930, 0.580, 0.170] }, back: MAHOGANY, bow: MAHOGANY, bar: BLACK, second: { dark: [0.260, 0.090, 0.040], mid: [0.500, 0.220, 0.085], pale: [0.680, 0.370, 0.170], keep: 0.5 }, belly: DUSK, under: DUSK, legs: 'yellow' },
    golden_rooster: { all: BLACK, head: GOLD, neck: { ...GOLD, dark: [0.560, 0.270, 0.080], mid: [0.900, 0.580, 0.190], pale: [0.985, 0.800, 0.400] }, saddle: { ...GOLD, dark: [0.500, 0.200, 0.060], mid: [0.870, 0.480, 0.130], pale: [0.970, 0.720, 0.300] }, back: { ...MAHOGANY, mid: [0.560, 0.200, 0.060] }, bow: { ...MAHOGANY, mid: [0.500, 0.170, 0.055] }, second: { dark: [0.560, 0.380, 0.200], mid: [0.800, 0.630, 0.410], pale: [0.920, 0.800, 0.610], keep: 0.5 }, belly: DUSK, under: DUSK, legs: 'yellow' },
    // chicks in their down
    yellow_chick: { all: { dark: [0.800, 0.600, 0.260], mid: [0.930, 0.770, 0.380], pale: [0.985, 0.900, 0.600], keep: 0.4 }, head: { dark: [0.820, 0.600, 0.240], mid: [0.940, 0.760, 0.340], pale: [0.985, 0.890, 0.560], keep: 0.4 }, belly: { dark: [0.860, 0.690, 0.360], mid: [0.955, 0.840, 0.520], pale: [0.990, 0.940, 0.720], keep: 0.4 } },
    black_chick: { all: { dark: [0.070, 0.062, 0.060], mid: [0.120, 0.108, 0.102], pale: [0.210, 0.190, 0.175], keep: 0.4 }, belly: { dark: [0.560, 0.520, 0.420], mid: [0.780, 0.740, 0.630], pale: [0.900, 0.870, 0.770], keep: 0.4 }, legs: 'slate' },
    white_rooster: { all: { dark: [0.690, 0.665, 0.625], mid: [0.895, 0.880, 0.845], pale: [0.965, 0.958, 0.940], keep: 0.30 }, neck: { dark: [0.760, 0.690, 0.560], mid: [0.930, 0.890, 0.790], pale: [0.985, 0.960, 0.890], keep: 0.30 }, legs: 'yellow' },
};
export const LEGS = { yellow: null, white: [0.850, 0.760, 0.680], slate: [0.330, 0.350, 0.380], willow: [0.480, 0.500, 0.330] }, LOBES = { red: null, white: [0.930, 0.900, 0.850] };
const lin = (c) => c.map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)), V4 = (a, b, c, d) => new THREE.Vector4(a, b, c, d);

// the row of every region as five times four numbers: dark + lo, mid + middle, pale + hi, bars' colour + strength, step wide gloss keep; and the two gloss colours
function table(P, regions) {
    const A = [], G = [], base = P.all || {};
    REGIONS.forEach((n, r) => {
        const o = P[n] || {}, q = { ...base, ...o, bars: { ...(base.bars || {}), ...(o.bars || {}) } }, [lo, mi, hi] = regions[r] || [0.02, 0.1, 0.3], g = q.gloss || [0, 0.04, 0.04, 0.04, 0.04, 0.04, 0.04], d = lin(q.dark || [0.2, 0.2, 0.2]), m = lin(q.mid || [0.5, 0.5, 0.5]), p = lin(q.pale || [0.8, 0.8, 0.8]), b = lin(q.bars.col || [1, 1, 1]);
        A.push(V4(...d, lo), V4(...m, mi), V4(...p, hi), V4(...b, q.bars.col ? q.bars.k ?? 1 : 0), V4(q.bars.step ?? 8, q.bars.wide ?? 0.5, g[0], q.keep ?? 0.4));
        G.push(V4(g[1], g[2], g[3], 0), V4(g[4], g[5], g[6], 0));
    });
    return { A, G };
}

export function dressFowl(o, U, opts = {}) {
    const m = o.material, x = m?.userData || {}, F = x.fowl;
    if (!F || o.userData.fowl) return;
    o.userData.fowl = true;
    const T = THREE, { uv, texture, attribute, float, int, vec2, vec3, vec4, mix, smoothstep, clamp, max, min, dot, pow, normalize, normalViewGeometry, positionViewDirection, cameraViewMatrix, positionWorld, frontFacing, select, abs, sin, fract, floor, faceDirection, diffuseColor, normalView, specularColor, specularColorBlended, specularF90 } = T;
    const plume = x.part === 'plume', under = x.under ?? 0, u0 = uv(), at = plume && under ? vec2(u0.x, u0.y.add(select(frontFacing.not().and(u0.y.lessThan(under)), float(under), float(0)))) : u0;
    const c = texture(m.map, at), page = texture(m.roughnessMap, at), M = attribute('uv1', 'vec2'), tone = o.geometry.hasAttribute('color') ? attribute('color', 'vec3') : vec3(1);
    const bare = plume ? float(0) : smoothstep(0.38, 0.47, page.b), thin = plume ? page.b : clamp(page.b.sub(0.5).mul(2), 0, 1);
    const S = (U.fowl ??= { ramp: null, gloss: null, legs: T.uniform(new T.Vector4(0, 0, 0, 0)), lobes: T.uniform(new T.Vector4(0, 0, 0, 0)), on: T.uniform(0) });
    const name = opts.plumage ?? null, P = typeof name === 'string' ? PLUMAGES[name] : name;
    if (typeof name === 'string' && !(name in PLUMAGES)) throw new Error(`[fowl_coat] no plumage '${name}' (have: ${Object.keys(PLUMAGES).join(', ')})`);
    // ---- another plumage: only then is anything added
    let rgb = c.rgb, gl = null, sheen = null;
    const row = (k, r) => S.ramp.element(int(r).mul(5).add(k));
    if (P || opts.plumages) {
        const Q = table(P || PLUMAGES.white, F.regions);
        S.ramp ??= T.uniformArray(Q.A, 'vec4'); S.gloss ??= T.uniformArray(Q.G, 'vec4'); S.on.value = P ? 1 : 0; S.regions = F.regions;
        const r0 = clamp(floor(M.x.add(0.0005)), 0, 13), own = fract(M.x.add(0.0005)).div(0.9), r1 = min(r0.add(1), 13), skin = plume ? float(0) : fract(M.x), lum = dot(c.rgb, vec3(0.30, 0.55, 0.15));
        const one = (r) => {
            const d = row(0, r), mi = row(1, r), p = row(2, r), b = row(3, r), n = row(4, r), t0 = clamp(lum.sub(d.w).div(max(mi.w.sub(d.w), 1e-3)), 0, 1), t1 = clamp(lum.sub(mi.w).div(max(p.w.sub(mi.w), 1e-3)), 0, 1);
            const col = mix(mix(d.rgb, mi.rgb, t0), p.rgb, t1);
            // the bars: broad bands that run on from feather to feather (the mm are counted along the body), on every feather bowed a little to its tip and a little out of step
            const xx = plume ? fract(at.x.div(x.small?.[1] ?? 0.09)).sub(0.5).mul(2) : sin(at.x.mul(210)).mul(0.6), y = M.y.add(plume ? xx.mul(xx).mul(2.4).add(own.sub(0.5).mul(n.x).mul(0.26)) : xx.add(sin(at.x.mul(61).add(at.y.mul(90))).mul(1.1)));
            const f = abs(fract(y.div(n.x)).sub(0.5)).mul(2), k = smoothstep(n.y.add(0.14), n.y.sub(0.14), f).mul(b.w);
            return { col: mix(col, b.rgb.mul(mix(float(0.72), float(1.08), t0)), k), gloss: n.z, keep: n.w, g: [S.gloss.element(int(r).mul(2)), S.gloss.element(int(r).mul(2).add(1))] };
        };
        const a = one(r0);
        let col = a.col, amount = a.gloss, near = a.g[0].rgb, far = a.g[1].rgb;
        if (!plume) { const b = one(r1); col = mix(a.col, b.col, skin); amount = mix(a.gloss, b.gloss, skin); near = mix(near, b.g[0].rgb, skin); far = mix(far, b.g[1].rgb, skin); }
        const feathered = smoothstep(0.6, 0.95, M.x).mul(float(1).sub(bare)).mul(S.on);
        if (plume && F.tinted) col = col.mul(clamp(dot(tone, vec3(0.30, 0.55, 0.15)).mul(3.2), 0.35, 1.25)).div(max(tone, vec3(0.02)));                     // (a chick: its colours stand in the points' tones; another plumage keeps only their light and shade)
        rgb = mix(rgb, col, feathered); gl = amount.mul(feathered); sheen = [near, far];
    }
    if (!plume) {                                                                              // legs and lobes in another colour: the painted light and shade over it (their number of the region: a quarter, a half)
        const lum = dot(c.rgb, vec3(0.30, 0.55, 0.15)), leg = smoothstep(0.15, 0.20, M.x).mul(smoothstep(0.35, 0.30, M.x)), lob = smoothstep(0.40, 0.45, M.x).mul(smoothstep(0.60, 0.55, M.x));
        rgb = mix(rgb, S.legs.rgb.mul(lum.div(0.36)), leg.mul(S.legs.w)); rgb = mix(rgb, S.lobes.rgb.mul(clamp(lum.div(0.11), 0.4, 1.15)), lob.mul(S.lobes.w));
    }
    if (plume && under) {                                                                      // (a small feather from behind: its pale under side, in the plumage's own colour)
        const back = frontFacing.not().and(u0.y.greaterThanEqual(2 * under));
        rgb = select(back, rgb.mul(0.45).add(vec3(0.10, 0.085, 0.07)), rgb);
    }
    m.colorNode = vec4(rgb, plume ? c.a : float(1));
    // ---- light through thin things
    // (cards of down, a few threads each: neither side is a back; both have the light of the skin they stand on, else every second one stood dark in the coat; a thread's edge is soft where the picture is drawn with several samples a point)
    const loose = plume && !!F.down; if (loose) { m.normalNode = normalize(normalViewGeometry); m.alphaToCoverage = true; }
    const L = normalize(cameraViewMatrix.mul(vec4(U.sun, 0)).xyz), Ng = normalize(normalViewGeometry).mul(plume && !loose ? faceDirection : float(1)), V = positionViewDirection, behind = max(dot(Ng, L).negate(), 0), k = rgb.mul(tone);
    // A CHICK'S DOWN IS OPEN: one looks into it: at the outline and against the sun the light comes through its outer centimetre, pale and golden
    const rim = () => { const edge = pow(float(1).sub(clamp(dot(Ng, V), 0, 1)), 2.4), against = pow(max(dot(V, L).negate(), 0), 2); return k.add(vec3(0.10, 0.065, 0.022)).mul(U.sunColor).mul(edge).mul(against.mul(1.5).add(behind.mul(0.30)).add(0.10)).mul(U.downRim ??= T.uniform(opts.downRim ?? 0.55)); };
    if (plume) {
        const open = k.mul(k).mul(1.15).add(k.mul(0.12)).mul(U.sunColor).mul(behind.add(0.28)).mul(thin).mul(U.air).mul(U.glow);
        const down = k.mul(k).mul(1.2).add(k.mul(0.16)).mul(U.sunColor).mul(behind.mul(0.85).add(0.03)).mul(thin).mul(float(1).sub(U.air)).mul(U.fowlGlow ??= T.uniform(opts.downGlow ?? 0.42));
        m.emissiveNode = open.add(down);
        if (F.tinted) m.emissiveNode = m.emissiveNode.add(rim());
    } else {
        const flesh = bare.mul(thin), red = k.mul(vec3(1.25, 0.62, 0.50)), wrap = smoothstep(-0.55, 0.35, dot(Ng, L)).mul(smoothstep(0.75, 0.05, dot(Ng, L)));
        const toward = pow(max(dot(V, L).negate(), 0), 3);
        const flush = red.mul(U.sunColor).mul(flesh).mul(behind.mul(toward.mul(0.9).add(0.30)).add(wrap.mul(0.10))).mul(page.r).mul(U.fleshGlow ??= T.uniform(opts.fleshGlow ?? 0.40));
        // (a chick's skin lies under open down: in the shade it glows as the tufts over it do, else they stand on it as pale patches)
        const under_ = () => k.mul(k).mul(1.2).add(k.mul(0.16)).mul(U.sunColor).mul(behind.mul(0.85).add(0.03)).mul(0.6).mul(U.fowlGlow ??= T.uniform(opts.downGlow ?? 0.42));
        m.emissiveNode = F.tinted ? flush.add(rim().add(under_()).mul(float(1).sub(bare))) : flush;
    }
    // ---- barbs scatter, skin and horn shine; black barbs throw back green
    m.setupSpecular = () => {
        let f0 = plume ? vec3(0.022) : vec3(mix(float(0.022), float(0.042), bare)), f9 = plume ? float(0.12) : mix(float(0.12), float(0.85), bare);          // (a blend of nothing but constants is no valid WGSL for the engine's compiler)
        if (gl) { const nv = clamp(dot(normalView, positionViewDirection), 0, 1), dark = smoothstep(0.10, 0.012, dot(diffuseColor.rgb, vec3(0.30, 0.55, 0.15))), a = gl.mul(sheen[0] ? mix(float(0.35), float(1), dark) : float(1)); f0 = mix(f0, mix(sheen[1], sheen[0], smoothstep(0.30, 0.80, nv)), clamp(a, 0, 1)); f9 = mix(f9, float(0.42), clamp(a, 0, 1)); }
        specularColor.assign(f0); specularColorBlended?.assign(f0); specularF90.assign(f9);
    };
    m.roughnessNode = gl ? mix(page.g, float(0.34), clamp(gl, 0, 1).mul(0.7)) : page.g;
    // ---- a layer of feathers throws no hard edge on the next one; what stands off the skin of the head does
    o.material.receivedShadowPositionNode = positionWorld.add(vec3(U.sun).mul(plume ? select(u0.y.lessThan(2 * under), float(0.006), float(0.013)) : mix(float(0.012), float(0.0022), bare)));
    S.set ??= (q = {}) => {
        const p = typeof q.plumage === 'string' ? PLUMAGES[q.plumage] : q.plumage, tint = (v, all, was) => { const w = v ?? was, col = typeof w === 'string' ? all[w] : w; return col ? V4(...lin(col), 1) : V4(0, 0, 0, 0); };
        if (q.plumage !== undefined) { if (p && !S.ramp) throw new Error("[fowl_coat] create({ plumages: true }) to change a living one's plumage"); S.on.value = p ? 1 : 0; if (p) { const Q = table(p, S.regions); S.ramp.array = Q.A; S.gloss.array = Q.G; } }
        S.legs.value.copy(tint(q.legs, LEGS, p?.legs)); S.lobes.value.copy(tint(q.lobes, LOBES, p?.lobes));
    };
    S.set({ plumage: undefined, legs: opts.legs ?? P?.legs, lobes: opts.lobes ?? P?.lobes });
}
