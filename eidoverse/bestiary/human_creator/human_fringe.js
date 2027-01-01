import { Tables, rowsOf } from './human_slices.js';

export const FRINGE_RANGE = [-14, 25, 0];

const ENDS = {
    human_bob_full_fringe: { F: [-29.1, -27.5, -19.9, -11.2, -5.1, -10.4, -8.9, -8.3, -9.7, -10.5, -4.2, -11.3, -19.5, -27.4, -29.2], M: [-31.6, -30.2, -22.7, -13.1, -6.5, -9.0, -9.8, -10.2, -10.0, -9.5, -6.5, -12.1, -21.5, -30.2, -31.9] },
    human_long_full_fringe: { F: [-29.7, -28.0, -21.1, -12.5, -6.4, -11.4, -9.3, -8.6, -10.3, -11.6, -5.3, -12.4, -20.4, -28.1, -29.8], M: [-32.4, -31.2, -23.6, -14.2, -7.4, -9.7, -10.2, -10.4, -10.5, -10.4, -7.4, -12.9, -22.3, -31.2, -32.7] },
};

const BARE = { F: 6.4, M: 8.8 };
const K = {
    same: 0.3e-3,
    hang: { U: 0.012, T: 0.040 },
    apart: 0.6e-3,
    axis: 0.015, da: 1.5 * Math.PI / 180, half: 66, dy: 2e-3, below: 0.052, above: 0.042,
    air: { U: 0.8e-3, T: 2.0e-3 }, up: { U: 0.9e-3, T: 1.5e-3 },
    side: [0.80, 1.05],
    rise: 0.34, fall: 0.10, across: 0.20,
};
const S = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const PLANS = new Tables(4);

function planOf(P, F, R, onHead, n) {
    const sheets = []; let run = null, last = null;
    for (let i = 0; i < n; i++) {
        if (!(R[4 * i + 3] < 256 && F[4 * i + 1] > 0.6)) { if (run) last = run; run = null; continue; }
        if (run && Math.abs(F[4 * i] - F[4 * run[0]]) < 1e-5) { run.push(i); continue; }
        if (run) last = run; run = [i]; const now = sheets.at(-1);
        if (now && last && F[4 * i] > F[4 * last[0]] && last.length === now[0].length) now.push(run); else if (sheets.length < 2) sheets.push([run]); else break;
    }
    const [U, T] = sheets.map((s) => s.filter((r) => r.length === s[0].length)); if (!T || T.length < 5 || U.length < 3 || T[0].length < 5) return null;
    const ids = [...U.flat(), ...T.flat()], nu = U.length * U[0].length, m = T[0].length, C = [];
    for (let a = 0; a + 1 < T.length; a++) for (let r = 0; r + 1 < m; r++) { const k = nu + a * m + r; C.push([k, k + m, k + m + 1], [k, k + m + 1, k + 1]); }
    const at = (k, c) => P[3 * ids[k] + c], tri = C.map(([a, b, c]) => { const q = [0, 1, 2].map((d) => at(a, d)), u = [0, 1, 2].map((d) => at(b, d) - q[d]), v = [0, 1, 2].map((d) => at(c, d) - q[d]); return [q, u, v, u[0] ** 2 + u[1] ** 2 + u[2] ** 2, u[0] * v[0] + u[1] * v[1] + u[2] * v[2], v[0] ** 2 + v[1] ** 2 + v[2] ** 2]; });

    const nearest = (i) => {
        let best = [Infinity, 0, 0, 0]; const x = P[3 * i], y = P[3 * i + 1], z = P[3 * i + 2];
        for (let t = 0; t < tri.length; t++) {
            const [q, u, v, uu, uv, vv] = tri[t], dx = x - q[0], dy = y - q[1], dz = z - q[2], den = uu * vv - uv * uv; if (den < 1e-16) continue;
            const du = dx * u[0] + dy * u[1] + dz * u[2], dv = dx * v[0] + dy * v[1] + dz * v[2]; let s = Math.max(0, (vv * du - uv * dv) / den), w = Math.max(0, (uu * dv - uv * du) / den); const all = s + w; if (all > 1) { s /= all; w /= all; }
            const d = Math.hypot(dx - s * u[0] - w * v[0], dy - s * u[1] - w * v[1], dz - s * u[2] - w * v[2]); if (d < best[0]) best = [d, t, s, w];
        }
        return best;
    };
    const low = Math.min(...T.map((r) => P[3 * r.at(-1) + 1])), tied = [];
    for (let i = 0; i < n;) {
        if (!(R[4 * i + 3] >= 256)) { i++; continue; }
        let e = i + 1; while (e < n && R[4 * e] === R[4 * i] && R[4 * e + 1] === R[4 * i + 1] && R[4 * e + 3] === R[4 * i + 3] && F[4 * e + 1] >= F[4 * (e - 1) + 1] - 1e-6) e++;
        if (e - i >= 6 && onHead[e - 1] > 0.5 && P[3 * i + 2] > 0 && P[3 * (e - 1) + 2] > 0.02) {
            const q = []; for (let k = i; k < e; k++) q.push(nearest(k)); const on = q.filter((_, k) => P[3 * (i + k) + 1] > low + 0.012), far = on.map((b) => b[0]).sort((a, b) => a - b);
            if (far.length >= 4 && far[far.length >> 1] < 4e-3 && on.at(-1)[0] < 7e-3) q.forEach((b, k) => tied.push([i + k, b]));
        }
        i = e;
    }
    for (const [i] of tied) ids.push(i);

    const mine = new Set(ids), key = (i) => `${P[3 * i]},${P[3 * i + 1]},${P[3 * i + 2]}`, by = new Map(ids.map((i, k) => [key(i), k])), twins = []; for (let i = 0; i < n; i++) if (!mine.has(i)) { const k = by.get(key(i)); if (k !== undefined) twins.push([i, k]); }
    return { U: { n: U.length, m: U[0].length, at: 0 }, T: { n: T.length, m, at: nu }, tied: nu + T.length * m, own: ids.length, ids: Int32Array.from([...ids, ...twins.map((t) => t[0])]), twin: Int32Array.from(twins, (t) => t[1]), corner: Int32Array.from(tied.flatMap(([, b]) => C[b[1]])), share: Float32Array.from(tied.flatMap(([, b]) => [1 - b[2] - b[3], b[2], b[3]])) };
}

export function fringeOf(mesh, man, sex) {
    const ends = ENDS[man?.style]?.[sex]; if (!ends) return null;
    const A = mesh.geometry.attributes, pos = A.position, fur = A._furdata ?? A.furData, root = A._rootdata ?? A.rootData, h = mesh.skeleton?.bones.findIndex((b) => b.name === 'head') ?? -1; if (!fur || !root || h < 0 || pos.isInterleavedBufferAttribute || !(pos.array instanceof Float32Array)) return null;
    const n = pos.count, P = pos.array; let plan = PLANS.get([P, sex]);
    if (plan === undefined) { const si = A.skinIndex, sw = A.skinWeight, onHead = Float32Array.from({ length: n }, (_, i) => { let s = 0; for (let c = 0; c < 4; c++) if (si.getComponent(i, c) === h) s += sw.getComponent(i, c); return s; }); plan = PLANS.set([P.slice(), sex], planOf(P, rowsOf(fur), rowsOf(root), onHead, n)); }
    return plan ? new Fringe(mesh, plan, ends, sex, mesh.skeleton.boneInverses[h].elements.slice(12, 15)) : null;
}

class Fringe {
    constructor(mesh, plan, ends, sex, t0) {
        const { ids } = plan, A = mesh.geometry.attributes, P = A.position.array, n = ids.length; Object.assign(this, { mesh, plan, sex, ends, t0, mm: 0, ctr: A._furcenter ?? A.furCenter ?? null, root: A._rootdata ?? A.rootData, ready: false, held: [0, 0], field: null, thinsAlike: false, say: '' });

        this.place = new Float64Array(3 * n); this.laid = new Float32Array(3 * n); this.mid = new Float32Array(3 * n); this.way = new Float32Array(3 * n); this.out = new Float32Array(3 * n);
        for (let k = 0; k < n; k++) for (let c = 0; c < 3; c++) { const x = P[3 * ids[k] + c]; this.laid[3 * k + c] = x; this.place[3 * k + c] = x + t0[c]; if (this.ctr) this.mid[3 * k + c] = this.ctr.getComponent(ids[k], c); }
        this.alone = this.place.slice(); this.hangs = null;
    }

    carried(where) {
        const { ids } = this.plan, P = this.mesh.geometry.attributes.position.array, o = [0, 0, 0];
        for (let k = 0; k < ids.length; k++) { where(ids[k], o); for (let c = 0; c < 3; c++) { this.alone[3 * k + c] = this.place[3 * k + c] = o[c]; this.laid[3 * k + c] = P[3 * ids[k] + c]; if (this.ctr) this.mid[3 * k + c] = this.ctr.getComponent(ids[k], c); } }
        this.way.fill(0); this.out.fill(0); this.held = [0, 0]; this.ready = false; this.field = null;
    }

    hung(D, groups) {
        const { ids } = this.plan, { place, alone, mesh } = this; place.set(alone); if (!D) return;
        if (!this.hangs) {
            const no = new Map(), si = mesh.geometry.attributes.skinIndex, sw = mesh.geometry.attributes.skinWeight; for (const G of groups) G.bones.forEach((b, q) => { if (b) no.set(b.name, G.base + q); }); const at = mesh.skeleton.bones.map((b) => no.get(b.name) ?? -1); this.hangs = [];
            for (let k = 0; k < ids.length; k++) { let all = 0; for (let c = 0; c < 4; c++) all += sw.getComponent(ids[k], c); for (let c = 0; c < 4; c++) { const q = at[si.getComponent(ids[k], c)], w = sw.getComponent(ids[k], c) / (all || 1); if (q >= 0 && w > 0) this.hangs.push(k, q, w); } }
        }
        for (let i = 0; i < this.hangs.length; i += 3) for (let c = 0; c < 3; c++) place[3 * this.hangs[i] + c] += this.hangs[i + 2] * D[3 * this.hangs[i + 1] + c];
    }

    stale() { this.field = null; return this; }

    cut({ skin, brows, lashes, table, mm = this.mm }) {
        const { plan, place, ends } = this, { U, T } = plan; this.mm = mm = Math.min(FRINGE_RANGE[1], Math.max(FRINGE_RANGE[0], Number(mm) || 0)); if (!this.thinsAlike) this.alike();
        const f = this.field ??= behind({ skin, brows, lashes, table, sex: this.sex }), X = Float64Array.from(place), end = (s, a) => 3 * (s.at + a * s.m + s.m - 1);

        const x = [], up = []; for (let a = 0; a < T.n; a++) { const k = end(T, a), to = f.brow + 1e-3 * (ends[ends.length === T.n ? a : Math.round(a * (ends.length - 1) / (T.n - 1))] + mm); x.push(place[k]); up.push(to - place[k + 1]); }
        if (up.some((d) => Math.abs(d) >= K.same)) {
            const beside = (q) => { let a = 0; while (a < T.n - 2 && x[a + 1] < q) a++; const w = Math.min(1, Math.max(0, (q - x[a]) / ((x[a + 1] - x[a]) || 1))); return up[a] * (1 - w) + up[a + 1] * w; }, by = { T: up, U: Array.from({ length: U.n }, (_, a) => beside(place[end(U, a)])) };
            for (const [s, n] of [[U, 'U'], [T, 'T']]) {
                for (let a = 0; a < s.n; a++) along(X, s.at + a * s.m, s.m, by[n][a], K.hang[n]);
                if (by[n].some((d) => d < 0)) { const L = asked(s, X, f, f.rest, K.air[n], s === T ? laid(U, X, f) : null); for (let k = 0; k < L.length; k++) L[k] *= S(0, 4e-3, -by[n][Math.floor(k / s.m)]); eased(s, X, L); outward(s, X, L); }
            }
        }
        this.follow(X, place, this.way);

        const Y = Float64Array.from(X); for (const [s, n] of [[U, 'U'], [T, 'T']]) { const L = asked(s, Y, f, f.raised, K.up[n], s === T ? laid(U, Y, f) : null); eased(s, Y, L); outward(s, Y, L); } this.follow(Y, X, this.out);
        this.ready = true; this.write(...this.held, true); this.say = `${(1e3 * up[T.n >> 1]).toFixed(1)} mm at the middle, ${mm} asked for`; return 1e3 * up[T.n >> 1];
    }

    follow(Y, X, way) {
        const { tied, own, corner, share, twin } = this.plan; for (let k = 0; k < 3 * tied; k++) way[k] = Y[k] - X[k];
        for (let k = tied, q = 0; k < own; k++, q += 3) for (let c = 0; c < 3; c++) { way[3 * k + c] = share[q] * way[3 * corner[q] + c] + share[q + 1] * way[3 * corner[q + 1] + c] + share[q + 2] * way[3 * corner[q + 2] + c]; Y[3 * k + c] = X[3 * k + c] + way[3 * k + c]; }
        for (let k = 0; k < twin.length; k++) for (let c = 0; c < 3; c++) { way[3 * (own + k) + c] = way[3 * twin[k] + c]; Y[3 * (own + k) + c] = X[3 * (own + k) + c] + way[3 * twin[k] + c]; }
    }

    step(v) {
        if (!this.ready) return false; const inner = 0.75 * (v?.browInnerUp || 0), l = Math.max(inner, v?.browOuterUpLeft || 0), r = Math.max(inner, v?.browOuterUpRight || 0), [a, b] = this.held;
        if (Math.abs(l - a) < 0.004 && Math.abs(r - b) < 0.004 && !(l === 0 && a) && !(r === 0 && b)) return false; this.write(l, r); return true;
    }
    write(l, r, all = false) {
        const { ids } = this.plan, { laid, way, out, place, mid, ctr } = this, A = this.mesh.geometry.attributes.position, P = A.array, ease = (k) => 1 - (1 - Math.min(1, Math.max(0, k))) ** 2, L = ease(l), R = ease(r);
        for (let k = 0, o = 0; k < ids.length; k++, o += 3) {
            const w = L || R ? R + (L - R) * S(-0.022, 0.022, place[o]) : 0, i = 3 * ids[k]; P[i] = laid[o] + way[o] + w * out[o]; P[i + 1] = laid[o + 1] + way[o + 1] + w * out[o + 1]; P[i + 2] = laid[o + 2] + way[o + 2] + w * out[o + 2];
            if (all && ctr) ctr.setXYZ(ids[k], mid[o] + way[o], mid[o + 1] + way[o + 1], mid[o + 2] + way[o + 2]);
        }
        if (all && ctr) (ctr.data ?? ctr).needsUpdate = true;
        A.needsUpdate = true; this.held = [l, r];
    }

    alike() {
        this.thinsAlike = true; const { U, T, ids, twin, own } = this.plan, { root, place } = this, end = (s, a) => 3 * (s.at + a * s.m + s.m - 1), to = new Map();
        for (let a = 0; a < U.n; a++) { let best = 0, d = Infinity; for (let b = 0; b < T.n; b++) { const q = Math.hypot(place[end(T, b)] - place[end(U, a)], place[end(T, b) + 2] - place[end(U, a) + 2]); if (q < d) { d = q; best = b; } } const from = ids[T.at + best * T.m]; for (let r = 0; r < U.m; r++) to.set(U.at + a * U.m + r, [root.getX(from), root.getY(from)]); }
        for (let k = 0; k < twin.length; k++) if (to.has(twin[k])) to.set(own + k, to.get(twin[k])); for (const [k, [u, v]] of to) { root.setX(ids[k], u); root.setY(ids[k], v); } (root.data ?? root).needsUpdate = true;
    }
}

const Q = new Float64Array(3 * 64), W = new Float64Array(64);
function along(X, k, m, up, hang) {
    for (let r = 0; r < 3 * m; r++) Q[r] = X[3 * k + r];
    W[0] = 0; for (let r = 1; r < m; r++) W[r] = W[r - 1] + Math.hypot(Q[3 * r] - Q[3 * r - 3], Q[3 * r + 1] - Q[3 * r - 2], Q[3 * r + 2] - Q[3 * r - 1]);
    const len = W[m - 1], e = 3 * (m - 1), to = Q[e + 1] + up, o = [0, 0, 0], tip = [0, 0, 0]; for (let c = 0; c < 3; c++) tip[c] = (Q[e + c] - Q[e - 3 + c]) / (W[m - 1] - W[m - 2]);

    const on = (s) => {
        let r = 0; while (r < m - 2 && W[r + 1] < s) r++; const d = W[r + 1] - W[r], t = Math.min(1, Math.max(0, (s - W[r]) / d)), a = t * t * (3 - 2 * t), h = t * (1 - t) ** 2 * d, g = -t * t * (1 - t) * d;
        for (let c = 0; c < 3; c++) { const p = Q[3 * r + c], q = Q[3 * r + 3 + c], v0 = r > 0 ? (q - Q[3 * r - 3 + c]) / (W[r + 1] - W[r - 1]) : (q - p) / d, v1 = r + 2 < m ? (Q[3 * r + 6 + c] - p) / (W[r + 2] - W[r]) : (q - p) / d; o[c] = p + (q - p) * a + v0 * h + v1 * g; }
        return o;
    };
    const past = (u) => { const b = u < hang ? u * u / (2 * hang) : u - hang / 2, a = u - b; o[0] = Q[e] + tip[0] * a; o[1] = Q[e + 1] + tip[1] * a - b; o[2] = Q[e + 2] + tip[2] * a; return o; };
    let now = len;
    if (up > 0) { let a = 0.3 * len, b = len; for (let i = 0; i < 24; i++) { const c = (a + b) / 2; if (on(c)[1] > to) a = c; else b = c; } now = (a + b) / 2; }
    else if (up < 0) { let a = 0, b = 0.08; for (let i = 0; i < 24; i++) { const c = (a + b) / 2; if (past(c)[1] > to) a = c; else b = c; } now = len + (a + b) / 2; }
    for (let r = 1; r < m; r++) { const s = W[r] * now / len, p = s <= len ? on(s) : past(s - len); for (let c = 0; c < 3; c++) X[3 * (k + r) + c] = p[c]; }
}

const UP = { browInnerUp: 1, browOuterUpLeft: 1, browOuterUpRight: 1 }, DOWN = { browDownLeft: 1, browDownRight: 1 }, NA = 2 * K.half + 1, NY = Math.round((K.below + K.above) / K.dy) + 1;
function behind({ skin, brows, lashes, table, sex }) {
    const bones = skin.skeleton.bones, J = (n) => { const b = bones.findIndex((q) => q.name === n); return b < 0 ? null : skin.skeleton.boneInverses[b].elements; }, h = J('head'), O = [-h[12], -h[13], -h[14]], HP = skin.geometry.attributes.position.array, H = skin.geometry.attributes.position.count;
    let brow; if (brows) { const p = brows.geometry.attributes.position, y = []; for (let i = 0; i < p.count; i++) if (Math.abs(p.getX(i) - O[0]) < 0.045) y.push(p.getY(i) - O[1]); brow = Float64Array.from(y).sort()[Math.floor(0.95 * y.length)]; } else brow = -(J('brow_mid_L')?.[13] ?? 0) - O[1] + 1e-3 * BARE[sex];
    const y0 = brow - K.below, rest = new Float32Array(NA * NY), raised = new Float32Array(NA * NY), polar = new Float32Array(3 * H), g = [0, 0, 0], ix = (skin.geometry.userData?.whole ?? skin.geometry.index).array;
    const into = (F, x, y, z) => { const j = Math.round((y - y0) / K.dy); if (j < 0 || j >= NY) return; const i = Math.round(Math.atan2(x, z - K.axis) / K.da) + K.half; if (i < 0 || i >= NA) return; const r = Math.hypot(x, z - K.axis), c = i * NY + j; if (r > F[c]) F[c] = r; };

    const lay = (F, way) => {
        for (let v = 0; v < H; v++) { const o = 3 * v, x0 = HP[o] - O[0], y1 = HP[o + 1] - O[1], z0 = HP[o + 2] - O[2]; if (z0 < 0.02 || y1 < y0 - 0.012 || y1 > y0 + NY * K.dy + 0.012) { polar[o + 2] = -1; continue; } if (way) way(v, g); else g[0] = g[1] = g[2] = 0; const x = x0 + g[0], z = z0 + g[2] - K.axis; polar[o] = Math.atan2(x, z) / K.da + K.half; polar[o + 1] = (y1 + g[1] - y0) / K.dy; polar[o + 2] = Math.hypot(x, z); }
        for (let t = 0; t < ix.length; t += 3) {
            const a = 3 * ix[t], b = 3 * ix[t + 1], c = 3 * ix[t + 2]; if (polar[a + 2] < 0 || polar[b + 2] < 0 || polar[c + 2] < 0) continue; const ax = polar[a], ay = polar[a + 1], ux = polar[b] - ax, uy = polar[b + 1] - ay, vx = polar[c] - ax, vy = polar[c + 1] - ay, den = ux * vy - uy * vx; if (Math.abs(den) < 1e-9) continue;
            const i0 = Math.max(0, Math.ceil(Math.min(ax, ax + ux, ax + vx) - 0.02)), i1 = Math.min(NA - 1, Math.floor(Math.max(ax, ax + ux, ax + vx) + 0.02)), j0 = Math.max(0, Math.ceil(Math.min(ay, ay + uy, ay + vy) - 0.02)), j1 = Math.min(NY - 1, Math.floor(Math.max(ay, ay + uy, ay + vy) + 0.02));
            for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) { const s = ((i - ax) * vy - (j - ay) * vx) / den, w = ((j - ay) * ux - (i - ax) * uy) / den; if (s < -0.02 || w < -0.02 || s + w > 1.02) continue; const r = polar[a + 2] + s * (polar[b + 2] - polar[a + 2]) + w * (polar[c + 2] - polar[a + 2]), q = i * NY + j; if (r > F[q]) F[q] = r; }
        }
    };
    const hairs = (F, mesh, way) => { const p = mesh.geometry.attributes.position; for (let v = 0; v < p.count; v++) { if (way) way(v, g); else g[0] = g[1] = g[2] = 0; into(F, p.getX(v) - O[0] + g[0], p.getY(v) - O[1] + g[1], p.getZ(v) - O[2] + g[2]); } };
    lay(rest, null); lay(rest, wayOf(skin, table, DOWN)); lay(raised, wayOf(skin, table, UP));
    if (brows) { hairs(rest, brows, null); hairs(rest, brows, wayOf(brows, table, DOWN)); hairs(raised, brows, wayOf(brows, table, UP)); }
    if (lashes) reach(rest, lashes, O, into);
    return { brow, y0, rest, raised };
}

function wayOf(mesh, table, by) {
    const g = mesh.geometry, D = mesh.morphTargetDictionary ?? {}, M = g.morphAttributes.position ?? [], bones = mesh.skeleton.bones, X = new Float64Array(3 * bones.length), has = new Uint8Array(bones.length), shapes = [], si = rowsOf(g.attributes.skinIndex), sw = rowsOf(g.attributes.skinWeight);
    for (const [n, k] of Object.entries(by)) { if (D[n] != null && M[D[n]]) shapes.push([M[D[n]].array, k]); for (const q of table?.[n] ?? []) if (q[1] === 'trans') { const b = bones.findIndex((o) => o.name === q[0]); if (b >= 0) { has[b] = 1; for (let c = 0; c < 3; c++) X[3 * b + c] += 1e-3 * k * q[2][c]; } } }
    return (v, o) => { let x = 0, y = 0, z = 0; for (const [a, k] of shapes) { x += k * a[3 * v]; y += k * a[3 * v + 1]; z += k * a[3 * v + 2]; } let all = 0, jx = 0, jy = 0, jz = 0; for (let c = 4 * v; c < 4 * v + 4; c++) { const w = sw[c], b = si[c]; all += w; if (w && has[b]) { jx += w * X[3 * b]; jy += w * X[3 * b + 1]; jz += w * X[3 * b + 2]; } } if (all > 0) { x += jx / all; y += jy / all; z += jz / all; } o[0] = x; o[1] = y; o[2] = z; };
}

function reach(F, mesh, O, into) {
    const p = mesh.geometry.attributes.position, rd = mesh.geometry.attributes._rootdata ?? mesh.geometry.attributes.rootData; if (!rd) return;
    for (let i = 0; i < p.count;) {
        let e = i + 1; while (e < p.count && rd.getX(e) === rd.getX(i) && rd.getY(e) === rd.getY(i)) e++;
        const x0 = p.getX(i) - O[0], y0 = p.getY(i) - O[1], z0 = p.getZ(i) - O[2], x1 = p.getX(e - 1) - O[0], y1 = p.getY(e - 1) - O[1], z1 = p.getZ(e - 1) - O[2], len = Math.hypot(x1 - x0, y1 - y0, z1 - z0);
        if (y1 > y0 && len > 2e-3) { const flat = Math.hypot(x1 - x0, z1 - z0) || 1, k = len / flat; for (let y = y0 - 0.011; y <= y1 + 1e-3; y += K.dy) into(F, x0 + (x1 - x0) * k, y, z0 + (z1 - z0) * k + 0.5e-3); }
        i = e;
    }
}

function laid(s, X, f) {
    const F = new Float32Array(NA * NY), at = (a, r, c) => X[3 * (s.at + a * s.m + r) + c], N = 14, M = 7;
    for (let a = 0; a + 1 < s.n; a++) for (let r = 0; r + 1 < s.m; r++) for (let i = 0; i <= N; i++) for (let j = 0; j <= M; j++) {
        const u = i / N, v = j / M, w0 = (1 - u) * (1 - v), w1 = u * (1 - v), w2 = u * v, w3 = (1 - u) * v, y = w0 * at(a, r, 1) + w1 * at(a + 1, r, 1) + w2 * at(a + 1, r + 1, 1) + w3 * at(a, r + 1, 1), q = Math.round((y - f.y0) / K.dy); if (q < 0 || q >= NY) continue;
        const x = w0 * at(a, r, 0) + w1 * at(a + 1, r, 0) + w2 * at(a + 1, r + 1, 0) + w3 * at(a, r + 1, 0), z = w0 * at(a, r, 2) + w1 * at(a + 1, r, 2) + w2 * at(a + 1, r + 1, 2) + w3 * at(a, r + 1, 2) - K.axis, p = Math.round(Math.atan2(x, z) / K.da) + K.half, d = Math.hypot(x, z); if (p >= 0 && p < NA && d > F[p * NY + q]) F[p * NY + q] = d;
    }
    return F;
}

function asked(s, X, f, F, air, G) {
    const L = new Float64Array(s.n * s.m), at = (a, r, c) => X[3 * (s.at + a * s.m + r) + c], top = f.y0 + (NY - 1) * K.dy;
    for (let a = 0; a + 1 < s.n; a++) for (let r = 1; r + 1 < s.m; r++) {
        if (at(a, r + 1, 1) > top && at(a + 1, r + 1, 1) > top) continue; let most = 0;
        for (let i = 0; i <= 3; i++) for (let j = 0; j <= 4; j++) {
            const u = i / 3, v = j / 4, w0 = (1 - u) * (1 - v), w1 = u * (1 - v), w2 = u * v, w3 = (1 - u) * v, x = w0 * at(a, r, 0) + w1 * at(a + 1, r, 0) + w2 * at(a + 1, r + 1, 0) + w3 * at(a, r + 1, 0), y = w0 * at(a, r, 1) + w1 * at(a + 1, r, 1) + w2 * at(a + 1, r + 1, 1) + w3 * at(a, r + 1, 1), z = w0 * at(a, r, 2) + w1 * at(a + 1, r, 2) + w2 * at(a + 1, r + 1, 2) + w3 * at(a, r + 1, 2) - K.axis;
            const th = Math.atan2(x, z), side = 1 - S(K.side[0], K.side[1], Math.abs(th)), p = Math.round(th / K.da) + K.half, q = Math.round((y - f.y0) / K.dy); if (!side || p < 0 || p >= NA || q < 0 || q >= NY) continue; const d = Math.hypot(x, z), b = F[p * NY + q], g = G ? G[p * NY + q] : 0;
            if (b) most = Math.max(most, side * (b + air - d)); if (g) most = Math.max(most, g + K.apart - d);
        }
        if (most) for (const k of [a * s.m + r, (a + 1) * s.m + r, a * s.m + r + 1, (a + 1) * s.m + r + 1]) L[k] = Math.max(L[k], most);
    }
    return L;
}

function eased(s, X, L) {
    const { n, m } = s, way = (a, r, b, q) => { const i = 3 * (s.at + a * m + r), j = 3 * (s.at + b * m + q); return Math.hypot(X[i] - X[j], X[i + 1] - X[j + 1], X[i + 2] - X[j + 2]); };
    for (let t = 0; t < 2; t++) {
        for (let r = 1; r < m; r++) { for (let a = 1; a < n; a++) L[a * m + r] = Math.max(L[a * m + r], L[(a - 1) * m + r] - K.across * way(a, r, a - 1, r)); for (let a = n - 2; a >= 0; a--) L[a * m + r] = Math.max(L[a * m + r], L[(a + 1) * m + r] - K.across * way(a, r, a + 1, r)); }
        for (let a = 0; a < n; a++) { for (let r = 2; r < m; r++) L[a * m + r] = Math.max(L[a * m + r], L[a * m + r - 1] - K.fall * way(a, r, a, r - 1)); for (let r = m - 2; r > 0; r--) L[a * m + r] = Math.max(L[a * m + r], L[a * m + r + 1] - K.rise * way(a, r, a, r + 1)); L[a * m] = 0; }
    }
}
function outward(s, X, L) { for (let k = 0; k < s.n * s.m; k++) if (L[k] > 0) { const o = 3 * (s.at + k), x = X[o], z = X[o + 2] - K.axis, d = Math.hypot(x, z) || 1; X[o] += L[k] * x / d; X[o + 2] += L[k] * z / d; } }
