// toad_life.js: HOW A TOAD LIVES: he sits like a stone and breathes with his throat, walks low on all fours, turns on the spot, leaps and lands on his hands, pumps himself up, shoots his tongue out and swallows with his eyes.
// For a glb whose record says motion: { case: 'toad', hinges, poses, folds }.
//   const t = await Bestiary.create({ species: 'sonoran_toad' });
//   t.speed(0.06);  t.turn(0.5);  t.walkTo(x, z);  t.leap(0.30);  t.leap({ x, z });  t.snap({ x, y, z });  t.threat(true);  t.blink();  t.gape();  t.look({ x, y, z });  t.pad() (where his tongue's pad is)          metres at the size he is shown, radians a second
// ONE RULE MOVES HIS LIMBS: a limb opens (knee and heel together, or the elbow) as far as the way from hip to foot demands, then turns there by the shortest way.
// Every foot stays where it came down until it lifts. The folds of his skin wake with the limbs (shapes in the glb). All of it is a function of time and of the orders given: a moment can be asked for again.
const THREE = globalThis.THREE, V3 = THREE.Vector3, Qt = THREE.Quaternion;
const RAD = Math.PI / 180, TAU = 2 * Math.PI, DT = 1 / 60, KEEP = 3600, G = 9810;                                  // (millimetres of his life inside, metres outside)
const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), mix = (a, b, k) => a + (b - a) * k, ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, ease = (t) => { t = clamp(t, 0, 1); return t * t * t * (t * (6 * t - 15) + 10); };
const wrap = (a) => a - TAU * Math.round(a / TAU), frac = (x) => x - Math.floor(x), bump = (a, b, c, d, x) => ss(a, b, x) * (1 - ss(c, d, x));
const X = new V3(1, 0, 0), Y = new V3(0, 1, 0), rot = (ax, deg) => new Qt().setFromAxisAngle(ax, deg * RAD), flip = (q) => new Qt(q.x, -q.y, -q.z, q.w), hash = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

export function toadMotion(gltf, bones, group, sp, opts = {}) {
    const B = gltf.parser?.json?.extras?.bestiary || gltf.userData?.bestiary || {}, M = B.motion || {}, size = group.scale.x || 1, seed = opts.seed ?? 1;
    const rest = new Map([...bones].map(([n, b]) => [n, { q: b.quaternion.clone(), p: b.position.clone() }])), AT = {};
    const at = (n) => { if (AT[n]) return AT[n]; const b = bones.get(n), up = b.parent && bones.get(b.parent.name) === b.parent ? at(b.parent.name) : new V3(); return (AT[n] = up.clone().add(rest.get(n).p.clone().multiplyScalar(1000))); };
    for (const n of bones.keys()) at(n);
    const H = Object.fromEntries(Object.entries(M.hinges).map(([k, v]) => [k, new V3(...v)]));

    // ------------------------------------------------------------------------------------------- a limb, told for the left side; the right one is its mirror image
    const limb = (root, joints, end, axes, open) => {
        const L = { A: at(root), j: joints.map(at), end: at(end), axes, open };
        L.to = (q) => { const a = open(q), p = L.end.clone(); for (let i = joints.length - 1; i >= 0; i--) p.sub(L.j[i]).applyQuaternion(rot(axes[i], a[i])).add(L.j[i]); return p.sub(L.A); };
        L.far = Array.from({ length: 65 }, (_, i) => L.to(i / 64).length()); L.near = Array.from({ length: 9 }, (_, i) => L.to(-0.02 * i).length());                      // (a foot close under the hip: he can fold a little tighter than he sits)
        L.q = (d) => { if (d <= L.far[0]) { if (d <= L.near[8]) return -0.16; let i = 0; while (i < 7 && L.near[i + 1] > d) i++; return -0.02 * (i + (L.near[i] - d) / (L.near[i] - L.near[i + 1])); } if (d >= L.far[64]) return 1; let a = 0, b = 64; while (b - a > 1) { const m = (a + b) >> 1; if (L.far[m] < d) a = m; else b = m; } return (a + (d - L.far[a]) / (L.far[b] - L.far[a])) / 64; };
        return L;
    };
    const LEG = limb('femur_L', ['tibia_L', 'tarsus_L'], 'metatarsus_L', [H.knee, H.heel], (q) => [100 * q, q < 0 ? 60 * q : 118 * q ** 1.25]), ARM = limb('humerus_L', ['radius_L'], 'carpus_L', [H.elbow], (q) => [110 * q]);
    const PUSH = limb('femur_L', ['tibia_L', 'tarsus_L'], 'metatarsus_L', [H.knee, H.heel], (q) => [106 * Math.max(0, q) ** 0.82 + (q < 0 ? 100 * q : 0), q < 0 ? 60 * q : 118 * q ** 2.1]);                 // in a leap the leg opens from the hip outward: the knee first, the heel after it, the toes leave last
    const TOE = new V3().add(at('h_digit2_0_L')).add(at('h_digit3_0_L')).add(at('h_digit4_0_L')).divideScalar(3).sub(LEG.end);                  // where a foot rolls when the heel comes up, from its ankle
    const FEET = [['L', 1, LEG, 0.00], ['L', 1, ARM, 0.30], ['R', -1, LEG, 0.50], ['R', -1, ARM, 0.80]].map(([s, m, L, ph]) => ({ s, m, L, ph, hind: L === LEG, home: { x: m * L.end.x, z: L.end.z }, mid: L === LEG ? { x: m * 40, z: -19 } : { x: m * 27, z: 74 }, h: L === LEG ? m * 0.10 : m * -0.20, duty: L === LEG ? 0.72 : 0.68 }));
    const TIP = 25, BEND = 62, tips = (roll) => TIP * Math.sin(clamp(roll - BEND, 0, 90) * RAD);                    // (from the root of the toes to their ends, mm; so far they bend; beyond that he stands on their tips, so much higher)
    const STRIDE = 76, PACE = 62, TURN = 104;                                                                                  // one round of all four feet carries him so far (mm); so fast he goes when nothing hurries him (mm a second); a radian of turning is as much walking as so many mm

    // ------------------------------------------------------------------------------------------- orders
    const cmds = [{ t: -1e9, v: 0, w: 0, to: null }], acts = [], looks = [{ t: -1e9, p: null }], moods = [{ t: -1e9, on: false }];
    let lastT = 0, C = null, first = 0;
    const local = (p) => { group.updateMatrixWorld(true); const v = new V3(p.x ?? p[0], p.y ?? (p.length > 2 ? p[1] : 0), p.z ?? p[2] ?? p[1]); return group.worldToLocal(v).multiplyScalar(1000); };
    const forget = (t) => { if (C) C.length = Math.min(C.length, Math.max(1, Math.floor(t / DT) + 1 - first)); };
    const last = (list, t) => { let i = list.length - 1; while (i > 0 && list[i].t > t) i--; return list[i]; };
    function order(o) {
        const t = lastT, c = { ...last(cmds, t), t };
        if (o.speed != null) { c.v = o.speed * 1000 / size; if (!o.to) c.to = null; }
        if (o.turn != null) { c.w = o.turn; c.to = null; }
        if (o.to) { const p = local(o.to); c.to = { x: p.x, z: p.z, near: (o.near ?? 0) * 1000 / size, then: o.then }; if (o.speed == null) c.v = Math.max(c.v, PACE); }
        if (o.speed === 0) { c.to = null; c.w = 0; }
        while (cmds.length > 1 && cmds[cmds.length - 1].t >= t) cmds.pop();
        cmds.push(c); forget(t);
    }
    const act = (a) => { acts.push({ ...a, t: lastT }); forget(lastT); };

    // ------------------------------------------------------------------------------------------- his state, sixty steps a second: where he is, where each foot stands or is going
    const out = (s, p, k = s.H) => ({ x: s.x + p.x * Math.cos(k) + p.z * Math.sin(k), z: s.z - p.x * Math.sin(k) + p.z * Math.cos(k) });
    const start = () => { const s = { x: opts.start?.x ?? 0, z: opts.start?.z ?? 0, H: opts.start?.heading ?? 0, v: 0, w: 0, F: 0, lift: 0, idle: 9, act: null, next: null, done: -1, mood: 0 }; s.f = FEET.map((f) => ({ ...out(s, f.home), h: s.H, u: 0.4 * f.duty, up: 0, dur: 0 })); return s; };
    const HANG = opts.hang ?? [98, 13, 28], LEAP = { crouch: 0.13, push: 0.125, settle: 0.34 }, ROLL = 96;                                              // (so far a heel comes up when he pushes off)
    // the ankle over the tips of the toes when he has pushed himself off; and so far his hips go from the crouch until his legs are long (95 of 100) and the toes leave the ground
    const RISE = 26 * RAD, LOW = { z: -5, y: 27 }, OFF = LEG.end.clone().add(new V3(0, tips(ROLL), 0)).add(TOE).sub(TOE.clone().applyQuaternion(rot(X, ROLL)));
    const REACH = (() => { let a = 40, b = 260; for (let i = 0; i < 40; i++) { const m = (a + b) / 2, d = OFF.clone().sub(new V3(LEG.A.x, LOW.y + m * Math.sin(RISE), LOW.z + m * Math.cos(RISE))).length(); if (d < 0.95 * LEG.far[64]) a = m; else b = m; } return a; })();
    /** a leap over D mm: how he leaves the ground, how long he is in the air */
    function launch(D) {
        const a = RISE, p0 = LOW, down = 46, slide = opts.slide ?? 34, reach = clamp((D - slide - p0.z - 45) / Math.cos(a), 40, REACH), p1 = { z: p0.z + reach * Math.cos(a), y: p0.y + reach * Math.sin(a) }, far = Math.max(40, D - p1.z - slide); let v = 1200;
        for (let i = 0; i < 40; i++) { const vy = v * Math.sin(a), T = (vy + Math.sqrt(vy * vy + 2 * G * Math.max(1, p1.y - down))) / G, x = v * Math.cos(a) * T; v *= Math.sqrt(far / x); }
        const vy = v * Math.sin(a), vz = v * Math.cos(a), air = (vy + Math.sqrt(vy * vy + 2 * G * Math.max(1, p1.y - down))) / G;
        const hip = new V3(LEG.A.x, p1.y, p1.z), off = OFF.clone().sub(hip), far_ = LEG.far[64] * 0.998; if (off.length() > far_) off.setLength(far_); off.add(hip);
        return { D, p0, p1, vy, vz, air, down, slide, off, push: clamp(2 * reach / v, 0.09, 0.26) };
    }
    function step(s, t) {
        const c = last(cmds, t), n = { ...s, act: s.act }, busy = s.act;
        // something he was asked to do begins, or ends
        if (busy && t - busy.t0 >= busy.long) {
            if (busy.kind === 'leap') { n.x = s.x + busy.L.D * Math.sin(busy.H); n.z = s.z + busy.L.D * Math.cos(busy.H); n.H = busy.H; n.f = FEET.map((f) => ({ ...out(n, f.home), h: n.H, u: 0.4 * f.duty, up: 0, dur: 0 })); n.lift = 0; n.idle = 0; }
            n.act = null;
        }
        if (s.next && c.t > s.next.t) n.next = null;                                                     // (a newer order: what he walked up for is forgotten)
        let wait = false; if (!n.act) {
            const a = acts.find((q) => q.t <= t + 1e-9 && q.t > s.done && q.kind !== 'blink') ?? n.next, calm = Math.abs(s.v) + TURN * Math.abs(s.w) < 3 && s.lift < 0.5 && !s.f.some((o) => o.up > 0); wait = !!a && a.kind !== 'leap' && !calm;               // (for the tongue and the yawn he stands first; a leap begins out of the walk)
            if (a && !wait) {
                n.done = Math.max(n.done, a.t); n.next = null;
                if (a.kind === 'leap') { const p = a.to ? { x: a.to.x - s.x, z: a.to.z - s.z } : null, D = clamp(p ? Math.hypot(p.x, p.z) : a.far, 130, 620), L = launch(D), head = p ? s.H + clamp(wrap(Math.atan2(p.x, p.z) - s.H), -0.9, 0.9) : s.H; n.act = { kind: 'leap', t0: t, H: head, H0: s.H, L, long: LEAP.crouch + L.push + L.air + LEAP.settle, f0: s.f, lift0: s.lift }; }
                else if (a.kind === 'snap') n.act = { kind: 'snap', t0: t, long: 1.15, p: a.p, H0: s.H, u: aimed(s, a.p) };
                else if (a.kind === 'gape') n.act = { kind: 'gape', t0: t, long: 1.7 };
            }
        }
        const held = !!n.act || wait;
        let v_ = held ? 0 : c.v, w_ = held ? 0 : c.w;
        if (c.to && !held && n.done < c.t) {
            const dx = c.to.x - s.x, dz = c.to.z - s.z, far = Math.hypot(dx, dz), e = wrap(Math.atan2(dx, dz) - s.H), aim = c.to.near && far < c.to.near + 6;
            w_ = clamp(e * 2.6, -1.3, 1.3); v_ *= Math.max(0, Math.cos(clamp(e, -1.57, 1.57))) ** 2 * clamp((far - c.to.near) / 30, 0, 1);
            if (far < 8 || (aim && Math.abs(e) < 0.12) || (!c.to.near && far < 60 && Math.abs(e) > 1.2)) { v_ = 0; w_ = 0; if (c.to.then && !n.act) n.next = { ...c.to.then, t: c.t }; n.done = Math.max(n.done, c.t); }
        } else if (c.to) { v_ = 0; w_ = 0; }
        n.v = s.v + (v_ - s.v) * DT / 0.16; n.w = s.w + (w_ - s.w) * DT / 0.14;
        if (Math.abs(n.v) < 0.4 && !v_) n.v = 0; if (Math.abs(n.w) < 0.004 && !w_) n.w = 0;
        const legs = Math.abs(n.v) + TURN * Math.abs(n.w), goes = legs > 5 && !held, dF = goes ? legs * DT / STRIDE : 0, go = ss(4, 30, legs);
        n.H += n.w * DT; n.x += Math.sin(n.H) * n.v * DT; n.z += Math.cos(n.H) * n.v * DT; n.F = s.F + dF; n.idle = goes ? 0 : s.idle + DT;
        const want = last(moods, t).on ? 1 : 0; n.mood = s.mood + clamp(want - s.mood, -DT / 1.1, DT / 0.75);
        if (n.act?.kind === 'leap') { n.lift = s.lift; return n; }
        const f0 = n.f, busyFoot = f0.some((o) => o.up > 0 && o.up < 0.55), went = ss(4, 30, Math.abs(s.v) + TURN * Math.abs(s.w)), heel = (o, f) => ss(0.66, 1.0, o.u / f.duty) * went;                 // (how far a heel is up when its foot leaves: from there it goes on)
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
                const m = out(n, { x: mix(f.home.x, f.mid.x, go), z: mix(f.home.z, f.mid.z, go) }), qx = f.m * ((o.x - m.x) * Math.cos(n.H) - (o.z - m.z) * Math.sin(n.H)), qz = (o.x - m.x) * Math.sin(n.H) + (o.z - m.z) * Math.cos(n.H), a = Math.hypot(qx < 0 ? (f.hind ? 3.4 : 2.1) * qx : qx, qz);                 // (inward, under him, it may go half as far)
                if (a > 0.62 * STRIDE * f.duty) u = Math.max(u, f.duty);                                              // it lifts when its turn comes, or when he has gone too far over it
                if (u < f.duty) return { ...o, u };
                const dur = clamp((1 - f.duty) * STRIDE / Math.max(legs, 26), 0.13, 0.36); return { ...o, u, up: 1e-4, dur, x0: o.x, z0: o.z, h0: o.h, r0: heel(o, f), roll: 1, to: goal(n, f, go, dur, v_, w_) };
            }
            // he stands: feet that were left behind come home, one after the other
            if (!n.act && !busyFoot && n.idle > 0.06 && off + 25 * Math.abs(wrap(o.h - n.H)) > 7 && f0.every((q, j) => j === i || Math.hypot(q.x - out(n, FEET[j].home).x, q.z - out(n, FEET[j].home).z) <= off + 1e-6 || q.up > 0)) return { ...o, up: 1e-4, dur: 0.21, x0: o.x, z0: o.z, h0: o.h, r0: heel(o, f), roll: 0.3, to: { ...home, h: n.H } };
            return o;
        });
        const away = !n.act && n.f.some((o, i) => { const h = out(n, FEET[i].home); return o.up > 0 || Math.hypot(o.x - h.x, o.z - h.z) + 25 * Math.abs(wrap(o.h - n.H)) > 7; });       // (first his feet come home, then he sits down between them)
        const lift = goes || away ? mix(13, 19.5, ss(20, 55, Math.abs(n.v))) * (away ? 1 : go) : !n.act && n.idle < 0.12 ? Math.min(n.lift, 13) : 0; n.lift += (lift - n.lift) * DT / 0.16;
        return n;
    }
    /** where a foot will come down: under him as he will be in the middle of its next stand (v_, w_: the pace he is changing to: where he stops, that is the place where he will sit) */
    function goal(s, f, go, wait, v_, w_) {
        const then = (T) => { const run = v_ * T + (s.v - v_) * 0.16 * (1 - Math.exp(-T / 0.16)), a = w_ * T + (s.w - w_) * 0.14 * (1 - Math.exp(-T / 0.14)), H = s.H + 0.5 * a; return { x: s.x + Math.sin(H) * run, z: s.z + Math.cos(H) * run, H: s.H + a }; };
        const b = then(wait + 0.5 * f.duty * STRIDE / Math.max(26, Math.abs(v_) + TURN * Math.abs(w_))), p = out(b, { x: mix(f.home.x, f.mid.x, go), z: mix(f.home.z, f.mid.z, go) }), l = then(wait), c = Math.cos(l.H), n = Math.sin(l.H), side = f.m * ((p.x - l.x) * c - (p.z - l.z) * n), lack = (f.hind ? 36 : 15) - side;
        if (lack > 0) { p.x += f.m * lack * c; p.z -= f.m * lack * n; }                                               // (never under his breast)
        return { ...p, h: b.H + f.h * go };
    }
    function state(t) {
        const n = Math.max(0, t) / DT, i = Math.floor(n + 1e-9), k = clamp(n - i, 0, 1);
        if (!C || i < first) { C = [start()]; first = 0; }
        while (C.length + first < i + 2) { C.push(step(C[C.length - 1], (C.length - 1 + first) * DT)); if (C.length > 1.3 * KEEP) { const cut = C.length - KEEP; C.splice(0, cut); first += cut; } }
        const a = C[i - first], b = C[i + 1 - first], o = { ...a, k, b };
        if (a.act === b.act || !(a.act && a.act.kind === 'leap')) for (const q of ['x', 'z', 'H', 'v', 'w', 'F', 'lift', 'mood']) o[q] = mix(a[q], b[q], k);
        return o;
    }

    // ------------------------------------------------------------------------------------------- the picture of a moment: trunk, then feet, then limbs, then folds
    const P = M.poses || {}, set = (n, q) => bones.get(n).quaternion.copy(rest.get(n).q).multiply(q);
    const soft = new Map();                                                                                          // jaw, tongue, lids, eyes, throat, flanks: parts of drawn poses, each by its share
    function lay(name, k, only) { if (k <= 0) return; for (const [n, j] of Object.entries(P[name] || {})) { if (only && !only.test(n)) continue; let o = soft.get(n); if (!o) soft.set(n, (o = { q: new Qt(), t: new V3() })); if (j.q) o.q.multiply(new Qt().slerp(new Qt(...j.q), k)); if (j.t) o.t.addScaledVector(new V3(...j.t), k); } }
    const shift = (n, x, y, z) => { let o = soft.get(n); if (!o) soft.set(n, (o = { q: new Qt(), t: new V3() })); o.t.add(new V3(x, y, z)); };
    /** the tongue does not swing round like a door (it would go up through the upper jaw): it ROLLS. Its root rises and goes over, its free part lies folded back until the root is over the lip, then it flies out and is drawn long; home the same way. h: 0 at home .. 1 shot out */
    const ROLLS = ['tongue_0', 'tongue_1', 'tongue_2', 'tongue_3'], BACK = [0, 0, 95, 50];
    function roll(h) {
        if (h <= 0) return; const go = ss(0, 0.58, h), out = ss(0.52, 0.96, h), curl = bump(0.02, 0.32, 0.46, 0.86, h), long = ss(0.55, 1, h), small = 1 - 0.30 * bump(0, 0.28, 0.5, 0.92, h);
        ROLLS.forEach((n, i) => {
            const j = P.snap?.[n]; if (!j) return; let o = soft.get(n); if (!o) soft.set(n, (o = { q: new Qt(), t: new V3() })); const full = j.q ? 2 * Math.atan2(j.q[0], j.q[3]) / RAD : 0;
            o.q.multiply(rot(X, BACK[i] ? full * out - BACK[i] * curl : full * go)); if (j.t) o.t.addScaledVector(new V3(...j.t), i ? long : go); (o.s ??= new V3(1, 1, 1)).multiply(new V3(...(j.s ?? [1, 1, 1]).map((v) => 1 + (v - 1) * long))); if (!i) o.s.multiplyScalar(small);
        });
    }
    /** a strike: u = [turn, lunge, nod], solved once against the pad of his tongue, so that it lands on the place that was named */
    const strike = (T, u, k, lunge) => { T.hd[1] += 0.55 * u[0] * k; T.s1[1] += 0.45 * u[0] * k; T.lift += 15 * lunge + 5 * k * (1 - lunge); T.sz += u[1] * lunge; T.pitch += 6 * lunge + 0.30 * u[2] * k; T.s0[0] += 4 * lunge + 0.15 * u[2] * k; T.s1[0] += 2 * lunge + 0.10 * u[2] * k; T.hd[0] += -6 * lunge + 0.45 * u[2] * k; };
    const TONGUE = []; for (let b = bones.get('tongue_3'); b && bones.get(b.name) === b; b = b.parent) TONGUE.unshift(b.name);
    const PAD = new V3(...(M.pad ?? [0, 25.7, 82.8])), NEAR = 134, FAR = 172;                                          // (the middle of the pad's lower side, on the animal at rest; so near and so far he strikes from where he sits)
    function pad(u) {
        const T = { hd: [0, 0], s0: [0, 0], s1: [0, 0], lift: 0, sz: 0, pitch: 0 }; strike(T, u, 1, 1); const own = { spine_0: T.s0, spine_1: T.s1, head: T.hd }, p = new V3(0, T.lift, T.sz).add(AT.root), q = rot(X, T.pitch); let up = 'root';
        for (const n of TONGUE.slice(1)) { const j = P.snap?.[n] ?? {}, a = own[n]; p.add(AT[n].clone().sub(AT[up]).add(new V3(...(j.t ?? [0, 0, 0]))).applyQuaternion(q)); if (a) q.multiply(rot(Y, a[1])).multiply(rot(X, a[0])); if (j.q) q.multiply(new Qt(...j.q)); up = n; }
        return p.add(PAD.clone().sub(AT[up]).applyQuaternion(q));
    }
    function aim(to) {
        const u = [clamp(Math.atan2(to.x, to.z - 40) / RAD, -38, 38), clamp(to.z - 146, -12, 26), 0], lim = [[-38, 38], [-14, 26], [-52, 16]], e = new V3();
        for (let i = 0; i < 9; i++) {
            const f = pad(u).sub(to); if (f.lengthSq() < 1e-4) break;
            const [a, b, c] = [0, 1, 2].map((k) => { const w = u.slice(); w[k] += 0.5; return pad(w).sub(to).sub(f).multiplyScalar(2); }), det = a.dot(e.crossVectors(b, c)); if (Math.abs(det) < 1e-6) break;
            const d = [f.dot(e.crossVectors(b, c)), f.dot(e.crossVectors(c, a)), f.dot(e.crossVectors(a, b))]; for (let k = 0; k < 3; k++) u[k] = clamp(u[k] - d[k] / det, ...lim[k]);
        }
        return u;
    }
    const aimed = (s, p) => { const dx = p.x - s.x, dz = p.z - s.z, c = Math.cos(s.H), n = Math.sin(s.H); return aim(new V3(dx * c - dz * n, Math.max(1.5, p.y), dx * n + dz * c)); };
    const probe = { feet: FEET.map((f) => ({ name: (f.hind ? 'hind' : 'fore') + '_' + f.s, up: 0, short: 0, x: 0, y: 0, z: 0 })) };

    /** a leap, t seconds after the word: hips over the ground, slope of the trunk, and where each foot is */
    function inLeap(a, t, base) {
        const L = a.L, T1 = LEAP.crouch, T2 = T1 + L.push, T3 = T2 + L.air, e = {}, end = L.D, hip = AT.femur_L.y;
        if (t < T1) { const k = ease(t / T1); Object.assign(e, { z: mix(0, L.p0.z, k), y: mix(hip + a.lift0, L.p0.y, k), pitch: mix(0, -9, k), H: mix(a.H0, a.H, ease(t / T1)) }); }
        else if (t < T2) { const u = (t - T1) / L.push, k = u * u; Object.assign(e, { z: mix(L.p0.z, L.p1.z, k), y: mix(L.p0.y, L.p1.y, k), pitch: mix(-9, -24, ss(0, 1, u)), H: a.H }); }
        else if (t < T3) { const u = t - T2; Object.assign(e, { z: L.p1.z + L.vz * u, y: L.p1.y + L.vy * u - 0.5 * G * u * u, pitch: mix(-24, 9, ss(0.10, 0.95, u / L.air)), H: a.H }); }
        else {                                                                                           // he comes down with the speed he has: arms and belly take it up, nothing stops at once
            const w = t - T3, u = clamp(w / LEAP.settle, 0, 1), out = 1 - ss(0.75, 1, u), hi = L.down - hip, vd = L.vy - G * L.air, soft_ = clamp(1.12 * hi / Math.max(1, -vd), 0.012, 0.05), sink = (hi + (vd + hi / soft_) * w) * Math.exp(-w / soft_) * out;                     // (in the way he has left, not deeper)
            Object.assign(e, { z: end - L.slide * Math.exp(-w * L.vz / L.slide) * out, y: hip + sink, pitch: 9 * clamp(sink / hi, 0, 1) - 3.0 * Math.sin(Math.PI * ss(0.15, 0.9, u)), H: a.H });
        }
        const go = (z, x = 0, H_ = a.H) => ({ x: base.x + Math.sin(H_) * z + Math.cos(H_) * x, z: base.z + Math.cos(H_) * z - Math.sin(H_) * x });
        e.feet = FEET.map((f, i) => {
            const o = a.f0[i], land = { ...go(end + f.home.z, f.home.x) }, back = go(f.home.z, f.home.x);
            if (f.hind) {
                // his feet push until the leg is long, the heel first, then they trail behind him, soles up, and swing forward under him for the landing
                const roll = ROLL * ss(T1 + 0.38 * L.push, T2, t) ** 1.25;
                const off_ = Math.hypot(o.x - back.x, o.z - back.z) > 14 ? 1 : 0, k1 = off_ * ss(0, 0.8 * T1, t); if (t < T2) return { x: mix(o.x, back.x, k1), z: mix(o.z, back.z, k1), y: 4 * Math.sin(Math.PI * k1), h: mix(o.h, a.H, k1), roll };                     // (he pushes off from where they stand)
                const u = (t - T2) / (L.air + 0.10), trail = { z: e.z - 98, y: e.y - 30, x: f.m * 24 }, g = ss(0.24, 0.94, u), lift = 26 * Math.sin(Math.PI * g), k0 = ss(0, 0.24, u), o1 = go(L.off.z, f.m * L.off.x), off = { x: o1.x + (o.x - back.x) * (1 - k1), z: o1.z + (o.z - back.z) * (1 - k1), y: L.off.y }, tr = go(trail.z, trail.x), end_ = f.L.end.y;
                if (u >= 1) return { ...land, y: 0, h: a.H, roll: 0 };
                const rl = mix(mix(ROLL, 150, k0), 0, ss(0.30, 0.86, u)), bk = mix(-BEND, -0.35 * Math.min(60, rl), ss(0, 0.26, u)), free = 2.2 + 4.4 * Math.cos(rl * RAD) + 18.2 * Math.sin(rl * RAD) + TIP * Math.max(0, Math.sin((rl + bk) * RAD)), out_ = go(0, f.m * 11 * Math.sin(Math.PI * g)), o0 = go(0);                     // (free: so high the ankle must be for the hanging toes to clear the ground; out_: round the flank, not through it)
                return { x: mix(mix(off.x, tr.x, k0), land.x, g) + out_.x - o0.x, z: mix(mix(off.z, tr.z, k0), land.z, g) + out_.z - o0.z, y: Math.max(mix(free, end_, ss(0.86, 1, u)), mix(mix(off.y, trail.y, k0), end_, ease(g)) + lift), h: mix(mix(o.h, a.H, k1), a.H, k0), roll: rl, back: bk, air: 1 };
            }
            // his hands push off first, hang under the chest, then reach out ahead for the ground
            const off = T1 + 0.30 * L.push;
            if (t < off) return { x: o.x, z: o.z, y: 0, h: o.h, roll: 0 };
            const touch = T3 - 0.004; if (t >= touch) return { ...land, y: 0, h: a.H, roll: 0 };
            const u = (t - off) / (touch - off), hang = go(e.z + HANG[0], f.m * HANG[2]), k = ss(0, 0.35, u), g = ss(0.52, 1, u), hy = Math.max(6, e.y - HANG[1]);
            return { x: mix(mix(o.x, hang.x, k), land.x, g), z: mix(mix(o.z, hang.z, k), land.z, g), y: f.L.end.y + Math.max(0, mix(mix(0, hy, k), 0, g * g)), h: mix(o.h, a.H, k), roll: 34 * k * (1 - ss(0.72, 1, u)), air: 1 };
        });
        e.head = -0.62 * e.pitch; e.lids = bump(T1, T2, T2 + 0.4 * L.air, T3, t) * 0.55 + bump(T3 - 0.03, T3 + 0.03, T3 + 0.10, T3 + 0.24, t) * 0.9; e.legs = ss(T1, T2, t) * (1 - ss(T3, T3 + 0.1, t)); return e;
    }

    function motion(t) {
        lastT = t; const s = state(t), a = s.act, tau = a ? t - a.t0 : 0; soft.clear();
        for (const [n, b] of bones) { const r = rest.get(n); b.quaternion.copy(r.q); b.position.copy(r.p); }
        const legs = Math.abs(s.v) + TURN * Math.abs(s.w), busy = a ? ss(0, 0.12, tau) * (1 - ss(a.long - 0.16, a.long, tau)) : 0, go = ss(4, 30, legs) * (1 - (a ? ss(0, 0.12, tau) : 0)), on = go * ss(20, 55, Math.abs(s.v)), F = TAU * s.F, T = { x: s.x, z: s.z, H: s.H, lift: s.lift, sx: 0, sz: 0, pitch: 0, roll: 0, yaw: 0, s0: [0, 0], s1: [0, 0], hd: [0, 0, 0], breath: 0 };
        // walking: hips and shoulders swing against each other, he rocks over the feet that stand
        T.yaw += -4.5 * Math.cos(F) * on; T.s0[1] += 4.0 * Math.cos(F) * on; T.s1[1] += 3.4 * Math.cos(F) * on; T.hd[1] += -2.9 * Math.cos(F) * on; T.sx += 2.6 * Math.sin(F) * go; T.roll += 1.6 * Math.sin(F) * go; T.lift += 1.1 * Math.cos(2 * F + 0.6) * on; T.pitch += -1.5 * on; T.hd[0] += 1.0 * on; T.s0[1] += clamp(s.w, -1.4, 1.4) * 5 * go; T.hd[1] += clamp(s.w, -1.4, 1.4) * 7 * go;
        // the breath: the floor of his mouth pumps in bursts, now and then the lungs take a turn
        const slow = Math.sin(t * 0.31 + seed) + Math.sin(t * 0.173 + 2 * seed), pump = 0.35 + 0.65 * ss(-0.6, 0.5, slow), lung = Math.max(0, Math.sin(TAU * t / 5.3 + seed)) ** 6;
        shift('throat', 0, (-0.35 + 0.95 * Math.sin(TAU * 1.85 * t)) * pump * (1 - 0.7 * busy), 0); T.breath += 0.07 * lung * (1 - busy);
        // a blink: the lower lid comes up, the ball goes in a little
        const slot = Math.floor(t / 7), when = 7 * slot + 1 + 5 * hash(slot + 13 * seed), own = hash(slot * 3.7 + seed) > 0.35 ? bump(0, 0.09, 0.15, 0.32, t - when) : 0; let lids = own;
        for (const b of acts) if (b.kind === 'blink' && t >= b.t) lids = Math.max(lids, bump(0, 0.09, 0.15, 0.32, t - b.t));
        // pumped up against whoever frightens him
        const mood = ease(s.mood); if (mood > 0) { T.breath += mood * (1 - 0.05 * lung); T.lift += 7 * mood; T.pitch += 3 * mood; T.s0[0] += 4 * mood; T.hd[0] += 19 * mood; shift('throat', 0, -3 * mood, mood); T.pitch += 0.8 * Math.sin(t * 2.1) * mood; }
        // what he looks at
        { let i = looks.length - 1; while (i > 0 && looks[i].t > t) i--; const see = (p) => { if (!p) return [0, 0]; const dx = p.x - s.x, dz = p.z - s.z, e = wrap(Math.atan2(dx, dz) - s.H) / RAD, d = Math.max(60, Math.hypot(dx, dz) - 90); return [clamp(e, -15, 15), clamp(Math.atan2(38 - p.y, d) / RAD, -14, 16)]; };
            const b = see(looks[i].p), o = i ? see(looks[i - 1].p) : [0, 0], k = ease((t - looks[i].t) / 0.35), e = mix(o[0], b[0], k) * (1 - busy), p = mix(o[1], b[1], k) * (1 - busy); T.hd[1] += 0.8 * e; T.s1[1] += 0.4 * e; T.hd[0] += p; }
        let feet = null;
        if (a?.kind === 'leap') {
            const e = inLeap(a, tau, { x: s.x, z: s.z }); feet = e.feet; T.H = e.H; const bob = T.lift - s.lift; T.pitch += e.pitch; T.hd[0] += e.head * 0.7; T.s0[0] += -0.10 * e.pitch; lids = Math.max(lids, e.lids);
            // the hips' own place: from there back to the ground point under him
            const c = Math.cos(e.pitch * RAD), n = Math.sin(e.pitch * RAD); T.x = s.x + Math.sin(e.H) * (e.z - AT.femur_L.y * n); T.z = s.z + Math.cos(e.H) * (e.z - AT.femur_L.y * n); T.lift = e.y - AT.femur_L.y * c + bob; shift('flank_L', -5 * e.legs, 0, 0); shift('flank_R', 5 * e.legs, 0, 0); shift('belly', 0, 4 * e.legs, 0); T.bag = 19.5 * clamp((e.y - AT.femur_L.y) / 16, 0, 1);
        } else if (a?.kind === 'snap' && tau > 0) {
            // he fixes it, his long toes twitch, he throws himself forward, the tongue is out and back before one has seen it, then he swallows with his eyes
            const k = ss(0, 0.20, tau) * (1 - ss(0.72, 1.12, tau)), hit = bump(0.26, 0.315, 0.365, 0.46, tau), lunge = bump(0.24, 0.32, 0.42, 0.74, tau); strike(T, a.u, k, lunge); T.twitch = bump(0.02, 0.08, 0.20, 0.27, tau);
            lay('snap', hit, /^(jaw|throat|lid|eye)/); roll(bump(0.265, 0.315, 0.350, 0.425, tau)); lids = Math.max(lids * (1 - k), bump(0.60, 0.68, 0.80, 0.98, tau)); lay('swallow', bump(0.60, 0.69, 0.80, 1.0, tau), /^throat/);
        } else if (a?.kind === 'gape') { const k = bump(0, 0.45, 1.05, 1.6, tau); lay('gape', k, /^(jaw|throat|tongue)/); T.hd[0] += -10 * k; lids = Math.max(lids, bump(0.15, 0.5, 1.0, 1.45, tau) * 0.8); }
        lids = clamp(lids, 0, 1); lay('calm', (1 - lids) * (1 - 0.7 * (a?.kind === 'snap' ? ss(0, 0.12, tau) * (1 - ss(0.5, 0.62, tau)) : 0)), /^lid/); lay('swallow', lids, /^(lid|eye)/);                 // (his resting eye is half shut; at the prey it opens)

        shift('belly', 0, -2.5 * clamp(T.lift, 0, 19.5) / 19.5, 0);                                       // (his belly hangs when he stands)

        // ---- the trunk
        const root = bones.get('root'), Qr = rot(Y, T.H / RAD + T.yaw).multiply(rot(X, T.pitch)).multiply(rot(new V3(0, 0, 1), T.roll)), cH = Math.cos(T.H), sH = Math.sin(T.H), Pr = new V3(T.x + T.sx * cH + T.sz * sH, T.lift - 0.35 * (1 - ss(0, 4, T.lift)), T.z - T.sx * sH + T.sz * cH);
        root.position.copy(Pr).divideScalar(1000).add(rest.get('root').p); root.quaternion.copy(Qr).multiply(rest.get('root').q);
        set('spine_0', rot(Y, T.s0[1]).multiply(rot(X, T.s0[0]))); set('spine_1', rot(Y, T.s1[1]).multiply(rot(X, T.s1[0]))); set('head', rot(Y, T.hd[1]).multiply(rot(X, T.hd[0])));
        const jw = soft.get('jaw'), jawOpen = jw ? 2 * Math.acos(clamp(Math.abs(jw.q.w), 0, 1)) / RAD : 0;                     // (the corner of the mouth is a soft fold: a shape that wakes with the jaw)
        const tr = { root: [Pr, Qr] }, grow = (n, up) => { const [p, q] = tr[up]; tr[n] = [AT[n].clone().sub(AT[up]).applyQuaternion(q).add(p), q.clone().multiply(bones.get(n).quaternion)]; };
        grow('pelvis', 'root'); grow('spine_0', 'pelvis'); grow('spine_1', 'spine_0'); grow('spine_2', 'spine_1');
        for (const n of ROLLS) bones.get(n)?.scale.set(1, 1, 1);
        for (const [n, o] of soft) { const b = bones.get(n); if (!b) continue; b.quaternion.multiply(o.q); b.position.addScaledVector(o.t, 0.001); if (o.s) b.scale.copy(o.s); }

        // ---- the feet, and the limbs that lead to them
        const swing = [], wakes = {};
        FEET.forEach((f, i) => {
            let g;
            if (feet) g = feet[i];
            else {
                const o = s.f[i], n = s.b.f[i], up = o.up > 0 && n.up > 0 ? mix(o.up, n.up, s.k) : o.up > 0 ? mix(o.up, 1, s.k) : n.up > 0 ? n.up * s.k : 0;
                if (up > 0) { const q = n.up > 0 ? n : o, e = ease(up), hi = (f.hind ? 9.5 : 8.5) * (0.55 + 0.45 * go), side = f.m * (f.hind ? 5 : mix(9, 3, go)) * Math.sin(Math.PI * up); g = { x: mix(q.x0, q.to.x, e) + side * cH, z: mix(q.z0, q.to.z, e) - side * sH, y: hi * Math.sin(Math.PI * up) ** 1.55, h: q.h0 + wrap(q.to.h - q.h0) * e, roll: f.hind ? mix(34 * mix(q.r0, q.roll, ss(0, 0.18, up)), 0, ss(0.15, 0.95, up)) : 26 * Math.sin(Math.PI * up) }; }
                else { const u = mix(o.u, n.up > 0 ? o.u : n.u, s.k); g = { x: o.x, z: o.z, y: 0, h: o.h, roll: f.hind ? 34 * ss(0.66, 1.0, u / f.duty) * go : 0 }; }
            }
            swing[i] = g;
            // where the ankle is when the foot rolls over its toes
            const yaw = rot(Y, g.h / RAD), at0 = new V3(g.x, (g.air ? 0 : f.L.end.y) + g.y - (g.air ? 0 : 0.35 * (1 - ss(0, 3, g.y))) + (g.air ? 0 : f.hind ? tips(g.roll || 0) : 17 * Math.sin(0.75 * (g.roll || 0) * RAD)), g.z);
            if (f.hind && g.roll && !g.air) { const toe = TOE.clone(); toe.x *= f.m; at0.add(toe.clone().applyQuaternion(yaw)).sub(toe.applyQuaternion(rot(X, g.roll)).applyQuaternion(yaw)); }
            const [Pt, Qtr] = tr[f.hind ? 'pelvis' : 'spine_2'], inv = Qtr.clone().invert(), A = f.L.A.clone(); A.x *= f.m; const hipAt = A.sub(AT[f.hind ? 'pelvis' : 'spine_2']).applyQuaternion(Qtr).add(Pt), v = at0.clone().sub(hipAt).applyQuaternion(inv); v.x *= f.m;
            const lm = feet && f.hind ? PUSH : f.L, d = v.length(), q = lm.q(d), r = lm.to(q), S = new Qt().setFromUnitVectors(r.normalize(), v.clone().normalize()), an = lm.open(q), side = f.m > 0 ? (x) => x : flip, w = f.s;
            const swiv = f.hind ? -9 * go * ss(-1, 0.6, v.z / 40) : 0; if (swiv) S.premultiply(rot(v.clone().normalize(), swiv));
            let turned = 0; {                                                                          // (told for the left: the world's upward line as this limb sees it)
                const up = new V3(0, 1, 0).applyQuaternion(inv), n = v.clone().normalize(); up.x *= f.m; let turn = 0;
                for (const [p, floor] of f.hind ? [[f.L.j[0], 18.5], [null, 10]] : [[f.L.j[0], 10]]) {
                    const e = p ? p.clone().sub(f.L.A) : f.L.j[1].clone().sub(f.L.j[0]).applyQuaternion(rot(f.L.axes[0], an[0])).add(f.L.j[0]).sub(f.L.A); e.applyQuaternion(S); if (turn) e.applyQuaternion(rot(n, turn));
                    const along = n.clone().multiplyScalar(e.dot(n)), c = e.clone().sub(along), y0 = hipAt.y + up.dot(along), p1 = up.dot(c), p2 = up.dot(n.clone().cross(c)), want = floor - y0, R = Math.hypot(p1, p2); if (p1 >= want || R < 1e-6) continue;
                    const top = Math.atan2(p2, p1), off = Math.acos(clamp(want / R, -1, 1)), a = wrap(top - off), b = wrap(top + off); turn += (Math.abs(a) < Math.abs(b) ? a : b) / RAD;
                }
                if (turn) S.premultiply(rot(n, (turned = 26 * Math.tanh(turn / 26))));                 // (gently: where a joint hangs right under that line a millimetre would ask for half a turn)
            }
            let low = S.clone();
            if (f.hind) { set('femur_' + w, side(S)); const a1 = rot(f.L.axes[0], an[0] / 2), a2 = rot(f.L.axes[1], an[1] / 2); set('patella_' + w, side(a1)); set('tibia_' + w, side(a1)); set('hock_pt_' + w, side(a2)); set('tarsus_' + w, side(a2)); low.multiply(a1).multiply(a1).multiply(a2).multiply(a2); }
            else { set('humerus_' + w, side(S)); const a1 = rot(f.L.axes[0], an[0] / 2); set('elbow_pt_' + w, side(a1)); set('radius_' + w, side(a1)); low.multiply(a1).multiply(a1); }
            const lies = yaw.clone().multiply(rot(X, g.roll || 0)), up_ = Qtr.clone().multiply(side(low)); set((f.hind ? 'metatarsus_' : 'carpus_') + w, up_.invert().multiply(lies));
            // toes stay on the ground while the heel comes up; in the air they hang
            const back = f.hind ? g.back ?? -(g.roll || 0) : 0.25 * (g.roll || 0); if (back) for (let k = 1; k <= (f.hind ? 5 : 4); k++) set(`${f.hind ? 'h' : 'f'}_digit${k}_0_${w}`, rot(X, clamp(back, -BEND, 30)));
            if (f.hind && T.twitch) for (const k of [3, 4]) set(`h_digit${k}_1_${w}`, rot(X, -17 * T.twitch * Math.max(0, Math.sin(TAU * 7 * tau + (w === 'L' ? 0 : 1.8) + k * 0.7))));
            const lp = probe.feet[i]; lp.up = g.y > 0.2 ? 1 : 0; lp.short = d - lm.far[64]; lp.x = g.x; lp.y = g.y; lp.z = g.z; lp.q = q; lp.turn = turned;
            wake(wakes, f, S, an);
        });
        for (const w of ['L', 'R']) { wakes['leap_' + w] = Math.min(wakes['groinb_' + w] ?? 0, wakes['ham_' + w] ?? 0, wakes['hock_' + w] ?? 0); wakes['puff_' + w] = T.breath; wakes['cheek_' + w] = clamp(jawOpen / (FO.opens?.cheek ?? 38), 0, 1.15); wakes['bag_' + w] = clamp((T.bag ?? T.lift) / 19.5, 0, 1) * (1 - clamp(T.breath, 0, 1)); }
        for (const m of skins) for (let i = 0; i < m.keys.length; i++) m.mesh.morphTargetInfluences[i] = wakes[m.keys[i]] ?? 0;
        Object.assign(probe, { x: Pr.x * size / 1000, z: Pr.z * size / 1000, y: T.lift * size / 1000, heading: T.H, speed: s.v * size / 1000, stride: s.F, doing: a ? a.kind : go > 0.05 ? 'walk' : s.mood > 0.05 ? 'threat' : 'sit', wakes });
    }

    // ------------------------------------------------------------------------------------------- the folds of his skin: each shape is awake as far as its limb stands where the shape was drawn
    const FO = B.folds || {}, skins = [];
    group.traverse?.((o) => { if (o.isSkinnedMesh && o.morphTargetDictionary && o.morphTargetInfluences) { const keys = []; for (const [k, i] of Object.entries(o.morphTargetDictionary)) keys[i] = k; skins.push({ mesh: o, keys }); } });
    const aimOf = (v) => [Math.atan2(v.z, v.x) / RAD, Math.asin(clamp(v.y / v.length(), -1, 1)) / RAD], AIM = { femur: LEG.j[0].clone().sub(LEG.A), humerus: ARM.j[0].clone().sub(ARM.A) };
    AIM.femur = new V3(...(FO.lines?.femur ?? AIM.femur.toArray())); AIM.humerus = new V3(...(FO.lines?.humerus ?? AIM.humerus.toArray()));
    function wake(W, f, S, an) {
        const line = AIM[f.hind ? 'femur' : 'humerus'], a0 = aimOf(line), a1 = aimOf(line.clone().applyQuaternion(S)); let sw = a0[0] - a1[0]; sw = ((sw + 180) % 360 + 360) % 360 - 180; if (f.hind && sw <= -60) sw += 360; const v = [sw, a1[1] - a0[1]], D = FO.fans?.[f.hind ? 'femur' : 'humerus'];
        if (D) {                                                                                     // 1 where a shape was drawn, 0 where another one was, softly between; rest is one of the places
            const k = Math.min(1, 95 / Math.max(1e-9, Math.hypot(...v))), e = D.at.map((p) => Math.exp(-(((p[0] - v[0] * k) ** 2 + (p[1] - v[1] * k) ** 2) / D.reach ** 2)));
            D.shapes.forEach((n, i) => { let w = 0; for (let j = 0; j < e.length; j++) w += e[j] * D.mix[j][i + 1]; W[n + '_' + f.s] = clamp(w, 0, 1.04); });
        }
        const O = FO.opens || {}; if (f.hind) { W['ham_' + f.s] = clamp(an[0] / O.ham, 0, 1.15); W['hock_' + f.s] = clamp(an[1] / O.hock, 0, 1.15); } else W['crook_' + f.s] = clamp(an[0] / O.crook, 0, 1.15);
    }

    const controls = {
        speed: (x) => order({ speed: x }), turn: (w) => order({ turn: w }), stop: () => order({ speed: 0 }),
        walkTo: (x, z, o = {}) => order({ to: typeof x === 'object' ? x : { x, y: 0, z }, ...(typeof x === 'object' ? z : o) }),
        /** a leap: metres, or a place; without a word about thirty centimetres */
        leap: (o) => act(o != null && typeof o === 'object' ? { kind: 'leap', to: ((p) => ({ x: p.x, z: p.z }))(local(o)) } : { kind: 'leap', far: (o ?? 0.30 * size) * 1000 / size }),
        /** the tongue: at a place on the ground or a little over it; what is out of reach he walks up to first */
        snap: (o) => { const s = state(lastT), p = o ? local(o) : { x: s.x + Math.sin(s.H) * 158, y: 4, z: s.z + Math.cos(s.H) * 158 }, far = Math.hypot(p.x - s.x, p.z - s.z), e = Math.abs(wrap(Math.atan2(p.x - s.x, p.z - s.z) - s.H)); if (far > NEAR - 10 && far < FAR && e < 0.42) act({ kind: 'snap', p }); else order({ to: o, near: 0.155 * size, then: { kind: 'snap', long: 1.15, p } }); },
        threat: (on = true) => { moods.push({ t: lastT, on }); forget(lastT); }, blink: () => act({ kind: 'blink' }), gape: () => act({ kind: 'gape' }), look: (p) => { looks.push({ t: lastT, p: p ? local(p) : null }); },
        /** where the pad of his tongue is now, in the scene: what sticks to it is carried home with it (it touches from 0.32 to 0.35 s after the word, and is in his mouth at 0.41) */
        pad: (v = new V3()) => { const b = bones.get('tongue_3'); b.updateWorldMatrix(true, false); return b.localToWorld(v.copy(PAD).sub(AT.tongue_3).multiplyScalar(0.001)); },
    };
    return { case: 'toad', motion, controls, pace: PACE * size / 1000, probe: () => ({ ...probe }), extend(api) { for (const k of ['leap', 'snap', 'threat', 'blink', 'gape', 'look', 'stop', 'pad']) api[k] = controls[k]; api.pace = PACE * size / 1000; } };
}
