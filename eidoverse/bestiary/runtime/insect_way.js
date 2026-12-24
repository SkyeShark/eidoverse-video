// insect_way.js: HER WAY THROUGH THE AIR AND ONTO A FLOWER, as a line of things she does, in the words the butterflies use (wing_life.js):
//
//   c.flight.programme([
//       { fly: [ { at: [x, y, z], hover: 1.2, look: [x, y, z] }, { to: [x, y, z] }, { round: [x, y, z], by: 320, look: 'middle' } ], land: perch },      // the first may begin in the air (`at`)
//       { sit: 4, do: [ [0.5, 'walk', x, z], [1.6, 'comb', 'L'], [3.0, 'drink', 1] ] },
//       { fly: [ { to: [x, y, z] } ] } ], { from: seconds });
//   perch: { at: [x, y, z] the place under her middle, heading: radians (0 faces +z), surface: (x, z) => y }        all places in the units and the frame of the group's parent
//   gives back { end, sits: [{ from, to }], flights: [...] } in seconds of her life
//
// HOW A BEE GOES:
//   * she DARTS: a quick start, a slower end; near a flower she halts, hangs in the air a finger's breadth before it (16 mm) for a tenth of a second and more, then sets down, hind feet and middle feet first, slower the nearer;
//   * hanging in the air she is never still: slow small sways to and fro, up and down;
//   * she looks in STEPS: her body turns quickly (a tenth of a second) and holds its line while she slides on; hardly ever does she turn evenly;
//   * lifting off she lets her legs hang and draws them up on the way; coming in she stretches all six toward the flower and tips herself up.
// Every line is a sum of steps whose speed and push begin and end at nothing: no jump anywhere, and every moment can be asked for by itself.
const THREE = globalThis.THREE;
const V3 = THREE.Vector3;
const TAU = Math.PI * 2, RAD = Math.PI / 180;
const cl = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
const s5 = (x) => { const u = cl(x); return u * u * u * (u * (6 * u - 15) + 10); };
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const hash = (i, s) => { const v = Math.sin(i * 127.1 + s * 311.7 + 74.7) * 43758.5453; return v - Math.floor(v); };
const waver = (x, s) => { const i = Math.floor(x), f = x - i, u = f * f * f * (f * (f * 6 - 15) + 10); return (hash(i, s) * (1 - u) + hash(i + 1, s) * u) * 2 - 1; };      // (smooth chance: no jump in speed nor push)

export const WAY = {
    speed: 0.26,                    // m/s of life at the fastest of a dart (among flowers; between trees she makes seven)
    push: 3.4,                      // m/s2: no harder than that
    early: 0.80,                    // under 1: quicker at its start than at its end
    lap: 0.24,                      // a step begins before the one before it has quite ended: she cuts the corners
    halt: 16,                       // mm over the flower where she hangs before she sets down
    wait: 0.10, down: 0.46, up: 0.42, rise: 13,      // so long she hangs there; the setting down; the lifting off and how high it goes (mm)
    sway: [2.2, 1.5, 1.7], pace: [1.15, 1.45, 0.95], fine: 0.18,        // mm to her side, up, ahead; how often a second; the quick trembling on top
    look: 11, turn: [0.065, 0.0011],                      // she turns when she is so many degrees off, in so many seconds (and more for each degree)
    flare: 19,                      // degrees she tips up as she sets down
    lies: 6.5,                      // mm over the height she stands at: from there down she comes out of the way she lies in the air into the way she stands
    open: 0.15, spin: 0.16, stop: 0.13, fold: 0.42,      // wings open, come up to their beat; run out; are laid back (seconds)
};

export function attachWay(api, { ctl, record: R, group, middle, standing }) {
    const N = { ...WAY, ...(R.way || {}) };
    let U = 0.05, L50 = 50, size = 1;                                       // a millimetre and a metre of her life in the units of the place she lives in
    let plan = null, frame = -1;
    const V = (a) => (a.isVector3 ? a.clone() : new V3(a[0], a[1], a[2]));

    function programme(list, o = {}) {
        size = group.scale.x; U = (R.sheet?.mm ?? 0.05) * size; L50 = 1000 * U;
        const seed = o.seed ?? 5, steps = [], turns = [], flights = [], sits = [], base = new V3();
        let t = o.from ?? 0, at = null, yaw = 0, sit = null, G = null;            // G: the frame she stands in now { p, yaw, surface }
        const inFrame = (g, p) => p.clone().multiplyScalar(size).applyAxisAngle(new V3(0, 1, 0), g.yaw).add(g.p);
        const place = (g) => { group.position.copy(g.p); group.rotation.set(0, g.yaw, 0); group.updateMatrixWorld(true); };
        const move = (t0, T, D, q = N.early) => { steps.push({ t0, T, D, q }); };
        const along = (d) => Math.max(1.875 * d / (N.speed * L50), Math.sqrt(5.8 * d / (N.push * L50)), 0.16);      // how long a dart of that length takes
        const where = (g) => { const s = standing(t), c = inFrame(g, s.p); return { p: c, yaw: g.yaw + s.yaw }; };
        for (const [n, a] of list.entries()) {
            if (a.sit != null) {
                if (!G) { const p = a.at; G = { p: V(p.at), yaw: p.heading || 0, surface: p.surface || null }; place(G); api.life?.land?.(G.surface); }
                sit = { from: t, to: t + a.sit, G, n };
                for (const [s, what, ...v] of a.do || []) { const w = t + s; if (what === 'walk') { standing(w); api.walkTo?.(v[0], v[1], v[2] || {}); } else if (what === 'heading') { standing(w); api.setHeading?.(v[0], v[1] || {}); } else if (api.life?.[what] && what !== 'walk') api.life[what](v[0], { ...(v[1] || {}), at: w }); else sit.calls = [...(sit.calls || []), [w, what, ...v]]; }
                t = sit.to; sits.push(sit);
                const w = where(G); if (!at) { base.copy(w.p); at = w.p.clone(); } else { const d = w.p.clone().sub(at); steps.push({ jump: 0.5 * (sit.from + sit.to), d }); at.copy(w.p); }
                turns.push({ jump: 0.5 * (sit.from + sit.to), to: w.yaw }); yaw = w.yaw;
                continue;
            }
            // ---- in the air
            const ways = [...(a.fly || [])], F = { from: t, to: Infinity, lift: null, touch: null, looks: [] }, first = at === null;
            if (first) { const w = ways[0]; at = V(w.at || w.to); base.copy(at); yaw = w.yaw ?? (w.look ? Math.atan2(V(w.look).x - at.x, V(w.look).z - at.z) : 0); F.yaw0 = yaw; turns.push({ jump: t - 1, to: yaw }); if (w.at) delete ways[0].at; }
            else {                                                       // off the flower: wings open, up, the legs hang
                F.lift = t + N.open + 0.75 * N.spin; F.leaves = G; F.y0 = at.y;
                const up = (a.rise ?? N.rise) * U, back = new V3(Math.sin(yaw), 0, Math.cos(yaw)).multiplyScalar((a.back ?? 2.5) * -U);
                const d = new V3(0, up, 0).add(back); move(F.lift, N.up, (s) => d.clone().multiplyScalar(s), 1.0); at.add(d); t = F.lift + N.up * (1 - N.lap);
                F.looks.push([F.lift + 0.10, null]);
            }
            for (const w of ways) {
                const look = w.look ? V(w.look) : null;
                if (w.to) { const b = V(w.to), d = b.clone().sub(at), len = d.length(), T = w.for ?? along(len) * (w.slow || 1), bow = w.bow ? V(w.bow) : new V3(0, 0.05 * len, 0);
                    F.looks.push([t, look || (len > 6 * U ? { along: d.clone() } : null)]);
                    move(t, T, (s) => d.clone().multiplyScalar(s).addScaledVector(bow, 4 * s * (1 - s)), w.early ?? N.early); at = b; t += T * (1 - (w.hover ? 0.10 : N.lap)); }
                if (w.round) {                                               // round a place: from where she is, `by` degrees (+: against the clock, seen from above), rising or sinking by `rise` mm, in to `in` of her distance
                    const c = V(w.round), r0 = at.clone().sub(c), h0 = r0.y; r0.y = 0; const by = w.by * RAD, len = Math.abs(by) * r0.length(), T = w.for ?? along(len) * 1.12 * (w.slow || 1), to = (w.rise || 0) * U, into = w.in ?? 1, p0 = at.clone(), Y = new V3(0, 1, 0);
                    const D = (s) => r0.clone().applyAxisAngle(Y, by * s).multiplyScalar(1 + (into - 1) * s).add(c).add(new V3(0, h0 + to * s, 0)).sub(p0);
                    F.looks.push([t, w.look === 'middle' || !w.look ? c : look]);
                    move(t, T, D, w.early ?? 0.92); at = p0.clone().add(D(1)); t += T * (1 - N.lap);
                }
                if (look && !w.to && !w.round) F.looks.push([t, look]);
                if (w.hover) t += w.hover;
            }
            if (a.land) {
                // ---- onto the flower: to the place a finger's breadth over it, a halt there, then down
                const g = { p: V(a.land.at), yaw: a.land.heading || 0, surface: a.land.surface || null };
                const s0 = standing(t + 1.5);                            // (where her walk has carried her in the old flower's frame: the new frame is laid so that she stands on the new place)
                g.yaw -= s0.yaw; g.p.sub(new V3(s0.root.x, 0, s0.root.z).multiplyScalar(size).applyAxisAngle(new V3(0, 1, 0), g.yaw));
                place(g); api.life?.land?.(g.surface);                       // (she is stood there once, on that flower's own surface: so high will her middle be when she has set down)
                const c = inFrame(g, standing(t + 1.2).p), face = g.yaw + s0.yaw, halt = c.clone().add(new V3(-Math.sin(face) * 0.42, 1, -Math.cos(face) * 0.42).multiplyScalar((a.halt ?? N.halt) * U));
                const d1 = halt.clone().sub(at), T1 = Math.max(0.30, along(d1.length()) * 1.25);
                move(t, T1, (s) => d1.clone().multiplyScalar(s), 0.72); F.looks.push([t, { to: face }]);
                t += T1 * 0.93 + (a.wait ?? N.wait); F.halt = t; at = halt;
                const d2 = c.clone().sub(at), T2 = (a.down ?? N.down);
                move(t, T2, (s) => new V3(d2.x * s5(cl(s * 1.12)), d2.y * s, d2.z * s5(cl(s * 1.12))), 0.78);
                t += T2; F.touch = t; F.y1 = c.y; at = c; G = g; F.comes = g; F.face = face;
            } else G = null;
            F.to = t; flights.push(F);
            // ---- which way she looks: in steps
            { let y = yaw, busy = -1; const lookAt = (tt) => { let k = null; for (const l of F.looks) if (l[0] <= tt + 1e-9) k = l[1]; if (!k) return null; if (k.along) return Math.atan2(k.along.x, k.along.z); if (k.to != null) return k.to; const p = pos(tt); return Math.atan2(k.x - p.x, k.z - p.z); };
                const end = F.touch ?? t; let i = 0;
                for (let tt = F.from; tt < end - 0.10; tt += 1 / 120) { if (tt < busy) continue; const w = lookAt(tt + 0.05); if (w == null) continue; const e = wrap(w - y), last = F.halt && tt > F.halt - 0.25;
                    if (Math.abs(e) > (last ? 2 : N.look) * RAD) { const d = e * (last ? 1 : 1.04 + 0.10 * (hash(i, seed) - 0.5)), T = N.turn[0] + N.turn[1] * Math.abs(d / RAD) + (last ? 0.08 : 0); turns.push({ t0: tt, T, d }); y += d; busy = tt + T + 0.05 + 0.10 * hash(i++, seed + 3); } }
                yaw = y; if (F.touch) { const e = wrap(F.face - yaw); if (Math.abs(e) > 1e-4) { turns.push({ t0: F.touch - 0.30, T: 0.28, d: e }); yaw += e; } } }
        }
        function pos(tt) { const p = base.clone(); for (const s of steps) { if (s.jump != null) { if (tt >= s.jump) p.add(s.d); } else if (tt > s.t0) p.add(s.D(s5(Math.pow(cl((tt - s.t0) / s.T), s.q)))); } return p; }
        const heading = (tt) => { let y = 0; for (const s of turns) { if (s.jump != null) { if (tt >= s.jump) y = s.to; } else if (tt > s.t0) y += s.d * s5((tt - s.t0) / s.T); } return y; };
        turns.sort((a, b) => (a.jump ?? a.t0) - (b.jump ?? b.t0));
        /** everything at a moment of her life: p her middle, yaw; air 0 stands .. 1 flies; open, beat of the wings; reach legs stretched for the flower, hang legs still hanging after the start; tip degrees nose up on top of what the flight asks */
        const state = (tt) => {
            const p = pos(tt), y = heading(tt), q = { p, yaw: y, world: true, air: 0, open: 0, beat: 0, reach: 0, hang: 0, tip: 0, climb: 0, frame: 0 };
            let F = null;
            for (const f of flights) if (tt >= (f.lift == null ? -Infinity : f.from - 1e-6) && tt <= f.to + N.stop + N.fold + 0.3) F = f;
            if (F) {
                const on = F.lift == null ? 1 : s5((tt - F.from) / N.open), up = F.lift == null ? 1 : s5((tt - F.from - 0.6 * N.open) / N.spin);
                const off = F.touch == null ? 0 : s5((tt - F.touch - N.stop * 0.7) / N.fold), out = F.touch == null ? 0 : s5((tt - F.touch + 0.02) / N.stop);
                q.open = on * (1 - off); q.beat = up * (1 - out);
                const h = Math.min(F.lift == null || tt > F.lift + 1 ? 9 : (p.y - F.y0) / U, F.touch == null || tt < F.halt ? 9 : (p.y - F.y1) / U);      // mm over the height she stands at
                q.air = F.lift != null && tt < F.lift ? 0 : F.touch != null && tt >= F.touch ? 0 : s5(h / N.lies);
                q.over = q.air > 0 ? h : 0;                               // (mm over the height she stands at)
                const calm = (F.lift == null ? 1 : s5((tt - F.lift - 0.15) / 0.5)) * (F.touch == null ? 1 : 1 - s5((tt - (F.halt - 0.05)) / 0.28)), e = 0.03, v = pos(tt + e).sub(pos(tt - e)).length() / (2 * e) / L50, still = calm * (1 - 0.65 * s5(v / 0.20)), S = o.sway ?? 1;
                const side = still * S * U * (N.sway[0] * waver(N.pace[0] * tt, seed + 11) + 0.45 * N.sway[0] * waver(2.6 * N.pace[0] * tt, seed + 12) + N.fine * waver(9 * tt, seed + 13)), ahead = still * S * U * (N.sway[2] * waver(N.pace[2] * tt, seed + 21) + 0.4 * N.sway[2] * waver(2.3 * N.pace[2] * tt, seed + 22));
                p.y += still * S * U * (N.sway[1] * waver(N.pace[1] * tt, seed + 31) + 0.4 * N.sway[1] * waver(2.8 * N.pace[1] * tt, seed + 32) + N.fine * waver(8 * tt, seed + 33));
                p.x += side * Math.cos(y) + ahead * Math.sin(y); p.z += -side * Math.sin(y) + ahead * Math.cos(y);
                q.yaw += still * S * 0.05 * waver(1.7 * tt, seed + 41);
                if (F.lift != null) { q.hang = 1 - s5((tt - F.lift - 0.10) / 0.55); q.climb = s5((tt - F.lift + 0.05) / 0.12) * (1 - s5((tt - F.lift - N.up) / 0.25)); }
                if (F.touch != null) { q.reach = s5((tt - F.halt + 0.42) / 0.40); q.tip = N.flare * s5((tt - F.halt + 0.16) / 0.34) * (1 - 0.55 * s5((tt - F.touch + 0.20) / 0.20)); }
                q.frame = F.touch != null && (F.leaves == null || tt > 0.5 * ((F.lift ?? F.from) + F.touch)) ? F.comes : F.leaves ?? null;
            } else { let g = null; for (const s of sits) if (tt >= s.from) g = s.G; q.frame = g; }
            return q;
        };
        plan = { state, end: t, sits: sits.map((s) => ({ from: s.from, to: s.to })), flights: flights.map((f) => ({ from: f.from, lift: f.lift, halt: f.halt, touch: f.touch, to: f.to })), calls: sits.flatMap((s) => s.calls || []).sort((a, b) => a[0] - b[0]), pos, heading };
        frame = -1; plan.done = 0;
        return plan;
    }
    /** before she is posed for t: she stands in the frame of the flower she is nearer to; what was asked of her on the flower (drink ...) is called in its time */
    function ready(t) {
        if (!plan) return;
        const q = plan.state(t);
        if (q.frame && q.frame !== frame) { frame = q.frame; group.position.copy(frame.p); group.rotation.set(0, frame.yaw, 0); group.updateMatrixWorld(true); api.life?.land?.(frame.surface); }
        while (plan.done < plan.calls.length && t >= plan.calls[plan.done][0]) { const [, what, ...v] = plan.calls[plan.done++]; api[what]?.(...v); }
    }
    return { programme, ready, get plan() { return plan; }, numbers: N };
}
