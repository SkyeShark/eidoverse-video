// bat_life.js: HOW A PALLID BAT LIVES: he hangs asleep on a wall, wakes, unrolls his ears, opens one wing and then the other, shuts them, walks on his wrists, and flies.
// For a glb whose record says motion: { case: 'bat', clips }.
//   const b = await Bestiary.create({ species: 'pallid_bat' });
//   b.sleep();  b.wake();  b.open();  b.open('left');  b.shut();            hanging: his claws hold at the group's origin, the wall is the plane z = 0 behind him, he looks down it
//   b.walk(0.06);  b.turn(0.5);  b.walkTo(x, z);  b.stop();                  on the ground y = 0 (metres a second, radians a second; metres at the size he is shown)
//   b.gape(28);  b.gape(1);  b.gape(0);  b.call(true);  b.blink();          his mouth (degrees, or up to 1 a share of the widest, 36; he opens it by himself only when he calls), his lids; awake he blinks now and then
//   b.fly();  b.flyTo({ x, y, z });  b.flyTo(p, { land: true, facing });     through the air; land: he turns over at that place and hangs there
// WHAT HE IS MADE OF. The skin of his wings hangs on hundreds of small places, each with its own directions and its own shrinking; the forge works out where they lie and bakes the stances into the file. This file plays them:
// whole matrices, mixed from picture to picture, so nothing is worked out twice and an ear that was counted free of his body there is free of it here. Five shapes lay his skin together where he is shut (extras: shapes).
// Everything is a function of time and of the orders given: a moment can be asked for again.
import { stanceSize } from './stance_size.js';
const THREE = globalThis.THREE, V3 = THREE.Vector3, Qt = THREE.Quaternion;
const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, TAU = 2 * Math.PI, wrap = (a) => a - TAU * Math.round(a / TAU), UP = new V3(0, 1, 0);
const LIFE = { cruise: 3.6, reach: 0.42, drop: 0.30, room: 0.004, easy: 0.40, unfold: [[3.5, 4.15], [4.8, 5.45]] };           // metres a second in the air; seconds in which he turns from hanging to flying and back; metres he falls when he lets go; how much nearer than hanging no joint of his comes to wall or floor while he flies (metres); easy, unfold: at what rate the hanging film runs while one wing, then the other, unfolds (seconds of the film)

export async function batMotion(gltf, bones, group, sp, opts = {}) {
    const rec = gltf.parser?.json?.extras?.bestiary || gltf.userData?.bestiary || {}, M = rec.motion, J = M.joints, size = group.scale.x || 1, get = async (i) => (await gltf.parser.getDependency('accessor', i)).array, C = {};
    for (const [k, c] of Object.entries(M.clips)) C[k] = { ...c, r: await get(c.r), t: await get(c.t), w: await get(c.w), long: (c.loop ? c.pictures : c.pictures - 1) / c.fps };
    const skins = []; group.traverse((o) => { if (o.isSkinnedMesh && o.skeleton?.bones.length === J) skins.push(o); });
    const list = skins[0].skeleton.bones, root = list[0].parent, HM = C.hang.marks; for (const b of list) b.matrixAutoUpdate = false;
    const A = new Float32Array(J * 12 + 5), B = new Float32Array(J * 12 + 5), D = new Float32Array(J * 12 + 5);

    // ------------------------------------------------------------------------------------------- one moment of a clip: nine numbers of a turn and three of a place for every joint, then the shapes
    function read(out, name, at) {
        const c = C[name], n = c.pictures, x = c.loop ? (((at * c.fps) % n) + n) % n : clamp(at * c.fps, 0, n - 1), i = Math.min(Math.floor(x), n - 1), j = c.loop ? (i + 1) % n : Math.min(i + 1, n - 1), k = x - i, a = i * J, b = j * J, u = M.unit * (1 - k), v = M.unit * k;
        for (let q = 0, o = 0; q < J; q++, o += 12) { for (let e = 0; e < 9; e++) out[o + e] = c.r[(a + q) * 9 + e] * u + c.r[(b + q) * 9 + e] * v; for (let e = 0; e < 3; e++) out[o + 9 + e] = c.t[(a + q) * 3 + e] * (1 - k) + c.t[(b + q) * 3 + e] * k; }
        for (let e = 0; e < 5; e++) out[J * 12 + e] = c.w[i * 5 + e] * (1 - k) + c.w[j * 5 + e] * k;
        return out;
    }

    // ------------------------------------------------------------------------------------------- what he does: a list of stretches, each with its beginning; a new one begins out of the one before it and takes `fade` seconds to be all there
    // { t0, fade, clip, at(t) -> the clip's moment, place(t) -> { p, q } of his body, kind }
    const HOLD = { asleep: (u) => 0.30 * (1 - Math.cos(TAU * u / 3.3)), awake: (u) => HM.awake - 0.05 * (1 - Math.cos(TAU * u / 2.6)), left: () => HM.left, open: (u) => HM.open - 0.08 * (1 - Math.cos(TAU * u / 2.2)) };       // (at rest he breathes: the film's own first half second, there and back)
    // how the whole of him stands in a stretch: place() tells the wall (or the ground, or the way through the air), hanging he is turned a quarter against it, head down, and his claws hold at its origin
    const HEAD_DOWN = new Qt().setFromAxisAngle(new V3(1, 0, 0), Math.PI / 2), SEAT = new V3(...C.hang.seat), seat = (s, t) => { const a = s.place(t); return s.clip === 'hang' ? { p: a.p.clone().add(SEAT.clone().applyQuaternion(a.q)), q: a.q.clone().multiply(HEAD_DOWN) } : a; };
    const still = (p, q) => () => ({ p, q }), parts = [];
    let now = 0;
    // how near his joints lie to the wall while he hangs, to the floor while he stands: while he comes and goes none of them comes nearer (they would be in the stone)
    const least = (c) => { let v = 1e9; for (let i = 1; i < c.t.length; i += 3) v = Math.min(v, c.t[i]); return v; }, WALL = least(C.hang) + SEAT.z, FLOOR = least(C.walk);
    const last = (t = now) => { let i = parts.length - 1; while (i > 0 && parts[i].t0 > t) i--; return parts[i]; };
    const push = (s) => { while (parts.length && parts.at(-1).t0 >= s.t0) parts.pop(); parts.push(s); return s; };
    const where = (t) => { const s = last(t), a = seat(s, t); if (t < s.t0 + s.fade && s.from && !s.own) {                                                      // (own: its place already knows where he came from)
        const k = ss(0, 1, (t - s.t0) / s.fade), b = seat(s.from, t); return { p: b.p.clone().lerp(a.p, k), q: b.q.clone().slerp(a.q, k) }; } return a; };
    // HE STRETCHES WITHOUT HASTE. The film on file unfolds a wing in a third of a second, as he does to start; opened on the wall it takes him about twice that. WHEN[i]: the second at which the film's moment i / 50 is shown. Letting go for the air has a clip of its own (drop), as quick as ever
    const pace = (m) => LIFE.unfold.reduce((s, [a, b]) => s - (1 - LIFE.easy) * (ss(a, a + 0.25, m) - ss(b, b + 0.25, m)), 1), WHEN = [0]; for (let i = 1; i <= Math.round(C.hang.long * 50); i++) WHEN.push(WHEN[i - 1] + 0.02 / pace((i - 0.5) / 50));
    const shown = (m) => { const x = clamp(m * 50, 0, WHEN.length - 1), i = Math.min(Math.floor(x), WHEN.length - 2); return WHEN[i] + (WHEN[i + 1] - WHEN[i]) * (x - i); };
    const moment = (t) => { let a = 0, b = WHEN.length - 1; if (t >= WHEN[b]) return b / 50; while (b - a > 1) { const c = (a + b) >> 1; if (WHEN[c] <= t) a = c; else b = c; } return (a + (t - WHEN[a]) / (WHEN[b] - WHEN[a])) / 50; };
    // the hanging film from one mark to another, then the stillness that belongs there
    function film(t0, from, to, hold, fade, place) {
        const s0 = shown(from), long = Math.max(shown(to) - s0, 0); return push({ t0, fade, from: parts.length ? last(t0) : null, clip: 'hang', kind: hold, place, at: (t) => moment(s0 + Math.min(t - t0, long)), then: { t1: t0 + long, join: 0.45, hold } });
    }
    function sample(out, s, t) {
        if (s.then && t >= s.then.t1) {                                                    // the way is done: over into the stillness
            const u = t - s.then.t1, rest = HOLD[s.then.hold](u); if (u >= s.then.join) return read(out, 'hang', rest);
            read(out, 'hang', s.at(t)); read(D, 'hang', rest); const k = ss(0, 1, u / s.then.join); for (let e = 0; e < out.length; e++) out[e] += (D[e] - out[e]) * k; return out;
        }
        return read(out, s.clip, s.at(t));
    }
    const start = opts.start ?? 'asleep', home = still(new V3(), new Qt());
    if (start === 'fly') air(0, null); else if (start === 'walk' || start === 'ground') ground(0, 0, 0); else film(0, HM[start] ?? 0, HM[start] ?? 0, start === 'open' ? 'open' : start === 'awake' ? 'awake' : 'asleep', 0, home);

    // hanging: which way leads from what he does now to what is asked
    function hang(want, t = now) {
        const s = last(t), pl = where(t); let at = s.kind, place = s.clip === 'hang' ? s.place : still(pl.p.clone().sub(SEAT), new Qt()); const busy = s.then && t < s.then.t1, m = busy ? s.at(t) : null; if (at === want && !busy) return;
        const go = (a, b, hold, fade) => film(t, a, b, hold, fade, place);
        if (s.clip !== 'hang') { go(want === 'open' ? HM.open : 6.4, want === 'open' ? HM.open : want === 'asleep' ? HM.sleeps : HM.shut, want, 0.35); return; }
        const cur = m ?? { asleep: 0, awake: HM.awake, left: HM.left, open: HM.open }[at];
        if (want === 'asleep') go(at === 'open' || at === 'left' ? 6.4 : at === 'awake' ? HM.shut : cur, HM.sleeps, 'asleep', at === 'awake' || at === 'left' ? 0.5 : 0.12);
        else if (want === 'awake') { if (at === 'asleep') go(m !== null && m > HM.shut ? 0.9 : cur, HM.awake, 'awake', m !== null && m > HM.shut ? 0.6 : 0); else go(m !== null && m > 6.4 ? m : 6.4, HM.shut, 'awake', at === 'left' ? 0.6 : 0.12); }
        else { const to = want === 'left' ? HM.left : HM.open; go(cur <= to ? cur : HM.awake, to, want, cur <= to ? 0 : 0.6); }
    }
    // on the ground: he stands where he is (the walk held still, breathing) or goes, straight or round
    function ground(t, v, w) {
        const c = C.walk, s1 = parts.length ? last(t) : null, before = s1 ? { p: where(t).p, q: s1.place(t).q } : { p: new V3(), q: new Qt() }, f = new V3(0, 0, 1).applyQuaternion(before.q), h0 = Math.atan2(f.x, f.z), p0 = new V3(before.p.x, 0, before.p.z), s0 = parts.length ? last(t) : null, ph0 = s0?.clip === 'walk' ? s0.at(t) : 0, rate = (v / size) / (c.far / c.long);
        const place = (q) => { const u = q - t, h = h0 + w * u, p = p0.clone(); if (Math.abs(w) < 1e-4) p.add(new V3(Math.sin(h0) * v * u / size, 0, Math.cos(h0) * v * u / size)); else p.add(new V3((Math.cos(h0) - Math.cos(h)) * v / w / size, 0, (Math.sin(h) - Math.sin(h0)) * v / w / size)); return { p, q: new Qt().setFromAxisAngle(UP, h) }; };
        return push({ t0: t, fade: s0 ? (s0.clip === 'walk' ? 0.25 : 0.4) : 0, from: s0, clip: 'walk', kind: v ? 'walk' : 'stand', v, w, place, at: (q) => ph0 + (v ? (q - t) * Math.max(rate, 0.25) : 0.004 * Math.sin(TAU * (q - t) / 1.7)) });
    }
    // through the air: one bow from where he is to the place asked for (or straight on), the nose along the way, leaning into the turn. Letting go he unfolds joint by joint (clip `drop`), turning from hanging to flying meanwhile
    function air(t, to, o = {}) {
        const s0 = parts.length ? last(t) : null, b = s0 ? where(t) : { p: new V3(), q: new Qt() }, stand = s0 ? s0.place(t) : b, wall = s0?.clip === 'hang', off = wall || s0?.clip === 'walk', V = (o.speed ?? LIFE.cruise) / size, p0 = b.p.clone(), f = (wall ? new V3(0, -0.35, 1) : off ? new V3(0, 0.8, 1) : new V3(0, 0, 1)).applyQuaternion(stand.q).normalize();
        const hold = to ? new V3(to.x ?? to[0], to.y ?? to[1], to.z ?? to[2]).multiplyScalar(1 / size) : null, out = o.facing ? new V3(o.facing.x, 0, o.facing.z).normalize() : hold && hold.distanceTo(p0) > 1e-3 ? hold.clone().sub(p0).setY(0).normalize().negate() : new V3(0, 0, 1), turned = new Qt().setFromAxisAngle(UP, Math.atan2(out.x, out.z));
        const end = hold ? (o.land ? hold.clone().add(SEAT.clone().applyQuaternion(turned)) : hold) : p0.clone().addScaledVector(new V3(f.x, 0.02, f.z).normalize(), 40), far = p0.distanceTo(end), T = Math.max(far * 1.12 / V, 0.25 + (off ? 0.30 : 0) + (o.land ? 0.35 : 0)), bow = (m) => clamp(far, 0.35 / size, m / size);
        const m0 = f.clone().multiplyScalar(bow(1.2) * 1.4), m1 = o.land ? new V3(-out.x, 0.55, -out.z).multiplyScalar(bow(0.9)) : end.clone().sub(p0).setLength(bow(1.2)); if (wall) m0.y -= LIFE.drop / size;
        const at3 = (u) => { const x = clamp(u / T, 0, 1), a = 1 - x, p = p0.clone().multiplyScalar((1 + 2 * x) * a * a).addScaledVector(m0, x * a * a).addScaledVector(end, x * x * (3 - 2 * x)).addScaledVector(m1, -x * x * a); return u > T ? p.addScaledVector(m1.clone().normalize(), (u - T) * V) : p; };
        const place = (q) => { const u = Math.max(q - t, 0), e = 0.03, p = at3(u), d = at3(u + e).sub(at3(Math.max(u - e, 0))).normalize(), d2 = at3(u + 0.12).sub(at3(u + 0.06)).normalize(), h = Math.atan2(d.x, d.z), turn = wrap(Math.atan2(d2.x, d2.z) - h), nose = Math.asin(clamp(d.y, -1, 1)), way = new Qt().setFromEuler(new THREE.Euler(-nose * 0.85, h, clamp(-turn * 2.6, -0.9, 0.9), 'YXZ')), k = ss(0, 1, u / LIFE.reach); return { p, q: s0 && k < 1 ? b.q.clone().slerp(way, k) : way }; };
        const near = []; if (wall) near.push({ p: stand.p.clone(), n: new V3(0, 0, 1).applyQuaternion(stand.q), c: WALL }); if (s0?.clip === 'walk' || (hold && !o.land && hold.y < 0.02 / size)) near.push({ p: new V3(), n: UP, c: FLOOR }); if (o.land) near.push({ p: hold.clone(), n: out, c: WALL });
        const open = off ? C.drop.long : 0, base = { kind: 'fly', place, near, begun: t }; if (off) push({ ...base, t0: t, fade: s0.kind === 'awake' ? 0.08 : 0.20, own: true, from: s0, clip: 'drop', at: (q) => q - t });
        const s = push({ ...base, t0: t + open, fade: off || !s0 ? 0 : LIFE.reach, own: true, from: off ? null : s0, clip: 'fly', at: (q) => (q - t - open) * (o.beat ?? 1) });
        if (o.land) {                                                                            // he comes up to the wall, turns over and hangs there, wings still open; then he shuts them
            const t1 = t + T - LIFE.reach * 0.6, h = film(t1, HM.open, HM.open + 0.15, 'open', LIFE.reach, still(hold, turned)), k = film(t1 + 0.55, 6.4, HM.shut, 'awake', 0.12, still(hold, turned)); h.from = s; k.from = h;
        } else if (hold && hold.y < 0.02 / size) { const t1 = t + T - 0.15; push({ ...base, t0: t1, fade: 0.10, own: true, from: s, clip: 'drop', at: (q) => Math.max(C.drop.long - (q - t1), 0) }); ground(t1 + C.drop.long, 0, 0); }
        return s;
    }

    // ------------------------------------------------------------------------------------------- jaw and lids: a layer over whatever he does (extras: face)
    const FA = M.face, HOME = list.map((b) => b.position.clone()), HC = FA ? HOME[FA.head] : null, mouth = [], winks = [], seed = opts.seed ?? 1, hash = (n) => { const s = Math.sin(n * 127.1 + seed * 311.7) * 43758.5453; return s - Math.floor(s); };
    function lay(part, v) {
        if (!FA || v <= 0) return; const F = FA[part], n = F.joints.length, S = F.steps; let i = 0; while (i < S.length - 2 && v > S[i + 1]) i++; const k = clamp((v - S[i]) / (S[i + 1] - S[i]), 0, 1), a = i * n * 12, b = a + n * 12, h = FA.head * 12, T = F.table, g = (o) => T[a + o] * (1 - k) + T[b + o] * k;
        for (let q = 0; q < n; q++) {
            const o = F.joints[q] * 12, w = q * 12, x = g(w + 9) - HC.x, y = g(w + 10) - HC.y, z = g(w + 11) - HC.z;
            for (let r = 0; r < 3; r++) { const h0 = A[h + 3 * r], h1 = A[h + 3 * r + 1], h2 = A[h + 3 * r + 2]; for (let c = 0; c < 3; c++) A[o + 3 * r + c] = h0 * g(w + c) + h1 * g(w + 3 + c) + h2 * g(w + 6 + c); A[o + 9 + r] = A[h + 9 + r] + h0 * x + h1 * y + h2 * z; }
        }
    }
    const jawAt = (t) => { let v = 0; for (const m of mouth) if (t >= m.t) { const k = ss(0, 1, (t - m.t) / m.in); v += (m.to - v) * k; if (m.call && t < m.until) v = Math.max(v, 7 * Math.max(0, Math.sin(TAU * 9 * (t - m.t))) ** 3); } return v; };
    const lidsAt = (t, s) => { let v = 0; for (const w of winks) if (t >= w && t < w + 0.24) v = Math.max(v, Math.sin(Math.PI * (t - w) / 0.24) ** 0.7); if (s.kind !== 'asleep' && (s.clip !== 'hang' || (s.then && t > s.then.t1 + 0.6))) { const n = Math.floor(t / 4.1), w = (n + 0.15 + 0.7 * hash(n)) * 4.1; if (t >= w && t < w + 0.24) v = Math.max(v, Math.sin(Math.PI * (t - w) / 0.24) ** 0.7); } return v; };                    // (the hanging film has blinks of its own)
    const probe = {}, influences = new Float32Array(5);
    function motion(t) {
        now = t; const s = last(t); sample(A, s, t); let pl = seat(s, t);
        if (s.from && s.fade > 0 && t < s.t0 + s.fade) {
            const k = ss(0, 1, (t - s.t0) / s.fade); sample(B, s.from, t); for (let e = 0; e < A.length; e++) A[e] = B[e] + (A[e] - B[e]) * k; if (!s.own) { const b = seat(s.from, t); pl = { p: b.p.clone().lerp(pl.p, k), q: b.q.clone().slerp(pl.q, k) }; }
        }
        // wall and floor are stone: the whole of him keeps so far off that no joint is in them (hanging or standing nothing is asked: there they touch)
        const into = t < s.t0 + s.fade && !s.near && s.from?.near ? 1 - ss(0, 1, (t - s.t0) / s.fade) : s.near ? ss(0, 0.15, t - s.begun) : 0, near = s.near ?? (into > 0 ? s.from.near : null);
        if (near) for (const w of near) {
            const n = w.n.clone().applyQuaternion(pl.q.clone().invert()); let gap = 1e9; for (let o = 9; o < J * 12; o += 12) { const d = A[o] * n.x + A[o + 1] * n.y + A[o + 2] * n.z; if (d < gap) gap = d; }
            gap += pl.p.clone().sub(w.p).dot(w.n); const c = w.c + LIFE.room * into; if (gap < c) pl.p.addScaledVector(w.n, c - gap);
        }
        const jaw = jawAt(t), lids = s.kind === 'asleep' ? 0 : lidsAt(t, s); lay('jaw', jaw); lay('lids', lids);
        for (let q = 0, o = 0; q < J; q++, o += 12) { const b = list[q], e = b.matrix.elements; e[0] = A[o]; e[4] = A[o + 1]; e[8] = A[o + 2]; e[1] = A[o + 3]; e[5] = A[o + 4]; e[9] = A[o + 5]; e[2] = A[o + 6]; e[6] = A[o + 7]; e[10] = A[o + 8]; e[12] = A[o + 9]; e[13] = A[o + 10]; e[14] = A[o + 11]; b.matrixWorldNeedsUpdate = true; }
        root.position.copy(pl.p); root.quaternion.copy(pl.q); root.matrixWorldNeedsUpdate = true;
        for (let e = 0; e < 5; e++) influences[e] = A[J * 12 + e];
        for (const m of skins) if (m.morphTargetInfluences) for (let e = 0; e < 5; e++) m.morphTargetInfluences[e] = influences[e];
        Object.assign(probe, { doing: s.kind, clip: s.clip, jaw, lids, x: pl.p.x * size, y: pl.p.y * size, z: pl.p.z * size, shapes: [...influences] });
    }
    motion(0);

    const controls = {
        sleep: () => hang('asleep'), wake: () => hang('awake'), open: (side) => hang(side === 'left' ? 'left' : 'open'), shut: () => hang('awake'),
        walk: (v = 0.06) => ground(now, v, last().w ?? 0), speed: (v) => (v ? ground(now, v, last().w ?? 0) : ground(now, 0, 0)), turn: (w) => ground(now, last().v || 0.05, w), stop: () => ground(now, 0, 0),
        walkTo: (x, z, o = {}) => { const p = typeof x === 'object' ? x : { x, z }, a = where(now), v = o.speed ?? 0.06, dx = p.x / size - a.p.x, dz = p.z / size - a.p.z, f = new V3(0, 0, 1).applyQuaternion(a.q), w = wrap(Math.atan2(dx, dz) - Math.atan2(f.x, f.z)), t1 = Math.abs(w) / 1.4, t = now; if (t1 > 0.05) ground(t, 0.02, Math.sign(w) * 1.4); const q = ground(t + t1, v, 0), far = Math.hypot(p.x / size - q.place(t + t1).p.x, p.z / size - q.place(t + t1).p.z) * size; ground(t + t1 + far / v, 0, 0); },
        gape: (wide = 28, seconds = 0.35) => { const v = +wide || 0; mouth.push({ t: now, to: clamp(v > 0 && v <= 1 ? 36 * v : v, 0, 36), in: seconds }); }, call: (on = true, seconds = 2.0) => { mouth.push(on ? { t: now, to: 0, in: 0.01, call: true, until: now + seconds } : { t: now, to: 0, in: 0.1 }); }, blink: () => { winks.push(now); },
        fly: (o) => air(now, null, o), flyTo: (p, o) => air(now, p, o),
    };
    return { case: 'bat', motion, controls, pace: 0.06, probe: () => ({ ...probe }), extend(api) { for (const k of Object.keys(controls)) api[k] = controls[k]; api.pace = 0.06; stanceSize(api, group, 3); } };                       // (his lighter levels go by the size he has as he hangs, walks or flies now: built with both wings open he is four times as broad as asleep)
}
