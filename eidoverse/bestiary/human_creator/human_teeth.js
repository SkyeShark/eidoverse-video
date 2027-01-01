import { due } from './human_slices.js';
const D = Math.PI / 180, S = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, held = (x, a, b, own) => (Number.isFinite(+x) ? Math.min(b, Math.max(a, +x)) : own);
function dice(seed) { let s = (Math.imul((seed | 0) + 977, 0x9E3779B1) ^ 0x3C6EF372) >>> 0; const u = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; return () => Math.max(-1.8, Math.min(1.8, Math.sqrt(-2 * Math.log(1 - u())) * Math.cos(2 * Math.PI * u()))); }

export function teethOf(t) {
    if (!t || typeof t !== 'object') return null;
    for (const k of Object.keys(t)) if (!['gap', 'crooked', 'canines', 'length', 'wear', 'seed'].includes(k)) throw new Error(`[Bestiary] human face.teeth: no '${k}' (have: gap, crooked, canines, length, wear, seed)`);
    const o = { gap: held(t.gap, 0, 3, 0), crooked: held(t.crooked, 0, 1, 0), canines: held(t.canines, 0, 1, 0), length: held(t.length, -1, 1, 0), wear: held(t.wear, 0, 1, 0), seed: held(t.seed, 0, 1e9, 0) | 0 };
    return o.gap || o.crooked || o.canines || o.length || o.wear ? o : null;
}

function pieces(geo, jaw) {
    const P = geo.attributes.position, I = geo.index.array, J = geo.attributes.skinIndex, W = geo.attributes.skinWeight, n = P.count, up = Int32Array.from({ length: n }, (_, i) => i), f = (i) => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; }, at = new Map(), by = new Map();
    for (let i = 0; i < n; i++) { const k = `${Math.round(P.getX(i) * 2e5)},${Math.round(P.getY(i) * 2e5)},${Math.round(P.getZ(i) * 2e5)}`; if (at.has(k)) up[f(i)] = f(at.get(k)); else at.set(k, i); }
    for (let t = 0; t < I.length; t += 3) { up[f(I[t])] = f(I[t + 1]); up[f(I[t + 1])] = f(I[t + 2]); }
    for (let i = 0; i < n; i++) { const r = f(i); if (!by.has(r)) by.set(r, []); by.get(r).push(i); }
    return [...by.values()].filter((v) => v.length > 12).map((v) => { let low = 0; for (const i of v) for (let q = 0; q < 4; q++) if (J.getComponent(i, q) === jaw) low += W.getComponent(i, q); return { v: Int32Array.from(v), up: low < v.length / 2 }; });
}

function* follow(gums, geo, was) {
    const A = gums.attributes.position.array, P = geo.attributes.position.array, n = was.length / 3, m = A.length / 3;
    const near = function* () {
        const at = new Int32Array(4 * m), w = new Float32Array(4 * m);
        for (let i = 0; i < m; i++) {
            if (i && !(i & 63) && due(1)) yield;
            const x = A[3 * i], y = A[3 * i + 1], z = A[3 * i + 2], d = [9, 9, 9, 9], k = [0, 0, 0, 0];
            for (let j = 0; j < n; j++) { const e = (was[3 * j] - x) ** 2 + (was[3 * j + 1] - y) ** 2 + (was[3 * j + 2] - z) ** 2; if (e < d[3]) { let q = 3; while (q > 0 && d[q - 1] > e) { d[q] = d[q - 1]; k[q] = k[q - 1]; q--; } d[q] = e; k[q] = j; } }
            const share = 1 - S(0.8e-3, 3.5e-3, Math.sqrt(d[0])); if (share <= 0) continue; const c = d.map((e) => 1 / (e + 1e-8)), s = c[0] + c[1] + c[2] + c[3]; for (let q = 0; q < 4; q++) { at[4 * i + q] = k[q]; w[4 * i + q] = share * c[q] / s; }
        }
        return { at, w };
    };
    const N = gums._teeth ||= yield* near();
    for (let i = 0; i < m; i++) for (let q = 0; q < 4; q++) { const w = N.w[4 * i + q]; if (w) { const j = 3 * N.at[4 * i + q]; for (let a = 0; a < 3; a++) A[3 * i + a] += w * (P[j + a] - was[j + a]); } }
    gums.attributes.position.needsUpdate = true;
}

export function* dentition(geo, jaw, want, gums = null) {
    if (!want || !geo?.index) return 0;
    const was = gums ? geo.attributes.position.array.slice() : null;
    const list = geo._teeth ||= pieces(geo, jaw), P = geo.attributes.position.array, N = geo.attributes.normal.array, T = geo.attributes.tangent?.array ?? null, rows = [list.filter((t) => t.up), list.filter((t) => !t.up)];
    let turned = 0; if (due(1)) yield;
    for (const row of rows) {

        for (const t of row) { let x = 0, z = 0, lo = Infinity, hi = -Infinity; for (const i of t.v) { x += P[3 * i]; z += P[3 * i + 2]; lo = Math.min(lo, P[3 * i + 1]); hi = Math.max(hi, P[3 * i + 1]); } Object.assign(t, { x: x / t.v.length, z: z / t.v.length, lo, hi }); }
        const back = Math.min(...row.map((t) => t.z));
        for (const side of [1, -1]) {
            const half = row.filter((t) => t.x * side > 0).sort((a, b) => Math.atan2(Math.abs(a.x), a.z - back + 0.004) - Math.atan2(Math.abs(b.x), b.z - back + 0.004));
            half.forEach((t, k) => {
                const a = half[Math.max(0, k - 1)], b = half[Math.min(half.length - 1, k + 1)]; let dx = b.x - (k ? a.x : 0), dz = b.z - (k ? a.z : t.z); if (!k) { dx = side; dz = 0; } const l = Math.hypot(dx, dz) || 1;
                Object.assign(t, { k: k + 1, side, along: [dx / l, dz / l] }); let ox = -dz / l, oz = dx / l; if (ox * t.x + oz * (t.z - back) < 0) { ox = -ox; oz = -oz; } t.out = [ox, oz];
            });
        }
        for (const t of row) {
            const { k, up, side, along: [ax, az], out: [ox, oz] } = t; if (!k || k > 5) continue;
            const g = dice(want.seed * 31 + k * 7 + (side > 0 ? 3 : 0) + (up ? 0 : 101)), c = want.crooked, H = t.hi - t.lo, neck = up ? t.hi : t.lo, down = up ? -1 : 1, front = k <= 3;

            const much = [0, 0.75, 1.15, 1, 0.45, 0.3][k] * (up ? 1 : 1.15), yaw = c * much * 10 * g() * D, tip = c * much * 4 * g() * D, lean = c * much * 4 * g() * D, step = c * much * 0.85e-3 * g(), rise = c * much * 0.35e-3 * g();
            const slide = up ? 0.5e-3 * want.gap * [0, 1, 0.65, 0.35, 0.15, 0.05][k] : 0, longer = (up ? 1.5e-3 * want.length * [0, 1, 0.75, 0.45, 0, 0][k] : 0), point = k === 3 ? (up ? 1.4e-3 : 0.7e-3) * want.canines : 0, cut = front ? 1.0e-3 * want.wear * (k === 3 ? 1.2 : 1) : 0;
            if (!(yaw || tip || lean || step || rise || slide || longer || point || cut)) continue;
            turned++;

            const cy = Math.cos(yaw), sy = Math.sin(yaw), ct = Math.cos(tip), st = Math.sin(tip), cl = Math.cos(lean), sl = Math.sin(lean);
            const turn = (a, h, o) => { let a1 = cy * a + sy * o, o1 = -sy * a + cy * o; const a2 = ct * a1 + st * h, h1 = -st * a1 + ct * h; const h2 = cl * h1 - sl * o1; o1 = sl * h1 + cl * o1; return [a2, h2, o1]; };
            for (const i of t.v) {
                const q = 3 * i, x = P[q] - t.x, z = P[q + 2] - t.z; let h = (P[q + 1] - neck) * down; const u = h / H;
                const edge = H - cut; let flat = 0; if (cut && h > edge) { flat = S(0, 0.35e-3, h - edge); h = edge + 0.12 * (h - edge); }
                h += longer * S(0.15, 1, u) + point * u * u * u;
                const [a, hh, o] = turn(x * ax + z * az, h, x * ox + z * oz), a1 = a + slide * (0.35 + 0.65 * S(0, 0.5, u)), o1 = o + step * (0.3 + 0.7 * S(0, 0.6, u));
                P[q] = t.x + a1 * ax + o1 * ox; P[q + 1] = neck + down * (hh + rise * S(0, 0.5, u)); P[q + 2] = t.z + a1 * az + o1 * oz;
                for (const V of [N, T]) {
                    if (!V) continue; const w = V === N ? 3 * i : 4 * i; let na = V[w] * ax + V[w + 2] * az, nh = V[w + 1] * down, no = V[w] * ox + V[w + 2] * oz; if (flat && V === N) { nh = nh * (1 - 0.7 * flat) + 0.7 * flat; na *= 1 - 0.7 * flat; no *= 1 - 0.7 * flat; }
                    [na, nh, no] = turn(na, nh, no); const l = Math.hypot(na, nh, no) || 1; V[w] = (na * ax + no * ox) / l; V[w + 1] = nh * down / l; V[w + 2] = (na * az + no * oz) / l;
                }
            }
        }
    }
    if (gums && turned) { if (due(1)) yield; yield* follow(gums, geo, was); }
    for (const k of ['position', 'normal', 'tangent']) if (geo.attributes[k]) geo.attributes[k].needsUpdate = true;
    return turned;
}

export function randomTeeth(seed, age = 35) {
    let s = (Math.imul((seed | 0) + 4099, 0x85EBCA6B) ^ 0x2545F491) >>> 0; const u = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }, r2 = (x) => Math.round(100 * x) / 100;
    const a = u(), crooked = a < 0.35 ? 0.03 + 0.12 * u() : a < 0.86 ? 0.15 + 0.35 * u() : 0.5 + 0.45 * u(), b = u(), gap = b < 0.05 ? 1.4 + 1.3 * u() : b < 0.12 ? 0.5 + 0.8 * u() : 0;
    return { seed: Math.floor(u() * 1e5), crooked: r2(crooked), ...(gap ? { gap: r2(gap) } : {}), canines: r2(Math.max(0, 0.9 * u() - 0.25)), length: r2(0.9 * (u() + u() - 1)), wear: r2(Math.min(1, Math.max(0, (age - 28) / 60) * (0.5 + 0.9 * u()) + 0.12 * u())) };
}
