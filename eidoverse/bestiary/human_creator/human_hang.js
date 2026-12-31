const D = Math.PI / 180, clamp = (x, a, b) => (x < a ? a : x > b ? b : x), cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const HANG = { OUT: 4.5, PHI: -5, STEP: 0.75, PSI: 17, UA: [-12, 0, 12], PS: [10, 17, 26], ROLL: 12, GAP: 0.006, PRESS: 0.010, MOST: 16 };

export const DRESSED = { deg: [0, 3, 3.5, 4.5], more: [0, 2.5, 2.5, 2.5], lean: [-2.5, -2, -2, 8], turn: [70, 28, 23, 8], roll: [12, 12, 32 / 3, 8], off: [-9, 1, 4 / 3, 4], most: [32, 27, 30, 22], bent: [0, 0.15, 0.3, 0.5], flankMost: [9, 9, 9, 5], HERS: { bent: [0, 0.15, 0.3, 0.3], flankMost: [9, 9, 9, 3] } };
export function dressedBy(deg, o = {}, sex = null) { const L = DRESSED.deg, j = deg > L[2] ? 2 : deg > L[1] ? 1 : 0, f = clamp((deg - L[j]) / (L[j + 1] - L[j]), 0, 1); for (const k of ['more', 'lean', 'turn', 'roll', 'off', 'most', 'bent', 'flankMost']) { const T = (sex === 'F' && DRESSED.HERS[k]) || DRESSED[k]; o[k] = T[j] + (T[j + 1] - T[j]) * f; } return o; }

export const PLAIN = { at: [12, 11.4, 8.9, 10.9, 9.1, 4.6, 5.6, 5.9, 0.4], per: 0.0086 };

const parts = new WeakMap();
function partsOf(mesh) {
    const { skinIndex: I, skinWeight: W } = mesh.geometry.attributes, key = I.array ?? I; if (parts.has(key)) return parts.get(key);
    const B = mesh.skeleton.bones, no = new Map(B.map((b, i) => [b, i])), under = (n) => { const s = new Set(); B.find((b) => b.name === n)?.traverse((o) => { if (no.has(o)) s.add(no.get(o)); }); return s; }, arm = under('clavicle_L'), low = under('lowerarm_L'), th = under('thumb_01_L'), n = I.count, part = new Uint8Array(n), thumb = new Float32Array(n);
    for (let i = 0; i < n; i++) { let a = 0, l = 0, t = 0, all = 0; for (let c = 0; c < 4; c++) { const w = W.getComponent(i, c), j = I.getComponent(i, c); all += w; if (arm.has(j)) a += w; if (low.has(j)) l += w; if (th.has(j)) t += w; } all ||= 1; part[i] = l > 0.5 * all ? 3 : a > 0.95 * all ? 2 : a < 0.05 * all ? 1 : 0; thumb[i] = t / all; }
    const r = { part, thumb }; parts.set(key, r); return r;
}

export function* laid(THREE, body, due) {
    const B = body.skeleton.bones, inv = body.skeleton.boneInverses, m = new THREE.Matrix4(), at = (n) => { const j = B.findIndex((b) => b.name === n); if (j < 0) return null; const e = m.copy(inv[j]).invert().elements; return [e[12], e[13], e[14]]; };
    const S = at('upperarm_L'), E = at('lowerarm_L'), H = at('hand_L'), K = at('middle_01_L'); if (!S || !E || !H) return null; const Lu = Math.hypot(E[0] - S[0], E[1] - S[1], E[2] - S[2]), kn = K ? K[0] - H[0] : 0.085, u1 = kn / 0.088, Lh = H[0] + kn - E[0], P = body.geometry.attributes.position.array, I = body.geometry.index.array; if (due()) yield; const { part, thumb } = partsOf(body); if (due()) yield;

    const C = 0.01, top = S[1] - 0.5 * Lu, y0 = top - 0.80, z0 = S[2] - 0.18, ny = 80, nz = 44, X = new Float32Array(ny * nz).fill(-1);
    for (let t = 0; t < I.length; t += 3) {
        if (!(t & 2047) && due()) yield; const i0 = I[t], i1 = I[t + 1], i2 = I[t + 2]; if (part[i0] !== 1 || part[i1] !== 1 || part[i2] !== 1) continue; const a = 3 * i0, b = 3 * i1, c = 3 * i2; if (P[a] < 0) continue; const ya = P[a + 1], yb = P[b + 1], yc = P[c + 1], hi = Math.max(ya, yb, yc), lo = Math.min(ya, yb, yc); if (hi < y0 || lo > top) continue;
        const za = P[a + 2], zb = P[b + 2], zc = P[c + 2], d = (yb - ya) * (zc - za) - (yc - ya) * (zb - za); if (Math.abs(d) < 1e-9) continue;
        for (let i = Math.max(0, Math.floor((lo - y0) / C)), n = Math.min(ny - 1, Math.floor((hi - y0) / C)); i <= n; i++) for (let k = Math.max(0, Math.floor((Math.min(za, zb, zc) - z0) / C)), q = Math.min(nz - 1, Math.floor((Math.max(za, zb, zc) - z0) / C)); k <= q; k++) {
            const y = y0 + (i + 0.5) * C, z = z0 + (k + 0.5) * C, u = ((y - ya) * (zc - za) - (yc - ya) * (z - za)) / d, v = ((yb - ya) * (z - za) - (y - ya) * (zb - za)) / d; if (u < -0.1 || v < -0.1 || u + v > 1.1) continue; const x = P[a] + u * (P[b] - P[a]) + v * (P[c] - P[a]); if (x > X[i * nz + k]) X[i * nz + k] = x;
        }
    }

    const low = [], up = []; if (due()) yield;
    for (let i = 0; i < part.length; i += 2) {
        if (part[i] === 2) { const a = P[3 * i] - S[0]; if (a > 0.5 * Lu) up.push(a, P[3 * i + 1] - S[1], P[3 * i + 2] - S[2]); continue; } if (part[i] !== 3) continue;
        let x = P[3 * i] - E[0], y = P[3 * i + 1] - E[1], z = P[3 * i + 2] - E[2]; const a = P[3 * i] - H[0], b = P[3 * i + 1] - H[1], g = P[3 * i + 2] - H[2], t = Math.max(0, (a - kn) / u1 - 0.35 * Math.min(g, 0) / u1 - 0.07 * Math.max(g, 0) / u1), f = 0.85 * clamp((-g / u1 - 0.010) / 0.005, 0, 1) + 1.2 * clamp((-g / u1 - 0.034) / 0.006, 0, 1), side = clamp((g / u1 - 0.008) / 0.020, 0, 1) - clamp((-g / u1 - 0.030) / 0.015, 0, 1), q = thumb[i] * Math.hypot(b + 0.004 * u1, g - 0.028 * u1);
        if (t > 0) { x -= 4.64 * t * t * (1 + 0.36 * f * f) * u1; y -= ((0.267 * t + 5.19 * t * t) * (1 + 0.27 * f) + 0.006) * u1; z -= 0.42 * t * side * u1; } if (q > 0) { x += 0.34 * q; y += 0.17 * q; z -= 0.30 * q; } low.push(x, y, z);
    }
    const LOW = Float32Array.from(low), UP = Float32Array.from(up), cr = Math.cos(HANG.ROLL * D), sr = Math.sin(HANG.ROLL * D), way = (out, fwd) => { const v = [Math.tan(out * D), -1, Math.tan(fwd * D)], l = Math.hypot(...v); return v.map((c) => c / l); };
    const slack = (s, ua, psi) => {
        const u = way(HANG.OUT + s, ua), f = way(HANG.PHI + HANG.STEP * s, psi), c = u[0] * f[0] + u[1] * f[1] + u[2] * f[2], z = f.map((v, i) => v - c * u[i]), l = Math.hypot(...z), front = l > 0.02 ? z.map((v) => v / l) : [0, 0, 1], yu = cross(front, u), wu = cross(u, yu), w0 = cross(f, yu), yl = yu.map((v, i) => v * cr + w0[i] * sr), wl = w0.map((v, i) => v * cr - yu[i] * sr), e = [S[0] + Lu * u[0], S[1] + Lu * u[1], S[2] + Lu * u[2]]; let least = 1;
        const ask = (Q, o, a_, b_, g_, gap) => { const ox = o[0], oy = (o[1] - y0) / C - 0.5, oz = (o[2] - z0) / C - 0.5, ax = a_[0], ay = a_[1] / C, az = a_[2] / C, bx = b_[0], by = b_[1] / C, bz = b_[2] / C, gx = g_[0], gy = g_[1] / C, gz = g_[2] / C;
            for (let n = 0; n < Q.length; n += 3) { const a = Q[n], b = Q[n + 1], g = Q[n + 2], Y = oy + a * ay + b * by + g * gy, i = Math.floor(Y); if (i < 0 || i >= ny - 1) continue; const Z = oz + a * az + b * bz + g * gz, k = Math.floor(Z); if (k < 0 || k >= nz - 1) continue; const p = i * nz + k, x0 = X[p], x1 = X[p + 1], x2 = X[p + nz], x3 = X[p + nz + 1]; if (x0 < 0 || x1 < 0 || x2 < 0 || x3 < 0) continue;
                const h = Z - k, v = Y - i, r = ox + a * ax + b * bx + g * gx - (x0 + (x1 - x0) * h) * (1 - v) - (x2 + (x3 - x2) * h) * v - gap; if (r < least) least = r; } };
        ask(UP, S, u, yu, wu, -HANG.PRESS); ask(LOW, e, f, yl, wl, HANG.GAP); return least;
    };
    return { slack, Lu, Lh };
}

export function* hangSteps(THREE, body, due = () => false) {
    const A = yield* laid(THREE, body, due); if (!A) return null; const at = [];
    for (const ua of HANG.UA) for (const ps of HANG.PS) { let lo = 0, hi = HANG.MOST; const clear = (s) => A.slack(s, ua, ps - 0.5) >= 0; if (due()) yield; if (clear(0)) { at.push(0); continue; } for (let i = 0; i < 8; i++) { if (due()) yield; const mid = 0.5 * (lo + hi); if (clear(mid)) hi = mid; else lo = mid; } at.push(hi); }
    return { at, per: (A.Lu + HANG.STEP * A.Lh) * D };
}
const span = (list, x) => { let j = 0; while (j < list.length - 2 && x > list[j + 1]) j++; return [j, clamp((x - list[j]) / (list[j + 1] - list[j]), 0, 1)]; };

export function hangAt(h, ua, psi, aside = 0) { const [a, p] = span(HANG.UA, ua), [b, q] = span(HANG.PS, psi), T = h.at, n = HANG.PS.length; return clamp((T[a * n + b] * (1 - q) + T[a * n + b + 1] * q) * (1 - p) + (T[(a + 1) * n + b] * (1 - q) + T[(a + 1) * n + b + 1] * q) * p + aside / h.per, 0, HANG.MOST + 4); }
