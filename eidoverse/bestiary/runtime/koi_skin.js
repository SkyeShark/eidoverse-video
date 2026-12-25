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
// COST: 3 texture reads of the page, 3 of the book, no loop; two draws a fish; nothing is made anew for the twentieth.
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
    const both = (own_, there, share, soft_) => own_.sub(0.5).mul(0.060 * share).add(there.sub(0.5).mul(0.070 * (1 - share))).div(max(foot.mul(0.024), soft_)).add(0.5).smoothstep(0.0, 1.0);          // (in shares of his length: what the scale decided, and where the shore really runs)
    const red = both(A.r, Mid.r, 0.52, 0.0006).toVar('koiRed'), blk = both(A.g, Mid.g, 0.30, 0.0011).toVar('koiBlack'), inkless = blk.oneMinus(), ur = both(U.r, Mid.r, 0.52, 0.0006).toVar('koiUr'), ub = both(U.g, Mid.g, 0.30, 0.0011).toVar('koiUb');

    // ---- the colour of a scale
    const g = abs(R).div(ROWS), hi = N1.rgb, sumi = N2.rgb, metal = N0.a;
    const ground = mix(N0.rgb, N5.rgb, N5.a.mul(st(0.50, 0.82, g))).toVar('koiGround');
    // (a fine white skin hides its scales, pigment windows show them; what one sees of them: along the back and the side line)
    const line = g.sub(0.464).div(0.050), hard = N10.x, zone = hard.add(hard.oneMinus().mul(st(0.16, 0.40, g).oneMinus().add(exp(line.mul(line).negate()).mul(0.8)).clamp(0.22, 1.0)).mul(0.55)).toVar('koiZone');
    // (the pigment of a scale is an oval island, taller across him than along, pale skin all round it; what belongs to its hind rim ends before its two corners)
    const hair = sin(dv.mul(23.0).add(A.a.mul(40.0))).mul(0.035).add(sin(dv.mul(61.0).add(A.a.mul(90.0))).mul(0.025)).mul(near);
    const fade = st(N4.y, N4.z, g).oneMinus(), ridge = st(0.35, 1.2, abs(R)), big = A.a.mul(0.24).add(0.88).mul(ridge.mul(0.45).add(0.55)).mul(N10.y), side = st(0.78, 0.98, abs(dv)).oneMinus();
    const win = st(0.76, 1.14, vec2(E.sub(0.56).div(big.mul(0.33)), dv.div(big.mul(0.52))).length().add(hair)).oneMinus();
    const k = win.mul(mix(N3.a, N4.x, red)).mul(fade).mul(inkless).mul(ridge.mul(0.65).add(0.35)).mul(A.a.mul(0.36).add(0.82)).mul(zone.mul(0.55).add(0.45)).mul(deep);
    const rim = st(0.06, 0.30, E).oneMinus().mul(side).mul(N4.w).mul(inkless).mul(ridge.mul(0.6).add(0.4)).mul(zone).mul(deep);
    const thin = exp(max(E, 0.0).div(-0.15)).mul(N8.w);                                               // (one slope from red to white, no second edge)
    // (beside a red patch the living skin blushes over a finger's breadth: red over green 2.0 at the shore, 1.5 after a twentieth of the width between his eyes, gone after a seventh; on the scales half as much)
    const glow = (d, reach, much) => { const k = d.div(reach).add(1.0).clamp(0.0, 1.0), g_ = k.mul(k.sqrt()); return mix(one, vec3(1.0, 0.44, 0.30), g_.mul(much)); };
    const scaled = Fn(() => {
        const c = mix(ground.mul(glow(Mid.r.sub(0.5).mul(0.070), 0.0215, 0.45)), hi, red).mul(A.b.sub(0.5).mul(0.10).add(A.a.sub(0.5).mul(0.07)).add(1.0)).toVar();
        c.assign(mix(c, min(N3.rgb, mix(one, hi.mul(0.62), red)), k));
        c.assign(mix(c, mix(min(ground.mul(1.10).add(0.035), vec3(0.93)), hi.mul(vec3(1.10, 1.55, 1.35)), red), rim.mul(0.75)));
        c.assign(mix(c, ground.mul(vec3(0.40, 0.47, 0.56)), Mid.b.mul(inkless).mul(red.mul(-0.6).add(1.0))));          // black that lies deeper, under the white
        c.assign(mix(c, mix(ground, hi, 0.62).mul(vec3(1.0, 0.94, 1.06)), ur.mul(red.oneMinus()).mul(inkless).mul(thin).mul(0.74)));
        c.assign(mix(c, ground.mul(vec3(0.42, 0.50, 0.60)), ub.mul(inkless).mul(thin).mul(0.16)));
        c.assign(mix(c, hi.mul(vec3(1.18, 2.1, 1.3)), red.mul(ur.oneMinus()).mul(ub.oneMinus()).mul(inkless).mul(st(0.02, 0.11, E).oneMinus()).mul(side).mul(0.65)));
        c.assign(mix(c, sumi.mul(A.b.sub(0.5).mul(0.5).add(1.0)), blk));
        return c;
    })();
    const pore = step(abs(abs(tj.add(0.5)).sub(6.5)), 0.1).mul(exp(dv.div(0.050).mul(dv.div(0.050)).negate())).mul(st(0.24, 0.34, E)).mul(st(0.46, 0.58, E).oneMinus()).mul(st(0.10, 0.34, foot).oneMinus()).toVar('koiPore');          // (the side line: one short pore tube on each scale of one row)
    const shaded = scaled.mul(pore.mul(-0.13).add(1.0)).mul(exp(max(gap, 0.0).div(-0.085)).mul(near).mul(zone).mul(rows).mul(hard.mul(-0.25).sub(0.05)).add(1.0));
    const below = mix(mix(ground, hi, ur), sumi, max(ub, blk)).mul(0.86);
    // (far off, where a scale is no larger than a picture point, the mean of its neighbours)
    const dull = mix(N3.a, N4.x, red).mul(fade).mul(0.44), B4 = mix(shaded, mix(mix(mix(ground.mul(glow(Mid.r.sub(0.5).mul(0.070), 0.0215, 0.45)), hi, red), min(N3.rgb, mix(one, hi.mul(0.62), red)), dull), sumi, blk), st(0.55, 1.2, foot)), body = mix(below, B4, E.div(foot).add(0.5).clamp(0.0, 1.0));

    // ---- the bare head: its own finer picture of fields; an edge is as sharp as the picture allows
    const s = mix(I.mul(0.0148).add(I.mul(I).mul(0.00094)), I.mul(0.0150), step(I, 0.0)).add(0.26), H = T.head(s.sub(HS0).div(HS1 - HS0), R.div(ROWS * 2.0).add(0.5)).toVar('koiHead');
    const w = max(foot.mul(0.0185), 0.0009).mul(0.8 / FIELD), r2 = H.r.sub(0.5).div(w).mul(0.5).add(0.5).smoothstep(0.0, 1.0).toVar('koiR2'), b2 = H.g.sub(0.5).div(w).mul(0.5).add(0.5).smoothstep(0.0, 1.0).toVar('koiB2');
    const bare = mix(ground, N6.rgb, max(N6.a, N7.a.mul(0.9))).mul(H.b.sub(0.5).mul(0.10).add(1.0)).mul(glow(H.r.sub(0.5).mul(FIELD), 0.0215, 0.80)), lip = r2.mul(st(0.0136, 0.068, H.r.sub(0.5)).oneMinus());
    const cap0 = mix(mix(mix(bare, hi.mul(H.b.sub(0.5).mul(0.16).add(1.0)).mul(vec3(1.03, 1.12, 1.05)), r2), hi.mul(vec3(1.12, 1.75, 1.25)), lip.mul(0.5)), sumi, b2);
    const cap = mix(cap0, N9.rgb, L.w.mul(skin).mul(0.82));                                              // (the blue of the eye runs out into the skin)
    const rr = mix(r2, red, on), bb = mix(b2, blk, on), pm = mix(page.div(vec3(...WHITE)).mul(mix(vec3(1.0, 1.0, 1.06), one, on)), one, root.mul(st(0.0, 0.35, L.w).oneMinus()));          // (a fin's flesh begins in the body's own tone)
    const coat = mix(mix(cap, body, on).mul(mix(pm, one, bb.mul(0.8))), N7.rgb.mul(pm), max(tail, root.mul(st(0.05, 0.95, L.w))));          // (over the tail's rays, and out on the other fins, the flesh takes the fin's own colour)

    // ---- lips, throat, the pit under the gill cover; the eye; barbels and the strong front rays
    const flesh = page.mul(mix(one, N0.rgb.div(vec3(...WHITE)), 0.55)).mul(mix(one, vec3(0.99, 1.085, 1.17), st(0.45, 0.62, L.w).oneMinus()));          // (the lips themselves nearly neutral white, rosy only inside)
    const e = vec2(pt.x.sub(EYE[0]).div(EYE[2] - EYE[0]).mul(2.0).sub(1.0), pt.y.oneMinus().sub(EYE[1]).div(EYE[3] - EYE[1]).mul(2.0).sub(1.0)), er = e.length(), ew = atan(e.y, e.x);
    const ball = Fn(() => {
        const n = sin(ew.mul(31.0).add(sin(ew.mul(7.0)).mul(3.0))).mul(sin(er.mul(40.0).add(ew.mul(5.0)))).mul(0.5).add(0.5), pr = ew.sub(3.6).cos().mul(0.019).add(0.288), ring = N9.rgb;
        const c = mix(N0.rgb, vec3(0.60, 0.45, 0.39), 0.55).mul(n.mul(0.34).add(0.78)).toVar(), q = (x, m, h) => exp(x.sub(m).div(h).mul(x.sub(m).div(h)).negate());
        c.assign(mix(c, ring.mul(st(-0.5, 0.6, e.y).mul(0.34).add(0.80)), st(0.42, 0.53, er)));
        c.assign(mix(c, vec3(0.045, 0.045, 0.06), q(er, float(0.462), 0.036).mul(st(-0.15, 0.45, sin(ew))).mul(st(0.50, 0.78, sin(ew.mul(5.0).add(1.0)).mul(sin(ew.mul(2.3).add(0.4))).mul(0.5).add(0.5))).mul(0.85)));
        c.assign(mix(c, vec3(0.84, 0.83, 0.78), q(er, pr.add(0.026), 0.018).mul(0.85)));
        return mix(c, vec3(0.010, 0.009, 0.010), st(-0.012, 0.012, er.sub(pr)).oneMinus());
    })();
    // (barbels between skin and fin, at their root the skin's own colour; the strong front rays wear the fin's own colour, rosy at the root)
    const isRay = is(5.0), rods = mix(mix(cap.mul(vec3(0.99, 0.88, 0.82)), mix(N7.rgb, N0.rgb, 0.5).mul(0.94), st(0.02, 0.45, L.w)), N7.rgb.mul(0.99).mul(mix(one, vec3(1.0, 0.84, 0.79), st(0.0, 0.36, R).oneMinus().mul(0.55))), isRay);

    // ---- slopes: a scale rises toward its free edge and ends there in a small round step
    const bell = (x, m, h) => exp(x.sub(m).div(h).mul(x.sub(m).div(h)).negate());
    const up = float(0.050).sub(bell(E, 0.075, 0.055).mul(0.30)).add(bell(E, 0.30, 0.10).mul(0.10)).mul(hard.mul(0.88).add(0.12)).mul(zone.mul(0.6).add(0.4)).mul(deep).mul(near);
    const ue = dv.div(1.02).mul(dv.div(1.02)).oneMinus().clamp(0.02, 1.0), slope = ue.pow(ROUND - 1.0).mul(dv).mul(-REACH * ROUND * 2.0 / (1.02 * 1.02));
    const chance = sin(ti.mul(127.1).add(tj.mul(311.7)).add(224.1)).mul(43758.5453).fract(), gin = N1.a.mul(step(0.35, chance)).mul(on);
    const laid = on.mul(skin).mul(tail.oneMinus()).toVar('koiLaid'), tI = up.negate(), tR = up.mul(slope).sub(dv.mul(0.05).mul(near)).add(pore.mul(0.45).mul(dv.div(0.050)));
    const jitter = vec2(chance.sub(0.5), sin(chance.mul(91.0)).mul(0.5)).mul(gin.mul(0.55));
    // (the knob over the lip stands in the slope map alone: while the ring is out, and a joint presses it down, its shading goes too)
    const drawn = own('flat').mul(st(0.088, 0.118, s).oneMinus()).mul(skin).oneMinus();
    const xy = nt.xy.mul(laid.oneMinus()).mul(drawn).mul(tail.mul(-0.55).add(1.0)).add(vec2(tI, tR).add(jitter).mul(laid)).toVar('koiXY');
    const nn = normalMap(vec3(xy, nt.z).normalize().mul(0.5).add(0.5)).toVar('koiNormal');

    // ---- light: matt under water, a wet coat above it; metal shines from within in the skin's own colour
    const wet = max(own('air'), st(-0.004, 0.006, positionWorld.y.sub(own('waterline', 1.0e6)))).toVar('koiWet');
    const m_ = metal.mul(rr.mul(step(metal, 0.7)).mul(0.55).oneMinus()).mul(bb.oneMinus()).mul(isBody);
    const m = new THREE.MeshPhysicalNodeMaterial();
    const colour = mix(mix(mix(rods, coat, isBody), flesh, isLip), ball, isEye).toVar('koiColour');
    const shine = m_.mul(0.62).add(gin.mul(0.5)).toVar('koiShine');
    m.colorNode = mix(colour, min(colour.mul(1.05).add(0.06), vec3(1.0)), shine);
    m.metalnessNode = shine;
    m.normalNode = nn;
    const dx = dFdx(nn), dy = dFdy(nn), vary = dx.dot(dx).add(dy.dot(dy)).mul(0.3183).min(0.16);
    const ro = mix(pk.g.sub(0.45).add(0.46).sub(m_.mul(0.10)).sub(gin.mul(0.16)).add(bb.mul(0.10)).sub(on.oneMinus().mul(0.08)), float(0.30), isEye).clamp(0.14, 1.0);
    m.roughnessNode = ro.pow(4.0).add(vary).pow(0.25).min(1.0);
    m.iorNode = mix(float(1.35), float(1.52), wet);
    m.clearcoatNode = mix(wet.mul(0.75).add(0.10), float(0.55), isEye);
    m.clearcoatRoughnessNode = float(0.10);
    m.clearcoatNormalNode = mix(normalView, nn, 0.35).normalize();
    // (in a pale hollow the light bounces on and on: the shade of a white skin stays light, that of a black one is deep)
    const pale = colour.dot(vec3(0.30, 0.59, 0.11)), ao = pk.r, again = ao.mul(ao.mul(ao.mul(pale.mul(2.04).sub(0.33)).add(pale.mul(-4.80).add(0.64))).add(pale.mul(2.755).add(0.69)));
    m.aoNode = mix(max(ao, again), float(1.0), max(isEye, tail));
    softly(m, colour.mul(vec3(1.0, 0.76, 0.66)).mul(isBody.mul(0.75).add(0.25)));
    m.side = THREE.FrontSide;
    m.name = 'koi_skin';
    return m;
}

// living skin is no plaster: a little light runs on into the shade, warmer than it came
function softly(m, warm) {
    const { normalView } = THREE, base = m.setupLightingModel.bind(m);
    m.setupLightingModel = (builder) => {
        const model = base(builder), direct = model.direct.bind(model);
        model.direct = (args, b) => {
            direct(args, b);
            const nl = normalView.dot(args.lightDirection), more = nl.add(0.45).div(1.45).clamp(0.0, 1.0).pow(1.5).sub(nl.clamp(0.0, 1.0)).max(0.0);
            args.reflectedLight.directDiffuse.addAssign(args.lightColor.mul(more).mul(warm).mul(1.0 / Math.PI));
        };
        return model;
    };
}

// ------------------------------------------------------------------------------------------------ fins: milky sheets with fine rays; light goes through
export function koiFins(src, { slot: slotNode = null } = {}) {
    const { float, vec3, vec4, mix, step, max, min, sin, floor, abs, texture, uv, attribute, normalMap, positionViewDirection, normalView, normalWorld, positionWorld, materialEnvIntensity, screenCoordinate } = THREE;
    pages(src);
    const st = (a, b, x) => x.smoothstep(a, b), T = reader(slotNode), N0 = T.num(0), N1 = T.num(1), N2 = T.num(2), N7 = T.num(7), N8 = T.num(8);
    const L = attribute('_koi', 'vec4'), fid = floor(L.x.div(64.0)).sub(1.0).toVar('koiFin'), r = L.x.sub(fid.add(1.0).mul(64.0)), q = L.y;
    const pt = uv(), page = texture(src.map, pt).rgb, pk = texture(src.roughnessMap, pt), ray = pk.b, cover = pk.r;
    const h = (a, b, c) => sin(a.mul(127.1).add(b * 311.7).add(c.mul(74.7))).mul(43758.5453).abs().fract(), no = floor(r), paired = step(abs(fid.sub(3.5)), 0.6).toVar('koiPaired');
    const base = N8.x, wob = sin(r.mul(2.1).add(N8.z)).mul(0.16).add(h(no, 5, N8.z).sub(0.5).mul(0.10)), a = sin(no.mul(127.1).add(fid.mul(311.7)).add(N8.z.mul(74.7))).mul(43758.5453).abs().fract();
    let c = N7.rgb.mul(ray.mul(0.10).add(0.90)).mul(page.div(vec3(...WHITE)));
    c = mix(c, N2.rgb, st(-0.05, 0.16, q.add(wob).sub(max(base, 0.0))).oneMinus().mul(step(1.0e-4, base)).mul(paired).mul(ray.mul(0.28).add(0.72)));
    c = mix(c, N1.rgb, st(-0.10, 0.25, q.add(wob).sub(max(base.negate(), 0.0))).oneMinus().mul(step(base, -1.0e-4)).mul(mix(float(0.35), float(0.9), paired)));
    c = mix(c, N2.rgb, step(a.add(1.0e-4), N8.y.mul(mix(float(0.6), float(1.0), paired))).mul(ray).mul(st(0.75, 1.0, q).oneMinus()).mul(st(0.04, 0.18, q.sub(step(abs(fid.sub(2.0)), 0.5).mul(0.26)))).mul(0.9));
    c = c.toVar('koiFinColour');
    const o = max(cover.mul(mix(st(0.30, 1.0, q).mul(-0.30).add(0.80), st(0.4, 1.0, q).mul(-0.24).add(0.93), ray)), st(0.26, 0.58, q).oneMinus().mul(0.97).mul(min(cover.mul(3.0), 1.0))).clamp(0.0, 1.0).toVar('koiFinCover');
    const m = new THREE.MeshPhysicalNodeMaterial();
    m.side = THREE.DoubleSide; m.forceSinglePass = true; m.transparent = true; m.depthWrite = false;
    m.blending = THREE.CustomBlending; m.blendEquation = THREE.AddEquation; m.blendSrc = THREE.OneFactor; m.blendDst = THREE.OneMinusSrcAlphaFactor; m.blendSrcAlpha = THREE.OneFactor; m.blendDstAlpha = THREE.OneMinusSrcAlphaFactor;
    const n0 = normalMap(texture(src.normalMap, pt)), nn = n0.add(positionViewDirection.mul(float(1.0e-3).sub(n0.dot(positionViewDirection)).max(0.0))).normalize();
    m.normalNode = nn;
    m.colorNode = c.mul(o);                                                                           // (premultiplied: what shines on the sheet is never dimmed by how clear it is)
    m.opacityNode = o;
    const wet = max(own('air'), st(-0.004, 0.006, positionWorld.y.sub(own('waterline', 1.0e6))));
    m.roughnessNode = mix(float(0.42), float(0.26), wet);
    m.metalnessNode = float(0.0);
    m.iorNode = mix(float(1.26), float(1.45), wet);
    m.specularIntensityNode = min(o.mul(1.5), 1.0);
    // what falls on one side partly comes out of the other: a fin before the light glows
    const through = c.mul(o).mul(0.62), lm = m.setupLightingModel.bind(m);
    m.setupLightingModel = (builder) => {
        const model = lm(builder), direct = model.direct.bind(model), ind = model.indirectDiffuse.bind(model);
        model.direct = (args, b) => { direct(args, b); args.reflectedLight.directDiffuse.addAssign(args.lightColor.mul(normalView.dot(args.lightDirection).negate().clamp(0.0, 1.0)).mul(through).mul(1.0 / Math.PI)); };
        model.indirectDiffuse = (b) => {
            ind(b);
            const env = builder.environmentNode;
            if (env) { const back = normalWorld.negate(); b.context.reflectedLight.indirectDiffuse.addAssign(env.context({ getUV: () => back, getTextureLevel: () => float(1.0) }).mul(materialEnvIntensity ?? 1.0).mul(through).mul(0.5)); }
        };
        return model;
    };
    if (THREE.mrt && !globalThis.EANPA_NO_MRT) {                                                      // (as insect_wing.js: the sheet leaves the picture of slopes behind it as it is)
        const gb = THREE.mrt({ normal: vec4(0.0), metalrough: vec4(0.0) }), setup = Object.getPrototypeOf(Object.getPrototypeOf(gb)).setup;
        gb.setup = function (builder) { this.members = [vec4(THREE.output)]; return setup.call(this, builder); };
        m.mrtNode = gb;
    }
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
