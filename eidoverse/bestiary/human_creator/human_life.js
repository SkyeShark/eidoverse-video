const hash = (k, s) => { let a = (Math.imul((s | 0) + 1, 0x9E3779B1) ^ Math.imul((k | 0) + 1, 0x85EBCA77)) >>> 0; a = Math.imul(a ^ (a >>> 15), a | 1); a ^= a + Math.imul(a ^ (a >>> 7), a | 61); return ((a ^ (a >>> 14)) >>> 0) / 4294967296; };
const LOOK = { STILL: [0.32, 0.95], STAY: [2.6, 6.5], AWAY: [0.45, 1.3], WIDE: [4, 10], UP: 3.5, DOWN: 5, FIRST: 2.2, POINTS: [[-1.5, -0.4], [1.5, -0.4], [0.2, 1.9], [0.5, 0.1], [-0.7, 0.6]] };

const two = (k, v) => ({ [`${k}Left`]: v, [`${k}Right`]: v });
export const EXPRESSIONS = {
    smile: { ...two('mouthSmile', 0.75), ...two('cheekSquint', 0.45), ...two('eyeSquint', 0.2) },
    grin: { ...two('mouthSmile', 0.9), ...two('cheekSquint', 0.7), mouthUpperUp: 0.75, jawOpen: 0.12, ...two('mouthStretch', 0.12), ...two('eyeSquint', 0.3) },
    laugh: { ...two('mouthSmile', 0.85), ...two('cheekSquint', 0.8), mouthUpperUp: 0.5, jawOpen: 0.42, ...two('eyeSquint', 0.45), ...two('browOuterUp', 0.15) },
    angry: { ...two('browDown', 0.95), ...two('eyeSquint', 0.35), ...two('noseSneer', 0.4), ...two('mouthPress', 0.5), ...two('mouthFrown', 0.25) },
    sad: { browInnerUp: 0.9, ...two('browDown', 0.15), ...two('mouthFrown', 0.7), mouthShrugLower: 0.25, ...two('eyeSquint', 0.12) },
    surprised: { browInnerUp: 0.9, ...two('browOuterUp', 0.95), ...two('eyeWide', 0.8), jawOpen: 0.35 },
    afraid: { browInnerUp: 0.95, ...two('browDown', 0.4), ...two('browOuterUp', 0.45), ...two('eyeWide', 0.95), ...two('mouthStretch', 0.55), jawOpen: 0.12 },
    disgust: { ...two('noseSneer', 0.9), mouthUpperUp: 0.4, ...two('browDown', 0.5), ...two('cheekSquint', 0.3), ...two('mouthFrown', 0.35) },
    doubt: { browOuterUpLeft: 0.85, browInnerUp: 0.15, browDownRight: 0.55, ...two('mouthPress', 0.3), mouthRight: 0.18, eyeSquintRight: 0.25 },
    wink: { eyeBlinkLeft: 1, cheekSquintLeft: 0.6, mouthSmileLeft: 0.45 },
    kiss: { mouthPucker: 0.85, ...two('eyeSquint', 0.2) },
};
export function lifeOf(vrm, seed = 1) {
    const acts = [], uneven = 0.09 * (2 * hash(301, seed) - 1), ahead = 0.05 * (2 * hash(302, seed) - 1), soft = (u) => { const x = Math.min(1, Math.max(0, u)); return x * x * (3 - 2 * x); }; let wrote = new Set();

    const own = () => (vrm.scene.userData.sides ? 0 : 1);
    const share = (a, t, side) => { const u = t - a.t0 - Math.max(0, side * ahead * own()); return Math.min(soft(u / a.in), 1 - soft((t - a.t1) / a.out)); };
    const state = vrm.scene.userData; let amount = 0, k = 0, t0 = 0, at = null, before = [0, 0], stay = 0;
    const start = () => { k = 0; t0 = 0; before = [0, 0]; stay = LOOK.FIRST + 1.5 * hash(5, seed); at = next(); };

    const next = () => {
        const r = (i) => hash(17 * k + i, seed), off = stay <= 0; let p, d;
        if (off) { const s = r(1) < 0.5 ? -1 : 1, w = LOOK.WIDE[0] + (LOOK.WIDE[1] - LOOK.WIDE[0]) * r(2) ** 1.4; p = [s * w, r(3) < 0.45 ? -LOOK.UP * r(4) : LOOK.DOWN * r(4)]; d = LOOK.AWAY[0] + (LOOK.AWAY[1] - LOOK.AWAY[0]) * r(5) ** 1.6; stay = LOOK.STAY[0] + (LOOK.STAY[1] - LOOK.STAY[0]) * r(6); }
        else { const q = LOOK.POINTS[Math.floor(r(1) * LOOK.POINTS.length)]; p = [q[0] + 0.5 * (r(2) - 0.5), q[1] + 0.5 * (r(3) - 0.5)]; d = LOOK.STILL[0] + (LOOK.STILL[1] - LOOK.STILL[0]) * r(5); stay -= d; }
        k++; return { p, d, off };
    };
    start();
    return {
        set(v) { amount = v === true ? 1 : v ? Math.min(1, Math.max(0, +v || 0)) : 0; if (!amount) { state.glance = null; if (vrm.lookAt) vrm.lookAt.yaw = vrm.lookAt.yaw || 0; } },
        get amount() { return amount; },
        express(what, o = {}, now = 0) {
            const go = o.out ?? 0.7; for (const a of acts) if (a.t1 > now) { a.t1 = now; a.out = what == null ? go : Math.max(0.25, o.in ?? 0.4); }
            if (what == null) return;
            const c = typeof what === 'string' ? EXPRESSIONS[what] : what; if (!c) throw new Error(`[Bestiary] human expression '${what}' (have: ${Object.keys(EXPRESSIONS).join(', ')}; or an object of face controls)`);
            const n = Math.min(1, Math.max(0, o.amount ?? 1)), come = Math.max(0.03, o.in ?? (what === 'surprised' || what === 'afraid' || what === 'wink' ? 0.16 : 0.4)), stay = o.for ?? (what === 'wink' ? 0.12 : 2);
            acts.push({ asked: o.t0 == null, c: Object.entries(c).map(([k, v]) => [k, v * n, /Left$/.test(k) ? 1 : /Right$/.test(k) ? -1 : 0]), t0: now, t1: now + come + stay, in: come, out: Math.max(0.03, o.out ?? (what === 'wink' ? 0.2 : 0.7)) });
        },

        late(by) { for (const a of acts) if (a.asked) { a.t0 += by; a.t1 += by; } },
        step(t) {
            for (const a of acts) a.asked = false;
            if (acts.length || wrote.size) {
                const w = new Map(), em = vrm.expressionManager; for (let i = acts.length - 1; i >= 0; i--) { const a = acts[i]; if (t > a.t1 + a.out) { acts.splice(i, 1); continue; } for (const [k, v, s] of a.c) { const x = Math.min(1, v * (1 + s * uneven * own())) * share(a, t, s); w.set(k, Math.max(w.get(k) || 0, x)); } }
                for (const k of wrote) if (!w.has(k)) em?.setValue(k, 0);
                for (const [k, x] of w) em?.setValue(k, x);
                wrote = new Set(w.keys());
            }
            if (!amount) return;
            if (t > 14400) t %= 14400;
            if (!(t >= t0)) start();
            for (let i = 0; i < 20000 && t >= t0 + at.d; i++) { t0 += at.d; before = at.p.concat(at.off); at = next(); }

            const la = vrm.lookAt, held = (state.focusPoint?.weight > 0 ? Math.min(1, state.focusPoint.weight) : 0) || (la?.autoUpdate && la.target ? 1 : 0);
            const size = (q, off) => (off ? amount * (1 - held) : 1 - 0.5 * held), a = size(before, before[2]), b = size(at.p, at.off), far = Math.hypot(at.p[0] * b - before[0] * a, at.p[1] * b - before[1] * a);
            const u = Math.min(1, (t - t0) / (0.021 + 0.0022 * far)), s = u * u * u * (u * (6 * u - 15) + 10), g = state.glance && !state.glance.steady ? state.glance : (state.glance = [0, 0]);
            g[0] = before[0] * a + (at.p[0] * b - before[0] * a) * s; g[1] = before[1] * a + (at.p[1] * b - before[1] * a) * s;
        },
    };
}
