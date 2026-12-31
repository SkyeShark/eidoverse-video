const D = Math.PI / 180, clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
const hash = (k, s) => { let a = (Math.imul((s | 0) + 1, 0x9E3779B1) ^ Math.imul((k | 0) + 1, 0x85EBCA77)) >>> 0; a = Math.imul(a ^ (a >>> 15), a | 1); a ^= a + Math.imul(a ^ (a >>> 7), a | 61); return ((a ^ (a >>> 14)) >>> 0) / 4294967296; };
const soft = (u) => (u <= 0 ? 0 : u >= 1 ? 1 : u * u * u * (u * (6 * u - 15) + 10));

const KNOT = [7, 2.9, 1.2, 0.5];
function wander(t, k, seed, a) {
    let x = 0;
    for (let j = 0; j < 4; j++) {
        if (!a[j]) continue;
        const c = 4 * k + j, p = t / KNOT[j] + 19 * hash(c, seed + 3), i = Math.floor(p), u = p - i, v = 1 - u, h = (n) => 2 * hash(Math.imul(i + n, 211) + c, seed + 7) - 1;
        x += a[j] / 6 * (v * v * v * h(0) + (3 * u * u * u - 6 * u * u + 4) * h(1) + (3 * v * v * v - 6 * v * v + 4) * h(2) + u * u * u * h(3));
    }
    return x;
}
export const STAND = {
    SWAY: { side: [0.70, 0.40, 0.42, 0.40], front: [0.55, 0.75, 0.70, 0.52] },
    TRUNK: { side: [0.3, 0.3, 0.15, 0.25], front: [0.4, 0.7, 0.2, 0.35], turn: [0.7, 0.3, 0.1, 0.4] },
    HEAD: { nod: [0.5, 1.2, 0.4, 0.5], turn: [0.9, 0.7, 0.2, 0.5], tilt: [0.5, 0.6, 0.2, 0.3], EVERY: 4.6, FAR: [1.2, 6.5], NOD: [-2.4, 2.8], TILT: 2.4, WITH: 0.28 },
    CHANGE: { EVERY: 10.5, FIRST: 4, LOAD: [0.50, 1], OVER: 0.62, STAY: 0.26, ROLL: [2.0, 4.4], TAKES: [1.1, 1.9] },
    ARMS: { out: [0.6, 0.9, 0.7, 0.2], front: [1.0, 1.5, 0.9, 0.3], bend: [1.4, 1.6, 0.8, 0.2], BEND: [-2, 8], OUT: [-0.4, 1.4], FRONT: [-2.5, 3] },
    FINGERS: { wave: [4, 4, 1.2, 0], CLOSE: [-4, 9] }, BREATH: { EVERY: 4.3, CHEST: 1.3, SHOULDER: 0.6 },
    UP: { LEGS: 1.5, TRUNK: -2, MOST: [6, 7], GESTURE: 0.5, SHOULDERS: 0.8 },
};

const LOOKTO = { EYES: 24, UP: 20, HEAD: [0.55, 0.35, 50], CHEST: [38, 0.55], HIPS: [60, 0.35], NECK: 62, MOST: 135, LATER: [0.05, 0.14, 0.20], TAKES: [0.28, 0.44, 0.52], PER: [0.0046, 0.007, 0.008] };

export function standing(vrm, ctrl) { const own = vrm.scene.userData.armsHang; if (own !== undefined) return clamp(+own || 0, 0, 1); const a = ctrl?.charCtrl?._actions?.idle; return a && a.enabled !== false && a.isRunning?.() !== false ? clamp(a.getEffectiveWeight?.() ?? 0, 0, 1) : 0; }

export function wayOf(seed = 1) {
    const S = STAND, C = S.CHANGE, H = S.HEAD, pick = ([a, b], r) => a + (b - a) * r, kept = [], keptH = [];

    const way = (n) => {
        const at = kept.find((x) => x.n === n); if (at) return at; const r = (i) => hash(61 * n + i, seed + 13);
        const w = n <= 0 ? { n, home: 1, load: 1, roll: 0, turn: 0, twist: 0, slump: 0, fore: 0, against: 0, tilt: 0, arms: [0, 0, 0, 0, 0, 0], close: [0, 0], takes: 1 }
            : { n, home: 0, load: (n & 1 ? -1 : 1) * (r(1) < C.STAY && n > 1 ? -1 : 1) * pick(C.LOAD, r(2)), roll: pick(C.ROLL, r(3)), turn: 4 * (r(4) - 0.5), twist: 5 * (r(5) - 0.5), slump: pick([-1.4, 2.4], r(6)), fore: 0.014 * (r(7) - 0.45), against: pick([0.25, 0.6], r(8)), tilt: 2.4 * (r(9) - 0.5),
                arms: [pick(S.ARMS.OUT, r(10)), pick(S.ARMS.OUT, r(11)), pick(S.ARMS.FRONT, r(12)), pick(S.ARMS.FRONT, r(13)), pick(S.ARMS.BEND, r(14)), pick(S.ARMS.BEND, r(15))], close: [pick(S.FINGERS.CLOSE, r(16)), pick(S.FINGERS.CLOSE, r(17))], takes: pick(C.TAKES, r(18)) };
        kept.unshift(w); if (kept.length > 4) kept.pop(); return w;
    };
    const look = (n) => { const at = keptH.find((x) => x.n === n); if (at) return at; const r = (i) => hash(37 * n + i, seed + 29), w = n < 0 ? { n, p: [0, 0, 0], takes: 1 } : { n, p: [pick(H.NOD, r(1)), (r(2) < 0.5 ? -1 : 1) * pick(H.FAR, r(3) ** 1.5), H.TILT * (2 * r(4) - 1)], takes: pick([0.5, 1.1], r(5)) }; keptH.unshift(w); if (keptH.length > 4) keptH.pop(); return w; };

    const begins = (n, every, first, s) => first + (n - 1 + 0.18 + 0.64 * hash(n, seed + s)) * every, last = (t, every, first, s) => { const n = Math.floor((t - first) / every) + 1; return t >= begins(n, every, first, s) ? n : n - 1; };
    const o = { A: null, B: null, hip: 1, top: 1, sway: [0, 0],
        chest: [0, 0, 0], head: [0, 0, 0], breath: 0, arms: [0, 1].map(() => ({ out: 0, front: 0, bend: 0 })), fingers: [new Float64Array(5), new Float64Array(5)] };
    const mix = (a, b, e) => a + (b - a) * e, F = S.FINGERS.wave, AR = S.ARMS, W = (k, a) => wander(o.t, k, seed, a);
    o.at = (t, since = t, sway = 1) => {
        o.t = t; const n = Math.max(0, last(since, C.EVERY, C.FIRST, 41)), B = way(n), A = way(n - 1), t0 = begins(n, C.EVERY, C.FIRST, 41), e = (late) => (n <= 0 ? 1 : soft((since - t0 - late) / B.takes)), hand = e(0.22);
        o.A = A; o.B = B; o.hip = e(0); o.top = e(0.10);
        o.sway[0] = sway * W(1, S.SWAY.side); o.sway[1] = sway * W(2, S.SWAY.front); o.chest[0] = W(3, S.TRUNK.front); o.chest[1] = W(4, S.TRUNK.turn); o.chest[2] = W(5, S.TRUNK.side);
        const m = last(since, H.EVERY, 1.2, 43), Q = look(m), R = look(m - 1), f = soft((since - begins(m, H.EVERY, 1.2, 43)) / Q.takes); o.head[0] = mix(R.p[0], Q.p[0], f) + W(6, H.nod); o.head[1] = mix(R.p[1], Q.p[1], f) + W(7, H.turn); o.head[2] = mix(R.p[2], Q.p[2], f) + W(8, H.tilt);
        for (let i = 0; i < 2; i++) { const a = o.arms[i], g = o.fingers[i]; a.out = mix(A.arms[i], B.arms[i], hand) + W(9 + i, AR.out); a.front = mix(A.arms[2 + i], B.arms[2 + i], hand) + W(11 + i, AR.front); a.bend = mix(A.arms[4 + i], B.arms[4 + i], hand) + W(13 + i, AR.bend); const c = mix(A.close[i], B.close[i], hand); for (let j = 0; j < 5; j++) g[j] = (j ? 1 : 0.35) * (c + W(16 + 5 * i + j, F)); }

        const u = t / S.BREATH.EVERY + 0.9 * wander(t, 26, seed, [0.5, 0, 0, 0]), x = u - Math.floor(u); o.breath = (1 + wander(t, 27, seed, [0.9, 0.5, 0, 0])) * (x < 0.40 ? soft(x / 0.40) : 1 - soft((x - 0.40) / 0.48));
        return o;
    };
    return o;
}

export function installStand(vrm, ctrl, opts = {}) {
    const T = globalThis.THREE, hum = vrm?.humanoid; if (!T || !hum || !ctrl) return null;
    const N = (n) => hum.getNormalizedBoneNode(n), hips = N('hips'), trunk = ['spine', 'chest', 'upperChest'].map(N).filter(Boolean), neck = N('neck'), head = N('head'), collar = [N('leftShoulder'), N('rightShoulder')], arms = [N('leftUpperArm'), N('rightUpperArm')], UP = STAND.UP;
    const legs = ['left', 'right'].map((s) => ({ thigh: N(s + 'UpperLeg'), shin: N(s + 'LowerLeg'), foot: N(s + 'Foot') })); if (!hips || !trunk.length || !head || legs.some((l) => !l.thigh || !l.shin || !l.foot)) return null;
    const V = () => new T.Vector3(), Q = () => new T.Quaternion(), state = vrm.scene.userData, me = wayOf(opts.seed ?? 1);
    for (const l of legs) Object.assign(l, { H: V(), A: V(), H1: V(), out: V(), tq: Q(), fq: Q(), a: 0, b: 0, flex: 0 });

    const FING = [['Thumb', 'Metacarpal', 'Proximal', 'Distal'], ...['Index', 'Middle', 'Ring', 'Little'].map((f) => [f, 'Proximal', 'Intermediate', 'Distal'])], fingers = opts.fingers === false ? [] : ['left', 'right'].flatMap((s, i) => FING.flatMap(([f, ...j], n) => j.map((x, c) => ({ q: N(s + f + x)?.quaternion, i, n, k: (i ? 1 : -1) * [0.55, 1, 0.6][c] })).filter((x) => x.q)));
    const P0 = Q(), P1 = Q(), dR = Q(), B0 = Q(), B1 = Q(), C0 = Q(), Z0 = Q(), q = Q(), z = Q(), v = V(), m = V(), wroteP = V(), baseP = V(), wroteQ = Q(), baseQ = Q(), follow = [0, 0, 0, 0], mean = [0, 0];
    let met = false, wrote = false, w = 0, much = 0, calm = 0, gone = 1, had = 0, first = true, now = null, own = 0, t0 = 0, stood = false;

    const did = { at: V(), hips: [0, 0, 0], chest: [0, 0, 0], head: [0, 0, 0], air: 0, collar: 0, fingers: new Float64Array(10) };
    const mine = Object.assign([0, 0], { steady: true });
    const life = { amount: opts.amount === true || opts.amount === undefined ? 1 : clamp(+opts.amount || 0, 0, 1.5), w: 0, right: 0.6, arms: me.arms, way: me, step(t) { now = t; mine[0] = mine[1] = 0; }, giveBack, lookTo };
    const vec = (o, x, y, r) => { const l = Math.hypot(x, y, r) * D, s = l < 1e-9 ? 0.5 * D : Math.sin(l / 2) / l * D; return o.set(x * s, y * s, r * s, Math.cos(l / 2)); };
    const least = (a, b) => 0.5 * (a + b - Math.sqrt((a - b) * (a - b) + 6.25e-6)), mix = (a, b, e) => a + (b - a) * e;
    const reach = (l, f) => Math.sqrt(l.a * l.a + l.b * l.b + 2 * l.a * l.b * Math.cos(f)), top = (l, r, H) => l.A.y + Math.sqrt(Math.max(1e-4, r * r - (l.A.x - H.x) ** 2 - (l.A.z - H.z) ** 2)) - l.out.y;
    const leftUp = (Q0) => Math.asin(clamp(v.set(1, 0, 0).applyQuaternion(Q0).y, -1, 1)) / D;

    function tell(t, dt, g) {
        const old = clamp(((opts.age?.() ?? 30) - 55) / 25, 0, 1), o = me.at(t, t - t0, 1 + 0.45 * old), over = STAND.CHANGE.OVER * (1 - 0.45 * old), { A, B } = o, [ls, lf] = o.sway;
        const [L, R] = legs, half = Math.max(0.03, (L.A.x - R.A.x) / 2), midX = (L.A.x + R.A.x) / 2, there = ((L.H.x + R.H.x) / 2 - midX) / half, side = Math.abs(there) > 0.12 ? Math.sign(there) : hash(5, opts.seed ?? 1) < 0.5 ? -1 : 1, knee = clamp(Math.min(L.flex, R.flex), 3.5 * D, 10 * D);

        const place = (n) => (n.home ? there : side * n.load * over), pA = place(A), pB = place(B), go = mix(pA, pB, o.hip), tall = baseP.y - (L.A.y + R.A.y) / 2, roll0 = leftUp(P0), rise = (n, p) => (n.home ? roll0 : p / STAND.CHANGE.OVER * n.roll), turn = (n, p) => n.turn - 2.6 * (p - there), rA = rise(A, pA), rB = rise(B, pB);
        did.at.set(g * ((go - there) * half + ls * D * tall), 0, g * (mix(A.fore, B.fore, o.hip) + 0.45 * (go - there) * (L.A.z - R.A.z) / 2 + lf * D * tall));
        did.hips[0] = g * (mix(A.tilt, B.tilt, o.hip) + lf); did.hips[1] = g * mix(turn(A, pA), turn(B, pB), o.hip); did.hips[2] = g * (mix(rA, rB, o.hip) - roll0 - ls);

        P1.copy(vec(dR, did.hips[0] + post.hips, did.hips[1], did.hips[2])).multiply(P0); for (const l of legs) { l.out.copy(l.thigh.position).applyQuaternion(P1); l.H1.copy(baseP).add(did.at).add(l.out); l.H1.z += post.z; } did.at.y = Math.min(1, 4 * g) * (least(top(L, reach(L, knee), L.H1), top(R, reach(R, knee), R.H1)) - baseP.y);

        C0.copy(P0); for (const n of trunk) C0.multiply(n.quaternion); const tilt0 = leftUp(C0), lies = (n, r) => (n.home ? tilt0 : -n.against * r);
        did.chest[0] = g * (mix(A.slump, B.slump, o.top) + lf + o.chest[0]); did.chest[1] = g * (mix(A.twist + turn(A, pA) - A.turn, B.twist + turn(B, pB) - B.turn, o.top) + o.chest[1]); did.chest[2] = g * (mix(lies(A, rA), lies(B, rB), o.top) - tilt0 - ls + o.chest[2]);

        const la = vrm.lookAt, G = looks(), pull = 1 - Math.exp(-dt / 0.13); for (let i = 0; i < 2; i++) { const a = G ? STAND.HEAD.WITH * (G[i] + ((i ? la?.pitch : la?.yaw) || 0)) : 0; follow[i] += (a - follow[i]) * pull; follow[2 + i] += (follow[i] - follow[2 + i]) * pull; }
        did.head[0] = g * (o.head[0] + follow[3]); did.head[1] = g * (o.head[1] + follow[2]); did.head[2] = g * o.head[2]; did.air = g * STAND.BREATH.CHEST * o.breath; did.collar = g * STAND.BREATH.SHOULDER * o.breath; for (let i = 0; i < 10; i++) did.fingers[i] = g * o.fingers[i < 5 ? 0 : 1][i % 5];
    }

    const told = { to: null, on: false, t0: 0, from: [0, 0, 0, 0, 0], now: [0, 0, 0, 0, 0], gaze: [0, 0], had: [0, 0], body: 1, slow: 1 }, eyeAt = V(), inv = Q();
    function lookTo(where, o = {}) {
        told.from = [...told.now]; told.had = [...told.gaze]; told.t0 = now ?? own; told.body = clamp(o.body ?? 1, 0, 1); told.slow = 1 / clamp(o.quick ?? 1, 0.3, 3);
        told.to = where == null ? null : Array.isArray(where) ? where.slice(0, 3) : where.isVector3 ? where.toArray() : where.isObject3D ? where : { yaw: clamp(+where.yaw || 0, -LOOKTO.MOST, LOOKTO.MOST), down: clamp(-(where.up ?? 0) || +where.down || 0, -60, 60) }; told.on = true;
    }
    function toldNow(t) {
        if (!told.on) return false; const S = LOOKTO, n = told.now, f = told.from, w = told.to; let yaw = 0, down = 0;
        if (w && w.yaw !== undefined) { yaw = w.yaw; down = w.down; } else if (w) { if (w.isObject3D) w.getWorldPosition(eyeAt); else eyeAt.fromArray(w); head.getWorldPosition(m); eyeAt.sub(m).applyQuaternion(inv.copy(vrm.scene.quaternion).invert()); yaw = clamp(Math.atan2(eyeAt.x, eyeAt.z) / D, -S.MOST, S.MOST); down = clamp(-Math.atan2(eyeAt.y - 0.07, Math.hypot(eyeAt.x, eyeAt.z)) / D, -60, 60); }
        const a = Math.abs(yaw), k = Math.sign(yaw), u = Math.min(1, a / S.HEAD[2]), h = a * (S.HEAD[0] + S.HEAD[1] * u * u * (3 - 2 * u)); let c = Math.max(0, a - S.CHEST[0]) * S.CHEST[1] * told.body; c = Math.max(c, h - S.NECK); const p = Math.min(c, Math.max(0, a - S.HIPS[0]) * S.HIPS[1] * told.body), goal = [k * h, k * c, k * p, down * 0.72, down * 0.16], dt0 = t - told.t0; let done = true;
        for (let i = 0; i < 5; i++) { const q = [0, 1, 2, 0, 1][i], e = soft((dt0 - S.LATER[q] * told.slow) / (told.slow * (S.TAKES[q] + S.PER[q] * Math.abs(goal[i] - f[i])))); n[i] = mix(f[i], goal[i], e); if (e < 1) done = false; }
        const jump = soft((dt0 + 0.02) / 0.085); told.gaze[0] = mix(told.had[0], clamp(yaw, n[0] - S.EYES, n[0] + S.EYES), jump); told.gaze[1] = mix(told.had[1], clamp(down, n[3] - S.UP, n[3] + S.EYES), jump);
        if (!w && done) { told.on = false; n.fill(0); told.gaze.fill(0); } return true;
    }

    const up = { w: 0, from: 0, to: 0, p: 1, legs: 0, trunk: 0, known: false }, post = { z: 0, hips: 0, chest: 0 };
    const plain = () => { const own = state.armsHang; if (own !== undefined) return clamp(+own || 0, 0, 1); const cc = ctrl.charCtrl; if (!cc || cc._seated || cc.grounded === false || ctrl.isManeuvering || cc.isManeuvering) return 0; const s = ctrl.getState?.() ?? ctrl.state; return s === 'walking' || s === 'running' ? 0 : cc._activeEmote ? UP.GESTURE : 1; };
    function upright(dt, calmly) {
        const [L, R] = legs, hz = (L.H.z + R.H.z) / 2, hy = (L.H.y + R.H.y) / 2, ay = (L.A.y + R.A.y) / 2;
        if (calmly || !up.known) {
            Z0.copy(P0); m.copy(baseP); for (const n of trunk) { m.add(v.copy(n.position).applyQuaternion(Z0)); Z0.multiply(n.quaternion); } let sz = 0, sy = 0; for (let i = 0; i < 2; i++) { const c = collar[i], a = arms[i]; if (!c || !a) { sz = NaN; break; } q.copy(Z0).multiply(c.quaternion); v.copy(c.position).applyQuaternion(Z0).add(m); sz += v.z / 2; sy += v.y / 2; v.copy(a.position).applyQuaternion(q); sz += v.z / 2; sy += v.y / 2; }
            const l = Math.atan2(hz - (L.A.z + R.A.z) / 2, hy - ay) / D, u = Number.isFinite(sz) ? Math.atan2(sz - hz, sy - hy) / D : UP.TRUNK, k = up.known ? 1 - Math.exp(-dt / 2) : 1; up.legs += (l - up.legs) * k; up.trunk += (u - up.trunk) * k; up.known = calmly || up.known;
        }
        const g = up.w * Math.min(1, life.amount); post.z = g * (baseP.y - ay) * D * clamp(UP.LEGS - up.legs, 0, UP.MOST[0]); post.chest = g * clamp(UP.TRUNK - up.trunk, -UP.MOST[1], 0); post.hips = 0.15 * post.chest;
    }

    const looks = () => (state.focusPoint?.weight > 0 || (vrm.lookAt?.autoUpdate && vrm.lookAt.target) ? null : state.glance || (state.glance = mine));

    function put(e, dt, leaving, on = true) {
        const n = told.now, about = on ? n[2] * up.w : 0; if (on) legsGo(e, leaving, about); else P1.copy(P0);

        const { hips: r0, chest: c0, head: h0, air } = did; B0.copy(P0); B1.copy(P1); const joint = (j, a, b, c, lean = 0, turn = 0) => { B0.multiply(j.quaternion); vec(q, e * a + lean, e * b + turn, e * c); C0.copy(q.multiply(B0)); j.quaternion.copy(B1.invert()).multiply(C0); B1.copy(C0); };
        for (let i = 0; i < trunk.length; i++) { const f = (i + 1) / trunk.length, high = i ? (i === trunk.length - 1 ? 1 : 0.42) : 0; joint(trunk[i], mix(r0[0], c0[0], f) - air * high, mix(r0[1], c0[1], f), mix(r0[2], c0[2], f), mix(post.hips, post.chest + n[4], f), mix(about, n[1], f)); }
        if (neck) joint(neck, (c0[0] + h0[0]) / 2 - 0.4 * air, (c0[1] + h0[1]) / 2, (c0[2] + h0[2]) / 2, (post.chest + n[4] + n[3]) / 2, (n[1] + n[0]) / 2); joint(head, h0[0], h0[1], h0[2], n[3], n[0]);

        v.set(0, 0, 1).applyQuaternion(B0); const yaw = Math.atan2(v.x, v.z) / D, nod = Math.asin(clamp(-v.y, -1, 1)) / D, slow = met ? 1 - Math.exp(-dt / 4) : 1, G = looks(); met = true; mean[0] += (yaw - mean[0]) * slow; mean[1] += (nod - mean[1]) * slow; if (G) { if (told.on) { G[0] = 0.35 * G[0] + told.gaze[0]; G[1] = 0.35 * G[1] + told.gaze[1]; } G[0] -= e * h0[1] + n[0] + life.w * e * (yaw - mean[0]); G[1] -= e * h0[0] + n[3] + life.w * e * (nod - mean[1]); }
        const held = UP.SHOULDERS * clamp((up.w - UP.GESTURE) / (1 - UP.GESTURE), 0, 1) * Math.min(1, life.amount); for (let i = 0; i < 2; i++) if (collar[i]) { if (held > 0) collar[i].quaternion.slerp(q.identity(), held); collar[i].quaternion.premultiply(vec(q, 0, 0, (i ? -1 : 1) * e * did.collar)); } for (const f of fingers) { const a = 0.5 * e * f.k * did.fingers[5 * f.i + f.n] * D; f.q.multiply(q.set(0, 0, Math.sin(a), Math.cos(a))); }
    }
    function legsGo(e, leaving, about) {
        P1.copy(vec(dR, e * did.hips[0] + post.hips, e * did.hips[1] + about, e * did.hips[2])).multiply(P0); let y = e * did.at.y, low = 0;
        for (const l of legs) { l.out.copy(l.thigh.position).applyQuaternion(P1); l.H1.copy(did.at).multiplyScalar(e).add(baseP).add(l.out); l.H1.z += post.z; if (leaving || about) low = Math.max(low, l.H1.distanceTo(l.A) - 0.9985 * (l.a + l.b)); }

        for (const l of legs) {
            l.H1.y -= low; z.copy(l.shin.quaternion).invert(); m.copy(l.shin.position).applyQuaternion(z); const p = l.foot.position, d2 = Math.min(l.H1.distanceToSquared(l.A), (0.99995 * (l.a + l.b)) ** 2), c = m.y * p.y + m.z * p.z, s = m.z * p.y - m.y * p.z, r = Math.hypot(c, s), bend = Math.atan2(s, c) + Math.acos(clamp((d2 - l.a * l.a - l.b * l.b - 2 * m.x * p.x) / (2 * r), -1, 1));
            q.set(Math.sin(bend / 2), 0, 0, Math.cos(bend / 2)); l.shin.quaternion.multiply(q); v.copy(p).applyQuaternion(l.shin.quaternion).add(l.shin.position).applyQuaternion(l.tq).normalize(); m.copy(l.A).sub(l.H1).normalize(); q.setFromUnitVectors(v, m); l.tq.premultiply(q);
            l.thigh.quaternion.copy(P1).invert().multiply(l.tq); q.copy(l.tq).multiply(l.shin.quaternion).invert(); l.foot.quaternion.copy(q.multiply(l.fq));
        }
        hips.quaternion.copy(P1); hips.position.set(baseP.x + e * did.at.x, baseP.y + y - low, baseP.z + e * did.at.z + post.z); { const [L, R] = legs, x = R.A.x - L.A.x, zz = R.A.z - L.A.z; life.right = clamp(((hips.position.x - L.A.x) * x + (hips.position.z - L.A.z) * zz) / Math.max(1e-6, x * x + zz * zz), 0, 1); }
        wroteQ.copy(hips.quaternion); wroteP.copy(hips.position); wrote = true;
    }

    function giveBack() { if (!wrote) return; if (hips.quaternion.equals(wroteQ)) hips.quaternion.copy(baseQ); if (hips.position.equals(wroteP)) hips.position.copy(baseP); wrote = false; }

    const prev = ctrl.onPreVrmUpdate;
    ctrl.onPreVrmUpdate = (dt) => {
        giveBack(); if (prev) prev(dt); dt = clamp(dt || 1 / 30, 1e-4, 0.1); own = now ?? own + dt; const t = own, still = state.holdStill === true, st = standing(vrm, ctrl) > 0.97;

        calm = st ? calm + dt : 0; much = still ? 0 : first ? life.amount : much + clamp(life.amount - much, -dt, dt); if (st && !stood) { stood = true; t0 = first ? Math.min(0, t) : t; } if (!st) { if (w > 0) { gone = 0; w = 0; had = life.w; } stood = false; }
        w = first && st ? 1 : st && calm > 0.2 && gone >= 1 ? Math.min(1, w + dt / 2) : w;
        { const to = still ? 0 : plain(), W = state.ways; if (to !== up.to) { up.from = up.w; up.to = to; up.p = 0; } if (up.p < 1) up.p = Math.min(1, up.p + dt / (W?.enabled && W.going && W.hips > 0 ? W.hips : 0.6)); if (first) up.p = 1; up.w = mix(up.from, up.to, soft(up.p)); }
        first = false; if (gone < 1) gone = Math.min(1, gone + dt / 0.6); const g = soft(w) * much, says = !still && toldNow(t); life.w = g > 1e-4 ? g : gone < 1 && !still ? had * (1 - soft(gone)) : 0; if (still || (g <= 1e-4 && gone >= 1 && up.w <= 1e-4 && !says)) return;
        baseQ.copy(hips.quaternion); baseP.copy(hips.position); P0.copy(baseQ);
        for (const l of legs) { l.out.copy(l.thigh.position).applyQuaternion(P0); l.H.copy(baseP).add(l.out); l.tq.copy(P0).multiply(l.thigh.quaternion); v.copy(l.shin.position).applyQuaternion(l.tq); l.a = v.length(); l.A.copy(l.H).add(v); q.copy(l.tq).multiply(l.shin.quaternion); m.copy(l.foot.position).applyQuaternion(q); l.b = m.length(); l.A.add(m); l.fq.copy(q).multiply(l.foot.quaternion); l.flex = Math.acos(clamp(v.dot(m) / (l.a * l.b), -1, 1)); }
        upright(dt, st && up.p >= 1 && !state.ways?.going); if (g > 1e-4) { tell(t, dt, g); put(1, dt, false); } else put(gone < 1 ? 1 - soft(gone) : 0, dt, true, gone < 1 || up.w > 1e-4);
    };
    state.standLife = life; return life;
}
