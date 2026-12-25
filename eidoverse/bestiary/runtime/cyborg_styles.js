// cyborg_styles.js: ONE CYBORG PART, MANY LOOKS, changed while it runs. The drawn page stays what it is (every part and every style reads the same three maps); what changes is the STUFF each texel is made of.
//
//     create({ ..., cyborg: { parts: [{ kind, chain, path, style: 'black_gold' }] } })           a named look of STYLES
//     create({ ..., cyborg: { style: { shell: '#8a2c28' }, parts: [...] } })                       the white parts in a paint of one's own, all else as the family has it
//     await creature.cyborg({ style: 'gold_black' });   .cyborg({ style: { like: 'black_gold', wear: 0.3 }, part: 0 });   .cyborg({ style: 'family' })            on a living creature
//     await styleCyborg(meshOrGroup, 'field_worn')                                                  anything that wears a cyborg page (the arm, the plates, a leg alone)
//
// TWO FAMILIES OF STUFF, NEVER MIXED (physically based, no number bent for a look):
//     A METAL     metalness 1, no coat, no diffuse light; its colour is its measured reflectance (METALS below). An anodised metal is a metal: the thin film's or the dye's colour stands in its reflections.
//     A PAINT     metalness 0, ior 1.5, its colour is diffuse and stays in the shade, 0.01 (black) to 0.85; highlights are white; under white light it is seen as it was typed. Gloss = a clear coat over it. Ceramic, rubber, black oxide and cloth are of this family.
//     Between the two there is nothing but the one texel of an edge. faultsOf() says on the console what breaks these rules.
//
// HOW IT KNOWS WHAT IS WHAT: a mask of one byte a texel: which of KINDS the texel is, and whether what darkens it there is dirt lying on it, the coat worn away, or shade. Read as whole numbers at the four
// neighbours and mixed here, so an edge between two stuffs is as clean as the page's own. The mask knows what the clean stuff looks like on its page (record.clean): page / clean = the marks, and the marks are laid onto the new stuff:
//     tone, strokes, seams, oil in corners     darken it, as they darken what the page shows
//     dust and dried soil                      cover it in their own colour: pale on black, dull on gold
//     worn edges                               show what lies under the coat (ground), scuffs break its shine
//     chips the page itself shows               stay chips in every colour
// COST: the mask (5.6 MB for a page of 2048, 1.4 MB for 1024), read only when a part is given a style; no draw call; one material for all levels and both sides of a part, and no new shader when only colours change. A part without a style never loads this file.
const THREE = globalThis.THREE;

export const KINDS = ['void', 'shell', 'lining', 'metal', 'steel', 'dark', 'contact', 'rubber', 'pad', 'braid', 'cord', 'leaf', 'claw', 'glass', 'latch', 'seam'];
const ROWS = 9, SLOTS = 16;

// ================================================================================================ the stuffs
// what bare metals give back at a right angle, linear sRGB, measured values; gold's red 1.059 cut to 1
export const METALS = {
    gold: [1.000, 0.773, 0.307], copper: [0.932, 0.623, 0.522], brass: [0.910, 0.778, 0.423], silver: [0.991, 0.985, 0.974], aluminium: [0.916, 0.923, 0.924], steel: [0.669, 0.639, 0.598], iron: [0.530, 0.513, 0.494], nickel: [0.697, 0.641, 0.563],
    chromium: [0.654, 0.685, 0.701], titanium: [0.441, 0.400, 0.361],
};
// plain colours by name, for the white parts or any other: enamels and vehicle paints as they are sold, none of them a pure red, blue or green; the black gives back 0.012, as black car paint does
export const PAINTS = { white: '#e7e6e2', ivory: '#ddcfb0', red: '#8c302a', blue: '#2b4a78', green: '#3b6a45', yellow: '#c49338', black: '#1d1d1e' };
// how a metal can be finished, and a paint. (roughness as every engine has it: squared inside; hand: how much handling shows, hair scratches and finger marks one hardly sees)
export const FINISH = {
    metal: { polished: { rough: 0.09, relief: 0.35, grain: 0.7, hand: 1 }, brushed: { rough: 0.32, relief: 0.5, grain: 0.8, brush: 1 }, blasted: { rough: 0.52, relief: 1, grain: 0.7 } },
    paint: { gloss: { rough: 0.50, coat: 1, coat_rough: 0.05, relief: 0.3, grain: 0.6, hand: 1 }, satin: { rough: 0.42, coat: 0, relief: 0.8 }, matt: { rough: 0.70, coat: 0 }, own: {} },
};
// titanium's oxide by the colour one calls for, in nanometres of film (filmColours() below reckons what they look like)
export const ANODISED = { straw: 22, bronze: 29, violet: 38, blue: 46, sky: 58 };

// ================================================================================================ the looks
// A LOOK names stuffs for kinds (what it leaves out stays as the family has it), and may say: like (the look it starts from), dust (the colour of what lies on it), wear, dirt, seams (factors over the whole part). A kind's entry is
//     '#rrggbb' or a name of PAINTS                         on a shell: that paint in the family's own ceramic finish; on a bare metal '#rrggbb' is a metal of that reflectance. A name of METALS: that metal, polished
//     { paint: '#rrggbb' or a name, finish: gloss | satin | matt }      { metal: 'gold' (or a reflectance), finish: polished | brushed | blasted }      { anodised: 'blue' (or nanometres; or '#rrggbb' = dyed aluminium), span: nm between the part's two ends, finish }
// and beside it any of: rough, coat, coat_rough, ior | seams (how strongly tone, lines and corners show, 1 as painted), dirt, wear (0 none, 1 as painted), grain (how far the shine varies), relief (the finest waves of the surface, 1 as painted), hand (how much handling shows on a polished or glossy face: hair scratches, finger marks; 1, 0 none),
//     ground (what a worn edge shows: a metal's name, or a primer's colour), ground_rough, wear_from, wear_to (on small parts: how much brighter than its face the page must show a place for the coat to be going, and gone), brush, chip (old paint comes off in flakes), patina (how thick the look's `dust` stands in the hollows: green on copper),
//     why (a word, where a number is meant to lie outside the rules)
export const STYLES = {
    family: { say: 'as it was drawn: fired white ceramic, titanium, red-brown braid' },
    // ---- paint and glaze on the white parts
    oxblood: { say: 'the family in a dark oxblood enamel', shell: { paint: '#6b2a27' } },
    bottle_green: { say: 'the family in a deep bottle green', shell: { paint: '#27483a' } },
    storm_blue: { say: 'the family in a grey storm blue', shell: { paint: '#3e5265' } },
    white: { say: 'the family in a clean cold white enamel', shell: { paint: 'white' } },
    ivory: { say: 'the family in ivory', shell: { paint: 'ivory' } },
    red: { say: 'the family in signal red', shell: { paint: 'red' } },
    blue: { say: 'the family in a deep clear blue', shell: { paint: 'blue' } },
    green: { say: 'the family in leaf green', shell: { paint: 'green' } },
    yellow: { say: 'the family in machine yellow', shell: { paint: 'yellow' } },
    black: { say: 'the family in black gloss', shell: { paint: 'black' } },
    ochre: { say: 'the family in an earthen glaze that thins to brown over its edges', shell: { paint: '#92643a', coat_rough: 0.08, seams: 1.3, wear: 1.3, ground: '#4a2f22', ground_rough: 0.45 } },
    celadon: { say: 'the family in a pale grey green glaze, deeper where it gathers in lines and corners', shell: { paint: '#8f9a7e', coat_rough: 0.07, seams: 1.35, wear: 1.1, ground: '#7a6a55', ground_rough: 0.45 } },
    // ---- black and gold
    black_gold: {
        say: 'black gloss lacquer, its lines laid in with gold; the great bones polished gold, screws and small parts blackened',
        shell: { paint: 'black', dirt: 0.25, wear: 1.5, ground: 'gold', ground_rough: 0.14 }, seam: { metal: 'gold', rough: 0.12 }, lining: { paint: '#202020', finish: 'matt' },
        metal: { metal: 'gold' }, contact: { metal: 'gold' }, latch: { metal: 'gold' },
        steel: { paint: '#212122', finish: 'satin', rough: 0.36, ior: 1.55, wear: 0.6, ground: 'gold', ground_rough: 0.15 }, dark: { paint: '#1f1f20', finish: 'satin', rough: 0.36, ior: 1.55 },
        claw: { paint: 'black', seams: 0.6, wear: 1, wear_from: 1.35, wear_to: 2.9, ground: 'gold', ground_rough: 0.12 },
        rubber: { paint: '#272727', finish: 'matt', rough: 0.62 }, pad: { paint: '#2a2928', finish: 'matt' }, braid: { paint: '#2e2a27', finish: 'satin' }, cord: { paint: '#292827', finish: 'satin' },
    },
    gold_black: {
        say: 'polished gold shells over a blackened machine, its edges rubbed to steel',
        shell: { metal: 'gold', dirt: 0.8, wear: 0.7, ground: 'nickel', ground_rough: 0.2 }, lining: { paint: '#2b2a29', finish: 'matt' }, contact: { metal: 'gold' },
        metal: { paint: '#212123', finish: 'satin', rough: 0.38, ior: 1.55, wear: 0.6, ground: 'steel', ground_rough: 0.25 }, steel: { paint: '#212123', finish: 'satin', rough: 0.34, ior: 1.55, wear: 0.6, ground: 'steel', ground_rough: 0.2 },
        dark: { paint: '#1f1f20', finish: 'satin', ior: 1.55 }, claw: { paint: 'black', seams: 0.5 }, latch: { paint: 'black' },
        rubber: { paint: '#272727', finish: 'matt', rough: 0.62 }, pad: { paint: '#2a2929', finish: 'matt' }, braid: { paint: '#2c2b2b', finish: 'satin' }, cord: { paint: '#2a2929', finish: 'satin' },
    },
    ivory_gold: {
        say: 'ivory porcelain, its lines and worn edges gold, gold bones and screws, dark claws dipped in gold', like: 'black_gold',
        shell: { paint: 'ivory', seams: 1.1, dirt: 0.7, ground: 'gold', ground_rough: 0.14 }, lining: { paint: '#b9ac8e', finish: 'satin' }, steel: { metal: 'gold', finish: 'brushed' },
        claw: { paint: '#26221e', seams: 0.6, wear: 1, wear_from: 1.35, wear_to: 2.9, ground: 'gold', ground_rough: 0.12 }, braid: { paint: '#5a2f27', finish: 'satin' }, cord: { paint: '#3a2f28', finish: 'satin' },
    },
    // ---- bare metals
    copper: {
        say: 'brushed copper over brass, dull green in its grooves and where water has stood', dust: '#7e9486', seam: { paint: '#6f8779', finish: 'matt', seams: 0.12 },
        shell: { metal: 'copper', finish: 'brushed', rough: 0.26, brush: 0.4, dirt: 1.6, patina: 0.66, seams: 1.35, wear: 0.4, ground: 'copper', ground_rough: 0.12, hand: 1 }, lining: { metal: 'copper', finish: 'blasted' }, metal: { metal: 'brass', finish: 'blasted', seams: 1.2, patina: 0.58 },
        steel: { metal: 'copper' }, contact: { metal: 'brass' }, claw: { metal: 'brass', seams: 1.2 }, braid: { paint: '#3a332c', finish: 'satin' },
    },
    brushed: {
        say: 'bare stainless steel, brushed round the limb',
        shell: { metal: 'steel', finish: 'brushed', seams: 1.2, wear: 0.5, ground: 'steel', ground_rough: 0.12 }, lining: { metal: 'steel', finish: 'blasted' }, metal: { metal: 'titanium', finish: 'blasted' }, claw: { metal: 'steel' }, braid: { paint: '#4d4b49', finish: 'satin' },
    },
    anodised: {
        say: 'titanium run through the bath: straw, violet and blue in bands along the limb',
        shell: { anodised: 31, span: 27, rough: 0.17, dirt: 0.6, ground: 'titanium', ground_rough: 0.15 }, steel: { anodised: 'straw' }, contact: { anodised: 'blue' }, claw: { anodised: 25, span: 12 }, lining: { metal: 'titanium', finish: 'blasted' }, metal: { metal: 'titanium', finish: 'blasted', rough: 0.46 },
        braid: { paint: '#2b2a2d', finish: 'satin' },
    },
    // ---- used hard
    field_worn: {
        say: 'matt field paint, chipped at the edges down to the red primer and the steel',
        shell: { paint: '#5f6553', finish: 'matt', seams: 1.15, dirt: 1.7, wear: 1.6, chip: 1, ground: 'iron', ground_rough: 0.42 }, lining: { paint: '#484c40', finish: 'matt' },
        metal: { paint: '#3b3c3d', finish: 'matt', rough: 0.60, wear: 1, ground: 'iron', ground_rough: 0.36 }, steel: { metal: 'iron', finish: 'blasted' }, contact: { metal: 'brass', rough: 0.32 }, braid: { paint: '#5c5240', finish: 'matt' }, cord: { paint: '#403c34', finish: 'matt' },
    },
};

// ================================================================================================ the mask's file
async function bytesOf(path, opts = {}) {
    const b = opts.bytes || globalThis.ASSETS?.[path];
    if (b) return b;
    if (opts.read) return new Uint8Array(await opts.read(path));
    if (globalThis.Deno) return await Deno.readFile(path);
    return new Uint8Array(await (await fetch(path)).arrayBuffer());
}

async function readPng(b) {
    // a grey PNG of 8 bits, not interlaced, as numbers (an image decoder may shift them by a colour profile, or divide them by an alpha), and its text
    const v = new DataView(b.buffer, b.byteOffset, b.byteLength), txt = {}, parts = [];
    let W = 0, H = 0;
    for (let i = 8; i < b.length;) {
        const n = v.getUint32(i), t = String.fromCharCode(...b.subarray(i + 4, i + 8)), d = b.subarray(i + 8, i + 8 + n);
        if (t === 'IHDR') {
            W = v.getUint32(i + 8); H = v.getUint32(i + 12);
            if (d[8] !== 8 || d[9] !== 0 || d[12] !== 0) throw new Error('[cyborg_styles] the mask is no plain grey PNG of 8 bits');
        } else if (t === 'IDAT') parts.push(d);
        else if (t === 'tEXt') { const z = d.indexOf(0), s = new TextDecoder('latin1'); txt[s.decode(d.subarray(0, z))] = s.decode(d.subarray(z + 1)); }
        else if (t === 'zTXt') { const z = d.indexOf(0); txt[new TextDecoder().decode(d.subarray(0, z))] = new TextDecoder('latin1').decode(await inflate([d.subarray(z + 2)])); }
        i += 12 + n;
    }
    const raw = await inflate(parts), out = new Uint8Array(W * H);
    for (let y = 0, r = 0, o = 0; y < H; y++) {
        const f = raw[r++];
        for (let x = 0; x < W; x++, r++, o++) {
            const a = x ? out[o - 1] : 0, u = y ? out[o - W] : 0;
            let p = 0;
            if (f === 1) p = a;
            else if (f === 2) p = u;
            else if (f === 3) p = (a + u) >> 1;
            else if (f === 4) {
                const c = x && y ? out[o - W - 1] : 0, q = a + u - c, pa = Math.abs(q - a), pb = Math.abs(q - u), pc = Math.abs(q - c);
                p = pa <= pb && pa <= pc ? a : pb <= pc ? u : c;
            }
            out[o] = raw[r] + p;
        }
    }
    return { W, H, data: out, text: txt };
}
async function inflate(parts) {
    return new Uint8Array(await new Response(new Blob(parts).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer());
}

const SEAM = 15;
let seed = 7;
function smaller(a, W, H) {
    // the next smaller copy: of four texels the stuff that most of them are (never a mean of two numbers that name things), and the mean of what that stuff's texels say about their marks. A drawn line that touches one of them stays a line, with the share
    // of the larger texel it still covers: it thins out with the distance, it never breaks into dots
    const w = W >> 1, h = H >> 1, out = new Uint8Array(w * h), q = [0, 0, 0, 0], k = [0, 0, 0, 0];
    for (let y = 0, o = 0; y < h; y++) for (let x = 0; x < w; x++, o++) {
        const i = 2 * y * W + 2 * x;
        q[0] = a[i]; q[1] = a[i + 1]; q[2] = a[i + W]; q[3] = a[i + W + 1];
        if (q[0] === q[1] && q[1] === q[2] && q[2] === q[3]) { out[o] = q[0]; continue; }
        let line = 0, coat = 0;
        for (let j = 0; j < 4; j++) {
            k[j] = q[j] >> 4;
            if (k[j] === SEAM) { line += q[j] & 15; k[j] = 1; }                   // (beside its line such a texel is shell)
            coat += k[j] === 1;
        }
        if (line >= 2 && coat >= 3) { out[o] = 240 + Math.min(15, (line + 2) >> 2 || 1); continue; }
        const m = k[0] === k[1] || k[0] === k[2] || k[0] === k[3] ? k[0] : k[1] === k[2] || k[1] === k[3] ? k[1] : k[2] === k[3] ? k[2] : k[0];
        let n = 0, d = 0, e = 0;
        for (let j = 0; j < 4; j++) if (k[j] === m) { n++; if (q[j] < 240) { d += (q[j] >> 2) & 3; e += q[j] & 3; } }
        seed = (seed * 1103515245 + 12345) & 0x7fffffff;                          // (the parts of a step are rounded at random, or a broad soft share would end in rings)
        out[o] = (m << 4) | (Math.min(3, Math.floor(d / n + (seed >> 8 & 255) / 256)) << 2) | Math.min(3, Math.floor(e / n + (seed >> 16 & 255) / 256));
    }
    return { data: out, width: w, height: h };
}

const MASKS = new Map();
export function maskOf(path, opts = {}) {                                          // (await it beforehand, and the first change of style has nothing to read)
    if (!MASKS.has(path)) MASKS.set(path, (async () => {
        const p = await readPng(await bytesOf(path, opts)), rec = JSON.parse(p.text.styles || 'null');
        if (rec?.format !== 2) throw new Error(`[cyborg_styles] ${path}: no mask of materials`);
        const levels = [{ data: p.data, width: p.W, height: p.H }];
        while (levels.at(-1).width > 8) { const l = levels.at(-1); levels.push(smaller(l.data, l.width, l.height)); }
        const t = new THREE.DataTexture(p.data, p.W, p.H, THREE.RedFormat, THREE.UnsignedByteType);
        t.mipmaps = levels;
        t.generateMipmaps = false;
        t.minFilter = t.magFilter = THREE.NearestFilter;
        t.colorSpace = THREE.NoColorSpace;
        t.unpackAlignment = 1;
        t.name = 'cyborg_kinds';
        t.needsUpdate = true;
        return { texture: t, record: rec, size: p.W, levels: levels.length };
    })());
    return MASKS.get(path);
}
// which mask belongs to which page: the caller's word (mask: a path), the part's own (material extras `styles`: a path), the file that brought the page, its material's name
const HERE = 'work/bestiary/cyborg_parts/styles/build/';
const HOOFED = 'work/bestiary/cyborg_parts/hoofed_leg/build/';
export const PAGES = {
    cyborg_leg: HERE + 'foreleg.styles.png',
    cyborg_arm: HERE + 'forearm.styles.png',
    [HOOFED + 'horse_hoofed_fore_L.glb']: HOOFED + 'horse_hoofed.styles.png',
    [HOOFED + 'stag_hoofed_fore_L.glb']: HOOFED + 'split_hoofed.styles.png',      // (fore and hind leg on one page)
    'work/bestiary/animals_in_progress/models/cyborg_plates_for_the_stag_beetle_WIP.glb': HERE + 'plating_stag_beetle.styles.png',
    'work/bestiary/animals_in_progress/models/cyborg_plates_for_the_axolotl_WIP.glb': HERE + 'plating_axolotl.styles.png',
};
const PLATES = /\/plating\/more\/out\/([^/]+)\/b\d+\/plating\.glb$/;               // (a set of plates is told by its wearer)
function maskPathOf(page, opts = {}) {
    const file = page.userData?.file, wearer = typeof file === 'string' ? file.match(PLATES)?.[1] : null;
    return opts.mask ?? page.userData?.styles ?? PAGES[file] ?? (wearer ? `${HERE}plating_${wearer}.styles.png` : null) ?? PAGES[page.name] ?? null;
}

// ================================================================================================ colours of a thin film on titanium
// oxide (n 2.4) on the metal, seen by the eye's three curves in daylight, for 0..FILM_TOP nm: straw at 22, violet at 37, deep blue at 45, sky blue at 60, pale at 80. Reckoned once, when a look asks for it
const FILM_N = 32, FILM_TOP = 124;
export function filmColours() {
    const g = (x, a, b, c) => Math.exp(-0.5 * ((x - a) / (x < a ? b : c)) ** 2), out = [];
    const cmf = (l) => [1.056 * g(l, 599.8, 37.9, 31.0) + 0.362 * g(l, 442.0, 16.0, 26.7) - 0.065 * g(l, 501.1, 20.4, 26.2), 0.821 * g(l, 568.8, 46.9, 40.5) + 0.286 * g(l, 530.9, 16.3, 31.1), 1.217 * g(l, 437.0, 11.8, 36.0) + 0.681 * g(l, 459.0, 26.0, 13.8)];
    const day = (l) => 1 + 0.10 * Math.sin((l - 420) / 90), nf = (l) => 2.32 + 0.028 / (l / 1000) ** 2 * 0.55;                                      // (daylight nearly flat; the oxide bends blue light a little more)
    const metal = (l) => { const t = (l - 400) / 300; return [2.05 + 0.95 * t, 2.90 + 0.75 * t]; };                                                 // titanium's own index, n and k, 400..700 nm
    const rgb = ([x, y, z]) => [3.2406 * x - 1.5372 * y - 0.4986 * z, -0.9689 * x + 1.8758 * y + 0.0415 * z, 0.0557 * x - 0.2040 * y + 1.0570 * z], white = [0, 0, 0];
    for (let l = 400; l <= 700; l += 10) { const c = cmf(l); for (let q = 0; q < 3; q++) white[q] += c[q] * day(l); }
    const W = rgb(white);                                                         // (what gives back all light is white)
    for (let i = 0; i < FILM_N; i++) {
        const d = FILM_TOP * i / (FILM_N - 1), X = [0, 0, 0];
        for (let l = 400; l <= 700; l += 10) {
            const n = nf(l), [mn, mk] = metal(l), a = (1 - n) / (1 + n), den = (n + mn) ** 2 + mk * mk, br = ((n - mn) * (n + mn) - mk * mk) / den, bi = 2 * n * mk / den;      // from air into the oxide, from the oxide into the metal (index mn - i mk)
            const b = 4 * Math.PI * n * d / l, cr = Math.cos(b), ci = -Math.sin(b), er = br * cr - bi * ci, ei = br * ci + bi * cr;
            const nr = a + er, dr = 1 + a * er, R = (nr * nr + ei * ei) / (dr * dr + a * a * ei * ei), c = cmf(l);
            for (let q = 0; q < 3; q++) X[q] += c[q] * R * day(l);
        }
        out.push(rgb(X).map((c, q) => Math.min(1, Math.max(0.012, c / W[q]))));
    }
    return out;
}
let FILM = null;

// ================================================================================================ one small picture of strokes, chips and clouds for every styled part (256 x 256, made here once)
let DETAIL = null;
const DETAIL_N = 256;
export function detailPixels() {
    // red: brushed strokes, green: the ragged field chips are cut from, blue: clouds, alpha: hair scratches
    const N = DETAIL_N, px = new Uint8Array(N * N * 4);
    const hash = (x, y, s) => { let h = (x * 374761393 + y * 668265263 + s * 974634777) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
    const noise = (x, y, nx, ny, s) => {                                          // smooth values on a lattice of nx by ny cells that closes on itself
        const gx = x / N * nx, gy = y / N * ny, i = Math.floor(gx), j = Math.floor(gy), u = gx - i, v = gy - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v);
        const h = (p, q) => hash(((p % nx) + nx) % nx, ((q % ny) + ny) % ny, s);
        return (h(i, j) * (1 - a) + h(i + 1, j) * a) * (1 - b) + (h(i, j + 1) * (1 - a) + h(i + 1, j + 1) * a) * b;
    };
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
        const o = 4 * (y * N + x);
        const st = 0.40 * noise(x, y, 128, 3, 1) + 0.32 * noise(x, y, 64, 2, 2) + 0.28 * noise(x, y, 256, 5, 3);                                          // strokes: fine across (x), long along (y)
        const ch = 0.50 * noise(x, y, 16, 16, 4) + 0.30 * noise(x, y, 37, 37, 5) + 0.20 * noise(x, y, 90, 90, 6);                                         // the ragged field chips are cut from
        const cl = 0.6 * noise(x, y, 5, 5, 7) + 0.4 * noise(x, y, 11, 11, 8);
        px[o] = 255 * Math.min(1, Math.max(0, (st - 0.5) * 2.2 + 0.5)); px[o + 1] = 255 * Math.min(1, Math.max(0, (ch - 0.5) * 1.9 + 0.5)); px[o + 2] = 255 * cl;
    }
    for (let i = 0; i < 38; i++) {                                                // a scratch: a hair's breadth, long, a little bent, thin at both ends, nearly all of them faint; most run one way, as a sleeve or a cloth wipes
        const r = (s) => hash(i, 77, s);
        let x = r(1) * N, y = r(2) * N, a = r(3) < 0.82 ? 1.2 + 0.5 * (r(4) + r(8) - 1) : 6.2832 * r(4);
        const n = 60 + 260 * r(5) * r(5), bend = (r(6) - 0.5) * 0.009, deep = 0.12 + 0.70 * r(7) ** 4;
        for (let j = 0; j < n; j++, x += Math.cos(a), y += Math.sin(a), a += bend) {
            const d = deep * Math.min(1, 5 * Math.min(j, n - j) / n), i0 = Math.floor(x), j0 = Math.floor(y);
            for (let v = 0; v < 2; v++) for (let u = 0; u < 2; u++) {
                const o = 4 * ((((j0 + v) % N + N) % N) * N + ((i0 + u) % N + N) % N) + 3, w = (1 - Math.abs(x - i0 - u)) * (1 - Math.abs(y - j0 - v));
                px[o] = Math.max(px[o], 255 * Math.min(1, 1.3 * w) * d);
            }
        }
    }
    return px;
}
function detail() {
    if (DETAIL) return DETAIL;
    const t = new THREE.DataTexture(detailPixels(), DETAIL_N, DETAIL_N, THREE.RGBAFormat, THREE.UnsignedByteType);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.magFilter = THREE.LinearFilter;
    t.minFilter = THREE.LinearMipmapLinearFilter;
    t.generateMipmaps = true;
    t.anisotropy = 4;
    t.colorSpace = THREE.NoColorSpace;
    t.name = 'cyborg_style_detail';
    t.needsUpdate = true;
    return (DETAIL = t);
}

// ================================================================================================ from a look to numbers
function colourOf(c) {
    if (Array.isArray(c)) return c.slice(0, 3).map(Number);
    if (c?.isColor) return [c.r, c.g, c.b];
    if (typeof c === 'string') { const q = new THREE.Color(PAINTS[c] ?? c); return [q.r, q.g, q.b]; }
    throw new Error(`[cyborg_styles] no colour: ${JSON.stringify(c)}`);
}
const isColour = (v) => typeof v === 'string' || Array.isArray(v) || !!v?.isColor;

const BARE = new Set(['metal', 'steel', 'dark', 'contact', 'claw']);              // what is bare metal on the family's page
function entryOf(kind, v, was = {}) {
    // one kind's entry in full: { colour, metal: 0 | 1, rough, coat, ... }; was: what the look before it said
    if (isColour(v)) v = PAINTS[v] ? { paint: v, finish: 'own' } : METALS[v] ? { metal: v } : v in ANODISED ? { anodised: v } : BARE.has(kind) ? { metal: v, finish: 'own' } : { paint: v, finish: 'own' };
    const { paint, metal, anodised, finish, span, ...rest } = v, named = typeof metal === 'string' || Array.isArray(metal);
    for (const [c, what, tables] of [[paint, 'paint', [PAINTS]], [metal, 'metal', [METALS]], [anodised, 'colour of titanium', [ANODISED]], [rest.ground, 'metal or paint', [METALS, PAINTS]]]) {
        if (typeof c === 'string' && !tables.some((t) => c in t) && !/^(#[0-9a-f]{3,8}|rgb|hsl)/i.test(c)) throw new Error(`[cyborg_styles] ${kind}: '${c}' is no ${what} (${tables.map((t) => Object.keys(t).join(', ')).join(', ')}) and no '#rrggbb'`);
    }
    let e = { ...was };
    if (paint != null) e = { colour: colourOf(paint), family: 'paint', metal: 0, ior: 1.5, coat: 0, ...FINISH.paint[finish ?? 'gloss'] };
    else if (named) e = { colour: METALS[metal] ?? colourOf(metal), family: 'metal', metal: 1, coat: 0, edges: 0, measured: !!METALS[metal], ...FINISH.metal[finish ?? 'polished'] };
    else if (anodised != null) {
        const dyed = isColour(anodised) && typeof anodised !== 'number' && !(anodised in ANODISED);
        e = { family: 'metal', metal: 1, coat: 0, edges: 0, ...FINISH.metal[finish ?? 'polished'], ...(dyed ? { colour: colourOf(anodised), why: 'dyed aluminium' } : { colour: METALS.titanium, film: ANODISED[anodised] ?? Number(anodised), film_span: span ?? 0, why: 'an oxide film' }) };
    } else {
        if (metal != null) e.metal = metal;
        if (rest.colour != null) rest.colour = colourOf(rest.colour);
    }
    if (finish && !['own', ...Object.keys(FINISH.paint), ...Object.keys(FINISH.metal)].includes(finish)) throw new Error(`[cyborg_styles] no finish '${finish}' (paint: ${Object.keys(FINISH.paint).join(', ')}; metal: ${Object.keys(FINISH.metal).join(', ')})`);
    return { ...e, ...rest };
}

export function lookOf(style, seen = 0) {
    // a name, a colour (the shells'), or an object: { like, <kind>: colour or entry, dust, wear, dirt, seams } -> one flat look
    if (style == null || style === false) return {};
    if (isColour(style) && !STYLES[style]) {
        if (typeof style === 'string' && !/^(#[0-9a-f]{3,8}|rgb|hsl)/i.test(style)) throw new Error(`[cyborg_styles] no style '${style}' (have: ${Object.keys(STYLES).join(', ')}; or { shell: '#rrggbb' })`);
        return lookOf({ shell: style }, seen + 1);
    }
    if (typeof style === 'string') return lookOf(STYLES[style], seen + 1);
    const base = style.like && seen < 6 ? lookOf(style.like, seen + 1) : {}, out = { ...base };
    for (const [k, v] of Object.entries(style)) {
        if (k === 'like' || v == null) continue;
        if (KINDS.includes(k)) out[k] = entryOf(k, v, base[k]);
        else if (['say', 'dust', 'wear', 'dirt', 'seams', 'span'].includes(k)) out[k] = v;
        else throw new Error(`[cyborg_styles] '${k}' is no kind of stuff (${KINDS.join(', ')}) and no number of a look (dust, wear, dirt, seams)`);
    }
    return out;
}

export function faultsOf(look, name = '') {
    // what in a look is no real stuff: a word for each (the console says them once when a part is dressed)
    const out = [], say = (k, t) => out.push(`${name ? name + ', ' : ''}${k}: ${t}`), f = (c) => c.map((x) => x.toFixed(2)).join(' '), f3 = (c) => c.map((x) => x.toFixed(3)).join(' ');
    for (const k of KINDS) {
        const e = look[k];
        if (!e || e.colour == null) continue;
        const c = e.colour, hi = Math.max(...c), lo = Math.min(...c), m = e.metal ?? 0;
        if (m !== 0 && m !== 1) say(k, `metalness ${m}: a stuff is a metal (1) or it is none (0)`);
        else if (m === 1) {
            if ((e.coat ?? 0) > 0) say(k, 'a clear coat on bare metal');
            if (hi < 0.5 && !e.measured && !e.why) say(k, `a metal that gives back only ${f(c)}: darker than any clean metal (say why: '...' if it is meant)`);
            if (hi > 1.001) say(k, `a metal that gives back more than it gets: ${f(c)}`);
        } else {
            if (Math.max(...c) < 0.0095 && !e.why) say(k, `a paint as dark as ${f3(c)}: the blackest that are sold give back 0.01`);
            else if (lo < 0.0075 && !e.why) say(k, `a paint as pure as ${f3(c)}: no real one swallows a third of the light whole`);
            if (hi > 0.86 && !e.why) say(k, `a paint as bright as ${f(c)}: fresh snow is 0.85`);
            if ((e.ior ?? 1.5) < 1.3 || (e.ior ?? 1.5) > 1.8) say(k, `ior ${e.ior}: paints, glazes and oxides lie between 1.4 and 1.7`);
        }
        if (e.rough != null && (e.rough < 0.02 || e.rough > 1)) say(k, `roughness ${e.rough}`);
    }
    return out;
}

const NEEDS = { coat: (e) => (e.coat ?? 0) > 0, film: (e) => (e.film ?? 0) > 0, brush: (e) => (e.brush ?? 0) > 0, chip: (e) => (e.chip ?? 0) > 0, hand: (e) => (e.hand ?? 0) > 0 };
export function needsOf(look) {
    // what a look asks of the shader beyond colours: a clear coat, a film of oxide, brushed strokes, chips, the traces of handling
    const out = {};
    for (const [n, f] of Object.entries(NEEDS)) out[n] = KINDS.some((k) => look[k] && f(look[k]));
    return out;
}

const four = (v) => (Array.isArray(v) ? v : [v.x, v.y, v.z, v.w]);
function fill(rows, look, clean) {
    // the look as numbers for the shader: ROWS rows a kind
    const wear = look.wear ?? 1, dirt = look.dirt ?? 1, seams = look.seams ?? 1;
    KINDS.forEach((n, i) => {
        if (n === 'seam' && !look.seam) { for (let r = 0; r < ROWS; r++) rows[i * ROWS + r].set(...four(rows[ROWS + r])); return; }      // (a drawn line without a word of its own is a dark place on its shell)
        const ref = clean[n] || [0.5, 0.5, 0.5, 0.5, 0], e = look[n] || {}, asIs = !look[n], c = e.colour ?? ref.slice(0, 3), R = (r, a, b, d, f) => rows[i * ROWS + r].set(a, b, d, f);
        const split = n === 'shell' ? (asIs && look.wear == null && look.dirt == null ? 0 : 1) : (e.wear == null ? 0 : 1);
        const g = e.ground == null ? (n === 'shell' ? [0.150, 0.146, 0.142] : c) : METALS[e.ground] ?? colourOf(e.ground);
        R(0, ref[0], ref[1], ref[2], ref[3]);                                     // the clean stuff on the page, and its shine
        R(1, c[0], c[1], c[2], Math.min(1, e.rough ?? ref[3]));                   // the new stuff
        R(2, e.metal ?? ref[4], e.coat ?? 0, e.coat_rough ?? 0.05, e.ior ?? 1.5);
        R(3, (e.seams ?? 1) * seams, (e.dirt ?? 1) * dirt, (e.wear ?? 1) * wear, e.grain ?? 1);
        R(4, g[0], g[1], g[2], e.ground_rough ?? 0.45);                           // what lies under it
        R(5, METALS[e.ground] ? 1 : 0, e.hand ?? 0, e.relief ?? 1, split);
        R(6, e.film ?? 0, e.film_span ?? 0, e.brush ?? 0, e.chip ?? 0);
        R(7, ref[4], n === 'shell' ? 1 : 0, e.edges ?? 1, e.patina ?? 0);
        R(8, e.wear_from ?? 1.10, e.wear_to ?? 1.40, asIs ? 0 : 1, 0);
    });
}

export function numbersOf(style, clean) {
    // the same numbers as plain rows, for a check or another renderer
    const rows = Array.from({ length: SLOTS * ROWS }, () => { const v = [0, 0, 0, 0]; v.set = (...a) => { a.forEach((x, i) => { v[i] = x; }); }; return v; });
    fill(rows, lookOf(style), clean);
    return rows.map((v) => [...v]);
}

// ================================================================================================ the material
function build(page, base, mask, needs) {
    // page: the part's own material as its file brought it (its three maps); base: the family's material on it (its glow stays); -> { material, rows, span, dust }
    const { uv, texture, textureLoad, uniformArray, uniform, vec2, vec3, vec4, float, int, ivec2, normalMap, dFdx, dFdy, positionGeometry, normalGeometry, positionView, normalView, positionViewDirection, TBNViewMatrix, cross, select } = THREE;
    const rowsV = Array.from({ length: SLOTS * ROWS }, () => new THREE.Vector4()), rows = uniformArray(rowsV, 'vec4');
    const U = { dust: uniform(new THREE.Vector3(0.330, 0.290, 0.235)), along: uniform(new THREE.Vector3(0, 1, 0)), span: uniform(new THREE.Vector2(0, 1)), wave: uniform(Math.log2((mask.record.px_per_mm ?? 6) * 2.2)) };
    const st = uv(), B = texture(page.map, st).rgb, orm = texture(page.roughnessMap, st), LUM = vec3(0.2126, 0.7152, 0.0722);

    // ---- which stuff: four neighbours of the mask, at the level that fits the distance
    const S = float(mask.size), gx = dFdx(st).mul(S), gy = dFdy(st).mul(S);
    const far0 = gx.dot(gx).max(gy.dot(gy)).max(1e-9).log2().mul(0.5).toVar(), lod = far0.add(0.5).floor().clamp(0, mask.levels - 1), W = S.div(lod.exp2());
    const q = st.mul(W).sub(0.5), f = q.fract(), b = q.floor();
    const tap = (x, y) => textureLoad(mask.texture, ivec2(b.add(vec2(x, y)).clamp(vec2(0), vec2(W.sub(1)))), int(lod)).r.mul(255).add(0.5).floor();
    const taps = [[0, 0, f.x.oneMinus().mul(f.y.oneMinus())], [1, 0, f.x.mul(f.y.oneMinus())], [0, 1, f.x.oneMinus().mul(f.y)], [1, 1, f.x.mul(f.y)]].map(([x, y, w]) => { const t = tap(x, y), k = t.div(16).floor(), lo = t.sub(k.mul(16)), isLine = k.step(SEAM - 0.5); return { w, k, lo: lo.mul(isLine.oneMinus()), c: isLine.mix(float(1), lo.div(15)), line: isLine }; });      // c: how much of the texel is this stuff (a line's texel is shell beside the line)
    const sum = (g) => taps.map((t) => g(t).mul(t.w)).reduce((a, c) => a.add(c));
    const beside = sum((t) => t.c.oneMinus()).toVar(), R = Array.from({ length: ROWS }, (_, r) => sum((t) => rows.element(int(t.k.mul(ROWS).add(r))).mul(t.c)).add(rows.element(int(ROWS + r)).mul(beside)).toVar());
    const pDust = sum((t) => t.lo.div(4).floor().div(3)).toVar(), pWear = sum((t) => t.lo.sub(t.lo.div(4).floor().mul(4)).div(3)).toVar();

    // ---- the marks: the page against its clean stuff
    const ref = R[0].rgb.max(vec3(0.002)), l = B.dot(LUM).div(ref.dot(LUM)).toVar(), split = R[5].w, isShell = R[7].y;
    // (a strong colour of the page's own must not shimmer through a new stuff: of a sea green shell only light and dark are taken over, of a white one the hue of its marks too; what no style has named keeps everything)
    const hue = R[8].z.oneMinus().max(ref.r.min(ref.g).min(ref.b).div(ref.r.max(ref.g).max(ref.b)).smoothstep(0.50, 0.83)), ratio = hue.mix(vec3(l), B.div(ref));
    const loss = l.oneMinus().clamp(0, 1), dR = orm.g.sub(R[0].w);
    const pD = pDust.mul(split).mul(isShell), pW = pWear.mul(split).mul(isShell), rest = pD.add(pW).oneMinus().clamp(0, 1);
    const scuff = dR.div(loss.mul(1.1).add(0.03)).clamp(0, 1);                                                 // a scuff breaks the shine, a worn edge does not
    const dust = loss.mul(pD).mul(2.0).mul(R[3].y).add(orm.r.oneMinus().smoothstep(0.16, 0.56).mul(R[7].w)).clamp(0, 0.88);      // (patina: what grows in the hollows, where the page itself is shaded, whatever dirt was painted there)
    const edgeS = loss.mul(pW).mul(3.4).mul(scuff.oneMinus()).mul(R[3].z).toVar();                              // on a shell: the coat's thin places
    const edgeM = l.sub(R[8].x).div(R[8].y.sub(R[8].x).max(0.02)).sub(pWear.oneMinus().mul(1.2)).clamp(0, 1).mul(isShell.oneMinus()).mul(split).mul(R[3].z);      // on a coated metal: the edges the page shows rubbed bright, broader and thinner and here and there spared, as the mask says

    // ---- the drawn relief: its forms and edges whole, its finest waves (a moulding's orange peel, a brush's strokes) as calm as the stuff is polished: the page's own direction against the mean of the two millimetres round it. What differs little is a
    // wave and is taken back; what differs much is an edge and stays. (Never toward the mesh's own normal: the page also carries what the light mesh leaves out of the form, and a mirror would show its facets)
    // (on a polished face, seen so near that the page's own texels show, its directions are read through a smooth curve instead of from texel to texel in straight lines, which a mirror shows as a row of dashes along every drawn line: a cubic B-spline in
    // four reads, and only there)
    const straight = texture(page.normalMap, st).toVar(), nearBy = far0.smoothstep(-0.6, 0.4).oneMinus().mul(R[5].z.oneMinus().mul(1.55).clamp(0, 1)).toVar();
    const curved = () => {
        const N = page.normalMap.image?.width || mask.size, p = st.mul(N).sub(0.5), i = p.floor(), t = p.sub(i), u = t.oneMinus(), t2 = t.mul(t), t3 = t2.mul(t);
        const w0 = u.mul(u).mul(u).div(6), w1 = float(4).sub(t2.mul(6)).add(t3.mul(3)).div(6), w3 = t3.div(6), g0 = w0.add(w1).toVar(), g1 = g0.oneMinus().toVar(), a = i.add(w1.div(g0)).sub(0.5).div(N).toVar(), b = i.add(w3.div(g1)).add(1.5).div(N).toVar();
        const at = (x, y) => texture(page.normalMap, vec2(x, y)).level(0);
        return at(a.x, a.y).mul(g0.x).add(at(b.x, a.y).mul(g1.x)).mul(g0.y).add(at(a.x, b.y).mul(g0.x).add(at(b.x, b.y).mul(g1.x)).mul(g1.y));
    };
    const nmap = needs.hand ? nearBy.mix(straight, curved()).toVar() : straight, nt = nmap.xyz.mul(2).sub(1), far = texture(page.normalMap, st).level(lod.add(1.5).max(U.wave)).xyz.mul(2).sub(1), wave = nt.xy.sub(far.xy);
    const ridge = wave.length().smoothstep(0.10, 0.34);

    // ---- the new stuff
    const cap = float(0.985).div(R[1].r.max(R[1].g).max(R[1].b).max(0.02));                                     // nothing gives back more light than it gets
    const shade = ratio.max(vec3(0.004)).pow(vec3(rest.mul(l.smoothstep(0.98, 1.04).mix(R[3].x, R[7].z)))), over = shade.r.max(shade.g).max(shade.b).max(1e-3), tone = shade.mul(over.min(cap).div(over));
    // a metal is a metal and dirt is dirt: where the page's own dirt covers bare metal by more than half it is dirt, elsewhere metal (R[8].z: only on stuffs a style has named; what stays the family's stays as it was painted)
    const paged = R[8].z.mix(orm.b, orm.b.smoothstep(0.40, 0.60));
    let colour = R[1].rgb.mul(tone), rough = R[1].w.add(dR.mul(R[3].w).mul(pD.mul(0.8).oneMinus())), metal = R[2].x.mul(R[7].x.mix(float(1.0), paged)), worn = edgeS.add(edgeM).clamp(0, 1);
    // (.mix is called on the factor: a.mix(b, c) = mix(b, c, a))
    let touched = float(0);
    if (needs.hand) {
        // what handling leaves on a polished face: hair scratches, more of them where it was gripped, and finger marks, both only in the shine. Laid on the page itself (47 and 71 mm to a tile): it moves with the part
        const mm = mask.size / (mask.record.px_per_mm ?? 6), D = detail(), p = texture(D, st.mul(mm / 47)), r = texture(D, st.mul(mm / 71).add(vec2(0.37, 0.61)));
        const grip = p.b.add(r.b).mul(0.5).smoothstep(0.47, 0.62);
        touched = p.a.max(r.a).mul(grip.mul(0.75).add(0.25)).mul(0.26).add(grip.mul(0.045)).add(ridge.mul(0.13)).mul(R[5].y);      // (and no polishing wheel reaches the wall of a groove or a sharp edge: there the mirror is duller, and the page's texels do not glitter in it)
        rough = rough.add(touched.mul(R[2].y.oneMinus()));                                                     // (under a clear coat it is the coat that is scratched)
    }

    if (needs.film || needs.brush || needs.chip) {
        // places in the bind, in metres: they do not swim when a joint turns and no chart's seam shows
        const P = positionGeometry, N = normalGeometry, A = U.along, s = P.dot(A);
        const e1 = cross(A, vec3(0.31, 0.17, 0.94)).normalize(), e2 = cross(A, e1), a1 = P.dot(e1), a2 = P.dot(e2), n1 = N.dot(e1), n2 = N.dot(e2);
        const wy = n1.mul(n1).div(n1.mul(n1).add(n2.mul(n2)).add(1e-4)).sub(0.5).mul(2.2).add(0.5).clamp(0, 1), D = detail();
        const two = (u, v) => wy.mix(texture(D, vec2(a1.mul(u), s.mul(v))), texture(D, vec2(a2.mul(u), s.mul(v))));
        if (needs.chip) {
            // old paint: it goes along every edge, thinning out within a finger's breadth of it (where the page's relief turns: its mean over 2 mm against its mean over 9), where the page is worn, and in one or two places of a face where something struck
            // it; elsewhere it is whole. A flake leaves bare metal with a thin rim of primer round it
            const wide = texture(page.normalMap, st).level(lod.add(1.5).max(U.wave.add(2.0))).xy.mul(2).sub(1), near = far.xy.sub(wide).length().smoothstep(0.05, 0.30);
            const n = two(27, 27).g.mul(0.74).add(two(97, 97).g.mul(0.26)), rim = ridge.mul(orm.r).mul(0.44), hit = two(7.3, 7.3).b.smoothstep(0.70, 0.86);
            const w = edgeS.mul(1.2).max(rim.max(near.mul(orm.r).mul(0.17)).max(hit.mul(0.14)).mul(R[3].z)), here = w.smoothstep(0.04, 0.12).mul(sum((t) => t.line.mul(t.c)).smoothstep(0.0, 0.2).oneMinus());      // (here: where nothing rubs and nothing struck, not one flake is off; nor out of a drawn line, which would become a row of dashes)
            const at = (t) => w.sub(t).add(n.sub(0.5).mul(0.95)).div(0.05).add(0.5).clamp(0, 1).mul(here);
            const primer = at(0.33).mul(R[6].w), bare = at(0.375).mul(R[6].w);
            colour = primer.mix(colour, vec3(0.128, 0.050, 0.032).mul(n.mul(0.5).add(0.75)));
            rough = primer.mix(rough, float(0.80));
            worn = R[6].w.mix(worn, bare);
        }
        if (needs.film) {
            FILM = FILM || filmColours();
            const lut = uniformArray(FILM.map((c) => new THREE.Vector4(c[0], c[1], c[2], 0)), 'vec4');
            const v = s.sub(U.span.x).div(U.span.y.sub(U.span.x)).clamp(0, 1), cloud = two(5.5, 5.5).b.sub(0.5).mul(2).add(two(17, 17).b.sub(0.5).mul(0.8));
            const band = v.sub(0.5).mul(2.0).add(cloud.mul(0.55)), cosV = normalView.dot(positionViewDirection).clamp(0, 1), cosT = float(1).sub(cosV.mul(cosV).oneMinus().div(5.76)).sqrt();
            const nm = R[6].x.add(R[6].y.mul(0.5).mul(band)).sub(worn.mul(14)).max(0).mul(cosT), x = nm.div(FILM_TOP).mul(FILM_N - 1).clamp(0, FILM_N - 1.001), i = x.floor(), t = x.sub(i);
            const film = t.mix(lut.element(int(i)).rgb, lut.element(int(i.add(1))).rgb);
            colour = R[6].x.div(2).clamp(0, 1).mix(colour, film.mul(tone));
            worn = worn.mul(R[6].x.div(2).clamp(0, 1).mul(0.75).oneMinus());
        }
        if (needs.brush) {
            // brushed round the limb, as a turned or belted sleeve is: hairs of 0.1 to 0.3 mm that run one to five centimetres; from a step away nothing is left of them but the way the light is drawn out along the limb
            const round = (u, v) => wy.mix(texture(D, vec2(s.mul(u), a1.mul(v))), texture(D, vec2(s.mul(u), a2.mul(v)))).r.sub(0.5);
            const k = round(53, 8.3).mul(0.55).add(round(97, 15.7).mul(0.45)), br = R[6].z.mul(worn.oneMinus());
            colour = colour.mul(k.mul(0.09).mul(br).add(1));
            rough = rough.add(k.mul(0.10).mul(br));
            U.brush = br;
            U.s = s;
        }
    }
    // the coat worn through: what lies under it. It is there or it is gone: the border is as sharp as a chip's
    worn = worn.smoothstep(0.38, 0.62);
    colour = worn.mix(colour, R[4].rgb.mul(shade.r.min(1).mul(0.35).add(0.65)));
    rough = worn.mix(rough, R[4].w.add(dR.max(0).mul(0.5)));
    metal = worn.mix(metal, R[5].x);
    // a page whose own paint is chipped (the old sea green of the bear's plates): where a shell that is no metal shows metal, the coat is gone there in every colour; the page's own bare metal stands in the chip, or the style's ground if that is one
    const gone = orm.b.smoothstep(0.40, 0.60).mul(isShell).mul(R[7].x.oneMinus()).mul(R[8].z).mul(R[3].z.mul(2.0).clamp(0, 1)).toVar();
    colour = gone.mix(colour, R[5].x.mix(B, R[4].rgb));
    rough = gone.mix(rough, R[5].x.mix(orm.g, R[4].w));
    metal = gone.mix(metal, float(1.0));
    // what lies on it: on paint a veil of its own colour; a metal under a thin veil is still a metal, only duller, under a thick one it is dust
    const thick = dust.smoothstep(0.40, 0.60), veil = metal.mix(dust, thick);
    colour = veil.mix(colour.mul(metal.mul(dust).mul(0.45).oneMinus()), U.dust);
    rough = dust.mix(rough, float(0.90));
    metal = metal.mul(thick.oneMinus());

    const calm = (r) => { const k = wave.length().smoothstep(0.03, 0.24).mix(r, float(1.0)); return vec3(far.xy.add(wave.mul(k)), k.mix(far.z, nt.z)).mul(0.5).add(0.5); };
    // A BRIGHT LINE NARROWER THAN A PIXEL BREAKS INTO DOTS: where the page's smaller copies say that directions differ inside this pixel, the stuff is that much rougher (after mech_forearm.js steady())
    const len = nt.length().add(0.008).clamp(0.2, 0.99999), r2 = len.mul(len), spread = r2.oneMinus().div(len.mul(float(3.0).sub(r2))).mul(4.0).min(0.25);
    const steady = (r) => r.clamp(0.03, 1.0).pow(4.0).add(spread).min(1.0).pow(0.25);

    const m = new THREE.MeshPhysicalNodeMaterial();
    m.colorNode = colour;
    m.roughnessNode = steady(rough);
    m.metalnessNode = metal.clamp(0, 1);
    m.normalNode = normalMap(calm(worn.mix(R[5].z, float(1.0))));
    m.aoNode = orm.r;
    m.iorNode = worn.mix(R[2].w, float(1.5));
    if (base?.emissiveNode) m.emissiveNode = base.emissiveNode;
    for (const k of ['side', 'shadowSide', 'positionNode', 'polygonOffset', 'polygonOffsetFactor', 'polygonOffsetUnits', 'fog']) if (base?.[k] != null) m[k] = base[k];      // (how the part is drawn is none of a style's business)
    if (needs.coat) {
        m.clearcoatNode = R[2].y.mul(worn.max(gone).oneMinus()).mul(dust.mul(0.85).oneMinus());
        m.clearcoatRoughnessNode = steady(R[2].z.add(dR.max(0).mul(R[3].w).mul(0.6)).add(touched));
        // COAT AND PAINT ARE THE SAME RESIN (ior 1.5 on 1.5): no second mirror lies between them, or black would be grey. (three r184 has a specularIntensityNode and never reads it: so the base layer's own reflection is taken back right after the engine has set it)
        const P = THREE.TSL ?? THREE, usual = m.setupSpecular, open = m.clearcoatNode.oneMinus();
        if (usual && P.specularColorBlended && P.specularF90) m.setupSpecular = function (...a) {
            usual.apply(this, a);
            P.specularColor.mulAssign(open);
            P.specularColorBlended.assign(P.metalness.mix(P.specularColor, P.diffuseColor.rgb));
            P.specularF90.assign(P.metalness.mix(open, float(1.0)));
        };
        else m.iorNode = m.clearcoatNode.mix(m.iorNode, float(1.0));                                           // (nearly the same: only at a grazing angle a breath of it is left)
        m.clearcoatNormalNode = normalMap(calm(R[5].z.mul(0.5)));
    }
    if (needs.brush) {
        // which way the strokes lie on the screen: square to the direction in which the place along the limb grows, on the surface as it stands now (no tangent of any chart, no joint has to be asked)
        const N = normalView, px = dFdx(positionView), py = dFdy(positionView), r1 = cross(py, N), r2_ = cross(N, px), det = px.dot(r1), g = r1.mul(dFdx(U.s)).add(r2_.mul(dFdy(U.s))).mul(det.sign());
        const across = g.div(g.length().max(1e-9));                                                             // (across the strokes: that way the light is drawn out)
        m.anisotropyNode = vec2(across.dot(TBNViewMatrix[0]), across.dot(TBNViewMatrix[1])).mul(U.brush.mul(0.45));
    }
    m.name = (page.name || 'cyborg') + '_styled';
    return { material: m, rows: rowsV, U };
}

// ================================================================================================ on a part, on a creature
const BASE = new WeakMap(), DRESSED = new WeakMap(), ASKED = new WeakMap(), TOLD = new Set();     // mesh -> the family's material it came with; mesh -> its styled dress; mesh -> the newest wish; what has been said once

async function dress(meshes, style, opts = {}) {
    // one look for all these meshes. All that wear the same page share one material (a leg's three levels, its left and its right one): one shader to make, one set of numbers to change; whoever is asked to look different later gets its own
    const look = lookOf(style), plain = !KINDS.some((k) => look[k]) && look.wear == null && look.dirt == null && look.seams == null, me = {}, byPage = new Map();
    for (const m of meshes) {
        if (!BASE.has(m)) BASE.set(m, m.material);
        const page = opts.page ?? BASE.get(m)?.userData?.page;
        if (!page?.map) throw new Error(`[cyborg_styles] ${m.name || 'this mesh'} wears no cyborg page`);
        ASKED.set(m, me);
        if (!byPage.has(page)) byPage.set(page, []);
        byPage.get(page).push(m);
    }
    const all = opts.ready === 'all' ? Object.fromEntries(Object.keys(NEEDS).map((n) => [n, true])) : opts.ready ? needsOf(lookOf(opts.ready)) : {}, want = needsOf(look);
    if (!plain) for (const t of faultsOf(look, typeof style === 'string' ? style : '')) if (!TOLD.has(t)) { TOLD.add(t); console.warn(`[cyborg_styles] no real stuff: ${t}`); }
    for (const [page, group] of byPage) {
        const leave = (m) => { const d = DRESSED.get(m); if (d) { d.users.delete(m); if (!d.users.size) d.material.dispose(); DRESSED.delete(m); } };
        if (plain) { for (const m of group) { m.material = BASE.get(m); leave(m); } continue; }
        const path = maskPathOf(page, opts), once = (t) => { if (!TOLD.has(t)) { TOLD.add(t); console.warn(`[cyborg_styles] ${t}`); } };
        let mask = null;
        if (path) try { mask = await maskOf(path, opts); } catch (e) { MASKS.delete(path); if (opts.mask) throw e; once(`${path} cannot be read (${String(e.message).slice(0, 90)})`); }
        if (!mask) {                                                              // (an older part, say an eye or a tentacle: it keeps its own look, the others change)
            once(`no mask of materials is known for the page '${page.name}': it stays as it is`);
            continue;
        }
        if (page.userData?.file && mask.record.page && page.userData.file !== mask.record.page) once(`${path} was made for ${mask.record.page}, this page came with ${page.userData.file}: is it the same drawing?`);
        const now = group.filter((m) => ASKED.get(m) === me);      // (somebody wished for another look meanwhile: his word is the newer one)
        if (!now.length) continue;
        let d = DRESSED.get(now[0]);
        if (d && ([...d.users].some((m) => !now.includes(m)) || Object.keys(want).some((n) => want[n] && !d.needs[n]))) d = null;
        if (!d) {
            // (a new shader only where a look asks for something the part's shader cannot do yet; colours, shine, wear and dirt never do)
            const had = DRESSED.get(now[0])?.needs, needs = Object.fromEntries(Object.keys(NEEDS).map((n) => [n, !!(want[n] || all[n] || had?.[n])]));
            d = { page, needs, mask, users: new Set(), ...build(page, BASE.get(now[0]), mask, needs) };
            const A = new THREE.Vector3(...(mask.record.along ?? [0, 1, 0])).normalize(), p = now[0].geometry.attributes.position, v = new THREE.Vector3();
            let lo = Infinity, hi = -Infinity;
            for (let i = 0; i < p.count; i += 7) { const q = v.fromBufferAttribute(p, i).dot(A); lo = Math.min(lo, q); hi = Math.max(hi, q); }
            d.U.along.value.copy(A);
            d.U.span.value.set(lo, hi);
        }
        fill(d.rows, look, mask.record.clean);
        d.U.dust.value.set(...(look.dust != null ? colourOf(look.dust) : [0.330, 0.290, 0.235]));
        for (const m of now) if (DRESSED.get(m) !== d) { m.material = d.material; leave(m); d.users.add(m); DRESSED.set(m, d); }
    }
    return look;
}

export function cyborgMeshes(target, part) {
    // every mesh under a group (or of a creature) that wears a cyborg page; part: a number (which of the creature's parts), a kind, a chain's name
    const root = target?.isObject3D ? target : target?.group ?? target?.mesh ?? target, rows = target?.cyborgParts;
    if (part != null && rows?.length) {
        const pick = typeof part === 'number' ? [rows[part]] : rows.filter((r) => r.kind === part || r.chain === part);
        const out = pick.filter(Boolean).flatMap((r) => r.meshes);
        if (!out.length) throw new Error(`[cyborg_styles] no part '${part}' on this creature (have: ${rows.map((r, i) => `${i} ${r.kind} ${r.chain ?? ''}`).join(', ')})`);
        return out;
    }
    const out = [];
    root.traverse((o) => { if (o.isMesh && (DRESSED.has(o) || o.material?.userData?.page?.map)) out.push(o); });
    return out;
}

export async function styleCyborg(target, style, opts = {}) {
    // -> { meshes, look, set(style), off() }
    const meshes = cyborgMeshes(target, opts.part);
    if (!meshes.length) throw new Error('[cyborg_styles] nothing here wears a cyborg page');
    const out = { meshes, look: null, async set(s) { out.look = await dress(meshes, s, opts); return out; }, off: () => out.set('family') };
    return await out.set(style);
}

export async function styleCreature(api, c = {}) {
    // at birth: the creature's own style for every part, a part's own where it names one
    const rows = api.cyborgParts || [], parts = c.parts || [];
    if (c.style != null) await styleCyborg(api, c.style, c);
    for (let i = 0; i < parts.length; i++) if (parts[i].style != null && rows[i]) await styleCyborg(api, parts[i].style, { ...c, ...parts[i], part: i, bytes: undefined });
}
