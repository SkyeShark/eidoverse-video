import { due, clear, stamp, rowsOf, roomFor } from './human_slices.js';
const S = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, bump = (t) => (t < 1 ? (1 - t * t) ** 2 : 0), mix = (a, b, t) => a + (b - a) * t;
export const EXPRESS_NAMES = ['mouthSmileLeft', 'mouthSmileRight', 'mouthFrownLeft', 'mouthFrownRight', 'mouthStretchLeft', 'mouthStretchRight', 'mouthPucker', 'jawOpen', 'browInnerUp', 'browOuterUpLeft', 'browOuterUpRight', 'browDownLeft', 'browDownRight'];
const LIPS = ['lip_corner_L', 'lip_corner_R', 'lip_upper_L', 'lip_upper_R', 'lip_upper_C', 'lip_lower_L', 'lip_lower_R', 'lip_lower_C'], BROWS = ['brow_inner_L', 'brow_inner_R', 'brow_mid_L', 'brow_mid_R', 'brow_outer_L', 'brow_outer_R'];
const OWN = (n) => (n === 'jawOpen' ? [] : n.startsWith('brow') ? BROWS : LIPS);

function marksOf(st) {
    const J = (n) => { const j = 3 * st.jointAt.get(n); return [1e3 * st.J[j], 1e3 * st.J[j + 1], 1e3 * st.J[j + 2]]; }, m = { L: {}, R: {} };
    for (const s of ['L', 'R']) { const k = m[s]; k.c = J(`lip_corner_${s}`); k.n = J(`nostril_${s}`); k.bi = J(`brow_inner_${s}`); k.bm = J(`brow_mid_${s}`); k.bo = J(`brow_outer_${s}`); k.e = J(`eye_${s}`); for (const p of Object.values(k)) p[0] = Math.abs(p[0]); }
    m.size = Math.min(1.2, Math.max(0.5, (m.L.e[0] + m.R.e[0]) / 63)); m.J = J;
    return m;
}

const put = (r, a, b, c, d) => { r[0] = a; r[1] = b; r[2] = c; r[3] = d; };
const FIELD = {
    smile(m, k, X, y, r) {
        const z = m.size, u = (X - k.c[0]) / z, v = (y - k.c[1]) / z, q = Math.min(1, Math.max(0, X / k.c[0])), wing = k.n[0] + 4.2 * z, nose = 1 - S(wing + 2 * z, wing + 16 * z, X), side = bump(Math.max(0, u) / 38);

        const vo = v >= 0 ? mix(1 - S(4, 50, v), (1 - 0.63 * S(0, 30, v)) * (1 - S(28, 46, v)), nose) : 1 - S(3, 30, -v), vu = v >= 0 ? mix(1 - S(4, 50, v), 1 - S(0, 28, v), nose) : 1 - S(3, 28, -v);

        const fy = Math.min(1, Math.max(0, (k.n[1] - y) / Math.max(1, k.n[1] - k.c[1] + 8 * z))), d = (X - mix(wing + 3 * z, k.c[0] + 12 * z, fy)) / z, fold = S(-3, 10, d) * (1 - S(-6, 10, (y - k.n[1]) / z)), keep = 1 - 0.22 * fold;
        const o = u <= 0 ? q ** 1.3 : side, up = X < 0 ? 0.14 * Math.max(0, 1 + X / k.c[0]) : u <= 0 ? 0.14 + 0.86 * q ** 1.8 : side, b = X < 0 ? 0 : u <= 0 ? 0.1 + 0.9 * q * q : side;
        const apple = 1.9 * bump(Math.hypot((u - 13) / 22, (v - 27) / 19)) + 0.7 * bump(Math.hypot((u - 16) / 10, (v - 5) / 15));
        put(r, 4.75 * o * vo * keep, 5.4 * up * vu * keep, -2.3 * b * bump(Math.hypot(Math.max(0, u) / 20, v / (v > 0 ? 17 : 24))), apple);
    },
    frown(m, k, X, y, r) {
        const z = m.size, u = (X - k.c[0]) / z, v = (y - k.c[1]) / z, q = Math.min(1, Math.max(0, X / k.c[0])), side = bump(Math.max(0, u) / 30), f = v >= 0 ? 1 - S(0, 30, v) : 1 - S(6, 36, -v), g = X < 0 ? 0 : u <= 0 ? q ** 1.8 : side;
        put(r, 0.7 * g * f, -5.0 * g * f, -0.5 * g * f, 0.8 * bump(Math.hypot((u - 3) / 9, (v + 13) / 9)));
    },
    stretch(m, k, X, y, r) {
        const z = m.size, u = (X - k.c[0]) / z, v = (y - k.c[1]) / z, q = Math.min(1, Math.max(0, X / k.c[0])), f = v >= 0 ? 1 - S(0, 34, v) : 1 - S(4, 40, -v);
        put(r, 6.0 * (u <= 0 ? q ** 1.2 : bump(u / 42)) * f, -1.8 * (X < 0 ? 0 : u <= 0 ? q ** 1.5 : bump(u / 36)) * f, -1.2 * (u <= 0 ? q * q : bump(u / 36)) * f, 0);
    },
    pucker(m, k, X, y, r) {
        const z = m.size, A = Math.abs(X), u = (A - k.c[0]) / z, v = (y - k.c[1]) / z, q = Math.min(1, A / k.c[0]), side = Math.sign(X), far = Math.max(0, u);
        const vi = v >= 0 ? (1 - 0.92 * S(3, 30, v)) * (1 - S(28, 42, v)) : 1 - S(8, 34, -v), vf = v >= 0 ? (1 - 0.9 * S(5, 30, v)) * (1 - S(28, 42, v)) : 1 - S(8, 30, -v);
        const up = v >= 0 ? 3.0 * S(0, 4, v) * (1 - 0.75 * S(8, 30, v)) * (1 - S(28, 42, v)) : -0.6 * S(0, 4, -v) * (1 - S(8, 26, -v));
        put(r, -7.5 * side * (u <= 0 ? q : bump(far / 42)) * vi, up * bump(far / 24), (u <= 0 ? 7.5 + 2.5 * q * q : 10 * bump(far / 32)) * vf, 0);
    },

    drop(m, k, X, y, r) {
        const z = m.size, A = Math.abs(X), u = (A - k.c[0]) / z, v = (y - k.c[1]) / z, side = S(-2, 21, u) * (1 - S(24, 54, u)), f = v >= 0 ? 1 - S(4, 50, v) : 1 - S(0, 30, -v);
        put(r, 0, -4.6 * side * f, 0, -1.3 * bump(Math.hypot((u - 22) / 30, (v - 8) / 32)));
    },

    line(k, X) { return X <= k.bi[0] ? k.bi[1] : X <= k.bm[0] ? mix(k.bi[1], k.bm[1], (X - k.bi[0]) / (k.bm[0] - k.bi[0])) : X <= k.bo[0] ? mix(k.bm[1], k.bo[1], (X - k.bm[0]) / (k.bo[0] - k.bm[0])) : k.bo[1] - 0.6 * (X - k.bo[0]); },
    share(m, k, X, y, reach) { const l = FIELD.line(k, X), h = (y - l) / m.size, gap = Math.max(5, (l - k.e[1]) / m.size - 5.3) + 6 * (1 - S(8, 18, X / m.size)); return h >= 0 ? 1 - S(3, reach, h) : 1 - S(0, gap, -h); },
    innerUp(m, k, X, y, r) { const a = Math.abs(X) / m.size; put(r, 0, 5.5 * (1 - S(14, 36, a)) * (0.82 + 0.18 * S(0, 10, a)) * FIELD.share(m, k, Math.abs(X), y, 58), 0, 0); },
    outerUp(m, k, X, y, r) { const a = X / m.size, t = k.bo[0] / m.size; if (X <= 0) put(r, 0, 0, 0, 0); else put(r, 0, (6.2 - 2.7 * S(k.bm[0] / m.size, t + 2, a)) * S(14, 36, a) * (1 - S(t - 2, t + 16, a)) * FIELD.share(m, k, X, y, 58), 0, 0); },
    down(m, k, X, y, r) {
        const a = X / m.size, t = k.bo[0] / m.size, b = k.bm[0] / m.size, q = FIELD.share(m, k, Math.max(0, X), y, 44);
        const d = a < 0 ? 1.2 * Math.max(0, 1 + a / 9) : a < 12 ? 1.2 + 1.6 * S(0, 12, a) : a < b ? 2.8 + 1.8 * S(12, b, a) : a < t ? 4.6 - 2.4 * S(b, t, a) : 2.2 * (1 - S(t, t + 16, a));
        put(r, a <= 0 ? 0 : -2.9 * S(0, 9, a) * (1 - S(16, 44, a)) * q, -d * q, 0.5 * q * S(0, 6, a) * (1 - S(40, 56, a)), 1.1 * bump(Math.hypot(a - 12.5, 0.9 * (y - FIELD.line(k, X)) / m.size) / 11));
    },
};

export const cheekPull = (jaw, smile = 0) => (1 - Math.exp(-Math.max(0, jaw) / 0.3)) * (1 - 0.7 * Math.min(1, Math.max(0, smile)));
const KIND = { mouthSmile: ['smile', true], mouthFrown: ['frown', true], mouthStretch: ['stretch', true], mouthPucker: ['pucker', false], jawOpen: ['drop', true], browInnerUp: ['innerUp', true], browOuterUp: ['outerUp', true], browDown: ['down', true] };

function frontOf(P, N, n, m) {
    const C = 3, x0 = -78, y0 = m.L.c[1] - 60, W = 53, H = 64, Z = new Float64Array(W * H), A = new Float64Array(W * H);
    for (let v = 0; v < n; v++) { if (N[3 * v + 2] < 0.05 || P[3 * v + 2] < m.L.c[2] - 70) continue; const i = Math.round((P[3 * v] - x0) / C), j = Math.round((P[3 * v + 1] - y0) / C); if (i < 0 || j < 0 || i >= W || j >= H) continue; Z[j * W + i] += P[3 * v + 2]; A[j * W + i] += 1; }
    const G = [1, 0.88, 0.61, 0.32, 0.14, 0.04], soft = (a) => { const b = new Float64Array(W * H), c = new Float64Array(W * H);
        for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { let s = 0; for (let d = -5; d <= 5; d++) if (i + d >= 0 && i + d < W) s += G[Math.abs(d)] * a[j * W + i + d]; b[j * W + i] = s; }
        for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { let s = 0; for (let d = -5; d <= 5; d++) if (j + d >= 0 && j + d < H) s += G[Math.abs(d)] * b[(j + d) * W + i]; c[j * W + i] = s; }
        return c; }, z = soft(Z), a = soft(A);
    for (let i = 0; i < W * H; i++) z[i] = a[i] > 1e-6 ? z[i] / a[i] : NaN;
    return (x, y) => { const f = Math.min(W - 1.001, Math.max(0, (x - x0) / C)), g = Math.min(H - 1.001, Math.max(0, (y - y0) / C)), i = Math.floor(f), j = Math.floor(g), p = f - i, q = g - j, k = j * W + i;
        return (z[k] * (1 - p) + z[k + 1] * p) * (1 - q) + (z[k + W] * (1 - p) + z[k + W + 1] * p) * q; };
}

function mover(st, m, front, name) {
    const key = name.replace(/(Left|Right)$/, ''), [kind, slides] = KIND[key], s = /Right$/.test(name) ? -1 : 1, k = s > 0 ? m.L : m.R, z = m.size, f = FIELD[kind];
    return (x, y, out, here = front(x, y)) => { f(m, k, s * x, y, out); const dx = s * out[0] * z, dy = out[1] * z, e = out[3]; let dz = out[2] * z; if (slides && (dx || dy)) { const h = front(x + dx, y + dy) - here; if (h === h) dz += h; } out[0] = dx; out[1] = dy; out[2] = dz; out[3] = e * z; return out; };
}

const BLOCK = 32, FITTED = new WeakMap();

export function* fitExpressions(st, rec, { turnInto, touchedBy, normalsAt, net = null, lies = null, again = false } = {}) {
    const g = rec.geo, dict = rec.mesh.morphTargetDictionary, n = rec.n, head = st.recOf('skin_HEAD'), table = st.ctx.human?.face?.controls; if (dict[EXPRESS_NAMES[0]] == null || !table) return;
    const m = marksOf(st), P = rowsOf(g.attributes.position), N = rowsOf(g.attributes.normal), I = rowsOf(g.attributes.skinIndex), W = rowsOf(g.attributes.skinWeight), bones = rec.mesh.skeleton.bones, isHead = rec === head, was = FITTED.get(rec), blocks = Math.ceil(n / BLOCK);
    const by = { still: [stamp(P), stamp(N), stamp(Float64Array.from(st.J)), n], rows: new Float64Array(2 * blocks), on: new Uint16Array(n), many: new Int32Array(EXPRESS_NAMES.length), front: null };
    for (let b = 0; b < blocks; b++) { const p = 4 * b * BLOCK, q = Math.min(4 * n, p + 4 * BLOCK); by.rows[2 * b] = stamp(I, p, q); by.rows[2 * b + 1] = stamp(W, p, q); }
    const base = new Float64Array(3 * n), nor = Float64Array.from(N), back = m.L.c[2] - 66 * m.size;
    for (let v = 0; v < 3 * n; v++) base[v] = 1e3 * P[v];
    const same = again && was && was.still.every((x, i) => x === by.still[i]) && (isHead || was.front === st.expressFront);
    const front = isHead ? (same ? st.expressFront : (st.expressFront = frontOf(base, nor, n, m))) : st.expressFront; if (!front) return;
    by.front = front; if (again) FITTED.delete(rec); else FITTED.set(rec, by);

    const all = [], some = [], here = new Float64Array(n);
    for (let v = 0; v < n; v++) if (!(base[3 * v + 2] < back)) { all.push(v); if (!same) here[v] = front(base[3 * v], base[3 * v + 1]); else if (was.rows[2 * (v / BLOCK | 0)] !== by.rows[2 * (v / BLOCK | 0)] || was.rows[2 * (v / BLOCK | 0) + 1] !== by.rows[2 * (v / BLOCK | 0) + 1]) { some.push(v); here[v] = front(base[3 * v], base[3 * v + 1]); } }
    const d = [0, 0, 0, 0], t = [0, 0, 0], ox = new Float64Array(bones.length), oy = new Float64Array(bones.length), oz = new Float64Array(bones.length), own = new Uint8Array(bones.length), full = net ? base.slice() : null, mark = net ? new Uint8Array(net.nw) : null;
    let n0 = null, bare = null; const rest = () => { if (!n0) ({ n0, bare } = lies()); };
    for (const [c, name] of EXPRESS_NAMES.entries()) {
        if (due(1)) yield;
        const go = mover(st, m, front, name), dp = g.morphAttributes.position[dict[name]].array, dn = g.morphAttributes.normal[dict[name]].array;

        const line = (j, p) => { const o = /^lip_upper/.test(j) ? j.replace('upper', 'lower') : /^lip_lower/.test(j) ? j.replace('lower', 'upper') : null; if (!o) return p; const q = m.J(o); return [0.5 * (p[0] + q[0]), 0.5 * (p[1] + q[1])]; };
        const keys = []; own.fill(0); for (const j of OWN(name)) { const p = line(j, m.J(j)); go(p[0], p[1], d); const e = [d[0], d[1], d[2]], b = bones.findIndex((x) => x.name === j); if (b >= 0) { own[b] = 1; ox[b] = e[0]; oy[b] = e[1]; oz[b] = e[2]; } if (Math.hypot(...e) > 0.02) keys.push([j, 'trans', e]); }
        if (isHead) table[name] = [...(table[name] || []).filter((k) => !(k[1] === 'trans' && OWN(name).includes(k[0]))), ...keys];

        const one = (v, put) => {
            const k = 3 * v;
            let a = 0, b = 0, c = 0, all = 0;
            for (let i = 4 * v; i < 4 * v + 4; i++) { const w = W[i], q = I[i]; all += w; if (own[q] && w) { a += w * ox[q]; b += w * oy[q]; c += w * oz[q]; } }

            go(base[k], base[k + 1], d, here[v]); if (!(Math.abs(d[0]) + Math.abs(d[1]) + Math.abs(d[2]) + d[3] + Math.abs(a) + Math.abs(b) + Math.abs(c) > 1e-3)) return false;

            const e = d[3] * S(0.1, 0.5, nor[k + 2]), x = d[0] + e * nor[k], y = d[1] + e * nor[k + 1], z = d[2] + e * nor[k + 2];
            if (all > 0) { a /= all; b /= all; c /= all; }
            if (put) { full[k] += x; full[k + 1] += y; full[k + 2] += z; }
            dp[k] = 1e-3 * (x - a); dp[k + 1] = 1e-3 * (y - b); dp[k + 2] = 1e-3 * (z - c);
            return true;
        };

        const far = (v) => { const k = 3 * v; go(base[k], base[k + 1], d, here[v]); const e = d[3] * S(0.1, 0.5, nor[k + 2]); return !!(d[0] + e * nor[k] || d[1] + e * nor[k + 1] || d[2] + e * nor[k + 2]); };
        const turn = (w, n0, n1) => {
            const o = 3 * w, still = n0[o] * n1[o] + n0[o + 1] * n1[o + 1] + n0[o + 2] * n1[o + 2] > 0.999995;
            for (let q = net.vAt[w]; q < net.vAt[w + 1]; q++) {
                const k = 3 * net.vOf[q]; if (still) { dn[k] = dn[k + 1] = dn[k + 2] = 0; continue; }
                const a = nor[k], b = nor[k + 1], c = nor[k + 2], l = Math.hypot(a, b, c) || 1; turnInto(t, 0, n0[o], n0[o + 1], n0[o + 2], n1[o], n1[o + 1], n1[o + 2], a / l, b / l, c / l);
                dn[k] = t[0] - a / l; dn[k + 1] = t[1] - b / l; dn[k + 2] = t[2] - c / l;
            }
        };
        if (same && was.many[c]) {

            const met = [];
            for (const v of some) {
                const k = 3 * v, now = one(v, false); if (now === !!(was.on[v] >> c & 1)) continue;
                was.on[v] ^= 1 << c; was.many[c] += now ? 1 : -1; if (!now) dp[k] = dp[k + 1] = dp[k + 2] = 0;
                if (far(v)) met.push(v);
            }
            if (was.many[c]) {
                if (!met.length || !net) continue;
                const places = touchedBy(net, met, mark), near = new Set();
                for (const w of places) for (let q = net.at[w]; q < net.at[w + 1]; q++) for (let j = 0; j < 3; j++) near.add(net.F[net.tri[q] + j]);
                for (const v of near) if (was.on[v] >> c & 1) { here[v] = front(base[3 * v], base[3 * v + 1]); one(v, true); }
                const n0 = normalsAt(net, base, places, roomFor('A', 3 * net.nw)), n1 = normalsAt(net, full, places, roomFor('B', 3 * net.nw));
                for (const v of near) for (let k = 3 * v; k < 3 * v + 3; k++) full[k] = base[k];
                for (const w of places) turn(w, n0, n1);
                continue;
            }
        }
        if (same) for (const v of all) here[v] = front(base[3 * v], base[3 * v + 1]);
        clear(dp); clear(dn);
        const moved = [];
        for (const v of all) if (one(v, !!net)) { moved.push(v); by.on[v] |= 1 << c; }
        by.many[c] = moved.length;
        if (!moved.length || !net) continue;
        rest();
        const places = touchedBy(net, bare.length ? [...moved, ...bare] : moved, mark), n1 = normalsAt(net, full, places, roomFor('B', 3 * net.nw));
        for (const v of moved) for (let k = 3 * v; k < 3 * v + 3; k++) full[k] = base[k];
        for (const w of places) turn(w, n0, n1);
    }
}

export function* carryHairs(st, meshes, textures) {
    const head = st.recOf('skin_HEAD'), table = st.ctx.human?.face?.controls, mesh = meshes?.[0], THREE = globalThis.THREE, names = EXPRESS_NAMES.filter((n) => n.startsWith('brow')), dict = head?.mesh.morphTargetDictionary; if (!mesh || !table || dict?.[names[0]] == null) return null;
    const hg = head.geo, hi = rowsOf(hg.attributes.skinIndex), hw = rowsOf(hg.attributes.skinWeight), hb = head.mesh.skeleton.bones, g = mesh.geometry, n = g.attributes.position.count, { foot, bary } = yield* feetOf(head, g, rowsOf(hg.attributes.position), (hg.userData?.whole || hg.index).array, rowsOf(g.attributes.position), n);
    if (due(1)) yield;

    const pull = (I, W, bones, keys) => {
        const has = new Uint8Array(bones.length), X = new Float64Array(3 * bones.length); for (const k of keys) if (k[1] === 'trans' && BROWS.includes(k[0])) { const b = bones.findIndex((b) => b.name === k[0]); if (b >= 0) { has[b] = 1; for (let c = 0; c < 3; c++) X[3 * b + c] = k[2][c]; } }
        return (v, o) => { let all = 0, x = 0, y = 0, z = 0; for (let i = 4 * v; i < 4 * v + 4; i++) { const w = W[i], q = I[i]; all += w; if (has[q] && w) { x += w * X[3 * q]; y += w * X[3 * q + 1]; z += w * X[3 * q + 2]; } } if (all > 0) { x /= all; y /= all; z /= all; } o[0] = x; o[1] = y; o[2] = z; return o; };
    };
    const used = [], seen = new Uint8Array(head.n), way = roomFor('A', 3 * head.n), gi = rowsOf(g.attributes.skinIndex), gw = rowsOf(g.attributes.skinWeight); for (let k = 0; k < 3 * n; k++) if (bary[k] && !seen[foot[k]]) { seen[foot[k]] = 1; used.push(foot[k]); }
    const out = names.map((name) => {
        const skin = pull(hi, hw, hb, table[name]), hair = pull(gi, gw, mesh.skeleton.bones, table[name]), dp = hg.morphAttributes.position[dict[name]].array, a = new Float32Array(3 * n), o = [0, 0, 0];
        for (const f of used) { skin(f, o); for (let c = 0; c < 3; c++) way[3 * f + c] = 1e3 * dp[3 * f + c] + o[c]; }
        for (let v = 0; v < n; v++) { let x = 0, y = 0, z = 0; for (let i = 3 * v; i < 3 * v + 3; i++) { const w = bary[i], f = 3 * foot[i]; if (!w) continue; x += w * way[f]; y += w * way[f + 1]; z += w * way[f + 2]; } hair(v, o); a[3 * v] = 1e-3 * (x - o[0]); a[3 * v + 1] = 1e-3 * (y - o[1]); a[3 * v + 2] = 1e-3 * (z - o[2]); }
        const b = new THREE.BufferAttribute(a, 3); b.name = name; return b;
    });
    const was = g.morphAttributes.position;
    if (was?.length === out.length) {
        was.forEach((w, i) => { w.array.set(out[i].array); w.needsUpdate = true; });

        for (const tex of textures ? textures(mesh.userData.express || (mesh.userData.express = {}), g) : []) { const im = tex.image, per = im.width * im.height * 4; out.forEach((w, i) => { for (let v = 0; v < n; v++) for (let q = 0; q < 3; q++) im.data[i * per + 4 * v + q] = w.array[3 * v + q]; }); tex.needsUpdate = true; }
    } else {
        g.morphAttributes.position = out; g.morphTargetsRelative = true; mesh.updateMorphTargets();
        const twin = mesh.userData.coatPrepass; if (twin?.isMesh) { twin.morphTargetDictionary = mesh.morphTargetDictionary; twin.morphTargetInfluences = mesh.morphTargetInfluences; }
    }
    return { points: n };
}

const FEET = new WeakMap();
function* feetOf(head, g, HP, F, P, n) {
    const by = [stamp(HP), stamp(F), stamp(P)], kept = FEET.get(g); FEET.delete(g);
    if (kept?.by.every((x, i) => x === by[i])) return kept;
    const C = 6, G = new Map(), key = (x, y, z) => (x + 64) * 65536 + (y + 1024) * 128 + z + 64, foot = new Int32Array(3 * n), bary = new Float32Array(3 * n), T = [], E = [];
    let y0 = 1e9, y1 = -1e9, z0 = 1e9; for (let v = 0; v < n; v++) { const y = 1e3 * P[3 * v + 1], z = 1e3 * P[3 * v + 2]; y0 = Math.min(y0, y); y1 = Math.max(y1, y); z0 = Math.min(z0, z); }
    for (let t = 0; t < F.length; t += 3) {
        const i = 3 * F[t], j = 3 * F[t + 1], k = 3 * F[t + 2], ay = 1e3 * HP[i + 1], az = 1e3 * HP[i + 2]; if (ay < y0 - 8 || ay > y1 + 8 || az < z0 - 8) continue;
        const ax = 1e3 * HP[i], bx = 1e3 * HP[j], by = 1e3 * HP[j + 1], bz = 1e3 * HP[j + 2], cx = 1e3 * HP[k], cy = 1e3 * HP[k + 1], cz = 1e3 * HP[k + 2], cell = key(Math.floor((ax + bx + cx) / 3 / C), Math.floor((ay + by + cy) / 3 / C), Math.floor((az + bz + cz) / 3 / C));
        const ux = bx - ax, uy = by - ay, uz = bz - az, vx = cx - ax, vy = cy - ay, vz = cz - az, uu = ux * ux + uy * uy + uz * uz, uv = ux * vx + uy * vy + uz * vz, vv = vx * vx + vy * vy + vz * vz, den = uu * vv - uv * uv; if (den < 1e-9) continue;
        const mx = (ax + bx + cx) / 3, my = (ay + by + cy) / 3, mz = (az + bz + cz) / 3, r = Math.sqrt(Math.max((ax - mx) ** 2 + (ay - my) ** 2 + (az - mz) ** 2, (bx - mx) ** 2 + (by - my) ** 2 + (bz - mz) ** 2, (cx - mx) ** 2 + (cy - my) ** 2 + (cz - mz) ** 2)) + 1e-6;
        const list = G.get(cell); if (list) list.push(T.length); else G.set(cell, [T.length]);
        T.push(t); E.push(ax, ay, az, ux, uy, uz, vx, vy, vz, uu, uv, vv, den, mx, my, mz, r);
    }
    const D = Float64Array.from(E), near = new Map(), none = [];

    const round = (x0, y0, z0) => { const k = key(x0, y0, z0); let l = near.get(k); if (!l) { l = []; for (let x = -1; x <= 1; x++) for (let y = -1; y <= 1; y++) for (let z = -1; z <= 1; z++) l.push(...(G.get(key(x0 + x, y0 + y, z0 + z)) || none)); near.set(k, l = Int32Array.from(l)); } return l; };
    for (let v = 0, lx = 1e9, ly = 0, lz = 0, L = null; v < n; v++) {
        if (!(v & 511) && due(0.5)) yield;
        const px = 1e3 * P[3 * v], py = 1e3 * P[3 * v + 1], pz = 1e3 * P[3 * v + 2], x0 = Math.floor(px / C), y0 = Math.floor(py / C), z0 = Math.floor(pz / C); let best = -1, b1 = 0, b2 = 0, far = 1e9, reach = 1e9;
        if (x0 !== lx || y0 !== ly || z0 !== lz) { L = round(x0, y0, z0); lx = x0; ly = y0; lz = z0; }
        for (let e = 0; e < L.length; e++) {
            const k = 17 * L[e], w = reach + D[k + 16]; if ((px - D[k + 13]) ** 2 + (py - D[k + 14]) ** 2 + (pz - D[k + 15]) ** 2 > w * w) continue;
            const ux = D[k + 3], uy = D[k + 4], uz = D[k + 5], vx = D[k + 6], vy = D[k + 7], vz = D[k + 8], uu = D[k + 9], uv = D[k + 10], vv = D[k + 11], den = D[k + 12], dx = px - D[k], dy = py - D[k + 1], dz = pz - D[k + 2], du = dx * ux + dy * uy + dz * uz, dv = dx * vx + dy * vy + dz * vz;
            let s = Math.max(0, (vv * du - uv * dv) / den), q = Math.max(0, (uu * dv - uv * du) / den); const all = s + q; if (all > 1) { s /= all; q /= all; }
            const f = (dx - s * ux - q * vx) ** 2 + (dy - s * uy - q * vy) ** 2 + (dz - s * uz - q * vz) ** 2; if (f < far) { far = f; reach = Math.sqrt(f); best = L[e]; b1 = s; b2 = q; }
        }
        if (best >= 0) { const t = T[best]; foot[3 * v] = F[t]; foot[3 * v + 1] = F[t + 1]; foot[3 * v + 2] = F[t + 2]; bary[3 * v] = 1 - b1 - b2; bary[3 * v + 1] = b1; bary[3 * v + 2] = b2; }
    }
    const feet = { by, foot, bary }; FEET.set(g, feet);
    return feet;
}
