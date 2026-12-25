// swim.js: HOW ANYTHING SWIMS THAT DRIVES ITSELF WITH ITS BODY, a shark, a fish or a whale, from numbers in its own glb (extras.bestiary.motion.swim).
// No clip and no baked curve. Three things laid over one another, each a pure function of the time and of the orders given:
//   THE PATH    the head steers, and every place of the body comes through where the head was: a turn runs down the body from the nose to the tail. Climbing and sinking likewise, only stiffer
//   THE WAVE    a bend that travels backwards, least at the nape, widest at the tail: from side to side (a fish) or up and down (a whale: wave.axis 'up')
//   THE REST    paired fins held out like wings that steer and whose tips give; lobes that bend against the water; eyes that keep their aim while the head swings; jaws, gills, throat, lids
//
//     const c = await Bestiary.create({ path: '.../tiger_shark_rig.glb' });       (its glb says motion.case 'swim')
//     c.speed(0.9);  c.turn(0.3);  c.depth(-2);  c.rise(0.2)                      m/s, rad/s (+ to its left), a height in the group's parent, m/s up. They hold until the next order
//     c.swimTo(x, y, z, { speed, near });  c.circle(x, y, z, radius, { speed });  c.setHeading(a)        points of the group's parent; heading 0 looks along +z
//     c.feed(x, y, z, { times });  c.suck()                                       he comes up under the place, tilts, breaks the surface with his lips and sucks so many times, then lets himself sink; one suck where he is
//     c.beg(x, y, z, { face })                                                    he stays there and bobs: lips out of the water with the mouth open, then under with it shut, until he is told something else; face: the way he looks, as a heading
//     c.gait.controls.order({ drift: [0.1, 0, 0] })                               metres a second the water itself carries him (null: no more): a current, or the push of another body close by
//     c.lookAt({ x, y, z } | an object | null);  c.mouth(0..1);  c.bite();  c.lid(0..1);  c.glide(true | false | 'auto')
//     create({ swim: { schedule: [[0, { speed: 0.9 }], [4, { turn: 0.4 }], [6, { bite: true }]], start: { at: [0, 0, 0], heading: 0, under_way: true } } })       the same orders written down beforehand
// Without any order it swims on the spot, slowly.
//
// THE NUMBERS (lengths in shares of the body's length from the snout to the tail's tip, times in seconds, angles in degrees):
//     length      metres of the body in the glb            line     [[joint, place], ...] from the head to the tail, in order         hold   the joint in the middle that carries the others (its parent 'carry' is moved)
//     lead        the place that steers (the head)         nose, tip   the first and last place of the body
//     wave        axis, length (of one wave), size [[place, how far it swings to each side], ...], late [[place, how much later the bend comes, in beats], ...], stiff [[place, how much of the piece before it a piece keeps to], ...], roll (the body rocks with each beat)
//     beat        stride (how far one beat carries it), slow (never fewer beats a second), idle (the swing on the spot)
//     speed       cruise, most (lengths a second), gain (lengths a second, each second), run_out (lengths until water stops it by about two thirds)
//     glide       every [a, b], lasts [a, b] (0: it never rests between beats), left (how much of the swing remains)
//     turn        spot (rad/s he can turn by standing still, bent into a bow of the radius bow: a carp; left out: he needs way to turn, a shark), radius (the tightest), ease, bank (at the tightest turn), calm (how much of the swing it saves there)          climb   up, down, ease, tilt (nose up at slow speed), bend (how much of the path's rise the body follows)
//     wings       scull: { every, up, back, twist, late: [joint by joint], calm, hurried }: how the paired fins row by turns, much while he stands (calm), little under way (hurried); brake: { raise, twist, sweep }: how he spreads them to stop
//     hang        { every, bob, sway }: how he rises, sinks and leans while he stands in the water
//     feed        { tilt, reach, every, near }: nose up by so many degrees, how far ahead of and above the held joint his lips are then, seconds a suck; beg, lift: begging he stands so much steeper and holds his lips so far out of the water; begs, dip: and every so many seconds he lets them sink by so much, mouth shut, and comes up again with it open; dash { turn, up, gain, brake, stop, rise }: how he comes: so many times quicker round, up to so many degrees steep, gathering and losing so many lengths a second each second, how hard the spread fins stop him, how quickly he settles at the height
//     wings       [{ joints, side, at, out, share, up, down, inner, outer: { raise, twist, sweep }, soft }]            blades   [{ joint, at, out, bend, twist, late, droop }]: a fin that trails behind the swing of its root
//     life        gaze, eyes, lids, jaw, upper, lower, snout (pressed flat while the upper lip is out), corners, teeth, throat, gills, breath, bite, suck, wander
const THREE = globalThis.THREE;
const { Vector3: V3, Quaternion: Q, Matrix4: M4 } = THREE;
const RAD = Math.PI / 180, TAU = Math.PI * 2, DT = 1 / 120, KEEP = 40;
const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
const soft = (x) => { const u = clamp(x, 0, 1); return u * u * (3 - 2 * u); };
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const only = (x) => (x <= 0 ? 0 : 1.15 * x * x / (x + 0.15));              // the one side of a thing that goes both ways, without a corner where it changes over
const X = new V3(1, 0, 0), Y = new V3(0, 1, 0), Z = new V3(0, 0, 1);

function hash01(i, seed) {
    let x = (Math.imul(i | 0, 0x9E3779B1) ^ Math.imul(seed | 0, 0x85EBCA77)) >>> 0;
    x ^= x >>> 16; x = Math.imul(x, 0x7FEB352D) >>> 0; x ^= x >>> 15; x = Math.imul(x, 0x846CA68B) >>> 0;
    return ((x ^ (x >>> 16)) >>> 8) / 16777216;
}

// a smooth curve through marks [[x, y], ...] that never swings beyond them, held at both ends
export function through(marks) {
    const n = marks.length, x = marks.map((m) => m[0]), y = marks.map((m) => m[1]);
    if (n === 1) return () => y[0];
    const d = [], m = new Array(n).fill(0);
    for (let i = 0; i < n - 1; i++) d.push((y[i + 1] - y[i]) / (x[i + 1] - x[i]));
    m[0] = d[0]; m[n - 1] = d[n - 2];
    for (let i = 1; i < n - 1; i++) {
        if (d[i - 1] * d[i] <= 0) continue;
        const h0 = x[i] - x[i - 1], h1 = x[i + 1] - x[i], a = 2 * h1 + h0, b = h1 + 2 * h0;
        m[i] = (a + b) / (a / d[i - 1] + b / d[i]);
    }
    return (v) => {
        if (v <= x[0]) return y[0];
        if (v >= x[n - 1]) return y[n - 1];
        let i = 0;
        while (v > x[i + 1]) i++;
        const h = x[i + 1] - x[i], t = (v - x[i]) / h, u = 1 - t;
        return (1 + 2 * t) * u * u * y[i] + t * u * u * h * m[i] + t * t * (3 - 2 * t) * y[i + 1] - t * t * u * h * m[i + 1];
    };
}

// one movement in time: marks [[share of its length, how much], ...] (a bite's jaw, its lids, its gills)
const stroke = (marks) => { const a = marks[0][0], b = marks[marks.length - 1][0], f = through([[a - 0.1, 0], ...marks, [b + 0.1, 0]]); return (u) => (u <= a || u >= b ? 0 : f(u)); };

const DEFAULT = {
    carry: 'root', hold: 'body', lead: 0.13, nose: 0.02, tip: 1.0,
    wave: { axis: 'side', length: 1.0, size: [[0, 0.03], [0.2, 0.018], [0.6, 0.05], [1, 0.1]], late: null, roll: 1.5 },
    beat: { stride: 0.68, slow: 0.2, idle: 0.55 },
    speed: { cruise: 0.25, most: 1.8, gain: 0.12, run_out: 6 },
    glide: { every: [6, 12], lasts: [1.2, 2.2], left: 0.1 },
    turn: { radius: 0.45, ease: 0.55, bank: 28, calm: 0.35 },
    climb: { up: 16, down: 18, ease: 0.9, tilt: 3, bend: 0.6 },
    wings: [], blades: [],
    life: { gaze: { yaw: 24, pitch: 12, ease: 0.5 }, wander: 0.02, breath: { every: 2.0 }, bite: { lasts: 0.65 } },
};

export function swimMotion(bones, seed, group, sp, opts = {}) {
    const given = sp.swim || {}, own = opts.swim && typeof opts.swim === 'object' ? opts.swim : {};
    const N = {};
    for (const k of new Set([...Object.keys(DEFAULT), ...Object.keys(given), ...Object.keys(own)])) {
        const d = DEFAULT[k], g = given[k], o = own[k];
        const plain = (v) => v && typeof v === 'object' && !Array.isArray(v);
        N[k] = plain(d) || plain(g) ? { ...(d || {}), ...(g || {}), ...(plain(o) ? o : {}) } : (o ?? g ?? d);
    }
    const L = N.length, size = group.scale.x || 1;
    const line = N.line.filter(([n]) => bones.get(n));
    if (!L || line.length < 3) throw new Error('[swim] the glb names no line of joints or no length (extras.bestiary.motion.swim)');
    const hold = line.findIndex(([n]) => n === N.hold);
    if (hold < 0) throw new Error(`[swim] the joint that holds the line, '${N.hold}', is not on it`);

    // ------------------------------------------------------------------------------------------- the rest: every joint's turn in the animal's own space, x to its left, y up, nose along +z
    group.updateMatrixWorld(true);
    const inG = group.matrixWorld.clone().invert(), restQ = new Map(), restL = new Map(), restP = new Map();
    for (const [n, b] of bones) {
        const q = new Q();
        new M4().multiplyMatrices(inG, b.matrixWorld).decompose(new V3(), q, new V3());
        restQ.set(n, q); restL.set(n, b.quaternion.clone()); restP.set(n, b.position.clone());
    }
    const bone = (n) => (n ? bones.get(n) : null);
    const at0 = (b) => new V3().setFromMatrixPosition(new M4().multiplyMatrices(inG, b.matrixWorld));
    const carry = bone(N.carry), hangs = new M4().multiplyMatrices(inG, carry.parent.matrixWorld).invert(), hangsQ = new Q().setFromRotationMatrix(hangs), rest0 = at0(bone(N.hold)), beside = rest0.clone().sub(at0(carry));
    // a turn R, said in the animal's own axes, given to one joint beside its parent
    const conj = new Q(), tq = new Q();
    function turn(b, R) {
        const pq = restQ.get(b.parent?.name);
        if (pq) b.quaternion.copy(conj.copy(pq).invert()).multiply(R).multiply(pq).multiply(restL.get(b.name));
        else b.quaternion.copy(R).multiply(restL.get(b.name));
    }
    // a way, said in the animal's own axes, added to where the joint sits
    const tv = new V3();
    function shift(b, x, y, z) {
        const pq = restQ.get(b.parent?.name);
        tv.set(x, y, z);
        if (pq) tv.applyQuaternion(conj.copy(pq).invert());
        b.position.copy(restP.get(b.name)).add(tv);
    }

    // ------------------------------------------------------------------------------------------- the line in pieces: each joint holds the piece on its far side from the middle
    const parts = line.map(([name, at], k) => {
        const a = k <= hold && k > 0 ? line[k - 1][1] : k === 0 && hold > 0 ? N.nose : at, b = k < hold ? at : k === hold ? line[k + 1][1] : k + 1 < line.length ? line[k + 1][1]: N.tip;
        return { name, b: bone(name), at, from: k === hold ? at : a, to: b, q: new Q(), bent: new Q(), X: null };
    });
    const nodes = [...new Set([N.nose, N.tip, ...line.map((l) => l[1])])].sort((p, q) => p - q), nodeOf = (s) => nodes.indexOf(s);
    for (const p of parts) { p.i = nodeOf(p.from); p.j = nodeOf(p.to); p.mid = 0.5 * (p.from + p.to); }
    const outward = [hold, ...Array.from({ length: hold }, (_, k) => hold - 1 - k), ...Array.from({ length: line.length - hold - 1 }, (_, k) => hold + 1 + k)];
    const W = N.wave, up = W.axis === 'up', swing = through(W.size), late = W.late ? through(W.late) : () => 0;
    const lag = (s) => s / W.length + late(s);
    const stiff = W.stiff ? through(W.stiff) : () => 0;
    for (const p of parts) p.stiff = p.mid > line[hold][1] ? clamp(stiff(p.mid), 0, 1) : 0;
    const y = new Float64Array(nodes.length), aNode = nodes.map(swing), lNode = nodes.map(lag), aim = nodes.indexOf(line[hold][1]);

    // ------------------------------------------------------------------------------------------- the orders
    const T = N.turn, K = N.climb, V = N.speed, LF = N.life;
    const cmds = [{ t: -1e9, v: 0, w: 0, y: null, rise: 0, to: null, head: null, look: null, mouth: 0, lid: 0, glide: 'auto', feed: null, drift: null }], bites = [], sucks = [];
    const st = own.start || {}, y0 = (st.at || rest0.toArray())[1];
    let lastT = 0, C = null, cur = 0, goals = 0;
    const local = (p) => { group.updateMatrix(); return new V3(p.x ?? p[0], p.y ?? p[1], p.z ?? p[2]).applyMatrix4(group.matrix.clone().invert()); };
    function order_(t, o) {
        const q = { ...cmdAt(t), t };
        if (o.speed != null) q.v = o.speed / size;
        if (o.turn != null) { q.w = o.turn; q.to = q.head = null; }
        if (o.rise != null) { q.rise = o.rise / size; q.y = null; if (q.to) q.to = { ...q.to, y: null }; }
        if (o.depth !== undefined) { q.y = o.depth == null ? null : local([0, o.depth, 0]).y; q.rise = 0; if (q.to) q.to = { ...q.to, y: q.y }; }
        if (o.heading != null) { q.head = o.heading - heading0(); q.to = null; q.w = 0; }
        if (o.to) { const p = local(o.to); q.to = { x: p.x, y: o.to.y == null && o.to[1] == null ? null : p.y, z: p.z, near: (o.near ?? 0.35 * L * size) / size, r: (o.radius ?? 0) / size, hand: o.hand ?? 0, id: ++goals }; q.head = null; q.w = 0; }
        if (o.to === null) q.to = null;
        if (o.beg) { o = { ...o, feed: o.beg, times: 1e6 }; }
        if (o.feed) { const p = local(o.feed); q.feed = { x: p.x, y: p.y, z: p.z, times: o.times ?? 4, beg: !!o.beg, face: o.face == null ? null : o.face - heading0(), id: ++goals }; q.to = q.head = null; q.w = 0; }
        else if (o.feed === null || o.to || o.heading != null || o.turn != null || o.depth !== undefined || o.rise != null) q.feed = null;
        if (o.suck) sucks.push(t);
        if (o.drift !== undefined) q.drift = o.drift ? new V3(...o.drift).applyQuaternion(group.quaternion.clone().invert()).divideScalar(size).toArray() : null;
        if (o.look !== undefined) q.look = o.look == null ? null : o.look.isObject3D ? o.look : local(o.look);
        for (const k of ['mouth', 'lid', 'glide']) if (o[k] != null) q[k] = o[k];
        if (o.bite) bites.push(t);
        if (cmds[cmds.length - 1].t === t) cmds.pop();
        cmds.push(q);
        cmds.sort((a, b) => a.t - b.t);
        if (C && C.t[C.n - 1] > t) cut(t);
    }
    const heading0 = () => { const d = new V3(0, 0, 1).applyQuaternion(group.quaternion); return Math.atan2(d.x, d.z); };
    function cmdAt(t) {
        if (cur >= cmds.length || cmds[cur].t > t) cur = 0;
        while (cur + 1 < cmds.length && cmds[cur + 1].t <= t) cur++;
        return cmds[cur];
    }

    // ------------------------------------------------------------------------------------------- the state, stepped 120 times a second and kept, so that any moment can be asked for again
    // D way swum by the head, H heading, w turning, P rise, dP its change, R bank, F beats so far, E how hard it works, u the speed it is after, v, x y z the held joint's place on the path, G g the head's own turn toward its aim, M mouth, A B the wings' part in climbing and turning, Q the last point reached; a 1 or 2 behind a letter: the same a moment sooner, so that nothing starts at once
    const FIELDS = ['t', 'D', 'H', 'w', 'dw', 'P', 'dP', 'R', 'dR', 'F', 'E', 'E1', 'E2', 'u', 'v', 'x', 'y', 'z', 'G', 'G1', 'G2', 'g', 'g1', 'g2', 'M', 'M1', 'I', 'A', 'A1', 'A2', 'B', 'B1', 'B2', 'Q', 'J', 'J1', 'O', 'cx', 'cy', 'cz', 'oar'];
    const slow = 0.10 * L;                                               // (standing still, the line still draws itself straight, at this pace)
    const phases = [0, 1, 2].map((k) => TAU * hash01(700 + k, seed));
    function begin() {
        C = { n: 1, first: 0 };
        for (const k of FIELDS) C[k] = [0];
        const c = cmdAt(0), v = st.under_way ? c.v : 0;
        C.H[0] = (st.heading ?? 0); C.v[0] = v; C.u[0] = v; C.E[0] = C.E1[0] = C.E2[0] = st.under_way ? 1: N.beat.idle; C.F[0] = st.phase ?? 0;
        [C.x[0], C.y[0], C.z[0]] = st.at || rest0.toArray();
        back = 0;
    }
    function cut(t) {                                                     // an order changes only what comes after it
        const n = Math.max(1, Math.min(C.n, Math.floor((t - C.t[0]) / DT) + 1));
        for (const k of FIELDS) C[k].length = n;
        C.n = n;
        back = Math.min(back, n - 1);
    }
    let back = 0;                                                         // (where the held joint's heading is read: it only moves forward)
    function rests(t, c) {                                                // 1 while it beats, 0 while it glides
        if (c.glide === true) return 0;
        if (c.glide === false || !N.glide.lasts || !(N.glide.lasts[1] > 0)) return 1;
        let e = N.glide.every[0] + (N.glide.every[1] - N.glide.every[0]) * hash01(31, seed);
        for (let k = 0; e <= t; k++) {
            const d = N.glide.lasts[0] + (N.glide.lasts[1] - N.glide.lasts[0]) * hash01(97 + k, seed);
            if (t < e + d) return 0;
            e += d + N.glide.every[0] + (N.glide.every[1] - N.glide.every[0]) * hash01(131 + k, seed);
        }
        return 1;
    }
    // begging: 1 while his lips are out, 0 while they are under; everybody at another moment
    const bobs = N.feed && N.feed.begs ? N.feed.begs * (0.86 + 0.34 * hash01(911, seed)) : 0;
    function bob(o) { if (!bobs) return 1; const u = (o % bobs) / bobs; return u < 0.5 ? 1 - soft((u - 0.40) / 0.10) : soft((u - 0.80) / 0.14); }
    function step() {
        const n = C.n - 1, t = C.t[n], c = cmdAt(t), v = C.v[n], H = C.H[n], P = C.P[n], w = C.w[n];
        // hungry: until he has had his fill everything goes quicker, he turns harder, points at the place, gathers speed in two or three beats and spreads his fins to stop (a swimmer without feed.dash: U is null, not a bit changes)
        const U = N.feed && N.feed.dash && c.feed && C.O[n] <= c.feed.times * N.feed.every ? N.feed.dash : null, T_ease = U ? T.ease / U.turn : T.ease, K_ease = U ? K.ease / U.turn : K.ease;
        // where it wants to go: a turn as ordered, a heading, a point, a ring round a point
        const spot = T.spot ? T.spot * (1 - soft(v / (0.8 * V.cruise * L))) : 0, most = U ? Math.max(Math.max(v, slow) / (T.radius * L), T.spot * U.turn) : Math.max(Math.max(v, slow) / (T.radius * L), spot);      // rad/s at the tightest turn
        let wt = clamp(c.w, -most, most), yt = c.y, slowTo = null, J_ = 0, O_ = 0, oar = 0, aim = 1.3 * L, sx = 0, sz = 0;
        const vt = C.u[n];
        let Q_ = C.Q[n];
        const err = (a) => { const e = wrap(a - H); return clamp(e / T_ease, -most, most); };
        if (c.head != null) wt = err(c.head);
        else if (c.to) {
            const dx = c.to.x - C.x[n], dz = c.to.z - C.z[n], far = Math.hypot(dx, dz);
            yt = c.to.y ?? yt;
            if (c.to.r > 0) {                                                 // round and round: along the ring, drawn in or out as it strays
                const hand = c.to.hand || (Math.sin(H) * dz - Math.cos(H) * dx > 0 ? 1 : -1), off = clamp((far - c.to.r) / (0.8 * L), -1, 1);
                wt = clamp(err(Math.atan2(dx, dz) + hand * (Math.PI / 2 - off * 1.2)) - hand * v / Math.max(far, 0.5 * T.radius * L), -most, most);
            } else if (Q_ === c.to.id || far < c.to.near) { Q_ = c.to.id; wt = 0; }
            else {
                const e = wrap(Math.atan2(dx, dz) - H);
                wt = far < 2.1 * T.radius * L && Math.abs(e) > 1 ? 0 : err(Math.atan2(dx, dz));      // (a point inside its tightest ring: swim on first, then come round)
            }
        }
        // at table: he swims to where his lips will reach the place, stops there, rises with his nose up; when he has had his fill he goes level and sinks a little
        if (c.feed && N.feed) {
            const q = c.feed, M_ = N.feed, much = q.beg ? M_.beg ?? 1 : 1, a = M_.tilt * much * RAD, dx = q.x - C.x[n], dz = q.z - C.z[n], far = Math.hypot(dx, dz), ahead = (M_.reach[0] * Math.cos(a) - M_.reach[1] * Math.sin(a)) * L, high = (M_.reach[0] * Math.sin(a) + M_.reach[1] * Math.cos(a)) * L;
            const lift_ = q.beg ? ((M_.lift ?? 0) - (M_.dip ?? 0) * (1 - bob(C.O[n]))) * L : 0, done = C.O[n] > q.times * M_.every;
            let off = far - ahead, e = far > 0.02 * L ? wrap(Math.atan2(dx, dz) - H) : 0, near_ = (M_.near ?? 0.06) * L;
            if (q.face != null) {                                                // (whom he looks at: he swings in from behind the place, lies there side by side with others and keeps his face to the one who feeds)
                const gx = dx - Math.sin(q.face) * ahead, gz = dz - Math.cos(q.face) * ahead, g_ = Math.hypot(gx, gz);
                if (Q_ === q.id || g_ < 0.5 * L) {                                    // (the last half length he turns to him at once and sculls to the place, sideways too, and holds it when others push)
                    const lx = gx - (off = gx * Math.sin(H) + gz * Math.cos(H)) * Math.sin(H), lz = gz - off * Math.cos(H), l_ = Math.hypot(lx, lz), k_ = done || l_ < 1e-6 ? 0 : Math.min(1.8 * l_, 0.24 * L) / l_;
                    e = wrap(q.face - H); near_ = g_ < 0.10 * L ? 1e9 : -1; sx = lx * k_; sz = lz * k_;
                } else { off = g_; near_ = -1; e = wrap(Math.atan2(gx - 0.6 * g_ * Math.sin(q.face), gz - 0.6 * g_ * Math.cos(q.face)) - H); }
            }
            if (Q_ !== q.id && Math.abs(off) < near_ && Math.abs(e) < 0.12) Q_ = q.id;
            const there = Q_ === q.id;
            wt = done || (far < 0.72 * ahead && q.face == null) ? 0 : clamp(e / T_ease, -most, most);                 // (closer than his own neck he does not spin after it)
            oar = done || Math.abs(e) > 1.2 ? 0 : there ? clamp(1.6 * off, -0.14 * L, 0.10 * L) : off < 0 ? clamp(1.6 * off, -0.26 * L, 0) : 0;          // he rows himself back when he came too far, and keeps his lips on the spot while others push
            slowTo = there || done ? 0 : U ? Math.min(Math.sqrt(2 * U.brake * L * Math.max(off - 0.03 * L, 0)), 2.4 * Math.max(off, 0), Math.max(c.v, V.cruise * L)) * clamp(1.25 - Math.abs(e) / 1.1, 0.12, 1) : clamp(0.95 * Math.max(off, 0), 0, Math.max(c.v, V.cruise * L)) * (Math.abs(e) < 0.9 ? 1 : 0.15);
            if (U && !there) aim = Math.max(0.9 * off, 0.30 * L);
            J_ = (there || (U && Math.abs(off) < 0.20 * L && Math.abs(e) < 0.4 && q.y - high - C.y[n] < 0.22 * L)) && !done ? much : 0; O_ = there ? C.O[n] + ((C.J[n] > 0.85 && Math.abs(C.y[n] - q.y + high - lift_) < 0.012 * L) || C.O[n] > 0 ? DT : 0) : 0;
            yt = done ? q.y - 0.42 * L : there ? q.y - high + lift_ : Math.min(q.y - high - 0.05 * L, q.y);
        }
        wt += LF.wander * 0.5 * (Math.sin(0.31 * t + phases[0]) + Math.sin(0.173 * t + phases[1])) * Math.min(1, v / (V.cruise * L));
        // rising and sinking
        let Pt = 0;
        if (yt != null) Pt = Math.atan2(yt - C.y[n], aim);
        else if (c.rise) Pt = Math.asin(clamp(c.rise / Math.max(v, slow), -1, 1));
        Pt = clamp(Pt, -K.down * RAD, (U ? U.up : K.up) * RAD);
        // two soft springs: nothing this heavy starts or ends a turn at once
        const kw = 2 / T_ease, kp = 2 / K_ease, kr = 2 / (1.15 * T_ease);
        const dw = C.dw[n] + ((wt - w) * kw * kw - 2 * kw * C.dw[n]) * DT, w1 = w + dw * DT;
        const dP = C.dP[n] + ((Pt - P) * kp * kp - 2 * kp * C.dP[n]) * DT, P1 = P + dP * DT;
        const bend = w1 / most, Rt = -T.bank * RAD * Math.tanh(1.25 * bend) / Math.tanh(1.25);
        const dR = C.dR[n] + ((Rt - C.R[n]) * kr * kr - 2 * kr * C.dR[n]) * DT;
        // the work: enough against the water, more to gain speed or to climb; none while it glides or comes in too fast
        const run = V.run_out * L, haste = U ? U.gain : V.gain, gain = clamp((vt - v) / (U ? 0.30 : 1.4), 0, haste * L), push = gain / (haste * L), climb = Math.max(0, P) / (K.up * RAD);
        const fast = v > 1.03 * vt && v > slow ? clamp(1 - (v / Math.max(vt, 1e-3) - 1.03) * 3, 0, 1) : 1, on = rests(t, c) * fast, still = vt < 0.3 * slow && v < slow;
        const Et = still ? N.beat.idle * Math.max(on, 0.5) : (N.glide.left + (1 - N.glide.left) * on) * (1 + 0.45 * push + 0.15 * climb);
        const by = (k, to, tau) => C[k][n] + (to - C[k][n]) * Math.min(1, DT / tau), te = U ? 0.09 : 0.22, E1 = by('E1', Et, te), E2 = by('E2', E1, te), E = by('E', E2, te);
        const halt = V.stop ? V.stop * (U ? U.stop : 1) * soft((v - 1.15 * vt) / (0.4 * V.cruise * L)) : 0;                              // (who has fins to spread against the water need not run out)
        const v1 = Math.max(0, v + (Math.min(E, 1.05) * (vt * vt / run + gain) - v * v / run - halt * v) * DT);
        const f = Math.max(N.beat.slow, v / (N.beat.stride * L) * (1 + 0.30 * push + 0.12 * climb)) * ((N.beat.low ?? 0.35) + (1 - (N.beat.low ?? 0.35)) * Math.min(1, E));
        // the way: the held joint goes where it points, and it points where the head pointed when it was there
        const D1 = C.D[n] + Math.max(v1, slow, T.spot ? (T.bow ?? 0.62) * L * Math.abs(w1) : 0) * DT, D0 = D1 - (line[hold][1] - N.lead) * L;
        while (back + 1 < C.n && C.D[back + 1] < D0) back++;
        const Hh = D0 <= C.D[0] ? C.H[0]: C.H[back], Ph = D0 <= C.D[0] ? C.P[0]: C.P[back];
        // the aim of the head
        let Gt = 0, gt = 0;
        if (c.look) {
            const p = c.look.isObject3D ? local(c.look.getWorldPosition(new V3())) : c.look, dx = p.x - C.x[n], dy = p.y - C.y[n], dz = p.z - C.z[n];
            const a = wrap(Math.atan2(dx, dz) - H);
            if (Math.abs(a) < 2.2) { Gt = clamp(a, -LF.gaze.yaw * RAD, LF.gaze.yaw * RAD); gt = clamp(Math.atan2(dy, Math.hypot(dx, dz)) - P, -LF.gaze.pitch * RAD, LF.gaze.pitch * RAD); }
        }
        const kg = 0.36 * LF.gaze.ease, G1 = by('G1', Gt, kg), G2 = by('G2', G1, kg), g1 = by('g1', gt, kg), g2 = by('g2', g1, kg), M1 = by('M1', c.mouth, 0.09);
        const A1 = by('A1', clamp((0.45 * P1 + 0.9 * (Pt - P1)) / (K.up * RAD), -1, 1), 0.15), A2 = by('A2', A1, 0.15), B1 = by('B1', clamp((0.5 * w1 + 0.5 * wt) / most, -1, 1), 0.14), B2 = by('B2', B1, 0.14);
        const s = { t: t + DT, D: D1, H: H + w1 * DT, w: w1, dw, P: P1, dP, R: C.R[n] + dR * DT, dR, F: C.F[n] + f * DT, E, E1, E2, u: by('u', Math.min(slowTo ?? c.v, V.most * L), U ? 0.10 : 0.4), v: v1,
            oar: by('oar', oar, 0.16), cx: by('cx', (c.drift ? c.drift[0] : 0) + sx, 0.18), cy: by('cy', c.drift ? c.drift[1] : 0, 0.18), cz: by('cz', (c.drift ? c.drift[2] : 0) + sz, 0.18),
            x: C.x[n] + Math.sin(Hh) * Math.cos(Ph) * v1 * DT + (C.cx[n] + Math.sin(H) * C.oar[n]) * DT, y: C.y[n] + C.cy[n] * DT + Math.sin(Ph) * v1 * DT * (U && Ph > 0 ? clamp((yt + 0.02 * L - C.y[n]) / (0.10 * L), 0, 1) : 1) + (N.hang && yt != null ? clamp((U ? U.rise : c.feed ? 1.5 : 0.9) * (yt - C.y[n]), (U ? -0.55 : -0.10) * L, (U ? 0.9 : c.feed ? 0.36 : 0.16) * L) * (1 - soft(v1 / (0.5 * V.cruise * L))) * DT : 0), z: C.z[n] + Math.cos(Hh) * Math.cos(Ph) * v1 * DT + (C.cz[n] + Math.cos(H) * C.oar[n]) * DT,
            G: by('G', G2, kg), G1, G2, g: by('g', g2, kg), g1, g2, M: by('M', M1, 0.09), M1, I: by('I', c.lid, 0.07), A: by('A', A2, 0.15), A1, A2, B: by('B', B2, 0.14), B1, B2, Q: Q_, J1: by('J1', J_, U ? 0.12 : 0.28), J: by('J', C.J1[n], U ? 0.12 : 0.28), O: O_ };
        for (const k of FIELDS) C[k].push(s[k]);
        C.n++;
    }
    function to(t) {
        if (!C || t < C.t[0]) begin();                                      // (asked for a moment that was forgotten: from the start again, the same orders give the same way)
        while (C.t[C.n - 1] < t) step();
        if (C.n > 2 * KEEP / DT && t > C.t[C.n - 1] - 1) {                     // a long life keeps only its last while
            const m = C.n - Math.round(KEEP / DT);
            for (const k of FIELDS) C[k].splice(0, m);
            C.n -= m;
            back = Math.max(0, back - m);
            if (cmds.length > 400) while (cmds[1].t < C.t[0]) cmds.shift();          // (who is told something five times a second for hours: what was said long ago is forgotten too)
        }
    }
    const S = {};
    function state(t) {
        const u = clamp((t - C.t[0]) / DT, 0, C.n - 1.0001), i = Math.min(C.n - 2, Math.floor(u)), a = C.n > 1 ? u - i : 0;
        for (const k of FIELDS) S[k] = C.n > 1 ? C[k][i] + (C[k][i + 1] - C[k][i]) * a: C[k][0];
        return S;
    }
    // a kept number where the head had swum so far, and where it stood at a time
    function whenAt(D) {
        if (D <= C.D[0]) return 0;
        let lo = 0, hi = C.n - 1;
        if (D >= C.D[hi]) return hi;
        while (hi - lo > 1) { const m = (lo + hi) >> 1; if (C.D[m] < D) lo = m; else hi = m; }
        return lo + (D - C.D[lo]) / Math.max(C.D[hi] - C.D[lo], 1e-12);
    }
    const kept = (k, u) => { const i = clamp(Math.floor(u), 0, C.n - 1), j = Math.min(C.n - 1, i + 1); return C[k][i] + (C[k][j] - C[k][i]) * clamp(u - i, 0, 1); };

    // ------------------------------------------------------------------------------------------- the parts that hang on the line
    const wings = (N.wings || []).map((g) => ({ ...g, b: g.joints.map(bone), out: new V3(...g.out).normalize() })).filter((g) => g.b.every(Boolean));
    const across = up ? Y: X;
    const blades = (N.blades || []).map((g) => {
        const out = new V3(...g.out).normalize(), web = new V3().crossVectors(across, out).normalize();
        if (web.z > 0) web.negate();                                         // (its rear edge trails)
        return { ...g, b: bone(g.joint), hinge: new V3().crossVectors(out, across).normalize(), axis: out, sign: -Math.sign(new V3().crossVectors(out, web).dot(across)) || 1, part: parts.find((p) => p.name === g.joint) || null };
    }).filter((g) => g.b);
    for (const g of blades) if (g.part) g.part.X = g;
    const G_ = LF.suck, sip = G_ ? Object.fromEntries(['jaw', 'upper', 'gills', 'throat'].map((k) => [k, G_[k] ? stroke(G_[k]) : () => 0])) : null;
    const B = LF.bite, bite = B.jaw ? Object.fromEntries(['lift', 'jaw', 'upper', 'throat', 'gills', 'lids'].map((k) => [k, B[k] ? stroke(B[k]) : () => 0])) : null;
    const life = { jaw: bone(LF.jaw?.joint), upper: bone(LF.upper?.joint), snout: bone(LF.snout?.joint), lower: bone(LF.lower?.joint), corners: (LF.corners?.joints || []).map(bone), throat: bone(LF.throat?.joint), rows: [bone(LF.teeth?.upper), bone(LF.teeth?.lower)], gills: (LF.gills?.joints || []).map(([l, r]) => [bone(l), bone(r)]), eyes: (LF.eyes?.joints || []).map(bone), lids: (LF.lids?.joints || []).map(bone) };
    const lidAxis = new V3(...(LF.lids?.axis || [1, 0, 0]));

    // ------------------------------------------------------------------------------------------- a frame
    const q1 = new Q(), q2 = new Q(), R = new Q(), p0 = new V3(), n0 = new V3();
    const probe = { t: 0 };
    let told = null, ring = null;
    function motion(t) {
        lastT = t;
        t = Math.max(t, 0);
        to(t);
        const s = state(t), now = (t - C.t[0]) / DT, f = Math.max(N.beat.slow, s.v / (N.beat.stride * L));
        const work = (at) => { const u = now - 0.5 * lag(at) / f / DT; return kept('E', u) * (1 - T.calm * kept('B', u) ** 2); };                 // (a rest or a new beat begins at the head and runs down the body; bent round a tight turn it beats less wide)
        for (let k = 0; k < nodes.length; k++) y[k] = L * aNode[k] * work(nodes[k]) * Math.sin(TAU * (s.F - lNode[k]));
        // a bite, if one is under way
        let bt = null;
        if (bite) for (const t0 of bites) { const u = (t - t0) / B.lasts; if (u >= 0 && u < 2) bt = u; }
        const b_ = (k) => (bt == null ? 0 : bite[k](bt));
        // a suck: ordered one by one, or one after another while he is at table
        let gt_ = null;
        if (sip) { for (const t0 of sucks) { const u = (t - t0) / G_.lasts; if (u >= 0 && u < 2.2) gt_ = u; } if (s.O > 0 && cmdAt(t).feed && s.O < cmdAt(t).feed.times * N.feed.every) { const g_ = cmdAt(t).feed.beg, e = g_ && bobs ? bobs : N.feed.every * (g_ ? 1.5 : 1); gt_ = g_ && bobs ? (s.O % bobs) / bobs / 0.50 : (s.O % e) / G_.lasts / (g_ ? 1.6 : 1); } }
        const g_ = (k) => (gt_ == null ? 0 : sip[k](gt_));
        const lift = b_('lift') * (B.head ?? 0) * RAD + s.M * (LF.jaw?.head ?? 0) * RAD;
        const still = 1 - soft(s.v / (0.55 * V.cruise * L)), sway = N.hang ? still * Math.sin(TAU * t / N.hang.every + phases[1]) : 0;
        const tilt = K.tilt * RAD * clamp(1.6 - s.v / (V.cruise * L), 0, 1) + (N.feed ? N.feed.tilt * RAD * s.J : 0) + (N.hang ? 0.5 * N.hang.sway * RAD * still * Math.sin(TAU * t / (1.37 * N.hang.every) + phases[0]) : 0);
        const rock = W.roll * RAD * work(0.3) * Math.sin(TAU * (s.F - lag(0.3) - 0.12));
        // every piece of the line: where its place on the path points, how the wave bends it, how far the head turns toward its aim
        const mean = kept('P', whenAt(s.D - (line[hold][1] - N.lead) * L));
        for (const k of outward) {
            const p = parts[k], u = whenAt(s.D - Math.max(0, p.mid - N.lead) * L);
            let H = kept('H', u), P = tilt + mean + K.bend * (kept('P', u) - mean);
            const bank = kept('R', now - 0.12 * Math.max(0, p.mid - N.lead) * L / Math.max(s.v, slow) / DT);
            if (k < hold) { const g = clamp(1 - (p.mid - parts[0].mid) / (LF.gaze.neck ?? 0.2), 0, 1) ** 1.5; H += s.G * g; P += (s.g + lift) * g; }       // the neck gives, most of all at the head
            const a = Math.atan2(y[p.i] - y[p.j], (p.to - p.from) * L);
            p.q.setFromAxisAngle(Y, H).multiply(q1.setFromAxisAngle(X, -P)).multiply(q1.setFromAxisAngle(Z, bank + rock + (N.hang ? N.hang.sway * RAD * sway : 0))).multiply(q1.setFromAxisAngle(up ? X : Y, up ? -a : a));
            p.wave = a;
            if (p.stiff) p.q.slerp(parts[k - 1].q, p.stiff);                                                   // (a fin is no eel: it keeps much of the way its stem points)
        }
        // a lobe of the tail bends against the water on top of it, each joint carrying on from the last
        const lean = (g) => Math.cos(TAU * (s.F - lag(g.at) - (g.late || 0))) * work(g.at) * Math.min(1.3, 0.35 + 0.65 * f / (V.cruise / N.beat.stride));
        q2.identity();
        for (let k = hold + 1; k < parts.length; k++) {
            const p = parts[k], g = p.X;
            if (g) { const c = lean(g); q2.multiply(q1.setFromAxisAngle(X, -(g.droop || 0) * RAD)).multiply(q1.setFromAxisAngle(g.hinge, -(g.bend || 0) * RAD * c)).multiply(q1.setFromAxisAngle(g.axis, g.sign * (g.twist || 0) * RAD * c)); }
            p.bent.copy(p.q).multiply(q2);
        }
        for (let k = 0; k <= hold; k++) parts[k].bent.copy(parts[k].q);
        const h = parts[hold];
        p0.set(s.x, s.y + (N.hang ? N.hang.bob * L * still * Math.sin(TAU * t / (0.83 * N.hang.every) + phases[2]) : 0), s.z).add(n0.set(up ? 0 : y[aim], up ? y[aim] : 0, 0).applyQuaternion(h.q));
        carry.quaternion.copy(hangsQ).multiply(h.bent).multiply(restQ.get(N.carry));
        carry.position.copy(p0).sub(n0.copy(beside).applyQuaternion(h.bent)).applyMatrix4(hangs);
        for (const k of outward) {
            if (k === hold) { h.b.quaternion.copy(restL.get(h.name)); continue; }
            const p = parts[k], par = parts[k < hold ? k + 1 : k - 1];
            // its turn beside the piece it hangs on, back into the joint's own axes
            tq.copy(par.bent).invert().multiply(p.bent);
            turn(p.b, tq);
        }
        // wings
        for (const g of wings) {
            const sd = g.side, inn = only(s.B * sd), outer = only(-s.B * sd), u = only(s.A), d = only(-s.A);
            const sum = (k) => u * (g.up?.[k] || 0) + d * (g.down?.[k] || 0) + inn * (g.inner?.[k] || 0) + outer * (g.outer?.[k] || 0) + (g.rest?.[k] || 0);
            // rowing: out and back by turns, the blade set flat on the way ahead; to stop he spreads both and stands them against the water
            const S_ = g.scull, stop = g.brake ? soft((s.v - 1.15 * s.u) / (0.5 * V.cruise * L)) * soft(s.v / (0.25 * V.cruise * L)) : 0, row = S_ ? (S_.calm + (S_.hurried - S_.calm) * soft(s.v / (1.3 * V.cruise * L))) * (1 - 0.8 * stop) * (1 + 0.7 * Math.min(1, Math.abs(s.B)) * still) : 0;
            const raise = (sum('raise') + stop * (g.brake?.raise || 0)) * RAD, twist = (sum('twist') + stop * (g.brake?.twist || 0)) * RAD, sweep = (sum('sweep') + stop * (g.brake?.sweep || 0)) * RAD;
            for (let k = 0; k < g.b.length; k++) {
                const w = g.share[k], tipward = k / Math.max(1, g.b.length - 1);
                const give = tipward * ((g.soft || 0) * RAD * work(g.at) * Math.sin(TAU * (s.F - lag(g.at) - 0.22 - 0.05 * k)) - 0.10 * kept('dR', now - 0.15 / DT));
                let r1 = 0, r2 = 0, r3 = 0;
                if (S_) { const a = TAU * (t / S_.every + (sd > 0 ? 0 : 0.44) + phases[0] / TAU - (S_.late?.[k] || 0)), e = row * RAD * (k ? 0.75 : 1); r1 = S_.up * e * Math.sin(a); r2 = S_.back * e * Math.cos(a); r3 = (S_.twist || 0) * e * Math.sin(a + 0.9) * w; }
                R.setFromAxisAngle(Z, sd * (raise * w + r1) + give).multiply(q1.setFromAxisAngle(g.out, -sd * (twist * w + r3))).multiply(q1.setFromAxisAngle(Y, -sd * (sweep * w + r2)));
                turn(g.b[k], R);
            }
        }
        for (const g of blades) if (!g.part) { const c = lean(g); turn(g.b, R.setFromAxisAngle(g.hinge, -(g.bend || 0) * RAD * c).multiply(q1.setFromAxisAngle(g.axis, g.sign * (g.twist || 0) * RAD * c))); }
        // the head's small life
        const br = LF.breath, breath = (k) => 0.5 - 0.5 * Math.cos(TAU * (t / br.every + phases[2] / TAU - k)), open = clamp(s.M + b_('jaw') + g_('jaw'), 0, 1.15), ahead_ = clamp(b_('upper') + g_('upper') + (LF.suck ? 0.7 : 0.25) * s.M, 0, 1);
        if (told) told.value = soft(Math.max(open, 0.8 * b_('upper')) / 0.5);
        if (life.jaw && LF.jaw.fore) shift(life.jaw, 0, 0, ahead_ * LF.jaw.fore * L);
        life.corners.forEach((b, i) => { if (b) { const c = LF.corners; shift(b, (i ? 1 : -1) * ahead_ * c.in * L, -ahead_ * c.down * L, ahead_ * c.fore * L); } });
        if (life.jaw) turn(life.jaw, R.setFromAxisAngle(X, RAD * ((LF.jaw.gape ?? 0) + (br.jaw ?? 0) * breath(0) + open * LF.jaw.open)));
        if (life.upper) { const k = ahead_, m = LF.upper; shift(life.upper, 0, -k * m.down * L, k * m.fore * L); turn(life.upper, R.setFromAxisAngle(X, RAD * k * (m.turn ?? 0))); }
        if (life.lower) shift(life.lower, 0, -ahead_ * LF.lower.down * L, ahead_ * LF.lower.fore * L);          // (the lower lip comes out of its fold farther than the chin behind it)
        if (life.snout) { const k = Math.min(1, 1.3 * ahead_), m = LF.snout; shift(life.snout, 0, -k * m.down * L, k * m.fore * L); if (ring) ring.value = k; }          // (while the ring is out the skin between nostrils and lip is drawn smooth: the knob over it goes flat)
        if (life.rows[0] || life.rows[1]) {                                           // (teeth lie back in their gums until the mouth opens)
            const k = LF.teeth.tuck * L * (1 - soft(Math.max(open, b_('upper')) / LF.teeth.out));
            if (life.rows[0]) shift(life.rows[0], 0, k, 0);
            if (life.rows[1]) shift(life.rows[1], 0, -k, 0);
        }
        if (life.throat) { const k = b_('throat') + 0.5 * s.M + (br.throat ?? 0) * breath(0.12); shift(life.throat, 0, -k * LF.throat.down * L, 0); }
        life.gills.forEach(([l, r], i) => {
            const k = clamp((LF.gills.ajar ?? 0) + (br.gills ?? 0) * breath(0.25 + 0.07 * i) + b_('gills') + g_('gills') + 0.4 * s.M, 0, 1.6) * LF.gills.open * L, a = k / ((LF.gills.flap ?? 0.0125) * L);
            if (l) { shift(l, k, 0, 0.7 * k); turn(l, R.setFromAxisAngle(Y, -a)); }
            if (r) { shift(r, -k, 0, 0.7 * k); turn(r, R.setFromAxisAngle(Y, a)); }
        });
        const shut = clamp(Math.max(s.I, b_('lids')), 0, 1);
        // the eyes hold still in the world while the head swings; what the neck cannot turn, they add
        if (life.eyes.length) {
            const m = (LF.eyes.most ?? 12) * RAD, a = clamp(-(LF.eyes.hold ?? 0.8) * parts[0].wave + 0.5 * s.G, -m, m), e = clamp(0.5 * s.g, -m, m);
            for (const b of life.eyes) if (b) { turn(b, R.setFromAxisAngle(Y, a).multiply(q1.setFromAxisAngle(X, -e))); shift(b, -Math.sign(restP.get(b.name).x) * shut * (LF.eyes.sink ?? 0) * L, 0, 0); }      // (drawn in a little under the closing lid)
        }
        for (const b of life.lids) if (b) b.quaternion.copy(restL.get(b.name)).multiply(R.setFromAxisAngle(lidAxis, shut * LF.lids.closes * RAD));
        Object.assign(probe, { t, x: s.x, y: s.y, z: s.z, heading: s.H, pitch: s.P, roll: s.R, v: s.v, beats: s.F, hz: f, work: s.E, turn: s.w, root: [s.x, s.y, s.z], ...(N.feed ? { table: cmdAt(t).feed ? s.O : 0 } : {}) });
    }
    for (const [t, o] of own.schedule || []) order_(t, o);

    const inParent = (s) => { group.updateMatrix(); const p = new V3(s.x, s.y, s.z).applyMatrix4(group.matrix), d = new V3(Math.sin(s.H), 0, Math.cos(s.H)).applyQuaternion(group.quaternion); return { x: p.x, y: p.y, z: p.z, heading: Math.atan2(d.x, d.z), pitch: s.P, roll: s.R, v: s.v * size }; };
    const say = (o) => order_(lastT, o);
    const controls = {
        now: 0,
        speed(v) { say({ speed: v }); }, turn(w) { say({ turn: w }); }, rise(v) { say({ rise: v }); }, depth(h) { say({ depth: h }); },
        swimTo(x, h, z, o = {}) { say({ to: [x, h, z], near: o.near, ...(o.speed != null ? { speed: o.speed } : {}) }); },
        circle(x, h, z, radius, o = {}) { say({ to: [x, h, z], radius, hand: o.hand, ...(o.speed != null ? { speed: o.speed } : {}) }); },
        walkTo(x, z, o = {}) { const p = inParent(state(lastT)); const v = o.speed ?? Math.max(p.v, V.cruise * L * size); say({ to: { x, y: p.y, z }, near: o.radius, speed: v }); return lastT + Math.hypot(x - p.x, z - p.z) / v; },
        setHeading(a) { say({ heading: a }); }, lookAt(p) { say({ look: p }); }, mouth(k) { say({ mouth: k }); }, lid(k) { say({ lid: k }); }, bite() { say({ bite: true }); }, suck() { say({ suck: true }); }, feed(x, h, z, o = {}) { say({ feed: [x, h, z], times: o.times }); }, beg(x, h, z, o = {}) { say({ beg: [x, h, z], face: o.face }); }, glide(k = true) { say({ glide: k }); },
        order: say,
        pose(t = lastT) { to(Math.max(0, t)); return inParent(state(Math.max(0, t))); },
        moving() { return !!C && state(lastT).v > 0.02 * L; },
    };
    return {
        case: 'swim', motion, controls, numbers: N, probe: () => ({ ...probe }),
        // the calls only a swimmer has, on the creature itself; a height instead of a flight
        extend(api, U) {
            ring = U?.koi?.ring || null;
            told = U?.shark?.gape || null;                               // (the skin inside the mouth is dark until it opens)
            for (const k of ['rise', 'depth', 'swimTo', 'circle', 'lookAt', 'mouth', 'lid', 'bite', 'glide', 'suck', 'feed', 'beg']) api[k] = controls[k];
            api.fly = (h, v) => { controls.depth(h); if (v != null) controls.speed(v); };
            api.land = () => controls.depth(y0);
        },
    };
}
