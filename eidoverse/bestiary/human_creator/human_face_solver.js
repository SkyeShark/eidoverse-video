import { mixOf, shareOf, towardOther, otherStat, blend } from './human_mix.js';
import { sharesOf, blendFaces, pullsOf, pullFace } from './human_blend.js';
const W = 'work/bestiary';
export const VERSION = 'face-solver-1';
export const SOLVER_SLOTS = { data: (sex) => `${W}/human_creator/face2/out/face_solver_${sex}.json` };
const RAD = 180 / Math.PI;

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

const seedOf = (seed, sex, k = 0) => (Math.imul((seed | 0) + 1, 0x9E3779B1) ^ Math.imul(k + 1, 0x85EBCA77) ^ (sex === 'M' ? 0x5bd1e995 : 0)) >>> 0;

function gauss(A, b) {
    const n = b.length, M = [];
    for (let i = 0; i < n; i++) { const r = new Float64Array(n + 1); r.set(A[i]); r[n] = b[i]; M.push(r); }
    for (let k = 0; k < n; k++) {
        let p = k;
        for (let i = k + 1; i < n; i++) if (Math.abs(M[i][k]) > Math.abs(M[p][k])) p = i;
        if (p !== k) { const t = M[k]; M[k] = M[p]; M[p] = t; }
        const piv = M[k][k];
        if (piv === 0) return null;
        for (let i = k + 1; i < n; i++) {
            const f = M[i][k] / piv;
            if (f !== 0) { const Mi = M[i], Mk = M[k]; for (let j = k; j <= n; j++) Mi[j] -= f * Mk[j]; }
        }
    }
    const x = new Float64Array(n);
    for (let i = n - 1; i >= 0; i--) {
        let s = M[i][n];
        for (let j = i + 1; j < n; j++) s -= M[i][j] * x[j];
        x[i] = s / M[i][i];
    }
    return x;
}

export class FaceSolver {
    constructor(d) {
        if (d.version !== VERSION) throw new Error(`[face solver] data version ${d.version}, this module ${VERSION}`);
        this.d = d;
        this.sex = d.sex;
        this.K = d.K | 0;
        this.c0 = Float64Array.from(d.c0);
        this.npts = d.points.T.length;
        this.T = new Float64Array(3 * this.npts);
        d.points.T.forEach((p, i) => { this.T[3 * i] = p[0]; this.T[3 * i + 1] = p[1]; this.T[3 * i + 2] = p[2]; });
        this.B = d.points.B.map((r) => Float64Array.from(r));
        this.meas = d.measures;
        this.mname = this.meas.map((m) => m.name);
        this.mix = new Map(this.mname.map((n, i) => [n, i]));
        this.lin = {};
        for (const [k, v] of Object.entries(d.lin)) this.lin[k] = { v0: +v.v0, row: Float64Array.from(v.row) };
        this.pupilFwd = +d.pupil_fwd;
        const sv = d.solve;
        this.snames = sv.names;
        this.sidx = this.snames.map((n) => this.mix.get(n));
        this.spos = new Map(this.snames.map((n, j) => [n, j]));
        this.D = sv.D.map((r) => Float64Array.from(r));
        this.iters = sv.iters | 0;
        this.tol = +sv.tol;
        this.sscale = sv.scale.map(Number);
        this.free = sv.free || {};
        this.S = Float64Array.from(d.size.S);
        this.akeys = d.anchors.keys;
        this.mu = {};
        for (const k of this.akeys) this.mu[k] = Float64Array.from(d.anchors.mu[k]);
        this.stats = d.anchors.stats;
        this.G = d.bar.G.map((r) => Float64Array.from(r));
        this.bar = d.bar;
        this.barm = new Set(d.bar.measures);
        this.age = d.age;
        this.body = d.body;
        this.presets = d.presets;
        this.defaultPreset = d.default_preset;
        this.roll = d.roll;
        this.rollM = d.roll.M.map((r) => Float64Array.from(r));
        this.sliders = d.sliders;
    }

    points(c) {
        const P = Float64Array.from(this.T), n3 = P.length;
        for (let k = 0; k < this.K; k++) {
            const ck = c[k];
            if (ck === 0) continue;
            const Bk = this.B[k];
            for (let j = 0; j < n3; j++) P[j] += ck * Bk[j];
        }
        return P;
    }

    measuresAt(c) {
        const P = this.points(c), out = new Float64Array(this.meas.length);
        const X = (i) => P[3 * i], Y = (i) => P[3 * i + 1], Z = (i) => P[3 * i + 2];
        for (let q = 0; q < this.meas.length; q++) {
            const m = this.meas[q], k = m.kind, p = m.p;
            let v;
            if (k === 'dist') {
                const dx = X(p[0]) - X(p[1]), dy = Y(p[0]) - Y(p[1]), dz = Z(p[0]) - Z(p[1]);
                v = Math.sqrt(dx * dx + dy * dy + dz * dz);
            } else if (k === 'dist_x') v = X(p[0]) - X(p[1]);
            else if (k === 'dist_yz') {
                const dy = Y(p[0]) - Y(p[1]), dz = Z(p[0]) - Z(p[1]);
                v = Math.sqrt(dy * dy + dz * dz);
            } else if (k === 'lean_yz') v = Math.atan2(Z(p[1]) - Z(p[0]), Y(p[0]) - Y(p[1])) * RAD;
            else if (k === 'wsum') {
                v = 0.0;
                for (let i = 0; i < p.length; i++) v += m.w[i] * P[3 * p[i] + m.axis];
            } else if (k === 'breadth') v = 2.0 * X(p[0]);
            else if (k === 'dy') v = Y(p[0]) - Y(p[1]);
            else if (k === 'dz') v = Z(p[0]) - Z(p[1]);
            else if (k === 'fwd_eye') v = Z(p[0]) - (Z(p[1]) + this.pupilFwd);
            else if (k === 'along_h' || k === 'slope') {
                let hy = Y(p[2]) - Y(p[3]), hz = Z(p[2]) - Z(p[3]);
                const n = Math.sqrt(hy * hy + hz * hz);
                hy /= n; hz /= n;
                let fy = Y(p[0]) - Y(p[1]), fz = Z(p[0]) - Z(p[1]);
                if (k === 'along_h') v = fy * hy + fz * hz;
                else {
                    fy = -fy; fz = -fz;
                    let uy = hz, uz = -hy;
                    if (uy < 0) { uy = -uy; uz = -uz; }
                    v = Math.atan2(-(fy * hy + fz * hz), fy * uy + fz * uz) * RAD;
                }
            } else if (k === 'apex_xz') v = (2.0 * Math.atan2(X(p[1]) - X(p[0]), Z(p[0]) - Z(p[1]))) * RAD;
            else if (k === 'angle_yz') {
                const ay = Y(p[1]) - Y(p[0]), az = Z(p[1]) - Z(p[0]), by = Y(p[2]) - Y(p[0]), bz = Z(p[2]) - Z(p[0]);
                const cs = (ay * by + az * bz) / (Math.sqrt(ay * ay + az * az) * Math.sqrt(by * by + bz * bz));
                v = Math.acos(Math.min(1.0, Math.max(-1.0, cs))) * RAD;
            } else if (k === 'tilt') v = Math.atan2(Y(p[1]) - Y(p[0]), Math.abs(X(p[1]) - X(p[0]))) * RAD;
            else if (k === 'eline') {
                let ty = Y(p[2]) - Y(p[1]), tz = Z(p[2]) - Z(p[1]);
                const n = Math.sqrt(ty * ty + tz * tz);
                ty /= n; tz /= n;
                let ny = -tz, nz = ty;
                if (nz < 0) { ny = -ny; nz = -nz; }
                v = (Y(p[0]) - Y(p[1])) * ny + (Z(p[0]) - Z(p[1])) * nz;
            } else if (k === 'lin') {
                const L = this.lin[m.name];
                let s = 0.0;
                for (let i = 0; i < this.K; i++) s += (c[i] - this.c0[i]) * L.row[i];
                v = L.v0 + s;
            } else throw new Error(`[face solver] measure kind ${k}`);
            out[q] = v;
        }
        return out;
    }
    measures(c) {
        const m = this.measuresAt(c), o = {};
        this.mname.forEach((n, i) => { o[n] = m[i]; });
        return o;
    }

    weights(ancestry, fallback) {
        let w = this.akeys.map((k) => Math.min(1.0, Math.max(0.0, +((ancestry || {})[k] || 0.0) || 0.0)));
        let s = 0.0;
        for (const x of w) s += x;
        if (!(s > 0.0)) {
            w = this.akeys.map((k) => +((fallback || {})[k] || 0.0));
            s = 0.0;
            for (const x of w) s += x;
        }
        return w.map((x) => x / s);
    }
    mean(w) {
        const c = new Float64Array(this.K);
        for (let a = 0; a < this.akeys.length; a++) {
            const x = w[a];
            if (x === 0.0) continue;
            const mu = this.mu[this.akeys[a]];
            for (let i = 0; i < this.K; i++) c[i] += x * mu[i];
        }
        return c;
    }

    stat(name, w, mix = null) {
        if (mix) {
            const t = shareOf(mix, name), [m0, s0] = this.stat(name, w), [m1, s1] = otherStat(this.sex, name, w);
            return [blend(m0, m1, t), blend(s0, s1, t)];
        }
        const st = this.stats[name];
        let m = 0.0;
        for (let a = 0; a < this.akeys.length; a++) m += w[a] * st[this.akeys[a]].mean;
        let v = 0.0;
        for (let a = 0; a < this.akeys.length; a++) {
            const s = st[this.akeys[a]];
            v += w[a] * (s.sd * s.sd + (s.mean - m) * (s.mean - m));
        }
        return [m, Math.sqrt(v)];
    }

    static interp(nodes, dirs, x, K) {
        const n = nodes.length, out = new Float64Array(K);
        if (x <= nodes[0]) { out.set(dirs[0]); return out; }
        if (x >= nodes[n - 1]) { out.set(dirs[n - 1]); return out; }
        let i = 0;
        while (x > nodes[i + 1]) i++;
        const t = (x - nodes[i]) / (nodes[i + 1] - nodes[i]), a = dirs[i], b = dirs[i + 1];
        for (let k = 0; k < K; k++) out[k] = (1.0 - t) * a[k] + t * b[k];
        return out;
    }
    ageMove(age, creature = false) {
        const a = this.age;
        let x = +age;
        if (!creature) x = Math.min(a.range[1], Math.max(a.range[0], x));
        const p = FaceSolver.interp(a.nodes, a.dirs, x, this.K), q = FaceSolver.interp(a.nodes, a.dirs, +a.base, this.K);
        for (let k = 0; k < this.K; k++) p[k] -= q[k];
        return p;
    }

    bodyMove(body) {
        const b = this.body, out = new Float64Array(this.K);
        if (!body) return out;
        if (body.bmi != null) {
            const x = Math.min(b.bmi.range[1], Math.max(b.bmi.range[0], +body.bmi));
            const p = FaceSolver.interp(b.bmi.nodes, b.bmi.dirs, x, this.K), q = FaceSolver.interp(b.bmi.nodes, b.bmi.dirs, +b.base.bmi, this.K);
            for (let k = 0; k < this.K; k++) out[k] = out[k] + p[k] - q[k];
        }
        if (body.stature_mm != null) {
            const x = Math.min(b.stature.range[1], Math.max(b.stature.range[0], +body.stature_mm)), f = x - +b.base.stature_mm;
            for (let k = 0; k < this.K; k++) out[k] = out[k] + f * b.stature.per_mm[k];
        }
        return out;
    }

    namedSolve(c0, targets, skip = null) {
        let c = Float64Array.from(c0);
        const sc = this.sscale, K = this.K, E = [];
        for (let j = 0; j < this.sidx.length; j++) if (!(skip && skip[j])) E.push(j);
        const ne = E.length;
        const resid = (cc) => {
            const m = this.measuresAt(cc), r = new Float64Array(ne);
            let e = 0.0, q = 0.0;
            for (let a = 0; a < ne; a++) {
                r[a] = targets[E[a]] - m[this.sidx[E[a]]];
                const z = r[a] / sc[E[a]];
                e = Math.max(e, Math.abs(z));
                q += z * z;
            }
            return { r, e, q, m };
        };
        let cur = resid(c), it = 0, A = null, N = null, fresh = false, lam = 0.0, tries = 0;
        while (it < this.iters && cur.e >= this.tol && tries < 400) {
            tries++;
            if (A === null) {

                A = [];
                for (let a = 0; a < ne; a++) A.push(new Float64Array(ne));
                const cb = new Float64Array(K);
                for (let b = 0; b < ne; b++) {
                    const h = 1e-4 * sc[E[b]], col = E[b];
                    for (let k = 0; k < K; k++) cb[k] = c[k] + h * this.D[k][col];
                    const mb = this.measuresAt(cb);
                    for (let a = 0; a < ne; a++) A[a][b] = (mb[this.sidx[E[a]]] - cur.m[this.sidx[E[a]]]) / 1e-4 / sc[E[a]];
                }
                N = null;
                fresh = true;
            }
            const rs = new Float64Array(ne);
            for (let a = 0; a < ne; a++) rs[a] = cur.r[a] / sc[E[a]];
            let d;
            if (lam === 0.0) d = gauss(A, rs);
            else {

                if (N === null) {
                    N = [];
                    for (let i = 0; i < ne; i++) N.push(new Float64Array(ne));
                    for (let i = 0; i < ne; i++) {
                        for (let j = i; j < ne; j++) {
                            let s = 0.0;
                            for (let a = 0; a < ne; a++) s += A[a][i] * A[a][j];
                            N[i][j] = s;
                            N[j][i] = s;
                        }
                    }
                }
                const Nl = N.map((row) => Float64Array.from(row)), g = new Float64Array(ne);
                for (let i = 0; i < ne; i++) {
                    Nl[i][i] += lam;
                    let s = 0.0;
                    for (let a = 0; a < ne; a++) s += A[a][i] * rs[a];
                    g[i] = s;
                }
                d = gauss(Nl, g);
            }
            let ok = false, al = 1.0, ct = null, nx = null;
            if (d !== null) {
                const step = new Float64Array(K);
                for (let b = 0; b < ne; b++) {
                    const db = d[b] * sc[E[b]], col = E[b];
                    for (let k = 0; k < K; k++) step[k] = step[k] + db * this.D[k][col];
                }
                for (let t = 0; t < 4; t++) {
                    ct = new Float64Array(K);
                    for (let k = 0; k < K; k++) ct[k] = c[k] + al * step[k];
                    nx = resid(ct);
                    if (nx.q < cur.q * (1.0 - 1e-10)) { ok = true; break; }
                    al *= 0.5;
                }
            }
            if (ok) {
                c = ct; cur = nx; it++;
                fresh = false;
                if (al < 1.0 || lam > 0.0) A = null;
                lam = lam > 1e-3 ? lam / 10.0 : 0.0;
            } else if (!fresh) A = null;
            else {
                lam = lam === 0.0 ? 1e-3 : lam * 10.0;
                if (lam > 1e4) break;
            }
        }
        let miss = 0.0;
        for (let a = 0; a < ne; a++) miss = Math.max(miss, Math.abs(cur.r[a]));
        return { c, miss, iterations: it };
    }

    clamp(name, value, w, creature, current = null, mix = null) {
        if (creature) return [+value, false];
        const [m, sd] = this.stat(name, w, mix), z = this.bar.z;
        let lo = m - z * sd, hi = m + z * sd;
        if (current !== null) { lo = Math.min(lo, current); hi = Math.max(hi, current); }
        const v = Math.min(hi, Math.max(lo, +value));
        return [v, v !== +value];
    }
    distance(c, mu) {
        const K = this.K, e = new Float64Array(K);
        for (let k = 0; k < K; k++) e[k] = c[k] - mu[k];
        let s = 0.0;
        for (let i = 0; i < K; i++) {
            const Gi = this.G[i];
            let t = 0.0;
            for (let j = 0; j < K; j++) t += Gi[j] * e[j];
            s += e[i] * t;
        }
        return Math.sqrt(Math.max(0.0, s));
    }

    worstZ(m, w) {
        let worst = ['', 0.0];
        for (let i = 0; i < this.mname.length; i++) {
            const name = this.mname[i];
            if (!this.barm.has(name)) continue;
            const [mean, sd] = this.stat(name, w), z = (m[i] - mean) / sd;
            if (Math.abs(z) > Math.abs(worst[1])) worst = [name, z];
        }
        return worst;
    }

    rolled(seed, w) {
        const R = this.roll, K = this.K, mu = this.mean(w);
        const g = gaussians(seedOf(seed, this.sex), K);
        for (let i = 0; i < K; i++) g[i] = Math.min(R.z_clip, Math.max(-R.z_clip, g[i]));
        const e = new Float64Array(K);
        for (let i = 0; i < K; i++) {
            const Mi = this.rollM[i];
            let s = 0.0;
            for (let j = 0; j < K; j++) s += Mi[j] * g[j];
            e[i] = s;
        }
        let c = new Float64Array(K), f = 1.0;
        for (let k = 0; k < K; k++) c[k] = mu[k] + e[k];
        const d = this.distance(c, mu), lim = R.distance_share * this.bar.distance_mm;
        if (d > lim) f = lim / d;
        const zw = Math.abs(this.worstZ(this.measuresAt(c), w)[1]), zl = R.z_share * this.bar.z;
        if (zw > zl) f = Math.min(f, zl / zw);
        if (f < 1.0) for (let k = 0; k < K; k++) c[k] = mu[k] + f * e[k];
        return c;
    }

    solve(identity = null) {
        const idn = identity || {}, creature = !!idn.creature, K = this.K;
        const preset = this.presets[idn.preset || this.defaultPreset];
        if (!preset) throw new Error(`[face solver] no preset '${idn.preset}' (have: ${Object.keys(this.presets).join(', ')})`);

        if (idn.lay) {
            const { lay, pulls, sliders, ...own } = idn, { corner_drop, ...asked } = sliders, r = this.solve({ ...own, sliders: { corner_drop } });
            for (let k = 0; k < K; k++) r.c[k] = r.c[k] + lay[k];
            return this.solve({ coeffs: r.c, ancestry0: r.weights, ancestry: r.weights, sliders: asked, pulls, creature, ranges: idn.mix });
        }

        let c, w, w0;
        if (idn.coeffs != null) {
            if (idn.coeffs.length !== K) throw new Error(`[face solver] coeffs: ${idn.coeffs.length} numbers for ${K}`);
            w0 = this.weights(idn.ancestry0, preset.w0);
            const fb = {};
            this.akeys.forEach((k, a) => { fb[k] = w0[a]; });
            w = this.weights(idn.ancestry, fb);
            c = Float64Array.from(idn.coeffs);
        } else if (idn.seed != null) {
            w = this.weights(idn.ancestry, preset.w0);
            w0 = w;
            c = this.rolled(idn.seed | 0, w);
        } else {
            w0 = this.weights(preset.w0, preset.w0);
            w = this.weights(idn.ancestry, preset.w0);
            c = Float64Array.from(preset.c);
        }
        let moved = false;
        for (let a = 0; a < w.length; a++) if (w[a] !== w0[a]) moved = true;
        if (moved) {
            const m1 = this.mean(w), m0 = this.mean(w0);
            for (let k = 0; k < K; k++) c[k] = c[k] + m1[k] - m0[k];
        }

        const mix = mixOf(idn.mix), over = mix ? towardOther(this.sex, w) : null;
        if (mix && mix.own < 1) {
            const mu0 = this.mean(w); let a = 0, b = 0;
            for (let k = 0; k < K; k++) { a += (c[k] - mu0[k]) * over[k]; b += over[k] * over[k]; }
            for (let k = 0; k < K; k++) c[k] = c[k] - (1 - mix.own) * (a / b) * over[k];
        }
        if (mix && mix.face) for (let k = 0; k < K; k++) c[k] = c[k] + mix.face * over[k];

        const parts = idn.blend ? sharesOf(idn.blend) : null;
        if (parts) {

            const D = idn.blend.with.map((d) => ({ c: this.solve({ preset: d.preset, seed: d.seed, ancestry: d.ancestry, sliders: d.sliders, mix: d.mix ?? (mix ? { face: mix.face, own: mix.own } : null), creature }).c, w: this.weights(d.ancestry, preset.w0), s: 0 }));
            D.forEach((d, i) => { for (const l of parts) d.s += l[i] / parts.length; });
            c = blendFaces(this.sex, c, D.map((d) => d.c), parts); w = w.map((x, a) => D.reduce((q, d) => q + d.s * (d.w[a] - x), x));
        }

        const body = idn.body || null;
        let age = idn.age;
        if (age == null && body) age = body.age;
        if (age != null) { const a = this.ageMove(age, creature); for (let k = 0; k < K; k++) c[k] = c[k] + a[k]; }

        { const b = this.bodyMove(body); for (let k = 0; k < K; k++) c[k] = c[k] + b[k]; }

        const sl = idn.sliders || {}, clamped = [], wide = idn.ranges ? mixOf(idn.ranges) : mix;
        if (sl.vertex_to_menton != null) {
            const L = this.lin.vertex_to_menton;
            let s = 0.0;
            for (let i = 0; i < K; i++) s += (c[i] - this.c0[i]) * L.row[i];
            const now = L.v0 + s;
            const [v, cl] = this.clamp('vertex_to_menton', sl.vertex_to_menton, w, creature, now, wide);
            if (cl) clamped.push('vertex_to_menton');
            const f = v - now;
            for (let k = 0; k < K; k++) c[k] = c[k] + this.S[k] * f;
        }
        let m = this.measuresAt(c);
        if (mix && mix.head !== mix.face && sl.vertex_to_menton == null) {
            const f = (mix.head - mix.face) * (otherStat(this.sex, 'vertex_to_menton', w)[0] - this.stat('vertex_to_menton', w)[0]);
            for (let k = 0; k < K; k++) c[k] = c[k] + this.S[k] * f;
        }
        const t = new Float64Array(this.sidx.length), skip = new Array(this.sidx.length).fill(false);
        for (let j = 0; j < this.sidx.length; j++) t[j] = m[this.sidx[j]];
        let anySet = false;
        if (mix) {

            const a = this.measuresAt(this.mean(w)), mu1 = this.mean(w);
            for (let k = 0; k < K; k++) mu1[k] = mu1[k] + over[k];
            const b = this.measuresAt(mu1);
            for (let j = 0; j < this.snames.length; j++) {
                const f = shareOf(mix, this.snames[j]) - mix.face;
                if (Math.abs(f) > 1e-9) { t[j] = t[j] + f * (b[this.sidx[j]] - a[this.sidx[j]]); anySet = true; }
            }
        }
        for (let j = 0; j < this.snames.length; j++) {
            const name = this.snames[j];
            if (sl[name] == null) continue;
            const [v, cl] = this.clamp(name, sl[name], w, creature, t[j], wide);
            if (cl) clamped.push(name);
            t[j] = v;
            anySet = true;
            for (const f of (this.free[name] || [])) if (sl[f] == null) skip[this.spos.get(f)] = true;
        }
        let miss = 0.0, its = 0;
        if (anySet) { const r = this.namedSolve(c, t, skip); c = r.c; miss = r.miss; its = r.iterations; }

        const pulls = idn.pulls ? pullsOf(idn.pulls) : null;
        if (pulls) c = pullFace(this.sex, c, pulls);

        m = this.measuresAt(c);
        const mu = this.mean(w);
        if (mix) for (let k = 0; k < K; k++) mu[k] = mu[k] + mix.face * over[k];
        const d = this.distance(c, mu), zs = {}, measures = {};
        let worst = ['', 0.0];
        for (let i = 0; i < this.mname.length; i++) {
            const name = this.mname[i], [mean, sd] = this.stat(name, w, mix), z = (m[i] - mean) / sd;
            zs[name] = z;
            measures[name] = m[i];
            if (this.barm.has(name) && Math.abs(z) > Math.abs(worst[1])) worst = [name, z];
        }
        const weights = {};
        this.akeys.forEach((k, a) => { weights[k] = w[a]; });
        return { c, measures, weights,

            bar: { distance_mm: d, worst, z: zs, inside: d <= this.bar.distance_mm + 1e-9 && Math.abs(worst[1]) <= this.bar.z + 1e-6, clamped,
                expression: this.bar.expression.map((n) => [n, zs[n]]) },
            solve: { miss, iterations: its } };
    }

    direction(name) {
        const out = new Float64Array(this.K);
        if (name === 'vertex_to_menton') { out.set(this.S); return out; }
        const j = this.spos.get(name);
        if (j === undefined) throw new Error(`[face solver] no slider '${name}'`);
        for (let k = 0; k < this.K; k++) out[k] = this.D[k][j];
        return out;
    }
    dragLine(identity, name, lo, hi) {
        const at = (v) => this.solve({ ...(identity || {}), sliders: { ...((identity || {}).sliders || {}), [name]: v } });
        const a = at(lo), b = at(hi), va = a.measures[name], vb = b.measures[name], dir = new Float64Array(this.K);
        if (vb !== va) for (let k = 0; k < this.K; k++) dir[k] = (b.c[k] - a.c[k]) / (vb - va);
        return { c: a.c, dir, lo: va, hi: vb };
    }

    coupling(body, share = 1.0) {
        const out = this.bodyMove(body);
        if (body && body.age != null) { const a = this.ageMove(body.age); for (let k = 0; k < this.K; k++) out[k] = out[k] + share * a[k]; }
        return out;
    }
}

const SOLVERS = new Map();
const NODE_FS = (typeof Deno === 'undefined' && typeof process !== 'undefined' && process.versions?.node) ? await import('node:fs') : null;
function readText(p) {
    if (typeof Deno !== 'undefined') return Deno.readTextFileSync(p);
    if (NODE_FS) return NODE_FS.readFileSync(p, 'utf8');
    throw new Error(`[face solver] no file access here: call provide(sex, json) with ${p} first`);
}
export function provide(sex, data) { const S = new FaceSolver(typeof data === 'string' ? JSON.parse(data) : data); SOLVERS.set(sex, S); return S; }
export function solver(sex) {
    if (!SOLVERS.has(sex)) provide(sex, readText(SOLVER_SLOTS.data(sex)));
    return SOLVERS.get(sex);
}
export const solve = (sex, identity) => solver(sex).solve(identity);
export const sliderList = (sex) => solver(sex).sliders;
export const direction = (sex, name) => solver(sex).direction(name);
export const dragLine = (sex, identity, name, lo, hi) => solver(sex).dragLine(identity, name, lo, hi);

const MINE = ['sliders', 'ancestry', 'age', 'preset', 'seed', 'body', 'creature', 'mix', 'blend', 'pulls'];

export function coeffs(face, ctx) {
    if (!face || !MINE.some((k) => face[k] != null)) return null;
    if (ctx) { ctx.faceCarriesBody = face.body != null; ctx.faceAge = face.age ?? null; }

    const lay = ctx?.body && Object.entries(face.sliders || {}).some(([k, v]) => v != null && k !== 'corner_drop') ? coupling(ctx.body, ctx) : null;
    if (lay) ctx.faceCarriesBody = true;
    return solver(ctx.sex).solve(lay ? { ...face, lay } : face).c;
}

const ONCE = [40.0, 55.0];
function ageShare(b, ctx) {
    if (ctx?.faceAge == null || b.age == null) return 1.0;
    const t = Math.min(1.0, Math.max(0.0, (b.age - ONCE[0]) / (ONCE[1] - ONCE[0])));
    return 1.0 - t * t * (3.0 - 2.0 * t);
}

function bodyOf(body) {
    const s = body?.sliders || {}, info = body?.info || null, out = {};
    if (s.height_cm != null) out.stature_mm = info?.stature_mm ?? 10.0 * s.height_cm;
    if (s.weight_kg != null || s.bmi != null) {
        const st = info?.stature_mm ?? (s.height_cm != null ? 10.0 * s.height_cm : null);
        out.bmi = info?.bmi ?? (s.bmi != null ? +s.bmi : (st ? s.weight_kg / ((st / 1000) * (st / 1000)) : null));
        if (out.bmi == null) delete out.bmi;
    } else if (s.height_cm != null && info?.bmi != null) out.bmi = info.bmi;
    if (s.age != null) out.age = +s.age;
    return Object.keys(out).length ? out : null;
}

export function coupling(body, ctx) {
    if (ctx?.faceCarriesBody) return null;
    const b = bodyOf(body);
    if (!b) return null;
    const add = solver(ctx.sex).coupling(b, ageShare(b, ctx));
    for (let k = 0; k < add.length; k++) if (add[k] !== 0) return add;
    return null;
}
