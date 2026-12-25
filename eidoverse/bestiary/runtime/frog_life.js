// frog_life.js: HOW A FROG LIVES: she sits tense and pumps with her throat, looks, creeps a few steps, goes anywhere far in leaps, swims with both hind legs at once and hangs in the water with her eyes out of it, shoots her tongue out and swallows with her eyes.
// For a glb whose record says motion: { case: 'frog', hinges, open, poses, folds }. (The desert toad's program, toad_life.js, is where this one began.)
//   const f = await Bestiary.create({ species: 'leopard_frog' });
//   f.speed(0.3);  f.turn(0.5);  f.walkTo(x, z);  f.leap(0.6);  f.leap({ x, z });  f.swim();  f.float();  f.land();  f.water(y);   f.watch(true);  f.blink();  f.gape();  f.snap({ x, y, z });  f.look({ x, y, z })       metres at the size she is shown, radians a second
// ONE RULE MOVES HER LIMBS: a limb opens, knee and heel together, as far as the way from hip to foot demands, then turns there by the shortest way. The folds of her skin wake with the limbs (shapes in the glb).
// All of it is a function of time and of the orders given: a moment can be asked for again.
const THREE = globalThis.THREE, V3 = THREE.Vector3, Qt = THREE.Quaternion;
const RAD = Math.PI / 180, TAU = 2 * Math.PI, DT = 1 / 60, KEEP = 3600, G = 9810;                                  // (millimetres of her life inside, metres outside)
const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), mix = (a, b, k) => a + (b - a) * k, ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, ease = (t) => { t = clamp(t, 0, 1); return t * t * t * (t * (6 * t - 15) + 10); };
const wrap = (a) => a - TAU * Math.round(a / TAU), frac = (x) => x - Math.floor(x), bump = (a, b, c, d, x) => ss(a, b, x) * (1 - ss(c, d, x));
const X = new V3(1, 0, 0), Y = new V3(0, 1, 0), rot = (ax, deg) => new Qt().setFromAxisAngle(ax, deg * RAD), flip = (q) => new Qt(q.x, -q.y, -q.z, q.w), hash = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

export function frogMotion(gltf, bones, group, sp, opts = {}) {
    const B = gltf.parser?.json?.extras?.bestiary || gltf.userData?.bestiary || {}, M = B.motion || {}, size = group.scale.x || 1, seed = opts.seed ?? 1;
    const rest = new Map([...bones].map(([n, b]) => [n, { q: b.quaternion.clone(), p: b.position.clone() }])), AT = {};
    const at = (n) => { if (AT[n]) return AT[n]; const b = bones.get(n), up = b.parent && bones.get(b.parent.name) === b.parent ? at(b.parent.name) : new V3(); return (AT[n] = up.clone().add(rest.get(n).p.clone().multiplyScalar(1000))); };
    for (const n of bones.keys()) at(n);
    const H = Object.fromEntries(Object.entries(M.hinges).map(([k, v]) => [k, new V3(...v)])), O = M.open;

    // ------------------------------------------------------------------------------------------- a limb, told for the left side; the right one is its mirror image. q: 0 as at rest, 1 stretched (an arm may also fold tighter than at rest: below 0)
    const limb = (root, joints, end, axes, open, q0 = 0) => {
        const L = { A: at(root), root, names: joints, j: joints.map(at), end: at(end), endName: end, axes, open };
        L.carry = (p, q, n) => { const a = open(q); p = p.clone(); for (let i = n - 1; i >= 0; i--) p.sub(L.j[i]).applyQuaternion(rot(axes[i], a[i])).add(L.j[i]); return p; };                   // a place behind the first n hinges
        L.to = (q) => L.carry(L.end, q, joints.length).sub(L.A);
        L.far = Array.from({ length: 65 }, (_, i) => L.to(q0 + (1 - q0) * i / 64).length());
        L.q = (d) => { let s; if (d <= L.far[0]) s = 0; else if (d >= L.far[64]) s = 1; else { let a = 0, b = 64; while (b - a > 1) { const m = (a + b) >> 1; if (L.far[m] < d) a = m; else b = m; } s = (a + (d - L.far[a]) / (L.far[b] - L.far[a])) / 64; } return q0 + (1 - q0) * s; };
        return L;
    };
    const LEG = limb('femur_L', ['patella_L', 'tibia_L', 'hock_pt_L', 'tarsus_L'], 'metatarsus_L', [H.knee, H.knee, H.heel, H.heel], (q) => { const h = O.heel * Math.max(q, 0) ** O.late / 2; return [O.knee * q / 2, O.knee * q / 2, h, h]; });
    const ARM = limb('humerus_L', ['elbow_pt_L', 'radius_L'], 'carpus_L', [H.elbow, H.elbow], (q) => [O.elbow * q / 2, O.elbow * q / 2], -0.9);
    const TOE = new V3().add(at('h_digit2_1_L')).add(at('h_digit3_1_L')).add(at('h_digit4_1_L')).divideScalar(3).sub(LEG.end);                  // where a foot rolls when the heel comes up, from its ankle
    const FEET = [['L', 1, LEG, 0.00], ['L', 1, ARM, 0.30], ['R', -1, LEG, 0.50], ['R', -1, ARM, 0.80]].map(([s, m, L, ph]) => ({ s, m, L, ph, hind: L === LEG, home: { x: m * L.end.x, z: L.end.z }, mid: L === LEG ? { x: m * 23, z: 0 } : { x: m * 29, z: 48 }, h: 0, duty: L === LEG ? 0.74 : 0.70 }));
    const TIP = 20, BEND = 58, tips = (roll) => TIP * Math.sin(clamp(roll - BEND, 0, 90) * RAD);                     // (from the root of the toes to their ends, mm; so far they bend; beyond that she stands on their tips, so much higher)
    const STRIDE = 34, PACE = 24, TURN = 60, HOPS = 45, NEARBY = 95;                                                 // creeping: one round of all four feet (mm), mm a second, a radian of turning in mm of walking; faster than HOPS, or farther than NEARBY, she goes in leaps

    // ------------------------------------------------------------------------------------------- orders
    const cmds = [{ t: -1e9, v: 0, w: 0, to: null }], acts = [], looks = [{ t: -1e9, p: null }], moods = [{ t: -1e9, on: false }], wets = [{ t: -1e9, how: null, y: 0 }];
    let lastT = 0, C = null, first = 0;
    const local = (p) => { group.updateMatrixWorld(true); const v = new V3(p.x ?? p[0], p.y ?? (p.length > 2 ? p[1] : 0), p.z ?? p[2] ?? p[1]); return group.worldToLocal(v).multiplyScalar(1000); };
    const forget = (t) => { if (C) C.length = Math.min(C.length, Math.max(1, Math.floor(t / DT) + 1 - first)); };
    const last = (list, t) => { let i = list.length - 1; while (i > 0 && list[i].t > t) i--; return list[i]; };
    function order(o) {
        const t = lastT, c = { ...last(cmds, t), t };
        if (o.speed != null) { c.v = o.speed * 1000 / size; if (!o.to) c.to = null; }
        if (o.turn != null) { c.w = o.turn; c.to = null; }
        if (o.to) { const p = local(o.to); c.to = { x: p.x, z: p.z, near: (o.near ?? 0) * 1000 / size, then: o.then }; if (o.speed == null) c.v = Math.max(c.v, 260); }
        if (o.speed === 0) { c.to = null; c.w = 0; }
        while (cmds.length > 1 && cmds[cmds.length - 1].t >= t) cmds.pop();
        cmds.push(c); forget(t);
    }
    const act = (a) => { acts.push({ ...a, t: lastT }); forget(lastT); };

    // ------------------------------------------------------------------------------------------- her state, sixty steps a second: where she is, where each foot stands or is going
    const out = (s, p, k = s.H) => ({ x: s.x + p.x * Math.cos(k) + p.z * Math.sin(k), z: s.z - p.x * Math.sin(k) + p.z * Math.cos(k) });
    const homeFeet = (s) => FEET.map((f) => ({ ...out(s, f.home), h: s.H, u: 0.4 * f.duty, up: 0, dur: 0 }));
    const start = () => { const s = { x: opts.start?.x ?? 0, z: opts.start?.z ?? 0, H: opts.start?.heading ?? 0, v: 0, w: 0, F: 0, lift: 0, idle: 9, act: null, next: null, done: -1, mood: 0, hop: -1, wet: 0, y: 0, sv: 0, S: 0.6, swims: 0 }; s.f = homeFeet(s); return s; };
    const LEAP = { crouch: 0.10, settle: 0.24 }, ROLL = 100;                                                         // (so far a heel comes up when she pushes off)
    const HIP = LEG.A.y, LINE = 20;                                                                                  // (her hip joints over the ground at rest; how steeply the line of her trunk rises at rest, degrees)
    // the ankle over the tips of the toes when she has pushed herself off
    const LOW = { z: -4, y: HIP - 2.2 }, OFF = LEG.end.clone().add(new V3(0, tips(ROLL), 0)).add(TOE).sub(TOE.clone().applyQuaternion(rot(X, ROLL)));
    const reachOf = (a) => { let lo = 20, hi = 260; for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2, d = OFF.clone().sub(new V3(LEG.A.x, LOW.y + m * Math.sin(a), LOW.z + m * Math.cos(a))).length(); if (d < 0.965 * LEG.far[64]) lo = m; else hi = m; } return lo; };
    const RISES = [24, 28, 32, 36, 40].map((d) => [d * RAD, reachOf(d * RAD)]);
    /** a leap over D mm: how she leaves the ground, how long she is in the air. Short ones flat and with legs half stretched, long ones at 36 degrees with everything she has */
    function launch(D) {
        const a = mix(26, 36, ss(90, 420, D)) * RAD; let i = 0; while (i < RISES.length - 2 && RISES[i + 1][0] < a) i++; const full = mix(RISES[i][1], RISES[i + 1][1], (a - RISES[i][0]) / (RISES[i + 1][0] - RISES[i][0]));
        const p0 = LOW, down = HIP + 9, slide = mix(4, 16, ss(100, 600, D)), reach = full * mix(0.42, 1, ss(80, 380, D)), p1 = { z: p0.z + reach * Math.cos(a), y: p0.y + reach * Math.sin(a) }, far = Math.max(20, D - p1.z - slide); let v = 1200;
        for (let i = 0; i < 40; i++) { const vy = v * Math.sin(a), T = (vy + Math.sqrt(vy * vy + 2 * G * Math.max(1, p1.y - down))) / G, x = v * Math.cos(a) * T; v *= Math.sqrt(far / x); }
        const vy = v * Math.sin(a), vz = v * Math.cos(a), air = (vy + Math.sqrt(vy * vy + 2 * G * Math.max(1, p1.y - down))) / G, k = reach / full, roll = ROLL * k ** 1.5, off = LEG.end.clone().add(new V3(0, tips(roll), 0)).add(TOE).sub(TOE.clone().applyQuaternion(rot(X, roll)));
        return { D, a, p0, p1, vy, vz, air, down, slide, off, roll, k, push: clamp(2 * reach / v, 0.07, 0.20) };
    }
    const mustHop = (c, s) => c.to ? Math.hypot(c.to.x - s.x, c.to.z - s.z) - c.to.near > NEARBY : Math.abs(c.v) > HOPS;
    function step(s, t) {
        const c = last(cmds, t), W = last(wets, t), n = { ...s }, busy = s.act, wet = W.how ? 1 : 0;
        // something she was asked to do begins, or ends
        if (busy && t - busy.t0 >= busy.long) {
            if (busy.kind === 'leap') { n.x = s.x + busy.L.D * Math.sin(busy.H); n.z = s.z + busy.L.D * Math.cos(busy.H); n.H = busy.H; n.f = homeFeet(n); n.lift = 0; n.idle = 0; n.F = 0; }
            n.act = null;
        }
        n.wet = clamp(s.wet + (wet - s.wet > 0 ? DT / 0.45 : wet - s.wet < 0 ? -DT / 0.6 : 0), 0, 1); if (wet) n.y += (W.y - s.y) * DT / 0.35; else n.y += (0 - s.y) * DT / 0.25; n.swims = s.swims + clamp((W.how === 'swim' ? 1 : 0) - s.swims, -DT / 0.5, DT / 0.4);
        if (s.next && c.t > s.next.t) n.next = null;                                                     // (a newer order: what she went for is forgotten)
        let wait = false; if (!n.act) {
            const a = acts.find((q) => q.t <= t + 1e-9 && q.t > s.done && q.kind !== 'blink') ?? n.next, calm = Math.abs(s.v) + TURN * Math.abs(s.w) < 3 && s.lift < 0.5 && !s.f.some((o) => o.up > 0); wait = !!a && a.kind !== 'leap' && !calm && !wet;               // (for the tongue and the yawn she stands first; a leap begins out of the creeping)
            if (a && !wait) {
                n.done = Math.max(n.done, a.t); n.next = null;
                if (a.kind === 'leap' && !wet) { const p = a.to ? { x: a.to.x - s.x, z: a.to.z - s.z } : null; n.act = leapFor(s, t, clamp(p ? Math.hypot(p.x, p.z) : a.far, 60, 1300), p ? s.H + clamp(wrap(Math.atan2(p.x, p.z) - s.H), -1.0, 1.0) : s.H); }
                else if (a.kind === 'snap') n.act = { kind: 'snap', t0: t, long: 1.0, p: a.p, H0: s.H, u: aimed(s, a.p) };
                else if (a.kind === 'gape') n.act = { kind: 'gape', t0: t, long: 1.7 };
            }
        }
        // going far is leaping: one after the other, each as long as the pace asks
        if (!n.act && !wait && !wet && n.wet < 0.05 && mustHop(c, s) && t >= s.hop && c.t > n.done) {
            const to = c.to ? { x: c.to.x - s.x, z: c.to.z - s.z } : null, e = to ? wrap(Math.atan2(to.x, to.z) - s.H) : clamp(c.w * 0.7, -0.8, 0.8);
            if (Math.abs(e) < 1.15) { const v = Math.max(Math.abs(c.v), 60), left = to ? Math.hypot(to.x, to.z) - c.to.near : 1e9, far = clamp(110 + 0.62 * v, 120, 900) * (0.85 + 0.3 * hash(t * 7.7 + seed)), D = left < 1.35 * far ? left : far; n.act = leapFor(s, t, D, s.H + e); n.hop = t + Math.max(n.act.long, D / v); }
        }
        const held = !!n.act || wait;
        let v_ = held ? 0 : c.v, w_ = held ? 0 : c.w;
        if (c.to && !held && n.done < c.t) {
            const dx = c.to.x - s.x, dz = c.to.z - s.z, far = Math.hypot(dx, dz), e = wrap(Math.atan2(dx, dz) - s.H), aim = c.to.near && far < c.to.near + 6;
            w_ = clamp(e * 2.6, -1.5, 1.5); v_ = Math.min(v_, wet ? 1e9 : PACE) * Math.max(0, Math.cos(clamp(e, -1.57, 1.57))) ** 2 * clamp((far - c.to.near) / 22, 0, 1);
            if (!wet && far - c.to.near > NEARBY) v_ = 0;                                                // (she only turns toward it; the leap comes when she faces it)
            if (far < (wet ? 25 : 6) || (aim && Math.abs(e) < 0.12) || (!c.to.near && far < 40 && Math.abs(e) > 1.2)) { v_ = 0; w_ = 0; if (c.to.then && !n.act) n.next = { ...c.to.then, t: c.t }; n.done = Math.max(n.done, c.t); }
        } else if (c.to) { v_ = 0; w_ = 0; } else if (!wet && Math.abs(v_) > HOPS) v_ = 0;
        n.v = s.v + ((wet ? 0 : v_) - s.v) * DT / 0.16; n.w = s.w + (w_ - s.w) * DT / 0.14;
        if (Math.abs(n.v) < 0.4 && !v_) n.v = 0; if (Math.abs(n.w) < 0.004 && !w_) n.w = 0;
        const want = last(moods, t).on ? 1 : 0; n.mood = s.mood + clamp(want - s.mood, -DT / 0.5, DT / 0.35);
        // in the water: strokes, and what they give
        if (n.wet > 0) {
            const goes = W.how === 'swim' ? Math.max(Math.abs(v_), c.to ? 0 : 0) : 0, beat = goes > 5 ? clamp(0.55 + goes / 420, 0.6, 2.4) : 0; n.S = beat ? s.S + beat * DT : s.S + (s.S % 1 < 0.6 ? DT * 0.8 : 0); const u = frac(n.S), kick = bump(0.40, 0.47, 0.56, 0.66, u);
            n.sv = Math.max(0, s.sv + (kick * goes * 11 - s.sv * 1.9) * DT); n.H += n.w * DT * n.wet; n.x += Math.sin(n.H) * n.sv * DT; n.z += Math.cos(n.H) * n.sv * DT;
            if (n.wet > 0.02 || wet) { n.f = homeFeet(n); n.lift = 0; n.F = 0; n.idle = wet ? 0 : s.idle + DT; n.v = 0; return n; }
        } else { n.sv = 0; }
        const legs = Math.abs(n.v) + TURN * Math.abs(n.w), goes = legs > 3 && !held, dF = goes ? legs * DT / STRIDE : 0, go = ss(3, 16, legs);
        n.H += n.w * DT; n.x += Math.sin(n.H) * n.v * DT; n.z += Math.cos(n.H) * n.v * DT; n.F = s.F + dF; n.idle = goes ? 0 : s.idle + DT;
        if (n.act?.kind === 'leap') { n.lift = s.lift; return n; }
        const f0 = n.f, busyFoot = f0.some((o) => o.up > 0 && o.up < 0.55);
        n.f = FEET.map((f, i) => {
            const o = f0[i], home = out(n, f.home), off = Math.hypot(o.x - home.x, o.z - home.z);
            if (o.up > 0) {
                const up = o.up + DT / o.dur;
                if (up >= 1) return { x: o.to.x, z: o.to.z, h: o.to.h, u: goes ? Math.max(0, (o.u + dF - 1)) : 0.4 * f.duty, up: 0, dur: 0 };
                let to = o.to; if (goes && up < 0.6) { const q = goal(n, f, go, o.dur * (1 - up), v_, w_), k = 0.25; to = { x: mix(o.to.x, q.x, k), z: mix(o.to.z, q.z, k), h: mix(o.to.h, q.h, k) }; }
                return { ...o, up, to, u: o.u + dF };
            }
            if (goes) {
                let u = o.u + dF * (1 + clamp(2 * (((q) => q - Math.round(q))(frac(n.F - f.ph) - o.u)), -0.3, 0.3));
                const m = out(n, { x: mix(f.home.x, f.mid.x, go), z: mix(f.home.z, f.mid.z, go) }), qx = f.m * ((o.x - m.x) * Math.cos(n.H) - (o.z - m.z) * Math.sin(n.H)), qz = (o.x - m.x) * Math.sin(n.H) + (o.z - m.z) * Math.cos(n.H), a = Math.hypot(qx < 0 ? 2.1 * qx : qx, qz);                 // (inward, under her, it may go half as far)
                if (a > 0.62 * STRIDE * f.duty) u = Math.max(u, f.duty);                                              // it lifts when its turn comes, or when she has gone too far over it
                if (u < f.duty) return { ...o, u };
                const dur = clamp((1 - f.duty) * STRIDE / Math.max(legs, 14), 0.14, 0.34); return { ...o, u, up: 1e-4, dur, x0: o.x, z0: o.z, h0: o.h, roll: 1, to: goal(n, f, go, dur, v_, w_) };
            }
            // she stands: feet that were left behind come home, one after the other
            if (!n.act && !busyFoot && n.idle > 0.06 && off + 16 * Math.abs(wrap(o.h - n.H)) > 4 && f0.every((q, j) => j === i || Math.hypot(q.x - out(n, FEET[j].home).x, q.z - out(n, FEET[j].home).z) <= off + 1e-6 || q.up > 0)) return { ...o, up: 1e-4, dur: 0.19, x0: o.x, z0: o.z, h0: o.h, roll: 0.3, to: { ...home, h: n.H } };
            return o;
        });
        const away = !n.act && n.f.some((o, i) => { const h = out(n, FEET[i].home); return o.up > 0 || Math.hypot(o.x - h.x, o.z - h.z) + 16 * Math.abs(wrap(o.h - n.H)) > 4; });       // (first her feet come home, then she sits down between them)
        const lift = goes ? 5.5 * go : away || (!n.act && n.idle < 0.12) ? Math.min(n.lift, 5) : 0; n.lift += (lift - n.lift) * DT / 0.13;
        return n;
    }
    const leapFor = (s, t, D, head) => { const L = launch(D); return { kind: 'leap', t0: t, H: head, H0: s.H, L, long: LEAP.crouch + L.push + L.air + LEAP.settle, f0: s.f, lift0: s.lift }; };
    /** where a foot will come down: under her as she will be in the middle of its next stand (v_, w_: the pace she is changing to) */
    function goal(s, f, go, wait, v_, w_) {
        const then = (T) => { const run = v_ * T + (s.v - v_) * 0.16 * (1 - Math.exp(-T / 0.16)), a = w_ * T + (s.w - w_) * 0.14 * (1 - Math.exp(-T / 0.14)), H_ = s.H + 0.5 * a; return { x: s.x + Math.sin(H_) * run, z: s.z + Math.cos(H_) * run, H: s.H + a }; };
        const b = then(wait + 0.5 * f.duty * STRIDE / Math.max(14, Math.abs(v_) + TURN * Math.abs(w_))), p = out(b, { x: mix(f.home.x, f.mid.x, go), z: mix(f.home.z, f.mid.z, go) }), l = then(wait), c = Math.cos(l.H), n = Math.sin(l.H), side = f.m * ((p.x - l.x) * c - (p.z - l.z) * n), lack = (f.hind ? 17 : 15) - side;
        if (lack > 0) { p.x += f.m * lack * c; p.z -= f.m * lack * n; }                                               // (never under her breast)
        return { ...p, h: b.H + f.h * go };
    }
    function state(t) {
        const n = Math.max(0, t) / DT, i = Math.floor(n + 1e-9), k = clamp(n - i, 0, 1);
        if (!C || i < first) { C = [start()]; first = 0; }
        while (C.length + first < i + 2) { C.push(step(C[C.length - 1], (C.length - 1 + first) * DT)); if (C.length > 1.3 * KEEP) { const cut = C.length - KEEP; C.splice(0, cut); first += cut; } }
        const a = C[i - first], b = C[i + 1 - first], o = { ...a, k, b };
        if (a.act === b.act || !(a.act && a.act.kind === 'leap')) for (const q of ['x', 'z', 'H', 'v', 'w', 'F', 'lift', 'mood', 'wet', 'y', 'S', 'sv', 'swims']) o[q] = mix(a[q], b[q], k);
        return o;
    }

    // ------------------------------------------------------------------------------------------- the picture of a moment: trunk, then feet, then limbs, then folds
    const P = M.poses || {}, set = (n, q) => { const b = bones.get(n); if (b) b.quaternion.copy(rest.get(n).q).multiply(q); };
    const soft = new Map();                                                                                          // jaw, tongue, lids, eyes, throat: parts of drawn poses, each by its share
    function lay(name, k, only) { if (k <= 0) return; for (const [n, j] of Object.entries(P[name] || {})) { if (only && !only.test(n)) continue; let o = soft.get(n); if (!o) soft.set(n, (o = { q: new Qt(), t: new V3() })); if (j.q) o.q.multiply(new Qt().slerp(new Qt(...j.q), k)); if (j.t) o.t.addScaledVector(new V3(...j.t), k); if (j.s) (o.s ??= new V3(1, 1, 1)).multiply(new V3(...j.s.map((v) => 1 + (v - 1) * k))); } }
    const shift = (n, x, y, z) => { let o = soft.get(n); if (!o) soft.set(n, (o = { q: new Qt(), t: new V3() })); o.t.add(new V3(x, y, z)); };
    /** the tongue does not swing round like a door (it would go up through the upper jaw): it ROLLS. Its root rises and goes over, its free part lies folded back until the root is over the lip, then it flies out and is drawn long; home the same way. h: 0 at home .. 1 shot out */
    const ROLLS = ['tongue_0', 'tongue_1', 'tongue_2'], BACK = [0, 95, 50];
    function roll(h) {
        if (h <= 0) return; const go = ss(0, 0.58, h), out = ss(0.52, 0.96, h), curl = bump(0.02, 0.32, 0.46, 0.86, h), long = ss(0.55, 1, h), small = 1 - 0.30 * bump(0, 0.28, 0.5, 0.92, h);
        ROLLS.forEach((n, i) => {
            const j = P.snap?.[n]; if (!j) return; let o = soft.get(n); if (!o) soft.set(n, (o = { q: new Qt(), t: new V3() })); const full = j.q ? 2 * Math.atan2(j.q[0], j.q[3]) / RAD : 0;
            o.q.multiply(rot(X, BACK[i] ? full * out - BACK[i] * curl : full * go)); if (j.t) o.t.addScaledVector(new V3(...j.t), i ? long : go); (o.s ??= new V3(1, 1, 1)).multiply(new V3(...(j.s ?? [1, 1, 1]).map((v) => 1 + (v - 1) * long))); if (!i) o.s.multiplyScalar(small);
        });
    }
    /** a strike: u = [turn, lunge, nod], solved once against the pad of her tongue, so that it lands on the place that was named */
    const strike = (T, u, k, lunge) => { T.hd[1] += 0.5 * u[0] * k; T.yaw += 0.5 * u[0] * k; T.lift += 6 * lunge + 1.5 * k * (1 - lunge); T.sz += u[1] * lunge; T.pitch += 9 * lunge + 0.45 * u[2] * k; T.s0[0] += 5 * lunge + 0.2 * u[2] * k; T.hd[0] += -4 * lunge + 0.35 * u[2] * k; };
    const TONGUE = []; for (let b = bones.get('tongue_2'); b && bones.get(b.name) === b; b = b.parent) TONGUE.unshift(b.name);
    const PAD = new V3(...(M.pad ?? at('tongue_2').toArray())), NEAR = 92, FAR = 118;                                 // (the middle of the pad on the animal at rest; so near and so far she strikes from where she sits)
    function pad(u) {
        const T = { hd: [0, 0], s0: [0, 0], s1: [0, 0], lift: 0, sz: 0, pitch: 0, yaw: 0 }; strike(T, u, 1, 1); const own = { spine_0: T.s0, spine_1: T.s1, head: T.hd }, one = new V3(1, 1, 1), m = new THREE.Matrix4().compose(new V3(0, T.lift, T.sz).add(AT.root), rot(Y, T.yaw).multiply(rot(X, T.pitch)), one), l = new THREE.Matrix4(); let up = 'root';
        for (const n of TONGUE.slice(1)) { const j = P.snap?.[n] ?? {}, a = own[n], q = a ? rot(Y, a[1]).multiply(rot(X, a[0])) : new Qt(); if (j.q) q.multiply(new Qt(...j.q)); m.multiply(l.compose(AT[n].clone().sub(AT[up]).add(new V3(...(j.t ?? [0, 0, 0]))), q, j.s ? new V3(...j.s) : one)); up = n; }
        return PAD.clone().sub(AT[up]).applyMatrix4(m);
    }
    function aim(to) {
        const u = [clamp(Math.atan2(to.x, to.z - 20) / RAD, -38, 38), clamp(to.z - 105, -8, 26), 0], lim = [[-38, 38], [-10, 26], [-46, 22]], e = new V3();
        for (let i = 0; i < 9; i++) {
            const f = pad(u).sub(to); if (f.lengthSq() < 1e-4) break;
            const [a, b, c] = [0, 1, 2].map((k) => { const w = u.slice(); w[k] += 0.5; return pad(w).sub(to).sub(f).multiplyScalar(2); }), det = a.dot(e.crossVectors(b, c)); if (Math.abs(det) < 1e-6) break;
            const d = [f.dot(e.crossVectors(b, c)), f.dot(e.crossVectors(c, a)), f.dot(e.crossVectors(a, b))]; for (let k = 0; k < 3; k++) u[k] = clamp(u[k] - d[k] / det, ...lim[k]);
        }
        return u;
    }
    const aimed = (s, p) => { const dx = p.x - s.x, dz = p.z - s.z, c = Math.cos(s.H), n = Math.sin(s.H); return aim(new V3(dx * c - dz * n, Math.max(1.0, p.y), dx * n + dz * c)); };
    const probe = { feet: FEET.map((f) => ({ name: (f.hind ? 'hind' : 'fore') + '_' + f.s, up: 0, short: 0, x: 0, y: 0, z: 0 })) };

    /** a leap, t seconds after the word: hips over the ground, slope of the trunk, and where each foot is */
    function inLeap(a, t, base) {
        const L = a.L, T1 = LEAP.crouch, T2 = T1 + L.push, T3 = T2 + L.air, e = {}, end = L.D, up1 = -(L.a / RAD - LINE), dive = mix(4, 16, L.k);            // (pitch: minus is nose up, against rest)
        const line = (u) => -(Math.atan2(L.vy - G * u, L.vz) / RAD - LINE);                                            // her trunk lies along the way she flies
        if (t < T1) { const k = ease(t / T1); Object.assign(e, { z: mix(0, L.p0.z, k), y: mix(HIP + a.lift0, L.p0.y, k), pitch: mix(0, 3, k), long: 0, H: mix(a.H0, a.H, ease(t / T1)) }); }
        else if (t < T2) { const u = (t - T1) / L.push, k = u * u; Object.assign(e, { z: mix(L.p0.z, L.p1.z, k), y: mix(L.p0.y, L.p1.y, k), pitch: mix(3, up1, ss(0, 0.9, u)), long: ss(0.15, 1, u) * L.k, H: a.H }); }
        else if (t < T3) { const u = t - T2, w = u / L.air; Object.assign(e, { z: L.p1.z + L.vz * u, y: L.p1.y + L.vy * u - 0.5 * G * u * u, pitch: mix(mix(up1, line(u), ss(0, 0.3, w) * 0.8), dive, ss(0.42, 0.98, w)), long: L.k * (1 - ss(0.45, 0.95, w)), H: a.H }); }
        else { const u = clamp((t - T3) / LEAP.settle, 0, 1), k = 1 - (1 - Math.min(1, u / 0.62)) ** 2.4, drop = L.vy - G * L.air; Object.assign(e, { z: end - L.slide * (1 - k), y: HIP + (L.down - HIP) * (1 - ease(u / 0.6)) + drop * 0.010 * Math.sin(Math.PI * Math.min(1, u / 0.5)) * 0.35 - 0.8 * Math.sin(Math.PI * ss(0.4, 1, u)), pitch: mix(dive, 0, ease(u / 0.7)) - 2.5 * Math.sin(Math.PI * ss(0.2, 0.95, u)), long: 0, H: a.H }); }
        const go = (z, x = 0, H_ = a.H) => ({ x: base.x + Math.sin(H_) * z + Math.cos(H_) * x, z: base.z + Math.cos(H_) * z - Math.sin(H_) * x });
        e.feet = FEET.map((f, i) => {
            const o = a.f0[i], land = { ...go(end + f.home.z, f.home.x) }, back = go(f.home.z, f.home.x);
            if (f.hind) {
                // her feet push until the leg is long, the heel first, then they trail behind her, soles up, legs and body one line, and swing forward beside her for the landing
                const roll = L.roll * ss(T1 + 0.2 * L.push, T2, t), k1 = (Math.hypot(o.x - back.x, o.z - back.z) > 8 ? 1 : 0) * ss(0, 0.8 * T1, t); if (t < T2) return { x: mix(o.x, back.x, k1), z: mix(o.z, back.z, k1), y: 3 * Math.sin(Math.PI * k1), h: mix(o.h, a.H, k1), roll };
                const u = (t - T2) / (L.air + 0.03), way = Math.atan2(L.vy - G * Math.min(t - T2, 0.38 * L.air), L.vz), far = LEG.far[64] * mix(0.66, 0.985, L.k), trail = { z: e.z - far * Math.cos(way), y: e.y - far * Math.sin(way), x: f.m * (LEG.A.x + 9) }, g = ss(0.40, 0.96, u), k0 = ss(0, 0.20, u), o1 = go(L.off.z, f.m * L.off.x), off = { x: o1.x + (o.x - back.x) * (1 - k1), z: o1.z + (o.z - back.z) * (1 - k1), y: L.off.y }, tr = go(trail.z, trail.x), end_ = f.L.end.y, wide = go(0, f.m * 26 * Math.sin(Math.PI * g)), here = go(0, 0);
                if (u >= 1) return { ...land, y: 0, h: a.H, roll: 0 };
                // (forward they come folded, beside her body, and find the ground only at the end)
                const near = go(e.z + f.home.z, f.home.x), h_ = ss(0.80, 1, u), to = { x: mix(near.x, land.x, h_), z: mix(near.z, land.z, h_), y: mix(e.y - HIP + end_, end_, h_) }; e.roll = mix(mix(L.roll, 165, k0), 0, ss(0.40, 0.84, u));
                const y = mix(mix(off.y, trail.y, k0), to.y, ease(g)) - 14 * Math.sin(Math.PI * g) * ss(0, 0.5, L.k);
                return { x: mix(mix(off.x, tr.x, k0), to.x, g) + wide.x - here.x, z: mix(mix(off.z, tr.z, k0), to.z, g) + wide.z - here.z, y: Math.max(end_ + 40 * Math.sin(clamp(e.roll, 0, 90) * RAD) * (1 - ss(0.9, 1.0, u)), y), h: a.H, roll: e.roll, back: mix(-BEND * L.k, -0.25 * Math.min(50, e.roll), ss(0, 0.22, u)), air: 1, close: k0 * (1 - ss(0.6, 0.95, u)) };
            }
            // her hands leave the ground first, lie back along her sides, then reach out ahead for the ground
            const off = T1 + 0.12 * L.push; if (t < off) return { x: o.x, z: o.z, y: 0, h: o.h, roll: 0 };
            const touch = T3 - 0.004; if (t >= touch) return { ...land, y: 0, h: a.H, roll: 0 };
            const u = (t - off) / (touch - off), c = Math.cos(e.pitch * RAD), n = Math.sin(e.pitch * RAD), rel = { z: mix(22, 9, L.k), y: 3 }, hang = go(e.z + rel.z * c + rel.y * n, f.m * 20), k = ss(0, 0.30, u), g = ss(0.50, 1, u), hy = Math.max(2, e.y + rel.y * c - rel.z * n - f.L.end.y);
            return { x: mix(mix(o.x, hang.x, k), land.x, g), z: mix(mix(o.z, hang.z, k), land.z, g) + 0, y: f.L.end.y + Math.max(0, mix(mix(0, hy, k), 0, g * g)), h: mix(o.h, a.H, k), roll: 118 * k * (1 - ss(0.45, 0.86, u)), air: 1, close: k * (1 - g) };
        });
        e.head = -0.45 * e.pitch; e.lids = bump(T1 + 0.3 * L.push, T2, T2 + 0.35 * L.air, T2 + 0.62 * L.air, t) * 0.95 * L.k + bump(T3 - 0.03, T3 + 0.02, T3 + 0.08, T3 + 0.2, t) * 0.8; return e;
    }

    /** in the water: where ankles and wrists are, from hip and shoulder, in her own frame (left; millimetres); u: the stroke (0 draw the legs up, 0.40 kick, 0.62 glide); how: 1 swimming, 0 hanging at the surface */
    const F_ = LEG.far[64], glide = new V3(7, -3, -0.975 * F_), drawn = new V3(24, -7, -17), wideK = new V3(62, -8, -58), TILT = rot(X, -LINE);                  // (told along the line of her trunk, which rises at rest)
    function stroke(u, how, t, m) {
        const p = new V3(), draw = ss(0, 0.38, u), kick = ss(0.40, 0.60, u); if (u < 0.40) p.copy(glide).lerp(drawn, draw).add(new V3(10 * Math.sin(Math.PI * draw), -9 * Math.sin(Math.PI * draw), 0)); else { const a = drawn.clone().lerp(wideK, kick), b = wideK.clone().lerp(glide, kick); p.copy(a.lerp(b, kick)); }
        p.applyQuaternion(TILT); const hang = new V3(26 + 5 * Math.sin(t * 0.9 + m), -52 + 9 * Math.sin(t * 0.7 + 2.1 * m), -34 + 8 * Math.sin(t * 0.55 + 1.3 * m)); p.lerp(hang, 1 - how);
        const sweep = u < 0.40 ? ss(0.05, 0.38, u) : 1 - ss(0.40, 0.60, u), w = new V3(13, -9, -30).lerp(new V3(17, -21, 14), sweep); w.lerp(new V3(24 + 2 * Math.sin(t * 1.1 + m), -20, 9 + 5 * Math.sin(t * 0.8 + 2 * m)), 1 - how);
        // soles: at rest they look down; streaming behind her they look up; in the kick they push backward
        const soles = u < 0.40 ? mix(172, 95, ss(0.15, 0.40, u)) : mix(95, 172, ss(0.46, 0.66, u)), spread = u < 0.40 ? mix(0.42, 0.08, ss(0.0, 0.10, u)) + 0.92 * ss(0.30, 0.42, u) : 1 - 0.58 * ss(0.62, 0.8, u);
        return { ankle: p, wrist: w, soles: mix(105, soles, how), spread: mix(0.75, spread, how), palms: mix(35, 100 * (1 - sweep), how) };
    }

    function motion(t) {
        lastT = t; const s = state(t), a = s.act, tau = a ? t - a.t0 : 0; soft.clear();
        for (const [n, b] of bones) { const r = rest.get(n); b.quaternion.copy(r.q); b.position.copy(r.p); }
        const dry = 1 - s.wet, legs = (Math.abs(s.v) + TURN * Math.abs(s.w)) * dry, busy = a ? ss(0, 0.10, tau) * (1 - ss(a.long - 0.14, a.long, tau)) : 0, go = ss(3, 16, legs) * (1 - (a ? ss(0, 0.10, tau) : 0)), on = go * ss(6, 20, Math.abs(s.v)), F = TAU * s.F, T = { x: s.x, z: s.z, H: s.H, lift: s.lift, sx: 0, sz: 0, pitch: 0, roll: 0, yaw: 0, s0: [0, 0], s1: [0, 0], hd: [0, 0, 0] };
        T.yaw += -3.2 * Math.cos(F) * on; T.s0[1] += 3.0 * Math.cos(F) * on; T.s1[1] += 2.6 * Math.cos(F) * on; T.hd[1] += -2.2 * Math.cos(F) * on; T.sx += 1.2 * Math.sin(F) * go; T.lift += 0.5 * Math.cos(2 * F + 0.6) * on; T.hd[1] += clamp(s.w, -1.4, 1.4) * 7 * go;
        // the breath: the floor of her mouth pumps in bursts; now and then the lungs take a turn
        const slow = Math.sin(t * 0.31 + seed) + Math.sin(t * 0.173 + 2 * seed), pump = 0.30 + 0.70 * ss(-0.7, 0.4, slow); shift('throat', 0, (-0.30 + 0.85 * Math.sin(TAU * 2.1 * t)) * pump * (1 - 0.8 * busy) * (1 - 0.7 * s.swims * s.wet), 0);
        // a blink: the lids close, the ball goes in
        const slot = Math.floor(t / 8), when = 8 * slot + 1 + 6 * hash(slot + 13 * seed), own = hash(slot * 3.7 + seed) > 0.35 ? bump(0, 0.08, 0.13, 0.28, t - when) : 0; let lids = own;
        for (const b of acts) if (b.kind === 'blink' && t >= b.t) lids = Math.max(lids, bump(0, 0.08, 0.13, 0.28, t - b.t));
        // watching: her breast comes up on her arms
        const mood = ease(s.mood) * dry; if (mood > 0) { T.pitch += -12 * mood; T.s0[0] += -3.5 * mood; T.hd[0] += 7.5 * mood; T.lift += -3.2 * mood; T.sz += -2 * mood; }
        // what she looks at
        { let i = looks.length - 1; while (i > 0 && looks[i].t > t) i--; const see = (p) => { if (!p) return [0, 0]; const dx = p.x - s.x, dz = p.z - s.z, e = wrap(Math.atan2(dx, dz) - s.H) / RAD, d = Math.max(40, Math.hypot(dx, dz) - 60); return [clamp(e, -14, 14), clamp(Math.atan2(34 - p.y, d) / RAD, -14, 16)]; };
            const b = see(looks[i].p), o = i ? see(looks[i - 1].p) : [0, 0], k = ease((t - looks[i].t) / 0.25), e = mix(o[0], b[0], k) * (1 - busy), p = mix(o[1], b[1], k) * (1 - busy); T.hd[1] += 0.8 * e; T.s1[1] += 0.4 * e; T.hd[0] += p; }
        let feet = null;
        if (a?.kind === 'leap') {
            const e = inLeap(a, tau, { x: s.x, z: s.z }); feet = e.feet; T.H = e.H; const own = T.pitch; T.pitch = own + e.pitch + 4 * e.long; T.s0[0] += -10 * e.long; T.hd[0] += e.head * 0.7 + 5 * e.long; lids = Math.max(lids, e.lids); shift('throat', 0, 0.5 * e.long, 0);
            const c = Math.cos(T.pitch * RAD), n = Math.sin(T.pitch * RAD); T.x = s.x + Math.sin(e.H) * (e.z - HIP * n); T.z = s.z + Math.cos(e.H) * (e.z - HIP * n); T.lift = e.y - HIP * c + (T.lift - s.lift);              // the hips' own place: from there back to the ground point under her
        } else if (a?.kind === 'snap' && tau > 0) {
            // she fixes it, throws herself forward, the tongue is out and back before one has seen it, then she swallows with her eyes
            const k = ss(0, 0.16, tau) * (1 - ss(0.60, 0.98, tau)), hit = bump(0.20, 0.245, 0.29, 0.38, tau), lunge = bump(0.18, 0.25, 0.34, 0.64, tau); strike(T, a.u, k, lunge);
            lay('snap', hit, /^(jaw|throat|lid|eye)/); roll(bump(0.205, 0.247, 0.275, 0.340, tau)); lids = Math.max(lids * (1 - k), bump(0.50, 0.58, 0.70, 0.86, tau)); lay('swallow', bump(0.50, 0.59, 0.70, 0.88, tau), /^throat/);
        } else if (a?.kind === 'gape') { const k = bump(0, 0.45, 1.05, 1.6, tau); lay('gape', k, /^(jaw|throat|tongue)/); T.hd[0] += -10 * k; lids = Math.max(lids, bump(0.15, 0.5, 1.0, 1.45, tau) * 0.8); }
        // in the water: her trunk stretches and lies level, or hangs by the eyes
        const u = frac(s.S), wet = ease(s.wet); let W = 0; if (wet > 0) {
            const how = ease(s.swims), surge = bump(0.40, 0.50, 0.62, 0.9, u); W = wet; T.pitch += wet * mix(-9 + 1.2 * Math.sin(t * 0.8), 17 - 3 * surge + 2 * Math.sin(TAU * u), how); T.s0[0] += -wet * mix(2, 11, how); T.hd[0] += -wet * mix(-6, 10, how); T.lift = mix(T.lift, s.y - mix(33, 21, how) + 0.8 * Math.sin(t * 1.3) * (1 - how), wet); T.roll += wet * how * clamp(s.w, -1.5, 1.5) * -6; }
        lay('swallow', clamp(lids, 0, 1), /^(lid|eye)/);

        // ---- the trunk
        const root = bones.get('root'), Qr = rot(Y, T.H / RAD + T.yaw).multiply(rot(X, T.pitch)).multiply(rot(new V3(0, 0, 1), T.roll)), cH = Math.cos(T.H), sH = Math.sin(T.H), Pr = new V3(T.x + T.sx * cH + T.sz * sH, T.lift, T.z - T.sx * sH + T.sz * cH);
        root.position.copy(Pr).divideScalar(1000).add(rest.get('root').p); root.quaternion.copy(Qr).multiply(rest.get('root').q);
        set('spine_0', rot(Y, T.s0[1]).multiply(rot(X, T.s0[0]))); set('spine_1', rot(Y, T.s1[1]).multiply(rot(X, T.s1[0]))); set('head', rot(Y, T.hd[1]).multiply(rot(X, T.hd[0])));
        const tr = { root: [Pr, Qr] }, grow = (n, up) => { const [p, q] = tr[up]; tr[n] = [AT[n].clone().sub(AT[up]).applyQuaternion(q).add(p), q.clone().multiply(bones.get(n).quaternion)]; };
        grow('pelvis', 'root'); grow('spine_0', 'pelvis'); grow('spine_1', 'spine_0'); grow('spine_2', 'spine_1');
        for (const n of ['tongue_0', 'tongue_1', 'tongue_2']) bones.get(n)?.scale.set(1, 1, 1);
        for (const [n, o] of soft) { const b = bones.get(n); if (!b) continue; b.quaternion.multiply(o.q); b.position.addScaledVector(o.t, 0.001); if (o.s) b.scale.copy(o.s); }                              // (the tongue is drawn out: narrow and long)

        // ---- the feet, and the limbs that lead to them
        const wakes = {};
        FEET.forEach((f, i) => {
            let g; const L = f.L, side = f.m > 0 ? (x) => x : flip, w = f.s;
            if (feet) g = feet[i];
            else {
                const o = s.f[i], n = s.b.f[i], up = o.up > 0 && n.up > 0 ? mix(o.up, n.up, s.k) : o.up > 0 ? mix(o.up, 1, s.k) : n.up > 0 ? n.up * s.k : 0;
                if (up > 0) { const q = n.up > 0 ? n : o, e = ease(up), hi = (f.hind ? 4.2 : 4.6) * (0.5 + 0.5 * go), out_ = f.m * (f.hind ? 3 : 2) * Math.sin(Math.PI * up); g = { x: mix(q.x0, q.to.x, e) + out_ * cH, z: mix(q.z0, q.to.z, e) - out_ * sH, y: hi * Math.sin(Math.PI * up) ** 1.55, h: q.h0 + wrap(q.to.h - q.h0) * e, roll: (f.hind ? 16 : 22) * q.roll * Math.sin(Math.PI * up) }; }
                else g = { x: o.x, z: o.z, y: 0, h: o.h, roll: 0 };
            }
            // where the ankle is when the foot rolls over its toes
            const yaw = rot(Y, g.h / RAD), at0 = new V3(g.x, (g.air ? 0 : L.end.y) + g.y + (g.air ? 0 : f.hind ? tips(g.roll || 0) : 9 * Math.sin(0.75 * (g.roll || 0) * RAD)), g.z);
            if (f.hind && g.roll && !g.air) { const toe = TOE.clone(); toe.x *= f.m; at0.add(toe.clone().applyQuaternion(yaw)).sub(toe.applyQuaternion(rot(X, g.roll)).applyQuaternion(yaw)); }
            const carrier = f.hind ? 'pelvis' : 'spine_2', [Pt, Qtr] = tr[carrier], inv = Qtr.clone().invert(), A = L.A.clone(); A.x *= f.m; const hipAt = A.sub(AT[carrier]).applyQuaternion(Qtr).add(Pt), v = at0.clone().sub(hipAt).applyQuaternion(inv); v.x *= f.m;
            let lies = yaw.clone().multiply(rot(X, g.roll || 0)), back = f.hind ? g.back ?? -(g.roll || 0) : 0.25 * Math.min(g.roll || 0, 40), close = g.close ?? 0;
            if (W > 0) { const q = stroke(u, ease(s.swims), t, f.m), to = f.hind ? q.ankle : q.wrist; v.lerp(to, W); lies.slerp(Qtr.clone().multiply(rot(X, f.hind ? q.soles : q.palms)), W); back = mix(back, 0, W); close = mix(close, 1 - 2 * q.spread, W); }
            const d = v.length(), q = L.q(d), r = L.to(q), S = new Qt().setFromUnitVectors(r.normalize(), v.clone().normalize()), an = L.open(q);
            let turned = 0; if (W < 1) {                                                               // no knee, heel or elbow under the ground: the limb turns about the line from hip to foot (told for the left: the world's upward line as this limb sees it)
                const up = new V3(0, 1, 0).applyQuaternion(inv), n = v.clone().normalize(); up.x *= f.m; let turn = 0;
                for (const [k, floor] of f.hind ? [[1, 5.2], [3, 3.4]] : [[1, 4.2]]) {
                    const e = L.carry(L.j[k], q, k).sub(L.A).applyQuaternion(S); if (turn) e.applyQuaternion(rot(n, turn));
                    const along = n.clone().multiplyScalar(e.dot(n)), c = e.clone().sub(along), y0 = hipAt.y + up.dot(along), p1 = up.dot(c), p2 = up.dot(n.clone().cross(c)), want = floor - y0, R = Math.hypot(p1, p2); if (p1 >= want || R < 1e-6) continue;
                    const top = Math.atan2(p2, p1), off = Math.acos(clamp(want / R, -1, 1)), a = wrap(top - off), b = wrap(top + off); turn += (Math.abs(a) < Math.abs(b) ? a : b) / RAD;
                }
                if (turn) S.premultiply(rot(n, (turned = 30 * Math.tanh(turn / 30) * (1 - W))));                 // (gently: where a joint hangs right under that line a millimetre would ask for half a turn)
            }
            set(L.root.slice(0, -1) + w, side(S)); if (f.hind) set('hip_pt_' + w, side(new Qt().slerp(S, 0.5)));
            const low = S.clone(); L.names.forEach((nm, k) => { const h = rot(L.axes[k], an[k]); set(nm.slice(0, -1) + w, side(h)); low.multiply(h); });
            set((f.hind ? 'metatarsus_' : 'carpus_') + w, Qtr.clone().multiply(side(low)).invert().multiply(lies));
            // toes stay on the ground while the heel comes up; trailing behind her they close
            for (let k = 1; k <= (f.hind ? 5 : 4); k++) {
                const fan = close * (f.hind ? [16, 9, 2, -5, -13][k - 1] : [26, 10, -4, -20][k - 1]); if (fan) set(`${f.hind ? 'h' : 'f'}_digit${k}_0_${w}`, side(rot(Y, fan)));
                if (back) set(`${f.hind ? 'h' : 'f'}_digit${k}_1_${w}`, rot(X, clamp(back, -BEND, 30)));
            }
            const lp = probe.feet[i]; lp.up = g.y > 0.2 || W > 0 ? 1 : 0; lp.short = d - L.far[64]; lp.x = g.x; lp.y = g.y; lp.z = g.z; lp.q = q; lp.turn = turned; lp.v = v.toArray();
            wake(wakes, f, S, q); if (f.hind) wakes['web_' + w] = clamp(-close, 0, 1); lp.aim = wakes['aim_' + (f.hind ? 'leg_' : 'arm_') + w];
        });
        for (const m of skins) for (let i = 0; i < m.keys.length; i++) m.mesh.morphTargetInfluences[i] = wakes[m.keys[i]] ?? 0;
        Object.assign(probe, { x: Pr.x * size / 1000, z: Pr.z * size / 1000, y: T.lift * size / 1000, heading: T.H, speed: (s.wet > 0.5 ? s.sv : s.v) * size / 1000, stride: s.F, doing: s.wet > 0.05 ? (s.swims > 0.5 ? 'swim' : 'float') : a ? a.kind : go > 0.05 ? 'creep' : s.mood > 0.05 ? 'watch' : 'sit', wakes });
    }

    // ------------------------------------------------------------------------------------------- the folds of her skin: each shape is awake as far as its limb stands where the shape was drawn
    const FO = B.folds || {}, skins = [];
    group.traverse?.((o) => { if (o.isSkinnedMesh && o.morphTargetDictionary && o.morphTargetInfluences) { const keys = []; for (const [k, i] of Object.entries(o.morphTargetDictionary)) keys[i] = k; skins.push({ mesh: o, keys }); } });
    const aimOf = (v) => [Math.atan2(v.z, v.x) / RAD, Math.asin(clamp(v.y / v.length(), -1, 1)) / RAD], LINES = { leg: at('patella_L').clone().sub(LEG.A), arm: at('elbow_pt_L').clone().sub(ARM.A) };
    function wake(W, f, S, q) {
        const k = f.hind ? 'leg' : 'arm', a0 = aimOf(LINES[k]), a1 = aimOf(LINES[k].clone().applyQuaternion(S)), sw = (((a0[0] - a1[0] + 120) % 360) + 360) % 360 - 120, p = [sw, a1[1] - a0[1], 100 * q], D = FO.fans?.[k]; W['aim_' + k + '_' + f.s] = p;       // degrees swung toward the tail, degrees risen, how far open (in hundredths)
        if (!D) return; const e = D.at.map((c) => Math.exp(-(((p[0] - c[0]) ** 2 + (p[1] - c[1]) ** 2 + (p[2] - c[2]) ** 2) / D.reach ** 2)));
        D.shapes.forEach((n, i) => { let w = 0; for (let j = 0; j < e.length; j++) w += e[j] * D.mix[j][i + 1]; W[n + '_' + f.s] = clamp(w, 0, 1.04); });
    }

    const water = (how) => { const w = last(wets, lastT); while (wets.length > 1 && wets[wets.length - 1].t >= lastT) wets.pop(); wets.push({ t: lastT, how, y: w.y }); forget(lastT); };
    const controls = {
        speed: (x) => order({ speed: x }), turn: (w) => order({ turn: w }), stop: () => order({ speed: 0 }),
        walkTo: (x, z, o = {}) => order({ to: typeof x === 'object' ? x : { x, y: 0, z }, ...(typeof x === 'object' ? z : o) }),
        /** a leap: metres, or a place; without a word about half a metre */
        leap: (o) => act(o != null && typeof o === 'object' ? { kind: 'leap', to: ((p) => ({ x: p.x, z: p.z }))(local(o)) } : { kind: 'leap', far: (o ?? 0.50 * size) * 1000 / size }),
        /** the water: swim() with the speed and the turns she is told, float() hanging at the surface, land() back on her feet; water(y): how high the surface stands (metres over her ground) */
        swim: () => water('swim'), float: () => water('float'), land: () => water(null), water: (y) => { const w = last(wets, lastT); wets.push({ ...w, t: lastT, y: y * 1000 / size }); forget(lastT); },
        /** the tongue: at a place on the ground or a little over it; what is out of reach she goes up to first */
        snap: (o) => { const s = state(lastT), p = o ? local(o) : { x: s.x + Math.sin(s.H) * 112, y: 3, z: s.z + Math.cos(s.H) * 112 }, far = Math.hypot(p.x - s.x, p.z - s.z), e = Math.abs(wrap(Math.atan2(p.x - s.x, p.z - s.z) - s.H)); if (far > NEAR - 10 && far < FAR && e < 0.34) act({ kind: 'snap', p }); else order({ to: o, near: 0.106 * size, then: { kind: 'snap', p } }); },
        watch: (on = true) => { moods.push({ t: lastT, on }); forget(lastT); }, blink: () => act({ kind: 'blink' }), gape: () => act({ kind: 'gape' }), look: (p) => { looks.push({ t: lastT, p: p ? local(p) : null }); },
        /** where the pad of her tongue is now, in the scene: what sticks to it is carried home with it */
        pad: (v = new V3()) => { const b = bones.get('tongue_2'); b.updateWorldMatrix(true, false); return b.localToWorld(v.copy(PAD).sub(AT.tongue_2).multiplyScalar(0.001)); },
    };
    return { case: 'frog', motion, controls, pace: 0.26 * size, probe: () => ({ ...probe }), extend(api) { for (const k of ['leap', 'snap', 'watch', 'blink', 'gape', 'look', 'stop', 'pad', 'swim', 'float', 'land', 'water']) api[k] = controls[k]; api.pace = 0.26 * size; } };
}
