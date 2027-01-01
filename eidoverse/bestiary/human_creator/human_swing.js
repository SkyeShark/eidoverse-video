const TURN = 2 * Math.PI, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); }, near = (a) => a - TURN * Math.round(a / TURN);

const CLOTH = { f: 0.85, z: 0.45, wind: 1.4, turn: 0.5, hips: 0.30, waist: 0.135, flare: [0.135, 0.30, 0.45], lim: [0.11, 0.18], turned: [0.6, 0.873], push: 10, pace: 1.5, run: [1.9, 3.0] };

export function spring(x, v, g0, g1, push, w, z, dt, out) {
    const r = (g1 - g0) / dt, lean = push / (w * w) - (2 * z * r) / w, d = x - g0 - lean, e = v - r, k = Math.exp(-z * w * dt), wd = w * Math.sqrt(1 - z * z), c = Math.cos(wd * dt), s = Math.sin(wd * dt), q = (e + z * w * d) / wd, a = k * (d * c + q * s);
    out[0] = g1 + lean + a; out[1] = r + k * wd * (q * c - d * s) - z * w * a; return out;
}

const give = (x, [knee, most]) => (x <= knee ? 1 : (knee + (most - knee) * Math.tanh((x - knee) / (most - knee))) / x);

export const LEGS = [['thigh_', 'calf_', 0.16], ['thigh_', 'calf_', 0.60], ['calf_', 'foot_', 0.03], ['calf_', 'foot_', 0.30], ['calf_', 'foot_', 0.88]];
const A = 48, B = 12, AB = A * B, FINE = [72, 12], LIFT = { air: 0.008, side: [0.2, 0.8], same: [0.25, 0.45], leans: [0.35, 0.6], under: [-0.69, -0.62], over: [0.5, 0.9], heel: 0.1, middle: [0.9, 1.1], stands: [0.012, 0.03], around: 3, along: 2, wide: 1, high: 1, beside: 0.8, below: 0.1, above: 0.6, even: 4, blur: 2, again: 2, steep: 0.8, turn: 0.5, flat: 0.6, used: 0.06, hides: 0.004, rounds: 3, sits: [0.1, 0.5], lap: [0.2, 0.5], lies: 0.005, ground: 0.004 };
const field = (k) => new Float64Array(k * AB), ring = (a) => (a < 0 ? a + A : a >= A ? a - A : a), round1 = (x) => ((x % 1) + 1) % 1;

function even(D, k, times, E) {
    for (let t = 0; t < times; t++) {
        for (let b = 0; b < B; b++) for (let a = 0; a < A; a++) { const i = k * (b * A + a), l = k * (b * A + ring(a - 1)), r = k * (b * A + ring(a + 1)); for (let c = 0; c < k; c++) E[i + c] = 0.5 * D[i + c] + 0.25 * (D[l + c] + D[r + c]); }
        for (let b = 0; b < B; b++) { const u = (b ? b - 1 : 0) * A, d = (b < B - 1 ? b + 1 : b) * A; for (let a = 0; a < A; a++) { const i = k * (b * A + a), l = k * (u + a), r = k * (d + a); for (let c = 0; c < k; c++) D[i + c] = 0.5 * E[i + c] + 0.25 * (E[l + c] + E[r + c]); } }
    }
}

class Net {
    constructor({ n, down, pos0, pit, morph, own: { hangs: { knots, round, middle } } }) {
        const phi = new Float64Array(n), rho = new Float64Array(n), outer = [], innermost = (w, h) => { const at = new Int32Array(w * h).fill(-1); for (const i of outer) { const c = Math.min(h - 1, Math.floor(down[i] * h)) * w + Math.min(w - 1, Math.floor(round1(phi[i] / TURN) * w)); if (at[c] < 0 || rho[i] < rho[at[c]]) at[c] = i; } return at; };
        for (let i = 0; i < n; i++) { const x = pos0[3 * i] - middle[0], z = pos0[3 * i + 2] - middle[2]; phi[i] = Math.atan2(x, z); rho[i] = Math.hypot(x, z); if (pit.getW(i) <= 0.5) outer.push(i); }
        this.wide = new Float64Array(B); for (let b = 0; b < B; b++) { let s = 0, m = 0; for (const i of outer) if (Math.abs(down[i] - (b + 0.5) / B) < 0.06) { s += rho[i]; m++; } this.wide[b] = ((s / Math.max(1, m)) * TURN) / A; }
        const net = innermost(A, B), long = 0.78; for (let c = 0; c < AB; c++) if (net[c] < 0) { const b = (c / A) | 0, p = (((c % A) + 0.5) / A) * TURN; let d = Infinity; for (const i of outer) { const u = near(phi[i] - p) * ((this.wide[b] * A) / TURN), v = (down[i] - (b + 0.5) / B) * long, e = u * u + v * v; if (e < d) { d = e; net[c] = i; } } }
        const fine = innermost(...FINE).filter((i) => i >= 0), edge = new Int32Array(FINE[0]).fill(-1); for (const i of outer) { const a = Math.min(FINE[0] - 1, Math.floor(round1(phi[i] / TURN) * FINE[0])); if (edge[a] < 0 || down[i] >= down[edge[a]]) edge[a] = i; }
        const has = new Set(fine), at = (this.at = Int32Array.from([...net, ...fine, ...edge.filter((i) => i >= 0 && !has.has(i))])), N = (this.n = at.length); this.sin = new Float64Array(N); this.cos = new Float64Array(N); this.l = new Float64Array(N); this.cell = new Uint16Array(N); this.w = new Float64Array(3 * N); this.k = new Uint8Array(N); this.c = new Uint16Array(2 * N); this.f = new Float64Array(N);
        for (let j = 0; j < N; j++) {
            const i = at[j], l = down[i], x = round1(phi[i] / TURN), q = clamp(l / knots[0]), y = x * round, a = Math.floor(y) % round; let k = 0; while (k < knots.length - 2 && l >= knots[k + 1]) k++; const t = clamp((l - knots[k]) / (knots[k + 1] - knots[k]));
            this.sin[j] = Math.sin(phi[i]); this.cos[j] = Math.cos(phi[i]); this.l[j] = j < AB ? (((j / A) | 0) + 0.5) / B : l; this.cell[j] = j < AB ? j : Math.min(B - 1, Math.floor(l * B)) * A + Math.min(A - 1, Math.floor(x * A)); this.k[j] = k; this.w[3 * j] = 1 - q; this.w[3 * j + 1] = q * (1 - t); this.w[3 * j + 2] = q * t; this.c[2 * j] = a; this.c[2 * j + 1] = (a + 1) % round; this.f[j] = y - Math.floor(y);
        }
        this.shapes = (morph.position ?? []).map((a) => { const o = new Float32Array(3 * N); for (let j = 0; j < N; j++) { o[3 * j] = a.getX(at[j]); o[3 * j + 1] = a.getY(at[j]); o[3 * j + 2] = a.getZ(at[j]); } return o; });

        this.rows = knots.map((l) => { const r = clamp(l * B - 0.5, 0, B - 1), b = Math.min(Math.floor(r), B - 2); return [b, r - b]; }); this.cols = Array.from({ length: round }, (_, c) => { const x = (c * A) / round - 0.5, a = Math.floor(x); return [ring(a), ring(a + 1), x - a]; }); this.round = round; this.joints = knots.length * round;
    }
    take(D, out) { const { rows, cols, round } = this; for (let r = 0; r < rows.length; r++) { const [b, f] = rows[r]; for (let c = 0; c < round; c++) { const [a0, a1, g] = cols[c], p = 3 * (b * A + a0), q = 3 * (b * A + a1), o = 3 * (r * round + c); for (let k = 0; k < 3; k++) out[o + k] = (D[p + k] * (1 - g) + D[q + k] * g) * (1 - f) + (D[p + 3 * A + k] * (1 - g) + D[q + 3 * A + k] * g) * f; } } }
    slope(p, out) { const R = this.rows.length, n = this.round; for (let r = 0; r < R; r++) for (let c = 0; c < n; c++) { const o = 3 * (r * n + c), l = 3 * (r * n + ((c + n - 1) % n)), e = 3 * (r * n + ((c + 1) % n)), u = 3 * (Math.max(0, r - 1) * n + c), d = 3 * (Math.min(R - 1, r + 1) * n + c), ax = p[e] - p[l], ay = p[e + 1] - p[l + 1], az = p[e + 2] - p[l + 2], bx = p[d] - p[u], by = p[d + 1] - p[u + 1], bz = p[d + 2] - p[u + 2], x = by * az - bz * ay, y = bz * ax - bx * az, z = bx * ay - by * ax, h = Math.hypot(x, y, z) || 1; out[o] = x / h; out[o + 1] = y / h; out[o + 2] = z / h; } }
}

export class Lift {
    constructor(cut) {
        const net = (this.net = cut.round ??= new Net(cut)), J = net.joints, N = net.n; this.long = cut.own.hangs.long; this.hip = 0.28; this.rounds = LIFT.rounds; this.C = new Float64Array(40); this.body = new Float64Array(80); this.seen = null;
        Object.assign(this, { X: new Float64Array(3 * N), Z: new Float64Array(3 * N), P: new Float64Array(3 * N), own: new Float64Array(2 * N), Q: field(3), T: field(3), up: field(1), H: field(2), far: field(1), v: field(1), core: field(1), N: field(1), V: field(1), n: field(1), s: field(1), D: field(3), U: field(3), R: field(3), flare: field(1), g: field(1), nrm: field(3), x: field(1), w: field(1), E: new Float64Array(3 * J), q: new Float64Array(3 * J), n0: new Float64Array(3 * J), n1: new Float64Array(3 * J), q1: new Float64Array(3 * J), M: new Float64Array(16 * J) });
    }

    asks(X, from, to, air, far, v, core, H, only = null) {
        const S = this.body, { own, up, C, net: { l, cell } } = this, size = +this.size, sits = +this.sits, mx = (C[0] + C[20]) / 2, mz = (C[2] + C[22]) / 2, { side: [s0, s1], same: [m0, m1], leans: [k0, k1], under: [u0, u1], over: [o0, o1], middle: [c0, c1] } = LIFT, ks = 1 / (s1 - s0), km = 1 / (m1 - m0), kk = 1 / (k1 - k0), ku = 1 / (u1 - u0), ko = 1 / (o1 - o0), kc = 1 / (c1 - c0), k2 = k0 * k0; if (far) { far.fill(0); v.fill(0); } if (core) core.fill(0);
        for (let j = from, p = 0; j < to; j++, p += 3) {
            const i = cell[j]; if (only !== null && !(only[i] > 0.02)) continue; const x = X[p], y = X[p + 1], z = X[p + 2], long = l[j] * size; let nx = x - mx, nz = z - mz; const nl = Math.sqrt(nx * nx + nz * nz) || 1; nx /= nl; nz /= nl; const ox = own[2 * j], oz = own[2 * j + 1]; let m = (ox * nx + oz * nz - s0) * ks; m = m <= 0 ? 0 : m >= 1 ? 1 : m * m * (3 - 2 * m);
            let Lx = ox + (nx - ox) * m, Lz = oz + (nz - oz) * m; if (H !== null) { H[2 * i] = Lx; H[2 * i + 1] = Lz; } const ol = Math.sqrt(Lx * Lx + up[i] * up[i] + Lz * Lz) || 1, Ly = up[i] / ol; Lx /= ol; Lz /= ol; let lies = (Ly - u0) * ku; if (lies <= 0) continue; lies = lies >= 1 ? 1 : lies * lies * (3 - 2 * lies); let laps = (Ly - 0.15) / 0.3; laps = laps <= 0 ? 0 : laps >= 1 ? sits : laps * laps * (3 - 2 * laps) * sits;
            for (let q = 0; q < 80; q += 10) {

                const L = S[q + 6], d0 = S[q + 9]; if (long < d0 - m1 || long > d0 + L + m1) continue; const ex = S[q + 3], ey = S[q + 4], ez = S[q + 5]; let Ox = Lx, Oy = Ly, Oz = Lz, c = Ox * ex + Oy * ey + Oz * ez;
                if (c > o0 && (laps > 0 || q % 40 > 10)) { let t = (c - o0) * ko; t = t >= 1 ? 1 : t * t * (3 - 2 * t); Oy += q % 40 > 10 ? t : t * laps; const h = Math.sqrt(Ox * Ox + Oy * Oy + Oz * Oz); Ox /= h; Oy /= h; Oz /= h; c = Ox * ex + Oy * ey + Oz * ez; }
                const gx = x - S[q], gy = y - S[q + 1], gz = z - S[q + 2], s = gx * ex + gy * ey + gz * ez, px = gx - ex * s, py = gy - ey * s, pz = gz - ez * s, along = px * Ox + py * Oy + pz * Oz, ra = S[q + 7], rd = S[q + 8]; if (along >= (rd > 0 ? ra + rd : ra)) continue;
                const w2 = 1 - c * c; if (w2 <= k2) continue; const wl = Math.sqrt(w2), d = along / wl, rest = px * px + py * py + pz * pz - d * d, lat = rest > 0 ? rest : 0, k = Math.sqrt((1 + wl) / 2), e = c / (2 * k); let t = 0, f = 0, u = 0;
                for (let n = 0; n < 2; n++) { const w = s + t * e; f = w < 0 ? 0 : w > L ? L : w; const r = ra + (rd * f) / L; u = Math.sqrt(lat + (w - f) * (w - f)) / r; t = (r * (u < 0.7071 ? Math.sqrt(1 - u * u) : 1.4142 - u) - d) / k; if (!(t > 0)) t = 0; }
                if (!(t > 0)) continue; let a = (wl - k0) * kk, b = Math.abs(long - d0 - f), h = t + air; a = a >= 1 ? 1 : a * a * (3 - 2 * a); b = (b - m0) * km; b = b <= 0 ? 0 : b >= 1 ? 1 : b * b * (3 - 2 * b); h *= a * lies * (1 - b);
                if (core !== null) { let g = (u - c0) * kc; g = g <= 0 ? 0 : g >= 1 ? 1 : g * g * (3 - 2 * g); g = h * (1 - g); if (g > core[i]) core[i] = g; } if (far !== null && h > far[i]) { far[i] = h; v[i] = ((Oy - ey * c) / wl) * k + ey * e; }
            }
        }
    }

    tent(N, V, hd, size) {
        const o = LIFT, { flare, net: { wide } } = this; for (let b = 0; b < B; b++) { const k = b * A, h = o.beside * wide[b] * size; for (let st = 1; st > -2; st -= 2) for (let t = 0; t < 2 * A; t++) { const q = st > 0 ? t % A : A - 1 - (t % A), p = k + ring(q - st), x = N[p] - h; if (x > N[k + q]) { N[k + q] = x; V[k + q] = V[p]; } } }
        for (let i = A; i < AB; i++) { const x = N[i - A] - o.below * hd - flare[i]; if (x > N[i]) { N[i] = x; V[i] = V[i - A]; } } for (let i = AB - A - 1; i >= 0; i--) { const x = N[i + A] - o.above * hd; if (x > N[i]) { N[i] = x; V[i] = V[i + A]; } }
    }

    grow(N, V, kx, ky) { if (kx) this.most(N, V, kx, 0); if (ky) this.most(N, V, 0, ky); }
    most(N, V, kx, ky) {
        const { n, s } = this; n.set(N); if (V) s.set(V); for (let b = 0; b < B; b++) for (let a = 0; a < A; a++) { const i = b * A + a; let top = N[i], j = -1; for (let t = -kx; t <= kx; t++) { const k = b * A + ring(a + t); if (n[k] > top) { top = n[k]; j = k; } } for (let t = -ky; t <= ky; t++) { if (b + t < 0 || b + t >= B) continue; const k = i + t * A; if (n[k] > top) { top = n[k]; j = k; } } if (j >= 0) { N[i] = top; if (V) V[i] = s[j]; } }
    }

    step(pos, seen, inf, belt, K, heading, size, share, still, floor) {
        const o = LIFT, { net, X, Z, P, Q, T, own, up, H, far, v, core, N, V, D, flare, g, C, body: S, M } = this, m = net.n; this.size = this.long * size; if (this.seen !== seen) { this.seen = seen; for (let j = 0; j < m; j++) for (let k = 0; k < 3; k++) X[3 * j + k] = pos[3 * net.at[j] + k]; }
        for (let l = 0; l < 2; l++) { let down = this.hip * size; for (let q = 0; q < 4; q++) { const a = 4 * (5 * l + q), b = a + 4, x = C[b] - C[a], y = C[b + 1] - C[a + 1], z = C[b + 2] - C[a + 2], L = Math.hypot(x, y, z) || 1e-6, s = 10 * (4 * l + q); S[s] = C[a]; S[s + 1] = C[a + 1]; S[s + 2] = C[a + 2]; S[s + 3] = x / L; S[s + 4] = y / L; S[s + 5] = z / L; S[s + 6] = L + (q === 3 ? o.heel * size : 0); S[s + 7] = C[a + 3]; S[s + 8] = C[b + 3] - C[a + 3]; S[s + 9] = down; down += L; } }

        Z.set(X); for (let j = 0; j < net.shapes.length; j++) { const a = inf[j]; if (a > 1e-3 || a < -1e-3) { const F = net.shapes[j]; for (let i = 0; i < 3 * m; i++) Z[i] += a * F[i]; } } this.carry(belt, K, null, 0, m); const hs = Math.sin(heading), hc = Math.cos(heading); for (let j = 0; j < m; j++) { own[2 * j] = net.sin[j] * hc + net.cos[j] * hs; own[2 * j + 1] = net.cos[j] * hc - net.sin[j] * hs; }
        for (let i = 0; i < 3 * AB; i++) Q[i] = P[i]; even(Q, 3, o.even, T);
        for (let b = 0; b < B; b++) for (let a = 0; a < A; a++) { const i = b * A + a, l = 3 * (b * A + ring(a - 1)), r = 3 * (b * A + ring(a + 1)), u = 3 * ((b ? b - 1 : 0) * A + a), d = 3 * ((b < B - 1 ? b + 1 : b) * A + a), ax = Q[r] - Q[l], ay = Q[r + 1] - Q[l + 1], az = Q[r + 2] - Q[l + 2], bx = Q[d] - Q[u], by = Q[d + 1] - Q[u + 1], bz = Q[d + 2] - Q[u + 2], x = by * az - bz * ay, y = bz * ax - bx * az, z = bx * ay - by * ax; const h = Math.sqrt(x * x + y * y + z * z) || 1; this.nrm[3 * i] = x / h; up[i] = this.nrm[3 * i + 1] = y / h; this.nrm[3 * i + 2] = z / h; }
        const sits = (this.sits = smooth(o.sits[0], o.sits[1], still));

        const mine = P.subarray(3 * AB); this.asks(mine, AB, m, 0, null, null, core, null); let most = 0; for (let i = 0; i < AB; i++) { g[i] = smooth(o.stands[0] * size, o.stands[1] * size, core[i]); if (g[i] > most) most = g[i]; } const hd = this.size / B, ground = floor + o.ground * size; let low = false; for (let j = AB; j < m; j++) if (P[3 * j + 1] < ground - 0.001) { low = true; break; } if (!(most > 0) && !(sits > 0) && !low) return false;
        if (most > 0) { this.grow(g, null, o.around, o.along); even(g, 1, o.blur, this.n); }

        this.asks(Q, 0, AB, o.air * size, far, v, null, H); for (let i = 0; i < AB; i++) { N[i] = far[i] * g[i]; V[i] = clamp(v[i], -o.steep, o.steep); }
        for (let t = 0; t < 3; t++) for (let b = 0; b < B; b++) { const u = this.n; for (let a = 0; a < A; a++) for (let c = 0; c < 2; c++) u[2 * a + c] = H[2 * (b * A + a) + c] + 0.5 * (H[2 * (b * A + ring(a - 1)) + c] + H[2 * (b * A + ring(a + 1)) + c]); for (let a = 0; a < 2 * A; a++) H[2 * b * A + a] = u[a]; } for (let i = 0; i < AB; i++) { const h = Math.hypot(H[2 * i], H[2 * i + 1]) || 1; H[2 * i] /= h; H[2 * i + 1] /= h; }
        for (let i = A; i < AB; i++) flare[i] = clamp((Q[3 * i] - Q[3 * (i - A)]) * H[2 * i] + (Q[3 * i + 2] - Q[3 * (i - A) + 2]) * H[2 * i + 1], 0, 1.2 * hd);
        if (most > 0) this.spread(hd, size); else D.fill(0); if (sits > 0) this.settle(sits, size); const { E, q, q1 } = this; net.take(D, E); net.take(Q, q); for (let i = 0; i < E.length; i++) q1[i] = q[i] + E[i]; net.slope(q, this.n0); net.slope(q1, this.n1); for (let j = 0; j < net.joints; j++) this.joint(K[(j / net.round) | 0], j, share, size);

        for (let t = 0; t < this.rounds && most > 0; t++) {
            this.carry(belt, K, M, AB, m, g); this.asks(mine, AB, m, 0, far, v, null, null, g); let left = 0; for (let i = 0; i < AB; i++) { N[i] = Math.max(0, far[i] - o.hides * size); V[i] = clamp(v[i], -o.steep, o.steep); if (N[i] > left) left = N[i]; } if (!(left > (t ? 0.008 : 0) * size)) break;
            this.spread(hd, size); net.take(D, E); for (let j = 0; j < net.joints; j++) for (let k = 0; k < 3; k++) M[16 * j + 12 + k] += E[3 * j + k] * share; }

        if (low || still > 0.05) for (let t = 0; t < 3; t++) { this.carry(belt, K, M, AB, m); let deep = 0; N.fill(0); for (let j = AB; j < m; j++) { const d = ground - P[3 * j + 1]; if (d > N[net.cell[j]]) { N[net.cell[j]] = d; if (d > deep) deep = d; } } if (!(deep > 0.0005)) break; this.grow(N, null, 1, 1); even(N, 1, 1, this.n); D.fill(0); for (let i = 0; i < AB; i++) D[3 * i + 1] = N[i]; net.take(D, E); for (let j = 0; j < net.joints; j++) M[16 * j + 13] += E[3 * j + 1]; }
        return true;
    }

    settle(sits, size) {
        const o = LIFT, { Q, D, up, nrm, x, w, n, body: S } = this; for (let i = 0; i < AB; i++) {
            let g = Infinity, h = 0; if (up[i] > o.lap[0]) for (let q = 0; q < 60; q += q % 40 ? 30 : 10) { const L = S[q + 6], a = Q[3 * i] - S[q], b = Q[3 * i + 1] - S[q + 1], c = Q[3 * i + 2] - S[q + 2], s = a * S[q + 3] + b * S[q + 4] + c * S[q + 5], f = clamp(s, 0, L), v0 = a - S[q + 3] * f, v1 = b - S[q + 4] * f, v2 = c - S[q + 5] * f, l = Math.sqrt(v0 * v0 + v1 * v1 + v2 * v2) || 1e-6, t = l - S[q + 7] - (S[q + 8] * f) / L; if (t < g) { g = t; h = smooth(0.35, 0.7, v1 / l) * (1 - smooth(0.02, 0.08, Math.abs(s - f))); } }
            w[i] = h * smooth(o.lap[0], o.lap[1], up[i]); x[i] = w[i] ? clamp(g - o.lies * size, 0, 0.12 * size) * w[i] : 0;
        }
        even(x, 1, 2, n); even(w, 1, 2, n); for (let i = 0; i < AB; i++) { const t = (x[i] / Math.max(0.05, w[i])) * smooth(0.02, 0.4, w[i]) * sits; for (let k = 0; k < 3; k++) D[3 * i + k] -= nrm[3 * i + k] * t; }
    }

    carry(belt, K, M, from, to, only = null) {
        const { Z, P, net: { w, k: kn, c: cs, f, round, cell } } = this;
        for (let j = from, p = 3 * from; j < to; j++, p += 3) {
            if (only && !(only[cell[j]] > 0.02)) continue; const x = Z[p], y = Z[p + 1], z = Z[p + 2], r = kn[j], w0 = w[p]; let a = 0, b = 0, d = 0;
            if (w0) { a = w0 * (belt[0] * x + belt[4] * y + belt[8] * z + belt[12]); b = w0 * (belt[1] * x + belt[5] * y + belt[9] * z + belt[13]); d = w0 * (belt[2] * x + belt[6] * y + belt[10] * z + belt[14]); }
            for (let t = 0; t < 2; t++) {
                const u = w[p + 1 + t]; if (!u) continue; if (!M) { const e = K[r + t]; a += u * (e[0] * x + e[4] * y + e[8] * z + e[12]); b += u * (e[1] * x + e[5] * y + e[9] * z + e[13]); d += u * (e[2] * x + e[6] * y + e[10] * z + e[14]); continue; }
                for (let h = 0; h < 2; h++) { const g = u * (h ? f[j] : 1 - f[j]), o = 16 * ((r + t) * round + cs[2 * j + h]); a += g * (M[o] * x + M[o + 4] * y + M[o + 8] * z + M[o + 12]); b += g * (M[o + 1] * x + M[o + 5] * y + M[o + 9] * z + M[o + 13]); d += g * (M[o + 2] * x + M[o + 6] * y + M[o + 10] * z + M[o + 14]); }
            }
            P[p] = a; P[p + 1] = b; P[p + 2] = d;
        }
    }

    spread(hd, size) {
        const o = LIFT, { N, V, D, U, R, T, H, n, s } = this, out = (n, a, E) => { for (let i = 0; i < AB; i++) { const y = a[i], h = Math.sqrt(1 - y * y), m = n ? n[i] : 1; E[3 * i] = m * h * H[2 * i]; E[3 * i + 1] = m * y; E[3 * i + 2] = m * h * H[2 * i + 1]; } };
        this.grow(N, V, o.wide, o.high); out(null, V, U); n.set(N); s.set(V); this.tent(n, s, hd, size); out(n, s, D); even(D, 3, o.blur, T);
        for (let t = 0; t < o.again; t++) { let any = false; for (let i = 0; i < AB; i++) { n[i] = N[i] > 0 ? Math.max(0, N[i] - (D[3 * i] * U[3 * i] + D[3 * i + 1] * U[3 * i + 1] + D[3 * i + 2] * U[3 * i + 2])) : 0; if (n[i] > 1e-4) any = true; s[i] = V[i]; } if (!any) break; this.tent(n, s, hd, size); out(n, s, R); even(R, 3, o.blur, T); for (let i = 0; i < 3 * AB; i++) D[i] += R[i]; }
    }

    joint(K, j, share, size) {
        const o = LIFT, { E, q, n0, n1, M } = this, i = 3 * j, m = 16 * j, ex = E[i] * share, ey = E[i + 1] * share, ez = E[i + 2] * share, x = n0[i], y = n0[i + 1], z = n0[i + 2]; let ax = y * n1[i + 2] - z * n1[i + 1], ay = z * n1[i] - x * n1[i + 2], az = x * n1[i + 1] - y * n1[i]; const sn = Math.hypot(ax, ay, az), an = Math.min(1, Math.atan2(sn, x * n1[i] + y * n1[i + 1] + z * n1[i + 2]) * o.turn) * share, c = Math.cos(an), s = Math.sin(an), t = 1 - c, h = sn || 1, f = o.flat * smooth(0, o.used * size, Math.hypot(ex, ey, ez)); ax /= h; ay /= h; az /= h;

        const r00 = c + ax * ax * t, r01 = ax * ay * t - az * s, r02 = ax * az * t + ay * s, r10 = ay * ax * t + az * s, r11 = c + ay * ay * t, r12 = ay * az * t - ax * s, r20 = az * ax * t - ay * s, r21 = az * ay * t + ax * s, r22 = c + az * az * t, u = f * (r00 * x + r01 * y + r02 * z), v = f * (r10 * x + r11 * y + r12 * z), w = f * (r20 * x + r21 * y + r22 * z), a00 = r00 - u * x, a01 = r01 - u * y, a02 = r02 - u * z, a10 = r10 - v * x, a11 = r11 - v * y, a12 = r12 - v * z, a20 = r20 - w * x, a21 = r21 - w * y, a22 = r22 - w * z;
        for (let k = 0; k < 16; k += 4) { const l = k === 12, p = K[k] - (l ? q[i] : 0), e = K[k + 1] - (l ? q[i + 1] : 0), g = K[k + 2] - (l ? q[i + 2] : 0); M[m + k] = a00 * p + a01 * e + a02 * g + (l ? q[i] + ex : 0); M[m + k + 1] = a10 * p + a11 * e + a12 * g + (l ? q[i + 1] + ey : 0); M[m + k + 2] = a20 * p + a21 * e + a22 * g + (l ? q[i + 2] + ez : 0); M[m + k + 3] = l ? 1 : 0; }
    }
}

const KNOWN = new WeakMap();
export function swingOf(h, body, file) { const B = body.skeleton, all = KNOWN.get(B) ?? KNOWN.set(B, new Map()).get(B); return all.get(file) ?? all.set(file, new Swing(h, body)).get(file); }

class Swing {
    constructor(h, body) { const M = globalThis.THREE.Matrix4; MP ??= new M(); MS ??= new M(); MB ??= new M(); Object.assign(this, { h, body, belt: null, knots: null, skeleton: null, last: -1, clock: null, x: [0, 0], v: [0, 0], r: [0, 0], c: [0, 0], g: 0, turned: 0, tv: 0, speed: 0, apart: 0, rate: 0, swing: [0, 0], lag: 0, upright: 1 }); }
    at(n) { return this.body.skeleton.bones.findIndex((b) => b.name === n); }

    wear(mesh, cut, from) {
        const T = globalThis.THREE, { own } = cut, B = this.body.skeleton, known = this.h._identity?.skeletons?.(), knows = (sk) => { if (known?.has(B)) known.set(sk, known.get(B)); return sk; };
        if (own.belt && !this.belt) {
            const j = this.at(own.belt.joint), b = (this.belt = new T.Bone()); b.name = 'belt'; this.trunk = j; B.bones[j].add(b); this.ride = own.belt; this.mid = own.belt.middle.slice();
            const bones = from.bones.slice(); bones[j] = b; this.skeleton = knows(new T.Skeleton(bones, from.boneInverses.slice()));
        }
        if (!this.belt) throw new Error(`[Bestiary] human: '${cut.kind}' hangs from a belt that nobody wears`);
        if (!own.hangs) { mesh.bind(this.skeleton, this.body.bindMatrix); this.top = mesh; return; }
        const H = (this.H = own.hangs), n = H.knots.length, p = (this.hip = this.at('pelvis')), hip = B.bones[p]; this.cloth = { ...CLOTH, ...H };
        const each = H.round ?? 1; this.K ??= H.knots.map(() => new Float64Array(16)); this.knots ??= H.knots.flatMap((_, r) => Array.from({ length: each }, (_, c) => { const b = new T.Bone(); b.name = `skirt_${r}_${c}`; b.matrixAutoUpdate = false; b.userData.of = [r, r * each + c]; hip.add(b); return b; }));

        this.short ??= new T.Skeleton([this.belt, ...this.knots], [B.boneInverses[this.trunk], ...this.knots.map(() => B.boneInverses[p])]); mesh.bind(this.short, this.body.bindMatrix); this.skirt = mesh; mesh.userData.swing = this; this.lift = each > 1 ? new Lift(cut) : null;
        this.legs = ['L', 'R'].map((s) => ['thigh_', 'calf_'].map((k) => B.bones[this.at(k + s)])); this.rest = cut.pos0; this.seen = -1; this.ring = []; this.hem = []; cut.down.forEach((l, i) => { if (l < 1e-6) this.ring.push(i); if (l > 0.999) this.hem.push(i); });
    }

    leave() { for (const b of [this.belt, ...(this.knots ?? [])]) b?.removeFromParent(); this.clock = null; }
    come() { const B = this.body.skeleton.bones; if (this.belt && !this.belt.parent) B[this.trunk].add(this.belt); for (const b of this.knots ?? []) if (!b.parent) B[this.hip].add(b); }

    static shares(cut) {
        const T = globalThis.THREE, { down, n, pos0, own: { hangs: { knots: K, round: R = 1, middle: m } } } = cut, J = new Uint32Array(4 * n), W = new Float32Array(4 * n);
        for (let i = 0; i < n; i++) {
            const l = down[i], o = 4 * i, x = R > 1 ? ((((Math.atan2(pos0[3 * i] - m[0], pos0[3 * i + 2] - m[2]) / TURN) % 1) + 1) % 1) * R : 0, c = Math.floor(x) % R, f = x - Math.floor(x), at = (r, a) => 1 + r * R + (a % R); let k = -1; while (k < K.length - 2 && l >= K[k + 1]) k++;
            const t = clamp(k < 0 ? l / K[0] : (l - K[k]) / (K[k + 1] - K[k])), put = (q, r, w) => { J[o + q] = at(r, c); W[o + q] = w * (1 - f); if (R > 1) { J[o + q + 1] = at(r, c + 1); W[o + q + 1] = w * f; } };
            if (k < 0) { W[o] = 1 - t; put(1, 0, t); } else { put(0, k, 1 - t); put(2, k + 1, t); }
        }
        return { skinIndex: new T.Uint32BufferAttribute(J, 4), skinWeight: new T.BufferAttribute(W, 4) };
    }

    rides() {
        const { ride: { by, rides, middle }, top, belt, body, trunk } = this, inf = top.morphTargetInfluences; let u = 0, a = 0, c = 0; for (let k = 0; k < rides.length; k++) { const w = inf[by + k]; if (w) { u += w * rides[k][0]; a += w * rides[k][1]; c += w * rides[k][2]; } }
        const e = body.skeleton.boneInverses[trunk].elements, x = this.mid[0] + e[12], y = this.mid[1] + e[13], z = this.mid[2] + e[14], l = Math.hypot(a, c), q = belt.quaternion; if (l > 1e-7) { const s = Math.sin(l / 2) / l; q.set(a * s, 0, c * s, Math.cos(l / 2)); } else q.set(0, 0, 0, 1);
        belt.position.set(-x, -y, -z).applyQuaternion(q); belt.position.x += x; belt.position.y += y + u; belt.position.z += z; belt.updateWorldMatrix(true, false);
    }

    middle() {
        const P = this.skirt.geometry.attributes.position; if (P.version === this.seen) return; this.seen = P.version; const A_ = P.array, R = this.rest, m = this.ride.middle, l = this.ring; let x = 0, y = 0, z = 0; for (const i of l) { x += A_[3 * i] - R[3 * i]; y += A_[3 * i + 1] - R[3 * i + 1]; z += A_[3 * i + 2] - R[3 * i + 2]; }
        this.mid[0] = m[0] + x / l.length; this.mid[1] = m[1] + y / l.length; this.mid[2] = m[2] + z / l.length; if (!this.lift) return;
        const high = (F) => { let a = 0, b = 0; for (const i of l) a += F[3 * i + 1]; for (const i of this.hem) b += F[3 * i + 1]; return a / l.length - b / this.hem.length; }; this.lift.long = (this.H.long * high(A_)) / high(R); this.fits = null;
    }

    step(mesh, clock, beat) {
        if (mesh !== this.skirt || beat === this.last) return; this.last = beat; this.middle(); this.rides();
        const { body: { skeleton: B }, hip, trunk, belt, mid: [mx, my, mz], cloth: o, knots, H: { knots: down } } = this, P = MP.multiplyMatrices(B.bones[hip].matrixWorld, B.boneInverses[hip]).elements, S = MS.multiplyMatrices(belt.matrixWorld, B.boneInverses[trunk]).elements, size = Math.hypot(P[4], P[5], P[6]) || 1;
        const a = Math.atan2(P[8], P[10]), g = a + o.turn * near(Math.atan2(S[8], S[10]) - a), cx = S[0] * mx + S[4] * my + S[8] * mz + S[12], cy = S[1] * mx + S[5] * my + S[9] * mz + S[13], cz = S[2] * mx + S[6] * my + S[10] * mz + S[14];
        this.upright = smooth(0.42, 0.77, P[5] / size); const inf = this.skirt.morphTargetInfluences, still = this.seated(inf), far = (this.h?.detail ?? 0) > 2; if (far) { this.clock = null; this.swing[0] = this.swing[1] = this.lag = this.speed = 0; } else this.springs(cx, cz, g, clock); const w = this.upright * (1 - still), sx = this.swing[0] * w * size, sz = this.swing[1] * w * size, lag = this.lag * w; this.walks(inf, P, size, w, clock);

        const p = B.boneInverses[hip].elements, hx = -p[12], hy = -p[13], hz = -p[14], s0 = Math.sin(a) * size, c0 = Math.cos(a) * size, qx = P[0] * hx + P[4] * hy + P[8] * hz + P[12] + c0 * (mx - hx) + s0 * (mz - hz), qz = P[2] * hx + P[6] * hy + P[10] * hz + P[14] - s0 * (mx - hx) + c0 * (mz - hz), qy = P[1] * hx + P[5] * hy + P[9] * hz + P[13] + size * (my - hy), ul = Math.hypot(S[4], S[5], S[6]) || 1, u5 = Math.max(0.3, S[5] / ul);
        MB.copy(B.bones[hip].matrixWorld).invert();
        for (let r = 0; r < down.length; r++) {
            const l = down[r], side = 1 - smooth(0, o.hips, l), fall = l * Math.sqrt(l), held = still * smooth(0, 0.2, l), t = a + near(g - a) * (1 - held) - lag * l, s = Math.sin(t) * size, c = Math.cos(t) * size, wide = l < 0.4 ? o.flare[0] + ((o.flare[1] - o.flare[0]) * l) / 0.4 : o.flare[1] + ((o.flare[2] - o.flare[1]) * (l - 0.4)) / 0.6, k = (o.waist / wide / u5) * (1 - held), kx = (-k * S[4]) / ul, kz = (-k * S[6]) / ul;

            const M = this.K[r], ax = qx + side * (cx - qx) + sx * fall, az = qz + side * (cz - qz) + sz * fall; M[0] = c; M[2] = -s; M[1] = kx * c - kz * s; M[4] = 0; M[5] = size; M[6] = 0; M[8] = s; M[10] = c; M[9] = kx * s + kz * c; M[3] = M[7] = M[11] = 0; M[15] = 1;
            M[12] = ax - (M[0] * mx + M[4] * my + M[8] * mz); M[13] = cy + (qy - cy) * held - (M[1] * mx + M[5] * my + M[9] * mz); M[14] = az - (M[2] * mx + M[6] * my + M[10] * mz);
            { const q = smooth(0, this.H.over, l), h = q + (1 - q) * held; if (h < 1) for (let i = 0; i < 16; i++) M[i] = S[i] + (M[i] - S[i]) * h; }

            if (this.upright < 1) for (let i = 0; i < 16; i++) M[i] = P[i] + (M[i] - P[i]) * this.upright;
        }
        const lifts = (this.lifted = !far && this.upright > 0 && this.legsLift(a, S, size, still));
        for (const b of knots) {
            const [r, j] = b.userData.of, at = lifts ? 16 * j : 0, M = lifts ? this.lift.M : this.K[r], W = b.matrixWorld.elements; for (let i = 0; i < 16; i++) W[i] = M[at + i]; W[12] += W[0] * hx + W[4] * hy + W[8] * hz; W[13] += W[1] * hx + W[5] * hy + W[9] * hz; W[14] += W[2] * hx + W[6] * hy + W[10] * hz; b.matrix.multiplyMatrices(MB, b.matrixWorld); b.matrixWorldNeedsUpdate = true;
        }
    }

    legsLift(heading, belt, size, still) {
        const L = this.lift, legs = this.skirt.userData.thighs; if (!L || !legs) return false; legs.move(); const e = this.skirt.matrixWorld.elements, { C } = L, pos = this.skirt.geometry.attributes.position; legs.places.forEach((p, k) => { const { x, y, z, w } = p.u.value; C[4 * k] = e[0] * x + e[4] * y + e[8] * z + e[12]; C[4 * k + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]; C[4 * k + 2] = e[2] * x + e[6] * y + e[10] * z + e[14]; C[4 * k + 3] = w * size; });
        L.rounds = (this.h?.detail ?? 0) > 1 ? 0 : LIFT.rounds; L.hip = this.mid[1] - legs.places[0].end.y; return L.step(pos.array, pos.version, this.skirt.morphTargetInfluences, belt, this.K, heading, size, this.upright, still, this.h?.group?.matrixWorld.elements[13] ?? -Infinity);
    }

    balls() { return { ends: LEGS, legs: Array.from({ length: 10 }, () => ({ value: new globalThis.THREE.Vector4(0, 1, 0, 0) })) }; }

    seated(inf) { const { both: { first, left, right }, laps, kneels } = this.H; left.forEach((k, i) => { inf[first + i] = Math.min(inf[k], inf[right[i]]); }); let s = Math.min(inf[kneels[0]], inf[kneels[1]]); for (const k of laps) s += inf[k]; return clamp(s); }

    springs(cx, cz, g, clock) {
        const { cloth: o, x, v, r, c } = this, dt = this.clock === null ? Infinity : clock - this.clock; if (dt === 0) return; this.clock = clock; const gone = Math.hypot(cx - c[0], cz - c[1]);
        if (!(dt > 0 && dt <= 0.25) || gone > Math.max(0.5, 12 * dt)) { x[0] = x[1] = v[0] = v[1] = r[0] = r[1] = this.tv = this.lag = this.speed = this.rate = 0; this.apart = null; c[0] = cx; c[1] = cz; this.g = this.turned = g; this.swing[0] = this.swing[1] = 0; return; }

        const w = TURN * o.f, d = [(cx - c[0]) / dt - r[0], (cz - c[1]) / dt - r[1]], n = Math.hypot(d[0], d[1]), most = o.push * dt, f = n > most ? most / n : 1;
        for (let k = 0; k < 2; k++) { r[k] += d[k] * f; spring(x[k], v[k] - r[k], 0, 0, -o.wind * r[k], w, o.z, dt, OUT); x[k] = OUT[0]; v[k] = OUT[1] + r[k]; }
        const to = this.g + near(g - this.g); spring(this.turned, this.tv, this.g, to, 0, w, o.z, dt, OUT); this.turned = OUT[0]; this.tv = OUT[1]; this.g = to; c[0] = cx; c[1] = cz; this.speed += (Math.hypot(r[0], r[1]) - this.speed) * (1 - Math.exp(-dt / 0.25)); this.dt = dt;
        const a = give(Math.hypot(x[0], x[1]), o.lim), l = to - this.turned; this.swing[0] = a * x[0]; this.swing[1] = a * x[1]; this.lag = l * give(Math.abs(l), o.turned);
    }

    walks(inf, P, size, w, clock) {
        const H = this.H; if (H.walks === undefined) return; const [[tl, cl], [tr, cr]] = this.legs, far = (t, c) => { const a = t.matrixWorld.elements, b = c.matrixWorld.elements, x = b[12] - a[12], y = b[13] - a[13], z = b[14] - a[14]; return (P[8] * x + P[9] * y + P[10] * z) / (size * (Math.hypot(x, y, z) || 1)); }, s = far(tl, cl) - far(tr, cr), run = smooth(...this.cloth.run, this.speed), walk = w * clamp(this.speed / this.cloth.pace) * (1 - run);
        if (this.apart !== null && this.dt > 0 && this.walked !== clock) this.rate += ((s - this.apart) / this.dt / TURN - this.rate) * (1 - Math.exp(-this.dt / 0.02)); if (this.walked !== clock || this.apart === null) { this.apart = s; this.walked = clock; } const r = clamp(this.rate, -2, 2), i = H.walks; inf[i] = walk; inf[i + 1] = walk * s; inf[i + 2] = walk * r; inf[i + 3] = w * run; inf[i + 4] = w * run * s; inf[i + 5] = w * run * r;
    }
}
const OUT = [0, 0]; let MP, MS, MB;
export const sharesOf = (cut) => (cut.hung ??= Swing.shares(cut));
