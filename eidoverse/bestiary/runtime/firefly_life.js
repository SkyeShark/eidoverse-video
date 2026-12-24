// firefly_life.js: HOW A FIREFLY LIVES ON A BLADE OF GRASS AND IN THE DUSK. Everything he does is a pure function of time: a list of acts is worked out once into ways, flights and flashes, after that any moment can be
// asked for in any order.
//
//     const leaf = blade({ points: [[0, 0, 0], [4, 60, 0], [20, 118, 0]], width: 11 });              // something to sit on, in millimetres
//     const f = await create({ species: 'firefly', auto: false });
//     f.life.programme([{ on: leaf, s: 40, heading: 0 }, { sit: 1.5 }, { walk: 30 }, { fly: { to: [[60, 190, 40], [160, 210, 60]] } }, { flash: 1 }, { land: leaf2, s: 70 }, { sit: 2 }]);
//     every frame:  f.update(t);   f.life.light(t) -> 0 .. 1 how bright the lantern is;   f.life.where(t) -> { p, heading, speed, air } for cameras and neighbours
//
// LENGTHS in millimetres of life, angles in degrees, time in seconds of life.
// WHAT HE DOES, as the common eastern firefly does it:
//   SITS, WALKS   low on six short legs, three feet down at every moment, the soles laid along the leaf; up and down a blade, over its edge
//   OPENS         the wing cases rise and swing out, the clear wings roll out from under them and begin to beat; only then the feet let go
//   FLIES         slowly, the body hanging steeply under the wings, the legs loose, the belly's end with the lantern lowest
//   FLASHES       once in five to six seconds: he drops a little, swings up, and is alight while he rises: a J written in the air (jay())
//   ANSWERS       the female sits on a blade, turns the end of her belly toward him and lights up once, two seconds after his flash
const THREE = globalThis.THREE;
const D2R = Math.PI / 180, TAU = Math.PI * 2;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), sm = (x) => { x = clamp(x); return x * x * (3 - 2 * x); }, s5 = (x) => { x = clamp(x); return x * x * x * (x * (6 * x - 15) + 10); }, mix = (a, b, f) => a + (b - a) * f;
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Q = THREE.Quaternion, UP = V(0, 1, 0), FWD = V(0, 0, 1), v3 = (a) => (a.isVector3 ? a.clone() : V(...a));
const LEGS = ['f_L', 'f_R', 'm_L', 'm_R', 'h_L', 'h_R'];
const LINKS = ['coxa', 'trochanter', 'femur', 'tibia', 'tarsus_1', 'tarsus_2', 'tarsus_3', 'claw'];
const wander = (seed, k) => (t, hz) => { const a = seed * 12.9898 + k * 78.233; return 0.55 * Math.sin(TAU * hz * t + a) + 0.30 * Math.sin(TAU * hz * 2.31 * t + a * 1.7) + 0.15 * Math.sin(TAU * hz * 4.73 * t + a * 2.9); };

export const HABITS = {
    place: { f: 0.35, m: -0.40, h: -0.15 },          // mm a foot stands before (+) or behind its place in the file: so the thighs never meet while he walks
    stride: 2.0, duty: 0.62, gait: { h_L: 0.94, m_L: 0.56, f_L: 0.18, h_R: 0.44, m_R: 0.06, f_R: 0.68 }, pace: 8, lift: 0.55,        // mm a step, the share of it a foot stands, the feet's order (a wave from behind on each side: a foot is lifted as the one behind it comes down), mm a second, mm a foot is raised
    cases: { swing: 52, up: 38, twist: 16, open: 0.34, close: 0.42 },            // degrees the wing cases swing out, rise and roll; seconds
    wings: { hz: 56, sweep: 118, middle: 2, plane: 60, attack: 44, snap: 2.4, late: 0.035, twist: 9, unroll: 0.26, roll: 0.40, length: 10.4, ghost: 0.22 },
    hang: { slow: 62, fast: 36, speed: 1100 },                                   // how steeply the body hangs, hovering and at that speed (mm a second)
    legs: { f: { at: [1.95, -2.35, 3.9], lie: [0.30, -0.80, 0.30] }, m: { at: [2.55, -2.95, 0.2], lie: [0.30, -0.86, -0.42] }, h: { at: [1.75, -2.75, -3.5], lie: [0.10, -0.66, -0.74] } },            // where the ankles hang in flight, in the body's own frame
    cadence: 5.6, glow: { rise: 0.10, hold: 0.30, fall: 0.34 },
    // HOW HE STANDS: 0 pressed to the leaf, legs spread; 1 high on straight legs, the front a little higher, hood and head hanging (an act's `tall`: { on: leaf, s: 40, tall: 1 }, { walk: 30, tall: 0.4 }, { land: leaf, tall: 0.5 })
    tall: 0.55, stand: { up: 0.95, nose: 5, hood: 0.25, head: 0.08, feet: { f: [1.40, 4.40], m: [2.00, 0.25], h: [1.80, -2.10] } },       // mm higher, degrees nose up, radians hood and head nod, where the ankles stand (mm out, ahead of his middle)
};

/** a blade of grass, a stem, a leaf: a line with a breadth. side: the way its breadth runs at the root; fold: how much it is folded along its middle. at(s, v): the place s mm along it and v mm to the left of one who climbs it */
export function blade({ points, width = 11, fold = 0.10, side = null, taper = 0.75 } = {}) {
    const c = new THREE.CatmullRomCurve3(points.map(v3), false, 'centripetal'), length = c.getLength(), N = 240, C = c.getSpacedPoints(N), T = C.map((_, i) => c.getTangentAt(clamp(i / N, 0, 1)));
    let b0 = side ? v3(side) : V().crossVectors(UP, C[N].clone().sub(C[0]).setY(0)); if (b0.lengthSq() < 1e-6) b0 = V(1, 0, 0);
    const pick = (A, s) => { const f = clamp(s / length) * N, i = Math.min(N - 1, f | 0); return A[i].clone().lerp(A[i + 1], f - i); };
    const wide = (s) => 0.5 * width * Math.min(1, 0.55 + 2.2 * clamp(s / length)) * Math.pow(1 - Math.pow(clamp(s / length), 2.2), taper);
    return {
        length, width, wide,
        at(s, v = 0) {
            const t = pick(T, s).normalize(), p = pick(C, s), over = s < 0 ? s : s > length ? s - length : 0; if (over) p.addScaledVector(t, over);
            const b = b0.clone().addScaledVector(t, -b0.dot(t)).normalize(), n = V().crossVectors(t, b), h = Math.max(wide(s), 0.2), q = clamp(v / h, -1.2, 1.2);
            p.addScaledVector(b, v).addScaledVector(n, fold * h * (q * q - 0.12) * 0.9);
            return { p, t, b: b.clone().addScaledVector(n, 1.8 * fold * q * 0.9).normalize(), n: n.addScaledVector(b, -1.8 * fold * q * 0.9).normalize() };
        },
    };
}

/** THE J, for whole animals and for points of light alike (firefly_meadow.js has the same sums): u = seconds since his light began. -> how much higher he is than his even way (a share of `size`), how far ahead, how bright.
 *  He sinks in the dark; at the lowest place his light goes on while he sweeps ahead, then he stands still over the ground and climbs, and it fades before he is up: so the hook of the J lies below, and in the dark he comes back to his even way */
export function jay(u, G = HABITS.glow) {
    return { y: 1.40 * s5((u - 0.02) / 1.00) - 0.40 * s5((u + 0.80) / 0.80) - s5((u - 0.95) / 2.20), z: 0.62 * (s5((u + 0.30) / 0.80) - s5((u - 0.50) / 2.40)), light: glow(u, G) };
}
export function glow(u, G = HABITS.glow) { return u <= 0 ? 0 : sm(u / G.rise) * (u < G.rise + G.hold ? 1 - 0.12 * clamp((u - G.rise) / G.hold) : 0.88 * Math.exp(-(((u - G.rise - G.hold) / G.fall) ** 2) * 2.2)); }

export function fireflyLife({ bones, group }, { record = {}, seed = 3, programme = null, female = false, light = null } = {}) {
    const mm = record.mm ?? 0.05, H = { ...HABITS, ...(record.habits || {}) };
    const get = (n) => (bones.get ? bones.get(n) : bones[n]);
    // ------------------------------------------------------------------------------------------------ the rest stance, read once from the bones
    const rest = {}, names = [];
    const world = (b) => { const m = new THREE.Matrix4(); for (let x = b; x && x.isBone; x = x.parent) { x.userData.bound ??= new THREE.Matrix4().compose(x.position, x.quaternion, x.scale); m.premultiply(x.userData.bound); } return m; };
    if (bones.forEach) bones.forEach((b, n) => names.push(typeof n === 'string' ? n : b.name)); else names.push(...Object.keys(bones));
    for (const n of names) { const b = get(n), p = V(), q = new Q(), s = V(); world(b).decompose(p, q, s); rest[n] = { b, p: p.divideScalar(mm), q, lp: V().setFromMatrixPosition(b.userData.bound), lq: new Q().setFromRotationMatrix(b.userData.bound) }; }
    const HIGH = rest.body.p.y;                      // the body's middle over the leaf, pressed to it
    const seat = (tall) => HIGH + (tall ?? 0) * H.stand.up, held_ = (q, tall) => (tall ? q.clone().multiply(new Q().setFromAxisAngle(V(1, 0, 0), -H.stand.nose * tall * D2R)) : q.clone());
    const tipOf = (k) => { let t = null; get(`claw_${k}`).traverse((o) => { if (o.name?.startsWith('socket_claw')) t = o; }); const c = rest[`claw_${k}`]; return t ? t.position.clone().applyQuaternion(c.q).divideScalar(mm).add(c.p) : V(0.4, 0, 0).applyQuaternion(c.q).add(c.p); };
    const legs = LEGS.map((k) => {
        const J = LINKS.map((l) => `${l}_${k}`), P = [...J.map((n) => rest[n].p.clone()), tipOf(k)], side = k.endsWith('_L') ? 1 : -1, [, , Rg, Kn, An] = P;
        const e = An.clone().sub(Rg).normalize(), kb = Kn.clone().sub(Rg); kb.addScaledVector(e, -kb.dot(e)).normalize();
        const u = UP.clone().addScaledVector(e, -UP.dot(e)).normalize(), s = e.clone().cross(u), dirs = [4, 5, 6, 7].map((i) => P[i + 1].clone().sub(P[i])), far = dirs.map((d) => d.length());
        return { k, kind: k[0], side, J, P, lt: Kn.distanceTo(Rg), ls: An.distanceTo(Kn), far, dirs: dirs.map((d) => d.normalize()), bend: [kb.dot(u), kb.dot(s)], n0: e.clone().cross(kb).normalize() };
    });

    // ------------------------------------------------------------------------------------------------ the acts -> tracks on leaves, knots in the air, flashes
    let now = 0, st = null, tracks = [], flights = [], flashes = [], cleans = [], peeks = [], end = 0;
    const marks = [];
    const W1 = wander(seed, 1), W2 = wander(seed, 2), W3 = wander(seed, 3), W4 = wander(seed, 4), W5 = wander(seed, 5);
    /** the body's place and turn on a leaf: s, v, h (degrees from the way up the blade) */
    function stand(on, s, v, h) {
        const a = on.at(s - 2.2, v * 0.9), b = on.at(s + 2.2, v * 0.9), m = on.at(s, v), n = a.n.add(b.n).add(m.n).normalize(), t = m.t.addScaledVector(n, -m.t.dot(n)).normalize(), l = V().crossVectors(n, t), c = Math.cos(h * D2R), q = Math.sin(h * D2R);
        const f = t.multiplyScalar(c).addScaledVector(l, q).normalize(), left = V().crossVectors(n, f);
        // where the leaf rises under his head or his tail (across a folded blade) he stands that much higher: the mouth never pokes into it
        let rise = 0; for (const d of [4.6, 2.8, -4.4]) { const x = s + d * c, y = v + d * q, w = on.wide ? on.wide(clamp(x, 0, on.length ?? 1e9)) : 1e9; rise = Math.max(rise, on.at(x, clamp(y, -w, w)).p.sub(m.p).dot(n) * (1 - sm((Math.abs(y) - w) / 1.5))); }
        return { p: m.p.addScaledVector(n, 0.9 * rise), n, f, q: new Q().setFromRotationMatrix(new THREE.Matrix4().makeBasis(left, n, f)) };
    }
    const lie = (T, b) => { const f = T.G ? clamp(b / T.G) : 1; return [mix(T.a[0], T.b[0], f), mix(T.a[1], T.b[1], f), mix(T.a[2], T.b[2], f), mix(T.a[3] ?? 0, T.b[3] ?? 0, f)]; };
    const goes = (T, g) => T.G * s5(g / (T.G + 0.6));                                       // the body's way while the feet count steps
    function track(b, G, sec) { const T = { t0: now, T: sec, on: st.on, a: [st.s, st.v, st.h, st.tall], b, G, all: G + 1.6 }; tracks.push(T); now += sec; [st.s, st.v, st.h, st.tall] = b; }
    function act(a) {
        if (a.on) { st = { on: a.on, s: a.s ?? 0, v: a.v ?? 0, h: a.heading ?? 0, tall: a.tall ?? H.tall }; tracks.push({ t0: now, T: 0, on: st.on, a: [st.s, st.v, st.h, st.tall], b: [st.s, st.v, st.h, st.tall], G: 0, all: 1 }); }
        if (a.at) st = { p: v3(a.at), vel: V(), yaw: (a.heading ?? 0) * D2R };
        if (a.walk != null) { const w = typeof a.walk === 'number' ? { ahead: a.walk } : a.walk, d = w.ahead ?? Math.hypot(w.s - st.s, (w.v ?? st.v) - st.v), h = st.h * D2R, tall = a.tall ?? st.tall, to = w.s != null ? [w.s, w.v ?? st.v, st.h, tall] : [st.s + d * Math.cos(h), st.v + d * Math.sin(h), st.h, tall]; const G = Math.abs(d) / H.stride; track(to, G, (Math.abs(d) + 1.6 * H.stride) / (w.pace ?? H.pace)); }
        if (a.turn != null) { const G = Math.abs(a.turn) / 26; track([st.s, st.v, st.h + a.turn, a.tall ?? st.tall], G, (G + 1.6) / 3.6); }
        if (a.sit != null) now += a.sit;
        if (a.clean) { const T = a.for ?? 1.8; cleans.push({ t0: now, t1: now + T, side: a.clean === 'right' ? -1 : 1 }); now += T; }
        if (a.peek) { peeks.push({ t0: now, t1: now + a.peek }); now += a.peek; }
        if (a.answer) { flashes.push({ t: now + (a.answer.after ?? 0), slow: 1.25, bend: 1 }); now += (a.answer.after ?? 0) + (a.answer.for ?? 1.0); }
        if (a.fly) takeWing(a.fly);
        if (a.until != null && a.until > now) { if (st.on) now = a.until; else act({ hover: a.until - now }); }
        if (a.hover) { const F = flights.at(-1), k = F.knots.at(-1); F.knots.push({ t: now + a.hover, p: k.p.clone(), v: V(), yaw: k.yaw }); k.v.multiplyScalar(0.4); now += a.hover; }
        if (a.flash) flashes.push({ t: now + (a.after ?? 0.3), jay: a.flash === true ? 1 : a.flash, size: a.size ?? 130 });
        if (a.flashes) for (let i = 0; i < a.flashes; i++) flashes.push({ t: now - (a.back ?? 0) + (a.after ?? 0.3) + i * (a.every ?? H.cadence), jay: 1, size: a.size ?? 130 });
        if (a.land) touch(a);
    }
    function takeWing(o) {                           // he opens, lets go, and goes from place to place
        const W = H.cases, sp = o.speed ?? 330; let F;
        if (st.on) {
            const S = stand(st.on, st.s, st.v, st.h), ready = W.open + H.wings.unroll * 0.8 + (o.wait ?? 0.25), p = S.p.clone().addScaledVector(S.n, seat(st.tall)), up = S.n.clone().multiplyScalar(0.55).add(V(0, 0.75, 0)).addScaledVector(S.f, 0.25).normalize();
            F = { t0: now, off: now + ready, land: Infinity, from: { ...st }, knots: [{ t: now + ready, p, v: up.clone().multiplyScalar(40), yaw: Math.atan2(S.f.x, S.f.z) }] };
            now = F.off + 0.42; F.knots.push({ t: now, p: p.clone().addScaledVector(up, 34), v: up.clone().multiplyScalar(170), yaw: F.knots[0].yaw });
            flights.push(F);
        } else if (!(F = flights.at(-1)) || F.land < Infinity) { F = { t0: now - 9, off: now - 9, land: Infinity, from: null, knots: [{ t: now, p: st.p.clone(), v: st.vel.clone(), yaw: st.yaw }] }; flights.push(F); }
        for (const q of o.to || []) {
            const k = F.knots.at(-1), p = v3(q), d = p.clone().sub(k.p), L = Math.max(d.length(), 1), T = Math.max(L / sp, 0.25);
            now = k.t + T; const j = F.knots.length; F.knots.push({ t: now, p, v: d.divideScalar(T), yaw: Math.hypot(d.x, d.z) > 12 ? Math.atan2(d.x, d.z) : k.yaw });
            if (j > 1) { const a = F.knots[j - 1], c = F.knots[j - 2]; a.v = p.clone().sub(c.p).divideScalar(now - c.t); }        // (through the places between, not stop and go)
        }
        const k = F.knots.at(-1); if (!o.keep) k.v.multiplyScalar(0.35);
        st = { p: k.p.clone(), vel: k.v.clone(), yaw: k.yaw };
    }
    function touch(a) {                              // comes down: over the place, slowly toward it, belly to the leaf, feet first
        const F = flights.at(-1), k = F.knots.at(-1), to = { on: a.land, s: a.s ?? a.land.length * 0.6, v: a.v ?? 0, h: a.heading ?? 0, tall: a.tall ?? H.tall }, S = stand(to.on, to.s, to.v, to.h), p = S.p.clone().addScaledVector(S.n, seat(to.tall));
        const near = p.clone().addScaledVector(S.n, 24).add(V(0, 9, 0)), d = near.clone().sub(k.p), T1 = Math.max(d.length() / (a.speed ?? 260), 0.35), yaw = Math.atan2(S.f.x, S.f.z);
        k.v.lerp(d.clone().divideScalar(T1), 0.6);
        F.knots.push({ t: k.t + T1, p: near, v: p.clone().sub(near).normalize().multiplyScalar(48), yaw });
        F.land = k.t + T1 + 0.62; F.knots.push({ t: F.land, p, v: S.n.clone().multiplyScalar(-22), yaw }); F.to = to; F.shut = F.land + 0.20 + H.wings.roll + H.cases.close + 0.15;
        now = F.land; st = to; tracks.push({ t0: now, T: 0, on: st.on, a: [st.s, st.v, st.h, st.tall], b: [st.s, st.v, st.h, st.tall], G: 0, all: 1 }); now += 0.05;
    }

    // ------------------------------------------------------------------------------------------------ the moment
    const trackAt = (t) => { let T = tracks[0]; for (const q of tracks) if (q.t0 <= t + 1e-9) T = q; else break; return T; };
    let path = null;                                 // a way from outside (firefly_meadow.js): t -> { p, yaw, light }
    const flightAt = (t) => { if (path) return { path, t0: -1e9, off: -1e9, land: Infinity, knots: [], from: null }; let F = null; for (const q of flights) if (q.t0 <= t) F = q; return F; };
    /** the way in the air: from knot to knot, evenly bent */
    function wayAt(F, t) {
        if (F.path) return v3(F.path(t).p); const K = F.knots; if (t <= K[0].t) return K[0].p.clone(); const z = K.at(-1); if (t >= z.t) return z.p.clone().addScaledVector(z.v, F.land < Infinity ? 0 : 0.5 * (1 - Math.exp(-(t - z.t) / 0.5)));
        let i = 0; while (i < K.length - 2 && t >= K[i + 1].t) i++;
        const a = K[i], b = K[i + 1], T = b.t - a.t, u = (t - a.t) / T, d = b.p.clone().sub(a.p), va = a.v.clone().multiplyScalar(T), vb = b.v.clone().multiplyScalar(T), u3 = u ** 3, u4 = u ** 4, u5 = u ** 5;
        return a.p.clone().addScaledVector(va, u).addScaledVector(d, 10 * u3 - 15 * u4 + 6 * u5).addScaledVector(va, -6 * u3 + 8 * u4 - 3 * u5).addScaledVector(vb, -4 * u3 + 7 * u4 - 3 * u5);
    }
    const free = (F, t) => sm((t - F.off - 0.05) / 0.7) * (F.land < Infinity ? sm((F.land - 0.25 - t) / 0.7) : 1);       // 1: far from every leaf
    function placeAt(F, t) {
        const p = wayAt(F, t), w = free(F, t); if (F.path) return p;
        p.x += w * 5 * W1(t, 0.63); p.y += w * 5 * W2(t, 0.81); p.z += w * 5 * W3(t, 0.57);
        for (const f of flashes) if (f.jay && t > f.t - 0.8 && t < f.t + 5) { const j = jay(t - f.t, H.glow), yw = yawAt(F, f.t); p.y += w * f.size * f.jay * j.y; p.x += w * f.size * f.jay * j.z * Math.sin(yw); p.z += w * f.size * f.jay * j.z * Math.cos(yw); }
        return p;
    }
    function yawAt(F, t) { if (F.path) return F.path(t).yaw; const K = F.knots; let y = K[0].yaw; for (let i = 1; i < K.length; i++) { const d = Math.atan2(Math.sin(K[i].yaw - y), Math.cos(K[i].yaw - y)), at = K[i - 1].t, T = Math.min(0.55, Math.max(0.3, 0.8 * (K[i].t - at))); y += d * s5((t - at) / T); } return y; }
    /** all of him at a time: where his middle is, how he is turned, how much of him is in the air (0 .. 1), wings and cases */
    function state(t) {
        const T = trackAt(t), F = flightAt(t), flying = F && t < (F.shut ?? Infinity);
        const o = { T, F, air: 0, cases: 0, roll: 0, beat: 0, p: null, q: null, g: 0 };
        for (const q of peeks) if (t > q.t0 && t < q.t1) { o.cases = 0.55 * sm((t - q.t0) / 0.3) * sm((q.t1 - t) / 0.35); }
        if (T) { const u = T.T ? clamp((t - T.t0) / T.T) : 1; o.g = T.all * u; const [s, v, h, tall] = lie(T, T.G ? goes(T, o.g) : 0), S = stand(T.on, s, v, h); o.S = S; o.tall = tall; o.p = S.p.clone().addScaledVector(S.n, seat(tall) - 0.10 * sm(T.G ? Math.sin(Math.PI * u) * 2 : 0) + 0.035 * W1(t, 0.33)); o.q = held_(S.q, tall); }
        o.cases = Math.max(o.cases, 0.0016 + 0.0012 * W4(t, 0.09));                        // (soft cases never shut quite tight)
        if (!flying) return o;
        const L = F.land, W = H.wings, up = F.off, C = H.cases;
        o.cases = Math.max(o.cases, s5((t - F.t0 - 0.05) / C.open) * (L < Infinity ? 1 - s5((t - L - 0.12 - W.roll) / C.close) : 1));
        o.roll = s5((t - F.t0 - C.open * 0.62) / W.unroll) * (L < Infinity ? 1 - s5((t - L - 0.14) / W.roll) : 1);
        o.beat = sm((t - F.t0 - C.open * 0.62 - W.unroll * 0.75) / 0.16) * (L < Infinity ? 1 - sm((t - L - 0.02) / 0.14) : 1);
        o.air = s5((t - up) / 0.30) * (L < Infinity ? s5((L - t) / 0.42) : 1);
        if (t < up || t > L) return o;
        const e = 0.03, a = placeAt(F, t - e), b = placeAt(F, t), c = placeAt(F, t + e), vel = c.clone().sub(a).multiplyScalar(0.5 / e), acc = c.add(a).addScaledVector(b, -2).multiplyScalar(1 / (e * e)), yaw = yawAt(F, t) + 0.10 * W4(t, 0.4) * free(F, t);
        const f = V(Math.sin(yaw), 0, Math.cos(yaw)), r = V(Math.cos(yaw), 0, -Math.sin(yaw)), speed = Math.max(0, vel.dot(f)), hang = mix(H.hang.slow, H.hang.fast, sm(speed / H.hang.speed)), pitch = hang - 26 * Math.atan2(acc.dot(f), 9810) / 1.57 + 5 * W5(t, 0.7), bank = clamp(Math.atan2(acc.dot(r), 9810) * 0.8, -0.7, 0.7) / D2R;
        const air = new Q().setFromAxisAngle(UP, yaw).multiply(new Q().setFromAxisAngle(V(1, 0, 0), -pitch * D2R)).multiply(new Q().setFromAxisAngle(FWD, -bank * D2R));
        // from the leaf's own turn into the air's and back
        const lift = s5((t - up) / 0.55), down = L < Infinity ? s5((L - 0.06 - t) / 0.62) : 1, S0 = F.from?.on ? held_(stand(F.from.on, F.from.s, F.from.v, F.from.h).q, F.from.tall) : null, S1 = F.to ? held_(stand(F.to.on, F.to.s, F.to.v, F.to.h).q, F.to.tall) : null;
        o.q = air; if (S0 && lift < 1) o.q = S0.clone().slerp(air, lift); if (S1 && down < 1) o.q = S1.clone().slerp(o.q, down);
        o.p = b; o.vel = vel; o.acc = acc; o.speed = speed; o.pitch = pitch;
        return o;
    }
    /** a foot on the leaf: where its ankle stands, the leaf's own up there, which way the sole lies */
    function footAt(g, T, step) {
        const P = g.P[4], on = T.on, beta = H.duty, o = H.gait[g.k];
        const planted = (b) => {
            const [s, v, h, tall] = lie(T, b), at = H.stand.feet[g.kind], c = Math.cos(h * D2R), q = Math.sin(h * D2R), put = (x, z) => [s + z * c - x * q, v + z * q + x * c];
            const [fs, fv] = put(mix(P.x, g.side * at[0], tall), mix(P.z + H.place[g.kind], at[1], tall)), w = Math.max(on.wide ? on.wide(fs) : 1e9, 0.4) - 0.35, vv = clamp(fv, -w, w), a = on.at(fs, vv);
            const D = (d) => { const l = Math.hypot(d.x, d.z), ds = (d.z * c - d.x * q) / l, dv = (d.z * q + d.x * c) / l; return a.t.clone().multiplyScalar(ds * l).addScaledVector(a.b, dv * l).addScaledVector(a.n, d.y).normalize(); };
            return { p: a.p.clone().addScaledVector(a.n, P.y), n: a.n, D: g.dirs.map(D) };
        };
        if (!T.G) return { ...planted(0), lift: 0 };
        const x = step + o, k = Math.floor(x), f = x - k, mid = (i) => (i - o <= 0 ? 0 : goes(T, Math.min(i - o + beta / 2, T.all)));
        if (f < beta) return { ...planted(mid(k)), lift: 0 };
        const u = (f - beta) / (1 - beta), a = planted(mid(k)), b = planted(mid(k + 1)), way = a.p.distanceTo(b.p), e = s5(u), up = H.lift * Math.sin(Math.PI * u) * clamp(way / (0.4 * H.stride));
        return { p: a.p.lerp(b.p, e).addScaledVector(a.n, up), n: a.n.lerp(b.n, e).normalize(), D: a.D.map((d, i) => d.lerp(b.D[i], e).normalize()), lift: up };
    }

    // ------------------------------------------------------------------------------------------------ the bones
    const qa = new Q(), M = new THREE.Matrix4(), M2 = new THREE.Matrix4(), v1 = V(), v2 = V(), w3 = V(), E = new THREE.Euler();
    const basis = (d, n, out) => { v1.copy(d).normalize(); v2.copy(n).addScaledVector(v1, -n.dot(v1)).normalize(); w3.copy(v1).cross(v2); return out.makeBasis(v1, v2, w3); };
    const carry = (d0, n0, d, n) => { basis(d, n, M); basis(d0, n0, M2); return new Q().setFromRotationMatrix(M.multiply(M2.transpose())); };
    const setWorld = (n, q, parentQ) => { rest[n].b.quaternion.copy(qa.copy(parentQ).invert()).multiply(q); };
    const turnBy = (n, x, y, z) => { const r = rest[n]; if (r) r.b.quaternion.copy(r.lq).multiply(qa.setFromEuler(E.set(x, y, z, 'XYZ'))); };
    const joints = {}, bodyP = rest.body.p.clone(), mirror = (v) => V(-v.x, v.y, v.z);

    // the wing's stroke, in the body's own directions (x left, y up, z ahead), for the left side: the sums of runtime/insect_flight.js
    const beta = H.wings.plane * D2R, fore = V(0, -Math.sin(beta), Math.cos(beta)), top = V(0, Math.cos(beta), Math.sin(beta)), out = V(1, 0, 0);
    let close = 0;                                   // 1: a leaf is right under him; the stroke is then narrow and goes high behind him, or the wings would beat through the leaf
    function sheet(ph, k, late = 0, more = 0) {
        const R = H.wings, a = TAU * (ph - late), phi = (R.middle - 26 * close + 0.5 * R.sweep * k * (1 - 0.58 * close) * Math.cos(a)) * D2R, lift = (6 * Math.cos(2 * a) * k + 27 * close) * D2R;
        const sp = out.clone().multiplyScalar(Math.cos(phi)).addScaledVector(fore, Math.sin(phi)).multiplyScalar(Math.cos(lift)).addScaledVector(top, Math.sin(lift)).normalize(), along = out.clone().multiplyScalar(-Math.sin(phi)).addScaledVector(fore, Math.cos(phi));
        const flip = Math.tanh(R.snap * Math.sin(a + 0.30)) / Math.tanh(R.snap), K = sm(k * 1.6), g = -82 * D2R * (1 - K) + (90 - R.attack + more) * D2R * flip * K;
        const ch = along.multiplyScalar(Math.sin(g)).addScaledVector(top, -Math.cos(g)); ch.addScaledVector(sp, -ch.dot(sp)).normalize();
        return { sp, ch };                           // the way out along the wing, the way from its front edge to its hind edge
    }
    const inBody = (n, turn) => { const r = rest[n], par = r.b.parent; setWorldIn(r, turn, rest[par.name].q); };              // turn: in the body's own directions, its parent (the body) at rest
    const setWorldIn = (r, turn, pq) => { r.b.quaternion.copy(qa.copy(pq).invert()).multiply(turn).multiply(r.q); };
    function flightGear(o, t) {
        // ---- the wing cases: up, out, and rolled a little
        const C = H.cases, k = o.cases, bz = 0.03 * o.beat * Math.sin(TAU * 9.7 * t);
        for (const [s, m] of [['L', 1], ['R', -1]]) {
            const a = C.swing * k * D2R, e = (C.up * Math.sin(Math.min(1, k * 1.15) * Math.PI / 2) + 9 * Math.sin(Math.PI * k)) * D2R + bz, d0 = rest[`elytron_${s}`], d = V(m * Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e)), n = UP.clone().addScaledVector(d, -d.y).normalize().applyAxisAngle(d, m * C.twist * k * D2R);
            if (d0) inBody(`elytron_${s}`, carry(FWD.clone().negate(), UP, d, n));
        }
        // ---- the clear wings: rolled up under the cases, their outer third folded beneath; they roll out and beat
        const Fl = o.F, L_ = Fl?.land ?? Infinity; close = !Fl ? 0 : 1 - s5((t - Fl.off - 0.03) / 0.34) * (L_ < Infinity ? s5((L_ - 0.03 - t) / 0.42) : 1);
        const W = H.wings, r = o.roll, ph = (W.hz * (api.rate ?? 1) * t) % 1, seen = W.hz * (api.speed ?? 1), veil = sm((seen - 16) / 10) * o.beat;
        for (const [s, m] of [['L', 1], ['R', -1]]) {
            const w = rest[`wing_0_${s}`], f = rest[`wing_0_fold_${s}`]; if (!w) continue;
            const S = sheet(ph, o.beat), L = sheet(ph, o.beat, W.late, W.twist), way = (v) => (m > 0 ? v : mirror(v)), sp0 = way(out.clone()), n0 = UP;
            const upOf = (h) => way(V().crossVectors(h.sp, h.ch));                       // (the upper face: out along the wing x toward the hind edge)
            const open = carry(sp0, n0, way(S.sp.clone()), m > 0 ? upOf(S) : V().crossVectors(way(S.ch.clone()), way(S.sp.clone())));
            const shut = carry(sp0, n0, V(m * 0.10, 0.02, -1).normalize(), UP), mid = carry(sp0, n0, V(m * 0.72, 0.30, -0.62).normalize(), UP);
            const q = r < 0.5 ? shut.clone().slerp(mid, sm(r * 2)) : mid.clone().slerp(open, sm(r * 2 - 1));
            inBody(`wing_0_${s}`, q); w.b.scale.set(1, mix(0.36, 1, sm((r - 0.15) / 0.75)), 1);
            if (f) { const bend = V().crossVectors(S.sp, L.sp).dot(V().crossVectors(S.sp, S.ch)), tw = V().crossVectors(S.ch, L.ch).dot(S.sp); f.b.quaternion.copy(f.lq).multiply(qa.setFromEuler(E.set(-(m) * tw * 0.9 * o.beat, -m * (172 * D2R * (1 - sm((r - 0.35) / 0.6)) + bend * 0.0), 0, 'YXZ'))); }
            w.b.visible = true;
        }
        api.veil = veil; for (const x of wingMeshes()) { x.visible = r > 0.012 && !(veil > 0.985); const U = x.material?.userData?.wingUniforms?.there; if (U) U.value = 1 - (1 - W.ghost) * veil; x.castShadow = veil < 0.5; }
        if (veil > 0.01 && !fan && group.isObject3D && THREE.MeshStandardNodeMaterial) makeFan(); if (fan) { fan.W.value = veil; fan.mesh.visible = veil > 0.01; }
    }
    let meshes = null, fan = null; const wingMeshes = () => (meshes ??= (() => { const l = []; group.traverse?.((o) => { if (o.isMesh && /wing/.test(o.material?.name || '')) l.push(o); }); return l; })());
    /** at life's speed the eye sees no wing but a thin smoke: sixteen moments of the real stroke at once, each as faint as its share (runtime/insect_flight.js's way) */
    function makeFan() {
        const L = H.wings.length * mm, NG = 16, NU = 6, EDGE = [[-0.06, 0], [0.10, 1.1], [0.45, 0.8], [0.85, 0.7], [1.06, 0]], pos = [], nor = [], tint = [], idx = [], rt = rest.wing_0_L.p.clone().sub(bodyP).multiplyScalar(mm), chord = (u) => 0.33 * Math.pow(Math.sin(Math.PI * Math.min(1, 0.08 + 0.86 * u)), 0.7);
        for (const m of [1, -1]) for (let q = 0; q < NG; q++) {
            const h = sheet((q + 0.5) / NG, 1), n = V().crossVectors(h.sp, h.ch).normalize(), v0 = pos.length / 3;
            for (let j = 0; j <= NU; j++) for (const [e, w] of EDGE) { const u = 0.03 + 0.98 * j / NU, p = h.sp.clone().multiplyScalar(u * L).addScaledVector(h.ch, (e - 0.12) * chord(u) * L); pos.push((p.x + rt.x) * m, p.y + rt.y, p.z + rt.z); nor.push(n.x * m, n.y, n.z); tint.push(0.055 * w * sm((1.01 - u) / 0.12) * sm((u - 0.01) / 0.14)); }
            for (let j = 0; j < NU; j++) for (let i = 0; i < EDGE.length - 1; i++) { const a = v0 + j * EDGE.length + i, b = a + EDGE.length; idx.push(a, a + 1, b + 1, a, b + 1, b); }
        }
        const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('veil', new THREE.Float32BufferAttribute(tint, 1)); g.setIndex(idx);
        const mat = new THREE.MeshStandardNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, roughness: 0.45, metalness: 0 }), W = THREE.uniform(0); mat.colorNode = THREE.vec3(0.20, 0.17, 0.13); mat.opacityNode = THREE.attribute('veil', 'float').mul(W).clamp(0.0, 1.0);
        const mesh = new THREE.Mesh(g, mat), hold = new THREE.Group(); mesh.name = 'firefly_wing_veil'; mesh.frustumCulled = false; mesh.renderOrder = 3; hold.quaternion.copy(rest.body.q).invert(); hold.add(mesh); rest.body.b.add(hold); fan = { mesh, W };
    }
    // ---- a feeler never goes through what he sits on: how high its links stand over the leaf, and how far its first joint must lift it
    const CLEAR = 0.52, END = 2.03;                      // mm it keeps off the leaf; from its last joint to its tip
    function placeOf(n) {                                // a bone's place (mm) and turn, from what pose() has just set
        const r = rest[n], up = r.b.parent; if (!up?.isBone || !rest[up.name]) return { p: r.b.position.clone().divideScalar(mm), q: r.b.quaternion.clone() };
        const u = placeOf(up.name); return { p: r.lp.clone().divideScalar(mm).applyQuaternion(u.q).add(u.p), q: u.q.multiply(r.b.quaternion) };
    }
    const vx = V();
    function over(on, X, s, v) {                         // a place's height over the leaf; how surely the leaf lies under it at all
        const wide = (x) => (on.wide ? on.wide(clamp(x, 0, on.length ?? 1e9)) : 1e9), spot = () => { const w = wide(s); return on.at(s, clamp(v, -w, w)); }; let a = null; for (let i = 0; i < 2; i++) { a = spot(); vx.copy(X).sub(a.p); s += vx.dot(a.t); v = clamp(v, -wide(s), wide(s)) + vx.dot(a.b); }
        a = spot(); const out = Math.max(Math.abs(v) - wide(s), s - (on.length ?? 1e9), -s); return [vx.copy(X).sub(a.p).dot(a.n), 1 - sm(out / 0.6)];
    }
    const soft = (x, w = 0.12) => (x > w ? x : x < -w ? 0 : (x + w) * (x + w) / (4 * w));
    function keepOff(s, leaf, at, yaw, pitch) {
        const B = [0, 1, 2, 3].map((i) => rest[`antenna_${i}_${s}`]); if (B.some((b) => !b)) return; const hd = placeOf('head'), last = (B[3].end ??= B[3].p.clone().sub(B[2].p).normalize().multiplyScalar(END).applyQuaternion(B[3].q.clone().invert())), root = B[0].lp.clone().divideScalar(mm).applyQuaternion(hd.q).add(hd.p); let lift = 0;
        for (let k = 0; k < 5; k++) {
            const q = hd.q.clone().multiply(B[0].b.quaternion), p = root.clone(); let need = 0;
            for (let i = 1; i <= 4; i++) {
                const e = (i < 4 ? B[i].lp.clone().divideScalar(mm) : last.clone()).applyQuaternion(q).add(p); if (i > 1) for (const f of i > 2 ? [0.5, 1] : [1]) { const X = p.clone().lerp(e, f), [h, sure] = over(leaf, X, at[0] + 4 * Math.cos(at[2] * D2R), at[1] + 4 * Math.sin(at[2] * D2R)); need = Math.max(need, sure * soft(CLEAR - h) / X.distanceTo(root)); }
                p.copy(e); if (i < 4) q.multiply(B[i].b.quaternion);
            }
            if (need < 0.004) break; lift = Math.min(1.1, lift + 1.05 * need); turnBy(`antenna_0_${s}`, 0, yaw, pitch + lift);
        }
    }
    const RQ = new Q(), RP = V();
    function pose(t) {
        const o = state(t), T = o.T;
        // the root carries him: its turn is the body's own, its place under the body's middle
        RQ.copy(o.q); RP.copy(o.p).addScaledVector(UP.clone().applyQuaternion(RQ), -HIGH); const root = rest.root, off = V(bodyP.x, 0, bodyP.z).applyQuaternion(RQ); if (o.air > 0) RP.sub(off.multiplyScalar(o.air));                  // (on the leaf the foot stance's middle is his place, in the air his body's)
        root.b.position.copy(RP).multiplyScalar(mm); root.b.quaternion.copy(RQ).multiply(root.lq);
        const breath = 0.012 * Math.sin(TAU * 0.55 * t + seed) * (1 - o.air); rest.body.b.quaternion.copy(rest.body.lq);
        const Bw = RQ.clone().multiply(rest.body.q), put = (q) => q.clone().applyQuaternion(RQ).add(RP), turn = (d) => d.clone().applyQuaternion(RQ), up = turn(UP);
        const F = o.F, held = T && T.on ? 1 - o.air : 0, reach = F && F.land < Infinity && t > F.land - 0.45 && t < F.land ? s5((t - F.land + 0.40) / 0.34) : null, swing = o.vel ? V(0, 0, 0).addScaledVector(o.vel, -0.00022).clampLength(0, 0.5) : V();
        for (const g of legs) {
            const P = g.P, h = H.legs[g.kind], w = reach != null ? reach : t > (F?.off ?? Infinity) && t < (F?.land ?? Infinity) ? 1 - s5((t - F.off - 0.03) / 0.26) : 1;
            let f = null, A, n, D;
            if (w > 0) { const Tk = reach != null ? { on: F.to.on, a: [F.to.s, F.to.v, F.to.h, F.to.tall], b: [F.to.s, F.to.v, F.to.h, F.to.tall], G: 0, all: 1 } : T; f = footAt(g, Tk, reach != null ? 0 : o.g); A = f.p; n = f.n; D = f.D; }
            if (w < 1) {                             // in the air he lets them hang, loose, each with its own small sway
                const sway = 0.10 * Math.sin(TAU * (0.9 + 0.13 * g.side) * t + g.kind.charCodeAt(0)), a = put(V(g.side * h.at[0], h.at[1] + HIGH, h.at[2]).add(V(0.22 * sway * 8 * 0.3, 0, 0.6 * sway))).add(swing.clone().multiplyScalar(1.4)), d = turn(V(g.side * h.lie[0], h.lie[1], h.lie[2])).add(swing).normalize();
                if (w <= 0) { A = a; n = up.clone(); D = g.dirs.map((x, i) => d.clone().addScaledVector(turn(V(0, -0.10 * i, -0.06 * i)), 1).normalize()); } else { A = a.lerp(A, w); n = up.clone().lerp(n, w).normalize(); D = D.map((x) => d.clone().lerp(x, w).normalize()); }
            }
            for (const c of cleans) if (g.kind === 'f' && g.side === c.side && t > c.t0 && t < c.t1) {               // draws a feeler through between foot and shin
                const u = t - c.t0, on = sm(u / 0.25) * sm((c.t1 - t) / 0.3), s = Math.sin(TAU * 1.7 * u); A = A.clone().lerp(put(V(g.side * 0.95, 0.72 + 0.30 * s, 5.05 + 0.42 * s)), on); const d = turn(V(-g.side * 0.62, 0.10 - 0.25 * s, 0.74)).normalize(); D = D.map((x) => x.clone().lerp(d, on).normalize());
            }
            // hip and ring turn with the leg
            const home = put(P[4]), hip = put(P[2]), flat = (q) => { const d = q.clone().sub(hip); return d.addScaledVector(up, -d.dot(up)); }, a = flat(home), b = flat(A), da = Math.atan2(V().crossVectors(a, b).dot(up), a.dot(b)), yc = clamp(0.40 * da, -0.6, 0.6), yt = clamp(0.25 * da, -0.4, 0.4);
            const Qc = new Q().setFromAxisAngle(up, yc).multiply(RQ), Qt = new Q().setFromAxisAngle(up, yc + yt).multiply(RQ), Cx = put(P[0]), Tr = P[1].clone().sub(P[0]).applyQuaternion(Qc).add(Cx), Rg = P[2].clone().sub(P[1]).applyQuaternion(Qt).add(Tr);
            // thigh and shin
            const e = A.clone().sub(Rg), far = (g.lt + g.ls) * 0.992, near = Math.abs(g.lt - g.ls) + 0.14 * (g.lt + g.ls); let d = e.length(); e.divideScalar(d); if (d > far || d < near) { d = clamp(d, near, far); A = Rg.clone().addScaledVector(e, d); }
            const u = up.clone().addScaledVector(e, -up.dot(e)).normalize(), s = e.clone().cross(u), bd = u.clone().multiplyScalar(g.bend[0]).addScaledVector(s, g.bend[1]).normalize();
            const x = (g.lt * g.lt - g.ls * g.ls + d * d) / (2 * d), Kn = Rg.clone().addScaledVector(e, x).addScaledVector(bd, Math.sqrt(Math.max(0, g.lt * g.lt - x * x))), nn = e.clone().cross(bd).normalize();
            const R = (i) => rest[g.J[i]].q, Qs = [Qc.clone().multiply(R(0)), Qt.clone().multiply(R(1)), carry(P[3].clone().sub(P[2]), g.n0, Kn.clone().sub(Rg), nn).multiply(R(2)), carry(P[4].clone().sub(P[3]), g.n0, A.clone().sub(Kn), nn).multiply(R(3)), ...D.map((q, i) => carry(g.dirs[i], UP, q, n).multiply(R(4 + i)))];
            let last = Bw; for (let i = 0; i < 8; i++) { setWorld(g.J[i], Qs[i], last); last = Qs[i]; }
            const line = [Cx, Tr, Rg, Kn, A]; for (let i = 0; i < 4; i++) line.push(line.at(-1).clone().addScaledVector(D[i], g.far[i])); joints[g.k] = line;
        }
        // ---- shield, head, feelers, belly
        const busy = Math.max(0, ...cleans.map((c) => sm((t - c.t0 + 0.05) / 0.25) * sm((c.t1 + 0.1 - t) / 0.3))), look = 0.05 * W2(t, 0.21), tall = (o.tall ?? 0) * (1 - o.air);
        turnBy('pronotum', 0, 0.03 * W3(t, 0.17), -0.06 + look + 0.22 * o.air + H.stand.hood * tall - 0.10 * o.cases * (1 - o.air) + breath); turnBy('head', 0, 0.05 * W1(t, 0.27) + 0.10 * busy, 0.04 * W4(t, 0.31) + 0.16 * o.air + H.stand.head * tall);
        const near = T?.on && o.air < 0.9 ? { on: T.on, at: lie(T, T.G ? goes(T, o.g) : 0) } : F?.to?.on && t > F.land - 0.5 ? { on: F.to.on, at: [F.to.s, F.to.v, F.to.h ?? 0] } : null;
        for (const [s, k] of [['L', 0], ['R', 1]]) {
            const a = wander(seed + 3 * k, 5), c = wander(seed + 5 * k, 6), clean = cleans.find((q) => t > q.t0 && t < q.t1 && (q.side > 0) === (k === 0)), cl = clean ? sm((t - clean.t0) / 0.25) * sm((clean.t1 - t) / 0.3) : 0, walk = T?.G && t < T.t0 + T.T ? 1 : 0.35, m = k ? -1 : 1;
            const yaw = m * (0.10 * c(t, 0.47) - 0.10 * o.air + 0.20 * cl), pitch = 0.10 * a(t, 0.38 + 0.5 * walk) * (0.6 + walk) + 0.10 * o.air - 0.18 * cl; turnBy(`antenna_0_${s}`, 0, yaw, pitch); turnBy(`antenna_1_${s}`, 0, 0.04 * a(t, 0.8), 0.06 * c(t, 0.71) + 0.10 * cl); turnBy(`antenna_2_${s}`, 0, 0.03 * c(t, 1.0), 0.05 * a(t + 0.2, 0.8)); turnBy(`antenna_3_${s}`, 0, 0, 0.05 * c(t + 0.1, 0.9));
            if (near) keepOff(s, near.on, near.at, yaw, pitch);
            turnBy(`palp_max_0_${s}`, 0, 0, 0.10 * a(t, 1.7) + 0.12 * Math.max(0, Math.sin(TAU * 2.3 * t + k * 2)) * walk); turnBy(`palp_lab_0_${s}`, 0, 0, 0.08 * c(t, 1.9)); turnBy(`mandible_${s}`, 0, 0, 0);
        }
        let show = 0; for (const f of flashes) if (f.bend) show = Math.max(show, sm((t - f.t + 0.7) / 0.6) * sm((f.t + 1.6 - t) / 0.8));
        turnBy('abdomen_0', -0.45 * show, 0, 0.02 * W5(t, 0.5) + 0.17 * o.air + 0.03 * Math.sin(TAU * 1.1 * t) * o.air); turnBy('abdomen_1', -0.40 * show, 0, 0.02 * W3(t, 0.6) + 0.12 * o.air + 0.02 * breath);
        flightGear(o, t);
        return o;
    }
    const lightAt = (t) => { if (path) return path(t).light ?? 0; let l = 0; for (const f of flashes) l = Math.max(l, glow((t - f.t) / (f.slow ?? 1), H.glow)); return l; };
    const api = {
        record: H, legs, joints, marks, seed, female, high: HIGH, veil: 0, rate: 1, speed: 1, lantern: light,
        get length() { return end; }, get flights() { return flights; },
        programme(list) { now = 0; st = null; tracks = []; flights = []; flashes = []; cleans = []; peeks = []; marks.length = 0; for (const a of list) { marks.push(now); act(a); } end = now; return api; },
        do(a, t = null) { if (t != null && t > now) now = t; marks.push(now); act(a); end = now; return api; },
        /** he flies a line of the host's: t -> { p: [mm], yaw (radians), light }; null: his own acts again */
        follow(fn) { path = fn; return api; },
        /** 0 .. 1: how bright the lantern is */
        light: lightAt,
        flashTimes: () => flashes.map((f) => f.t),
        where(t) { const o = state(t), f = FWD.clone().applyQuaternion(o.q); return { p: [o.p.x, o.p.y, o.p.z], f: [f.x, f.y, f.z], heading: Math.atan2(f.x, f.z) / D2R, speed: o.speed ?? 0, air: o.air, light: lightAt(t) }; },
        state, update(t) { const o = pose(t); if (api.lantern) api.lantern.value = lightAt(t); return o; },
    };
    api.programme(programme ?? [{ on: blade({ points: [[0, 0, -60], [0, 0, 60]], width: 400, fold: 0 }), s: 60 }, { sit: 0.01 }]);
    return api;
}
