import { KEYS, FACE, BODY } from './human_mix_data.js';

export const FACE_GROUPS = ['head', 'jaw', 'brow', 'eyes', 'nose', 'lips', 'cheeks'], BODY_GROUPS = ['shoulders', 'chest', 'waist', 'hips', 'limbs', 'hands', 'neck'];
export const other = (sex) => (sex === 'M' ? 'F' : 'M');
const unit = (x) => Math.min(1, Math.max(0, x));

export function mixOf(m) {
    if (m == null || m === false) return null;
    const o = typeof m === 'object' ? m : { face: m, body: m }, all = ['face', ...FACE_GROUPS, 'body', ...BODY_GROUPS, 'own'], out = {};
    for (const [k, v] of Object.entries(o)) {
        if (!all.includes(k)) throw new Error(`[Bestiary] mix '${k}' (have: ${all.join(', ')})`);
        if (v != null && !Number.isFinite(+v)) throw new Error(`[Bestiary] mix.${k}: ${v} is not a number`);
    }
    const num = (k, d) => (o[k] == null ? d : unit(+o[k]));
    out.face = num('face', 0); out.body = num('body', 0);
    for (const k of FACE_GROUPS) out[k] = num(k, out.face);
    for (const k of BODY_GROUPS) out[k] = num(k, out.body);
    out.own = num('own', 1);
    return all.some((k) => k !== 'own' && out[k] > 0) ? out : null;
}

export function mixFor(sex, s) {
    const turn = (x, k) => Math.round(100 * (sex === 'M' && k !== 'own' ? 1 - unit(+x) : unit(+x))) / 100;
    if (s == null) return null;
    return typeof s === 'object' ? Object.fromEntries(Object.entries(s).filter(([, v]) => v != null).map(([k, v]) => [k, turn(v, k)])) : { face: turn(s), body: turn(s) };
}

export const BUILDS = {
    androgynous: { features: { own: 0.35, face: 0.5, body: 0.5, chest: 0.75 }, body: {} },
    androgynous_slight: { features: { own: 0.35, face: 0.42, jaw: 0.35, body: 0.45, shoulders: 0.4, hips: 0.55, chest: 0.85, neck: 0.35 }, body: { bmi: 19.8, muscle: 0.4 } },
    androgynous_broad: { features: { own: 0.35, face: 0.58, jaw: 0.7, body: 0.55, shoulders: 0.8, hips: 0.45, neck: 0.65, chest: 0.6 }, body: { bmi: 27.5, muscle: 0.62 } },
    androgynous_curvy: { features: { own: 0.35, face: 0.55, brow: 0.6, body: 0.35, shoulders: 0.55, hips: 0.15, waist: 0.3, chest: 0.35 }, body: { bmi: 25.5 } },
    androgynous_athletic: { features: { own: 0.35, face: 0.5, cheeks: 0.35, jaw: 0.6, body: 0.55, shoulders: 0.7, limbs: 0.6, hips: 0.6, chest: 0.95 }, body: { bmi: 23, muscle: 0.8 } },
    soft_face_strong_frame: { features: { own: 0.35, face: 0.2, body: 0.8, chest: 0.95, neck: 0.6 }, body: {} },
    strong_face_soft_frame: { features: { own: 0.35, face: 0.8, eyes: 0.6, body: 0.2, chest: 0.4, neck: 0.4 }, body: {} },
};

export function buildNamed(name, sex) {
    const b = BUILDS[name];
    if (!b) throw new Error(`[Bestiary] build '${name}' (have: ${Object.keys(BUILDS).join(', ')})`);
    return { mix: mixFor(sex, b.features), body: { ...b.body } };
}

export const bodyMix = (m) => { const o = mixOf(m); return o && BODY_GROUPS.some((g) => o[g] > 0) ? o : null; };

const OF = { head: ['head_length', 'head_breadth', 'head_height', 'vertex_to_menton', 'face_projection', 'ear_length', 'ear_breadth', 'ear_protrusion', 'lobe_length', 'ear_height', 'ear_tilt'],
    jaw: ['jaw_width', 'chin_height', 'chin_projection', 'gonial_angle', 'labiomental'], brow: ['brow_ridge', 'brow_overhang', 'forehead_slope', 'brow_gap', 'brow_height', 'brow_bulge'],
    eyes: ['interpupillary', 'intercanthal', 'canthal_tilt', 'eye_opening', 'fissure_length', 'orbital_rim', 'lid_fold', 'upper_lid_rise', 'bag_cover_lower', 'bag_cover_upper'],
    nose: ['nose_breadth', 'nose_length', 'nose_protrusion', 'bridge_height'], lips: ['mouth_width', 'upper_vermilion', 'lower_vermilion', 'lip_projection', 'corner_drop', 'philtrum', 'lip_gap', 'gum_cover_lower', 'gum_cover_upper'],
    cheeks: ['face_width', 'nasomalar_angle', 'zygomaxillary_angle', 'cheek_raise', 'groove_z', 'cheek_z'] };
const SHARE = { face_length: { jaw: 0.42, nose: 0.28, lips: 0.13, head: 0.17 }, lower_face_height: { jaw: 0.7, lips: 0.3 }, upper_face_height: { nose: 0.7, lips: 0.3 } };
for (const [g, names] of Object.entries(OF)) for (const n of names) SHARE[n] = { [g]: 1 };

export function shareOf(mix, measure) {
    let s = 0;
    for (const [g, w] of Object.entries(SHARE[measure] || { head: 1 })) s += w * mix[g];
    return s;
}

export function towardOther(sex, w) {
    const A = FACE.mu[sex], B = FACE.mu[other(sex)], out = new Float64Array(A[KEYS[0]].length);
    KEYS.forEach((k, a) => { if (w[a]) for (let i = 0; i < out.length; i++) out[i] += w[a] * (B[k][i] - A[k][i]); });
    return out;
}

export function otherStat(sex, name, w) {
    const T = FACE.stat[other(sex)][name];
    let m = 0, v = 0;
    KEYS.forEach((k, a) => { m += w[a] * T[a][0]; });
    KEYS.forEach((k, a) => { v += w[a] * (T[a][1] ** 2 + (T[a][0] - m) ** 2); });
    return [m, Math.sqrt(v)];
}
export const blend = (a, b, t) => a + (b - a) * t;

const BODY_OF = { shoulders_cm: 'shoulders', chest_cm: 'shoulders', waist_cm: 'waist', hip_breadth_cm: 'hips', hips_cm: 'hips', thigh_cm: 'hips', calf_cm: 'limbs', inseam_cm: 'limbs', upper_arm_cm: 'limbs', forearm_cm: 'limbs',
    neck_cm: 'neck', neck_girth_cm: 'neck', hand_cm: 'hands', foot_cm: 'hands' };

export function surveyOf(sex, name, mix) {
    const t = mix ? mix[BODY_OF[name]] : 0;
    if (!t || !BODY[sex][name]) return null;
    const A = BODY[sex][name], B = BODY[other(sex)][name], out = {};
    for (const k of ['a', 'b', 'c', 'sd', 'lo', 'hi']) out[k] = blend(A[k], B[k], t);
    out.q = A.q.map((x, i) => blend(x, B.q[i], t));
    return out;
}

export const MIX_SLOTS = { body: (sex) => `work/bestiary/human_creator/mix791/assets/body_mix_${sex}.bin` };

export const mixFiles = (sex, { mix = null, body = null } = {}) => (bodyMix(body?.mix ?? mix) || (body?.cup != null && (sex === 'M' ? body.cup > 0 : body.cup < 0.8)) ? [MIX_SLOTS.body(sex)] : []);
export function joinMix(B, bytes) {
    if (B.mixNodes) return B;
    const u8 = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
    if (String.fromCharCode(u8[0], u8[1], u8[2], u8[3]) !== 'MIX1') throw new Error('[human mix] not a body mix file (MIX1)');
    const jl = new DataView(u8.buffer, u8.byteOffset, 8).getUint32(4, true), J = JSON.parse(new TextDecoder().decode(u8.subarray(8, 8 + jl))), at = 8 + jl;
    if (J.sex !== B.sex || J.n_moving !== B.nMov || J.nj !== B.nj || J.np !== B.np || J.ns !== B.ns || J.joints.some((n, i) => n !== B.names[i])) throw new Error(`[human mix] ${J.sex}: the file and the body basis are not of one mesh`);
    const read = (T, o, n) => new T(u8.slice(at + o, at + o + n * T.BYTES_PER_ELEMENT).buffer), n0 = B.nt, n = n0 + J.targets.length;
    const grow = (a, per) => { const r = new Float32Array(n * per); r.set(a); return r; }, w0 = new Float64Array(n);
    B.soleDelta = grow(B.soleDelta, B.ns); B.headDelta = grow(B.headDelta, 3); B.jointDelta = grow(B.jointDelta, 3 * B.nj); B.probeDelta = grow(B.probeDelta, 3 * B.np); w0.set(B.w0); B.w0 = w0;
    B.targets = [...B.targets]; B.rules = [...B.rules]; B._pos = [...B._pos];
    J.targets.forEach((t, i) => {
        const k = n0 + i, q = read(Int16Array, t.pos, 3 * t.rows), D = new Float32Array(3 * t.rows), key = t.rule.cup ? `mix:cup:${t.rule.cup}` : `mix:${t.rule.group}:${t.rule.node}`;
        for (let v = 0; v < D.length; v++) D[v] = q[v] * t.step;
        B.targets.push({ key, kind: 'mix', rule: { regional: key, sign: 0 }, w0: 0, rows: true });
        B.rules.push({ regional: key, sign: 0 });
        B._pos.push({ rows: read(Uint32Array, t.ids, t.rows), D });
        B.soleDelta.set(read(Float32Array, t.sole, B.ns), k * B.ns); B.headDelta.set(t.head, 3 * k);
        B.jointDelta.set(read(Float32Array, t.joints, 3 * B.nj), 3 * k * B.nj); B.probeDelta.set(read(Float32Array, t.probes, 3 * B.np), 3 * k * B.np);
    });
    B.nt = n; B.mixNodes = J.bmi; B.mixCup = J.targets.some((t) => t.rule.cup);
    return B;
}

export function mixWeights(B, mix, cup) {
    const N = B.mixNodes;
    return (reg, bmi) => {
        const b = Math.min(N[N.length - 1], Math.max(N[0], bmi));
        let i = 0; while (i < N.length - 2 && b > N[i + 1]) i++;
        const t = (b - N[i]) / (N[i + 1] - N[i]);
        if (mix) for (const g of BODY_GROUPS) for (let k = 0; k < N.length; k++) reg[`mix:${g}:${k}`] = mix[g] * (k === i ? 1 - t : k === i + 1 ? t : 0);

        if (B.mixCup && cup != null) { const has = !!B.J.params.cup, c = Math.min(1, Math.max(0, cup)); reg['mix:cup:1'] = c <= 0.5 ? 2 * c : has ? Math.max(0, (0.8 - c) / 0.3) : 2 - 2 * c; if (!has) reg['mix:cup:2'] = Math.max(0, 2 * c - 1); }
        return reg;
    };
}

export const hipShare = (reg) => (reg ? Math.min(1, (reg['mix:hips:0'] || 0) + (reg['mix:hips:1'] || 0) + (reg['mix:hips:2'] || 0)) : 0);

export const LARYNX = { MM: 5.2, AT: { F: -10, M: -17 }, UP: 8, DOWN: 11.5, WIDE: 9, PIPE: 0.2, AXIS: { F: { z: 28.9, c: 45.56, ny: 1358.7716, zf: 0.071 }, M: { z: 34.4, c: 49.97, ny: 1485.9156, zf: -17.0566 } }, LEAN: 0.313, R0: 60 };
export function larynxMove(sex, mm) {
    if (!(mm > 0.05)) return null;
    const L = LARYNX, P = L.AXIS[sex], at = L.AT[sex];
    return (x, y, z, out) => {
        out[0] = out[1] = out[2] = 0;
        const q = z - P.z; if (q < 5) return false;
        const d = y - P.ny + L.LEAN * (z - P.zf) - P.c - at, a = Math.atan2(x, q) * L.R0; if (d > 30 || d < -56 || Math.abs(a) > 34) return false;
        const r = Math.hypot(x, q), h = d > 0 ? Math.exp(-((d / L.UP) ** 2)) : Math.exp(-((d / L.DOWN) ** 2)) + L.PIPE * (1 - Math.exp(-((d / L.DOWN) ** 2))) * Math.max(0, 1 + d / 56);
        const m = mm * h * Math.exp(-((a / (L.WIDE * (1 + 0.5 * Math.max(0, -d) / 30))) ** 2)) / r;
        out[0] = x * m * 0.5; out[2] = q * m;
        return m > 1e-5;
    };
}

export function larynxOf(sex, mix, body) {
    if (body?.larynx_mm != null && Number.isFinite(+body.larynx_mm)) return Math.min(9, Math.max(0, +body.larynx_mm));
    return mix && sex !== 'M' ? LARYNX.MM * mix.neck : 0;
}

export const both = (a, b) => (!a || !b ? a || b : (x, y, z, o) => { const p = a(x, y, z, o), q = [o[0], o[1], o[2]], r = b(x, y, z, o); if (p) { o[0] += q[0]; o[1] += q[1]; o[2] += q[2]; } return p || r; });
