export const THREADS = { path: 'work/bestiary/human_creator/cl_verdigris/assets/verdigris_matter.png', metres: 1 };

const FIELD = { ripstop: [0, 0, 18, 0.530, 0.509, 0.343], neoprene: [1, 0, 12, 0.826, 0.499, 0.515], twill: [2, 0, 16.8, 0.662, 0.494, 0.490], dotted: [3, 0, 16.8, 0.590, 0.303, 0.524], rib: [0, 1, 12.8, 0.709, 0.522, 0.588], webbing: [1, 1, 12.8, 0.725, 0.520, 0.392], leather: [2, 1, 48, 0.661, 0.503, 0.209], lining: [3, 1, 20, 0.684, 0.040, 0.451], tarpaulin: [0, 2, 22, 0.661, 0.502, 0.104], canvas: [1, 2, 16, 0.648, 0.491, 0.467], metal: [2, 2, 32, 0.640, 0.006, 0.028], rubber: [3, 2, 24, 0.608, 0.499, 0.167] };

const STRIP = [[0, 1, 0, 0, 3, 0], [1592, 24, 0.80, 1.0, 3, 2.1], [1676, 26, 0.38, 0.66, 3, 0.92], [1732, 34, 0.22, 0.82, 3, 0.70], [1732, 34, 1.5, 1.0, 6, 0.70], [1832, 19, 2.6, 0.30, 4, 3.55], [1936, 26, 0.70, 1.0, 3, 1.07], [2008, 20, 1.0, 0.8, 2, 1.9]];

const RAIN = [[16.197, 5.81, 0.44], [39.662, 14.403, 0.12], [7.253, 17.367, 0.70]];
const COPPER = { dull: [0.235, 0.098, 0.052], bright: [0.86, 0.50, 0.335] }, GREEN = 0x5e9c8a;

const M = (o) => ({ field: 'ripstop', scale: 1, turn: 0, colour: 0xffffff, dye: 0, rough: [0.8, 0.8], f0: 0.03, f90: 0.2, metal: 0, weave: 1, shade: 0.3, depth: 0.4, worn: [1.5, 0.02, 0.02, 0.02], raw: 0x9a988f, rawly: 0, fuzz: 0, second: null, afar: 1, polish: 0, flat: 0, soft: 0, ...o });
const RIP = { field: 'ripstop', dye: 1, rough: [0.72, 0.56], f0: 0.021, f90: 0.18, weave: 0.80, shade: 0.30, depth: 0.42, worn: [1.5, 0.017, 0.018, 0.0195], raw: 0x8a8a85, rawly: 0.5 };
export const MATTER = {
    offcut: M({ ...RIP, dye: 0, colour: 0x15181b }),
    ripstop: M(RIP), unfaded: M({ ...RIP, colour: 0xd2d0cc, rawly: 0.1 }),
    tarpaulin: M({ field: 'tarpaulin', colour: 0x1d1d1d, rough: [0.68, 0.58], f0: 0.024, f90: 0.24, shade: 0.9, depth: 0.12, worn: [1.35, 0.030, 0.029, 0.027], raw: 0x8b8880, rawly: 0.5 }),
    paint: M({ field: 'tarpaulin', colour: 0x5f615b, rough: [0.80, 0.70], f0: 0.032, f90: 0.25, shade: 0.7, depth: 0.16, worn: [0.8, 0.0, 0.0, 0.0] }),
    neoprene: M({ field: 'neoprene', colour: 0x17191b, rough: [0.86, 0.76], f0: 0.016, f90: 0.07, shade: 0.25, depth: 0.55, fuzz: 0.04, worn: [1.5, 0.014, 0.014, 0.014] }),

    lining: M({ field: 'lining', colour: 0x2f4a46, rough: [0.90, 0.84], f0: 0.015, f90: 0.07, shade: 0, depth: 0.45, afar: 0.6, mean: 0.10, second: { colour: [0.74, 0.405, 0.255], rough: 0.40, metal: 1, f0: 0.04, wide: 1.7 } }),
    twill: M({ field: 'twill', dye: 1, rough: [0.92, 0.85], f0: 0.022, f90: 0.09, shade: 0.46, depth: 0.46, fuzz: 0.05, worn: [1.45, 0.030, 0.029, 0.027] }),
    dotted: M({ field: 'dotted', dye: 1, colour: 0xb4b2ae, rough: [0.92, 0.86], f0: 0.017, f90: 0.07, shade: 0, depth: 0.40, second: { colour: 0x101214, rough: 0.48, metal: 0, f0: 0.04 }, worn: [1.35, 0.018, 0.018, 0.017] }),
    rib: M({ field: 'rib', dye: 1, rough: [0.96, 0.90], f0: 0.022, f90: 0.12, shade: 0.26, depth: 0.62, fuzz: 0.20, worn: [1.25, 0.012, 0.014, 0.014] }),
    webbing: M({ field: 'webbing', turn: 90, colour: 0x232527, rough: [0.84, 0.70], f0: 0.024, f90: 0.14, shade: 0.40, depth: 0.55, worn: [1.9, 0.050, 0.051, 0.052], raw: 0x77797a, rawly: 0.35 }),
    binding: M({ field: 'canvas', scale: 0.62, colour: 0x191a1c, rough: [0.88, 0.78], f0: 0.030, f90: 0.16, shade: 0.35, depth: 0.45, worn: [1.8, 0.034, 0.034, 0.034] }),
    elastic: M({ field: 'rib', scale: 1.1, colour: 0x1c1d1f, rough: [0.92, 0.84], f0: 0.026, f90: 0.12, shade: 0.2, depth: 0.6, fuzz: 0.06 }),
    canvas: M({ field: 'canvas', colour: 0x7b7466, rough: [0.94, 0.88], f0: 0.022, f90: 0.08, shade: 0.55, depth: 0.55, fuzz: 0.06, worn: [1.2, 0.03, 0.03, 0.028] }),
    leather: M({ field: 'leather', dye: 1, rough: [0.68, 0.50], f0: 0.030, f90: 0.36, shade: 0.4, depth: 0.50, worn: [1.7, 0.026, 0.020, 0.015], raw: 0x6e5f50, rawly: 0.30 }),
    edge: M({ field: 'leather', scale: 0.4, colour: 0x3b2d24, rough: [0.80, 0.66], f0: 0.036, f90: 0.3, depth: 0.3 }),
    rubber: M({ field: 'rubber', colour: 0x1b1b1c, rough: [0.74, 0.62], f0: 0.040, f90: 0.38, shade: 0.3, depth: 0.25, worn: [1.4, 0.034, 0.032, 0.029], raw: 0x6b655c, rawly: 0.35 }),
    tread: M({ field: 'rubber', colour: 0x171718, rough: [0.84, 0.76], f0: 0.036, f90: 0.24, shade: 0.4, depth: 0.3, worn: [1.3, 0.05, 0.046, 0.04] }),
    aluminium: M({ field: 'metal', colour: [0.315, 0.322, 0.330], rough: [0.46, 0.42], metal: 1, shade: 0, depth: 0.0, worn: [1.0, 0.36, 0.362, 0.364], second: { colour: [0.60, 0.605, 0.61], rough: 0.30, metal: 1, f0: 0.04 } }),
    copper: M({ field: 'metal', colour: COPPER.dull, rough: [0.42, 0.36], metal: 1, shade: 0, depth: 0.0, worn: [1.0, 0.62, 0.40, 0.28], second: { colour: COPPER.bright, rough: 0.28, metal: 1, f0: 0.04 } }),
    gasket: M({ field: 'rubber', colour: 0x111213, rough: [0.72, 0.60], f0: 0.040, f90: 0.4, shade: 0.2, depth: 0.2, worn: [1.4, 0.04, 0.04, 0.04] }),
    hole: M({ field: 'rubber', colour: 0x020202, rough: [1, 1], f0: 0.0, f90: 0.0, weave: 0, shade: 0, depth: 0 }),
    film: M({ field: 'canvas', scale: 0.5, colour: 0x0b0d0e, rough: [0.24, 0.24], f0: 0.040, f90: 0.75, weave: 0.10, shade: 0.4, depth: 0.5, worn: [1.0, 0.02, 0.02, 0.02] }),
};

export function regions({ page, tile, garment = {}, dye = 0x808080, name = 'regions', kit, main = 'ripstop', thread = 0x474c50, top = false, matters = {}, stout = 1, places = false }) {
    const T = globalThis.THREE, { texture, textureLoad, uv, vec2, vec3, vec4, float, int, ivec2, mix, step, floor, fract, uniform, uniformArray, normalMap, normalView, positionViewDirection, frontFacing, select, dFdx, dFdy, normalize, smoothstep, exp, sqrt, sin, positionView } = T;
    const MAT = { ...MATTER, ...Object.fromEntries(Object.entries(matters).map(([k, o]) => [k, { ...MATTER[k], ...o }])) };
    const lin = (c) => (Array.isArray(c) ? c : new T.Color(c).toArray()), list = [...(garment.matter ?? [[main, 0]])], boxes = Object.entries(garment.parts ?? {}).filter(([k, v]) => MAT[k.replace(/\.s$/, '')] && Array.isArray(v)).map(([k, v]) => { let i = list.findIndex(([n]) => n === k); if (i < 0) i = list.push([k, 0]) - 1; return [i, v]; });
    const unknown = list.find(([k]) => !MAT[k.replace(/\.s$/, '')]); if (unknown) throw new Error(`[Bestiary] human: human_cloth_regions.js knows no '${unknown[0]}' (has: ${Object.keys(MAT).join(', ')})`);

    const R = 9, rows = list.flatMap(([k, turn]) => { const m = MAT[k.replace(/\.s$/, '')], F = FIELD[m.field], s = m.second, a = ((turn ?? 0) + m.turn) / 57.29578, fine = k.endsWith('.s') ? garment.small ?? 1 : 1, V = (...x) => new T.Vector4(...x); return [
        V(...lin(m.colour), m.dye), V(...(s ? lin(s.colour) : [0, 0, 0]), s ? s.metal : 0), V(m.rough[0], m.rough[1], m.f0, m.f90), V(m.weave, m.shade, m.depth, s ? s.wide ?? 1 : 0),
        V(F[0] + 4 * F[1], fine / (F[2] * m.scale), Math.cos(a), Math.sin(a)), V(m.worn[1], m.worn[2], m.worn[3], m.worn[0]), V(m.metal, s ? s.rough : 0, m.fuzz, k === 'film' ? 1 : 0), V(...lin(m.raw), m.rawly), V(m.polish, m.flat, m.soft, /^(webbing|elastic|binding|edge|leather|rubber|tread|aluminium|copper|gasket|hole|film|tarpaulin|paint)/.test(k) ? 1 : 0), ]; }), means = list.map(([k]) => { const m = MAT[k.replace(/\.s$/, '')], F = FIELD[m.field]; return new T.Vector4(F[3], F[4] * (m.mean ?? m.afar), F[5], m.afar); });
    const U = { dye: uniform(new T.Color(dye)), light: uniform(new T.Color(garment.light || garment.display ? 0x9dffd8 : 0x000000)), time: uniform(0), nearer: uniform(0.005), open: uniform(new T.Vector4(0, 0, 0, 0)), folds: uniform(1), weave: uniform(1), rubbed: uniform(1), greened: uniform(1), thread: uniform(new T.Color(thread)), ...(top ? { thighs: [0, 1, 2, 3].map(() => uniform(new T.Vector4(0, 1, 0, 0))) } : {}) };
    const table = uniformArray(rows), mean = uniformArray(means), row = (i, k) => table.element(int(i.mul(R).add(k))), strips = uniformArray(STRIP.map((s) => new T.Vector4(s[0] / 2048, s[1] / 2048, s[2], s[3]))), reaches = uniformArray(STRIP.map((s) => new T.Vector4(s[4], s[5], 0, 0)));

    const st = uv(), P = garment.plan ?? { size: [1, 1], columns: 1, relief: 1 }, wide = (garment.page_m ?? 1) * 1000, sheet = vec2(wide, wide * P.size[1] / P.size[0]), mm = st.mul(sheet), dx = dFdx(st).mul(sheet).toVar(), dy = dFdy(st).mul(sheet).toVar(), px = sqrt(dx.dot(dx).max(dy.dot(dy))).max(1e-4).toVar();
    const p = texture(page, vec2(st.x, st.y.mul(P.relief))), marks = T.attribute('_pit', 'vec4'), lying = float(1).sub(kit.calm(U, marks).mul(0.85)), mark = marks.w.toVarying(), behind = step(1.5, mark), face = select(frontFacing, float(1), float(0));
    let A = float(0), B = float(0), share = float(1), line = null;
    if (garment.plan) {
        const size = vec2(...P.size), h = P.size[1] / P.columns, from = Math.round(P.relief * h * P.columns * (1 / (1 - P.relief)) * (1 - P.relief) + 0), top0 = Math.round((h * P.relief) / (1 - P.relief)), texel = wide / P.size[0];
        const q = st.mul(size).sub(0.5), n = step(0.5, fract(q)), way = vec2(1).sub(n.mul(2)), off = fract(q).sub(n).abs(), at0 = floor(q).add(n), u = off.x, v = off.y;
        const load = (a, b) => { const c = at0.add(way.mul(vec2(a, b))).clamp(vec2(0), size.sub(1)), col = P.columns > 1 ? floor(c.y.div(h)) : float(0), t = textureLoad(page, ivec2(int(c.x.add(col.mul(P.size[0])).add(0.25)), int(c.y.sub(col.mul(h)).add(top0 + 0.25)))).mul(255).add(0.5).floor().toVar(); const kind = floor(t.r.div(32)), low = floor(t.g.div(64)); return { r: t.r.sub(kind.mul(32)).toVar(), kind: kind.toVar(), far: t.g.sub(low.mul(64)).div(25).toVar(), along: t.b.mul(4).add(low).div(1024).toVar(), side: t.a.sub(128).div(127).toVar() }; };
        const c0 = load(0, 0), cx = load(1, 0), cy = load(0, 1), cd = load(1, 1), w0 = u.oneMinus().mul(v.oneMinus()), wx = u.mul(v.oneMinus()), wy = u.oneMinus().mul(v), wd = u.mul(v), same = (c) => select(c.r.sub(c0.r).abs().lessThan(0.5), float(1), float(-1));
        const sx = same(cx).toVar(), sy = same(cy).toVar(), sd = same(cd).toVar(), depth = c0.far.mul(w0).add(cx.far.mul(wx).mul(sx)).add(cy.far.mul(wy).mul(sy)).add(cd.far.mul(wd).mul(sd)), ox = wx.mul(sx.lessThan(0)), oy = wy.mul(sy.lessThan(0)), od = wd.mul(sd.lessThan(0));
        A = c0.r; B = select(ox.greaterThan(0).and(ox.greaterThanEqual(oy.max(od))), cx.r, select(oy.greaterThan(0).and(oy.greaterThanEqual(od)), cy.r, select(od.greaterThan(0), cd.r, c0.r))).toVar(); share = depth.mul(texel).div(px).add(0.5).clamp(0, 1).toVar();

        const k = c0.kind, reach = reaches.element(int(k)).x, step1 = float(1.7 * texel), a0 = c0.side.mul(reach), side = (c) => c.side.mul(reach), knows = (c) => select(c.kind.sub(k).abs().lessThan(0.5).and(side(c).sub(a0).abs().lessThan(step1)), float(1), float(0)).toVar(), kx = knows(cx), ky = knows(cy), kd = knows(cd), wrap = (d) => d.sub(floor(d.add(0.5)));
        const ax = mix(side(cd).sub(side(cy)).mul(kd.mul(ky)), side(cx).sub(a0), kx).toVar(), ay = mix(side(cd).sub(side(cx)).mul(kd.mul(kx)), side(cy).sub(a0), ky).toVar(), lx = mix(wrap(cd.along.sub(cy.along)).mul(kd.mul(ky)), wrap(cx.along.sub(c0.along)), kx), ly = mix(wrap(cd.along.sub(cx.along)).mul(kd.mul(kx)), wrap(cy.along.sub(c0.along)), ky);
        const a = a0.add(ax.mul(u)).add(ay.mul(v)).toVar(), l = c0.along.add(lx.mul(u)).add(ly.mul(v)).toVar(), g = vec2(ax, ay).mul(way), up = select(g.dot(g).greaterThan(1e-6), normalize(g.add(vec2(1e-7, 0))), vec2(1, 0)).toVar(); line = { kind: k, a, l, up, size, texel };
    }
    for (const [i, b] of boxes) { const inn = b.map(([a, c, d, e]) => step(a, st.x).mul(step(st.x, d)).mul(step(c, st.y)).mul(step(st.y, e))).reduce((x, y) => x.max(y)); A = mix(A, float(i), inn); B = mix(B, float(i), inn); if (line) line.kind = line.kind.mul(inn.oneMinus()); }
    A = A.toVar(); B = B.toVar(); const deep = places ? float(1).sub(marks.z.toVarying()).clamp(0, 2).toVar() : float(1);

    const rubbed = p.a.mul(2).oneMinus().clamp(0, 1).mul(U.rubbed).toVar(), green = p.a.mul(2).sub(1.012).clamp(0, 1).mul(U.greened).toVar(), sky = p.b, FIELDS = 2048;

    const look = (i) => {
        const c = row(i, 0), s = row(i, 1), q = row(i, 2), w = row(i, 3), f = row(i, 4), e = row(i, 5), x = row(i, 6), z = row(i, 7), y = row(i, 8), m = mean.element(int(i)), turn = (d) => vec2(d.x.mul(f.z).add(d.y.mul(f.w)), d.y.mul(f.z).sub(d.x.mul(f.w))), at = turn(mm).mul(f.y), row0 = floor(f.x.div(4)), cell = vec2(f.x.sub(row0.mul(4)), row0);
        const gx = turn(dx).mul(f.y.mul(448 / FIELDS)), gy = turn(dy).mul(f.y.mul(448 / FIELDS)), foot = sqrt(gx.dot(gx).max(gy.dot(gy))).mul(FIELDS), hold = float(24).div(foot.max(24)), k = texture(tile, cell.mul(512).add(32).add(fract(at).mul(448)).div(FIELDS)).grad(gx.mul(hold), gy.mul(hold)).toVar(), near = smoothstep(9, 26, foot).oneMinus().toVar();
        const t = k.xy.mul(2).sub(1), tz = float(1).sub(t.dot(t)).max(0.06).sqrt(), tilt = t.div(tz).mul(w.x).mul(near).mul(mix(deep, float(1), x.x)).mul(rubbed.mul(y.y).oneMinus()), high = mix(m.x, k.b, near).toVar(), four = mix(m.y, k.a.mul(mix(m.w, float(1), smoothstep(3, 9, foot).oneMinus())), near).toVar(), plain = w.w.min(1).oneMinus(), second = four.mul(w.w).clamp(0, 1).toVar(), shade = four.sub(m.y).mul(2).mul(w.y).mul(plain);
        const base = mix(c.rgb, c.rgb.mul(U.dye), c.a), body = base.mul(shade.add(1).max(0.2)).mul(mix(w.z.oneMinus(), float(1), high)), touched = smoothstep(rubbed.mul(1.25).oneMinus(), rubbed.mul(1.25).oneMinus().add(0.45), high).mul(rubbed.mul(1.7).min(1)).toVar(), polished = smoothstep(0.22, 0.86, rubbed.add(high.sub(0.5).mul(0.22))), through = smoothstep(0.74, 0.97, rubbed).mul(z.a), gentle = smoothstep(0.04, 1.0, rubbed.add(high.sub(m.x).mul(0.5).mul(rubbed.mul(4).min(1)))), hit = mix(mix(touched, gentle, y.z), polished, x.x).toVar();
        const colour = mix(mix(body, body.mul(e.a).add(e.rgb), hit), z.rgb, through.mul(high.mul(0.5).add(0.5))), seen = mix(colour, mix(s.rgb, s.rgb.mul(e.a).add(e.rgb.mul(c.a.oneMinus())), hit.mul(0.6)), second), rough = mix(mix(q.x, q.y, high), x.y, second).add(near.oneMinus().mul(m.z).mul(0.10)).sub(hit.mul(x.x).mul(0.12)).add(rubbed.mul(y.x)), metal = mix(x.x, s.a, second);
        return { colour: seen, tilt: vec2(tilt.x.mul(f.z).sub(tilt.y.mul(f.w)), tilt.x.mul(f.w).add(tilt.y.mul(f.z))), rough, metal, f0: mix(q.z, float(0.036), second.mul(s.a.oneMinus())), f90: mix(q.w, float(0.40), second.mul(s.a.oneMinus())), high, fuzz: x.z, film: x.w, hit, near, thirst: high.mul(0.40).add(four.sub(m.y).mul(1.9).mul(plain)).add(0.06) };
    };
    const a = look(A), b = look(B), both = (k) => mix(b[k], a[k], share); let colour = both('colour').toVar(), tilt = both('tilt').toVar(), rough = both('rough').toVar(), metal = both('metal').toVar(), f0 = both('f0').toVar(), f90 = both('f90').toVar(), fuzz = both('fuzz').toVar(), high = both('high').toVar(), glow = vec3(0), open = float(1);

    const strong = U.light.r.max(U.light.g).max(U.light.b), core = mix(U.light, vec3(strong), 0.56).toVar();

    if (garment.display) {
        const D = garment.display, d = mm.sub(vec2(...D.at).mul(sheet)), o = vec2(d.dot(vec2(...D.right)), d.dot(vec2(...D.down))).toVar(), cell = floor(o.div(2)).add(0.5).mul(2), film = both('film').toVar(), w = D.size[0] / 2, h = D.size[1] / 2; let wet = float(0.0);
        const hash = (n) => fract(sin(n).mul(43758.5453));
        for (let i = 0; i < 3; i++) { const every = 8.3 + 1.7 * i, t = U.time.div(every).add(RAIN[i][2]), turn = floor(t), f = t.sub(turn), c = vec2(hash(turn.mul(12.9898).add(RAIN[i][0])).sub(0.5).mul(2 * w - 46), hash(turn.mul(39.346).add(RAIN[i][1])).sub(0.5).mul((2 * h) / 3 - 34).add(((i - 1) * 2 * h) / 3)), r = f.pow(0.75).mul(20.5), e = cell.sub(c).length(), wave = (back, much, wide_) => exp(e.sub(r.sub(back)).div(wide_).pow(2).negate()).mul(much).mul(step(back + 1.5, r)), ring = exp(e.sub(r).div(1.5).pow(2).negate()).add(wave(5.6, 0.48, 1.4)).add(wave(11.2, 0.22, 1.4)); wet = wet.add(ring.mul(f.oneMinus().pow(1.15)).mul(smoothstep(0, 0.05, f))).add(exp(e.div(1.9).pow(2).negate()).mul(smoothstep(0.03, 0.12, f).oneMinus())); }
        const dot = smoothstep(0.30, 0.52, o.sub(cell).length().sub(px.mul(0.25))).oneMinus(), far = smoothstep(0.45, 1.0, px), inside = smoothstep(w - 1.2, w - 2.2, o.x.abs()).mul(smoothstep(h - 1.2, h - 2.2, o.y.abs())).mul(film), points = mix(dot, float(0.17), far).mul(inside).toVar(), shine_ = mix(dot.mul(2.4), float(0.62), far).mul(inside);
        colour = mix(colour, vec3(0.055, 0.062, 0.060), points.mul(0.60)); glow = glow.add(mix(core, vec3(strong), 0.25).mul(shine_).mul(wet.min(1.15).add(0.006)).mul(1.35));
    }

    if (line) {
        const { kind, a: onPage, l, up } = line, is = (k) => select(kind.sub(k).abs().lessThan(0.5), float(1), float(0)), lit = is(4).toVar(), dot = is(7).toVar();

        const vx = dFdx(positionView).toVar(), vy = dFdy(positionView).toVar(), det = dx.x.mul(dy.y).sub(dx.y.mul(dy.x)).toVar(), ju = vx.mul(dy.y).sub(vy.mul(dx.y)).toVar(), jv = vy.mul(dx.x).sub(vx.mul(dy.x)).toVar(), run0 = ju.mul(up.y).sub(jv.mul(up.x)).length().max(1e-12), pulled = mix(ju.cross(jv).length().div(run0).div(det.abs().max(1e-9)).mul(1000).clamp(0.4, 8), float(1), float(det.abs().lessThan(1e-9))), true_ = mix(pulled, float(1), dot).toVar();
        const aa = onPage.mul(true_).toVar(), some = step(0.5, kind).mul(face).toVar(), S = strips.element(int(kind)), hand = select(aa.lessThan(0), float(-1), float(1)), fine = mix(float(1), float(1 / stout), is(3)).toVar();
        const which = floor(l.fract().mul(4)), own = l.fract().mul(4).sub(which).sub(0.5).mul(4), rowed = reaches.element(int(kind)).y, beside = mix(aa.mul(fine), aa.abs().sub(3.1), lit), along = vec2(up.y, up.x.negate()), e1 = mix(along, up, dot).toVar(), e2 = mix(up.mul(mix(float(1), hand, lit)), vec2(up.y.negate(), up.x), dot).toVar(), sc = mix(vec2(1 / 64, 0).add(vec2(0, 1).mul(S.y.mul(fine).mul(true_))), vec2(20 / 2048), dot);
        const at = mix(vec2(l, S.x.add(beside.clamp(rowed.negate(), rowed).mul(S.y))), vec2(which.mul(80).add(40).add(aa.clamp(-1.9, 1.9).mul(20)).div(2048), S.x.add(own.clamp(-1.9, 1.9).mul(20 / 2048))), dot), gx = vec2(dx.dot(e1), dx.dot(e2)).mul(sc), gy = vec2(dy.dot(e1), dy.dot(e2)).mul(sc), foot = sqrt(gx.dot(gx).max(gy.dot(gy))).mul(2048), hold = float(11).div(foot.max(11)), k = texture(tile, at).grad(gx.mul(hold), gy.mul(hold)).toVar(), far = smoothstep(9, 24, foot).toVar(), hole = dot.mul(step(0.5, which)).mul(step(which, 1.5)), run = is(2).toVar();
        const wide2 = dx.dot(up).abs().add(dy.dot(up).abs()).mul(true_).max(1e-3).toVar(), band = (half, x) => x.abs().add(wide2.mul(0.5)).min(half).sub(x.abs().sub(wide2.mul(0.5)).max(half.negate())).div(wide2).clamp(0, 1);

        const wideL = dx.dot(along).abs().add(dy.dot(along).abs()).max(1e-3).toVar(), xl = fract(l.mul(8)).sub(0.497).mul(8), dash = xl.abs().add(wideL.mul(0.5)).min(2.5).sub(xl.abs().sub(wideL.mul(0.5)).max(-2.5)).div(wideL).clamp(0, 1), gaps = mix(S.w, dash, smoothstep(1.4, 3.2, wideL).oneMinus()), long = mix(S.w, gaps, run);
        const thread = mix(k.a, mix(band(mix(S.z.div(fine), float(0.22), lit), beside.div(fine)).mul(mix(long, float(0.82), lit)), smoothstep(0.75, 1.25, sqrt(aa.mul(aa).add(own.mul(own)))).oneMinus().mul(0.85), dot), far).mul(some).mul(hole.oneMinus()).toVar(), t = k.xy.mul(2).sub(1), tz = float(1).sub(t.dot(t)).max(0.10).sqrt(), lean = t.div(tz).mul(far.oneMinus()), hi = mix(k.b, float(0.62), far).toVar(), shadow = mix(k.b, float(0.86), far);

        const sewn = is(3).max(lit).max(dot.mul(step(1.5, which))).toVar(), bright = smoothstep(0.42, 0.88, hi.add(rubbed.mul(0.25))), crust = smoothstep(0.16, 0.62, green.add(hi.oneMinus().sub(0.35).mul(0.55).mul(smoothstep(0.02, 0.3, green)))).mul(sewn.oneMinus()).toVar(), cu = mix(vec3(...COPPER.dull), vec3(...COPPER.bright), bright), skin = mix(vec3(...new T.Color(GREEN).toArray()), vec3(0.24, 0.31, 0.28), 0.35).mul(hi.mul(0.75).add(0.35));
        const tc = mix(mix(cu, skin, crust), U.thread.mul(hi.mul(0.95).add(0.22)), sewn);
        open = mix(float(1), shadow, some.mul(thread.oneMinus())).toVar(); colour = mix(colour, tc, thread).toVar(); metal = mix(metal, crust.oneMinus().mul(sewn.oneMinus()), thread).toVar(); rough = mix(rough, mix(mix(mix(float(0.46), float(0.31), bright), float(0.9), crust), float(0.74), sewn), thread).toVar(); f0 = mix(f0, float(0.035), thread).toVar(); f90 = mix(f90, float(0.22), thread).toVar(); fuzz = fuzz.mul(thread.oneMinus()).toVar(); high = mix(high, hi, thread).toVar();
        tilt = mix(tilt, vec2(0), thread.mul(0.92)).add(e1.mul(lean.x).add(e2.mul(lean.y)).mul(some)).toVar();

        if (garment.light) {
            const L = garment.light, foot0 = vec2(...L.foot).mul(sheet), run = vec2(...L.hem).mul(sheet).sub(foot0), z = mm.sub(foot0).dot(run).div(run.dot(run)).clamp(0, 1), c = float(L.clasp), force = select(z.greaterThan(c), z.sub(c).div(c.oneMinus()).mul(0.08).add(0.92), z.div(c).pow(1.5).mul(0.39).add(0.03)).toVar();

            const body = band(float(1.5), aa).mul(lit).mul(some).toVar(), r = aa.div(1.62).clamp(-0.97, 0.97), round = sqrt(r.mul(r).oneMinus()), beam = strong.mul(force), next = lit.mul(some).mul(body.oneMinus()), spill = float(1.5).div(aa.abs().max(1.5)).pow(1.6).mul(smoothstep(6, 3.2, aa.abs())).mul(0.34);
            open = open.mul(mix(float(1), smoothstep(1.35, 2.5, aa.abs()).mul(0.55).add(0.45), next)).toVar(); colour = mix(colour, mix(vec3(0.50, 0.545, 0.515), vec3(0.62, 0.66, 0.635), round), body).toVar(); metal = metal.mul(body.oneMinus()).toVar(); rough = mix(rough, float(0.34), body).toVar(); f0 = mix(f0, float(0.042), body).toVar(); f90 = mix(f90, float(0.8), body).toVar();
            tilt = mix(tilt, up.mul(r.div(round.max(0.25))).mul(far.mul(0.6).oneMinus()), body).toVar(); glow = glow.add(core.mul(2.9).mul(force).mul(round.mul(0.42).add(0.58)).mul(body)).add(mix(U.light, vec3(strong), 0.35).mul(force).mul(spill).mul(next).mul(colour.mul(5).add(0.012)));
        }
    }

    const thirst = both('thirst'), stain = mix(smoothstep(0.02, 0.88, green), smoothstep(thirst, thirst.add(0.20), green).mul(step(0.004, green)), both('near')).mul(metal.oneMinus()).toVar(), gone = green.mul(1.5).sub(0.25).clamp(0, 1).mul(metal), dry = mix(vec3(...new T.Color(GREEN).toArray()), vec3(0.19, 0.235, 0.215), 0.45);
    colour = mix(colour, dry.mul(high.mul(0.50).add(0.24)), stain.mul(0.70)).toVar(); colour = mix(colour, dry.mul(high.mul(0.5).add(0.5)), gone.mul(line ? 0 : 1)); rough = mix(rough, float(0.92), stain.mul(0.8)); f0 = mix(f0, float(0.02), stain); f90 = mix(f90, float(0.08), stain);

    const n = p.xy.mul(2).sub(1).mul(behind.mul(2).oneMinus()), nz = float(1).sub(n.dot(n)).max(0.04).sqrt(), slope = n.div(nz).mul(lying).mul(U.folds).add(tilt.mul(U.weave)), within = behind.max(select(frontFacing, float(0), float(1))).toVar(), ao = mix(mix(float(1), sky, lying).mul(open).max(0.24), open.mul(0.85), within).toVar(), ndv = normalView.dot(positionViewDirection).abs().clamp(0, 1);

    const lined = list.some(([k]) => k.startsWith('lining')) ? lin(MATTER.lining.colour) : null; if (lined) colour = mix(colour, vec3(...lined).mul(high.mul(0.35).add(0.82)), face.oneMinus().mul(metal.oneMinus()).mul(row(A, 8).w.oneMinus())).toVar();

    const mat = new T.MeshPhysicalNodeMaterial(); mat.normalNode = normalMap(normalize(vec3(slope, 1)).mul(0.5).add(0.5));
    const shown = colour.mul(mix(smoothstep(0.0, 0.62, ao).mul(0.62).add(0.38), float(1), metal.mul(0.55))).add(float(1).sub(ndv).pow(3).mul(fuzz).mul(colour.mul(0.7).add(0.05)));
    mat.colorNode = vec4(shown.mul(select(frontFacing, float(1), float(lined ? 1 : 0.8))), 1); mat.roughnessNode = rough.clamp(0.08, 1); mat.metalnessNode = metal; mat.aoNode = ao; mat.emissiveNode = glow.mul(face);
    mat.vertexNode = kit.nearer(T, U.nearer); if (top) mat.positionNode = kit.overThighs(T, U.thighs); mat.maskNode = frontFacing.or(mark.lessThan(0.5)); mat.side = T.DoubleSide; mat.name = name; mat.userData.garment = { uniforms: U };
    return shine(mat, f0, f90, metal);
}

function shine(m, f0, f90, metal) {
    const G = globalThis.THREE, T = G.TSL || G, { vec3, float, mix, positionViewDirection } = G;
    m.setupSpecular = function () { T.ior.assign(float(1.5)); T.specularColor.assign(vec3(f0)); T.specularColorBlended.assign(mix(T.specularColor, T.diffuseColor.rgb, T.metalness)); T.specularF90.assign(mix(f90, float(1), metal)); };
    const setup = m.setupLightingModel.bind(m);
    m.setupLightingModel = (builder) => {
        const model = setup(builder), direct = model.direct.bind(model);
        model.direct = (args, b) => { const rl = args.reflectedLight, was = rl.directSpecular.toVar(); direct(args, b); const s5 = float(1).sub(positionViewDirection.dot(positionViewDirection.add(args.lightDirection).normalize()).clamp(0, 1)).pow(5); rl.directSpecular.assign(was.add(rl.directSpecular.sub(was).mul(mix(s5.mul(f90.sub(f0)).add(f0).div(s5.mul(float(1).sub(f0)).add(f0).max(1e-4)), float(1), metal)))); };
        return model;
    };
    return m;
}
