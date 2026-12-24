const W = 'work/bestiary';
export const BLEND_SLOTS = { data: (sex) => `${W}/human_creator/blend793/assets/face_blend_${sex}.bin` };
export const BLEND_REGIONS = ['forehead', 'brows', 'eyes', 'nose', 'cheeks', 'mouth', 'jaw', 'ears', 'skull'];

export const GRIPS = ['nose_tip', 'nose_bridge', 'nose_root', 'nostril', 'philtrum', 'lip_upper', 'lip_lower', 'lip_corner', 'chin', 'chin_under', 'jaw', 'jaw_angle', 'cheekbone', 'cheek', 'eye_inner', 'eye_outer', 'under_eye', 'brow_inner', 'brow_middle', 'brow_outer',
    'forehead', 'temple', 'ear_top', 'ear_lobe', 'crown', 'back_of_head'];
export const FARTHEST = 15;
const K = 170, HALF = K * (K + 1) / 2, ONE = HALF + 3 * K + 9, WEIGHT = { eyes: 1.6, nose: 1.5, mouth: 1.5, brows: 1.0, jaw: 1.2, skull: 0.8 };
const MORE = 4, PRIOR = 0.03, SLIDE = 0.02, EARS = 0.002, HELD = 50, STILL = 1e4;
const GRIP = 6 * K + 9 + 2, STRONG = 12, FREE = 0.06;
const tables = new Map();

export function provideBlend(sex, bytes) { const u = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes), t = new Float32Array(u.buffer.slice(u.byteOffset, u.byteOffset + u.byteLength)); const n = ONE * BLEND_REGIONS.length + GRIP * GRIPS.length; if (t.length !== n) throw new Error(`[human blend] ${t.length} numbers for ${n}`); tables.set(sex, t); return t; }
const tableOf = (sex) => tables.get(sex) || provideBlend(sex, Deno.readFileSync(BLEND_SLOTS.data(sex)));

export function sharesOf(blend) {
    const n = blend?.with?.length ?? 0; if (!n) return null;
    for (const k of Object.keys(blend)) if (k !== 'with' && k !== 'all' && !BLEND_REGIONS.includes(k)) throw new Error(`[Bestiary] human face.blend: no region '${k}' (have: ${BLEND_REGIONS.join(', ')}, all)`);
    let any = false; const out = BLEND_REGIONS.map((r) => {
        const v = blend[r] ?? blend.all ?? 0, l = Array.from({ length: n }, (_, i) => { const x = Array.isArray(v) ? v[i] ?? 0 : i ? 0 : v; if (!Number.isFinite(+x)) throw new Error(`[Bestiary] human face.blend.${r}: ${x} is no share`); return Math.min(1, Math.max(0, +x)); }), s = l.reduce((a, b) => a + b, 0);
        if (s > 0) any = true; return s > 1 ? l.map((x) => x / s) : l; });
    return any ? out : null;
}

export function blendFaces(sex, own, donors, shares) {

    for (let i = 0; i < donors.length; i++) if (shares.every((l) => l[i] === 1)) return Float64Array.from(donors[i]);
    const t = tableOf(sex), N = K + 3 * BLEND_REGIONS.length, A = new Float64Array(N * N), b = new Float64Array(N), c = new Float64Array(K);
    BLEND_REGIONS.forEach((name, r) => {
        c.fill(0); let any = false; shares[r].forEach((s, i) => { if (s) for (let k = 0; k < K; k++) c[k] += s * (donors[i][k] - own[k]); }); for (let k = 0; k < K; k++) if (Math.abs(c[k]) > 1e-12) { any = true; break; }
        const g = (WEIGHT[name] ?? 1) * (any ? MORE : 1), U = r * ONE + HALF, S = U + 3 * K, at = K + 3 * r;
        for (let i = 0, q = r * ONE; i < K; i++) for (let j = i; j < K; j++, q++) { const v = g * t[q]; A[j * N + i] += v; if (any) { b[i] += v * c[j]; if (j !== i) b[j] += v * c[i]; } }
        for (let a = 0; a < 3; a++) {
            for (let k = 0; k < K; k++) { const v = g * t[U + 3 * k + a]; A[(at + a) * N + k] -= v; if (any) b[at + a] -= v * c[k]; }
            for (let e = 0; e <= a; e++) A[(at + a) * N + at + e] += g * t[S + 3 * a + e];
            A[(at + a) * N + at + a] += any ? (a < 2 ? SLIDE : name === 'ears' ? EARS : HELD) : STILL;
        }
    });
    for (let k = 0; k < K; k++) A[k * N + k] += PRIOR;
    solve(A, b, N);
    return Float64Array.from({ length: K }, (_, k) => own[k] + b[k]);
}

function solve(A, b, N) {
    for (let j = 0; j < N; j++) {
        for (let k = 0; k < j; k++) { const f = A[j * N + k]; if (f) for (let i = j; i < N; i++) A[i * N + j] -= f * A[i * N + k]; }
        const d = 1 / Math.sqrt(A[j * N + j]); for (let i = j; i < N; i++) A[i * N + j] *= d;
    }
    for (let i = 0; i < N; i++) { let s = b[i]; for (let k = 0; k < i; k++) s -= A[i * N + k] * b[k]; b[i] = s / A[i * N + i]; }
    for (let i = N - 1; i >= 0; i--) { let s = b[i]; for (let k = i + 1; k < N; k++) s -= A[k * N + i] * b[k]; b[i] = s / A[i * N + i]; }
}

export function pullsOf(pulls) {
    const out = [];
    for (const [name, v] of Object.entries(pulls || {})) {
        if (v == null) continue;
        const i = GRIPS.indexOf(name); if (i < 0) throw new Error(`[Bestiary] human face.pulls: no grip '${name}' (have: ${GRIPS.join(', ')})`);
        if (!Array.isArray(v) || v.length !== 3 || !v.every((x) => Number.isFinite(+x))) throw new Error(`[Bestiary] human face.pulls.${name}: three numbers are asked for, millimetres [out, up, forward]`);
        const l = Math.hypot(...v); if (l > 1e-6) out.push([i, v.map((x) => x * Math.min(1, FARTHEST / l))]);
    }
    return out.length ? out.sort((a, b) => a[0] - b[0]) : null;
}

export function gripPoints(sex, i) { const t = tableOf(sex), o = ONE * BLEND_REGIONS.length + GRIP * i + 6 * K + 9; return [Math.round(t[o]), Math.round(t[o + 1])]; }

export function pullFace(sex, c, list) {
    const t = tableOf(sex), A = new Float64Array(K * K), b = new Float64Array(K), hold = BLEND_REGIONS.map((r) => (r === 'skull' ? 0.5 : 1)), at = (i) => ONE * BLEND_REGIONS.length + GRIP * i;
    for (const [i] of list) for (let r = 0; r < hold.length; r++) hold[r] = Math.min(hold[r], (BLEND_REGIONS[r] === 'skull' ? 0.5 : 1) * (1 - (1 - FREE) * Math.pow(Math.max(0, t[at(i) + 6 * K + r]), 0.7)));
    for (let r = 0; r < hold.length; r++) for (let i = 0, q = r * ONE; i < K; i++) for (let j = i; j < K; j++, q++) A[j * K + i] += hold[r] * t[q];
    for (const [i, [out, up, on]] of list) {
        const o = at(i), [p, twin] = gripPoints(sex, i), mid = p === twin;
        for (let side = 0; side < (mid ? 1 : 2); side++) { const m = [mid ? 0 : side ? -out : out, up, on], B = o + 3 * K * side; for (let a = 0; a < 3; a++) for (let j = 0; j < K; j++) { const v = STRONG * t[B + 3 * j + a]; b[j] += v * m[a]; for (let k = 0; k <= j; k++) A[j * K + k] += v * t[B + 3 * k + a]; } }
    }
    for (let k = 0; k < K; k++) A[k * K + k] += PRIOR;
    solve(A, b, K);
    return Float64Array.from({ length: K }, (_, k) => c[k] + b[k]);
}
