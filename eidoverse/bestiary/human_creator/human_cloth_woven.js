import { fileBytes } from './gltf_cache.js';
import { LAID } from './human_cloth_woven_laid.js';

const A = 'work/bestiary/human_creator/cl_woven/assets', YARNS = 64, TEXELS = 512;
const times = (n, ...r) => Array.from({ length: n }, () => r).flat();

const TARTAN = (ground, dark, line, pale) => ({ weave: 'twill', yarns: [22, 21], warp: [[pale, 4], [ground, 54], [dark, 10], [ground, 10], [dark, 42], [line, 4], [dark, 42], [ground, 10], [dark, 10], [ground, 54]], nap: 0.16, sheen: 0.25 });

export const CLOTHS = {
    tartan_red: { title: 'Tartan, red and black', ...TARTAN('red', 'black', 'yellow', 'bone'), colours: { red: '#863136', black: '#17181b', yellow: '#b98f48', bone: '#bdb6a7' } },
    tartan_moss_and_navy: { title: 'Tartan, moss and navy', ...TARTAN('moss', 'navy', 'ochre', 'bone'), colours: { moss: '#4c593f', navy: '#1d283b', ochre: '#ae8b52', bone: '#bcb5a7' } },
    tartan_black_and_white: { title: 'Tartan, black, grey and white', ...TARTAN('grey', 'black', 'white', 'white'), colours: { grey: '#66686b', black: '#181a1c', white: '#c9c6bf' } },
    tartan_mustard_and_brown: { title: 'Tartan, mustard and brown', ...TARTAN('mustard', 'brown', 'cream', 'rust'), colours: { mustard: '#aa8641', brown: '#331b16', cream: '#c5baa7', rust: '#874934' } },
    flannel_rust_and_moss: { title: 'Brushed flannel, rust and moss', weave: 'twill', yarns: [17, 16], colours: { rust: '#85482f', moss: '#465038', ink: '#262b31', cream: '#c5baa2' },
        warp: [['cream', 2], ['rust', 30], ['ink', 4], ['rust', 6], ['moss', 12], ['cream', 2], ['moss', 18], ['cream', 2], ['moss', 12], ['rust', 6], ['ink', 4], ['rust', 30]], nap: 0.55, sheen: 0, worn: 0.8 },
    flannel_night_and_bone: { title: 'Brushed flannel, night blue and bone', weave: 'twill', yarns: [17, 16], colours: { night: '#2a3850', bone: '#c9c2b2', ember: '#8f4b39', smoke: '#6d7680' },
        warp: [['bone', 6], ['night', 24], ['smoke', 4], ['night', 8], ['ember', 2], ['night', 8], ['smoke', 4], ['night', 24]], nap: 0.55, sheen: 0, worn: 0.6 },
    worsted_navy: { title: 'Worsted, navy', weave: 'twill', yarns: [30, 27], colours: { navy: '#1e2a3f', ink: '#18202e' }, warp: [['navy', 64]], weft: [['ink', 64]], nap: 0.04, sheen: 0.8 },
    flannel_grey: { title: 'Wool flannel, mid grey', weave: 'twill', yarns: [23, 21], colours: { grey: '#66686c', slate: '#55575c' }, warp: [['grey', 64]], weft: [['slate', 64]], nap: 0.95, sheen: 0.05, melange: 0.8 },
    pinstripe: { title: 'Pinstripe, charcoal', weave: 'twill', yarns: [30, 27], colours: { white: '#cfcec8', charcoal: '#272a30', ink: '#1f2226' }, warp: [['white', 1], ['charcoal', 35]], weft: [['ink', 36]], nap: 0.04, sheen: 0.5 },
    chalk_stripe: { title: 'Chalk stripe, slate flannel', weave: 'twill', yarns: [23, 21], colours: { chalk: '#acaba7', slate: '#363e48', dark: '#2e353d' }, warp: [['chalk', 4], ['slate', 44]], weft: [['dark', 48]], nap: 0.7, sheen: 0.05, melange: 0.45 },
    herringbone: { title: 'Herringbone, peat and oat', weave: 'herringbone', yarns: [14, 13], colours: { oat: '#9e9588', peat: '#38312d' }, warp: [['oat', 64]], weft: [['peat', 64]], nap: 0.4, sheen: 0.1, melange: 0.6 },
    houndstooth: { title: 'Houndstooth, black and cream', weave: 'twill', yarns: [14, 14], colours: { black: '#1c1c1f', cream: '#c9c2b2' }, warp: [['black', 4], ['cream', 4]], nap: 0.35, sheen: 0.15, melange: 0.3 },
    glen_check: { title: 'Glen check, grey with a blue line', weave: 'twill', yarns: [22, 21], colours: { dark: '#2e3036', light: '#c2beb4', blue: '#4a6a94' },
        warp: [['blue', 2], ...times(6, ['dark', 4], ['light', 4]), ...times(13, ['dark', 2], ['light', 2]), ['blue', 2], ...times(13, ['light', 2], ['dark', 2]), ...times(6, ['light', 4], ['dark', 4])], nap: 0.1, sheen: 0.4 },
    camel: { title: 'Camel hair', weave: 'twill', yarns: [13, 12], colours: { camel: '#9b8265', sand: '#8d755b' }, warp: [['camel', 64]], weft: [['sand', 64]], nap: 1, sheen: 0.2, melange: 0.35 },

    denim_black: { title: 'Denim, black, washed', of: 'denim', colours: { warp: '#121417', weft: '#2f3033', thread: '#0c0d0f' }, heart: '#85888c', metal: ['#3a3836', '#4a4845'], fade: 0.8, worn: 0.62 },

    mohair_mustard_and_black: { title: 'Mustard and black', of: 'mohair', colours: { mustard: '#c9921a', black: '#0e0d10' } },
    mohair_red_and_black: { title: 'Red and black', of: 'mohair', colours: { red: '#a3141f', black: '#0e0d10' } },
    mohair_pink_and_grey: { title: 'Pink and grey', of: 'mohair', colours: { pink: '#e08aa4', grey: '#5d5f66' } },
    denim_ten_years: { title: 'Denim, worn for ten years', of: 'denim', colours: { warp: '#2e4760', weft: '#b7bfc5', thread: '#a8713c' }, heart: '#c9d1d6', metal: ['#a97a5c', '#a19a8d'], fade: 1.05, worn: 0.9 },
};

const OWN = { denim: ['jeans', 'denimjacket'], mohair: ['knit'] };

const FINISH = { twill: ['', '_brushed', '_milled'], herringbone: ['', '_brushed'], hopsack: [''], plain: ['', '_brushed'] }, finishOf = (s) => { const f = FINISH[s.weave], n = s.nap ?? 0; return f[Math.min(f.length - 1, n > 0.8 ? 2 : n > 0.3 ? 1 : 0)]; };

const num = (c) => new globalThis.THREE.Color(c), hexOf = (c) => (typeof c === 'number' ? `#${c.toString(16).padStart(6, '0')}` : c);
const tiles = new Map(), fines = new Map(); let allRows = null;
const tileOf = (path) => { if (!tiles.has(path)) tiles.set(path, (async () => {
    const T = globalThis.THREE, t = await globalThis.loadImageTexture(fileBytes(path), { flipY: false, wrap: T.RepeatWrapping }); t.wrapS = t.wrapT = T.RepeatWrapping; t.colorSpace = T.NoColorSpace; t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter; t.anisotropy = 8; t.needsUpdate = true; return t;
})().catch((e) => { tiles.delete(path); throw e; })); return tiles.get(path); };

export const filesOf = (name, key) => CLOTHS[name].of ? [] : [`${A}/woven_${CLOTHS[name].weave}${finishOf(CLOTHS[name])}.png`, `${A}/woven_laid_${key}.bin`];

function rowsOf(name) {
    if (!allRows) {
        const T = globalThis.THREE, all = Object.entries(CLOTHS).filter(([, s]) => !s.of), d = new Uint8Array(TEXELS * 4 * 2 * all.length), of = {};
        all.forEach(([cloth, spec], c) => {
            const names = Object.keys(spec.colours), threads = [];
            [spec.warp, spec.weft ?? spec.warp].forEach((row, w) => {
                const n = row.reduce((s, r) => s + r[1], 0), half = Math.floor(row[0][1] / 2), at = 4 * TEXELS * (2 * c + w); threads.push(n); let t = half, k = 0, end = row[0][1];
                for (let i = 0; i < TEXELS; i++) { const s = [0, 0, 0, 0], to = half + (i + 1) * n / TEXELS; while (t < to - 1e-9) { if (t >= end - 1e-9) { k = (k + 1) % row.length; end += row[k][1]; } const u = Math.min(to, end); s[names.indexOf(row[k][0])] += u - t; t = u; } for (let q = 0; q < 4; q++) d[at + 4 * i + q] = Math.round(255 * s[q] * TEXELS / n); }
            });
            of[cloth] = { layer: 2 * c, threads };
        });
        allRows = { picture: pictureOf(T, d, 2 * all.length), of };
    }
    return { rows: allRows.picture, ...allRows.of[name] };
}
const pictureOf = (T, d, layers) => {
    const t = new T.DataArrayTexture(d, TEXELS, 1, layers); t.format = T.RGBAFormat; t.type = T.UnsignedByteType; t.colorSpace = T.NoColorSpace; t.wrapS = T.RepeatWrapping; t.wrapT = T.ClampToEdgeWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
};

const keyOf = (path) => path.slice(path.lastIndexOf('/') + 1).replace(/\.glb.*$/, ''), kindsLaid = () => [...new Set(Object.keys(LAID).map((k) => k.slice(0, -2)))];

const mixed = (spec, said, had) => Object.entries(spec.colours).map(([k, c], i) => hexOf((Array.isArray(said) ? said[i] : said?.[k]) ?? had?.[i] ?? c));

export async function clothOf(name, { colours, worn } = {}, path) {
    const spec = CLOTHS[name], key = keyOf(path), bin = `${A}/woven_laid_${key}.bin`, as = { name, spec, colours: mixed(spec, colours), worn: worn ?? spec.worn ?? 0 }; if (spec.of) { last.set(rack(as), as); return as; }
    if (!fines.has(key)) { let b = null; try { b = fileBytes(bin); } catch { console.warn(`[Bestiary] human: ${bin} is not there: a check on '${key}' may run in small steps`); } fines.set(key, b); }
    const cloth = { ...as, tile: await tileOf(filesOf(name, key)[0]), ...rowsOf(name) }; last.set(rack(cloth), cloth); return cloth;
}

export function saidOf(o, sex) {
    const all = {}, wear = Array.isArray(o) ? o : o?.wear ?? [];
    for (const [kind, name] of Object.entries(o?.cloth ?? {})) {
        if (name == null || !wear.includes(kind)) continue; if (!CLOTHS[name]) throw new Error(`[Bestiary] human: no cloth '${name}' is woven (there is: ${Object.keys(CLOTHS).join(', ')})`);
        if (!fits(name, kind, sex)) throw new Error(CLOTHS[name].of ? `[Bestiary] human: '${name}' is a ${CLOTHS[name].of}: for ${OWN[CLOTHS[name].of].join(', ')}, not for '${kind}'` : `[Bestiary] human: '${kind}' is not laid out for woven cloth (there is: ${kindsLaid().join(', ')})`); all[kind] = { name, how: { colours: o.colours?.[kind], worn: o.worn?.[kind] } };
    }
    return all;
}
const fits = (name, kind, sex) => (CLOTHS[name].of ? OWN[CLOTHS[name].of].includes(kind) : sex ? !!LAID[`${kind}_${sex}`] : kindsLaid().includes(kind));

export const clothsFor = (kind) => Object.entries(CLOTHS).filter(([name]) => fits(name, kind)).map(([name, s]) => ({ name, title: s.title, colours: { ...s.colours }, worn: s.worn ?? 0 }));

export const rack = (cloth) => (cloth.spec.of ? ' other ' + cloth.spec.of : ' woven');
const WORD = / (woven|other \w+)$/, last = new Map(), derived = new WeakMap();
export const inCloth = (path) => WORD.test(path), bare = (path) => path.replace(WORD, '');
export async function cutIn(path, base) {
    const c = await base, had = derived.get(c) ?? derived.set(c, new Map()).get(c), word = path.match(WORD)[0]; if (had.has(path)) return had.get(path);
    const fabric = { ...c.fabric, make: (o) => makeOf(c, last.get(word))(o) }, cut = new Proxy(c, { get: (t, k) => (k === 'fabric' ? fabric : k === 'rack' ? path : k === 'file' ? c : t[k]) }); had.set(path, cut); return cut;
}

export function wornCloth(on) { const cloth = {}, colours = {}, worn = {}; for (const g of on) { const c = g.mesh.material.userData.garment.uniforms.cloth; if (c) { cloth[g.kind] = c.name; worn[g.kind] = c.worn; colours[g.kind] = Object.fromEntries(Object.keys(c.spec.colours).map((k, i) => [k, c.colours[i]])); } } return Object.keys(cloth).length ? { cloth, colours, worn } : {}; }

export function recolour(on, o) { for (const g of on) { const U = g.mesh.material.userData.garment.uniforms, c = U.cloth, said = o?.colours?.[g.kind], worn = o?.worn?.[g.kind]; if (c && (said || worn != null)) put(U, { ...c, colours: mixed(c.spec, said, c.colours), worn: worn ?? c.worn }); } }

const laid = new WeakMap();
export function lay(cut) {
    if (laid.has(cut)) return own(laid.get(cut)); const T = globalThis.THREE, key = keyOf(cut.path), L = LAID[key];
    const n = cut.n, uv = cut.uv, up = Int32Array.from({ length: n }, (_, i) => i), top = (i) => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; }, I = cut.lists[0].array, far = (i, j) => Math.hypot(uv.getX(i) - uv.getX(j), uv.getY(i) - uv.getY(j)) * L.page_m > 0.12, join = (i, j) => { if (!far(i, j)) up[top(j)] = top(i); }; for (let t = 0; t < I.length; t += 3) { join(I[t], I[t + 1]); join(I[t + 1], I[t + 2]); join(I[t + 2], I[t]); }
    const box = new Map(); for (let i = 0; i < n; i++) { const r = top(i), b = box.get(r) ?? box.set(r, [9, 9, -9, -9]).get(r), u = uv.getX(i), v = uv.getY(i); b[0] = Math.min(b[0], u); b[1] = Math.min(b[1], v); b[2] = Math.max(b[2], u); b[3] = Math.max(b[3], v); }
    const of = new Map(); for (const [r, b] of box) { let best = null, least = 1e9; for (const p of L.pieces) { const d = Math.max(0, p[1] - b[0]) + Math.max(0, p[2] - b[1]) + Math.max(0, b[2] - p[3]) + Math.max(0, b[3] - p[4]), s = 50 * d + (p[3] - p[1]) * (p[4] - p[2]); if (s < least) { least = s; best = p; } } of.set(r, best); }

    let fine = fines.get(key) ?? null; if (fine) { const h = new DataView(fine.buffer, fine.byteOffset, 8); let s = 0; for (let i = 0; i < n; i++) { const a = (i % 8191) + 1; s = (s + (Math.floor(uv.getX(i) * 65535 + 0.5) * a + Math.floor(uv.getY(i) * 65535 + 0.5) * (a + 7)) % 4294967296) % 4294967296; } if (h.getUint32(0, true) !== n || h.getUint32(4, true) !== s) { console.warn(`[Bestiary] human: woven_laid_${key}.bin was made for another net of '${key}': a check may run in small steps`); fine = null; } else fine = new Int8Array(fine.buffer, fine.byteOffset + 8, 2 * n); }
    const TURN = [[1, 0, 0, 1], [0, -1, 1, 0], [-1, 0, 0, -1], [0, 1, -1, 0]], d = new Float32Array(6 * n), STEP = 6e-5;
    for (let i = 0; i < n; i++) { const [, , , , , turn, size, x, y] = of.get(top(i)), R = TURN[turn], u = uv.getX(i), v = uv.getY(i), a = u * L.page_m / size, b = v * L.page_m / size; d.set([u, v, R[0] * a + R[1] * b + x + (fine ? fine[2 * i] * STEP : 0), R[2] * a + R[3] * b + y + (fine ? fine[2 * i + 1] * STEP : 0), R[0], R[2]], 6 * i); }
    laid.set(cut, d); return own(d);
}

const own = (d) => { const T = globalThis.THREE, B = new T.InterleavedBuffer(d, 6); return { uv: new T.InterleavedBufferAttribute(B, 2, 0), _cloth: new T.InterleavedBufferAttribute(B, 4, 2) }; };

export function put(U, c) {
    if (c.spec.of === 'mohair') { const q = num(c.colours[0]); U.first.value.set(q.r, q.g, q.b, 1); U.second.value.set(c.colours[1]); U.cloth = c; return; }
    if (c.spec.of) { const [warp, weft, thread] = c.colours, s = c.spec; U.warp.value.set(warp); U.raw.value.set(weft); U.thread.value.set(thread); U.heart.value.set(s.heart); U.copper.value.set(s.metal[0]); U.nickel.value.set(s.metal[1]); U.fade.value = s.fade; U.worn.value = c.worn; U.cloth = c; return; }
    const s = c.spec, w = c.worn, all = c.colours.map(num), names = Object.keys(s.colours), mean = [0, 0, 0], e = U.dyes.value.elements, both = [s.warp, s.weft ?? s.warp];
    for (const row of both) { const of = row.reduce((a, r) => a + r[1], 0) * both.length; for (const [k, m] of row) { const q = all[names.indexOf(k)]; mean[0] += q.r * m / of; mean[1] += q.g * m / of; mean[2] += q.b * m / of; } }
    all.forEach((q, i) => { const l = 0.2126 * q.r + 0.7152 * q.g + 0.0722 * q.b; [q.r, q.g, q.b].forEach((x, k) => { const grey = l + (x - l) * (1 - 0.22 * w), pale = grey + w * 0.06 * (0.6 - grey); e[4 * i + k] = pale + w * 0.07 * (mean[k] - pale); }); });
    U.thread.value.setRGB(...mean.map((x) => x * 0.82)); U.tile.value = c.tile; U.layer.value = c.layer; U.grain.value.set(100 * s.yarns[0] / YARNS, 100 * s.yarns[1] / YARNS, c.threads[0], c.threads[1]); U.feel.value.set(s.nap ?? 0, s.sheen ?? 0.3, 1 + 2.4 * (s.melange ?? 0), s.relief ?? 1); U.cloth = c;
}

export const makeOf = (cut, cloth) => (o) => {
    if (cloth.spec.of) { const m = cut.fabric.make({ ...o, cloth }); put(m.userData.garment.uniforms, cloth); return m; }
    const m = woven({ ...o, cloth }); m.userData.lay = (geo) => { for (const [k, a] of Object.entries(lay(cut))) geo.setAttribute(k, a); }; return m;
};

function woven({ page, garment, name = 'woven', kit, cloth }) {
    const T = globalThis.THREE, { texture, uv, vec2, vec3, vec4, float, mix, step, uniform, normalMap, normalView, normalViewGeometry, positionViewDirection, frontFacing, select, fwidth, normalize, smoothstep, attribute } = T, shirt = garment.fabric === 'shirting';
    const U = { dye: uniform(new T.Color(0xffffff)), dyes: uniform(new T.Matrix4()), thread: uniform(new T.Color()), grain: uniform(new T.Vector4(1, 1, 1, 1)), feel: uniform(new T.Vector4(0, 0, 1, 1)), layer: uniform(0), button: uniform(new T.Color(shirt ? 0xded6c4 : 0x2a2624)), folds: uniform(1), nearer: uniform(shirt ? 0.009 : 0.005), open: uniform(new T.Vector4(0, 0, 0, 0)) };
    if (shirt) U.thighs = [0, 1, 2, 3].map(() => uniform(new T.Vector4(0, 1, 0, 0)));
    const st = uv(), at = attribute('_cloth', 'vec4').toVarying(), marks = attribute('_pit', 'vec4'), w = marks.w.toVarying(), inner = step(0.5, w).toVar(), back = select(frontFacing, float(0), float(1)).toVar();

    const G = U.grain, nap = U.feel.x, k = texture(cloth.tile, at.xy.mul(G.xy)); U.tile = k;
    const face = k.bias(-0.6).toVar(), ks = face.xy.mul(2).sub(1).toVar(), th = at.xy.mul(G.xy).mul(YARNS).toVar(), wide = fwidth(th).max(nap.mul(nap).mul(2)).toVar(), q = th.add(ks.mul(nap).mul(1.6)).toVar(), row = mix(q.floor().add(0.5), q, smoothstep(0.5, 1.6, wide)).div(G.zw).toVar(), lv = wide.mul(vec2(TEXELS).div(G.zw)).max(1).log2().toVar();
    const R = texture(cloth.rows), L = T.int(U.layer), warp = R.sample(vec2(row.x, 0.5)).depth(L).level(lv.x), weft = R.sample(vec2(row.y, 0.5)).depth(L.add(1)).level(lv.y);
    let c = U.dyes.mul(mix(weft, warp, face.b)).xyz.mul(face.a.mul(2).sub(1).mul(U.feel.z).add(1));

    const p = texture(page, st), lying = float(1).sub(kit.calm(U, marks).mul(0.85)).toVar(), disc = ([u, v, r]) => smoothstep(r * 1.04, r * 0.96, st.sub(vec2(u, v)).length()), button = (garment.button ? disc(garment.button) : float(0)).toVar(), studs = (garment.rivets ?? []).map(disc).reduce((a, b) => a.max(b), float(0)), sewn = button.oneMinus().toVar();

    const sees = mix(p.b, float(1).sub(w).div(0.45).clamp(0, 1), inner).toVar(), shade = shirt ? smoothstep(0.3, 0.5, sees).oneMinus() : float(0);
    const thread = smoothstep(0.50, 0.74, p.a).toVar(), wear = p.a.div(0.42).min(1).mul(smoothstep(0.42, 0.54, p.a).oneMinus()).mul(sewn), strip = shirt ? smoothstep(0.01, 0.05, fwidth(w)).toVar() : float(0), lum = U.thread.dot(vec3(0.26, 0.87, 0.09)).toVar(), seen = mix(shirt ? sees.max(sees.mul(0.1).add(0.5)) : sees, float(0.6), strip).toVar(), sky = seen.div(float(1).sub(lum.mul(0.75).mul(seen.oneMinus()))).toVar(), ndv = normalView.dot(positionViewDirection).abs().clamp(0, 1);
    const slip = p.xy.mul(2).sub(1).mul(mix(lying, float(1), button)).mul(U.folds).mul(inner.mul(-2).add(1)).mul(strip.oneMinus()).mul(studs.oneMinus()), nz = float(1).sub(slip.dot(slip)).max(0.01).sqrt();

    const slope = vec2(ks.x.mul(at.z).add(ks.y.mul(at.w)), ks.y.mul(at.z).sub(ks.x.mul(at.w))).mul(U.feel.w).mul(sewn).mul(thread.mul(-0.7).add(1)).mul(normalViewGeometry.dot(positionViewDirection).abs().mul(1.6).clamp(0.15, 1));
    const mat = new T.MeshPhysicalNodeMaterial(); mat.normalNode = normalMap(normalize(vec3(slip.add(slope.mul(nz)), nz)).mul(0.5).add(0.5));
    c = c.mul(inner.max(back).mul(-0.10).add(1)).mul(wear.mul(shirt ? 0.16 : 0).add(1)); c = mix(c, U.thread.mul(face.a.add(0.5)), thread.mul(0.66).mul(sewn));
    c = c.add(ndv.oneMinus().pow(3).mul(nap.mul(0.16).add(0.03)).mul(c.mul(0.7).add(0.10)).mul(sewn));
    c = mix(c, U.button, button); const shell = button.mul(thread.oneMinus());
    mat.colorNode = vec4(c.mul(mix(mix(float(1), sky.mul(0.42).add(0.58), lying), float(1), inner.max(shade))), 1); mat.roughnessNode = mix(mix(float(0.95), float(0.62), U.feel.y), float(0.32), shell); mat.metalnessNode = float(0); mat.aoNode = mix(float(1), sky, mix(lying, float(1), inner.max(button)));
    if (shirt) { mat.receivedShadowPositionNode = T.positionWorld.add(mix(T.normalWorldGeometry.mul(select(frontFacing, float(0.004), float(-0.004))), T.cameraPosition.sub(T.positionWorld).normalize().mul(0.0035), strip)); mat.positionNode = kit.overThighs(T, U.thighs); }
    mat.vertexNode = kit.nearer(T, U.nearer); mat.side = T.DoubleSide; mat.maskNode = frontFacing.or(w.lessThan(0.5)); mat.name = name; mat.userData.garment = { uniforms: U }; put(U, cloth);

    kit.matte(mat, 0.030, 0.12, 0.3); const setup = mat.setupLightingModel.bind(mat);
    mat.setupLightingModel = (builder) => { const model = setup(builder), direct = model.direct.bind(model), much = mix(U.feel.y.mul(0.9).add(0.25), float(1), shell); model.direct = (args, b) => { const s = args.reflectedLight.directSpecular, was = s.toVar(); direct(args, b); s.assign(was.add(s.sub(was).mul(much))); }; return model; };
    return mat;
}
