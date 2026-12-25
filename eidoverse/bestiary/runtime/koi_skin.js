// koi_skin.js: THE SKIN OF A KOI for any mesh whose glb material says extras { bestiary: 'koi_skin' } (body, opaque) or 'koi_fins' (clear sheets, the second draw). ONE material for all koi of a pond and one page of 2048;
// what makes each of them himself is a tile of 128 x 224 points in a book they share (koi_pattern.js decides what stands in it, out of a breed and a seed).
//
//     create({ species: 'koi', kind: 'showa', seed: 12 })          kind: KOI_KINDS or 'any'; look: { hi: 0xd23a18, gin: 1, metal: .6, bare: 1, ... } puts single numbers of the breed right (koi_pattern.js names them)
//     fish.koi.set({ kind, seed, look })   another coat any time;   fish.koi.air(0 .. 1): 0 under water, 1 lifted out and wet;   fish.koi.waterline(y): what stands higher than y in the world is wet and shines, the rest lies in the water
//
// THE SCALES ARE LAID HERE, one by one, from two numbers every point carries (_koi: I scales along him, R rows round him, what it is): which scale lies on top, how far its free edge, which scale lies beneath. Therefore a red patch ends
// exactly on the rims of its scales at any distance: behind, crisp, with one thin orange line; in front, where a white scale covers a red one, rosy and soft. A window of pigment in each scale and the pale net round it, single scales that
// glitter, a skin without scales: all numbers. The page holds only what is the same on all: the head's fine skin, nostrils, lips, the rays.
//
// NO select() IN HERE: it makes an if / else, and a named variable that is first asked for inside one branch keeps its value only there (three r184): 0 / 1 masks and mix() instead.
// COST: the body 3 texture reads of the page and 6 of the book, the fins 2 of the book and none of the page; no loop; two draws a fish; nothing is made anew for the twentieth.
import { koiCoat, KOI_KINDS, NUMBERS, INK, INK_I } from './koi_pattern.js';
export { KOI_KINDS };
const THREE = globalThis.THREE;
const SIDE = 8, TILE = 128, TALL = 224, MOST = SIDE * SIDE, ROWS = 14, HEAD_Y = 32, INK_Y = 132, HS0 = -0.004, HS1 = 0.360, FIELD = 0.044, REACH = 0.64, ROUND = 0.46;
const WHITE = [0.880, 0.815, 0.735];                                                              // (what the page's bare skin is painted in)
const EYE = [0.760, 0.170, 0.872, 0.282];                                                         // (the eye's place on the page, v counted from below)

// ------------------------------------------------------------------------------------------------ the book: every koi's tile and numbers
let BOOK = null;
function book() {
    if (BOOK) return BOOK;
    const S = SIDE * TILE, Z = SIDE * TALL, map = new THREE.DataTexture(new Uint8Array(S * Z * 4), S, Z, THREE.RGBAFormat), num = new THREE.DataTexture(new Uint16Array(NUMBERS * MOST * 4), NUMBERS, MOST, THREE.RGBAFormat, THREE.HalfFloatType);
    map.minFilter = map.magFilter = THREE.LinearFilter; num.minFilter = num.magFilter = THREE.NearestFilter;
    for (const t of [map, num]) { t.generateMipmaps = false; t.colorSpace = THREE.NoColorSpace; t.needsUpdate = true; }
    return (BOOK = { map, num, used: new Set() });
}
function write(slot, c) {
    const B = book(), S = SIDE * TILE, x0 = (slot % SIDE) * TILE, y0 = Math.floor(slot / SIDE) * TALL, d = B.map.image.data;
    for (let j = 0; j < 28; j++) d.set(c.scales.subarray(j * 48 * 4, (j + 1) * 48 * 4), 4 * ((y0 + j) * S + x0));
    for (let j = 0; j < 96; j++) d.set(c.head.subarray(j * 128 * 4, (j + 1) * 128 * 4), 4 * ((y0 + HEAD_Y + j) * S + x0));
    for (let j = 0; j < INK[1]; j++) d.set(c.ink.subarray(j * 128 * 4, (j + 1) * 128 * 4), 4 * ((y0 + INK_Y + j) * S + x0));
    const n = B.num.image.data;
    for (let k = 0; k < NUMBERS * 4; k++) n[slot * NUMBERS * 4 + k] = THREE.DataUtils.toHalfFloat(c.numbers[k]);
    B.map.needsUpdate = B.num.needsUpdate = true;
}
function take() {
    const B = book();
    for (let i = 0; i < MOST; i++) if (!B.used.has(i)) { B.used.add(i); return i; }
    console.warn(`[Bestiary] more than ${MOST} koi at once: the first coats are worn twice`);
    return Math.floor(Math.random() * MOST);
}

// ------------------------------------------------------------------------------------------------ what both skins read
const own = (k, first = 0) => THREE.uniform(first).onObjectUpdate(({ object }) => (object.userData.koi ? object.userData.koi[k] : first));
function reader(slotNode) {
    const { float, int, ivec2, textureLoad, texture, vec2, floor } = THREE, B = book();
    const slot = slotNode ?? own('slot'), col = slot.mod(SIDE).toVar('koiCol'), row = floor(slot.div(SIDE)).toVar('koiRow');
    return {
        num: (k) => textureLoad(B.num, ivec2(int(k), int(slot.add(0.5)))).toVar(`koiN${k}`),
        ink: (x, y) => texture(B.map, vec2(col.mul(TILE).add(0.5).add(x.clamp(0.0, 1.0).mul(INK[0] - 1)), row.mul(TALL).add(INK_Y + 0.5).add(y.clamp(0.0, 1.0).mul(INK[1] - 1))).div(vec2(SIDE * TILE, SIDE * TALL))).level(float(0.0)),
        scale: (i, j) => textureLoad(B.map, ivec2(int(col.mul(TILE).add(i.clamp(0.0, 47.0)).add(0.5)), int(row.mul(TALL).add(j.add(ROWS).clamp(0.0, 27.0)).add(0.5)))),
        head: (x, y) => texture(B.map, vec2(col.mul(TILE).add(0.5).add(x.clamp(0.0, 1.0).mul(127.0)), row.mul(TALL).add(HEAD_Y + 0.5).add(y.clamp(0.0, 1.0).mul(95.0))).div(vec2(SIDE * TILE, SIDE * TALL))).level(float(0.0)),
    };
}
const pages = (src) => {
    if (src.map) src.map.colorSpace = THREE.SRGBColorSpace;
    for (const t of [src.normalMap, src.roughnessMap]) if (t) t.colorSpace = THREE.NoColorSpace;
    for (const t of [src.map, src.normalMap, src.roughnessMap]) if (t && t.anisotropy !== 8) { t.anisotropy = 8; t.needsUpdate = true; }
};

// ------------------------------------------------------------------------------------------------ what a fin wears: a clear skin between soft ribs that fork twice on their way out; the flesh of the root thins out along them, and the body's own
// colour comes in there and runs outward, on every ray a different way. L: the ray (64 numbers a fin), how far out, what it is, where that ray stands on the body (its sign: the side; on the tail: how far round the stem)
const at5 = (id, v) => { const { float, step } = THREE; let q = float(v[0]); for (let i = 1; i < 5; i++) q = q.add(step(i - 0.5, id).mul(v[i] - v[i - 1])); return q; };          // (back, anal, tail, breast, belly fin)
// (the 16: a fin's front ray stands exactly on 64 x its number; blended over a triangle that comes out a hair below on every tenth picture point, which then wore the colours of the fin before)
function finRay(L, fr) {
    const { floor, mix, step, max, min, abs, sin } = THREE, fid = floor(L.x.add(16.0).div(64.0)).sub(1.0).clamp(0.0, 4.0), r = L.x.sub(fid.add(1.0).mul(64.0)), tail = step(1.5, fid).mul(step(fid, 2.5)), paired = step(2.5, fid);
    const Rn = at5(fid, [22, 7, 26, 17, 9]), Nr = at5(fid, [20, 6, 22, 16, 9]), u = r.div(Rn).clamp(0.0, 1.0), t = u.mul(2.0).sub(1.0), at = abs(t);
    const y = Nr.mul(mix(u.mul(u.mul(0.38).add(0.62)), t.mul(at.mul(-0.30).add(1.30)).add(1.0).mul(0.5), tail)).toVar(), n = min(floor(y), Nr.sub(1.0)).toVar();          // (the rays lie closer at the front, on the tail at both its edges)
    const nh = mix(n.mul(step(1.7, y)), Nr.sub(1.0), step(Nr.sub(1.7), y).mul(tail)).toVar();          // (the strong front ray lies on the first two: they are one)
    const px = fr.mul(Nr).div(Rn).mul(mix(u.mul(0.76).add(0.62), at.mul(-0.60).add(1.30), tail)).toVar();          // (a picture point, in rays)
    return { fid, r, tail, paired, Nr, y, n, end: at5(fid, [0.12, 0.14, 0.30, 0.22, 0.22]), px, fw: max(px, 0.13), h: (k) => sin(nh.mul(127.1).add(fid.mul(311.7)).add(THREE.float(k).mul(74.7))).mul(43758.5453).abs().fract() };
}
function finTint(T, [N0, N1, N2, N5, N7, N8], L, F, rib, cleft) {
    const { vec3, mix, step, abs, sign } = THREE, st = (a, b, x) => x.smoothstep(a, b), q = L.y, { tail, paired, h, end } = F;
    const Ib = mix(abs(L.w), 40.5, tail).div(INK_I), Rb = mix(at5(F.fid, [0, 14, 0, 10.5, 11.9]).mul(sign(L.w)), L.w, tail), a = T.ink(Ib, Rb.div(ROWS * 2.0).add(0.5)), b = T.ink(Ib, Rb.div(ROWS * -2.0).add(0.5)), M = mix(a, a.add(b).mul(0.5), tail).sub(0.5).mul(7.0).add(0.5).clamp(0.0, 1.0);
    const body = mix(mix(mix(N0.rgb, N5.rgb, N5.a.mul(st(0.50, 0.82, abs(Rb).div(ROWS)))), N1.rgb, M.r), N2.rgb, M.g), out = end.add(0.05).add(h(4).pow(1.5).mul(0.34));
    let c = mix(N7.rgb.mul(vec3(0.90, 0.95, 0.97)), N7.rgb, rib).mul(cleft.mul(-0.16).add(1.0));
    c = mix(c, body, st(out.sub(0.06), out.add(0.24), q.sub(rib.mul(0.12))).oneMinus());
    // (black at the breast fins' root, or red: a word of the breed; and single black rays, from the root)
    const base = N8.x, dark = step(0.0, base), seed = N8.z, ln = abs(base).mul(h(seed.add(5.0)).mul(0.95).add(0.50)).add(0.06);
    c = mix(c, mix(N1.rgb, N2.rgb, dark), st(ln.sub(0.12), ln.add(0.16), q.sub(rib.mul(0.14))).oneMinus().mul(mix(paired.mul(0.83).add(0.12), paired, dark)).mul(step(1.0e-4, abs(base))));
    const lr = h(seed.add(7.0)).mul(0.55).add(0.40);
    return mix(c, N2.rgb, step(h(seed).add(1.0e-4), N8.y.mul(paired.mul(0.4).add(0.6))).mul(st(lr.sub(0.30), lr, q).oneMinus()).mul(rib.mul(0.75).add(0.25)).mul(0.95));
}

// ------------------------------------------------------------------------------------------------ body
export function koiSkin(src, { slot: slotNode = null } = {}) {
    const { Fn, float, vec2, vec3, vec4, mix, step, max, min, exp, sin, floor, ceil, round, abs, dFdx, dFdy, texture, uv, attribute, normalMap, normalView, positionWorld, atan } = THREE;
    pages(src);
    const st = (a, b, x) => x.smoothstep(a, b), one = vec3(1.0);
    const T = reader(slotNode), N0 = T.num(0), N1 = T.num(1), N2 = T.num(2), N3 = T.num(3), N4 = T.num(4), N5 = T.num(5), N6 = T.num(6), N7 = T.num(7), N8 = T.num(8), N9 = T.num(9), N10 = T.num(10);
    const L = attribute('_koi', 'vec4'), I = L.x, R = L.y, K = L.z, is = (k) => step(abs(K.sub(k)), 0.5);          // (step(a, b): 1 where b is not below a)
    const pt = uv(), page = texture(src.map, pt).rgb.toVar('koiPage'), pk = texture(src.roughnessMap, pt).toVar('koiPack'), nt = texture(src.normalMap, pt).rgb.mul(2.0).sub(1.0).toVar('koiSlope');
    const skin = is(0.0).toVar('koiIsSkin'), isLip = is(2.0).toVar('koiIsLip'), isEye = is(3.0).toVar('koiIsEye'), root = is(6.0).toVar('koiIsRoot'), isBody = max(skin, max(root, is(7.0))).toVar('koiIsBody');
    const on0 = mix(root, pk.b, skin).toVar('koiOn0'), on = st(0.02, 0.22, on0).toVar('koiOn'), ar = abs(R), rows = N2.a.mul(max(st(1.55, 1.95, ar).oneMinus(), st(5.75, 6.05, ar).mul(st(6.95, 7.25, ar).oneMinus())).oneMinus()).oneMinus(), deep = st(0.10, 1.0, on0).mul(0.58).add(0.42).mul(rows).toVar('koiDeep');          // (rows: a scaleless one keeps only a row of large scales on each side of the back and one along the side line)
             // (the first scales are half buried in the head's skin)
                           // 0 bare head .. 1 scales
    const tail = skin.mul(st(39.4, 42.5, I)).toVar('koiTail');
    const foot = max(vec2(dFdx(I), dFdy(I)).length(), 1.0e-4).toVar('koiFoot'), near = st(0.30, 0.75, foot).oneMinus().toVar('koiNear');

    // ---- which scale lies on top here, which beneath it: three rows can reach this far, the one farthest ahead covers the others
    const j0 = floor(R), offs = (j) => j.mod(2.0).mul(0.5).add(sin(j.mul(12.9)).mul(0.05));
    const cand = [-1, 0, 1].map((d) => {
        const j = j0.add(d), dv = R.sub(j.add(0.5)), u = dv.div(1.02).mul(dv.div(1.02)).oneMinus().clamp(0.0, 1.0), rear = u.max(1.0e-6).pow(ROUND).mul(REACH), o = offs(j), ic = ceil(I.sub(rear).sub(o)), there = step(1.0e-7, u);
        return { v: vec4(mix(float(1.0e5 + d), ic.add(o), there), rear.sub(I.sub(ic).sub(o)), dv, j).toVar(`koiC${d + 1}`), gap: mix(float(9.0), I.sub(ic.sub(1.0).add(o).add(rear)), there) };
    });
    const [a, b, c_] = cand.map((q) => q.v), ab = step(a.x, b.x).toVar('koiAB'), lo = mix(b, a, ab).toVar('koiLo'), hi_ = mix(a, b, ab).toVar('koiHi'), lc = step(lo.x, c_.x).toVar('koiLC');
    const top = mix(c_, lo, lc).toVar('koiTop'), rest = mix(lo, c_, lc).toVar('koiRest'), und = mix(hi_, rest, step(rest.x, hi_.x)).toVar('koiUnd');
    const gap = min(cand[0].gap, min(cand[1].gap, cand[2].gap)).toVar('koiGap'), E = top.y, dv = top.z, tj = top.w, ti = round(top.x.sub(offs(tj)));
    const A = T.scale(ti, tj).toVar('koiOwn'), U = T.scale(round(und.x.sub(offs(und.w))), und.w).toVar('koiBelow');
    // (red is decided scale by scale; black lies over them like lacquer: its shore cuts through a scale and bends within it)
    const Mid = T.ink(I.div(INK_I), R.div(ROWS * 2.0).add(0.5)).toVar('koiMid');
    // (a scale well inside is red to its rim: the hind edge follows the scales; through one on the shore the shore itself runs, so that an edge along the rows is no saw)
    // (behind and in front a patch ends in whole scales, along the rows the shore itself runs: which it is, the ink's fourth channel says. Black breaks up at its coasts: single scales more, single ones less)
    const s0 = Mid.a.mul(0.79).add(0.13), s1 = Mid.a.mul(0.68).add(0.16);
    const both = (own_, there, share, soft_) => own_.sub(0.5).mul(share.mul(0.060)).add(there.sub(0.5).mul(share.oneMinus().mul(0.070))).div(max(foot.mul(0.024), soft_)).add(0.5).smoothstep(0.0, 1.0);          // (in shares of his length: what the scale decided, and where the shore really runs)
    const red = both(A.r, Mid.r, s0, 0.0006).toVar('koiRed'), blk = both(A.g.add(A.a.sub(0.5).mul(0.14)), Mid.g, s1, 0.0009).toVar('koiBlack'), inkless = blk.oneMinus(), ur = both(U.r, Mid.r, s0, 0.0006).toVar('koiUr'), ub = both(U.g.add(U.a.sub(0.5).mul(0.14)), Mid.g, s1, 0.0009).toVar('koiUb');

    // ---- the colour of a scale. Pigment lies in depth under a clear skin: thin places of the red are orange, each scale in it is a deeper field with a bright rim; in the black the same, faint
    const g = abs(R).div(ROWS), sumi = N2.rgb, metal = N0.a, seed = N8.z;
    const cloud = sin(I.mul(0.61).add(R.mul(0.90)).add(seed)).mul(sin(I.mul(0.23).sub(R.mul(0.47)).add(seed.mul(2.1)))).mul(0.5).add(0.5).mul(sin(I.mul(1.9).sub(R.mul(1.3))).mul(0.25).add(0.75));
    const hi = N1.rgb.mul(vec3(0.07, 0.85, 0.35).mul(cloud.mul(cloud).mul(0.55)).add(1.0)).toVar('koiHiTone');
    const ground = mix(N0.rgb, N5.rgb, N5.a.mul(st(0.50, 0.82, g))).toVar('koiGround');
    // (a fine white skin hides its scales, pigment windows show them; what one sees of them: along the back and the side line; in the red they always show)
    const line = g.sub(0.464).div(0.050), hard = N10.x, zone0 = hard.add(hard.oneMinus().mul(st(0.16, 0.40, g).oneMinus().add(exp(line.mul(line).negate()).mul(0.8)).clamp(0.22, 1.0)).mul(0.55)), zone = mix(zone0, max(zone0, 0.85), red).toVar('koiZone');
    // (the pigment of a scale is an oval island, taller across him than along, pale skin all round it; what belongs to its hind rim ends before its two corners)
    const hair = sin(dv.mul(23.0).add(A.a.mul(40.0))).mul(0.035).add(sin(dv.mul(61.0).add(A.a.mul(90.0))).mul(0.025)).mul(near);
    const plain = deep.mul(root.oneMinus()).mul(tail.oneMinus()).toVar('koiPlain');          // (no scales on the flesh of a fin's root, none over the tail's rays: there his pattern simply runs out)
    const fade = st(N4.y, N4.z, g).oneMinus(), ridge = st(0.35, 1.2, abs(R)), big = A.a.mul(0.24).add(0.88).mul(ridge.mul(0.45).add(0.55)).mul(N10.y), side = st(0.78, 0.98, abs(dv)).oneMinus();
    const win = st(N10.z.mul(-0.40).add(0.76), N10.z.mul(0.10).add(1.14), vec2(E.sub(0.56).div(big.mul(0.33)), dv.div(big.mul(0.52))).length().add(hair)).oneMinus();
    const k = win.mul(mix(N3.a, max(N4.x, 0.34), red)).mul(mix(fade, 1.0, red)).mul(inkless).mul(ridge.mul(0.65).add(0.35)).mul(A.a.mul(0.36).add(0.82)).mul(zone.mul(0.55).add(0.45)).mul(plain);
    const rim0 = st(0.03, 0.19, E).oneMinus().mul(side).mul(ridge.mul(0.6).add(0.4)).mul(plain).mul(A.a.mul(0.9).add(0.55)).toVar('koiRim'), rim = rim0.mul(mix(N4.w, max(N4.w, 0.42), red)).mul(inkless).mul(zone);
    const thin = exp(max(E, 0.0).div(-0.30)).mul(N8.w);                                               // (one slope from red to white, no second edge)
    // (beside a red patch the living skin blushes over a finger's breadth: red over green 2.0 at the shore, 1.5 after a twentieth of the width between his eyes, gone after a seventh; on the scales half as much)
    const glow = (d, reach, much) => { const k = d.div(reach).add(1.0).clamp(0.0, 1.0), g_ = k.mul(k.sqrt()); return mix(one, vec3(1.0, 0.44, 0.30), g_.mul(much)); };
    const darker = min(N3.rgb, mix(one, hi.mul(vec3(0.80, 0.52, 0.55)), red));
    const scaled = Fn(() => {
        const c = mix(ground.mul(glow(Mid.r.sub(0.5).mul(0.070), 0.0215, 0.45)), hi, red).mul(A.b.sub(0.5).mul(0.10).add(A.a.sub(0.5).mul(0.07)).add(1.0)).toVar();
        c.assign(mix(c, darker, k));
        c.assign(mix(c, mix(min(ground.mul(1.10).add(0.035), vec3(0.93)), min(hi.mul(vec3(1.10, 1.85, 1.60)), one), red), rim.mul(0.75)));
        c.assign(mix(c, ground.mul(vec3(0.40, 0.47, 0.56)), Mid.b.mul(inkless).mul(red.mul(-0.6).add(1.0))));          // black that lies deeper, under the white
        c.assign(mix(c, mix(ground, hi, 0.62).mul(vec3(1.0, 0.94, 1.06)), ur.mul(red.oneMinus()).mul(inkless).mul(thin).mul(0.80)));
        c.assign(mix(c, ground.mul(vec3(0.42, 0.50, 0.60)), ub.mul(inkless).mul(thin).mul(0.50)));
        c.assign(mix(c, min(hi.mul(vec3(1.18, 2.1, 1.3)), one), red.mul(ur.oneMinus()).mul(ub.oneMinus()).mul(inkless).mul(st(0.02, 0.11, E).oneMinus()).mul(side).mul(0.65)));
        c.assign(mix(c, sumi.mul(A.b.sub(0.5).mul(0.5).add(1.0).add(rim0.mul(0.85).sub(win.mul(plain).mul(0.22)).mul(near))), blk));
        return c;
    })();
    const pore = step(abs(abs(tj.add(0.5)).sub(6.5)), 0.1).mul(exp(dv.div(0.050).mul(dv.div(0.050)).negate())).mul(st(0.24, 0.34, E)).mul(st(0.46, 0.58, E).oneMinus()).mul(st(0.10, 0.34, foot).oneMinus()).mul(A.a.mul(1.3).add(0.15)).toVar('koiPore');          // (the side line: one short pore tube on each scale of one row)
    const shaded = scaled.mul(pore.mul(-0.13).add(1.0)).mul(exp(max(gap, 0.0).div(-0.085)).mul(near).mul(zone).mul(rows).mul(hard.mul(-0.25).sub(0.05)).add(1.0));
    const below = mix(mix(ground, hi, ur), sumi, max(ub, blk)).mul(0.86);
    // (far off, where a scale is no larger than a picture point, the mean of its neighbours)
    const dull = mix(N3.a, max(N4.x, 0.34), red).mul(mix(fade, 1.0, red)).mul(plain).mul(0.40), B4 = mix(shaded, mix(mix(mix(ground.mul(glow(Mid.r.sub(0.5).mul(0.070), 0.0215, 0.45)), hi, red), darker, dull), sumi, blk), st(0.55, 1.2, foot)), body = mix(below, B4, E.div(foot).add(0.5).clamp(0.0, 1.0));

    // ---- the bare head: its own finer picture of fields; an edge is as sharp as the picture allows
    const s = mix(I.mul(0.0148).add(I.mul(I).mul(0.00094)), I.mul(0.0150), step(I, 0.0)).add(0.26), H = T.head(s.sub(HS0).div(HS1 - HS0), R.div(ROWS * 2.0).add(0.5)).toVar('koiHead');
    const w = max(foot.mul(0.0185), 0.0009).mul(0.8 / FIELD), r2 = H.r.sub(0.5).div(w).mul(0.5).add(0.5).smoothstep(0.0, 1.0).toVar('koiR2'), b2 = H.g.sub(0.5).div(w).mul(0.5).add(0.5).smoothstep(0.0, 1.0).toVar('koiB2');
    const bare = mix(ground, N6.rgb, max(N6.a, N7.a.mul(0.9))).mul(H.b.sub(0.5).mul(0.10).add(1.0)).mul(glow(H.r.sub(0.5).mul(FIELD), 0.0215, 0.80)), lip = r2.mul(st(0.0136, 0.068, H.r.sub(0.5)).oneMinus());
    const cap0 = mix(mix(mix(bare, hi.mul(vec3(0.10, 0.60, 0.30).mul(H.b.sub(0.5)).add(1.0)).mul(vec3(1.03, 1.12, 1.05)), r2), min(hi.mul(vec3(1.12, 1.75, 1.25)), one), lip.mul(0.5)), sumi, b2).toVar('koiCap');
    // (the blue of the eye runs out into the skin above it like a crescent; below there is hardly any; a dark or a yellow head has a ring of its own colour)
    const eu = abs(R).oneMinus().add(5.118).div(44.4), el = I.add(8.5).div(66.7), crown = st(-0.25, 0.80, eu.div(max(vec2(eu, el).length(), 1.0e-4))), lum = cap0.dot(vec3(0.30, 0.59, 0.11));
    const cap = mix(cap0, mix(N9.rgb.mul(vec3(0.80, 0.95, 1.10)), cap0, st(0.04, 0.50, lum).oneMinus().mul(0.60).add(0.22)), L.w.mul(skin).mul(crown.mul(0.74).add(0.16)));
    const rr = mix(r2, red, on), bb = mix(b2, blk, on), pm = mix(page.div(vec3(...WHITE)).mul(mix(vec3(1.0, 1.0, 1.06), one, on)), one, root.mul(st(0.0, 0.35, L.w).oneMinus()));          // (a fin's flesh begins in the body's own tone)
    // (cheek and gill cover: a gleam of gold and pearl under the skin)
    const dg = g.mul(180.0), gleam = on.oneMinus().mul(isBody).mul(st(52.0, 74.0, dg)).mul(st(138.0, 160.0, dg).oneMinus()).mul(st(-11.5, -7.5, I)).mul(rr.mul(-0.6).add(1.0)).mul(bb.oneMinus()).toVar('koiGleam');
    const foot_ = mix(mix(cap, body, on), mix(N1.rgb, sumi, step(0.0, N8.x)), root.mul(st(0.10, 0.55, L.w)).mul(st(0.02, 0.20, abs(N8.x))).mul(st(8.0, 9.5, abs(R))).mul(step(abs(R), 13.0)));
    const coat = foot_.mul(root.mul(st(0.25, 1.0, L.w)).mul(0.55).add(1.0)).mul(mix(pm, one, bb.mul(0.8))).mul(mix(one, vec3(1.03, 0.99, 0.90), gleam.mul(0.8)));

    // ---- lips, throat, the pit under the gill cover; the eye; barbels and the strong front rays
    const wetIn = st(0.50, 0.64, L.w), flesh = mix(cap0.mul(vec3(1.0, 0.93, 0.90)), mix(vec3(0.84, 0.40, 0.36), vec3(0.36, 0.055, 0.050), st(0.66, 0.90, L.w)), wetIn);          // (the lips are the head's own skin, a little rosier; behind them it is wet, pink, then deep red)
    const isPit = step(L.w, 1.0e-4).mul(isLip).mul(step(abs(I), 1.0e-4)), e = vec2(pt.x.sub(EYE[0]).div(EYE[2] - EYE[0]).mul(2.0).sub(1.0), pt.y.oneMinus().sub(EYE[1]).div(EYE[3] - EYE[1]).mul(2.0).sub(1.0)), er = e.length().max(1.0e-5), ew = atan(e.y, e.x);
    const ball = Fn(() => {
        const n = sin(ew.mul(31.0).add(sin(ew.mul(7.0)).mul(3.0))).mul(sin(er.mul(40.0).add(ew.mul(5.0)))).mul(0.5).add(0.5), pr = ew.sub(3.6).cos().mul(0.019).add(0.288), ring = N9.rgb, sw = sin(ew), above = st(-0.45, 0.65, sw), q = (x, m, h) => exp(x.sub(m).div(h).mul(x.sub(m).div(h)).negate());
        const c = N0.rgb.mul(0.55).add(ring.mul(0.20)).add(vec3(0.12, 0.085, 0.075)).mul(n.mul(0.30).add(0.80)).toVar();
        c.assign(mix(c, ring.mul(vec3(0.80, 0.95, 1.10)).mul(above.mul(0.34).add(0.70)), er.sub(above.mul(-0.10).add(0.50)).div(above.mul(0.04).add(0.08)).smoothstep(0.0, 1.0)));
        c.assign(mix(c, vec3(0.030, 0.032, 0.045), q(er, sin(ew.mul(9.0)).mul(0.012).add(0.452), 0.034).mul(st(-0.10, 0.35, sw)).mul(st(0.36, 0.60, sin(ew.mul(6.3).add(1.0)).mul(sin(ew.mul(2.3).add(0.4))).mul(0.5).add(0.5))).mul(0.92)));
        c.assign(mix(c, vec3(0.97, 0.95, 0.88), q(er, pr.add(0.022), 0.0125)));
        c.assign(mix(c, vec3(0.006, 0.006, 0.008), st(-0.008, 0.010, er.sub(pr)).oneMinus()));
        return c.mul(st(0.530, 0.572, er).mul(-0.45).add(1.0));
    })();
    // (barbels between skin and fin, at their root the skin's own colour; the strong front rays wear what the fin wears beside them)
    const isRay = is(5.0), fr = finRay(L, float(0.02)), rods = mix(mix(cap0.mul(vec3(0.99, 0.88, 0.82)), mix(N7.rgb, N0.rgb, 0.5).mul(0.94), st(0.02, 0.45, L.w)), finTint(T, [N0, N1, N2, N5, N7, N8], L, fr, float(1.0), float(0.0)), isRay);

    // ---- slopes: a scale rises toward its free edge and ends there in a small round step
    const bell = (x, m, h) => exp(x.sub(m).div(h).mul(x.sub(m).div(h)).negate());
    const up = float(0.050).sub(bell(E, 0.075, 0.055).mul(0.30)).add(bell(E, 0.30, 0.10).mul(0.10)).mul(hard.mul(0.88).add(0.12)).mul(zone.mul(0.6).add(0.4)).mul(deep).mul(near);
    const ue = dv.div(1.02).mul(dv.div(1.02)).oneMinus().clamp(0.02, 1.0), slope = ue.pow(ROUND - 1.0).mul(dv).mul(-REACH * ROUND * 2.0 / (1.02 * 1.02));
    const chance = sin(ti.mul(127.1).add(tj.mul(311.7)).add(224.1)).mul(43758.5453).fract(), gin = N1.a.mul(step(0.35, chance)).mul(on);
    const laid = on.mul(skin).mul(tail.oneMinus()).toVar('koiLaid'), tI = up.negate(), tR = up.mul(slope).sub(dv.mul(0.05).mul(near)).add(pore.mul(0.45).mul(dv.div(0.050)));
    const jitter = vec2(chance.sub(0.5), sin(chance.mul(91.0)).mul(0.5)).mul(gin.mul(0.55));
    // (the knob over the lip stands in the slope map alone: while the ring is out, and a joint presses it down, its shading goes too)
    const drawn = own('flat').mul(st(0.088, 0.118, s).oneMinus()).mul(skin).oneMinus().mul(tail.oneMinus());
    const flat = nt.xy.mul(laid.oneMinus()).mul(drawn).toVar('koiFlat'), xy = flat.add(vec2(tI, tR).add(jitter).mul(laid)).toVar('koiXY');
    const nn = normalMap(vec3(xy, nt.z).normalize().mul(0.5).add(0.5)).toVar('koiNormal');
    // the clear wet film over it all has the scales' own relief: each a shallow dome with a step at its free edge, so that small lights stand on them and travel along the rims; over the eye it is a round dome with one light
    const rel = laid.mul(plain).mul(float(0.06).div(foot.max(0.06))).mul(hard.mul(0.38).add(0.62)).mul(ridge.mul(0.65).add(0.35)), film = vec2(bell(E, 0.03, 0.036).mul(0.80).sub(E.sub(0.38).mul(0.34)), dv.mul(0.26)).sub(vec2(chance.sub(0.5).mul(0.30), sin(chance.mul(91.7)).mul(43758.5453).abs().fract().sub(0.5).mul(0.34))).mul(rel);          // (no scale lies quite like its neighbour: the lights stand in no rows)
    const dome = e.mul(min(float(1.45), float(0.90).div(er))), fxy = mix(flat.mul(0.45).add(film), dome, isEye), nf0 = normalMap(vec3(fxy, fxy.dot(fxy).oneMinus().max(0.05).sqrt()).normalize().mul(0.5).add(0.5)), V_ = THREE.positionViewDirection;
    const nf = nf0.add(V_.mul(normalView.dot(V_).max(0.0).mul(0.85).sub(nf0.dot(V_)).max(0.0))).normalize().toVar('koiFilm');          // (seen flat along his side a step would turn past the eye's edge and become a black crack)

    // ---- light: the film lies over everything, brighter where he is lifted out; metal shines from within in the skin's own colour
    const wet = max(own('air'), st(-0.004, 0.006, positionWorld.y.sub(own('waterline', 1.0e6)))).toVar('koiWet');
    const m_ = metal.mul(rr.mul(step(metal, 0.7)).mul(0.55).oneMinus()).mul(bb.oneMinus()).mul(isBody);
    const m = new THREE.MeshPhysicalNodeMaterial();
    const colour = mix(mix(mix(rods, coat, isBody), mix(flesh, page, isPit), isLip), ball, isEye).toVar('koiColour');
    const shine = m_.mul(0.62).add(gin.mul(0.5)).toVar('koiShine');
    m.colorNode = mix(colour, min(colour.mul(1.05).add(0.06), vec3(1.0)), shine);
    m.metalnessNode = shine;
    m.normalNode = nn;
    const rough_ = (v) => { const dx = dFdx(v), dy = dFdy(v); return dx.dot(dx).add(dy.dot(dy)).mul(0.3183).min(0.16); };
    const ro = mix(pk.g.sub(0.45).add(0.46).sub(m_.mul(0.10)).sub(gin.mul(0.16)).add(bb.mul(0.10)).sub(on.oneMinus().mul(0.08)).sub(gleam.mul(0.07)), float(0.40), isEye).clamp(0.14, 1.0);          // (cheek and cover shine a little more closely)
    m.roughnessNode = ro.pow(4.0).add(rough_(nn)).pow(0.25).min(1.0);
    m.iorNode = mix(float(1.35), float(1.52), wet);
    m.clearcoatNode = mix(wet.mul(0.40).add(0.55).add(wetIn.mul(isLip).mul(0.30)).min(1.0), float(1.0), isEye);
    m.clearcoatRoughnessNode = mix(float(0.17), float(0.24), isEye).pow(4.0).add(rough_(nf).mul(isEye.oneMinus())).pow(0.25).min(1.0);
    m.clearcoatNormalNode = nf;
    // (in a pale hollow the light bounces on and on: the shade of a white skin stays light, that of a black one is deep)
    const pale = colour.dot(vec3(0.30, 0.59, 0.11)), ao = mix(pk.r, 1.0, isLip.mul(isPit.oneMinus()).mul(0.35)), again = ao.mul(ao.mul(ao.mul(pale.mul(2.04).sub(0.33)).add(pale.mul(-4.80).add(0.64))).add(pale.mul(2.755).add(0.69)));
    m.aoNode = mix(max(ao, again), float(1.0), max(isEye, tail));
    softly(m, colour.mul(vec3(1.0, 0.76, 0.66)).mul(isBody.mul(0.75).add(0.25)));
    // (metal in the beside picture makes some renderers mirror the screen in it: the golden breeds shine, they are no mirrors)
    beside(m, { metalrough: vec4(0.0, THREE.roughness ?? float(0.45), 1.0, 1.0) });
    // (the strong front rays and the flesh of a root lie in one place with the clear sheet: its shadow must not fall on them)
    m.receivedShadowPositionNode = positionWorld.add(vec3(0.0, isRay.max(root.mul(L.w)).mul(0.010), 0.0));
    m.side = THREE.FrontSide;
    m.name = 'koi_skin';
    return m;
}

// what a material writes beside the picture, for renderers that ask for slopes and metal; where nobody asks it writes the picture alone
function beside(m, what) {
    if (!THREE.mrt || globalThis.EANPA_NO_MRT) return;
    const { vec4 } = THREE, gb = THREE.mrt(what), setup = Object.getPrototypeOf(Object.getPrototypeOf(gb)).setup;
    gb.setup = function (builder) { this.members = [vec4(THREE.output)]; return setup.call(this, builder); };
    m.mrtNode = gb;
}

// living skin is no plaster: a little light runs on into the shade, warmer than it came
function softly(m, warm) {
    const { normalView } = THREE, base = m.setupLightingModel.bind(m);
    m.setupLightingModel = (builder) => {
        const model = base(builder), direct = model.direct.bind(model);
        model.direct = (args, b) => {
            const nl = normalView.dot(args.lightDirection);
            direct({ ...args, lightColor: args.lightColor.mul(nl.smoothstep(-0.02, 0.16)) }, b);          // (the side turned away gets no glint, wherever the shadow's picture is too coarse to say so)
            const more = nl.add(0.45).div(1.45).clamp(0.0, 1.0).pow(1.5).sub(nl.clamp(0.0, 1.0)).max(0.0);
            args.reflectedLight.directDiffuse.addAssign(args.lightColor.mul(more).mul(warm).mul(1.0 / Math.PI));
        };
        return model;
    };
}

// ------------------------------------------------------------------------------------------------ fins: milky sheets with fine rays; light goes through
export function koiFins(src, { slot: slotNode = null } = {}) {
    const { float, vec2, vec3, vec4, mix, max, min, exp, abs, dFdx, dFdy, attribute, positionViewDirection, normalViewGeometry, normalView, normalWorld, positionWorld, materialEnvIntensity, screenCoordinate } = THREE;
    const st = (a, b, x) => x.smoothstep(a, b), T = reader(slotNode), N = [0, 1, 2, 5, 7, 8].map((k) => T.num(k)), L = attribute('_koi', 'vec4'), q = L.y;
    const F = finRay(L, vec2(dFdx(L.x), dFdy(L.x)).length()), { y, n, h, fw, tail, Nr, end } = F;
    // a rib is a swelling in the skin, no wire: soft, forking twice; between two of them the skin is folded in, a thin darker line (the lines are 10 to 18 per cent darker, the sheet clearer and clearer toward its edge)
    const f = y.sub(n).sub(0.5).add(q.mul(4.4).add(n.mul(2.1)).sin().mul(q).mul(0.05)), a0 = abs(f), d1 = q.sub(0.30).sub(h(1).mul(0.14)).div(0.45).smoothstep(0.0, 1.0).mul(0.245), d2 = q.sub(0.62).sub(h(2).mul(0.10)).div(0.34).smoothstep(0.0, 1.0).mul(0.118), a = abs(abs(a0.sub(d1)).sub(d2));
    const own_ = h(9), hw = st(0.0, 0.30, q).oneMinus().mul(0.38).add(st(0.30, 0.85, q).oneMinus().mul(0.110).mul(own_.mul(0.5).add(0.75))).add(own_.mul(0.56).add(0.72).mul(0.080)), half = fw.mul(0.5), cov = min(a.add(half), hw).sub(max(a.sub(half), hw.negate())).div(fw).clamp(0.0, 1.0), mean = hw.mul(2.0).mul(st(0.04, 0.12, d1).add(st(0.02, 0.06, d2).mul(2.0)).add(1.0)).clamp(0.0, 1.0);
    const rib = mix(cov, mean, st(0.35, 0.9, fw)).toVar('koiRib'), cl = float(0.5).sub(a0).div(0.075), cleft = exp(cl.mul(cl).negate()).mul(st(0.25, 0.7, fw).oneMinus()).mul(st(0.12, 0.30, q)).mul(st(0.80, 1.0, q).oneMinus());
    // how much it hides: the skin little, the ribs more, all of it where one looks along it; the flesh of the root thins out along the rays; under the strong front ray it is closed
    const clear = mix(mix(st(0.25, 1.0, q).mul(-0.20).add(0.52), st(0.3, 1.0, q).mul(-0.24).add(0.74), rib), float(0.93), N[0].a.mul(0.72)).mul(cleft.mul(-0.22).add(1.0)), nv = abs(normalViewGeometry.dot(positionViewDirection)), long = float(1.0).div(max(nv, 0.25)).clamp(1.0, 3.0);
    const front = st(1.3, 2.9, mix(y, min(y, Nr.sub(y)), tail)).oneMinus().mul(st(0.80, 0.97, q).oneMinus()).mul(0.95), lim = end.add(0.06).add(a0.mul(-2.0).add(1.0).clamp(0.0, 1.0).mul(0.15)).add(h(3).mul(0.10));
    const tear = h(11), slit = n.add(THREE.step(0.0, f)).mul(127.1).add(F.fid.mul(311.7)).add(N[5].z.add(12.0).mul(74.7)).sin().mul(43758.5453).abs().fract();          // (between some of them the skin is torn a little way in)
    // (a tear is narrower than a picture point as soon as he is a metre away: looked up once in the middle it is a row of dots. Four places across the point, and their mean: a fine line that grows fainter)
    const edge = float(0.992).sub(tear.mul(tear).mul(0.034)).sub(a0.mul(a0).mul(0.06)).toVar(), deep = THREE.step(0.80, slit).mul(slit.sub(0.80).mul(0.55).add(0.05)).mul(st(0.3, 0.8, fw).oneMinus()).toVar();
    const there = [-0.375, -0.125, 0.125, 0.375].map((k) => { const sl = float(0.5).sub(a0).add(F.px.mul(k)).div(0.055), stop = edge.sub(deep.mul(exp(sl.mul(sl).negate()))); return st(stop.sub(0.016), stop.add(0.004), q).oneMinus(); }).reduce((s, x) => s.add(x)).mul(0.25);
    const o = mix(max(float(1.0).sub(clear.oneMinus().pow(long)), front), float(0.985), st(lim.sub(0.10), lim.add(0.18), q).oneMinus()).mul(there).clamp(0.0, 1.0).toVar('koiFinCover');
    const c = finTint(T, N, L, F, rib, cleft).toVar('koiFinColour');
    const m = new THREE.MeshPhysicalNodeMaterial();
    m.side = THREE.DoubleSide; m.forceSinglePass = true; m.transparent = true; m.depthWrite = false;
    m.blending = THREE.CustomBlending; m.blendEquation = THREE.AddEquation; m.blendSrc = THREE.OneFactor; m.blendDst = THREE.OneMinusSrcAlphaFactor; m.blendSrcAlpha = THREE.OneFactor; m.blendDstAlpha = THREE.OneMinusSrcAlphaFactor;
    m.colorNode = c.mul(o);                                                                           // (premultiplied: what shines on the sheet is never dimmed by how clear it is)
    m.opacityNode = o;
    // (a two-sided sheet turns its smooth normal triangle by triangle: seen along its edge it falls into splinters. Here it turns as a whole, where the eye passes its plane)
    m.normalNode = normalViewGeometry.mul(THREE.step(0.0, normalViewGeometry.dot(positionViewDirection)).mul(2.0).sub(1.0));
    m.receivedShadowPositionNode = positionWorld.add(vec3(0.0, 0.010, 0.0));                          // (nor does it throw a shadow on its own under side: light goes through)
    const wet = max(own('air'), st(-0.004, 0.006, positionWorld.y.sub(own('waterline', 1.0e6))));
    m.roughnessNode = mix(float(0.42), float(0.26), wet);
    m.metalnessNode = float(0.0);
    m.iorNode = mix(float(1.26), float(1.45), wet);
    m.specularIntensityNode = min(o.mul(1.5), 1.0);
    // what falls on one side partly comes out of the other: a fin before the light glows
    const through = c.mul(o).mul(0.80), lm = m.setupLightingModel.bind(m);
    m.setupLightingModel = (builder) => {
        const model = lm(builder), direct = model.direct.bind(model), ind = model.indirectDiffuse.bind(model);
        model.direct = (args, b) => { direct(args, b); args.reflectedLight.directDiffuse.addAssign(args.lightColor.mul(normalView.dot(args.lightDirection).negate().clamp(0.0, 1.0)).mul(through).mul(1.0 / Math.PI)); };
        model.indirectDiffuse = (b) => {
            ind(b);
            const env = builder.environmentNode;
            if (env) { const back = normalWorld.negate(); b.context.reflectedLight.indirectDiffuse.addAssign(env.context({ getUV: () => back, getTextureLevel: () => float(1.0) }).mul(materialEnvIntensity ?? 1.0).mul(through).mul(0.6)); }
        };
        return model;
    };
    beside(m, { normal: vec4(0.0), metalrough: vec4(0.0) });                                           // (as insect_wing.js: the sheet leaves the picture of slopes behind it as it is)
    if (screenCoordinate) { const p = screenCoordinate.xy.floor(), ign = p.x.mul(0.06711056).add(p.y.mul(0.00583715)).fract().mul(52.9829189).fract(); m.maskShadowNode = ign.lessThan(o.mul(0.62)); }
    m.name = 'koi_fins';
    return m;
}

// ------------------------------------------------------------------------------------------------ putting it on
const made = new WeakMap();
const shared = (src, kind, make) => { const key = src.map || src; let q = made.get(key); if (!q) made.set(key, (q = {})); return (q[kind] ??= make(src)); };

// one koi's record: { slot, air, waterline } (the shader asks for it at every draw) and the calls on him
export function koiRecord(opts, table) {
    const K = { slot: take(), ring: { value: 0 }, get flat() { return this.ring.value; }, air: opts.air ?? 0, waterline: opts.waterline ?? 1.0e6, kind: null, seed: opts.seed ?? 1, look: opts.look || {}, meshes: [] };
    K.set = ({ kind = K.kind, seed = K.seed, look = K.look } = {}) => { const c = koiCoat(kind, seed, table, look); Object.assign(K, { kind: c.kind, seed, look }); write(K.slot, c); return c; };
    K.coat = K.set({ kind: opts.kind ?? 'kohaku' });
    K.calls = { set: K.set, air: (x) => { K.air = x; }, waterline: (y) => { K.waterline = y ?? 1.0e6; }, get kind() { return K.kind; }, get seed() { return K.seed; }, kinds: KOI_KINDS, free: () => BOOK?.used.delete(K.slot) };
    return K;
}
// how heavy: the file holds a full grown female (1); 0 a slim young one, 2 a very heavy one. Once, when he is made
function feed(o, weight) {
    const g0 = o.geometry, d = g0?.attributes._heavier;
    if (!d || weight == null || weight === 1) return;
    const p = g0.attributes.position.clone();
    for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) + (weight - 1) * d.getX(i), p.getY(i) + (weight - 1) * d.getY(i), p.getZ(i) + (weight - 1) * d.getZ(i));
    const g = o.geometry = new THREE.BufferGeometry();
    for (const [k, a] of Object.entries(g0.attributes)) g.setAttribute(k, k === 'position' ? p : a);
    g.setIndex(g0.index); g.boundingBox = g0.boundingBox; g.boundingSphere = g0.boundingSphere; g.userData = g0.userData;
}
export function dressKoi(o, K, opts = {}) {
    feed(o, opts.weight ?? (opts.kind || opts.seed != null ? K.coat.weight : 1));
    const fins = o.material.userData.bestiary === 'koi_fins';
    o.material = shared(o.material, fins ? 'fins' : 'skin', fins ? koiFins : koiSkin);
    o.userData.koi = K;
    K.meshes.push(o);
    o.castShadow = o.receiveShadow = true;
    o.frustumCulled = false;
    if (fins) o.renderOrder = 1;
}
