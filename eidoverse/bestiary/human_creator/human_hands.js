const D = Math.PI / 180, clamp = (x, a, b) => (x < a ? a : x > b ? b : x), soft = (u) => (u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u)), mix = (a, b, f) => a + (b - a) * f;
const FING = ['Index', 'Middle', 'Ring', 'Little'], RAW = ['index', 'middle', 'ring', 'pinky'];

export const SHAPES = {
    ease: [18, 30, 12, -2, 23, 35, 14, 0, 27, 39, 15, -2, 31, 40, 15, -2, 29, 40, 0, 10, 14],
    walk: [22, 34, 14, 0, 28, 40, 16, 0, 32, 44, 17, 0, 35, 44, 17, 0, 28, 42, 0, 12, 18],
    flat: [5, 7, 3, -4.4, 6, 8, 4, 0, 7, 8, 4, -5, 8, 8, 4, -5, 15, 16, 0, 4, 5],
    drape: [14, 24, 10, 0, 16, 26, 11, 0, 18, 27, 11, 0, 20, 27, 11, 1, 38, 30, 0, 8, 12],
    open: [4, 15, 7, 3, 6, 18, 8, 0, 9, 21, 9, 2, 11, 23, 9, 5, 42, 30, 0, 8, 12],
    phone: [24, 40, 22, 0, 30, 44, 22, 0, 34, 46, 22, 0, 38, 44, 20, 0, 40, 60, 0, 12, 20],
    point: [6, 8, 4, 0, 62, 80, 40, 0, 66, 84, 42, 0, 70, 82, 40, 0, 32, 62, 0, 30, 34],
    fist: [80, 98, 60, 0, 84, 99, 60, 0, 86, 99, 60, 0, 88, 96, 58, 0, 61.5, 77, -3, 22, 50],
};

export const CLIPS = {
    idle: ['', ''], stand_breathe: ['', ''], still_breathe: ['', ''], walk: ['walk', 'walk'], run: ['walk', 'walk'],
    hand_to_heart: ['', 'flat'], hand_to_heart_hold: ['', 'flat'], salute: ['', 'flat'], salute_abort: ['', 'flat'], wave_goodbye: ['', 'open'], wave_goodbye_mirror: ['open', ''], phone_raise: ['', 'phone'], phone_raise_hold: ['', 'phone'], phone_raise_mirror: ['phone', ''], phone_raise_mirror_hold: ['phone', ''],
    not_that: ['', 'open'], not_that_mirror: ['open', ''], head_bow: ['', ''], head_bow_hold: ['', ''], look_up: ['', ''], look_up_hold: ['', ''], look_up_sky: ['', ''], look_up_sky_hold: ['', ''], bow_thanks: ['', ''],
    seated: ['drape', 'drape'], stand_to_sit: ['drape', 'drape'], rises: ['', ''], sitting_normal_chair: ['drape', 'drape'],
    crossed: ['flat', 'drape'], hips: ['drape', 'drape'], heart: ['', 'flat'],
};

export const LIES = { hand_to_heart: [null, 'trunk'], hand_to_heart_hold: [null, 'trunk'], seated: ['leg', 'leg'], sitting_normal_chair: ['leg', 'leg'], stand_to_sit: ['leg', 'leg'], salute: [null, 'brow'], crossed: ['ribs', 'crook'], hips: ['hip', 'hip'], heart: [null, 'trunk'] };

const WORDS = { crossed: [0.95, 0.30], hips: [0.75, 0.06], heart: [0.80, 0] };

export const ARM_WORDS = { arms_crossed: 'crossed', hands_on_hips: 'hips', hand_on_heart: 'heart' };

export const GESTURES = ['hand_to_heart', 'salute', 'wave_goodbye', 'not_that', 'bow_thanks', 'head_bow', 'look_up'];

const HANDS = { TAKES: [0.085, 0.080, 0.090, 0.100, 0.110], LATER: [0.02, 0, 0.025, 0.05, 0.075], NEAR: 0.10, FAR: 0.34, TREMOR: 1.2 };

const SEAT = [3, 0, 2, 2];
export function handRig(T, at, side) {
    const s = side === 'left' ? 'L' : 'R', P = (n) => at(`${n}_${s}`), V = (a) => new T.Vector3(...a); if (!P('index_01') || !P('middle_01') || !P('thumb_01') || !P('pinky_02')) return null;
    const p = {}; for (const n of ['hand', 'thumb_01', 'thumb_02', 'thumb_03', ...RAW.flatMap((f) => [`${f}_01`, `${f}_02`, `${f}_03`])]) p[n] = V(P(n)); const to = (a, b) => p[b].clone().sub(p[a]).normalize(), cross = (a, b) => new T.Vector3().crossVectors(a, b);
    const across = to('index_01', 'pinky_01'), along = to('hand', 'middle_01'), facing = cross(along, across).normalize(); if (facing.y > 0) facing.negate(); const dm = to('middle_01', 'middle_02');
    const fingers = RAW.map((f) => { const d = to(`${f}_01`, `${f}_02`), sgn = cross(dm, p[`${f}_01`].clone().sub(p.middle_01)).dot(facing) >= 0 ? 1 : -1; const k = RAW.indexOf(f), fan = Math.acos(clamp(d.dot(dm), -1, 1)) / D; return { d, flex: cross(d, facing).normalize(), sgn, seat: SEAT[k] - fan }; });
    const dt = to('thumb_01', 'thumb_02'), di = to('index_01', 'index_02'), add = cross(dt, di).normalize(), flexT = cross(dt, facing).normalize().add(add).normalize(), ray = along.clone().multiplyScalar(0.43).addScaledVector(to('hand', 'index_01'), 0.57).normalize(), rad = across.clone().negate(), cr = rad.sub(ray.clone().multiplyScalar(rad.dot(ray))).normalize(), cn = cross(ray, cr); if (cn.dot(facing) < 0) cn.negate();
    return { side, facing, along, across, fingers, dt, flexT, ray, cr, cn, pulp: cross(flexT, dt).normalize() };
}

export const PALM = [[-0.80, 0, 0.0185], [0.66, 0, 0.0175], [0.55, 0.026, 0.0165], [0.45, -0.030, 0.0165], [-0.30, 0.021, 0.0240], [-0.35, -0.022, 0.0210]];
export function fleshReader(T, body, side) {
    const s = side === 'left' ? 'L' : 'R', g = body.geometry.attributes, SI = g.skinIndex, SW = g.skinWeight, palm = new RegExp(`^(hand|(index|middle|ring|pinky)_metacarpal|thumb_01)_${s}$`), who = body.skeleton.bones.map((b) => { const m = /^(index|middle|ring|pinky)_0[123]_([LR])$/.exec(b.name); return m ? (m[2] === s ? 1 + RAW.indexOf(m[1]) : 0) : palm.test(b.name) ? 5 : 0; }), ids = [[], [], [], [], []], sum = [0, 0, 0, 0, 0, 0];
    for (let i = 0; i < g.position.count; i++) { let any = false; for (let k = 0; k < 4; k++) if (who[SI.getComponent(i, k)]) { any = true; break; } if (!any) continue; sum.fill(0); for (let k = 0; k < 4; k++) sum[who[SI.getComponent(i, k)]] += SW.getComponent(i, k); for (let k = 1; k < 6; k++) if (sum[k] > 0.5) ids[k - 1].push(i); }
    return (at, rig, l, size) => {
        const P = body.geometry.attributes.position, V = (a) => new T.Vector3(...a), p = V([0, 0, 0]), GIVES = -0.0016, out = { fingers: [], ends: [], palm: [] };
        for (let f = 0; f < 4; f++) {
            const [a, b, c] = [1, 2, 3].map((k) => V(at(`${RAW[f]}_0${k}_${s}`))), d1 = b.clone().sub(a).normalize(), d2 = c.clone().sub(b).normalize(); let end = 0; for (const i of ids[f]) end = Math.max(end, p.fromBufferAttribute(P, i).sub(c).dot(d2)); if (!(end > 0.012)) end = 0.022 * size;
            const X = [a.clone().lerp(b, 0.55), b, b.clone().lerp(c, 0.55), c, c.clone().addScaledVector(d2, 0.55 * end), c.clone().addScaledVector(d2, 0.85 * end)], deep = [0.0135, 0.0130, 0.0120, 0.0110, 0.0105, 0.0070].map((x) => x * size);
            X.forEach((x, k) => { const d = k < 2 ? d1 : d2, n = rig.facing.clone().addScaledVector(d, -rig.facing.dot(d)).normalize(); let m = 0; for (const i of ids[f]) { p.fromBufferAttribute(P, i).sub(x); if (Math.abs(p.dot(d)) < 0.0045) m = Math.max(m, p.dot(n)); } if (m > 0.003) deep[k] = m - GIVES; });
            out.fingers.push(deep); out.ends.push(end);
        }
        const w = V(at(`hand_${s}`)); for (const [b0, b1, d] of PALM) { const x = w.clone().addScaledVector(rig.along, (1 + b0) * l).addScaledVector(rig.across, -b1 * size); let m = 0; for (const list of ids) for (const i of list) { p.fromBufferAttribute(P, i).sub(x); const h = p.dot(rig.facing); if (h > m && p.lengthSq() - h * h < 6.4e-5) m = h; } out.palm.push(m > 0.006 ? m : d * size); }
        return out;
    };
}

export function installHands(T, { ctrl, bone, rig, state, dressing, sides = [true, true] }) {
    const V = () => new T.Vector3(), Q = () => new T.Quaternion(), q = Q(), z = Q(), v = V(), w = V(), N = 21;
    const hands = ['left', 'right'].map((s, i) => { const r = sides[i] && rig[i], n = (k) => bone(s + k), J = r ? { hand: n('Hand'), low: n('LowerArm'), up: n('UpperArm'), f: FING.map((f) => ['Proximal', 'Intermediate', 'Distal'].map((k) => n(f + k))), t: ['ThumbMetacarpal', 'ThumbProximal', 'ThumbDistal'].map(n) } : null; return { i, r, J: J && J.f.flat().concat(J.t).every(Boolean) ? J : null, now: null, slow: new Float64Array(N), want: new Float64Array(N), late: Array.from({ length: 12 }, () => new Float64Array(N)), at: 0, own: new Float64Array(N), place: V(), home: V(), known: false, w: 0, off: new Float64Array(N), touched: false }; });

    const wrist = (h, to) => { q.copy(h.J.up.quaternion); to.copy(h.J.low.position).applyQuaternion(q); q.multiply(h.J.low.quaternion); return to.add(v.copy(h.J.hand.position).applyQuaternion(q)); };

    const own = (h, to) => {
        const c = [0, 0, 0, 0]; for (let k = 0; k < 4; k++) { const f = h.r.fingers[k]; let sum = 0; for (let j = 0; j < 2; j++) { v.copy(f.d).applyQuaternion(h.J.f[k][j].quaternion); sum += Math.atan2(v.dot(h.r.facing), Math.hypot(v.dot(f.d), 1e-6) * Math.sign(v.dot(f.d) || 1)) / D; } c[k] = clamp(sum, 0, 185); }
        const rest = (c[1] + c[2] + c[3]) / 3, m = (c[0] + 3 * rest) / 4; let A, B, f; if (c[0] < 45 && rest > 95) { A = SHAPES.open; B = SHAPES.point; f = clamp((rest - 60) / 60, 0, 1); } else if (m < 58) { A = SHAPES.open; B = SHAPES.ease; f = clamp((m - 16) / 42, 0, 1); } else { A = SHAPES.ease; B = SHAPES.fist; f = clamp((m - 58) / 122, 0, 1); } for (let k = 0; k < N; k++) to[k] = mix(A[k], B[k], f); return to;
    };
    const says = () => { const cc = ctrl?.charCtrl; if (!cc) return 'idle'; const e = cc._activeEmote; if (e) return e === 'sit_to_stand' || (e === 'stand_to_sit' && cc._emoteActions?.[e]?.timeScale < 0) ? 'rises' : e; if (cc._seated) return 'seated'; const s = ctrl.getState?.() ?? ctrl.state; return ctrl.isManeuvering || cc.isManeuvering ? 'own' : s === 'running' ? 'run' : s === 'walking' ? 'walk' : 'idle'; };

    const told = () => { const word = state?.(), clip = says(); if (word && WORDS[word] && dressing?.() && !lies.some((l) => l.sure && l.w > 0)) return clip; if (!word || !WORDS[word] || !/^(stand_to_sit|rises|seated|sitting)/.test(clip)) return word ?? clip; const a = ctrl?.charCtrl?._emoteActions?.[ctrl.charCtrl._activeEmote]; return word === 'heart' && clip !== 'rises' && !a?.isRunning?.() ? word : clip; };
    const lies = [0, 1].map(() => ({ on: 'leg', w: 0, t: 0, go: false, sure: false, wait: 0, late: 0, takes: [0.32, 0.45] }));
    const api = { enabled: true, hands, says, write, lies, lays: (i) => !!(hands[i].J && (LIES[told()]?.[i] || lies[i].w > 0)) };
    let t = 0, step = 1 / 30;

    function lay(h, x) {
        const { r, J } = h; for (let k = 0; k < 4; k++) { const f = r.fingers[k], o = 4 * k; J.f[k][0].quaternion.setFromAxisAngle(r.facing, f.sgn * x[o + 3] * D).multiply(z.setFromAxisAngle(f.flex, x[o] * D)); J.f[k][1].quaternion.setFromAxisAngle(f.flex, x[o + 1] * D); J.f[k][2].quaternion.setFromAxisAngle(f.flex, x[o + 2] * D); }
        const o = x[16] * D, a = x[17] * D; w.copy(r.ray).multiplyScalar(Math.cos(o)).addScaledVector(r.cr, Math.sin(o) * Math.cos(a)).addScaledVector(r.cn, Math.sin(o) * Math.sin(a)).normalize(); J.t[0].quaternion.setFromUnitVectors(r.dt, w).multiply(z.setFromAxisAngle(r.dt, x[18] * D)); J.t[1].quaternion.setFromAxisAngle(r.flexT, x[19] * D); J.t[2].quaternion.setFromAxisAngle(r.flexT, x[20] * D);
    }
    function write(dt, still = 0, held = null) {
        if (!api.enabled) return; dt = clamp(dt || 1 / 30, 1e-4, 0.1); t += dt; step = dt; const name = told(), asks = CLIPS[name];
        for (const h of hands) {

            { const L = LIES[name]?.[h.i] ?? null, W = WORDS[name], l = lies[h.i]; if (L && l.t <= 0 && (l.on !== L || l.sure !== !!W || !l.go)) { l.on = L; l.sure = !!W; l.takes = W ? [W[0], W[0]] : [0.32, 0.45]; l.late = W ? W[1] : 0; } const go = !!L && L === l.on && l.sure === !!W; if (go !== l.go) { l.go = go; l.wait = (go ? h.i === 1 : l.on === 'ribs' || h.i === 1 && l.on !== 'crook') ? l.late : 0; } if (l.wait > 0) l.wait -= dt; else l.t = clamp(l.t + (go ? dt / l.takes[0] : -dt / l.takes[1]), 0, 1); l.w = l.t * l.t * l.t * (l.t * (6 * l.t - 15) + 10); }
            if (!h.J) continue; const mine = asks ? asks[h.i] : null, S = mine === '' ? SHAPES.ease : mine ? SHAPES[mine] : null;

            const theirs = (name === 'own' || held?.[h.i ? 'R' : 'L']) && !(lies[h.i].w > 0), all = (h.all ??= h.J.f.flat().concat(h.J.t)); h.mine = clamp((h.mine ?? (theirs ? 0 : 1)) + (theirs ? -dt : dt) / 0.25, 0, 1); if (h.mine <= 0) { h.now = null; continue; } if (h.mine < 1) { h.his ??= all.map(() => new T.Quaternion()); all.forEach((b, k) => h.his[k].copy(b.quaternion)); }
            wrist(h, h.place); if (!h.known || still > 0.9) { if (!h.known) h.home.copy(h.place); else h.home.lerp(h.place, 1 - Math.exp(-dt / 0.4)); h.known = true; }
            const far = S === SHAPES.ease || S === SHAPES.walk || S === SHAPES.phone ? 1 : soft((h.place.distanceTo(h.home) - HANDS.NEAR) / (HANDS.FAR - HANDS.NEAR)); own(h, h.own); const A = SHAPES.ease, B = S || h.own; for (let k = 0; k < N; k++) h.want[k] = S ? mix(A[k], B[k], far) : B[k];
            if (!h.now) { h.now = Float64Array.from(h.want); h.slow.set(h.want); for (const l of h.late) l.set(h.want); }

            h.at = (h.at + 1) % 12; h.late[h.at].set(h.want);
            for (let k = 0; k < N; k++) { const f = k < 16 ? 1 + (k >> 2) : 0, back = clamp(Math.round(HANDS.LATER[f] / dt), 0, 11), e = 1 - Math.exp(-dt / (0.5 * HANDS.TAKES[f])); h.slow[k] += (h.late[(h.at - back + 12) % 12][k] - h.slow[k]) * e; h.now[k] += (h.slow[k] - h.now[k]) * e; }

            let x = h.now; if (!h.touched) { const f = Math.exp(-dt / 0.06); let any = false; for (let k = 0; k < N; k++) { h.off[k] *= f; if (Math.abs(h.off[k]) > 0.05) any = true; } if (any) { for (let k = 0; k < N; k++) h.want[k] = h.now[k] + h.off[k]; x = h.want; } } h.touched = false;
            lay(h, x); if (h.mine < 1) { const f = soft(h.mine); all.forEach((b, k) => b.quaternion.slerp(h.his[k], 1 - f)); }
        }
    }
    api.lay = lay;

    let PIV = null; api.pivots = (T = PIV) => { if (!T) return; PIV = T; for (const h of hands) if (h.J) { const k = h.J.f[1][0].position.length() * 1000 / T.hand_mm / 1000, s = h.i ? -1 : 1; h.piv = RAW.map((f) => T[f].map(([a, b, c]) => new T3(s * a * k, b * k, c * k))); } };
    const T3 = T.Vector3, u = V(), step3 = (h, k, j, R, turn, from, to) => { const c = h.piv?.[k][j], r = h.J.f[k][j].position; to.copy(r); if (c) to.add(c).sub(u.copy(c).applyQuaternion(turn)); return to.applyQuaternion(R).add(from); };
    const p0 = V(), p1 = V(), p2 = V(), p3 = V(), z1 = Q(), z2 = Q(), A1 = new Float64Array(4), A2 = new Float64Array(4), B = new Float64Array(4), C = new Float64Array(4), C2 = new Float64Array(4), A3 = new Float64Array(4), R1 = Q(), R2 = Q(), R3 = Q(), y = new Float64Array(N);

    api.again = (i) => { const h = hands[i]; if (!h.J || !h.now || h.mine < 1 || !h.rest) return; for (let k = 0; k < N; k++) h.off[k] = h.rest[k] - h.now[k]; h.touched = true; lay(h, h.rest); };
    api.calm = (i) => !(hands[i].turns > 0.9);

    let grip = 0; const y0 = new Float64Array(N);
    api.settle = (i, W, G, gap, focus, much, how) => {
        const h = hands[i]; if (!h.J || !h.now || h.mine < 1) return; grip = soft((much - 0.965) / 0.03); if (much < 0.98) { solve(h, W, G, gap, focus, 0, how); y0.set(y); } if (much > 0.02) solve(h, W, G, gap, focus, 1, how); if (much > 0.02 && much < 0.98) for (let k = 0; k < N; k++) y[k] = mix(y0[k], y[k], much);

        { const f = 1 - Math.exp(-step / 0.055), most = 260 * step; for (let k = 0; k < N; k++) if (k < 16 ? k % 4 < 3 : k !== 18) { h.off[k] += clamp((y[k] - h.now[k] - h.off[k]) * f, -most, most); y[k] = h.now[k] + h.off[k]; } else y[k] = h.now[k] + h.off[k]; } h.touched = true;
        h.turns = h.rest ? 0 : 99; h.rest ??= new Float64Array(N); for (let k = 0; k < N; k++) { h.turns = Math.max(h.turns, Math.abs(y[k] - h.rest[k])); h.rest[k] = y[k]; } lay(h, y);
    };

    const UP = [[null, -8, 4, 4], [40, -14, 0, 0], [42, -20, -3, -4], [44, -26, -5, -8], [22, 6], [12, 8]];

    function solve(h, W, G, gap, focus, w, how) {
        const { r, J } = h, size = J.f[1][1].position.length() / 0.046, e = 1; y.set(h.now);

        const until = (lo, hi, base, clear, was = 0) => { if (w < 0.02) { if (clear(base) >= 0) return base; hi = (Math.abs(was) > 1.5 ? was < 0 : clear(base - 4) > clear(base + 4)) ? base : hi; if (hi !== base) { let a = base, b = hi; if (clear(b) < 0) return base; for (let n = 0; n < 7; n++) { const m = (a + b) / 2; if (clear(m) >= 0) b = m; else a = m; } return b; } } else if (clear(hi) >= 0) return 999; if (clear(lo) < 0) return lo; let a = lo, b = hi; for (let n = 0; n < 8; n++) { const m = (a + b) / 2; if (clear(m) >= 0) a = m; else b = m; } return a; };

        const F0 = h.flesh, deepOf = (k, j) => F0 ? F0.fingers[k][j] : [0.0135, 0.0130, 0.0120, 0.0110, 0.0105, 0.0070][j] * size, endOf = (k) => (F0 ? F0.ends[k] : 0.022 * size), under = (p, R, deep) => { const ball = 0.5 * (deep + 0.0025); return gap(v.copy(r.facing).applyQuaternion(R).multiplyScalar(deep - ball).add(p)) - ball; }, room = (a, b, R, k, j) => Math.min(under(u.copy(a).lerp(b, 0.55), R, deepOf(k, j)), under(b, R, deepOf(k, j + 1)));
        const ends = (c, k) => { const L = endOf(k); p3.copy(c.f.d).applyQuaternion(R3); return Math.min(under(u.copy(p2).addScaledVector(p3, 0.55 * L), R3, deepOf(k, 4)), under(u.copy(p2).addScaledVector(p3, 0.85 * L), R3, deepOf(k, 5))); };

        const together = (j, step) => { let any = false; for (let k = 0; k < 4; k++) if (B[k] < 900) any = true; for (let k = 0; k < 4; k++) { let m = B[k]; for (let n = 0; n < 4; n++) m = Math.min(m, B[n] + step * Math.abs(n - k)); C[k] = any ? m : h.now[4 * k + j]; } B.set(C); };
        const base = (k, j) => h.now[4 * k + j], S = (k) => { const f = r.fingers[k], F = J.f[k]; q.setFromAxisAngle(r.facing, f.sgn * (h.now[4 * k + 3] + f.seat) * D); focus(p3.copy(f.d).multiplyScalar(0.045 * size).add(F[0].position).applyQuaternion(G).add(W), 0.105 * size); return { f, first: (a) => { z1.copy(q).multiply(z.setFromAxisAngle(f.flex, a * D)); step3(h, k, 0, G, z1, W, p0); R1.copy(G).multiply(z1); step3(h, k, 1, R1, z2.identity(), p0, p1); }, second: (a) => { z2.setFromAxisAngle(f.flex, a * D); step3(h, k, 1, R1, z2, p0, p1); R2.copy(R1).multiply(z2); step3(h, k, 2, R2, z2.identity(), p1, p2); } }; };

        for (let k = 0; k < 4; k++) { const c = S(k); B[k] = until(Math.min(-6, base(k, 0) - (how.back ?? 14)), Math.min(78, base(k, 0) + how.reach[0]), base(k, 0), (a) => { c.first(a); c.second(4); R3.copy(R2); return Math.min(room(p0, p1, R1, k, 0), room(p1, p2, R2, k, 2), ends(c, k)); }, h.off[4 * k]); if (how.curl && B[k] > 900) B[k] = Math.min(78, base(k, 0) + how.curl[0] * grip); } together(0, how.step[0]); for (let k = 0; k < 4; k++) A1[k] = B[k];

        const fronts = () => {
            for (let k = 0; k < 4; k++) { const c = S(k); c.first(A1[k]); B[k] = until(-2, Math.min(92, base(k, 1) + how.reach[1]), base(k, 1), (a) => { c.second(a); R3.copy(R2); return Math.min(room(p1, p2, R2, k, 2), ends(c, k)); }, h.off[4 * k + 1]); if (how.curl && B[k] > 900) B[k] = Math.min(92, base(k, 1) + how.curl[1] * grip); } together(1, how.step[1]); for (let k = 0; k < 4; k++) A2[k] = B[k];
            for (let k = 0; k < 4; k++) { const c = S(k); c.first(A1[k]); c.second(A2[k]); B[k] = until(-8, Math.min(45, 0.7 * Math.max(0, A2[k]) + 8, base(k, 2) + how.reach[2]), Math.min(base(k, 2), 0.55 * A2[k] + 4), (a) => { z2.setFromAxisAngle(c.f.flex, a * D); step3(h, k, 2, R2, z2, p1, p2); R3.copy(R2).multiply(z2); return ends(c, k); }, h.off[4 * k + 2]); } together(2, how.step[2]);
        }; fronts();
        { let out = 0; const X = C2; for (let k = 0; k < 4; k++) { const c = S(k); c.first(A1[k]); c.second(A2[k]); z2.setFromAxisAngle(c.f.flex, B[k] * D); step3(h, k, 2, R2, z2, p1, p2); R3.copy(R2).multiply(z2); const g = ends(c, k); X[k] = g < 0 ? Math.min(16, -g / (0.088 * size) / D * 1.25) : 0;

            const mid = Math.min(under(u.copy(p1).lerp(p2, 0.28), R2, deepOf(k, 1)), under(u.copy(p1).lerp(p2, 0.80), R2, deepOf(k, 3)), under(u.copy(p0).lerp(p1, 0.80), R1, deepOf(k, 1)), under(u.copy(p2).addScaledVector(p3.copy(c.f.d).applyQuaternion(R3), 0.25 * endOf(k)), R3, deepOf(k, 3))); if (mid < 0) X[k] = Math.max(X[k], Math.min(20, -mid / (0.052 * size) / D * 1.2)); out += X[k]; } if (out > 0) { for (let k = 0; k < 4; k++) B[k] = A1[k] - X[k]; together(0, how.step[0]); A1.set(B); fronts();                                                                                     } }

        if (w >= 0.02 || how.reach[3]) {
            const c = [0.004, 0.0112], put3 = (az) => { const a = az * D, o = y[16] * D; p3.copy(r.ray).multiplyScalar(Math.cos(o)).addScaledVector(r.cr, Math.sin(o) * Math.cos(a)).addScaledVector(r.cn, Math.sin(o) * Math.sin(a)).normalize(); z1.setFromUnitVectors(r.dt, p3).multiply(z.setFromAxisAngle(r.dt, y[18] * D)); p0.copy(J.t[0].position).applyQuaternion(G).add(W); R1.copy(G).multiply(z1); p1.copy(J.t[1].position).applyQuaternion(R1).add(p0); R2.copy(R1).multiply(z.setFromAxisAngle(r.flexT, y[19] * D)); p2.copy(J.t[2].position).applyQuaternion(R2).add(p1); R3.copy(R2).multiply(z.setFromAxisAngle(r.flexT, y[20] * D)); p3.copy(r.dt).multiplyScalar(0.026 * size).applyQuaternion(R3).add(p2);
                const ball = (p, R) => gap(v.copy(r.pulp).multiplyScalar(c[0] * size).applyQuaternion(R).add(p)) - c[1] * size; return Math.min(ball(u.copy(p1).lerp(p2, 0.5), R2), ball(p2, R3), ball(u.copy(p2).lerp(p3, 0.6), R3)); };
            put3(y[17]); focus(u.copy(p1).lerp(p3, 0.6), 0.09 * size); const a = until(Math.max(2, y[17] - 22), y[17] + how.reach[3], y[17], put3); if (a < 900) y[17] = mix(h.now[17], a, e); let best = put3(y[17]), open = y[16]; const from = open; for (let n = 1; n < 8 && best < 0; n++) { y[16] = from + (n & 1 ? 1 : -1) * 3 * ((n + 1) >> 1) * e; const g = put3(y[17]); if (g > best + 3e-4) { best = g; open = y[16]; } } y[16] = open;

            if (w > 0.5) {
                const in_ = (x) => Math.min(0, x), whole = (az) => { put3(az); const at = (p, R) => gap(v.copy(r.pulp).multiplyScalar(c[0] * size).applyQuaternion(R).add(p)) - c[1] * size; return in_(at(u.copy(p1).lerp(p2, 0.5), R2)) + in_(at(p2, R3)) + in_(at(u.copy(p2).lerp(p3, 0.6), R3)) + in_(at(p1, R1) + 0.003) + in_(gap(u.copy(p0).lerp(p1, 0.7)) - 0.010 * size); }, k0 = [y[16], y[17], y[19], y[20]]; let g0 = whole(k0[1]);
                if (g0 < -0.005) { let pick = null, most = g0 + (h.up === undefined ? 0.003 : 0); for (let n = 0; n < UP.length; n++) { if (n > 0 && n < 4 && !how.lift) continue; const [o, az, kn, en] = UP[n]; y[16] = o ?? k0[0]; y[19] = kn ?? k0[2]; y[20] = en ?? k0[3]; const g = whole(az) + (h.up === n ? 0.003 : 0) - 0.0005 * n; if (g > most) { most = g; pick = n; } } h.up = pick ?? undefined; if (pick === null) { [y[16], y[17], y[19], y[20]] = k0; } else { const q = UP[pick]; y[16] = q[0] ?? k0[0]; y[17] = q[1]; y[19] = q[2] ?? k0[2]; y[20] = q[3] ?? k0[3]; } } else h.up = undefined;
            }
        }
        for (let k = 0; k < 4; k++) { const o = 4 * k; y[o] = mix(h.now[o], A1[k], e); y[o + 1] = mix(h.now[o + 1], A2[k], e); y[o + 2] = mix(h.now[o + 2], B[k], e); }
    }
    return api;
}
