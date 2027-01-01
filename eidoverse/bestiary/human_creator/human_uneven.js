import { due, through } from './human_slices.js';

export const UNEVEN = {
    PARTS: ['nose', 'jaw', 'cheek', 'brow', 'eyes', 'lids', 'mouth', 'ears', 'moves', 'colour'],
    DRAW: {

        lean: { part: 'nose', sd: 0.85, with: 0.25 },
        tip: { part: 'nose', sd: 0.45, with: 0.15 },
        bend: { part: 'nose', sd: 0.65, mean: -0.25 },
        wave: { part: 'nose', sd: 0.28 },
        chin: { part: 'jaw', sd: 1.15, with: 0.55 },
        mouth: { part: 'mouth', sd: 0.50, with: 0.30 },

        ala_up: { part: 'nose', sd: 0.75, mean: -0.2 },
        ala_out: { part: 'nose', sd: 0.60 },
        chin_up: { part: 'jaw', sd: 0.80, with: 0.25 },
        angle_up: { part: 'jaw', sd: 2.20, with: 0.35 },
        angle_out: { part: 'jaw', sd: 1.60, with: -0.50 },
        bone_out: { part: 'cheek', sd: 1.30, with: -0.50 },
        bone_up: { part: 'cheek', sd: 0.90 },
        flesh: { part: 'cheek', sd: 1.15, with: -0.45 },
        wide: { part: 'cheek', sd: 1.10, with: -0.80 },
        brow_up: { part: 'brow', sd: 1.05, mean: -0.2 },
        brow_arch: { part: 'brow', sd: 0.60 },
        brow_out: { part: 'brow', sd: 0.45 },
        forehead: { part: 'brow', sd: 1.15 },
        eye_up: { part: 'eyes', sd: 0.65 },
        eye_out: { part: 'eyes', sd: 0.45 },
        eye_side: { part: 'eyes', sd: 0.40 },
        eye_turn: { part: 'eyes', sd: 1.10 },
        lid_up: { part: 'lids', sd: 0.45, mean: -0.2, against: ['eye_up', 0.45] },
        lid_down: { part: 'lids', sd: 0.30 },
        corner: { part: 'mouth', sd: 1.00, with: 0.35 },
        lips: { part: 'mouth', sd: 0.35 },
        ear_up: { part: 'ears', sd: 1.90 },
        ear_back: { part: 'ears', sd: 1.50 },
        ear_out: { part: 'ears', sd: 1.50 },
        ear_size: { part: 'ears', sd: 0.025 },
    },
    EYE: 1.15,
    DRIFT: 0.38,
    SIDE: 0.5,
    CLIP: 2.2, SOFT: 2.4,
    GAIN: 1.2,
    PEOPLE: 0.27,
    AGE: { AT: 27, YEAR: 0.0075, FROM: 18, TO: 90 },
    MOST: 2,

    MOVES: { smile: 0.115, frown: 0.115, brow: 0.12, eye: 0.08, LATE: 0.022, MIX: 0.35, CLIP: 2 },

    COLOUR: { flush: 0.36, up: 2.2, out: 1.8, sun: 0.09, freckles: 0.34, brow: 0.10, CLIP: 1.8, YEARS: [[18, 0.5], [40, 1], [70, 1.5]] },
};

const SWELL = [[20, 34, 20, 'brow'], [46, 30, -4, 'brow'], [60, 2, -24, 'cheek'], [60, -28, -30, 'cheek'], [30, -24, 12, 'cheek'], [52, -50, -18, 'cheek'], [22, -58, 20, 'mouth'], [40, -74, -4, 'jaw'], [17, -92, 16, 'jaw'], [56, -72, -44, 'jaw'], [13, 8, 20, 'nose'], [13, -22, 30, 'nose']];
const NAMED = Object.keys(UNEVEN.DRAW), NAMES = [...NAMED, ...SWELL.map((_, i) => `drift_${i}`)], K_ = Object.fromEntries(NAMES.map((n, i) => [n, i]));
const S = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, bell = (r2) => (r2 >= 1 ? 0 : (1 - r2) ** 3);

function draws(seed, n) {
    let a = (Math.imul((seed | 0) + 1, 0x9E3779B1) ^ 0x2F6B91D3) >>> 0;
    const u = () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    return Array.from({ length: n }, () => Math.sqrt(-2 * Math.log(Math.max(u(), 1e-12))) * Math.cos(2 * Math.PI * u()));
}

function wordOf(face) {
    const w = face?.uneven; if (w == null || w === false || w === 0) return null;
    const T = UNEVEN, o = typeof w === 'object' ? w : { strength: w === true ? 1 : w };
    for (const k of Object.keys(o)) if (k !== 'strength' && k !== 'seed' && !T.PARTS.includes(k)) throw new Error(`[Bestiary] human face.uneven: no part '${k}' (have: strength, seed, ${T.PARTS.join(', ')})`);
    const num = (k) => { const x = o[k]; if (x == null || x === true) return 1; if (x === false) return 0; if (!Number.isFinite(+x)) throw new Error(`[Bestiary] human face.uneven.${k}: ${x} is not a number`); return Math.min(T.MOST, Math.max(0, +x)); };
    const all = num('strength'); return all > 0 ? { all, num, seed: o.seed != null && Number.isFinite(+o.seed) ? +o.seed | 0 : (face.seed ?? 5) | 0 } : null;
}

export function unevenOf(face, body = null) {
    const word = wordOf(face); if (!word) return null;
    const T = UNEVEN, { all, num, seed } = word, g = draws(seed, NAMES.length + 2), clip = (x) => Math.max(-T.CLIP, Math.min(T.CLIP, x));
    const age = Number(face.age ?? body?.age ?? NaN), A = T.AGE, years = Number.isFinite(age) ? 1 + A.YEAR * (Math.min(A.TO, Math.max(A.FROM, age)) - A.AT) : 1;
    const how = T.GAIN * years * Math.exp(T.PEOPLE * Math.max(-1.8, Math.min(1.8, g[0]))), side = T.SIDE + clip(g[1]), U = { how, side };
    const own = (n) => clip(g[K_[n] + 2]), A_ = NAMES.map((n) => { const d = T.DRAW[n] || { sd: T.DRIFT }, r = d.with || 0, [o_, q] = d.against || [null, 0]; return d.sd * T.SOFT * Math.tanh(how * ((d.mean || 0) + r * side - (o_ ? q * own(o_) : 0) + Math.sqrt(1 - r * r - q * q) * own(n)) / T.SOFT); });
    const e = K_.eye_up, l = K_.lid_up, apart = Math.abs(A_[e] + A_[l]); if (apart > T.EYE) { A_[e] *= T.EYE / apart; A_[l] *= T.EYE / apart; }
    NAMES.forEach((n, i) => { U[n] = all * num(T.DRAW[n]?.part ?? SWELL[i - NAMED.length][3]) * A_[i]; });
    if (NAMES.every((n) => U[n] === 0)) return null;
    U.key = NAMES.map((n) => U[n].toFixed(5)).join(',');
    return U;
}

const BROW = [[0, 15], [10, 16.5], [16, 17.6], [25, 19], [33, 18.8], [42, 14.5], [50, 8], [60, 1]];
const row = (T, x) => { if (x <= T[0][0]) return T[0][1]; for (let i = 1; i < T.length; i++) if (x <= T[i][0]) { const [a, p] = T[i - 1], [b, q] = T[i], t = (x - a) / (b - a); return p + (q - p) * t; } return T[T.length - 1][1]; };

const NOSE = [[-60, 12], [-50, 15], [-42, 18], [-34, 17], [-24, 11.5], [-10, 8.5], [4, 8], [14, 8]];

export class UnevenShape {

    static * made(H) { const A = new UnevenShape(); yield* A.steps(H); return A; }
    static at(H) { return through(UnevenShape.made(H)); }
    * steps(H) {
        const P = H.headBase, n = this.nw = H.nw, g = H.globesBase, s = this.size = g[0] / 31;
        this.H = H;
        const { along, rim } = this.net(H, P);
        if (due(2)) yield;
        const ring = H.meta.guards.ear_rings, ears = { L: this.inside(H, ring.L), R: this.inside(H, ring.R) };
        if (due(2)) yield;
        const fromRing = along(rim, 40), fromEars = along([...ears.L, ...ears.R], 18), lining = H.lining(), inMouth = H.block('mouth_lining_welded'), fromMouth = along([...new Set(inMouth)], 30), mouthSet = new Uint8Array(n);
        for (const v of inMouth) mouthSet[v] = 1;
        if (due(2)) yield;
        const lids = new Uint8Array(n); for (const sd of ['L', 'R']) for (const v of lining[sd]) lids[v] = 1;
        this.eye = { L: [], R: [] }; this.ear = { L: [], R: [] };

        const root = new Map(); for (const e of ['L', 'R']) for (const v of ring[e]) root.set(v, e);
        let on = 1; const carry = this.carry = NAMES.map(() => ({ L: [0, 0, 0], R: [0, 0, 0] })), F = NAMES.map(() => ({ ids: [], d: [] })), put = (k, v, x, y, z) => {
            const e = root.get(v); if (e) { const c = carry[K_[k]][e], m = s / ring[e].length; c[0] += m * x; c[1] += m * y; c[2] += m * z; }
            if (on * (Math.abs(x) + Math.abs(y) + Math.abs(z)) > 1e-5) { const f = F[K_[k]], q = s * on; f.ids.push(v); f.d.push(q * x, q * y, q * z); }
        };
        const middle = (v) => (P[3 * v + 1] - g[1]) / s, meet = 0.5 * (middle(9798) + middle(9796));
        for (let v = 0; v < n; v++) {
            if (!(v & 255) && due()) yield;
            const x = P[3 * v] / s, y = (P[3 * v + 1] - g[1]) / s, z = (P[3 * v + 2] - g[2]) / s, a = Math.abs(x), sd = x >= 0 ? 1 : -1, half = 0.5 * sd;

            const u = a - 31, q = Math.hypot(u / 19.5, (y - 0.5) / 12), r = Math.hypot(u, y - 0.5), out = q > 1 ? r * (1 - 1 / q) : 0, front = S(-50, -30, z);
            const we = lids[v] ? 1 : front * (1 - S(0, 11.5, out)), free = lids[v] ? 0 : 1 - front * (1 - S(0.5, 10, out));
            if (we > 1e-4) this.eye[sd > 0 ? 'L' : 'R'].push([v, we]);

            const wr = 1 - S(0, 14, fromEars[v]), E = sd > 0 ? 'L' : 'R'; if (wr > 1e-4) this.ear[E].push([v, wr]);

            const neck = S(8, 30, fromRing[v]), hair = (1 - S(42, 62, y)) * S(-96, -62, z - 0.25 * Math.max(0, y)), w = neck * hair * free; on = 1 - wr; if (!(w > 1e-4) || (!(on > 1e-4) && !root.has(v))) continue;

            const hw = row(NOSE, y), body = (1 - S(hw, hw + 11, a)) * S(-8, 8, z) * w, t = (5 - y) / 41;
            if (body > 0) {
                const foot = 1 - S(-44, -62, y), lean = t <= 0 ? 0 : (t < 1 ? t ** 1.25 : 1) * foot; put('lean', v, lean * body, 0, 0);
                put('tip', v, bell((a / 24) ** 2 + ((y + 37) / 19) ** 2) * S(8, 30, z) * w, 0, 0);
                const m = Math.min(1, Math.max(0, t)); put('bend', v, Math.sin(Math.PI * m) ** 1.5 * body, 0, 0); put('wave', v, Math.sin(2 * Math.PI * m) * Math.sin(Math.PI * m) * 1.3 * body, 0, 0);
            }
            const ala = bell(((a - 15) / 13) ** 2 + ((y + 41) / 13) ** 2 + ((z - 24) / 22) ** 2) * w; if (ala > 0) { put('ala_up', v, 0, half * ala, 0); put('ala_out', v, 0.5 * ala, 0, 0); }

            const low = S(-58, -97, y), fore = 0.35 + 0.65 * S(-52, 2, z), jaw = low * fore * w; if (jaw > 0) put('chin', v, jaw, 0, 0);
            const pad = S(-84, -103, y) * S(-34, 4, z) * w; if (pad > 0) put('chin_up', v, 0, 0.5 * (x / 18) * Math.exp(0.5 - 0.5 * (x / 18) ** 2) * pad, 0);
            const ang = bell(((y + 76) / 42) ** 2 + ((z + 50) / 46) ** 2 + ((a - 52) / 34) ** 2) * w; if (ang > 0) { put('angle_up', v, 0, half * ang, 0); put('angle_out', v, 0.5 * ang, 0, 0); }

            const bone = bell(((a - 46) / 35) ** 2 + ((y + 20) / 34) ** 2 + ((z - 2) / 46) ** 2) * w; if (bone > 0) { put('bone_out', v, 0.5 * 0.66 * bone, 0, half * 0.75 * bone); put('bone_up', v, 0, half * bone, 0); }
            const fl = bell(((a - 38) / 35) ** 2 + ((y + 54) / 36) ** 2 + ((z - 6) / 46) ** 2) * w; if (fl > 0) put('flesh', v, 0.5 * 0.62 * fl, 0, half * 0.78 * fl);
            const wd = S(14, 56, a) * (1 - S(8, 40, y)) * (1 - S(-98, -126, y)) * w; if (wd > 0) put('wide', v, 0.5 * wd, 0, 0);

            const h = y - row(BROW, a), br = (h >= 0 ? 1 - S(2, 38, h) : 1 - S(0, 15, -h)) * S(2, 27, a) * (1 - S(50, 70, a)) * S(-45, -15, z) * w;
            if (br > 0) { put('brow_up', v, 0, half * br, 0); put('brow_arch', v, 0, half * br * bell(((a - 37) / 19) ** 2), 0); put('brow_out', v, 0, 0, half * br * (1 - S(2, 20, Math.abs(h)))); }
            const fh = bell(((a - 30) / 46) ** 2 + ((y - 36) / 38) ** 2) * S(-40, -8, z) * S(0, 20, a) * w; if (fh > 0) put('forehead', v, 0.5 * 0.22 * fh, 0, half * 0.97 * fh);

            for (let i = 0; i < SWELL.length; i++) { const c = SWELL[i], q = bell(((a - c[0]) / 30) ** 2 + ((y - c[1]) / 30) ** 2 + ((z - c[2]) / 36) ** 2) * S(0, 14, a) * (1 - 0.8 * (1 - S(8, 22, Math.abs(y + 69))) * (1 - S(18, 34, a))) * w; if (q > 0) { const l = Math.hypot(c[0], 0.3 * c[1], c[2] + 62); put(`drift_${i}`, v, 0.5 * c[0] / l * q, half * 0.3 * c[1] / l * q, half * (c[2] + 62) / l * q); } }

            const d = Math.abs(y + 69), mid = (1 - S(6, 24, d)) * S(-16, 2, z) * w; if (mid > 0) {
                put('mouth', v, (1 - S(20, 46, a)) * mid, 0, 0);
                put('corner', v, 0, half * (a < 23.5 ? (a / 23.5) ** 1.6 : 1 - S(23.5, 46, a)) * mid, 0);
            }

            const from = fromMouth[v]; if (!mouthSet[v] && from < 20 && a < 27 && z > 0) {
                const up = y > meet + (-68.7 - meet) * Math.min(1, a / 23.5) ** 2 ? 1 : -1, red = S(0.8, 6.0, from) * (1 - S(7.5, 17, from)) * Math.tanh(x / 5) * (1 - S(13, 25, a)) * w;
                put('lips', v, 0, 0.5 * up * red, 0.35 * red);
            }
        }

        this.fields = F.map((f) => ({ ids: Int32Array.from(f.ids), d: Float64Array.from(f.d) }));
        for (const k of ['eye', 'ear']) for (const e of ['L', 'R']) { const l = this[k][e]; this[k][e] = { ids: Int32Array.from(l, (q) => q[0]), w: Float64Array.from(l, (q) => q[1]) }; }
        this.rings = { L: Int32Array.from(ring.L), R: Int32Array.from(ring.R) };
        this.D = new Float64Array(3 * n);
    }

    add(out, U) {
        const D = this.D, { head, globes } = out, s = this.size; D.fill(0);
        for (const [i, f] of this.fields.entries()) { const a = U[NAMES[i]]; if (!a) continue; const { ids, d } = f; for (let q = 0; q < ids.length; q++) { const o = 3 * ids[q]; D[o] += a * d[3 * q]; D[o + 1] += a * d[3 * q + 1]; D[o + 2] += a * d[3 * q + 2]; } }

        for (const [e, sd] of [['L', 1], ['R', -1]]) {
            const R = this.rings[e], m = [0, 0, 0], c = [0, 0, 0]; let front = -Infinity;
            for (const [i, n] of NAMES.entries()) if (U[n]) for (let k = 0; k < 3; k++) m[k] += U[n] * this.carry[i][e][k];
            for (const v of R) { for (let k = 0; k < 3; k++) c[k] += head[3 * v + k] / R.length; front = Math.max(front, head[3 * v + 2]); }
            const turn = sd * 0.5 * (U.ear_out / 30), big = 1 + sd * 0.5 * U.ear_size, cs = Math.cos(turn), sn = Math.sin(turn), up = s * sd * 0.5 * U.ear_up, back = s * sd * 0.5 * U.ear_back, { ids, w } = this.ear[e];
            for (let q = 0; q < ids.length; q++) {
                const o = 3 * ids[q], k = w[q], x = sd * (head[o] - c[0]) * big, y = (head[o + 1] - c[1]) * big, z = (head[o + 2] - front) * big + (front - c[2]) * (big - 1);
                D[o] += k * (m[0] + sd * (x * cs - z * sn) + c[0] - head[o]); D[o + 1] += k * (m[1] + up + y + c[1] - head[o + 1]); D[o + 2] += k * (m[2] - back + x * sn + z * cs + front - head[o + 2]);
            }
        }

        const piece = (e, sd) => {
            const o = sd > 0 ? 0 : 3, G = [globes[o], globes[o + 1], globes[o + 2]], a = sd * 0.5 * U.eye_turn * Math.PI / 180, c = Math.cos(a), n = Math.sin(a) * sd, t = [s * 0.5 * U.eye_side, s * sd * 0.5 * U.eye_up, s * sd * 0.5 * U.eye_out];
            return { G, t, move: (P, i, w, to, j) => { const x = P[i] - G[0], y = P[i + 1] - G[1]; to[j] += w * (c * x - n * y - x + t[0]); to[j + 1] += w * (n * x + c * y - y + t[1]); to[j + 2] += w * t[2]; } };
        };
        const eyes = { L: piece('L', 1), R: piece('R', -1) };
        for (const e of ['L', 'R']) { const { ids, w } = this.eye[e]; for (let q = 0; q < ids.length; q++) eyes[e].move(head, 3 * ids[q], w[q], D, 3 * ids[q]); }

        if (out.tuck) { const { ids, pos } = out.tuck, left = this.left ||= new Set(this.H.lining().L), q = [0, 0, 0]; for (let i = 0; i < ids.length; i++) { q[0] = q[1] = q[2] = 0; eyes[left.has(ids[i]) ? 'L' : 'R'].move(pos, 3 * i, 1, q, 0); for (let k = 0; k < 3; k++) pos[3 * i + k] += q[k]; } }
        if (out.hingeHead) for (let i = 0; i < D.length; i++) out.hingeHead[i] += D[i];
        for (let i = 0; i < D.length; i++) head[i] += D[i];
        for (const [e, o] of [['L', 0], ['R', 3]]) for (let k = 0; k < 3; k++) globes[o + k] += eyes[e].t[k];

        const inside = this.H.block('mouth_lining_welded'), m = out.liningMove = new Float64Array(3 * inside.length); for (let i = 0; i < inside.length; i++) for (let k = 0; k < 3; k++) m[3 * i + k] = D[3 * inside[i] + k];
        return out;
    }

    inside(H, ring) {
        const nb = H.ringsOf(), n = H.nw, on = new Uint8Array(n); for (const v of ring) on[v] = 1;
        let best = null;
        for (const v of ring) for (const u of nb[v]) { if (on[u]) continue; const got = [u]; on[u] = 2; for (let i = 0; i < got.length; i++) for (const w of nb[got[i]]) if (!on[w]) { on[w] = 2; got.push(w); } if (got.length < 0.3 * n && (!best || got.length > best.length)) best = got; }
        return [...ring, ...(best || [])];
    }
    net(H, P) {
        const Q = H.block('head_quads'), n = H.nw, at = new Int32Array(n + 1), pairs = [[0, 1], [1, 2], [2, 3], [3, 0], [0, 2], [1, 3]], seen = new Map();
        for (let q = 0; q < Q.length; q += 4) for (const [a, b] of pairs) { at[Q[q + a] + 1]++; at[Q[q + b] + 1]++; }
        for (let i = 0; i < n; i++) at[i + 1] += at[i];
        const fill = Int32Array.from(at.subarray(0, n)), to = new Int32Array(at[n]), len = new Float64Array(at[n]);
        for (let q = 0; q < Q.length; q += 4) for (const [a, b] of pairs) { const i = Q[q + a], j = Q[q + b], l = Math.hypot(P[3 * i] - P[3 * j], P[3 * i + 1] - P[3 * j + 1], P[3 * i + 2] - P[3 * j + 2]); to[fill[i]] = j; len[fill[i]++] = l; to[fill[j]] = i; len[fill[j]++] = l; }
        for (let q = 0; q < Q.length; q += 4) for (let k = 0; k < 4; k++) { const a = Q[q + k], b = Q[q + (k + 1) % 4], e = a < b ? a * 65536 + b : b * 65536 + a; seen.set(e, (seen.get(e) || 0) + 1); }
        const rim = new Set(); for (const [k, c] of seen) if (c === 1) { rim.add(Math.floor(k / 65536)); rim.add(k % 65536); }

        const along = (seeds, reach) => {
            const D = new Float64Array(n).fill(Infinity), B = Array.from({ length: Math.ceil(4 * reach) + 2 }, () => []); for (const v of seeds) { D[v] = 0; B[0].push(v); }
            for (let b = 0; b < B.length; b++) for (let i = 0; i < B[b].length; i++) { const v = B[b][i]; if (Math.floor(4 * D[v]) < b) continue; for (let e = at[v]; e < at[v + 1]; e++) { const q = D[v] + len[e]; if (q <= reach && q < D[to[e]]) { D[to[e]] = q; B[Math.floor(4 * q)].push(to[e]); } } }
            return D;
        };
        return { along, rim: [...rim] };
    }
}

export function coloursOf(face, years = null) {
    const word = wordOf(face); if (!word) return null;
    const C = UNEVEN.COLOUR, much = word.all * word.num('colour'), g = draws(word.seed ^ 0x3C6EF372, 6), z = (i) => much * C.CLIP * Math.tanh(g[i] / C.CLIP), Y = C.YEARS, age = Number.isFinite(+(years ?? face.age)) && (years ?? face.age) != null ? +(years ?? face.age) : 30;
    const sun = age <= Y[0][0] ? Y[0][1] : age >= Y[2][0] ? Y[2][1] : age < Y[1][0] ? Y[0][1] + (Y[1][1] - Y[0][1]) * (age - Y[0][0]) / (Y[1][0] - Y[0][0]) : Y[1][1] + (Y[2][1] - Y[1][1]) * (age - Y[1][0]) / (Y[2][0] - Y[1][0]);
    return { one: [C.flush * z(0), C.up * z(1), C.out * z(2), C.sun * sun * z(3)], two: [C.freckles * z(4), C.brow * z(5)] };
}

const PAIRS = { mouthSmile: 'smile', mouthDimple: 'smile', mouthUpperUp: 'smile', cheekSquint: 'smile', mouthStretch: 'frown', mouthFrown: 'frown', mouthPress: 'frown', mouthLowerDown: 'frown', browOuterUp: 'brow', browDown: 'brow', eyeSquint: 'eye', eyeWide: 'eye', noseSneer: 'eye' };

export function movesOf(face) {
    const word = wordOf(face), M = UNEVEN.MOVES, much = word ? word.all * word.num('moves') : 0; if (!(much > 0)) return null;
    const seed = word.seed, names = Object.keys(PAIRS), groups = ['smile', 'frown', 'brow', 'eye'], g = draws(seed ^ 0x6A09E667, 2 * groups.length + names.length), clip = (x) => Math.max(-M.CLIP, Math.min(M.CLIP, x)), P = [];
    names.forEach((n, i) => {
        const k = groups.indexOf(PAIRS[n]), a = much * M[PAIRS[n]] * clip(Math.sqrt(1 - M.MIX * M.MIX) * g[k] + M.MIX * g[2 * groups.length + i]), late = Math.min(1.5, much) * M.LATE * clip(g[groups.length + k]);
        P.push({ L: `${n}Left`, R: `${n}Right`, strong: a >= 0 ? 'L' : 'R', up: 1 + Math.abs(a) / 2, down: Math.max(0.5, 1 - Math.abs(a)), late: Math.abs(late), last: late >= 0 ? 'L' : 'R', past: [] });
    });
    let clock = 0;
    return { pairs: P, take(w, dt = null) {
        const runs = dt > 0 && dt < 0.25; clock += runs ? dt : 0;
        for (const p of P) {
            let l = w[p.L], r = w[p.R]; if (!(l > 0) && !(r > 0) && !p.past.length) continue;
            l = Math.min(1, Math.max(0, l || 0)) * p.up; r = Math.min(1, Math.max(0, r || 0)) * p.up; if (p.strong === 'L') { l = Math.min(1, l); r = Math.min(1, r) * p.down; } else { r = Math.min(1, r); l = Math.min(1, l) * p.down; }
            if (!runs) p.past.length = 0; else {

                const H = p.past, x = p.last === 'L' ? l : r, t = clock - p.late; H.push([clock, x]); while (H.length > 1 && H[1][0] <= t) H.shift();
                const [t0, x0] = H[0], [t1, x1] = H[1] || H[0], q = H.length > 1 && t1 > t0 ? Math.min(1, Math.max(0, (t - t0) / (t1 - t0))) : 1, y = H.length > 1 ? x0 + (x1 - x0) * q : x0;
                if (p.last === 'L') l = y; else r = y;
                if (!(x > 0) && !(y > 0)) H.length = 0;
            }
            if (l > 0) w[p.L] = l; else delete w[p.L]; if (r > 0) w[p.R] = r; else delete w[p.R];
        }
        return w;
    } };
}
