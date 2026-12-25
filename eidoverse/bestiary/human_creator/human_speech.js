import { soundsOf, lengthsOf } from './human_words.js';

export const GOALS = ['jaw', 'open', 'round', 'push', 'wide', 'low', 'press', 'tip', 'tooth', 'back', 'shut', 'bite'], LIFE = ['nod', 'turn', 'tilt', 'brow', 'blink', 'lookX', 'lookY', 'breath'];
const G = Object.fromEntries([...GOALS, ...LIFE].map((k, i) => [k, i])), N = GOALS.length + LIFE.length;

const S_ = (jaw, open, o = {}, minds = [1, 1]) => ({ jaw, open, minds, ...o });
export const SOUNDS = {

    P: S_(1.7, 5, { shut: 1, press: 1 }, [0.6, 0.08]), B: 'P', M: 'P',

    F: S_(2.8, 5, { bite: 1 }, [0.8, 0.1]), V: 'F',

    TH: S_(5.0, 7.4, { tooth: 1, low: 0.8, wide: 0.1 }, [1.1, 1.3]), DH: 'TH',

    T: S_(3.0, 5.0, { tip: 1, low: 0.6 }, [0.6, 0.12]), D: 'T', N: 'T', L: S_(5.0, 6.8, { tip: 0.55, tooth: 0.42, low: 0.7 }, [0.4, 0.18]),
    S: S_(2.6, 5.8, { tip: 0.45, low: 1, wide: 0.45 }, [1.5, 0.5]), Z: 'S',

    K: S_(4.2, 5.2, { back: 1 }, [0.3, 0.06]), G: 'K', NG: 'K', HH: S_(4.5, 5.5, {}, [0.05, 0.03]),

    SH: S_(2.6, 7.8, { push: 1, low: 0.35, tip: 0.4 }, [1.3, 1.3]), ZH: 'SH', CH: 'SH', JH: 'SH',
    R: S_(3.4, 4.8, { round: 0.3, push: 0.5, back: 0.4 }, [0.5, 0.75]),
    W: S_(2.6, 3.4, { round: 1, back: 0.7 }, [0.8, 1.35]), Y: S_(3.4, 5.0, { wide: 0.7, low: 0.5 }, [0.6, 0.4]),

    IY: S_(3.5, 5.6, { wide: 1, low: 0.9 }), IH: S_(4.0, 5.6, { wide: 0.4, low: 0.5 }), EH: S_(6.05, 7.6, { wide: 0.3, low: 0.2 }), AE: S_(8.7, 10.0, { wide: 0.5, low: 0.1 }), AA: S_(7.8, 9.4), AH: S_(5.75, 7.0, { low: 0.2 }),
    AX: S_(4.2, 5.0, { low: 0.2 }, [0.45, 0.35]), AO: S_(5.8, 8.8, { round: 0.4, push: 0.45 }), UH: S_(3.9, 5.2, { round: 0.3, push: 0.35 }), UW: S_(3.4, 4.0, { round: 0.95, back: 0.4 }, [1, 1.4]), ER: S_(4.3, 5.4, { round: 0.15, push: 0.5, back: 0.3 }, [0.8, 0.9]),
    OW: [S_(5.4, 6.8, { round: 0.55, push: 0.2 }, [1, 1.2]), S_(3.8, 4.2, { round: 0.9 }, [1, 1.3])], EY: [S_(6.0, 7.4, { wide: 0.45, low: 0.3 }), S_(3.8, 5.6, { wide: 0.85, low: 0.7 })], AY: [S_(7.6, 9.2), S_(4.2, 5.8, { wide: 0.7, low: 0.6 })],
    AW: [S_(7.8, 9.4), S_(4.0, 4.6, { round: 0.8 }, [1, 1.2])], OY: [S_(5.4, 8.0, { round: 0.4, push: 0.45 }), S_(4.0, 5.8, { wide: 0.7, low: 0.5 })],
};
for (const [k, v] of Object.entries(SOUNDS)) if (typeof v === 'string') SOUNDS[k] = SOUNDS[v];
const vowel = (n) => /^[AEIOU]/.test(n), IPA = { 'ɑ': 'AA', 'ɒ': 'AA', 'a': 'AA', 'æ': 'AE', 'ʌ': 'AH', 'ɐ': 'AH', 'ə': 'AX', 'ɔ': 'AO', 'aʊ': 'AW', 'aɪ': 'AY', 'ɛ': 'EH', 'e': 'EH', 'ɝ': 'ER', 'ɚ': 'ER', 'ɜ': 'ER', 'eɪ': 'EY', 'ɪ': 'IH', 'i': 'IY', 'oʊ': 'OW', 'əʊ': 'OW', 'o': 'OW', 'ɔɪ': 'OY', 'ʊ': 'UH', 'u': 'UW', 'θ': 'TH', 'ð': 'DH', 'ʃ': 'SH', 'ʒ': 'ZH', 'tʃ': 'CH', 'dʒ': 'JH', 'ŋ': 'NG', 'j': 'Y', 'ɹ': 'R', 'ɾ': 'D', 'ɡ': 'G', 'h': 'HH', 'IX': 'IH', 'AXR': 'ER', 'DX': 'D', 'H': 'HH' };

const two = (k, v) => ({ [`${k}Left`]: v, [`${k}Right`]: v });
const AS = {
    round: { mouthPucker: 0.97 }, push: { mouthFunnel: 0.8, mouthPucker: 0.24 }, wide: { ...two('mouthStretch', 0.24), ...two('mouthSmile', 0.18), ...two('mouthDimple', 0.35) },
    press: { ...two('mouthPress', 0.08), mouthRollUpper: 0.45, mouthRollLower: 0.42, cheekPuff: 0.07 }, tip: { tongueTip: 1 }, tooth: { tongueTeeth: 1 }, back: { tongueBack: 1 }, bite: { mouthRollLower: 1 },
};

export function controlsOf(name, { reach = 31, part = 0 } = {}) {
    const s = SOUNDS[name], a = Array.isArray(s) ? s[part] : s; if (!a) throw new Error(`[Bestiary] no sound '${name}' (have: ${Object.keys(SOUNDS).join(' ')})`);
    const w = { jawOpen: a.jaw / reach }, more = a.open - 0.92 * a.jaw + 0.6, put = (k, v) => { w[k] = Math.round(1000 * Math.min(1, (w[k] || 0) + v)) / 1000; }; for (const [g, c] of Object.entries(AS)) if (a[g]) for (const [k, v] of Object.entries(c)) put(k, v * a[g]);
    if (a.shut) put('mouthClose', w.jawOpen * 9.5); else if (a.bite) { put('mouthUpperUp', 0.3); put('mouthClose', 0.2); } else if (more > 0) { const l = 0.62 + 0.36 * (a.low || 0); put('mouthLowerDown', more * l / 4); put('mouthUpperUp', more * (1 - l) / 4); } else put('mouthClose', -more / 3.8);
    w.jawOpen = Math.round(1000 * w.jawOpen) / 1000; return w;
}

export function addSpeechControls(vrm, face) {
    const em = vrm?.expressionManager, some = em?.expressions?.[0]; if (!some || !face?.controls) return;
    for (const n of ['tongueTip', 'tongueTeeth']) { if (!face.controls[n]) face.controls[n] = []; if (!em.getExpression(n)) em.registerExpression(new some.constructor(n)); }
}
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ease = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const hash = (k, s) => { let a = (Math.imul((s | 0) + 1, 0x9E3779B1) ^ Math.imul((k | 0) + 1, 0x85EBCA77)) >>> 0; a = Math.imul(a ^ (a >>> 15), a | 1); a ^= a + Math.imul(a ^ (a >>> 7), a | 61); return ((a ^ (a >>> 14)) >>> 0) / 4294967296; };

const TONGUE = { ROOT: 90, FLOOR: [2, 5.5], BODY: 4.5, OUT_MM: 4.2, THIN_MM: 4.6, JAW_T: 3.8, RIDGE: [3.6, 1.6] };
export function fitSpeechTongue(st, { weldIds, surfaceNormals, turnInto }) {
    const r = st.recOf('tongue'), g = r?.geo, te = st.recOf('teeth')?.geo, THREE = globalThis.THREE; if (!g?.index || !te || g.morphAttributes.position?.[0]?.name !== 'tongueOut') return false;
    const names = ['tongueTip', 'tongueTeeth'], mp = g.morphAttributes.position, mn = g.morphAttributes.normal, n = g.attributes.position.count;
    if (mp.length === 1) { for (const k of names) for (const a of [mp, mn]) { const b = new THREE.BufferAttribute(new Float32Array(3 * n), 3); b.name = k; a.push(b); } st.ctx.vrm.scene.traverse((o) => { if (o.isMesh && o.geometry === g) o.updateMorphTargets(); }); }
    if (mp.length !== 3) return false;

    const jaw = st.recOf('teeth').mesh.skeleton.bones.findIndex((b) => b.name === 'jaw'), TP = te.attributes.position, ti = te.attributes.skinIndex; let ue = 1e9, uz = -1e9, le = -1e9;
    for (let v = 0; v < TP.count; v++) { if (Math.abs(TP.getX(v)) > 0.006) continue; const y = 1e3 * TP.getY(v), z = 1e3 * TP.getZ(v); if (ti.getX(v) === jaw) le = Math.max(le, y); else { ue = Math.min(ue, y); uz = Math.max(uz, z); } }
    const P = g.attributes.position, Q = g.attributes.normal, x_ = (v) => 1e3 * P.getX(v), y_ = (v) => 1e3 * P.getY(v), z_ = (v) => 1e3 * P.getZ(v), root = TONGUE.ROOT, S = 24; let tip = -1e9; for (let v = 0; v < n; v++) tip = Math.max(tip, z_(v)); if (!(tip > root + 15 && uz > tip - 12 && ue < 1e8 && le > -1e8)) return false;
    const at = (z) => clamp((z - root) / (tip - root)) * S, fl = new Float64Array(S + 1).fill(1e9), lo = new Float64Array(S + 1).fill(1e9), hi = new Float64Array(S + 1).fill(-1e9), each = (f) => { for (let v = 0; v < n; v++) { const z = z_(v); if (z < root - 4) continue; const k = Math.round(at(z)); for (let q = Math.max(0, k - 1); q <= Math.min(S, k + 1); q++) f(q, y_(v)); } };
    each((q, y) => { fl[q] = Math.min(fl[q], y); }); each((q, y) => { hi[q] = Math.max(hi[q], y); if (y > fl[q] + TONGUE.BODY) lo[q] = Math.min(lo[q], y); });
    const read = (a, f) => { const k = Math.min(S - 1, Math.floor(f)); return a[k] * (1 - f + k) + a[k + 1] * (f - k); }, base = new Float64Array(3 * n), out = new Float64Array(3 * n), reach = (z) => clamp((z - root) / (tip - root));
    const shape = {
        tongueTeeth(x, y, z, f, t, a, b) { const go = uz + TONGUE.OUT_MM - tip, q = ease(0.30, 0.86, f), thick = (b - a) * (1 - q) + Math.min(b - a, TONGUE.THIN_MM) * q; return [x * (1 + 0.10 * q), (1 - q) * a + q * (le + 0.2) + t * thick, z + go * f ** 1.5]; },
        tongueTip(x, y, z, f, t, a, b) { const q = ease(0.34, 1, f), h = ue + TONGUE.RIDGE[1] + TONGUE.JAW_T, thin = 1 - 0.3 * q, top = h - 0.5 * (hi[S] + lo[S]), go = uz - TONGUE.RIDGE[0] - tip; return [x * (1 - 0.04 * q), 0.5 * (a + b) + (t - 0.5) * (b - a) * thin + top * q * q, z + go * f ** 2 - 2.0 * q * (1 - t)]; },
    };
    for (let v = 0; v < n; v++) { base[3 * v] = x_(v); base[3 * v + 1] = y_(v); base[3 * v + 2] = z_(v); }
    const w = weldIds(base, n, 1e3), F = g.index.array, acc = new Float64Array(3 * w.nw), n0 = surfaceNormals(base, F, w.wid, w.nw, new Float64Array(3 * n), acc), n1 = new Float64Array(3 * n), t3 = [0, 0, 0];
    names.forEach((name, i) => {
        const dp = mp[i + 1].array, dn = mn[i + 1].array; dp.fill(0); dn.fill(0); out.set(base);
        for (let v = 0; v < n; v++) { const k = 3 * v, x = base[k], y = base[k + 1], z = base[k + 2]; if (z <= root) continue; const f = at(z), m = ease(TONGUE.FLOOR[0], TONGUE.FLOOR[1], y - read(fl, f)); if (!m) continue; const a = read(lo, f), b = Math.max(a + 1, read(hi, f)), q = shape[name](x, y, z, reach(z), (y - a) / (b - a), a, b); for (let c = 0; c < 3; c++) out[k + c] += m * (q[c] - base[k + c]); }
        surfaceNormals(out, F, w.wid, w.nw, n1, acc);
        for (let v = 0; v < n; v++) { const k = 3 * v; for (let c = 0; c < 3; c++) dp[k + c] = 1e-3 * (out[k + c] - base[k + c]); const a = Q.getX(v), b = Q.getY(v), d = Q.getZ(v), l = Math.hypot(a, b, d) || 1; turnInto(t3, 0, n0[k], n0[k + 1], n0[k + 2], n1[k], n1[k + 1], n1[k + 2], a / l, b / l, d / l); dn[k] = t3[0] - a / l; dn[k + 1] = t3[1] - b / l; dn[k + 2] = t3[2] - d / l; }
        mp[i + 1].needsUpdate = true; mn[i + 1].needsUpdate = true;
    });
    return true;
}

export function fitSpeechLining(st, head) {
    const r = st.recOf('mouth_lining'), g = r?.geo; if (!g || !g.attributes.skinIndex) return 0; const P = g.attributes.position, si = g.attributes.skinIndex, sw = g.attributes.skinWeight, H = head.geo.attributes, j = 3 * st.jointAt.get('lip_lower_C'), cx = 1e3 * st.J[j], cy = 1e3 * st.J[j + 1], cz = 1e3 * st.J[j + 2];
    const own = r.speechWeights ||= { i: si.array.slice(), w: sw.array.slice() }; si.array.set(own.i); sw.array.set(own.w);
    let lip = cy; for (let v = 0; v < head.n; v++) { const x = 1e3 * H.position.getX(v) - cx, y = 1e3 * H.position.getY(v), z = 1e3 * H.position.getZ(v) - cz; if (Math.abs(x) < 5 && y > lip && y < cy + 5.5 && z > -3) lip = y; }
    const B = r.mesh.skeleton.bones, jaw = B.findIndex((b) => b.name === 'jaw'), low = new Set(LOWER.map((q) => B.findIndex((b) => b.name === q))); let n = 0; if (jaw < 0) return 0; evenRow(P, own, low, head, cx, lip, cz); r.moved = true;
    for (let v = 0; v < P.count; v++) {
        const x = 1e3 * P.getX(v) - cx, y = 1e3 * P.getY(v) - lip; if (Math.abs(x) > 24 || y > -1.2 || y < -20) continue; const share = 0.92 * ease(1.2, 3.2, -y) * (1 - ease(17, 24, Math.abs(x))); if (share < 0.02) continue;

        const m = new Map(); let given = 0, all = 0; for (let i = 0; i < 4; i++) { const w = sw.getComponent(v, i), k = si.getComponent(v, i); if (!w) continue; all += w; const g_ = low.has(k) ? share * w : 0; given += g_; m.set(k, (m.get(k) || 0) + w - g_); } if (!given) continue; m.set(jaw, (m.get(jaw) || 0) + given);
        const top = [...m].sort((p, q) => q[1] - p[1]).slice(0, 4), sum = top.reduce((s, q) => s + q[1], 0) || 1; for (let i = 0; i < 4; i++) { si.setComponent(v, i, top[i]?.[0] ?? 0); sw.setComponent(v, i, (top[i]?.[1] ?? 0) / sum * all); } n++;
    }
    si.needsUpdate = sw.needsUpdate = true; return n;
}

export function freeSpeechLining(st) { const r = st.recOf('mouth_lining'), own = r?.speechWeights, a = r?.geo?.attributes; if (own && a?.skinIndex) { a.skinIndex.array.set(own.i); a.skinWeight.array.set(own.w); a.skinIndex.needsUpdate = a.skinWeight.needsUpdate = true; } }

const ROW = { OVER: 0.05, BEHIND: 1.2, FADE: [15, 21] };
function evenRow(P, own, low, head, cx, lip, cz) {
    const H = head.geo.attributes.position, bins = new Map(), shared = [], row = [], key = (x) => Math.round(2 * x); for (let v = 0; v < head.n; v++) { const x = 1e3 * H.getX(v) - cx, y = 1e3 * H.getY(v) - lip, z = 1e3 * H.getZ(v) - cz; if (Math.abs(x) > 24 || Math.abs(y) > 9 || z < -22) continue; const k = key(x); if (!bins.has(k)) bins.set(k, []); bins.get(k).push(x, y, z); }
    for (let v = 0; v < P.count; v++) {
        const x = 1e3 * P.getX(v) - cx, y = 1e3 * P.getY(v) - lip, z = 1e3 * P.getZ(v) - cz; if (Math.abs(x) > 23 || Math.abs(y) > 8 || z < -22) continue; let l = 0; for (let i = 0; i < 4; i++) if (low.has(own.i[4 * v + i])) l += own.w[4 * v + i]; if (l < 0.4) continue;
        let one = false; for (let k = key(x) - 1; k <= key(x) + 1 && !one; k++) { const b = bins.get(k); if (b) for (let i = 0; i < b.length && !one; i += 3) one = Math.abs(b[i] - x) + Math.abs(b[i + 1] - y) + Math.abs(b[i + 2] - z) < 0.03; } (one ? shared : row).push([x, y, z, v]);
    }

    const rim = shared.filter((p) => !shared.some((q) => Math.abs(q[0] - p[0]) < 2.2 && q[1] > p[1] + 1.5)).sort((a, b) => a[0] - b[0]); if (rim.length < 6) return;
    for (const [x, y, z, v] of row) {
        const j = rim.findIndex((q) => q[0] >= x); if (j < 1) continue; const a = rim[j - 1], b = rim[j], f = (x - a[0]) / Math.max(1e-6, b[0] - a[0]), ry = a[1] + (b[1] - a[1]) * f, rz = a[2] + (b[2] - a[2]) * f; if (y < ry - 0.5 || y > ry + 3 || z < rz - 4.5) continue;
        const w = 1 - ease(ROW.FADE[0], ROW.FADE[1], Math.abs(x)); P.setY(v, 1e-3 * (lip + y + w * (Math.min(y, ry + ROW.OVER) - y))); P.setZ(v, 1e-3 * (cz + z + w * (Math.min(z, rz - ROW.BEHIND) - z)));
    }
    P.needsUpdate = true;
}

function readMouth(vrm, face) {
    const mesh = (n) => { let m = null; vrm.scene.traverse((o) => { if (o.isSkinnedMesh && o.name === n && !m) m = o; }); return m; }, head = mesh('skin_HEAD'), teeth = mesh('teeth'), out = { reach: 31, over: 4, before: 4.6, size: 1, lap: 1.5, tight: 0.8, thick: 9, rim: [4.6, 3] }; if (!head || !teeth) return out;
    const V = globalThis.THREE.Vector3, M = globalThis.THREE.Matrix4, at = (m, n) => { const j = m.skeleton.bones.findIndex((b) => b.name === n); return j < 0 ? null : new V().setFromMatrixPosition(new M().copy(m.skeleton.boneInverses[j]).invert()).multiplyScalar(1e3); };
    const jaw = at(head, 'jaw'), l = at(head, 'lip_lower_C'), u = at(head, 'lip_upper_C'), eL = at(head, 'eye_L'), eR = at(head, 'eye_R'), T = teeth.geometry.attributes, tj = teeth.skeleton.bones.findIndex((b) => b.name === 'jaw'); let ue = 1e9, uz = -1e9, lz = -1e9, le = -1e9; if (!jaw || !l || !u) return out;
    for (let v = 0; v < T.position.count; v++) { if (Math.abs(T.position.getX(v)) > 0.006) continue; const y = 1e3 * T.position.getY(v), z = 1e3 * T.position.getZ(v); if (T.skinIndex.getX(v) === tj) { lz = Math.max(lz, z); le = Math.max(le, y); } else { ue = Math.min(ue, y); uz = Math.max(uz, z); } }

    const ids = (a) => new Set(a.map((n) => head.skeleton.bones.findIndex((b) => b.name === n))), low = ids([...LOWER, 'jaw']), upp = ids(UPPER), P = head.geometry.attributes.position, si = head.geometry.attributes.skinIndex, sw = head.geometry.attributes.skinWeight; let ly = -1e9, lt = 0, uy = 1e9;
    for (let v = 0; v < P.count; v++) { const x = 1e3 * P.getX(v), y = 1e3 * P.getY(v), z = 1e3 * P.getZ(v); if (Math.abs(x) > 4.5 || z < l.z - 3 || y < l.y - 6 || y > u.y + 6) continue; let q = 0, p = 0, all = 0; for (let i = 0; i < 4; i++) { const w = sw.getComponent(v, i), k = si.getComponent(v, i); all += w; if (low.has(k)) q += w; if (upp.has(k)) p += w; } if (q > 0.5 * all && y > ly && y < l.y + 9) { ly = y; lt = z; } if (p > 0.5 * all && y < uy) uy = y; }
    const turn = (face.controls?.jawOpen || []).find((k) => k[0] === 'jaw' && k[1] === 'rot')?.[3] || 24; if (lz > -1e8) out.reach = (lz - jaw.z) * Math.sin(turn * Math.PI / 180); if (ly > -1e8 && ue < 1e8) { out.over = clamp(ly - ue, 0, 9); out.before = clamp(lt - uz, 0, 9); } if (le > -1e8 && ue < 1e8) out.lap = clamp(le - ue, -3, 4.5);
    if (ly > -1e8) out.rim = [clamp(ly - l.y, 1, 8), clamp(lt - l.z, -6, 8)];
    if (ly > -1e8 && uy < 1e8) out.tight = clamp(ly - uy, 0, 2.5); if (eL && eR) out.size = clamp((eL.x - eR.x) / 63, 0.5, 1.2); out.thick = clamp(u.y - l.y, 4, 16); return out;
}
const LOWER = ['lip_lower_C', 'lip_lower_L', 'lip_lower_R'], UPPER = ['lip_upper_C', 'lip_upper_L', 'lip_upper_R'], CORNER = [['lip_corner_L', 1], ['lip_corner_R', -1]];

const TOUCH = { PRESS: 0.5, UP: 0.38, EDGE: 0.3, FRONT: 0.4, SHOW: 4.4, ROUND: 2.4, FLAT: 0.31, THICK: 0.35, FLAT_F: 0.36, SIDE: [0.84, 0.14, 0.03], LAP: 1.5, MOST: 3.2, LIFT: 2.8, PUSH: 2.4, APART: 2.6, HOLD: 0.5, OUT: 5.5, BACK: 3.0 };

export function mouthOf(vrm, face, joints, uneven = 0) {
    let me = null, amount = 0, flat = false, more = 0, clock = 0; const lid = { own: -9, on: false, skip: false }, v = new Float32Array(N), squash = (n, k) => { const o = joints[n]?.o; if (o) o.scale.set(1, 1 - k, 1 + TOUCH.THICK * k); }, C = Object.entries(AS).map(([g, c]) => [G[g], Object.entries(c).map(([k, q]) => [k, q * (/Left$/.test(k) ? 1 + uneven : /Right$/.test(k) ? 1 - uneven : 1)])]);
    const add = (w, k, x) => { if (x > 1e-4 && face.controls[k]) w[k] = (w[k] || 0) + x; }, less = (w, k, f) => { if (w[k]) w[k] *= f; }, form = (g) => (g === G.round || g === G.push ? v[g] * (1 - TOUCH.HOLD * v[G.bite]) : g === G.tip ? v[g] * (1 - ease(0.42, 0.68, v[G.tooth])) : v[g]);
    return {
        v, get me() { return me ||= readMouth(vrm, face); }, reread() { me = null; }, set amount(x) { amount = x; }, get amount() { return amount; }, set clock(t) { clock = t; },

        rest() { amount = 0; if (flat) { flat = false; for (const n of [...LOWER, ...UPPER]) squash(n, 0); } },

        mix(w) {
            if (!(amount > 0)) return; const m = this.me, shut = v[G.shut] * amount, bite = v[G.bite] * amount, lips = Math.max(v[G.round], 0.8 * v[G.push]) * amount;
            more = 2 * ((w.mouthUpperUp || 0) + (w.mouthLowerDown || 0)) * (1 - lips);
            for (const s of ['Left', 'Right']) { for (const k of ['mouthSmile', 'mouthStretch', 'mouthDimple']) less(w, k + s, 1 - 0.62 * lips); less(w, `mouthFrown${s}`, 1 - 0.4 * lips); less(w, `mouthPress${s}`, 1 - 0.8 * amount * (1 - v[G.shut])); }
            less(w, 'mouthFunnel', 1 - 0.85 * Math.max(shut, bite)); less(w, 'mouthPucker', 1 - 0.7 * amount); less(w, 'jawOpen', 1 - 0.75 * amount);
            const jaw = v[G.jaw] * m.size + 0.9 * (m.lap - TOUCH.LAP) * Math.min(1, 0.5 * v[G.jaw]); add(w, 'jawOpen', amount * Math.max(0.15 * v[G.jaw], jaw) / m.reach);
            for (const [g, c] of C) { const x = form(g) * amount; if (x > 1e-3) for (const [k, q] of c) add(w, k, q * x); }

            const b = v[G.brow] * (1 - clamp(1.5 * Math.max(w.browDownLeft || 0, w.browDownRight || 0))); add(w, 'browInnerUp', 0.55 * b); add(w, 'browOuterUpLeft', 0.85 * b); add(w, 'browOuterUpRight', 0.7 * b);

            const c = v[G.blink]; if (Math.max(w.eyeBlinkLeft || 0, w.eyeBlinkRight || 0) > 0.5) lid.own = clock; if (!c) lid.skip = lid.on = false; else if (!lid.on) { lid.on = true; lid.skip = Math.abs(clock - lid.own) < 0.9; }
            if (c > 0 && !lid.skip) for (const s of ['Left', 'Right']) if (face.controls[`eyeBlink${s}`]) w[`eyeBlink${s}`] = Math.max(w[`eyeBlink${s}`] || 0, c);
        },

        touch(acc) {
            if (!(amount > 0) || !joints.jaw || !acc.lip_lower_C) return; const m = this.me, mm = 1e-3 * m.size, shut = v[G.shut], bite = v[G.bite], ku = amount * TOUCH.FLAT * shut * v[G.press], kl = Math.max(ku, amount * TOUCH.FLAT_F * bite), round = form(G.round);

            const high = v[G.open] * mm + 1e-3 * more, tight = 1e-3 * m.tight * ease(0, 1.5, v[G.open] + more), part = clamp((TOUCH.SIDE[0] + TOUCH.SIDE[1] * v[G.wide]) * (1 - round ** 3) - TOUCH.SIDE[2] * v[G.push], 0, 0.97), give = 0.62 + 0.36 * v[G.low];

            const rx = acc.jaw.r.x, ry = acc.jaw.r.y, c = Math.cos(rx), s = Math.sin(rx), tx = acc.jaw.t; flat = true;

            const push = amount * form(G.push) * mm; if (push > 1e-6) for (const [n, x] of CORNER) { const a = acc[n]; if (a) { a.t.z += TOUCH.PUSH * push; a.t.x += x * TOUCH.APART * push; } }
            for (let i = 0; i < 3; i++) {
                const lj = joints[LOWER[i]], uj = joints[UPPER[i]], la = acc[LOWER[i]], ua = acc[UPPER[i]]; if (!lj || !uj || !la || !ua) continue; const k = i ? 0.5 : 1; squash(UPPER[i], k * ku); squash(LOWER[i], k * kl);

                ua.t.z += TOUCH.PUSH * push; la.t.z += TOUCH.PUSH * push; const py = lj.p0.y + la.t.y, pz = lj.p0.z + la.t.z, dy = tx.y + py * c - pz * s - lj.p0.y, dz = tx.z + py * s + pz * c - lj.p0.z + (ry ? -Math.sin(ry) * lj.p0.x : 0); let gy = 0, gz = 0;

                const now = ua.t.y - dy, want = (i ? part * (i === 1 ? 1 + uneven : 1 - uneven) * high + tight * ease(0, 0.12, part) - 0.0003 * (1 - ease(0, 0.12, part)) : high + tight) * (1 - shut) - shut * (i ? 1.7 : 1) * TOUCH.PRESS * mm, need = amount * (want - now) - 1e-3 * m.thick * k * ku, up = need > 0 ? 1 - give + 0.14 * round : TOUCH.UP + (i ? 0.24 * round * (1 - shut) : 0);

                const own = Math.min((1 - up) * need, TOUCH.MOST * mm); ua.t.y += Math.min(need - own, need > 0 ? TOUCH.LIFT * mm : 1); gy -= own; gz += amount * shut * 0.75 * (ua.t.z - dz) + amount * round * (1 - shut) * TOUCH.ROUND * mm;
                if (bite > 0) {

                    const side = i ? 0.95 : 1, q = amount * bite, a = (i ? 0.52 : 0.59) * bite, [ry0, rz0] = m.rim, ry1 = ry0 * (1 - k * kl), rz1 = rz0 * (1 + TOUCH.THICK * k * kl), dyr = 0.8e-3 * (ry1 * Math.cos(a) + rz1 * Math.sin(a) - ry0), dzr = 0.1e-3 * (rz1 * Math.cos(a) - ry1 * Math.sin(a) - rz0);
                    const ty = -(m.over * 1e-3 - TOUCH.EDGE * mm) * side - dyr, tz = -Math.min(m.before * 1e-3 - TOUCH.FRONT * mm, TOUCH.BACK * mm) * side - dzr + TOUCH.OUT * Math.min(1, round + 0.8 * form(G.push)) * mm, show = Math.max(0.4 * mm, TOUCH.SHOW * mm - Math.max(0, m.over * 1e-3 - TOUCH.EDGE * mm)); gy += q * (ty - dy - gy); gz += q * (tz - dz - gz); ua.t.y += q * (show * side - ua.t.y);
                }

                la.t.y += gy * c + gz * s; la.t.z += gz * c - gy * s;
            }
        },
    };
}

const HZ = 100, PRE = 0.45, POST = 0.6, TAU = { jaw: 0.045, open: 0.029, round: 0.034, push: 0.034, wide: 0.036, low: 0.034 }, LEAD = { jaw: 0.030, open: 0.018, round: 0.045, push: 0.042, wide: 0.040, low: 0.030 }, STAY = { round: 0.030, push: 0.026, open: 0.012 }, BLEND = Object.keys(TAU);

const CONTACT = { shut: [0.105, 0.080], bite: [0.120, 0.070], tooth: [0.070, 0.060], tip: [0.050, 0.050], back: [0.070, 0.070] };

export function planOf(phones, { seconds = phones.at(-1)?.t1 || 0, loud = 1, seed = 1, life = 1, lead = true } = {}) {
    const n = Math.ceil((PRE + seconds + POST) * HZ) + 2, A = new Float32Array(N * n), shapes = [], T = (i) => i / HZ - PRE, q = phones.filter((p) => p.t1 > p.t0), beat = q.filter((p) => vowel(p.s)).length / Math.max(0.3, q.reduce((a, p) => a + (p.s === '_' ? 0 : p.t1 - p.t0), 0)), quick = clamp(4.5 / Math.max(2, beat), 0.62, 1.15), r = (k) => hash(k, seed);

    const phrases = []; let ph = null; q.forEach((p, i) => { if (p.s === '_') { if (ph) ph.sign = p.sign || ','; ph = null; return; } if (!ph) phrases.push(ph = { a: i, t0: p.t0, sign: '.', main: -1, beats: [] }); ph.b = i; ph.t1 = p.t1; if (vowel(p.s) && p.stress && !p.weak) { ph.main = i; ph.beats.push(i); } }); if (ph && phrases.length) ph.sign = phones.sign || '.';
    const main = new Set(phrases.map((p) => p.main));

    const J = 0.25 + 0.75 * loud, L = 0.7 + 0.3 * loud, rest = (a, b, tau, minds, o = {}) => shapes.push({ a, b, tau, minds: [minds, minds], jaw: 0, open: 0, ...o });
    rest(-9, (q[0]?.t0 ?? 0) - 0.13, 0.055, 1);
    q.forEach((p, i) => {
        const d = p.t1 - p.t0, S = SOUNDS[p.s]; if (p.s === '_' || !S) {

            const a = p.t0 + Math.min(0.12, 0.4 * d), b = p.t1 - Math.min(0.10, 0.4 * d); if (i === q.length - 1) rest(p.t0 + Math.min(0.24, 0.8 * d), 1e9, 0.07, 1);
            else if (d > 0.62) { rest(a, b - 0.42, 0.07, 1); rest(b - 0.20, b, 0.07, 1, { jaw: 1.5, open: 2.4 }); } else rest(a, b, d > 0.3 ? 0.07 : 0.05, d < 0.16 ? 0.25 : 0.9, d > 0.3 ? { jaw: 1.4, open: 1.9 } : { jaw: 0.8, open: 0.8 }); return;
        }
        const v = vowel(p.s), g = (v ? (p.stress ? (main.has(i) ? 1.24 : 1.12) : p.weak ? 0.72 : 0.80) * (0.94 + 0.12 * r(300 + i)) : 1), m = v ? (p.stress ? 1.2 : 0.85) : 1, list = Array.isArray(S) ? S : [S];
        const nx = q[i + 1], tail = !nx || (nx.s === '_' && nx.t1 - nx.t0 > 0.3) ? 0.11 : 0;

        const free = !v && S.round > 0.7 && SOUNDS[q[i - 1]?.s]?.bite ? 0.030 : 0;
        list.forEach((x, k) => { const core = list.length > 1 ? (k ? [0.76, 0.94] : [0.22, 0.44]) : v ? [0.42, 0.66] : [0.12, 0.88]; shapes.push({ ...x, con: !v, tail: k === list.length - 1 ? tail : 0, a: p.t0 + core[0] * d + free, b: p.t0 + core[1] * d + free, minds: [x.minds[0] * m, x.minds[1] * m], jaw: x.jaw * (v ? g * J : 0.6 + 0.4 * J), open: x.open * (v ? (0.35 + 0.65 * g) * L : 1), }); });
    });
    rest(seconds + 0.24, 1e9, 0.070, 1);

    const put = (g, f) => { const o = G[g] * n; for (let i = 0; i < n; i++) A[o + i] = f(T(i), i); }; let from = 0;
    BLEND.forEach((g) => {

        const mi = g === 'jaw' ? 0 : 1, form = g === 'round' || g === 'push' || g === 'wide', tau0 = TAU[g] * (0.55 + 0.45 * quick), ld = lead ? LEAD[g] : 0, stay = lead ? STAY[g] || 0 : 0; from = 0;
        put(g, (t0) => { const t = t0 + ld; let a = 0, b = 0; while (from < shapes.length - 1 && shapes[from].b < t - 0.42) from++; for (let k = Math.max(0, from - 1); k < shapes.length; k++) { const s = shapes[k]; if (s.a > t + 0.42) break; const m = s.minds[mi] * (form && s.con && !s[g] ? 0.12 : 1); if (!m) continue; const end = s.b + (stay && s.con && (s.round || 0) + (s.push || 0) > 0.45 ? stay : 0), dist = t < s.a ? s.a - t : t > end ? t - end : 0, w = m * Math.exp(-dist / ((t > end && s.tail) || s.tau || tau0)); a += w * (s[g] || 0); b += w; } return b > 1e-9 ? a / b : 0; });
        soften(A, G[g] * n, n, g === 'jaw' ? 6 : 2);
    });

    const hold = (g, a, b, into, out, amp = 1) => { const o = G[g] * n; for (let i = Math.max(0, Math.floor((a - into + PRE) * HZ)); i < Math.min(n, Math.ceil((b + out + PRE) * HZ) + 1); i++) { const t = T(i), x = amp * ease(a - into, a, t) * (1 - ease(b, b + out, t)); if (x > A[o + i]) A[o + i] = x; } };
    q.forEach((p, i) => {

        const S = SOUNDS[p.s]; if (!S || Array.isArray(S)) return; const d = p.t1 - p.t0, k = clamp(4.2 / beat, 0.5, 1.06) ** 1.3, next = q[i + 1], open = next && vowel(next.s);
        for (const g of ['shut', 'bite', 'tooth', 'tip', 'back']) {
            const amp = S[g]; if (!amp) continue; let a = p.t0, b = p.t1, [into, out] = CONTACT[g];

            const was = q[i - 1]; if (g === 'shut' || g === 'bite') { if (was && vowel(was.s)) into = Math.min(into, 0.60 * (was.t1 - was.t0)); if (open) out = Math.min(out, 0.45 * (next.t1 - next.t0));

                if (SOUNDS[was?.s]?.tooth === 1) { a += 0.030; into = Math.min(into, 0.050); } }

            if (g === 'shut') b = p.t1 - (p.s === 'P' ? (open ? 0.34 : 0.2) : p.s === 'B' ? 0.14 : 0) * d; else if (g === 'bite') { const w = next?.s === 'W'; b = p.t1 - (w ? 0.034 : 0.012); if (w) out *= 0.7; into *= p.s === 'V' ? 0.8 : 1; } else if (g === 'tooth') b = p.t1 - 0.01;
            if (g !== 'tip' && g !== 'back') { const less = 0.060 - (b - a); if (less > 0) { a -= 0.55 * less; b += 0.45 * less; } a = Math.floor(a * HZ) / HZ; b = Math.ceil(b * HZ) / HZ; }

            into = Math.max(0.040, into * k); out = Math.max(0.036, out * k); if (g === 'shut') { hold(g, a + 0.010, b - 0.010, into, out); hold('press', a + 0.020, b - 0.020, 0.040, 0.035, 0.85 + 0.15 * (p.stress || 0)); } else hold(g, a, b, into, out, g === 'tooth' && p.weak ? 0.85 : amp);
        }
    });
    if (life > 0) lively(A, n, q, phrases, seconds, seed, life, phones.sign);
    return { seconds, n, tracks: A, phrases, at(t, out) { const x = clamp((t + PRE) * HZ, 0, n - 1.001), i = Math.floor(x), f = x - i; for (let g = 0; g < N; g++) { const k = g * n + i; out[g] = A[k] + (A[k + 1] - A[k]) * f; } return out; } };
}

function soften(A, o, n, k) { const b = new Float32Array(n); for (let i = 0; i < n; i++) { let s = 0, w = 0; for (let d = -k; d <= k; d++) { const j = i + d; if (j < 0 || j >= n) continue; const q = k + 1 - Math.abs(d); s += q * A[o + j]; w += q; } b[i] = s / w; } A.set(b, o); }

function lively(A, n, q, phrases, seconds, seed, k, sign) {
    const T = (i) => i / HZ - PRE, r = (i) => hash(900 + i, seed), bump = (g, t0, up, stay, down, x) => { const o = G[g] * n; for (let i = 0; i < n; i++) { const t = T(i); if (t < t0 || t > t0 + up + stay + down) continue; A[o + i] += x * ease(t0, t0 + up, t) * (1 - ease(t0 + up + stay, t0 + up + stay + down, t)); } }; let c = 0;

    const pose = [[-9, 0, 0, 0], ...phrases.map((p, i) => [p.t0 - 0.12, 3.2 * (2 * r(i * 7 + 1) - 1), 2.0 * (2 * r(i * 7 + 2) - 1), 1.4 * (2 * r(i * 7 + 3) - 1)]), [seconds + 0.05, 0, 0, 0]];
    for (let i = 0; i < n; i++) { const t = T(i), s = [0, 0, 0]; for (let j = 1; j < pose.length; j++) { const e = ease(pose[j][0], pose[j][0] + (j === pose.length - 1 ? 0.55 : 0.6), t); for (let a = 0; a < 3; a++) s[a] += (pose[j][a + 1] - pose[j - 1][a + 1]) * e; } A[G.turn * n + i] += k * s[0]; A[G.tilt * n + i] += k * s[1]; A[G.nod * n + i] += k * s[2]; }
    for (const p of phrases) {
        const ask = p.sign === '?';
        for (const b of p.beats) { c++; const v = q[b], top = b === p.main, x = r(100 + c); if (!top && x > 0.62) continue; const deg = (top ? 1.9 + 1.5 * r(200 + c) : 0.7 + 1.1 * r(200 + c)) * (x < 0.14 ? -0.7 : 1); bump('nod', v.t0 - 0.09, 0.15, 0.04, 0.27, k * deg); if (top ? !ask && r(300 + c) < 0.75 : r(300 + c) < 0.22) bump('brow', v.t0 - 0.11, 0.13, Math.min(0.22, v.t1 - v.t0), 0.28, k * (top ? 0.24 + 0.16 * r(400 + c) : 0.14)); }

        if (ask && p.main >= 0) { const t = q[p.main].t0 - 0.1; bump('brow', t, 0.18, Math.max(0.1, p.t1 - t - 0.05), 0.35, k * 0.42); bump('nod', p.t1 - 0.25, 0.25, 0.15, 0.4, k * -1.4); }
        if (r(500 + c) < 0.78) { const t = p.t1 + 0.02 + 0.10 * r(600 + c), o = G.blink * n; for (let i = 0; i < n; i++) { const u = T(i) - t; if (u > 0 && u < 0.22) A[o + i] = Math.max(A[o + i], u < 0.075 ? ease(0, 0.075, u) : 1 - ease(0.075, 0.22, u)); } }
    }

    if (seconds > 1.3 && r(1) < 0.7) { const s = r(2) < 0.5 ? -1 : 1, away = Math.min(0.45 * seconds, 0.45 + 0.6 * r(3)); bump('lookX', -0.22, 0.05, away, 0.05, k * s * (5 + 6 * r(4))); bump('lookY', -0.22, 0.05, away, 0.05, k * (r(5) < 0.6 ? 4 * r(6) : -3 * r(6))); }

    if (seconds > 1.4) bump('breath', -0.42, 0.34, 0, 1.3, k); for (const p of q) if (p.s === '_' && p.t1 - p.t0 > 0.3) bump('breath', p.t0 + 0.04, p.t1 - p.t0 - 0.06, 0, 1.1, 0.7 * k);
}

const LOUD = (p) => (p.s === '_' ? 0 : vowel(p.s) ? (p.stress ? 1 : 0.72) : /^(M|N|NG)$/.test(p.s) ? 0.5 : /^(L|R|W|Y)$/.test(p.s) ? 0.6 : /^(S|SH|CH)$/.test(p.s) ? 0.32 : /^(Z|ZH|JH|V|DH)$/.test(p.s) ? 0.3 : /^(F|TH|HH)$/.test(p.s) ? 0.14 : 0.07);

export function layOver(phones, E) {
    const R = []; phones.forEach((p, i) => { R.push(p); const nx = phones[i + 1]; if (nx && p.last && p.s !== '_' && nx.s !== '_') R.push({ s: '_', t0: 0, t1: 0, maybe: true, word: p.word }); }); R.unshift({ s: '_', t0: 0, t1: 0, maybe: true }); R.push({ s: '_', t0: 0, t1: 0, maybe: true });
    const n = E.length, m = R.length, B = 90, SP = E.filter((x) => x > 0.08).length, own = phones.reduce((a, p) => a + (p.s === '_' ? 0 : p.t1 - p.t0), 0) * HZ, k = clamp(SP / Math.max(1, own), 0.45, 2.4), D = Array.from({ length: m + 1 }, () => new Float32Array(n + 1).fill(1e9)), F = Array.from({ length: m + 1 }, () => new Int16Array(n + 1)); D[0][0] = 0;
    for (let j = 1; j <= m; j++) {
        const p = R[j - 1], want = LOUD(p), sum = new Float64Array(n + 1); for (let i = 0; i < n; i++) sum[i + 1] = sum[i] + (Math.sqrt(E[i]) - Math.sqrt(want)) ** 2;
        const was = D[j - 1], now = D[j], way = F[j];

        if (p.s === '_') { let from = 1e9, f = 0; for (let i = 0; i <= n; i++) { const none = was[i] + (p.maybe ? 0 : 1.2), some = from + sum[i] + (p.maybe ? 0.7 : 0); if (none <= some) { now[i] = Math.min(1e9, none); way[i] = 0; } else { now[i] = some; way[i] = i - f; } if (was[i] < 1e9 && was[i] - sum[i] < from) { from = was[i] - sum[i]; f = i; } } continue; }
        const d0 = Math.max(2, (p.t1 - p.t0) * HZ * k), lo = Math.max(2, Math.floor(0.4 * d0)), hi = Math.min(B, Math.ceil(2.6 * d0) + 2), price = Float32Array.from({ length: hi + 1 }, (_, d) => (d < lo ? 0 : 1.4 * Math.log(d / d0) ** 2));
        for (let i = lo; i <= n; i++) { let best = 1e9, bd = 0; for (let d = lo, e = Math.min(hi, i); d <= e; d++) { const x = was[i - d] + sum[i] - sum[i - d] + price[d]; if (x < best) { best = x; bd = d; } } now[i] = best; way[i] = bd; }
    }
    if (D[m][n] >= 1e9) return null; const out = []; let i = n; for (let j = m; j >= 1; j--) { const d = F[j][i]; if (d) out.unshift({ ...R[j - 1], t0: (i - d) / HZ, t1: i / HZ }); i -= d; } return out;
}

export const sampled = (env, seconds) => { const f = typeof env === 'function' ? env : (t) => { const x = t * (env.fps || 30), i = Math.floor(x), a = env.values; return i < 0 || i >= a.length ? 0 : a[i] + ((a[i + 1] ?? a[i]) - a[i]) * (x - i); }, n = Math.max(1, Math.round(seconds * HZ)), E = Float32Array.from({ length: n }, (_, i) => Math.max(0, +f((i + 0.5) / HZ) || 0)), row = [...E].sort((a, b) => a - b), top = row[Math.floor(0.95 * (n - 1))] || 1, low = Math.min(0.75, FLOOR * row[Math.floor(0.1 * (n - 1))] / top), whole = Math.sqrt(1 - low * low); return E.map((x) => Math.min(1.2, Math.sqrt(Math.max(0, (x / top) ** 2 - low * low)) / whole)); }, FLOOR = 1.5;

const BABBLE = 'well maybe we could move on before it all begins again but you know what I mean when people come by for a while they want to be left alone with their own thoughts and then somebody has to ask them how they feel about it'.split(' ');

export function speechOf(api, { vrm, face, joints, seed = 1, now = () => 0 }) {
    const mouth = mouthOf(vrm, face, joints, 0.09 * (2 * hash(77, seed) - 1)), state = vrm.scene.userData, v = mouth.v; let act = null, held = null, forever = false, turnHead = null, k = 0;
    const has = (list, seconds, o) => { const sign = list.sign; list = list.map((p) => ({ ...p })); list.sign = sign; return planOf(list, { seconds, loud: o.loud ?? 1, seed: seed * 31 + k++, life: o.life ?? 1 }); };

    const given = (a) => {
        let list = a.map((p) => { const [s0, t0, t1] = Array.isArray(p) ? p : [p.s ?? p.name, p.t0 ?? p.start, p.t1 ?? p.end], raw = String(s0 ?? '').replace(/[ˈˌː͡ ]/g, ''), up = raw.replace(/\d$/, ''), s = SOUNDS[up.toUpperCase()] && up.toUpperCase() === up ? up : IPA[raw] || IPA[up] || (SOUNDS[up.toUpperCase()] ? up.toUpperCase() : '_'); return { s, t0: +t0, t1: +t1, stress: /1$/.test(raw) ? 1 : 0, told: /\d$/.test(raw), weak: false }; }).filter((p) => p.t1 > p.t0).sort((x, y) => x.t0 - y.t0);
        const vs = list.filter((p) => vowel(p.s)); if (vs.length && !vs.some((p) => p.told)) { const mean = vs.reduce((x, p) => x + p.t1 - p.t0, 0) / vs.length; for (const p of vs) p.stress = p.s !== 'AX' && p.t1 - p.t0 > 0.95 * mean ? 1 : 0; }

        const out = []; for (const p of list) { const z = out.at(-1); if (z && p.t0 - z.t1 > 0.04) out.push({ s: '_', t0: z.t1, t1: p.t0 }); out.push(p); } return out;
    };

    const marked = (a, b) => {
        const n = a.length, m = b.length, C = Array.from({ length: n + 1 }, (_, i) => Float32Array.from({ length: m + 1 }, (_, j) => (i ? (j ? 0 : i) : j))), price = (x, y) => (x.s === y.s ? 0 : vowel(x.s) && vowel(y.s) ? 0.4 : (x.s === '_') !== (y.s === '_') ? 1.6 : vowel(x.s) !== vowel(y.s) ? 1.4 : 0.9); for (let i = 1; i <= n; i++) for (let j = 1; j <= m; j++) C[i][j] = Math.min(C[i - 1][j] + 0.8, C[i][j - 1] + 0.8, C[i - 1][j - 1] + price(a[i - 1], b[j - 1]));
        for (const p of a) if (vowel(p.s)) p.stress = 0; let i = n, j = m; while (i && j) { const p = a[i - 1], q = b[j - 1]; if (Math.abs(C[i][j] - C[i - 1][j - 1] - price(p, q)) < 1e-4) { if (vowel(p.s) === vowel(q.s)) { p.stress = q.stress; p.weak = q.weak; p.word = q.word; if (q.sign) p.sign = q.sign; } i--; j--; } else if (Math.abs(C[i][j] - C[i - 1][j] - 0.8) < 1e-4) i--; else j--; } return a;
    };
    function start(o) {
        const t = o.t0 ?? now(), loose = o.seconds == null && !o.envelope && !o.phones; let list, seconds, t0 = t + (o.at || 0);
        if (o.phones) { list = given(o.phones); seconds = o.seconds ?? list.at(-1)?.t1 ?? 0; let sign = o.sign; if (o.text) { const W = soundsOf(o.text); if (W.length) { marked(list, lengthsOf(W).phones); sign ??= W.at(-1).after; } } list.sign = sign; }
        else {

            const W = soundsOf(o.text); if (!W.length) { const far = [...String(o.text).matchAll(/\p{L}/gu)].length; if (far) babble(t, o.seconds ?? far / 7 / ((o.rate ?? 165) / 165), { loud: o.loud, life: o.life, envelope: o.envelope }); return; } let L = lengthsOf(W, { rate: o.rate ?? 165 }); list = L.phones; seconds = L.seconds;
            if (o.envelope) { const len = o.seconds ?? o.envelope.values?.length / (o.envelope.fps || 30); const s = len || 1.5 * seconds + 0.5, fit = layOver(list, sampled(o.envelope, s)); if (fit) { list = fit; seconds = s; } }
            else if (o.seconds) { const f = o.seconds / seconds; for (const p of list) { p.t0 *= f; p.t1 *= f; } seconds = o.seconds; }
            list.sign = W.at(-1).after || '.'; if (loose) t0 += seconds > 1.4 ? 0.42 : 0.22;
        }
        if (list.length) act = { t0, plan: has(list, seconds, o), until: t0 + seconds };
    }

    const FIVE = { aa: SOUNDS.AA, ih: SOUNDS.IH, ou: SOUNDS.UW, ee: SOUNDS.IY, oh: SOUNDS.AO };
    function old(track, o) {
        const fps = track.fps || 30, fr = track.frames || [], seconds = fr.length / fps, n = Math.ceil((PRE + seconds + POST) * HZ) + 2, A = new Float32Array(N * n), at = (t) => fr[Math.floor(t * fps)] || {}, sum = fr.map((f) => Object.keys(FIVE).reduce((a, c) => a + (f[c] || 0), 0)), gain = clamp((o.gain ?? 0.68) / 0.68, 0, 1.4);
        for (let i = 0; i < n; i++) { const t = i / HZ - PRE + 0.045, f = at(t), j = Math.floor(t * fps); let s = 0; for (const [c, x] of Object.entries(FIVE)) { const w = f[c] || 0; if (!w) continue; s += w; for (const g of BLEND) A[G[g] * n + i] += w * (x[g] || 0) * (g === 'jaw' || g === 'open' ? gain : 1); } if (s > 1) for (const g of BLEND) A[G[g] * n + i] /= s; let top = 0; for (let d = -Math.ceil(0.17 * fps); d <= 0.17 * fps; d++) top = Math.max(top, sum[j + d] || 0); const mid = top > 0.25 && sum.slice(Math.max(0, j - 9), j).some((x) => x > 0.35) && sum.slice(j + 1, j + 10).some((x) => x > 0.35); if (mid) { const q = 1 - ease(0.14, 0.42, s / top); A[G.shut * n + i] = q; A[G.press * n + i] = 0.8 * q; } }
        for (const g of BLEND) soften(A, G[g] * n, n, 5); for (const g of ['shut', 'press']) { const c = A.slice(G[g] * n, (G[g] + 1) * n); for (let i = 0; i < n; i++) A[G[g] * n + i] = Math.max(c[Math.max(0, i - 1)], c[i], c[Math.min(n - 1, i + 1)]); soften(A, G[g] * n, n, 3); }
        const t0 = o.t0 ?? now(); act = { t0, until: t0 + seconds, plan: { seconds, n, tracks: A, at(t, out) { const x = clamp((t + PRE) * HZ, 0, n - 1.001), i = Math.floor(x), f = x - i; for (let g = 0; g < N; g++) { const q = g * n + i; out[g] = A[q] + (A[q + 1] - A[q]) * f; } return out; } } };
    }

    function follow(fn, t, out) {
        const e = (x) => clamp(+fn(x) || 0), a = Math.max(e(t), 0.8 * e(t + 0.05)); let top = 0; for (let i = 0; i < 8; i++) top = Math.max(top, e(t - 0.04 * i)); const w = (f, p) => 0.5 + 0.5 * Math.sin(6.2832 * (f * t + hash(p, seed))), rd = ease(0.55, 0.95, w(1.7, 1) * (0.6 + 0.4 * w(0.61, 2))), x = Math.sqrt(a);
        out.fill(0); out[G.jaw] = 6.6 * x * (1 - 0.45 * rd); out[G.open] = 8.2 * x * (1 - 0.45 * rd); out[G.round] = 0.85 * rd * x; out[G.wide] = 0.6 * (1 - rd) * w(1.13, 3) * x; out[G.low] = 0.5 * w(1.9, 4); const shut = top > 0.12 ? 1 - ease(0.10, 0.30, a / top) : 0; out[G.shut] = shut; out[G.press] = 0.8 * shut; return out;
    }

    const fade = () => (act || forever ? 1 : state.talk === mouth ? mouth.amount : 0);

    function body() {
        const hum = vrm.humanoid, at = (n) => vrm.scene.getObjectByName(n), T = globalThis.THREE; if (!hum || turnHead) return; turnHead = true; const q = new T.Quaternion(), e = new T.Euler(), orig = hum.update.bind(hum), kept = (n) => { const o = at(n); return o ? { o, was: o.quaternion.clone(), mine: null } : null; };
        const neck = ['neck_01', 'neck_02'].map(kept).filter(Boolean), head = kept('head'), chest = kept('spine_05') || kept('spine_04'), clav = [['L', 1], ['R', -1]].map(([s, x]) => [kept(`clavicle_${s}`), x]).filter(([k]) => k), all = [...neck, head, chest, ...clav.map(([k]) => k)].filter(Boolean); if (!head) return;
        const back = (k) => { if (k.mine && k.o.quaternion.equals(k.mine)) k.o.quaternion.copy(k.was); k.mine = null; }, turn = (k, x, y, z) => { k.was.copy(k.o.quaternion); k.o.quaternion.premultiply(q.setFromEuler(e.set(x, y, z))); (k.mine ||= new T.Quaternion()).copy(k.o.quaternion); };
        hum.update = (...a) => {

            for (const k of all) back(k); orig(...a); const w = fade(); if (!(w > 0)) return; const rad = Math.PI / 180, n = w * v[G.nod] * rad, y = w * v[G.turn] * rad, z = w * v[G.tilt] * rad, b = w * v[G.breath]; if (!(Math.abs(n) + Math.abs(y) + Math.abs(z) + b > 1e-5)) return;
            const s = neck.length ? 0.55 / neck.length : 0, h = neck.length ? 0.45 : 1; for (const k of neck) turn(k, s * n, s * y, s * z); turn(head, h * n + 0.4 * b * rad, h * y, h * z);
            if (b > 1e-4) { if (chest) turn(chest, -1.0 * b * rad, 0, 0); for (const [k, x] of clav) turn(k, 0, 0, x * 1.5 * b * rad); }
        };
    }

    const OVER = 0.18; let over = null; const cut = () => { if (state.talk === mouth && mouth.amount > 0.01) over = { t0: clock, a: mouth.amount, v: Float32Array.from(v) }; };
    const stop = () => { act = null; forever = false; }, off = () => { if (state.talk === mouth) state.talk = null; mouth.rest(); v.fill(0); };
    api.rereadMouth = () => mouth.reread();
    api.say = (o, more) => {
        if (o == null || o === false) { stop(); return api; } if (typeof o === 'string') o = { text: o, ...more }; const was = act; cut(); held = null; forever = false; body();
        if (o.visemes) old(o.visemes, o); else if (o.phones || o.text != null) start(o); else if (o.envelope) {

            const t0 = o.t0 ?? now(), f = typeof o.envelope === 'function' ? o.envelope : null, long = f ? 0 : o.duration ?? o.seconds ?? (o.envelope.values?.length || 0) / (o.envelope.fps || 30), E = f ? null : sampled(o.envelope, long);
            const me = act = { t0, until: f ? (o.duration ? t0 + o.duration : Infinity) : t0 + long, live: f || ((t) => E[Math.floor((t - me.t0) * HZ)] ?? 0), abs: true };
        } else babble(o.t0 ?? now(), o.duration ?? 3, o);
        if (act === was) over = null; else if (act) act.asked = o.t0 == null; return api;
    };
    const babble = (t0, seconds, o = {}) => { const W = [], n = Math.max(1, Math.round(seconds * 2.7)); let i = Math.floor(hash(k, seed) * BABBLE.length); for (let j = 0; j < n; j++) W.push(BABBLE[(i + j) % BABBLE.length] + (j % 9 === 8 && j < n - 1 ? ',' : '')); start({ ...o, text: W.join(' '), seconds, t0 }); };
    api.setTalkEnvelope = (fn) => { held = null; forever = false; act = fn ? { t0: 0, until: Infinity, live: fn } : null; return api; };
    Object.defineProperty(api, 'talking', { configurable: true, enumerable: true, get: () => forever || (!!act && (act.live ? true : now() <= act.until)), set: (x) => { if (x) { if (forever && act) return; cut(); body(); forever = true; babble(now(), 7 + 4 * hash(k, seed)); } else stop(); } });

    Object.defineProperty(api, 'speech', { configurable: true, get: () => act });
    api.holdSound = (name, { part = 0, amount = 1 } = {}) => {
        act = null; forever = false; if (name == null) { held = null; off(); return api; } const s = SOUNDS[name], a = Array.isArray(s) ? s[part] : s; if (!a) throw new Error(`[Bestiary] no sound '${name}' (have: ${Object.keys(SOUNDS).join(' ')})`);
        v.fill(0); GOALS.forEach((g, i) => { v[i] = a[g] || 0; }); mouth.amount = amount; held = name; state.talk = mouth; return api;
    };

    const sums = new Float32Array(N), soft = new Float32Array(N); let sum = 0, top = 0, last = 0, clock = 0;
    state.vowels = {
        takes(n, x) { const s = FIVE[n]; if (!s) return false; if (!act && !held) { sum += x; for (const g of BLEND) sums[G[g]] += x * (s[g] || 0); } return true; },
        done() {
            if (!sum && !top) return; const dt = clamp(clock - last, 0, 0.1), k = 1 - Math.exp(-dt / 0.025), full = Math.min(1.45, sum / 0.68), form = Math.min(1, sum / 0.5) / Math.max(1e-6, sum), size = full / Math.max(1e-6, sum); last = clock; top = Math.max(full, top * Math.exp(-dt / 0.22));
            const shut = top > 0.3 ? 1 - ease(0.16, 0.45, full / top) : 0; for (const g of BLEND) { const i = G[g]; soft[i] += k * (sums[i] * (g === 'jaw' || g === 'open' ? size : form) - soft[i]); } soft[G.shut] += k * (shut - soft[G.shut]); soft[G.press] = 0.8 * soft[G.shut];
            sum = 0; sums.fill(0); if (act || held || top < 0.03) { top = 0; soft.fill(0); if (!act && !held) off(); return; } v.set(soft); mouth.amount = ease(0, 0.2, top); state.talk = mouth;
        },
    };
    let gone = 0;
    const blend = (t) => {
        if (!over) return; const w = 1 - ease(over.t0, over.t0 + OVER, t); if (!(w > 0) || t < over.t0 || held) { over = null; return; }
        for (let i = 0; i < N; i++) v[i] += w * (over.v[i] - v[i]); mouth.amount = state.talk === mouth ? mouth.amount + w * (over.a - mouth.amount) : w * over.a; gone = mouth.amount; state.talk = mouth;
    };
    const speak = {
        step(t) {
            mouth.clock = clock = t; if (held) return; if (!act) { if (state.talk === mouth) { gone = Math.max(0, gone - 0.12); if (gone > 0) mouth.amount = gone; else off(); } return; }
            let u = t - act.t0; if (act.live) { follow(act.live, t, v); const a = act.t0 ? ease(0, 0.12, u) : 1; mouth.amount = a; gone = a; state.talk = mouth; if (t > act.until) act = null; return; }
            if (u > act.plan.seconds + POST) { if (forever) { babble(t, 7 + 4 * hash(k, seed)); u = t - act.t0; } else { act = null; off(); return; } }
            if (u < -PRE) { off(); return; } act.plan.at(u, v); const a = ease(-PRE, -PRE + 0.12, u) * (1 - ease(act.plan.seconds + POST - 0.2, act.plan.seconds + POST, u)); mouth.amount = a; gone = a; state.talk = mouth;
            if (v[G.open] * a > 2) vrm.__mouthMoved = true;

            const g = state.glance; if (g && !(state.focusPoint?.weight > 0) && !(vrm.lookAt?.autoUpdate && vrm.lookAt.target)) { g[0] += v[G.lookX]; g[1] += v[G.lookY]; }
        },
    };
    return {
        mouth,

        late(by) { if (act?.asked) { act.t0 += by; act.until += by; } },
        step(t) {
            if (act) act.asked = false;
            speak.step(t); blend(t);

            const f = turnHead === true ? fade() : 0, D = Math.PI / 180; if (f > 0) state.headTurn = [f * D * (v[G.nod] - 0.6 * v[G.breath]), f * D * v[G.turn], f * D * v[G.tilt]]; else if (state.headTurn) state.headTurn = null;
        },
    };
}
