// cuff_hair.js: THE COAT LIES OVER THE CUFF. Where a part is seated on a furred limb the skin ends inside the part's soft lip, and seen from near that end is a straight cut. In life the hair above a cuff lies over its edge. This lays
// one ring of short hair cards round the limb, rooted in the host's own skin just above the lip, in the colours of the host's own coat at that place (his own page: a bay's is red, a grey's is grey), lying down over the rubber.
//
//     const cuff = await cuffHair(gltf, mesh, seat, limb, part);      mesh: the host's skinned mesh, still whole; seat: the part's record (its plane, `along` the bone, `hair`); limb: the names of the bones past the seat; part: the machine's mesh
//     group.add(cuff)                                           one SkinnedMesh on the host's own bones, one draw call, 460 triangles (a long coat 470 to 1,040); null where the host has no hair page or no skin there
//
// seat.hair = { above: metres from the seat's plane up to the roots, rows: [[metres of a hair's length, metres (the first row's: how deep it is rooted)], ...], cards, strand: a hair clump's width in metres }
// above may be a list: heights all the way round, in equal steps of the angle round the bone (from the back of the first axis, below): a collar whose rim is a saddle, high in front and low behind, as the pawed foreleg's.
// A SHORT HAIR OVER A RIM IS A TAUT RIBBON: every card is laid on what is really there when the part is put on, his skin down to the rim and the machine from there: over the smallest arch that spans both, up over the lip and down
// again behind it. A record made once could not know that a limb may narrow below the roots (a horse's hock: a loop of hair 22 mm in the air), and it would be out of date whenever an animal gets a better body.
// fringe, optional: { long: metres, locks: how many, over: 36 heights in metres, how far past the rim the collar's metal reaches in that direction }: A LONG COAT HANGS OVER THE COLLAR. A short ring alone leaves the lip's black edge open:
// from a few metres a dark ragged line all round, and the leg looks cut off and stuck on. With it: a lowest layer round the whole limb, no card shorter than its place asks for, underfur between its tufts closed past the last seam,
// each card spread like a fan (leaning away from one another they leave black slits open); two rows of locks over it; a loose layer over those, its tips off the shell. Every layer lies on the one before it. No hem: hair is longer behind a limb,
// no two cards are alike, one lock in four hangs far down. Every tuft is round in the light.
// The strands are drawn in the shader from three numbers a point (no texture of its own): clumps of hairs, each its own length, thinner toward the tip. Cut out, never blended. FROM AFAR a hair is thinner than a pixel, and a row of them broke into
// flecks of hair and lip that crawled in every step: a long coat is drawn in tufts, a short one closes its gaps, hair by hair, as soon as that begins (hairThere below: the same formula in plain numbers, for tests).
const THREE = globalThis.THREE;
const hash_ = (x) => { const v = Math.sin(x) * 43758.5453; return v - Math.floor(v); }, LOCK = 1000;      // (cards numbered from here on are locks)
const TUFT = 4.6;                                      // strands to a tuft of a long coat
const c01 = (v) => Math.min(1, Math.max(0, v));
// one layer of tufts at a place of a card: is there hair, how far from the tuft's middle (0) to its edge (1), which tuft. Each begins as a point, is widest before its middle and runs out in single tips of its own length, bowed a little
function tuftAt(x, y, id, seed) {
    const lock = id >= LOCK, q = x / (lock ? 0.8 * TUFT : TUFT) + seed * 0.37 + y * (y + 0.35) * (hash_(id * 1.7 + seed) - 0.5) * 1.1, c = Math.floor(q), from = (lock ? 0.30 : 0.10) * hash_(c * 7.7 + id * 2.3 + seed), own = hash_(c * 12.9898 + id * 4.1 + seed);
    const len = (lock ? 0.58 + 0.42 * own : 0.70 + 0.30 * own) * (0.84 + 0.16 * hash_(Math.floor(x) * 2.9 + seed)), w = c01((y - from) / (len - from)), half = 0.58 * Math.min(1, 0.10 + w / 0.30) * (1 - Math.pow(w, 1.9)) * (lock ? 0.66 + 0.40 * hash_(c * 3.3 + id * 5.7 + seed) : 1), f = Math.abs(q - c - 0.5);
    return { there: f < half && w > 0 && w < 1, edge: Math.min(1, f / Math.max(half, 0.05)), c, seed };
}
/** how light a long coat's hair is at a place of a card (1: as his page has it): tufts are round, their sides lie in shade, no two of one tone; single hairs, as long as a pixel can show them */
export function hairShade(x, y, id, foot = 0) {
    const a = tuftAt(x, y, id, 1), b = tuftAt(x, y, id, 2.5), t = a.there ? a : b;
    if (!t.there) return 0.62 * (0.90 + 0.20 * y) * (1 + 0.3 * (hash_(Math.floor(x * 1.6) * 3.7 + id * 11.3) - 0.5));      // (the underfur between the tufts, in their shade)
    const s = c01((1.6 * foot - 0.35) / 0.55), hairs = (hash_(Math.floor(x * 1.6) * 3.7 + id * 11.3) - 0.5) * 0.34 * (1 - s * s * (3 - 2 * s));
    return (1 - 0.28 * t.edge * t.edge) * (0.95 + 0.22 * hash_(t.c * 1.9 + id * 6.7 + t.seed)) * (0.90 + 0.20 * y) * (1.02 + hairs);
}
/** the underfur of a long coat's lowest layer: closed down to `dense` of the card's length, its edge frayed */
const furAt = (x, y, id, dense) => id < LOCK && y > 0.06 && y < dense * (1.00 + 0.20 * hash_(Math.floor(x * 1.3) * 5.3 + id * 9.1));
export function hairThere(x, y, id, broad, foot = 0, fringe = true, dense = 0) {
    // is there hair at this place of a card? x: across it, in strands; y: 0 root .. 1 tip; id: the card's number; broad: a lock's breadth in strands; foot: strands to a pixel; fringe: a long coat (tufts, two layers, the second in the first one's
    // gaps), else a short one (single hairs)
    if (fringe) return tuftAt(x, y, id, 1).there || tuftAt(x, y, id, 2.5).there || furAt(x, y, id, dense);
    const i0 = Math.floor(x), out = hash_(i0 * 5.17 + id * 23.71) * 0.34 + 0.04;
    if (y <= out) return false;
    const root = c01((y - out) / 0.16), one = (freq, seed, short) => { const q = x * freq + y * y * (hash_(id * 7.31 + seed) - 0.5) * 2.2, i = Math.floor(q), f = Math.abs(q - i - 0.5), len = short + hash_(i * 12.9898 + id * 78.233 + seed) * (1 - short), w = c01(y / len); return f < (1 - w * w) * 0.56 * root && y < len; };
    if (one(0.55, 1.7, 0.50) || one(1.0, 5.3, 0.62)) return true;
    const s = c01((foot - 0.30) / 0.65);
    return y < 0.60 + 0.40 * hash_(Math.floor(x * 0.16) * 9.7 + id * 3.1) && hash_(i0 * 1.37 + id * 5.9) < s * s * (3 - 2 * s);
}
export async function cuffHair(gltf, mesh, seat, limb, part = null) {
    const h = seat.hair, g = mesh.geometry, A = g.attributes;
    if (!h || !mesh.isSkinnedMesh || !g.index || !A.uv || !A.normal) return null;
    // the page as the file has it (the body's own material may have been made anew by then)
    const pi = gltf.parser?.associations?.get(mesh), json = gltf.parser?.json;
    const mi = pi?.meshes !== undefined ? json?.meshes?.[pi.meshes]?.primitives?.[pi.primitives ?? 0]?.material : undefined;
    const src = mi !== undefined ? await gltf.parser.getDependency('material', mi) : mesh.material;
    if (!src?.map) return null;

    // ------------------------------------------------------------------------------------------------ the loop where the skin crosses the plane of the roots
    const V = THREE.Vector3, c = new V(...seat.centre), n = new V(...seat.normal).normalize(), d = new V(...(seat.along ?? seat.normal)).normalize();
    const on = mesh.skeleton.bones.map((b) => limb.has(b.name)), si = A.skinIndex, sw = A.skinWeight;
    const rides = (i) => { let w = 0; for (let q = 0; q < 4; q++) if (on[si.getComponent(i, q)]) w += sw.getComponent(i, q); return w > 0.5; };
    const side = new Float32Array(A.position.count), p = new V();
    const e1 = new V(1, 0, 0).addScaledVector(d, -d.x).normalize(), e2 = new V().crossVectors(d, e1), at = [];
    const list = Array.isArray(h.above) ? h.above : null;
    const round = (list, q) => {                       // a list all the way round the limb, read in the direction of q (seen from the seat's middle)
        const x = (Math.atan2(q.dot(e2), q.dot(e1)) / (2 * Math.PI) + 0.5) * list.length - 0.5, i = Math.floor(x), f = x - i, m = list.length;
        return list[((i % m) + m) % m] * (1 - f) + list[(((i + 1) % m) + m) % m] * f;
    };
    const above = (q) => (list ? round(list, q) : h.above);      // how high over the seat's plane the roots stand on that side of the limb
    for (let i = 0; i < side.length; i++) { p.fromBufferAttribute(A.position, i).applyMatrix4(mesh.bindMatrix).sub(c); side[i] = p.dot(n) + above(p); }
    const ix = g.index.array, a = new V(), b = new V(), na = new V(), nb = new V();
    const pairs = [];                                  // (two places in one triangle belong to one line)
    for (let t = 0; t < ix.length; t += 3) {
        const had = at.length;
        for (let k = 0; k < 3; k++) {
            const i = ix[t + k], j = ix[t + (k + 1) % 3];
            if ((side[i] > 0) === (side[j] > 0) || !(rides(i) || rides(j))) continue;
            const f = side[i] / (side[i] - side[j]);
            a.fromBufferAttribute(A.position, i).applyMatrix4(mesh.bindMatrix); b.fromBufferAttribute(A.position, j).applyMatrix4(mesh.bindMatrix);
            na.fromBufferAttribute(A.normal, i); nb.fromBufferAttribute(A.normal, j);
            const P = a.clone().lerp(b, f), N = na.clone().lerp(nb, f).transformDirection(mesh.bindMatrix), q = P.clone().sub(c), w = f < 0.5 ? i : j;
            at.push({ P, N, u: A.uv.getX(i) + (A.uv.getX(j) - A.uv.getX(i)) * f, v: A.uv.getY(i) + (A.uv.getY(j) - A.uv.getY(i)) * f, th: Math.atan2(q.dot(e2), q.dot(e1)), w });
        }
        if (at.length - had === 2) pairs.push([had, had + 1]);
    }
    // ONE LINE, ROUND THE LIMB: where the roots stand high (a horse's pawed foreleg, up to his elbow) the same height crosses breast and belly as well, and single hairs would hang in the air there. Of all connected lines the one stays
    // that goes farthest round, and of it what is no farther from the bone than one and a half times its middle: past that the skin has gone over into the trunk
    const up = at.map((_, i) => i), top = (i) => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; }, same = new Map();
    at.forEach((x, i) => { const key = [x.P.x, x.P.y, x.P.z].map((v) => Math.round(v * 5e4)).join(); if (same.has(key)) up[top(i)] = top(same.get(key)); else same.set(key, i); });
    for (const [i, j] of pairs) up[top(i)] = top(j);
    const wide_ = new Map();
    at.forEach((x, i) => { const r = top(i); if (!wide_.has(r)) wide_.set(r, new Set()); wide_.get(r).add(Math.floor((x.th / (2 * Math.PI) + 0.5) * 36)); });
    const most = [...wide_].sort((x, y) => y[1].size - x[1].size)[0]?.[0], line = at.filter((_, i) => top(i) === most);
    const off_ = (x) => { p.copy(x.P).sub(c); return p.addScaledVector(d, -p.dot(d)).length(); }, half = line.map(off_).sort((x, y) => x - y)[line.length >> 1];
    at.length = 0; at.push(...line.filter((x) => off_(x) < 1.5 * half));
    const away = line.filter((x) => off_(x) >= 1.5 * half).map((x) => x.th);       // (directions in which the limb has gone over into the trunk)
    if (at.length < 12) return null;
    at.sort((x, y) => x.th - y.th);
    // (every edge is met from both of its triangles, a seam of the page twice more: one place each; the page's jump at a seam is not stretched over, see below)
    const loop = at.filter((x, i) => i === 0 || x.P.distanceToSquared(at[i - 1].P) > 1e-8);
    const L = [0];
    for (let i = 0; i < loop.length; i++) L.push(L[i] + loop[i].P.distanceTo(loop[(i + 1) % loop.length].P));
    const all = L[loop.length];
    const place = (s) => {                             // a place on the loop s metres round it: position, normal, the page's place, whose weights
        s = ((s % all) + all) % all;
        let i = 0;
        while (i < loop.length - 1 && L[i + 1] < s) i++;
        const x = loop[i], y = loop[(i + 1) % loop.length], f = (s - L[i]) / Math.max(L[i + 1] - L[i], 1e-9), near = f < 0.5 ? x : y;
        const jump = Math.hypot(x.u - y.u, x.v - y.v) > 0.05;
        return { P: x.P.clone().lerp(y.P, f), N: x.N.clone().lerp(y.N, f).normalize(), u: jump ? near.u : x.u + (y.u - x.u) * f, v: jump ? near.v : x.v + (y.v - x.v) * f, w: near.w };
    };

    const holes = loop.map((x, i) => { const y = loop[(i + 1) % loop.length], to = y.th > x.th ? y.th : y.th + 2 * Math.PI; return away.some((w) => (w > x.th && w < to) || (w + 2 * Math.PI > x.th && w + 2 * Math.PI < to)) ? [L[i], L[i + 1]] : null; }).filter(Boolean);

    // ------------------------------------------------------------------------------------------------ what the hair lies on: how far from the bone's line his skin and the machine reach, 72 directions, rows of a two-hundredth of the girth
    const R = h.rows, F_ = h.fringe, short_ = R[R.length - 1][0], long_ = F_?.long ?? short_, len = F_ ? 2.1 * long_ : 1.14 * short_, NA = 72, step = Math.max(0.0006, all / 210), zr = (x) => p.copy(x.P).sub(c).dot(d), Z = loop.map(zr), z0 = Math.min(...Z) - (F_ ? 1.3 * long_ : 0) - 2 * step, H = Math.ceil((Math.max(...Z) + 1.05 * len - z0) / step) + 1;
    const skin = new Float32Array(NA * H), shell = new Float32Array(NA * H), cell = F_ ? new Float32Array(3 * NA * H) : null, T = [new V(), new V(), new V()], sec = (x, y) => (Math.atan2(y, x) / (2 * Math.PI) + 0.5) * NA;
    const paint = (into, P, I, last, M, take) => {
        for (let t = 0; t < last; t += 3) {
            if (take && !(take(I[t]) && take(I[t + 1]) && take(I[t + 2]))) continue;
            let lo = 1e9, hi = -1e9, near = 1e9;
            const Q = T.map((v, k) => { v.fromBufferAttribute(P, I[t + k]); if (M) v.applyMatrix4(M); v.sub(c); const z = v.dot(d), x = v.dot(e1), y = v.dot(e2); lo = Math.min(lo, z); hi = Math.max(hi, z); near = Math.min(near, Math.hypot(x, y)); return [x, y, z]; });
            if (hi < z0 || lo > z0 + H * step || near > 2 * half) continue;
            const n_ = Math.min(30, Math.ceil(1.25 * Math.max(T[0].distanceTo(T[1]), T[1].distanceTo(T[2]), T[2].distanceTo(T[0])) / step));
            for (let i = 0; i <= n_; i++) for (let j = 0; j <= n_ - i; j++) {
                const a_ = i / n_, b_ = j / n_, c_ = 1 - a_ - b_, x = a_ * Q[0][0] + b_ * Q[1][0] + c_ * Q[2][0], y = a_ * Q[0][1] + b_ * Q[1][1] + c_ * Q[2][1], row = Math.floor((a_ * Q[0][2] + b_ * Q[1][2] + c_ * Q[2][2] - z0) / step);
                if (row < 0 || row >= H) continue;
                const r = Math.hypot(x, y), s = (Math.floor(sec(x, y)) % NA) * H + row;
                if (!(r < 2 * half && r > into[s])) continue;
                into[s] = r;
                if (take && cell) { const w = a_ > b_ && a_ > c_ ? 0 : b_ > c_ ? 1 : 2, i_ = I[t], j_ = I[t + 1], k_ = I[t + 2]; cell[3 * s] = a_ * A.uv.getX(i_) + b_ * A.uv.getX(j_) + c_ * A.uv.getX(k_); cell[3 * s + 1] = a_ * A.uv.getY(i_) + b_ * A.uv.getY(j_) + c_ * A.uv.getY(k_); cell[3 * s + 2] = I[t + w]; }      // (his page's place there and whose shares)
            }
        }
    };
    paint(skin, A.position, ix, ix.length, mesh.bindMatrix, rides);
    if (part) { const G = part.geometry; paint(shell, G.attributes.position, G.index.array, Math.min(G.index.array.length, (G.userData?.bestiary?.triangles ?? 1e9) * 3), null, null); }
    const rim = Array.from({ length: NA }, (_, s) => { let j = 0; while (j < H && !shell[s * H + j]) j++; return j; });      // (the machine's first row in every direction)
    const ground = (s, row, r0) => { const i = ((s % NA) + NA) % NA; const m = row >= rim[i] ? shell[i * H + row] : skin[i * H + row]; return m && m < 1.25 * r0 ? m : 0; };      // (a rim that flares away from the limb: his hair goes in behind it)
    // a root further up the limb: direction f, height z -> as place() gives it, or null where his skin is not the limb's
    const above_ = (f, z) => {
        const s = (Math.floor(((f / (2 * Math.PI)) + 0.5) * NA) % NA + NA) % NA, row = Math.floor((z - z0) / step), r = skin[s * H + row];
        if (!(row > 2 && row < H - 3) || !r || r > 1.45 * half) return null;
        const r1 = skin[s * H + row + 3] || r, r2 = skin[s * H + row - 3] || r, slope = (r1 - r2) / (6 * step), k = 3 * (s * H + row), cx = Math.cos(f), cy = Math.sin(f);
        return { P: c.clone().addScaledVector(d, z).addScaledVector(e1, r * cx).addScaledVector(e2, r * cy), N: new V().addScaledVector(e1, cx).addScaledVector(e2, cy).addScaledVector(d, -slope).normalize(), u: cell[k], v: cell[k + 1], w: cell[k + 2] };
    };
    // the way of one hair from its root (direction f, distance r0, height z): the arch over the ground, n + 1 places a step apart -> a function of the length along it: [height, distance from the bone's line, the slope there]
    const bed = F_ ? new Float32Array(NA * H) : null;      // (of a long coat every layer lies on the one before it: else the ends of the upper locks dive under the ground layer, which bows outward on its way to the lip, and all of them are cut off along one line)
    const lies = (s, row, r0) => Math.max(ground(s, row, r0), bed ? bed[(((s % NA) + NA) % NA) * H + row] : 0);
    const ribbon = (f, r0, z, long, lean, toward = 0) => {      // (toward: the angle to the card's middle: what stands under its breadth, a bolt between its two edges, lifts them as well, or bolts come through the hair as black slits)
        const n_ = Math.max(4, Math.ceil(long / step)), W = [[0, r0]], under = [];
        for (let j = 1; j <= n_; j++) {
            const x = Math.min(long, j * step), row = Math.min(H - 1, Math.max(0, Math.floor((z + x - z0) / step)));
            const there_ = (g) => { const u_ = ((g / (2 * Math.PI)) + 0.5) * NA - 0.5, s = Math.floor(u_), w = u_ - s, g0 = lies(s, row, r0), g1 = lies(s + 1, row, r0); return g0 && g1 ? g0 * (1 - w) + g1 * w : g0 || g1; };
            let y = there_(f + lean * x / r0); if (toward) for (const q of [0.4, 0.8, 1.0]) y = Math.max(y, there_(f + lean * x / r0 + q * toward));
            if (!y) continue;
            under.push([x, y]);
            while (W.length > 1 && (W[W.length - 1][0] - W[W.length - 2][0]) * (y - W[W.length - 2][1]) >= (W[W.length - 1][1] - W[W.length - 2][1]) * (x - W[W.length - 2][0])) W.pop();
            W.push([x, y]);
        }
        if (W.length === 1) W.push([long, r0]);
        const way = (s) => {
            let i = 1, l = Math.hypot(W[1][0] - W[0][0], W[1][1] - W[0][1]);
            while (i < W.length - 1 && s > l) { s -= l; i++; l = Math.hypot(W[i][0] - W[i - 1][0], W[i][1] - W[i - 1][1]); }
            const co = (W[i][0] - W[i - 1][0]) / l, si_ = (W[i][1] - W[i - 1][1]) / l;
            return [W[i - 1][0] + s * co, W[i - 1][1] + s * si_, co, si_];
        };
        let k = 1; way.air = 1 - under.length / n_;                               // (the share of its way without a ground, and how high it passes over what is there)
        way.gap = under.reduce((m, [x, y]) => { while (k < W.length - 1 && W[k][0] < x) k++; const [a, b] = [W[k - 1], W[k]]; return Math.max(m, a[1] + (b[1] - a[1]) * Math.min(1, (x - a[0]) / Math.max(b[0] - a[0], 1e-9)) - y); }, 0);
        return way;
    };

    // ------------------------------------------------------------------------------------------------ the cards
    const K = h.cards ?? 44, wide = all / K * 1.75, pos = [], nor = [], uv = [], hair = [], fur = [], jo = [], we = [], idx = [], strand = h.strand ?? 0.0010, fat = strand / 0.0010, broad = 1.25 * all / Math.max(1, F_?.locks ?? 1);
    const rnd = (i, k) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };
    const q = new V();
    // A HAIR IS ROOTED IN THE SKIN AND LIES ON THE LIP: at its root it goes with the skin there, further down more and more with the bone the collar is clamped on. All with the skin, the lip would come through it in single dark
    // squares wherever the skin above slides a few millimetres in a step
    const jn = mesh.skeleton.bones.findIndex((b) => b.name === seat.joint), far = 0.45 * short_;
    const control = (i, down) => {
        const J = [0, 1, 2, 3].map((z) => si.getComponent(i, z)), G4 = [0, 1, 2, 3].map((z) => sw.getComponent(i, z)), f = jn < 0 || !(far > 0) ? 0 : Math.min(1, Math.max(0, down / far));
        if (f > 0) {
            for (let z = 0; z < 4; z++) G4[z] *= 1 - f;
            let at = J.findIndex((x, z) => x === jn && G4[z] > 0);
            if (at < 0) { at = G4.indexOf(Math.min(...G4)); G4[at] = 0; J[at] = jn; }
            G4[at] += f;
            const s = G4.reduce((x, y) => x + y, 0);
            for (let z = 0; z < 4; z++) G4[z] /= s;
        }
        return [J, G4];
    };
    let cards = 0, laid = [];
    const settle = () => { for (const [i, r] of laid) if (r > bed[i]) bed[i] = r; laid = []; };      // (a layer is done: the next one lies on it)
    const card = (id, s0, wide, long, lean, lift, up = 0, curl = 0, dense = 0, fan = 0) => {      // (curl: metres its tip stands off; dense: how far down its underfur is closed, of its length; fan: how much each edge leans outward: two cards leaning away from one another leave a wedge open between them, a black slit wherever a bolt lay under it)
        if (holes.some(([x, y]) => [0, -all, all].some((o) => s0 + o + 0.5 * wide > x && s0 + o - 0.5 * wide < y))) return;      // (no skin of the limb there: his breast lies on it)
        let ends = [place(s0 - wide / 2), place(s0 + wide / 2)];
        if (up) ends = ends.map((e) => { p.copy(e.P).sub(c); return above_(Math.atan2(p.dot(e2), p.dot(e1)), p.dot(d) - up); });
        if (!ends[0] || !ends[1]) return;
        if (id >= LOCK && ends.some((e) => { let w = 0; for (let z = 0; z < 4; z++) if (on[si.getComponent(e.w, z)]) w += sw.getComponent(e.w, z); return w < 0.70; })) return;      // (a lock is rooted where his skin goes with the collar: from skin that goes with the upper arm it would come off the leg in every step)
        const first = pos.length / 3;
        cards++;
        const dirs = ends.map((e) => { p.copy(e.P).sub(c); return Math.atan2(p.dot(e2), p.dot(e1)); }), apart = dirs[1] - dirs[0], half_ = 0.5 * (apart - 2 * Math.PI * Math.round(apart / (2 * Math.PI)));
        const ways = ends.map((e, k) => {
            p.copy(e.P).sub(c); const z = p.dot(d), x = p.dot(e1), y = p.dot(e2), r0 = Math.hypot(x, y), f = Math.atan2(y, x);
            const lean_ = lean + (k ? fan : -fan);
            return { e, z, r0, f, lean_, on: ribbon(f, r0, z, long, lean_, F_ ? half_ * (k ? -1 : 1) : 0), sag: (wide / 2) ** 2 / (2 * r0) };                      // (sag: a flat card between its two edges lies so much deeper than they do)
        });
        if (id >= LOCK && ways.some(({ on }) => on.air > 0.25 || on.gap > (id >= 2 * LOCK ? 0.0055 : 0.0042) * fat)) { cards--; return; }      // (a lock that would hang in the air, over the hollow of an elbow: none)
        if (bed) for (const { z, f, r0, on, sag, lean_ } of ways) for (let u = 3 * step; u < 0.86 * long; u += step) { const [u_, y] = on(u), row = Math.floor((z + u_ - z0) / step), s = Math.floor((((f + lean_ * u_ / r0) / (2 * Math.PI)) + 0.5) * NA); if (row >= 0 && row < H) for (const o of [-1, 0, 1]) laid.push([(((s + o) % NA) + NA) % NA * H + row, y + 0.75 * (0.0011 * fat + sag + lift)]); }
        R.forEach(([down_, off], r) => {
            const down = down_ / short_ * long;
            ways.forEach(({ e, z, r0, f, lean_, on, sag }, k) => {
                const [u_, y, co, sl] = on(down), over = r ? (0.0005 + 0.00025 * r) * fat + sag + lift + curl * (r / (R.length - 1)) ** 2.4 : off, f_ = f + lean_ * u_ / r0, cx = Math.cos(f_), cy = Math.sin(f_);      // (co, sl: the way's own direction, down the limb and away from it)
                q.copy(c).addScaledVector(d, z + u_ - over * sl);
                const y_ = y + over * co;
                q.addScaledVector(e1, y_ * cx).addScaledVector(e2, y_ * cy);
                pos.push(q.x, q.y, q.z);
                q.copy(e1).multiplyScalar(co * cx).addScaledVector(e2, co * cy).addScaledVector(d, -sl).lerp(e.N, r ? 0.35 : 1).addScaledVector(d, -0.25 * (r / (R.length - 1))).normalize();
                nor.push(q.x, q.y, q.z);
                uv.push(e.u, e.v);
                hair.push((k ? 1 : 0) * wide / strand, r / (R.length - 1), id); if (F_) fur.push(dense);
                const [J, G4] = control(e.w, down - up);                    // (a lock that begins further up lies on his skin first)
                jo.push(...J); we.push(...G4);
            });
            if (r) { const o = first + 2 * r; idx.push(o - 2, o - 1, o, o - 1, o + 1, o); }
        });
    };
    // THE HEM OF A LONG COAT IS NOT CUT: of one length all round it hangs like a curtain. Hair is longer behind a limb than in front of it, it swings in two slow waves round it, no card is as long as the next, and one lock in four hangs far down
    const behind = new V(0, 0, -1), hem = (s) => { const e = place(s).P.sub(c), a = 2 * Math.PI * (((s / all) % 1) + 1); return F_ ? 1 + 0.16 * e.addScaledVector(d, -e.dot(d)).normalize().dot(behind) + 0.10 * Math.sin(2 * a + 1.3) + 0.07 * Math.sin(5 * a + 4) : 1; };
    const over_ = (s) => {                             // (how far it is there from the roots over the soft lip and the ring, its lugs and the dark seam round them (fringe.over): however uneven the hem, no dark line and no slit shows)
        const e = place(s).P.sub(c), f = Math.floor(((Math.atan2(e.dot(e2), e.dot(e1)) / (2 * Math.PI)) + 0.5) * NA); let far_ = -1e9;
        for (let o = -2; o <= 2; o++) { const r = rim[(((f + o) % NA) + NA) % NA]; if (r < H) far_ = Math.max(far_, z0 + r * step); }
        return far_ > -1e8 ? far_ - e.dot(d) + (F_.over ? round(F_.over, e) : 0.020 * fat) : 0;
    };
    for (let i = 0; i < K; i++) {
        const s0 = (i + 0.5 * (rnd(i, 1) - 0.5)) * all / K, need = F_ ? over_(i * all / K) : 0, l = F_ ? Math.max(need / 0.72, long_ * hem(i * all / K) * (1.0 + 0.50 * rnd(i, 3) ** 1.7)) : long_ * (0.86 + 0.28 * rnd(i, 3));
        card(i, s0, wide, l, (rnd(i, 2) - 0.5) * (F_ ? 0.16 : 0.28), ((i % 2) * 0.0007 + 0.0005 * rnd(i, 4)) * fat, 0, 0, F_ ? Math.min(0.80, need / l) : 0, F_ ? 0.06 : 0);      // (every other card a little higher, by the size of his hairs)
    }
    // the locks: three rows, one above the other, so that no line shows where the hair over the collar begins
    for (let row = 0; row < 3 && F_; row++) {
        settle();
        for (let i = row * F_.locks; i < (row + 1) * F_.locks; i++) card(LOCK + i, (i + 0.7 * (rnd(i, 5) - 0.5)) * all / F_.locks + (i % 3) * all / F_.locks / 3, broad, long_ * hem(i * all / F_.locks) * (0.85 + 0.50 * rnd(i, 6) ** 1.5) * (row === 0 && rnd(i, 11) < 0.26 ? 1.45 : 1), (rnd(i, 7) - 0.5) * 0.36, (0.0002 + 0.0009 * rnd(i, 8)) * fat, (row + 0.8 * rnd(i, 10)) * 0.38 * long_);
    }
    // AND A LOOSE LAYER OVER THEM: all pressed to the shell the locks look brushed on with plaster. Narrow ones, three to two of the others, each going its own way, their tips off the shell
    if (F_) {
        settle();
        const n_ = Math.round(1.5 * F_.locks);
        for (let i = 0; i < n_; i++) card(2 * LOCK + i, (i + 0.8 * (rnd(i, 12) - 0.5)) * all / n_, 0.55 * broad, long_ * hem(i * all / n_) * (0.80 + 0.55 * rnd(i, 13)), (rnd(i, 14) - 0.5) * 0.62, (0.0004 + 0.0010 * rnd(i, 15)) * fat, 0.42 * long_ * rnd(i, 16), (0.05 + 0.12 * rnd(i, 17)) * long_);
    }
    if (!cards) return null;
    // (the points stand in the bind's space; the mesh is bound as its host is)
    const G = new THREE.BufferGeometry(), inv = mesh.bindMatrixInverse;
    for (let i = 0; i < pos.length; i += 3) { q.fromArray(pos, i).applyMatrix4(inv).toArray(pos, i); q.fromArray(nor, i).transformDirection(inv).toArray(nor, i); }
    G.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    G.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    G.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    G.setAttribute('hair', new THREE.Float32BufferAttribute(hair, 3));
    G.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(jo, 4));
    G.setAttribute('skinWeight', new THREE.Float32BufferAttribute(we, 4));
    if (F_) G.setAttribute('fur', new THREE.Float32BufferAttribute(fur, 1));
    G.setIndex(idx);

    // ------------------------------------------------------------------------------------------------ the hairs
    const { attribute, texture, float, Fn, uv: uvN } = THREE.TSL || THREE;
    const m = new THREE.MeshPhysicalNodeMaterial({ side: THREE.DoubleSide, specularIntensity: 0.28 });      // (short hair hardly mirrors: with a plain skin's shine the ring of hair stood out as a pale band under a strip light)
    m.name = 'cuff_hair';
    const h3 = attribute('hair', 'vec3'), k = { x: h3.x, y: h3.y, z: h3.z.add(0.5).floor() };      // (z, the card's number, comes through the rasterizer a hair's breadth off: made whole again, or hash() turns that into noise)
    const hash = (x) => x.sin().mul(43758.5453).fract(), lock = k.z.greaterThan(LOCK - 0.5);
    const out_ = hash(k.x.floor().mul(5.17).add(k.z.mul(23.71))).mul(0.34).add(0.04);      // (each hair leaves the skin at another height: rooted in one line they showed a straight upper edge)
    const root = k.y.sub(out_).div(0.16).clamp(0.0, 1.0);      // (and it comes out as a point: cut off straight its root is a small step, a dashed line all round)
    const one = (freq, seed, short) => {               // one layer of clumps: 1 where a hair is
        const x = k.x.mul(freq).add(k.y.mul(k.y).mul(hash(k.z.mul(7.31).add(seed)).sub(0.5)).mul(2.2)), i = x.floor(), f = x.fract().sub(0.5).abs();
        const len = float(short).add(hash(i.mul(12.9898).add(k.z.mul(78.233)).add(seed)).mul(1.0 - short));
        const w = k.y.div(len).clamp(0.0, 1.0);
        return f.lessThan(w.mul(w).oneMinus().mul(0.56).mul(root)).and(k.y.lessThan(len));
    };
    let there;
    let light = float(1.0);
    if (F_) {                                          // a long coat: two layers of tufts (tuftAt, hairShade above)
        const i0 = k.x.floor(), foot = k.x.fwidth();
        const tuft = (seed) => {
            const x = k.x.div(lock.select(float(0.8 * TUFT), float(TUFT))).add(seed * 0.37).add(k.y.mul(k.y.add(0.35)).mul(hash(k.z.mul(1.7).add(seed)).sub(0.5)).mul(1.1)), c = x.floor(), own = hash(c.mul(12.9898).add(k.z.mul(4.1)).add(seed));
            const from = hash(c.mul(7.7).add(k.z.mul(2.3)).add(seed)).mul(lock.select(float(0.30), float(0.10))), len = own.mul(lock.select(float(0.42), float(0.30))).add(lock.select(float(0.58), float(0.70))).mul(hash(i0.mul(2.9).add(seed)).mul(0.16).add(0.84));
            const w = k.y.sub(from).div(len.sub(from)).clamp(0.0, 1.0), half_ = w.div(0.30).add(0.10).min(1.0).mul(w.pow(1.9).oneMinus()).mul(0.58).mul(lock.select(hash(c.mul(3.3).add(k.z.mul(5.7)).add(seed)).mul(0.40).add(0.66), float(1.0))), f = x.sub(c).sub(0.5).abs();
            const edge = f.div(half_.max(0.05)).min(1.0);
            return { side: x.sub(c).sub(0.5).div(half_.max(0.05)).clamp(-1.0, 1.0), there: f.lessThan(half_).and(w.greaterThan(0.0)).and(w.lessThan(1.0)), tone: edge.mul(edge).mul(0.28).oneMinus().mul(hash(c.mul(1.9).add(k.z.mul(6.7)).add(seed)).mul(0.22).add(0.95)) };
        };
        const a = tuft(1), b = tuft(2.5);
        const tufts = a.there.or(b.there), under = lock.not().and(k.y.greaterThan(0.06)).and(k.y.lessThan(attribute('fur', 'float').mul(hash(k.x.mul(1.3).floor().mul(5.3).add(k.z.mul(9.1))).mul(0.20).add(1.00))));      // (furAt: the underfur, closed past the seam of the collar)
        there = tufts.or(under);
        // (each tuft is round in the light: its normal turns to the side it lies on, across the hairs as they run on the screen)
        const { positionView, normalView } = THREE.TSL || THREE, across = positionView.dFdx().mul(k.x.dFdx()).add(positionView.dFdy().mul(k.x.dFdy())).normalize();
        m.normalNode = normalView.add(across.mul(a.there.select(a.side, b.there.select(b.side, float(0.0)))).mul(0.95)).normalize();
        light = a.there.select(a.tone, b.there.select(b.tone, float(0.62))).mul(hash(k.x.mul(1.6).floor().mul(3.7).add(k.z.mul(11.3))).sub(0.5).mul(0.34).mul(foot.mul(1.6).smoothstep(0.35, 0.90).oneMinus()).add(1.02));
    } else {                                           // a short one: single hairs, whose gaps close from afar
        const whole = k.y.lessThan(hash(k.x.mul(0.16).floor().mul(9.7).add(k.z.mul(3.1))).mul(0.40).add(0.60));
        there = one(0.55, 1.7, 0.50).or(one(1.0, 5.3, 0.62)).or(whole.and(hash(k.x.floor().mul(1.37).add(k.z.mul(5.9))).lessThan(k.x.fwidth().smoothstep(0.30, 0.95)))).and(k.y.greaterThan(out_));
    }
    m.opacityNode = Fn(() => there.select(float(1.0), float(0.0)))();
    m.alphaTest = 0.5;
    const shade = (F_ ? light : hash(k.x.floor().mul(3.7).add(k.z.mul(11.3))).mul(0.30).add(0.87)).mul(k.y.mul(0.20).add(0.90));      // (one hair a little lighter than the next, the tips a breath paler; as light as his coat on the whole)
    m.colorNode = texture(src.map, uvN()).rgb.mul(shade);
    m.roughnessNode = float(0.78);
    m.metalnessNode = float(0.0);
    const out = new THREE.SkinnedMesh(G, m);
    out.name = 'cuff_hair';
    out.bind(mesh.skeleton, mesh.bindMatrix);
    out.castShadow = false;
    out.receiveShadow = true;
    out.frustumCulled = false;
    out.userData.cuff = { cards, triangles: idx.length / 3, round: all, broad: broad / strand, fringe: !!F_ };
    return out;
}
