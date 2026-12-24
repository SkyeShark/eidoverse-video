// fine_hair.js: SINGLE HAIRS OVER A PAINTED COAT, for the last metre. A page of 2048 has a texel every millimetre or two on a large animal, a horse's hair is a tenth of that: close by, the painted coat turned into
// smooth paint. This lays one small page of drawn hairs (512 x 512, made here once, 1.4 MB, the same for every animal) over the whole skin, everywhere turned the way the hair lies.
//
//   const F = fineHair(src, st);        // null unless the material says so: extras.hair = { page: metres its page covers, size: 1 a horse's summer coat .. 2 a deer's, much, tone, shift }
//                                       // and holds the WAY PAGE in its emissive slot (factor 0): R G the lie of the hair on the page (0.5 0.5 none; u to the right, v down) times how sure it is, B how strongly hair shows there
//   F.slope   what to add to the page normal's x and y         F.tone   what to multiply the colour with (about 1)         F.own   -0.5 .. 0.5, a number every hair has of its own: a shine broken by it ends in single hairs
//
// HOW IT FOLLOWS THE LIE WITHOUT A STRETCH: the little page is laid on turned by one of 24 fixed angles, each a stiff turn of the whole page, so nothing is ever drawn out; between two of them both are mixed. What changes with the place
// is only which two. The way page is small (512) because a coat's direction changes over fingers' breadths; whorls and partings are in it.
// FAR AWAY its mips turn grey: no slope, tone 1, own 0. Nothing has to be switched off. Cost: three texture reads.
const THREE = globalThis.THREE;
const N = 512, MM = 0.16;                       // the tile: 512 texels of 0.16 mm = 82 mm of skin at size 1; its hairs are 8 mm long and 0.4 mm wide, and lie in locks
const TURNS = 24;
let tile = null;

export function hairTile() {
    if (tile) return tile;
    const d = new Uint8Array(N * N * 4), z = new Float32Array(N * N).fill(-1), g = new Float32Array(N * N).fill(0.35);
    let seed = 20261222;
    const rnd = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
    for (let i = 0; i < N * N; i++) { d[4 * i] = 128; d[4 * i + 2] = 128; d[4 * i + 3] = 255; }
    const hair = (x0, y0, a, bend, len, wide, light, own, top, sink) => {
        const steps = Math.ceil(len * 1.5), ca = Math.cos(a), sa = Math.sin(a);
        for (let i = 0; i <= steps; i++) {
            const s = i / steps, x = x0 + ca * len * s - sa * bend * len * s * s * 0.5, y = y0 + sa * len * s + ca * bend * len * s * s * 0.5;
            const hw = 0.5 * wide * (s < 0.62 ? 1 : Math.sqrt(Math.max(0, 1 - ((s - 0.62) / 0.38) ** 2)));
            const xi = ((Math.floor(x) % N) + N) % N, y1 = Math.floor(y + hw + 0.5);
            for (let yy = Math.floor(y - hw); yy <= y1; yy++) {
                const o = (yy + 0.5 - y) / Math.max(hw, 0.35);
                if (o < -1 || o > 1) continue;
                const k = (((yy % N) + N) % N) * N + xi, up = 0.60 * s + top - 0.10 * o * o;                 // tips lie over the roots of the next ones
                if (up <= z[k]) continue;
                z[k] = up;
                d[4 * k] = Math.round(127.5 + 127.5 * o * 0.92);
                g[k] = (0.50 + 0.62 * Math.min(1, s / 0.55)) * light * (1 - 0.22 * o * o) * (sink ? 0.34 + 0.86 * Math.min(1, Math.max(0, (up - 0.12) / 0.66)) : 1);        // what lies deep between the locks is dark
                d[4 * k + 2] = Math.round(255 * own);
            }
        }
    };
    // hair lies in small locks, three or four millimetres wide, that draw together toward their ends: the dark creases of a coat run between them
    for (let c = 0; c < 640; c++) {
        const cx = (c % 16 + rnd()) * 32, cy = (Math.floor(c / 16) + rnd()) * 12.8, a = (rnd() + rnd() - 1) * 0.26, wide = 24 * (0.65 + 0.70 * rnd()), long = 60 * (0.6 + 0.8 * rnd()), top = 0.36 * rnd(), light = 0.80 + 0.40 * rnd(), bend = (rnd() - 0.5) * 0.22;
        for (let h = 0; h < 17; h++) {
            const q = rnd() + rnd() - 1, u = rnd() * long, len = 52 * (0.62 + 0.76 * rnd());
            const y0 = q * 0.5 * wide * (1 - 0.35 * u / long);
            hair(cx + Math.cos(a) * u - Math.sin(a) * y0, cy + Math.sin(a) * u + Math.cos(a) * y0, a - q * 0.13 + (rnd() - 0.5) * 0.10, bend, len, 2.6 * (0.70 + 0.60 * rnd()), light * (0.76 + 0.48 * rnd()), rnd(), top + 0.24 * rnd() - 0.14 * q * q, true);
        }
    }
    for (let h = 0; h < 12; h++) hair(rnd() * N, rnd() * N, (rnd() - 0.5) * 1.5, (rnd() - 0.5) * 0.9, 70 + 50 * rnd(), 1.7, 1.25 + 0.5 * rnd(), 0.9 + 0.1 * rnd(), 1.5, false);        // a few loose pale ones that lie across the rest
    let m = 0;
    for (let i = 0; i < N * N; i++) m += g[i];
    m /= N * N;
    for (let i = 0; i < N * N; i++) d[4 * i + 1] = Math.min(255, Math.max(0, Math.round(127.5 * g[i] / m)));
    tile = new THREE.DataTexture(d, N, N, THREE.RGBAFormat, THREE.UnsignedByteType);
    tile.wrapS = tile.wrapT = THREE.RepeatWrapping;
    tile.minFilter = THREE.LinearMipmapLinearFilter;
    tile.magFilter = THREE.LinearFilter;
    tile.generateMipmaps = true;
    tile.anisotropy = 8;
    tile.colorSpace = THREE.NoColorSpace;
    tile.name = 'fine_hair';
    tile.needsUpdate = true;
    return tile;
}

export function fineHair(src, st) {
    const q = src.userData?.hair, map = src.emissiveMap;
    if (!q || !map) return null;
    const { texture, vec2, float, mix } = THREE, T = THREE.TSL || THREE;
    map.colorSpace = THREE.NoColorSpace;
    map.needsUpdate = true;
    const size = q.size ?? 1.0, rep = q.page / (N * MM * 1e-3 * size), t = hairTile();
    const way = texture(map, st), d = way.rg.sub(0.5).mul(2.0), sure = d.length();
    const turn = T.atan(d.y, d.x).mul(TURNS / (2 * Math.PI));
    const even = turn.mul(0.5).round().mul(2.0), odd = turn.mul(0.5).floor().mul(2.0).add(1.0);          // (each jumps only where it has no weight)
    const w = T.smoothstep(float(0.36), float(0.64), turn.sub(even).abs()).oneMinus();
    const p = st.mul(rep), px = T.dFdx(p), py = T.dFdy(p);
    const laid = (k) => {
        const a = k.mul((2 * Math.PI) / TURNS), c = a.cos(), s = a.sin();
        const on = (v) => vec2(v.x.mul(c).add(v.y.mul(s)), v.y.mul(c).sub(v.x.mul(s)));
        const r = texture(t, on(p)).grad(on(px), on(py)), o = r.r.sub(0.5).mul(2.0);
        return { slope: vec2(s.negate(), c.negate()).mul(o), tone: r.g.mul(2.0), own: r.b.sub(0.5) };          // (across the hair on the page: its x to the right, its y up)
    };
    const A = laid(even), B = laid(odd);
    const much = way.b.mul(T.smoothstep(float(0.12), float(0.45), sure)).toVar();
    return {
        slope: mix(B.slope, A.slope, w).mul(much).mul(q.much ?? 0.5),
        tone: mix(B.tone, A.tone, w).sub(1.0).mul(much).mul(q.tone ?? 0.5).add(1.0),
        own: mix(B.own, A.own, w).mul(much),
        much,
    };
}
