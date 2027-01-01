import { due, through, whole, Tables, UNTOUCHED, clear, roomFor, rowsOf, fixed, tooLate } from './human_slices.js';
import { fileBytes, fileSteps } from './gltf_cache.js';
import { AgeShape, ageingOf, neckMove, handMove, NECK } from './human_age.js';
import { UnevenShape, unevenOf, movesOf } from './human_uneven.js';
export { ageingOf, unevenOf };
const W = 'work/bestiary';

console.log('[human identity] module read: a person asked for a body or a face (runtime/human_identity.js)');
export const IDENTITY_SLOTS = {

    body: (sex) => `${W}/human_creator/body2/out/body_basis_${sex}.json`,
    head: (sex) => `${W}/human_creator/face/out/head_basis_${sex}.json`,

    faces: (sex) => `${W}/human_creator/face/out/faces_${sex}.json`,
};

function searchsortedLeft(a, x) {
    let lo = 0, hi = a.length;
    while (lo < hi) { const m = (lo + hi) >> 1; if (a[m] < x) lo = m + 1; else hi = m; }
    return lo;
}
const clampN = (v, a, b) => (v < a ? a : v > b ? b : v);

function interpGrid(xs, ys, T, x, y) {
    x = clampN(x, xs[0], xs[xs.length - 1]);
    y = clampN(y, ys[0], ys[ys.length - 1]);
    const i = xs.length > 1 ? clampN(searchsortedLeft(xs, x) - 1, 0, xs.length - 2) : 0;
    const j = ys.length > 1 ? clampN(searchsortedLeft(ys, y) - 1, 0, ys.length - 2) : 0;
    const tx = xs.length > 1 ? (x - xs[i]) / (xs[i + 1] - xs[i]) : 0.0;
    const ty = ys.length > 1 ? (y - ys[j]) / (ys[j + 1] - ys[j]) : 0.0;
    const i1 = Math.min(i + 1, xs.length - 1), j1 = Math.min(j + 1, ys.length - 1);
    return (1 - tx) * (1 - ty) * T[i][j] + tx * (1 - ty) * T[i1][j] + (1 - tx) * ty * T[i][j1] + tx * ty * T[i1][j1];
}

function interp1(x, xp, fp) {
    const n = xp.length;
    if (x <= xp[0]) return fp[0];
    if (x >= xp[n - 1]) return fp[n - 1];
    let j = searchsortedLeft(xp, x);
    if (xp[j] === x) return fp[j];
    j -= 1;
    return fp[j] + (fp[j + 1] - fp[j]) * (x - xp[j]) / (xp[j + 1] - xp[j]);
}

const TYPED = { float32: Float32Array, '<f4': Float32Array, uint32: Uint32Array, '<u4': Uint32Array, int32: Int32Array,
    '<i4': Int32Array, '<f2': Uint16Array, float16: Uint16Array, uint16: Uint16Array, '<u2': Uint16Array };
function view(buf, dtype, offset, count) {
    const T = TYPED[dtype];
    if (!T) throw new Error(`[human identity] a block of dtype ${dtype}`);
    const bo = (buf.byteOffset || 0) + offset, ab = buf.buffer || buf;
    if (bo % T.BYTES_PER_ELEMENT === 0) return new T(ab, bo, count);
    return new T(ab.slice(bo, bo + count * T.BYTES_PER_ELEMENT));
}
const prod = (s) => s.reduce((a, b) => a * b, 1);
let HALF = null;
function halfTable() {
    if (HALF) return HALF;
    HALF = new Float32Array(65536);
    for (let h = 0; h < 65536; h++) {
        const s = (h & 0x8000) ? -1 : 1, e = (h >> 10) & 0x1f, f = h & 0x3ff;
        HALF[h] = e === 0 ? s * Math.pow(2, -14) * (f / 1024) : e === 31 ? (f ? NaN : s * Infinity) : s * Math.pow(2, e - 15) * (1 + f / 1024);
    }
    return HALF;
}

function eigSym3(a00, a01, a02, a11, a12, a22) {
    const A = [[a00, a01, a02], [a01, a11, a12], [a02, a12, a22]];
    const V = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
    for (let sweep = 0; sweep < 60; sweep++) {
        const off = Math.abs(A[0][1]) + Math.abs(A[0][2]) + Math.abs(A[1][2]);
        if (off < 1e-300 || off < 1e-18 * (Math.abs(A[0][0]) + Math.abs(A[1][1]) + Math.abs(A[2][2]))) break;
        for (let p = 0; p < 2; p++) {
            for (let q = p + 1; q < 3; q++) {
                if (Math.abs(A[p][q]) < 1e-300) continue;
                const th = (A[q][q] - A[p][p]) / (2 * A[p][q]);
                const t = Math.sign(th || 1) / (Math.abs(th) + Math.sqrt(th * th + 1));
                const c = 1 / Math.sqrt(t * t + 1), s = t * c;
                for (let k = 0; k < 3; k++) {
                    const akp = A[k][p], akq = A[k][q];
                    A[k][p] = c * akp - s * akq; A[k][q] = s * akp + c * akq;
                }
                for (let k = 0; k < 3; k++) {
                    const apk = A[p][k], aqk = A[q][k];
                    A[p][k] = c * apk - s * aqk; A[q][k] = s * apk + c * aqk;
                }
                for (let k = 0; k < 3; k++) {
                    const vkp = V[k][p], vkq = V[k][q];
                    V[k][p] = c * vkp - s * vkq; V[k][q] = s * vkp + c * vkq;
                }
            }
        }
    }
    const o = [0, 1, 2].sort((i, j) => A[i][i] - A[j][j]);
    return { w: o.map((i) => A[i][i]), V: o.map((i) => [V[0][i], V[1][i], V[2][i]]) };
}

function solveSmall(M, b) {
    const n = b.length, A = M.map((r, i) => [...r, b[i]]);
    for (let c = 0; c < n; c++) {
        let p = c;
        for (let r = c + 1; r < n; r++) if (Math.abs(A[r][c]) > Math.abs(A[p][c])) p = r;
        [A[c], A[p]] = [A[p], A[c]];
        for (let r = c + 1; r < n; r++) {
            const f = A[r][c] / A[c][c];
            for (let k = c; k <= n; k++) A[r][k] -= f * A[c][k];
        }
    }
    const x = new Array(n).fill(0);
    for (let r = n - 1; r >= 0; r--) {
        let s = A[r][n];
        for (let k = r + 1; k < n; k++) s -= A[r][k] * x[k];
        x[r] = s / A[r][r];
    }
    return x;
}

function hullPerimeter(pts) {
    const p = pts.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    if (p.length < 3) return 0.0;
    const half = (seq) => {
        const h = [];
        for (const q of seq) {
            while (h.length >= 2) {
                const a = h[h.length - 2], b = h[h.length - 1];
                if ((b[0] - a[0]) * (q[1] - a[1]) - (b[1] - a[1]) * (q[0] - a[0]) <= 0.0) h.pop(); else break;
            }
            h.push(q);
        }
        return h;
    };
    const lo = half(p), up = half(p.slice().reverse());
    lo.pop(); up.pop();
    const H = lo.concat(up);
    let s = 0.0;
    for (let i = 0; i < H.length; i++) {
        const a = H[i], b = H[(i + 1) % H.length];
        s += Math.sqrt((b[0] - a[0]) * (b[0] - a[0]) + (b[1] - a[1]) * (b[1] - a[1]));
    }
    return s;
}

function solveN(A, b) {
    const n = b.length, M = A.map((r, i) => [...r, b[i]]);
    for (let c = 0; c < n; c++) {
        let p = c;
        for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
        if (Math.abs(M[p][c]) < 1e-12) { M[c].fill(0.0); M[c][c] = 1.0; continue; }
        if (p !== c) [M[c], M[p]] = [M[p], M[c]];
        for (let r = c + 1; r < n; r++) {
            const f = M[r][c] / M[c][c];
            if (f !== 0.0) for (let k = c; k <= n; k++) M[r][k] -= f * M[c][k];
        }
    }
    const x = new Array(n).fill(0.0);
    for (let r = n - 1; r >= 0; r--) {
        let s = M[r][n];
        for (let k = r + 1; k < n; k++) s -= M[r][k] * x[k];
        x[r] = s / M[r][r];
    }
    return x;
}

function gaussians(seed, n) {
    let a = (seed | 0) >>> 0;
    const u = () => {
        a = (a + 0x6D2B79F5) >>> 0;
        let t = a;
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    const out = new Float64Array(n);
    for (let i = 0; i < n; i += 2) {
        const r = Math.sqrt(-2 * Math.log(Math.max(u(), 1e-300))), th = 2 * Math.PI * u();
        out[i] = r * Math.cos(th);
        if (i + 1 < n) out[i + 1] = r * Math.sin(th);
    }
    return out;
}

const LEVEL3 = ['muscle', 'weight', 'height', 'proportions', 'cup', 'firmness'];
function three(v) {
    const mx = Math.max(0.0, 2.0 * v - 1.0), mn = Math.max(0.0, 1.0 - 2.0 * v);
    return { min: mn, average: 1.0 - mx - mn, max: mx };
}
function hats(P) {
    const a = 0.5 + 0.5 * (P.age - 25.0) / 65.0;
    const old = Math.max(0.0, 2.0 * a - 1.0);
    const H = { age: { young: 1.0 - old, old } };
    for (const k of LEVEL3) H[k] = three(P[k] ?? 0.5);
    return H;
}
import { EXPRESS_NAMES, fitExpressions, carryHairs } from './human_express.js';
import { middleSteps, smoothMiddle } from './human_middle.js';
import { dentition, teethOf } from './human_teeth.js';
import { sharesOf, BLEND_REGIONS } from './human_blend.js';
import { neckColumn, neckGirth, trapeziusOf } from './human_neck.js';
import { girdleGoal, moveGirdle, surfaceOf } from './human_girdle.js';
import { fingerEnds, roundEnds } from './human_fingertips.js';
import { buildOf } from './human_build.js';
import { fitSpeechTongue, fitSpeechLining, freeSpeechLining } from './human_speech.js';
import { mixOf, bodyMix, joinMix, mixWeights, hipShare, surveyOf, larynxMove, larynxOf, both, blend, other, MIX_SLOTS } from './human_mix.js';
export class BodyBasis {
    constructor(json, bytes) {
        const J = this.J = json;
        this.bytes = bytes;
        this.sex = J.sex;
        this.targets = J.targets;
        this.nt = J.targets.length;
        this.nMov = J.n_moving | 0;
        this.names = J.joints.names;
        this.nj = this.names.length;
        this.baseJoints = Float64Array.from(this.block('base_joints'));
        this.soleBase = this.block('sole_base');
        this.soleDelta = this.block('sole_delta');
        this.ns = this.soleBase.length;
        this.headDelta = this.block('head_delta');
        this.jointDelta = this.block('joint_delta');
        this.headIndices = this.block('head_indices');
        this.weld = this.block('weld');
        this.w0 = Float64Array.from(J.targets.map((t) => t.w0));
        this.defaults = Object.fromEntries(Object.entries(J.params).map(([k, v]) => [k, +v.default]));
        this.regionalDefaults = { ...(J.regional_defaults || {}) };
        this.exempt = this.names.map((n) => J.joints.ground_exempt.includes(n));
        this.statureBase = +J.stature_base;
        this.calib = J.calib || null;

        this.rules = J.targets.map((t) => (t.rule.factors
            ? { share: +(t.rule.share ?? 1.0), f: Object.entries(t.rule.factors) }
            : { regional: t.rule.regional, sign: +t.rule.sign }));
        this._pos = new Array(this.nt).fill(null);

        this.named = J.named || null;
        if (this.named) {
            this.probeBase = Float64Array.from(this.block(this.named.probes.base));
            this.probeDelta = this.block(this.named.probes.delta);
            this.np = this.probeBase.length / 3;
            this.volTris = this.block(this.named.volume.tris);
            this.volBase = this.block(this.named.volume.base);
        }
    }
    block(key) {
        const b = typeof key === 'string' ? this.J.blocks[key] : key;
        return view(this.bytes, b.dtype, b.offset, b.shape.length ? prod(b.shape) : 1);
    }
    pos(k) {
        if (!this._pos[k]) {
            const t = this.targets[k];
            this._pos[k] = { rows: t.rows ? this.block(t.rows) : null, D: this.block(t.pos) };
        }
        return this._pos[k];
    }
    get bytesHeld() { return this.bytes.byteLength; }

    weights(P, regional = null) {
        const H = hats(P);
        const reg = regional ? { ...this.regionalDefaults, ...regional } : this.regionalDefaults;
        const w = new Float64Array(this.nt);
        for (let k = 0; k < this.nt; k++) {
            const r = this.rules[k];
            if (r.f) {
                let v = r.share;
                for (let i = 0; i < r.f.length; i++) v *= H[r.f[i][0]][r.f[i][1]];
                w[k] = v;
            } else w[k] = r.sign === 0 ? (reg[r.regional] ?? 0.0) : Math.max(0.0, r.sign * (reg[r.regional] ?? 0.0));
        }
        return w;
    }
    coeffs(P, regional = null) {
        const c = this.weights(P, regional);
        for (let k = 0; k < this.nt; k++) c[k] -= this.w0[k];
        return c;
    }

    ground(c) {
        const ns = this.ns, S = this._sole || (this._sole = new Float64Array(ns)), sd = this.soleDelta;
        for (let i = 0; i < ns; i++) S[i] = this.soleBase[i];
        for (let k = 0; k < c.length; k++) {
            const ck = c[k];
            if (ck === 0) continue;
            const o = k * ns;
            for (let i = 0; i < ns; i++) S[i] += ck * sd[o + i];
        }
        let g = Infinity;
        for (let i = 0; i < ns; i++) if (S[i] < g) g = S[i];
        return g;
    }

    stature(P, regional = null) {
        const c = this.coeffs(P, regional);
        let hy = 0;
        for (let k = 0; k < c.length; k++) hy += c[k] * this.headDelta[3 * k + 1];
        return this.statureBase + hy - this.ground(c);
    }

    evaluate(P, regional = null, out = null) { return through(this.steps(P, regional, out)); }
    * steps(P, regional = null, out = null) {
        const c = this.coeffs(P, regional);
        const n3 = 3 * this.nMov;
        const mov = out?.moving || new Float64Array(n3);
        mov.fill(0);
        let active = 0;
        for (let k = 0; k < c.length; k++) {
            const ck = c[k];
            if (!(Math.abs(ck) > 1e-12)) continue;
            if (due()) yield;
            active++;
            const { rows, D } = this.pos(k);
            if (!rows) for (let i = 0; i < n3; i++) mov[i] += ck * D[i];
            else {
                for (let i = 0, n = rows.length; i < n; i++) {
                    const o = 3 * rows[i], s = 3 * i;
                    mov[o] += ck * D[s]; mov[o + 1] += ck * D[s + 1]; mov[o + 2] += ck * D[s + 2];
                }
            }
        }
        if (due(1)) yield;
        const g = this.ground(c);
        for (let i = 1; i < n3; i += 3) mov[i] -= g;
        const line = this.sex === 'M' ? 1 - hipShare(regional) : hipShare(regional); if (line > 0) this.straightThigh(mov, line);
        const nj = this.nj, joints = out?.joints || new Float64Array(3 * nj), jd = this.jointDelta;
        joints.fill(0);
        const head = [0, 0, 0];
        for (let k = 0; k < c.length; k++) {
            const ck = c[k];
            if (ck === 0) continue;
            const o = k * 3 * nj;
            for (let i = 0; i < 3 * nj; i++) joints[i] += ck * jd[o + i];
            head[0] += ck * this.headDelta[3 * k]; head[1] += ck * this.headDelta[3 * k + 1]; head[2] += ck * this.headDelta[3 * k + 2];
        }
        for (let j = 0; j < nj; j++) if (!this.exempt[j]) joints[3 * j + 1] -= g;
        head[1] -= g;
        return { moving: mov, joints, head, ground: g, coeffs: c, active, stature: this.statureBase + head[1] };
    }

    straightThigh(mov, share = 1) {
        const B = this.volBase, home = this.home || this;
        if (!home._thigh) {
            const yc = this.probeBase[3 * this.named.measures.crotch.p + 1], j = (n) => { const i = this.names.indexOf(n); return [0, 1, 2].map((k) => this.baseJoints[3 * i + k]); }, hip = j('thigh_L'), knee = j('calf_L');
            const st = (a, b, x) => { const q = Math.min(1, Math.max(0, (x - a) / (b - a))); return q * q * (3 - 2 * q); }, ids = [], w = [], over = [], out = [], lean = (Math.abs(knee[0]) - Math.abs(hip[0])) / (hip[1] - knee[1]);
            for (let v = 0, n = Math.min(this.nMov, this.J.meshes[0].count); v < n; v++) {
                const x = Math.abs(B[3 * v]), y = B[3 * v + 1], z = B[3 * v + 2], h = y - yc; if (h > 0.10 || h < -0.26 || x > 0.30) continue;
                const s = (hip[1] - y) / (hip[1] - knee[1]), ax = Math.abs(hip[0]) + s * (Math.abs(knee[0]) - Math.abs(hip[0])), az = hip[2] + s * (knee[2] - hip[2]), c = (x - ax) / Math.max(1e-6, Math.hypot(x - ax, z - az));
                if (c > 0.9 && h > 0.045 && h < 0.09) over.push(v);
                if (c > 0.9 && h > -0.105 && h < -0.06) out.push(v);
                const k = Math.max(0, c) ** 1.4 * (1 - st(-0.045, 0.045, h)) * st(-0.25, -0.12, h); if (k > 1e-4) { ids.push(v); w.push(k); }
            }
            home._thigh = { ids, w, over, out, reach: 0.15 * lean };
        }
        const T = home._thigh, far = (set, side) => { let m = 0; for (const v of set) { const x = side * (B[3 * v] + mov[3 * v]); if (x > m) m = x; } return m; };
        const back = [1, -1].map((s) => Math.min(0.024, Math.max(0, share * (far(T.out, s) - far(T.over, s) - T.reach - 0.002))));
        for (let i = 0; i < T.ids.length; i++) { const v = T.ids[i], left = B[3 * v] > 0; mov[3 * v] -= (left ? back[0] : -back[1]) * T.w[i]; }
        home.lastThigh = back;
    }

    solveHeight(P, statureM, regional = null, tol = 1e-10) {
        if (this._hHint != null) return this._hHint;
        let lo = 0.0, hi = 1.0;
        const f = (h) => this.stature({ ...P, height: h }, regional) - statureM;
        if (f(lo) >= 0.0) return lo;
        if (f(hi) <= 0.0) return hi;
        for (let i = 0; i < 60; i++) {
            const mid = 0.5 * (lo + hi);
            if (f(mid) > 0.0) hi = mid; else lo = mid;
            if (hi - lo < tol) break;
        }
        return 0.5 * (lo + hi);
    }

    mapFromSliders({ height_cm = null, weight_kg = null, muscle = 0.5, proportions = null, cup = null, firmness = null,
        age = null, bmi = null } = {}) {
        const cal = this.calib;
        if (!cal) throw new Error('[human identity] this body basis carries no cm / kg map (bb_calib.py, then bb_export.py)');
        const P = { ...this.defaults };
        for (const [k, v] of [['proportions', proportions], ['cup', cup], ['firmness', firmness], ['age', age]]) {
            if (v != null && k in P) P[k] = +v;
        }
        muscle = muscle == null ? 0.5 : +muscle;

        const S = height_cm == null ? this.statureBase * 1000.0 : 10.0 * height_cm;
        const Stab = height_cm == null ? +cal.baseline.stature_mm : S;

        if (bmi == null && weight_kg == null && muscle !== 0.5)
            bmi = +cal.baseline.bmi + interp1(muscle, [0.0, 0.5, 0.8, 1.0], this.sex === 'M' ? [-2.4, 0.0, 3.0, 5.0] : [-2.0, 0.0, 2.2, 4.0]);
        if (bmi == null) bmi = weight_kg == null ? +cal.baseline.bmi : weight_kg / ((S / 1000.0) ** 2);
        const Sn = cal.stature_nodes_mm, Bn = cal.bmi_nodes;
        const adiposity = (b) => {
            if (cal.adiposity_u) return interp1(interpGrid(Sn, Bn, cal.adiposity_u, Stab, b), cal.path_bmi.bmi, cal.path_bmi.a);
            return interpGrid(Sn, Bn, cal.adiposity, Stab, b);
        };
        let a = adiposity(bmi), bmiL = bmi;
        const vr = cal.volume_ratio;
        if (vr) {
            const ratio = interpGrid(vr.adiposity_nodes, vr.age_nodes, vr.age, a, P.age)
                * interpGrid(vr.adiposity_nodes, vr.proportions_nodes, vr.proportions, a, P.proportions);
            bmiL = bmi / ratio;
            a = adiposity(bmiL);
        }
        const mt = cal.muscle_table;
        P.weight = interpGrid(mt.adiposity_nodes, mt.muscle_nodes, mt.weight, a, muscle);
        P.muscle = interpGrid(mt.adiposity_nodes, mt.muscle_nodes, mt.muscle, a, muscle);
        const regional = {};
        for (const [name, tab] of Object.entries(cal.regional_tables || {})) regional[name] = interpGrid(Sn, Bn, tab, Stab, bmiL);
        if (this.extra) this.extra(regional, bmi);
        P.height = this.solveHeight(P, S / 1000.0, regional);
        const kg = bmi * (S / 1000.0) ** 2;
        const vrm = interpGrid(mt.adiposity_nodes, mt.muscle_nodes, mt.volume_ratio, a, muscle);
        const info = { stature_mm: S, bmi, bmi_lookup: bmiL, adiposity: a, kg, kg_body: kg * vrm,
            clamped: !!(S < Sn[0] || S > Sn[Sn.length - 1] || bmiL < Bn[0] || bmiL > Bn[Bn.length - 1]) };
        return { P, regional, info };
    }

    cheap(c) { return this.tape(c).m; }

    tape(c, only = null) {
        const np = this.np, n3 = 3 * np, P = this._probe || (this._probe = new Float64Array(n3)), pd = this.probeDelta;
        P.set(this.probeBase);
        let at = null;
        if (only) {
            at = this._only?.names === only ? this._only.at : null;
            if (!at) { const l = new Set(); for (const m of only) for (const p of [].concat(this.named.measures[m].p)) for (let a = 0; a < 3; a++) l.add(3 * p + a); this._only = { names: only, at: at = Int32Array.from(l).sort() }; }
        }
        let hy = 0.0;
        for (let k = 0; k < c.length; k++) {
            const ck = c[k];
            if (ck === 0) continue;
            const o = k * n3;
            if (at) for (let q = 0; q < at.length; q++) { const i = at[q]; P[i] += ck * pd[o + i]; }
            else for (let i = 0; i < n3; i++) P[i] += ck * pd[o + i];
            hy += ck * this.headDelta[3 * k + 1];
        }
        const g = this.ground(c), out = {};
        for (const [name, s] of only ? only.map((m) => [m, this.named.measures[m]]) : Object.entries(this.named.measures)) {
            let v;
            if (s.kind === 'height') v = (P[3 * s.p + 1] - g) * 1000.0 + s.offset;
            else if (s.kind === 'head_over') v = (s.y0 + hy - P[3 * s.p + 1]) * 1000.0;
            else if (s.kind === 'x2') v = 2000.0 * P[3 * s.p] + s.offset;
            else if (s.kind === 'dy') v = (P[3 * s.p[0] + 1] - P[3 * s.p[1] + 1]) * 1000.0;
            else if (s.kind === 'dist' || s.kind === 'dist_xz') {
                const a = 3 * s.p[0], b = 3 * s.p[1], dx = P[a] - P[b], dy = P[a + 1] - P[b + 1], dz = P[a + 2] - P[b + 2];
                v = 1000.0 * Math.sqrt(s.kind === 'dist' ? dx * dx + dy * dy + dz * dz : dx * dx + dz * dz) * s.scale + s.offset;
            } else if (s.kind === 'girth') {
                const e1 = s.e1, e2 = s.e2;
                v = 1000.0 * hullPerimeter(s.p.map((i) => [P[3 * i] * e1[0] + P[3 * i + 1] * e1[1] + P[3 * i + 2] * e1[2],
                    P[3 * i] * e2[0] + P[3 * i + 1] * e2[1] + P[3 * i + 2] * e2[2]]));
            } else throw new Error(`[human identity] a named measure of kind ${s.kind}`);
            out[name] = v;
        }
        return { m: out, g, hy };
    }

    volume(mov) {
        const T = this.volTris, B = this.volBase;
        let s = 0.0;
        for (let i = 0; i < T.length; i += 3) {
            const a = 3 * T[i], b = 3 * T[i + 1], c = 3 * T[i + 2];
            const ax = B[a] + mov[a], ay = B[a + 1] + mov[a + 1], az = B[a + 2] + mov[a + 2];
            const bx = B[b] + mov[b], by = B[b + 1] + mov[b + 1], bz = B[b + 2] + mov[b + 2];
            const cx = B[c] + mov[c], cy = B[c + 1] + mov[c + 1], cz = B[c + 2] + mov[c + 2];
            s += ax * (by * cz - bz * cy) + ay * (bz * cx - bx * cz) + az * (bx * cy - by * cx);
        }
        return s / 6.0;
    }

    tapeOf(s, S, bmiL) {
        const cal = this.calib;
        return s.tape + (s.tape_table ? interpGrid(cal.stature_nodes_mm, cal.bmi_nodes, s.tape_table, S, bmiL) : 0.0);
    }

    lineOf(k, mix = this.mix) {
        const s = this.named.sliders[k];
        return (mix && surveyOf(this.sex, k, mix)) || { ...s.survey, lo: s.lo, hi: s.hi };
    }

    now(P, regional, S, bmi, bmiL = null, mix = null) {
        const N = this.named, m = this.cheap(this.coeffs(P, regional)), out = {};
        for (const k of N.order) {
            const s = N.sliders[k], sv = this.lineOf(k, mix), mean = sv.a + sv.b * S + sv.c * bmi, v = m[s.measure] + this.tapeOf(s, S, bmiL ?? bmi);
            out[k] = { cm: v / 10.0, pct: interp1(v - mean, sv.q, N.pcts), mean_cm: mean / 10.0, lo_cm: (mean + sv.lo) / 10.0,
                hi_cm: (mean + sv.hi) / 10.0 };
        }
        return out;
    }

    paramsFromSliders(sl = {}) { return through(this.sliderSteps(sl)); }

    * sliderSteps(sl = {}) {
        const { mix = null, ...own } = sl, ask = Object.create(this);
        return yield* Object.assign(ask, { home: this.home || this, mix, extra: null, _hHint: null, _probe: null, _sole: null, _only: null }).solveSliders(own);
    }

    * plainVolume(sl) {
        const N = this.named, { seed = null, ...asked } = sl, build = N && seed != null && Number.isFinite(+seed) ? buildOf(+seed, this.sex) : null, base = {};
        if (build && this.sex === 'F' && asked.cup == null && this.J.params.cup) { const r = this.J.params.cup.range; asked.cup = Math.min(r[1], Math.max(r[0], build.cup)); }
        const soft = this.J.params.cup ? (sl.cup != null ? asked.cup : null) : sl.cup != null ? clampN(+sl.cup, 0, 1) : 0;
        if (!this.J.params.cup) delete asked.cup;
        this.extra = mixWeights(this, null, soft);
        for (const [k, v] of Object.entries(asked)) if (!(N && (k in N.sliders || (N.direct && k in N.direct)))) base[k] = v;
        const key = JSON.stringify([Object.entries(base).filter(([, v]) => v != null).sort(), soft]);
        let v0 = this.home._v0plain;
        if (!v0 || v0.key !== key) { const { P, regional } = this.mapFromSliders(base); v0 = this.home._v0plain = { key, V: this.volume((yield* this.steps(P, regional)).moving) }; }
        return v0;
    }
    * solveSliders(sl) {
        const N = this.named, base = {}, named = {}, dask = {}, dset = {}, drep = {};
        const { seed: buildSeed = null, ...asked } = sl;
        const build = N && buildSeed != null && Number.isFinite(+buildSeed) ? buildOf(+buildSeed, this.sex) : null;
        if (build && this.sex === 'F' && asked.cup == null && this.J.params.cup) { const r = this.J.params.cup.range; asked.cup = Math.min(r[1], Math.max(r[0], build.cup)); }
        const mix = this.mix;
        let shaped = null;
        if (mix && this.J.params.cup && sl.cup == null) asked.cup = (asked.cup ?? this.defaults.cup) * (1 - mix.chest);
        if (this.mixNodes) {
            const soft = this.J.params.cup ? (mix || sl.cup != null ? asked.cup ?? this.defaults.cup : null) : sl.cup != null ? clampN(+sl.cup, 0, 1) : mix ? mix.chest * (build ? build.cup : 0.6) : 0;
            if (!this.J.params.cup) delete asked.cup;
            this.extra = mixWeights(this, mix, soft);
            if (mix || soft != null) shaped = [mix, soft];
        }
        for (const [k, v] of Object.entries(asked)) {
            if (N && k in N.sliders) { if (v != null) named[k] = +v; }
            else if (N && N.direct && k in N.direct) { if (v != null) dask[k] = +v; }
            else base[k] = v;
        }
        let { P, regional, info } = this.mapFromSliders(base);

        if (build) for (const [k, z] of Object.entries(build)) if (!(k in named) && N.sliders[k]) { const sv = this.lineOf(k); named[k] = (sv.a + sv.b * info.stature_mm + sv.c * info.bmi + z * sv.sd) / 10; }

        if (mix && mix.neck > 0 && !('neck_girth_cm' in named)) {
            const was = this.extra; this.extra = null;
            const q = this.mapFromSliders(base); this.extra = was;
            const s = N.sliders.neck_girth_cm, a = s.survey, b = surveyOf(this.sex, 'neck_girth_cm', { neck: 1 }), at = (l) => l.a + l.b * info.stature_mm + l.c * info.bmi;
            named.neck_girth_cm = (this.cheap(this.coeffs(q.P, q.regional)).neck_girth + this.tapeOf(s, info.stature_mm, info.bmi_lookup) + mix.neck * (at(b) - at(a))) / 10;
        }

        if (build && N.direct) {
            const kit = this.sex === 'M' ? 1.5 : 0, man = this.sex === 'M' ? 1 - (mix?.neck || 0) : mix?.neck || 0;
            if (man > 0) dask.trapezius = clampN((dask.trapezius ?? kit) - kit + man * trapeziusOf(info.stature_mm, info.bmi), -1.5, 1.5);
        }
        if (!(mix && N) && !Object.keys(named).length && !Object.keys(dask).length) return { P, regional, info };
        const so = N.solver, S = +info.stature_mm, bmi = +info.bmi, bl0 = +info.bmi_lookup;
        let bl = bl0;
        const m0 = this.cheap(this.coeffs(P, regional));

        const key0 = JSON.stringify([Object.entries(base).filter(([, v]) => v != null).sort(), shaped]);
        let v0 = this.home._v0;
        if (mix) v0 = yield* Object.assign(Object.create(this), { mix: null, extra: null }).plainVolume(sl);
        else if (!v0 || v0.key !== key0) v0 = this.home._v0 = { key: key0, V: this.volume((yield* this.steps(P, regional)).moving) };
        const V0 = v0.V, Vh = +N.volume.head_const;
        for (const [k, askedV] of Object.entries(dask)) {

            const d = N.direct[k], v = Math.min(Math.max(askedV, d.range[0]), d.range[1]);
            const b0 = +(regional[d.regional] ?? this.regionalDefaults[d.regional] ?? 0.0), g = d.guard;
            let t = 1.0;
            if (g && !(g.slider in named) && v !== 0.0) {
                const s = N.sliders[g.slider], sv = this.lineOf(g.slider), mean = sv.a + sv.b * S + sv.c * bmi, tp = this.tapeOf(s, S, bl0);
                const lo = mean + sv.lo - tp, hi = mean + sv.hi - tp, g0 = m0[g.measure];
                const g1 = this.cheap(this.coeffs(P, { ...regional, [d.regional]: b0 + v }))[g.measure];
                const bound = g1 > hi ? hi : (g1 < lo ? lo : null);
                if (bound !== null) {
                    if ((g0 - bound) * (g1 - bound) > 0.0) t = Math.abs(g1 - bound) < Math.abs(g0 - bound) ? 1.0 : 0.0;
                    else t = (bound - g0) / (g1 - g0);
                }
            }
            dset[d.regional] = b0 + t * v;
            drep[k] = { asked: askedV, value: t * v, clamped: t * v !== askedV };
        }

        const m0d = Object.keys(dset).length ? this.cheap(this.coeffs(P, { ...regional, ...dset })) : m0;
        const cons = [], rep = {};
        for (const k of N.order) {
            if (!(k in named)) continue;
            const s = N.sliders[k], sv = this.lineOf(k), mean = sv.a + sv.b * S + sv.c * bmi;
            const lo = mean + sv.lo, hi = mean + sv.hi, asked = 10.0 * named[k];
            const val = Math.min(Math.max(asked, lo), hi);

            cons.push([s.measure, val, s.driver, k]);
            rep[k] = { asked_cm: named[k], cm: val / 10.0, lo_cm: lo / 10.0, hi_cm: hi / 10.0, mean_cm: mean / 10.0,
                pct: interp1(val - mean, sv.q, N.pcts), clamped: val !== asked };
        }
        const um = new Set(cons.map((c) => c[0])), ud = new Set(cons.map((c) => c[2]));
        for (const k of N.order) {
            if (!(k in named)) continue;
            const s = N.sliders[k], d = (10.0 * rep[k].cm - this.tapeOf(s, S, bl0)) - m0d[s.measure];
            for (const h of s.hold || []) {
                if (!um.has(h.measure) && !ud.has(h.driver)) { cons.push([h.measure, m0d[h.measure], h.driver, null]); um.add(h.measure); ud.add(h.driver); }
            }
            for (const t of [...(s.takeup || []), ...(s.follow || [])]) {
                if (!um.has(t.measure) && !ud.has(t.driver)) { cons.push([t.measure, m0d[t.measure] + t.k * d, t.driver, null]); um.add(t.measure); ud.add(t.driver); }
            }
        }
        const n = cons.length + 1;
        let scale = 1.0, ratio = 1.0, iters = 0, prev = null, P2 = P, r2 = regional, f = null, Jm = null, x = null;

        const x0 = cons.map((cn) => +(regional[cn[2]] ?? this.regionalDefaults[cn[2]] ?? 0.0)), db = so.driver_bounds || {};
        const lob = cons.map((cn, i) => Math.min((db[cn[2]] || so.regional_bounds)[0], x0[i]));
        const hib = cons.map((cn, i) => Math.max((db[cn[2]] || so.regional_bounds)[1], x0[i]));
        const off = cons.map(() => false);
        const mask = (fr) => fr.map((v, i) => (i > 0 && off[i - 1] ? 0.0 : v));
        let tg = null;
        const wanted = [...new Set(cons.map((cn) => cn[0]))];
        let made = null;
        const F = (xx) => {
            const Pq = { ...P, height: Math.min(1.0, Math.max(0.0, xx[0])) }, rq = { ...regional, ...dset };
            for (let i = 0; i < cons.length; i++) rq[cons[i][2]] = xx[i + 1];
            const t = this.tape(this.coeffs(Pq, rq), wanted);
            const out = [(this.statureBase + t.hy - t.g) * 1000.0 - S];
            for (let i = 0; i < cons.length; i++) out.push(t.m[cons[i][0]] - tg[i]);
            return { f: out, P: Pq, r: rq };
        };
        const passes = (so.mass_passes ?? 3) + (mix ? 2 : 0);
        for (let massIt = 0; massIt < passes; massIt++) {
            if (massIt > 0) {

                this._hHint = P2.height;
                let inf;
                try { ({ P, regional, info: inf } = this.mapFromSliders({ ...base, weight_kg: null, bmi: bmi * scale })); } finally { this._hHint = null; }
                bl = +inf.bmi_lookup;
            } else x = [P.height, ...x0];
            tg = cons.map((cn) => cn[1] - (cn[3] ? this.tapeOf(N.sliders[cn[3]], S, bl) : 0.0));
            let last = Infinity;
            for (let it = 0; it < so.iters; it++) {
                if (due(0.5)) yield;
                const r = F(x), fm = mask(r.f);
                iters++;
                const res = Math.max(...fm.map(Math.abs));
                if (res < so.tol_mm) break;

                if (Jm === null || res > 0.5 * last) {
                    Jm = r.f.map(() => new Array(n).fill(0.0));
                    for (let j = 0; j < n; j++) {
                        if (due()) yield;
                        const xe = x.slice();
                        xe[j] += so.eps;
                        const fe = F(xe).f;
                        for (let i = 0; i < n; i++) Jm[i][j] = (fe[i] - r.f[i]) / so.eps;
                    }
                }
                last = res;
                const A = Jm.map((row) => row.slice());
                for (let i = 0; i < cons.length; i++) {
                    if (!off[i]) continue;
                    for (let q = 0; q < n; q++) { A[i + 1][q] = 0.0; A[q][i + 1] = 0.0; }
                    A[i + 1][i + 1] = 1.0;
                }
                const dx = solveN(A, fm.map((v) => -v)), xn = x.map((v, i) => v + dx[i]);
                xn[0] = Math.min(1.0, Math.max(0.0, xn[0]));
                let newly = false;
                for (let i = 0; i < cons.length; i++) {
                    let v = xn[i + 1];
                    if (v < lob[i]) { if (x[i + 1] === lob[i] && !off[i]) { off[i] = true; newly = true; } v = lob[i]; }
                    else if (v > hib[i]) { if (x[i + 1] === hib[i] && !off[i]) { off[i] = true; newly = true; } v = hib[i]; }
                    xn[i + 1] = v;
                }
                let moved = 0.0;
                for (let i = 0; i < n; i++) moved = Math.max(moved, Math.abs(xn[i] - x[i]));
                x = xn;
                if (moved < 1e-10 && !newly) break;
            }
            const r = F(x);
            f = mask(r.f); P2 = r.P; r2 = r.r;
            made = yield* this.steps(P2, r2);
            const V1 = this.volume(made.moving);
            ratio = (V1 + Vh) / (V0 + Vh);
            if (Math.abs(ratio - 1.0) < so.mass_tol || massIt === passes - 1) break;

            const nxt = prev === null || Math.abs(ratio - prev[1]) < 1e-9 ? scale / ratio : scale + (1.0 - ratio) * (scale - prev[0]) / (ratio - prev[1]);
            prev = [scale, ratio];
            scale = Math.min(1.5, Math.max(0.67, nxt));
        }
        const m1 = this.cheap(this.coeffs(P2, r2));

        for (const k of Object.keys(rep)) { const s = N.sliders[k]; rep[k].reached_cm = (m1[s.measure] + this.tapeOf(s, S, bl)) / 10.0; }
        return { P: P2, regional: r2, made, info: { ...info, named: rep, mass_ratio: ratio, named_iters: iters, bmi_scale: scale, bmi_lookup: bl,
            residual_mm: Math.max(...f.map(Math.abs)), constraints: cons.map((c) => [c[0], c[2]]),
            saturated: cons.filter((c, i) => off[i]).map((c) => c[0]), direct: drep, kg_body: info.kg_body * ratio } };
    }
}

const SHEET = { NT: 300, DY: 0.003, ZC: 0.02 };

function* sheetOf(X, I, trunk, y0, y1) {
    const NT = SHEET.NT, NY = Math.max(2, Math.ceil((y1 - y0) / SHEET.DY)), R = new Float32Array(NT * NY), K = NT / (2 * Math.PI), at = (v) => { const x = X[3 * v], z = X[3 * v + 2] - SHEET.ZC; return [Math.atan2(x, z) * K, (X[3 * v + 1] - y0) / SHEET.DY, Math.hypot(x, z)]; };
    for (let t = 0; t < I.length; t += 3) {
        if (!(t % 1536) && due()) yield;
        const a = I[t], b = I[t + 1], c = I[t + 2];
        if (!trunk[a] || !trunk[b] || !trunk[c]) continue;
        const ya = X[3 * a + 1], yb = X[3 * b + 1], yc = X[3 * c + 1];
        if ((ya < y0 && yb < y0 && yc < y0) || (ya > y1 && yb > y1 && yc > y1)) continue;
        const A = at(a), B = at(b), C = at(c);
        for (const Q of [B, C]) { if (Q[0] - A[0] > NT / 2) Q[0] -= NT; else if (Q[0] - A[0] < -NT / 2) Q[0] += NT; }
        const d = (B[0] - A[0]) * (C[1] - A[1]) - (B[1] - A[1]) * (C[0] - A[0]);
        if (Math.abs(d) < 1e-9) continue;
        const v0 = Math.max(0, Math.ceil(Math.min(A[1], B[1], C[1]) - 1e-6)), v1 = Math.min(NY - 1, Math.floor(Math.max(A[1], B[1], C[1]) + 1e-6)), u0 = Math.ceil(Math.min(A[0], B[0], C[0]) - 1e-6), u1 = Math.floor(Math.max(A[0], B[0], C[0]) + 1e-6);
        for (let v = v0; v <= v1; v++) for (let u = u0; u <= u1; u++) {
            const p = ((u - A[0]) * (C[1] - A[1]) - (v - A[1]) * (C[0] - A[0])) / d, q = ((B[0] - A[0]) * (v - A[1]) - (B[1] - A[1]) * (u - A[0])) / d;
            if (p < -1e-6 || q < -1e-6 || p + q > 1 + 1e-6) continue;
            const r = A[2] + p * (B[2] - A[2]) + q * (C[2] - A[2]), k = v * NT + ((u % NT) + NT) % NT;
            if (r > R[k]) R[k] = r;
        }
    }
    return { R, NT, NY, y0, K };
}

function* softSheet(S, round, up) {
    const { NT, NY } = S, blur = function* (src, cov, sd, across) {
        const h = Math.ceil(3 * sd), k = Array.from({ length: 2 * h + 1 }, (_, i) => Math.exp(-0.5 * ((i - h) / sd) ** 2)), out = new Float32Array(NT * NY), a = new Float64Array(NT), w = new Float64Array(NT);
        for (let v = 0; v < NY; v++) {
            if (due(0.2)) yield;
            a.fill(0); w.fill(0);
            for (let i = -h; i <= h; i++) {
                const y = across ? v : v + i; if (y < 0 || y >= NY) continue;
                const b = k[i + h], r = y * NT;
                if (across) for (let u = 0; u < NT; u++) { const q = r + (u + i + NT) % NT, c = cov[q] * b; a[u] += c * src[q]; w[u] += c; }
                else for (let u = 0, q = r; u < NT; u++, q++) { const c = cov[q] * b; a[u] += c * src[q]; w[u] += c; }
            }
            for (let u = 0, o = v * NT; u < NT; u++, o++) out[o] = w[u] > 0 ? a[u] / w[u] : 0;
        }
        return out;
    };
    let R = S.R; const c = new Float32Array(R.length); for (let i = 0; i < c.length; i++) c[i] = R[i] > 0 ? 1 : 0;
    if (round > 0) R = yield* blur(R, c, round / (0.14 * 2 * Math.PI / NT), true);
    if (up > 0) R = yield* blur(R, c, up / SHEET.DY, false);
    return { ...S, R };
}

const spline3 = (f) => [(1 - f) ** 3 / 6, (3 * f ** 3 - 6 * f * f + 4) / 6, (-3 * f ** 3 + 3 * f * f + 3 * f + 1) / 6, f ** 3 / 6];
function readSheet(S, th, y) {
    const { NT, NY } = S, u = th * S.K, v = Math.min(NY - 2.001, Math.max(1, (y - S.y0) / SHEET.DY)), u0 = Math.floor(u), v0 = Math.floor(v), a = spline3(u - u0), b = spline3(v - v0);
    let r = 0, w = 0;
    for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { const x = S.R[(v0 - 1 + j) * NT + (((u0 - 1 + i) % NT) + NT) % NT], c = a[i] * b[j]; if (x > 0) { r += c * x; w += c; } }
    return w > 0 ? r / w : 0;
}

function chestPlan(B, I, X0, arm) {
    const S = lidStep, W = B.weld, nb = B.J.meshes[0].count, first = new Map(), all = new Map();
    for (let v = 0; v < nb; v++) { const w = W[v]; if (!first.has(w)) first.set(w, v); (all.get(w) || all.set(w, []).get(w)).push(v); }

    const field = (v) => { const x = Math.abs(X0[3 * v]), y = X0[3 * v + 1], z = X0[3 * v + 2], round = Math.atan2(x, z - SHEET.ZC); return arm[v] > 0.12 ? 0 : S(1.015, 1.06, y) * (1 - S(1.225, 1.268, y)) * S(-0.035, 0.02, z) * (1 - S(1.75, 2.1, round)) * (1 - S(0.03, 0.12, arm[v])); };
    const inside = [], no = new Map(), k = [];
    for (const [w, v] of first) { const f = field(v); if (f > 0) { no.set(w, inside.length); inside.push(w); k.push(f); } }

    const side = new Map();
    for (let t = 0; t < I.length; t += 3) for (const [p, q, r] of [[0, 1, 2], [1, 2, 0], [2, 0, 1]]) {
        const a = I[t + p], b = I[t + q], c = I[t + r], wa = W[a], wb = W[b];
        if (!no.has(wa) && !no.has(wb)) continue;
        const u = [0, 1, 2].map((i) => X0[3 * a + i] - X0[3 * c + i]), v = [0, 1, 2].map((i) => X0[3 * b + i] - X0[3 * c + i]), dot = u[0] * v[0] + u[1] * v[1] + u[2] * v[2], cr = Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]);
        const key = wa < wb ? `${wa},${wb}` : `${wb},${wa}`; side.set(key, (side.get(key) || 0) + 0.5 * dot / Math.max(cr, 1e-12));
    }
    const rows = inside.map(() => []), rim = new Map();
    for (const [key, c] of side) { const [a, b] = key.split(',').map(Number), w = Math.min(4, Math.max(0.1, c)); for (const [p, q] of [[a, b], [b, a]]) { const i = no.get(p); if (i === undefined) continue; const j = no.get(q); if (j !== undefined) rows[i].push(j, w); else { if (!rim.has(q)) rim.set(q, rim.size); rows[i].push(-1 - rim.get(q), w); } } }

    const tris = [];
    for (let t = 0; t < I.length; t += 3) {
        const e = [0, 1, 2].map((q) => { const w = W[I[t + q]], i = no.get(w); return i !== undefined ? i : rim.has(w) ? -1 - rim.get(w) : null; });
        if (e.some((x) => x === null) || e.every((x) => x < 0)) continue;
        const [a, b, c] = [I[t], I[t + 1], I[t + 2]], u = [0, 1, 2].map((i) => X0[3 * b + i] - X0[3 * a + i]), v = [0, 1, 2].map((i) => X0[3 * c + i] - X0[3 * a + i]);
        tris.push([...e, 0.5 * Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0])]);
    }
    return { tris, inside: inside.map((w) => first.get(w)), rim: [...rim.keys()].map((w) => first.get(w)), twins: inside.map((w) => all.get(w)), rows: rows.map((r) => Float64Array.from(r)), k: Float64Array.from(k) };
}
function* evenChest(B, mov, I, arm, share) {
    const V = B.volBase, nb = B.J.meshes[0].count, P = B._chest || (B._chest = chestPlan(B, I, V, arm)), X = new Float64Array(3 * nb), trunk = B._trunk || (B._trunk = Uint8Array.from({ length: nb }, (_, v) => (arm[v] < 0.5 ? 1 : 0)));
    let y0 = 9, y1 = 0;
    for (let i = 0; i < 3 * nb; i++) X[i] = V[i] + mov[i];
    for (const v of P.inside) { const y = X[3 * v + 1]; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    if (due(2)) yield;
    const S = yield* softSheet(yield* sheetOf(X, I, trunk, y0 - 0.03, y1 + 0.03), 0.007, 0.007), n = P.inside.length, th = (v) => Math.atan2(X[3 * v], X[3 * v + 2] - SHEET.ZC), R0 = 0.14;

    const val = [(v) => th(v) * R0, (v) => X[3 * v + 1]], G = val.map((f) => Float64Array.from(P.rim, f)), U = val.map((f) => Float64Array.from(P.inside, f)), W = P.rows.map((r) => Float64Array.from(r)), D = new Float64Array(n);
    const solve = function* (c) {
        const x = U[c], g = G[c], b = new Float64Array(n), mul = (p, o) => { for (let i = 0; i < n; i++) { const r = W[i]; let s = D[i] * p[i]; for (let q = 0; q < r.length; q += 2) if (r[q] >= 0) s -= r[q + 1] * p[r[q]]; o[i] = s; } };
        for (let i = 0; i < n; i++) { const r = W[i]; for (let q = 0; q < r.length; q += 2) if (r[q] < 0) b[i] += r[q + 1] * g[-1 - r[q]]; }
        const r = new Float64Array(n), z = new Float64Array(n), p = new Float64Array(n), q = new Float64Array(n); mul(x, q); let rz = 0;
        for (let i = 0; i < n; i++) { r[i] = b[i] - q[i]; z[i] = r[i] / D[i]; p[i] = z[i]; rz += r[i] * z[i]; }
        for (let it = 0; it < 300 && rz > 1e-11; it++) { if (due()) yield; mul(p, q); let pq = 0; for (let i = 0; i < n; i++) pq += p[i] * q[i]; const a = rz / pq; let nx = 0; for (let i = 0; i < n; i++) { x[i] += a * p[i]; r[i] -= a * q[i]; z[i] = r[i] / D[i]; nx += r[i] * z[i]; } const be = nx / rz; rz = nx; for (let i = 0; i < n; i++) p[i] = z[i] + be * p[i]; }
    };

    const crowd = new Float64Array(n), size = new Float64Array(n), at = (i, c) => (i >= 0 ? U[c][i] : G[c][-1 - i]);
    for (const again of [false, true]) {
        if (again) {
            for (const [a, b, c, A] of P.tris) { const q = 0.5 * Math.abs((at(b, 0) - at(a, 0)) * (at(c, 1) - at(a, 1)) - (at(b, 1) - at(a, 1)) * (at(c, 0) - at(a, 0))); for (const i of [a, b, c]) if (i >= 0) { crowd[i] += A; size[i] += q; } }
            for (let i = 0; i < n; i++) crowd[i] = Math.sqrt(crowd[i] / Math.max(size[i], 1e-3 * crowd[i]));
            for (let i = 0; i < n; i++) { const r = W[i]; for (let q = 0; q < r.length; q += 2) r[q + 1] /= Math.sqrt(crowd[i] * (r[q] >= 0 ? crowd[r[q]] : 1)); }
        }
        for (let i = 0; i < n; i++) { let d = 0; const r = W[i]; for (let q = 0; q < r.length; q += 2) d += r[q + 1]; D[i] = d; }
        yield* solve(0); yield* solve(1);
    }

    const N = new Float32Array(3 * n), HT = 1 / S.K, HY = SHEET.DY;
    for (let i = 0; i < n; i++) {
        const v = P.inside[i], k = P.k[i] * share, t0 = th(v), y0v = X[3 * v + 1], r0 = Math.hypot(X[3 * v], X[3 * v + 2] - SHEET.ZC), t = t0 + k * (U[0][i] / R0 - t0), y = y0v + k * (U[1][i] - y0v), here = readSheet(S, t0, y0v), there = readSheet(S, t, y);
        if (!(here > 0) || !(there > 0)) continue;
        const r = there + (1 - k) * (r0 - here), to = [Math.sin(t) * r, y, Math.cos(t) * r + SHEET.ZC];
        for (const w of P.twins[i]) for (let a = 0; a < 3; a++) mov[3 * w + a] += to[a] - X[3 * v + a];
        const s = Math.sin(t), c = Math.cos(t), rt = (readSheet(S, t + HT, y) - readSheet(S, t - HT, y)) / (2 * HT), ry = (readSheet(S, t, y + HY) - readSheet(S, t, y - HY)) / (2 * HY), nx = there * s - c * rt, nz = there * c + s * rt, ny = -there * ry, l = Math.hypot(nx, ny, nz) || 1;
        N[3 * i] = nx / l; N[3 * i + 1] = ny / l; N[3 * i + 2] = nz / l;
    }
    return { share, plan: P, N };
}

const lessChest = (sex, cup) => (sex === 'F' && cup != null && cup < 0.75 ? 1 - lidStep(0.45, 0.75, cup) : 0);

const CREST = { FROM: 22, FULL: 19.5, UP: 0.042, WAIST: 0.05, SIDE: [0.45, 0.80], AT: { F: [0.745, 0.835, 1.03, 1.10], M: [0.81, 0.91, 1.125, 1.20] } };
function* softCrest(B, mov, I, arm, share) {
    const V = B.volBase, nb = B.J.meshes[0].count, [a, b, c, d] = CREST.AT[B.sex], X = new Float64Array(3 * nb), trunk = B._trunk || (B._trunk = Uint8Array.from({ length: nb }, (_, v) => (arm[v] < 0.5 ? 1 : 0)));
    for (let i = 0; i < 3 * nb; i++) X[i] = V[i] + mov[i];
    const ids = B._crest || (B._crest = Int32Array.from({ length: nb }, (_, v) => v).filter((v) => trunk[v] && V[3 * v + 1] > a && V[3 * v + 1] < d));
    let y0 = 9, y1 = 0, w0 = 9, w1 = 0;
    for (const v of ids) { const y = X[3 * v + 1], yb = V[3 * v + 1]; if (y < y0) y0 = y; if (y > y1) y1 = y; if (yb > b + 0.05 && yb < c + 0.03) { if (y < w0) w0 = y; if (y > w1) w1 = y; } }
    if (due(2)) yield;
    const S = yield* sheetOf(X, I, trunk, y0 - 0.15, y1 + 0.15), Q = yield* softSheet(S, 0, CREST.UP), QQ = yield* softSheet(Q, 0, CREST.UP), soft = { ...S, R: new Float32Array(S.R.length) }; for (let i = 0; i < S.R.length; i++) soft.R[i] = 2 * Q.R[i] - QQ.R[i];
    if (due(2)) yield;
    const flank = Array.from({ length: S.NT }, (_, u) => u).filter((u) => Math.abs(Math.sin(u / S.K)) > 0.8), breadth = (Z, y) => flank.reduce((s, u) => s + readSheet(Z, u / S.K, y), 0) / flank.length;
    let was = 9, now = 9, waist = w0; for (let y = w0; y <= w1; y += SHEET.DY) { if (due()) yield; const p = breadth(S, y), q = breadth(soft, y); if (p < was) was = p; if (q < now) { now = q; waist = y; } }
    const filled = Math.max(0, now - was);
    let turn = 0;
    for (const v of ids) {
        if (!(turn++ & 127) && due()) yield;
        const x = X[3 * v], y = X[3 * v + 1], z = X[3 * v + 2] - SHEET.ZC, r = Math.hypot(x, z), t = Math.atan2(x, z), yb = V[3 * v + 1], own = readSheet(S, t, y);
        if (!(own > 0) || r < own - 0.02) continue;
        const k = share * lidStep(a, b, yb) * (1 - lidStep(c, d, yb)) * lidStep(CREST.SIDE[0], CREST.SIDE[1], Math.abs(x) / r), m = k * (readSheet(soft, t, y) - filled * Math.exp(-0.5 * ((y - waist) / CREST.WAIST) ** 2) - own) / r;
        mov[3 * v] += x * m; mov[3 * v + 2] += z * m;
    }
}

const M3X = [-1.0, 1.0, 1.0];
export const EYE_PARTS = ['eyeshell_L', 'eyering_L', 'caruncle_L', 'eyeshell_R', 'eyering_R', 'caruncle_R'];

const CARUNCLE_FIT = { WIDTH_MM: 3.1, HEIGHT_MM: 2.6, SINK_MM: 0.9 };
export const MOUTH_PARTS = ['teeth', 'gums', 'tongue', 'mouth_lining'];
export class FaceRefused extends Error {}

function fitGlobe(P, n, R) {
    let cx = 0, cy = 0, cz = 0;
    for (let i = 0; i < n; i++) { cx += P[3 * i]; cy += P[3 * i + 1]; cz += P[3 * i + 2]; }
    cx /= n; cy /= n; cz /= n;
    let a00 = 0, a01 = 0, a02 = 0, a11 = 0, a12 = 0, a22 = 0;
    for (let i = 0; i < n; i++) {
        const x = P[3 * i] - cx, y = P[3 * i + 1] - cy, z = P[3 * i + 2] - cz;
        a00 += x * x; a01 += x * y; a02 += x * z; a11 += y * y; a12 += y * z; a22 += z * z;
    }
    const nrm = eigSym3(a00, a01, a02, a11, a12, a22).V[0];
    const sg = Math.sign(nrm[2]);
    const c = [cx - sg * nrm[0] * R * 0.6, cy - sg * nrm[1] * R * 0.6, cz - sg * nrm[2] * R * 0.6];
    for (let it = 0; it < 50; it++) {

        let m00 = 0, m01 = 0, m02 = 0, m11 = 0, m12 = 0, m22 = 0, b0 = 0, b1 = 0, b2 = 0;
        for (let i = 0; i < n; i++) {
            const dx = P[3 * i] - c[0], dy = P[3 * i + 1] - c[1], dz = P[3 * i + 2] - c[2];
            const r = Math.hypot(dx, dy, dz), ux = -dx / r, uy = -dy / r, uz = -dz / r, e = -(r - R);
            m00 += ux * ux; m01 += ux * uy; m02 += ux * uz; m11 += uy * uy; m12 += uy * uz; m22 += uz * uz;
            b0 += ux * e; b1 += uy * e; b2 += uz * e;
        }
        const s = solveSmall([[m00, m01, m02], [m01, m11, m12], [m02, m12, m22]], [b0, b1, b2]);
        c[0] += s[0]; c[1] += s[1]; c[2] += s[2];
        if (Math.hypot(s[0], s[1], s[2]) < 1e-7) break;
    }
    return c;
}

function fitGlobeAtHeight(P, n, y, R, c0) {
    const c = [c0[0], y, c0[2]];
    for (let it = 0; it < 80; it++) {
        let m00 = 0, m01 = 0, m11 = 0, b0 = 0, b1 = 0;
        for (let i = 0; i < n; i++) {
            const dx = P[3 * i] - c[0], dy = P[3 * i + 1] - c[1], dz = P[3 * i + 2] - c[2];
            const r = Math.hypot(dx, dy, dz), ux = -dx / r, uz = -dz / r, e = -(r - R);
            m00 += ux * ux; m01 += ux * uz; m11 += uz * uz; b0 += ux * e; b1 += uz * e;
        }
        const s = solveSmall([[m00, m01], [m01, m11]], [b0, b1]);
        c[0] += s[0]; c[2] += s[1];
        if (Math.hypot(s[0], s[1]) < 1e-10) break;
    }
    return c;
}

function globeForMrd1(P, n, upperI, target, R, lift, span, common = null) {
    const cFree = fitGlobe(P, n, R);
    const at = (y) => {
        const c = fitGlobeAtHeight(P, n, y, R, cFree);
        const dx = P[3 * upperI] - c[0], dy = P[3 * upperI + 1] - c[1], dz = P[3 * upperI + 2] - c[2];
        const k = R / Math.hypot(dx, dy, dz);
        return [c[1] + dy * k - (c[1] + lift), c];
    };
    let lo = cFree[1] - span, hi = cFree[1] + span;
    const fLo = at(lo)[0], fHi = at(hi)[0];
    if (common != null && fLo > common && common > fHi && !(fLo > target && target > fHi)) target = Math.max(fHi + 0.05, Math.min(fLo - 0.05, target));
    if (!(fLo > target && target > fHi)) {
        throw new FaceRefused(`the lid rule: MRD1 ${target} mm is outside ${fHi.toFixed(2)} .. ${fLo.toFixed(2)} within ${span} mm of the free fit`);
    }
    for (let it = 0; it < 80; it++) {
        const mid = 0.5 * (lo + hi);
        if (at(mid)[0] > target) lo = mid; else hi = mid;
        if (hi - lo < 1e-8) break;
    }
    return at(0.5 * (lo + hi))[1];
}

const LID_SLIDE = { REACH_MM: 20.0, SOFT_MM: [3.0, 6.0, 9.0, 12.0, 15.0], SOFT_BY_DEPTH: [6.0, 1.5], DEEP_MM: 2.5, ALONG_MM: [0.5, 4.0], UP: [0.25, 0.6],
    CORNER_MM: 3.5,
    NEAR_MM: 34.0, COLUMN_MM: 2.0, OUT_MM: 0.2, BAND_DEG: [12.0, 6.0], SKIRT_DEG: [0.2, 2.0], SEAT: [0.12, 0.7] };
const lidStep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

function lineAt(L, x, k = 1) {
    if (x <= L[0][0]) return L[0][k];
    for (let i = 1; i < L.length; i++) {
        if (x <= L[i][0]) { const t = (x - L[i - 1][0]) / Math.max(L[i][0] - L[i - 1][0], 1e-12); return L[i - 1][k] + t * (L[i][k] - L[i - 1][k]); }
    }
    return L[L.length - 1][k];
}

function lidFrame(head, G, loop, mu, near) {
    const nm = loop.length, X = new Float64Array(nm), TH = new Float64Array(nm), RR = new Float64Array(nm);
    let iA = 0, iB = 0, iu = 0;
    for (let i = 0; i < nm; i++) {
        const o = 3 * loop[i], dy = head[o + 1] - G[1], dz = head[o + 2] - G[2];
        X[i] = head[o] - G[0];
        TH[i] = Math.atan2(dy, dz);
        RR[i] = Math.hypot(dy, dz);
        if (X[i] < X[iA]) iA = i;
        if (X[i] > X[iB]) iB = i;
        if (loop[i] === mu) iu = i;
    }

    const run = (from, to) => { const r = []; for (let i = from; ; i = (i + 1) % nm) { r.push(i); if (i === to) break; } return r; };
    const r1 = run(iA, iB), r2 = run(iB, iA), upRun = r1.includes(iu) ? r1 : r2, lowRun = upRun === r1 ? r2 : r1;
    const line = (ids) => ids.map((i) => [X[i], TH[i], RR[i]]).sort((p, q) => p[0] - q[0]);
    const up = line(upRun), low = line(lowRun), xA = X[iA], xB = X[iB];

    const C = LID_SLIDE.CORNER_MM, fade = (x) => lidStep(0, C, Math.min(x - xA, xB - x));
    const my = [], mz = [];
    for (let x = xA; x < xB + 0.25; x += 0.5) {
        const inside = x > xA && x < xB, th = lineAt(low, x), g = inside ? Math.max(0, lineAt(up, x) - th) * fade(x) : 0, rr = lineAt(low, x, 2);
        my.push(g * rr * Math.cos(th));
        mz.push(-g * rr * Math.sin(th));
    }
    const soft = LID_SLIDE.SOFT_MM.map((S) => {
        const n = Math.round(S / 0.5), vy = [], vz = [];
        for (let i = -n; i < my.length + n; i++) {
            let a = 0, b = 0, ws = 0;
            for (let u = -n; u <= n; u++) {
                const k = 1 - Math.abs(u) / (n + 1), j = i + u;
                ws += k;
                if (j >= 0 && j < my.length) { a += k * my[j]; b += k * mz[j]; }
            }
            vy.push(a / ws); vz.push(b / ws);
        }
        return { S, x0: xA - n * 0.5, vy, vz };
    });
    return { up, low, soft, fade, x0: X[iu], xA, xB, near };
}

function softAt(F, x, r) {
    const P = F.soft, read = (p, v) => {
        const u = (x - p.x0) / 0.5, i = Math.floor(u);
        if (i < 0 || i >= v.length - 1) return i === v.length - 1 ? v[i] : 0;
        return v[i] + (u - i) * (v[i + 1] - v[i]);
    };
    let a = P[P.length - 1], b = a, t = 0;
    if (r <= P[0].S) { a = P[0]; b = a; }
    else for (let k = 1; k < P.length; k++) if (r <= P[k].S) { a = P[k - 1]; b = P[k]; t = (r - a.S) / (b.S - a.S); break; }
    return [(1 - t) * read(a, a.vy) + t * read(b, b.vy), (1 - t) * read(a, a.vz) + t * read(b, b.vz)];
}

function lidEdges(head, G, F, lift, ball) {
    const D = Math.PI / 180, thU = lineAt(F.up, F.x0), thL = lineAt(F.low, F.x0);
    const far = LID_SLIDE.BAND_DEG[0] * D, nearby = LID_SLIDE.BAND_DEG[1] * D;
    let up = Infinity, low = -Infinity;
    for (const v of F.near) {
        const o = 3 * v, dx = head[o] - G[0];
        if (Math.abs(dx - F.x0) > LID_SLIDE.COLUMN_MM) continue;
        const dy = head[o + 1] - G[1], dz = head[o + 2] - G[2];
        if (!(dz > 0) || Math.hypot(dx, dy, dz) < ball + LID_SLIDE.OUT_MM) continue;
        const th = Math.atan2(dy, dz);
        if (th > thU - nearby && th < thU + far && dy < up) up = dy;
        if (th < thL + nearby && th > thL - far && dy > low) low = dy;
    }
    return { up: up - lift, low: lift - low };
}

function relieveLowerLid(head, eye, original, triples) {
    const map = new Map(eye.F.near.map((v, i) => [v, 3*i]));
    const height = (p, a, b, c) => {
        const dx = p[c] - p[a];
        if (Math.abs(dx) < 1e-5) return 0;
        const t = (p[b] - p[a]) / dx;
        return t <= 0 || t >= 1 ? 0 : p[b+1] - p[a+1] - t * (p[c+1] - p[a+1]);
    };
    for (const [i, j, k] of triples) {
        if (!(map.has(i) && map.has(j) && map.has(k))) continue;
        const h = height(head, 3*i, 3*j, 3*k);
        const before = height(original, map.get(i), map.get(j), map.get(k));
        const excess = Math.max(0, h - Math.max(0, before));
        const drop = Math.min(0.17, 0.65 * excess);
        const o = 3*j, y = head[o+1] - eye.G[1], z = head[o+2] - eye.G[2];
        if (!(drop > 1e-5 && z > 0)) continue;
        const y1 = y - drop, z2 = z*z + y*y - y1*y1;
        if (z2 <= 0) continue;
        head[o+1] = eye.G[1] + y1;
        head[o+2] = eye.G[2] + Math.sqrt(z2);
    }
}

function lidSlide(head, G, F, share, N = null, skin = null) {
    const [u0, u1] = LID_SLIDE.UP, reach = LID_SLIDE.REACH_MM, deep = LID_SLIDE.DEEP_MM, along = LID_SLIDE.ALONG_MM, sstep = lidStep;
    const S = LID_SLIDE.SOFT_MM[LID_SLIDE.SOFT_MM.length - 1], [r0, r1] = LID_SLIDE.SOFT_BY_DEPTH;
    for (const v of F.near) {
        const o = 3 * v, dx = head[o] - G[0];
        if (!(dx > F.xA - S && dx < F.xB + S)) continue;
        const thm = lineAt(F.low, dx), gap = dx > F.xA && dx < F.xB ? Math.max(0, lineAt(F.up, dx) - thm) : 0;
        const dy = head[o + 1] - G[1], dz = head[o + 2] - G[2], th = Math.atan2(dy, dz);
        const sh = share * F.fade(dx);
        const proud = skin && skin[v] && dy < lineAt(F.low, dx, 2) * Math.sin(thm);
        if (th >= thm && !proud) {

            if (!(gap > 1e-6)) continue;
            const de = sh * gap * (1 - sstep(u0, u1, (th - thm) / gap));
            if (de === 0) continue;
            const cs = Math.cos(de), sn = Math.sin(de);
            head[o + 1] = G[1] + dy * cs + dz * sn;
            head[o + 2] = G[2] - dy * sn + dz * cs;
        } else {

            const rm = lineAt(F.low, dx, 2), ym = rm * Math.sin(thm), under = ym - dy, w = 1 - sstep(0, reach, under);
            if (!(w > 0)) continue;
            const t = sstep(0, deep, under), turn = sh * gap, sm = softAt(F, dx, r0 + r1 * Math.max(0, under));
            let mx = 0, my = w * ((1 - t) * (rm * Math.sin(thm + turn) - ym) + t * share * sm[0]);
            let mz = w * ((1 - t) * (rm * Math.cos(thm + turn) - rm * Math.cos(thm)) + t * share * sm[1]);
            if (my === 0 && mz === 0) continue;
            if (N) {

                const k = sstep(along[0], along[1], under), nx = N[o], ny = N[o + 1], nz = N[o + 2], d = k * (my * ny + mz * nz);
                mx = -d * nx; my -= d * ny; mz -= d * nz;
            }
            head[o] += mx; head[o + 1] += my; head[o + 2] += mz;
        }
    }
}

function eyeRules(tb, V) {
    const R = tb.R, mg = tb.margin, nm = mg.length;
    const P = new Float64Array(3 * nm);
    for (let i = 0; i < nm; i++) { P[3 * i] = V[3 * mg[i]]; P[3 * i + 1] = V[3 * mg[i] + 1]; P[3 * i + 2] = V[3 * mg[i] + 2]; }
    const c = tb.mrd1 != null ? globeForMrd1(P, nm, tb.upperI, tb.mrd1, R, tb.lift, tb.span, tb.common) : fitGlobe(P, nm, R);
    const Dm = new Float64Array(3 * nm);
    for (let i = 0; i < nm; i++) {
        const dx = P[3 * i] - c[0], dy = P[3 * i + 1] - c[1], dz = P[3 * i + 2] - c[2], k = R / Math.hypot(dx, dy, dz);
        Dm[3 * i] = c[0] + dx * k - P[3 * i]; Dm[3 * i + 1] = c[1] + dy * k - P[3 * i + 1]; Dm[3 * i + 2] = c[2] + dz * k - P[3 * i + 2];
    }
    for (let i = 0; i < nm; i++) { V[3 * mg[i]] += Dm[3 * i]; V[3 * mg[i] + 1] += Dm[3 * i + 1]; V[3 * mg[i] + 2] += Dm[3 * i + 2]; }
    {
        const fu = tb.featherU, fi = tb.featherI, fw = tb.featherW, nf = fu.length, T = new Float64Array(3 * nf);
        for (let j = 0; j < nf; j++) for (let a = 0; a < 3; a++) T[3 * j + a] = V[3 * fu[j] + a] + fw[j] * Dm[3 * fi[j] + a];
        for (let j = 0; j < nf; j++) for (let a = 0; a < 3; a++) V[3 * fu[j] + a] = T[3 * j + a];
    }
    const free = tb.orbitFree, bd = tb.orbitBorder, w = tb.orbitW, nfree = free.length;
    if (nfree) {
        const Vd = tb.orbitDonor, nb = bd.length;
        const ca = [0, 0, 0], cb = [0, 0, 0];
        for (let i = 0; i < nb; i++) for (let a = 0; a < 3; a++) { ca[a] += Vd[3 * bd[i] + a]; cb[a] += V[3 * bd[i] + a]; }
        for (let a = 0; a < 3; a++) { ca[a] /= nb; cb[a] /= nb; }

        const M = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
        let aa = 0;
        for (let i = 0; i < nb; i++) {
            const A0 = [Vd[3 * bd[i]] - ca[0], Vd[3 * bd[i] + 1] - ca[1], Vd[3 * bd[i] + 2] - ca[2]];
            const B0 = [V[3 * bd[i]] - cb[0], V[3 * bd[i] + 1] - cb[1], V[3 * bd[i] + 2] - cb[2]];
            for (let r = 0; r < 3; r++) for (let q = 0; q < 3; q++) M[r][q] += B0[r] * A0[q];
            aa += A0[0] * A0[0] + A0[1] * A0[1] + A0[2] * A0[2];
        }

        const MtM = [0, 1, 2].map((r) => [0, 1, 2].map((q) => M[0][r] * M[0][q] + M[1][r] * M[1][q] + M[2][r] * M[2][q]));
        const eg = eigSym3(MtM[0][0], MtM[0][1], MtM[0][2], MtM[1][1], MtM[1][2], MtM[2][2]);
        const Vv = [eg.V[2], eg.V[1], eg.V[0]], S = [eg.w[2], eg.w[1], eg.w[0]].map((x) => Math.sqrt(Math.max(x, 0)));
        const U = Vv.map((v, k) => [0, 1, 2].map((r) => (M[r][0] * v[0] + M[r][1] * v[1] + M[r][2] * v[2]) / (S[k] || 1)));
        if (!(S[2] > 1e-12 * S[0])) {
            U[2] = [U[0][1] * U[1][2] - U[0][2] * U[1][1], U[0][2] * U[1][0] - U[0][0] * U[1][2], U[0][0] * U[1][1] - U[0][1] * U[1][0]];
        }
        const det3 = (a, b, cc) => a[0] * (b[1] * cc[2] - b[2] * cc[1]) - a[1] * (b[0] * cc[2] - b[2] * cc[0]) + a[2] * (b[0] * cc[1] - b[1] * cc[0]);
        const d = Math.sign(det3(U[0], U[1], U[2]) * det3(Vv[0], Vv[1], Vv[2])) || 1;
        const D = [1, 1, d];
        const Rm = [0, 1, 2].map((r) => [0, 1, 2].map((q) => U[0][r] * Vv[0][q] + U[1][r] * Vv[1][q] + D[2] * U[2][r] * Vv[2][q]));
        const sc = (S[0] + S[1] + d * S[2]) / aa;
        const tr = [0, 1, 2].map((r) => cb[r] - sc * (Rm[r][0] * ca[0] + Rm[r][1] * ca[1] + Rm[r][2] * ca[2]));

        const tris = tb.orbitTris, nt = tris.length / 3;
        const Pd = tb._Pd || (tb._Pd = new Float64Array(Vd.length));
        for (let v = 0, nv = Vd.length / 3; v < nv; v++) {
            const x = Vd[3 * v], y = Vd[3 * v + 1], z = Vd[3 * v + 2];
            for (let r = 0; r < 3; r++) Pd[3 * v + r] = sc * (Rm[r][0] * x + Rm[r][1] * y + Rm[r][2] * z) + tr[r];
        }
        const Vn = new Float64Array(3 * nfree);
        for (let k = 0; k < nfree; k++) {
            const v = free[k], qx = V[3 * v], qy = V[3 * v + 1];

            let zt = NaN;
            for (let t = 0; t < nt; t++) {
                const ia = 3 * tris[3 * t], ib = 3 * tris[3 * t + 1], ic = 3 * tris[3 * t + 2];
                const ax = Pd[ia], ay = Pd[ia + 1];
                const v0x = Pd[ib] - ax, v0y = Pd[ib + 1] - ay, v1x = Pd[ic] - ax, v1y = Pd[ic + 1] - ay, v2x = qx - ax, v2y = qy - ay;
                const d00 = v0x * v0x + v0y * v0y, d01 = v0x * v1x + v0y * v1y, d11 = v1x * v1x + v1y * v1y;
                const d20 = v2x * v0x + v2y * v0y, d21 = v2x * v1x + v2y * v1y;
                const den = d00 * d11 - d01 * d01;
                if (!(Math.abs(den) > 1e-12)) continue;
                const u = (d11 * d20 - d01 * d21) / den, vv = (d00 * d21 - d01 * d20) / den, tt = 1.0 - u - vv;
                if (u >= -1e-9 && vv >= -1e-9 && tt >= -1e-9) {
                    const z = tt * Pd[ia + 2] + u * Pd[ib + 2] + vv * Pd[ic + 2];
                    if (!(zt >= z)) zt = z;
                }
            }
            const dz = Number.isFinite(zt) ? (zt - V[3 * v + 2]) * w[k] : 0.0;
            let nx = V[3 * v], ny = V[3 * v + 1], nz = V[3 * v + 2] + dz;
            const r = Math.hypot(nx - c[0], ny - c[1], nz - c[2]);
            const rMin = Math.min(R, Math.hypot(V[3 * v] - c[0], V[3 * v + 1] - c[1], V[3 * v + 2] - c[2]));
            if (r < rMin - 1e-9) {
                const s = rMin / r;
                nx = c[0] + (nx - c[0]) * s; ny = c[1] + (ny - c[1]) * s; nz = c[2] + (nz - c[2]) * s;
            }
            Vn[3 * k] = nx; Vn[3 * k + 1] = ny; Vn[3 * k + 2] = nz;
        }
        for (let k = 0; k < nfree; k++) { V[3 * free[k]] = Vn[3 * k]; V[3 * free[k] + 1] = Vn[3 * k + 1]; V[3 * free[k] + 2] = Vn[3 * k + 2]; }
    }
    return c;
}

export class HeadBasis {
    constructor(json, bytes) {
        const M = this.meta = json;
        this.bytes = bytes;
        this.sex = M.sex;
        this._blk = Object.fromEntries(M.blocks.map((b) => [b.name, b]));
        this._cache = {};
        this.c0 = Float64Array.from(M.c0);
        this.K = M.components | 0;
        this.headBase = this.f64('head_base');
        this.nw = this.headBase.length / 3;
        this.split = this.block('head_split');
        this.fade = this.block('head_fade');
        this.jointNames = M.joints.names;
        this.jointsBase = this.f64('joints_base');
        this.globesBase = this.f64('globes_base');
        this._eye = null;
        this._rig = null;
    }
    has(name) { return name in this._blk; }
    get bytesHeld() { return this.bytes.byteLength; }

    block(name) {
        if (!this._cache[name]) {
            const b = this._blk[name];
            if (!b) throw new Error(`[human identity] the head basis has no block ${name}`);
            this._cache[name] = view(this.bytes, b.dtype, b.offset, prod(b.shape));
        }
        return this._cache[name];
    }
    f64(name) { return Float64Array.from(this.block(name)); }
    dc(c) {
        const d = new Float64Array(this.K);
        for (let k = 0; k < this.K; k++) d[k] = c[k] - this.c0[k];
        return d;
    }

    rows(name, d, out) { return through(this.rowSteps(name, d, out)); }
    * rowSteps(name, d, out) {
        const b = this._blk[name], A = this.block(name), n = out.length, K = this.K;
        if (b.dtype === '<f2') {
            const H = halfTable(), sc = b.scale;
            for (let k = 0; k < K; k++) {
                const s = d[k] * sc[k];
                if (s === 0) continue;
                if (n > 9999 && due()) yield;
                const o = k * n;
                for (let i = 0; i < n; i++) out[i] += s * H[A[o + i]];
            }
        } else {
            for (let k = 0; k < K; k++) {
                const s = d[k];
                if (s === 0) continue;
                if (n > 9999 && due()) yield;
                const o = k * n;
                for (let i = 0; i < n; i++) out[i] += s * A[o + i];
            }
        }
        return out;
    }

    head(c) { return this.rows('head_delta', this.dc(c), Float64Array.from(this.headBase)); }
    seat(c) { return this.rows('seat_delta', this.dc(c), new Float64Array(3)); }
    globes(c) { return this.rows('globes_delta', this.dc(c), Float64Array.from(this.globesBase)); }
    joints(c) { return this.rows('joints_delta', this.dc(c), Float64Array.from(this.jointsBase)); }
    blink(c) { return this.rows('blink_delta', this.dc(c), Float64Array.from(this.meta.blink.base_deg)); }

    partMove(name, c) {
        const b = this._blk[name + '_delta'];
        return this.rows(name + '_delta', this.dc(c), new Float64Array(b.shape[1] * 3));
    }

    eyeTables() {
        if (this._eye) return this._eye;
        const lid = this.meta.eye_pass.lid;
        const tb = { R: lid.globe / 2.0 + lid.lid, mrd1: lid.mrd1, upperI: lid.upper_mid_index | 0,
            lift: lid.pupil_mm * Math.sin(lid.gaze_deg * Math.PI / 180), span: lid.span_mm,
            margin: this.block('eye_margin'), featherU: this.block('eye_feather_u'), featherI: this.block('eye_feather_i'),
            featherW: this.block('eye_feather_w'), orbitFree: this.block('eye_orbit_free'),
            orbitBorder: this.block('eye_orbit_border'), orbitW: this.block('eye_orbit_w'),
            orbitDonor: this.f64('eye_orbit_donor'), orbitTris: this.block('eye_orbit_tris') };
        const T = this.f64('eye_ref_T'), out = this.block('eye_out_ref');
        const V0 = this.rows('eye_ref_B', this.c0, Float64Array.from(T));
        const centre0 = eyeRules(tb, V0);
        const T0 = new Float64Array(3 * out.length);
        for (let j = 0; j < out.length; j++) for (let a = 0; a < 3; a++) T0[3 * j + a] = V0[3 * out[j] + a];
        const wL = this.block('eye_out_welded_L'), wR = this.block('eye_out_welded_R');
        const two = new Uint8Array(wL.length);
        for (let j = 0; j < wL.length; j++) two[j] = wR[j] !== wL[j] ? 1 : 0;
        this._eye = { tb, T, out, T0, centre0, two, row: this.block('eye_resp_row'), col: this.block('eye_resp_col'),
            val: this.block('eye_resp_val'), mir: this.block('head_mirror') };
        return this._eye;
    }

    eyePass(c, dc, seat = null, common = null) {
        const e = this.eyeTables();
        const V = this.rows('eye_ref_B', c, Float64Array.from(e.T));
        const cen = eyeRules(seat == null ? e.tb : Object.assign(Object.create(e.tb), { mrd1: +seat, common }), V);
        const s = this.seat(c);
        const n = e.out.length, delta = this.rows('eye_tgt_delta', dc, new Float64Array(3 * n));
        for (let j = 0; j < n; j++) for (let a = 0; a < 3; a++) delta[3 * j + a] = (V[3 * e.out[j] + a] - e.T0[3 * j + a]) + s[a] - delta[3 * j + a];
        return { delta, shift: [cen[0] - e.centre0[0] + s[0], cen[1] - e.centre0[1] + s[1], cen[2] - e.centre0[2] + s[2]] };
    }

    rigTables() {
        if (this._rig) return this._rig;
        const j = this.meta.joints, reg = j.face_regressor;
        const rg = this._rig = { names: j.names, Q: this.block('head_quads'), r: reg.r_mm, corners: reg.corners,
            sets: Object.fromEntries(Object.entries(reg.sets).map(([k, v]) => [k, Int32Array.from(v)])),
            bl: { L: this.meta.blink.ids_welded.L, R: this.meta.blink.ids_welded.R }, off: null,
            N: new Float64Array(this.headBase.length) };
        const at0 = this.regress(this.headBase, this.jointsBase);
        rg.off = new Float64Array(at0.length);
        for (let i = 0; i < at0.length; i++) rg.off[i] = this.jointsBase[i] - at0[i];
        return rg;
    }

    lidSkin() {
        if (this._lidSkin) return this._lidSkin;
        const nb = this.ringsOf(), s = this._lidSkin = new Uint8Array(this.nw).fill(1), ln = this.lining(), mw = this.meta.eye_pass.margin_welded;
        let edge = new Set([...mw.L, ...mw.R]);
        for (const v of [...ln.L, ...ln.R]) s[v] = 0;
        for (let k = 0; k < 2; k++) { const next = new Set(edge); for (const v of edge) for (const u of nb[v]) next.add(u); edge = next; }
        for (const v of edge) s[v] = 0;
        return s;
    }
    ringsOf() {
        if (this._rings) return this._rings;
        const Q = this.block('head_quads'), nb = Array.from({ length: this.nw }, () => []);
        for (let q = 0; q < Q.length; q += 4) for (let k = 0; k < 4; k++) { const a = Q[q + k], b = Q[q + (k + 1) % 4]; if (a !== b) { if (!nb[a].includes(b)) nb[a].push(b); if (!nb[b].includes(a)) nb[b].push(a); } }
        return (this._rings = nb);
    }

    oneSheet(head, eye, keep, skin, times = 10) {
        const near = eye.F.near, at = new Map(near.map((v, i) => [v, i])), nb = this.ringsOf(), n = near.length, D = new Float64Array(3 * n), free = [];
        for (let i = 0; i < n; i++) for (let a = 0; a < 3; a++) D[3 * i + a] = head[3 * near[i] + a] - keep[3 * i + a];
        for (let i = 0; i < n; i++) {
            const v = near[i], dx = keep[3 * i] - eye.G[0], thm = lineAt(eye.F.low, dx);
            if (skin[v] && keep[3 * i + 1] - eye.G[1] < lineAt(eye.F.low, dx, 2) * Math.sin(thm) && nb[v].every((u) => at.has(u))) free.push(i);
        }
        const E = new Float64Array(3 * n);
        for (let k = 0; k < times; k++) {
            for (const i of free) { let x = 0, y = 0, z = 0; const r = nb[near[i]]; for (const u of r) { const j = 3 * at.get(u); x += D[j]; y += D[j + 1]; z += D[j + 2]; } E[3 * i] = 0.4 * D[3 * i] + 0.6 * x / r.length; E[3 * i + 1] = 0.4 * D[3 * i + 1] + 0.6 * y / r.length; E[3 * i + 2] = 0.4 * D[3 * i + 2] + 0.6 * z / r.length; }
            for (const i of free) { D[3 * i] = E[3 * i]; D[3 * i + 1] = E[3 * i + 1]; D[3 * i + 2] = E[3 * i + 2]; }
        }
        for (const i of free) for (let a = 0; a < 3; a++) head[3 * near[i] + a] = keep[3 * i + a] + D[3 * i + a];
    }
    vertexNormals(head) {
        const Q = this.block('head_quads'), nq = Q.length / 4, n = head.length / 3, N = new Float64Array(3 * n);
        for (let q = 0; q < nq; q++) {
            const a = 3 * Q[4 * q], b = 3 * Q[4 * q + 1], c = 3 * Q[4 * q + 2], d = 3 * Q[4 * q + 3];
            const ux = head[c] - head[a], uy = head[c + 1] - head[a + 1], uz = head[c + 2] - head[a + 2];
            const vx = head[d] - head[b], vy = head[d + 1] - head[b + 1], vz = head[d + 2] - head[b + 2];
            const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx;
            for (const o of [a, b, c, d]) { N[o] += x; N[o + 1] += y; N[o + 2] += z; }
        }
        if (this._flipN === undefined) {

            let f = 0;
            for (let v = 1; v < n; v++) if (head[3 * v + 2] > head[3 * f + 2]) f = v;
            this._flipN = N[3 * f + 2] < 0;
        }
        const s = this._flipN ? -1 : 1;
        for (let v = 0; v < n; v++) {
            const o = 3 * v, l = Math.hypot(N[o], N[o + 1], N[o + 2]) || 1;
            N[o] *= s / l; N[o + 1] *= s / l; N[o + 2] *= s / l;
        }
        return N;
    }

    lining() {
        if (this._lining) return this._lining;
        const Q = this.block('head_quads'), nq = Q.length / 4, nw = this.headBase.length / 3;
        const at = new Int32Array(nw + 1);
        for (let k = 0; k < 4 * nq; k++) at[Q[k] + 1] += 2;
        for (let i = 0; i < nw; i++) at[i + 1] += at[i];
        const fill = Int32Array.from(at.subarray(0, nw)), nb = new Int32Array(at[nw]);
        for (let q = 0; q < nq; q++) for (let k = 0; k < 4; k++) { const a = Q[4 * q + k], b = Q[4 * q + (k + 1) % 4]; nb[fill[a]++] = b; nb[fill[b]++] = a; }
        const out = {};
        for (const sd of ['L', 'R']) {
            const loop = this.meta.eye_pass.margin_welded[sd], mark = new Uint8Array(nw), ids = [...loop];
            for (const v of loop) mark[v] = 1;
            for (const v of loop) for (let e = at[v]; e < at[v + 1]; e++) {
                if (mark[nb[e]]) continue;
                const got = [nb[e]];
                mark[nb[e]] = 1;
                for (let i = 0; i < got.length; i++) for (let f = at[got[i]]; f < at[got[i] + 1]; f++) { const u = nb[f]; if (!mark[u]) { mark[u] = 1; got.push(u); } }
                if (got.length < 0.1 * nw) for (const u of got) ids.push(u);
            }
            out[sd] = Int32Array.from(ids);
        }
        return (this._lining = out);
    }

    regress(head, fill) {
        const rg = this._rig, Q = rg.Q, N = rg.N, nq = Q.length / 4;
        N.fill(0);

        for (let q = 0; q < nq; q++) {
            const a = 3 * Q[4 * q], b = 3 * Q[4 * q + 1], c = 3 * Q[4 * q + 2], d = 3 * Q[4 * q + 3];
            const ux = head[c] - head[a], uy = head[c + 1] - head[a + 1], uz = head[c + 2] - head[a + 2];
            const vx = head[d] - head[b], vy = head[d + 1] - head[b + 1], vz = head[d + 2] - head[b + 2];
            const fx = uy * vz - uz * vy, fy = uz * vx - ux * vz, fz = ux * vy - uy * vx;
            N[a] += fx; N[a + 1] += fy; N[a + 2] += fz; N[b] += fx; N[b + 1] += fy; N[b + 2] += fz;
            N[c] += fx; N[c + 1] += fy; N[c + 2] += fz; N[d] += fx; N[d + 1] += fy; N[d + 2] += fz;
        }
        const J = Float64Array.from(fill);
        rg.names.forEach((nm, i) => {
            const s = rg.sets[nm];
            if (s) {
                let nx = 0, ny = 0, nz = 0, px = 0, py = 0, pz = 0;
                for (let k = 0; k < s.length; k++) {
                    const o = 3 * s[k], l = Math.max(Math.hypot(N[o], N[o + 1], N[o + 2]), 1e-20);
                    nx += N[o] / l; ny += N[o + 1] / l; nz += N[o + 2] / l;
                    px += head[o]; py += head[o + 1]; pz += head[o + 2];
                }
                const m = s.length, ln = Math.hypot(nx, ny, nz) / m, r = rg.r[nm];
                J[3 * i] = px / m - r * (nx / m) / ln; J[3 * i + 1] = py / m - r * (ny / m) / ln; J[3 * i + 2] = pz / m - r * (nz / m) / ln;
                if (nm.startsWith('lip_') && nm.endsWith('_C')) J[3 * i] = 0.0;
            } else if (nm.startsWith('lip_corner_')) {
                const o = 3 * rg.corners[nm[nm.length - 1]];
                J[3 * i] = head[o]; J[3 * i + 1] = head[o + 1]; J[3 * i + 2] = head[o + 2];
            }
        });
        return J;
    }

    partFollow(name, head, C) {
        const off = this.block(name + '_bind_off'), keep = this.block(name + '_bind_keep'), r0 = this.block(name + '_bind_r0');
        const n = keep.length, out = new Float64Array(3 * n);
        if (this.has(name + '_bind_w')) {
            const mg = this.meta.eye_pass.margin_welded[name[name.length - 1]], Wm = this.block(name + '_bind_w'), m = mg.length;
            for (let i = 0; i < n; i++) {
                let x = off[3 * i], y = off[3 * i + 1], z = off[3 * i + 2];
                for (let k = 0; k < m; k++) { const w = Wm[i * m + k], o = 3 * mg[k]; x += w * head[o]; y += w * head[o + 1]; z += w * head[o + 2]; }
                out[3 * i] = x; out[3 * i + 1] = y; out[3 * i + 2] = z;
            }
        } else {
            const cid = this.block(name + '_bind_cid'), bary = this.block(name + '_bind_bary');
            for (let i = 0; i < n; i++) {
                let x = off[3 * i], y = off[3 * i + 1], z = off[3 * i + 2];
                for (let k = 0; k < 3; k++) { const w = bary[3 * i + k], o = 3 * cid[3 * i + k]; x += w * head[o]; y += w * head[o + 1]; z += w * head[o + 2]; }
                out[3 * i] = x; out[3 * i + 1] = y; out[3 * i + 2] = z;
            }
        }
        for (let i = 0; i < n; i++) {
            const dx = out[3 * i] - C[0], dy = out[3 * i + 1] - C[1], dz = out[3 * i + 2] - C[2];
            const r = Math.hypot(dx, dy, dz), s = (keep[i] * r0[i] + (1.0 - keep[i]) * r) / r;
            out[3 * i] = C[0] + dx * s; out[3 * i + 1] = C[1] + dy * s; out[3 * i + 2] = C[2] + dz * s;
        }
        return out;
    }

    evaluate(c, exact = true, eye = null, ageing = null, uneven = null) { return through(this.steps(c, exact, eye, ageing, uneven)); }
    * steps(c, exact = true, eye = null, ageing = null, uneven = null) {
        c = Float64Array.from(c);
        const dc = this.dc(c), g0 = this.globesBase;
        let head = yield* this.rowSteps('head_delta', dc, Float64Array.from(this.headBase));
        if (due(1)) yield;
        if (ageing) { const age = this._age ||= yield* AgeShape.made(this); if (due(4)) yield; age.add(head, ageing); if (due(2)) yield; }
        const out = { seat: this.seat(c), refused: null, exact: false };
        let globes;
        if (!(exact && this.has('eye_ref_T'))) {
            out.head = head; out.globes = this.globes(c); out.joints = this.joints(c); out.blink = this.blink(c);
            out.parts = {}; out.mouth = {};
            for (const nm of EYE_PARTS) out.parts[nm] = null;
            for (const nm of [...EYE_PARTS, ...MOUTH_PARTS]) out.mouth[nm] = this.partMove(nm, c);
            return out;
        }
        try {
            const e = this.eyeTables(), row = e.row, col = e.col, val = e.val, mir = e.mir, two = e.two;
            const lin = head, basis = this;

            const pass = function* (seat, seatR = seat, common = null) {
                if (due(4)) yield;
                const { delta, shift } = basis.eyePass(c, dc, seat, common);
                if (due(1)) yield;
                const h = seat == null ? lin : Float64Array.from(lin);
                if (seatR !== seat) {
                    if (due(4)) yield;
                    const R = basis.eyePass(c, dc, seatR, common), a = delta, b = R.delta; if (due(1)) yield;
                    for (let k = 0, n = row.length; k < n; k++) {
                        const j = 3 * col[k], v = val[k], o = 3 * row[k];
                        if (!two[col[k]]) { h[o] += v * a[j]; h[o + 1] += 0.5 * v * (a[j + 1] + b[j + 1]); h[o + 2] += 0.5 * v * (a[j + 2] + b[j + 2]); continue; }
                        h[o] += v * a[j]; h[o + 1] += v * a[j + 1]; h[o + 2] += v * a[j + 2];
                        const m = 3 * mir[row[k]]; h[m] -= v * b[j]; h[m + 1] += v * b[j + 1]; h[m + 2] += v * b[j + 2];
                    }
                    return { h, g: Float64Array.of(g0[0] + shift[0], g0[1] + shift[1], g0[2] + shift[2], g0[3] - R.shift[0], g0[4] + R.shift[1], g0[5] + R.shift[2]) };
                }
                for (let k = 0, n = row.length; k < n; k++) {
                    const j = col[k], v = val[k], o = 3 * row[k];
                    const dx = v * delta[3 * j], dy = v * delta[3 * j + 1], dz = v * delta[3 * j + 2];
                    h[o] += dx; h[o + 1] += dy; h[o + 2] += dz;
                    if (two[j]) { const m = 3 * mir[row[k]]; h[m] -= dx; h[m + 1] += dy; h[m + 2] += dz; }
                }
                return { h, g: Float64Array.of(g0[0] + shift[0], g0[1] + shift[1], g0[2] + shift[2], g0[3] - shift[0], g0[4] + shift[1], g0[5] + shift[2]) };
            };
            let r;
            if (!eye) { r = yield* pass(null); if (ageing) this._age.late(r.h, ageing); }
            else {

                const tu = +eye.upper_lid_mm, tl = +eye.lower_lid_mm, TOL = 0.02;
                const lift = e.tb.lift, ball = e.tb.R - this.meta.eye_pass.lid.lid, bl = this.rigTables().bl, mw = this.meta.eye_pass.margin_welded;
                const frame = (h, g, sd) => {
                    const G = sd === 'L' ? [g[0], g[1], g[2]] : [g[3], g[4], g[5]], near = [], lim = LID_SLIDE.NEAR_MM * LID_SLIDE.NEAR_MM;
                    for (let v = 0, n = h.length / 3; v < n; v++) {
                        const dx = h[3 * v] - G[0], dy = h[3 * v + 1] - G[1], dz = h[3 * v + 2] - G[2];
                        if (dx * dx + dy * dy + dz * dz < lim) near.push(v);
                    }
                    return { G, F: lidFrame(h, G, mw[sd], bl[sd][0], near) };
                };

                const own = uneven && (uneven.lid_up || uneven.lid_down) ? { up: 0.5 * uneven.lid_up, low: 0.5 * uneven.lid_down } : null, inside = (x, [a, b]) => Math.min(b, Math.max(a, x)), RG = EYE_REST.range;
                const tuL = own ? inside(tu + own.up, RG.upper) : tu, tuR = own ? inside(tu - own.up, RG.upper) : tu, tlL = own ? inside(tl + own.low, RG.lower) : tl, tlR = own ? inside(tl - own.low, RG.lower) : tl;
                let seat = tuL, n = 0, L = null, ed = null, seatR = tuR, right = null, er = null;
                for (let it = 0; it < 4; it++) {
                    r = yield* pass(seat, own ? seatR : seat, tu);
                    n++;
                    if (due(1)) yield;
                    L = frame(r.h, r.g, 'L');
                    ed = lidEdges(r.h, L.G, L.F, lift, ball);
                    if (own) { right = frame(r.h, r.g, 'R'); er = lidEdges(r.h, right.G, right.F, lift, ball); }
                    const off = Math.abs(ed.up - tuL) > TOL, offR = own && Math.abs(er.up - tuR) > TOL;
                    if (!off && !offR) break;
                    if (off) seat += tuL - ed.up;
                    if (offR) seatR += tuR - er.up;
                }
                const before = { upper_lid_mm: ed.up, lower_lid_mm: ed.low };

                const keep = Float64Array.from(L.F.near.flatMap((v) => [r.h[3 * v], r.h[3 * v + 1], r.h[3 * v + 2]]));
                const back = () => L.F.near.forEach((v, i) => { r.h[3 * v] = keep[3 * i]; r.h[3 * v + 1] = keep[3 * i + 1]; r.h[3 * v + 2] = keep[3 * i + 2]; });
                const gap0 = lineAt(L.F.up, L.F.x0) - lineAt(L.F.low, L.F.x0);
                if (due(1)) yield;
                const NRM = this.vertexNormals(r.h);
                if (due(1)) yield;
                const SKIN = this.lidSkin();
                if (due(1)) yield;
                const trial = (s) => { back(); lidSlide(r.h, L.G, L.F, s, NRM, SKIN); return lidEdges(r.h, L.G, lidFrame(r.h, L.G, mw.L, bl.L[0], L.F.near), lift, ball).low; };
                let s0 = 0.0, l0 = ed.low, s1 = (ed.low - tlL) / Math.max(1e-6, e.tb.R * Math.cos(lineAt(L.F.low, L.F.x0)) * gap0), l1 = trial(s1), tries = 1;
                while (tries < 5 && Math.abs(l1 - tlL) > TOL && Math.abs(l1 - l0) > 1e-5) {
                    if (due(1)) yield;
                    const s2 = Math.min(0.9, Math.max(-0.9, s1 + (tlL - l1) * (s1 - s0) / (l1 - l0)));
                    s0 = s1; l0 = l1; s1 = s2; l1 = trial(s1);
                    tries++;
                }
                if (due(1)) yield;
                const R2 = frame(r.h, r.g, 'R');
                const keepR = Float64Array.from(R2.F.near.flatMap((v) => [r.h[3 * v], r.h[3 * v + 1], r.h[3 * v + 2]]));
                let sR = s1, lR = null;
                if (own) {
                    const again = (s) => { R2.F.near.forEach((v, i) => { r.h[3 * v] = keepR[3 * i]; r.h[3 * v + 1] = keepR[3 * i + 1]; r.h[3 * v + 2] = keepR[3 * i + 2]; }); lidSlide(r.h, R2.G, R2.F, s, NRM, SKIN); return lidEdges(r.h, R2.G, lidFrame(r.h, R2.G, mw.R, bl.R[0], R2.F.near), lift, ball).low; };
                    let p0 = 0.0, q0 = er.low; sR = (er.low - tlR) / Math.max(1e-6, e.tb.R * Math.cos(lineAt(R2.F.low, R2.F.x0)) * (lineAt(R2.F.up, R2.F.x0) - lineAt(R2.F.low, R2.F.x0))); lR = again(sR);
                    for (let t = 1; t < 5 && Math.abs(lR - tlR) > TOL && Math.abs(lR - q0) > 1e-5; t++) { if (due(1)) yield; const p2 = Math.min(0.9, Math.max(-0.9, sR + (tlR - lR) * (sR - p0) / (lR - q0))); p0 = sR; q0 = lR; sR = p2; lR = again(sR); }
                } else
                lidSlide(r.h, R2.G, R2.F, s1, NRM, SKIN);
                if (due(1)) yield;
                this.oneSheet(r.h, L, keep, SKIN); if (due(1)) yield; this.oneSheet(r.h, R2, keepR, SKIN);
                if (due(1)) yield;
                relieveLowerLid(r.h, L, keep, [[571,578,579],[705,706,827]]);
                relieveLowerLid(r.h, R2, keepR, [[5457,5464,5465],[5591,5592,5713]]);
                if (due(3)) yield;
                if (ageing) this._age.late(r.h, ageing);
                if (due(1)) yield;

                if (s1 > 0 || sR > 0) {
                    const ln = this.lining(), ids = [], pos = [];
                    for (const [F, K, set, up] of [[L.F, keep, ln.L, s1], [R2.F, keepR, ln.R, sR]]) {
                        if (!(up > 0)) continue;
                        const slot = new Map(F.near.map((v, i) => [v, i]));
                        for (const v of set) {
                            const i = slot.get(v);
                            if (i === undefined || (r.h[3 * v + 1] === K[3 * i + 1] && r.h[3 * v + 2] === K[3 * i + 2])) continue;
                            ids.push(v); pos.push(K[3 * i], K[3 * i + 1], K[3 * i + 2]);
                        }
                    }
                    out.tuck = { ids: Int32Array.from(ids), pos: Float64Array.from(pos) };
                }

                out.hingeHead = r.h.slice();
                const rimDelta=out.rimDelta=new Float64Array(r.h.length);
                const sweepMargin = (p,i,G,v) => {
                    const s=Math.sign(G[0]), x=(p[i]-G[0])*s;
                    if (!(x>2.5 && x<24.0)) return;
                    const y=p[i+1]-G[1], z=p[i+2]-G[2];
                    if (y>=4.0 || y<=-21.0 || z<=-8.0 || z>=18.0) return;
                    const along=lidStep(2.5,13.5,x)*(1.-lidStep(14.,24.,x));
                    const below=lidStep(-21.,-6.5,y)*(1.-lidStep(-4.5,4.,y));
                    const shell=lidStep(-8.,1.,z)*(1.-lidStep(12.,18.,z));
                    const a=.204*along*below*shell, ca=Math.cos(a), sa=Math.sin(a);
                    const ox=p[i], oy=p[i+1];
                    p[i]=G[0]+s*(ca*x-sa*y);
                    p[i+1]=G[1]+(sa*x+ca*y);
                    rimDelta[v*3]=ox-p[i];
                    rimDelta[v*3+1]=oy-p[i+1];
                };
                for (const {F,G} of [L,R2]) {
                    for (const v of F.near) sweepMargin(r.h,3*v,G,v);
                    if (out.tuck) for(let i=0;i<out.tuck.pos.length;i+=3)
                        sweepMargin(out.tuck.pos,i,G,out.tuck.ids[i/3]);
                }
                out.eye = { upper_lid_mm: lidEdges(r.h, L.G, lidFrame(r.h, L.G, mw.L, bl.L[0], L.F.near), lift, ball).up, lower_lid_mm: l1,
                    seat, share: s1, passes: n, trials: tries, lining: out.tuck ? out.tuck.ids.length : 0, before };
                if (own) out.eye.right = { upper_lid_mm: lidEdges(r.h, R2.G, lidFrame(r.h, R2.G, mw.R, bl.R[0], R2.F.near), lift, ball).up, lower_lid_mm: lR, seat: seatR, share: sR, before: { upper_lid_mm: er.up, lower_lid_mm: er.low } };
            }
            head = r.h;
            globes = r.g;
            out.exact = true;
        } catch (ex) {
            if (!(ex instanceof FaceRefused)) throw ex;
            out.refused = ex.message;
            globes = this.globes(c);
        }
        if (due(1)) yield;
        if (uneven && out.exact) { const shape = this._uneven ||= yield* UnevenShape.made(this); if (due(2)) yield; out.head = head; out.globes = globes; shape.add(out, uneven); if (due(1)) yield; }
        const rg = this.rigTables();
        const jl = this.joints(c);
        for (let i = 0; i < jl.length; i++) jl[i] -= rg.off[i];
        const fitHead=out.hingeHead || head;
        const J = this.regress(fitHead, jl);
        for (let i = 0; i < J.length; i++) J[i] += rg.off[i];
        rg.names.forEach((nm, i) => {
            if (nm.startsWith('lid_') || nm === 'eye_L' || nm === 'eye_R') {
                const s = nm.endsWith('L') ? 0 : 3;
                for (let a = 0; a < 3; a++) J[3 * i + a] = this.jointsBase[3 * i + a] + (globes[s + a] - g0[s + a]);
            }
        });
        const bl = [];
        for (const sd of ['L', 'R']) {
            const cj = 3 * rg.names.indexOf(`eye_${sd}`), [mu, md] = rg.bl[sd];
            bl.push(Math.atan2(fitHead[3 * mu + 1] - J[cj + 1], fitHead[3 * mu + 2] - J[cj + 2]) * 180 / Math.PI
                - Math.atan2(fitHead[3 * md + 1] - J[cj + 1], fitHead[3 * md + 2] - J[cj + 2]) * 180 / Math.PI);
        }
        out.head = head; out.globes = globes; out.joints = J; out.blink = bl;
        out.parts = {}; out.mouth = {};
        for (const nm of EYE_PARTS) { if (due(1)) yield; out.parts[nm] = this.partFollow(nm, head, nm.endsWith('L') ? globes.subarray(0, 3) : globes.subarray(3, 6)); }
        {

            const CF = CARUNCLE_FIT;
            for (const sd of ['L', 'R']) {
                const P = out.parts[`caruncle_${sd}`];
                if (!P) continue;
                const gx = sd === 'L' ? globes[0] : globes[3], s = sd === 'L' ? 1 : -1, n = P.length / 3;
                let xa = -Infinity, xn = Infinity, y0 = Infinity, y1 = -Infinity;
                for (let i = 0; i < n; i++) {
                    const x = s * (P[3 * i] - gx), y = P[3 * i + 1];
                    if (x > xa) xa = x;
                    if (x < xn) xn = x;
                    if (y < y0) y0 = y;
                    if (y > y1) y1 = y;
                }
                const w = Math.max(xa - xn, 1e-6), h = Math.max(y1 - y0, 1e-6), yc = 0.5 * (y0 + y1);
                const kx = Math.min(1, CF.WIDTH_MM / w), ky = Math.min(1, CF.HEIGHT_MM / h);
                for (let i = 0; i < n; i++) {
                    const t = (xa - s * (P[3 * i] - gx)) / w;
                    P[3 * i] = gx + s * (xa - t * w * kx);
                    P[3 * i + 1] = yc + (P[3 * i + 1] - yc) * ky;
                    P[3 * i + 2] -= CF.SINK_MM * t;
                }
            }
        }
        for (const nm of MOUTH_PARTS) { if (due(1)) yield; out.mouth[nm] = this.partMove(nm, c); }
        if (out.liningMove) { const d = out.mouth.mouth_lining, m = out.liningMove; for (let i = 0; i < d.length; i++) d[i] += m[i]; }
        if (due(1)) yield;
        if (out.tuck) {

            const D = Math.PI / 180, SK = LID_SLIDE.SKIRT_DEG, mw = this.meta.eye_pass.margin_welded, turns = (s) => s / Math.max(1e-6, 1 - s);
            out.skirt = {};
            for (const sd of ['L', 'R']) {
                const k = turns(sd === 'R' && out.eye.right ? Math.max(0, out.eye.right.share) : out.eye.right ? Math.max(0, out.eye.share) : out.eye.share);
                const G = sd === 'L' ? globes.subarray(0, 3) : globes.subarray(3, 6), F = lidFrame(head, G, mw[sd], rg.bl[sd][0], []);
                const P = out.parts[`eyering_${sd}`], n = P ? P.length / 3 : 0;
                if (!n || n % 5) continue;
                const fold = out.skirt[sd] = new Float32Array(n / 5);
                for (let c = 0; c < n; c += 5) {
                    const a = 3 * (c + 3), dx = P[a] - G[0];
                    if (!(dx > F.xA && dx < F.xB)) continue;
                    const thA = Math.atan2(P[a + 1] - G[1], P[a + 2] - G[2]);
                    const thL = lineAt(F.low, dx), gap = lineAt(F.up, dx) - thL;
                    if (!(thA < thL + 0.5 * gap)) continue;
                    const f = fold[c / 5] = lidStep(SK[0] * D, SK[1] * D, k * gap * F.fade(dx));
                    if (!(f > 0)) continue;
                    const r2 = Math.hypot(P[a + 1] - G[1], P[a + 2] - G[2]) + f * LID_SLIDE.SEAT[0], t2 = thA - f * LID_SLIDE.SEAT[1] * D;
                    P[a + 1] = G[1] + r2 * Math.sin(t2); P[a + 2] = G[2] + r2 * Math.cos(t2);
                }
                out.eye.skirt = (out.eye.skirt || 0) + fold.reduce((s, f) => s + (f > 0 ? 1 : 0), 0);
            }
        }
        return out;
    }

    partsAtC0() {
        if (!this._parts0) {
            this._parts0 = {};
            const g0 = this.globesBase;
            for (const nm of EYE_PARTS) this._parts0[nm] = this.partFollow(nm, this.headBase, nm.endsWith('L') ? g0.subarray(0, 3) : g0.subarray(3, 6));
        }
        return this._parts0;
    }

    guards(head) {
        const g = this.meta.guards;
        const planarity = (ids) => {
            const n = ids.length, oc = [0, 0, 0];
            for (const v of ids) for (let a = 0; a < 3; a++) oc[a] += head[3 * v + a] / n;
            let a00 = 0, a01 = 0, a02 = 0, a11 = 0, a12 = 0, a22 = 0;
            for (const v of ids) {
                const x = head[3 * v] - oc[0], y = head[3 * v + 1] - oc[1], z = head[3 * v + 2] - oc[2];
                a00 += x * x; a01 += x * y; a02 += x * z; a11 += y * y; a12 += y * z; a22 += z * z;
            }
            const nr = eigSym3(a00, a01, a02, a11, a12, a22).V[0];
            let lo = Infinity, hi = -Infinity, rho = 0;
            for (const v of ids) {
                const x = head[3 * v] - oc[0], y = head[3 * v + 1] - oc[1], z = head[3 * v + 2] - oc[2];
                const dv = x * nr[0] + y * nr[1] + z * nr[2];
                lo = Math.min(lo, dv); hi = Math.max(hi, dv);
                rho += Math.hypot(x - dv * nr[0], y - dv * nr[1], z - dv * nr[2]) / n;
            }
            return (hi - lo) / 2.0 / rho;
        };
        const keep = g.ear_keep_ids, rings = ['L', 'R'].map((sd) => g.ear_rings[sd]);
        let ek = 1e9;
        if (keep.length) {
            for (const r of rings) {
                for (const a of r) {
                    for (const b of keep) {
                        const d = Math.hypot(head[3 * a] - head[3 * b], head[3 * a + 1] - head[3 * b + 1], head[3 * a + 2] - head[3 * b + 2]);
                        if (d < ek) ek = d;
                    }
                }
            }
        }
        const rp = Math.max(...rings.map(planarity));
        const pp = Math.max(...Object.values(g.port_loops).map(planarity));
        let fold = 0.0;
        for (const t of g.corners) {
            const ring = t.ring, sel = t.sel, Nv = new Map(), fq = [];
            for (const q of ring) {
                const [a, b, c, d] = q.map((v) => 3 * v);
                const ux = head[c] - head[a], uy = head[c + 1] - head[a + 1], uz = head[c + 2] - head[a + 2];
                const vx = head[d] - head[b], vy = head[d + 1] - head[b + 1], vz = head[d + 2] - head[b + 2];
                const f = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
                fq.push(f);
                for (const v of q) { const n = Nv.get(v) || [0, 0, 0]; n[0] += f[0]; n[1] += f[1]; n[2] += f[2]; Nv.set(v, n); }
            }
            for (const s of sel) {
                const f = fq[s], lf = Math.hypot(f[0], f[1], f[2]) + 1e-30;
                const cn = [0, 0, 0];
                for (const v of ring[s]) { const n = Nv.get(v), l = Math.hypot(n[0], n[1], n[2]) + 1e-30; cn[0] += n[0] / l / 4; cn[1] += n[1] / l / 4; cn[2] += n[2] / l / 4; }
                const lc = Math.hypot(cn[0], cn[1], cn[2]) + 1e-30;
                const dot = (f[0] * cn[0] + f[1] * cn[1] + f[2] * cn[2]) / lf / lc;
                fold = Math.max(fold, Math.acos(clampN(dot, -1.0, 1.0)) * 180 / Math.PI);
            }
        }
        return { ear_keep_mm: { value: ek, bar: g.ear_keep_bar_mm, ok: ek >= g.ear_keep_bar_mm },
            ear_ring_planarity: { value: rp, bar: g.planarity_bar, ok: rp <= g.planarity_bar },
            port_planarity: { value: pp, bar: g.planarity_bar, ok: pp <= g.planarity_bar, advisory: true },
            corner_fold_deg: { value: fold, bar: g.corner_fold_bar_deg, ok: fold < g.corner_fold_bar_deg } };
    }
}

const FOLD_DEG = [4.0, 16.0], DEAD_DEG = 0.25, BLINK_SHARE = 0.86, BLINK_PUSH = [0.85, 0.15];
const WHOLE = Float64Array.of(1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0);
export const BLINK_CONTROLS = [['eyeBlinkLeft', 'L'], ['eyeBlinkRight', 'R']];

const LID_HINGE = { CORE: 0.9, REACH_MM: 8.0, BIN_MM: 2.0, ABOVE_MM: 0.2, END_MM: 4.5, UNFOLD: 10, RELAX: 0.5, GROOVE_MM: [1.5, 4.0], CREASE_MM: 2.5, BAR: 0.02, NEAR_MM: 45.0 };

export function weldIds(V, n, q) {
    let size = 64; while (size < 2 * n) size *= 2;
    const wid = new Int32Array(n), slot = new Int32Array(size), K = new Float64Array(3 * n), last = size - 1;
    let nw = 0;
    for (let i = 0; i < n; i++) {
        const a = Math.round(V[3 * i] * q), b = Math.round(V[3 * i + 1] * q), c = Math.round(V[3 * i + 2] * q);
        let h = Math.imul(a | 0, 73856093) ^ Math.imul(b | 0, 19349663) ^ Math.imul(c | 0, 83492791);
        h = Math.imul(h ^ (h >>> 15), 0x2C1B3C6D);
        let s = (h ^ (h >>> 13)) & last, id;
        while ((id = slot[s] - 1) >= 0 && !(K[3 * id] === a && K[3 * id + 1] === b && K[3 * id + 2] === c)) s = (s + 1) & last;
        if (id < 0) { id = nw++; slot[s] = nw; K[3 * id] = a; K[3 * id + 1] = b; K[3 * id + 2] = c; }
        wid[i] = id;
    }
    return { wid, nw };
}

export function netOf(F, wid, nw) {
    const at = new Int32Array(nw + 1), vAt = new Int32Array(nw + 1), n = wid.length;
    for (let k = 0; k < F.length; k++) at[wid[F[k]] + 1]++;
    for (let i = 0; i < n; i++) vAt[wid[i] + 1]++;
    for (let w = 0; w < nw; w++) { at[w + 1] += at[w]; vAt[w + 1] += vAt[w]; }
    const tri = new Int32Array(F.length), vOf = new Int32Array(n), fill = Int32Array.from(at.subarray(0, nw)), vFill = Int32Array.from(vAt.subarray(0, nw));
    for (let t = 0; t < F.length; t += 3) for (let c = 0; c < 3; c++) tri[fill[wid[F[t + c]]]++] = t;
    for (let i = 0; i < n; i++) vOf[vFill[wid[i]]++] = i;
    return { F, wid, nw, at, tri, vAt, vOf };
}

export function touchedBy(net, ids, mark) {
    const { F, wid, at, tri } = net, out = [];
    for (let k = 0; k < ids.length; k++) { const w = wid[ids[k]]; if (!mark[w]) { mark[w] = 1; out.push(w); } }
    for (let q = 0, n = out.length; q < n; q++) for (let e = at[out[q]]; e < at[out[q] + 1]; e++) for (let c = 0; c < 3; c++) { const u = wid[F[tri[e] + c]]; if (!mark[u]) { mark[u] = 1; out.push(u); } }
    for (const w of out) mark[w] = 0;
    return out;
}

export function normalsAt(net, V, places, acc) {
    const { F, at, tri } = net;
    for (let q = 0; q < places.length; q++) {
        const w = places[q];
        let x = 0, y = 0, z = 0;
        for (let e = at[w]; e < at[w + 1]; e++) {
            const t = tri[e], a = 3 * F[t], b = 3 * F[t + 1], c = 3 * F[t + 2];
            const ux = V[b] - V[a], uy = V[b + 1] - V[a + 1], uz = V[b + 2] - V[a + 2], vx = V[c] - V[a], vy = V[c + 1] - V[a + 1], vz = V[c + 2] - V[a + 2];
            x += uy * vz - uz * vy; y += uz * vx - ux * vz; z += ux * vy - uy * vx;
        }
        const l = Math.max(Math.hypot(x, y, z), 1e-30);
        acc[3 * w] = x / l; acc[3 * w + 1] = y / l; acc[3 * w + 2] = z / l;
    }
    return acc;
}

export function surfaceNormals(V, F, wid, nw, out, acc) {
    acc.fill(0);
    for (let t = 0, nt = F.length / 3; t < nt; t++) {
        const i0 = F[3 * t], i1 = F[3 * t + 1], i2 = F[3 * t + 2], a = 3 * i0, b = 3 * i1, c = 3 * i2;
        const ux = V[b] - V[a], uy = V[b + 1] - V[a + 1], uz = V[b + 2] - V[a + 2];
        const vx = V[c] - V[a], vy = V[c + 1] - V[a + 1], vz = V[c + 2] - V[a + 2];
        const fx = uy * vz - uz * vy, fy = uz * vx - ux * vz, fz = ux * vy - uy * vx;
        const w0 = 3 * wid[i0], w1 = 3 * wid[i1], w2 = 3 * wid[i2];
        acc[w0] += fx; acc[w0 + 1] += fy; acc[w0 + 2] += fz;
        acc[w1] += fx; acc[w1 + 1] += fy; acc[w1 + 2] += fz;
        acc[w2] += fx; acc[w2 + 1] += fy; acc[w2 + 2] += fz;
    }
    for (let w = 0; w < nw; w++) {
        const l = Math.max(Math.hypot(acc[3 * w], acc[3 * w + 1], acc[3 * w + 2]), 1e-30);
        acc[3 * w] /= l; acc[3 * w + 1] /= l; acc[3 * w + 2] /= l;
    }
    for (let i = 0, n = wid.length; i < n; i++) { const w = 3 * wid[i]; out[3 * i] = acc[w]; out[3 * i + 1] = acc[w + 1]; out[3 * i + 2] = acc[w + 2]; }
    return out;
}

function turnInto(out, o, ax, ay, az, bx, by, bz, x, y, z) {
    const vx = ay * bz - az * by, vy = az * bx - ax * bz, vz = ax * by - ay * bx;
    const f = 1.0 / Math.max(1.0 + ax * bx + ay * by + az * bz, 1e-9);
    const c1x = vy * z - vz * y, c1y = vz * x - vx * z, c1z = vx * y - vy * x;
    const c2x = vy * c1z - vz * c1y, c2y = vz * c1x - vx * c1z, c2z = vx * c1y - vy * c1x;
    const rx = x + c1x + f * c2x, ry = y + c1y + f * c2y, rz = z + c1z + f * c2z;
    const l = Math.max(Math.hypot(rx, ry, rz), 1e-30);
    out[o] = rx / l; out[o + 1] = ry / l; out[o + 2] = rz / l;
}
export class Lids {
    constructor(...of) { if (of.length) through(this.build(...of)); }

    * build(V0, F, J, Wt, names) {
        const n = this.n = V0.length / 3;
        this.F = F; this.J = J; this.names = names;
        this.W = new Float64Array(4 * n);
        for (let i = 0; i < n; i++) {
            const s = Math.max(Wt[4 * i] + Wt[4 * i + 1] + Wt[4 * i + 2] + Wt[4 * i + 3], 1e-30);
            for (let c = 0; c < 4; c++) this.W[4 * i + c] = Wt[4 * i + c] / s;
        }
        const w = weldIds(V0, n, 1e3);
        this.wid = w.wid; this.nw = w.nw;
        if (due(9)) yield;

        const seen = new Set(), E = [];
        for (let t = 0, nt = F.length / 3; t < nt; t++) {
            for (let e = 0; e < 3; e++) {
                let a = this.wid[F[3 * t + e]], b = this.wid[F[3 * t + (e + 1) % 3]];
                if (a > b) [a, b] = [b, a];
                const k = a * this.nw + b;
                if (!seen.has(k)) { seen.add(k); E.push(a, b); }
            }
        }
        if (due(4)) yield;
        this.E = Int32Array.from(E);
        this.deg = new Float64Array(this.nw);
        for (let k = 0; k < this.E.length; k++) this.deg[this.E[k]] += 1;
        this._acc = new Float64Array(3 * this.nw);
        this.Ns0 = surfaceNormals(V0, F, this.wid, this.nw, new Float64Array(3 * n), this._acc);

        if (due(4)) yield;
        this.net = netOf(F, this.wid, this.nw);
        if (due(3)) yield;
        this.eAt = new Int32Array(this.nw + 1);
        for (let k = 0; k < this.E.length; k++) this.eAt[this.E[k] + 1]++;
        for (let w = 0; w < this.nw; w++) this.eAt[w + 1] += this.eAt[w];
        this.eOf = new Int32Array(this.E.length);
        const fill = Int32Array.from(this.eAt.subarray(0, this.nw));
        for (let k = 0; k < this.E.length; k += 2) { const a = this.E[k], b = this.E[k + 1]; this.eOf[fill[a]++] = b; this.eOf[fill[b]++] = a; }
        this.last = Int32Array.from({ length: this.nw }, (_, w) => this.net.vOf[this.net.vAt[w + 1] - 1]);
        this.mark = new Uint8Array(this.nw);
        this.moves = new Uint8Array(n);
        this._mw = new Float64Array(this.nw); this._mask = new Float64Array(this.nw); this._ps = new Float64Array(3 * this.nw);
        this._w = new Map(); this._sides = {};
    }

    of(skinIndex) {
        return Object.assign(Object.create(this), { J: skinIndex.array, joints: skinIndex, since: skinIndex.version });
    }

    carry(V, N0, out = new Float64Array(3 * this.n), Ns = new Float64Array(3 * this.n)) {
        const A = this.Ns0;
        surfaceNormals(V, this.F, this.wid, this.nw, Ns, this._acc);
        for (let i = 0, o = 0; i < this.n; i++, o += 3) {
            const l = Math.max(Math.hypot(N0[o], N0[o + 1], N0[o + 2]), 1e-30);
            turnInto(out, o, A[o], A[o + 1], A[o + 2], Ns[o], Ns[o + 1], Ns[o + 2], N0[o] / l, N0[o + 1] / l, N0[o + 2] / l);
        }
        return out;
    }

    jointWeight(name) {
        if (this.joints && this.joints.version !== this.since) { this.since = this.joints.version; this._w = new Map(); this._sides = {}; }
        const had = this._w.get(name);
        if (had) return had;
        const k = this.names.indexOf(name), k2 = this.twin?.get(k) ?? k, w = new Float64Array(this.n);
        for (let i = 0; i < this.n; i++) for (let c = 0; c < 4; c++) if (this.J[4 * i + c] === k || this.J[4 * i + c] === k2) w[i] += this.W[4 * i + c];
        this._w.set(name, w);
        return w;
    }

    side(side) {
        const wU = this.jointWeight(`lid_upper_${side}`), wL = this.jointWeight(`lid_lower_${side}`), wE = this.jointWeight(`eye_${side}`), had = this._sides[side];
        if (had) return had;
        const { n, nw, wid, E } = this, H = LID_HINGE || { BAR: 0.02, CORE: 0.9 }, ids = [], slot = new Int32Array(n).fill(-1), wu = new Float64Array(nw), bar = new Uint8Array(nw), core = [], free = [];
        for (let i = 0; i < n; i++) {
            const w = wid[i];
            if (wU[i] !== 0 || wL[i] !== 0) { slot[i] = ids.length; ids.push(i); }
            if (wU[i] > wu[w]) wu[w] = wU[i];
            if (wL[i] > H.BAR || wE[i] > H.BAR) bar[w] = 1;
        }
        for (let w = 0; w < nw; w++) if (!bar[w] && wu[w] >= H.CORE) core.push(w);
        for (let k = 0; k < E.length; k += 2) if (!bar[E[k]] && !bar[E[k + 1]]) free.push(k);
        return (this._sides[side] = { wU, wL, wE, ids: Int32Array.from(ids), slot, bar, core, free: Int32Array.from(free) });
    }

    blinkSurface(V, side, pivots, blinkDeg, fraction) {
        const { wU, wL, ids, slot } = this.side(side), m = ids.length, A = new Float64Array(12 * m);
        for (let i = 0; i < m; i++) { A[12 * i] = 1; A[12 * i + 5] = 1; A[12 * i + 10] = 1; }
        for (const [nm, ang, push, w] of [[`lid_upper_${side}`, BLINK_SHARE * blinkDeg, BLINK_PUSH[0], wU],
            [`lid_lower_${side}`, -(1.0 - BLINK_SHARE) * blinkDeg, BLINK_PUSH[1], wL]]) {
            const p = pivots[nm], a = ang * fraction * Math.PI / 180, c = Math.cos(a), s = Math.sin(a);

            const M = [1, 0, 0, 0, 0, c, -s, p[1] - (c * p[1] - s * p[2]), 0, s, c, p[2] - (s * p[1] + c * p[2]) + push * fraction];
            const I = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0];
            for (let i = 0; i < m; i++) {
                const q = w[ids[i]];
                if (q === 0) continue;
                for (let k = 0; k < 12; k++) A[12 * i + k] += q * (M[k] - I[k]);
            }
        }
        const Vb = V.slice();
        for (let i = 0; i < m; i++) {
            const o = 12 * i, q = 3 * ids[i], x = V[q], y = V[q + 1], z = V[q + 2];
            Vb[q] = A[o] * x + A[o + 1] * y + A[o + 2] * z + A[o + 3];
            Vb[q + 1] = A[o + 4] * x + A[o + 5] * y + A[o + 6] * z + A[o + 7];
            Vb[q + 2] = A[o + 8] * x + A[o + 9] * y + A[o + 10] * z + A[o + 11];
        }

        return {A,Vb,slot,ids};
    }

    medial(V,side,pivots,blinkDeg,out) {
        const eye=pivots['eye_'+side];
        if(!eye)return;
        const {A,Vb,ids}=this.blinkSurface(V,side,pivots,blinkDeg,.53);
        const sign=side==='L'?-1:1;

        for(let j=0;j<ids.length;j++){
            const k=3*ids[j], o=12*j;
            const u=sign*(V[k]-eye[0]), y=Math.abs(V[k+1]-eye[1]), z=V[k+2]-eye[2];
            if(u<=8 || u>=19 || z<=3 || z>=13 || y>=10)continue;
            const m=lidStep(8,11,u)*(1-lidStep(15,19,u))*lidStep(3,5,z)*
                    (1-lidStep(9,13,z))*(1-lidStep(5,10,y))*.00095;
            const d=solveSmall([[A[o],A[o+1],A[o+2]],[A[o+4],A[o+5],A[o+6]],
                       [A[o+8],A[o+9],A[o+10]]],[V[k]-Vb[k],V[k+1]-Vb[k+1],V[k+2]-Vb[k+2]]);
            for(let a=0;a<3;a++)out[k+a]=m*d[a];
        }
    }

    seal(V,side,pivots,blinkDeg,medial,out,shut=null) {
        const eye=pivots['eye_'+side];
        if(!eye)return;
        const {A:turns,Vb,slot}=shut||this.blinkSurface(V,side,pivots,blinkDeg,1);
        const upper=this.jointWeight('lid_upper_'+side), sign=side==='L'?1:-1;
        const S=lidStep;
        for(let k=0;k<V.length;k+=3) {
            const x=(V[k]-eye[0])*sign, y=V[k+1]-eye[1], z=V[k+2]-eye[2];
            if(x<-20 || x>6 || Math.abs(y)>15 || z<0 || z>20)continue;
            const hangs=slot[k/3]>=0, A=hangs?turns:WHOLE, o=hangs?12*slot[k/3]:0;
            const back=S(-11.7,-8.6,x)*(1-S(-6,5,x))*S(.21,.93,upper[k/3])*
                      S(1,5,z)*(1-S(4.5,10,y));
            const dz=1.57*back;
            const matrix=[[A[o],A[o+1],A[o+2]],[A[o+4],A[o+5],A[o+6]],
                      [A[o+8],A[o+9],A[o+10]]];
            const xyz=matrix.map((r,i)=>Vb[k+i]-eye[i]+1300*(r[0]*medial[k]+r[1]*medial[k+1]+r[2]*medial[k+2]));
            const u=xyz[0]*sign, h=xyz[1]+2.65, d=xyz[2]+dz;
            const nasal=S(-19,-14,u)*(1-S(-11.6,-8.55,u))*S(.7,4,d)*
                       (1-S(10,13,d))*(1-S(1.5,6,Math.abs(h)));
            if(nasal===0 && dz===0)continue;
            const delta=solveSmall(matrix,[0,-.80*nasal*h,dz]);
            for(let i=0;i<3;i++)out[k+i]=.001*delta[i];
        }
    }

    shade(V, N, side, pivots, blinkDeg, Ns, normal, position) {
        const F = this.F, wid = this.wid, nw = this.nw, { vAt, vOf } = this.net, moves = this.moves, acc = this._acc;

        const shut = this.blinkSurface(V, side, pivots, blinkDeg, 1), { A, slot, ids } = shut, Vb = shut.Vb.slice();

        position?.fill(0);
        const hinge = LID_HINGE ? this.hinge(V, side, pivots, BLINK_SHARE * blinkDeg, A, slot, Vb, position) : null;
        const all = hinge ? [...ids, ...hinge.ids] : [...ids];
        for (const i of all) moves[i] = 1;
        const places = touchedBy(this.net, all, this.mark);
        normalsAt(this.net, Vb, places, acc);

        const fw = new Uint8Array(nw);
        for (let t = 0; t < F.length; t += 3) {
            const i0 = F[t], i1 = F[t + 1], i2 = F[t + 2], a = 3 * i0, b = 3 * i1, c = 3 * i2;
            let ux = V[b] - V[a], uy = V[b + 1] - V[a + 1], uz = V[b + 2] - V[a + 2], vx = V[c] - V[a], vy = V[c + 1] - V[a + 1], vz = V[c + 2] - V[a + 2];
            const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx;
            let dot = 0;
            if (!(moves[i0] | moves[i1] | moves[i2])) dot = x * x + y * y + z * z;
            else {
                ux = Vb[b] - Vb[a]; uy = Vb[b + 1] - Vb[a + 1]; uz = Vb[b + 2] - Vb[a + 2]; vx = Vb[c] - Vb[a]; vy = Vb[c + 1] - Vb[a + 1]; vz = Vb[c + 2] - Vb[a + 2];
                const s0 = slot[i0], s1 = slot[i1], s2 = slot[i2], A0 = s0 < 0 ? WHOLE : A, A1 = s1 < 0 ? WHOLE : A, A2 = s2 < 0 ? WHOLE : A, o0 = s0 < 0 ? 0 : 12 * s0, o1 = s1 < 0 ? 0 : 12 * s1, o2 = s2 < 0 ? 0 : 12 * s2;
                for (let r = 0; r < 12; r += 4) {
                    const m = (A0[o0 + r] + A1[o1 + r] + A2[o2 + r]) / 3.0 * x + (A0[o0 + r + 1] + A1[o1 + r + 1] + A2[o2 + r + 1]) / 3.0 * y + (A0[o0 + r + 2] + A1[o1 + r + 2] + A2[o2 + r + 2]) / 3.0 * z;
                    dot += m * (r === 0 ? uy * vz - uz * vy : r === 4 ? uz * vx - ux * vz : ux * vy - uy * vx);
                }
            }
            if (dot <= 0.0) { fw[wid[i0]] = 1; fw[wid[i1]] = 1; fw[wid[i2]] = 1; }
        }
        for (const i of all) moves[i] = 0;
        const { eAt, eOf } = this, grow = (src) => {
            const dst = src.slice();
            for (let w = 0; w < nw; w++) if (src[w]) for (let e = eAt[w]; e < eAt[w + 1]; e++) dst[eOf[e]] = 1;
            return dst;
        };
        const fw2 = grow(fw), fw3 = grow(fw2);
        normal?.fill(0);
        const globe=pivots['eye_'+side], upper=this.jointWeight('lid_upper_'+side), mw = this._mw, want = new Float64Array(3);
        const sign=side==='L'?1:-1;
        for (const w of places) for (let q = vAt[w]; q < vAt[w + 1]; q++) {
            const i = vOf[q], o = 3 * i, s0 = slot[i], M = s0 < 0 ? WHOLE : A, r = s0 < 0 ? 0 : 12 * s0;
            const l0 = Math.max(Math.hypot(N[o], N[o + 1], N[o + 2]), 1e-30), x0 = N[o] / l0, y0 = N[o + 1] / l0, z0 = N[o + 2] / l0;
            let lx = M[r] * x0 + M[r + 1] * y0 + M[r + 2] * z0, ly = M[r + 4] * x0 + M[r + 5] * y0 + M[r + 6] * z0, lz = M[r + 8] * x0 + M[r + 9] * y0 + M[r + 10] * z0;
            const ll = Math.max(Math.hypot(lx, ly, lz), 1e-30); lx /= ll; ly /= ll; lz /= ll;
            if (fw2[w]) { want[0] = lx; want[1] = ly; want[2] = lz; }
            else {
                turnInto(want, 0, Ns[o], Ns[o + 1], Ns[o + 2], acc[3 * w], acc[3 * w + 1], acc[3 * w + 2], x0, y0, z0);
                if (fw3[w]) {
                    const x = lx + want[0], y = ly + want[1], z = lz + want[2], l = Math.max(Math.hypot(x, y, z), 1e-30);
                    want[0] = x / l; want[1] = y / l; want[2] = z / l;
                }
            }

            if(upper[i]>.015 && globe){
                const x=Vb[o]-globe[0], y=Vb[o+1]-globe[1], z=Vb[o+2]-globe[2];
                const radius=Math.max(1,Math.hypot(x,y,z));
                const nx=x/radius,ny=y/radius,nz=z/radius;
                const dot=nx*want[0]+ny*want[1]+nz*want[2];
                const weight=lidStep(.015,.38,upper[i])*lidStep(3.0,8.,z)*
                    (1.-lidStep(15.4,19.,radius))*lidStep(-14.,-10.5,x*sign)*
                    (1.-lidStep(5.,10.,x*sign))*(1.-lidStep(.43,.86,dot))*.78;
                if(weight>0){
                    const a=want[0]*(1-weight)+nx*weight;
                    const b=want[1]*(1-weight)+ny*weight;
                    const c=want[2]*(1-weight)+nz*weight;
                    const l=Math.max(Math.hypot(a,b,c),1.e-8);
                    want[0]=a/l; want[1]=b/l; want[2]=c/l;
                }
            }
            const turn = Math.acos(clampN(lx * want[0] + ly * want[1] + lz * want[2], -1, 1)) * 180 / Math.PI;

            let mk = clampN((turn - FOLD_DEG[0]) / (FOLD_DEG[1] - FOLD_DEG[0]), 0.0, 1.0);
            mk = mk * mk * (3.0 - 2.0 * mk);
            if (mk > mw[w]) mw[w] = mk;
            if (turn < DEAD_DEG || !normal) continue;

            const s = solveSmall([[M[r], M[r + 1], M[r + 2]], [M[r + 4], M[r + 5], M[r + 6]], [M[r + 8], M[r + 9], M[r + 10]]],
                [want[0], want[1], want[2]]);
            const l = Math.max(Math.hypot(s[0], s[1], s[2]), 1e-30);
            normal[o] = s[0] / l - x0; normal[o + 1] = s[1] / l - y0; normal[o + 2] = s[2] / l - z0;
        }
        const mask = this._mask;
        for (let w = 0; w < nw; w++) {
            let nb = 0;
            for (let e = eAt[w]; e < eAt[w + 1]; e++) nb += mw[eOf[e]];
            mask[w] = 0.5 * mw[w] + 0.5 * nb / Math.max(this.deg[w], 1.0);
        }
        for (const w of places) mw[w] = 0;
        if (hinge) for (const [w, f] of hinge.fade) if (f > mask[w]) mask[w] = f;
        return { mask, shut };
    }

    hinge(V, side, pivots, turnDeg, A, slot, Vb, position) {
        const H = LID_HINGE, { nw, E, last, eAt, eOf } = this, { vAt, vOf } = this.net;
        const { wU, bar, core, free } = this.side(side);
        const p = pivots[`lid_upper_${side}`], th = turnDeg * Math.PI / 180;

        const X = (w) => V[3 * last[w]], Y = (w) => V[3 * last[w] + 1], Z = (w) => V[3 * last[w] + 2];

        const d = new Float64Array(nw).fill(Infinity), near = [], reached = [...core];
        for (const w of core) d[w] = 0;
        if (!core.length) return { ids: [], fade: [] };
        const far2 = H.NEAR_MM * H.NEAR_MM, close = new Uint8Array(nw);
        for (let w = 0; w < nw; w++) if ((X(w) - p[0]) ** 2 + (Y(w) - p[1]) ** 2 + (Z(w) - p[2]) ** 2 < far2) close[w] = 1;
        for (let j = 0; j < free.length; j++) if (close[E[free[j]]] && close[E[free[j] + 1]]) near.push(free[j]);
        const long = new Float64Array(near.length).fill(-1);
        for (let pass = 0; pass < 64; pass++) {
            let changed = false;
            for (let j = 0; j < near.length; j++) {
                const a = E[near[j]], b = E[near[j] + 1], da = d[a], db = d[b];
                if (da === Infinity && db === Infinity) continue;
                let l = long[j];
                if (l < 0) l = long[j] = Math.hypot(X(a) - X(b), Y(a) - Y(b), Z(a) - Z(b));
                if (da + l < db - 1e-9) { if (db === Infinity) reached.push(b); d[b] = da + l; changed = true; }
                else if (db + l < da - 1e-9) { if (da === Infinity) reached.push(a); d[a] = db + l; changed = true; }
            }
            if (!changed) break;
        }

        const elev = (y, z) => Math.atan2(y - p[1], z - p[2]);
        let xa = Infinity, xb = -Infinity;
        for (const w of reached) if (d[w] === 0) { if (X(w) < xa) xa = X(w); if (X(w) > xb) xb = X(w); }
        const NBIN = Math.max(2, Math.ceil((xb - xa) / H.BIN_MM)), top = new Float64Array(NBIN).fill(-Infinity);
        for (const w of reached) {
            if (d[w] !== 0) continue;
            const b = Math.min(NBIN - 1, Math.floor((X(w) - xa) / (xb - xa + 1e-9) * NBIN)), e = elev(Y(w), Z(w));
            if (e > top[b]) top[b] = e;
        }
        for (let b = 0; b < NBIN; b++) if (top[b] === -Infinity) top[b] = b ? top[b - 1] : 0;
        for (let pass = 0; pass < 2; pass++) {
            let prev = top[0];
            for (let b = 0; b < NBIN; b++) { const c = top[b], nx = b + 1 < NBIN ? top[b + 1] : c; top[b] = 0.25 * prev + 0.5 * c + 0.25 * nx; prev = c; }
        }
        const upOf = (x, y, z) => {
            const u = Math.min(NBIN - 1.001, Math.max(0, (x - xa) / (xb - xa + 1e-9) * NBIN - 0.5)), i0 = Math.floor(u), t = u - i0;
            const edge = top[i0] * (1 - t) + top[Math.min(NBIN - 1, i0 + 1)] * t;
            return (elev(y, z) - edge) * Math.hypot(y - p[1], z - p[2]);
        };
        const along = (x, y, z) => lidStep(0, H.ABOVE_MM, upOf(x, y, z));

        const reachAt = (x) => H.REACH_MM * lidStep(xa, xa + H.END_MM, x) * (1.0 - lidStep(xb - H.END_MM, xb, x));

        const Ps = this._ps, put = (w) => { Ps[3 * w] = X(w); Ps[3 * w + 1] = Y(w); Ps[3 * w + 2] = Z(w); };
        const lid = reached.filter((w) => d[w] < H.REACH_MM), band = lid.filter((w) => d[w] > 0);
        for (const w of lid) put(w);
        if (H.UNFOLD > 0) {

            for (const w of band) for (let e = eAt[w]; e < eAt[w + 1]; e++) put(eOf[e]);
            const mean = new Float64Array(3 * band.length);
            for (let it = 0; it < H.UNFOLD; it++) {
                for (let j = 0; j < band.length; j++) {
                    const w = band[j], a = eAt[w], b = eAt[w + 1];
                    let x = 0, y = 0, z = 0;
                    for (let e = a; e < b; e++) { const q = 3 * eOf[e]; x += Ps[q]; y += Ps[q + 1]; z += Ps[q + 2]; }
                    mean[3 * j] = x / (b - a); mean[3 * j + 1] = y / (b - a); mean[3 * j + 2] = z / (b - a);
                }
                for (let j = 0; j < band.length; j++) for (let c = 0; c < 3; c++) { const q = 3 * band[j] + c; Ps[q] += H.RELAX * (mean[3 * j + c] - Ps[q]); }
            }
        }

        const fade = [], ids = [], gain = 0.25;
        for (const w of lid) fade.push([w, d[w] > 0 ? 1.0 - lidStep(0.5 * H.REACH_MM, H.REACH_MM, d[w]) : 1.0 - lidStep(0.5 * H.CREASE_MM, H.CREASE_MM, -upOf(X(w), Y(w), Z(w)))]);
        for (const w of lid) for (let e = vAt[w]; e < vAt[w + 1]; e++) {
            const i = vOf[e], o = 3 * i, reach = reachAt(V[o]), t = reach > 0 ? d[w] / reach : 1.0;
            const f = t < 1.0 ? along(V[o], V[o + 1], V[o + 2]) * (1.0 - t * t * (3.0 - 2.0 * t)) : 0.0;
            const hinged = f > wU[i] + 1e-4;
            const u = Math.max(hinged ? f : 0.0, d[w] > 0 ? 1.0 - lidStep(H.GROOVE_MM[0], H.GROOVE_MM[1], d[w]) : 0.0);
            if (!(u > 0)) continue;

            const ux = V[o] + u * (Ps[3 * w] - X(w)), uy = V[o + 1] + u * (Ps[3 * w + 1] - Y(w)), uz = V[o + 2] + u * (Ps[3 * w + 2] - Z(w));
            const s0 = slot[i], M = s0 < 0 ? WHOLE : A, r = s0 < 0 ? 0 : 12 * s0, was = [Vb[o], Vb[o + 1], Vb[o + 2]];
            let m, to;
            if (!hinged) {

                m = [ux - V[o], uy - V[o + 1], uz - V[o + 2]];
                to = [M[r] * ux + M[r + 1] * uy + M[r + 2] * uz + M[r + 3], M[r + 4] * ux + M[r + 5] * uy + M[r + 6] * uz + M[r + 7], M[r + 8] * ux + M[r + 9] * uy + M[r + 10] * uz + M[r + 11]];
            } else {

                const a = f * th, c = Math.cos(a), s = Math.sin(a), y = uy - p[1], z = uz - p[2];
                to = [ux, p[1] + c * y - s * z, p[2] + s * y + c * z + f * BLINK_PUSH[0]];

                m = solveSmall([[M[r], M[r + 1], M[r + 2]], [M[r + 4], M[r + 5], M[r + 6]], [M[r + 8], M[r + 9], M[r + 10]]],
                    [to[0] - was[0], to[1] - was[1], to[2] - was[2]]);
            }

            for (let c = 0; c < 3; c++) { if (position) position[o + c] = m[c] * gain * 1e-3; Vb[o + c] = was[c] + gain * (to[c] - was[c]); }
            ids.push(i);
        }
        return { ids, fade };
    }
}

export const ROLL_SIGMA = 0.8;
export function rollFace(H, mean, seed, maxTries = 24, salt = 0) {
    for (let k = 0; k < maxTries; k++) {
        const g = gaussians(Math.imul((seed | 0) + 1, 0x9E3779B1) ^ Math.imul(k + 1, 0x85EBCA77) ^ salt, H.K);
        const c = new Float64Array(H.K);
        for (let i = 0; i < H.K; i++) c[i] = mean[i] + ROLL_SIGMA * g[i];
        const ev = H.evaluate(c);
        if (ev.refused) continue;
        const gd = H.guards(ev.head);
        if (!gd.ear_keep_mm.ok || !gd.ear_ring_planarity.ok || !gd.corner_fold_deg.ok) continue;
        return { c, tries: k + 1, ev, guards: gd };
    }
    throw new FaceRefused(`no face from seed ${seed} in ${maxTries} draws (the lid rule or a guard refused each)`);
}

const BASES = { body: new Map(), head: new Map(), mean: new Map() };
const readJson = (p) => JSON.parse(Deno.readTextFileSync(p)), rowsOfBase = (p) => p.replace(/\.json$/, '.bin');

function* basesSteps(sex, face) {
    for (const [have, slot, basis] of [[BASES.body, IDENTITY_SLOTS.body, bodyBasis], ...(face ? [[BASES.head, IDENTITY_SLOTS.head, headBasis]] : [])]) if (!have.has(sex)) try { yield* fileSteps(rowsOfBase(slot(sex))); if (due(9)) yield; const B = basis(sex); if (due(9)) yield; B.eyeTables?.(); if (due(9)) yield; if (B.eyeTables) FACE_SOLVER?.ready?.(sex); if (due(9)) yield; } catch (_) {             }
}
export function bodyBasis(sex) {
    if (!BASES.body.has(sex)) {
        const p = IDENTITY_SLOTS.body(sex);
        BASES.body.set(sex, new BodyBasis(readJson(p), fileBytes(rowsOfBase(p))));
    }
    return BASES.body.get(sex);
}
export function headBasis(sex) {
    if (!BASES.head.has(sex)) {
        const p = IDENTITY_SLOTS.head(sex);
        BASES.head.set(sex, new HeadBasis(readJson(p), fileBytes(rowsOfBase(p))));
    }
    return BASES.head.get(sex);
}

function faceMean(sex) {
    if (!BASES.mean.has(sex)) {
        let mu = null;
        try {
            const F = readJson(IDENTITY_SLOTS.faces(sex));
            for (const f of F.rows?.anchors || []) if (String(f.name).startsWith('gnm_sampler_mixture_mean')) mu = Float64Array.from(f.c);
        } catch (_) { mu = null; }
        BASES.mean.set(sex, mu);
    }
    return BASES.mean.get(sex) || headBasis(sex).c0;
}

export function rollFor(sex, seed) { return rollFace(headBasis(sex), faceMean(sex), seed | 0, 24, sex === 'M' ? 0x5bd1e995 : 0); }

let FACE_SOLVER = null, solverTried = false, solverComing = null;
export function plugFaceSolver(solver) { FACE_SOLVER = solver || null; solverTried = true; return FACE_SOLVER; }
const faceSolver = () => (solverComing ??= readFaceSolver());
async function readFaceSolver() {
    let found = null;
    try {
        const url = new URL('./human_face_solver.js', import.meta.url);
        if (typeof Deno !== 'undefined' && url.protocol === 'file:') {
            Deno.statSync(url);
            const m = await import(url.href);
            if (m.coeffs || m.coupling) { found = { coeffs: m.coeffs, coupling: m.coupling, ready: m.solver }; console.log('[human identity] face solver read: runtime/human_face_solver.js'); }
        }
    } catch (_) {                                                           }
    if (!solverTried) { FACE_SOLVER = found; solverTried = true; }
    return FACE_SOLVER;
}

const SKIN_NAMES = ['skin_BODY', 'skin_HEAD'];

const GARMENTS_FOLLOW = true;
const copyOf = (a) => a.slice();
const isPlain = (at) => !!at && !at.isInterleavedBufferAttribute && at.array instanceof Float32Array;
function geoRec(mesh) {
    const g = mesh.geometry, pos = g.attributes.position;
    if (!isPlain(pos)) throw new Error(`[human identity] ${mesh.name}: its positions are not a plain float32 buffer`);
    const nrm = isPlain(g.attributes.normal) ? g.attributes.normal : null, tan = isPlain(g.attributes.tangent) ? g.attributes.tangent : null;
    return { mesh, geo: g, n: pos.count, pos, pos0: copyOf(pos.array), nrm, nrm0: nrm ? copyOf(nrm.array) : null,
        tan, tan0: tan ? copyOf(tan.array) : null, moved: false };
}
function dropBounds(g) { g.boundingBox = null; g.boundingSphere = null; }

function makeState(api, ctx) {
    const THREE = globalThis.THREE;
    const vscene = ctx.vrm.scene, json = ctx.gltf.parser.json, assoc = ctx.gltf.parser.associations;
    const st = { api, ctx, sex: ctx.sex, cur: { body: {}, face: null }, bodyKey: '{}', faceKey: 'c0', bodyEv: null, faceEv: null,
        rolls: new Map(), info: null, lids: null, coats: null, sockets: null, ctrl0: null };
    const meshes = new Map();
    vscene.traverse((o) => {
        if (o.isMesh && !o.userData?.bestiaryCoat && !/_ao_share$/.test(o.name) && !meshes.has(o.name)) meshes.set(o.name, o);
    });
    st.meshes = meshes;
    st.rec = new Map();
    st.recOf = (name) => {
        if (!st.rec.has(name)) { const m = meshes.get(name); if (!m) return null; st.rec.set(name, geoRec(m)); }
        return st.rec.get(name);
    };

    const sk = api.skeleton;
    if (!sk) throw new Error('[human identity] the person has no skinned body');
    const nj = sk.bones.length;
    const J0 = new Float64Array(3 * nj), names = sk.bones.map((b) => b.name), at = new Map(sk.bones.map((b, i) => [b, i]));

    st.turned = [];
    for (let j = 0; j < nj; j++) {
        const e = sk.boneInverses[j].elements;
        if (Math.abs(e[0] - 1) + Math.abs(e[5] - 1) + Math.abs(e[10] - 1) + Math.abs(e[1]) + Math.abs(e[2]) + Math.abs(e[4])
            + Math.abs(e[6]) + Math.abs(e[8]) + Math.abs(e[9]) > 1e-5) {
            st.turned.push(j);

            J0[3 * j] = -(e[0] * e[12] + e[1] * e[13] + e[2] * e[14]);
            J0[3 * j + 1] = -(e[4] * e[12] + e[5] * e[13] + e[6] * e[14]);
            J0[3 * j + 2] = -(e[8] * e[12] + e[9] * e[13] + e[10] * e[14]);
            continue;
        }
        J0[3 * j] = -e[12]; J0[3 * j + 1] = -e[13]; J0[3 * j + 2] = -e[14];
    }
    const parent = new Int32Array(nj).fill(-1), local0 = new Float64Array(3 * nj), restQ = [];
    for (let j = 0; j < nj; j++) {
        const b = sk.bones[j];
        parent[j] = at.has(b.parent) ? at.get(b.parent) : -1;
        const nd = json.nodes[assoc.get(b)?.nodes];
        const t = nd?.translation || [b.position.x, b.position.y, b.position.z], q = nd?.rotation || [0, 0, 0, 1];
        local0[3 * j] = t[0]; local0[3 * j + 1] = t[1]; local0[3 * j + 2] = t[2];
        restQ.push(new THREE.Quaternion(q[0], q[1], q[2], q[3]));
    }

    const worldQ = new Array(nj).fill(null);
    const wq = (j) => worldQ[j] || (worldQ[j] = parent[j] < 0 ? restQ[j].clone() : wq(parent[j]).clone().multiply(restQ[j]));
    st.parentInv = [];
    for (let j = 0; j < nj; j++) {
        const q = parent[j] < 0 ? null : wq(parent[j]);
        st.parentInv.push(q && Math.abs(q.w) < 1 - 1e-12 ? q.clone().invert() : null);
    }
    st.isTurned = new Uint8Array(nj);
    for (const j of st.turned) st.isTurned[j] = 1;
    Object.assign(st, { sk, nj, names, jointAt: new Map(names.map((n, i) => [n, i])), boneAt: at, J0, J: Float64Array.from(J0),
        dJ: new Float64Array(3 * nj), dJbody: new Float64Array(3 * nj), parent, local0 });

    const skels = new Map();
    st.skeletons = (another = null) => {
        const see = (o) => {
            if (!o.isSkinnedMesh || !o.skeleton || skels.has(o.skeleton)) return;
            const t0 = new Float64Array(3 * o.skeleton.bones.length), rot = new Uint8Array(o.skeleton.bones.length);
            o.skeleton.boneInverses.forEach((m, i) => {
                const e = m.elements;
                t0[3 * i] = e[12]; t0[3 * i + 1] = e[13]; t0[3 * i + 2] = e[14];

                rot[i] = Math.abs(e[0] - 1) + Math.abs(e[5] - 1) + Math.abs(e[10] - 1) + Math.abs(e[1]) + Math.abs(e[2]) + Math.abs(e[4])
                    + Math.abs(e[6]) + Math.abs(e[8]) + Math.abs(e[9]) > 1e-5 ? 1 : 0;
            });
            skels.set(o.skeleton, { ids: o.skeleton.bones.map((b) => at.get(b) ?? -1), t0, rot });
        }; if (another) see(another); vscene.traverse(see);
        return skels;
    };
    st.skeletons();

    const hum = ctx.vrm.humanoid, rig = [];
    const humanBones = Object.keys(hum.rawHumanBones || {});
    for (const bone of humanBones) {
        const raw = hum.getRawBoneNode(bone), nrm = hum.getNormalizedBoneNode(bone);
        if (!raw || !nrm || !at.has(raw)) continue;

        let pj = -1;
        for (const b2 of humanBones) if (hum.getNormalizedBoneNode(b2) === nrm.parent) pj = at.get(hum.getRawBoneNode(b2)) ?? -1;
        const p0 = hum.normalizedRestPose?.[bone]?.position || [nrm.position.x, nrm.position.y, nrm.position.z];
        rig.push({ bone, j: at.get(raw), pj, node: nrm, p0: [...p0] });
    }
    st.rig = rig;
    st.face0 = {};
    for (const [nm, j] of Object.entries(ctx.faceEval?.joints || {})) st.face0[nm] = j.p0.clone();
    st.lookAt0 = ctx.vrm.lookAt?.offsetFromHeadBone?.clone?.() || null;
    st.d0 = ctx.mcal ? ctx.mcal.d0 : null;

    st.blinkKeys = [];
    for (const [ctl, sd] of BLINK_CONTROLS) {
        for (const k of ctx.human?.face?.controls?.[ctl] || []) {
            if (k[1] === 'rot' && (k[0] === `lid_upper_${sd}` || k[0] === `lid_lower_${sd}`)) st.blinkKeys.push({ k, sd, upper: k[0].startsWith('lid_upper'), v0: k[3] });
        }
    }

    st.gazeKeys = [];
    for (const [ctl, sd] of GAZE_DOWN_CONTROLS) {
        for (const k of ctx.human?.face?.controls?.[ctl] || []) {
            const upper = k[0] === `lid_upper_${sd}`;
            if (!upper && k[0] !== `lid_lower_${sd}`) continue;
            if (k[1] === 'rot') st.gazeKeys.push({ k, rot: true, upper, v0: k[3] });
            else if (k[1] === 'trans' && Array.isArray(k[2])) st.gazeKeys.push({ k, rot: false, upper, v0: [...k[2]] });
        }
    }
    st.gazeDeg = ctx.human?.face?.gaze_deg || null;
    st.gazeDown0 = st.gazeDeg?.down || 25.0;
    st.armOpen0 = ctx.human?.arms?.arm_open_deg ?? ctx.human?.gait?.arm_open_deg ?? 0;

    st.pinned = !!meshes.get('skin_BODY')?.geometry.attributes._restbase;
    return st;
}

function mergeIdentity(cur, id) {
    let body = cur.body, face = cur.face;
    if (id && 'body' in id && id.body !== undefined) {
        body = id.body === null ? {} : { ...cur.body, ...id.body };

        if (id.body?.weight_kg != null && id.body.bmi == null) delete body.bmi;
        if (id.body?.bmi != null && id.body.weight_kg == null) delete body.weight_kg;
        for (const k of Object.keys(body)) if (body[k] == null) delete body[k];
        bodyWords(body);
    }
    if (id && 'face' in id && id.face !== undefined) face = id.face === null ? null : id.face;
    return { body, face, mix: id && id.mix !== undefined ? id.mix : cur.mix };
}

function mixed({ body, face, mix }) {
    if (mix == null) return { body, face };
    return { body: body.mix != null ? body : { ...body, mix }, face: face?.mix != null || face?.eye === false ? face : { ...(face || { preset: 'base' }), mix } };
}

const NAMED_KEYS = ['neck_cm', 'neck_girth_cm', 'shoulders_cm', 'inseam_cm', 'upper_arm_cm', 'forearm_cm', 'hip_breadth_cm',
    'chest_cm', 'waist_cm', 'hips_cm', 'thigh_cm', 'calf_cm', 'hand_cm', 'foot_cm', 'trapezius'];
const BODY_KEYS = ['height_cm', 'weight_kg', 'bmi', 'muscle', 'proportions', 'cup', 'firmness', 'age', 'seed', 'larynx_mm', 'column', 'girdle', 'shoulder_height_cm', 'deltoids_cm', ...NAMED_KEYS];

function armShare(mesh) {
    const on = mesh.skeleton.bones.map((b) => (/^(upperarm|lowerarm|hand|thumb|index|middle|ring|pinky|helper_(shoulder|elbow|wrist))/.test(b.name) ? 1 : 0)), J = mesh.geometry.attributes.skinIndex, W = mesh.geometry.attributes.skinWeight;
    return Float32Array.from({ length: J.count }, (_, v) => { let s = 0, w = 0; for (let k = 0; k < 4; k++) { const q = W.getComponent(v, k); w += q; s += q * on[J.getComponent(v, k)]; } return w > 0 ? s / w : 0; });
}

function bodyWords(body) {
    for (const k of Object.keys(body)) {
        if (k === 'mix') continue;
        if (!BODY_KEYS.includes(k)) throw new Error(`[Bestiary] human body option '${k}' (have: ${BODY_KEYS.join(', ')})`);
        if (!Number.isFinite(+body[k])) throw new Error(`[Bestiary] human body option ${k}: ${body[k]} is not a number`);
    }
}
function* evalBody(st, { mix: mixIn, larynx_mm: _, column = null, girdle = null, shoulder_height_cm = null, deltoids_cm = null, ...sliders }) {
    const keys = Object.keys(sliders), mix = bodyMix(mixIn), yoke = clampN(+(girdle ?? (keys.length || mix || shoulder_height_cm != null || deltoids_cm != null ? 1 : 0)) || 0, 0, 1), man = (st.sex === 'M' ? 1 - (mix?.neck || 0) : mix?.neck || 0) * clampN(+(column ?? (sliders.seed != null ? 1 : 0)) || 0, 0, 1);
    if (!keys.length && !mix && !(man > 0) && !(yoke > 0)) return null;
    for (const k of keys) {
        if (!BODY_KEYS.includes(k)) throw new Error(`[Bestiary] human body option '${k}' (have: ${BODY_KEYS.join(', ')})`);
        if (!Number.isFinite(+sliders[k])) throw new Error(`[Bestiary] human body option ${k}: ${sliders[k]} is not a number`);
    }
    const ctx = st.ctx;
    if (ctx.robotHand) {
        throw new Error('[Bestiary] human: body options are refused with robot hands: the grafted body is not the base\'s mesh (the body basis is per base vertex) and the hand\'s wrist ring is fitted to the base wrist');
    }
    const B = bodyBasis(st.sex);
    for (const m of B.J.meshes) {
        const o = st.meshes.get(m.name === 'eye_L' || m.name === 'eye_R' ? `${m.name}_mesh` : m.name);

        const rec=m.name==='teeth'?st.rec.get(m.name):null;
        const crown=rec?.dental;
        const draw=o?.geometry?.attributes?.position?.count;
        const paired=crown && rec.mesh===o && crown.geo===o.geometry &&
            rec.n===rec.geo.attributes.position.count && draw===rec.n+crown.pairs.length;
        const count=paired?rec.n:draw;
        if (!o || (m.mode !== 'node' && count !== m.vertex_count)) {
            throw new Error(`[Bestiary] human: body options are refused for this glb: its ${m.name} is not the body basis' (${count??'no'} vertices for ${m.vertex_count})`);
        }
    }
    if (ctx.top && !GARMENTS_FOLLOW) {
        throw new Error(`[Bestiary] human: body options are refused with an outfit ('${ctx.top}'): its garments are fitted to the base body`);
    }
    const s = {}, softer = B.J.params.cup ? sliders.cup != null && +sliders.cup < B.defaults.cup : sliders.cup > 0;
    for (const k of keys) {
        const p = B.J.params[k];
        s[k] = p ? clampN(+sliders[k], p.range[0], p.range[1]) : +sliders[k];
    }
    if (mix || softer) joinMix(B, yield* fileSteps(MIX_SLOTS.body(st.sex)));

    const noNamed = keys.filter((k) => NAMED_KEYS.includes(k) && !(B.named && (k in B.named.sliders || k in (B.named.direct || {}))));
    for (const k of noNamed) delete s[k];
    const { P, regional, made = null, info } = yield* B.sliderSteps(mix ? { ...s, mix } : s);
    if (mix) info.mix = mix;

    info.ignored = [...keys.filter((k) => ['proportions', 'cup', 'firmness', 'age'].includes(k) && !(k in B.defaults) && !(k === 'cup' && B.mixNodes)), ...noNamed];

    info.measures = B.named ? B.now(P, regional, info.stature_mm, info.bmi, info.bmi_lookup, mix) : null;
    const r = made || (yield* B.steps(P, regional));

    const less = mix || s.cup != null ? lessChest(st.sex, P.cup) : 0, slim = 1 - lidStep(CREST.FULL, CREST.FROM, info.bmi);
    if (less > 0 || slim > 0) {
        const body = st.recOf('skin_BODY'), I = body.geo.index.array, arm = B._arm || (B._arm = armShare(body.mesh));
        if (slim > 0) yield* softCrest(B, r.moving, I, arm, slim);
        if (less > 0) info.evenChest = yield* evenChest(B, r.moving, I, arm, less);
        info.chestLess = less > 0 ? less : 0;
        info.softCrest = slim;
    }

    if (man > 0) {
        if (due(2)) yield;
        const g = info.named?.neck_girth_cm && 'neck_girth_cm' in sliders ? B.lineOf('neck_girth_cm', mix) : null, z = g ? (10 * info.named.neck_girth_cm.cm - g.a - g.b * info.stature_mm - g.c * info.bmi) / g.sd : null;
        info.column = { girth_mm: neckGirth(info.stature_mm, info.bmi, { man: st.sex === 'M' ? 1 - (mix?.neck || 0) : mix?.neck || 0, muscle: s.muscle, seed: s.seed, z }) };
        info.column.most_mm = neckColumn(B, r, info.column.girth_mm, man);
    }
    let back = null;

    if (yoke > 0) {
        if (due(2)) yield;
        const S = info.stature_mm, bmi = info.bmi, known = {}, his = st.sex === 'M' ? 1 - (mix?.shoulders || 0) : mix?.shoulders || 0;
        for (const k of ['shoulders_cm', 'upper_arm_cm']) { const q = info.named?.[k]; if (q) { const l = B.lineOf(k, mix); known[k] = (10 * (q.reached_cm ?? q.cm) - l.a - l.b * S - l.c * bmi) / l.sd; } } if (B.named && s.seed != null) { const c = B.cheap(B.coeffs(P, regional)); known.pit_mm = c.suprasternale; known.c7_mm = c.cervicale; }
        const body = st.recOf('skin_BODY'), head = st.recOf('skin_HEAD'), bones_mm = info.measures?.shoulders_cm ? 10 * info.measures.shoulders_cm.cm : null, theirs = { man: his, seed: s.seed ?? null, muscle: s.muscle, known, bones_mm }, g = girdleGoal(S, bmi, { ...theirs, shoulder_height_cm, deltoids_cm }), own = shoulder_height_cm != null || deltoids_cm != null ? girdleGoal(S, bmi, theirs) : g;
        const made = moveGirdle(B, r, { ...g, man: his }, { share: yoke, skinOf: () => { const a = body.geo.attributes, i = a.skinIndex, w = a.skinWeight; return surfaceOf(B, { count: a.position.count, index: body.geo.index.array, bones: body.mesh.skeleton.bones.map((b) => b.name), skinIndex: (v, k) => i.getComponent(v, k), skinWeight: (v, k) => w.getComponent(v, k), normals: Float32Array.from(body.nrm0 ?? a.normal.array) }, { index: head.geo.index.array }); } });
        back = made?.back || null; const told = made?.told; info.girdle = { ...told, goal: g };

        if (told && bones_mm) { const row = (mm, own, mean, sd, lo, hi) => ({ cm: mm / 10, own_cm: own / 10, pct: 100 / (1 + Math.exp(-1.702 * (mm - mean) / sd)), mean_cm: mean / 10, lo_cm: lo / 10, hi_cm: hi / 10 }), m = 2 * g.past_mean + bones_mm;
            info.shoulders = { shoulder_height_cm: row(told.height_mm, told.height_mm + own.acromion - g.acromion, g.middle, g.sd, g.span[0], g.span[1]), deltoids_cm: row(2 * told.past + bones_mm, 2 * (told.past + own.past - g.past) + bones_mm, m, 2 * g.past_sd, m - 4.6 * g.past_sd, m + 5 * g.past_sd) }; }
    }

    const dJ = new Float64Array(3 * st.nj);
    B.names.forEach((n, i) => {
        const j = st.jointAt.get(n);
        if (j !== undefined) { dJ[3 * j] = r.joints[3 * i]; dJ[3 * j + 1] = r.joints[3 * i + 1]; dJ[3 * j + 2] = r.joints[3 * i + 2]; }
    });
    return { B, sliders: s, P, regional, info: { ...info, stature_mm_body: r.stature * 1000, ground_mm: r.ground * 1000, active: r.active }, mov: r.moving, head: r.head, dJ, back };
}

function mouthAtRest(face, sex) {
    if (!face || face.seed == null || face.coeffs || face.sliders?.corner_drop !== undefined || !FACE_SOLVER?.coeffs) return face;
    const z = Math.max(-2, Math.min(2, gaussians(Math.imul((face.seed | 0) + 1, 0x9E3779B1) ^ 0x51ED270B, 1)[0]));
    const lips = mixOf(face.mix)?.lips ?? 0;
    const drop = Math.max(-1.4, Math.min(3, (sex === 'F' ? blend(0.3, 0.8, lips) : blend(0.8, 0.3, lips)) + 0.015 * Math.max(0, (+face.age || 30) - 30) + 0.9 * z));
    return { ...face, sliders: { ...(face.sliders || {}), corner_drop: Math.round(100 * drop) / 100 } };
}

function resolveFace(st, want, bev) {
    let face = mouthAtRest(want.face, st.sex); const sex = st.sex;

    if (face?.sliders?.eye_opening != null && face.eye !== false) face = { ...face, eye: face.eye ?? { opening_mm: +face.sliders.eye_opening }, sliders: { ...face.sliders, eye_opening: null } };
    const needs = !!face || (FACE_SOLVER?.coupling && Object.keys(want.body).length > 0);
    if (!needs) return { c: null, key: 'c0' };
    const H = headBasis(sex), ctx = { sex, basis: H, c0: H.c0, body: { sliders: want.body, info: bev?.info || null } };
    let c = null, note = '', rolled = null;
    if (face) {
        c = FACE_SOLVER?.coeffs ? FACE_SOLVER.coeffs(face, ctx) : null;
        if (!c && face.coeffs) {
            if (face.coeffs.length !== H.K) throw new Error(`[Bestiary] human face.coeffs: ${face.coeffs.length} numbers for the basis' ${H.K}`);
            c = Float64Array.from(face.coeffs);
        } else if (!c && face.seed != null) {
            const k = `${face.seed}`;
            if (!st.rolls.has(k)) { const r = rollFor(sex, face.seed); st.rolls.set(k, { c: r.c, tries: r.tries }); rolled = r.ev; }
            const r = st.rolls.get(k);
            c = Float64Array.from(r.c);
            note = `seed ${face.seed}: draw ${r.tries}`;
        }
        if (!c) c = Float64Array.from(H.c0);
        if (face.add) { rolled = null; for (let i = 0; i < H.K; i++) c[i] += +face.add[i] || 0; }
    } else c = Float64Array.from(H.c0);
    const add = FACE_SOLVER?.coupling ? FACE_SOLVER.coupling({ sliders: want.body, info: bev?.info || null }, ctx) : null;
    if (add) { rolled = null; for (let i = 0; i < H.K; i++) c[i] += +add[i] || 0; }

    const eye = face ? eyeRest(sex, face, want.body) : null;
    if (eye) rolled = null;

    const ageing = face ? ageingOf(face, want.body, bev?.info || null, sex) : null;
    if (ageing) rolled = null;
    const uneven = face ? unevenOf(face, want.body) : null;
    if (uneven) rolled = null;
    let same = true;
    for (let i = 0; i < H.K && same; i++) same = c[i] === H.c0[i];
    if (same && !eye && !uneven) return { c: null, key: 'c0' };
    let h = 0;
    for (let i = 0; i < H.K; i++) h = (Math.imul(h, 31) + Math.round(c[i] * 1e7)) | 0;
    return { c, key: `c${h}:${c[0]}:${c[H.K - 1]}${eye ? `:e${eye.upper_lid_mm}:${eye.lower_lid_mm}` : ''}${ageing ? `:a${ageing.key}` : ''}${uneven ? `:u${uneven.key}` : ''}`, note, ev: rolled, eye, ageing, uneven };
}

export const EYE_REST = {
    upper: { F: 4.0, M: 4.0 }, lower: { F: 5.5, M: 5.6 },
    age: { from: 25, to: 85, upper: { F: -0.3, M: -0.1 }, lower: { F: 0.5, M: 1.0 } },
    range: { upper: [2.0, 5.5], lower: [3.5, 7.5] },

    own: { upper: 0.50, lower: 0.42 },

    cal: { F: { upper: -0.05, lower: 0.27 }, M: { upper: -0.10, lower: 0.30 } },
};

export function eyeRestOf(sex, eye = null, age = null) {
    const E = EYE_REST, s = sex === 'M' ? 'M' : 'F', o = eye && typeof eye === 'object' ? eye : {};
    const t = age == null || !Number.isFinite(+age) ? 0 : clampN((+age - E.age.from) / (E.age.to - E.age.from), 0, 1);
    let upper = E.upper[s] + t * E.age.upper[s], lower = E.lower[s] + t * E.age.lower[s];
    if (o.opening_mm != null && o.upper_lid_mm == null && o.lower_lid_mm == null) {
        const k = +o.opening_mm / (upper + lower);
        upper *= k; lower *= k;
    }
    if (o.upper_lid_mm != null) upper = +o.upper_lid_mm;
    if (o.lower_lid_mm != null) lower = +o.lower_lid_mm;
    else if (o.opening_mm != null && o.upper_lid_mm != null) lower = +o.opening_mm - upper;
    if (!Number.isFinite(upper) || !Number.isFinite(lower)) throw new Error(`[Bestiary] human eyes: upper_lid_mm ${o.upper_lid_mm}, lower_lid_mm ${o.lower_lid_mm}, opening_mm ${o.opening_mm} are not numbers`);
    return { upper_lid_mm: clampN(upper, E.range.upper[0], E.range.upper[1]), lower_lid_mm: clampN(lower, E.range.lower[0], E.range.lower[1]) };
}

function eyeRest(sex, face, body) {
    if (face && face.eye === false) return null;
    const cal = EYE_REST.cal[sex === 'M' ? 'M' : 'F'];
    const given = face && typeof face.eye === 'object' ? face.eye : null, age = face?.age ?? body?.age ?? null, r = eyeRestOf(sex, given, age), eyes = mixOf(face?.mix)?.eyes;
    if (eyes) { const o = eyeRestOf(other(sex), given, age); for (const k of Object.keys(r)) r[k] = blend(r[k], o[k], eyes); }

    const free = (k) => given?.opening_mm == null && given?.[k] == null, any = free('upper_lid_mm') || free('lower_lid_mm');
    const theirs = !any ? null : sharesOf(face?.blend)?.[BLEND_REGIONS.indexOf('eyes')], borrowed = !!theirs?.some((s) => s > 0);
    if ((face?.seed != null || borrowed) && any) {
        const drawn = (seed) => (seed == null ? [0, 0] : gaussians((seed ^ 0x1B873593) | 0, 2).map((x) => clampN(x, -1.6, 1.6))), own = drawn(face.seed), E = EYE_REST;
        const [a, b] = borrowed ? own.map((x, i) => theirs.reduce((q, s, k) => q + s * (drawn(face.blend.with[k].seed)[i] - x), x)) : own;
        if (free('upper_lid_mm')) r.upper_lid_mm = clampN(r.upper_lid_mm + E.own.upper * a, E.range.upper[0], E.range.upper[1]); if (free('lower_lid_mm')) r.lower_lid_mm = clampN(r.lower_lid_mm + E.own.lower * b, E.range.lower[0], E.range.lower[1]);
    }
    const q = (x) => Math.round(x * 1e4) / 1e4;
    return { upper_lid_mm: q(r.upper_lid_mm + cal.upper), lower_lid_mm: q(r.lower_lid_mm + cal.lower), want: { upper_lid_mm: q(r.upper_lid_mm), lower_lid_mm: q(r.lower_lid_mm) } };
}

function headIsBasis(st, H) {
    if (st.headOk !== undefined) return st.headOk;
    const r = st.recOf('skin_HEAD');
    let why = '';
    if (!r) why = 'it has no skin_HEAD';
    else if (r.n !== H.split.length) why = `its skin_HEAD has ${r.n} vertices for the head basis' ${H.split.length}`;
    else {
        let worst = 0;
        const P = r.pos0, B = H.headBase, sp = H.split, o = [P[0] * 1e3 - B[3 * sp[0]], P[1] * 1e3 - B[3 * sp[0] + 1], P[2] * 1e3 - B[3 * sp[0] + 2]];
        for (let v = 0; v < r.n; v++) for (let a = 0; a < 3; a++) worst = Math.max(worst, Math.abs(P[3 * v + a] * 1e3 - B[3 * sp[v] + a] - o[a]));
        if (!(worst < 1.0)) why = `its skin_HEAD is ${worst.toFixed(1)} mm off the head basis' base head`;
    }
    return (st.headOk = why || true);
}
function* evalFace(st, face) {
    if (!face.c) return null;
    const H = headBasis(st.sex);
    if (due(1)) yield;
    const ok = headIsBasis(st, H);
    if (due(1)) yield;
    if (ok !== true) throw new Error(`[Bestiary] human: face options are refused for this glb: ${ok}`);
    const ev = face.ev || (yield* H.steps(face.c, true, face.eye || null, face.ageing || null, face.uneven || null));
    if (ev.refused) throw new FaceRefused(`[Bestiary] human face refused: ${ev.refused} (the forge refuses this face too)`);
    if (due(1)) yield;
    const n = ev.head.length, dHead = new Float64Array(n);
    for (let i = 0; i < n; i++) dHead[i] = (ev.head[i] - H.headBase[i]) * 1e-3;
    smoothMiddle(H.middle ||= yield* middleSteps(H.headBase), dHead);
    const dJ = new Float64Array(3 * st.nj);
    H.jointNames.forEach((nm, i) => {
        const j = st.jointAt.get(nm);
        if (j === undefined) return;
        for (let a = 0; a < 3; a++) dJ[3 * j + a] = (ev.joints[3 * i + a] - H.jointsBase[3 * i + a]) * 1e-3;
    });
    const parts = {}, p0 = H.partsAtC0();
    for (const nm of EYE_PARTS) { const a = ev.parts[nm], b = p0[nm], d = parts[nm] = new Float64Array(a.length); for (let i = 0; i < a.length; i++) d[i] = (a[i] - b[i]) * 1e-3; }
    for (const nm of MOUTH_PARTS) { const a = ev.mouth[nm], d = parts[nm] = new Float64Array(a.length); for (let i = 0; i < a.length; i++) d[i] = a[i] * 1e-3; }
    for (const nm of Object.keys(parts)) {
        const r = st.recOf(nm);
        if (r && 3 * r.n !== parts[nm].length) throw new Error(`[Bestiary] human: face options are refused for this glb: its ${nm} has ${r.n} vertices for the head basis' ${parts[nm].length / 3}`);
    }
    if (due(1)) yield;
    const g = H.guards(ev.head);

    let tuck = null;
    if (ev.tuck && ev.tuck.ids.length) {
        const ids = ev.tuck.ids, d = new Float64Array(3 * ids.length);
        for (let i = 0; i < ids.length; i++) for (let a = 0; a < 3; a++) d[3 * i + a] = (ev.tuck.pos[3 * i + a] - H.headBase[3 * ids[i] + a]) * 1e-3;
        tuck = { ids, d, skirt: ev.skirt || null };
    }
    return { H, c: face.c, ev, dHead, dJ, parts, blink: ev.blink, guards: g, note: face.note || '', tuck, aged: !!face.ageing,

        eye: face.eye ? { ...face.eye.want, opening_mm: face.eye.want.upper_lid_mm + face.eye.want.lower_lid_mm, met: ev.eye || null } : null,
        guardsFailed: Object.entries(g).filter(([, v]) => !v.ok && !v.advisory).map(([k, v]) => `${k} ${v.value.toFixed(3)} (bar ${v.bar})`) };
}

function fitCheek369(st,want,bev,fev) {
    st.cheekDepth=null;
    if(!fev?.eye)return;
    const age=Number(want.face?.age ?? want.body?.age ?? 0);
    if(!Number.isFinite(age)||age<=43)return;
    const S=lidStep,gain=S(43,76,age),head=st.recOf('skin_HEAD'),P=head.pos.array;
    const {skinIndex,skinWeight}=head.geo.attributes;
    const names=head.mesh.skeleton.bones.map(b=>b.name);
    const held=new Set(fev.tuck?.ids);
    for(const coat of st.coats)if(coat.part==='lashes'){
        for(const i of coat.anchors?.verts??[])held.add(fev.H.split[i]);
    }
    const {wid,nw}=weldOnce(head,1e6);
    const delta=new Float64Array(nw),mask=new Float64Array(nw).fill(1);
    const rim=fev.eye.lower_lid_mm;
    for(const side of ['L','R']){
        const j=3*st.jointAt.get('eye_'+side);
        const [cx,cy,cz]=[j,j+1,j+2].map(k=>st.J0[k]+(bev?.dJ[k]??0)+fev.dJ[k]);
        for(let i=0;i<head.n;i++){
            const k=i*3,x=(side==='L'?1:-1)*1000*(P[k]-cx);
            if(x<=-16||x>=21)continue;
            const y=1000*(cy-P[k+1]),z=1000*(P[k+2]-cz);
            if(y<=rim+1.5||y>=24||z<=4)continue;
            const w=wid[i];
            if(held.has(fev.H.split[i])){mask[w]=0;continue;}
            for(let a=0;a<4;a++){
                const id=names[skinIndex.getComponent(i,a)],q=skinWeight.getComponent(i,a);
                if(q>0&&id.endsWith('eye_'+side))mask[w]=0;
                if(id==='lid_lower_'+side)mask[w]=Math.min(mask[w],1-S(.21,.68,q));
            }
            const edge=S(-16,-7,x)*(1-S(10,21,x))*S(rim+1.5,rim+5,y)*
                (1-S(19,24,y))*S(4,10,z);

            const d=y-rim-6.4+.018*(x-1)*(x-1);
            delta[w]=.001*gain*edge*(.65*Math.exp(-.5*(d/3.45)**2)
                -.13*Math.exp(-.5*((d-5.7)/2.7)**2));
        }
    }
    const depth=st.cheekDepth=new Float32Array(head.n);
    for(let i=0;i<head.n;i++){
        depth[i]=delta[wid[i]]*mask[wid[i]];
        P[i*3+2]+=depth[i];
    }
}

function napeTable(st, head) {
    const A = NECK.AT[st.sex], P0 = head.pos0, S = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, ring = [], out = [], D = 180 / Math.PI;
    const at = (i) => { const x = P0[i] * 1e3, y = P0[i + 1] * 1e3, z = P0[i + 2] * 1e3; return [Math.atan2(x, -(z - A.z)) * D, y - A.ny + NECK.LEAN * (z - A.zf) - A.c]; };
    for (let v = 0; v < head.n; v++) { const [az, d] = at(3 * v); if (Math.abs(d) < 0.4 && st.band[v] >= 0) ring.push([az, v]); }
    ring.sort((a, b) => a[0] - b[0]);
    if (ring.length < 40) return [];
    for (let v = 0; v < head.n; v++) {
        const [az, d] = at(3 * v), a = Math.abs(az), long = 62 - 22 * S(40, 92, a); if (a > 98 || d < 0.4 || d > long) continue;
        let k = 1; while (k < ring.length - 1 && ring[k][0] < az) k++;
        const [a0, i0] = ring[k - 1], [a1, i1] = ring[k], t = d / long;
        out.push({ v, i0, i1, f: Math.min(1, Math.max(0, (az - a0) / Math.max(1e-6, a1 - a0))), left: (1 - t) * (1 - t) * (1 + 0.6 * t), share: (1 - S(66, 98, a)) * (1 - S(0.5, 1, t)) });
    }
    return out;
}
function* writePositions(st, bev, fev) {
    const mov = bev?.mov || null, hm = bev?.head || [0, 0, 0];
    const body = st.recOf('skin_BODY'), head = st.recOf('skin_HEAD');
    body.mesh.userData.deltoidBack = bev?.back || null;
    if (mov) {
        const P = body.pos.array, P0 = body.pos0;
        for (let i = 0, n = 3 * body.n; i < n; i++) P[i] = P0[i] + mov[i];
        body.moved = true;
    } else if (body.moved) { body.pos.array.set(body.pos0); body.moved = false; }
    body.pos.needsUpdate = true;
    {
        const P = head.pos.array, P0 = head.pos0, n = head.n;
        if (mov || fev) {
            if (bev && !st.band) {
                st.band = new Int32Array(n).fill(-1);
                const hi = bev.B.headIndices;
                for (let k = 0; k < hi.length; k++) st.band[hi[k]] = k;
                st.bandFirst = bev.B.J.meshes.find((m) => m.name === 'skin_HEAD').first;
            }
            const band = st.band, first = st.bandFirst, split = fev?.H.split, dH = fev?.dHead;
            for (let v = 0; v < n; v++) {
                let x = P0[3 * v], y = P0[3 * v + 1], z = P0[3 * v + 2];
                if (mov) {
                    const k = band[v];
                    if (k >= 0) { const o = 3 * (first + k); x += mov[o]; y += mov[o + 1]; z += mov[o + 2]; } else { x += hm[0]; y += hm[1]; z += hm[2]; }
                }
                if (dH) { const w = 3 * split[v]; x += dH[w]; y += dH[w + 1]; z += dH[w + 2]; }
                P[3 * v] = x; P[3 * v + 1] = y; P[3 * v + 2] = z;
            }
            if (mov && st.neckEase > 0) {
                st.nape ||= NAPES.get([st.sex, fixed(head.pos0), band]) || NAPES.set([st.sex, fixed(head.pos0), band], napeTable(st, head));
                for (const q of st.nape) {
                    const a = 3 * (first + band[q.i0]), b = 3 * (first + band[q.i1]), k = band[q.v], c = 3 * (first + k), m = q.share * st.neckEase;
                    for (let i = 0; i < 3; i++) P[3 * q.v + i] += (hm[i] + (mov[a + i] * (1 - q.f) + mov[b + i] * q.f - hm[i]) * q.left - (k >= 0 ? mov[c + i] : hm[i])) * m;
                }
            }
            head.moved = true;
        } else if (head.moved) { P.set(P0); head.moved = false; }
        head.pos.needsUpdate = true;
    }

    if (st.neck) {
        const o = [0, 0, 0];
        for (const r of [body, head]) {
            const P = r.pos.array, P0 = r.pos0;
            for (let i = 0, n = 3 * r.n; i < n; i += 3) if (!(i % 3072) && due()) { yield; i -= 3; } else if (st.neck(P0[i] * 1e3, P0[i + 1] * 1e3, P0[i + 2] * 1e3, o)) { P[i] += o[0] * 1e-3; P[i + 1] += o[1] * 1e-3; P[i + 2] += o[2] * 1e-3; }
            r.moved = true;
        }
    }

    st.ends = st.bodyOk ? fingerEnds(st.sex, body.pos.array, body.pos0, body.n) : null;
    if (st.ends) body.moved = true;
    if (st.hand) {
        const o = [0, 0, 0], P = body.pos.array, P0 = body.pos0;
        for (let i = 0, n = 3 * body.n; i < n; i += 3) if (!(i % 3072) && due()) { yield; i -= 3; } else if (st.hand(P0[i] * 1e3, P0[i + 1] * 1e3, P0[i + 2] * 1e3, o)) { P[i] += o[0] * 1e-3; P[i + 1] += o[1] * 1e-3; P[i + 2] += o[2] * 1e-3; }
        body.moved = true;
    }

    for (const nm of [...EYE_PARTS, ...MOUTH_PARTS]) {
        const r = st.recOf(nm);
        if (!r) continue;
        const d = fev?.parts[nm] || null;
        if (mov || d) {
            const P = r.pos.array, P0 = r.pos0;
            for (let v = 0; v < r.n; v++) {
                const o = 3 * v;
                P[o] = P0[o] + (mov ? hm[0] : 0) + (d ? d[o] : 0); P[o + 1] = P0[o + 1] + (mov ? hm[1] : 0) + (d ? d[o + 1] : 0); P[o + 2] = P0[o + 2] + (mov ? hm[2] : 0) + (d ? d[o + 2] : 0);
            }
            r.moved = true;
        } else if (r.moved) { r.pos.array.set(r.pos0); r.moved = false; }
        r.pos.needsUpdate = true;
        dropBounds(r.geo);
    }
    if (due(2)) yield;
    fitCrowns184(st.recOf('teeth'));
    if (due(1)) yield;
    const dentalGeo=st.recOf('teeth')?.dental?.geo;
    const dentalT=dentalGeo?.attributes.tangent;
    if(dentalT && dentalGeo._rest236) {
        dentalT.array.set(dentalGeo._rest236);
        dentalT.needsUpdate=true;
    }
    if (due(1)) yield;
    freeSpeechLining(st); if (due(2)) yield;
    clearInside227(st); if (due(2)) yield;

    if(dentalGeo) fitEdges545(dentalGeo);
    if (due(2)) yield;
    fitCollars683(st,dentalGeo); if (due(2)) yield;

    if (dentalGeo && st.teethNow) {
        if (dentalT && !dentalGeo._rest236) dentalGeo._rest236 = dentalT.array.slice();
        yield* dentition(dentalGeo, st.recOf('teeth').mesh.skeleton.bones.findIndex((b) => b.name === 'jaw'), st.teethNow, st.recOf('gums')?.geo); dropBounds(dentalGeo);
    }
    dropBounds(body.geo); dropBounds(head.geo);
}

function roundNasalRim(st,fev){
    if(!fev?.tuck?.skirt)return;
    const n=st.recOf('skin_HEAD')?.n;
    if(n!==11381 && n!==11392)return;
    const V=globalThis.THREE.Vector3;
    for(const side of ['L','R']){
        const r=st.recOf('eyering_'+side);
        if(!r || r.n!==200 || !r.nrm)continue;
        const left=side==='L',step=left?5:-5;
        const i=n===11381?(left?9:199):(left?14:194);
        const start=(i-step+200)%200,end=i-1,tail=(i+step+200)%200;
        const a=r.geo.attributes,ix=r.geo.index;
        if(ix?.count===960){
            const near=new Set([i,end,tail,tail-1]); for(let j=0;j<ix.count;j+=3){ const t=[ix.getX(j),ix.getX(j+1),ix.getX(j+2)], k=t.indexOf(i); if(k>=0&&t.includes(end)&&t.every(v=>near.has(v)))r.geo.userData.nasalFace=[j+k,i,end]; }
        }
        const fold=fev.tuck.skirt[side];
        if(!fold || fold.length!==40 || fold[(i-4)/5]<.999999 ||
            fold[(tail-4)/5]<.999999 || ix?.count!==960 ||
            a._ring?.count!==200 || a._ring.itemSize!==4 ||
            a._ring.getX(i)<.999 || a._ring.getX(start)<.999 ||
            a._ring.getW(i)<.72 || a._ring.getW(start)<.87)continue;
        if(a.skinWeight.getX(i)<.99999 || a.skinWeight.getX(end)<.99999 ||
            a.skinIndex.getX(i)!==a.skinIndex.getX(end) ||
            st.names[a.skinIndex.getX(i)]!=='lid_lower_'+side)continue;
        const get=j=>new V().fromBufferAttribute(r.pos,j);
        const A=get(start),B=get(end),before=get((start-step+200)%200),after=get(tail-1);
        if(get(i).distanceTo(B)>1e-8 || get(tail).distanceTo(after)>1e-8)continue;

        const adjacent=new Set([i,end,tail,tail-1]);
        const vacant=[];
        for(let j=0;j<ix.count;j+=3){
            const ids=[ix.getX(j),ix.getX(j+1),ix.getX(j+2)];
            if(ids.includes(i)&&ids.includes(end)&&ids.every(id=>adjacent.has(id)))vacant.push(j+ids.indexOf(i));
        }
        if(vacant.length!==1)continue;
        const edge=B.clone().sub(A),length=edge.length();
        if(!(length>.00135 && length<.0046))continue;
        edge.normalize();
        const inward=get(start-1).sub(A);
        const outward=edge.clone().multiplyScalar(inward.dot(edge)).sub(inward);
        if(outward.length()<.00013)continue;
        outward.normalize();
        const normal=edge.clone().cross(outward).normalize();
        const tangent=(a,b,c)=>{
            const u=b.clone().sub(a),v=c.clone().sub(b);
            const x=u.length(),y=v.length();
            return u.normalize().multiplyScalar(y).addScaledVector(v.normalize(),x).normalize();
        };
        const raw=tangent(before,A,B).sub(tangent(A,B,after)).multiplyScalar(length/8);
        if(raw.dot(outward)<.000035)continue;

        const span=Math.min(.00026,.086*length,Math.hypot(raw.x,raw.y));
        const depth=Math.min(.36*span,Math.max(-.36*span,raw.dot(normal)));
        const q=A.clone().lerp(B,.5).addScaledVector(outward,span).addScaledVector(normal,depth);
        const prev=new V().fromBufferAttribute(r.nrm,i);
        const dir=new V().fromBufferAttribute(r.nrm,start).add(new V().fromBufferAttribute(r.nrm,end));
        if(dir.length()<.6)continue;
        const at=vacant[0],saved=get(i);
        (st.tearReturns??=[]).push(()=>{
            ix.setX(at,i);r.pos.setXYZ(i,saved.x,saved.y,saved.z);r.nrm.setXYZ(i,prev.x,prev.y,prev.z);
            ix.needsUpdate=r.pos.needsUpdate=r.nrm.needsUpdate=true;
        });
        ix.setX(at,end);r.pos.setXYZ(i,q.x,q.y,q.z);
        dir.normalize();r.nrm.setXYZ(i,dir.x,dir.y,dir.z);
        ix.needsUpdate=r.pos.needsUpdate=r.nrm.needsUpdate=true;
    }
}

function resetNasalRim(st){
    if(st.tearReturns){
        for(const restore of st.tearReturns)restore();
        st.tearReturns.length=0;
    }
}
function writeLining(st, fev) {
    const tk = fev?.tuck;
    if (!tk) return;
    const head = st.recOf('skin_HEAD'), P = head.pos.array, split = fev.H.split, dH = fev.dHead;
    const slot = new Int32Array(dH.length / 3).fill(-1);
    for (let i = 0; i < tk.ids.length; i++) slot[tk.ids[i]] = i;
    for (let v = 0; v < head.n; v++) {
        const w = split[v], i = slot[w];
        if (i < 0) continue;
        P[3 * v] += tk.d[3 * i] - dH[3 * w]; P[3 * v + 1] += tk.d[3 * i + 1] - dH[3 * w + 1]; P[3 * v + 2] += tk.d[3 * i + 2] - dH[3 * w + 2];
    }
    head.pos.needsUpdate = true;
    for (const sd of ['L', 'R']) {
        const fold = tk.skirt?.[sd], r = fold ? st.recOf(`eyering_${sd}`) : null;
        if (!r || r.n !== 5 * fold.length) continue;
        const Q = r.pos.array;
        for (let c = 0; c < fold.length; c++) {
            if (!(fold[c] > 0)) continue;
            const a = 3 * (5 * c + 3), b = 3 * (5 * c + 4);
            for (let e = 0; e < 3; e++) Q[b + e] += fold[c] * (Q[a + e] - Q[b + e]);
        }
        r.pos.needsUpdate = true;
    }
}

function flatFront(sex, bev) {
    const cup = bev?.P?.cup, soft = sex === 'M' ? lidStep(0, 0.15, 0.5 * (bev?.regional?.['mix:cup:1'] || 0) + (bev?.regional?.['mix:cup:2'] || 0)) : 0;

    if (soft > 0) return (P, o) => { const d = Math.hypot(Math.abs(P[o]) - 0.106, P[o + 1] - 1.273, P[o + 2] - 0.1495); return d > 0.044 ? 0 : soft * (1 - lidStep(0.026, 0.044, d)); };
    const E = bev?.info?.evenChest;
    if (E) {
        const no = E.plan.no || (E.plan.no = (() => { const m = new Map(); E.plan.twins.forEach((t, i) => t.forEach((v) => m.set(v, i))); return m; })()), f = (P, o) => { const i = no.get(o / 3); return i === undefined ? 0 : E.plan.k[i] * E.share; };
        f.own = (o, to) => { const i = 3 * no.get(o / 3); to[0] = E.N[i]; to[1] = E.N[i + 1]; to[2] = E.N[i + 2]; };
        return f;
    }
    if (sex !== 'F' || cup == null || cup >= 0.7 || !(bev.info?.mix || bev.sliders?.cup != null)) return null;
    const all = 1 - lidStep(0.4, 0.7, cup);
    return (P, o) => { const x = Math.abs(P[o]), y = P[o + 1], z = P[o + 2]; return z < 0.05 || x > 0.19 || y < 1.03 || y > 1.29 ? 0 : all * lidStep(0.05, 0.08, z) * (1 - lidStep(0.15, 0.19, x)) * lidStep(1.03, 1.07, y) * (1 - lidStep(1.23, 1.29, y)); };
}
function* makeCarrier(st) {
    const body = st.recOf('skin_BODY'), head = st.recOf('skin_HEAD');
    const parts = [];
    let nw = 0;
    const B = st.bodyOk ? bodyBasis(st.sex) : null;
    const hw = weldOnce(head, 1e6);
    if (due(2)) yield;
    if (B && body.n === B.J.meshes[0].count) {

        const key = [B, fixed(head.pos0)], known = JOINED.get(key);
        if (known) return yield* carrierOf([{ r: body, wid: known.wb }, { r: head, wid: known.wh }], known.nw);
        const wb = new Int32Array(body.n);
        for (let i = 0; i < body.n; i++) { wb[i] = B.weld[i]; if (wb[i] >= nw) nw = wb[i] + 1; }
        const hi = B.headIndices, first = B.J.meshes.find((m) => m.name === 'skin_HEAD').first;
        for (let k = 0; k < hi.length; k++) if (B.weld[first + k] >= nw) nw = B.weld[first + k] + 1;
        const wh = new Int32Array(head.n), band = new Int32Array(head.n).fill(-1);
        for (let k = 0; k < hi.length; k++) band[hi[k]] = k;
        for (let v = 0; v < head.n; v++) wh[v] = band[v] >= 0 ? B.weld[first + band[v]] : nw + hw.wid[v];
        nw += hw.nw;
        JOINED.set(key, { wb, wh, nw });
        parts.push({ r: body, wid: wb }, { r: head, wid: wh });
    } else {
        const bw = weldOnce(body, 1e6);
        const wh = new Int32Array(head.n);
        for (let v = 0; v < head.n; v++) wh[v] = bw.nw + hw.wid[v];
        nw = bw.nw + hw.nw;
        parts.push({ r: body, wid: bw.wid }, { r: head, wid: wh });
    }
    if (due(3)) yield;
    return yield* carrierOf(parts, nw);
}

export function* carrierOf(parts, nw) {
    const acc = new Float64Array(3 * nw), tmp = new Float64Array(3);
    const surface = function* (useBase) {
        acc.fill(0);
        for (const { r, wid } of parts) {
            if (due(1)) yield;
            const V = useBase ? r.pos0 : r.pos.array, F = r.geo.index.array;
            for (let t = 0, nt = F.length; t < nt; t += 3) {
                const i0 = F[t], i1 = F[t + 1], i2 = F[t + 2], a = 3 * i0, b = 3 * i1, c = 3 * i2;
                const ux = V[b] - V[a], uy = V[b + 1] - V[a + 1], uz = V[b + 2] - V[a + 2];
                const vx = V[c] - V[a], vy = V[c + 1] - V[a + 1], vz = V[c + 2] - V[a + 2];
                const fx = uy * vz - uz * vy, fy = uz * vx - ux * vz, fz = ux * vy - uy * vx;
                const w0 = 3 * wid[i0], w1 = 3 * wid[i1], w2 = 3 * wid[i2];
                acc[w0] += fx; acc[w0 + 1] += fy; acc[w0 + 2] += fz;
                acc[w1] += fx; acc[w1 + 1] += fy; acc[w1 + 2] += fz;
                acc[w2] += fx; acc[w2 + 1] += fy; acc[w2 + 2] += fz;
            }
        }
        for (let w = 0; w < nw; w++) {
            const l = Math.hypot(acc[3 * w], acc[3 * w + 1], acc[3 * w + 2]);
            if (l > 1e-30) { acc[3 * w] /= l; acc[3 * w + 1] /= l; acc[3 * w + 2] /= l; } else { acc[3 * w] = 0; acc[3 * w + 1] = 0; acc[3 * w + 2] = 0; }
        }
    };

    const key = [nw, ...parts.flatMap(({ r, wid }) => [r.pos0, r.geo.index.array, wid].map(fixed))];
    let ns0 = RESTS.get(key);
    if (!ns0) { yield* surface(true); ns0 = RESTS.set(key, acc.slice()); }
    return {
        nw,

        apply(changed, plain = null) { through(this.steps(changed, plain)); },
        * steps(changed, plain = null) {
            if (!changed) {
                for (const { r } of parts) {
                    if (r.nrm) { r.nrm.array.set(r.nrm0); r.nrm.needsUpdate = true; }
                    if (r.tan) { r.tan.array.set(r.tan0); r.tan.needsUpdate = true; }
                }
                return;
            }
            yield* surface(false);
            for (const { r, wid } of parts) {
                const N = r.nrm?.array, N0 = r.nrm0, T = r.tan?.array, T0 = r.tan0;
                for (let i = 0; i < r.n; i++) {
                    if (!(i & 1023) && due()) yield;
                    const w = 3 * wid[i], o = 3 * i;
                    const ax = ns0[w], ay = ns0[w + 1], az = ns0[w + 2], bx = acc[w], by = acc[w + 1], bz = acc[w + 2];
                    if ((ax === 0 && ay === 0 && az === 0) || (bx === 0 && by === 0 && bz === 0)) {
                        if (N) { N[o] = N0[o]; N[o + 1] = N0[o + 1]; N[o + 2] = N0[o + 2]; }
                        if (T) { T[4 * i] = T0[4 * i]; T[4 * i + 1] = T0[4 * i + 1]; T[4 * i + 2] = T0[4 * i + 2]; }
                        continue;
                    }
                    if (N) {
                        const l = Math.max(Math.hypot(N0[o], N0[o + 1], N0[o + 2]), 1e-30);
                        turnInto(tmp, 0, ax, ay, az, bx, by, bz, N0[o] / l, N0[o + 1] / l, N0[o + 2] / l);
                        N[o] = tmp[0]; N[o + 1] = tmp[1]; N[o + 2] = tmp[2];
                        const k = plain && r === parts[0].r ? plain(r.pos0, o) : 0;
                        if (k > 0) { if (plain.own) plain.own(o, tmp); else { tmp[0] = bx; tmp[1] = by; tmp[2] = bz; } const x = N[o] + (tmp[0] - N[o]) * k, y = N[o + 1] + (tmp[1] - N[o + 1]) * k, z = N[o + 2] + (tmp[2] - N[o + 2]) * k, m = Math.hypot(x, y, z) || 1; N[o] = x / m; N[o + 1] = y / m; N[o + 2] = z / m; }
                    }
                    if (T) {
                        const q = 4 * i, l = Math.max(Math.hypot(T0[q], T0[q + 1], T0[q + 2]), 1e-30);
                        turnInto(tmp, 0, ax, ay, az, bx, by, bz, T0[q] / l, T0[q + 1] / l, T0[q + 2] / l);
                        T[q] = tmp[0]; T[q + 1] = tmp[1]; T[q + 2] = tmp[2];
                    }
                }
                if (r.nrm) r.nrm.needsUpdate = true;
                if (r.tan) r.tan.needsUpdate = true;
            }
        },
    };
}

function blinkKeys(st, fev) {
    for (const k of st.blinkKeys) k.k[3] = fev ? (k.upper ? BLINK_SHARE : -(1.0 - BLINK_SHARE)) * fev.blink[k.sd === 'L' ? 0 : 1] : k.v0;
}

export const GAZE_DOWN_CONTROLS = [['eyeLookDownLeft', 'L'], ['eyeLookDownRight', 'R']];
const GAZE_DOWN = { ROT: 3.4, PUSH: 0.15, DEG: 45.0, UPPER: 0.95 };
function gazeKeys(st, fev) {
    const met = fev?.eye?.met, left = met?.before ? Math.max(0, met.before.lower_lid_mm - met.lower_lid_mm) : 0, right = met?.right ? Math.max(0, met.right.before.lower_lid_mm - met.right.lower_lid_mm) : left;
    const G = GAZE_DOWN, on = !!fev, k = on ? G.DEG / st.gazeDown0 : 1.0, raise = Math.max(left, right);
    for (const g of st.gazeKeys || []) {
        if (g.upper) {
            if (g.rot) g.k[3] = on ? G.UPPER * G.DEG : g.v0;
            else g.k[2][2] = g.v0[2] * k;
        } else if (g.rot) g.k[3] = (g.v0 + G.ROT * (/_R$/.test(g.k[0]) ? right : left)) * k;
        else g.k[2][2] = (g.v0[2] + G.PUSH * (/_R$/.test(g.k[0]) ? right : left)) * k;
    }
    if (st.gazeDeg) st.gazeDeg.down = on ? G.DEG : st.gazeDown0;
    const map = st.ctx?.vrm?.lookAt?.applier?.rangeMapVerticalUp;
    if (map && typeof map.inputMaxValue === 'number') {
        if (!st.gazeMap0) st.gazeMap0 = [map.inputMaxValue, map.outputScale];
        map.inputMaxValue = on ? G.DEG : st.gazeMap0[0];
        map.outputScale = on ? G.DEG : st.gazeMap0[1];
    }
    return raise;
}

function morphTextures(st, g) {
    const THREE = globalThis.THREE, held = st.morphTex || (st.morphTex = []);

    const fn = (g._listeners?.dispose || []).find((f) => f.name === 'disposeTexture');
    if (fn && THREE?.Texture) {
        const protos = [THREE.DataArrayTexture?.prototype, THREE.Texture.prototype].filter(Boolean);
        const was = protos.map((p) => (Object.prototype.hasOwnProperty.call(p, 'dispose') ? p.dispose : null));
        let got = null;
        for (const p of protos) p.dispose = function () { got = this; };
        try { fn.call(g, { type: 'dispose', target: g }); } finally { protos.forEach((p, i) => { if (was[i]) p.dispose = was[i]; else delete p.dispose; }); }
        if (got?.image?.data instanceof Float32Array) {
            held.push(got);
            g.addEventListener('dispose', () => got.dispose());
        } else if (!st.morphWarned) {
            st.morphWarned = true;
            console.warn('[human identity] three\'s morph texture could not be reached (not r184\'s MorphNode): the blink keeps the lid shading of the face before');
        }
    }
    return held;
}

function morphLayout(tex, g, mn, layers) {
    const im = tex.image, D = im.data, n = g.attributes.position.count;
    const vdc = g.morphAttributes.color ? 3 : g.morphAttributes.normal ? 2 : 1, per = im.width * im.height * 4, step = 4 * vdc;
    if (D.length !== per * im.depth || per < n * step) return null;
    for (const i of layers) {
        const A = mn[i].array, o = i * per + 4;
        if (i >= im.depth) return null;
        for (let j = 0; j < n; j++) if (D[o + j * step] !== A[3 * j] || D[o + j * step + 1] !== A[3 * j + 1] || D[o + j * step + 2] !== A[3 * j + 2]) return null;
    }
    return { per, step };
}

function weldNow(st, rec, once) {
    return once(rec, () => {
        const w = weldIds(rec.geo.attributes.position.array, rec.n, 1e7), L = rec === st.recOf('skin_HEAD') && st.lids?.L;
        if (L && L.nw === w.nw) {
            const to = new Int32Array(w.nw).fill(-1); let same = true;
            for (let i = 0; i < rec.n && same; i++) { const a = w.wid[i], b = L.wid[i]; if (to[a] < 0) to[a] = b; else same = to[a] === b; }
            if (same) return L.net;
        }
        return netOf(rec.geo.index.array, w.wid, w.nw);
    });
}

function inMillimetres(st, head) {
    const { net } = st.lids.L, P = rowsOf(head.geo.attributes.position), n = 3 * head.n, base = new Float64Array(n), n0 = new Float64Array(3 * net.nw), bare = [];
    for (let v = 0; v < n; v++) base[v] = 1e3 * P[v];
    surfaceNormals(base, net.F, net.wid, net.nw, new Float64Array(n), n0);
    for (let w = 0; w < net.nw; w++) if (!(n0[3 * w] * n0[3 * w] + n0[3 * w + 1] * n0[3 * w + 1] + n0[3 * w + 2] * n0[3 * w + 2] > 0.999995)) bare.push(net.vOf[net.vAt[w]]);
    return { base, n0, bare };
}
function turned(net, before, after, ids, f) {
    const places = touchedBy(net, ids, new Uint8Array(net.nw)), A = roomFor('A', 3 * net.nw), B = roomFor('B', 3 * net.nw);
    normalsAt(net, before, places, A); normalsAt(net, after, places, B);
    for (const w of places) {
        const o = 3 * w;
        if (A[o] === B[o] && A[o + 1] === B[o + 1] && A[o + 2] === B[o + 2]) continue;
        for (let e = net.vAt[w]; e < net.vAt[w + 1]; e++) f(net.vOf[e], A, B, o);
    }
}
function* fitSmile178(st,head,once,wide=false) {
        if(!wide){
            yield* fitSmile178(st,head,once,true);
            if(due(1))yield;
            fitArch307(st,head,once);
            if(due(1))yield;
        }
        const layer=key=>dict[wide?key+'Wide':key];
        const mesh=head.mesh, g=head.geo, dict=mesh.morphTargetDictionary;
        const {position:mp,normal:mn}=g.morphAttributes;

        const dp=mp[layer('smileLift')].array,dn=mn[layer('smileLift')].array;
        clear(dp);clear(dn);

        const si=g.attributes.skinIndex,sw=g.attributes.skinWeight;
        const j1=mp[layer('smileJaw')].array,j2=mp[layer('smileJaw2')].array;
        clear(j1);clear(j2);
        const jawShare=mesh.skeleton.bones.map(b=>b.name==='jaw'||b.name.startsWith('lip_lower_'));
        const P=g.attributes.position.array, N=g.attributes.normal.array;
        const f=i=>i*i*(3-2*i);
        const step=(a,b,x)=>f(Math.max(0,Math.min(1,(x-a)/(b-a))));
        for (const side of ['L','R']) {
            const j=3*st.jointAt.get('lip_corner_'+side);
            const sign=side==='L'?1:-1;
            const r=st.J[j]*1000*sign;
            if (!(r>12 && r<40))continue;
            const less=Math.min(1,r/15);

            const inside=head===st.recOf('mouth_lining');
            const weight=(x,y,z)=>(inside?step(-.20*r,-.04*r,y):1)*(step(.365*r,1.04*r,x)+(wide ? .25*step(.30*r,.77*r,x):0))*(1-step(1.14*r,2.30*r,x))
                *(1-step(.30*r,1.45*r,Math.abs(y)))*(1-step(.32*r,1.45*r,-z));

            const u=[sign*3.65*less,(wide?3.34:4.42)*less,-1.74*less], from=(wide?.30:.365)*r;
            for(let v=0;v<head.n;v++){
                const x=sign*1000*P[3*v], y=1000*(P[3*v+1]-st.J[j+1]),z=1000*(P[3*v+2]-st.J[j+2]);
                if(x<=from||x>=2.30*r||Math.abs(y)>=1.45*r||-z>=1.45*r)continue;
                const amount=weight(x,y,z);
                if(amount<=0)continue;
                const gx=sign*50*(weight(x+.01,y,z)-weight(x-.01,y,z)),
                    gy=50*(weight(x,y+.01,z)-weight(x,y-.01,z)),
                    gz=50*(weight(x,y,z+.01)-weight(x,y,z-.01));
                const gu=gx*u[0]+gy*u[1]+gz*u[2];
                if(1+gu<.45)throw Error('Excessive cheek compression');
                const nx=N[3*v],ny=N[3*v+1],nz=N[3*v+2], d=(nx*u[0]+ny*u[1]+nz*u[2])/(1+gu);
                const qx=nx-d*gx,qy=ny-d*gy,qz=nz-d*gz, len=Math.max(1e-6,Math.hypot(qx,qy,qz));
                for(let i=0;i<3;i++)dp[3*v+i]=amount*u[i]*.001;
                dn[3*v]=qx/len-nx;dn[3*v+1]=qy/len-ny;dn[3*v+2]=qz/len-nz;
                let beta=0;
                for(let c=0;c<4;c++)if(jawShare[si.getComponent(v,c)])beta+=sw.getComponent(v,c);
                const y1=3*v+1,z1=y1+1;
                j1[y1]=beta*dp[z1]; j1[z1]=-beta*dp[y1];
                j2[y1]=beta*(.5-beta)*dp[y1]; j2[z1]=beta*(.5-beta)*dp[z1];
                const rise=.019*amount;
                j1[y1]+=rise;
                j2[z1]-=beta*rise;
            }
        }

        if(head===st.recOf('skin_HEAD')) {
            if(due(1))yield;

            const base=P.slice(), more=new Set();
            const strength=(wide?1.0:.59)*0.96;
            for(let k=0;k<base.length;k++) base[k]+=dp[k];
            const moved=base.slice();
            const bell=x=>Math.exp(-.5*x*x);
            for(const s of ['L','R']){
                const a=3*st.jointAt.get('nostril_'+s), sign=s==='L'?1:-1;
                const c=3*st.jointAt.get('lip_corner_'+s);
                const w=1000*sign*st.J[a], h=1000*(st.J[a+1]-st.J[c+1]);
                if(!(w>4 && w<30 && h>12 && h<50)) continue;
                const size=Math.max(.82,Math.min(1.18,w/15.6));
                for(let i=0;i<head.n;i++){
                    const x=1000*sign*P[3*i],y=1000*(P[3*i+1]-st.J[a+1]),z=1000*(P[3*i+2]-st.J[a+2]);
                    if(x<1||x>w+29*size||y>18||y<-.72*h||z< -22||z>18) continue;
                    const upper=step(-.72*h,-.28*h,y)*(1-step(7,18,y));
                    const surface=step(-22,-8,z)*(1-step(9,18,z));
                    const gate=upper*surface*step(1,.8*w,x)*(1-step(w+17*size,w+29*size,x));
                    const ala=gate*bell((x-w)/(7.8*size))*bell((y+.85)/(8.4*size));
                    const u=(x-w)/size+.44*Math.min(y+1,0);
                    const arch=gate*bell((u-10.8)/6.9)*bell((y+5.6)/10.2)*0.83;
                    const k=3*i;
                    moved[k]+=.001*strength*sign*(1.22*ala+.30*arch);
                    moved[k+1]+=.001*strength*(1.24*ala+.55*arch);
                    moved[k+2]+=.001*strength*(-.28*ala+1.35*arch);
                    more.add(i);
                }
            }

            if(wide){
                const rows=st.sex==='M'&&head.n===11381?[[10605,10608,10601,10602,10613,10623],[4110,4066,4028,4027,3684,3683],[9411,9369,9331,9330,8987,8986],[4133,4069,4033,4034,3688,3689],[9434,9372,9336,9337,8991,8992],[4130,4063,4022,4021,3393,3392],[9431,9366,9325,9324,8695,8694]]:
                           st.sex==='F'&&head.n===11392?[[10596,10601,10591,10592,10607,10617],[4116,4074,4036,4035,3681,3680],[9404,9362,9324,9323,8969,8968],[4139,4077,4041,4042,3685,3686],[9427,9365,9329,9330,8973,8974],[4136,4071,4030,4029,3397,3396],[9424,9359,9318,9317,8684,8683]]:null;
                const lift=[1.42,2.03,1.86,1.27,.67,.23];
                const roll=[.12,.22,.18,.09,.03,0];
                const across=[.83,.94,.94,.74,.74,.36,.36];

                if(rows){
                    const rim=st.sex==='M'?[10600, 10615, 4109, 9410, 4108, 9409, 4202, 9503]:[10590, 10609, 4115, 9403, 4114, 9402, 4208, 9496];
                    const drop=[.98,.71,.49,.49,.39,.39,.09,.09];
                    rim.forEach((i,j)=>{moved[3*i+1]-=.001*drop[j];more.add(i);});
                }
                if(rows)rows.forEach((row,j)=>row.forEach((i,r)=>{
                    moved[3*i+1]+=.001*across[j]*lift[r];
                    moved[3*i+2]+=.001*across[j]*roll[r];
                    more.add(i);
                }));
            }

            const ids=[...more], target=new Float64Array(3);
            for(const i of ids)for(let t=3*i;t<3*i+3;t++)dp[t]+=moved[t]-base[t];
            turned(weldNow(st,head,once),base,moved,ids,(i,before,after,o)=>{
                const k=3*i;
                turnInto(target,0,before[o],before[o+1],before[o+2],after[o],after[o+1],after[o+2],
                         N[k]+dn[k],N[k+1]+dn[k+1],N[k+2]+dn[k+2]);
                for(let c=0;c<3;c++)dn[k+c]=target[c]-N[k+c];
            });
        }
}

function fitShelf562(r) {
    const g=r.geo, F=g.index.array, p=g.attributes.position.array;
    const dict=r.mesh.morphTargetDictionary, k=dict.lowerShelfDepth, l=dict.lowerShelfArc;
    const {position:mp,normal:mn}=g.morphAttributes;
    const out=mp[k].array, up=mp[l].array;
    for (const a of [out,up,mn[k].array,mn[l].array]) a.fill(0);

    const {wid,nw}=weldIds(p,r.n,1e7);
    const inset=[.74,.74,.69,.57,.30,.075];
    for(let i=471;i<485;i++)if (p[3*i]>=p[3*i+3])return;
    for(let i=531;i<=541;i++) {
        const a=3*i;
        let j=471;
        while(j<484 && p[3*(j+1)]<p[a])j++;
        const u=Math.min(1,Math.max(0,(p[a]-p[3*j])/(p[3*j+3]-p[3*j])));
        const edge=p[3*j+2]*(1-u)+p[3*j+5]*u;
        const distance=Math.max(0,p[a+2]-edge+.001*inset[Math.abs(i-536)]);
        for(let h=0;h<r.n;h++)if (wid[i]===wid[h]){
            out[h*3+2]=-distance;

            const scale=Math.min(1,distance/.00140);
            const lane=Math.abs(i-536);
            up[3*h+1]=[.00026,.00022,.00045,.00060,.00060,.00060][lane]*scale;
            if(lane===1) up[3*h]=.00050*(i-536)*scale;
            if(lane<3) up[3*h+2]=[-.00020,-.00026,-.00012][lane]*scale;
        }
    }

    const normal=a=>surfaceNormals(a,F,wid,nw,new Float64Array(p.length),new Float64Array(3*nw));
    const ref=normal(p), N=g.attributes.normal.array;
    function fit(layer,t){
        const dest=mn[layer].array,moved=p.slice();
        for(let a=0;a<p.length;a++)moved[a]+=t*out[a]+4*t*(1-t)*up[a];
        const current=normal(moved);
        const value=new Float64Array(3);
        for(let a=0;a<p.length;a+=3) {
            if(ref[a]===current[a] && ref[a+1]===current[a+1] && ref[a+2]===current[a+2])continue;
            turnInto(value,0,ref[a],ref[a+1],ref[a+2],current[a],current[a+1],current[a+2],N[a],N[a+1],N[a+2]);
            for(let i=0;i<3;i++)dest[a+i]=value[i]-N[a+i];
        }
    }
    fit(k,1);fit(l,.5);
    for(let i=0;i<p.length;i++)mn[l].array[i]-=.5*mn[k].array[i];
}

function mouthSeam191(st) {
    const r=st.recOf('mouth_lining');
    if(!r)return;

    const head=st.recOf('skin_HEAD');
    if (head.n===11381 && r.n===642) {
        const src=head.geo.attributes, dst=r.geo.attributes;
        for(const [i,k] of [[4166,504],[9466,510]]) {
            const d=Math.hypot(...[0,1,2].map(c=>head.pos0[3*i+c]-r.pos0[3*k+c]));
            if(!(d<.000014)) throw Error('Different mouth seam');
            for(let u=0;u<4;u++){
                const id=src.skinIndex.getComponent(i,u);
                if (head.mesh.skeleton.bones[id]!==r.mesh.skeleton.bones[id])
                    throw Error('Different mouth rig');
            }
            dst.skinIndex.copyAt(k,src.skinIndex,i);
            dst.skinWeight.copyAt(k,src.skinWeight,i);
        }
        dst.skinIndex.needsUpdate=dst.skinWeight.needsUpdate=true;
    }
}
function* fitLining178(st,once) {
    const r=st.recOf('mouth_lining');
    if(!r)return;
    const g=r.geo, m=r.mesh;
    mouthSeam191(st);
    const head=st.recOf('skin_HEAD');
    const names=['smileLift','smileJaw','smileJaw2','smileLiftWide','smileJawWide','smileJaw2Wide','smileArch'];
    const shelf=head.n===11381 && r.n===642;
    if (shelf) names.push('lowerShelfDepth','lowerShelfArc');
    names.push(...EXPRESS_NAMES);
    if (!r.smileLayers) {
        if(g.morphAttributes.position?.length || g.morphAttributes.normal?.length || g.morphAttributes.color)
            throw Error('Unexpected existing mouth targets');
        g.morphTargetsRelative=true;
        for(const key of ['position','normal']){
            g.morphAttributes[key]=names.map(name=>{
                const a=new globalThis.THREE.BufferAttribute(new Float32Array(3*r.n),3);
                a.name=name;
                return a;
            });
        }
        m.updateMorphTargets();
        r.smileLayers=names.map(key=>m.morphTargetDictionary[key]);
        if(r.smileLayers.some((c,i)=>i!==c)) throw Error('Invalid lining morph order');
    }

    const {position:mp,normal:mn}=g.morphAttributes;
    const texs=morphTextures(r,g).map(tex=>({tex,lay:morphLayout(tex,g,mn,r.smileLayers)}));
    yield* fitSmile178(st,r,once);
    if (shelf) fitShelf562(r);
    if (due(1)) yield;
    yield* fitExpressions(st, r);
    for(const {tex,lay} of texs){
        if(!lay)throw Error('Unknown lining texture layout');
        const data=tex.image.data;
        for(const c of r.smileLayers){
            const p=mp[c].array,n=mn[c].array;
            for(let v=0;v<r.n;v++){
                const base=lay.per*c+v*lay.step;
                for(let i=0;i<3;i++){
                    data[base+i]=p[3*v+i];
                    data[base+4+i]=n[3*v+i];
                }
            }
        }
        tex.needsUpdate=true;
    }
}

const TWINS=new Tables(4);
function opposite(st,head,v){
    const mine=st.oppositeLid??={};
    if(mine[v]!=null)return mine[v];
    const all=st.twins??=TWINS.get([fixed(head.pos0)])??TWINS.set([fixed(head.pos0)],new Map());
    if(!all.has(v)){
        const a=head.pos0,t=3*v;
        let min=Infinity,j=-1;
        for(let i=0;i<head.n;i++){
            const k=3*i;
            const dist=(a[k]+a[t])**2+(a[k+1]-a[t+1])**2+(a[k+2]-a[t+2])**2;
            if(dist<min){min=dist;j=i;}
        }
        all.set(v,j);
    }
    return mine[v]=all.get(v);
}

function fitDownClosure(st,fev,head){
    const data=st.ctx.vrm.scene.userData;
    data.downClosure=null;
    if(!fev || !st.gazeKeys?.length)return;
    const p=head.geo.attributes.position, out={};
    for(const sd of ['L','R']){
        const i=3*st.jointAt.get('eye_'+sd);
        const u=880, l=785;
        if(u>=p.count) return;

        const other=v=>sd==='L'?v:opposite(st,head,v);
        const sample=v=>[(p.getY(other(v))-st.J[i+1])*1000,(p.getZ(other(v))-st.J[i+2])*1000];
        const [uy,uz]=sample(u), [ly,lz]=sample(l);
        if(!(uy>1&&uy<9&&ly<-1&&ly>-10&&uz>8&&uz<18&&lz>7&&lz<17))return;
        const key=top=>st.gazeKeys.find(g=>g.rot && g.upper===top && g.k[0].endsWith('_'+sd))?.k[3];
        const du=key(true),dl=key(false),rad=Math.PI/180;
        const blink=fev.blink[sd==='L'?0:1];
        const residual=blink*Math.max(0,1-(du-dl)/blink-.115);
        const lo=(dl*.615-(1-BLINK_SHARE)*residual)*rad;
        const low=ly*Math.cos(lo)-lz*Math.sin(lo);
        const angle=(Math.atan2(uy,uz)-Math.asin(Math.max(-1,Math.min(1,(low-.37)/Math.hypot(uy,uz)))))/rad;
        const extra=angle-du*.78-BLINK_SHARE*residual;
        if(!Number.isFinite(extra))return;
        out[sd]=Math.max(-9,Math.min(9,extra))*rad;
    }
    data.downClosure=out;
}

function dryReturn(head) {
    const short=head.n===11381;
    if(!short && head.n!==11392)return;
    const {position:P, normal:N, tangent:T}=head.geo.attributes;
    const V=globalThis.THREE.Vector3;
    const n=new V(),t=new V(),out=new V();
    const band=[
        [734,.21],[4442,.21],[163,.13],[4405,.50],[663,.58],[662,.42],
        [661,.61],[660,.70],[664,.65],[665,.44],[4492,.16],[4493,.33],
        [4406,.77],[4407,.91],[4408,1],[4409,.59],[4451,.79],
        [4597,.91],[4463,.68],[730,.71],[729,.79],[672,.36]
    ];
    for(const side of [1,-1]){
        const at=i=>{
            const high=i>4258;
            const offset=short?(high?5301:5297):(high?5288:5284);
            return i-(short&&high?6:0)+(side===1?0:offset);
        };
        const a=at(734),b=at(4408);
        const fall=(P.getY(a)-P.getY(b)) /
            Math.max(.003,Math.hypot(P.getX(a)-P.getX(b),P.getZ(a)-P.getZ(b)));
        const steep=lidStep(.36,.53,fall);
        if(!steep)continue;
        for(const [id,gain]of band){
            const i=at(id);
            n.fromBufferAttribute(N,i);
            const w=steep*gain*lidStep(.36,.75,-n.y);
            if(!w || n.z<.05)continue;
            out.set(side*.43,-.27,.86).normalize();

            out.lerp(n,1-.58*w).normalize();
            if(T){
                t.fromBufferAttribute(T,i);
                t.addScaledVector(out,-t.dot(out)).normalize();
                T.setXYZ(i,t.x,t.y,t.z);
            }
            N.setXYZ(i,out.x,out.y,out.z);
        }
    }
    N.needsUpdate=true;
    if(T)T.needsUpdate=true;
}

const LIDS = new Tables(4);
function* blinkTargets(st, fev) {
    st.ctx.vrm.scene.userData.medialTravel=null;
    fitDownClosure(st,fev,st.recOf('skin_HEAD'));
    if (due(1)) yield;
    const t0 = performance.now();
    const head = st.recOf('skin_HEAD'), g = head.geo, mesh = head.mesh;
    const dict = mesh.morphTargetDictionary || {}, mn = g.morphAttributes?.normal || null;
    const mp = g.morphAttributes?.position || null;
    const lf = g.attributes._lidfold || null;
    if (!st.blink0) {
        st.blink0 = { morph: {}, pos: {}, lidfold: null };
        for (const [ctl] of BLINK_CONTROLS) if (mn && dict[ctl] !== undefined && isPlain(mn[dict[ctl]])) st.blink0.morph[ctl] = copyOf(mn[dict[ctl]].array);
        for (const [ctl] of BLINK_CONTROLS) if (st.blink0.morph[ctl] && mp && isPlain(mp[dict[ctl]])) st.blink0.pos[ctl] = copyOf(mp[dict[ctl]].array);
        if (lf) { st.blink0.lidfold = new Float32Array(2 * head.n); for (let i = 0; i < head.n; i++) { st.blink0.lidfold[2 * i] = lf.getX(i); st.blink0.lidfold[2 * i + 1] = lf.getY(i); } }
    }
    const b0 = st.blink0;

    if (!st.rimMorph && (fev?.ev.rimDelta ||
            (st.recOf('mouth_lining') && mn && mp && dict.eyeBlinkLeft!=null && dict.eyeBlinkRight!=null))) {
        if (!mn || !mp || !g.morphTargetsRelative || mn.length!==mp.length ||
                g.morphAttributes.color || !Array.isArray(mesh.morphTargetInfluences) ||
                mesh.morphTargetInfluences.length!==mp.length) throw Error('Unexpected morph layout for temporal arc');
        st.rimMorph=[];
        for(const key of ['arcLeft','arcRight','smileLift','smileJaw','smileJaw2','smileLiftWide','smileJawWide','smileJaw2Wide','cheekRiseLeft','cheekRiseRight','medialLeft','medialRight','sealLeft','sealRight','lipRelease','smileArch','rollLeft','rollRight','supportLeft','supportRight','liningLeft','liningRight','tuckLeft','tuckRight','drapeLeft','drapeRight','lidFacingLeft','lidFacingRight','unfoldLeft','unfoldRight','temporalLeft','temporalRight','innerFoldLeft','innerFoldRight','edgeSealLeft','edgeSealRight','foldReserveLeft','foldReserveRight','innerSlideLeft','innerSlideRight','cornerGlideLeft','cornerGlideRight','cornerCloseLeft','cornerCloseRight','cheekPuff',...EXPRESS_NAMES]){
            if (due(0.3)) yield;
            if(key in dict)throw Error('Arc already bound');
            const i=dict[key]=mp.length;
            for(const targets of [mp,mn]){
                const a=new globalThis.THREE.BufferAttribute(new Float32Array(3*head.n),3);
                a.name=key;
                UNTOUCHED.add(a.array);
                targets.push(a);
            }
            mesh.morphTargetInfluences.push(0);
            st.rimMorph.push(i);
        }
        let draws=0;
        st.ctx.vrm.scene.traverse(o=>{
            if(!o.isMesh || o.geometry!==g) return;
            const w=o.morphTargetInfluences;
            if(!Array.isArray(w) || (w.length!==mp.length && w.length!==mp.length-st.rimMorph.length))
                throw Error('Mismatched influence count on head pass');
            while(w.length<mp.length) w.push(0);
            Object.assign(o.morphTargetDictionary,{arcLeft:dict.arcLeft,arcRight:dict.arcRight,smileLift:dict.smileLift,smileJaw:dict.smileJaw,smileJaw2:dict.smileJaw2,smileLiftWide:dict.smileLiftWide,smileJawWide:dict.smileJawWide,smileJaw2Wide:dict.smileJaw2Wide,cheekRiseLeft:dict.cheekRiseLeft,cheekRiseRight:dict.cheekRiseRight,medialLeft:dict.medialLeft,medialRight:dict.medialRight,sealLeft:dict.sealLeft,sealRight:dict.sealRight,lipRelease:dict.lipRelease,smileArch:dict.smileArch,rollLeft:dict.rollLeft,rollRight:dict.rollRight,supportLeft:dict.supportLeft,supportRight:dict.supportRight,liningLeft:dict.liningLeft,liningRight:dict.liningRight,tuckLeft:dict.tuckLeft,tuckRight:dict.tuckRight,drapeLeft:dict.drapeLeft,drapeRight:dict.drapeRight,lidFacingLeft:dict.lidFacingLeft,lidFacingRight:dict.lidFacingRight,unfoldLeft:dict.unfoldLeft,unfoldRight:dict.unfoldRight,temporalLeft:dict.temporalLeft,temporalRight:dict.temporalRight,innerFoldLeft:dict.innerFoldLeft,innerFoldRight:dict.innerFoldRight,edgeSealLeft:dict.edgeSealLeft,edgeSealRight:dict.edgeSealRight,foldReserveLeft:dict.foldReserveLeft,foldReserveRight:dict.foldReserveRight,innerSlideLeft:dict.innerSlideLeft,innerSlideRight:dict.innerSlideRight,cornerGlideLeft:dict.cornerGlideLeft,cornerGlideRight:dict.cornerGlideRight,cornerCloseLeft:dict.cornerCloseLeft,cornerCloseRight:dict.cornerCloseRight,cheekPuff:dict.cheekPuff,...Object.fromEntries(EXPRESS_NAMES.map((k)=>[k,dict[k]]))});
            draws++;
        });
        console.log('[arc] registered arc on head draws',draws);
        console.log('[arc] bound open-eye targets',st.rimMorph);
    }

    const layers = BLINK_CONTROLS.filter(([ctl]) => b0.morph[ctl]).map(([ctl]) => dict[ctl]);
    if(st.rimMorph) layers.push(...st.rimMorph);
    const texs = layers.length ? morphTextures(st, g).map((tex) => ({ tex, lay: morphLayout(tex, g, mn, layers) })) : [];
    if (due()) yield;
    if(st.rimMorph)for(const i of [dict.medialLeft,dict.medialRight,dict.sealLeft,dict.sealRight])clear(mp[i].array);
    if(st.rimMorph)for(const i of [dict.sealLeft,dict.sealRight])clear(mn[i].array);
    if(st.rimMorph)for(const i of [dict.rollLeft,dict.rollRight,dict.supportLeft,dict.supportRight,dict.liningLeft,dict.liningRight,dict.tuckLeft,dict.tuckRight,dict.drapeLeft,dict.drapeRight,dict.lidFacingLeft,dict.lidFacingRight,dict.unfoldLeft,dict.unfoldRight,dict.temporalLeft,dict.temporalRight,dict.innerFoldLeft,dict.innerFoldRight,dict.edgeSealLeft,dict.edgeSealRight,dict.foldReserveLeft,dict.foldReserveRight,dict.innerSlideLeft,dict.innerSlideRight,dict.cornerGlideLeft,dict.cornerGlideRight,dict.cornerCloseLeft,dict.cornerCloseRight]){
        clear(mp[i].array);
        clear(mn[i].array);
    }

    const kept = new Map(), once = (k, make) => { if (!kept.has(k)) kept.set(k, make()); return kept.get(k); };
    if (!fev) {
        for (const [ctl] of BLINK_CONTROLS) if (b0.morph[ctl]) mn[dict[ctl]].array.set(b0.morph[ctl]);
        for (const [ctl] of BLINK_CONTROLS) if (b0.pos[ctl]) mp[dict[ctl]].array.set(b0.pos[ctl]);
        if (lf && b0.lidfold) { for (let i = 0; i < head.n; i++) lf.setXY(i, b0.lidfold[2 * i], b0.lidfold[2 * i + 1]); lf.needsUpdate = true; }
    } else {
        const H = fev.H, n = head.n;
        if (!st.lids) {
            const si = g.attributes.skinIndex, sw = g.attributes.skinWeight, names = mesh.skeleton.bones.map((b) => b.name), key = [fixed(head.pos0), fixed(head.nrm0), fixed(g.index.array), si.array, sw.array, names.join()];
            let T = LIDS.get(key);
            if (!T) {
                if (due(6)) yield;
                const V0 = new Float64Array(3 * n), N0 = new Float64Array(3 * n);
                for (let i = 0; i < 3 * n; i++) { V0[i] = head.pos0[i] * 1000.0; N0[i] = head.nrm0[i]; }
                key[3] = si.array.slice(); key[4] = sw.array.slice();
                const L = new Lids(); yield* L.build(V0, g.index.array, key[3], key[4], names);
                T = LIDS.set(key, { L, V0, N0 });
            }
            st.lids = { ...T, L: T.L.of(si) };
            for (const sd of ['L', 'R']) { if (due(4)) yield; st.lids.L.side(sd); }
        }
        if (due(1)) yield;
        const { L, V0, N0 } = st.lids, split = H.split, P = new Float64Array(3 * n), N = new Float64Array(3 * n), Ns = new Float64Array(3 * n), wid = L.wid;
        const dH = fev.ev.hingeHead ? fev.ev.hingeHead.map((x,i)=>(x-H.headBase[i])*.001) : fev.dHead;
        for (let v = 0; v < n; v++) { const w = 3 * split[v]; P[3 * v] = V0[3 * v] + dH[w] * 1000.0; P[3 * v + 1] = V0[3 * v + 1] + dH[w + 1] * 1000.0; P[3 * v + 2] = V0[3 * v + 2] + dH[w + 2] * 1000.0; }
        if (due(3)) yield;
        L.carry(P, N0, N, Ns);
        if (due(2)) yield;
        const piv = {};
        H.jointNames.forEach((nm, i) => { piv[nm] = [fev.ev.joints[3 * i], fev.ev.joints[3 * i + 1], fev.ev.joints[3 * i + 2]]; });
        for (const [i, [ctl, sd]] of BLINK_CONTROLS.entries()) {
            if (due(4)) yield;

            const s = L.shade(P, N, sd, piv, fev.blink[i], Ns, b0.morph[ctl] ? mn[dict[ctl]].array : null, b0.pos[ctl] ? mp[dict[ctl]].array : null);
            if (lf) {
                if (lf.isInterleavedBufferAttribute && !lf.normalized) for (let v = 0, D = lf.data.array, o = lf.offset + i; v < n; v++, o += lf.data.stride) D[o] = s.mask[wid[v]];
                else for (let v = 0; v < n; v++) { if (i === 0) lf.setX(v, s.mask[wid[v]]); else lf.setY(v, s.mask[wid[v]]); }
            }
            if (due(1)) yield;
            if(st.rimMorph){
                const medial=mp[i?dict.medialRight:dict.medialLeft].array, j=i?dict.rollRight:dict.rollLeft;
                L.medial(P,sd,piv,fev.blink[i],medial);
                L.seal(P,sd,piv,fev.blink[i],medial,mp[i?dict.sealRight:dict.sealLeft].array,s.shut);
                if (due(1)) yield;
                fitLowerRoll(L,P,N,sd,piv,g.index.array,mp[j].array,mn[j].array,st.gazeKeys,st.cheekDepth,Ns);
            }
        }
        if (lf) lf.needsUpdate = true;
    }
    if(st.rimMorph){
        const [left,right]=st.rimMorph.map(i=>mp[i].array);
        if (due(1)) yield;
        yield* fitSmile178(st,head,once);
        if (due(1)) yield;
        yield* fitCheek188(st,head);
        if (st.lids) {
            const tools = { turnInto, touchedBy, normalsAt, net: st.lids.L.net, lies: () => once('mm', () => inMillimetres(st, head)) };
            if (due(1)) yield;
            yield* fitExpressions(st, head, tools);
            if (st.api) {
                st.carryHairs = () => carryHairs(st, st.api.faceHair?.brows?.meshes, morphTextures); st.api.carryHairs = () => through(st.carryHairs());
                st.api.refitExpressions = () => { through(fitExpressions(st, head, { ...tools, lies: () => inMillimetres(st, head), again: true })); const r = st.recOf('mouth_lining'); if (r?.geo.morphAttributes.position) through(fitExpressions(st, r, { again: true })); st.api.carryHairs(); };
            }
        }
        if (due(2)) yield;
        fitPuff(st, head, once);
        if (due(2)) yield;

        const tg = st.recOf('tongue')?.geo.morphAttributes, tongues = tg?.normal?.length ? morphTextures(st.recOf('tongue'), st.recOf('tongue').geo).map((tex) => ({ tex, lay: morphLayout(tex, st.recOf('tongue').geo, tg.normal, tg.normal.map((_, i) => i)) })) : [];
        fitTongue(st, head);
        if (due(2)) yield;
        keepInside(st, head);
        if (due(1)) yield;
        fitSpeechTongue(st, { weldIds, surfaceNormals, turnInto });
        for (const { tex, lay } of tongues) if (lay) {
            const D = tex.image.data, n = tg.position[0].count; for (let i = 0; i < tg.position.length; i++) for (let v = 0, A = tg.position[i].array, B = tg.normal[i].array; v < n; v++) for (let c = 0, o = i * lay.per + v * lay.step; c < 3; c++) { D[o + c] = A[3 * v + c]; D[o + 4 + c] = B[3 * v + c]; }
            tex.needsUpdate = true;
        }
        if (due(2)) yield;
        fitSpeechLining(st, head);
        if (due(1)) yield;
        st.api?.rereadMouth?.();
        if (due(1)) yield;
        lipRelease239(st,head,once);
        yield* fitLining178(st,once);
        clear(left); clear(right);
        if(fev?.ev.rimDelta){
            const d=fev.ev.rimDelta;
            for(let j=0;j<head.n;j++){
                const w=3*fev.H.split[j], k=3*j;
                const a=head.pos0[k]>0?left:right;
                a[k]=d[w]*1e-3;
                a[k+1]=d[w+1]*1e-3;
            }
        }
    }
    if(st.rimMorph && fev && st.ctx.vrm.scene.userData.downClosure){
        for(const sd of ['L','R']) { if (due(1)) yield; yield* fitLidSupport(st,fev,head,sd,mp,mn,dict,once); }
        if (due(1)) yield;
        if(!st.lidSkin) bindLidSkin(st,head);
        if (due(1)) yield;
        yield* meetLids(st, fev, head, mp, mn, dict);
        if (due(1)) yield;
        yield* settleHood(st, fev, head, mp, mn, dict, once);
    }

    for (const { tex, lay } of texs) {
        if (!lay) {
            if (!st.morphWarned) { st.morphWarned = true; console.warn('[human identity] three\'s morph texture is not laid out as r184\'s: the blink keeps the lid shading of the face before'); }
            continue;
        }
        const D = tex.image.data, n = head.n;
        for (const i of layers) {
            const A = mn[i].array, o = i * lay.per + 4;
            for (let j = 0; j < n; j++) { const q = o + j * lay.step; D[q] = A[3 * j]; D[q + 1] = A[3 * j + 1]; D[q + 2] = A[3 * j + 2]; }

            const B = mp && isPlain(mp[i]) ? mp[i].array : null, op = i * lay.per;
            if (B) for (let j = 0; j < n; j++) { const q = op + j * lay.step; D[q] = B[3 * j]; D[q + 1] = B[3 * j + 1]; D[q + 2] = B[3 * j + 2]; }
        }
        tex.needsUpdate = true;
    }
    st.blinkDue = null;

    st.blinkInfo = { textures: texs.length, written: texs.filter((x) => x.lay).length, ms: performance.now() - t0, n: (st.blinkInfo?.n || 0) + 1 };
    if (st.info) st.info.blink_textures = st.blinkInfo;
}

const HOOD_OFF_DEG = [10, 24];

function lidWeights(b, deg, level, gap) {
    const s = (x) => lidStep(0, 1, x), shut = s((b - 0.35) / 0.65), fold = 1 - s(deg / 25), early = s(b / 0.45);
    return { eyeBlink: b, arc: early + (1 - s((b - 0.465) / 0.315)) * (s((b - 0.20) / 0.72) - early), medial: b * (0.91 + 0.39 * b), seal: s((b - 0.57) / 0.40),
        lining: shut, innerFold: s((b - 0.07) / 0.85), tuck: fold, foldReserve: fold, drape: Math.min(1.5, deg / 30) * s(deg / 6),
        temporal: s(b / 0.80) * level + gap * shut, edgeSeal: s((b - 0.12) / 0.86), innerSlide: b, cornerClose: s((b - 0.58) / 0.40) };
}

const MEET = { STEP: 0.25, OVER_MM: 0.1, CAP_MM: 2.8, UP_CAP_MM: 0.8, BELOW_DEG: 20, FALL_MM: [1.0, 7.5], UP_FALL_MM: [0.8, 5.0], WIDE_MM: [0.6, 4.0], WIDE: 22, CORNER_MM: 1.2, OPEN_MM2: 0.3, TIMES: 4, BEHIND_MM: 0.3, BELOW_IN_MM: 0.9, EVEN_MM: [1.5, 4.5], EVEN: 8, TURNED: [0.06, 0.05, 6, 40] };

function* meetLids(st, fev, head, mp, mn, dict) {

    const n = head.n, F = head.geo.index.array, L = st.lids.L, { position: P, normal: N } = head.geo.attributes, state = st.ctx.vrm.scene.userData, rad = Math.PI / 180, met = st.meet = {};
    for (const [q, key] of [[0, 'Left'], [1, 'Right']]) {
        const sd = key[0], j = 3 * st.jointAt.get('eye_' + sd), o = [st.J[j], st.J[j + 1], st.J[j + 2]], U = L.jointWeight('lid_upper_' + sd), B = L.jointWeight('lid_lower_' + sd), E = L.jointWeight('eye_' + sd), ball = (st.ctx.vrm.scene.getObjectByName(`eye_${sd}_mesh`)?.userData?.globe_mm ?? 24) / 2;
        const ring = new Set(fev.H.meta.eye_pass.margin_welded[sd]), split = fev.H.split, ids = [], at = new Int32Array(n).fill(-1);

        let a = null, b = null;
        for (let i = 0; i < n; i++) {
            const x = 1e3 * (P.getX(i) - o[0]), y = 1e3 * (P.getY(i) - o[1]), z = 1e3 * (P.getZ(i) - o[2]);
            if (Math.abs(x) < 20 && Math.abs(y) < 16 && z > -4) { at[i] = ids.length; ids.push(i); }
            if (ring.has(split[i])) { if (!a || x < a[0]) a = [x, y]; if (!b || x > b[0]) b = [x, y]; }
        }
        if (due(1)) yield;
        if (!a || b[0] - a[0] < 12) continue;
        const room = state.levelClearance?.[key] || [0, 0], m = ids.length, low = new Uint8Array(m), list = [], up = BLINK_SHARE * fev.blink[q], lo = (BLINK_SHARE - 1) * fev.blink[q], cu = Math.cos(up * rad) - 1, su = Math.sin(up * rad), cl = Math.cos(lo * rad) - 1, sl = Math.sin(lo * rad);
        const T = Object.entries(lidWeights(1, up, state.temporalRest?.[key] ?? 0, state.levelClearance?.[key]?.[2] || 0)).filter(([t, w]) => w && dict[t + key] != null).map(([t, w]) => [w, mp[dict[t + key]].array, mn[dict[t + key]].array]);
        for (let t = 0; t < F.length; t += 3) if (at[F[t]] >= 0 && at[F[t + 1]] >= 0 && at[F[t + 2]] >= 0) list.push(at[F[t]], at[F[t + 1]], at[F[t + 2]]);
        const tris = Int32Array.from(list);

        const p = new Float64Array(3 * m), C = new Float64Array(m), S = new Float64Array(m), nn = new Float64Array(3 * m);
        ids.forEach((i, v) => {
            const k = 3 * i, w = 3 * v, u = U[i], l = B[i]; let x = P.getX(i) - o[0], y = P.getY(i) - o[1], z = P.getZ(i) - o[2], e = N.getX(i), f = N.getY(i), g = N.getZ(i);
            low[v] = 1e3 * y < a[1] + (b[1] - a[1]) * (1e3 * x - a[0]) / (b[0] - a[0]) ? 1 : 0;
            for (const [s, dp, dn] of T) { x += s * dp[k]; y += s * dp[k + 1]; z += s * dp[k + 2]; e += s * dn[k]; f += s * dn[k + 1]; g += s * dn[k + 2]; }
            const c = C[v] = 1 + u * cu + l * cl, s = S[v] = u * su + l * sl;
            p[w] = 1e3 * x; p[w + 1] = 1e3 * (c * y - s * z + u * room[0]); p[w + 2] = 1e3 * (s * y + c * z + u * room[1]) + u * BLINK_PUSH[0] + l * BLINK_PUSH[1]; nn[w] = e; nn[w + 1] = c * f - s * g; nn[w + 2] = s * f + c * g;
        });
        if (due(1)) yield;
        const H = MEET.STEP, X0 = -15, NX = Math.round(30 / H), Y0 = -9, NY = Math.round(16 / H), Z = new Float32Array(2 * NX * NY), v2 = new Float64Array(3 * m), first = p.slice();

        const look = (deg) => {
            const ce = Math.cos(deg * rad), se = Math.sin(deg * rad), hx = 1 / H; Z.fill(-1e9);
            for (let v = 0, w = 0; v < m; v++, w += 3) { v2[w] = (p[w] - X0) * hx; v2[w + 1] = (p[w + 1] * ce + p[w + 2] * se - Y0) * hx; v2[w + 2] = p[w + 2] * ce - p[w + 1] * se; }
            for (let t = 0; t < tris.length; t += 3) {
                const A = 3 * tris[t], D = 3 * tris[t + 1], G = 3 * tris[t + 2], az = v2[A + 2], dz = v2[D + 2], gz = v2[G + 2]; if (az < -2 && dz < -2 && gz < -2) continue;
                const ax = v2[A], ay = v2[A + 1], dx = v2[D] - ax, dy = v2[D + 1] - ay, gx = v2[G] - ax, gy = v2[G + 1] - ay, ar = dx * gy - dy * gx; if (ar < 1e-9 && ar > -1e-9) continue;
                const x0 = Math.max(0, Math.ceil(ax + Math.min(0, dx, gx))), x1 = Math.min(NX - 1, Math.floor(ax + Math.max(0, dx, gx))), y0 = Math.max(0, Math.ceil(ay + Math.min(0, dy, gy))), y1 = Math.min(NY - 1, Math.floor(ay + Math.max(0, dy, gy)));
                const o2 = low[tris[t]] + low[tris[t + 1]] + low[tris[t + 2]] > 1 ? NX * NY : 0;
                for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
                    const w1 = ((x - ax) * gy - (y - ay) * gx) / ar, w2 = (dx * (y - ay) - dy * (x - ax)) / ar; if (w1 < 0 || w2 < 0 || w1 + w2 > 1) continue;
                    const z = az + (dz - az) * w1 + (gz - az) * w2, k = o2 + y * NX + x; if (z > Z[k]) Z[k] = z;
                }
            }
            const r = { bare: new Float64Array(NX), up: new Float64Array(NX).fill(NaN), upZ: new Float64Array(NX).fill(NaN), lo: new Float64Array(NX).fill(NaN), loZ: new Float64Array(NX).fill(NaN), front: new Float64Array(NX).fill(NaN) };
            for (let x = 0; x < NX; x++) for (let y = 0, gx = x * H + X0; y < NY; y++) {
                const gy = y * H + Y0, d = ball * ball - gx * gx - gy * gy, b = d > 0 ? Math.sqrt(d) : -1, k = y * NX + x, u = Z[k], l = Z[k + NX * NY];
                if (u > b && Number.isNaN(r.up[x])) { r.up[x] = gy; r.upZ[x] = u; } if (l > b) { r.lo[x] = gy; r.loZ[x] = l; if (l > u) r.front[x] = gy; } if (d > 0 && u <= b && l <= b) r.bare[x] += H;
            }
            return r;
        };
        const blur = (r, reach) => { const o2 = new Float64Array(NX); for (let x = 0; x < NX; x++) { let s = 0, w = 0; for (let k = -reach; k <= reach; k++) { const g = Math.exp(-2 * (k / reach) ** 2), y = Math.min(NX - 1, Math.max(0, x + k)); s += g * r[y]; w += g; } o2[x] = s / w; } return o2; };
        const whole = (y) => { const r = y.slice(); let k = r.findIndex(Number.isFinite); if (k < 0) return r.fill(0); r.fill(r[k], 0, k); for (; k < NX; k++) if (!Number.isFinite(r[k])) r[k] = r[k - 1]; return r; };
        const take = (r, x) => { const f = Math.min(NX - 1.001, Math.max(0, (x - X0) / H)), k = Math.floor(f); return r[k] * (1 - f + k) + r[k + 1] * (f - k); };

        const end = b[0] + 0.3, start = a[0] - 0.3, inside = Float64Array.from({ length: NX }, (_, x) => { const dx = x * H + X0; return dx <= start || dx >= end ? 0 : lidStep(0, MEET.CORNER_MM, end - dx) * lidStep(0, MEET.CORNER_MM, dx - start); });
        const total = (r) => r.reduce((s, v, x) => s + (inside[x] > 0 ? v * H : 0), 0), l0 = look(0); if (due(1)) yield; const u0 = look(MEET.BELOW_DEG), before = total(l0.bare); let after = before; const sum = new Float64Array(NX);
        if (before > MEET.OPEN_MM2 || total(u0.bare) > 2 * MEET.OPEN_MM2) {

            const nb = Array.from({ length: m }, () => new Set()), wid = new Map(), one = ids.map((i, v) => { const w = L.wid[i]; if (!wid.has(w)) wid.set(w, v); return wid.get(w); }), lining = ids.map((i) => E[i] > 0.01);
            for (let t = 0; t < tris.length; t += 3) for (let k = 0; k < 3; k++) { const x = one[tris[t + k]], y = one[tris[t + (k + 1) % 3]]; if (x !== y && !lining[x] && !lining[y]) { nb[x].add(y); nb[y].add(x); } }
            const tip = ids.findIndex((i) => ring.has(split[i]) && Math.abs(1e3 * (P.getX(i) - o[0]) - (q ? a[0] : b[0])) < 1e-6), T3 = [p[3 * tip], p[3 * tip + 1], p[3 * tip + 2]], soft = [];
            for (let v = 0; v < m; v++) if (one[v] === v && !lining[v] && nb[v].size > 2) { const w = 1 - lidStep(MEET.EVEN_MM[0], MEET.EVEN_MM[1], Math.hypot(p[3 * v] - T3[0], p[3 * v + 1] - T3[1], 0.6 * (p[3 * v + 2] - T3[2]))); if (w > 0) soft.push([v, 0.6 * w]); }
            for (let time = 0; time < MEET.EVEN; time++) {
                const next = soft.map(([v, w]) => { let x = 0, y = 0, z = 0; for (const u of nb[v]) { x += p[3 * u]; y += p[3 * u + 1]; z += p[3 * u + 2]; } const n = nb[v].size; return [p[3 * v] + w * (x / n - p[3 * v]), p[3 * v + 1] + w * (y / n - p[3 * v + 1]), p[3 * v + 2] + w * (z / n - p[3 * v + 2])]; });
                soft.forEach(([v], k) => { p[3 * v] = next[k][0]; p[3 * v + 1] = next[k][1]; p[3 * v + 2] = next[k][2]; });
            }
            for (let v = 0; v < m; v++) if (one[v] !== v) for (let k = 0; k < 3; k++) p[3 * v + k] = p[3 * one[v] + k];

            if (due(1)) yield;
            const S0 = look(0), edge = whole(S0.up), even = blur(blur(edge, 8), 8), line = edge.map((y, x) => y + inside[x] * Math.min(MEET.UP_CAP_MM, Math.max(-MEET.UP_CAP_MM, even[x] - y)));
            const slide = (v, s) => { const w = 3 * v, t = s / Math.max(5, p[w + 2]), c = Math.cos(t), e = Math.sin(t), y = p[w + 1], z = p[w + 2]; p[w + 1] = c * y + e * z; p[w + 2] = c * z - e * y; };
            for (let v = 0; v < m; v++) if (!low[v] && U[ids[v]] > 0.02) { const x = p[3 * v], s = (take(line, x) - take(edge, x)) * (1 - lidStep(MEET.UP_FALL_MM[0], MEET.UP_FALL_MM[1], p[3 * v + 1] - take(edge, x))); if (Math.abs(s) > 1e-3) slide(v, s); }

            const hi = whole(S0.upZ), dl = whole(S0.loZ); let at0 = whole(S0.lo);
            let step = blur(line.map((y, x) => Math.min(MEET.CAP_MM, Math.max(0, y + MEET.OVER_MM - at0[x])) * inside[x]), 3).map((r, x) => r * inside[x]), fore = blur(step.map((r, x) => Math.min(1.2 * r, Math.max(-1.2 * r, hi[x] - MEET.BEHIND_MM - dl[x]))), 3);
            for (let time = 0; time < MEET.TIMES; time++) {
                if (due(1)) yield;
                const wide = blur(step, MEET.WIDE), wideZ = fore && blur(fore, MEET.WIDE);
                for (let v = 0; v < m; v++) {
                    if (!low[v]) continue; const x = p[3 * v], d = take(at0, x) - p[3 * v + 1], g = lidStep(MEET.WIDE_MM[0], MEET.WIDE_MM[1], d), f = 1 - lidStep(MEET.FALL_MM[0], MEET.FALL_MM[1], d), s = (take(step, x) * (1 - g) + take(wide, x) * g) * f;
                    if (!(Math.abs(s) > 1e-3)) continue;
                    if (fore) { p[3 * v + 1] += s; p[3 * v + 2] += (take(fore, x) * (1 - g) + take(wideZ, x) * g) * f; } else slide(v, s);
                }
                fore = null; for (let x = 0; x < NX; x++) sum[x] += step[x];
                if (due(1)) yield;
                const now = look(0); if (due(1)) yield; const under = look(MEET.BELOW_DEG); after = total(now.bare); at0 = whole(now.lo);

                const more = now.bare.map((r, x) => { let k = 0; for (let y = Math.max(0, x - 2); y <= Math.min(NX - 1, x + 2); y++) k = Math.max(k, now.bare[y], (y * H + X0 > start + MEET.BELOW_IN_MM && y * H + X0 < end - MEET.BELOW_IN_MM) ? under.bare[y] : 0); const over = now.front[x] - line[x] - 2.5 * MEET.OVER_MM; return k > 0.05 ? k : over > 0 ? -over : 0; });
                step = blur(more, 3).map((r, x) => Math.min(r, Math.max(0, MEET.CAP_MM - sum[x])) * inside[x]);
                if (!step.some((s) => Math.abs(s) > 0.05)) break;
            }
        }
        met[key] = { before, after, most: Math.max(...sum) };
        {
            const [least, size, rounds, steps] = MEET.TURNED, tipX = q ? a[0] : b[0], out = q ? -1 : 1, tv = ids.findIndex((i) => ring.has(split[i]) && Math.abs(1e3 * (P.getX(i) - o[0]) - tipX) < 1e-6);
            const same = new Map(), twin = ids.map((i, v) => { const w = L.wid[i]; if (!same.has(w)) same.set(w, []); same.get(w).push(v); return same.get(w); }), WX = 60, WY = 72, near = new Float32Array(WX * WY), who = new Int32Array(WX * WY);
            for (let go = 0; go < rounds && tv >= 0; go++) {
                let most = 0;
                for (const az of [0, 22 * out]) {
                    if (due(1)) yield;

                    const ca = Math.cos(az * rad), sa = Math.sin(az * rad), px = (v) => p[3 * v] * ca - p[3 * v + 2] * sa, pz = (v) => p[3 * v + 2] * ca + p[3 * v] * sa, U0 = px(tv) - 7.5, V0 = p[3 * tv + 1] - 9; near.fill(-1e9); who.fill(-1);
                    for (let t = 0; t < tris.length; t += 3) {
                        const [A, D, G] = [tris[t], tris[t + 1], tris[t + 2]], ax = (px(A) - U0) * 4, ay = (p[3 * A + 1] - V0) * 4, dx = (px(D) - U0) * 4 - ax, dy = (p[3 * D + 1] - V0) * 4 - ay, gx = (px(G) - U0) * 4 - ax, gy = (p[3 * G + 1] - V0) * 4 - ay, ar = dx * gy - dy * gx; if (Math.abs(ar) < 1e-9) continue;
                        const x0 = Math.max(0, Math.ceil(ax + Math.min(0, dx, gx))), x1 = Math.min(WX - 1, Math.floor(ax + Math.max(0, dx, gx))), y0 = Math.max(0, Math.ceil(ay + Math.min(0, dy, gy))), y1 = Math.min(WY - 1, Math.floor(ay + Math.max(0, dy, gy))); if (x0 > x1 || y0 > y1) continue; const az_ = pz(A), dz = pz(D) - az_, gz = pz(G) - az_;
                        for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const u = ((x - ax) * gy - (y - ay) * gx) / ar, w = (dx * (y - ay) - dy * (x - ax)) / ar; if (u < 0 || w < 0 || u + w > 1) continue; const z = az_ + dz * u + gz * w, k = y * WX + x; if (z > near[k]) { near[k] = z; who[k] = ar < 0 ? t : -1; } }
                    }
                    const T = new Set(); let seen = 0; for (let k = 0; k < who.length; k++) if (who[k] >= 0) { T.add(who[k]); seen += 1 / 16; } most = Math.max(most, seen); if (seen <= least) continue;
                    for (let k = 0; k < steps; k++) {
                        let bad = 0;
                        for (const t of T) {
                            const [A, D, G] = [tris[t], tris[t + 1], tris[t + 2]], ax = px(A), ay = p[3 * A + 1], dx = px(D) - ax, dy = p[3 * D + 1] - ay, gx = px(G) - ax, gy = p[3 * G + 1] - ay, ar = dx * gy - dy * gx; if (ar >= 2 * size) continue; bad++;
                            const gd = [gy, -gx], gg = [-dy, dx], ga = [-gd[0] - gg[0], -gd[1] - gg[1]], n2 = gd[0] ** 2 + gd[1] ** 2 + gg[0] ** 2 + gg[1] ** 2 + ga[0] ** 2 + ga[1] ** 2, s = Math.min(1, .6 * (2.2 * size - ar) / Math.max(n2, .05));
                            for (const [v, g] of [[A, ga], [D, gd], [G, gg]]) { const l = Math.hypot(...g) * s, f = l > .12 ? .12 / l : 1; for (const u of twin[v]) { p[3 * u] += f * s * g[0] * ca; p[3 * u + 2] -= f * s * g[0] * sa; p[3 * u + 1] += f * s * g[1]; } }
                        }
                        if (!bad) break;
                    }
                }
                if (most <= least) break;
            }
        }
        if (!p.some((v, k) => v !== first[k])) continue;
        if (due(1)) yield;

        const X = mp[dict['edgeSeal' + key]].array, Y = mn[dict['edgeSeal' + key]].array, f3 = tris, wid = new Int32Array(m), seen = new Map(); ids.forEach((i, v) => { const w = L.wid[i]; if (!seen.has(w)) seen.set(w, seen.size); wid[v] = seen.get(w); });
        const acc = new Float64Array(3 * seen.size), n0 = surfaceNormals(first, f3, wid, seen.size, new Float64Array(3 * m), acc), n1 = surfaceNormals(p, f3, wid, seen.size, new Float64Array(3 * m), acc), r = [0, 0, 0];
        ids.forEach((i, v) => {
            const k = 3 * i, w = 3 * v, c = C[v], s = S[v], d = c * c + s * s, dy = 1e-3 * (p[w + 1] - first[w + 1]), dz = 1e-3 * (p[w + 2] - first[w + 2]);
            X[k] += 1e-3 * (p[w] - first[w]);
            if (dy || dz) { X[k + 1] += (c * dy + s * dz) / d; X[k + 2] += (c * dz - s * dy) / d; }
            const l = Math.hypot(nn[w], nn[w + 1], nn[w + 2]); if (l < 1e-6 || Math.abs(p[w]) > 16 || Math.abs(p[w + 1]) > 13 || n0[w] * n1[w] + n0[w + 1] * n1[w + 1] + n0[w + 2] * n1[w + 2] > 0.99999) return;
            turnInto(r, 0, n0[w], n0[w + 1], n0[w + 2], n1[w], n1[w + 1], n1[w + 2], nn[w] / l, nn[w + 1] / l, nn[w + 2] / l);
            const ex = r[0] * l - nn[w], ey = r[1] * l - nn[w + 1], ez = r[2] * l - nn[w + 2]; Y[k] += ex; Y[k + 1] += (c * ey + s * ez) / d; Y[k + 2] += (c * ez - s * ey) / d;
        });
    }
}
function* settleHood(st, fev, head, mp, mn, dict, once) {
    const sides = ['Left', 'Right'];
    for (const key of sides) clear(mn[dict['seal' + key]].array);
    if (!fev.aged) return;
    const n = head.n, L = st.lids.L, { net, wid } = L, own = Float64Array.from(rowsOf(head.geo.attributes.normal)), state = st.ctx.vrm.scene.userData, rad = Math.PI / 180;

    const { base, na: rest } = lies(once, head, L);
    const eyes = sides.map((key, q) => {
        const sd = key[0], j = 3 * st.jointAt.get('eye_' + sd), o = [st.J[j], st.J[j + 1], st.J[j + 2]], U = L.jointWeight('lid_upper_' + sd), B = L.jointWeight('lid_lower_' + sd), E = L.jointWeight('eye_' + sd), in_ = new Uint8Array(n), ids = [], act = [];
        for (let i = 0; i < n; i++) if (Math.hypot(base[3 * i] - o[0], base[3 * i + 1] - o[1]) < 0.030 && base[3 * i + 2] > o[2] - 0.012) { in_[i] = 1; if (!(E[i] > 0.01 || !(U[i] > 0.004 || B[i] > 0.004))) act.push(i); }
        const places = [...new Set(act.map((i) => wid[i]))], met = new Uint8Array(n);
        for (const w of places) for (let e = net.at[w]; e < net.at[w + 1]; e++) for (let c = 0; c < 3; c++) { const i = net.F[net.tri[e] + c]; if (!met[i]) { met[i] = 1; if (in_[i]) ids.push(i); } }
        return { key, blink: fev.blink[q], o, ids, act, places, U, B };
    });

    const at = function* (b) {
        const p = base.slice(), now = new Float64Array(3 * n), want = new Float64Array(3 * n), f = new Float64Array(3 * net.nw);
        for (const e of eyes) {
            if (due(1)) yield;
            const up = BLINK_SHARE * e.blink * b, lo = (BLINK_SHARE - 1.0) * e.blink * b, W = lidWeights(b, up, state.temporalRest?.[e.key] ?? 0, state.levelClearance?.[e.key]?.[2] || 0);
            const T = Object.entries(W).filter(([t, w]) => w && dict[t + e.key] != null).map(([t, w]) => [w, mp[dict[t + e.key]].array, mn[dict[t + e.key]].array]);
            const cu = Math.cos(up * rad) - 1, su = Math.sin(up * rad), cl = Math.cos(lo * rad) - 1, sl = Math.sin(lo * rad);
            for (const i of e.ids) {
                const k = 3 * i, u = e.U[i], l = e.B[i];
                let x = base[k], y = base[k + 1] - e.o[1], z = base[k + 2] - e.o[2];
                for (const [w, dp] of T) { x += w * dp[k]; y += w * dp[k + 1]; z += w * dp[k + 2]; }
                const co = 1 + u * cu + l * cl, si = u * su + l * sl;
                p[k] = x; p[k + 1] = e.o[1] + co * y - si * z; p[k + 2] = e.o[2] + si * y + co * z + 1e-3 * b * (u * BLINK_PUSH[0] + l * BLINK_PUSH[1]);
            }
            if (due(1)) yield;
            for (const i of e.act) {
                const k = 3 * i; let a = own[k], c = own[k + 1], d = own[k + 2];
                for (const [w, , dn] of T) { a += w * dn[k]; c += w * dn[k + 1]; d += w * dn[k + 2]; }
                now[k] = a; now[k + 1] = c; now[k + 2] = d;
            }
        }
        for (const e of eyes) {
            if (due(1)) yield;
            const up = BLINK_SHARE * e.blink * b, lo = (BLINK_SHARE - 1.0) * e.blink * b, cu = Math.cos(up * rad) - 1, su = Math.sin(up * rad), cl = Math.cos(lo * rad) - 1, sl = Math.sin(lo * rad);
            normalsAt(net, p, e.places, f);
            for (const i of e.act) {
                const k = 3 * i, o = 3 * wid[i], u = e.U[i], v = e.B[i], C = 1 + u * cu + v * cl, D = u * su + v * sl, q = C * C + D * D, x = f[o], y = (C * f[o + 1] + D * f[o + 2]) / q, z = (C * f[o + 2] - D * f[o + 1]) / q, l = Math.max(1e-9, Math.hypot(x, y, z));

                if (rest[o] * x + rest[o + 1] * y + rest[o + 2] * z < -0.6 * l) { want[k] = x / l; want[k + 1] = y / l; want[k + 2] = z / l; }
                else turnInto(want, k, rest[o], rest[o + 1], rest[o + 2], x / l, y / l, z / l, own[k], own[k + 1], own[k + 2]);
            }
        }
        return { now, want };
    };
    const half = yield* at(0.5), shut = yield* at(1.0), r = [0, 0, 0], miss = (S, k) => {
        const { now, want } = S, l = Math.max(1e-9, Math.hypot(now[k], now[k + 1], now[k + 2])), c = (now[k] * want[k] + now[k + 1] * want[k + 1] + now[k + 2] * want[k + 2]) / l;
        const g = lidStep(HOOD_OFF_DEG[0], HOOD_OFF_DEG[1], Math.acos(Math.min(1, Math.max(-1, c))) / rad);
        for (let a = 0; a < 3; a++) r[a] = g * (want[k + a] * l - now[k + a]);
        return r;
    };
    if (due(1)) yield;
    for (const e of eyes) {
        const X = mn[dict['eyeBlink' + e.key]].array, Y = mn[dict['seal' + e.key]].array;
        for (const i of e.act) {
            const k = 3 * i, [a, b, c] = miss(half, k), [u, v, w] = miss(shut, k);
            X[k] += 2 * a; X[k + 1] += 2 * b; X[k + 2] += 2 * c;
            Y[k] = u - 2 * a; Y[k + 1] = v - 2 * b; Y[k + 2] = w - 2 * c;
        }
    }
}

const BLINK_REST = 0.25;
function settleBlink(st, t) {
    const due = st.blinkDue;
    if (!due || st.bodyKey === '') return;

    if (t == null || t < due.at || t - due.at >= BLINK_REST) try { through(settleSteps(st)); } catch (e) { st.blinkDue = null; console.error(`[Bestiary] human: the shut lids and the smile of this face were not fitted (${e.message})`); }
}

function* lashesAgain(st) {
    const some = (st.coats || []).filter((r) => r.part === 'lashes' && r.moved); if (!some.length) return;
    if (due(2)) yield; yield* writeCoats(st, st.bodyEv, st.faceEv, some);
    for (const r of some) { if (due(1)) yield; r.geo.userData.lashLever?.(); yield* seatLowerLashes(st, r); if (r.drySteps) yield* r.drySteps(); }
}

export function* settleSteps(st) {
    if (!st?.blinkDue) return;
    yield* blinkTargets(st, st.faceEv);
    yield* lashesAgain(st);
    for(const r of st.coats||[])r.refreshDry?.();
    if (st.api?._shapesFitted) { if (due(2)) yield; yield* st.api._shapesFitted(); }
}

function restBinds({ dJ }, skel, { ids, t0, rot }) {
    for (let i = 0; i < ids.length; i++) {
        const j = ids[i];
        if (j < 0) continue;
        const e = skel.boneInverses[i].elements;
        if (rot[i]) {
            const dx = dJ[3 * j], dy = dJ[3 * j + 1], dz = dJ[3 * j + 2];
            e[12] = t0[3 * i] - (e[0] * dx + e[4] * dy + e[8] * dz); e[13] = t0[3 * i + 1] - (e[1] * dx + e[5] * dy + e[9] * dz);
            e[14] = t0[3 * i + 2] - (e[2] * dx + e[6] * dy + e[10] * dz);
            continue;
        }
        e[12] = t0[3 * i] - dJ[3 * j]; e[13] = t0[3 * i + 1] - dJ[3 * j + 1]; e[14] = t0[3 * i + 2] - dJ[3 * j + 2];
    }
}
function writeSkeleton(st, bev, fev) {
    const THREE = globalThis.THREE;
    const { nj, J0, J, dJ, dJbody, parent, local0, sk, ctx } = st;
    dJ.fill(0); dJbody.fill(0);
    if (bev) { dJbody.set(bev.dJ); dJ.set(bev.dJ); }
    if (fev) for (let i = 0; i < 3 * nj; i++) dJ[i] += fev.dJ[i];

    for (const j of st.turned) {
        let p = parent[j];
        while (p >= 0 && st.isTurned[p]) p = parent[p];
        for (let a = 0; a < 3; a++) { dJbody[3 * j + a] = p < 0 ? 0 : dJbody[3 * p + a]; dJ[3 * j + a] = p < 0 ? 0 : dJ[3 * p + a]; }
    }
    for (let i = 0; i < 3 * nj; i++) J[i] = J0[i] + dJ[i];
    const v = new THREE.Vector3();
    for (let j = 0; j < nj; j++) {
        if (st.isTurned[j]) continue;
        const p = parent[j];
        v.set(dJ[3 * j] - (p < 0 ? 0 : dJ[3 * p]), dJ[3 * j + 1] - (p < 0 ? 0 : dJ[3 * p + 1]), dJ[3 * j + 2] - (p < 0 ? 0 : dJ[3 * p + 2]));
        if (st.parentInv[j]) v.applyQuaternion(st.parentInv[j]);
        sk.bones[j].position.set(local0[3 * j] + v.x, local0[3 * j + 1] + v.y, local0[3 * j + 2] + v.z);
    }

    for (const [skel, rec] of st.skeletons()) restBinds(st, skel, rec);

    const hum = ctx.vrm.humanoid;
    for (const r of st.rig) {
        const p = r.pj;
        r.node.position.set(r.p0[0] + dJ[3 * r.j] - (p < 0 ? 0 : dJ[3 * p]), r.p0[1] + dJ[3 * r.j + 1] - (p < 0 ? 0 : dJ[3 * p + 1]),
            r.p0[2] + dJ[3 * r.j + 2] - (p < 0 ? 0 : dJ[3 * p + 2]));
        const nr = hum._normalizedHumanBones?.restPose?.[r.bone], rr = hum._rawHumanBones?.restPose?.[r.bone];
        if (nr) nr.position = r.node.position.toArray();
        if (rr) rr.position = sk.bones[r.j].position.toArray();
    }

    for (const [nm, j] of Object.entries(ctx.faceEval?.joints || {})) j.p0.copy(j.o.position);
    const jh = st.jointAt.get('head'), jl = st.jointAt.get('eye_L'), jr = st.jointAt.get('eye_R');

    for(const [side,id] of [['L',jl],['R',jr]]){
        const shell=st.recOf('eyeshell_'+side), size=shell?.mesh.userData.heights170;
        if(!size || id===undefined) continue;
        const a=shell.geo.attributes.position, X=3*id;
        let high=-1e4,low=1e4,medial=0,lateral=0;
        for(let v=0;v<80;v+=4) {
            const x=(side==='L'?1:-1)*1000*(a.getX(v)-st.J[X]), y=1000*(a.getY(v)-st.J[X+1]);
            if(Math.abs(x)<5) {high=Math.max(high,y);low=Math.min(low,y);}
            medial=Math.max(medial,-x);lateral=Math.max(lateral,x);
        }
        if (high>0 && high<9 && low<0 && low>-9 && Math.min(medial,lateral)>7 && Math.max(medial,lateral)<16)
            size.value.set(high,low,medial,lateral);
    }
    if (st.lookAt0 && jh !== undefined && jl !== undefined && jr !== undefined) {
        ctx.vrm.lookAt.offsetFromHeadBone.set(st.lookAt0.x + 0.5 * (dJ[3 * jl] + dJ[3 * jr]) - dJ[3 * jh],
            st.lookAt0.y + 0.5 * (dJ[3 * jl + 1] + dJ[3 * jr + 1]) - dJ[3 * jh + 1], st.lookAt0.z + 0.5 * (dJ[3 * jl + 2] + dJ[3 * jr + 2]) - dJ[3 * jh + 2]);
    }
    const ju = st.jointAt.get('lip_upper_C'), jw = st.jointAt.get('lip_lower_C');
    if (ctx.mcal && ju !== undefined && jw !== undefined) {
        ctx.mcal.d0 = fev ? Math.hypot(J[3 * ju] - J[3 * jw], J[3 * ju + 1] - J[3 * jw + 1], J[3 * ju + 2] - J[3 * jw + 2]) : st.d0;
    }
}

const COATS = new Tables(16), CHARTS = new Tables(4), CELLS = new Tables(4), NEAR = new Tables(16), SOLIDS = new Tables(8), SOCKETS = new Tables(4), ARMS = new Tables(4), WELDS = new Tables(8), RESTS = new Tables(8), JOINED = new Tables(4), NAPES = new Tables(4);
const rawOf = (a) => (a ? (a.isInterleavedBufferAttribute ? a.data.array : a.array) : null);

const FIXED = new WeakMap(), fixedOn = (src) => (src?.man?.anchors?.mesh === 'skin_HEAD' && src.cg?.parser ? src : null);
const listsAt = (src) => Promise.all(['verts', 'bary', 'card_vertices'].map((k) => src.cg.parser.getDependency('accessor', src.man.anchors[k])));
export function* readFirst(faceHair) {
    if (!solverTried) yield faceSolver();
    for (let l; (l = [faceHair?.brows, faceHair?.lashes].filter((s) => fixedOn(s) && !FIXED.has(s))).length;) yield Promise.all(l.map((s) => listsAt(s).then((a) => { FIXED.set(s, a); })));
}
const weldOnce = (rec, q) => WELDS.get([fixed(rec.pos0), q]) || WELDS.set([fixed(rec.pos0), q], weldIds(rec.pos0, rec.n, q));
function* makeCoats(st, ctls = null) {
    const api = st.api, ctx = st.ctx, head = st.recOf('skin_HEAD');
    const out = [];
    ctls ??= [['hair', api.coatCtl, null], ['brows', api.faceHair?.brows, ctx.faceHair?.brows], ['lashes', api.faceHair?.lashes, ctx.faceHair?.lashes]];
    for (const [part, ctl, src] of ctls) {
        if (!ctl) continue;
        const seen = new Set();
        for (const mesh of [...(ctl.meshes || []), ...(ctl.cap ? [ctl.cap] : [])]) {
            const g = mesh.geometry;
            if (seen.has(g) || !isPlain(g.attributes.position)) continue;
            seen.add(g);
            if (due(1)) yield;
            const pos = g.attributes.position, n = pos.count;
            const ctr = g.attributes._furcenter || g.attributes.furCenter || null;
            const rd = mesh !== ctl.cap ? g.attributes._rootdata || g.attributes.rootData || null : null;
            const si = g.attributes.skinIndex, sw = g.attributes.skinWeight;
            const rec = { part, ctl, mesh, geo: g, n, pos, pos0: copyOf(pos.array), ctr, ctr0: null, jw: null, ji: null, anchorOf: null, anchors: null, moved: false };
            if (ctr) rec.ctr0 = isPlain(ctr) && ctr.itemSize === 3 ? copyOf(ctr.array) : Float32Array.from({ length: 3 * n }, (_, k) => ctr.getComponent(Math.floor(k / 3), k % 3));

            const ids = si && sw && mesh.skeleton ? mesh.skeleton.bones.map((b) => st.boneAt.get(b.userData?.cardSupport ? b.parent : b) ?? -1) : null;

            const named = fixedOn(src) && mesh !== ctl.cap ? FIXED.get(src) ?? (yield listsAt(src)) : null, rooted = !named && rd;

            const off = part === 'hair' && mesh !== ctl.cap ? coatFrame(st, mesh) : null, cells = off ? skinSources(st).T : null;
            const key = [rec.pos0, ids && rawOf(si), ids && rawOf(sw), ids ? ids.join() : '', ...(named || [null, null, null]).map((a) => fixed(rawOf(a))), ...(rooted ? [rawOf(rd), rawOf(head.geo.attributes.uv), head.geo.index.array] : [null, null, null]).map(fixed), cells, off ? off.join() : ''];
            let T = COATS.get(key);
            if (due(1)) yield;
            if (!T) {
                T = { ji: null, jw: null, anchors: null, anchorOf: null, how: 'no anchors: by its joints only', skin: null };
                if (ids) {
                    T.ji = new Int32Array(4 * n); T.jw = new Float32Array(4 * n);
                    const I = rowsOf(si), W = rowsOf(sw);
                    for (let i = 0; i < 4 * n; i += 4) {
                        let tot = 0;
                        for (let c = i; c < i + 4; c++) tot += W[c];
                        for (let c = i; c < i + 4; c++) { T.ji[c] = ids[I[c]] ?? -1; T.jw[c] = W[c] / (tot || 1); }
                    }
                }
                if (due(1)) yield;
                if (named) {
                    const [verts, bary, cv] = named, m = verts.count;
                    T.anchors = { verts: new Int32Array(3 * m), bary: new Float32Array(3 * m) };
                    T.anchorOf = new Int32Array(n).fill(-1);
                    for (let k = 0; k < m; k++) {
                        for (let c = 0; c < 3; c++) { T.anchors.verts[3 * k + c] = verts.getComponent(k, c); T.anchors.bary[3 * k + c] = bary.getComponent(k, c); }
                        const f = cv.getX(k), cnt = cv.getY(k);
                        for (let i = f; i < f + cnt && i < n; i++) T.anchorOf[i] = k;
                    }
                    T.how = `${m} cards by the manifest's anchors`;
                } else if (rooted) {
                    const at = new Map(), verts = [], bary = [], lookup = yield* chartOf(head.geo);
                    T.anchorOf = new Int32Array(n).fill(-1);
                    let off = 0;
                    for (let i = 0, lu = NaN, lv = NaN, k = -1; i < n; i++) {
                        const u = rd.getX(i), v = rd.getY(i);
                        if (u !== lu || v !== lv) {
                            if (!(at.size & 127) && due()) yield;
                            const name = `${u},${v}`;
                            k = at.get(name); lu = u; lv = v;
                            if (k === undefined) {
                                const hit = lookup(u, v);
                                k = verts.length / 3;
                                at.set(name, k);
                                verts.push(hit.v[0], hit.v[1], hit.v[2]); bary.push(hit.b[0], hit.b[1], hit.b[2]);
                                if (!hit.inside) off++;
                            }
                        }
                        T.anchorOf[i] = k;
                    }
                    T.anchors = { verts: Int32Array.from(verts), bary: Float32Array.from(bary) };
                    T.how = `${at.size} roots by their UV on skin_HEAD's chart${off ? ` (${off} off the chart: the nearest triangle)` : ''}`;
                }
                if (off) {
                    const P0 = rec.pos0, X = new Float32Array(3 * n);
                    for (let i = 0; i < n; i++) { X[3 * i] = P0[3 * i] + off[0]; X[3 * i + 1] = P0[3 * i + 1] + off[1]; X[3 * i + 2] = P0[3 * i + 2] + off[2]; }
                    T.skin = yield* bindToSkin(cells, X, n);

                    const wc = T.skin.wc = new Float32Array(n);
                    if (T.ji) for (let i = 0; i < n; i++) { let s = 0; for (let c = 4 * i; c < 4 * i + 4; c++) if (T.ji[c] < 0) s += T.jw[c]; wc[i] = s; }
                    T.how += `; ${T.skin.near} of ${n} vertices within ${HAIR_SKIN.far * 1e3} mm of the skin move with it`;
                }

                for (const k of [0, 1, 2]) key[k] = key[k] && key[k].slice();
                COATS.set(key, T);
            }
            Object.assign(rec, { ji: T.ji, jw: T.jw, anchors: T.anchors, anchorOf: T.anchorOf, how: T.how });
            if (part === 'hair' && mesh !== ctl.cap) rec.skin = T.skin;
            out.push(rec);
        }
    }
    return out;
}

const HAIR_SKIN = { near: 0.008, far: 0.070, K: 12, cell: 0.008, sigma: 0.012, ear: [0.038, 0.002] };

function skinSources(st) {
    if (st.skinSrc) return st.skinSrc;
    const recs = ['skin_HEAD', 'skin_BODY'].map((nm) => st.recOf(nm)).filter(Boolean);
    const ears = [];
    for (const nm of ['socket_ear_L', 'socket_ear_R']) {
        const o = st.api.sockets?.[nm], j = o ? st.boneAt.get(o.parent) : undefined;
        if (j !== undefined) ears.push([st.J0[3 * j] + o.position.x, st.J0[3 * j + 1] + o.position.y, st.J0[3 * j + 2] + o.position.z]);
    }
    const key = [recs.map((r) => r.mesh.name).join(), ears.join(), ...recs.map((r) => fixed(r.pos0))], T = CELLS.get(key) || CELLS.set(key, cellsOf(recs, ears));
    return (st.skinSrc = { T, recs, D: new Float32Array(3 * T.nc), tick: -1 });
}
function cellsOf(recs, ears) {
    const C = HAIR_SKIN.cell;

    const key = (a, b, c) => ((a + 1024) * 2048 + (b + 1024)) * 2048 + (c + 1024), at = new Map(), cellOf = recs.map((r) => new Int32Array(r.n).fill(-1));
    const many = [], sum = [];
    let left = 0;
    for (let m = 0; m < recs.length; m++) {
        const P = recs[m].pos0, onHead = recs[m].mesh.name === 'skin_HEAD';
        for (let v = 0; v < recs[m].n; v++) {
            const x = P[3 * v], y = P[3 * v + 1], z = P[3 * v + 2];
            let ear = false;
            if (onHead) for (const e of ears) if (Math.abs(x) > Math.abs(e[0]) + HAIR_SKIN.ear[1] && Math.hypot(x - e[0], y - e[1], z - e[2]) < HAIR_SKIN.ear[0]) ear = true;
            if (ear) { left++; continue; }
            const k = key(Math.floor(x / C), Math.floor(y / C), Math.floor(z / C));
            let c = at.get(k);
            if (c === undefined) { c = many.length; at.set(k, c); many.push(0); sum.push(0, 0, 0); }
            cellOf[m][v] = c; many[c]++;
            sum[3 * c] += x; sum[3 * c + 1] += y; sum[3 * c + 2] += z;
        }
    }
    const nc = many.length, ctr = new Float32Array(3 * nc);
    for (let c = 0; c < nc; c++) { const k = 1 / many[c]; ctr[3 * c] = sum[3 * c] * k; ctr[3 * c + 1] = sum[3 * c + 1] * k; ctr[3 * c + 2] = sum[3 * c + 2] * k; }

    const g0 = [1e9, 1e9, 1e9], g1 = [-1e9, -1e9, -1e9], abc = (k) => [Math.floor(k / 4194304) - 1024, (Math.floor(k / 2048) % 2048) - 1024, (k % 2048) - 1024];
    for (const k of at.keys()) { const q = abc(k); for (let a = 0; a < 3; a++) { g0[a] = Math.min(g0[a], q[a]); g1[a] = Math.max(g1[a], q[a]); } }
    const gn = [g1[0] - g0[0] + 1, g1[1] - g0[1] + 1, g1[2] - g0[2] + 1], G = new Int32Array(Math.max(1, gn[0] * gn[1] * gn[2])).fill(-1);
    for (const [k, c] of at) { const q = abc(k); G[((q[0] - g0[0]) * gn[1] + (q[1] - g0[1])) * gn[2] + (q[2] - g0[2])] = c; }

    const from = new Int16Array(gn[0] * gn[1]).fill(9999), to = new Int16Array(gn[0] * gn[1]).fill(-9999);
    for (const k of at.keys()) { const q = abc(k), r = (q[0] - g0[0]) * gn[1] + (q[1] - g0[1]); from[r] = Math.min(from[r], q[2]); to[r] = Math.max(to[r], q[2]); }
    return { nc, ctr, cellOf, count: Int32Array.from(many), G, g0, gn, from, to, ears: ears.length, earVerts: left };
}

function skinCellMoves(st) {
    const S = skinSources(st);
    if (S.tick === st.moveTick) return S;
    S.tick = st.moveTick;
    const { nc, cellOf, count } = S.T, M = roomFor('A', 3 * nc).fill(0, 0, 3 * nc), D = S.D;
    for (let m = 0; m < S.recs.length; m++) {
        const r = S.recs[m], A = r.pos.array, A0 = r.pos0, W = cellOf[m];
        for (let v = 0, o = 0; v < r.n; v++, o += 3) {
            const c = 3 * W[v];
            if (c < 0) continue;
            M[c] += A[o] - A0[o]; M[c + 1] += A[o + 1] - A0[o + 1]; M[c + 2] += A[o + 2] - A0[o + 2];
        }
    }
    for (let c = 0; c < nc; c++) { const k = 1 / count[c]; D[3 * c] = M[3 * c] * k; D[3 * c + 1] = M[3 * c + 1] * k; D[3 * c + 2] = M[3 * c + 2] * k; }
    return S;
}

function skinMoveAt(st, B, i, out) {
    const D = st.skinSrc.D, K = B.K;
    let sx = 0, sy = 0, sz = 0;
    for (let q = 0; q < K; q++) {
        const c = B.idx[K * i + q];
        if (c < 0) continue;
        const ww = B.wt[K * i + q];
        sx += ww * D[3 * c]; sy += ww * D[3 * c + 1]; sz += ww * D[3 * c + 2];
    }
    out[0] = sx; out[1] = sy; out[2] = sz;
}

function* bindToSkin(T, X, n) {
    const { near, far, K, cell: C, sigma } = HAIR_SKIN, SP = T.ctr, { G, g0, gn } = T, R = Math.ceil(far / C) + 1, s2 = sigma * sigma;
    const idx = new Int32Array(K * n).fill(-1), wt = new Float32Array(K * n), w = new Float32Array(n);
    const bd = new Float64Array(K), bi = new Int32Array(K);
    const ax = g0[0] + gn[0] - 1, ay = g0[1] + gn[1] - 1, az = g0[2] + gn[2] - 1;
    const ringAt = (cx, cy, cz, r) => {
        const l = [], a0 = Math.max(cx - r, g0[0]), a1 = Math.min(cx + r, ax), b0 = Math.max(cy - r, g0[1]), b1 = Math.min(cy + r, ay);
        const c0 = Math.max(cz - r, g0[2]), c1 = Math.min(cz + r, az);
        for (let a = a0; a <= a1; a++) {
            const ea = a - cx === r || cx - a === r, ra = (a - g0[0]) * gn[1];
            for (let b = b0; b <= b1; b++) {
                const row = ra + (b - g0[1]), lo = T.from[row], hi = T.to[row]; if (lo > c1 || hi < c0) continue;
                const rb = row * gn[2] - g0[2];
                if (ea || b - cy === r || cy - b === r) for (let c = Math.max(c0, lo), e = Math.min(c1, hi); c <= e; c++) { if (G[rb + c] >= 0) l.push(G[rb + c]); }
                else for (let c = cz - r; c <= c1; c += Math.max(1, 2 * r)) if (c >= c0 && G[rb + c] >= 0) l.push(G[rb + c]);
            }
        }
        return Int32Array.from(l);
    };
    const rings = new Map();
    let bound = 0, L = null, lx = NaN, ly = 0, lz = 0;
    for (let i = 0; i < n; i++) {
        if (!(i & 63) && due()) yield;
        const x = X[3 * i], y = X[3 * i + 1], z = X[3 * i + 2];
        const cx = Math.floor(x / C), cy = Math.floor(y / C), cz = Math.floor(z / C);
        if (cx !== lx || cy !== ly || cz !== lz) {
            const k = ((cx + 1024) * 2048 + (cy + 1024)) * 2048 + (cz + 1024);
            lx = cx; ly = cy; lz = cz; L = rings.get(k); if (!L) rings.set(k, L = []);
        }
        bd.fill(Infinity); bi.fill(-1);

        for (let r = 0; r <= R; r++) {
            const l = L[r] || (L[r] = ringAt(cx, cy, cz, r));
            for (let q = 0; q < l.length; q++) {
                const v = l[q], d2 = (SP[3 * v] - x) ** 2 + (SP[3 * v + 1] - y) ** 2 + (SP[3 * v + 2] - z) ** 2;
                if (d2 >= bd[K - 1]) continue;
                let p = K - 1;
                while (p > 0 && bd[p - 1] > d2) { bd[p] = bd[p - 1]; bi[p] = bi[p - 1]; p--; }
                bd[p] = d2; bi[p] = v;
            }
            if (bd[K - 1] <= (Math.max(r - 1, 0) * C) ** 2 && r > 0) break;
            if (r >= 3 && bd[0] === Infinity && r * C > far + C) break;
        }
        const d = Math.sqrt(bd[0]);
        if (!(d < far)) continue;
        const u = clampN((d - near) / (far - near), 0, 1);
        w[i] = 1 - u * u * (3 - 2 * u);
        let tot = 0;
        for (let q = 0; q < K; q++) if (bi[q] >= 0) { wt[K * i + q] = 1 / ((bd[q] + s2) * (bd[q] + s2)); tot += wt[K * i + q]; }
        for (let q = 0; q < K; q++) { idx[K * i + q] = bi[q]; wt[K * i + q] /= tot || 1; }
        bound++;
    }
    return { idx, wt, w, K, near: bound };
}

function coatFrame(st, mesh) {
    const sk = mesh.skeleton, jh = st.jointAt.get('head');
    if (!sk || jh === undefined) return null;
    const S = st.skeletons().get(sk);
    const ih = S ? S.ids.indexOf(jh) : -1;
    if (ih < 0 || S.rot[ih]) return null;
    return [st.J0[3 * jh] + S.t0[3 * ih], st.J0[3 * jh + 1] + S.t0[3 * ih + 1], st.J0[3 * jh + 2] + S.t0[3 * ih + 2]];
}

function* springPose(st, bev, fev, sp = st.api.coatCtl?.springs, own = st) {
    const jh = st.jointAt.get('head');
    if (!sp || typeof sp.setPoseOffset !== 'function' || jh === undefined) return null;

    if ((!bev && !fev) || sp.enabled === false) { if (own.cagePosed) { sp.setPoseOffset(null); own.cagePosed = false; } sp.fringe?.hung(null); return null; }
    let n = 0;
    for (const G of sp.groups) n += G.n;
    if (!own.cageBind) {
        const X = new Float32Array(3 * n), { T } = skinSources(st);
        for (const G of sp.groups) for (let q = 0; q < G.n; q++) for (let a = 0; a < 3; a++) X[3 * (G.base + q) + a] = G.rest[3 * q + a] + st.J0[3 * jh + a];
        own.cageBind = NEAR.get([T, X]) || NEAR.set([T, X], yield* bindToSkin(T, X, n));
    }
    if (due(1)) yield;
    const B = own.cageBind, D = new Float64Array(3 * n), m = [0, 0, 0];
    skinCellMoves(st);
    let most = 0;
    for (let i = 0; i < n; i++) {
        if (!(B.w[i] > 0)) continue;
        skinMoveAt(st, B, i, m);
        for (let a = 0; a < 3; a++) D[3 * i + a] = B.w[i] * (m[a] - st.dJ[3 * jh + a]);
        most = Math.max(most, Math.hypot(D[3 * i], D[3 * i + 1], D[3 * i + 2]));
    }
    sp.setPoseOffset(D);
    sp.fringe?.hung(D, sp.groups);
    own.cagePosed = true;
    return `${B.near} of ${n} cage particles near the skin, the largest move ${(most * 1e3).toFixed(1)} mm`;
}

const HAIR_SOLID = { reach: [0.040, 0.090], band: [-0.050, 0.070] };

function* solidCells(C, src, o) {
    const [nx, ny, nz] = C.meta.dims, lo = C.meta.lo, h = C.meta.h, N = nx * ny * nz, phi = C.phi0;
    let ns = 0;
    for (const r of src) ns += r.n;
    const SX = new Float32Array(3 * ns);
    let s = 0;
    for (const r of src) for (let v = 0, P = r.pos0; v < r.n; v++, s++) { SX[3 * s] = P[3 * v] - o[0]; SX[3 * s + 1] = P[3 * v + 1] - o[1]; SX[3 * s + 2] = P[3 * v + 2] - o[2]; }
    if (due(3)) yield;
    const lab = new Int32Array(N).fill(-1), d2 = new Float32Array(N).fill(Infinity);
    if (due(1)) yield;
    for (s = 0; s < ns; s++) {
        const i = Math.round((SX[3 * s] - lo[0]) / h), j = Math.round((SX[3 * s + 1] - lo[1]) / h), k = Math.round((SX[3 * s + 2] - lo[2]) / h);
        if (i < 0 || j < 0 || k < 0 || i >= nx || j >= ny || k >= nz) continue;
        const c = (i * ny + j) * nz + k;
        const dd = (SX[3 * s] - lo[0] - i * h) ** 2 + (SX[3 * s + 1] - lo[1] - j * h) ** 2 + (SX[3 * s + 2] - lo[2] - k * h) ** 2;
        if (dd < d2[c]) { d2[c] = dd; lab[c] = s; }
    }
    if (due(1)) yield;
    const [b0, b1] = HAIR_SOLID.band;

    for (const dir of [1, -1]) {
        const step = [];
        for (let a = -1; a <= 0; a++) for (let b = -1; b <= 1; b++) for (let e = -1; e <= 1; e++) if (!(a === 0 && (b > 0 || (b === 0 && e >= 0)))) step.push([a * dir, b * dir, e * dir]);
        const jump = Int32Array.from(step, ([a, b, e]) => (a * ny + b) * nz + e);
        const row = (i, j) => {
            const x = lo[0] + i * h, y = lo[1] + j * h, deep = i > 0 && i < nx - 1 && j > 0 && j < ny - 1, at = (i * ny + j) * nz;
            for (let k = dir > 0 ? 0 : nz - 1; k >= 0 && k < nz; k += dir) {
                const c = at + k;
                if (phi[c] < b0 || phi[c] > b1) continue;
                const z = lo[2] + k * h, inside = deep && k > 0 && k < nz - 1;
                let best = d2[c], bl = lab[c], p = -1, q0 = -1;
                for (let q = 0; q < 13; q++) {
                    if (!inside) { const [a, b, e] = step[q], ii = i + a, jj = j + b, kk = k + e; if (ii < 0 || jj < 0 || kk < 0 || ii >= nx || jj >= ny || kk >= nz) continue; }
                    const l = lab[c + jump[q]];
                    if (l < 0 || l === bl || l === p || l === q0) continue;
                    q0 = p; p = l;
                    const u = SX[3 * l] - x, v = SX[3 * l + 1] - y, w = SX[3 * l + 2] - z, dd = u * u + v * v + w * w;
                    if (dd < best) { best = dd; bl = l; }
                }
                d2[c] = best; lab[c] = bl;
            }
        };
        for (let i = dir > 0 ? 0 : nx - 1; i >= 0 && i < nx; i += dir) for (let j = dir > 0 ? 0 : ny - 1; j >= 0 && j < ny; j += dir) { if (due()) yield; row(i, j); }
    }
    const [r0, r1] = HAIR_SOLID.reach;
    let m = 0;
    if (due(2)) yield;
    for (let c = 0; c < N; c++) if (lab[c] >= 0 && Math.sqrt(d2[c]) < r1) m++;
    if (due(3)) yield;
    const T = { c: new Int32Array(m), s: new Int32Array(m), f: new Float64Array(m) };
    m = 0;
    for (let c = 0; c < N; c++) {
        if (!(c & 65535) && due(0.5)) yield;
        if (lab[c] < 0) continue;
        const d = Math.sqrt(d2[c]);
        if (d >= r1) continue;
        const u = clampN((d - r0) / (r1 - r0), 0, 1);
        T.c[m] = c; T.s[m] = lab[c]; T.f[m++] = 1 - u * u * (3 - 2 * u);
    }
    return T;
}
function* labelGrid(st, C) {
    const jh = st.jointAt.get('head'), o = [st.J0[3 * jh], st.J0[3 * jh + 1], st.J0[3 * jh + 2]];
    const src = [];
    for (const name of (C.name === 'head' ? ['skin_HEAD'] : ['skin_BODY', 'skin_HEAD'])) { const r = st.recOf(name); if (r) src.push(r); }
    if (due(2)) yield;
    const key = [fixed(C.phi0), C.meta.dims.join(), C.meta.lo.join(), C.meta.h, o.join(), ...src.map((r) => fixed(r.pos0))];
    return { src, T: SOLIDS.get(key) || SOLIDS.set(key, yield* solidCells(C, src, o)) };
}
function* writeColliders(st, bev, fev, sp = st.api.coatCtl?.springs) {
    const mk = st.ctx.springGrid;
    if (!sp || !mk || !Array.isArray(sp.colliders)) return null;
    const out = [], ready = [];
    let touched = false;
    for (const C of sp.colliders) {
        if (!C.phi || !C.meta) continue;
        if (!C.phi0) { C.phi0 = C.phi; C.grid0 = C.grid; }
        if (C.tick === (st.moveTick || 0)) continue;
        C.tick = st.moveTick || 0;
        if (!bev && !fev) {
            if (C.warped) { C.grid = C.grid0; C.warped = false; touched = true; }
            continue;
        }
        const jr = st.jointAt.get(C.rides || 'head');
        if (jr === undefined) continue;
        const L = C.labels || (C.labels = yield* labelGrid(st, C));
        const [nx, ny, nz] = C.meta.dims, lo = C.meta.lo, h = C.meta.h, N = nx * ny * nz, { c: cell, s: near, f: share } = L.T, m = cell.length, G = C.grid0;
        const fx = st.dJ[3 * jr], fy = st.dJ[3 * jr + 1], fz = st.dJ[3 * jr + 2];
        if (due(1)) yield;

        const D = new Float64Array(3 * L.src.reduce((s, r) => s + r.n, 0));
        let q = 0;
        for (const r of L.src) for (let v = 0, A = r.pos.array, B = r.pos0; v < 3 * r.n; v += 3) { D[q++] = A[v] - B[v] - fx; D[q++] = A[v + 1] - B[v + 1] - fy; D[q++] = A[v + 2] - B[v + 2] - fz; }
        if (due(1)) yield;
        const phi = new Float32Array(C.phi0);
        let moved = 0, most = 0, i = 0, j = 0, end = nz, x = lo[0] + 0 * h, y = lo[1] + 0 * h;
        for (let e = 0; e < m; e++) {
            if (!(e & 4095) && due(0.2)) yield;
            const c = cell[e], v = 3 * near[e], f = share[e];
            while (c >= end) { end += nz; if (++j === ny) { j = 0; i++; x = lo[0] + i * h; } y = lo[1] + j * h; }
            const mx = D[v] * f, my = D[v + 1] * f, mz = D[v + 2] * f;
            const m2 = mx * mx + my * my + mz * mz;
            if (m2 < 1e-10) continue;
            const pv = G.sample(x - mx, y - my, lo[2] + (c - end + nz) * h - mz);
            if (!(pv < 900)) continue;
            phi[c] = pv;
            moved++;
            if (m2 > most) most = m2;
        }
        if (due(2)) yield;
        ready.push([C, mk(phi, C.meta)]);
        touched = true;
        out.push(`${C.name}: ${moved} of ${N} cells moved, the most ${(Math.sqrt(most) * 1e3).toFixed(1)} mm`);
    }
    for (const [C, grid] of ready) { C.grid = grid; C.warped = true; }
    if (touched && typeof sp.reset === 'function') sp.reset();
    return out;
}

function* chartOf(geo) {
    const key = [rawOf(geo.attributes.uv), geo.index.array].map(fixed);
    return CHARTS.get(key) || CHARTS.set(key, yield* makeUVGrid(geo));
}
function* makeUVGrid(geo) {
    const uv = geo.attributes.uv, F = geo.index.array, G = 256;
    const U = new Float64Array(uv.count), V = new Float64Array(uv.count);
    for (let i = 0; i < uv.count; i++) { U[i] = uv.getX(i); V[i] = uv.getY(i); }
    const cell = (x) => clampN(Math.floor(x * G), 0, G - 1), at = new Int32Array(G * G + 1);

    let of = null;
    for (const fill of [false, true]) {
        if (due(1)) yield;
        if (fill) { for (let k = 0; k < G * G; k++) at[k + 1] += at[k]; of = new Int32Array(at[G * G]); }
        const next = fill ? at.slice() : null;
        for (let t = 0; t < F.length; t += 3) {
            const a = F[t], b = F[t + 1], c = F[t + 2];
            const x0 = cell(Math.min(U[a], U[b], U[c])), x1 = cell(Math.max(U[a], U[b], U[c]));
            const y0 = cell(Math.min(V[a], V[b], V[c])), y1 = cell(Math.max(V[a], V[b], V[c]));
            for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const k = y * G + x; if (fill) of[next[k]++] = t; else at[k + 1]++; }
        }
    }
    const bary = (t, u, v) => {
        const a = F[t], b = F[t + 1], c = F[t + 2];
        const d = (U[b] - U[a]) * (V[c] - V[a]) - (U[c] - U[a]) * (V[b] - V[a]);
        if (Math.abs(d) < 1e-18) return null;
        const w1 = ((u - U[a]) * (V[c] - V[a]) - (U[c] - U[a]) * (v - V[a])) / d;
        const w2 = ((U[b] - U[a]) * (v - V[a]) - (u - U[a]) * (V[b] - V[a])) / d;
        return [1 - w1 - w2, w1, w2];
    };
    return (u, v) => {
        let best = null;
        const cx = cell(u), cy = cell(v);
        for (let ring = 0; ring <= 2 && !(best && best.inside); ring++) {
            for (let y = cy - ring; y <= cy + ring; y++) {
                for (let x = cx - ring; x <= cx + ring; x++) {
                    if (x < 0 || y < 0 || x >= G || y >= G || Math.max(Math.abs(x - cx), Math.abs(y - cy)) !== ring) continue;
                    for (let e = at[y * G + x]; e < at[y * G + x + 1]; e++) {
                        const t = of[e], w = bary(t, u, v);
                        if (!w) continue;
                        const m = Math.min(w[0], w[1], w[2]);
                        if (!best || m > best.m) best = { m, t, w, inside: m >= -1e-7 };
                    }
                }
            }
        }
        if (!best) return { v: [0, 0, 0], b: [1, 0, 0], inside: false };
        let w = best.w;
        if (!best.inside) { w = w.map((x) => Math.max(0, x)); const s = w[0] + w[1] + w[2] || 1; w = w.map((x) => x / s); }
        return { v: [F[best.t], F[best.t + 1], F[best.t + 2]], b: w, inside: best.inside };
    };
}

const lashFanF={
    4:81,5:-188,7:-236,8:78,9:216,10:-181,11:43,12:-138,13:-84,
    41:-166,42:33,43:-239,44:240,46:116,47:-55,48:240,49:-240,50:-49,
    51:-205,80:-92,81:135,83:-240,84:193,85:240,86:127,87:240,88:-135,
    89:162,90:116,91:-65,92:240,126:37,127:-97,128:-240,129:-240,130:58,
    131:-78,132:-240,133:240,134:-240,135:240,136:87,137:-240,138:-126,172:96,
    173:-195,174:-240,177:-145,178:58,179:32,180:-166,181:-240,183:-240,184:-180,
    185:103,186:-164,187:-114,188:-240,214:-240,216:-92,217:144,218:240,219:72,
    220:138,221:67,222:-43,223:-116,224:153,225:-240,226:-240,227:63,228:172,
    229:191,251:-240,252:240,253:119,254:221,255:-144,256:-37,257:147,258:-136,
    259:-121,261:-240,262:-35,263:240,264:142,265:240,267:-146,292:176,293:117,
    294:-38,295:-167,296:58,297:240,298:-240,299:-240,301:-124,302:55,303:240,
    304:110,305:240,327:-125,328:30,330:37,331:-131,332:-232,334:-142,335:-240,
    336:-240,349:240,350:202,352:-72,354:-132,368:45,370:59,372:158,373:240,
    375:240,376:240,378:151,394:-240,396:-240,397:-173,399:-57,400:-240,402:135,
    419:240,420:-240,423:-168,445:240,446:240,448:-95,471:-44,472:100,474:-80,
    475:175,476:-137,496:240,497:98,498:-240,500:-125,502:-159,
};
const lashFanM={
    5:-221,6:-81,7:56,8:77,9:37,11:32,12:-170,13:136,14:-114,
    15:125,36:240,37:-223,39:240,40:84,41:-109,42:240,43:240,44:225,
    45:39,46:-240,67:82,68:-240,69:-205,70:125,71:240,73:-87,75:-76,
    76:-201,77:50,78:-240,79:-240,109:240,110:-81,111:240,112:-240,113:-240,
    114:-145,115:-192,116:-240,117:-240,118:-175,119:-142,120:112,121:-240,147:197,
    148:-128,149:232,150:240,151:-168,152:240,153:-240,154:-240,155:34,156:-64,
    182:-240,183:-150,184:-181,185:-57,186:-209,187:-240,188:133,189:240,190:-230,
    191:-237,192:74,193:-127,194:-102,195:240,219:240,220:70,221:-119,222:-38,
    223:-240,224:-240,225:-240,226:-63,227:240,229:-240,259:-240,260:96,261:-240,
    262:-191,263:-70,264:30,265:154,266:240,267:144,268:124,269:240,291:-240,
    293:171,294:-150,295:240,296:156,312:-121,313:-40,314:240,315:-101,316:-48,
    332:-180,333:-240,335:207,336:-148,338:240,339:-240,359:240,360:229,361:-146,
    365:44,382:-240,383:193,384:182,387:240,388:240,390:-112,406:39,407:240,
    409:240,411:-162,427:240,428:121,429:145,430:-32,433:240,434:240,446:240,
    448:240,449:-240,450:-240,451:173,453:-131,454:-201,
};

function bindMedialLashes(st,head,rec,tab){
    const ctl=st.ctx.vrm.scene.userData.lashAction;
    rec.geo.userData.lashSlots=null;
    rec.refreshDry=rec.drySteps=null;
    if(!ctl?.follow)return;
    ctl.seat=null;
    if(!tab||!rec.geo.userData.lashHeading||!rec.anchors||!rec.ji||!rec.jw)return;
    const {verts,bary}=rec.anchors;
    const {skinIndex:si,skinWeight:sw}=head.geo.attributes;
    const names=head.mesh.skeleton.bones.map(b=>b.name);
    const slots=rec.geo.userData.lashSlots=new Int16Array(tab.u.length);
    const sides=['L','R'].map(sd=>{
        const joints=['lid_upper_','lid_lower_','eye_','lining_pitch_eye_','lining_low_eye_'].map(prefix=>{
            const nm=prefix+sd,id=st.jointAt.get(nm.replace(/^lining_(pitch|low)_/,''));
            const eye=/eye_$/.test(prefix),lining=/^lining_/.test(prefix);
            return {nm,id,eye,lining,bone:eye?head.mesh.skeleton.bones[names.indexOf(nm)]:null,
                y:st.J[3*id+1],z:st.J[3*id+2]};
        });
        return {joints,points:new Map(),cards:[],dry:[]};
    });
    const foot=(side,id)=>{
        const s=rec.stand?.[id]; if(!s)return null;
        const nm=rec.mesh.skeleton.bones, bind=[]; s.four[0].forEach((b,c)=>{ const w=s.four[1][c],j=w>0&&side.joints.find(q=>!q.lining&&q.nm===nm[b].name); if(j)bind.push({j,w}); });
        return {index:-1,y:s.at[1],z:s.at[2],bind};
    };
    const point=(side,index,isHair)=>{
        const p=isHair?rec.pos:head.pos;
        const y=isHair?.5*(p.getY(index)+p.getY(index+1)):p.getY(index);
        const z=isHair?.5*(p.getZ(index)+p.getZ(index+1)):p.getZ(index);
        const bind=[];
        for(let c=0;c<4;c++){
            const w=isHair?rec.jw[index*4+c]:sw.getComponent(index,c);
            if(!(w>0))continue;
            const j=side.joints.find(q=>isHair?!q.lining&&q.id===rec.ji[index*4+c]:
                names[si.getComponent(index,c)]===q.nm);
            if(j)bind.push({j,w});
        }
        return {index,y,z,bind};
    };
    let count=0;
    for(let i=0;i<rec.n;i++){
        const id=rec.anchorOf[i];
        if(id<0||tab.lid[id]%2||tab.u[id]>=.32||slots[id])continue;
        const side=sides[tab.lid[id]===2?1:0];
        const anchors=[], stood=rec.stand?.[id];
        for(let k=3*id;k<3*id+3;k++){
            const j=stood?stood.v[k-3*id]:verts[k];
            if(!side.points.has(j))side.points.set(j,point(side,j,false));
            anchors.push({p:side.points.get(j),w:stood?stood.w[k-3*id]:bary[k]});
        }
        const row=slots[id]=++count;
        if(row>=ctl.follow.length)throw Error('Unexpected upper lash count');
        side.cards.push({row,anchors,root:foot(side,id)||point(side,i,true),gain:1-lidStep(.235,.32,tab.u[id]),nasal:1-lidStep(.086,.131,tab.u[id])});
    }

    const female=st.ctx.faceHair?.lashes?.man?.lash2?.sex==='F';
    const opts=st.api?.lashes;
    if(rec.geo.userData.lowerMedial && opts?.upper?.density===1.43 &&
       (opts.colour??'natural')==='natural'){
        const begin=female?.714:.604, end=female?.738:.695;
        for(let i=0;i<rec.n;i++){
            const id=rec.anchorOf[i];
            if(id<0 || slots[id] || !(tab.lid[id]&1) || tab.u[id]<=begin)continue;
            const side=sides[tab.lid[id]===3?1:0];
            const row=slots[id]=++count;
            if(row>=ctl.follow.length)throw Error('Unexpected lower lash count');
            const edge=female?0:lidStep(.735,.865,tab.u[id]);
            side.dry.push({id,i,row,edge,gain:lidStep(begin,end,tab.u[id])});
        }

        rec.refreshDry=()=>through(rec.drySteps());
        rec.drySteps=function*(){
            const fields=head.geo.morphAttributes.position;
            for(const side of sides)for(const card of side.dry){
                if(due(0.5))yield;
                const joints=side.joints;
                const sum=joints.map(j=>({j,y:0,z:0,w:0}));
                const morph=[];
                const links=[];
                for(let k=3*card.id;k<3*card.id+3;k++){
                    const p=point(side,verts[k],false),mass=bary[k];
                    links.push({p,mass});
                    for(const {j,w}of p.bind){
                        const c=sum[joints.indexOf(j)],q=mass*w;
                        c.w+=q;c.y+=q*(p.y-j.y);c.z+=q*(p.z-j.z);
                    }
                }
                for(let k=0;k<fields.length;k++){
                    const field=fields[k];
                    if(!field)continue;
                    const bends=joints.map(j=>({j,y:0,z:0}));
                    let dx=0,dy=0,dz=0;
                    for(const {p,mass}of links){
                        const x=mass*field.getX(p.index),y=mass*field.getY(p.index),z=mass*field.getZ(p.index);
                        dx+=x;dy+=y;dz+=z;
                        for(const {j,w}of p.bind){
                            const r=bends[joints.indexOf(j)];
                            r.y+=w*y;r.z+=w*z;
                        }
                    }
                    const rot=bends.filter(r=>r.y||r.z);
                    if(dx||dy||dz||rot.length)morph.push({k,dx,dy,dz,rot});
                }
                card.root=point(side,card.i,true);
                card.bones=sum.filter(r=>r.w);
                card.morph=morph;
            }
        };
    }
    const evalPoint=(p,y,z)=>{
        let c=1,s=0,dy=0,dz=0;
        for(const {j,w}of p.bind){
            c+=w*j.c;s+=w*j.s;
            dy+=w*(j.c*(y-j.y)-j.s*(z-j.z)+j.ty);
            dz+=w*(j.c*(z-j.z)+j.s*(y-j.y)+j.tz);
        }
        p.Y=y+dy;p.Z=z+dz;p.c=c;p.s=s;
    };
    ctl.seat=(acc,left,right)=>{
        for(let eye=0;eye<2;eye++){
            const b=eye?right:left,side=sides[eye];

            const start=lidStep(0,.25,b);

            const stays=st.ctx.faceHair?.lashes?.man?.lash2?.lines?.stays??[0,0];
            const depth=start*(1-(1-stays[0])*lidStep(.791,.999,b));
            const height=start*(1-(1-stays[1])*lidStep(.842,.999,b));
            const curl=start*(1-lidStep(.850,.985,b));

            const extra=(5*Math.PI/180)*lidStep(.75,.825,b)*(1-lidStep(.875,.998,b));

            const level=eye?ctl.now?.value?.w:ctl.now?.value?.z;
            const dip=.5*(1-(level??1))*(1-start);
            const dry=side.dry.length?lidStep(0,.115,b):0;
            if(!height && !depth && !curl && !dip && !dry)continue;
            const a=(5+11*lidStep(.48,.675,b)+24*lidStep(.675,.8,b))*Math.PI/180;
            for(const j of side.joints){
                const cue=acc[j.nm];
                const angle=cue?cue.r.x:j.bone?.rotation.x||0;
                j.c=Math.cos(angle)-1;j.s=Math.sin(angle);
                j.ty=cue?.t.y||0;j.tz=cue?.t.z||0;
            }
            const fields=head.geo.morphAttributes.position,weights=head.mesh.morphTargetInfluences;
            for(const p of side.points.values()){
                let y=p.y,z=p.z;
                for(let j=0;j<weights.length;j++){
                    const w=weights[j];
                    if(!w||!fields[j])continue;
                    y+=w*fields[j].getY(p.index);z+=w*fields[j].getZ(p.index);
                }
                evalPoint(p,y,z);
            }

            if(dry)for(const card of side.dry){
                const root=card.root;
                if(!root)continue;
                evalPoint(root,root.y,root.z);
                let x=0,y=root.y-root.Y,z=root.z-root.Z;
                for(const {j,w,y:a,z:d}of card.bones){
                    y+=j.c*a-j.s*d+w*j.ty;
                    z+=j.c*d+j.s*a+w*j.tz;
                }
                for(const field of card.morph){
                    const amount=weights[field.k];
                    if(!amount)continue;
                    x+=amount*field.dx;y+=amount*field.dy;z+=amount*field.dz;
                    for(const {j,y:a,z:d}of field.rot){
                        y+=amount*(j.c*a-j.s*d);
                        z+=amount*(j.c*d+j.s*a);
                    }
                }

                if(!female){

                    const seal=lidStep(.58,.94,b);
                    x*=.35+.15*seal;
                    y*=1.05+.10*seal;
                    z*=.45;
                }
                const t=card.gain*dry,c=root.c,s=root.s;
                const inv=t/Math.max(.1,c*c+s*s);
                ctl.follow[card.row].set((c*y+s*z)*inv,(c*z-s*y)*inv,0,x*t);
            }

            if(!female && side.dry.length){
                const down=lidStep(0,.255,1-(level??1))*(1-lidStep(.14,.42,b));
                if(down)for(const card of side.dry){
                    if(!card.edge || !card.root)continue;
                    const root=card.root, row=ctl.follow[card.row];
                    if(!dry)evalPoint(root,root.y,root.z);
                    const c=root.c,s=root.s;
                    const w=card.edge*down;

                    const dy=-.00016*w/Math.max(.1,c*c+s*s);
                    row.x+=c*dy;row.y-=s*dy;
                    row.w+=(eye?-.00019:.00019)*w;
                }
            }
            for(const card of side.cards){
                const root=card.root;
                evalPoint(root,root.y,root.z);
                let y=0,z=0;
                for(const {w,p}of card.anchors){y+=w*p.Y;z+=w*p.Z;}
                y=(y-root.Y)*(height+(start-height)*(stays[2]??0)*card.nasal+dip*card.nasal);z=(z-root.Z)*depth;
                const t=card.gain, c=root.c,s=root.s;
                const inv=t/Math.max(.1,c*c+s*s);
                ctl.follow[card.row].set((c*y+s*z)*inv,(c*z-s*y)*inv,t*(a*curl+card.nasal*extra),0);
            }
        }
    };
}
function fitUpperCards(st,head,rec) {
    const tab=st.ctx.faceHair?.lashes?.man?.lash2?.cards;
    const a=rec.anchorOf,p=rec.pos.array,ctr=rec.ctr,P=head.pos;
    if(!tab||!a||!ctr||(head.n!==11381&&head.n!==11392))return;
    const release=rec.geo.userData.lashRelief=new Float32Array(tab.u.length);
    const opts=st.api.lashes, female=st.ctx.faceHair.lashes.man.lash2.sex==='F';
    const regular=st.ctx.vrm.scene.userData.lashAction?.stockFan &&
        opts?.length===1 && opts.curl===0 && opts.upper?.curl===(female?18:14)
        && opts.upper.length===(female?1.2:1.08);
    const paths=rec.geo.userData.lashClosedPath=regular?new Map():null;
    const fd=rec.geo.attributes._furdata||rec.geo.attributes.furData;
    const headings=rec.geo.userData.lashHeading=regular && fd ? (st.ctx.faceHair.lashes.man.lash2.lines?{}:female?lashFanF:lashFanM) : null;
    rec.geo.userData.lowerMedial=!!(headings && opts.lower?.length===1.12 &&
        (opts.lower.curl??0)===0 && opts.lower.density===1.28 && opts.density===1);
    const overhang=[0,1].map(right=>{
        const other=i=>right?(st.oppositeLid?.[i]??i):i;
        return lidStep(.55,1.61,1000*(P.getZ(other(739))-P.getZ(other(768))));
    });
    const depths=[0,1].map(right=>{
        const other=i=>right?(st.oppositeLid?.[i]??i):i;
        const depth=1000*(P.getZ(other(710))-P.getZ(other(880)));
        const height=1000*(P.getY(other(710))-P.getY(other(880)));
        return lidStep(2.65,4.20,depth)*(1-lidStep(.90,1.30,height));
    });
    for(let i=0,j;i<rec.n;i=j){
        const id=a[i];
        j=i+1;
        while(j<rec.n&&a[j]===id)j++;
        if(id<0||(tab.lid[id]&1)||j-i<6||(j-i)%2)continue;
        const u=tab.u[id],side=tab.lid[id]===2?1:0;
        if(headings?.[id]){
            for(let r=i+2;r<j;r+=2){
                const t=fd.getY(r);
                const dx=headings[id]*1e-6*t*lidStep(.29,.83,t);
                if(!dx)continue;
                for(const v of [r,r+1]){
                    p[3*v]+=dx;ctr.setX(v,ctr.getX(v)+dx);
                }
            }
        }
        const gain=depths[side]*lidStep(.105,.28,u)*(1-lidStep(.69,.91,u));

        const nasal=lidStep(.22,.75,depths[side])*
            (25*(1-lidStep(.065,.245,u))+7*(1-lidStep(.24,.415,u)));
        const sideTurn=overhang[side]*(17*lidStep(.77,.916,u)+6*lidStep(.92,.96,u));
        const centre=depths[side]*9*lidStep(.245,.37,u)*(1-lidStep(.415,.52,u));
        if(gain<=0&&!nasal&&!sideTurn&&!centre)continue;
        const y0=ctr.getY(i),z0=ctr.getZ(i);
        const pitch=Math.atan2(ctr.getY(j-1)-y0,ctr.getZ(j-1)-z0);
        const extra=nasal*Math.PI/180*lidStep(.06,.38,pitch);
        const outside=sideTurn*Math.PI/180*lidStep(.01,.37,pitch);
        const core=centre*Math.PI/180*lidStep(.06,.38,pitch);
        const ang=gain*18*Math.PI/180*lidStep(.08,.5,pitch)+extra+outside+core;

        release[id]=ang*.65+extra*.28-outside*.38+core*.29;
        const c=Math.cos(ang)-1,s=Math.sin(ang);
        for(let r=i+2;r<j;r+=2){
            const y=ctr.getY(r)-y0,z=ctr.getZ(r)-z0;
            const dy=c*y-s*z,dz=s*y+c*z;
            for(let v=r;v<=r+1;v++){
                p[3*v+1]+=dy;p[3*v+2]+=dz;
                ctr.setY(v,ctr.getY(v)+dy);ctr.setZ(v,ctr.getZ(v)+dz);
            }
        }

        if(!regular || st.ctx.faceHair.lashes.man.lash2.lines)continue;
        const mix=(female?.54:.43)*lidStep(.264,.34,u)*(1-lidStep(.68,.765,u))*
            lidStep(.12,.55,depths[side]);
        if(!mix)continue;
        const at=(v,d)=>.5*(p[3*v+d]+p[3*v+3+d]);
        const oy=at(i,1), oz=at(i,2);
        const mean=Math.atan2(at(j-2,1)-oy,at(j-2,2)-oz);
        const old=female && u>.4?new Float64Array(j-i):null;
        if(old)paths.set(id,old);
        let sy=0,sz=0,py=0,pz=0;
        for(let r=i+2;r<j;r+=2){
            const y=at(r,1)-oy,z=at(r,2)-oz;
            if(old){old[r-i]=y;old[r-i+1]=z;}
            const step=Math.hypot(y-py,z-pz);
            const angle=(1-mix)*Math.atan2(y-py,z-pz)+mix*mean;
            sy+=step*Math.sin(angle);sz+=step*Math.cos(angle);
            py=y;pz=z;
            const dy=sy-y,dz=sz-z;
            for(let v=r;v<=r+1;v++){
                p[3*v+1]+=dy;p[3*v+2]+=dz;
                ctr.setY(v,ctr.getY(v)+dy);ctr.setZ(v,ctr.getZ(v)+dz);
            }
        }
    }
}

const LASH_STAND = { REACH: .0012, SINK: .00003, OUT: .0008, TIP: .66, LAST: .0005, FORE: [.00012, .0009], TURN: .21, LOOKS: .35, SLIDE: [.0002, .0018, .00045, .35], DIP: [.0001, .0003], DIP_SLOPE: .00010, HAIR: .3, STEP: 3, MOST: 78, ROOM: 1.5, SLOPE: 9, GAP: 1.7, AIM: 24, BEND: 14, FAN: [3.5, .25, 58], SHOW: .0020, LINE: 1.3, SHORT: .30, NEAR: .0004 };
const STOOD = new Tables(4);
const LASH_ALONE = { ...LASH_STAND, LAST: .00006, WAY: true };

function drawnHead(st, head, up = 0, wide = 0) {
    const V = Float64Array.from(head.pos.array), mp = head.geo.morphAttributes.position, dict = head.mesh.morphTargetDictionary || {}, C = st.ctx.human?.face?.controls || {}, { skinIndex: SI, skinWeight: SW } = head.geo.attributes, bones = head.mesh.skeleton.bones;
    for (const [k, w] of [['tuck', 1], ['foldReserve', up ? 0 : 1]]) for (const S of ['Left', 'Right']) { const a = w && mp?.[dict[k + S]]?.array; if (a) for (let i = 0; i < V.length; i++) if (a[i]) V[i] += w * a[i]; }
    if (!up && !wide) return V;
    const way = bones.map(() => null);
    for (const [S, sd] of [['Left', 'L'], ['Right', 'R']]) {
        const o = 3 * st.jointAt.get('eye_' + sd), lid = (n) => { let r = 0, y = 0, z = 0; for (const [c, x] of [['eyeLookUp' + S, up], ['eyeWide' + S, wide]]) for (const k of C[c] || []) if (k[0] === n && x) { if (k[1] === 'rot') r += k[2][0] * k[3] * x * Math.PI / 180; else { y += k[2][1] * x * .001; z += k[2][2] * x * .001; } } return [r, y, z]; };
        const U = lid('lid_upper_' + sd), D = lid('lid_lower_' + sd), eye = (C['eyeLookUp' + S] || []).reduce((s, k) => (k[0] === 'eye_' + sd && k[1] === 'rot' ? s + k[2][0] * k[3] * up * Math.PI / 180 : s), 0);
        bones.forEach((b, i) => { const t = b.name === 'lid_upper_' + sd ? U : b.name === 'lid_lower_' + sd ? D : b.name === 'lining_pitch_eye_' + sd ? [U[0], 0, 0] : b.name === 'lining_low_eye_' + sd ? [Math.max(eye, D[0]), 0, 0] : null; if (t) way[i] = [Math.cos(t[0]) - 1, Math.sin(t[0]), t[1], t[2], st.J[o + 1], st.J[o + 2]]; });
    }
    for (let v = 0; v < head.n; v++) { let dy = 0, dz = 0; for (let c = 0; c < 4; c++) { const w = way[SI.getComponent(v, c)], x = w ? SW.getComponent(v, c) : 0; if (x) { const y = V[3 * v + 1] - w[4], z = V[3 * v + 2] - w[5]; dy += x * (w[0] * y - w[1] * z + w[2]); dz += x * (w[1] * y + w[0] * z + w[3]); } } V[3 * v + 1] += dy; V[3 * v + 2] += dz; }
    V.way = way; return V;
}

function lidLine(T, V, x, y0, z0, TURN) {
    const S = [], M = new Map(), no = (p) => `${Math.round(p[0] * 2e7)},${Math.round(p[1] * 2e7)}`;
    for (const t of T) {
        const P = []; for (const [i, j] of [[t.a, t.b], [t.b, t.c], [t.c, t.a]]) { const a = V[i] - x, b = V[j] - x; if ((a < 0) !== (b < 0)) { const f = a / (a - b); P.push([V[i + 1] + f * (V[j + 1] - V[i + 1]), V[i + 2] + f * (V[j + 2] - V[i + 2])]); } }
        if (P.length !== 2 || Math.hypot(P[0][0] - P[1][0], P[0][1] - P[1][1]) < 1e-7) continue; const s = { t, P }; S.push(s); for (const p of P) { const k = no(p); if (!M.has(k)) M.set(k, []); M.get(k).push(s); }
    }
    let at = null, best = Infinity, f0 = 0;
    for (const s of S) { const [p, q] = s.P, y = q[0] - p[0], z = q[1] - p[1], f = Math.min(1, Math.max(0, ((y0 - p[0]) * y + (z0 - p[1]) * z) / (y * y + z * z))), d = Math.hypot(p[0] + f * y - y0, p[1] + f * z - z0); if (d < best) { best = d; at = s; f0 = f; } }
    if (!at || best > .0004) return null;
    const walk = (end) => { const out = []; let s = at, p = at.P[end], far = 0; const seen = new Set([at]); while (far < .0036) { const n = (M.get(no(p)) || []).find((r) => !seen.has(r)); if (!n) break; seen.add(n); const q = no(n.P[0]) === no(p) ? n.P[1] : n.P[0]; out.push([n.t, p, q]); far += Math.hypot(q[0] - p[0], q[1] - p[1]); p = q; s = n; } return out; };
    const A = walk(0), B = walk(1), inside = (W) => { let d = 0; for (const [t, p, q] of W) { if (!t.lid) return d; d += Math.hypot(q[0] - p[0], q[1] - p[1]); } return 1; }, turn = inside(B) < inside(A);
    const [back, fore] = turn ? [B, A] : [A, B], line = [...back.reverse().map(([t, p, q]) => ({ t, p: q, q: p })), { t: at.t, p: at.P[turn ? 1 : 0], q: at.P[turn ? 0 : 1] }, ...fore.map(([t, p, q]) => ({ t, p, q }))];
    let d = 0, e = null, here = 0; for (const s of line) { s.d = d; s.long = Math.hypot(s.q[0] - s.p[0], s.q[1] - s.p[1]); if (s.t === at.t) here = d + (turn ? 1 - f0 : f0) * s.long; d += s.long; }
    for (const s of line) if (s.d > here - .0020 && s.d < here + .0012 && s.q[0] - s.p[0] > -TURN * s.long && s.q[1] > s.p[1]) { e = s.d; break; }
    return { line, e, here, long: d };
}

function comesFree(L, n, T, of, { OUT, TIP, LAST, WAY = false }) {
    let gone = 0, met = 0, all = 0; for (let i = 0; i + 1 < n; i++) all += Math.hypot(L[3 * i + 3] - L[3 * i], L[3 * i + 4] - L[3 * i + 1], L[3 * i + 5] - L[3 * i + 2]);
    for (let i = 0; i + 1 < n; i++) {
        const ax = L[3 * i], ay = L[3 * i + 1], az = L[3 * i + 2], dx = L[3 * i + 3] - ax, dy = L[3 * i + 4] - ay, dz = L[3 * i + 5] - az, long = Math.hypot(dx, dy, dz), x0 = Math.min(ax, ax + dx), x1 = Math.max(ax, ax + dx), y0 = Math.min(ay, ay + dy), y1 = Math.max(ay, ay + dy), z0 = Math.min(az, az + dz), z1 = Math.max(az, az + dz);
        for (let k = 0; k < of.length; k++) {
            const t = 15 * of[k]; if (T[t + 9] > x1 || T[t + 12] < x0 || T[t + 10] > y1 || T[t + 13] < y0 || T[t + 11] > z1 || T[t + 14] < z0) continue;
            const ex = T[t + 3], ey = T[t + 4], ez = T[t + 5], fx = T[t + 6], fy = T[t + 7], fz = T[t + 8], px = dy * fz - dz * fy, py = dz * fx - dx * fz, pz = dx * fy - dy * fx, det = ex * px + ey * py + ez * pz; if (Math.abs(det) < 1e-24) continue;
            const sx = ax - T[t], sy = ay - T[t + 1], sz = az - T[t + 2], u = (sx * px + sy * py + sz * pz) / det; if (u < 0 || u > 1) continue;
            const qx = sy * ez - sz * ey, qy = sz * ex - sx * ez, qz = sx * ey - sy * ex, v = (dx * qx + dy * qy + dz * qz) / det; if (v < 0 || u + v > 1) continue;
            const s = (fx * qx + fy * qy + fz * qz) / det; if (s >= 0 && s <= 1 && gone + s * long > OUT && gone + s * long < all - LAST && (gone + s * long < TIP * all || (WAY && det < 0) || ++met > 1)) return false;
        }
        gone += long;
    }
    return true;
}

function* slideFeet(L, p, facesIn, box, even, S = LASH_STAND) {
    const line = new Float64Array(48), row = (q, r, d, f) => .5 * ((1 - f) * p[3 * (q.i + 2 * r) + d] + (1 + f) * p[3 * (q.i + 2 * r) + 3 + d]), rows = (q) => (q.j - q.i) / 2, all = [];
    for (const q of L) for (let r = 0; r < rows(q); r++) all.push([row(q, r, 0, 0), row(q, r, 1, 0), row(q, r, 2, 0)]);
    const B = box(all); for (let d = 0; d < 3; d++) { B[d] -= .002; B[d + 3] += .002; }
    const X = facesIn(B), many = X.length / 15, low = (q, f) => f && f.at[1] - q.at[1] <= S.SLIDE[2];
    const leaves = (q, f, some) => { const m = rows(q), D = [0, 1, 2].map((d) => f.at[d] - row(q, 0, d, 0)); for (const g of [S.HAIR, -S.HAIR]) { for (let r = 0; r < m; r++) for (let d = 0; d < 3; d++) line[3 * r + d] = row(q, r, d, g) + D[d]; if (!comesFree(line, m, X, some, S)) return false; } return true; };
    const lastOf = (q) => {
        let x0 = Infinity, x1 = -Infinity; for (let r = 0; r < rows(q); r++) { const x = row(q, r, 0, 0); x0 = Math.min(x0, x); x1 = Math.max(x1, x); }
        const some = []; for (let t = 0; t < many; t++) if (X[15 * t + 9] <= x1 + .0015 && X[15 * t + 12] >= x0 - .0015) some.push(t);
        let last = 0; for (let k = 0; k * S.SLIDE[0] <= S.SLIDE[1]; k++) { const f = q.foot(k * S.SLIDE[0]); if (!low(q, f)) break; last = k * S.SLIDE[0]; if (leaves(q, f, some)) break; }
        return last;
    };
    const need = []; for (let k = 0; k < L.length; k++) { if (!(k & 3) && due(1)) yield; need.push(lastOf(L[k])); }
    const more = even(need, S.SLIDE[3] * 1e-3); if (due(1)) yield;
    L.forEach((q, k) => { for (let n = Math.round(more[k] / S.SLIDE[0] * 2); n > 0; n--) { const f = q.foot(n * S.SLIDE[0] / 2); if (low(q, f)) { q.at = f.at; q.v = f.v; q.w = f.w; break; } } });
}

function comesOut(L, n, T, of, { OUT, LAST }) {
    const met = []; let gone = 0;
    for (let i = 0; i + 1 < n; i++) {
        const a = [L[3 * i], L[3 * i + 1], L[3 * i + 2]], d = [L[3 * i + 3] - a[0], L[3 * i + 4] - a[1], L[3 * i + 5] - a[2]], long = Math.hypot(...d);
        for (const k of of) {
            const t = 15 * k, ex = T[t + 3], ey = T[t + 4], ez = T[t + 5], fx = T[t + 6], fy = T[t + 7], fz = T[t + 8], px = d[1] * fz - d[2] * fy, py = d[2] * fx - d[0] * fz, pz = d[0] * fy - d[1] * fx, det = ex * px + ey * py + ez * pz; if (Math.abs(det) < 1e-24) continue;
            const sx = a[0] - T[t], sy = a[1] - T[t + 1], sz = a[2] - T[t + 2], u = (sx * px + sy * py + sz * pz) / det; if (u < 0 || u > 1) continue;
            const qx = sy * ez - sz * ey, qy = sz * ex - sx * ez, qz = sx * ey - sy * ex, v = (d[0] * qx + d[1] * qy + d[2] * qz) / det; if (v < 0 || u + v > 1) continue;
            const s = (fx * qx + fy * qy + fz * qz) / det; if (s >= 0 && s <= 1 && gone + s * long > OUT) met.push(gone + s * long);
        }
        gone += long;
    }
    met.sort((a, b) => a - b); const two = met.filter((x, k) => !k || x - met[k - 1] > 2e-5);
    return two.length > 1 && two[1] < gone - LAST ? two[0] / gone : 1;
}
function* seatUpperLashes(st, rec) {
    const tab = st.ctx.faceHair?.lashes?.man?.lash2?.cards, head = st.recOf('skin_HEAD'), F = head.geo.index?.array, of = rec.anchorOf, p = rec.pos.array, ctr = rec.ctr, S = st.ctx.faceHair?.lashes?.man?.lash2?.lines ? LASH_ALONE : LASH_STAND, deg = Math.PI / 180;
    rec.stand = null; rec.geo.userData.lashPress = null; if (rec.part !== 'lashes' || !tab || !F || !of || !st.lidSkin) return;
    const cards = [[], []]; for (let i = 0, j; i < rec.n; i = j) { const k = of[i]; j = i + 1; while (j < rec.n && of[j] === k) j++; if (k >= 0 && !(tab.lid[k] & 1) && j - i >= 4 && !((j - i) % 2)) cards[tab.lid[k] >> 1].push({ i, j, k }); }
    const all = [...cards[0], ...cards[1]], feet = Float32Array.from(all.flatMap(({ i }) => [0, 1, 2].map((d) => (rec.pos0[3 * i + d] + rec.pos0[3 * i + 3 + d]) / 2))), key = [fixed(head.pos0), fixed(F), feet];
    const box = (L, at = (q, d) => q[d]) => { const B = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity]; for (const q of L) for (let d = 0; d < 3; d++) { const x = at(q, d); if (x < B[d]) B[d] = x; if (x > B[d + 3]) B[d + 3] = x; } return B; };
    const hb = head.mesh.skeleton.bones, { skinIndex: SI, skinWeight: SW } = head.geo.attributes, back = hb.map((b) => /^(lining_(pitch|low)_)?eye_/.test(b.name)), ofLining = (v) => { let s = 0; for (let c = 0; c < 4; c++) if (back[SI.getComponent(v, c)]) s += SW.getComponent(v, c); return s > .3; };
    let T = STOOD.get(key);
    if (!T) {
        T = { v: new Int32Array(3 * all.length), w: new Float64Array(3 * all.length), fore: new Float64Array(all.length) }; let n = 0;
        for (const e of [0, 1]) { if (due(2)) yield; const at = (c, d) => feet[3 * c + d], ids = cards[e].map((_, q) => n + q), near = seatFaces(head.pos0, F, box(ids, at), .0036, ofLining); for (const c of ids) { let best = Infinity; const q = [at(c, 0), at(c, 1), at(c, 2)]; for (const t of near) { if (q[0] < t.lo[0] || q[0] > t.hi[0] || q[1] < t.lo[1] || q[1] > t.hi[1] || q[2] < t.lo[2] || q[2] > t.hi[2]) continue; const h = closestOnTriangle(q, head.pos0, t.a, t.b, t.c); if (h.d2 < best) { best = h.d2; T.v.set([t.a / 3, t.b / 3, t.c / 3], 3 * c); T.w.set(h.b, 3 * c); } } if (!(best < S.REACH ** 2)) T.w[3 * c] = NaN; const way = lidLine(near, head.pos0, q[0], q[1], q[2], S.TURN); T.fore[c] = way?.e == null ? NaN : way.here - way.e; } n += ids.length; }
        STOOD.set(key, T);
    }
    if (due(2)) yield;
    const some = Array.from(T.fore).filter((x) => x === x).sort((a, b) => a - b), usual = some[some.length >> 1] ?? .0003;
    const rest = drawnHead(st, head), upV = drawnHead(st, head, 1, 0), wideV = drawnHead(st, head, 0, 1), sk = rec.mesh.skeleton.bones, by = new Map(sk.map((b, i) => [b.name, i]));
    if (!rec.geo.userData.seatFrom) rec.geo.userData.seatFrom = [rec.geo.attributes.skinIndex, rec.geo.attributes.skinWeight]; const [LI, LW] = seatLists(rec.geo), stand = rec.stand = {}, press = rec.geo.userData.lashPress = new Float32Array(9 * rec.n);
    let c = 0;

    const eye = function* (e) {
        if (due(1)) yield;
        const sd = e ? 'R' : 'L', o = 3 * st.jointAt.get('eye_' + sd), L = [];
        const first = cards[e].map((_, q) => { const o = 3 * (c + q); return Number.isNaN(T.w[o]) ? null : [0, 1, 2].map((d) => T.w[o] * rest[3 * T.v[o] + d] + T.w[o + 1] * rest[3 * T.v[o + 1] + d] + T.w[o + 2] * rest[3 * T.v[o + 2] + d]); }), near = seatFaces(rest, F, box(first.filter(Boolean)), .0036, ofLining);
        for (const [n, card] of cards[e].entries()) {
            if (n && !(n & 3) && due(1)) yield;
            const q = c++; if (!first[n]) continue; const own = { v: [0, 1, 2].map((x) => T.v[3 * q + x]), w: [0, 1, 2].map((x) => T.w[3 * q + x]), at: first[n] };
            const way = lidLine(near, rest, ...first[n], S.TURN);

            const looks = (t) => .8 * t.n[2] - .6 * t.n[1] > S.LOOKS, fit = way?.e != null && way.line.find((x) => x.d >= way.e - 1e-9 && x.d < way.e + .0012 && looks(x.t)), d0 = fit ? Math.max(way.e, fit.d) + Math.min(S.FORE[1], Math.max(S.FORE[0], Number.isNaN(T.fore[q]) ? usual : T.fore[q])) : 0;
            const foot = (more) => { if (!fit) return more ? null : own; const d = d0 + more, s = way.line.find((x) => x.d + x.long >= d && looks(x.t)); if (!s && more) return null; const g = s || fit, f = Math.min(1, Math.max(0, (d - g.d) / g.long)), at = [first[n][0], g.p[0] + f * (g.q[0] - g.p[0]), g.p[1] + f * (g.q[1] - g.p[1])]; return { at, v: [g.t.a / 3, g.t.b / 3, g.t.c / 3], w: closestOnTriangle(at, rest, g.t.a, g.t.b, g.t.c).b }; };
            L.push({ ...card, foot, ...foot(0) });
        }
        if (!L.length) return;
        L.sort((a, b) => (e ? b.at[0] - a.at[0] : a.at[0] - b.at[0]));
        for (let q = 0, s = 0; q < L.length; q++) { if (q) s += Math.hypot(...L[q].at.map((x, d) => x - L[q - 1].at[d])); L[q].s = 1000 * s; }
        const faces = (V, B) => { const o = seatFaces(V, F, B, S.NEAR), X = new Float64Array(15 * o.length); o.forEach((t, k) => { for (let d = 0; d < 3; d++) { X[15 * k + d] = V[t.a + d]; X[15 * k + 3 + d] = V[t.b + d] - V[t.a + d]; X[15 * k + 6 + d] = V[t.c + d] - V[t.a + d]; X[15 * k + 9 + d] = t.lo[d] + S.NEAR; X[15 * k + 12 + d] = t.hi[d] - S.NEAR; } }); return X; };

        const even = (x, slope) => { const A = Float64Array.from(x, (v) => (Number.isNaN(v) ? 0 : v)); for (let k = 1; k < L.length; k++) A[k] = Math.max(A[k], A[k - 1] - slope * (L[k].s - L[k - 1].s)); for (let k = L.length - 2; k >= 0; k--) A[k] = Math.max(A[k], A[k + 1] - slope * (L[k + 1].s - L[k].s)); return A; };
        yield* slideFeet(L, p, (B) => faces(rest, B), box, even, S); if (due(1)) yield;
        for (const q of L) {
            const { v, w } = q, a = [0, 1, 2].map((d) => rest[3 * v[1] + d] - rest[3 * v[0] + d]), b = [0, 1, 2].map((d) => rest[3 * v[2] + d] - rest[3 * v[0] + d]), N = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], l = Math.hypot(...N) || 1;
            const J = new Map(); for (let x = 0; x < 3; x++) for (let y = 0; y < 4; y++) { const z = w[x] * SW.getComponent(v[x], y), id = z > 0 ? by.get(hb[SI.getComponent(v[x], y)].name) : undefined; if (id !== undefined) J.set(id, (J.get(id) || 0) + z); }
            q.N = N.map((x) => x / l); if (!J.size) J.set(by.get('lid_upper_' + sd) ?? 0, 1); q.four = seatFour(J);
        }
        { const raw = L.map((q) => q.N); L.forEach((q, k) => { const n = [0, 0, 0]; for (let j = 0; j < L.length; j++) { const w = Math.max(0, 1 - Math.abs(L[j].s - q.s) / S.LINE); if (w) for (let d = 0; d < 3; d++) n[d] += w * raw[j][d]; } const l = Math.hypot(...n) || 1; q.N = n.map((x) => x / l); }); }

        const skin = near.filter((t) => t.lid);
        for (const q of L) {
            const { i, j, at, N } = q, D = [0, 1, 2].map((d) => at[d] - S.SINK * N[d] - (p[3 * i + d] + p[3 * i + 3 + d]) / 2);
            for (let r = i; r < j; r++) { for (let d = 0; d < 3; d++) p[3 * r + d] += D[d]; if (ctr) ctr.setXYZ(r, ctr.getX(r) + D[0], ctr.getY(r) + D[1], ctr.getZ(r) + D[2]); LI.setXYZW(r, ...q.four[0]); LW.setXYZW(r, ...q.four[1]); }
            for (const r of [i, i + 1]) { const h = seatNearest(skin, rest, [p[3 * r], p[3 * r + 1], p[3 * r + 2]], .0006); if (h) for (let d = 0; d < 3; d++) p[3 * r + d] = h.at[d] - S.SINK * h.N[d]; }
            stand[q.k] = { v: q.v, w: q.w, at, four: q.four };
        }
        if (due(1)) yield;

        for (const [k, q] of L.entries()) { let a = k, b = k; while (a > 0 && q.s - L[a - 1].s < S.LINE) a--; while (b < L.length - 1 && L[b + 1].s - q.s < S.LINE) b++; const t = L[b].at.map((x, d) => x - L[a].at[d]), l = Math.hypot(...t); q.t = a === b || Math.abs(t[0]) < .2 * l ? [1, 0, 0] : t.map((x) => x / l * Math.sign(t[0])); }
        const no = new Map(hb.map((h, i) => [h.name, i])), way = (V, q) => { let y = 0, z = 0, cs = 0, sn = 0; if (V.way) q.four[0].forEach((b, x) => { const m = V.way[no.get(sk[b].name)], f = q.four[1][x]; if (m && f) { cs += f * m[0]; sn += f * m[1]; y += f * (m[2] - m[0] * m[4] + m[1] * m[5]); z += f * (m[3] - m[1] * m[4] - m[0] * m[5]); } }); return [1 + cs, sn, y, z]; };

        const hair = L.map(({ i, j }, k) => {
            const m = (j - i) / 2, C = [], W = []; for (let r = 0; r < m; r++) { const o = 3 * (i + 2 * r); C.push([0, 1, 2].map((d) => .5 * (p[o + d] + p[o + 3 + d]))); W.push([0, 1, 2].map((d) => .5 * (p[o + 3 + d] - p[o + d]))); }
            return { m, C, W, way: Math.atan2(C[m - 1][0] - C[0][0], Math.max(.0008, C[m - 1][2] - C[0][2])) / deg };
        });
        const beside = (get, mm) => L.map((q, k) => { let s = 0, w = 0; for (let j = k; j >= 0 && q.s - L[j].s < mm; j--) { const g = 1 - (q.s - L[j].s) / mm; s += g * get(j); w += g; } for (let j = k + 1; j < L.length && L[j].s - q.s < mm; j++) { const g = 1 - (L[j].s - q.s) / mm; s += g * get(j); w += g; } return s / w; });
        const fan = beside((j) => hair[j].way, S.FAN[0]).map((x, k) => Math.max(-S.FAN[2], Math.min(S.FAN[2], S.FAN[1] * Math.max(x - 25, Math.min(x + 25, hair[k].way)) + (1 - S.FAN[1]) * x)) * deg);
        const pressed = (k, a, h, long = 1) => {
            const { m, C, W } = hair[k], { N } = L[k], P = new Float64Array(6 * m), thin = .35 + .65 * long, u = lidStep(0, S.AIM, a), down = Math.max(0, a - S.AIM), fx = Math.sin(fan[k]), fz = Math.cos(fan[k]); let x = C[0][0], y = C[0][1], z = C[0][2]; for (let d = 0; d < 3; d++) { P[d] = C[0][d]; P[3 + d] = W[0][d]; }
            for (let r = 1; r < m; r++) {
                const g = (down - S.BEND * (r - .5) / (m - 1)) * deg, cs = Math.cos(g), sn = Math.sin(g), vx = C[r][0] - C[r - 1][0], vy = C[r][1] - C[r - 1][1], vz = C[r][2] - C[r - 1][2], l = Math.hypot(vx, vy, vz) || 1e-9, ax = vx / l, ay = vy / l, az = vz / l;
                let bx = (1 - u) * ax + u * cs * fx, by = (1 - u) * ay - u * sn, bz = (1 - u) * az + u * cs * fz; const e = Math.hypot(bx, by, bz) || 1e-9; bx /= e; by /= e; bz /= e;

                const cx = ay * bz - az * by, cy = az * bx - ax * bz, cz = ax * by - ay * bx, c = ax * bx + ay * by + az * bz, i = 1 / Math.max(.05, 1 + c), [wx, wy, wz] = W[r], f = (cx * wx + cy * wy + cz * wz) * i, dip = r === 1 ? h : 0;
                x += long * l * bx + dip * N[0]; y += long * l * by + dip * N[1]; z += long * l * bz + dip * N[2]; P[6 * r] = x; P[6 * r + 1] = y; P[6 * r + 2] = z; P[6 * r + 3] = thin * (c * wx + cy * wz - cz * wy + cx * f); P[6 * r + 4] = thin * (c * wy + cz * wx - cx * wz + cy * f); P[6 * r + 5] = thin * (c * wz + cx * wy - cy * wx + cz * f);
            }
            return P;
        };
        const presses = function* (V) {
            const ways = L.map((q) => way(V, q)), B = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity], line = new Float64Array(48), turn = new Float64Array(L.length), dip = new Float64Array(L.length), D = S.DIP[1];
            hair.forEach(({ C }, k) => { const W = ways[k]; for (const [x, y, z] of C) { const q = [x, W[0] * y - W[1] * z + W[2], W[1] * y + W[0] * z + W[3]]; for (let d = 0; d < 3; d++) { if (q[d] < B[d]) B[d] = q[d]; if (q[d] > B[d + 3]) B[d + 3] = q[d]; } } }); B[0] -= .002; B[3] += .002; B[1] -= .004; B[5] += .002;
            const X = faces(V, B), many = X.length / 15, frees = [];
            for (let k = 0; k < L.length; k++) {
                if (!(k & 15) && due(1)) yield;
                const { m, C } = hair[k], W = ways[k]; let x0 = Infinity, x1 = -Infinity; for (const c of C) { if (c[0] < x0) x0 = c[0]; if (c[0] > x1) x1 = c[0]; } const some = []; for (let t = 0; t < many; t++) if (X[15 * t + 9] <= x1 + .0025 && X[15 * t + 12] >= x0 - .0025) some.push(t);
                const free = (a, h) => { const P = pressed(k, a, h); for (const f of [S.HAIR, -S.HAIR]) { for (let r = 0; r < m; r++) { const o = 6 * r, y = P[o + 1] + f * P[o + 4], z = P[o + 2] + f * P[o + 5]; line[3 * r] = P[o] + f * P[o + 3]; line[3 * r + 1] = W[0] * y - W[1] * z + W[2]; line[3 * r + 2] = W[1] * y + W[0] * z + W[3]; } if (!comesFree(line, m, X, some, S)) return false; } return true; };
                frees[k] = free;
                let h = 0, a = 0; for (; a <= S.MOST; a += S.STEP) { const most = a < S.AIM ? D : 0; for (h = 0; h <= most + 1e-9 && !free(a, h); h += S.DIP[0]); if (h <= most + 1e-9) break; }
                dip[k] = Math.min(h, D); turn[k] = a > S.MOST ? NaN : a ? a + S.ROOM : 0;
            }
            const over = (x, far, best) => L.map((q, k) => { let v = x[k]; for (let j = k - 1; j >= 0 && q.s - L[j].s < far; j--) v = best(v, x[j]); for (let j = k + 1; j < L.length && L[j].s - q.s < far; j++) v = best(v, x[j]); return v; });
            const A = even(over(over(Array.from(turn, (v) => (Number.isNaN(v) ? 0 : v)), S.GAP, Math.max), S.GAP, Math.min), S.SLOPE), H = even(dip, S.DIP_SLOPE);

            for (let k = 0; k < L.length; k++) { if (Number.isNaN(turn[k]) || A[k] <= turn[k] + .01 || frees[k](A[k], Math.min(H[k], D))) continue; if (!(k & 7) && due(1)) yield; let a = A[k] + S.STEP; while (a <= S.MOST && !frees[k](a, 0)) a += S.STEP; if (a <= S.MOST) { A[k] = a + S.ROOM; H[k] = 0; } else { A[k] = turn[k]; H[k] = dip[k]; } }

            const size = hair.map(({ m, C }) => { let s = 0; for (let r = 1; r < m; r++) s += Math.hypot(C[r][0] - C[r - 1][0], C[r][1] - C[r - 1][1], C[r][2] - C[r - 1][2]); return s; }), mean = beside((j) => size[j], S.FAN[0]);
            if (due(1)) yield;
            const cut = L.map((_, k) => {
                const u = lidStep(0, S.AIM, A[k]); if (!u) return 1; if (Number.isNaN(turn[k])) return S.SHORT; const P = pressed(k, A[k], H[k]), W = ways[k], { m } = hair[k], at = (r, f) => { const o = 6 * r, y = P[o + 1] + f * (P[o + 7] - P[o + 1]), z = P[o + 2] + f * (P[o + 8] - P[o + 2]); return [P[o] + f * (P[o + 6] - P[o]), W[0] * y - W[1] * z + W[2], W[1] * y + W[0] * z + W[3]]; };
                let out = null; for (let j = 1; j <= 3 * (m - 1); j++) {
                    const r = Math.min(m - 2, Math.floor((j - 1) / 3)), [x, y, z] = at(r, (j - 3 * r) / 3); if (out) { if (Math.hypot(x - out[0], y - out[1]) > S.SHOW * Math.max(.6, Math.min(1.4, size[k] / mean[k]))) return 1 - u * (1 - j / (3 * (m - 1))); continue; }
                    let hid = false; for (let i = 0; i < many && !hid; i++) { const o = 15 * i; if (X[o + 9] > x || X[o + 12] < x || X[o + 10] > y || X[o + 13] < y || X[o + 14] < z) continue; const ex = X[o + 3], ey = X[o + 4], fx = X[o + 6], fy = X[o + 7], D = ex * fy - ey * fx; if (Math.abs(D) < 1e-14) continue; const sx = x - X[o], sy = y - X[o + 1], p = (sx * fy - sy * fx) / D, q = (ex * sy - ey * sx) / D; hid = p >= 0 && q >= 0 && p + q <= 1 && X[o + 2] + p * X[o + 5] + q * X[o + 8] > z + 5e-5; }
                    if (!hid) out = [x, y];
                }
                return 1;
            });
            const long = beside((j) => cut[j], .8); if (due(1)) yield;
            return L.map((_, k) => {
                const l = Math.min(1, cut[k] < .999 ? .5 * (cut[k] + long[k]) : cut[k]); let P = pressed(k, A[k], H[k], l); if (!A[k]) return P;
                const { m } = hair[k], W = ways[k]; let x0 = Infinity, x1 = -Infinity, end = 1; for (let r = 0; r < m; r++) { x0 = Math.min(x0, P[6 * r]); x1 = Math.max(x1, P[6 * r]); } const some = []; for (let t = 0; t < many; t++) if (X[15 * t + 9] <= x1 + .001 && X[15 * t + 12] >= x0 - .001) some.push(t);
                for (const f of [0, S.HAIR, -S.HAIR, .65, -.65]) { for (let r = 0; r < m; r++) { const o = 6 * r, y = P[o + 1] + f * P[o + 4], z = P[o + 2] + f * P[o + 5]; line[3 * r] = P[o] + f * P[o + 3]; line[3 * r + 1] = W[0] * y - W[1] * z + W[2]; line[3 * r + 2] = W[1] * y + W[0] * z + W[3]; } end = Math.min(end, comesOut(line, m, X, some, S)); }
                return end < 1 ? pressed(k, A[k], H[k], l * Math.max(.1, end - .02)) : P;
            });
        };
        const rested = yield* presses(rest), drawn = yield* presses(upV), wide = yield* presses(wideV);
        L.forEach(({ i }, k) => { const { m, C, W } = hair[k]; for (let r = 1; r < m; r++) for (const side of [0, 1]) { const o = 9 * (i + 2 * r + side), f = side ? 1 : -1; for (let d = 0; d < 3; d++) { const q = (P) => P[6 * r + d] + f * P[6 * r + 3 + d], a = q(rested[k]); press[o + d] = a - (C[r][d] + f * W[r][d]); press[o + 3 + d] = q(drawn[k]) - a; press[o + 6 + d] = q(wide[k]) - a; } } });
    };
    for (const e of [0, 1]) yield* eye(e);
    LI.needsUpdate = LW.needsUpdate = true;
}

function* seatLowerLashes(st,rec) {
    if(rec.part!=='lashes'||!rec.moved||!rec.geo.userData.lowerMedial)return;
    const opts=st.api.lashes;
    if(opts?.upper?.density!==1.43 || (opts.colour??'natural')!=='natural')return;
    const head=st.recOf('skin_HEAD'),V=head.pos.array,F=head.geo.index?.array;
    const tab=st.ctx.faceHair.lashes.man.lash2.cards;
    const p=rec.pos.array,a=rec.anchorOf,ctr=rec.ctr;
    if(!F||!a||!ctr||!rec.anchors)return;
    const roots=[], lo=[Infinity,Infinity,Infinity],hi=lo.map(()=>-Infinity);
    for(let i=0,j;i<rec.n;i=j){
        const k=a[i];
        j=i+1;
        while(j<rec.n && a[j]===k)++j;
        if(k<0||!(tab.lid[k]&1)||tab.u[k]<.235||j-i<6||(j-i)%2)continue;
        const q=[];
        for(let d=0;d<3;d++){
            const r=i*3+d;
            q[d]=(p[r]+p[r+3])*.5;
            lo[d]=Math.min(lo[d],q[d]);hi[d]=Math.max(hi[d],q[d]);
        }
        roots.push({i,q});
    }
    if(!roots.length)return;
    const reach=.0008,faces=[];

    for(let k=0;k<F.length;k+=3){
        if(!(k%3072)&&due())yield;
        const a=3*F[k],b=3*F[k+1],c=3*F[k+2];
        let d=0;
        for(;d<3;d++){
            if(Math.min(V[a+d],V[b+d],V[c+d])>hi[d]+reach||
               Math.max(V[a+d],V[b+d],V[c+d])<lo[d]-reach)break;
        }
        if(d!==3)continue;
        const min=[],max=[];
        for(let j=0;j<3;j++){
            min[j]=Math.min(V[a+j],V[b+j],V[c+j])-reach;
            max[j]=Math.max(V[a+j],V[b+j],V[c+j])+reach;
        }
        faces.push({a,b,c,min,max});
    }
    for(const {i,q} of roots){
        if(due())yield;
        let hit=null,limit=reach*reach,inside=Infinity;
        for(const {a,b,c,min,max} of faces){
            if(q[0]<min[0]||q[0]>max[0]||q[1]<min[1]||q[1]>max[1]||q[2]<min[2]||q[2]>max[2])continue;
            const near=closestOnTriangle(q,V,a,b,c);
            if(!(near.d2<reach*reach))continue;
            const x=V[b]-V[a],y=V[b+1]-V[a+1],z=V[b+2]-V[a+2];
            const l=V[c]-V[a],m=V[c+1]-V[a+1],n=V[c+2]-V[a+2];
            const nx=y*n-z*m,ny=z*l-x*n,nz=x*m-y*l;
            if(nx*nx+ny*ny+nz*nz<1e-26)continue;
            const outside=nx*(q[0]-V[a])+ny*(q[1]-V[a+1])+nz*(q[2]-V[a+2]);
            if(outside<=0)inside=Math.min(inside,near.d2);
            else if(near.d2<limit){limit=near.d2;hit={a,b,c,w:near.b};}
        }

        if(!hit||limit<=.000075**2||Math.sqrt(inside)-Math.sqrt(limit)<.0000005)continue;
        const {a,b,c,w}=hit,dist=Math.sqrt(limit);
        const delta=q.map((v,d)=>w[0]*V[a+d]+w[1]*V[b+d]+w[2]*V[c+d]-v);
        const step=q.map((v,d)=>(p[3*i+6+d]+p[3*i+9+d])*.5-v);

        const t=lidStep(.075,.165,1000*dist)*
            Math.min(dist-.000025,.00056,.40*Math.hypot(...step))/dist;
        const dx=t*delta[0],dy=t*delta[1],dz=t*delta[2];
        for(const v of [i,i+1]){
            p[3*v]+=dx;p[3*v+1]+=dy;p[3*v+2]+=dz;
            ctr.setXYZ(v,ctr.getX(v)+dx,ctr.getY(v)+dy,ctr.getZ(v)+dz);
        }
    }
}

function seatFaces(V, F, B, R, lining = null) {
    const T = [];
    for (let t = 0; t < F.length; t += 3) {
        const a = 3 * F[t], b = 3 * F[t + 1], c = 3 * F[t + 2]; let d = 0;
        for (; d < 3; d++) if (Math.min(V[a + d], V[b + d], V[c + d]) > B[d + 3] + R || Math.max(V[a + d], V[b + d], V[c + d]) < B[d] - R) break;
        if (d !== 3) continue;
        const ux = V[b] - V[a], uy = V[b + 1] - V[a + 1], uz = V[b + 2] - V[a + 2], vx = V[c] - V[a], vy = V[c + 1] - V[a + 1], vz = V[c + 2] - V[a + 2], nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, l = Math.hypot(nx, ny, nz);
        if (l > 1e-13) T.push({ a, b, c, n: [nx / l, ny / l, nz / l], lid: !lining || !(lining(F[t]) || lining(F[t + 1]) || lining(F[t + 2])), lo: [0, 1, 2].map((d) => Math.min(V[a + d], V[b + d], V[c + d]) - R), hi: [0, 1, 2].map((d) => Math.max(V[a + d], V[b + d], V[c + d]) + R) });
    }
    return T;
}

function seatNearest(T, V, q, R) {
    let best = R * R, at = null, by = null, N = [0, 0, 0];
    for (const t of T) {
        if (q[0] < t.lo[0] || q[0] > t.hi[0] || q[1] < t.lo[1] || q[1] > t.hi[1] || q[2] < t.lo[2] || q[2] > t.hi[2]) continue;
        const h = closestOnTriangle(q, V, t.a, t.b, t.c); if (h.d2 > best * 1.000001 + 1e-16) continue;
        if (h.d2 < best * 0.999999 - 1e-16) N = [0, 0, 0];
        if (h.d2 < best || !at) { best = Math.min(best, h.d2); by = [t, h.b]; at = [0, 1, 2].map((d) => h.b[0] * V[t.a + d] + h.b[1] * V[t.b + d] + h.b[2] * V[t.c + d]); }
        for (let d = 0; d < 3; d++) N[d] += t.n[d];
    }
    if (!at) return null; const l = Math.hypot(...N) || 1; N = N.map((x) => x / l); return { at, by, N, out: N[0] * (q[0] - at[0]) + N[1] * (q[1] - at[1]) + N[2] * (q[2] - at[2]) };
}

function seatJoints(places, { skinIndex: SI, skinWeight: SW }) {
    const J = new Map(); for (const [t, w] of places) [t.a, t.b, t.c].forEach((o, k) => { for (let c = 0; c < 4; c++) { const x = w[k] * SW.getComponent(o / 3, c); if (x > 0) { const j = SI.getComponent(o / 3, c); J.set(j, (J.get(j) || 0) + x); } } });
    return J;
}
function seatFour(J) { const L = [...J].sort((a, b) => b[1] - a[1]).slice(0, 4), s = L.reduce((a, [, x]) => a + x, 0) || 1; while (L.length < 4) L.push([L[0][0], 0]); return [L.map(([j]) => j), L.map(([, x]) => x / s)]; }
const seatLists = (geo) => geo.userData.seatWeights ??= ['skinIndex', 'skinWeight'].map((k) => { const c = geo.attributes[k].clone(); geo.setAttribute(k, c); return c; });

const WET_SEAT = { REACH: .0022, SINK: .00005, OVER: .00015, TOP: .0006, SHADE: [.29, [.38, .33, .29, .28, .27]], TURNED: .55, TUCK: { 0: 1.1, 1: 1.5, 2: 1.8, 3: .45, 4: .40, 5: .30, 6: .30, 7: .30, 8: .30, 9: .30, 10: .35, 11: .45, 12: .55, 13: .60, 14: .65, 15: .75, 16: .60 }, DROP: [.1, .25], FRONT: [[17, 24], [36, 42], 3.0, .04] };

const RING_CORNER = { 11392: { L: [[89, 612], [94, 2], [99, 642], [104, 640]], R: [[119, 5896], [114, 5286], [109, 5926], [104, 5924]] }, 11381: { L: [[84, 612], [89, 2], [94, 642], [99, 640]], R: [[124, 5909], [119, 5299], [114, 5939], [109, 5937]] } };
function* seatWet(st) {
    const head = st.recOf('skin_HEAD'), V = head?.pos.array, F = head?.geo.index?.array, draw = st.lidSkin, R = WET_SEAT.REACH; if (!F || !draw) return;
    for (const sd of ['L', 'R']) {
        const ring = st.recOf(`eyering_${sd}`), mound = st.recOf(`caruncle_${sd}`), ball = st.recOf(`eye_${sd}_mesh`), at = (u, row) => 5 * (sd === 'L' ? u : (40 - u) % 40) + row; if (!ring || ring.n !== 200) continue; if (due(1)) yield;
        const parts = [ring, mound].filter(Boolean); if (parts.some((r) => r.mesh.skeleton !== draw && r.mesh.skeleton.bones.some((b, i) => draw.bones[i] !== b && draw.bones[i]?.eye !== b))) continue;
        for (const r of parts) if (r.mesh.skeleton !== draw) { r.mesh.skeleton = draw; st.ctx.vrm.scene.traverse((o) => { if (o.isSkinnedMesh && o.geometry === r.geo) o.skeleton = draw; }); }
        const P = ring.pos.array, get = (A, i) => [A[3 * i], A[3 * i + 1], A[3 * i + 2]], box = (L) => { const B = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity]; for (const q of L) for (let d = 0; d < 3; d++) { B[d] = Math.min(B[d], q[d]); B[d + 3] = Math.max(B[d + 3], q[d]); } return B; };
        const upper = Array.from({ length: 19 }, (_, k) => at(21 + k, 4)), M = mound?.pos.array, all = M ? Array.from({ length: mound.n }, (_, i) => get(M, i)) : [], T = seatFaces(V, F, box([...upper.map((i) => get(P, i)), ...all]), R), [RI, RW] = seatLists(ring.geo);
        for (const [i, v] of RING_CORNER[head.n]?.[sd] || []) { RI.copyAt(i, head.geo.attributes.skinIndex, v); RW.copyAt(i, head.geo.attributes.skinWeight, v); }
        for (const i of upper) { const s = seatNearest(T, V, get(P, i), R); if (!s) continue; for (let d = 0; d < 3; d++) P[3 * i + d] = s.at[d] - WET_SEAT.SINK * s.N[d]; const [j, w] = seatFour(seatJoints([s.by], head.geo.attributes)); RI.setXYZW(i, ...j); RW.setXYZW(i, ...w); }
        if (due(1)) yield;
        if (all.length) {
            const on = all.map((q) => seatNearest(T, V, q, R)?.by).filter(Boolean), [MI, MW] = seatLists(mound.geo);
            if (on.length) { const [j, w] = seatFour(seatJoints(on, head.geo.attributes)); for (let i = 0; i < mound.n; i++) { MI.setXYZW(i, ...j); MW.setXYZW(i, ...w); } MI.needsUpdate = MW.needsUpdate = true; }
            let top = 0; for (let i = 1; i < mound.n; i++) if (M[3 * i + 2] > M[3 * top + 2]) top = i; const high = seatNearest(T, V, get(M, top), R), floor = high ? high.at[2] : null; if (high && M[3 * top + 2] - floor > WET_SEAT.TOP) { const k = WET_SEAT.TOP / (M[3 * top + 2] - floor); for (let i = 0; i < mound.n; i++) if (M[3 * i + 2] > floor) M[3 * i + 2] = floor + k * (M[3 * i + 2] - floor); mound.pos.needsUpdate = true; dropBounds(mound.geo); }
        }
        if (ball?.geo.index) {

            const low = [], o = 3 * st.jointAt.get('eye_' + sd), b = ball.mesh, M4 = new globalThis.THREE.Matrix4().compose(b.position, b.quaternion, b.scale), v = new globalThis.THREE.Vector3(), BV = new Float64Array(3 * ball.n); for (let u = 3; u <= 16; u++) low.push(at(u, 0), at(u, 1));
            for (let i = 0; i < ball.n; i++) { v.fromBufferAttribute(ball.pos, i).applyMatrix4(M4); BV[3 * i] = v.x + st.J[o]; BV[3 * i + 1] = v.y + st.J[o + 1]; BV[3 * i + 2] = v.z + st.J[o + 2]; }
            { const r = []; for (let i = 0; i < ball.n; i++) { const x = BV[3 * i] - st.J[o], y = BV[3 * i + 1] - st.J[o + 1], z = BV[3 * i + 2] - st.J[o + 2], l = Math.hypot(x, y, z); if (z < .75 * l) r.push(l); } r.sort((a, c) => a - c); ring.mesh.userData.ball = { at: [st.J[o], st.J[o + 1], st.J[o + 2]], size: 2000 * (r[r.length >> 1] || 0) / (b.userData?.globe_mm || 24.156) }; }
            const BT = seatFaces(BV, ball.geo.index.array, box(low.map((i) => get(P, i))), .0008);
            for (const i of low) { const s = seatNearest(BT, BV, get(P, i), .0008), up = s ? WET_SEAT.OVER - s.out : 0; if (up > 0) for (let d = 0; d < 3; d++) P[3 * i + d] += up * s.N[d]; }
        }
        const band = ring.geo.attributes._ring, [three, four] = WET_SEAT.SHADE; if (band) { four.forEach((z, k) => { const i = at(12 + k, 4); band.setZ(i, Math.max(band.getZ(i), z)); if (k > 1) band.setZ(i - 1, Math.max(band.getZ(i - 1), three)); }); band.needsUpdate = true; }
        if (ring.nrm) {
            const N = ring.nrm.array, less = (a, b) => a.map((x, d) => x - b[d]), unit = (a) => { const l = Math.hypot(...a) || 1; return a.map((x) => x / l); }, off = [];
            for (let u = 10; u <= 16; u++) for (let r = 1; r < 4; r++) for (let d = 0; d < 3; d++) N[3 * at(u, r) + d] = ring.nrm0[3 * at(u, r) + d];
            for (let u = 10; u <= 16; u++) { const a = less(get(P, at(u + 1, 2)), get(P, at(u - 1, 2))), b = less(get(P, at(u, 3)), get(P, at(u, 1))), face = unit([a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]); if (Math.abs(face.reduce((s, x, d) => s + x * N[3 * at(u, 2) + d], 0)) < WET_SEAT.TURNED) off.push(u); }
            if (off.length && off.length < 4) { const a = off[0] - 1, b = off.at(-1) + 1, good = [1, 2, 3].map((r) => [get(N, at(a, r)), get(N, at(b, r))]); for (const u of off) good.forEach(([p, q], r) => N.set(unit(p.map((x, d) => x + (q[d] - x) * (u - a) / (b - a))), 3 * at(u, r + 1))); ring.nrm.needsUpdate = true; }
        }
        { const o = 3 * st.jointAt.get('eye_' + sd), [temple, nose, mm, over] = WET_SEAT.FRONT, his = head.n === 11381 ? 1 : 0, size = ring.mesh.userData.ball?.size / 2000; for (const [from, to] of [temple.map((u) => u - his), nose]) for (let v = from; v <= to; v++) { const u = v % 40, a = 3 * at(u, 0), b = 3 * at(u, 1), c = [0, 1, 2].map((d) => P[a + d] - st.J[o + d]), e = [0, 1, 2].map((d) => P[b + d] - st.J[o + d]), r = Math.hypot(...c), l = Math.hypot(...e), z = e[2] / l, q = e.map((x, d) => x / l * (1 - z * mm * 1e-3 / r) + (d === 2 ? mm * 1e-3 / r : 0)), k = (size ? size + over * 1e-3 : r) / Math.hypot(...q); for (let d = 0; d < 3; d++) P[a + d] = st.J[o + d] + k * q[d]; } }
        { const o = 3 * st.jointAt.get('eye_' + sd); for (const [u, mm] of Object.entries(WET_SEAT.TUCK)) { const a = 3 * at(+u, 3), b = 3 * at(+u, 4), dx = P[a] - st.J[o], dy = P[a + 1] - st.J[o + 1] + .001, l = Math.hypot(dx, dy) || 1, x = dx / l, y = dy / l, by = u < 3 ? (P[b + 1] - P[a + 1]) * x - (P[b] - P[a]) * y : 0; P[b] = P[a] + mm * 1e-3 * x - by * y; P[b + 1] = P[a + 1] + mm * 1e-3 * y + by * x; if (u > 2) P[b + 2] = P[a + 2] - (WET_SEAT.DROP[0] + WET_SEAT.DROP[1] * mm) * 1e-3; } }
        ring.mesh.userData.wetRun?.();
        ring.pos.needsUpdate = RI.needsUpdate = RW.needsUpdate = true; dropBounds(ring.geo);
    }
}
function* writeCoats(st, bev, fev, some = st.coats) {
    const head = st.recOf('skin_HEAD'), HP = head.pos.array, HP0 = head.pos0, dJb = st.dJbody;

    const hm = bev?.head || [0, 0, 0];
    for (const rec of some) {
        const any = !!(bev || (fev && rec.anchors));
        if(rec.part==='lashes'&&!any){
            rec.geo.userData.lashRelief=null;
            rec.geo.userData.lashPress=null; rec.stand=null; if(rec.geo.userData.seatFrom)seatLists(rec.geo).forEach((a,k)=>{for(let i=0;i<a.count;i++)a.setXYZW(i,...[0,1,2,3].map(c=>rec.geo.userData.seatFrom[k].getComponent(i,c)));a.needsUpdate=true;});
            rec.geo.userData.lashClosedPath=null;
            rec.geo.userData.lashHeading=null;
            rec.geo.userData.lowerMedial=false;
            rec.geo.userData.lashSlots=null;
            rec.refreshDry=rec.drySteps=null;
            const ctl=st.ctx.vrm.scene.userData.lashAction;
            if(ctl?.follow)ctl.seat=null;
        }
        if(rec.part==='lashes'){
            const right=head.n===11381?5297:5284;
            rec.geo.userData.lashRoom=[0,right].map(j=>
                lidStep(8.5,10.6,1000*(HP[(785+j)*3+2]-HP[(642+j)*3+2])));
        }
        if (!any) {
            if (!rec.moved) continue;
            if (rec.moved) {
                rec.pos.array.set(rec.pos0); rec.pos.needsUpdate = true;
                if (rec.ctr) { for (let i = 0; i < rec.n; i++) rec.ctr.setXYZ(i, rec.ctr0[3 * i], rec.ctr0[3 * i + 1], rec.ctr0[3 * i + 2]); rec.ctr.needsUpdate = true; }
                rec.moved = false;
                dropBounds(rec.geo);
                fringeCarried(st, rec);
            }
            continue;
        }

        let aD = null;
        if (rec.anchors) {
            const { verts, bary } = rec.anchors, m = verts.length / 3;
            aD = new Float64Array(3 * m);
            for (let k = 0; k < m; k++) {
                for (let c = 0; c < 3; c++) {
                    const v = 3 * verts[3 * k + c], w = bary[3 * k + c];
                    aD[3 * k] += w * (HP[v] - HP0[v]); aD[3 * k + 1] += w * (HP[v + 1] - HP0[v + 1]); aD[3 * k + 2] += w * (HP[v + 2] - HP0[v + 2]);
                }
                aD[3 * k] -= hm[0]; aD[3 * k + 1] -= hm[1]; aD[3 * k + 2] -= hm[2];
            }
        }
        const P = rec.pos.array, P0 = rec.pos0;

        const sb = rec.skin, jh_ = st.jointAt.get('head'), spr_ = rec.ctl?.springs;
        const sprung = !!(spr_ && spr_.enabled !== false && typeof spr_.setPoseOffset === 'function');
        const hx = sb ? st.dJ[3 * jh_] : 0, hy = sb ? st.dJ[3 * jh_ + 1] : 0, hz = sb ? st.dJ[3 * jh_ + 2] : 0, sm_ = [0, 0, 0];
        if (sb) skinCellMoves(st);
        for (let i = 0; i < rec.n; i++) {
            if (!(i & 511) && due()) yield;
            let dx = 0, dy = 0, dz = 0;
            if (bev && rec.ji) {
                for (let c = 0; c < 4; c++) {
                    const w = rec.jw[4 * i + c], j = rec.ji[4 * i + c];
                    if (w === 0 || j < 0) continue;
                    dx += w * dJb[3 * j]; dy += w * dJb[3 * j + 1]; dz += w * dJb[3 * j + 2];
                }
            }
            if (aD) { const k = rec.anchorOf[i]; if (k >= 0) { dx += aD[3 * k]; dy += aD[3 * k + 1]; dz += aD[3 * k + 2]; } }
            if (sb && sb.w[i] > 0) {

                const wc = sb.wc[i], w = sb.w[i];
                skinMoveAt(st, sb, i, sm_);
                if (sprung) {
                    dx = (1 - w) * dx + w * (1 - wc) * sm_[0]; dy = (1 - w) * dy + w * (1 - wc) * sm_[1]; dz = (1 - w) * dz + w * (1 - wc) * sm_[2];
                } else {
                    dx = (1 - w) * dx + w * (sm_[0] - wc * hx); dy = (1 - w) * dy + w * (sm_[1] - wc * hy); dz = (1 - w) * dz + w * (sm_[2] - wc * hz);
                }
            }
            P[3 * i] = P0[3 * i] + dx; P[3 * i + 1] = P0[3 * i + 1] + dy; P[3 * i + 2] = P0[3 * i + 2] + dz;
            if (rec.ctr) rec.ctr.setXYZ(i, rec.ctr0[3 * i] + dx, rec.ctr0[3 * i + 1] + dy, rec.ctr0[3 * i + 2] + dz);
        }
        if(rec.part==='lashes'){
            if (due(1)) yield;
            fitUpperCards(st,head,rec);
            if (due(1)) yield;
            yield* seatUpperLashes(st, rec);
            if (due(1)) yield;
            bindMedialLashes(st,head,rec,st.ctx.faceHair?.lashes?.man?.lash2?.cards);
        }
        rec.pos.needsUpdate = true;
        if (rec.ctr) rec.ctr.needsUpdate = true;
        rec.moved = true;
        dropBounds(rec.geo);
        fringeCarried(st, rec);
    }
}

function fringeCarried(st, rec) {
    const F = rec.part === 'hair' ? rec.ctl?.fringe : null; if (!F || F.mesh !== rec.mesh) return;
    const j = 3 * st.jointAt.get('head'), h = rec.moved ? [st.dJ[j], st.dJ[j + 1], st.dJ[j + 2]] : [0, 0, 0], sb = rec.skin, P = rec.pos.array;
    F.carried((i, o) => { const wc = sb ? sb.wc[i] : 0; for (let c = 0; c < 3; c++) o[c] = P[3 * i + c] + F.t0[c] - (1 - wc) * h[c]; });
}

export function* otherHair(api, ctl, had = null) {
    const st = api._identity; if (!st?.coats) return had;
    const own = had?.recs ? had : { recs: null, cageBind: null, cagePosed: false, tick: -1 }, sk = ctl?.meshes?.[0]?.skeleton ?? null, now = () => st.moveTick || 0;
    const write = function* () {
        own.tick = now(); if (!ctl) return; const S = st.skeletons(ctl.meshes[0]); restBinds(st, sk, S.get(sk)); own.recs ??= yield* makeCoats(st, [['hair', ctl, null]]);
        if (due(1)) yield; yield* writeCoats(st, st.bodyEv, st.faceEv, own.recs); yield* writeColliders(st, st.bodyEv, st.faceEv, ctl.springs); yield* springPose(st, st.bodyEv, st.faceEv, ctl.springs, own);
        for (const m of ctl.meshes) m.boundingBox = m.boundingSphere = null;
    };
    if (own.tick !== now()) yield* write();
    own.put = () => { const anew = own.tick !== now(); if (anew) through(write()); st.coats = [...(own.recs ?? []), ...st.coats.filter((r) => r.part !== 'hair')]; st.cageBind = own.cageBind; st.cagePosed = own.cagePosed; return anew; };
    own.forget = () => { if (sk) st.skeletons().delete(sk); }; return own;
}

function makeGarments(st) {

    if (![...st.meshes].some(([name, mesh]) => name.startsWith('garment_') && !mesh.userData.sewn && mesh.isSkinnedMesh && isPlain(mesh.geometry.attributes.position))) return [];
    const body = st.recOf('skin_BODY'), sk = st.sk, P = body.pos0, nb = body.n;

    const limb = new Int8Array(st.nj);
    for (const [root, id] of [['thigh_L', 1], ['thigh_R', 2], ['clavicle_L', 3], ['clavicle_R', 4]]) {
        const j = st.jointAt.get(root);
        if (j !== undefined) sk.bones[j].traverse((o) => { if (st.boneAt.has(o)) limb[st.boneAt.get(o)] = id; });
    }
    const limbShares = (mesh, n) => {
        const si = mesh.geometry.attributes.skinIndex, sw = mesh.geometry.attributes.skinWeight;
        const ids = mesh.skeleton.bones.map((b) => st.boneAt.get(b) ?? -1), S = new Float32Array(5 * n);
        for (let i = 0; i < n; i++) {
            let tot = 0;
            for (let c = 0; c < 4; c++) tot += sw.getComponent(i, c);
            for (let c = 0; c < 4; c++) { const j = ids[si.getComponent(i, c)]; if (j >= 0) S[5 * i + limb[j]] += sw.getComponent(i, c) / (tot || 1); }
        }
        return S;
    };
    const SB = limbShares(body.mesh, nb);
    const CELL = 0.03, key = (x, y, z) => `${Math.floor(x / CELL)},${Math.floor(y / CELL)},${Math.floor(z / CELL)}`;
    const grid = new Map();
    for (let i = 0; i < nb; i++) { const k = key(P[3 * i], P[3 * i + 1], P[3 * i + 2]); let l = grid.get(k); if (!l) grid.set(k, l = []); l.push(i); }
    const K = 8, out = [];
    for (const [name, mesh] of st.meshes) {
        if (!name.startsWith('garment_') || mesh.userData.sewn || !mesh.isSkinnedMesh || !isPlain(mesh.geometry.attributes.position)) continue;
        const r = geoRec(mesh), n = r.n, G = r.pos0, SG = limbShares(mesh, n);
        const idx = new Int32Array(K * n).fill(-1), wt = new Float32Array(K * n);
        let far = 0;
        for (let i = 0; i < n; i++) {
            const x = G[3 * i], y = G[3 * i + 1], z = G[3 * i + 2];
            const cx = Math.floor(x / CELL), cy = Math.floor(y / CELL), cz = Math.floor(z / CELL);
            const cand = [];
            let got = false;
            for (let ring = 0; ring <= 6 && !(got && ring > 2); ring++) {
                for (let a = cx - ring; a <= cx + ring; a++) for (let b = cy - ring; b <= cy + ring; b++) for (let c = cz - ring; c <= cz + ring; c++) {
                    if (Math.max(Math.abs(a - cx), Math.abs(b - cy), Math.abs(c - cz)) !== ring) continue;
                    for (const v of grid.get(`${a},${b},${c}`) || []) {
                        let aff = 0;
                        for (let q = 0; q < 5; q++) aff += Math.min(SG[5 * i + q], SB[5 * v + q]);
                        if (aff < 0.05) continue;
                        const d2 = (P[3 * v] - x) ** 2 + (P[3 * v + 1] - y) ** 2 + (P[3 * v + 2] - z) ** 2;
                        cand.push([aff * aff / (d2 + 2.5e-5), v]);
                        got = true;
                    }
                }
            }
            if (!cand.length) { far++; continue; }
            cand.sort((p, q) => q[0] - p[0]);
            let tot = 0;
            for (let k = 0; k < K && k < cand.length; k++) tot += cand[k][0];
            for (let k = 0; k < K && k < cand.length; k++) { idx[K * i + k] = cand[k][1]; wt[K * i + k] = cand[k][0] / tot; }
        }

        const w = weldIds(G, n, 1e6), F = mesh.geometry.index.array, seen = new Set(), deg = new Int32Array(w.nw + 1), E = [];
        for (let t = 0; t < F.length; t += 3) {
            for (let e = 0; e < 3; e++) {
                let a = w.wid[F[t + e]], b = w.wid[F[t + (e + 1) % 3]];
                if (a === b) continue;
                if (a > b) [a, b] = [b, a];
                const k = a * w.nw + b;
                if (!seen.has(k)) { seen.add(k); E.push(a, b); deg[a + 1]++; deg[b + 1]++; }
            }
        }
        for (let i = 0; i < w.nw; i++) deg[i + 1] += deg[i];
        const nbr = new Int32Array(E.length), fill = Int32Array.from(deg.subarray(0, w.nw));
        for (let k = 0; k < E.length; k += 2) { nbr[fill[E[k]]++] = E[k + 1]; nbr[fill[E[k + 1]]++] = E[k]; }
        const cnt = new Float64Array(w.nw);
        for (let i = 0; i < n; i++) cnt[w.wid[i]] += 1;
        out.push({ name, r, K, idx, wt, far, wid: w.wid, nw: w.nw, start: deg, nbr, cnt, D: new Float64Array(3 * w.nw), D2: new Float64Array(3 * w.nw),
            carrier: through(carrierOf([{ r, wid: w.wid }], w.nw)) });
    }
    return out;
}

const GARMENT_SMOOTH = 8, GARMENT_LAMBDA = 0.6;
function writeGarments(st, bev) {
    const body = st.recOf('skin_BODY'), BP = body.pos.array, BP0 = body.pos0;
    for (const g of st.garments) {
        const r = g.r, P = r.pos.array, P0 = r.pos0, K = g.K;
        if (!bev) {
            if (r.moved) { P.set(P0); r.pos.needsUpdate = true; r.moved = false; g.carrier.apply(false); dropBounds(r.geo); }
            continue;
        }
        let D = g.D, D2 = g.D2;
        const wid = g.wid, nw = g.nw;
        D.fill(0);
        for (let i = 0; i < r.n; i++) {
            let dx = 0, dy = 0, dz = 0;
            for (let k = 0; k < K; k++) {
                const v = g.idx[K * i + k];
                if (v < 0) break;
                const w = g.wt[K * i + k], o = 3 * v;
                dx += w * (BP[o] - BP0[o]); dy += w * (BP[o + 1] - BP0[o + 1]); dz += w * (BP[o + 2] - BP0[o + 2]);
            }
            const q = 3 * wid[i];
            D[q] += dx; D[q + 1] += dy; D[q + 2] += dz;
        }
        for (let q = 0; q < nw; q++) { const c = g.cnt[q] || 1; D[3 * q] /= c; D[3 * q + 1] /= c; D[3 * q + 2] /= c; }
        for (let it = 0; it < GARMENT_SMOOTH; it++) {
            for (let q = 0; q < nw; q++) {
                const a = g.start[q], b = g.start[q + 1];
                if (b === a) { D2[3 * q] = D[3 * q]; D2[3 * q + 1] = D[3 * q + 1]; D2[3 * q + 2] = D[3 * q + 2]; continue; }
                let sx = 0, sy = 0, sz = 0;
                for (let k = a; k < b; k++) { const o = 3 * g.nbr[k]; sx += D[o]; sy += D[o + 1]; sz += D[o + 2]; }
                const m = GARMENT_LAMBDA / (b - a), keep = 1 - GARMENT_LAMBDA;
                D2[3 * q] = keep * D[3 * q] + m * sx; D2[3 * q + 1] = keep * D[3 * q + 1] + m * sy; D2[3 * q + 2] = keep * D[3 * q + 2] + m * sz;
            }
            [D, D2] = [D2, D];
        }
        for (let i = 0; i < r.n; i++) {
            const q = 3 * wid[i];
            P[3 * i] = P0[3 * i] + D[q]; P[3 * i + 1] = P0[3 * i + 1] + D[q + 1]; P[3 * i + 2] = P0[3 * i + 2] + D[q + 2];
        }
        r.pos.needsUpdate = true; r.moved = true;
        g.carrier.apply(true);
        dropBounds(r.geo);
    }
}

function* makeSockets(st) {
    const out = [], body = st.recOf('skin_BODY'), head = st.recOf('skin_HEAD'), nodes = [];
    const headJ = st.jointAt.get('head');
    const underHead = (j) => { for (let k = j; k >= 0; k = st.parent[k]) if (k === headJ) return true; return false; };
    st.ctx.vrm.scene.traverse((o) => {
        if (!o.name?.startsWith('socket_') || !st.boneAt.has(o.parent)) return;
        const kind = o.userData?.slot?.kind || '';
        if (kind === 'eye' || kind === 'fx') return;
        const j = st.boneAt.get(o.parent);
        const l0 = o.position.clone();
        nodes.push({ o, j, l0, S: [st.J0[3 * j] + l0.x, st.J0[3 * j + 1] + l0.y, st.J0[3 * j + 2] + l0.z], r: underHead(j) ? head : body });
    });
    const key = [...[body.pos0, body.geo.index.array, head.pos0, head.geo.index.array].map(fixed), nodes.map(({ S, r }) => `${S} ${r === head}`).join()];
    let T = SOCKETS.get(key);
    if (!T) {
        T = [];
        for (const { S, r } of nodes) {
            if (due(1)) yield;
            const V = r.pos0, F = r.geo.index.array;

            let dv = Infinity;
            for (let t = 0; t < F.length; t++) {
                const a = 3 * F[t], d = (V[a] - S[0]) ** 2 + (V[a + 1] - S[1]) ** 2 + (V[a + 2] - S[2]) ** 2;
                if (d < dv) dv = d;
            }
            const reach = (Math.sqrt(dv) + 0.03) ** 2;
            let best = null;
            for (let t = 0; t < F.length; t += 3) {
                const a = 3 * F[t];
                if ((V[a] - S[0]) ** 2 + (V[a + 1] - S[1]) ** 2 + (V[a + 2] - S[2]) ** 2 > reach) continue;
                const hit = closestOnTriangle(S, V, a, 3 * F[t + 1], 3 * F[t + 2]);
                if (!best || hit.d2 < best.d2) best = { ...hit, v: [F[t], F[t + 1], F[t + 2]] };
            }
            T.push(best);
        }
        SOCKETS.set(key, T);
    }
    nodes.forEach(({ o, j, l0, r }, i) => { const best = T[i]; if (best) out.push({ node: o, j, l0, r, v: best.v, b: best.b, mm: Math.sqrt(best.d2) * 1000 }); });
    return out;
}

function closestOnTriangle(p, V, a, b, c) {
    const abx = V[b] - V[a], aby = V[b + 1] - V[a + 1], abz = V[b + 2] - V[a + 2];
    const acx = V[c] - V[a], acy = V[c + 1] - V[a + 1], acz = V[c + 2] - V[a + 2];
    const apx = p[0] - V[a], apy = p[1] - V[a + 1], apz = p[2] - V[a + 2];
    const d1 = abx * apx + aby * apy + abz * apz, d2 = acx * apx + acy * apy + acz * apz;
    let w;
    if (d1 <= 0 && d2 <= 0) w = [1, 0, 0];
    else {
        const bpx = p[0] - V[b], bpy = p[1] - V[b + 1], bpz = p[2] - V[b + 2];
        const d3 = abx * bpx + aby * bpy + abz * bpz, d4 = acx * bpx + acy * bpy + acz * bpz;
        if (d3 >= 0 && d4 <= d3) w = [0, 1, 0];
        else {
            const vc = d1 * d4 - d3 * d2;
            if (vc <= 0 && d1 >= 0 && d3 <= 0) { const v = d1 / (d1 - d3); w = [1 - v, v, 0]; } else {
                const cpx = p[0] - V[c], cpy = p[1] - V[c + 1], cpz = p[2] - V[c + 2];
                const d5 = abx * cpx + aby * cpy + abz * cpz, d6 = acx * cpx + acy * cpy + acz * cpz;
                if (d6 >= 0 && d5 <= d6) w = [0, 0, 1];
                else {
                    const vb = d5 * d2 - d1 * d6;
                    if (vb <= 0 && d2 >= 0 && d6 <= 0) { const u = d2 / (d2 - d6); w = [1 - u, 0, u]; } else {
                        const va = d3 * d6 - d5 * d4;
                        if (va <= 0 && (d4 - d3) >= 0 && (d5 - d6) >= 0) { const u = (d4 - d3) / ((d4 - d3) + (d5 - d6)); w = [0, 1 - u, u]; } else {
                            const den = 1 / (va + vb + vc), v = vb * den, u = vc * den;
                            w = [1 - v - u, v, u];
                        }
                    }
                }
            }
        }
    }
    const qx = w[0] * V[a] + w[1] * V[b] + w[2] * V[c] - p[0], qy = w[0] * V[a + 1] + w[1] * V[b + 1] + w[2] * V[c + 1] - p[1];
    const qz = w[0] * V[a + 2] + w[1] * V[b + 2] + w[2] * V[c + 2] - p[2];
    return { d2: qx * qx + qy * qy + qz * qz, b: w };
}
function writeSockets(st) {
    for (const s of st.sockets) {
        const P = s.r.pos.array, P0 = s.r.pos0;
        let dx = 0, dy = 0, dz = 0;
        for (let c = 0; c < 3; c++) { const v = 3 * s.v[c], w = s.b[c]; dx += w * (P[v] - P0[v]); dy += w * (P[v + 1] - P0[v + 1]); dz += w * (P[v + 2] - P0[v + 2]); }
        s.node.position.set(s.l0.x + dx - st.dJ[3 * s.j], s.l0.y + dy - st.dJ[3 * s.j + 1], s.l0.z + dz - st.dJ[3 * s.j + 2]);
    }
}

const ARM_CLEAR = 0.015, ARM_PRESS = 0.010;
function* armAbduction(st, P) {
    const sk = st.sk, body = st.recOf('skin_BODY'), g = body.geo;
    if (!st.armFit) {
        const si = g.attributes.skinIndex, sw = g.attributes.skinWeight;
        const jS = st.jointAt.get('upperarm_L'), jE = st.jointAt.get('lowerarm_L'), jC = st.jointAt.get('clavicle_L');
        if (jS === undefined || jE === undefined || jC === undefined) return null;
        const under = (root) => { const s = new Set(); sk.bones[root].traverse((o) => { if (st.boneAt.has(o)) s.add(st.boneAt.get(o)); }); return s; };
        const armJ = under(jC), lowJ = under(jE), ids = body.mesh.skeleton.bones.map((b) => st.boneAt.get(b) ?? -1);
        const key = [fixed(body.pos0), rawOf(si), rawOf(sw), ids.join(), [...armJ].join(), [...lowJ].join(), st.J0];
        st.armFit = ARMS.get(key);
        if (!st.armFit) {
            const lower = [], upper = [], trunk = [];
            for (let i = 0; i < body.n; i++) {
                let wa = 0, wl = 0, tot = 0;
                for (let c = 0; c < 4; c++) {
                    const w = sw.getComponent(i, c), j = ids[si.getComponent(i, c)];
                    tot += w;
                    if (armJ.has(j)) wa += w;
                    if (lowJ.has(j)) wl += w;
                }
                wa /= tot || 1; wl /= tot || 1;
                if (wl > 0.5) lower.push(i); else if (wa > 0.95) upper.push(i); else if (wa < 0.05 && body.pos0[3 * i] > 0) trunk.push(i);
            }
            for (const k of [1, 2, 6]) key[k] = key[k].slice();
            st.armFit = ARMS.set(key, { jS, jE, lower: Int32Array.from(lower), upper: Int32Array.from(upper), trunk: Int32Array.from(trunk), base: null });
        }
    }
    const F = st.armFit, J = P === body.pos0 ? st.J0 : st.J;
    const Sx = J[3 * F.jS], Sy = J[3 * F.jS + 1], Sz = J[3 * F.jS + 2];
    const Lu = Math.hypot(J[3 * F.jE] - Sx, J[3 * F.jE + 1] - Sy, J[3 * F.jE + 2] - Sz);

    const y0 = -0.05, nb = 260, X = new Float64Array(nb).fill(-Infinity);
    for (const i of F.trunk) {
        if (Math.abs(P[3 * i + 2] - Sz) > 0.12) continue;
        const b = Math.floor((P[3 * i + 1] - y0) * 100);
        if (b >= 0 && b < nb && P[3 * i] > X[b]) X[b] = P[3 * i];
    }
    const solve = function* (ids, from, target) {
        if (due(1)) yield;
        const pts = [];
        for (const i of ids) { const dx = P[3 * i] - Sx; if (dx > from) pts.push(dx, P[3 * i + 1] - Sy); }
        const clear = (a) => {
            const s = Math.sin(a), c = Math.cos(a);
            let m = Infinity;
            for (let k = 0; k < pts.length; k += 2) {
                const x = Sx + pts[k] * s + pts[k + 1] * c, y = Sy - pts[k] * c + pts[k + 1] * s;
                const b = Math.floor((y - y0) * 100);
                if (b < 1 || b >= nb - 1) continue;
                const xb = Math.max(X[b - 1], X[b], X[b + 1]);
                if (xb > -Infinity && x - xb < m) m = x - xb;
            }
            return m;
        };
        let lo = 0.0, hi = 0.9;
        if (clear(lo) >= target) return 0.0;
        if (clear(hi) < target) return hi;
        for (let i = 0; i < 30; i++) { if (due()) yield; const mid = 0.5 * (lo + hi); if (clear(mid) < target) lo = mid; else hi = mid; }
        return hi;
    };
    return Math.max(yield* solve(F.lower, -Infinity, ARM_CLEAR), yield* solve(F.upper, 0.4 * Lu, -ARM_PRESS));
}
function* armOpenFor(st, bev) {
    if (!bev) return { deg: st.armOpen0, d: 0 };
    const body = st.recOf('skin_BODY');
    if (st.armFit?.base == null) { const a0 = yield* armAbduction(st, body.pos0); if (a0 == null) return { deg: st.armOpen0, d: 0 }; st.armFit.base = a0; }
    const a = yield* armAbduction(st, body.pos.array);
    const d = (a - st.armFit.base) * 180 / Math.PI;
    return { deg: clampN(st.armOpen0 + d, 0, 30), d };
}

function legRatio(st) {
    const len = (J, s) => {
        const a = st.jointAt.get(`thigh_${s}`), b = st.jointAt.get(`calf_${s}`), c = st.jointAt.get(`foot_${s}`);
        if (a === undefined || b === undefined || c === undefined) return null;
        return Math.hypot(J[3 * a] - J[3 * b], J[3 * a + 1] - J[3 * b + 1], J[3 * a + 2] - J[3 * b + 2])
            + Math.hypot(J[3 * b] - J[3 * c], J[3 * b + 1] - J[3 * c + 1], J[3 * b + 2] - J[3 * c + 2]);
    };
    const l0 = len(st.J0, 'L'), l1 = len(st.J, 'L');
    return l0 && l1 ? l1 / l0 : 1;
}

function restExtent(st) {
    let lo = Infinity, hi = -Infinity;
    const scan = (A) => { for (let i = 1; i < A.length; i += 3) { if (A[i] < lo) lo = A[i]; if (A[i] > hi) hi = A[i]; } };
    for (const nm of SKIN_NAMES) { const r = st.recOf(nm); if (r) scan(r.pos.array); }
    for (const [nm, m] of st.meshes) if (nm.startsWith('garment_') && !m.userData.sewn && isPlain(m.geometry.attributes.position)) scan(m.geometry.attributes.position.array);
    return { lo, hi };
}

function refreshController(st, open) {
    const api = st.api, ctrl = api.controller, cc = ctrl?.charCtrl;
    if (!ctrl || !cc) return null;
    const out = {};

    if (!st.ctrl0) st.ctrl0 = { flat: cc._flatSpeed, nativeWalk: cc._nativeWalkSpeed, run: cc._runSpeed, nativeRun: cc._nativeRunSpeed };
    const c0 = st.ctrl0, r = legRatio(st), own = st.ctx.opts?.walkSpeed != null;
    if (Number.isFinite(c0.nativeWalk)) cc._nativeWalkSpeed = c0.nativeWalk * r;
    if (Number.isFinite(c0.nativeRun)) cc._nativeRunSpeed = c0.nativeRun * r;
    if (!own && Number.isFinite(c0.flat)) { cc._flatSpeed = c0.flat * Math.sqrt(r); ctrl.walkSpeed = cc._flatSpeed; }
    if (Number.isFinite(c0.run)) { cc._runSpeed = c0.run * Math.sqrt(r); ctrl.runSpeed = cc._runSpeed; }
    out.leg_ratio = r; out.walk = cc._flatSpeed; out.native_walk = cc._nativeWalkSpeed;

    const ext = restExtent(st), was = st.ext || ext;
    const foot0 = cc.vrmFootY, top0 = cc.vrmFootY + cc.vrmHeight;
    const footY = foot0 + (ext.lo - was.lo), top = top0 + (ext.hi - was.hi);
    const jp = st.jointAt.get('pelvis');
    const hipY = st.J[3 * jp + 1] - footY, halfH = (top - footY - hipY) / 2;
    const rise = (hipY + halfH) - (cc.hipY + cc.halfHeight);
    cc.vrmFootY = footY; cc.vrmHeight = top - footY; cc.hipY = hipY; cc.halfHeight = halfH;
    try {
        if (typeof cc.collider.setHalfHeight === 'function') cc.collider.setHalfHeight(halfH);
        else {
            const old = cc.collider;
            cc.collider = cc.world.createCollider(cc.RAPIER.ColliderDesc.cylinder(halfH, cc.radius), cc.body);
            cc.world.removeCollider(old, false);
            if (cc._legIK) cc._legIK.collider = cc.collider;
        }
    } catch (e) { out.collider = e.message; }
    const tr = cc.body.translation();
    cc.body.setTranslation({ x: tr.x, y: tr.y + rise, z: tr.z }, true);
    if (cc._bodyYTarget != null) cc._bodyYTarget += rise;
    out.hipY = hipY; out.halfHeight = halfH; out.footY = footY;

    const ik = cc._legIK;
    if (ik) {
        const d = (a, b) => Math.hypot(st.J[3 * a] - st.J[3 * b], st.J[3 * a + 1] - st.J[3 * b + 1], st.J[3 * a + 2] - st.J[3 * b + 2]);
        ik.m_MeshHeightOffset = footY;
        for (const [s, limb] of [['L', ik.m_LeftLeg], ['R', ik.m_RightLeg]]) {
            const a = st.jointAt.get(`thigh_${s}`), b = st.jointAt.get(`calf_${s}`), c = st.jointAt.get(`foot_${s}`), e = st.jointAt.get(`ball_${s}`);
            if (!limb || a === undefined || b === undefined || c === undefined) continue;
            limb.UpperLength = d(a, b); limb.LowerLength = d(b, c);
            limb.ExtraLength = limb.ExtraBone && e !== undefined ? d(c, e) : 0;
            limb.Length = limb.UpperLength + limb.LowerLength + limb.ExtraLength;
            limb.UpperLengthSquared = limb.UpperLength ** 2; limb.LowerLengthSquared = limb.LowerLength ** 2;
            limb.CosineRuleNumeratorPart = limb.UpperLengthSquared + limb.LowerLengthSquared;
            limb.CosineRuleDenominator = 2 * limb.UpperLength * limb.LowerLength;
            limb.distanceFromMesh = st.J[3 * c + 1] - footY;
        }
    }

    st.ctx.vrm.scene.userData.stancePlant?.rebind?.();

    const jh = st.jointAt.get('pelvis'), hy0 = st.hipsY ?? st.J0[3 * jh + 1], hy = st.J[3 * jh + 1], mixer = cc._mixer;
    if (mixer && Math.abs(hy / hy0 - 1) > 1e-12) {
        const done = new Set();
        for (const a of mixer._actions || []) {
            for (const tk of a?.getClip?.()?.tracks || []) {
                if (done.has(tk) || !tk.name.endsWith('.position')) continue;
                done.add(tk);
                for (let i = 0; i < tk.values.length; i++) tk.values[i] *= hy / hy0;
            }
        }
        for (const pm of mixer._bindings || []) if (pm?.binding?.parsedPath?.propertyName === 'position') pm.saveOriginalState();
        out.clip_tracks = done.size; out.hips_ratio = hy / hy0;
    }
    st.ext = ext; st.hipsY = hy;
    return out;
}

function setArmOpen(st, deg) {
    const h = st.ctx.human;
    if (h?.arms && 'arm_open_deg' in h.arms) h.arms.arm_open_deg = deg; else if (h?.gait) h.gait.arm_open_deg = deg;
    st.ctx.vrm.scene.userData.armDrivers?.setOpenDeg?.(deg);
}

export const agesIn = (word, deep = 0) => (word === null || typeof word !== 'object' || deep > 5 ? [] : [word.age, ...[word.body, word.face, word.skin, ...(Array.isArray(word.blend?.with) ? word.blend.with : [])].flatMap((w) => agesIn(w, deep + 1))]);
export function adultsOnly(...ages) {
    for (const a of ages) if (a != null && Number(a) < 18) throw new Error(`[Bestiary] age ${a}: this figure is an adult's, 18 and over; people under 18 are the dressed young figure (human_young.js)`);
}

export const setIdentity = (api, ctx, id, o) => whole(identitySteps(api, ctx, id, o));

export function* identitySteps(api, ctx, id = {}, o = {}) {
    adultsOnly(...agesIn(id));
    const now = () => performance.now();
    const t0 = now();
    let st = api._identity;
    if (!st) {
        st = api._identity = makeState(api, ctx);
        Object.defineProperty(api, 'identity', { get: () => st.info, configurable: true });
        if (!st.pinned) {

            const msg = 'identity: this person was made WITHOUT body / face options, so the skin\'s procedural detail (moles, mottle, pores) is not pinned: it stays in space, not on the skin, when the shape changes. Make a person that will change with body: {} (create() pins the skin before its materials are made)';
            console.warn(`[Bestiary] human ${msg}`);
            if (Array.isArray(api.report)) api.report.push(msg);
        }

        const start0 = api._start;
        api._start = function* (so) {
            const had = !!api.controller;
            const r = yield* start0(so);
            if (due(3)) yield;
            if (!had && api.controller) { st.ext = restExtent(st); st.hipsY = st.J[3 * st.jointAt.get('pelvis') + 1]; st.walk = refreshController(st); }
            return r;
        };
        api.start = (so) => whole(api._start(so));

        const update0 = api.update;
        api.update = (t) => { st.clock = t; if (st.blinkDue) settleBlink(st, t); return update0.call(api, t); };
    }
    if (due(1)) yield;
    if (!solverTried) yield faceSolver();
    const asked = mergeIdentity(st.cur, id), want = mixed(asked);
    if (due(Infinity)) yield* basesSteps(st.sex, !!want.face || (!!FACE_SOLVER?.coupling && Object.keys(want.body).length > 0));
    const ms = {};

    const bodyKey = JSON.stringify([...BODY_KEYS.filter((k) => k in want.body).map((k) => [k, +want.body[k]]), mixOf(want.body.mix)]);
    let bev = st.bodyEv, fev = st.faceEv, t = now();
    const bodyChanged = bodyKey !== st.bodyKey;
    if (bodyChanged) {
        bev = yield* evalBody(st, want.body);
    }
    ms.body = now() - t; t = now();
    if (due(4)) yield;
    const face = resolveFace(st, want, bev);
    st.teethNow = teethOf(want.face?.teeth); if (st.teethNow) face.key += `:t${JSON.stringify(st.teethNow)}`;
    if (due(1)) yield;
    const faceChanged = face.key !== st.faceKey;
    if (faceChanged) fev = yield* evalFace(st, face);
    ms.face = now() - t; t = now();
    if (st.bodyOk === undefined) {

        try { const B = bodyBasis(st.sex); st.bodyOk = st.meshes.get('skin_BODY')?.geometry.attributes.position.count === B.J.meshes[0].count; } catch (_) { st.bodyOk = false; }
    }

    api.over?.lift();
    if (!st.coats) st.coats = yield* makeCoats(st);
    skinSources(st);
    if (!st.sockets) st.sockets = yield* makeSockets(st);
    if (due(1)) yield;
    if (!st.garments) st.garments = bev && st.bodyOk ? makeGarments(st) : null;
    if (api.controller && !st.ext) { st.ext = restExtent(st); st.hipsY = st.J[3 * st.jointAt.get('pelvis') + 1]; }
    ms.bind = now() - t; t = now();

    tooLate()();
    st.bodyKey = st.faceKey = '';
    if (bodyChanged) { const fold = st.meshes.get('skin_BODY')?.material?.userData?.chestFold; if (fold) fold.value = bev?.info?.chestLess || 0; }
    resetNasalRim(st);
    st.neck = st.bodyOk ? both(neckMove(st.sex, want.face, want.body, bev?.info || null), larynxMove(st.sex, larynxOf(st.sex, mixOf(want.body.mix), want.body))) : null;
    st.hand = st.bodyOk ? handMove(st.sex, want.face, want.body, bev?.info || null) : null;
    st.neckEase = st.bodyOk ? Math.min(1, Math.max(0, ((want.face?.age ?? want.body?.age ?? 0) - 40) / 10)) : 0;
    yield* writePositions(st, bev, fev);
    if (due(1)) yield;
    fitCheek369(st,want,bev,fev);
    if (st.garments) writeGarments(st, bev);
    ms.write = now() - t; t = now();
    if (bev || fev || st.ends || st.carrier) {
        if (due(2)) yield;
        if (!st.carrier) st.carrier = yield* makeCarrier(st);
        if (due(1)) yield;
        yield* st.carrier.steps(!!(bev || fev || st.ends), flatFront(st.sex, bev));
        if (fev) dryReturn(st.recOf('skin_HEAD'));
    }
    if (due(1)) yield;
    writeLining(st, fev);

    if (fev) {
        const head = st.recOf('skin_HEAD');
        const bindings = RING_CORNER[head.n] || null;
        if (!bindings) throw Error('Unrecognized head topology in eye corner study');
        for (const [side,pairs] of Object.entries(bindings)) {
            const ring = st.recOf('eyering_'+side);
            if (!ring || ring.n !== 200) throw Error('Unrecognized ring layout');
            const band=ring.geo.attributes._ring;
            for (const [dst,src] of pairs) {

                const tissue=band.getZ(dst-2);
                band.setZ(dst-1,tissue*.97);
                band.setZ(dst,tissue*.91);
                band.needsUpdate=true;
                for (const key of ['position','skinIndex','skinWeight']) {
                    const a=ring.geo.attributes[key], b=head.geo.attributes[key];
                    if (a.itemSize!==b.itemSize || a.normalized!==b.normalized || a.array.constructor!==b.array.constructor)
                        throw Error('Mismatched attributes '+key);
                    a.copyAt(dst,b,src);

                    if(key==='position') {
                        const sign=side==='L'?1:-1;
                        a.setX(dst,a.getX(dst)+sign*0.00042);
                        a.setY(dst,a.getY(dst)-0.00028);
                    }
                    a.needsUpdate=true;
                }
            }
        }
    }
    roundNasalRim(st,fev);
    if (st.bodyOk) roundEnds(st.recOf('skin_BODY').mesh, st.ends ? st.sex : null);
    api._nails?.follow();

    if (api.clothes) { if (due(6)) yield; api.clothes.follow(); }
    ms.normals = now() - t; t = now();
    { const data = st.ctx.vrm.scene.userData, sides = movesOf(want.face); if (sides || data.sides) data.sides = sides; }

    writeSkeleton(st, bev, fev);
    ms.skeleton = now() - t; t = now();
    if (faceChanged || bodyChanged || !st.rimMorph) {

        st.faceEv = fev;
        blinkKeys(st, fev);
        gazeKeys(st, fev);
        if (!api.controller || o.settle) yield* blinkTargets(st, fev); else st.blinkDue = { at: st.clock ?? 0 };
    } else if (o.settle && st.blinkDue) yield* blinkTargets(st, st.faceEv);

    else if (!st.blinkDue && st.rimMorph) { const skin = st.recOf('skin_HEAD'); keepInside(st, skin); fitSpeechLining(st, skin); mouthSeam191(st); }
    ms.blink = now() - t; t = now();

    st.moveTick = (st.moveTick || 0) + 1;
    if (due(1)) yield;
    yield* seatWet(st);
    yield* writeCoats(st, bev, fev);
    for (const r of st.coats || []) { if (due(1)) yield; r.geo.userData.lashLever?.(); }
    for(const r of st.coats||[]){
        if (due(1)) yield;
        yield* seatLowerLashes(st,r);
        if (r.drySteps) yield* r.drySteps();
    }

    const solids = yield* writeColliders(st, bev, fev), cagePose = yield* springPose(st, bev, fev);
    if (solids && cagePose) solids.push(`cages: ${cagePose}`);
    if (due(3)) yield;
    api.over?.again();
    if (due(1)) yield;
    writeSockets(st);
    ctx.vrm.scene.traverse((o) => { if (o.isSkinnedMesh) { o.boundingBox = null; o.boundingSphere = null; } });
    ms.riders = now() - t; t = now();

    if (due(2)) yield;
    const open = bodyChanged ? yield* armOpenFor(st, bev) : (st.open || { deg: st.armOpen0, d: 0 });
    if (due(1)) yield;
    if (bodyChanged) setArmOpen(st, open.deg);
    st.open = open;
    const rig = api.controller ? refreshController(st) : null;
    ms.rig = now() - t;
    st.cur = asked; st.bodyKey = bodyKey; st.faceKey = face.key; st.bodyEv = bev; st.faceEv = fev;
    ms.total = now() - t0;

    st.info = { body: { ...asked.body }, face: want.face ? { ...want.face, coeffs: want.face.coeffs ? `${want.face.coeffs.length} coefficients` : undefined } : null,
        stature_mm: bev ? bev.info.stature_mm_body : null, kg: bev ? bev.info.kg : null, bmi: bev ? bev.info.bmi : null,
        clamped: bev ? bev.info.clamped : false, ignored: bev ? bev.info.ignored : [], pinned: st.pinned,
        named: bev?.info.named || null, measures: bev?.info.measures || null,
        model: bev ? { P: bev.P, regional: bev.regional, ...bev.info } : null,
        faceNote: fev ? fev.note : '', guardsFailed: fev ? fev.guardsFailed : [], blink_deg: fev ? fev.blink : null,
        eye: fev ? fev.eye : null,
        blink_textures: st.blinkInfo || null, arm_open_deg: open.deg, leg_ratio: legRatio(st), rig, ms,
        coats: st.coats.map((c) => `${c.part}: ${c.how}`), hairSolids: solids, sockets: st.sockets.length,
        garments: (st.garments || []).map((g) => `${g.name}: ${g.r.n} vertices on the skin's move${g.far ? ` (${g.far} found no skin within 20 cm: left where they are)` : ''}`).concat((api.clothes?.meshes || []).map((m) => `${m.name}: ${m.geometry.attributes.position.count} vertices on the skin's move`)) };
    if (asked.mix != null) { st.info.mix = asked.mix; if (st.info.face && asked.face?.mix == null) delete st.info.face.mix; }
    return st.info;
}

export function pinSkin(vscene) {
    const THREE = globalThis.THREE;
    const done = [];
    vscene.traverse((o) => {
        const g = o.isMesh ? o.geometry : null;
        if (!g || o.material?.userData?.bestiary !== 'human_skin' || g.attributes._restbase || !isPlain(g.attributes.position)) return;
        const pos = g.attributes.position, n = pos.count;
        const mate = ['_lidfold', '_lip'].map((k) => [k, g.attributes[k]]).find(([, a]) => a && !a.isInterleavedBufferAttribute && a.array instanceof Float32Array);
        if (mate) {
            const [name, a] = mate, k = a.itemSize, buf = new Float32Array(n * (k + 3));
            for (let i = 0; i < n; i++) {
                for (let c = 0; c < k; c++) buf[i * (k + 3) + c] = a.array[i * k + c];
                buf[i * (k + 3) + k] = pos.array[3 * i]; buf[i * (k + 3) + k + 1] = pos.array[3 * i + 1]; buf[i * (k + 3) + k + 2] = pos.array[3 * i + 2];
            }
            const ib = new THREE.InterleavedBuffer(buf, k + 3);
            g.setAttribute(name, new THREE.InterleavedBufferAttribute(ib, k, 0));
            g.setAttribute('_restbase', new THREE.InterleavedBufferAttribute(ib, 3, k));
            done.push(`${o.name} (with ${name})`);
        } else {
            g.setAttribute('_restbase', new THREE.BufferAttribute(Float32Array.from(pos.array), 3));
            done.push(o.name);
        }
    });
    return done;
}

const collars683=[{"teeth":{"rest":1178738624,"index":4107630988,"step":[1,-2,4,-151,5,-3871,6,-2452,7,-5275,8,-2564,10,-6102,11,-2578,12,-79,16,-459,20,-2817,21,-2938,26,-1764,27,-3683,32,-2995,34,-2443,35,-24,36,-2880,38,-2842,39,-857,40,-2635,44,-4,45,-2106,46,-5434,47,-2225,48,-5887,49,-9627,50,-8158,51,-7577,52,-4767,53,-3458,54,-3258,55,-7444,56,-5793,57,-2043,58,-10730,59,-9171,60,-9650,61,-12564,62,-8079,63,-11181,64,-9766,65,-5344,66,-6997,67,-3634,68,-2687,69,-1197,70,-3680,71,-11499,72,-13156,73,-9252,74,-6662,75,-5972,76,-8856,77,-5468,78,-4752,79,-2947,80,-3905,82,-25,83,-1926,84,-1497,85,-3477,86,-640,87,-5784,88,-4289,89,-277,95,-3100,97,-2039,99,-547,100,-2844,107,-2776,108,-2587,109,-4363,116,-1550,117,-6516,118,-4399,119,-5278,120,-509,121,-393,122,-886,125,-2621,127,-3047,128,-5296,130,-3475,131,-7183,132,-7920,133,-4995,134,-8640,135,-5967,136,-3079,137,-6491,138,-4257,139,-5908,140,-5879,141,-3710,142,-2634,144,-1587,152,-2685,154,-2935,156,-8014,157,-7466,158,-10781,159,-11468,160,-6532,161,-10245,162,-2814,163,-6920,164,-8820,165,-10623,168,-1425,169,-5184,170,-2077,171,-6636,172,-7488,173,-3307,174,-8657,175,-7583,176,-6873,178,-3593,179,-4277,180,-1881,181,-921,183,-6254,184,-2704,185,-1124,186,-2732,187,-1260,191,-4062,192,-5755,193,-2767,194,-518,196,-1120,202,-523,203,-5042,204,-3527,205,-6417,210,-3570,211,-5274,212,-10995,213,-8410,214,-3936,217,-262,218,-2339,219,-1044,220,-2474,223,-3843,224,-1632,225,-1753,226,-4550,227,-6188,228,-1012,230,-95,232,-9949,233,-7398,234,-7760,235,-5730,236,-9794,237,-9003,238,-6332,239,-6554,240,-10941,241,-9702,242,-9133,243,-7157,244,-10127,245,-12660,246,-7783,247,-6371,248,-5001,249,-6184,250,-7763,251,-5621,252,-3742,258,-728,259,-145,260,-1629,263,-4788,264,-5470,265,-9174,266,-9695,267,-3526,269,-6,270,-1077,271,-3911,272,-1745,274,-2436,275,-7920,276,-3478,277,-6361,279,-2826,280,-2826,281,-2826,282,-6141,283,-10008,284,-10613,285,-6239,286,-10833,287,-5396,288,-13573,289,-5844,290,-489,291,-626,292,-2826,293,-2826,295,-1763,296,-5739,299,-2119,300,-2860,301,-3496,302,-3740,303,-931,304,-1382,306,-2577,319,-3683,320,-1764,321,-2995,322,-4995,323,-7183,324,-7577,325,-8640,326,-2225,327,-5887,328,-3728,329,-7056,330,-9780,331,-9627,332,-9066,333,-6474,334,-12352,335,-1626,336,-5257,337,-3979,338,-4480,339,-4480,343,-4064,345,-2825,346,-1908,348,-893,349,-2624,352,-2091,359,-4766,360,-2945,361,-7390,362,-2517,363,-1648,365,-2872,366,-6411,367,-2887,368,-5807,369,-7461,370,-11962,371,-10075,372,-5412,373,-7125,374,-3554,375,-8324,376,-11426,380,-2206,381,-5528,382,-3712,383,-3712,384,-3712,386,-3712,387,-6217,388,-9101,389,-4149,397,-2585,398,-1580,400,-2152,401,-6193,402,-7285,403,-7912,404,-11098,405,-9048,406,-7314,407,-11303,408,-12251,409,-9949,410,-6480,412,-3344,413,-5000,414,-1728,415,-2782,416,-620,417,-3411,419,-27,423,-2223,424,-6235,425,-8021,426,-7158,427,-4816,428,-4264,431,-4563,432,-2388,433,-374,434,-1692,435,-5020,436,-6996,437,-8354,438,-5718,439,-5169,440,-2942,441,-6908,442,-7644,443,-9399,444,-3475,445,-32,447,-1177,450,-5919,451,-407,466,-1066,467,-2311,468,-4086,470,-4399,471,-8727,472,-8123,473,-4462,474,-4618,475,-8175,476,-1877,477,-698,478,-10210,479,-5241,480,-8777,483,-3517,484,-7006,485,-6273,486,-4795,487,-5066,488,-1585,489,-2000,490,-3271,494,-326,495,-436,498,-971,500,-1231,501,-2580,504,-11,505,-2249,506,-2029,507,-7241,508,-6078,509,-5606,510,-4033,511,-8984,512,-11849,513,-10617,514,-11089,515,-12511,516,-11628,517,-5456,519,-4951,520,-1201,521,-7627,522,-6913,523,-2698,526,-1618,527,-965,528,-2298,529,-5335,530,-10228,535,-3471,536,-2642,537,-4733,538,-8333,539,-8453,540,-5998,541,-4434,542,-9530,543,-12084,544,-11345,545,-13712,546,-6858,547,-3288,548,-14,549,-757,550,-3578,553,-66,554,-66,561,-4233,562,-10140,563,-5498,564,-764,565,-6155,566,-10710,567,-13034,568,-9538,569,-10565,570,-6968,571,-13147,572,-3785,573,-2777,575,-7787,576,-3414,577,-6137,578,-3467,579,-6630,580,-3092,581,-2073,584,-1242,585,-3564,586,-4993,588,-782,591,-3526,592,-5430,593,-3590,594,-5162,595,-9077,596,-8159,597,-9439,598,-7338,600,-4480,601,-1208,602,-3069,603,-5805,604,-9193,605,-6840,606,-9999,607,-6067,608,-3005,609,-3448,615,-2987,616,-12564,617,-7762,618,-4875,619,-752,628,-5938,629,-9638,630,-13638,631,-11975,632,-10657,633,-12423,634,-9033,635,-11615,636,-8303,637,-5959,638,-9294,639,-8081,640,-5368,641,-6271,642,-9833,643,-10410,644,-2135,649,-605,653,-3274,654,-2832,655,-4954,656,-5858,657,-689,658,-4207,675,-205,676,-1793,682,-3599,683,-3599,684,-815,685,-3599,686,-3599,687,-2564,688,-6469,689,-6121,690,-4937,691,-9936,692,-10554,693,-2913,694,-6258,695,-8097,696,-10747,697,-10243,698,-2266,706,-3750,707,-7650,708,-7125,709,-10579,710,-7888,711,-9991,712,-12758,714,-3124,715,-2863,716,-66,719,-4042,720,-9133,722,-2587,723,-4149,724,-5432,725,-1278,726,-7308,727,-7989,729,-2354,730,-3454,733,-2682,734,-577,736,-1238,754,-13856,755,-11660,756,-12214,757,-11693,758,-16157,759,-14495,760,-10210,761,-12930,762,-11813,764,-2790,765,-408,766,-5834,769,-144,770,-2124,776,-1583,777,-2599,778,-4494,780,-4709,781,-6157,782,-1197,783,-4181,785,-963,790,-1344,791,-4147,792,-5712,793,-4729,794,-9496,796,-13400,797,-9226,798,-9978,799,-7008,800,-7614,801,-6221,802,-3593,803,-5486,804,-8962,805,-7273,806,-6536,807,-2573,808,-3723,809,-3471,810,-670,811,-765,818,-619,819,-2896,821,-406,822,-4947,823,-4397,826,-921,827,-921,828,-1791,831,-2298,832,-3778,833,-6182,834,-4570,835,-2744,836,-3598,837,-2159,838,-854,839,-1596,848,-5361,849,-1002,850,-2543,851,-1526,852,-6818,853,-6544,854,-5063,855,-7405,856,-10012,857,-8974,858,-4836,859,-6622,860,-3123,861,-10808,862,-11375,863,-8632,864,-7948,865,-10345,871,-93,872,-2633,874,-7464,875,-6627,876,-5096,877,-6553,878,-1979,879,-3811,884,-1400,887,-1372,888,-3,893,-2906,894,-3670,897,-4579,898,-3630,899,-7221,900,-7807,901,-1346,902,-7357,903,-11920,904,-10429,905,-6293,906,-11910,907,-6853,908,-12066,909,-11751,910,-14758,911,-11855,912,-14389,913,-10922,914,-10902,919,-1229,920,-1828,921,-103,922,-3786,925,-9084,926,-5092,936,4286,937,1436,938,3996,939,6896,940,3757,941,1610,942,902,943,1993,944,5400,945,3062,956,957,957,957,959,957,960,957,961,957,962,1883,963,1883,964,1883,965,421,966,1883,967,2564,968,5931,969,3343,970,2091,971,2542,986,2635,987,1618,988,4092,989,3753,990,5802,991,2545,992,2404,994,2211,996,2601,997,5653,998,8661,999,5409,1000,427,1003,724,1004,4514,1005,6218,1006,2694,1007,3848,1008,2161,1009,269,1011,1298,1021,1400,1022,3511,1023,2439,1026,1986,1027,1545,1028,5232,1029,5122,1030,7367,1031,8566,1032,5904,1033,7235,1034,11888,1035,11792,1036,10232,1037,8313,1038,7226,1039,9619,1040,4707,1041,5711,1042,8967,1043,7074,1044,11079,1045,10077,1046,10019,1047,7351,1048,8536,1049,5660,1050,4800,1051,8113,1052,5774,1053,3139,1054,1883,1055,1883,1056,1883,1057,569,1058,3503,1059,632,1060,3753,1061,2251,1062,6985,1063,6401,1064,7873,1079,921,1080,204,1081,2409,1084,3507,1085,3484,1086,5594,1087,7740,1088,8171,1089,11979,1092,2967,1093,2967,1110,2242,1111,3249,1112,1770,1113,3249,1114,3249,1115,5439,1116,8751,1117,9018,1118,8293,1119,10766,1120,9136,1121,9287,1122,12380,1123,7898,1124,11717,1125,7225,1126,4030,1127,784,1128,3494,1129,3932,1130,2978,1131,1607,1132,2637,1133,6102,1134,8713,1135,10633,1136,11944,1137,9118,1138,6082,1139,12192,1140,9992,1141,8870,1142,7588,1143,6037,1144,7515,1145,4882,1146,2854,1147,109,1158,2581,1160,2679,1161,2239,1162,5681,1163,2629,1165,16,1166,4997,1167,8249,1168,5210,1169,4407,1170,4283,1171,2503,1172,2839,1173,6277,1174,3615,1175,3601,1176,1141,1177,1974,1183,2324,1184,584,1185,955,1186,2910,1188,350,1206,4,1207,1468,1208,2765,1209,1691,1214,318,1225,878,1226,3836,1227,3438,1228,6339,1229,3200,1230,1946,1231,5353,1232,712,1235,2119,1237,2621,1259,466,1260,4230,1261,3899,1262,5129,1263,1548,1267,2716,1268,2508,1269,6654,1270,5071,1271,2730,1272,2730,1273,1473,1274,3091,1275,3249,1276,1084,1278,2078,1279,2799,1280,6495,1281,4320,1282,7520,1283,5052,1284,5930,1285,7791,1286,4988,1287,6727,1288,4436,1289,6176,1290,3957,1291,7347,1292,9456,1293,9307,1294,8785,1295,1751,1296,4185,1297,3329,1298,512,1307,1345,1308,2730,1311,3392,1312,3354,1313,6363,1314,9081,1315,7574,1317,2666,1318,3084,1319,1962,1320,6661,1322,5433,1323,10339,1324,6222,1325,7801,1326,5473,1327,7725,1328,4478,1329,2987,1330,5837,1331,6071,1332,4278,1333,1787,1334,2780,1335,2755,1336,3697,1337,2422,1338,3090,1339,3011,1340,3309,1341,6369,1342,7598,1343,8174,1344,4230,1345,7504,1346,3172,1350,2852,1351,2172,1352,477,1353,2991,1354,339,1355,2445,1356,4157,1357,5682,1358,3837,1359,4985,1360,954,1361,954,1362,954,1364,788,1365,3440,1368,2117,1369,4250,1370,2854,1371,5348,1372,2988,1373,347,1374,3038,1377,3600,1378,1716,1380,5,1381,1636,1382,1443,1383,3236,1384,1331,1385,1623,1386,1045,1391,1960,1392,6534,1393,10060,1394,12782,1395,14832,1396,14220,1397,12249,1398,12766,1399,8592,1400,10555,1401,12037,1402,15683,1403,17775,1404,14392,1405,16216,1406,15674,1407,12033,1408,10474,1409,4735,1410,6753,1411,8211,1412,11117,1413,4926,1414,8619,1415,1897,1417,13314,1418,11056,1419,3411,1420,256,1421,3329,1422,4942,1423,5225,1424,2227,1425,5227,1426,7755,1427,7492,1428,9788,1429,11778,1430,10320,1431,7732,1432,8016,1433,11925,1434,18,1436,2393,1437,3013,1438,1876,1439,3692,1446,1719,1447,9,1448,1979,1449,337,1450,1432,1454,3439,1457,37,1458,3440,1459,2432,1460,3357,1461,6005,1462,3159,1463,1948,1464,3872,1465,3463,1466,453,1467,3696,1471,1189,1474,4050,1475,99,1476,8320,1477,6337,1478,2690,1479,5801,1480,4087,1483,3605,1484,1722,1485,3433,1486,1802,1487,5,1488,3236,1489,1443,1490,1418,1493,1231,1494,1001,1495,1247,1496,2488,1497,1305,1498,1341,1499,417,1500,3059,1502,4430,1503,4430,1504,4430,1505,4431,1506,4339,1507,7278,1508,7401,1509,11158,1510,9799,1511,8404,1512,3557,1513,3811,1514,3811,1515,455,1516,466,1518,2967,1519,2967,1520,1564,1521,2967,1522,5503,1523,5918,1524,9979,1525,14843,1526,10971,1527,10597,1528,10008,1529,12241,1530,14872,1531,11871,1532,7897,1533,11293,1534,6612,1535,6673,1536,3479,1537,3339,1538,5896,1539,2488,1542,3280,1543,1783,1544,3031,1545,6294,1546,3922,1547,2142,1548,2967,1549,2967,1551,2099,1552,995,1557,2748,1558,64,1559,2229,1560,1313,1561,4998,1562,3451,1563,842,1569,1878,1570,2066,1571,2734,1572,4725,1573,7874,1574,6008,1575,2985,1577,1414,1578,288,1580,3329,1581,1790,1582,3318,1584,1205,1586,1185,1587,3475,1588,6569,1589,5709,1590,3865,1591,3811,1592,4431,1593,1988,1594,5087,1595,3294,1596,3040,1597,5890,1598,6827,1599,8226,1600,6614,1601,5944,1602,7632,1603,8830,1604,8408,1605,9039,1606,7071,1607,5751,1608,5697,1609,3650,1610,4530,1611,5918,1612,3580,1613,34,1615,4183,1616,4426,1617,1253,1618,1289,1619,2586,1633,3215,1639,1897,1640,3065,1641,4417,1642,6391,1643,10080,1644,5526,1645,7762,1646,6386,1647,7666,1648,11508,1649,13163,1650,9517,1651,8607,1652,10795,1653,12596,1654,8536,1655,8955,1656,3675,1657,1657,1660,754,1661,3330,1662,8090,1663,6057,1664,4381,1665,7908,1666,5520,1667,9704,1668,11754,1669,14698,1670,14009,1671,12014,1672,9071,1673,10043,1674,10560,1675,86,1679,994,1681,2328,1682,5748,1683,6157,1684,5020,1685,1390,1686,3429,1687,3697,1688,2616,1689,2140,1693,1120,1694,2727,1695,6666,1696,5061,1697,8484,1698,1611,1699,35,1700,4559,1701,11592,1702,9744,1703,9284,1704,7497,1705,9917,1706,5992,1707,6735,1708,4850,1709,3794,1710,7147,1711,7663,1712,4272,1713,7036,1714,4430,1716,4266,1717,8667,1718,4434,1719,6337,1720,1231,1721,1001,1722,909,1723,267,1725,1421,1726,2609,1727,2540,1728,32,1729,2292,1730,618,1740,2292,1741,2292,1742,1002,1743,2032,1744,204,1747,1174,1748,2405,1749,1732,1752,3079,1753,2646,1754,5977,1755,4225,1756,6990,1757,6672,1758,9091,1759,13065,1760,15108,1761,10659,1762,10396,1763,6273,1764,8956,1765,10791,1766,7991,1767,4759,1768,12468,1769,10758,1770,7816,1771,6283,1772,3747,1773,4624,1774,3911,1775,1159,1781,5,1783,3747,1784,3747,1785,3747,1786,3747,1787,3747,1788,3747,1791,4652,1792,1862,1793,4081,1794,2868,1795,6319,1796,4961,1797,6112,1798,3190,1799,1257,1800,1704,1801,3037,1804,12476,1805,190,1807,1687,1808,2812,1809,7012,1810,1053,1819,3249,1820,3249,1821,5947,1822,5322,1823,6990,1824,6055,1825,6743,1826,5536,1827,1715,1834,2164,1836,3048,1837,4298,1838,5651,1839,11185,1842,1328,1843,4452,1844,1877,1845,2987,1846,4711,1847,2504,1848,3253,1849,2261,1850,4404,1851,4313,1852,10704,1853,775,1854,6754,1855,759,1858,2166,1860,8328,1861,2114,1862,1610,1864,1306,1865,2106,1866,2961,1867,1533,1868,1276,1869,4900,1870,5205,1871,6101,1872,3245,1873,4120,1878,648,1879,2791,1880,680,1881,175,1886,2292,1887,3128,1888,2458,1889,211,1891,1036,1892,3197,1893,3160,1896,1470,1898,1280,1899,6812,1900,2775,1901,4160,1902,5347,1903,6048,1904,8851,1905,9782,1906,9882,1907,8572,1908,6831,1909,8063,1910,6265,1911,11790,1912,10482,1913,1315,1914,3436,1915,9404,1916,10833,1917,1823,1919,485,1920,4070,1921,4322,1922,802,1923,2946,1924,239,1925,1404,1926,754,1928,2129,1929,364,1930,2398,1932,2361,1933,2554,1934,2361,1935,2110,1936,3890,1937,2968,1938,4249,1939,2361,1941,806,1942,362,1944,894,1945,1857,1946,1272,1947,2853,1948,2179,1949,2180,1950,1042,1952,1207,1953,766,1958,492,1962,2377,1963,3766,1964,4499,1965,2698,1966,2456,1968,2413,1969,416,1970,944,1972,2758,1973,213,1974,770,1975,1341,1976,1341,1977,2386,1978,1341,1979,2373,1980,1854,1981,5818,1982,8719,1983,6044,1984,5741,1985,6449,1986,4563,1987,5014,1988,4007,1989,4396,1990,4874,1991,5242,1992,5442,1993,7829,1994,7730,1995,7447,1996,2283,1998,1952,1999,4053,2000,2094,2001,1517,2002,1832,2003,2287,2004,3144,2005,3157,2006,9271,2007,2970,2011,2711,2013,299,2015,358,2016,7234,2017,4018,2018,2055,2019,4236,2020,5941,2021,7392,2022,6565,2023,7959,2024,5590,2025,5299,2026,5891,2027,1667,2028,3570,2029,1076,2030,3781,2031,1871,2032,3403,2033,2183,2034,4325,2035,6860,2036,6276,2037,7506,2038,2036,2039,4089,2040,3694,2041,432,2042,1605,2043,3781,2044,1153,2045,1871,2047,2100,2048,1396,2049,1181,2050,2241,2051,1422,2052,3730,2053,1843,2054,2880,2058,940,2060,1128,2061,4212,2062,1819,2063,4519,2064,7125,2065,6649,2066,5312,2067,4118,2068,9093,2069,1965,2070,294,2072,633,2073,1813,2074,2045,2075,2110,2076,2002,2078,1984,2079,685,2081,4810,2082,8637,2083,5196,2084,3127,2085,6182,2086,4195,2087,2842,2088,1083,2089,7183,2090,4570,2091,2990,2092,3255,2093,2963,2094,1100]},"gums":{"rest":1171325035,"index":153802426,"step":[61,-1230,63,-3381,64,-4110,71,-351,74,-2124,89,-449,109,-22,111,-621,114,-28,138,-2040,139,-2549,157,-606,163,-546,193,-402,194,-1261,195,-480,197,-3035,198,-875,201,-4259,207,-919,208,-2,210,-690,211,-1124,216,-368,230,-262,232,-1043,233,-661,238,-95,253,-96,254,-1329,255,-482,256,-1745,257,-2113,258,-972,259,-270,260,-2826,261,-2826,263,-2826,264,-2826,265,-2826,266,-2826,267,-1903,326,-1622,327,-4480,328,-3530,329,-2749,330,-3712,331,-4480,332,-3979,334,-4480,353,-2,355,-891,364,-3712,365,-3712,366,-3712,367,-2217,397,-720,398,-1583,405,-3348,406,-13,407,-539,421,-376,423,-395,445,-971,446,-538,458,-3013,459,-2179,464,-66,474,-2074,475,-2297,481,-2998,482,-3380,492,-2987,532,-279,533,-55,534,-2647,535,-1977,536,-2831,537,-2704,542,-1470,543,-3599,544,-3599,545,-3599,546,-3509,547,-3580,548,-821,549,-268,556,-66,557,-66,558,-66,562,-286,638,-921,639,-2,643,-921,644,-921,645,-1270,646,-1766,687,-1675,688,-1859,689,-594,690,-2536,691,-2891,695,-1348,716,957,717,957,718,957,719,954,720,957,721,1883,722,1883,723,1883,724,1883,725,1883,726,1883,727,2111,729,2496,730,1536,741,853,742,1398,744,1883,745,1883,746,1883,749,196,759,203,766,2967,767,839,783,1883,844,130,845,2242,846,3249,847,3249,848,3249,849,3249,850,2979,851,2019,852,1605,854,1060,883,1692,884,926,885,3249,886,1366,890,509,947,808,948,374,949,1433,950,2681,951,3405,952,3849,955,2730,957,1353,958,2730,959,2253,960,2730,961,3316,962,3747,963,2497,1001,3465,1002,3332,1003,2581,1004,859,1005,3128,1006,2408,1007,3943,1008,2753,1009,6353,1010,6115,1011,7076,1012,7499,1013,3296,1014,3679,1022,954,1033,67,1055,3350,1063,627,1065,15,1076,954,1077,954,1078,322,1079,1419,1080,1968,1097,1,1101,286,1102,913,1103,3024,1105,2462,1107,88,1108,436,1109,1341,1110,1019,1111,1341,1112,1341,1113,410,1114,378,1115,26,1116,256,1117,14,1138,1027,1139,4430,1142,533,1143,4430,1144,4430,1145,3811,1146,3984,1147,3811,1162,1718,1163,2967,1164,2967,1165,2967,1166,2967,1167,2967,1168,2149,1169,654,1171,2381,1172,2102,1173,281,1176,35,1177,2836,1178,3280,1179,1817,1180,1790,1185,5717,1186,5004,1187,3811,1188,3811,1189,3853,1190,4409,1191,2729,1192,468,1193,1246,1194,1282,1223,957,1278,5,1279,754,1280,980,1281,5020,1282,4535,1283,402,1284,1452,1285,2114,1286,2,1294,1059,1296,4702,1303,322,1321,2292,1331,77,1334,82,1335,2292,1336,203,1353,3747,1354,3747,1355,3747,1356,3747,1357,1618,1358,3747,1362,178,1363,990,1364,2292,1369,1680,1384,621,1386,3249,1399,1279,1400,1878]}},{"teeth":{"rest":3718938686,"index":4107630988,"step":[192,-1004,193,-255,196,-207,210,-683,211,-420,212,-4787,213,-5825,214,-1513,222,-671,223,-5131,224,-389,225,-415,226,-2698,227,-3802,232,-6817,233,-4871,234,-6436,235,-4098,236,-6966,237,-9020,238,-4056,239,-2170,240,-6176,241,-4013,242,-2718,243,-1699,244,-3965,245,-4518,246,-4969,247,-2787,248,-2678,249,-4498,250,-2538,251,-908,252,-782,258,-1064,265,-2815,266,-3220,271,-2087,274,-883,275,-5070,276,-1511,277,-3627,282,-2530,283,-5481,284,-5938,285,-2603,286,-6117,287,-1974,288,-8207,289,-3472,296,-2220,299,-1142,300,-1810,301,-3175,302,-1401,512,-1714,513,-3962,514,-5127,515,-2680,516,-6584,517,-1885,538,-953,539,-739,540,-1002,541,-1799,542,-5813,543,-6144,544,-8179,545,-9207,546,-3914,547,-2012,549,-107,550,-2249,552,-102,553,-107,554,-107,561,-3735,562,-7752,563,-5015,564,-1406,565,-5603,566,-8989,567,-10840,568,-8412,569,-9162,570,-5326,571,-8602,572,-2894,573,-2812,575,-6661,576,-3326,577,-5401,579,-2465,580,-412,591,-1027,592,-2486,593,-722,594,-2276,595,-4638,596,-4563,597,-5757,598,-3314,628,-567,629,-2582,630,-6234,631,-5492,632,-7621,633,-8888,634,-5526,635,-7892,636,-2661,637,-3064,638,-5896,639,-5415,640,-3122,641,-3815,642,-6532,643,-4493,652,-3555,653,-7720,654,-7076,655,-7972,656,-9690,657,-6183,658,-10279,659,-3310,660,-1702,662,-4624,663,-3197,664,-827,665,-827,666,-827,667,-3574,669,-5330,670,-2655,671,-2061,672,-1335,673,-2061,674,-5068,675,-7235,676,-8442,677,-2061,680,-1002,682,-1191,683,-2286,684,-1128,685,-2756,686,-3562,687,-2867,688,-6026,689,-5566,690,-4658,691,-8475,692,-8943,693,-2944,694,-5493,695,-6903,696,-8931,697,-6798,698,-2454,700,-723,705,-624,706,-3189,707,-5356,708,-4952,709,-6819,710,-3408,711,-5701,712,-7851,715,-1700,720,-3294,726,-782,727,-1576,728,-4629,729,-8605,730,-7852,731,-2308,732,-3723,733,-6234,734,-7391,735,-2322,736,-5130,738,-827,739,-827,740,-827,741,-827,742,-827,743,-827,744,-3008,749,-2174,751,-2436,753,-1059,754,-5106,755,-3571,756,-4806,757,-3588,758,-7007,759,-5729,760,-2366,761,-4723,762,-6126,798,-1343,800,-700,801,-1351,803,-1999,804,-3130,805,-3818,830,-1742,831,-5668,832,-7419,833,-9256,834,-7407,835,-6642,836,-7287,837,-5566,838,-4564,839,-7603,840,-3627,842,-3052,848,-2871,849,-306,850,-6131,851,-5744,880,-632,882,-3569,883,-3510,884,-7451,885,-3121,886,-4274,887,-7440,888,-6519,889,-632,890,-632,891,-292,892,-1612,893,-1765,894,-2348,895,-1059,896,-1059,897,-3040,898,-2346,899,-5082,900,-5505,901,-607,902,-5159,903,-8641,904,-7499,905,-4340,906,-8625,907,-4751,908,-8726,909,-6418,910,-8284,911,-6480,912,-10522,913,-6179,914,-7890,916,-89,917,-2763,918,-2489,919,-5310,922,-9277,923,-4066,924,-6389,925,-4770,926,-1731,1259,3,1260,2869,1311,2214,1312,635,1313,2876,1314,3268,1315,2137,1317,2452,1318,3809,1319,378,1320,3931,1322,1243,1323,4371,1324,356,1325,2453,1326,4222,1327,5624,1328,4763,1329,6095,1330,8270,1331,6041,1332,4750,1333,2857,1334,5219,1335,320,1339,453,1340,2238,1341,3839,1342,5971,1343,7133,1344,3665,1345,1812,1350,1589,1351,2260,1352,679,1353,925,1354,676,1355,485,1356,2872,1357,2518,1358,341,1359,1430,1360,221,1364,2388,1365,3520,1366,960,1367,4030,1368,5009,1369,4999,1370,6960,1371,8975,1372,10795,1373,9664,1374,11725,1375,9987,1376,7407,1377,5802,1378,6729,1379,7846,1380,9358,1381,11823,1382,9801,1383,7133,1384,6835,1385,4807,1386,4768,1387,3731,1391,2910,1392,6856,1393,9554,1394,11631,1395,13212,1396,11690,1397,10276,1398,9380,1399,6185,1400,6083,1401,5537,1402,8332,1403,10961,1404,9025,1405,10973,1406,10083,1407,7295,1408,8429,1409,3845,1410,3245,1411,3330,1412,4836,1413,671,1414,2755,1417,7550,1418,5819,1419,2382,1420,1230,1421,2327,1422,3095,1423,3628,1424,1341,1425,3824,1426,6252,1427,5420,1428,7771,1429,8342,1430,8708,1431,5689,1432,5451,1433,10992,1436,2960,1438,5496,1439,6937,1440,6994,1441,8223,1442,6695,1443,1745,1446,4827,1447,4883,1448,8081,1449,247,1454,3454,1455,1237,1456,6141,1457,7799,1458,10393,1459,7678,1460,6558,1461,4596,1462,1775,1463,2965,1464,4606,1465,5586,1466,7012,1467,6656,1468,1590,1470,940,1471,1775,1472,1775,1473,640,1474,1253,1476,6240,1477,7550,1478,10540,1479,8572,1480,5280,1481,8479,1482,7281,1483,5749,1484,6554,1485,5180,1486,6781,1487,9108,1488,6991,1489,9282,1490,11304,1491,9833,1492,7596,1493,3577,1494,6568,1495,5146,1496,5013,1497,3785,1498,4061,1499,5186,1500,4827,1501,1312,1504,221,1505,2063,1506,180,1509,2045,1510,991,1511,3679,1512,155,1513,3064,1514,2565,1516,1,1577,1044,1578,1904,1581,2847,1582,3973,1583,2849,1584,2702,1585,2849,1586,2849,1587,1201,1588,1445,1589,611,1590,1078,1591,2521,1592,3332,1593,2525,1594,5709,1595,4419,1596,5771,1597,7946,1598,5340,1599,6880,1600,5719,1601,3586,1602,4119,1603,2635,1604,1930,1605,720,1606,1126,1608,909,1609,1067,1610,2419,1611,1905,1612,4440,1613,1235,1614,607,1615,2990,1616,607,1617,607,1618,423,1638,1010,1639,2925,1640,3802,1641,5833,1642,6329,1643,9219,1644,6009,1645,9028,1646,4940,1647,4409,1648,6142,1649,5489,1650,2795,1651,1993,1652,4767,1653,7028,1654,3509,1655,4240,1656,189,1657,1916,1658,1007,1659,374,1660,3898,1661,5004,1662,8649,1663,7095,1664,7734,1665,10431,1666,6417,1667,8576,1668,10157,1669,7906,1670,8090,1671,9615,1672,11870,1673,10719,1674,8135,1675,2395,1676,1007,1677,1007,1682,941,1685,250,1686,250,1687,250,1688,5316,1689,250,1690,607,1716,2438,1717,7425,1718,6464,1719,8069,1720,4981,1721,5839,1722,5206,1723,3165,1724,1831,1725,3030,1726,2094,1727,1924,1728,1555,1807,1848,1808,988,1860,2701,1861,3908,1862,1613,1864,1581,1865,2285,1866,2767,1867,917,1868,1245,1869,2643,1870,3907,1871,3739,1872,1703,1873,1432,1874,6340,1875,8280,1876,7926,1877,7397,1878,8099,1879,6528,1880,5650,1881,6530,1882,8608,1883,7775,1884,8597,1885,9940,1886,5271,1887,6903,1888,6984,1889,6695,1890,7326,1891,5020,1892,5649,1893,6644,1894,5606,1895,4820,1896,4108,1897,1036,1898,1374,1899,5617,1900,101,1901,1251,1902,2111,1903,3409,1904,4850,1905,4382,1906,3784,1907,3420,1908,2078,1909,2283,1910,1643,1911,5349,1912,4344,1914,1405,1915,4552,1916,5647,1917,1556,1918,4243,1919,4549,1920,3486,1921,5055,1922,6952,1923,6593,1924,6323,1925,9584,1926,9358,1927,8079,1928,3968,1929,4609,1930,2413,1932,3320,1933,5399,1936,917,1938,5209,1939,2772,1940,6948,1941,6453,1942,5066,1943,7398,1944,5956,1945,9181,1946,8732,1947,6065,1948,4590,1949,4927,1951,7095,1952,8684,1953,8348,1954,6226,1955,8632,1956,7619,1957,3706,1958,4462,1959,6942,1960,8358,1961,7678,1962,5536,1963,6563,1964,6497,1965,5247,1966,6140,1968,2429,1969,7533,1970,6449,1971,7076,1972,6119,1973,6481,1974,5855,1975,5919,1976,5550,1977,4540,1978,3865,1979,4434,1980,3581,1981,1026,1982,2965,1984,244,1985,446,1986,228,1987,1396,1988,4059,1989,2481,1990,2909,1991,1772,1992,255,1993,1624,1994,2211,1995,2428,1996,1777,1998,1955,1999,1567,2000,1660,2001,657,2002,689,2003,607,2004,1639,2005,999,2006,2506,2007,875,2008,2724,2010,952,2011,5813,2012,2139,2016,2231,2020,527,2021,945,2022,515,2023,1534,2026,94,2029,3667,2030,2815,2031,1617,2032,607,2033,607,2034,1061,2035,751,2037,523,2038,5763,2039,3167,2040,2862,2041,536,2042,1326,2043,2674,2044,3989,2045,2538,2047,2107,2048,202,2049,798,2050,1239,2051,1423,2052,2796,2053,62,2054,361,2055,9192,2056,8786,2057,8122,2058,6884,2059,4254,2060,3610,2061,3623,2062,1644,2063,4889,2064,3526,2065,1998,2066,916,2067,5,2068,3292,2069,3543,2070,5682,2071,6495,2072,949,2073,698,2075,4121,2076,1755,2077,9071,2078,3475,2079,5596,2080,8441,2081,5386,2082,1318,2083,2492,2084,1059,2085,1050,2086,465,2087,190,2089,1587,2090,510,2092,2420,2093,2359,2094,1106]},"gums":{"rest":171370647,"index":153802426,"step":[463,-107,464,-107,465,-107,531,-827,534,-1336,535,-2061,536,-1475,537,-2061,538,-2061,539,-2061,544,-1381,545,-1189,546,-1994,547,-2260,548,-1147,549,-564,585,-827,586,-827,587,-827,588,-827,589,-827,590,-827,591,-827,592,-827,593,-533,594,-277,601,-238,612,-1059,684,-632,685,-632,686,-632,687,-805,688,-944,689,-43,690,-1463,691,-1738,692,-379,693,-1059,694,-1059,695,-625,947,2536,948,2869,949,2050,950,2328,951,1543,952,1194,1002,612,1003,1805,1005,2449,1009,865,1010,681,1011,1424,1012,1805,1027,1374,1029,2389,1030,959,1031,3770,1032,3247,1033,2393,1035,3434,1054,1231,1055,2330,1066,4743,1067,2897,1074,963,1076,644,1077,57,1078,231,1101,1358,1102,361,1103,1917,1104,940,1105,1775,1106,1775,1108,4089,1109,3943,1110,3463,1111,4150,1112,3648,1113,5184,1114,2565,1115,3338,1116,513,1117,1255,1138,1775,1144,2066,1145,2565,1173,1908,1176,2106,1177,1547,1178,1198,1179,2331,1180,2849,1181,2849,1182,2849,1183,2849,1184,2849,1186,728,1187,1921,1188,733,1189,1078,1190,607,1191,607,1192,607,1193,607,1194,607,1259,1007,1260,306,1261,1007,1262,2592,1263,2925,1264,1007,1265,992,1278,6,1284,250,1285,250,1286,607,1287,250,1290,104,1296,2197,1302,1222,1303,3084,1304,1124,1305,2951,1306,1823,1307,928,1308,1670,1369,1851]}},{"teeth":{"rest":4232464335,"index":4107630988,"step":[206,-5,208,-164,209,-47,210,-307,211,-393,212,-642,213,-472,214,-174,217,-156,218,-245,219,-308,220,-302,225,-54,226,-20,228,-174,229,-210,230,-109,253,-103,257,-46,259,-196,260,-264,261,-58,262,-162,263,-401,264,-432,265,-592,266,-616,267,-343,269,-7,270,-61,271,-181,272,-6,273,-84,274,-188,275,-354,276,-157,277,-290,278,-34,300,-72,395,-109,398,-114,533,-151,535,-268,536,-260,537,-345,538,-498,539,-497,540,-303,541,-181,542,-412,543,-575,544,-461,545,-602,546,-297,547,-143,549,-57,550,-174,553,-1,554,-49,578,-59,579,-7,580,-161,581,-199,583,-72,584,-58,585,-280,586,-340,591,-4,594,-59,628,-401,629,-527,630,-789,631,-716,632,-641,633,-638,634,-405,635,-497,636,-552,637,-449,638,-600,639,-521,640,-429,641,-373,642,-528,643,-647,644,-283,645,-65,647,-3,648,-86,649,-221,707,-301,708,-348,709,-492,710,-393,711,-485,712,-606,713,-28,714,-185,715,-163,718,-8,719,-225,720,-446,722,-167,723,-235,724,-285,725,-104,726,-372,727,-396,754,-739,755,-613,756,-580,757,-557,758,-754,759,-680,760,-494,761,-612,762,-564,1259,91,1260,217,1288,25,1298,14,1310,170,1311,338,1312,405,1313,536,1314,654,1315,589,1316,174,1319,38,1345,585,1346,407,1362,2,1388,60,1389,135,1390,117,1391,268,1392,470,1393,620,1394,738,1395,827,1396,800,1397,715,1398,737,1399,556,1400,717,1401,781,1402,940,1403,955,1404,829,1405,887,1406,863,1407,705,1408,638,1409,389,1410,495,1411,617,1412,741,1413,468,1414,634,1415,271,1416,292,1417,836,1418,737,1419,332,1420,195,1421,318,1422,358,1423,259,1424,170,1425,317,1426,451,1427,365,1428,519,1429,551,1430,630,1431,518,1432,445,1433,701,1515,120,1516,283,1577,44,1578,93,1581,274,1582,312,1583,149,1584,285,1585,105,1586,285,1587,413,1588,586,1589,522,1638,40,1639,155,1640,196,1641,313,1642,341,1643,504,1644,472,1645,569,1646,510,1647,594,1648,761,1649,872,1650,713,1651,673,1652,768,1653,817,1654,669,1655,658,1656,429,1657,342,1658,98,1659,62,1660,238,1661,266,1662,472,1663,384,1664,461,1665,614,1666,510,1667,691,1668,780,1669,908,1670,841,1671,754,1672,654,1673,668,1674,691,1675,119,1678,95,1679,342,1680,226,1681,400,1682,549,1683,566,1684,516,1807,157,1808,108,1860,621,1897,223,1898,239,1899,479,1900,365,1901,384,1902,473,1903,446,1904,618,1905,680,1906,688,1907,626,1908,550,1909,610,1910,541,1911,771,1912,714,1913,358,1914,333,1915,668,1916,728,1981,554,2006,703,2007,399,2008,247,2009,216,2010,203,2011,350,2012,132,2013,313,2014,248,2015,286,2016,613,2017,475,2018,388,2019,482,2020,558,2021,620,2022,586,2023,646,2024,541,2025,531,2026,557,2027,371,2028,453,2061,366,2062,262,2063,379,2064,549,2065,542,2066,499,2067,448,2068,654,2088,319,2089,612,2090,481,2091,432]},"gums":{"rest":3347980244,"index":153802426,"step":[230,-147,231,-110,232,-285,233,-269,235,-99,237,-230,238,-102,240,-240,241,-129,242,-103,249,-178,252,-196,253,-83,258,-28,259,-34,394,-104,397,-152,398,-114,458,-250,459,-214,464,-1,474,-200,475,-209,476,-57,479,-72,480,-129,481,-238,482,-254,562,-160,945,28,946,35,947,198,948,217,949,172,950,273,951,230,952,211,986,112,987,65,1000,134,1001,388,1002,383,1003,357,1004,174,1005,368,1006,202,1007,370,1008,349,1009,520,1010,511,1011,551,1012,563,1013,409,1014,377,1015,230,1016,161,1019,37,1023,2,1052,102,1053,292,1054,81,1055,302,1145,314,1146,120,1147,58,1149,92,1173,97,1176,108,1177,186,1178,168,1179,229,1180,258,1181,37,1185,347,1186,317,1187,323,1188,466,1189,457,1262,134,1263,152,1277,43,1278,95,1279,329,1280,329,1281,516,1282,495,1283,343,1284,316,1285,148,1287,102,1368,10,1369,162]}},{"teeth":{"rest":2803358990,"index":4107630988,"step":[211,-272,212,-1236,213,-576,263,-305,264,-484,265,-1047,266,-1199,267,-80,275,-299,282,-454,283,-1105,284,-1208,285,-472,286,-1245,287,-336,288,-1709,289,-515,296,-385,538,-580,539,-219,542,-296,543,-462,544,-833,545,-1139,561,-515,562,-1423,563,-797,565,-975,566,-1678,567,-2107,568,-1596,569,-1763,570,-886,571,-1614,572,-349,575,-719,577,-514,586,-24,628,-345,629,-853,630,-1810,631,-1522,632,-1234,633,-1224,634,-386,635,-923,636,-889,637,-490,638,-1070,639,-761,640,-405,641,-191,642,-792,643,-1256,672,-1,683,-246,685,-314,686,-525,687,-371,688,-1068,689,-935,690,-735,691,-1580,692,-1685,694,-457,695,-769,696,-1220,697,-1211,706,-409,707,-209,708,-115,709,-678,710,-291,711,-647,712,-1120,720,-500,726,-346,727,-525,754,-1122,755,-1172,756,-1240,757,-933,758,-1696,759,-1408,760,-640,761,-1142,762,-956,848,-409,893,-246,894,-300,897,-525,898,-371,899,-975,900,-1068,902,-921,903,-1763,904,-1508,905,-735,906,-1685,907,-797,908,-1678,909,-1166,910,-1614,911,-1211,912,-2107,913,-1259,914,-1596,925,-947,926,-273,1314,1,1315,1,1323,67,1325,664,1326,270,1330,138,1342,242,1343,534,1347,611,1348,1379,1349,377,1350,900,1351,175,1353,351,1356,36,1357,307,1363,1575,1364,2177,1365,2602,1366,2646,1367,2537,1368,3150,1369,3252,1370,3824,1371,4132,1372,3726,1373,2966,1374,3403,1375,2582,1376,2083,1377,1101,1378,1192,1379,1807,1380,2115,1381,2664,1382,2214,1383,1626,1384,1561,1385,960,1386,517,1387,174,1395,32,1398,192,1400,247,1401,498,1402,1115,1403,532,1404,683,1405,267,1406,173,1407,42,1412,340,1417,708,1418,323,1434,1253,1435,2049,1436,2356,1437,1665,1438,3039,1439,2427,1440,3581,1441,3200,1442,2419,1443,1624,1444,1062,1445,435,1446,436,1447,232,1448,3826,1449,80,1450,641,1451,559,1452,1214,1453,1204,1454,1664,1455,1776,1456,2754,1457,3119,1458,3697,1459,3862,1460,3834,1461,3239,1462,2496,1463,2566,1464,3216,1465,2986,1466,3594,1467,2578,1468,2355,1469,1980,1470,2526,1471,2092,1472,1546,1473,2219,1474,1911,1475,1189,1476,2522,1477,2252,1478,3373,1479,4103,1480,3246,1481,2936,1482,2008,1483,1027,1484,1185,1485,491,1486,1505,1487,2098,1488,1724,1489,2185,1490,2635,1491,2553,1492,1778,1493,1384,1494,1246,1495,1045,1496,990,1497,767,1498,203,1499,146,1500,689,1501,1221,1502,116,1503,845,1504,1442,1505,1775,1506,1548,1507,945,1508,978,1509,582,1510,538,1512,158,1515,85,1588,81,1594,81,1597,219,1599,615,1600,342,1603,188,1604,290,1605,464,1606,54,1607,554,1608,474,1609,526,1614,387,1615,654,1616,1140,1617,579,1618,1139,1619,1025,1647,112,1648,761,1649,1192,1650,576,1651,417,1652,786,1653,250,1654,400,1668,110,1669,610,1670,606,1671,266,1674,270,1690,371,1714,771,1715,1164,1716,1542,1717,2551,1718,3276,1719,1833,1720,968,1721,1030,1722,762,1723,686,1724,553,1725,2248,1728,10,1862,733,1863,995,1864,1,1865,91,1866,272,1867,147,1869,174,1870,242,1871,395,1873,45,1874,2212,1875,2672,1876,2560,1877,3440,1878,3524,1879,1126,1880,1595,1881,1619,1882,1947,1883,1897,1884,2026,1885,2273,1886,762,1887,856,1888,1104,1889,1483,1890,1666,1891,311,1892,645,1893,769,1895,141,1896,624,1905,75,1906,138,1911,456,1912,235,1915,43,1916,288,1917,2016,1918,2084,1919,1684,1920,2045,1921,2399,1922,2884,1923,2737,1924,3200,1925,3457,1926,3347,1927,3067,1928,2026,1929,2490,1930,931,1931,1342,1932,1747,1933,2700,1934,496,1935,291,1936,628,1937,776,1938,2116,1939,1899,1940,2932,1941,2849,1942,2474,1943,3359,1944,3096,1945,3427,1946,3539,1947,2786,1948,2624,1949,2423,1950,1782,1951,2854,1952,3317,1953,3245,1954,2360,1955,2288,1956,2489,1957,2231,1958,1832,1959,1826,1960,1931,1961,1957,1962,306,1963,831,1964,542,1965,736,1966,1027,1967,1494,1968,1233,1969,1752,1970,1294,1971,1650,1972,999,1973,1466,1974,1335,1975,330,1976,394,1977,335,1978,482,1979,614,1982,169,1983,241,1984,498,1985,300,1986,777,1987,746,1988,291,1989,405,1990,239,1991,215,1993,156,1998,156,1999,897,2000,520,2001,855,2002,1065,2003,783,2004,1458,2005,1330,2006,533,2016,188,2021,216,2022,78,2023,313,2032,767,2033,536,2034,648,2035,411,2036,751,2037,604,2038,3295,2039,36,2046,286,2047,454,2051,1141,2052,537,2055,2839,2056,2363,2057,1842,2058,1369,2059,345,2060,451,2069,1214,2070,3322,2071,2810,2072,11,2073,365,2074,1006,2075,2178,2076,2014,2077,2810,2078,1366,2079,1521,2080,2243,2081,822,2082,383,2083,498,2084,774,2087,1287,2089,152,2094,91]},"gums":{"rest":2572640416,"index":153802426,"step":[534,-1,536,-31,546,-143,547,-202,548,-9,687,-1,688,-31,690,-143,691,-202,695,-9,1018,211,1019,598,1020,1186,1021,1367,1022,1059,1023,329,1024,17,1025,816,1026,839,1027,2074,1028,1284,1029,2169,1030,2646,1031,169,1032,47,1033,98,1061,1052,1062,1251,1063,2049,1064,2048,1065,441,1066,218,1074,2671,1075,2567,1076,1914,1077,1939,1078,2506,1079,2013,1080,2111,1094,1029,1097,368,1098,1194,1099,1979,1100,1948,1101,2573,1102,2468,1103,1997,1104,2526,1105,2092,1106,1207,1107,1173,1108,364,1109,625,1110,571,1111,187,1112,309,1113,178,1114,469,1115,352,1116,1006,1117,1171,1118,701,1119,707,1138,828,1139,565,1142,118,1143,848,1144,1774,1146,84,1190,1127,1191,937,1192,1871,1193,1851,1194,2407,1286,358,1296,1837,1300,682,1301,1148,1302,9,1303,345,1304,79,1305,400,1306,215,1307,396,1308,361]}},{"teeth":{"rest":1545556979,"index":549968647,"step":[1261,2819,1262,3717,1263,1525,1313,3489,1314,4216,1315,6535,1316,4963,1317,4470,1318,5875,1319,7663,1320,6194,1321,4777,1322,5730,1323,2244,1324,6469,1325,2335,1327,1769,1331,924,1332,964,1335,1206,1336,4232,1337,5704,1338,7659,1339,6176,1340,4366,1341,6564,1342,6758,1343,5402,1344,1979,1347,2611,1348,6498,1349,6372,1350,3546,1351,3820,1352,5610,1353,6339,1354,5550,1355,4090,1356,7442,1357,5245,1358,2438,1361,1605,1362,4624,1363,5673,1364,7503,1365,6910,1366,7323,1367,6918,1368,5003,1369,7270,1370,5471,1371,1689,1372,1189,1380,5411,1381,3504,1386,1104,1387,1717,1388,5375,1389,7689,1390,6404,1391,2169,1392,4364,1393,719,1394,3573,1402,2118,1403,1978,1404,1671,1412,5049,1413,5330,1414,3898,1415,2319,1416,7690,1417,5228,1418,5754,1419,2637,1421,425,1422,2934,1423,3168,1424,2496,1425,2254,1426,1965,1427,3569,1428,1989,1430,1046,1434,1537,1435,920,1437,3476,1438,6111,1439,7594,1440,5663,1441,3507,1442,5448,1446,6328,1447,4789,1448,2336,1449,5756,1450,3024,1452,6261,1453,6538,1454,6730,1455,2336,1456,4789,1457,3476,1458,5663,1459,6328,1465,1189,1466,5003,1467,5471,1468,1689,1469,3507,1471,5448,1472,7594,1473,6111,1474,7270,1475,6918,1476,7323,1477,5983,1478,6344,1479,7093,1480,1937,1481,1334,1484,1679,1487,5411,1488,3504,1489,7689,1490,1717,1492,1104,1497,5445,1498,4721,1499,6326,1500,5375,1501,6924,1502,6404,1503,3027,1504,5245,1505,7453,1506,6910,1507,7503,1508,5673,1509,6261,1510,4624,1511,1605,1512,1769,1514,2335,1515,2244,1516,5730,1517,4777,1518,6194,1519,7663,1520,6535,1585,2683,1586,2254,1587,3168,1588,2934,1589,3489,1590,4216,1591,4963,1592,4470,1593,5875,1594,6758,1595,5402,1596,2611,1597,4232,1599,1206,1600,964,1605,1979,1610,1030,1611,2438,1612,4090,1613,7442,1614,5550,1615,827,1616,924,1617,6220,1618,5610,1619,6339,1620,4531,1621,6731,1622,6574,1623,5245,1642,3717,1643,1525,1644,1962,1645,1046,1646,920,1648,1537,1650,2118,1651,1978,1654,1671,1655,2319,1658,425,1660,5330,1661,5049,1662,3848,1663,4345,1664,3573,1665,1989,1679,3766,1680,2819,1681,2173,1682,2741,1683,6372,1684,5754,1685,7690,1686,3898,1687,5228,1688,6499,1689,6564,1690,7659,1691,6176,1692,5704,1693,3357,1694,3544,1718,6469,1719,7093,1720,6344,1721,1937,1722,1679,1723,1334,1724,5445,1725,4721,1726,6326,1727,6924,1728,7453,1729,5983,1730,827,1731,1030,1732,6220,1864,5171,1865,4993,1866,5275,1867,5943,1868,4916,1869,4856,1870,5774,1871,6560,1872,6382,1873,4715,1877,909,1878,687,1885,4501,1886,2391,1887,1463,1892,6618,1893,5646,1894,4502,1895,1522,1896,584,1897,6682,1898,7438,1899,6665,1900,5043,1901,4372,1902,6035,1903,7410,1904,3594,1905,5688,1906,6715,1907,7421,1908,6580,1909,5273,1910,2828,1911,3072,1912,3763,1913,4555,1914,6506,1915,5863,1916,6628,1917,4815,1918,5532,1919,1910,1920,3334,1921,5605,1922,6871,1923,2136,1924,1288,1925,6594,1926,5851,1927,2978,1928,2864,1929,7380,1930,6747,1931,2465,1932,4513,1933,1499,1937,5925,1938,2552,1939,5238,1940,6924,1941,6672,1942,6918,1943,5721,1944,4919,1945,3843,1946,3509,1947,6960,1948,7299,1949,7077,1950,5982,1951,7380,1952,6918,1954,2465,1955,2552,1957,2529,1960,4513,1961,5721,1962,6747,1963,4765,1964,5510,1971,2978,1972,2864,1976,6682,1977,5646,1978,7263,1979,6618,1980,4502,1981,6672,1982,5238,1983,7130,1985,2635,1986,584,1987,4501,1988,1522,1989,2480,1990,3395,1991,4540,1992,6035,1993,7047,1994,7280,1995,7410,1996,4015,1997,4993,1998,5171,2000,2564,2001,3282,2002,1723,2003,3843,2004,4715,2005,7686,2006,7077,2007,6560,2008,4856,2009,3296,2010,228,2013,5911,2014,7115,2015,7301,2016,5441,2017,5943,2018,7332,2019,5911,2020,6497,2021,6407,2022,5577,2023,1910,2024,5273,2025,4268,2026,5957,2027,5895,2028,5310,2029,6715,2030,5605,2031,6871,2032,2136,2033,5830,2034,7400,2035,6506,2036,4555,2037,3763,2038,4815,2039,3334,2040,5863,2041,6167,2042,5532,2043,7031,2044,7574,2045,5028,2046,5864,2047,4830,2048,5985,2049,7562,2050,7382,2051,5601,2052,6513,2053,6182,2054,909,2055,1976,2056,393,2057,3371,2058,1560,2060,42,2061,3190,2062,2476,2063,7562,2064,5985,2065,7382,2066,5864,2067,7115,2068,7453,2069,3282,2070,2564,2071,1723,2072,5441,2073,7686,2074,1976,2078,2635,2079,7047,2080,7280,2081,4268,2082,5957,2083,4629,2084,5830,2085,7165,2086,7031,2087,6167,2088,4765,2089,5904,2090,1560,2092,5911,2093,6953,2094,5601,2095,5925,2097,6594,2099,5904,2100,2391,2102,7438,2104,5774,2105,6382,2106,919,2107,3190,2108,4919,2109,7421,2110,3072,2111,4629,2112,7076,2113,228,2114,919,2115,5911]},"gums":{"rest":494627402,"index":2973459597,"step":[941,888,944,2815,945,2628,946,3717,947,1016,948,1525,949,284,950,1707,951,514,953,726,956,222,982,1290,983,2164,984,3911,985,3497,986,6810,987,5666,988,2241,989,953,990,543,991,301,993,384,994,2015,995,730,998,2369,999,3490,1000,6534,1001,5875,1002,6049,1003,6196,1004,7661,1005,6196,1006,4368,1007,6564,1008,6323,1009,6740,1010,6758,1011,6573,1012,6498,1013,6240,1014,6369,1016,2774,1018,1920,1019,3549,1020,2927,1021,3820,1022,7502,1023,6910,1024,6034,1025,6775,1026,6776,1027,6885,1028,7323,1029,6918,1030,7273,1031,5430,1032,6257,1033,6322,1052,2176,1053,2620,1054,3168,1055,2497,1061,2205,1062,3474,1063,6085,1064,6114,1065,2323,1066,3028,1074,7127,1075,6825,1076,6625,1077,6261,1078,6528,1079,6731,1080,6390,1094,2205,1097,2332,1098,3474,1099,6114,1100,6085,1101,7127,1102,6825,1103,6885,1104,7273,1105,6918,1106,7323,1107,7092,1108,6328,1109,6925,1110,6855,1111,5430,1112,6257,1113,3028,1114,6741,1115,6260,1116,7416,1117,7453,1118,7311,1119,6713,1120,6787,1121,5106,1122,4891,1123,2125,1124,1989,1127,543,1128,2241,1129,1290,1130,3497,1131,3911,1132,2164,1133,2028,1134,2721,1135,2125,1136,4891,1137,4629,1138,6776,1139,6775,1140,4354,1141,6034,1142,6910,1143,7503,1144,6261,1145,6196,1146,7661,1147,6810,1148,5666,1149,6534,1150,953,1151,384,1175,832,1176,284,1177,2098,1178,1943,1179,2474,1180,2685,1181,3168,1182,2015,1183,3489,1184,2369,1185,5875,1186,6049,1187,6196,1188,6740,1189,6758,1190,4531,1191,2927,1192,6390,1193,6731,1194,6575,1195,1920,1255,112,1256,222,1258,888,1259,1676,1260,2628,1261,3717,1262,1016,1263,1525,1264,2817,1265,2176,1278,2620,1279,6240,1280,6369,1281,6498,1282,6573,1283,6323,1284,6564,1285,3359,1286,3549,1290,730,1291,726,1295,301,1296,6625,1297,2721,1298,2028,1299,4629,1300,6713,1301,7092,1302,6328,1303,6925,1304,6260,1305,6855,1306,6144,1307,7416,1308,7453,1309,4354,1350,112,1368,832]}},{"teeth":{"rest":398419467,"index":549968647,"step":[1261,1793,1262,2455,1263,1927,1313,2218,1314,2883,1315,4529,1316,3543,1317,3272,1318,4342,1319,5601,1320,4609,1321,3557,1322,4271,1323,1758,1324,4802,1325,1810,1327,1353,1331,870,1332,981,1334,202,1335,1181,1336,3163,1337,4253,1338,4374,1339,4513,1340,3177,1341,4353,1342,4780,1343,4019,1344,1620,1345,79,1347,2058,1348,4772,1349,4696,1350,2574,1351,3337,1352,4098,1353,4665,1354,4089,1355,2975,1356,5469,1357,3797,1358,1765,1361,1154,1362,3336,1363,4163,1364,5550,1365,5058,1366,5481,1367,4958,1368,3483,1369,4442,1370,3847,1371,983,1372,609,1380,3754,1381,2314,1386,525,1387,975,1388,3729,1389,5552,1390,4827,1391,1456,1392,3000,1393,2809,1394,2393,1402,1477,1403,1390,1404,1149,1412,3534,1413,3835,1414,2789,1415,1603,1416,5695,1417,3806,1418,4173,1419,2555,1421,184,1422,1947,1423,2019,1424,1733,1425,1468,1426,1573,1427,2517,1428,1285,1430,677,1434,1057,1435,613,1438,3176,1439,2925,1440,3347,1441,2347,1442,3804,1446,4454,1447,3579,1448,1741,1449,4325,1450,2824,1452,4547,1453,4710,1454,4998,1455,1741,1456,3579,1457,2479,1458,4233,1459,4454,1465,555,1466,3483,1467,3847,1468,947,1469,2347,1471,3804,1472,3316,1473,3570,1474,5219,1475,4958,1476,5481,1477,4231,1478,4498,1479,5309,1480,1114,1481,647,1484,926,1487,3754,1488,2314,1489,5552,1490,940,1492,467,1497,3795,1498,3232,1499,4460,1500,3729,1501,4902,1502,4827,1503,2824,1504,4325,1505,5345,1506,5058,1507,5550,1508,4163,1509,4547,1510,3336,1511,1388,1512,1565,1514,1955,1515,1909,1516,4271,1517,3557,1518,4609,1519,5601,1520,4529,1585,1733,1586,1468,1587,2019,1588,1947,1589,2218,1590,2883,1591,3543,1592,3272,1593,4342,1594,4780,1595,4019,1596,2169,1597,3167,1598,598,1599,1445,1600,1274,1604,482,1605,1799,1608,216,1610,1206,1611,1910,1612,2984,1613,5469,1614,4089,1615,1084,1616,1170,1617,4616,1618,4098,1619,4665,1620,3337,1621,4998,1622,4766,1623,3797,1642,2455,1643,1927,1644,1573,1645,677,1646,613,1648,1057,1650,1477,1651,1390,1654,1149,1655,1603,1658,180,1660,3835,1661,3534,1662,3000,1663,2809,1664,2393,1665,1285,1679,2517,1680,1793,1681,1456,1682,2555,1683,4700,1684,4173,1685,5695,1686,2789,1687,3806,1688,4773,1689,4353,1690,4374,1691,4513,1692,4253,1693,3177,1694,2574,1718,4802,1719,5309,1720,4498,1721,1141,1722,964,1723,697,1724,3795,1725,3232,1726,4460,1727,4902,1728,5345,1729,4231,1730,773,1731,911,1732,4616,1864,3808,1865,3725,1866,3847,1867,4358,1868,3599,1869,3555,1870,4224,1871,4828,1872,4662,1873,3417,1877,737,1878,544,1885,3067,1886,1460,1887,776,1892,4677,1893,3942,1894,3069,1895,832,1896,145,1897,5031,1898,5608,1899,4712,1900,3798,1901,3575,1902,4543,1903,5277,1904,3556,1905,3859,1906,4952,1907,5409,1908,4831,1909,3739,1910,1993,1911,2169,1912,2697,1913,3292,1914,4770,1915,4290,1916,4756,1917,3513,1918,4062,1919,1311,1920,2392,1921,4121,1922,4889,1923,1460,1924,821,1925,1187,1926,1383,1927,1886,1928,1814,1929,3906,1930,4530,1931,1525,1932,3102,1933,818,1937,4157,1938,1577,1939,3926,1940,5212,1941,5019,1942,5201,1943,4038,1944,3555,1945,2762,1946,2512,1947,5206,1948,5345,1949,5230,1950,4430,1951,5547,1952,5201,1954,1511,1955,1564,1957,1575,1960,3102,1961,4038,1962,4810,1963,3560,1964,4123,1971,1881,1972,1808,1976,5031,1977,3942,1978,5173,1979,4677,1980,3069,1981,5019,1982,3926,1983,5373,1985,1648,1986,66,1987,3067,1988,790,1989,1523,1990,3575,1991,3798,1992,4543,1993,5314,1994,5495,1995,5277,1996,3009,1997,3725,1998,3808,2000,2051,2001,2447,2002,1548,2003,2784,2004,3417,2005,5674,2006,5230,2007,4828,2008,3555,2009,2491,2010,718,2011,189,2012,108,2013,4372,2014,5229,2015,5376,2016,4002,2017,4358,2018,5542,2019,4283,2020,5345,2021,4649,2022,4035,2023,1311,2024,3739,2025,2945,2026,4134,2027,3996,2028,3556,2029,4952,2030,4121,2031,4889,2032,1460,2033,4254,2034,5451,2035,4770,2036,3292,2037,2697,2038,3513,2039,2392,2040,4290,2041,4545,2042,4062,2043,5199,2044,5575,2045,3847,2046,4284,2047,3519,2048,4452,2049,5551,2050,5424,2051,4142,2052,5179,2053,4570,2054,1047,2055,1616,2056,704,2057,2470,2058,839,2060,245,2061,2369,2062,1878,2063,5551,2064,4452,2065,5424,2066,4284,2067,5229,2068,5492,2069,2386,2070,1924,2071,1328,2072,4002,2073,5674,2074,1422,2078,1658,2079,5314,2080,5495,2081,2945,2082,4134,2083,3352,2084,4254,2085,5483,2086,5199,2087,4545,2088,2848,2089,4130,2090,879,2092,4283,2093,5084,2094,4142,2095,4157,2097,4939,2099,4130,2100,1442,2102,5608,2104,4224,2105,4662,2106,1147,2107,2432,2108,3555,2109,5409,2110,2169,2111,3352,2112,5431,2113,348,2114,843,2115,4372]},"gums":{"rest":3978327364,"index":2973459597,"step":[942,514,944,1794,945,2119,946,2454,947,1802,948,1926,949,1638,950,1575,951,550,982,786,983,1407,984,2679,985,2342,986,4858,987,3894,988,1409,989,519,990,284,991,131,993,157,994,1142,995,308,998,1445,999,2218,1000,4530,1001,4342,1002,4486,1003,4600,1004,5602,1005,4611,1006,3179,1007,4352,1008,4657,1009,4980,1010,4780,1011,4843,1012,4772,1013,4599,1014,4702,1018,1376,1019,2576,1020,2153,1021,2776,1022,5550,1023,5058,1024,4321,1025,5008,1026,5035,1027,4963,1028,5479,1029,4958,1030,4438,1031,4829,1032,4720,1033,4772,1034,1757,1052,1457,1053,2555,1054,2019,1055,1733,1061,1636,1062,5,1063,3888,1064,3175,1065,1728,1066,2824,1074,4767,1075,4929,1076,4796,1077,4546,1078,4684,1079,4999,1080,4761,1094,1636,1097,1734,1098,2481,1099,3570,1100,4317,1101,5132,1102,4929,1103,4963,1104,5217,1105,4958,1106,5479,1107,5310,1108,4461,1109,4904,1110,4856,1111,4829,1112,4720,1113,2824,1114,4772,1115,4419,1116,5329,1117,5342,1118,5254,1119,5003,1120,5060,1121,3702,1122,3528,1123,1429,1124,1340,1127,284,1128,1409,1129,786,1130,2342,1131,2679,1132,1407,1133,1330,1134,1854,1135,1429,1136,3528,1137,3309,1138,5035,1139,5008,1140,3056,1141,4321,1142,5058,1143,5550,1144,4546,1145,4611,1146,5602,1147,4858,1148,3894,1149,4530,1150,519,1151,157,1173,1571,1174,1548,1175,1675,1176,1638,1179,1211,1180,1733,1181,2019,1182,1142,1183,2218,1184,1445,1185,4342,1186,4486,1187,4600,1188,4980,1189,4780,1190,2816,1191,2153,1192,4761,1193,4999,1194,4768,1257,514,1260,2119,1261,2454,1262,1802,1263,1926,1264,1794,1265,1457,1278,2555,1279,4599,1280,4702,1281,4772,1282,4843,1283,4657,1284,4352,1285,3179,1286,2576,1290,308,1295,131,1296,4796,1297,1854,1298,1330,1299,3309,1300,5003,1301,5310,1302,4461,1303,4904,1304,4419,1305,4856,1306,4335,1307,5329,1308,5342,1309,3056,1350,37,1367,1548,1368,1675,1369,1571]}},{"teeth":{"rest":3659634177,"index":4107630988,"step":[1258,2393,1259,3555,1260,1163,1310,2975,1311,5120,1312,5790,1313,6092,1314,5553,1315,6971,1316,6985,1317,7192,1318,5750,1319,6755,1320,3175,1321,7446,1322,3194,1324,2497,1328,1578,1329,1717,1331,618,1332,2037,1333,5054,1334,6414,1335,7274,1336,5763,1337,3369,1338,6087,1339,7623,1340,6274,1341,2919,1342,535,1344,3504,1345,7402,1346,4863,1347,2962,1348,3205,1349,5267,1350,6042,1351,6066,1352,4573,1353,7606,1354,5728,1355,2931,1356,34,1358,2191,1359,5236,1360,6491,1361,6959,1362,6251,1363,6908,1364,7416,1365,5411,1366,7633,1367,5786,1368,1947,1369,1489,1377,5443,1378,3549,1383,1250,1384,1791,1385,5486,1386,7644,1387,6328,1390,3918,1391,4482,1392,637,1398,385,1399,3222,1400,3156,1401,2744,1407,743,1408,548,1409,5967,1410,6205,1411,4757,1412,3251,1413,6456,1414,6138,1415,4035,1418,1326,1419,3682,1420,2833,1421,3365,1422,3003,1423,1211,1424,4373,1425,2815,1426,896,1427,1878,1430,274,1431,2524,1432,1821,1434,2761,1435,5915,1436,7433,1437,5544,1438,3718,1439,5581,1443,6390,1444,4716,1445,2211,1446,5712,1447,3086,1449,7047,1450,6453,1451,2211,1452,4716,1453,2758,1454,5544,1455,6390,1461,1489,1462,5411,1463,5786,1464,1947,1465,3718,1467,5581,1468,7433,1469,5915,1470,7629,1471,7161,1472,6908,1473,6492,1474,6847,1475,6675,1476,2224,1477,1559,1480,1993,1483,5443,1484,3549,1485,7644,1486,1791,1488,1250,1493,5824,1494,4941,1495,6610,1496,5486,1497,7080,1498,6328,1499,3086,1500,5712,1501,7576,1502,6251,1503,6959,1504,6491,1505,6890,1506,5236,1507,2191,1508,2497,1510,3194,1511,3175,1512,6755,1513,5750,1514,7192,1515,6985,1516,5790,1581,3365,1582,3003,1583,2833,1584,3682,1585,2975,1586,5120,1587,6092,1588,5553,1589,6971,1590,7623,1591,6274,1592,3504,1593,5054,1594,618,1595,2037,1596,1717,1600,535,1601,2919,1604,34,1606,1551,1607,2931,1608,4573,1609,7606,1610,6066,1611,1404,1612,1578,1613,6814,1614,5267,1615,6042,1616,3205,1617,6453,1618,7047,1619,5728,1638,3555,1639,1163,1640,1015,1641,1878,1642,1821,1644,2524,1645,274,1646,3222,1647,3156,1650,2744,1651,3251,1654,1326,1655,743,1656,6205,1657,5967,1659,3918,1660,4482,1661,2815,1663,896,1664,637,1666,548,1674,385,1675,4373,1676,2393,1679,5864,1680,4035,1681,6914,1682,4757,1683,6138,1684,7402,1685,6086,1686,7274,1687,5763,1688,6414,1689,3369,1690,2962,1714,7446,1715,6675,1716,6847,1717,2224,1718,1993,1719,1559,1720,5824,1721,4941,1722,6610,1723,7080,1724,7576,1725,6492,1726,1404,1727,1551,1728,6814,1860,6261,1861,5756,1862,5628,1863,4595,1864,5350,1865,6240,1866,7035,1867,6844,1868,5191,1872,1424,1873,1226,1879,4533,1880,2396,1881,1467,1886,6706,1887,5702,1888,4577,1889,1549,1890,617,1891,6643,1892,7409,1893,6707,1894,4972,1895,5987,1896,7522,1897,5103,1898,4096,1899,3120,1900,4248,1901,6909,1902,7302,1903,6178,1904,3703,1905,3962,1906,4683,1907,5434,1908,7371,1909,6770,1910,7534,1911,2911,1912,4339,1913,2233,1914,5625,1915,3014,1916,2196,1917,6458,1918,2993,1919,2878,1920,7283,1921,6939,1922,2550,1923,4680,1924,1622,1928,6016,1929,2600,1930,6886,1931,6620,1932,6848,1933,5955,1934,6521,1935,7683,1936,6795,1937,6219,1938,7283,1939,6848,1941,2550,1942,2600,1944,2656,1947,4680,1948,5955,1949,6939,1950,5350,1957,2993,1958,2878,1962,6643,1963,5702,1964,7310,1965,6706,1966,4577,1967,6620,1968,7097,1970,2691,1971,617,1972,4533,1973,1549,1974,2495,1975,4972,1976,5987,1977,6989,1978,6661,1979,7522,1980,5756,1981,6261,1983,3064,1984,3766,1985,2223,1986,4331,1987,5191,1988,7380,1989,6795,1990,7035,1991,5350,1992,3808,1993,753,1996,6462,1997,6763,1998,6977,1999,4883,2000,5628,2001,7273,2002,6389,2003,7683,2004,6961,2005,6123,2006,2911,2007,6178,2008,5204,2009,3409,2010,5459,2011,2589,2012,5103,2013,4706,2014,2692,2015,5031,2016,3014,2017,6675,2018,6860,2019,7371,2020,5434,2021,4683,2022,5812,2023,4339,2024,6770,2025,7171,2026,6536,2027,6000,2028,7276,2029,6633,2030,7138,2031,6998,2032,5317,2033,6521,2034,5897,2035,1424,2036,2515,2037,949,2038,1734,2040,588,2041,3733,2042,2998,2043,7138,2044,6633,2045,6998,2046,6763,2047,7127,2048,3766,2049,3064,2050,2223,2051,4883,2052,7380,2053,4331,2054,2515,2058,2691,2059,6989,2060,7199,2061,5204,2062,3409,2063,2589,2064,5487,2065,6675,2066,6697,2067,5541,2068,5812,2069,5945,2070,1734,2072,6389,2073,7273,2074,5317,2075,6016,2076,6458,2078,5945,2079,2396,2081,7409,2083,6240,2084,6844,2085,1465,2086,3733,2087,5468,2088,6909,2089,3962,2090,5487,2091,6883,2092,753,2093,1465,2094,6462]},"gums":{"rest":3562925829,"index":153802426,"step":[941,749,942,919,944,2393,945,2561,946,3552,947,689,948,1164,950,3105,951,2659,952,2476,956,206,982,887,983,1613,984,3248,985,2869,986,6086,987,4971,988,1812,989,748,990,362,991,209,993,307,994,1702,995,612,998,1983,999,2975,1000,5791,1001,6967,1002,7123,1003,7223,1004,6986,1005,7197,1006,3372,1007,6089,1008,5838,1009,7613,1010,7624,1011,7465,1012,7402,1013,5727,1014,4863,1019,2965,1021,3211,1022,6959,1023,6250,1024,5340,1025,6190,1026,6253,1027,7446,1028,6907,1029,7416,1030,7633,1031,6331,1032,6167,1033,6229,1054,2833,1055,3365,1062,2760,1063,5860,1064,5918,1065,2212,1066,3086,1074,7533,1075,7271,1076,7236,1077,6889,1078,7052,1079,6453,1080,6123,1097,2212,1098,2760,1099,5918,1100,5860,1101,7533,1102,7271,1103,6996,1104,7633,1105,7162,1106,6905,1107,6676,1108,6610,1109,7084,1110,7032,1111,6331,1112,6167,1113,3086,1114,6929,1115,6567,1116,7579,1117,7574,1118,7639,1119,6215,1120,6263,1121,4393,1122,4194,1123,1437,1124,1285,1127,362,1128,1812,1129,887,1130,2869,1131,3248,1132,1613,1133,1434,1134,2037,1135,1437,1136,4194,1137,3906,1138,6253,1139,6190,1140,3660,1141,5340,1142,6250,1143,6959,1144,6889,1145,7197,1146,6986,1147,6086,1148,4971,1149,5791,1150,748,1151,307,1175,815,1177,2659,1178,2476,1179,3105,1180,3365,1181,2833,1182,1702,1183,2975,1184,1983,1185,6967,1186,7123,1187,7223,1188,7613,1189,7624,1190,3211,1192,6123,1193,6453,1194,7052,1255,96,1256,206,1257,919,1260,2561,1261,3553,1262,689,1263,1164,1264,2393,1279,5737,1280,5862,1281,7402,1282,7465,1283,5838,1284,6089,1285,3372,1286,2965,1295,209,1296,7236,1297,2037,1298,1434,1299,3906,1300,6215,1301,6676,1302,6610,1303,7084,1304,6567,1305,7032,1306,6453,1307,7579,1308,7574,1309,3660,1350,96,1368,815]}},{"teeth":{"rest":4165120430,"index":4107630988,"step":[1258,1180,1259,1705,1260,1662,1310,1557,1311,2419,1312,3130,1313,2942,1314,2729,1315,3501,1316,3837,1317,3658,1318,2888,1319,3399,1320,1654,1321,3772,1322,1673,1324,1380,1328,1063,1329,1161,1331,703,1332,1294,1333,2555,1334,3313,1335,3060,1336,3092,1337,2120,1338,3287,1339,3940,1340,3213,1341,1582,1342,627,1343,225,1344,1843,1345,3792,1346,3184,1347,1702,1348,2261,1349,2810,1350,3227,1351,3152,1352,2362,1353,4076,1354,2988,1355,1604,1356,370,1357,192,1358,1244,1359,2681,1360,3296,1361,3803,1362,3444,1363,3752,1364,3881,1365,2804,1366,3854,1367,3036,1368,936,1369,671,1377,2871,1378,1839,1383,557,1384,876,1385,2902,1386,4063,1387,3356,1388,874,1389,1992,1390,1916,1391,2019,1392,163,1398,54,1399,1427,1400,1390,1401,1206,1407,249,1408,150,1409,2862,1410,3113,1411,2363,1412,1519,1413,3895,1414,3099,1415,2806,1416,1639,1418,506,1419,1693,1420,1447,1421,1508,1422,1332,1423,1399,1424,2096,1425,1188,1426,265,1427,743,1430,18,1431,1084,1432,720,1434,1737,1435,3153,1436,2699,1437,1089,1438,1908,1439,2930,1443,3382,1444,2470,1445,1136,1446,3010,1447,1920,1449,3702,1450,3454,1451,1136,1452,2470,1453,1737,1454,2931,1455,3382,1461,706,1462,2804,1463,3036,1464,959,1465,1908,1467,2930,1468,2758,1469,3153,1470,4038,1471,3881,1472,3752,1473,3347,1474,3525,1475,3634,1476,1061,1477,730,1480,950,1483,2871,1484,1839,1485,4063,1486,902,1488,597,1493,2999,1494,2570,1495,3466,1496,2902,1497,3760,1498,3356,1499,1920,1500,3010,1501,4097,1502,3444,1503,3803,1504,3296,1505,3574,1506,2681,1507,1076,1508,1230,1510,1575,1511,1555,1512,3399,1513,2888,1514,3658,1515,3837,1516,3130,1581,1516,1582,1332,1583,1447,1584,1693,1585,1557,1586,2419,1587,2942,1588,2729,1589,3501,1590,3940,1591,3213,1592,1772,1593,2554,1594,423,1595,1107,1596,953,1600,343,1601,1465,1604,71,1606,859,1607,1499,1608,2353,1609,4076,1610,3152,1611,758,1612,846,1613,3550,1614,2810,1615,3227,1616,2261,1617,3454,1618,3702,1619,2988,1638,1705,1639,1662,1640,1399,1641,743,1642,720,1644,1084,1645,46,1646,1427,1647,1390,1650,1206,1651,1519,1654,509,1655,264,1656,3113,1657,2862,1658,1992,1659,1916,1660,2019,1661,1188,1663,268,1664,172,1666,165,1674,80,1675,2096,1676,1180,1677,874,1678,1640,1679,3184,1680,2806,1681,3895,1682,2363,1683,3099,1684,3534,1685,3287,1686,3059,1687,3092,1688,3313,1689,2108,1690,1701,1714,3772,1715,3634,1716,3525,1717,1043,1718,926,1719,696,1720,2999,1721,2570,1722,3466,1723,3760,1724,4097,1725,3347,1726,987,1727,1075,1728,3550,1860,3115,1861,2945,1862,3004,1863,2453,1864,2766,1865,3260,1866,3689,1867,3595,1868,2690,1869,228,1872,973,1873,858,1879,2375,1880,1200,1881,687,1886,3569,1887,3018,1888,2402,1889,734,1890,218,1891,3518,1892,3938,1893,3565,1894,2624,1895,3165,1896,4008,1897,2500,1898,2635,1899,1376,1900,3364,1901,3695,1902,3823,1903,3027,1904,1789,1905,1918,1906,2303,1907,2724,1908,3783,1909,3447,1910,4094,1911,1315,1912,2089,1913,2768,1914,3334,1915,1409,1916,954,1917,946,1918,1524,1919,1462,1920,3647,1921,3669,1922,1275,1923,2436,1924,759,1928,3172,1929,1302,1930,3655,1931,3511,1932,3640,1933,3130,1934,3767,1935,4093,1936,3635,1937,3326,1938,3881,1939,3640,1941,1285,1942,1311,1944,1339,1947,2436,1948,3130,1949,3669,1950,2842,1957,1527,1958,1468,1962,3518,1963,3018,1964,3895,1965,3569,1966,2402,1967,3511,1968,3770,1970,1378,1971,277,1972,2375,1973,767,1974,1268,1975,2624,1976,3165,1977,3711,1978,3534,1979,4008,1980,2945,1981,3115,1983,1591,1984,1935,1985,1167,1986,2229,1987,2690,1988,3960,1989,3635,1990,3689,1991,2766,1992,1954,1993,456,1994,31,1996,3362,1997,3629,1998,3742,1999,2745,2000,3004,2001,3899,2002,3345,2003,4093,2004,3634,2005,3181,2006,1315,2007,3027,2008,2424,2009,2811,2010,2738,2011,1088,2012,2500,2013,3364,2014,2768,2015,3334,2016,1409,2017,3411,2018,4015,2019,3783,2020,2724,2021,2303,2022,2895,2023,2089,2024,3447,2025,3639,2026,3290,2027,3540,2028,3958,2029,3442,2030,3845,2031,3763,2032,2844,2033,3767,2034,3155,2035,749,2036,1260,2037,476,2038,846,2039,276,2040,658,2041,1956,2042,1654,2043,3845,2044,3442,2045,3763,2046,3629,2047,3825,2048,1981,2049,1686,2050,1329,2051,2745,2052,3960,2053,2245,2054,1400,2058,1371,2059,3711,2060,3526,2061,2424,2062,2811,2063,1088,2064,2765,2065,3411,2066,3742,2067,3540,2068,2895,2069,3141,2070,817,2072,3345,2073,3899,2074,2844,2075,3172,2076,3432,2078,3141,2079,1213,2081,3938,2083,3260,2084,3595,2085,807,2086,1907,2087,2826,2088,3695,2089,1918,2090,2765,2091,3742,2092,725,2093,1030,2094,3362]},"gums":{"rest":271972588,"index":153802426,"step":[941,315,942,364,944,1181,945,1474,946,1704,947,755,948,1276,950,1382,951,1147,952,1049,956,61,982,483,983,885,984,1777,985,1555,986,3328,987,2683,988,956,989,366,990,183,991,94,993,125,994,831,995,248,998,1018,999,1557,1000,3131,1001,3499,1002,3593,1003,3662,1004,3837,1005,3659,1006,2120,1007,3287,1008,3163,1009,3925,1010,3941,1011,3836,1012,3793,1013,3115,1014,3184,1016,1259,1018,829,1019,1702,1020,1404,1021,2260,1022,3803,1023,3444,1024,2935,1025,3401,1026,3422,1027,3886,1028,3752,1029,3881,1030,3852,1031,3358,1032,3278,1033,3315,1052,876,1053,1641,1054,1447,1055,1518,1061,1045,1062,1736,1063,3130,1064,3152,1065,1137,1066,1918,1074,3977,1075,3825,1076,3762,1077,3573,1078,3705,1079,3456,1080,3284,1094,1045,1097,1137,1098,1736,1099,3152,1100,3130,1101,3977,1102,3825,1103,3886,1104,4037,1105,3881,1106,3752,1107,3635,1108,3466,1109,3762,1110,3730,1111,3358,1112,3278,1113,1918,1114,3670,1115,3441,1116,4101,1117,4096,1118,4073,1119,3403,1120,3429,1121,2427,1122,2316,1123,822,1124,746,1127,183,1128,956,1129,483,1130,1555,1131,1777,1132,885,1133,802,1134,1138,1135,822,1136,2316,1137,2156,1138,3422,1139,3401,1140,2014,1141,2935,1142,3444,1143,3803,1144,3573,1145,3659,1146,3837,1147,3328,1148,2683,1149,3131,1150,366,1151,125,1175,870,1177,1147,1178,1049,1179,1382,1180,1518,1181,1447,1182,831,1183,1557,1184,1018,1185,3499,1186,3593,1187,3662,1188,3925,1189,3941,1190,2253,1191,1404,1192,3284,1193,3456,1194,3705,1195,829,1255,27,1256,61,1257,364,1260,1474,1261,1704,1262,755,1263,1276,1264,1181,1265,876,1278,1641,1279,3115,1280,3184,1281,3533,1282,3836,1283,3163,1284,3287,1285,2108,1286,1702,1295,94,1296,3762,1297,1138,1298,802,1299,2156,1300,3403,1301,3635,1302,3466,1303,3762,1304,3441,1305,3730,1306,3382,1307,4101,1308,4096,1309,2014,1350,27,1368,870]}}];

const edge698={"1545556979":[1323,2,50,1,1325,0,19,0,1326,-8,154,-5,1327,-8,18,-6,1328,-71,57,-49,1329,-69,60,-48,1330,-5,158,-3,1331,1,102,0,1332,26,243,18,1333,61,362,43,1334,87,557,60,1335,32,295,22,1344,8,130,5,1345,81,557,56,1346,55,334,38,1347,0,30,0,1358,-1,-2,-1,1359,-95,8,-66,1360,-98,14,-68,1361,-19,3,-13,1372,0,7,0,1373,11,235,2,1374,9,209,2,1375,10,218,2,1376,0,217,0,1377,0,214,0,1378,-10,-177,-2,1379,-3,-81,-1,1382,-5,-268,-1,1383,-14,-495,-3,1384,-10,-195,-2,1385,-13,-496,-3,1386,0,-21,0,1395,1,123,2,1396,11,517,15,1397,-3,558,-4,1398,-2,558,-3,1399,-1,554,-2,1400,6,511,8,1401,0,201,0,1405,-9,299,-11,1406,-14,539,-19,1407,-3,246,-5,1408,-9,535,-12,1409,-16,524,-22,1410,-1,94,-1,1411,0,137,0,1420,-7,228,-9,1421,0,21,0,1429,1,86,1,1431,9,341,12,1432,9,360,12,1433,3,213,3,1436,10,518,13,1443,5,126,1,1444,4,116,1,1445,0,104,0,1451,13,246,3,1460,-1,-67,0,1461,-11,-9,2,1462,-31,-42,7,1463,-39,48,8,1464,-34,47,7,1465,0,1,0,1470,-14,24,3,1481,0,-4,0,1482,1,-147,0,1483,-26,-59,5,1485,0,-145,0,1486,10,-198,-2,1491,35,-497,-7,1492,0,-21,0,1493,32,-497,-7,1494,30,-392,-6,1495,31,-381,-7,1496,15,-316,-3,1511,16,131,-11,1512,13,162,-9,1513,113,578,-79,1514,0,46,0,1515,-3,49,2,1596,0,17,0,1598,-139,344,97,1599,-51,182,36,1600,-42,211,29,1601,-98,348,69,1602,8,396,-6,1603,-87,344,61,1604,-129,363,91,1605,-13,81,9,1606,12,399,-8,1607,110,566,-77,1608,79,366,-56,1609,97,440,-68,1610,36,249,-25,1611,1,45,-1,1615,45,348,-31,1616,-1,236,0,1647,-1,451,2,1649,0,270,0,1656,1,245,-1,1657,3,721,-4,1658,0,34,0,1659,0,139,0,1666,-1,388,2,1667,0,98,0,1668,0,177,0,1669,-2,765,3,1670,0,199,0,1671,1,816,-1,1672,0,593,0,1673,1,226,-1,1675,0,433,0,1676,-2,782,2,1677,-1,664,1,1678,0,215,0,1723,0,-2,0,1730,-28,42,-19,1731,-37,13,-26,1874,-101,8,-70,1875,-91,35,-63,1876,-90,37,-63,1877,-49,-6,-34,1878,-59,-6,-41,1879,-1,72,0,1880,0,214,0,1881,-4,127,-1,1882,4,127,1,1883,9,199,2,1884,9,202,2,1887,0,-1,0,1888,-10,-403,-2,1889,-4,-220,-1,1890,-9,-379,-2,1891,-14,-476,-3,1896,-1,-80,0,1934,9,216,2,1935,5,207,1,1936,5,202,1,1953,-6,-56,1,1956,-13,21,3,1958,-28,-23,6,1959,-35,37,7,1965,-1,-141,0,1966,-16,-121,3,1967,-14,-112,3,1968,4,-94,-1,1969,27,-372,-6,1970,12,-180,-3,1973,11,-246,-2,1974,25,-405,-5,1975,22,-401,-5,1984,12,-216,-3,1986,2,-82,0,1999,124,586,-87,2000,0,33,0,2002,16,133,-11,2010,51,269,-35,2011,90,479,-63,2012,83,472,-58,2054,41,224,-29,2055,9,95,-6,2056,58,294,-41,2059,-61,61,-42,2060,-66,33,-46,2062,0,3,0,2070,0,1,0,2071,-16,-1,-11,2074,-9,-2,-6,2075,-5,121,-1,2076,-9,-173,-2,2077,-5,-203,-1,2091,2,102,0,2096,-28,36,6,2098,15,-192,-3,2101,42,-592,-9,2103,84,372,-59,2106,46,338,-32,2113,-71,11,-50,2114,-34,27,-24],"398419467":[1323,1,60,0,1325,0,52,0,1326,-1,278,-1,1327,-2,116,-1,1328,-9,300,-7,1329,-9,298,-6,1330,-1,277,0,1331,0,171,0,1332,3,176,2,1333,8,289,6,1334,10,330,7,1335,4,175,3,1344,1,99,1,1345,10,354,7,1346,7,277,5,1347,0,31,0,1358,-1,69,-1,1359,-13,328,-9,1360,-13,332,-9,1361,-4,163,-3,1371,0,7,0,1372,0,52,0,1373,4,449,1,1374,4,565,1,1375,5,589,1,1376,0,610,0,1377,0,599,0,1378,-5,417,-1,1379,-2,283,-1,1382,-3,227,-1,1383,-8,361,-2,1384,-5,415,-1,1385,-7,365,-2,1386,0,49,0,1387,0,7,0,1395,5,440,6,1396,8,645,11,1397,-2,639,-2,1398,-1,645,-1,1399,0,648,-1,1400,5,644,6,1401,0,494,0,1403,0,9,0,1404,0,29,0,1405,-11,352,-15,1406,-9,514,-12,1407,-5,432,-7,1408,-6,567,-8,1409,-11,461,-15,1410,-6,279,-8,1411,-1,444,-1,1415,0,1,0,1420,-12,286,-17,1421,-6,168,-8,1429,5,356,7,1430,0,41,0,1431,10,536,13,1432,10,613,13,1433,5,501,6,1434,0,8,0,1435,0,95,1,1436,7,643,10,1443,2,282,1,1444,1,201,0,1445,0,372,0,1451,4,387,1,1460,-2,119,0,1461,-26,138,6,1462,-62,218,14,1463,-85,261,19,1464,-75,274,17,1465,0,17,0,1470,-33,142,7,1483,-53,203,12,1485,0,173,0,1486,25,194,-6,1490,0,1,0,1491,87,415,-19,1492,1,34,0,1493,67,339,-15,1495,42,218,-9,1496,35,248,-8,1511,15,0,-11,1512,7,0,-5,1513,28,0,-20,1514,0,38,0,1515,-3,59,2,1596,-3,58,2,1598,-31,291,22,1599,-13,170,10,1600,-11,134,8,1601,-24,201,17,1602,2,136,-1,1603,-22,188,15,1604,-30,297,21,1605,-7,114,5,1606,3,133,-2,1607,27,0,-19,1608,38,0,-27,1609,40,0,-28,1610,17,0,-12,1611,6,0,-4,1615,12,0,-9,1616,0,93,0,1645,0,13,0,1646,0,37,0,1647,0,426,0,1649,0,381,0,1651,0,1,0,1652,0,392,0,1653,0,365,0,1654,0,16,0,1656,0,322,0,1657,0,464,0,1658,0,168,0,1659,0,254,0,1666,0,416,0,1667,0,250,0,1668,0,309,0,1669,0,525,0,1670,0,382,0,1671,0,618,0,1672,0,621,0,1673,0,502,0,1674,0,549,0,1675,0,622,0,1676,0,542,0,1677,0,565,0,1678,0,431,0,1721,0,1,0,1722,0,12,0,1723,0,33,0,1730,-4,197,-3,1731,-5,200,-4,1874,-14,334,-10,1875,-12,322,-9,1876,-12,320,-8,1877,-8,231,-5,1878,-9,260,-6,1879,-1,343,0,1880,0,590,0,1881,-2,513,0,1882,2,210,0,1883,3,289,1,1884,3,349,1,1887,0,23,0,1888,-6,312,-1,1889,-3,251,-1,1890,-5,343,-1,1891,-7,383,-2,1895,0,17,0,1896,-1,102,0,1919,0,14,0,1923,0,5,0,1924,-1,66,-2,1933,0,24,0,1934,3,423,1,1935,3,575,1,1936,2,400,0,1946,0,2,0,1953,-13,101,3,1956,-31,160,7,1958,-60,231,13,1959,-75,282,17,1965,-2,204,0,1966,-31,175,7,1967,-29,173,7,1968,11,143,-2,1969,52,290,-12,1970,25,237,-6,1973,31,236,-7,1974,66,368,-15,1975,57,345,-13,1984,34,217,-8,1986,9,100,-2,1988,0,6,0,1999,36,0,-26,2000,4,0,-3,2002,12,0,-9,2010,28,0,-20,2011,30,0,-22,2012,24,0,-17,2023,0,5,0,2054,24,0,-17,2055,11,0,-8,2056,31,0,-22,2058,0,2,0,2059,-8,295,-6,2060,-9,284,-6,2061,0,7,0,2062,0,51,0,2069,0,7,0,2070,0,48,0,2071,-3,135,-2,2074,-3,120,-2,2075,-3,519,-1,2076,-5,413,-1,2077,-3,196,-1,2090,0,21,0,2091,1,357,0,2096,-63,211,14,2098,30,234,-7,2101,64,312,-14,2103,41,0,-29,2106,15,0,-11,2113,-10,283,-7,2114,-5,200,-3],"3659634177":[1320,0,40,0,1322,0,27,0,1323,-8,515,-6,1324,-8,123,-5,1325,-92,521,-65,1326,-89,518,-63,1327,-5,518,-3,1328,1,302,0,1329,21,291,15,1330,83,734,59,1331,64,504,45,1332,22,267,15,1341,1,63,1,1342,60,514,43,1343,45,435,32,1344,0,6,0,1355,-2,45,-1,1356,-80,317,-56,1357,-132,527,-93,1358,-24,178,-17,1370,95,144,21,1371,74,-96,17,1372,94,-53,21,1373,2,-285,0,1374,-2,-285,-1,1375,-92,-434,-20,1376,-31,-234,-7,1379,-43,-287,-10,1380,-101,-457,-23,1381,-87,-439,-19,1382,-109,-528,-24,1383,0,-11,0,1392,2,54,3,1393,31,278,42,1394,-4,249,-6,1395,-1,218,-2,1396,0,226,0,1397,18,251,24,1398,0,68,0,1405,-7,77,-9,1406,-22,101,-30,1407,-3,33,-4,1408,-1,62,-1,1417,-15,52,-20,1418,0,8,0,1426,0,29,0,1428,19,209,26,1429,20,211,27,1430,5,95,7,1433,28,269,38,1440,36,66,8,1441,30,2,7,1442,2,-134,0,1448,110,137,25,1456,-1,18,0,1457,-23,137,5,1458,-73,239,17,1459,-86,360,19,1460,-74,347,17,1461,0,1,0,1466,-28,173,6,1478,2,29,0,1479,-58,201,13,1481,-1,33,0,1482,24,-90,-5,1487,93,-343,-21,1488,0,-7,0,1489,85,-334,-19,1490,67,-181,-15,1491,72,-174,-16,1492,34,-182,-8,1507,31,-41,-22,1508,10,7,-7,1509,118,15,-85,1510,0,8,0,1511,0,27,0,1592,0,6,0,1594,-115,597,82,1595,-39,317,28,1596,-37,288,27,1597,-107,495,77,1598,6,150,-5,1599,-58,280,41,1600,-78,440,56,1601,-2,54,1,1602,10,146,-8,1603,115,24,-83,1604,168,-118,-121,1605,171,-117,-122,1606,66,-65,-48,1607,3,-12,-2,1611,48,25,-34,1612,-1,91,0,1643,-17,173,23,1645,-5,101,6,1648,7,169,-9,1649,20,293,-26,1652,19,275,-25,1653,34,411,-45,1654,0,28,0,1655,3,88,-3,1662,-17,154,22,1663,0,21,0,1664,-2,55,2,1665,-27,292,37,1666,0,82,-1,1667,4,328,-5,1668,1,325,-2,1669,27,374,-37,1670,16,343,-22,1671,0,321,0,1672,-25,294,33,1673,-15,287,21,1674,0,100,0,1726,-19,172,-14,1727,-37,226,-26,1869,-136,520,-96,1870,-102,456,-72,1871,-118,536,-83,1872,-42,193,-29,1873,-79,352,-56,1874,-13,-162,-3,1875,4,-278,1,1876,-39,-314,-9,1877,35,70,8,1878,74,119,16,1881,0,-1,0,1882,-61,-315,-14,1883,-33,-238,-7,1884,-66,-377,-15,1885,-125,-556,-28,1890,-5,-72,-1,1925,83,-10,18,1926,49,-247,11,1927,47,-233,10,1940,-12,50,3,1943,-27,181,6,1945,-64,257,15,1946,-78,356,18,1951,-3,35,1,1952,-38,89,9,1953,-33,91,8,1954,10,-10,-2,1955,62,-172,-14,1956,29,-22,-6,1959,30,-158,-7,1960,66,-278,-15,1961,60,-262,-14,1969,31,-148,-7,1971,4,-54,-1,1982,155,-82,-111,1983,1,-9,-1,1985,31,-39,-22,1993,125,-101,-89,1994,137,-66,-98,1995,106,28,-76,2035,88,-71,-63,2036,17,-26,-12,2037,120,-94,-86,2039,-59,373,-42,2040,-39,214,-28,2042,-1,42,-1,2049,0,30,0,2050,-17,121,-12,2054,-13,114,-9,2055,-45,-320,-10,2056,-80,-425,-18,2057,-34,-200,-8,2071,16,-113,4,2077,36,-26,-8,2080,97,-328,-22,2082,176,-119,-126,2085,59,-33,-42,2092,-43,200,-30,2093,-20,147,-14],"4165120430":[1320,9,105,7,1322,0,50,0,1323,-8,176,-6,1324,-22,51,-16,1325,-88,110,-61,1326,-85,110,-59,1327,-4,181,-3,1328,1,126,1,1329,34,250,24,1330,79,380,55,1331,94,490,66,1332,43,294,30,1341,21,189,14,1342,91,502,63,1343,68,352,47,1344,8,99,6,1352,0,1,0,1355,-23,14,-16,1356,-120,79,-83,1357,-125,88,-87,1358,-48,43,-34,1369,0,13,0,1370,103,357,22,1371,74,324,16,1372,90,338,19,1373,2,359,0,1374,-2,361,-1,1375,-87,433,-19,1376,-36,270,-8,1379,-51,301,-11,1380,-131,527,-28,1381,-87,437,-19,1382,-121,518,-26,1383,0,37,0,1384,0,1,0,1392,10,219,14,1393,23,377,31,1394,-4,480,-5,1395,-2,482,-3,1396,-1,466,-1,1397,7,227,10,1398,0,275,0,1400,0,1,0,1401,0,23,0,1402,-28,384,-37,1403,-24,407,-33,1404,-13,316,-18,1405,-15,430,-21,1406,-30,410,-40,1407,-13,243,-18,1408,-2,296,-3,1417,-31,387,-42,1418,-12,200,-16,1426,12,159,16,1427,0,5,0,1428,15,151,21,1433,18,348,24,1440,45,186,10,1441,37,204,8,1442,3,197,1,1448,118,347,25,1456,-2,97,0,1457,-25,215,5,1458,-53,297,12,1459,-67,428,15,1460,-60,430,13,1461,0,35,0,1464,0,4,0,1466,-31,261,7,1477,0,5,0,1478,1,153,0,1479,-41,256,9,1480,0,3,0,1481,-1,157,0,1482,24,49,-5,1486,0,1,0,1487,78,47,-17,1488,2,6,0,1489,72,50,-16,1490,51,69,-11,1491,51,70,-11,1492,35,32,-8,1507,40,184,-28,1508,17,151,-12,1509,87,395,-62,1510,0,89,0,1511,-4,124,3,1592,-1,54,1,1594,-80,608,57,1595,-36,382,25,1596,-31,382,22,1597,-79,647,56,1598,5,483,-3,1599,-58,531,41,1600,-66,528,47,1601,-9,144,6,1602,8,478,-6,1603,85,394,-60,1604,121,376,-86,1605,126,393,-89,1606,53,251,-38,1607,12,73,-8,1611,39,268,-27,1612,-1,312,1,1641,0,8,0,1642,0,20,1,1643,-15,137,20,1644,0,1,0,1645,-7,110,9,1647,0,6,0,1648,8,205,-11,1649,16,359,-22,1650,0,47,0,1651,0,4,0,1652,19,414,-25,1653,16,302,-22,1654,9,246,-12,1655,9,225,-12,1662,-17,149,23,1663,-9,95,12,1664,-7,92,9,1665,-13,139,17,1666,1,159,-2,1667,2,228,-3,1668,1,226,-2,1669,13,254,-18,1670,9,235,-11,1671,0,223,-1,1672,-11,147,15,1673,-7,166,10,1674,0,166,0,1719,0,12,0,1726,-41,79,-28,1727,-58,63,-40,1869,-128,80,-89,1870,-114,106,-79,1871,-113,107,-79,1872,-78,39,-55,1873,-89,45,-62,1874,-15,228,-3,1875,5,351,1,1876,-37,379,-8,1877,43,213,9,1878,83,322,18,1881,0,15,0,1882,-95,443,-20,1883,-45,296,-10,1884,-85,443,-18,1885,-120,504,-26,1889,0,11,0,1890,-12,120,-3,1911,0,10,0,1915,0,3,0,1916,-2,70,-3,1924,0,6,0,1925,86,346,19,1926,46,314,10,1927,46,309,10,1940,-13,110,3,1943,-29,275,6,1945,-48,320,11,1946,-60,430,13,1951,-2,152,1,1952,-27,166,6,1953,-24,162,5,1954,10,79,-2,1955,47,69,-10,1956,20,113,-4,1959,30,39,-7,1960,59,42,-13,1961,52,52,-12,1969,34,22,-8,1971,11,12,-2,1973,0,3,0,1982,114,411,-80,1983,6,69,-4,1984,0,13,0,1985,34,152,-24,1992,0,14,0,1993,91,332,-64,1994,98,407,-69,1995,77,392,-54,2006,0,28,0,2011,0,1,0,2016,0,15,0,2035,74,237,-52,2036,28,125,-20,2037,96,305,-68,2038,0,14,0,2039,-76,109,-53,2040,-81,94,-57,2041,-2,14,-1,2042,-14,31,-10,2048,-3,7,-2,2049,-15,24,-10,2050,-43,32,-30,2053,0,1,0,2054,-38,24,-27,2055,-43,382,-9,2056,-80,433,-17,2057,-49,264,-10,2070,0,2,0,2071,20,178,4,2077,25,115,-6,2080,71,58,-16,2082,129,381,-91,2085,47,268,-33,2086,0,18,0,2092,-91,73,-63,2093,-50,75,-35]};

const profile708={"1545556979":[1260,9446,1261,2309,1262,7038,1263,8636,1264,7289,1265,6195,1266,1708,1267,1081,1271,86,1278,55,1279,44,1283,142,1284,319,1289,907,1290,4483,1291,4448,1292,1665,1294,781,1295,103,1297,1991,1298,470,1299,2128,1300,4651,1301,8027,1302,4382,1303,9212,1304,6089,1305,5375,1306,3911,1307,1189,1308,304,1309,519,1310,495,1391,1109,1392,1195,1393,6585,1394,5987,1395,211,1412,564,1422,467,1424,6044,1425,5174,1426,7390,1427,9209,1428,4917,1429,770,1430,3892,1434,2113,1435,3961,1554,495,1557,519,1558,1952,1559,1189,1560,304,1562,44,1563,55,1565,319,1569,3911,1570,6089,1571,9212,1572,4382,1573,4651,1574,470,1575,2128,1576,1665,1577,1991,1578,4737,1579,4448,1580,8027,1581,6856,1582,8180,1583,10209,1584,7014,1585,6021,1586,5174,1588,467,1624,1550,1640,5375,1641,9528,1642,11538,1643,8518,1644,7283,1645,3786,1646,3796,1648,2113,1649,55,1661,564,1662,1213,1663,6614,1664,5987,1665,4929,1667,811,1668,293,1679,9423,1680,7425,1681,1108,1695,1081,1700,86,1702,907,1703,1708,1704,6787,1706,103,1710,167,1714,142,1715,781,1785,1550,1786,1952,1810,9820,1811,8180,1812,6856,1813,167,1904,6752,1905,3554,2025,3272,2026,866,2027,3792,2028,6516,2081,3272,2082,866],"494627402":[938,339,940,687,941,6633,942,9446,944,2309,945,7423,946,7038,947,9167,948,8636,949,8467,950,5971,951,7208,952,7289,953,1081,956,5349,957,495,959,202,1052,1109,1055,6044,1169,202,1170,495,1173,8180,1174,10209,1175,11179,1176,8467,1177,7551,1178,7401,1179,6804,1180,6021,1208,106,1209,1550,1255,2729,1256,5349,1257,9528,1258,8348,1259,7301,1260,12668,1261,11538,1262,9049,1263,8518,1264,7425,1265,1108,1271,687,1272,339,1291,1081,1349,106,1350,2729,1351,1550,1367,9820,1368,8851,1369,8180],"398419467":[1260,3521,1261,2429,1262,7441,1263,4558,1265,1346,1266,2397,1271,121,1278,48,1283,171,1284,354,1289,1362,1290,3899,1291,4371,1292,1533,1294,800,1295,126,1297,1952,1298,365,1299,1896,1300,4470,1301,7905,1302,4347,1303,7088,1304,3612,1305,3285,1306,2337,1307,517,1308,159,1309,264,1310,264,1391,841,1392,835,1393,5850,1394,5836,1395,791,1401,175,1411,58,1412,354,1422,1574,1424,1760,1425,3736,1426,6045,1427,9496,1428,5080,1429,1719,1430,3772,1431,581,1432,664,1433,633,1434,2847,1435,3901,1554,264,1557,264,1558,859,1559,517,1560,159,1563,48,1565,354,1569,2337,1570,3612,1571,7088,1572,4347,1573,4470,1574,365,1575,1896,1576,1533,1577,1952,1578,3702,1579,4371,1580,7905,1581,6130,1582,6267,1583,8142,1585,1138,1586,3115,1588,1574,1624,683,1640,2903,1641,3521,1642,7441,1643,5683,1644,6188,1645,3577,1646,3587,1647,108,1648,2821,1649,314,1661,354,1662,835,1663,5571,1664,5836,1665,4831,1666,190,1667,1226,1668,472,1670,44,1678,122,1679,9248,1680,2429,1681,841,1700,121,1702,1362,1703,2397,1704,1346,1706,126,1710,163,1714,171,1715,800,1785,683,1786,859,1810,8715,1811,4978,1812,6130,1813,163,1904,6298,1905,3287,2025,3090,2026,555,2027,3548,2028,6303,2081,3090,2082,555],"3978327364":[942,3108,944,2429,945,7131,946,7441,947,4795,948,4558,949,4053,950,1827,951,587,956,3285,957,264,959,86,995,321,1052,841,1055,1760,1169,86,1170,264,1173,5020,1174,6913,1175,6655,1176,5076,1179,1253,1180,1138,1209,683,1256,2903,1257,3108,1260,7153,1261,7441,1262,5249,1263,5683,1264,2429,1265,841,1290,321,1350,1450,1351,683,1367,7487,1368,6655,1369,3741],"3659634177":[1257,10189,1258,2002,1259,7076,1260,8627,1261,6407,1262,6895,1263,1452,1268,90,1275,88,1276,70,1280,183,1281,421,1286,793,1287,4435,1288,3950,1289,1217,1291,732,1292,124,1294,1734,1295,275,1296,1523,1297,4016,1298,7352,1299,4144,1300,8924,1301,7105,1302,6392,1303,4327,1304,1506,1305,399,1306,716,1307,725,1389,1099,1390,5241,1391,5974,1409,607,1419,308,1421,5869,1422,4991,1423,7346,1424,8938,1425,4547,1426,323,1427,4328,1431,1803,1432,3575,1550,725,1553,716,1554,1659,1555,1506,1556,399,1558,70,1559,88,1561,421,1565,4327,1566,6248,1567,7285,1568,4144,1569,4016,1570,275,1571,1523,1572,1217,1573,1734,1574,4435,1575,3950,1576,7352,1577,6315,1578,7624,1579,7217,1580,6407,1581,5869,1582,4991,1584,308,1620,2137,1636,6306,1637,3770,1638,7076,1639,8751,1640,7402,1641,4437,1642,3575,1644,1803,1657,607,1658,1099,1659,4934,1660,5974,1661,4548,1663,305,1675,8938,1676,2002,1696,90,1698,793,1699,1452,1700,6560,1702,124,1706,217,1710,183,1711,732,1781,2137,1782,2558,1806,9521,1807,7624,1808,6315,1809,217,1897,6214,1898,3405,1899,2056,2008,3283,2009,776,2010,3520,2011,3408,2012,6208,2061,3283,2062,776,2063,3410],"3562925829":[941,6564,942,9309,944,2002,945,7407,946,7076,947,8585,948,8627,949,7893,950,5721,951,6711,952,6216,956,6296,957,725,959,347,1055,5869,1169,347,1170,725,1173,7624,1174,7217,1175,6758,1176,7893,1177,7634,1178,8129,1179,6615,1180,5869,1208,248,1209,2137,1255,3425,1256,6149,1257,2939,1260,6931,1261,7076,1262,8585,1263,8751,1264,2002,1349,248,1350,3425,1351,2137,1367,9521,1368,8776,1369,7624],"4165120430":[1257,8703,1258,2535,1259,7612,1260,7519,1261,8381,1262,7325,1263,2781,1264,1914,1268,132,1275,63,1280,176,1281,387,1285,49,1286,1349,1287,4781,1288,4356,1289,1519,1291,797,1292,134,1294,1977,1295,350,1296,1870,1297,4430,1298,7854,1299,4318,1300,8843,1301,3996,1302,3620,1303,2573,1304,629,1305,194,1306,332,1307,344,1388,780,1389,736,1390,6024,1391,5742,1392,248,1409,299,1419,1396,1421,5019,1422,3559,1423,6048,1424,8867,1425,4554,1426,834,1427,2572,1431,2634,1550,344,1553,332,1554,457,1555,629,1556,194,1559,63,1561,387,1565,2573,1566,3996,1567,7066,1568,4318,1569,4430,1570,350,1571,1870,1572,1519,1573,1977,1574,4781,1575,4356,1576,7854,1577,6806,1578,8144,1579,7269,1580,8123,1581,6034,1582,6152,1584,1396,1620,842,1636,3620,1637,3515,1638,7612,1639,8800,1640,7329,1641,3859,1642,3909,1644,2637,1657,299,1658,736,1659,5732,1660,5742,1661,4491,1663,637,1664,106,1675,8804,1676,2535,1677,780,1691,1914,1696,132,1698,1349,1699,2781,1700,7049,1701,49,1702,134,1706,192,1710,176,1711,797,1781,842,1782,1043,1806,9959,1807,8144,1808,6806,1809,192,1897,6162,1898,3191,1899,1625,2008,3016,2009,467,2010,3434,2011,3047,2012,6173,2061,3016,2062,467,2063,2919],"271972588":[941,6777,942,8679,944,2535,945,7797,946,7612,947,8410,948,7871,949,8153,950,5814,951,7034,952,7587,953,1914,956,3620,957,344,959,124,995,259,1052,780,1055,5019,1169,124,1170,344,1173,8144,1174,7269,1175,6815,1176,8238,1177,8049,1178,8602,1179,6829,1180,6034,1209,842,1255,1647,1256,3620,1257,3146,1260,7245,1261,7612,1262,9002,1263,9152,1264,2535,1265,780,1290,259,1291,1914,1350,1647,1351,842,1367,9959,1368,8953,1369,8144]};

const cover765={"1178738624":0.9183659,"3718938686":0.5004878};
function fitCollars683(st,teeth){
    st.cover765=0;
    const gum=st.recOf('gums');
    if (!gum)return;
    if (gum.frame683) {
        for(const [attr,base] of gum.frame683) {
            attr.array.set(base);
            attr.needsUpdate=true;
        }
        gum.frame683=null;
    }
    const gums=gum.geo;
    if(!teeth?.index || !gums?.index)return;
    function hash(a){
        let h=2166136261;
        for (let i=0;i<a.length;i++)h=Math.imul(h^a[i],16777619);
        return h>>>0;
    }
    function key(g){
        const p=g.attributes.position.array;
        return p instanceof Float32Array ? hash(new Uint32Array(p.buffer,p.byteOffset,p.length)):null;
    }
    const arch=key(teeth);
    const profile=collars683.find(a=>a.teeth.rest===arch);
    if(!profile || profile.gums.rest!==key(gums) ||
       hash(teeth.index.array)!==profile.teeth.index || hash(gums.index.array)!==profile.gums.index)return;
    st.cover765=cover765[arch]||0;

    gum.moved=true;
    gum.frame683=[];
    if(teeth.attributes.tangent && !teeth._rest236)
        teeth._rest236=teeth.attributes.tangent.array.slice();
    for(const [geo,record]of [[teeth,profile.teeth],[gums,profile.gums]]){
        const {position,normal,tangent}=geo.attributes;
        const p=position.array, f=geo.index.array;
        const {wid,nw}=weldIds(p,position.count,1e7);
        const frame=()=>surfaceNormals(p,f,wid,nw,new Float64Array(p.length),new Float64Array(nw*3));
        const before=frame(), step=record.step;
        for(let j=0;j<step.length;j+=2)p[3*step[j]+1]+=step[j+1]/8388608;

        if (geo===teeth && edge698[arch]) {
            const edits=edge698[arch];
            for(let j=0;j<edits.length;j+=4) {
                const o=3*edits[j];
                for(let k=0;k<3;k++)p[o+k]+=edits[j+k+1]*1e-6;
            }
        }
        const seat=profile708[record.rest];
        if (seat) {
            for(let j=0;j<seat.length;j+=2)p[3*seat[j]+1]+=seat[j+1]/8388608;
        }
        const after=frame();
        for(const attr of [normal,tangent]){
            if(!attr)continue;
            const a=attr.array;
            if(geo===gums)gum.frame683.push([attr,a.slice()]);
            for(let i=0;i<position.count;++i){
                const j=3*i, o=attr.itemSize*i;
                if(before[j]===after[j] && before[j+1]===after[j+1] && before[j+2]===after[j+2])continue;
                turnInto(a,o,before[j],before[j+1],before[j+2],after[j],after[j+1],after[j+2],a[o],a[o+1],a[o+2]);
            }
            attr.needsUpdate=true;
        }
        position.needsUpdate=true;
        dropBounds(geo);
    }
}

function fitEdges545(geo) {
    const pos=geo.attributes.position, idx=geo.index.array, P=pos.array;
    const hash=a=>{
        let h=2166136261;
        for (let i=0;i<a.length;i++) h=Math.imul(h^a[i],16777619);
        return h>>>0;
    };
    const key=hash(new Uint32Array(P.buffer,P.byteOffset,P.length));
    const profile=incisal545.find(x=>x.key===key);
    if (!profile || hash(idx)!==profile.index) return;
    const {wid,nw}=weldIds(P,pos.count,1e7);
    const frame=()=>surfaceNormals(P,idx,wid,nw,new Float64Array(P.length),new Float64Array(3*nw));
    const a=frame(), dy=profile.dy;
    for (let j=0;j<dy.length;j+=2) P[3*dy[j]+1]+=dy[j+1]*1e-6;
    const b=frame(), t=geo.attributes.tangent;

    if(t && !geo._rest236) geo._rest236=t.array.slice();
    for(const attr of [geo.attributes.normal,t]){
        if (!attr)continue;
        const src=attr.array;
        for(let i=0;i<pos.count;i++){
            const j=3*i,k=i*attr.itemSize;
            if(a[j]===b[j] && a[j+1]===b[j+1] && a[j+2]===b[j+2])continue;
            turnInto(src,k,a[j],a[j+1],a[j+2],b[j],b[j+1],b[j+2],src[k],src[k+1],src[k+2]);
        }
        attr.needsUpdate=true;
    }
    pos.needsUpdate=true;
    dropBounds(geo);
}
const incisal545=[{"key":4090991521,"index":4107630988,"dy":[191,-56,192,-115,212,-1077,213,-1038,223,-136,226,-121,227,-127,232,-403,233,-339,234,-418,235,-323,236,-420,237,-420,238,-132,239,-130,240,-413,241,-364,242,-357,243,-245,244,-369,245,-420,246,-402,247,-264,248,-240,249,-351,250,-254,251,-159,252,-155,258,-34,263,-82,264,-195,265,-1029,266,-1184,275,-794,277,-534,282,-92,283,-702,284,-853,285,-242,286,-738,288,-888,296,-213,300,-98,301,-205,302,-130,303,-1,304,-1,306,-11,507,-128,508,-126,509,-112,510,-55,511,-346,512,-400,513,-407,514,-407,515,-407,516,-390,517,-131,538,-71,542,-821,543,-1003,544,-1346,545,-1364,546,-516,562,-628,563,-1,565,-86,566,-642,567,-786,568,-605,569,-738,570,-653,571,-786,573,-81,575,-755,576,-214,577,-621,579,-117,588,-1,591,-33,592,-199,593,-126,594,-95,595,-329,596,-313,597,-405,598,-123,628,-73,629,-945,630,-1411,631,-1410,632,-1411,633,-1411,634,-849,635,-1392,636,-619,637,-375,638,-1261,639,-1166,640,-403,641,-661,642,-1367,643,-1266,688,-208,689,-212,690,-114,691,-697,692,-745,693,-188,694,-706,695,-747,696,-786,697,-742,698,-83,706,-45,707,-768,708,-639,709,-1321,710,-390,711,-1127,712,-1364,720,-362,726,-80,727,-189,754,-1041,755,-913,756,-1144,757,-995,758,-1364,759,-1363,760,-598,761,-1224,762,-1219,764,-11,765,-1,766,-154,797,-353,798,-358,799,-238,800,-246,801,-256,802,-151,803,-232,804,-389,805,-340,848,-51,899,-98,900,-235,902,-240,903,-834,904,-788,905,-129,906,-842,907,-1,908,-725,909,-709,910,-888,911,-838,912,-888,913,-844,914,-683,925,-797,926,-94,1320,144,1322,148,1323,439,1324,194,1325,460,1326,457,1327,442,1328,327,1329,354,1330,495,1331,488,1332,332,1333,2,1341,187,1342,467,1343,462,1344,123,1352,13,1355,125,1356,429,1357,402,1358,182,1368,-7,1369,-11,1370,-51,1371,22,1372,23,1373,193,1374,110,1375,5,1376,-28,1379,-27,1380,-145,1381,-90,1382,-132,1383,-12,1384,-8,1392,58,1393,531,1394,642,1395,686,1396,592,1397,537,1398,128,1402,236,1403,637,1404,171,1405,543,1406,591,1407,66,1408,77,1417,181,1418,15,1426,20,1428,186,1429,244,1430,146,1433,625,1440,-25,1441,-27,1442,-26,1448,-41,1456,48,1457,49,1458,320,1459,160,1460,123,1461,19,1464,13,1466,46,1476,10,1477,19,1478,368,1479,294,1480,13,1481,424,1482,51,1486,14,1487,1,1488,22,1489,8,1490,120,1491,167,1492,48,1507,39,1508,67,1509,200,1510,65,1511,59,1592,63,1593,1,1594,249,1595,173,1596,177,1597,235,1598,182,1599,202,1600,225,1601,87,1602,179,1603,197,1604,175,1605,143,1606,144,1607,36,1608,5,1611,138,1612,142,1643,292,1645,175,1648,205,1649,282,1652,217,1653,707,1654,18,1655,79,1662,222,1663,24,1664,69,1665,635,1666,92,1667,768,1668,821,1669,762,1670,650,1671,708,1672,747,1673,642,1674,153,1717,-6,1718,-7,1719,-10,1726,333,1727,328,1869,415,1870,463,1871,457,1872,294,1873,291,1874,-28,1875,85,1876,91,1877,-26,1878,-38,1880,-4,1881,-10,1882,-53,1883,-28,1884,-62,1885,-234,1889,-10,1890,-18,1918,-1,1919,-2,1922,-3,1924,-9,1925,-47,1926,165,1927,60,1929,-3,1940,49,1941,6,1942,5,1943,48,1944,5,1945,212,1946,178,1951,335,1952,429,1953,278,1954,50,1955,183,1956,278,1957,2,1958,3,1959,50,1960,47,1961,50,1969,45,1970,4,1971,32,1973,18,1974,6,1982,203,1983,62,1984,22,1985,88,1986,5,1992,29,1993,171,1994,201,1995,188,2035,103,2036,35,2037,98,2038,16,2039,446,2040,423,2041,72,2042,153,2048,61,2049,143,2050,226,2053,19,2054,154,2055,180,2056,-19,2057,-25,2058,-2,2070,-9,2071,-27,2077,377,2079,7,2080,-61,2082,157,2085,146,2086,30,2092,400,2093,336]},{"key":2686486794,"index":4107630988,"dy":[1320,101,1322,108,1323,312,1324,126,1325,327,1326,329,1327,309,1328,233,1329,267,1330,357,1331,367,1332,256,1333,2,1341,138,1342,346,1343,328,1344,94,1352,11,1355,79,1356,285,1357,256,1358,101,1368,-7,1369,-11,1370,-68,1371,-20,1372,-26,1373,114,1374,51,1375,-34,1376,-29,1379,-27,1380,-93,1381,-169,1382,-84,1383,-13,1384,-8,1392,45,1393,386,1394,467,1395,498,1396,429,1397,390,1398,94,1402,173,1403,462,1404,126,1405,394,1406,430,1407,54,1408,61,1417,133,1418,14,1426,16,1428,135,1429,177,1430,107,1433,453,1440,-25,1441,-27,1442,-27,1448,-63,1456,48,1457,49,1458,267,1459,138,1460,105,1461,19,1464,13,1466,46,1476,10,1477,19,1478,307,1479,249,1480,13,1481,342,1482,52,1486,15,1487,48,1488,23,1489,51,1490,32,1491,128,1492,49,1507,-45,1508,-2,1509,67,1510,24,1511,16,1592,32,1593,1,1594,128,1595,96,1596,87,1597,97,1598,49,1599,68,1600,103,1601,37,1602,52,1603,69,1604,30,1605,-3,1606,40,1607,-14,1608,1,1611,47,1612,46,1643,225,1645,136,1648,160,1649,220,1652,169,1653,546,1654,17,1655,68,1662,172,1663,20,1664,57,1665,490,1666,78,1667,593,1668,632,1669,586,1670,501,1671,545,1672,576,1673,495,1674,119,1717,-6,1718,-7,1719,-10,1726,245,1727,228,1869,270,1870,331,1871,324,1872,183,1873,174,1874,-28,1875,36,1876,38,1877,-27,1878,-44,1880,-4,1881,-11,1882,-44,1883,-28,1884,-63,1885,-239,1889,-10,1890,-18,1918,-1,1919,-2,1922,-4,1924,-10,1925,-83,1926,92,1927,16,1929,-3,1940,49,1941,6,1942,6,1943,48,1944,5,1945,176,1946,144,1951,287,1952,352,1953,243,1954,50,1955,96,1956,236,1957,3,1958,3,1959,51,1960,57,1961,47,1969,46,1970,5,1971,33,1973,19,1974,7,1982,71,1983,15,1984,-1,1985,4,1986,-4,1992,12,1993,35,1994,73,1995,64,2035,-11,2036,-31,2037,-34,2038,16,2039,323,2040,303,2041,57,2042,116,2048,42,2049,100,2050,147,2053,13,2054,91,2055,103,2056,-100,2057,-25,2058,-3,2070,-9,2071,-27,2077,298,2079,8,2080,-74,2082,12,2085,55,2086,11,2092,266,2093,248]},{"key":2280017788,"index":549968647,"dy":[284,-18,285,-145,286,-177,287,-49,288,-153,290,-185,298,-43,564,-360,565,-1,567,-51,568,-370,569,-451,570,-350,571,-425,572,-373,573,-451,575,-44,577,-432,578,-119,579,-353,654,-1,655,-255,656,-260,657,-294,658,-294,659,-261,660,-294,661,-7,664,-48,665,-9,669,-44,671,-102,676,-102,677,-255,678,-291,690,-122,691,-123,692,-63,693,-402,694,-428,695,-104,696,-402,697,-426,698,-451,699,-424,700,-43,708,-23,730,-71,731,-289,732,-286,733,-60,734,-48,735,-285,736,-280,737,-80,738,-264,746,-82,751,-25,753,-26,832,-19,833,-91,834,-91,835,-94,836,-94,837,-83,838,-81,839,-90,840,-84,841,-92,842,-23,844,-15,850,-9,852,-282,853,-243,885,-15,886,-2,887,-83,889,-32,890,-93,891,-81,902,-21,903,-50,905,-50,906,-175,907,-165,908,-26,909,-176,911,-152,912,-148,913,-185,914,-174,915,-185,916,-175,917,-144,920,-3,921,-14,922,-77,925,-94,926,-33,927,-89,928,-165,929,-18,1323,64,1325,69,1326,179,1327,69,1328,200,1329,197,1330,182,1331,140,1332,178,1333,235,1334,252,1335,178,1336,2,1344,95,1345,228,1346,202,1347,71,1355,5,1358,36,1359,174,1360,143,1361,40,1371,14,1372,21,1373,137,1374,311,1375,322,1376,423,1377,374,1378,162,1379,51,1382,48,1383,2,1384,116,1385,6,1386,23,1387,14,1395,68,1396,638,1397,769,1398,821,1399,707,1400,646,1401,151,1405,270,1406,758,1407,198,1408,645,1409,699,1410,68,1411,86,1420,201,1421,11,1429,26,1431,228,1432,299,1433,178,1436,750,1443,46,1444,49,1445,48,1451,172,1460,-26,1461,-27,1462,27,1463,-43,1464,-55,1465,-12,1468,-8,1470,-26,1480,-6,1481,-11,1482,114,1483,28,1484,-8,1485,193,1486,-28,1490,-8,1491,-143,1492,-13,1493,-135,1494,-94,1496,-26,1511,184,1512,199,1513,460,1514,158,1515,157,1596,139,1597,4,1598,495,1599,340,1600,358,1601,495,1602,442,1603,462,1604,475,1605,205,1606,439,1607,457,1608,428,1609,402,1610,322,1611,125,1612,11,1615,327,1616,324,1647,250,1649,149,1652,165,1653,226,1656,168,1657,584,1658,9,1659,57,1666,191,1667,21,1668,57,1669,534,1670,72,1671,643,1672,687,1673,634,1674,539,1675,592,1676,628,1677,540,1678,126,1721,11,1722,15,1723,20,1730,136,1731,141,1874,156,1875,203,1876,197,1877,102,1878,87,1879,49,1880,330,1881,322,1882,48,1883,72,1884,84,1886,7,1887,18,1888,49,1889,49,1890,50,1891,-62,1895,17,1896,31,1927,2,1928,3,1931,6,1933,17,1934,215,1935,429,1936,332,1938,5,1945,5,1946,5,1953,-27,1954,-3,1955,-3,1956,-26,1957,-3,1958,-46,1959,-67,1965,83,1966,166,1967,42,1968,-27,1969,-22,1970,63,1971,-1,1972,-1,1973,-27,1974,-50,1975,-60,1984,-25,1985,-2,1986,-17,1988,-9,1989,-3,1999,463,2000,137,2001,59,2002,222,2003,19,2009,62,2010,396,2011,456,2012,445,2054,292,2055,155,2056,318,2057,41,2058,-9,2059,187,2060,184,2061,28,2062,64,2069,22,2070,59,2071,87,2074,36,2075,375,2076,176,2077,45,2078,4,2090,16,2091,48,2096,-32,2098,179,2100,-4,2101,-237,2103,415,2106,330,2107,67,2113,169,2114,143]},{"key":1629189919,"index":549968647,"dy":[1323,17,1325,25,1326,52,1327,-2,1328,67,1329,69,1330,49,1331,45,1332,87,1333,97,1334,129,1335,98,1336,1,1344,40,1345,104,1346,68,1347,35,1355,1,1358,-13,1359,29,1360,-3,1361,-44,1371,14,1372,21,1373,111,1374,258,1375,266,1376,342,1377,310,1378,127,1379,51,1382,48,1383,49,1384,33,1385,51,1386,23,1387,14,1395,56,1396,492,1397,592,1398,632,1399,546,1400,499,1401,120,1405,210,1406,583,1407,156,1408,498,1409,537,1410,55,1411,70,1420,153,1421,10,1429,22,1431,180,1432,235,1433,142,1436,578,1443,46,1444,49,1445,48,1451,144,1460,-26,1461,-27,1462,-24,1463,-65,1464,-73,1465,-11,1468,-8,1470,-25,1480,-6,1481,-11,1482,53,1483,-18,1484,-8,1485,114,1486,-28,1490,-8,1491,-89,1492,-13,1493,-83,1494,-168,1495,-35,1496,-27,1511,100,1512,129,1513,327,1514,115,1515,111,1596,104,1597,3,1598,372,1599,262,1600,268,1601,357,1602,309,1603,328,1604,350,1605,150,1606,312,1607,329,1608,283,1609,256,1610,221,1611,76,1612,8,1615,239,1616,230,1647,185,1649,112,1652,123,1653,165,1656,121,1657,423,1658,8,1659,43,1666,142,1667,18,1668,44,1669,388,1670,55,1671,466,1672,498,1673,459,1674,392,1675,430,1676,455,1677,393,1678,95,1721,11,1722,14,1723,19,1730,46,1731,39,1874,11,1875,71,1876,64,1877,-10,1878,-31,1879,49,1880,281,1881,268,1882,48,1883,67,1884,77,1886,7,1887,18,1888,57,1889,49,1890,49,1891,-72,1895,17,1896,31,1927,2,1928,3,1931,6,1933,17,1934,176,1935,352,1936,286,1938,5,1945,-3,1946,-10,1953,-27,1954,-3,1955,-3,1956,-26,1957,-3,1958,-82,1959,-102,1965,34,1966,93,1967,6,1968,-27,1969,-100,1970,21,1971,-1,1972,-2,1973,-27,1974,-41,1975,-58,1984,-25,1985,-2,1986,-17,1988,-10,1989,-3,1999,331,2000,93,2001,38,2002,141,2003,12,2009,47,2010,262,2011,329,2012,322,2054,181,2055,89,2056,187,2057,23,2058,-9,2059,64,2060,63,2061,10,2062,23,2069,-1,2070,14,2071,5,2074,-30,2075,298,2076,91,2077,45,2078,4,2090,16,2091,49,2096,-34,2098,103,2100,-4,2101,-240,2103,270,2106,241,2107,51,2113,35,2114,54]}];

function fitCrowns184(r) {
    if (!r) return;
    const g=r.geo, src=g.attributes, n=r.n;
    const P=src.position, N=src.normal, tag=src._mouth;
    if(!tag || !N || !g.index || !src.skinWeight || !src.skinIndex || !src.uv) return;
    const THREE=globalThis.THREE;
    if(!r.dental) {
        const faces=g.index.array, map=new Map(), pairs=[], out=[];
        const key=(a,b)=>Math.min(a,b)*n+Math.max(a,b);
        const id=src.skinIndex, wt=src.skinWeight;
        const midpoint=(a,b)=>{
            if(Math.min(tag.getW(a),tag.getW(b))<.69 || Math.min(tag.getZ(a),tag.getZ(b))>.70)return -1;
            const joint=id.getX(a), bone=r.mesh.skeleton.bones[joint]?.name;
            if(id.getX(b)!==joint || wt.getX(a)!==1 || wt.getX(b)!==1)return -1;
            const front=.5*(N.getZ(a)+N.getZ(b));
            if (bone!=='head' || front<.22) return -1;

            if (Math.min(tag.getZ(a),tag.getZ(b))<.24 &&
                Math.max(Math.abs(P.getX(a)),Math.abs(P.getX(b)))>.011) return -1;
            const k=key(a,b);
            if(map.has(k))return map.get(k);
            const m=pairs.length+n;
            pairs.push([a,b]);
            map.set(k,m);
            return m;
        };
        for(let i=0;i<faces.length;i+=3) {
            const abc=[faces[i],faces[i+1],faces[i+2]];
            const ids=abc.map((a,j)=>midpoint(a,abc[(j+1)%3]));
            const count=ids.filter(v=>v>=0).length;
            if(!count){out.push(...abc);continue;}
            const u=count===2 ? (ids.indexOf(-1)+1)%3 : ids.findIndex(v=>v>=0);
            const a=abc[u], b=abc[(u+1)%3], c=abc[(u+2)%3];
            const ab=ids[u], bc=ids[(u+1)%3], ca=ids[(u+2)%3];
            if(count===1)out.push(a,ab,c,ab,b,c);
            if(count===2)out.push(a,ab,c,ab,bc,c,ab,b,bc);
            if(count===3)out.push(a,ab,ca,ab,b,bc,ca,bc,c,ab,bc,ca);
        }
        const added=(out.length-faces.length)/3;
        if(!pairs.length || added>980)throw Error('Unsupported crown budget '+added);
        const geo=new THREE.BufferGeometry();
        geo.name=g.name;
        for(const [name,at] of Object.entries(src)){
            const size=at.itemSize, values=new at.array.constructor((n+pairs.length)*size);
            const dst=new THREE.BufferAttribute(values,size,at.normalized);
            for(let i=0;i<n;i++)dst.copyAt(i,at,i);
            pairs.forEach(([a,b],k)=>{
                if(name==='skinIndex'||name==='skinWeight') dst.copyAt(n+k,at,a);
                else for(let j=0;j<size;j++)dst.setComponent(n+k,j,.5*(at.getComponent(a,j)+at.getComponent(b,j)));
            });
            geo.setAttribute(name,dst);
        }
        geo.setIndex(out);
        r.dental={geo,pairs};
        r.mesh.geometry=geo;
        console.log('[crowns] added vertices, triangles',pairs.length,added);
    }
    const {geo,pairs}=r.dental;
    const p=geo.attributes.position, normal=geo.attributes.normal;
    for(let i=0;i<n;i++){p.copyAt(i,P,i);normal.copyAt(i,N,i);}
    const A=new THREE.Vector3(),B=A.clone(),U=A.clone(),V=A.clone(),T=A.clone(),offset=A.clone();
    pairs.forEach(([a,b],k)=>{
        A.fromBufferAttribute(P,a);B.fromBufferAttribute(P,b);
        U.fromBufferAttribute(N,a).normalize();V.fromBufferAttribute(N,b).normalize();
        T.subVectors(B,A);

        offset.copy(U).multiplyScalar(-U.dot(T)).addScaledVector(V,V.dot(T)).multiplyScalar(.125);
        offset.clampLength(0,Math.min(.00016,.17*T.length()));
        A.lerp(B,.5).add(offset);
        U.add(V).normalize();
        p.setXYZ(n+k,A.x,A.y,A.z);
        normal.setXYZ(n+k,U.x,U.y,U.z);
    });

    const fade = (lo,hi,x) => {
        const t=Math.min(1,Math.max(0,(x-lo)/(hi-lo)));
        return t*t*(3-2*t);
    };
    const {skinIndex,skinWeight,_mouth}=geo.attributes;
    for(let i=0;i<p.count;++i){
        const x=p.getX(i), d=Math.abs(x);
        if(d>=.0026 || skinWeight.getX(i)!==1 || r.mesh.skeleton.bones[skinIndex.getX(i)]?.name!=='head')continue;
        const z=_mouth.getZ(i);
        const f=(1-fade(.0005,.0026,d))*fade(.075,.25,z)*(1-fade(.52,.80,z));
        p.setX(i,x-Math.sign(x)*Math.min(.00011,Math.max(0,d-.00004))*f);
    }
    p.needsUpdate=normal.needsUpdate=true;
    dropBounds(geo);
}

const PUFF = { OUT_MM: 8.5, REACH_MM: 33, BESIDE_MM: [21, 2, -21], LIPS_MM: 1.4 };
function fitPuff(st, head, once) {
    const g = head.geo, i = head.mesh.morphTargetDictionary.cheekPuff; if (i == null || !st.lids) return;
    const P = g.attributes.position, N = g.attributes.normal, dp = g.morphAttributes.position[i].array, dn = g.morphAttributes.normal[i].array, n = head.n, { net, mark } = st.lids.L, { base, n0, bare } = once('mm', () => inMillimetres(st, head)), full = base.slice(), ids = [...bare];
    clear(dp); clear(dn);
    const c = [1, -1].map((s) => { const j = 3 * st.jointAt.get(s > 0 ? 'lip_corner_L' : 'lip_corner_R'), k = [1e3 * st.J[j], 1e3 * st.J[j + 1], 1e3 * st.J[j + 2]]; return { s, k, b: [k[0] + s * PUFF.BESIDE_MM[0], k[1] + PUFF.BESIDE_MM[1], k[2] + PUFF.BESIDE_MM[2]] }; });
    const wide = c[0].k[0] - c[1].k[0], my = 0.5 * (c[0].k[1] + c[1].k[1]);
    for (let v = 0; v < n; v++) {
        const k = 3 * v, x = base[k], y = base[k + 1], z = base[k + 2], q = x >= 0 ? c[0] : c[1];
        if (z < q.k[2] - 62) continue;
        const r = Math.hypot(x - q.b[0], 1.12 * (y - q.b[1]), z - q.b[2]) / PUFF.REACH_MM, near = lidStep(2, 15, Math.hypot(x - q.k[0], y - q.k[1], z - q.k[2]));
        let out = r < 1 ? PUFF.OUT_MM * (1 - r * r) ** 2 * near : 0;
        const up = Math.abs(y - my), mid = Math.max(0, 1 - (2 * x / (1.5 * wide)) ** 2);
        if (z > q.k[2] - 6) out += PUFF.LIPS_MM * mid * lidStep(6, 11, up) * (1 - lidStep(13, 21, up));
        if (!(out > 1e-3)) continue;
        let a = N.getX(v) + 0.25 * q.s, b = N.getY(v), d = N.getZ(v) + 0.1; const l = Math.hypot(a, b, d) || 1; a /= l; b /= l; d /= l;
        ids.push(v); full[k] += out * a; full[k + 1] += out * b; full[k + 2] += out * d; dp[k] = 1e-3 * out * a; dp[k + 1] = 1e-3 * out * b; dp[k + 2] = 1e-3 * out * d;
    }
    const places = touchedBy(net, ids, mark), n1 = normalsAt(net, full, places, roomFor('B', 3 * net.nw)), t = [0, 0, 0];
    for (const w of places) {
        const o = 3 * w; if (n0[o] * n1[o] + n0[o + 1] * n1[o + 1] + n0[o + 2] * n1[o + 2] > 0.999995) continue;
        for (let e = net.vAt[w]; e < net.vAt[w + 1]; e++) {
            const v = net.vOf[e], k = 3 * v, a = N.getX(v), b = N.getY(v), d = N.getZ(v), l = Math.hypot(a, b, d) || 1; turnInto(t, 0, n0[o], n0[o + 1], n0[o + 2], n1[o], n1[o + 1], n1[o + 2], a / l, b / l, d / l);
            dn[k] = t[0] - a / l; dn[k + 1] = t[1] - b / l; dn[k + 2] = t[2] - d / l;
        }
    }
}

const INSIDE = { ROOM_MM: 3.4, CELL: 0.6, HALF: 32, DOWN: 34, UP: 24, UNDER_MM: [2.5, 6], OVER_MM: [4, 8], NEAR: 2 };
function keepInside(st, head) {
    const r = st.recOf('mouth_lining'), g = r?.geo; if (!g) return;
    const P = head.geo.attributes.position, F = head.geo.index.array, Q = g.attributes.position, j = 3 * st.jointAt.get('lip_lower_C'), cx = 1e3 * st.J[j], cy = 1e3 * st.J[j + 1], cz = 1e3 * st.J[j + 2], C = INSIDE.CELL, NX = Math.round(2 * INSIDE.HALF / C), NY = Math.round((INSIDE.DOWN + INSIDE.UP) / C);

    let lip = cy; for (let v = 0; v < head.n; v++) { const x = 1e3 * P.getX(v) - cx, y = 1e3 * P.getY(v), z = 1e3 * P.getZ(v) - cz; if (Math.abs(x) < 5 && y > lip && y < cy + 5.5 && z > -3) lip = y; }
    const Z = new Float32Array(NX * NY).fill(-1e9), X = (i) => (1e3 * P.getX(i) - cx + INSIDE.HALF) / C, Y = (i) => (1e3 * P.getY(i) - lip + INSIDE.DOWN) / C;
    for (let t = 0; t < F.length; t += 3) {
        const a = F[t], b = F[t + 1], d = F[t + 2], za = 1e3 * P.getZ(a) - cz; if (za < -45) continue;
        const ax = X(a), ay = Y(a), bx = X(b), by = Y(b), dx = X(d), dy = Y(d), x0 = Math.max(0, Math.ceil(Math.min(ax, bx, dx))), x1 = Math.min(NX - 1, Math.floor(Math.max(ax, bx, dx))), y0 = Math.max(0, Math.ceil(Math.min(ay, by, dy))), y1 = Math.min(NY - 1, Math.floor(Math.max(ay, by, dy))); if (x0 > x1 || y0 > y1) continue;
        const ar = (bx - ax) * (dy - ay) - (by - ay) * (dx - ax); if (Math.abs(ar) < 1e-9) continue; const zb = 1e3 * P.getZ(b) - cz, zd = 1e3 * P.getZ(d) - cz;
        for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const w1 = ((x - ax) * (dy - ay) - (y - ay) * (dx - ax)) / ar, w2 = ((bx - ax) * (y - ay) - (by - ay) * (x - ax)) / ar; if (w1 < 0 || w2 < 0 || w1 + w2 > 1) continue; const z = za * (1 - w1 - w2) + zb * w1 + zd * w2, k = y * NX + x; if (z > Z[k]) Z[k] = z; }
    }
    let moved = 0;
    for (let v = 0; v < Q.count; v++) {
        const up = 1e3 * Q.getY(v) - lip, x = Math.round((1e3 * Q.getX(v) - cx + INSIDE.HALF) / C), y = Math.round((up + INSIDE.DOWN) / C), room = INSIDE.ROOM_MM * (up < 0 ? lidStep(INSIDE.UNDER_MM[0], INSIDE.UNDER_MM[1], -up) : lidStep(INSIDE.OVER_MM[0], INSIDE.OVER_MM[1], up)); if (!room) continue;
        let front = 1e9; for (let q = Math.max(0, y - INSIDE.NEAR); q <= Math.min(NY - 1, y + INSIDE.NEAR); q++) for (let p = Math.max(0, x - INSIDE.NEAR); p <= Math.min(NX - 1, x + INSIDE.NEAR); p++) { const z = Z[q * NX + p]; if (z > -1e8 && z < front) front = z; }
        const z = 1e3 * Q.getZ(v) - cz; if (front < 1e8 && z > front - room) { Q.setZ(v, 1e-3 * (front - room + cz)); moved++; }
    }
    if (moved) Q.needsUpdate = true;
}

const TONGUE = { FROM_MM: 88, TIP_MM: 12, PAST_MM: 18, OVER_MM: 0.6, THICK_MM: 8, BEND_MM: 6, NARROW: 0.06, FLOOR_MM: [2, 5.5], BODY_MM: 4.5 };
function fitTongue(st, head) {
    const r = st.recOf('tongue'), g = r?.geo, THREE = globalThis.THREE; if (!g || !g.index) return;
    if (!g.morphAttributes.position) {
        for (const k of ['position', 'normal']) { const a = new THREE.BufferAttribute(new Float32Array(3 * g.attributes.position.count), 3); a.name = 'tongueOut'; g.morphAttributes[k] = [a]; }
        g.morphTargetsRelative = true; st.ctx.vrm.scene.traverse((o) => { if (o.isMesh && o.geometry === g) o.updateMorphTargets(); });
    }
    if (g.morphAttributes.position[0]?.name !== 'tongueOut') return;
    const P = g.attributes.position, N = g.attributes.normal, n = P.count, dp = g.morphAttributes.position[0].array, dn = g.morphAttributes.normal[0].array, j = 3 * st.jointAt.get('lip_lower_C'), HP = head.geo.attributes.position;

    let lip = -1e9, front = -1e9; for (let v = 0; v < head.n; v++) { const x = 1e3 * (HP.getX(v) - st.J[j]), y = 1e3 * (HP.getY(v) - st.J[j + 1]), z = 1e3 * (HP.getZ(v) - st.J[j + 2]); if (Math.abs(x) < 5 && y > -4 && y < 5.5 && z > -3 && z < 9) { lip = Math.max(lip, 1e3 * HP.getY(v)); front = Math.max(front, 1e3 * HP.getZ(v)); } }
    let tip = -1e9; const root = TONGUE.FROM_MM, S = 24; for (let v = 0; v < n; v++) tip = Math.max(tip, 1e3 * P.getZ(v)); if (!(tip > root + 15 && front > tip - 5 && lip > -1e8)) return;

    const zs = (v) => 1e3 * P.getZ(v), ys = (v) => 1e3 * P.getY(v), at = (z) => Math.min(S, Math.max(0, (z - root) / (tip - root) * S)), fl = new Float64Array(S + 1).fill(1e9), lo = new Float64Array(S + 1).fill(1e9), hi = new Float64Array(S + 1).fill(-1e9);
    const each = (f) => { for (let v = 0; v < n; v++) { const z = zs(v); if (z < root - 4) continue; const k = Math.round(at(z)); for (let q = Math.max(0, k - 1); q <= Math.min(S, k + 1); q++) f(q, ys(v)); } };
    each((q, y) => { fl[q] = Math.min(fl[q], y); }); each((q, y) => { hi[q] = Math.max(hi[q], y); if (y > fl[q] + TONGUE.BODY_MM) lo[q] = Math.min(lo[q], y); });
    const read = (a, f) => { const k = Math.min(S - 1, Math.floor(f)); return a[k] * (1 - f + k) + a[k + 1] * (f - k); }, base = new Float64Array(3 * n), out = new Float64Array(3 * n), go = front + TONGUE.PAST_MM - tip;
    for (let v = 0; v < n; v++) {
        const x = 1e3 * P.getX(v), y = ys(v), z = zs(v), k = 3 * v; base[k] = out[k] = x; base[k + 1] = out[k + 1] = y; base[k + 2] = out[k + 2] = z; if (z <= root) continue;
        const f = at(z), m = lidStep(TONGUE.FLOOR_MM[0], TONGUE.FLOOR_MM[1], y - read(fl, f)); if (!m) continue;
        const a = read(lo, f), b = Math.max(a + 1, read(hi, f)), t = (y - a) / (b - a), zz = z + go * Math.min(1, (z - root) / (tip - TONGUE.TIP_MM - root)), q = lidStep(root + 14, front - 16, zz), past = Math.max(0, zz - front) / TONGUE.PAST_MM;
        const thick = Math.min(TONGUE.THICK_MM, b - a), mid = lip + TONGUE.OVER_MM + 0.5 * TONGUE.THICK_MM - TONGUE.BEND_MM * past * past;
        out[k] += m * (x * (1 - TONGUE.NARROW * q) - x); out[k + 1] += m * q * (mid + (t - 0.5) * thick - y); out[k + 2] += m * (zz - z);
    }
    const w = weldIds(base, n, 1e3), F = g.index.array, acc = new Float64Array(3 * w.nw), n0 = surfaceNormals(base, F, w.wid, w.nw, new Float64Array(3 * n), acc), n1 = surfaceNormals(out, F, w.wid, w.nw, new Float64Array(3 * n), acc), t3 = [0, 0, 0];
    for (let v = 0; v < n; v++) {
        const k = 3 * v; for (let c = 0; c < 3; c++) dp[k + c] = 1e-3 * (out[k + c] - base[k + c]);
        const a = N.getX(v), b = N.getY(v), d = N.getZ(v), l = Math.hypot(a, b, d) || 1; turnInto(t3, 0, n0[k], n0[k + 1], n0[k + 2], n1[k], n1[k + 1], n1[k + 2], a / l, b / l, d / l); dn[k] = t3[0] - a / l; dn[k + 1] = t3[1] - b / l; dn[k + 2] = t3[2] - d / l;
    }
    for (const k of ['position', 'normal']) g.morphAttributes[k][0].needsUpdate = true;
}
function* fitCheek188(st,head) {
    const g=head.geo, dict=head.mesh.morphTargetDictionary;
    const P=g.attributes.position,N=g.attributes.normal;
    const g0=[0,0,0],g1=[0,0,0],g2=[0,0,0],ds=[0,0,0],n=[0,0,0],q=[0,0,0];
    function ease(lo,hi,v){
        const t=Math.max(0,Math.min(1,(v-lo)/(hi-lo)));
        return t*t*(3-2*t);
    }
    for (const side of ['Left','Right']){
        const sign=side==='Left'?1:-1;
        const e=3*st.jointAt.get('eye_'+side[0]), c=3*st.jointAt.get('lip_corner_'+side[0]);
        const layer=dict['cheekRise'+side], dp=g.morphAttributes.position[layer].array;
        const dn=g.morphAttributes.normal[layer].array;
        clear(dp); clear(dn);
        if(due(1))yield;
        const ex=sign*1000*st.J[e], ey=1000*st.J[e+1], ez=1000*st.J[e+2];
        const radius=sign*1000*st.J[c], height=ey-1000*st.J[c+1];
        if (!(ex>15 && ex<49 && height>35 && height<99 && radius>3 && radius<46))
            throw Error('Unknown cheek landmarks');
        if (radius<=12) continue;

        const wing=3*st.jointAt.get('nostril_'+side[0]);

        const wx=Math.min(30,Math.max(4,sign*1000*st.J[wing])), wy=Math.min(height-1,Math.max(18,ey-1000*st.J[wing+1]));
        function field(x,y,z){

            const start=wx-.55;
            const nose=start+(radius+5.5-start)*ease(wy-11,height+3,y);

            const width=14.5+7.7*(1-ease(wy-19,wy+7,y));

            const rise=ease(wy-20,wy-4,y)*(1-ease(height-12,height+1,y));
            const wrap=ease(wy-9,height-3,y);
            const contour=start+(radius+5.6-start)*wrap;
            const dist=x-contour;
            const rollWidth=12.3+3.8*(1-ease(wy-10,wy+11,y));
            const pad=ease(0,rollWidth,dist);
            const tip=1-ease(rollWidth*.52,rollWidth*2.02,dist);
            const normal=ease(nose,nose+width,x);

            const outside=ease(wx-.25,wx+10,x);
            const low=1-ease(height-11,height-4,y);
            const core=(dist-1.92)/(5.7+1.55*wrap);
            const crease=.115*outside*low*Math.exp(-core*core);
            const sweep=normal+rise*(pad*(1+.29*tip)-normal-crease);

            const lateral=ease(ex-7,ex+13,x);
            const top=9.15-5.1*lateral;
            return sweep*(1-ease(ex+11,ex+38,x))*
                ease(top,top+19.4,y)*(1-ease(.76*height,1.16*height,y))*
                ease(-13,1,z);
        }

        function gather(x,y,z){
            return .135*ease(ex+16,ex+23,x)*(1-ease(ex+25,ex+40,x))*
                ease(-20,-3,z)*(1-ease(-1,5,z))*
                ease(-6,10,y)*(1-ease(11,28,y));
        }

        function roll(x,y,z){
            const t=x-ex;
            if(t<=-12||t>=14||y<=9.05||y>=14.6)return 0;
            const mid=10.64-.004*t*t;
            return ease(9.05,mid,y)*(1-ease(mid,14.6-.007*t*t,y))*
                ease(-12,-3.6,t)*(1-ease(3.2,14,t))*ease(8.5,11.45,z);
        }
        const rise=[0,.30,.49];
        const u=[sign*1.05,5.08,4.80],v=[sign*1.05,5.08,1.92];

        function medialShare(x,y,z){
            const share=.32+.14*(1-ease(wx+6,wx+19,x));
            return share*ease(wy-23,wy-10,y)*(1-ease(wy+3,wy+20,y))*
                (1-ease(wx+13,wx+32,x))*ease(-1,9,z);
        }
        const dot=(l,r)=>l[0]*r[0]+l[1]*r[1]+l[2]*r[2];
        function grad(f,x,y,z,out){
            out[0]=sign*50*(f(x+.01,y,z)-f(x-.01,y,z));
            out[1]=-50*(f(x,y+.01,z)-f(x,y-.01,z));
            out[2]=50*(f(x,y,z+.01)-f(x,y,z-.01));
            return out;
        }
        for(let a=0;a<head.n;a++){
            if(!(a&1023)&&due(1))yield;
            const x=sign*1000*P.getX(a), y=ey-1000*P.getY(a),z=1000*P.getZ(a)-ez;

            if((x>=ex+38||y<=4.05||y>=1.16*height||z<=-13)&&(x<=ex+16||x>=ex+40||z<=-20||z>=5||y<=-6||y>=28))continue;
            const amount=field(x,y,z), lift=gather(x,y,z);
            const dome=roll(x,y,z);
            if(amount<=0 && lift<=0 && dome<=0)continue;
            grad(field,x,y,z,g0);grad(gather,x,y,z,g1);

            const share=amount>0 ? medialShare(x,y,z) : 0;
            const transfer=amount*share;
            if(transfer>0){
                grad(medialShare,x,y,z,ds);
                for(let k=0;k<3;k++){
                    const dg=share*g0[k]+amount*ds[k];
                    g0[k]-=dg;
                    g1[k]+=dg;
                }
            }

            const A=1+dot(u,g0),B=dot(u,g1),C=dot(v,g0),D=1+dot(v,g1);
            const det=A*D-B*C;
            if(!(det>.44)) throw Error('Excessive cheek compression');
            n[0]=N.getX(a);n[1]=N.getY(a);n[2]=N.getZ(a);
            const e=dot(n,u), f=dot(n,v);
            const p0=(D*e-B*f)/det,p1=(A*f-C*e)/det;
            for(let k=0;k<3;k++)q[k]=n[k]-g0[k]*p0-g1[k]*p1;
            if(dome>0){

                grad(roll,x,y,z,g2);
                const i0=dot(g2,u),i1=dot(g2,v);
                const r0=(D*i0-B*i1)/det,r1=(A*i1-C*i0)/det;
                const h=g2.map((val,k)=>val-g0[k]*r0-g1[k]*r1);
                const denom=1+dot(rise,h);
                if(!(det*denom>.44))throw Error('Excessive compression below the eye');
                const f=dot(q,rise)/denom;
                for(let k=0;k<3;k++)q[k]-=h[k]*f;
            }
            const mag=Math.hypot(q[0],q[1],q[2]);
            for(let k=0;k<3;k++){
                dp[3*a+k]=.001*(amount*u[k]+lift*v[k]+dome*rise[k]+transfer*(v[k]-u[k]));
                dn[3*a+k]=q[k]/mag-n[k];
            }
        }
    }
}

const floor434={"F":{"rest":[2870775809,4090991521,271972588,3681704547],"weights":2734428101,"offsets":[0,25,-11287,-14269,17,28,-11117,-14472,18,57,-10943,-14604,20,137,-9266,-12280,22,259,-4900,-5333,24,415,-2096,-1099,26,597,-1837,-1020,29,217,-9542,-164,34,687,-1535,-518,37,3377,-1517,-475,40,5913,-3559,-743,42,7576,-6434,-1311,44,8172,-8930,-2069,47,745,-9864,-1313,48,399,-9626,-429,50,5216,-10113,-3295,52,8510,-10463,-3516,54,8577,-10604,-3130,56,8437,-10401,-2680,58,41,-10283,3367,70,375,-5001,2724,72,451,-7898,3364,74,67,-8613,3597,77,63,-10240,3373,78,11,-10133,3456,80,-91,-9908,3515,82,-229,-9623,3594,84,-304,-9246,3628,86,-220,-8913,3650,147,186,-8985,125,158,1446,-4690,1812,160,2771,-8512,1440,162,3005,-8904,1075,165,378,-8961,-14,166,320,-8978,73,168,833,-8971,32,170,2284,-8967,152,172,3232,-8967,395,174,3240,-8922,690,177,94,-12744,-12766,182,47,-2126,-256,185,204,-1700,-3018,188,1238,-2030,-5461,191,2816,-2590,-6016,194,4438,-3394,-6208,199,169,-11976,-13092,200,998,-10452,-14926,203,6026,-9285,-14508,206,8349,-9622,-8684,209,8052,-8346,-6457,212,6436,-5602,-6370,213,-25,-11287,-14269,230,-28,-11117,-14472,231,-57,-10943,-14604,233,-137,-9266,-12280,235,-259,-4900,-5333,237,-415,-2096,-1099,239,-597,-1837,-1020,242,-217,-9542,-164,247,-687,-1535,-518,250,-3377,-1517,-475,253,-5913,-3559,-743,255,-7576,-6434,-1311,257,-8172,-8930,-2069,260,-745,-9864,-1313,261,-399,-9626,-429,263,-5216,-10113,-3295,265,-8510,-10463,-3516,267,-8577,-10604,-3130,269,-8437,-10401,-2680,271,-41,-10283,3367,283,-375,-5001,2724,285,-451,-7898,3364,287,-67,-8613,3597,290,-63,-10240,3373,291,-11,-10133,3456,293,91,-9908,3515,295,229,-9623,3594,297,304,-9246,3628,299,220,-8913,3650,360,-186,-8985,125,371,-1446,-4690,1812,373,-2771,-8512,1440,375,-3005,-8904,1075,378,-378,-8961,-14,379,-320,-8978,73,381,-833,-8971,32,383,-2284,-8967,152,385,-3232,-8967,395,387,-3240,-8922,690,390,-94,-12744,-12766,395,-47,-2126,-256,398,-204,-1700,-3018,401,-1238,-2030,-5461,404,-2816,-2590,-6016,407,-4438,-3394,-6208,412,-169,-11976,-13092,413,-998,-10452,-14926,416,-6026,-9285,-14508,419,-8349,-9622,-8684,422,-8052,-8346,-6457,425,-6436,-5602,-6370,434,0,-8998,184,435,0,-8998,184,436,-1,-10294,3331,437,-1,-10294,3331,444,0,-9522,-89,445,0,-9522,-89,446,-2,-11297,-14194,447,-2,-11297,-14194,448,-1,-13057,-12572,449,-1,-13057,-12572]},"M":{"rest":[1307867924,2280017788,3978327364,191323865],"weights":595720453,"offsets":[0,-176,-9240,-14991,1,-176,-9240,-14991,29,-348,-9168,-15106,30,-453,-9108,-15321,47,74,-6509,-336,48,74,-6509,-336,54,448,-340,1073,57,3089,49,430,59,5803,-990,-68,61,7549,-3518,-742,63,8041,-5870,-1472,66,335,-6650,-891,67,152,-6531,-482,69,4439,-6870,-2186,71,7843,-7147,-2584,73,8058,-7390,-2427,75,8109,-7257,-2096,78,-314,-8350,3031,79,-314,-8350,3031,90,-4,-4955,4777,92,-228,-7368,5128,94,-751,-8098,5096,97,-592,-8559,3190,98,-840,-8672,3376,100,-1030,-8746,3707,102,-1169,-8704,4071,104,-1249,-8553,4496,106,-1123,-8354,4838,172,-5,-6562,-213,173,-5,-6562,-213,184,1489,-3039,2854,186,2780,-6962,2185,188,2879,-7266,1525,191,-61,-6652,-317,192,-36,-6586,-265,194,297,-6735,-271,196,1734,-6869,-2,198,2821,-6984,347,200,2947,-7124,919,203,-60,-9941,-12597,204,-60,-9941,-12597,213,746,-169,-652,215,1163,234,-4063,217,2456,-46,-5813,219,3962,-566,-6090,222,-138,-9114,-12807,223,585,-7987,-15180,225,5600,-6656,-14794,227,7207,-5472,-8852,229,6495,-3755,-6257,231,5270,-1728,-6219,232,176,-9240,-14991,258,348,-9168,-15106,259,453,-9108,-15321,275,-74,-6509,-336,281,-448,-340,1073,284,-3089,49,430,286,-5803,-990,-68,288,-7549,-3518,-742,290,-8041,-5870,-1472,293,-335,-6650,-891,294,-152,-6531,-482,296,-4439,-6870,-2186,298,-7843,-7147,-2584,300,-8058,-7390,-2427,302,-8109,-7257,-2096,304,314,-8350,3031,315,4,-4955,4777,317,228,-7368,5128,319,751,-8098,5096,322,592,-8559,3190,323,840,-8672,3376,325,1030,-8746,3707,327,1169,-8704,4071,329,1249,-8553,4496,331,1123,-8354,4838,392,5,-6562,-213,403,-1489,-3039,2854,405,-2780,-6962,2185,407,-2879,-7266,1525,410,61,-6652,-317,411,36,-6586,-265,413,-297,-6735,-271,415,-1734,-6869,-2,417,-2821,-6984,347,419,-2947,-7124,919,421,60,-9941,-12597,430,-746,-169,-652,432,-1163,234,-4063,434,-2456,-46,-5813,436,-3962,-566,-6090,439,138,-9114,-12807,440,-585,-7987,-15180,442,-5600,-6656,-14794,444,-7207,-5472,-8852,446,-6495,-3755,-6257,448,-5270,-1728,-6219,453,0,-6561,-184,454,1,-8216,2969,458,0,-6518,-306,459,-2,-9215,-14931,460,1,-10240,-12491]}};

const floor687={"M":{"rest":[308348042,1545556979,494627402,1316228363],"weights":595720453,"offsets":[0,-77,-8526,-16134,1,-77,-8526,-16134,29,-40,-8831,-15942,30,7,-9121,-15671,47,115,-8945,683,48,115,-8945,683,54,1013,1220,-2833,57,3607,757,-3015,59,6262,-1126,-2622,61,7882,-4397,-2240,63,8229,-7480,-1856,66,426,-9411,631,67,207,-9121,795,69,4546,-9727,-512,71,7871,-9970,-941,73,8133,-9991,-1196,75,8173,-9465,-1490,78,514,-10320,3990,79,514,-10320,3990,90,3559,-4698,-1448,92,3377,-7576,-217,94,2873,-8735,738,97,984,-10531,3921,98,1399,-10620,3667,100,1741,-10606,3318,102,1971,-10420,2846,104,2180,-9976,2216,106,2437,-9402,1505,172,325,-9275,1367,173,325,-9275,1367,184,3551,-3185,-1539,186,4817,-7748,-1154,188,4797,-8657,-718,191,881,-9529,1100,192,617,-9406,1269,194,1459,-9627,870,196,3154,-9601,543,198,4376,-9430,197,200,4730,-9103,-255,203,-10,-11272,-13030,204,-10,-11272,-13030,213,-142,939,-1285,215,238,411,-4605,217,1543,-745,-5954,219,3125,-1996,-5839,222,32,-10685,-12913,223,799,-9833,-14943,225,5753,-8769,-14303,227,7229,-7692,-8270,229,6241,-5940,-5621,231,4713,-3671,-5693,232,77,-8526,-16134,258,40,-8831,-15942,259,-7,-9121,-15671,275,-115,-8945,683,281,-1013,1220,-2833,284,-3607,757,-3015,286,-6262,-1126,-2622,288,-7882,-4397,-2240,290,-8229,-7480,-1856,293,-426,-9411,631,294,-207,-9121,795,296,-4546,-9727,-512,298,-7871,-9970,-941,300,-8133,-9991,-1196,302,-8173,-9465,-1490,304,-514,-10320,3990,315,-3559,-4698,-1448,317,-3377,-7576,-217,319,-2873,-8735,738,322,-984,-10531,3921,323,-1399,-10620,3667,325,-1741,-10606,3318,327,-1971,-10420,2846,329,-2180,-9976,2216,331,-2437,-9402,1505,392,-325,-9275,1367,403,-3551,-3185,-1539,405,-4817,-7748,-1154,407,-4797,-8657,-718,410,-881,-9529,1100,411,-617,-9406,1269,413,-1459,-9627,870,415,-3154,-9601,543,417,-4376,-9430,197,419,-4730,-9103,-255,421,10,-11272,-13030,430,142,939,-1285,432,-238,411,-4605,434,-1543,-745,-5954,436,-3125,-1996,-5839,439,-32,-10685,-12913,440,-799,-9833,-14943,442,-5753,-8769,-14303,444,-7229,-7692,-8270,446,-6241,-5940,-5621,448,-4713,-3671,-5693,453,0,-9251,1376,454,-1,-10208,4034,458,0,-8897,661,459,3,-8375,-16214,460,-2,-11475,-13119]},"F":{"rest":[1581987555,3659634177,3562925829,4290440117],"weights":2734428101,"offsets":[0,-115,-9448,-15170,17,-123,-9256,-15241,18,-111,-9027,-15336,20,-44,-6926,-12468,22,43,-2018,-5324,24,183,916,-824,26,326,1095,-396,29,-129,-8182,-1215,34,402,-1180,924,37,3001,-1446,355,40,5392,-3170,-463,42,6890,-5774,-1404,44,7300,-8021,-2342,47,-91,-8458,-2009,48,-198,-8263,-1289,50,4241,-8748,-3837,52,7394,-9086,-4019,54,7446,-9324,-3546,56,7425,-9284,-3088,58,-296,-9436,2342,70,-774,-5738,3353,72,-793,-8500,3794,74,-1257,-9029,3864,77,-590,-9459,2606,78,-902,-9460,2879,80,-1199,-9399,3205,82,-1459,-9319,3410,84,-1627,-9212,3631,86,-1547,-9121,3752,147,-211,-7700,-1360,158,349,-4722,2257,160,1483,-8323,1604,162,1577,-8491,979,165,-661,-7709,-1073,166,-452,-7687,-1259,168,-438,-7769,-853,170,827,-7891,-471,172,1692,-8051,-98,174,1695,-8268,427,177,-75,-11966,-13242,182,-179,-341,1935,185,71,-478,-1560,188,1193,-887,-4754,191,2813,-1662,-5882,194,4432,-2419,-6495,199,-118,-11224,-13385,200,687,-9849,-15348,203,5782,-8625,-15007,206,8008,-8645,-8895,209,7793,-7304,-6787,212,6341,-4600,-6775,213,115,-9448,-15170,230,123,-9256,-15241,231,111,-9027,-15336,233,44,-6926,-12468,235,-43,-2018,-5324,237,-183,916,-824,239,-326,1095,-396,242,129,-8182,-1215,247,-402,-1180,924,250,-3001,-1446,355,253,-5392,-3170,-463,255,-6890,-5774,-1404,257,-7300,-8021,-2342,260,91,-8458,-2009,261,198,-8263,-1289,263,-4241,-8748,-3837,265,-7394,-9086,-4019,267,-7446,-9324,-3546,269,-7425,-9284,-3088,271,296,-9436,2342,283,774,-5738,3353,285,793,-8500,3794,287,1257,-9029,3864,290,590,-9459,2606,291,902,-9460,2879,293,1199,-9399,3205,295,1459,-9319,3410,297,1627,-9212,3631,299,1547,-9121,3752,360,211,-7700,-1360,371,-349,-4722,2257,373,-1483,-8323,1604,375,-1577,-8491,979,378,661,-7709,-1073,379,452,-7687,-1259,381,438,-7769,-853,383,-827,-7891,-471,385,-1692,-8051,-98,387,-1695,-8268,427,390,75,-11966,-13242,395,179,-341,1935,398,-71,-478,-1560,401,-1193,-887,-4754,404,-2813,-1662,-5882,407,-4432,-2419,-6495,412,118,-11224,-13385,413,-687,-9849,-15348,416,-5782,-8625,-15007,419,-8008,-8645,-8895,422,-7793,-7304,-6787,425,-6341,-4600,-6775,434,0,-7705,-1418,435,0,-7705,-1418,436,1,-9403,2281,437,1,-9403,2281,444,0,-8172,-1217,445,0,-8172,-1217,446,3,-9519,-15143,447,3,-9519,-15143,448,2,-12203,-13179,449,2,-12203,-13179]}};
function clearInside227(st) {
    const r=st.recOf('mouth_lining');
    if (!r) return;

    if (r.inside434) {
        for (const [at,data] of r.inside434) {
            at.array.set(data);
            at.needsUpdate=true;
        }
        r.inside434=null;
    }
    if (r.inside227) {
        for (const [at,data] of r.inside227) {
            at.array.set(data);
            at.needsUpdate=true;
        }
        r.inside227=null;
    }

    const fit=st.sex==='F' ? {
        head:0xd8767853, lining:0xcc386481, teeth:0xf4d5798c, gums:0x092ad6ba,
        wall:0x30fe4d3b, arch:0x0aa6f2f9, gumP:0x170acd0a, tongueP:0x04d8a9d9,
        weights:0xa2fc0fc5, count:112, corner:[22.84,1456.59,142.44], floor:7
    } : st.sex==='M' ? {
        head:0xb9fc1095, lining:0xe8589292, teeth:0x20c7db07, gums:0xb13b648d,
        wall:0x5d68f3e7, arch:0x9c789ce7, gumP:0x04aa1419, tongueP:0x09efa9ce,
        weights:0xbed55045, count:108, corner:[24.42,1579.21,145], floor:6.5
    } : null;
    const teeth=st.recOf('teeth')?.dental?.geo, head=st.recOf('skin_HEAD')?.geo;
    const gums=st.recOf('gums')?.geo, tongue=st.recOf('tongue')?.geo;
    const F=r.geo.index?.array, P=r.pos.array;
    const {skinIndex:si,skinWeight:sw}=r.geo.attributes;
    if (!fit || !head?.index || !F || !si || !sw || !r.nrm ||
        r.mesh.skeleton?.bones[12]?.name!=='jaw') return;
    const hash=values=>{
        let h=2166136261;
        for (let i=0;i<values.length;i++) h=Math.imul(h^values[i],16777619);
        return h>>>0;
    };
    const matches=(a,h)=>a instanceof Float32Array &&
        hash(new Uint32Array(a.buffer,a.byteOffset,a.length))===h;
    const same=(geo,idx,pos)=>geo?.index && hash(geo.index.array)===idx &&
        matches(geo.attributes.position?.array,pos);
    const young=floor687[st.sex];
    const alternate=young && matches(P,young.rest[0]) ? young : floor434[st.sex];
    if (alternate && matches(P,alternate.rest[0])) {
        if (hash(F)!==fit.lining || hash(head.index.array)!==fit.head ||
            !same(teeth,fit.teeth,alternate.rest[1]) || !same(gums,fit.gums,alternate.rest[2]) ||
            !same(tongue,0xcc9efa79,alternate.rest[3])) return;
        const o=alternate.offsets;
        const rows=new Uint32Array(o.length*2), weights=new Float32Array(rows.buffer);
        for(let j=0;j<o.length;j+=4) {
            for(let c=0;c<4;c++) {
                rows[2*j+c]=si.getComponent(o[j],c);
                weights[2*j+4+c]=sw.getComponent(o[j],c);
            }
        }
        if(hash(rows)!==alternate.weights)return;
        const {wid,nw}=weldIds(P,r.n,1e7);
        const normals=()=>surfaceNormals(P,F,wid,nw,new Float64Array(P.length),new Float64Array(3*nw));
        const a=normals();
        for(let j=0;j<o.length;j+=4) {
            for(let c=0;c<3;c++) P[3*o[j]+c]+=o[j+1+c]*1e-6;
        }
        const b=normals();
        r.inside434=[];
        for (const at of [r.nrm,r.tan]) {
            if (!at) continue;
            const saved=at.array.slice();
            r.inside434.push([at,saved]);
            for (let i=0;i<r.n;i++) {
                const j=3*i, o=at.itemSize*i;
                if (a[j]===b[j] && a[j+1]===b[j+1] && a[j+2]===b[j+2]) continue;
                turnInto(at.array,o,a[j],a[j+1],a[j+2],b[j],b[j+1],b[j+2],saved[o],saved[o+1],saved[o+2]);
            }
            at.needsUpdate=true;
        }
        r.pos.needsUpdate=true;
        r.moved=true;
        dropBounds(r.geo);
        return;
    }
    if (!matches(P,fit.wall) || hash(F)!==fit.lining || hash(head.index.array)!==fit.head ||
        !same(teeth,fit.teeth,fit.arch) || !same(gums,fit.gums,fit.gumP) ||
        !same(tongue,0xcc9efa79,fit.tongueP)) return;

    const step=(v,a,b)=>{
        const t=Math.max(0,Math.min(1,(v-a)/(b-a)));
        return t*t*(3-2*t);
    };
    const [radius,cy,cz]=fit.corner;
    const ids=[], delta=new Float64Array(P.length);
    for (let i=0;i<r.n;i++) {
        let jaw=0;
        for (let c=0;c<4;c++) if (si.getComponent(i,c)===12) jaw+=sw.getComponent(i,c);
        const lower=step(jaw,.97,.999);
        if (!lower) continue;
        const j=3*i, x=Math.abs(P[j])*1000, y=P[j+1]*1000-cy, z=P[j+2]*1000-cz;

        const w=Math.max(step(-y,.20*radius,fit.floor),step(-z,1.45*radius,36));
        if (!w) continue;

        const bottom=step(-y,.5,9)*step(z,-57,-49)*step(-z,-6,1)*lower;
        const dx=Math.sign(P[j])*8*lower*step(-z,4,18)*(1-.6*step(z,-39,-23))*
            step(x,17,28)*step(-y,-4,6);
        let dy=-bottom*(8+step(z,-10,-2)+step(-z,24,47));
        let dz=bottom*3*step(z,-20,-3);
        dy-=4*lower*step(-z,34,45)*step(-y,-4,5);
        dz-=6*lower*step(-z,30,47)*step(z,-58,-51)*step(x,15,25)*step(-y,-6,-1);

        const root=step(-x,-33,-19)*lower*step(-z,35,49);
        dz-=root*(13+3*step(-z,49,57));
        dy-=root*10*step(-z,49,58);
        const len=Math.hypot(dx,dy,dz);
        if (len*w<.02) continue;
        const k=.001*Math.min(w,18.25/len);
        ids.push(i);
        delta[j]=k*dx; delta[j+1]=k*dy; delta[j+2]=k*dz;
    }
    if (ids.length!==fit.count) return;

    const rows=new Uint32Array(8*ids.length), weights=new Float32Array(rows.buffer);
    ids.forEach((i,k)=>{
        for (let c=0;c<4;c++) {
            rows[8*k+c]=si.getComponent(i,c);
            weights[8*k+4+c]=sw.getComponent(i,c);
        }
    });
    if (hash(rows)!==fit.weights) return;
    const {wid,nw}=weldIds(P,r.n,1e7);
    const normals=()=>surfaceNormals(P,F,wid,nw,new Float64Array(P.length),new Float64Array(3*nw));
    const a=normals();
    for (const i of ids) for (let j=3*i;j<3*i+3;j++) P[j]+=delta[j];
    const b=normals();

    {
        const offsets=st.sex==='F' ? [210,0,-1,0,211,0,-72,0,212,0,-1036,0,213,0,-1026,0,214,0,-10,0,220,0,-5,0,263,0,-273,0,264,0,-401,0,265,0,-998,0,266,0,-1073,0,267,0,-35,0,271,0,-151,0,274,0,-76,0,275,0,-902,0,276,0,-83,0,277,0,-739,0,282,0,-102,0,283,0,-805,0,284,0,-1013,0,285,0,-259,0,286,0,-859,0,287,0,-1,0,288,0,-1120,0,296,0,-221,0,538,0,-276,0,539,0,-72,0,540,0,-1,0,541,0,-10,0,542,0,-936,0,543,0,-1026,0,544,0,-1120,0,545,0,-1120,0,546,0,-739,0,547,0,-83,0,550,0,-151,0,562,0,-830,0,563,0,-5,0,565,0,-124,0,566,0,-857,0,567,0,-1118,0,568,0,-806,0,569,0,-999,0,570,0,-859,0,571,0,-1120,0,572,0,-1,0,573,0,-102,0,575,0,-1013,0,576,0,-259,0,577,0,-805,0,586,0,-5,0,628,0,-276,0,629,0,-959,0,630,0,-1120,0,631,0,-1120,0,632,0,-1120,0,633,0,-1120,0,634,0,-936,0,635,0,-1120,0,636,0,-750,0,637,0,-576,0,638,0,-1106,0,639,0,-1076,0,640,0,-611,0,641,0,-809,0,642,0,-1120,0,643,0,-1106,0,652,0,-1,0,653,0,-872,0,654,0,-893,0,655,0,-1118,0,656,0,-1120,0,657,0,-895,0,658,0,-1120,0,659,0,-16,0,662,0,-136,0,663,0,-21,0,667,0,-125,0,669,0,-302,0,674,0,-299,0,675,0,-868,0,676,0,-1050,0,688,0,-277,0,689,0,-273,0,690,0,-140,0,691,0,-931,0,692,0,-1004,0,693,0,-221,0,694,0,-924,0,695,0,-996,0,696,0,-1120,0,697,0,-993,0,698,0,-92,0,706,0,-50,0,707,0,-902,0,708,0,-809,0,709,0,-1120,0,710,0,-611,0,711,0,-1076,0,712,0,-1120,0,715,0,-76,0,720,0,-576,0,724,0,-35,0,726,0,-273,0,727,0,-401,0,728,0,-197,0,729,0,-1031,0,730,0,-1013,0,731,0,-163,0,732,0,-126,0,733,0,-1003,0,734,0,-977,0,735,0,-228,0,736,0,-900,0,744,0,-239,0,749,0,-228,0,751,0,-239,0,754,0,-1036,0,755,0,-959,0,756,0,-1073,0,757,0,-998,0,758,0,-1120,0,759,0,-1120,0,760,0,-750,0,761,0,-1106,0,762,0,-1106,0,830,0,-163,0,831,0,-1003,0,832,0,-1013,0,833,0,-1120,0,834,0,-1118,0,835,0,-893,0,836,0,-872,0,837,0,-989,0,838,0,-900,0,839,0,-1031,0,840,0,-197,0,842,0,-126,0,848,0,-50,0,850,0,-989,0,851,0,-819,0,882,0,-136,0,883,0,-16,0,884,0,-895,0,885,0,-1,0,886,0,-302,0,887,0,-1050,0,888,0,-868,0,899,0,-124,0,900,0,-277,0,902,0,-273,0,903,0,-999,0,904,0,-931,0,905,0,-140,0,906,0,-1004,0,907,0,-5,0,908,0,-857,0,909,0,-830,0,910,0,-1120,0,911,0,-993,0,912,0,-1118,0,913,0,-996,0,914,0,-806,0,917,0,-21,0,918,0,-125,0,919,0,-819,0,922,0,-1120,0,923,0,-299,0,924,0,-977,0,925,0,-924,0,926,0,-92,0,1318,-13,0,-15,1320,-51,0,-58,1323,2,0,0,1324,56,0,25,1325,14,0,6,1328,2,0,-1,1329,-123,0,-141,1330,-2,0,-3,1331,-167,0,-190,1332,-223,0,-254,1333,-187,0,-214,1334,-145,0,-166,1336,-38,0,-43,1341,-133,0,-152,1342,-167,0,-191,1343,-48,0,-54,1344,-70,0,-80,1345,10,0,11,1350,63,0,28,1351,167,0,74,1352,289,0,128,1353,275,0,122,1354,67,0,30,1355,89,0,40,1356,139,0,62,1357,91,0,40,1358,150,0,67,1359,20,0,9,1366,-36,0,-16,1368,-64,0,-28,1369,-204,0,-91,1370,-303,0,-134,1371,-90,0,-40,1372,-2,0,-1,1374,1,0,0,1376,127,0,0,1377,124,0,0,1378,282,0,0,1379,338,0,0,1380,235,0,0,1381,95,0,0,1382,255,0,0,1383,145,0,0,1384,10,0,0,1386,98,0,0,1402,25,0,28,1403,4,0,5,1405,2,0,2,1406,39,0,44,1407,116,0,132,1408,2,0,2,1409,1,0,1,1410,122,0,140,1411,178,0,203,1412,62,0,71,1413,29,0,34,1414,20,0,23,1417,211,0,241,1418,226,0,259,1438,-223,0,-99,1439,-183,0,-82,1440,-302,0,-134,1441,-151,0,-67,1443,-1,0,0,1448,-261,0,-116,1449,83,0,37,1450,153,0,68,1455,1,0,0,1457,151,0,-67,1458,2,0,-1,1459,261,0,-116,1460,303,0,-134,1461,204,0,-91,1463,59,0,-26,1464,64,0,-28,1465,223,0,-99,1466,302,0,-134,1467,183,0,-82,1477,-122,0,0,1478,-1,0,0,1479,90,0,-40,1480,51,0,-23,1482,-127,0,0,1483,-124,0,0,1484,-282,0,0,1485,-98,0,0,1486,-10,0,0,1487,-235,0,0,1488,-145,0,0,1489,-255,0,0,1490,-95,0,0,1492,-338,0,0,1506,-20,0,9,1507,-150,0,67,1508,-56,0,25,1509,-14,0,6,1511,51,0,-58,1513,13,0,-15,1592,70,0,-80,1593,187,0,-214,1594,167,0,-190,1595,223,0,-254,1596,123,0,-141,1597,2,0,-3,1599,48,0,-54,1600,167,0,-191,1601,133,0,-152,1602,-2,0,0,1604,-139,0,62,1605,-91,0,40,1606,-316,0,141,1607,-89,0,40,1608,-289,0,128,1609,-275,0,122,1610,-167,0,74,1611,-171,0,76,1612,-2,0,-1,1613,1,0,-3,1615,-63,0,28,1617,-153,0,68,1618,-83,0,37,1619,-67,0,30,1649,-25,0,28,1651,-62,0,71,1652,-211,0,241,1653,-39,0,44,1654,-226,0,259,1655,-116,0,132,1656,-122,0,140,1657,-1,0,1,1666,-2,0,2,1669,-4,0,5,1670,-2,0,2,1681,-29,0,34,1682,-178,0,203,1683,-20,0,23,1684,-10,0,11,1687,38,0,-43,1688,145,0,-166,1718,-51,0,-23,1719,122,0,0,1721,64,0,0,1722,6,0,0,1726,171,0,76,1727,316,0,141,1728,-1,0,-3,1861,-227,0,-259,1862,5,0,2,1864,299,0,133,1865,280,0,124,1866,306,0,136,1867,156,0,69,1868,158,0,70,1869,92,0,41,1870,20,0,9,1871,2,0,1,1872,160,0,71,1873,135,0,60,1874,13,0,0,1876,9,0,0,1877,-287,0,-127,1878,-305,0,-135,1879,317,0,0,1880,127,0,0,1881,320,0,0,1882,305,0,0,1883,289,0,0,1884,328,0,0,1885,60,0,0,1886,122,0,0,1887,277,0,0,1888,137,0,0,1889,306,0,0,1890,223,0,0,1892,25,0,0,1893,221,0,0,1901,12,0,14,1902,130,0,148,1903,19,0,22,1904,217,0,248,1905,113,0,129,1906,34,0,38,1907,84,0,96,1908,43,0,49,1909,14,0,17,1910,26,0,30,1911,7,0,8,1914,1,0,1,1915,203,0,232,1916,161,0,184,1918,-1,0,0,1919,12,0,0,1920,-32,0,-14,1921,-202,0,-90,1922,-172,0,-76,1923,-317,0,-141,1924,-312,0,-138,1925,-107,0,-48,1927,-11,0,-5,1928,-25,0,-11,1929,-23,0,-10,1932,-1,0,0,1933,-191,0,-85,1934,234,0,104,1935,153,0,68,1936,234,0,104,1937,141,0,62,1938,32,0,-14,1939,1,0,0,1940,19,0,-8,1941,172,0,-76,1942,23,0,-10,1943,287,0,-127,1944,304,0,-135,1945,107,0,-48,1946,228,0,-101,1947,317,0,-141,1948,191,0,-85,1949,202,0,-90,1953,13,0,-6,1954,-13,0,0,1955,-89,0,0,1956,-11,0,0,1957,1,0,0,1958,-12,0,0,1959,-289,0,0,1960,-305,0,0,1961,-328,0,0,1963,-277,0,0,1964,-158,0,0,1966,-137,0,0,1968,-1,0,0,1969,-96,0,0,1970,-124,0,0,1971,-223,0,0,1972,-317,0,0,1973,-306,0,0,1974,-296,0,0,1980,227,0,-259,1982,-20,0,9,1983,-303,0,135,1984,-182,0,81,1985,-216,0,96,1986,-64,0,28,1987,-158,0,70,1988,-168,0,74,1989,-234,0,104,1990,-306,0,136,1991,-299,0,133,1992,-282,0,125,1993,-266,0,118,1994,-132,0,59,1995,-77,0,34,1996,-34,0,15,1997,2,0,-4,1998,-28,0,12,1999,-2,0,1,2000,-5,0,2,2001,-146,0,65,2002,-73,0,32,2003,-153,0,68,2006,-7,0,8,2007,-19,0,22,2015,-1,0,1,2016,-203,0,232,2017,-132,0,151,2018,-66,0,76,2019,-43,0,49,2020,-84,0,96,2021,-34,0,38,2024,-14,0,17,2028,-15,0,18,2029,35,0,-40,2030,145,0,-166,2031,36,0,-41,2032,-16,0,7,2033,-234,0,104,2034,-88,0,39,2035,-160,0,71,2036,-81,0,36,2037,-163,0,72,2038,261,0,-116,2039,77,0,34,2040,257,0,114,2041,169,0,75,2042,302,0,134,2043,-145,0,-166,2044,-35,0,-40,2045,-36,0,-41,2046,-2,0,-4,2047,33,0,14,2048,182,0,81,2049,303,0,135,2050,216,0,96,2051,2,0,1,2052,168,0,74,2053,64,0,28,2054,81,0,36,2056,89,0,0,2057,96,0,0,2058,124,0,0,2059,15,0,0,2064,228,0,260,2065,132,0,151,2066,5,0,6,2069,11,0,0,2070,-261,0,-116,2071,-19,0,-8,2072,73,0,32,2073,146,0,65,2074,16,0,7,2075,25,0,-11,2078,-11,0,0,2079,-127,0,0,2080,-60,0,0,2081,-25,0,0,2082,-92,0,41,2083,-280,0,124,2084,-156,0,69,2085,-281,0,125,2086,-169,0,75,2087,-50,0,22,2088,-12,0,14,2089,-113,0,129,2090,-228,0,260,2091,-5,0,6,2092,266,0,118,2093,281,0,125,2094,34,0,15] : [1321,-10,0,-11,1323,-47,0,-52,1326,1,0,0,1327,55,0,25,1328,15,0,7,1331,2,0,-1,1332,-127,0,-139,1333,-1,0,-1,1334,-163,0,-178,1335,-228,0,-249,1336,-188,0,-205,1337,-154,0,-169,1339,-40,0,-44,1344,-140,0,-153,1345,-160,0,-175,1346,-40,0,-44,1347,-73,0,-80,1353,55,0,25,1354,164,0,73,1355,289,0,129,1356,276,0,124,1357,69,0,31,1358,87,0,39,1359,147,0,66,1360,94,0,42,1361,149,0,67,1362,18,0,8,1371,-71,0,-32,1372,-200,0,-90,1373,-299,0,-134,1374,-80,0,-36,1375,-1,0,-1,1377,1,0,0,1379,125,0,0,1380,120,0,0,1381,282,0,0,1382,339,0,0,1383,241,0,0,1384,93,0,0,1385,257,0,0,1386,144,0,0,1387,8,0,0,1389,88,0,0,1405,37,0,40,1406,6,0,6,1408,3,0,3,1409,44,0,48,1410,114,0,125,1411,1,0,2,1412,1,0,1,1413,110,0,120,1414,189,0,207,1415,71,0,78,1416,23,0,25,1417,24,0,27,1420,226,0,247,1421,233,0,255,1439,-43,0,-19,1441,-228,0,-102,1442,-178,0,-80,1443,-306,0,-137,1444,-143,0,-64,1446,-1,0,0,1451,-262,0,-117,1453,88,0,39,1459,1,0,0,1461,136,0,-63,1462,1,0,-1,1463,263,0,-122,1464,297,0,-138,1465,203,0,-95,1468,74,0,-34,1469,232,0,-108,1470,307,0,-143,1471,171,0,-80,1481,-109,0,0,1482,-1,0,0,1483,79,0,-37,1484,43,0,-20,1486,-125,0,0,1487,-120,0,0,1488,-282,0,0,1489,-88,0,0,1490,-8,0,0,1491,-241,0,0,1492,-144,0,0,1493,-257,0,0,1494,-93,0,0,1496,-339,0,0,1510,-17,0,8,1511,-149,0,69,1512,-52,0,24,1513,-15,0,7,1515,47,0,-52,1517,10,0,-11,1596,73,0,-80,1597,188,0,-205,1598,163,0,-178,1599,228,0,-249,1600,127,0,-139,1601,1,0,-1,1603,40,0,-44,1604,160,0,-175,1605,140,0,-153,1606,-1,0,0,1608,-144,0,67,1609,-93,0,43,1610,-312,0,145,1611,-82,0,38,1612,-283,0,132,1613,-272,0,127,1614,-168,0,78,1615,-176,0,82,1616,-2,0,-1,1617,1,0,-3,1619,-56,0,26,1622,-89,0,42,1623,-69,0,32,1653,-37,0,40,1655,-71,0,78,1656,-226,0,247,1657,-44,0,48,1658,-233,0,255,1659,-114,0,125,1660,-110,0,120,1661,-1,0,1,1670,-1,0,2,1673,-6,0,6,1674,-3,0,3,1685,-23,0,25,1686,-189,0,207,1687,-24,0,27,1691,40,0,-44,1692,154,0,-169,1722,-41,0,-19,1723,109,0,0,1725,50,0,0,1726,1,0,0,1730,172,0,77,1731,316,0,141,1732,-1,0,-3,1865,-234,0,-256,1867,4,0,2,1869,298,0,133,1870,281,0,126,1871,304,0,136,1872,158,0,71,1873,159,0,71,1874,98,0,44,1875,27,0,12,1876,4,0,2,1877,156,0,70,1878,130,0,58,1879,12,0,0,1881,9,0,0,1882,-281,0,-126,1883,-289,0,-129,1884,-300,0,-134,1885,316,0,0,1886,124,0,0,1887,319,0,0,1888,307,0,0,1889,286,0,0,1890,327,0,0,1891,66,0,0,1892,117,0,0,1893,272,0,0,1894,137,0,0,1895,306,0,0,1896,225,0,0,1898,21,0,0,1899,208,0,0,1907,6,0,7,1908,115,0,126,1909,15,0,17,1910,218,0,239,1911,120,0,132,1912,40,0,44,1913,95,0,104,1914,45,0,49,1915,18,0,19,1919,14,0,15,1923,211,0,231,1924,166,0,182,1928,11,0,0,1929,-27,0,-12,1930,-196,0,-88,1931,-165,0,-74,1932,-316,0,-141,1933,-309,0,-138,1934,-100,0,-45,1936,-10,0,-4,1937,-23,0,-10,1938,-21,0,-9,1943,-191,0,-85,1944,51,0,23,1945,64,0,29,1946,61,0,27,1949,223,0,100,1951,27,0,-12,1953,15,0,-7,1954,158,0,-74,1955,20,0,-9,1956,274,0,-128,1957,295,0,-138,1958,96,0,-45,1959,216,0,-101,1960,312,0,-145,1961,194,0,-91,1962,194,0,-91,1967,11,0,-5,1968,-12,0,0,1969,-93,0,0,1970,-11,0,0,1972,-11,0,0,1973,-286,0,0,1974,-307,0,0,1975,-327,0,0,1977,-272,0,0,1978,-144,0,0,1980,-137,0,0,1983,-1,0,0,1984,-100,0,0,1985,-123,0,0,1986,-225,0,0,1987,-316,0,0,1988,-306,0,0,1989,-294,0,0,1997,234,0,-256,1999,-27,0,13,2000,-297,0,138,2001,-173,0,81,2002,-206,0,96,2003,-62,0,29,2004,-154,0,72,2005,-164,0,77,2006,-223,0,104,2007,-304,0,142,2008,-298,0,139,2009,-283,0,132,2010,-267,0,124,2011,-148,0,69,2012,-88,0,41,2013,-34,0,16,2014,2,0,-4,2015,-26,0,12,2016,-1,0,1,2017,-4,0,2,2019,-78,0,36,2023,-14,0,15,2024,-15,0,17,2032,-211,0,231,2033,-132,0,145,2034,-52,0,57,2035,-45,0,49,2036,-95,0,104,2037,-40,0,44,2044,-14,0,15,2048,38,0,-42,2049,155,0,-169,2050,39,0,-43,2053,-78,0,36,2054,-150,0,70,2055,-78,0,36,2056,-158,0,73,2057,-61,0,29,2058,271,0,-126,2059,86,0,39,2060,270,0,121,2061,168,0,75,2062,302,0,135,2063,-155,0,-169,2064,-38,0,-42,2065,-39,0,-43,2066,-6,0,-6,2067,-2,0,-4,2068,30,0,13,2069,180,0,81,2070,302,0,135,2071,213,0,95,2072,1,0,1,2073,161,0,72,2074,79,0,35,2076,93,0,0,2077,100,0,0,2078,123,0,0,2079,10,0,0,2083,228,0,250,2084,132,0,145,2089,10,0,0,2090,-267,0,-120,2091,-17,0,-7,2092,77,0,34,2095,22,0,-10,2096,290,0,-135,2099,-10,0,0,2100,-124,0,0,2101,-66,0,0,2102,-21,0,0,2103,-96,0,45,2104,-276,0,128,2105,-155,0,72,2106,-284,0,132,2107,-172,0,80,2108,-53,0,25,2109,-6,0,7,2110,-120,0,132,2111,-228,0,250,2113,272,0,122,2114,282,0,126,2115,33,0,15];

        offsets.push(...(st.sex==="F" ? [1374, 8, 0, 0, 1376, 387, 0, 0, 1377, 383, 0, 0, 1378, 328, 0, 0, 1379, 482, 0, 0, 1380, 344, 0, 0, 1381, 273, 0, 0, 1382, 357, 0, 0, 1383, 116, 0, 0, 1384, 30, 0, 0, 1385, 15, 0, 0, 1386, 519, 0, 0, 1387, 57, 0, 0, 1442, 4, 0, 0, 1443, 3, 0, 0, 1446, 18, 0, 0, 1455, -3, 0, 0, 1456, -4, 0, 0, 1476, -2, 0, 0, 1477, -209, 0, 0, 1478, -8, 0, 0, 1482, -387, 0, 0, 1483, -383, 0, 0, 1484, -328, 0, 0, 1485, -519, 0, 0, 1486, -30, 0, 0, 1487, -344, 0, 0, 1488, -116, 0, 0, 1489, -357, 0, 0, 1490, -273, 0, 0, 1492, -482, 0, 0, 1494, -10, 0, 0, 1495, -5, 0, 0, 1496, -15, 0, 0, 1497, -11, 0, 0, 1498, -10, 0, 0, 1500, -18, 0, 0, 1717, 2, 0, 0, 1719, 209, 0, 0, 1721, 80, 0, 0, 1722, 31, 0, 0, 1723, 26, 0, 0, 1874, 56, 0, 0, 1875, 3, 0, 0, 1876, 44, 0, 0, 1879, 685, 0, 0, 1880, 386, 0, 0, 1881, 683, 0, 0, 1882, 379, 0, 0, 1883, 680, 0, 0, 1884, 677, 0, 0, 1885, 157, 0, 0, 1886, 226, 0, 0, 1887, 357, 0, 0, 1888, 140, 0, 0, 1889, 379, 0, 0, 1890, 236, 0, 0, 1891, 338, 0, 0, 1892, 313, 0, 0, 1893, 685, 0, 0, 1895, 103, 0, 0, 1896, 42, 0, 0, 1918, 3, 0, 0, 1919, 51, 0, 0, 1930, 37, 0, 0, 1931, 2, 0, 0, 1951, -3, 0, 0, 1954, -56, 0, 0, 1955, -297, 0, 0, 1956, -54, 0, 0, 1957, -3, 0, 0, 1958, -51, 0, 0, 1959, -680, 0, 0, 1960, -379, 0, 0, 1961, -677, 0, 0, 1962, -338, 0, 0, 1963, -357, 0, 0, 1964, -682, 0, 0, 1965, -35, 0, 0, 1966, -140, 0, 0, 1967, -2, 0, 0, 1968, -39, 0, 0, 1969, -102, 0, 0, 1970, -127, 0, 0, 1971, -236, 0, 0, 1972, -685, 0, 0, 1973, -379, 0, 0, 1974, -684, 0, 0, 1976, -103, 0, 0, 1977, -5, 0, 0, 1978, -4, 0, 0, 1979, -4, 0, 0, 2056, 297, 0, 0, 2057, 102, 0, 0, 2058, 127, 0, 0, 2059, 115, 0, 0, 2060, 39, 0, 0, 2069, 52, 0, 0, 2078, -52, 0, 0, 2079, -386, 0, 0, 2080, -157, 0, 0, 2081, -313, 0, 0] : [1377, 7, 0, 0, 1379, 381, 0, 0, 1380, 376, 0, 0, 1381, 329, 0, 0, 1382, 488, 0, 0, 1383, 346, 0, 0, 1384, 269, 0, 0, 1385, 360, 0, 0, 1386, 113, 0, 0, 1387, 30, 0, 0, 1388, 14, 0, 0, 1389, 513, 0, 0, 1390, 50, 0, 0, 1445, 3, 0, 0, 1446, 3, 0, 0, 1449, 11, 0, 0, 1459, -3, 0, 0, 1460, -3, 0, 0, 1480, -2, 0, 0, 1481, -191, 0, 0, 1482, -7, 0, 0, 1486, -381, 0, 0, 1487, -376, 0, 0, 1488, -329, 0, 0, 1489, -513, 0, 0, 1490, -30, 0, 0, 1491, -346, 0, 0, 1492, -113, 0, 0, 1493, -360, 0, 0, 1494, -269, 0, 0, 1496, -488, 0, 0, 1498, -9, 0, 0, 1499, -3, 0, 0, 1500, -14, 0, 0, 1501, -24, 0, 0, 1502, -3, 0, 0, 1504, -11, 0, 0, 1721, 2, 0, 0, 1723, 191, 0, 0, 1725, 71, 0, 0, 1726, 18, 0, 0, 1727, 24, 0, 0, 1879, 53, 0, 0, 1880, 3, 0, 0, 1881, 44, 0, 0, 1885, 685, 0, 0, 1886, 380, 0, 0, 1887, 684, 0, 0, 1888, 382, 0, 0, 1889, 679, 0, 0, 1890, 678, 0, 0, 1891, 174, 0, 0, 1892, 227, 0, 0, 1893, 361, 0, 0, 1894, 139, 0, 0, 1895, 381, 0, 0, 1896, 239, 0, 0, 1897, 309, 0, 0, 1898, 298, 0, 0, 1899, 684, 0, 0, 1902, 80, 0, 0, 1903, 40, 0, 0, 1927, 3, 0, 0, 1928, 49, 0, 0, 1940, 33, 0, 0, 1941, 1, 0, 0, 1965, -3, 0, 0, 1968, -53, 0, 0, 1969, -310, 0, 0, 1970, -53, 0, 0, 1971, -3, 0, 0, 1972, -49, 0, 0, 1973, -679, 0, 0, 1974, -382, 0, 0, 1975, -678, 0, 0, 1976, -309, 0, 0, 1977, -361, 0, 0, 1978, -680, 0, 0, 1979, -35, 0, 0, 1980, -139, 0, 0, 1981, -1, 0, 0, 1983, -36, 0, 0, 1984, -106, 0, 0, 1985, -126, 0, 0, 1986, -239, 0, 0, 1987, -685, 0, 0, 1988, -381, 0, 0, 1989, -683, 0, 0, 1992, -80, 0, 0, 1993, -7, 0, 0, 1994, -6, 0, 0, 1995, -7, 0, 0, 2076, 310, 0, 0, 2077, 106, 0, 0, 2078, 126, 0, 0, 2079, 69, 0, 0, 2080, 35, 0, 0, 2089, 50, 0, 0, 2099, -50, 0, 0, 2100, -380, 0, 0, 2101, -174, 0, 0, 2102, -298, 0, 0]));
        const pos=teeth.attributes.position, t=teeth.attributes.tangent;
        const idx=teeth.index.array, xyz=pos.array;
        const {wid,nw}=weldIds(xyz,pos.count,1e7);
        const frame=()=>surfaceNormals(xyz,idx,wid,nw,new Float64Array(xyz.length),new Float64Array(3*nw));
        const src=frame();
        for(let i=0;i<offsets.length;i+=4) {
            for(let c=0;c<3;c++) xyz[3*offsets[i]+c]+=offsets[i+1+c]*1e-6;
        }
        const dst=frame();
        if(t && !teeth._rest236) teeth._rest236=t.array.slice();
        for(const attr of [teeth.attributes.normal,t]) {
            if(!attr)continue;
            const a=attr.array;
            for(let i=0;i<pos.count;i++) {
                const j=i*3,o=i*attr.itemSize;
                if(src[j]===dst[j] && src[j+1]===dst[j+1] && src[j+2]===dst[j+2])continue;
                turnInto(a,o,src[j],src[j+1],src[j+2],dst[j],dst[j+1],dst[j+2],a[o],a[o+1],a[o+2]);
            }
            attr.needsUpdate=true;
        }
        pos.needsUpdate=true;
        dropBounds(teeth);
    }
    r.inside227=[];
    for (const at of [r.nrm,r.tan]) {
        if (!at) continue;
        const saved=at.array.slice();
        r.inside227.push([at,saved]);
        for (let i=0;i<r.n;i++) {
            const j=3*i, o=at.itemSize*i;
            if (a[j]===b[j] && a[j+1]===b[j+1] && a[j+2]===b[j+2]) continue;
            turnInto(at.array,o,a[j],a[j+1],a[j+2],b[j],b[j+1],b[j+2],saved[o],saved[o+1],saved[o+2]);
        }
        at.needsUpdate=true;
    }
    r.pos.needsUpdate=true;
    r.moved=true;
    dropBounds(r.geo);
}

function lipRelease239(st,head,once){
    const g=head.geo, layer=head.mesh.morphTargetDictionary.lipRelease;
    const dp=g.morphAttributes.position[layer].array, dn=g.morphAttributes.normal[layer].array;
    clear(dp);clear(dn);

    if(st.sex!=='M'||head.n!==11381)return;
    const fingerprint=a=>{
        let h=2166136261;
        for(let i=0;i<a.length;i++)h=Math.imul(h^a[i],16777619);
        return h>>>0;
    };
    const p=g.attributes.position.array;
    const localFit=g.index && p instanceof Float32Array &&
        fingerprint(g.index.array)===0xb9fc1095 &&
        fingerprint(new Uint32Array(p.buffer,p.byteOffset,p.length))===0x97587654;
    if(!localFit&&!st.recOf('mouth_lining')?.inside227)return;
    const rows=[[9390,4087,.18],[9394,4091,.18],[9396,4093,.08],[9442,4141,.18],
        [9505,4204,-.18],[9506,4205,-.10],[9507,4206,-.18],[9546,4245,-.18],
        [9547,4246,-.18],[9552,4251,-.18]];
    const P=g.attributes.position.array,N=g.attributes.normal.array;

    if(!localFit)for(const [l,r]of rows){
        const a=3*l,b=3*r;
        if(Math.abs(P[a]+P[b])>.00001||Math.abs(P[a+1]-P[b+1])>.00001||
            Math.abs(P[a+2]-P[b+2])>.00001||Math.abs(P[a]+.023)>.002||
            Math.abs(P[a+1]-1.5795)>.001||Math.abs(P[a+2]-.147)>.002)return;
    }
    const moved=P.slice();
    if(localFit){

        for(const row of rows)row[2]*=1.16;
        rows.push([9445,4144,.1],[9508,4207,-.1],[9395,4092,.012]);
        dp[3*4092]=-.000012;
        dp[3*9395]=.000012;
        dp[3*4092+2]=dp[3*9395+2]=-.000012;

        dp[3*4087]=dp[3*9505]=.000030;
        dp[3*9390]=dp[3*4204]=-.000030;
        dp[3*4087+2]=dp[3*9390+2]=-.000040;
        dp[3*4204+2]=dp[3*9505+2]=.000040;
    }
    for(const [l,r,h]of rows)for(const i of [l,r]){
        dp[3*i+1]=h*.001;
        for(let j=3*i;j<3*i+3;j++)moved[j]+=dp[j];
    }
    turned(weldNow(st,head,once),P,moved,rows.flatMap(([l,r])=>[l,r]),(i,a,b,o)=>{
        const j=3*i;
        turnInto(dn,j,a[o],a[o+1],a[o+2],b[o],b[o+1],b[o+2],N[j],N[j+1],N[j+2]);
        for(let c=0;c<3;c++)dn[j+c]-=N[j+c];
    });
}

function fitArch307(st,rec,once){

    const upper=3*st.jointAt.get('lip_upper_C'), lower=3*st.jointAt.get('lip_lower_C');
    const lipSpan=st.J[upper+1]-st.J[lower+1];
    const wing=c=>{
        if(!(lipSpan>.004 && lipSpan<.022))return 1;
        const below=(st.J[upper+1]-st.J[c+1])/lipSpan;
        const a=Math.min(1,Math.max(0,(.81-below)/.31));
        return 1-.42*a*a*(3-2*a);
    };
    const g=rec.geo,layer=rec.mesh.morphTargetDictionary.smileArch;
    const dp=g.morphAttributes.position[layer].array,dn=g.morphAttributes.normal[layer].array;
    clear(dp);clear(dn);
    const inside=rec===st.recOf('mouth_lining');
    const {position,normal,skinIndex,skinWeight}=g.attributes;
    const P=position.array,N=normal.array;
    const moved=P.slice(), ids=[];
    const share=rec.mesh.skeleton.bones.map(b=>b.name==='lip_upper_C'?1.44:b.name==='lip_upper_L'||b.name==='lip_upper_R'?.82:0);
    const ease=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t);};
    const cl=3*st.jointAt.get('lip_corner_L'),cr=3*st.jointAt.get('lip_corner_R');
    for(let i=0;i<rec.n;i++){
        const k=3*i;
        const c=P[k]>0?cl:cr;
        const r=Math.abs(st.J[c])*1000;
        const x=Math.abs(P[k])*1000,y=(P[k+1]-st.J[c+1])*1000,z=(P[k+2]-st.J[c+2])*1000;
        if(!(r>12 && r<40))continue;
        let lip=0;
        for(let j=0;j<4;j++){
            const q=share[skinIndex.getComponent(i,j)];
            if(q)lip+=skinWeight.getComponent(i,j)*q;
        }
        if(!lip&&(x<=.45*r||x>=2.22*r||Math.abs(y)>=1.32*r||-z>=1.37*r))continue;
        const side=ease(.45*r,1.04*r,x)*(1-ease(1.12*r,2.22*r,x));
        const pad=(1.34+1.52*ease(.30*r,.86*r,x))*side*(1-ease(.25*r,1.32*r,Math.abs(y)))*(1-ease(.31*r,1.37*r,-z));
        const wall=inside?(1-ease(3.05,6.32,y))*ease(-4.8,-.88,y):1;
        const deep=inside ? 1-.86*ease(.65,10.4,-z) : 1;

          let dy=(lip+pad*wing(c))*wall*deep*.001;
          if(st.cover765 && lip>0) {
              const center=1-ease(.42*r,.82*r,x);
              const seat=inside ? 1-ease(-3.65,-.45,(P[k+1]-st.J[upper+1])*1000) : 1;
              dy-=.001*st.cover765*center*seat*lip;
          }
        if(!dy)continue;
        dp[k+1]=dy;moved[k+1]+=dy;ids.push(i);
    }
    turned(weldNow(st,rec,once),P,moved,ids,(i,a,b,o)=>{
        const j=3*i;
        turnInto(dn,j,a[o],a[o+1],a[o+2],b[o],b[o+1],b[o+2],N[j],N[j+1],N[j+2]);
        for(let c=0;c<3;c++)dn[j+c]-=N[j+c];
    });
}

function fitLowerRoll(L,P,N,sd,piv,F,dp,dn,keys,depth,Ns){
    const eye=piv['eye_'+sd], S=lidStep;
    if(!eye)return;
    const lower=L.jointWeight('lid_lower_'+sd);
    const moved=P.slice(), ids=[], mark=(k)=>{if(ids[ids.length-1]!==k/3)ids.push(k/3);};
    for(let k=0;k<P.length;k+=3){
        const x=Math.abs(P[k]-eye[0]),y=eye[1]-P[k+1],z=P[k+2]-eye[2];
        const w=lower[k/3];
        if(x>=12 || y<=3 || y>=14 || z<=6 || w<=.15 || w>=1)continue;
        const zone=(1-S(7,12,x))*S(3,5.8,y)*(1-S(11,14,y))*S(6,10,z);
        const outer=S(.15,.41,w)*(1-S(.51,.68,w));
        const inner=S(.51,.76,w)*(1-.44*S(.87,.992,w))*S(0,.009,1-w);
        const height=zone*(.57*inner-.22*outer+.16*inner*S(.85,.96,w));

        const front=.23*zone*inner;
        const t=.325*w,c=Math.cos(t),s=Math.sin(t);
        const dy=c*height+s*front,dz=c*front-s*height;
        moved[k+1]+=dy;moved[k+2]+=dz;mark(k);
        dp[k+1]=dy*.001;dp[k+2]=dz*.001;
    }

    {
    const actions=(keys||[]).filter(g=>g.k[0].endsWith('_'+sd));
    const turn=top=>actions.find(g=>g.rot&&g.upper===top)?.k[3]||0;
    const push=top=>actions.find(g=>!g.rot&&g.upper===top)?.k[2][2]||0;
    const a=.615*turn(false), b=.780*turn(true);
    const factor=.72*(1-S(11,17,a));
    const rad=Math.PI/180;
    const upper=L.jointWeight('lid_upper_'+sd), globe=L.jointWeight('eye_'+sd);

    function cheekRoom(){
        const male=P.length===3*11381;
        if(!male && P.length!==3*11392)return 0;
        const [top,i,j]=sd==='L'?[male?4472:4478,818,787]:
            (male?[9773,6115,6084]:[9766,6102,6071]);
        const V=globalThis.THREE.Vector3;
        const at=n=>new V().fromArray(P,n*3);
        const base=at(j).sub(at(i));
        const h=at(top).sub(at(i)).cross(base).length()/Math.max(1e-6,base.length());
        return .38+.62*S(1.05,1.18,h);
    }
    const cheekGain=cheekRoom();

    const ca=Math.cos(rad*a)-1,sa=Math.sin(rad*a);

    if(depth)for(let i=0;i<lower.length;i++){
        const w=lower[i],z=depth[i];
        if(!z||!w)continue;
        const c=1+w*ca,s=w*sa,d=c*c+s*s;
        const y0=s*z/d,z0=(c/d-1)*z;
        dp[3*i+1]+=y0;dp[3*i+2]+=z0;
        moved[3*i+1]+=1000*y0;moved[3*i+2]+=1000*z0;mark(3*i);
    }
    for(let k=0;k<P.length;k+=3){
        const x=Math.abs(P[k]-eye[0]),y=P[k+1]-eye[1],z=P[k+2]-eye[2];
        const w=lower[k/3];
        if(w<=0||w>=.66||globe[k/3]>.001||x>=19||y>=-8||y<=-26||z<=4)continue;

        const follow=S(8,14,-y);
        const fixed=follow+.64*cheekGain*(S(8,11.9,-y)-follow);
        const mask=.86*fixed*(1-S(21,26,-y))*(1-S(9,19,x))*
            S(4,8,z)*(1-S(.39,.66,w));
        const c=1+w*ca,s=w*sa;
        const dy=w*(sa*z-ca*y),dz=-w*(ca*z+sa*y+push(false));
        const g=mask/(c*c+s*s);
        const ry=g*(c*dy+s*dz),rz=g*(c*dz-s*dy);
        moved[k+1]+=ry;moved[k+2]+=rz;mark(k);
        dp[k+1]+=ry*.001;dp[k+2]+=rz*.001;
    }
    for(let k=0;k<P.length;k+=3){
        const x=(sd==='L'?1:-1)*(P[k]-eye[0]),y=P[k+1]-eye[1],z=P[k+2]-eye[2];
        if(Math.abs(x)<7 || Math.abs(x)>21 || z<=-3 || z>=10 || Math.abs(y)>9)continue;

        const gain=x<0 ? .87*factor+.10*(1-factor)
                       : factor*(1+.25*S(.56,.78,upper[k/3]));
        const mask=gain*S(7,11,Math.abs(x))*
               (1-S(5,10,z))*S(-3,1,z)*(1-S(3,9,Math.abs(y)));
        if(!mask)continue;
        const u=upper[k/3],l=lower[k/3],e=globe[k/3];
        const c=1+u*(Math.cos(rad*b)-1)+l*(Math.cos(rad*a)-1)+e*(Math.cos(rad*45)-1);
        const s=u*Math.sin(rad*b)+l*Math.sin(rad*a)+e*Math.sin(rad*45);
        const dy=y-(c*y-s*z), dz=z-(s*y+c*z+u*push(true)+l*push(false));
        const h=mask/(c*c+s*s);
        const ry=h*(c*dy+s*dz),rz=h*(c*dz-s*dy);
        moved[k+1]+=ry;moved[k+2]+=rz;mark(k);
        dp[k+1]+=ry*.001;dp[k+2]+=rz*.001;
    }
    }

    const net=L.net,places=touchedBy(net,ids,L.mark),b=normalsAt(net,moved,places,roomFor('B',3*net.nw));
    for(const w of places)for(let e=net.vAt[w];e<net.vAt[w+1];e++){
        const k=3*net.vOf[e],o=3*w;
        if(Ns[k]===b[o]&&Ns[k+1]===b[o+1]&&Ns[k+2]===b[o+2])continue;
        turnInto(dn,k,Ns[k],Ns[k+1],Ns[k+2],b[o],b[o+1],b[o+2],N[k],N[k+1],N[k+2]);
        for(let j=0;j<3;j++)dn[k+j]-=N[k+j];
    }
}

const lies=(once,head,L)=>once('metres',()=>{
    const base=Float64Array.from(rowsOf(head.geo.attributes.position)),na=new Float64Array(3*L.nw);
    surfaceNormals(base,L.net.F,L.wid,L.nw,new Float64Array(3*head.n),na);
    return {base,na};
});

const LID_ROLL = { ROWS: [[706,709,717,714,710,713,719,721,722,725,726], [707,708,716,715,711,712,718,720,723,724,727], [103,105,107,7,6,4324,4325,4326,4319,4316,4317]], OVER: .5, BEHIND: .3, LIT: [-44,-38], OPEN: [.1,.45], FAR: [12,17] };
function* fitLidSupport(st,fev,head,side,mp,mn,dict,once){
    const g=head.geo, F=g.index.array, P=g.attributes.position, N=g.attributes.normal;
    const isLeft=side==='L', key=isLeft?'Left':'Right', L=st.lids.L;
    const U=L.jointWeight('lid_upper_'+side), B=L.jointWeight('lid_lower_'+side), E=L.jointWeight('eye_'+side);
    const origin=3*st.jointAt.get('eye_'+side);
    const M=['eyeBlink','arc','medial','roll','seal'].map(nm=>mp[dict[nm+key]].array);
    const out=mp[dict['support'+key]].array, normal=mn[dict['support'+key]].array;
    const items=st.gazeKeys.filter(g=>g.k[0].endsWith('_'+side));
    const turn=top=>items.find(g=>g.rot&&g.upper===top).k[3];
    const push=top=>items.find(g=>!g.rot&&g.upper===top).k[2][2];
    const du=turn(true),dl=turn(false),pu=push(true),pl=push(false);
    const blink=fev.blink[isLeft?0:1];
    const rad=Math.PI/180,extra=st.ctx.vrm.scene.userData.downClosure[side]/rad;
    const low=1-lidStep(11,17,.615*dl);

    const pts=new Map(),places=new Map(),net=L.net;
    const V=globalThis.THREE.Vector3;
    const each=(map,f)=>{for(const [w,v]of map)for(let e=net.vAt[w];e<net.vAt[w+1];e++)f(net.vOf[e],v);};
    for(let i=0;i<head.n;i++){
        const x=1000*(P.getX(i)-st.J[origin]);
        if(Math.abs(x)>21)continue;
        const y=1000*(P.getY(i)-st.J[origin+1]),z=1000*(P.getZ(i)-st.J[origin+2]);
        if(Math.abs(y)>16||z<-3||z>20)continue;
        const w=L.wid[i];
        if(!places.has(w))places.set(w,places.size);
        pts.set(i,{i,p:{x,y,z},d:places.get(w)});
    }
    const D=new Float64Array(3*places.size);
    {

    const m=pts.size,Q=new Float64Array(3*m),of=new Int32Array(m),id=new Int32Array(m),at=new Int32Array(head.n).fill(-1);
    {let j=0;for(const [i,v]of pts){Q[3*j]=v.p.x;Q[3*j+1]=v.p.y;Q[3*j+2]=v.p.z;of[j]=v.d;id[j]=i;at[i]=j++;}}
    const corners=[],area=[];
    for(let k=0;k<F.length;k+=3){
        const a=at[F[k]],b=at[F[k+1]],c=at[F[k+2]];
        if(a<0||b<0||c<0)continue;
        const ux=Q[3*b]-Q[3*a],uy=Q[3*b+1]-Q[3*a+1],uz=Q[3*b+2]-Q[3*a+2],vx=Q[3*c]-Q[3*a],vy=Q[3*c+1]-Q[3*a+1],vz=Q[3*c+2]-Q[3*a+2];
        const nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx,l=nx*nx+ny*ny+nz*nz;
        if(l<1.e-10)continue;
        const t=1/l;
        corners.push(a,b,c);area.push(nx*t,ny*t,nz*t);
    }
    const fc=Int32Array.from(corners),fn=Float64Array.from(area),nf=fc.length/3,held=Uint8Array.from(id,i=>E[i]>.98?1:0);
    if(due(1))yield;

    const poses=[1,35/45].map(d=>{
        const close=Math.max(0,1-d*((du-dl)/blink+.115));
        const A=du*.78*d+BLINK_SHARE*blink*close+extra*d;
        const C=dl*.615*d-(1-BLINK_SHARE)*blink*close;
        const weights=[Math.min(1.85,Math.max(close,A*lidStep(12,26,A)/(BLINK_SHARE*blink))),
            1-d*(.24*(1-low)-.22*low),1.30,d*(1-.165*low),1-.25*d];
        const angles=[A*rad,C*rad,45*d*rad],cs=angles.map(t=>Math.cos(t)-1),sn=angles.map(Math.sin);
        const X=new Float64Array(3*m),cos=new Float64Array(m),sin=new Float64Array(m);
        for(let j=0;j<m;j++){
            const i=id[j],k=3*i;
            const c=1+cs[0]*U[i]+cs[1]*B[i]+cs[2]*E[i];
            const s=sn[0]*U[i]+sn[1]*B[i]+sn[2]*E[i];
            const t=U[i]*(pu*d+BLINK_PUSH[0]*close)+B[i]*(pl*d*.20+BLINK_PUSH[1]*close);
            let x=Q[3*j],y=Q[3*j+1],z=Q[3*j+2];
            for(let r=0;r<M.length;r++){
                const T=M[r],w=weights[r]*1000;
                x+=T[k]*w;y+=T[k+1]*w;z+=T[k+2]*w;
            }
            cos[j]=c;sin[j]=s;
            X[3*j]=x;X[3*j+1]=c*y-s*z;X[3*j+2]=s*y+c*z+t;
        }
        return {d,X,cos,sin,whole:new Float64Array(nf)};
    });
    const moved=new Float64Array(places.size),g=new Float64Array(9);
    let clock=0;
    for(let step=0;step<10;step++){
        if(due(1))yield;
        let worst=0;
        for(const {d,X,cos,sin,whole} of poses)for(let f=0;f<nf;f++){
            const a=fc[3*f],b=fc[3*f+1],c=fc[3*f+2],oa=of[a],ob=of[b],oc=of[c],when=whole[f];
            if(when>moved[oa]&&when>moved[ob]&&when>moved[oc])continue;
            const nx=fn[3*f],ny=fn[3*f+1],nz=fn[3*f+2],ca=cos[a],sa=sin[a],cb=cos[b],sb=sin[b],cc=cos[c],sc=sin[c],A=3*oa,B=3*ob,C=3*oc;
            const ax=X[3*a]+d*D[A],ay=X[3*a+1]+d*(ca*D[A+1]-sa*D[A+2]),az=X[3*a+2]+d*(sa*D[A+1]+ca*D[A+2]);
            const ux=X[3*b]+d*D[B]-ax,uy=X[3*b+1]+d*(cb*D[B+1]-sb*D[B+2])-ay,uz=X[3*b+2]+d*(sb*D[B+1]+cb*D[B+2])-az;
            const vx=X[3*c]+d*D[C]-ax,vy=X[3*c+1]+d*(cc*D[C+1]-sc*D[C+2])-ay,vz=X[3*c+2]+d*(sc*D[C+1]+cc*D[C+2])-az;
            const diff=.105-((uy*vz-uz*vy)*nx+(uz*vx-ux*vz)*ny+(ux*vy-uy*vx)*nz);
            if(diff<.0001){whole[f]=++clock;continue;}
            worst=Math.max(worst,diff);
            g[3]=vy*nz-vz*ny;g[4]=vz*nx-vx*nz;g[5]=vx*ny-vy*nx;
            g[6]=ny*uz-nz*uy;g[7]=nz*ux-nx*uz;g[8]=nx*uy-ny*ux;
            g[0]=-(g[3]+g[6]);g[1]=-(g[4]+g[7]);g[2]=-(g[5]+g[8]);
            let sum=0;
            for(let j=0;j<3;j++){

                const q=fc[3*f+j],c=cos[q],s=sin[q],o=3*j,x=g[o],y=g[o+1],z=g[o+2];
                if(held[q])g[o]=g[o+1]=g[o+2]=0;
                else{g[o]=x*d;g[o+1]=(c*y+s*z)*d;g[o+2]=(c*z-s*y)*d;}
                sum+=g[o]*g[o]+g[o+1]*g[o+1]+g[o+2]*g[o+2];
            }
            if(sum>1.e-9)for(let j=0;j<3;j++){
                const w=of[fc[3*f+j]],r=3*w,o=3*j,k=.88*diff/sum;
                D[r]+=g[o]*k;D[r+1]+=g[o+1]*k;D[r+2]+=g[o+2]*k;
                const l=D[r]*D[r]+D[r+1]*D[r+1]+D[r+2]*D[r+2];
                if(l>.56*.56){const t=1/(Math.sqrt(l)||1);for(let c=0;c<3;c++)D[r+c]=D[r+c]*t*.56;}
                moved[w]=++clock;
            }
        }
        if(worst<.001)break;
    }
    }
    if(due(1))yield;

    const {base,na}=lies(once,head,L);
    const shape=base.slice();
    function finish(out,normal){
        const ids=[];
        for(let i=0,k=0;i<head.n;i++,k+=3)if(out[k]||out[k+1]||out[k+2]){ids.push(i);shape[k]+=out[k];shape[k+1]+=out[k+1];shape[k+2]+=out[k+2];}
        const near=touchedBy(net,ids,L.mark),nb=normalsAt(net,shape,near,roomFor('B',3*net.nw));
        for(const i of ids)for(let k=3*i;k<3*i+3;k++)shape[k]=base[k];
        for(const w of near){
            const o=3*w;
            if(na[o]===nb[o]&&na[o+1]===nb[o+1]&&na[o+2]===nb[o+2])continue;
            for(let e=net.vAt[w];e<net.vAt[w+1];e++){
                const i=net.vOf[e],k=3*i,x=N.getX(i),y=N.getY(i),z=N.getZ(i);
                turnInto(normal,k,na[o],na[o+1],na[o+2],nb[o],nb[o+1],nb[o+2],x,y,z);
                normal[k]-=x;normal[k+1]-=y;normal[k+2]-=z;
            }
        }
    }
    const lining=mp[dict['lining'+key]].array;
    for(const [i,a]of pts){
        for(let c=0;c<3;c++)out[3*i+c]=D[3*a.d+c]*.001;
        const {x,y,z}=a.p, ax=Math.abs(x), ay=Math.abs(y);
        const outside=(isLeft?x:-x)>0;
        const k=i*3;
        if(outside){
            const near=lidStep(8,11,ax)*(1-lidStep(4,8,z))*lidStep(0,3,z)*(1-lidStep(2.2,5,ay));
            lining[k+1]=.00068*near*(U[i]-B[i]);

            const depth=lidStep(9,12,ax)*(1-lidStep(2.6,4.7,z))*lidStep(-2,0,z)*(1-lidStep(1.9,4,ay));
            out[k+2]+=.00032*depth*E[i]*(1-lidStep(.70,.95,E[i]));
        }
    }
    finish(out,normal);

    if(head.n!==11381 && head.n!==11392)return;
    const split=head.n===11381?6:0;
    const rows=[
        [4394,4395,4396,4397,4398,4399,4400], [709,717,714,710,713,719],
        [708,716,715,711,712,718], [105,107,7,6,4324,4325],
        [106,108,4,5,4347,4348], [569,4258,4259,4260,4261]
    ];
    function lookup(id){
        if(id>=4258)id-=split;
        return isLeft?id:opposite(st,head,id);
    }
    if(due(1))yield;
    const dy=P.getY(lookup(711))-P.getY(lookup(710));
    const dz=P.getZ(lookup(711))-P.getZ(lookup(710));
    const scale=Math.hypot(dy,dz);
    if(scale<1e-6)return;

    const hood=1000*(P.getZ(lookup(710))-P.getZ(lookup(4486)));
    const openGain=1-.94*lidStep(2.55,3.55,hood);
    const dropGain=lidStep(-.05,.50,dz/scale)*(.25+.75*openGain);
    const recessed=split?1-lidStep(0,2.9,1000*(P.getZ(lookup(5))-P.getZ(lookup(880)))):0;

    const reserveDepth=[.06,.22,-.39,.27,-.08,0];
    const profile=[.17,.40,-.82,.22,-.08,0];
    const slide=[[-.05,.08],[-.16,.17],[-.21,-.02],[-.36,-.58],[-.64,-.61],[0,0]];
    const fold=mp[dict['tuck'+key]].array, drape=mp[dict['drape'+key]].array;
    const surplus=mp[dict['foldReserve'+key]].array;
    const nSurplus=mn[dict['foldReserve'+key]].array;
    const map=new Map();
    rows.forEach((row,j)=>row.forEach(id=>map.set(L.wid[lookup(id)],j)));
    each(map,(i,j)=>{
        const x=Math.abs(P.getX(i)-st.J[origin])*1000;
        const gain=.001*(1-lidStep(2,9,x));

        const rowGain=j<2?openGain:(.46+.54*openGain);
        fold[3*i+1]=rowGain*-gain*profile[j]*dz/scale;
        fold[3*i+2]=rowGain*gain*profile[j]*dy/scale;
        surplus[3*i+2]=gain*recessed*reserveDepth[j];
        drape[3*i+1]=dropGain*gain*slide[j][0];
        drape[3*i+2]=dropGain*gain*slide[j][1];
    });

    const nf=mn[dict['tuck'+key]].array;
    const separation=(a,b)=>{
        const i=lookup(a),j=lookup(b);
        return 1000*Math.hypot(P.getX(i)-P.getX(j),
            P.getY(i)-P.getY(j),P.getZ(i)-P.getZ(j));
    };
    const room=separation(740,743);
    const dense=1-lidStep(.26,.44,room);
    const narrow=1-lidStep(.42,.66,room);

    if(dense){
        const reserveSide=split?[
            0,.038,.067,.08,.043, 0,.025,.053,.07,.025,
            0,.02,.03,.01,0, 0,.072,.041,.01
        ]:[
            0,.113,.167,.18,.056, 0,.125,.18,.215,.1,
            0,0,0,0,0, 0,0,0,0
        ];
        const links=[875,874,4393,706,707,743,740,4394,709,708,
            742,741,4395,717,716,745,744,4396,714];
        const restSlide=new Map(links.map((id,j)=>
            [L.wid[lookup(id)],.001*dense*reserveSide[j]]));
        for(const [i]of pts)surplus[3*i+1]+=restSlide.get(L.wid[i])||0;
    }
    if(due(1))yield;
    finish(fold,nf);

    const together=fold.slice();
    for(let k=0;k<together.length;k++)together[k]+=surplus[k];
    if(due(1))yield;
    finish(together,nSurplus);
    if(due(1))yield;
    for(let k=0;k<nf.length;k++)nSurplus[k]=.31*(nSurplus[k]-nf[k]);
    for(let k=0;k<nf.length;k++)nf[k]*=.31;

    if(!split){
        const R=LID_ROLL, y=i=>1000*(P.getY(i)+fold[3*i+1]+surplus[3*i+1]), z=i=>1000*(P.getZ(i)+fold[3*i+2]+surplus[3*i+2]);
        for(let c=0;c<R.ROWS[0].length;c++){
            const [a,b,l]=R.ROWS.map(r=>lookup(r[c])), x=1000*Math.abs(P.getX(a)-st.J[origin]);
            const g=lidStep(R.OPEN[0],R.OPEN[1],Math.min(y(b),y(l))-y(a))*(1-lidStep(R.FAR[0],R.FAR[1],x));
            if(!(g>0))continue;
            const dy=.001*g*Math.min(0,y(a)+R.OVER-y(b)), dz=.001*g*Math.max(0,z(l)-R.BEHIND-z(b)), of=(id,f)=>{for(let w=L.wid[id],e=net.vAt[w];e<net.vAt[w+1];e++)f(net.vOf[e]);};
            of(b,i=>{fold[3*i+1]+=dy;fold[3*i+2]+=dz;});
            [b,l].forEach((id,r)=>of(id,i=>{
                const k=3*i,nx=N.getX(i)+nf[k]+nSurplus[k],ny=N.getY(i)+nf[k+1]+nSurplus[k+1],nz=N.getZ(i)+nf[k+2]+nSurplus[k+2];
                const h=Math.hypot(nx,nz),a=Math.atan2(ny,h),t=a+g*Math.max(0,R.LIT[r]*rad-a),m=Math.hypot(h,ny);
                if(t===a||h<1e-6)return;
                nf[k]+=nx*(Math.cos(t)*m/h-1);nf[k+1]+=Math.sin(t)*m-ny;nf[k+2]+=nz*(Math.cos(t)*m/h-1);
            }));
        }
    }
    finish(drape,mn[dict['drape'+key]].array);
    if(due(1))yield;

    const facing=mn[dict['lidFacing'+key]].array;
    const blinkN=mn[dict['eyeBlink'+key]].array;
    for(const [i,{p}]of pts){
        if(U[i]<=0||E[i]>.01||B[i]>.01)continue;
        const weight=lidStep(.025,.36,U[i])*lidStep(4,10,p.z)*(1-lidStep(10,15,Math.abs(p.x)));
        for(let k=3*i;k<3*i+3;k++)facing[k]=(split?.18:.58)*weight*blinkN[k];
    }
    const lift=mp[dict['unfold'+key]].array,light=mn[dict['unfold'+key]].array;
    const theta=.78*du*rad*(40/45);
    const offsets=[0,0,.65,.47,.28,0];

    const share=[-.25,-.39,-.45,-.20,-.08,0,-.055,-.14];
    const lower=new Map();
    if(recessed){
        for(const id of [742,745,747,748,751,753])lower.set(L.wid[isLeft?id:lookup(id)],6);
        for(const id of [741,744,746,749,750,752])lower.set(L.wid[isLeft?id:lookup(id)],7);
    }

    const relief=split?[0,-.025,.155,.025,0,0,0,0]:[0,.065,.32,.10,.04,0];
    for(const [i,{p}]of pts){
        const row=map.get(L.wid[i])??lower.get(L.wid[i]);
        if(row==null)continue;
        const h=(split?(offsets[row]||0)+recessed*share[row]:0)+relief[row];
        if(!h||E[i]>.01||B[i]>.01)continue;

        const c=1+U[i]*(Math.cos(theta)-1),s=U[i]*Math.sin(theta);
        const m=.001*h*(1-lidStep(2,8,Math.abs(p.x)))/(c*c+s*s);

        const dz0=(row===2?-.31:row===3?.075:row===1&& !split?-.045:0);
        const z=dz0*.001*(1-lidStep(2,8,Math.abs(p.x)))/(c*c+s*s);
        lift[3*i+1]=c*m+s*z;lift[3*i+2]=c*z-s*m;
    }

    {
        const ids=[4469,4470,4471,4492,4493,771,757,737,738,736,768,897,739];
        const open=[-.15,-.10,.14,-.36,-.14,-.14,-.09,.02,-.05,-.21,-.10,-.16,-.14];
        const deep=[-.01,-.16,-.21,-.22,-.12,0,.04,-.10,-.09,-.20,-.08,-.12,-.14];
        const turn=new Map(ids.map((id,k)=>
            [L.wid[lookup(id)],.001*(open[k]+recessed*(deep[k]-open[k]))]));
        for(const [i]of pts){
            const v=turn.get(L.wid[i]);
            if(!v)continue;
            const c=1+U[i]*(Math.cos(theta)-1),s=U[i]*Math.sin(theta);
            const h=v/(c*c+s*s);
            lift[3*i+1]+=c*h;lift[3*i+2]-=s*h;
        }
    }

    finish(lift,light);
    if(due(1))yield;

    {
        const tape=new Map();
        for(const [id,y,z]of [[4403,0.06,-0.01],[4404,0.14,0],[4405,-0.63,0.035],[4406,0.005,0.045],[739,0.4,-0.02],[735,-0.385,0.041],[663,-0.28,0.085],[662,-0.19,0.095],[657,-0.38,0.075],[658,-0.34,-0.015],[659,-0.22,0],[661,0.03,0.02],[733,0.03,0.01],[656,-0.205,0.03],[660,0,0.015]])tape.set(L.wid[lookup(id)],[y,z]);

        const central=[4395,4396,4397,4398,4399,4400,717,714,710,713,719,716,715,711,712,718,107,7,6,4324,4325,108,4,5,4347,4348,745,747,748,751,753,744,746,749,750,752];
        const travel=split?[[0.011,0.055],[-0.235,0.003],[-0.217,0.009],[-0.156,0.005],[0.11,0.02],[0.098,-0.005],[-0.338,0.026],[-0.34,0.01],[-0.271,-0.011],[-0.168,-0.014],[0.12,0.04],[-0.34,0.01],[-0.156,0.014],[-0.001,0.009],[-0.117,0.033],[0.061,0.063],[-0.34,-0.017],[-0.34,-0.018],[-0.188,-0.014],[0.043,-0.009],[-0.204,-0.039],[-0.286,-0.01],[-0.34,0.036],[-0.187,0.058],[-0.112,0.046],[-0.338,0.03],[0.119,-0.063],[0.05,-0.025],[0.134,-0.031],[0.203,-0.014],[0.137,-0.01],[-0.143,-0.006],[-0.091,0.009],[-0.086,0.021],[0.109,-0.003],[0.071,-0.001]]
            :[[0.023,-0.154],[0.276,-0.038],[0.101,-0.019],[0.034,-0.019],[-0.008,-0.018],[0.05,0.017],[0.017,-0.17],[0.119,-0.097],[0.036,-0.081],[-0.128,-0.08],[-0.173,-0.061],[-0.177,-0.047],[0.137,-0.104],[-0.041,-0.029],[-0.197,-0.052],[-0.203,-0.083],[-0.34,-0.042],[-0.34,-0.014],[-0.34,-0.08],[-0.34,-0.08],[-0.34,-0.067],[-0.226,-0.011],[-0.24,-0.016],[-0.228,-0.021],[-0.261,-0.034],[-0.221,-0.029],[0.238,0.102],[0.222,0.097],[0.225,0.088],[0.297,0.094],[0.315,0.082],[0.34,0.062],[0.239,0.058],[0.193,0.054],[0.172,0.047],[0.152,0.045]];
        central.forEach((id,j)=>tape.set(L.wid[lookup(id)],travel[j]));

        const arcGain=split ? 1-recessed : lidStep(.29,.392,room);
        const returnOffsets=split?[[736,0.125,0.135],[4471,-0.344,0.081],[4470,-0.389,0.018],[4469,-0.1,0],[4492,-0.217,0.022],[897,-0.135,0]]
            :[[736,0.144,-0.07],[4471,-0.198,0.01],[4470,-0.257,-0.006],[4469,-0.054,0],[4492,-0.273,0.04],[897,-0.125,0]];
        const corner=new Map(returnOffsets.map(([id,y,z])=>[L.wid[lookup(id)],[y,z]]));
        const glide=mp[dict['cornerGlide'+key]].array;
        const phi=.615*dl*rad*(40/45);
        for(const w of new Set([...tape.keys(),...corner.keys()]))for(let e=net.vAt[w];e<net.vAt[w+1];e++){
            const i=net.vOf[e],d=tape.get(w),end=corner.get(w);
            const c=1+U[i]*(Math.cos(theta)-1)+B[i]*(Math.cos(phi)-1);
            const s=U[i]*Math.sin(theta)+B[i]*Math.sin(phi);
            if(end){
                const [y,z]=end,k=.001*arcGain/(c*c+s*s);
                glide[3*i+1]=k*(c*y+s*z);
                glide[3*i+2]=k*(c*z-s*y);
            }
            if(!d)continue;
            const [y,z]=d,k=.001/(c*c+s*s);
            lift[3*i+1]+=k*(c*y+s*z);
            lift[3*i+2]+=k*(c*z-s*y);
        }
    }

    if(narrow){
        const tracks=[
            [875,874,4393,706,707,103],
            [743,740,4394,709,708,105],
            [742,741,4395,717,716,107]
        ];
        const main=split?[
            [-.26,-1.04,-1.39,-1.09,-.14,0],
            [0,-.46,-.99,-1.03,-.47,0],
            [-.17,-.34,-.63,-.60,-.57,-.05]
        ]:[
            [.07,-1.06,-1.67,-1.76,-.95,0],
            [.07,-.88,-1.54,-1.78,-.20,0],
            [.07,-.06,-.19,-.15,0,0]
        ];
        const shallow=split?main:[
            [.06,-.09,-.56,-.91,-.67,-.02],
            [.06,-.03,-.26,-.43,-.27,0],
            [0,.02,0,-.01,0,0]
        ];
        const displacement=new Map();

        const medialLift=split?[-.41,-.46,-.29,-.06]:[-.73,-.96,-.63,-.21];
        [178,4392,164,167].forEach((id,k)=>
            displacement.set(L.wid[lookup(id)],.001*dense*medialLift[k]));
        tracks.forEach((row,j)=>row.forEach((id,k)=>{
            const mm=dense*main[j][k]+(1-dense)*shallow[j][k];
            displacement.set(L.wid[lookup(id)],.001*narrow*mm);
        }));
        for(const [i]of pts){
            const h=displacement.get(L.wid[i]);
            if(!h)continue;
            const c=1+U[i]*(Math.cos(theta)-1),s=U[i]*Math.sin(theta);
            const m=h/(c*c+s*s);
            lift[3*i+1]+=c*m;lift[3*i+2]-=s*m;
        }
    }

    if(dense){
        const ids=[178,4392,164,167, 875,874,4393,706,707,103,
            743,740,4394,709,708,105, 742,741,4395,717,716,107,
            745,744,4396,714];

        const dy=split?
            [-0.5296,-0.9526,-0.7602,0,-0.1815,-0.7866,-1.6193,-1.7869,-0.22,0,-0.101,-1.1675,-2.0593,-2.2258,-1.38,0,-0.3784,-0.6438,-1.2765,-1.5103,-1.2431,0,0.15,-0.44,-0.26,-0.29]:
            [-1.2194,-1.9984,-1.78,-0.4105,0.091,-1.7501,-2.38,-2.38,-1.38,0,0.3879,-1.2313,-2.1954,-2.38,0,0,0.1524,-0.2697,-0.6318,-0.6708,0,0,0,0,0,0];
        const dz=split?
            [0.0646,-0.0009,0,0,-0.0143,0.18,0.0126,-0.0195,0,0,0.18,0.18,0.18,-0.0085,-0.1048,0,-0.0425,-0.0044,0.0228,0.0227,-0.0093,0,0,0,0,0]:
            [-0.1483,-0.18,-0.18,-0.0362,0.18,0.1065,-0.1156,-0.18,-0.18,0,-0.1349,0.0256,0.0133,-0.18,0,0,0.0003,0,-0.0003,-0.0002,0,0,0,0,0,0];

        if(split)for(const [id,w] of [[178,.90],[875,.71],[874,.84],[743,.85]]){
            const i=ids.indexOf(id);
            dy[i]*=w;dz[i]*=w;
        }

        if(!split){
            for(const [id,h] of [[167,.70],[707,.95],[708,.84],[716,.62],
                                  [103,.67],[105,.73],[107,.68]])
                dy[ids.indexOf(id)]-=h;
        }
        const offsets=new Map(ids.map((id,j)=>[L.wid[lookup(id)],j]));
        const out=mp[dict['innerSlide'+key]].array;
        const angle=BLINK_SHARE*blink*rad+.045;
        for(const [i]of pts){
            const j=offsets.get(L.wid[i]);
            if(j===undefined)continue;
            const c=1+U[i]*(Math.cos(angle)-1),s=U[i]*Math.sin(angle);
            const scale=.001*dense/(c*c+s*s);
            out[3*i+1]=scale*(c*dy[j]+s*dz[j]);
            out[3*i+2]=scale*(c*dz[j]-s*dy[j]);
        }

        const packed=split?0:1-lidStep(.157,.27,room);
        if(packed){
            const round=new Map();
            for(const [id,y,z] of [[743,-0.049,0.075],[740,-0.114,0.16],[4394,-0.171,0.276],[709,-0.22,0.422],[708,-0.007,0.11],
                [742,0.16,-0.093],[741,0.028,-0.157],[4395,-0.003,-0.08],[717,-0.062,0.055],[716,-0.061,0.171],
                [745,0.257,-0.208],[744,0.142,-0.322],[4396,0.139,-0.357],[714,0.188,-0.467],[715,0.069,-0.449],
                [747,0.161,-0.08],[746,0.058,-0.06],[4397,0.066,-0.069],[710,0.126,-0.161],[711,0.053,-0.144]])
                round.set(L.wid[lookup(id)],[y,z]);
            const closed=base.slice(),alpha=BLINK_SHARE*blink*rad;
            const drapeWeight=Math.min(1.5,alpha/(30*rad));
            const offsets=[M[0],M[1],M[2],M[4],drape,out];
            const weights=[1,1,1.30,1,drapeWeight,1];

            for(const [i,{p}] of pts){
                const k=3*i,w=U[i],pair=round.get(L.wid[i]);
                if(pair){
                    const c=1+w*(Math.cos(angle)-1),s=w*Math.sin(angle);
                    const [y,z]=pair,m=.001*packed/(c*c+s*s);
                    out[k+1]+=m*(c*y+s*z);
                    out[k+2]+=m*(c*z-s*y);
                }
                const c=1+w*(Math.cos(alpha)-1),s=w*Math.sin(alpha);
                let x=0,y=p.y,z=p.z;
                for(let r=0;r<offsets.length;r++){
                    const v=offsets[r],g=weights[r]*1000;
                    x+=g*v[k];y+=g*v[k+1];z+=g*v[k+2];
                }
                closed[k]+=.001*x;
                closed[k+1]+=.001*(c*y-s*z-p.y);
                closed[k+2]+=.001*(s*y+c*z+w*BLINK_PUSH[0]-p.z);
            }

            const dn=mn[dict['innerSlide'+key]].array;
            const drapeN=mn[dict['drape'+key]].array;

            const shadeRows=new Set([...round.keys(),L.wid[lookup(748)],L.wid[lookup(749)]]);
            const target=normalsAt(net,closed,[...shadeRows],roomFor('B',3*net.nw));
            for(const [i] of pts){
                if(!shadeRows.has(L.wid[i]))continue;
                const k=3*i,w=U[i],c=1+w*(Math.cos(alpha)-1),s=w*Math.sin(alpha);
                const d=c*c+s*s,t=3*L.wid[i];
                const x=target[t],y=(c*target[t+1]+s*target[t+2])/d;
                const z=(c*target[t+2]-s*target[t+1])/d;
                const inv=1/Math.max(1e-12,Math.hypot(x,y,z));
                for(let j=0;j<3;j++){
                    const current=[N.getX(i),N.getY(i),N.getZ(i)][j]+blinkN[k+j]+drapeWeight*drapeN[k+j];
                    dn[k+j]=.78*packed*([x,y,z][j]*inv-current);
                }
            }
        }
    }

    if(due(1))yield;
    const cover=mp[dict['temporal'+key]].array;
    const pad=new Map();
    const recess=split?.36+.64*recessed:0;

    const span=1000*(P.getZ(lookup(785))-P.getZ(lookup(642)));
    const state=st.ctx.vrm.scene.userData;
    (state.temporalRest??={})[key]=.65+.77*lidStep(9.4,10.65,span);
    {
    const tight=1-lidStep(9.4,10.65,span);
    const dy=tight*(split?.48:.42),dz=tight*(split?.48:.08);
    (state.levelClearance??={})[key]=[.001*dy,.001*dz,tight*(split?.99:.42)];
    if(split&&tight){

        const inner=mp[dict['innerFold'+key]].array;
        for(const [id,x,y,z]of [
            [5057,-.211,.336,-1.212],[5058,0,-.241,-.347],[5069,-.031,.014,-.831],
            [5072,0,-.063,-.186],[5201,0,-.263,-.381],[5213,0,-.393,-.445],
            [5281,-.353,.565,-.381],[5282,0,-.376,-.445],[5293,-.216,.254,.58],
            [5296,.001,-.118,-.147],[5295,0,-.008,-.039]
        ]){
            const i=3*(isLeft?id:id+5286),m=.001*tight;
            inner[i]=(isLeft?1:-1)*m*x;inner[i+1]=m*y;inner[i+2]=m*z;
        }
        finish(inner,mn[dict['innerFold'+key]].array);
    }
    }
    finish(lining,mn[dict['lining'+key]].array);
    if(due(1))yield;
    for(const [id,down,y=0,z=0]of [
        [897,1.65,.20,.35],[896,.55],[898,.50],[4492,1.45,.14,.29],
        [4493,.64],[734,.90,0,.09],[735,.33],[736,1.11,.02,.04],
        [739,.53],[768,.55,-.04,.23],[4471,.93,.16,.30],[662,.15],[4404,.22]
    ]){

        const dz=split?(1-recessed)*(id===4492?.10:id===768?.11:id===897?-.035:0):0;
        pad.set(L.wid[lookup(id)],[-down+recess*y,recess*z+dz]);
    }
    each(pad,(i,offset)=>{

        const c=1+U[i]*(Math.cos(.95)-1)+B[i]*(Math.cos(.25)-1);
        const s=U[i]*Math.sin(.95)+B[i]*Math.sin(.25);
        const [y,z]=offset,k=.001/(c*c+s*s);
        cover[3*i+1]=k*(c*y+s*z);cover[3*i+2]=k*(c*z-s*y);
    });
    const cn=mn[dict['temporal'+key]].array;
    finish(cover,cn);
    for(let k=0;k<cn.length;k++)cn[k]*=.28;

    const reach=1000*(P.getZ(lookup(897))-P.getZ(lookup(902)));
    const ramp=lidStep(1.45,2.25,reach);
    const wide=split?ramp:0;
    const height=(.20+.80*lidStep(9.4,10.65,span))*(split?1:1-.73*ramp);
    const seal=mp[dict['edgeSeal'+key]].array;
    const arcPad=new Map();

    for(const [id,y,z,by=y,bz=z]of [
        [897,-.75,-.09,-.97,-.19],[4492,-1.03,-.08,-1.43,-.21],
        [4493,-.92,-.12,-1.34,-.22],[4471,-.61,.03,-.36,.02],
        [734,-.90,0,-1.28],[736,-.81,0,-.88],[768,-.78,.12,-.81],
        [898,-.40,0,-.50],[662,-.61,0,-.96],[661,-.29,0,-.48],
        [4442,-.36,0,-.57],[771,-1.18,.13,-1.17],[4470,-1.22,.08,-1.21],
        [739,-.43,0,-.47],[735,-.30,0,-.44]
    ])arcPad.set(L.wid[lookup(id)],[y+(by-y)*wide,z+(bz-z)*wide]);

    const round=new Map();
    for(const [id,dy] of (split?
        [[736,.21],[4492,-.32],[4493,-.35]]:
        [[4471,.68],[736,.15],[4492,-.45],[4493,-.48]]))
        round.set(L.wid[lookup(id)],dy*ramp);
    if(split){

        const seat=(1-lidStep(8.1,10.0,span))*(1-lidStep(.95,1.45,reach));
        for(const [id,y,z]of [[4492,-1.15,.65],[4493,-.90,0]]){
            const j=L.wid[lookup(id)];
            round.set(j,(round.get(j)||0)+y*seat);
            if(z && seat)arcPad.get(j)[1]+=z*seat/height;
        }
    }
    if(due(1))yield;
    each(arcPad,(i,offset)=>{
        const c=1+U[i]*(Math.cos(.88)-1)+B[i]*(Math.cos(.105)-1);
        const s=U[i]*Math.sin(.88)+B[i]*Math.sin(.105);
        const [y,z]=offset,k=.001*height/(c*c+s*s);
        const delta=.001*(round.get(L.wid[i])||0)/(c*c+s*s);
        seal[3*i+1]=k*(c*y+s*z)+delta*c;
        seal[3*i+2]=k*(c*z-s*y)-delta*s;
    });

    const late=mp[dict['cornerClose'+key]].array;
    const outerTurn=lidStep(9.42,10.86,span);

    (state.shortReturn??={})[key]=split ? 1-outerTurn : 0;
    const shifts=new Map();
    for(const [id,inner,outer,dx,dz]of [

        [735,-.35,-.35,0,0],[4405,-.35,-.35,0,0],
        [663,-.18,-.18,0,0],[4406,-.12,-.12,0,0],
        [662,split?-.16:0,split?-.16:0,0,0],
        [4470,.05,0,0,0],[4471,split?.49:.38,split?-.009:.06,.06,-.011],
        [736,split?.064:.08,split?.381:.39,.133,-.022],[4492,0,split?.064:.12,.10,-.014]
    ]){
        const lateral=split?outerTurn:0;

        const round=split&&id===736 ? 1-outerTurn : 0;
        shifts.set(L.wid[lookup(id)],[(isLeft?1:-1)*(dx*lateral+.04*round),
            inner+(outer-inner)*outerTurn,dz*lateral+.075*round]);
    }
    each(shifts,(i,offset)=>{
        const c=1+U[i]*(Math.cos(.88)-1)+B[i]*(Math.cos(.105)-1);
        const s=U[i]*Math.sin(.88)+B[i]*Math.sin(.105);
        const [x,y,z]=offset,k=.001/(c*c+s*s);
        late[3*i]=.001*x;
        late[3*i+1]=k*(c*y+s*z);
        late[3*i+2]=k*(c*z-s*y);
    });
    const lateNormals=mn[dict['cornerClose'+key]].array;

    {
        const theta=BLINK_SHARE*blink*rad,lowerTheta=theta-blink*rad;
        const turn=i=>[1+U[i]*(Math.cos(theta)-1)+B[i]*(Math.cos(lowerTheta)-1),
                            U[i]*Math.sin(theta)+B[i]*Math.sin(lowerTheta)];
        const targets=[M[0],M[1],M[2],M[4],drape,mp[dict['innerSlide'+key]].array];
        const gain=[1,1,1.30,1,Math.min(1.5,theta/(30*rad)),1];
        const height=id=>{
            const i=lookup(id),k=3*i,[c,s]=turn(i);
            let y=P.getY(i)-st.J[origin+1],z=P.getZ(i)-st.J[origin+2];
            for(let j=0;j<targets.length;j++){
                y+=targets[j][k+1]*gain[j];z+=targets[j][k+2]*gain[j];
            }
            return 1000*(c*y-s*z);
        };
        const travel=(top,bottom,cap)=>{
            const gap=height(top)-height(bottom);
            return Math.min(cap,Math.max(0,gap+.15))*lidStep(.18,.82,gap);
        };
        const p=travel(4445,206,3.18);
        const mid=travel(883,201,3.42);
        const outer=travel(882,197,2.98);
        (state.medialTravel??={})[key]={p,mid,outer};
        const moves=new Map();
        for(const [mm,rows]of [
 [p,[[4445,1,.26],[180,.93,.32],[179,.82,.06],[181,.72,.03],[178,.5,0],[4391,.29,0],[4392,.16,0],[853,.62,.07],[854,.65,.07],[4390,.35,0],[4444,split?.63:.40,split?.15:.17],[189,split?.81:.30,split?.24:.32],[4453,.23,.04]]],
 [mid,[[883,1,.54],[4483,.90,.45],[875,.81,.3],[874,.55,.15],[4393,.32,0],[706,.14,0],[876,split?.60:.34,split?.31:.34]]],
 [outer,[[882,1,.52],[4482,.91,.37],[743,.78,.3],[740,.7,.14],[4394,.53,.03],[709,.35,0],[708,.17,0],[877,split?.92:.40,.44]]]]){
            if(mm<=0)continue;
            for(const [id,down,pad]of rows)
                moves.set(L.wid[lookup(id)],[-down*mm,pad*mm]);
        }
        for(const [i]of pts){
            const offset=moves.get(L.wid[i]);
            if(!offset)continue;
            const [y,z]=offset,[c,s]=turn(i);
            const m=.001/(c*c+s*s);
            late[3*i+1]+=m*(c*y+s*z);
            late[3*i+2]+=m*(c*z-s*y);
        }
    }
    if(due(1))yield;
    finish(late,lateNormals);
    for(let k=0;k<lateNormals.length;k++)lateNormals[k]*=.30;

    const turnAtContact=new Map();
    for(const [id,a,b] of [
        [4405,.18,.076],[4406,.435,.270],[4407,.405,.221],[4408,.178,.128],
        [660,.326,.158],[661,.230,.040],[662,.188,0],[663,.308,.105],
        [664,.128,.052],[665,.082,0],[729,.093,.037],[730,.156,.11],
        [733,.175,.086],[735,.073,0],[732,.054,.022],[731,.038,.018]
    ])turnAtContact.set(L.wid[lookup(id)],split?b:a);
    each(turnAtContact,(i,dy)=>{
        const c=1+U[i]*(Math.cos(.88)-1)+B[i]*(Math.cos(.105)-1);
        const s=U[i]*Math.sin(.88)+B[i]*Math.sin(.105);
        const k=dy/(c*c+s*s);
        lateNormals[3*i+1]+=k*c;
        lateNormals[3*i+2]-=k*s;
    });

    const reserve=1000*(P.getZ(lookup(711))-st.J[origin+2]);
    const cushion=1-lidStep(11.2,12.55,reserve);
    if(cushion){
        const pressure=new Map();
        for(const [id,z]of [
            [105,.11],[107,.33],[7,.64],[6,.60],[4324,.23],
            [716,.23],[715,.70],[711,.86],[712,.59],[718,.20],
            [717,.11],[714,.40],[710,.53],[713,.32],[719,.09],
            [4396,.14],[4397,.19],[4398,.12],
            [108,.08],[4,.20],[5,.18],[4347,.08]
        ])pressure.set(L.wid[lookup(id)],z);
        const theta=BLINK_SHARE*blink*rad;
        for(const [i] of pts){
            const z=pressure.get(L.wid[i]);
            if(!z)continue;
            const c=1+U[i]*(Math.cos(theta)-1),s=U[i]*Math.sin(theta);
            const m=.001*cushion*z/(c*c+s*s);
            seal[3*i+1]+=s*m;
            seal[3*i+2]+=c*m;
        }
    }
    const sn=mn[dict['edgeSeal'+key]].array;
    if(due(1))yield;
    finish(seal,sn);

    const rollOff=new Float64Array(net.nw).fill(.28);
    for(const [weight,ids]of [
        [.6,[661,662,663,734,4492,4493,4442]],
        [.4,[735,736,898]],[.1,[768,897,4471]]
    ])for(const id of ids)rollOff[L.wid[lookup(id)]]=weight;
    for(let i=0;i<head.n;i++){
        const scale=rollOff[L.wid[i]];
        for(let k=3*i;k<3*i+3;k++){
            cn[k]*=scale/.28;sn[k]*=scale;
        }
    }

    const trace=new Map(map);

    const dryGain=.68*(.88+.12*outerTurn);
    const dryTurn=split?null:new Map([
        [lookup(734),dryGain],[lookup(4492),.94*dryGain],
        [lookup(730),.32],[lookup(731),.19],[lookup(4406),.52],
        [lookup(4407),.57],[lookup(660),.56],[lookup(661),.36],
        [lookup(662),.47],[lookup(663),.55],[lookup(729),.26],
        [lookup(4408),.39],[lookup(664),.31],[lookup(665),.17],
        [lookup(4463),.14],[lookup(4597),.16]
    ]);
    if(due(1))yield;
    const dryN=mn[dict['cornerGlide'+key]].array;
    for(const id of [4326,4319])trace.set(L.wid[lookup(id)],3);
    for(const id of [720,723])trace.set(L.wid[lookup(id)],2);
    for(const [i,{p}]of pts){
        const x=isLeft?p.x:-p.x;
        if(E[i]>.01||B[i]>=.45)continue;
        const lower=B[i]>.01;
        const n=new V(N.getX(i),N.getY(i),N.getZ(i));
        if(n.z<.05)continue;

        const row=trace.get(L.wid[i]);

        const arch=(1-lidStep(4,10,-x))*(1-lidStep(10,16,x));
        const upper=(split?.207:.214)+.078*lidStep(1,8,x);
        const slope=row===3?upper:row===2?-.067:row===1?-.036:row===4?-.016:0;
        const ang=lower?0:arch*slope;
        if(ang){
            const c=Math.cos(ang)-1,s=Math.sin(ang);
            light[3*i+1]+=c*n.y-s*n.z;light[3*i+2]+=s*n.y+c*n.z;
        }
        const edge=lidStep(7,14,x)*(1-lidStep(18,21,x))*lidStep(-.6,1.6,p.y)*
            (1-lidStep(5,9,p.y))*lidStep(2.5,5,p.z)*(1-lidStep(.1,.5,U[i]));

        const tip=lidStep(10,15,x)*(1-lidStep(16.3,20,x))*
             lidStep(-1,1,p.y)*(1-lidStep(2.1,5.5,p.y))*lidStep(1,3.2,p.z);

        const level=.56-.57*(x-15);
        const bank=lidStep(12.8,15.9,x)*(1-lidStep(17.3,19.45,x))*
            (1-lidStep(.72,2.74,Math.abs(p.y-level)))*lidStep(2,4.8,p.z);
        const weight=bank*(1-lidStep(.19,.45,B[i]));
        const dy=Math.max(lower?0:Math.max(edge*.76,tip*.78),weight*.34)*Math.max(0,-.18+.014*weight-n.y);

        const gain=dryTurn?.get(i)??0;
        if(gain){
            const extra=gain*Math.max(0,-.18+.014*weight-n.y);
            if(extra>dy){
                const y0=Math.max(-.97,n.y+dy),y1=Math.max(-.97,n.y+extra);
                const r=(Math.sqrt(1-y1*y1)-Math.sqrt(1-y0*y0))/Math.hypot(n.x,n.z);
                dryN[3*i]=n.x*r;dryN[3*i+1]=y1-y0;dryN[3*i+2]=n.z*r;
            }
        }
        if(!dy)continue;
        const y=Math.max(-.97,n.y+dy),r=Math.sqrt((1-y*y)/(n.x*n.x+n.z*n.z));
        light[3*i]+=n.x*(r-1);light[3*i+1]+=y-n.y;light[3*i+2]+=n.z*(r-1);
    }

    if(!split){
        const blinkTurn=mp[dict['innerSlide'+key]].array;
        const blinkLight=mn[dict['innerSlide'+key]].array;
        for(const [id,...data] of [
            [4471,29,198,25,-74,740,-175,163,141,50,164,168,-7,3,98,-6,-16,422,-30,114,37,0,142,51,-27],
            [4492,6,-16,-5,23,-49,-54,77,143,169,29,111,205,-9,143,-17,-16,191,-28,100,104,185,41,116,200],
            [4493,-5,-27,-3,-3,-107,-4,47,15,44,28,5,40,-3,-32,-3,-6,-108,-6,69,-4,81,50,-6,89],
            [737,-22,26,-29,-50,43,-83,57,20,-36,63,-4,-42,-3,10,-6,-9,27,-43,37,-1,-26,47,-7,-30],
            [736,-156,322,-270,-11,476,-431,-10,12,19,5,27,-4,-121,196,-155,-13,192,-329,-41,-26,17,40,24,-28],
            [739,-47,66,-52,-173,110,-188,-27,-51,10,-13,-34,13,-11,21,-21,-232,172,-246,-17,-5,13,-22,-28,16],
            [734,116,-110,68,42,39,34,-51,13,123,-73,26,205,113,-241,61,51,70,52,-51,-10,90,-66,-11,225],
            [735,-12,12,-9,12,-2,1,31,53,40,-22,-8,50,-14,51,-11,11,-3,-3,86,35,32,-24,-19,65],
            [662,4,-10,4,19,-31,9,31,28,-11,0,26,37,2,-14,3,25,-42,4,64,20,-10,-5,9,44]
        ]){
            const k=3*lookup(id);
            for(let j=0;j<3;j++){
                const sign=(j===0&&!isLeft)?-1:1;
                const value=h=>sign*(data[h+j]+outerTurn*(data[h+j+12]-data[h+j]));
                lift[k+j]+=1e-6*value(0);
                blinkTurn[k+j]+=1e-6*value(3);
                light[k+j]+=.001*value(6);
                blinkLight[k+j]+=.001*value(9);
            }
        }
    }
}

function bindLidSkin(st,head){
    const {Bone,Skeleton}=globalThis.THREE;
    const source=head.mesh.skeleton;
    const map=st.skeletons(), data=map.get(source);
    if(!data)return;
    const bones=source.bones.slice(), slots=['eye_L','eye_R'].map(name=>bones.findIndex(b=>b.name===name));
    if(!slots.every(i=>i>=0 && bones[i].parent))return;

    class LidPitch extends Bone {
        constructor(eye,low=false){
            super();
            this.eye=eye;
            this.low=low; this.side=eye.name.slice(-1);
            this.name=(low?'lining_low_':'lining_pitch_')+eye.name;
        }
        updateMatrix(){
            const eye=this.eye;
            this.position.copy(eye.position);
            this.scale.copy(eye.scale);
            const {x,y,z,w}=eye.quaternion, own=st.ctx.vrm.scene.userData.liningTurn?.[this.side];

            if(!own&&((!y&&!z)||!st.ctx.vrm.scene.userData.downClosure))this.quaternion.copy(eye.quaternion);
            else{
                let pitch=Math.asin(Math.max(-1,Math.min(1,2*(w*x-y*z))));
                if(own)pitch+=(1-own[2])*((this.low?Math.max(pitch,own[1]):own[0])-pitch);
                this.rotation.set(pitch,0,0);
            }
            super.updateMatrix();
        }
    }
    for(const i of slots){
        const eye=bones[i], driver=new LidPitch(eye);
        eye.parent.add(driver);
        driver.updateMatrixWorld(true);
        bones[i]=driver;
    }

    const inverse=source.boneInverses.map(m=>m.clone());
    for(const i of slots){
        bones.push(source.bones[i]);
        inverse.push(inverse[i]);
    }

    const SI=head.geo.attributes.skinIndex,SW=head.geo.attributes.skinWeight,twin=new Map();
    slots.forEach((i,k)=>{
        const sd=k?'R':'L',lid=['lid_upper_','lid_lower_'].map(n=>source.bones.findIndex(b=>b.name===n+sd)),y0=st.J0[3*st.jointAt.get('eye_'+sd)+1]-.001,n=bones.length;
        const eye=source.bones[i],driver=new LidPitch(eye,true); eye.parent.add(driver); driver.updateMatrixWorld(true); bones.push(driver); inverse.push(inverse[i]); twin.set(i,n);
        for(let v=0;v<SI.count;v++){ let at=-1,u=0,l=0; for(let c=0;c<4;c++){ const j=SI.getComponent(v,c),x=SW.getComponent(v,c); if(j===i&&x>0)at=c; else if(j===lid[0])u+=x; else if(j===lid[1])l+=x; } if(at>=0&&(l>u||(l===u&&head.pos0[3*v+1]<y0                                                                                                                                     )))SI.setComponent(v,at,n); }
    });
    SI.needsUpdate=true; if(st.lids?.L)st.lids.L.twin=twin;
    const draw=new Skeleton(bones,inverse);

    map.set(draw,data);
    st.ctx.vrm.scene.traverse(o=>{
        if(o.isSkinnedMesh && o.geometry===head.geo)o.skeleton=draw;
    });
    st.lidSkin=draw;
}
