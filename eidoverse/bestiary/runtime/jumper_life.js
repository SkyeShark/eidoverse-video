// jumper_life.js: HOW A JUMPING SPIDER LIVES, from numbers in her own glb (extras.bestiary.motion, case 'jumper', the block `jumper`). No clip; a pure function of time: acts are worked out once into a way of the body and the
// places of eight feet, then any moment can be asked for in any order.
//   BODY    goes in darts with stops between them, turns on the spot in one or two quick jerks to look at a thing, crouches, dips her tail to fix a thread, leaps: a push of a few hundredths of a second, a true parabola, a landing that gives
//   FEET    a foot stands until its place under the body has moved on too far; it never lifts while a neighbour is up; it comes down where it will be needed in the middle of its next stand. So walk, turn and side step come out of one rule and nothing skates
//   LEGS    each is a chain of five links in one plane; how far it is bent follows from how far the foot is (the bends of her rest stance, all by the same factor)
//
//     const s = await create({ species: 'jumping_spider', auto: false });      s.life.land((x, z) => y);          the ground (millimetres), default the plane 0
//     s.life.programme([{ at: [0, 0], heading: 20 }, { stand: 1 }, { walk: { to: [40, 10] } }, { face: [80, 60] }, { raise: 1.2 }, { crouch: 0.6 }, { thread: 1 }, { jump: { to: [80, 60] } }, { clean: 2 }]);
//     every picture: s.update(t);       s.life.do({ walk: { ahead: 30 } }, t)  adds an act now;       s.life.where(t) -> { x, y, z, heading, act };       s.life.jumps -> [{ from, to, t0, t1 }], s.life.silk(t) -> where her thread leaves her
//     s.life.roam({ radius: 70 })            she lives by herself round her place (what create() does when it is given no programme and not auto: false)
//     acts: { stand: s } { walk: { to | ahead | way: [[x, z], ...], speed, pace: 0.5..2 } } { turn: degrees } { face: [x, z] } { raise: s, wide } { crouch: s } { thread: 1 } { bite: s } { jump: { to | ahead, y, up: degrees } } { clean: s } { until: t }
// LENGTHS in millimetres of life in the group's frame (x her left, z ahead at heading 0), degrees, seconds.
const THREE = globalThis.THREE;
const RAD = Math.PI / 180, TAU = Math.PI * 2, G9 = 9810, DT = 1 / 240;
const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x), sm = (x) => { x = clamp(x); return x * x * (3 - 2 * x); }, s5 = (x) => { x = clamp(x); return x * x * x * (x * (6 * x - 15) + 10); }, mix = (a, b, f) => a + (b - a) * f;
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), wrap = (a) => a - TAU * Math.round(a / TAU);
const wander = (seed, k) => { const a = seed * 12.9898 + k * 78.233; return (t, hz) => 0.55 * Math.sin(TAU * hz * t + a) + 0.30 * Math.sin(TAU * hz * 2.31 * t + a * 1.7) + 0.15 * Math.sin(TAU * hz * 4.73 * t + a * 2.9); };
const dice = (seed) => { let s = (seed * 2654435761) >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; };
const LEGS = ['1_L', '1_R', '2_L', '2_R', '3_L', '3_R', '4_L', '4_R'], LINKS = ['coxa', 'trochanter', 'femur', 'patella', 'tibia', 'metatarsus', 'tarsus'];
const RIM = [0, 0.17, -0.17, 0.34, -0.34, 0.5, -0.5];                         // where a foot looks for a hold when there is none where it would stand: nearer, and to both sides
const NEXT = { '1_L': ['2_L'], '1_R': ['2_R'], '2_L': ['1_L', '3_L', '2_R'], '2_R': ['1_R', '3_R', '2_L'], '3_L': ['2_L', '4_L', '3_R'], '3_R': ['2_R', '4_R', '3_L'], '4_L': ['3_L', '4_R'], '4_R': ['3_R', '4_L'] };

const DEFAULT = {
    speed: { dart: 36, most: 90, pause: [0.10, 0.55], dart_mm: [4, 13] }, step: { lift: 1.0, time: [0.030, 0.075], slack: 1.05, deep: 3.8 }, turn: { speed: 210, most: 34, gap: [0.08, 0.42] },
    jump: { crouch: 0.45, reach: 4.6, up: 34, low: 1.05, back: 0.7, dip: 1.5, settle: 0.30 }, raise: { up: 4.4, out: 0.9, ahead: -0.6 }, palps: { hz: 2.3, deg: 11 }, tail: { thread: 29 },
    jaws: { up: 13, apart: 12, fold: [-0.42, 0.05, -0.31], open: [-0.06, -0.93, 0.36] },               // (the fang's way when it lies folded, and open: her left one)
    // where the feet are in the air, beside the body (out, up from the ground she would stand on, ahead)
    air: { 1: [2.3, 3.9, 6.9], 2: [5.2, 3.2, 3.6], 3: [5.4, 2.6, -2.8], 4: [2.6, 1.7, -9.3] }, gather: { 1: [0.96, 0.96], 2: [0.92, 0.95], 3: [0.86, 0.80], 4: [0.86, 0.80] },
};

export function jumperLife({ bones, group }, { record = {}, seed = 7, programme = null } = {}) {
    const mm = record.mm ?? 0.05, N = {}, K = record.jumper || {};
    for (const k of new Set([...Object.keys(DEFAULT), ...Object.keys(K)])) { const d = DEFAULT[k], g = K[k]; N[k] = d && typeof d === 'object' && !Array.isArray(d) && g ? { ...d, ...g } : g ?? d; }
    const get = (n) => bones.get(n);
    // ------------------------------------------------------------------------------------------------ the rest stance, read from the bones
    const bound = (b) => (b.userData.bound ??= new THREE.Matrix4().compose(b.position, b.quaternion, b.scale)), rest = {};
    const world = (b) => { const m = new THREE.Matrix4(); for (let x = b; x && x.isBone; x = x.parent) m.premultiply(bound(x)); return m; };
    bones.forEach((b, n) => { const p = V(), q = new THREE.Quaternion(), s = V(); world(b).decompose(p, q, s); rest[n] = { b, p: p.divideScalar(mm), q, lp: V().setFromMatrixPosition(bound(b)), lq: new THREE.Quaternion().setFromRotationMatrix(bound(b)) }; });
    const B0 = rest.body.p.clone(), Q0 = rest.body.q.clone();
    const endOf = (joint, sock, far) => { let o = null; get(joint).traverse((x) => { if (x.name === sock) o = x; }); const r = rest[joint]; return o ? o.position.clone().applyQuaternion(r.q).divideScalar(mm).add(r.p) : V(far, 0, 0).applyQuaternion(r.q).add(r.p); };
    const legs = LEGS.map((k) => {
        const J = LINKS.map((n) => `${n}_${k}`), side = k[2] === 'L' ? 1 : -1, P = J.map((n) => rest[n].p.clone()), E = endOf(`tarsus_${k}`, `socket_claw_${k}`, 1), C = P[2], pts = [...P.slice(2), E];
        const L = pts.slice(1).map((p, i) => p.distanceTo(pts[i])), dir = pts.slice(1).map((p, i) => p.clone().sub(pts[i]).normalize()), n = dir[0].clone().cross(pts[3].clone().sub(pts[1])).normalize(), ex = E.clone().sub(C).normalize(), ey = n.clone().cross(ex).normalize();
        const ang = dir.map((d) => Math.atan2(d.dot(ey), d.dot(ex))), bend = ang.slice(1).map((a, i) => wrap(a - ang[i]));
        // how far the foot is for every share of the bends: 0 straight .. 2.3 folded
        // up to her rest stance all joints bend by the same factor; beyond it the knee is nearly closed and the lower joints curl in
        const way = Math.sign(bend[0]) || 1, curl = [0.45, 0.95, 0.90, 0.30].map((c) => c * way), at = (f) => bend.map((b, j) => (f <= 1 ? b * f : b + (f - 1) * curl[j]));
        const T = []; for (let i = 0; i <= 92; i++) { const f = i * 0.025; let a = 0, x = L[0], y = 0; at(f).forEach((b, j) => { a += b; x += L[j + 1] * Math.cos(a); y += L[j + 1] * Math.sin(a); }); const d = Math.hypot(x, y); if (i > 40 && d > T.at(-1)[1] - 0.002) break; T.push([f, d, Math.atan2(y, x)]); }
        const frame = (x) => { const z = n.clone().addScaledVector(x, -n.dot(x)).normalize(); return new THREE.Matrix4().makeBasis(x, z.clone().cross(x), z); };
        const back = J.slice(2).map((j, i) => new THREE.Quaternion().setFromRotationMatrix(frame(dir[i])).invert().multiply(rest[j].q));          // link frame -> the bone's own turn
        return { k, kind: Number(k[0]), side, J, P, C, E, L, bend, bends: at, T, n, ex, ey, back, hip: P[0], home: E.clone(), far: T[0][1] };
    });
    const byName = Object.fromEntries(legs.map((l) => [l.k, l]));
    const palps = ['L', 'R'].map((s) => ({ s, side: s === 'L' ? 1 : -1, J: ['femur', 'patella', 'tibia', 'tarsus'].map((n) => `palp_${n}_${s}`) }));
    let ground = null; const gy = (x, z) => (ground ? ground(x, z) : 0), nigh = (x, z, y0) => { const y = gy(x, z); return Math.abs(y - y0) < N.step.deep ? y : y0; };          // (nigh: the ground if it is within her reach)
    const w1 = wander(seed, 1), w2 = wander(seed, 2), w3 = wander(seed, 3), w4 = wander(seed, 4);

    // ------------------------------------------------------------------------------------------------ the acts -> the body's way: a row every DT
    const F = { x: 0, z: 1, a: 2, h: 3, p: 4, y: 5, tail: 6, raise: 7, clean: 8, air: 9, low: 10, slope: 11, bite: 12 }, NF = 13;
    let track = new Float64Array(NF * 4096), len = 0, list = [], marks = [], cur = null, r = dice(seed), jumps = [], ended = 0, steps = null;
    const st = new Float64Array(NF), h01 = (a, b) => { const x = Math.sin(a * 127.1 + b * 311.7 + seed * 17.3) * 43758.5453; return x - Math.floor(x); };          // (the feet have a chance of their own: the acts must not depend on how far the feet are worked out)
    let first = 0, forget = 0;                                                   // (the row track begins with; how many seconds are kept behind her when she lives on and on: 0 all)
    const keep = () => {
        if (forget && len - first > 2 * forget / DT) { const n = Math.round(forget / DT); track.copyWithin(0, (len - first - n) * NF, (len - first) * NF); first = len - n; if (steps) for (const l of legs) { const D = steps[l.k].done; if (D.length > 60) D.splice(0, D.length - 40); } if (jumps.length > 8) jumps.splice(0, jumps.length - 4); if (marks.length > 60) marks.splice(0, marks.length - 30); }
        if ((len - first + 1) * NF > track.length) { const b = new Float64Array(track.length * 2); b.set(track); track = b; } track.set(st, (len - first) * NF); len++;
    };
    const near = (x, to, tau) => x + (to - x) * (1 - Math.exp(-DT / tau));
    function begin(act, t) {
        const c = { act, t0: t, kind: Object.keys(act)[0], x: st[F.x], z: st[F.z], a: st[F.a] };
        if (act.walk) {
            const q = act.walk, to = q.way ?? (q.to ? [q.to] : [[st[F.x] + Math.sin(st[F.a]) * (q.ahead ?? 20), st[F.z] + Math.cos(st[F.a]) * (q.ahead ?? 20)]]);
            c.way = [[st[F.x], st[F.z]], ...to]; c.s = 0; c.v = 0; c.dart = null; c.wait = 0; c.speed = Math.min(q.speed ?? N.speed.dart, N.speed.most); c.pace = q.pace ?? 1;
            c.at = []; let L = 0; c.way.forEach((p, i) => { if (i) L += Math.hypot(p[0] - c.way[i - 1][0], p[1] - c.way[i - 1][1]); c.at.push(L); }); c.len = L;
        } else if (act.turn != null || act.face) { c.to = act.face ? c.a + wrap(Math.atan2(act.face[0] - c.x, act.face[1] - c.z) - c.a) : c.a + act.turn * RAD; const all = Math.abs(c.to - c.a) / RAD, n = Math.max(1, Math.ceil(all / N.turn.most)); let u = 0; c.jerks = []; const share = Array.from({ length: n }, () => 0.7 + 0.6 * r()), sum = share.reduce((p, q) => p + q, 0); let at = 0; for (const s of share) { const f = s / sum, T = Math.max(0.05, all * f / N.turn.speed + 0.04); c.jerks.push([u, T, at, f]); u += T + mix(...N.turn.gap, r() ** 1.5); at += f; } c.end = u; }
        else if (act.jump) {
            const q = act.jump, to = q.to ?? [c.x + Math.sin(c.a) * (q.ahead ?? 40), c.z + Math.cos(c.a) * (q.ahead ?? 40)], D = Math.hypot(to[0] - c.x, to[1] - c.z), y0 = st[F.y], y1 = q.y ?? gy(to[0], to[1]), up = Math.max(q.up ?? N.jump.up, Math.atan2(y1 - y0, D) / RAD + 12) * RAD;
            const lx = N.jump.reach * Math.cos(up), ly = N.jump.reach * Math.sin(up), X = Math.max(2, D - lx), Y = y1 - y0 - ly * 0.35;                    // (she leaves the ground when her hind legs are straight)
            const v2 = G9 * X * X / (2 * Math.cos(up) ** 2 * Math.max(0.5, X * Math.tan(up) - Y)), v = Math.sqrt(v2), push = 2 * N.jump.reach / v, fly = X / (v * Math.cos(up));
            Object.assign(c, { to, D, y0, y1, up, v, push, fly, lx, ly, dir: Math.atan2(to[0] - c.x, to[1] - c.z), t1: t + N.jump.crouch, t2: t + N.jump.crouch + push, t3: t + N.jump.crouch + push + fly });
            jumps.push({ from: [c.x, y0, c.z], to: [to[0], y1, to[1]], heading: c.dir / RAD, t0: c.t1, t1: c.t3, off: c.t2, v });
        }
        cur = c; marks.push(t);
    }
    function wayAt(c, s) { let i = 1; while (i < c.at.length - 1 && s > c.at[i]) i++; const a = c.way[i - 1], b = c.way[i], l = c.at[i] - c.at[i - 1] || 1, f = clamp((s - c.at[i - 1]) / l); return [mix(a[0], b[0], f), mix(a[1], b[1], f), Math.atan2(b[0] - a[0], b[1] - a[1])]; }
    function step(t) {
        const c = cur, k = c?.kind, act = c?.act, u = t - (c?.t0 ?? 0); let done = false, raise = 0, clean = 0, low = 0, tail = 0, p = 0, h = 0, bite = 0; st[F.air] = 0;
        if (k === 'walk') {
            // a dart, a stop, the next dart; the head swings a little before the body goes
            if (!c.dart) { if (u >= c.wait) { const left = c.len - c.s, d = Math.min(left, mix(...N.speed.dart_mm, r()) * c.pace); c.dart = { t0: t, d: left - d < 2 ? left : d, s0: c.s }; c.dart.T = Math.max(0.10, c.dart.d / c.speed * 1.5); } }
            if (c.dart) { const q = (t - c.dart.t0) / c.dart.T; c.s = c.dart.s0 + c.dart.d * s5(q); if (q >= 1) { c.dart = null; c.wait = u + mix(...N.speed.pause, r() ** 1.6) / c.pace; if (c.s >= c.len - 0.05) done = true; } }
            const [x, z, a] = wayAt(c, c.s); st[F.x] = x; st[F.z] = z; if (c.len > 0.5) { const [, , b] = wayAt(c, Math.min(c.len, c.s + 5)); st[F.a] = near(st[F.a], st[F.a] + wrap(b - st[F.a]), 0.075); }
        } else if (k === 'turn' || k === 'face') { let f = 0; for (const [t0, T, at, s] of c.jerks) if (u >= t0) f = at + s * s5((u - t0) / T); st[F.a] = mix(c.a, c.to, f); if (u > c.end) done = true;
        } else if (k === 'raise') { raise = sm(u / 0.16) * sm((act.raise - u) / 0.22); p = 5 * raise; if (u >= act.raise) done = true;
        } else if (k === 'crouch') { low = sm(u / 0.25) * sm((act.crouch - u) / 0.15 + 0.4); if (u >= act.crouch) done = true;
        } else if (k === 'thread') { const q = u / 0.75; tail = sm(q * 3) * sm((1 - q) * 3.2); low = 0.35 * tail; if (q >= 1) done = true;
        } else if (k === 'bite') { const q = u / act.bite; bite = sm(q * 4) * sm((1 - q) * 5); p = 4 * bite; if (q >= 1) done = true;
        } else if (k === 'clean') { clean = sm(u / 0.2) * sm((act.clean - u) / 0.2); if (u >= act.clean) done = true;
        } else if (k === 'jump') {
            const cs = Math.sin(c.dir), cc = Math.cos(c.dir); let fwd, y = c.y0;
            st[F.a] = near(st[F.a], st[F.a] + wrap(c.dir - st[F.a]), 0.05);
            if (t < c.t1) { const q = sm(u / N.jump.crouch); fwd = -N.jump.back * q; low = q; p = 7 * q; st[F.low] = low; }
            else if (t < c.t2) { const q = (t - c.t1) / c.push, e = q * q; fwd = mix(-N.jump.back, c.lx, e); y = c.y0 + c.ly * e; p = mix(7, c.up / RAD * 0.62, q); st[F.low] = 1 - e; st[F.air] = 0.001 + 0.2 * q; }
            else if (t < c.t3) { const f = t - c.t2, q = f / c.fly; fwd = c.lx + c.v * Math.cos(c.up) * f; y = c.y0 + c.ly + c.v * Math.sin(c.up) * f - 0.5 * G9 * f * f; p = mix(c.up / RAD * 0.62, -7, s5(q * 0.95)); st[F.air] = 0.2 + 0.8 * q; st[F.low] = 0; }
            else { const f = t - c.t3, q = f / N.jump.settle; fwd = c.D - 0.4 * Math.exp(-q * 5) * Math.cos(q * 9); y = c.y1; h = -N.jump.dip * Math.exp(-q * 4.2) * Math.sin(Math.min(1, q * 6) * Math.PI / 2) * Math.cos(q * 7) + N.jump.reach * Math.sin(c.up) * 0.65 * Math.exp(-q * 14) * (1 - sm(q * 5)); p = -7 * Math.exp(-q * 7); if (q >= 1.25) done = true; }
            st[F.x] = c.x + cs * fwd; st[F.z] = c.z + cc * fwd; st[F.y] = y; st[F.h] = h; st[F.p] = p;
        } else if (k === 'until') { if (t >= act.until) done = true;
        } else if (u >= (act?.stand ?? 1e9)) done = true;
        if (k !== 'jump') { st[F.h] = near(st[F.h], h, 0.05); st[F.p] = near(st[F.p], p, 0.06); st[F.y] = near(st[F.y], gy(st[F.x], st[F.z]), 0.05); st[F.low] = near(st[F.low], low, 0.05); }
        if (st[F.air] < 0.01) { const sx = Math.sin(st[F.a]) * 3.2, sz = Math.cos(st[F.a]) * 3.2; st[F.slope] = near(st[F.slope], clamp(Math.atan2(nigh(st[F.x] + sx, st[F.z] + sz, st[F.y]) - nigh(st[F.x] - sx, st[F.z] - sz, st[F.y]), 6.4) / RAD, -40, 40), 0.07); }          // (she lies along the ground)
        st[F.tail] = near(st[F.tail], tail, 0.04); st[F.raise] = near(st[F.raise], raise, 0.03); st[F.clean] = near(st[F.clean], clean, 0.05); st[F.bite] = near(st[F.bite], bite, 0.03);
        return done;
    }
    const AHEAD = 0.6;                                                           // (the feet are planned this far behind the body's way)
    function runTo(t) { while ((len - 1) * DT < t) { const now = (len - 1) * DT; if (!cur && !list.length && more) list = more(); if (!cur && list.length) begin(list.shift(), now); const done = cur ? step(now + DT) : step(now + DT); keep(); if (done) { cur = null; if (!list.length) ended = now + DT; } } }
    const R = new Float64Array(NF);
    function row(t, out = R) { runTo(t); const x = clamp(t / DT, first, len - 1.0001), i = Math.floor(x), f = x - i, j = (i - first) * NF; for (let k = 0; k < NF; k++) out[k] = mix(track[j + k], track[j + NF + k], f); return out; }

    // ------------------------------------------------------------------------------------------------ the body's place at a moment, and a place beside it
    const E_ = new THREE.Euler(), q1 = new THREE.Quaternion();
    function body(t, o = {}) {
        const q = row(t), low = q[F.low], lowY = -N.jump.low * low, br = 0.045 * Math.sin(TAU * 0.55 * t + seed);
        o.x = q[F.x]; o.z = q[F.z]; o.y = q[F.y] + q[F.h] + lowY + br; o.a = q[F.a]; o.p = q[F.p] + q[F.slope]; o.floor = q[F.y];
        o.Q = (o.Q ?? new THREE.Quaternion()).setFromEuler(E_.set(-o.p * RAD, 0, 0)).premultiply(q1.setFromAxisAngle(V(0, 1, 0), q[F.a])); o.raise = q[F.raise]; o.clean = q[F.clean]; o.tail = q[F.tail]; o.air = q[F.air]; o.low = low; o.bite = q[F.bite]; return o;
    }
    // a point given at rest (feet on 0, body at B0) -> where it is now: it turns about the body's middle
    const put = (o, p, out = V()) => out.copy(p).sub(B0).applyQuaternion(o.Q).add(V(o.x, o.y + B0.y, o.z));
    const homeAt = (l, t, lead = 0) => { const q = row(t, new Float64Array(NF)), g = N.gather[l.kind], w = q[F.low], kx = mix(1, g[0], w), kz = mix(1, g[1], w), hx = l.home.x * kx, hz = l.home.z * kz + lead, c = Math.cos(q[F.a]), s = Math.sin(q[F.a]), x = q[F.x] + hx * c + hz * s, z = q[F.z] - hx * s + hz * c, y0 = q[F.y];
        // no ground there (a leaf's edge): the foot comes in toward her till it finds the rim; nowhere: it hangs and feels
        const dx = x - q[F.x], dz = z - q[F.z]; for (let f = 1; f > 0.40; f -= 0.06) for (const w of f === 1 ? [0] : RIM) { const cw = Math.cos(w), sw = Math.sin(w), X = q[F.x] + f * (dx * cw + dz * sw), Z = q[F.z] + f * (dz * cw - dx * sw), y = gy(X, Z); if (Math.abs(y - y0) < N.step.deep) return [X, y, Z]; } return [x, y0 - 0.8, z]; };
    // ------------------------------------------------------------------------------------------------ the feet: a list of steps a leg, worked out along the way
    function feetTo(t) {
        if (!steps) { steps = {}; for (const l of legs) { const p = homeAt(l, 0); steps[l.k] = { done: [{ t0: -1, t1: -0.5, a: p, b: p, lift: 0 }], stand: p }; } steps.t = 0; steps.wait = 0; }
        while (steps.t < t) {
            const now = steps.t; runTo(now + AHEAD);
            const J = jumps.find((j) => now >= j.t0 - 0.001 && now < j.t1), up = (k) => { const q = steps[k].done.at(-1); return now < q.t1; };
            if (J && !J.taken) {                                                 // off the ground, all eight, and down again where she lands
                J.taken = true;
                for (const l of legs) { const last = steps[l.k].done.at(-1), b = homeAt(l, J.t1 + 0.12), lead = { 1: 0.0, 2: 0.006, 3: 0.012, 4: 0.016 }[l.kind], off = l.kind === 1 ? J.t0 - 0.10 : J.t0 + { 2: 0.2, 3: 0.5, 4: 0.72 }[l.kind] * (J.off - J.t0); steps[l.k].done.push({ t0: Math.max(off, last.t0 + 0.001), t1: J.t1 + lead, a: steps[l.k].stand, b, air: true, off: J.off, t9: J.t1 }); steps[l.k].stand = b; }
            }
            if (!J) {
                const soon = jumps.find((j) => j.t0 > now), upto = (x) => (soon ? Math.min(x, soon.t0 - 0.002) : x);                     // (before a leap no foot looks farther ahead than to the push)
                const v = row(upto(now + 0.05), new Float64Array(NF)), v0 = row(now, new Float64Array(NF)), speed = Math.hypot(v[F.x] - v0[F.x], v[F.z] - v0[F.z]) / 0.05 + Math.abs(wrap(v[F.a] - v0[F.a])) / 0.05 * 5, T = clamp(1.8 / Math.max(speed, 1), ...N.step.time);
                const slack = speed > 3 ? N.step.slack : 0.55, err = [];
                for (const l of legs) { if (up(l.k)) continue; const q = homeAt(l, upto(now + T), l.kind === 1 ? 0.8 * clamp(speed / 25) : 0), s = steps[l.k].stand, d = Math.hypot(q[0] - s[0], q[2] - s[2]); if (d > slack) err.push([d - (steps[l.k].done.at(-1).t1 > now - 0.02 ? 1 : 0), l]); }
                err.sort((a, b) => b[0] - a[0]);
                for (const [, l] of err) {
                    if (NEXT[l.k].some((k) => up(k)) || LEGS.filter((k) => up(k)).length >= 4) continue;
                    // down where it will be wanted in the middle of its next stand
                    const go = clamp(Math.hypot(v[F.x] - v0[F.x], v[F.z] - v0[F.z]) / 0.05 / 25), b = homeAt(l, upto(now + T + clamp(1.6 / Math.max(speed, 6), 0, 0.12)), go * { 1: 1.5, 2: 0.7, 3: 0.2, 4: -0.4 }[l.kind]); steps[l.k].n = (steps[l.k].n ?? 0) + 1; steps[l.k].done.push({ t0: now, t1: now + T * (0.9 + 0.2 * h01(LEGS.indexOf(l.k), steps[l.k].n)), a: steps[l.k].stand, b, lift: N.step.lift * (l.kind === 1 ? 1.35 : 1) }); steps[l.k].stand = b;
                }
            }
            steps.t = now + DT;
        }
    }
    const pv = V();
    function foot(l, t, o) {
        const D = steps[l.k].done; let i = D.length - 1; while (i > 0 && t < D[i].t0) i--; const s = D[i]; if (t >= s.t1) return pv.set(...s.b);
        const u = (t - s.t0) / (s.t1 - s.t0);
        if (!s.air) { const e = s5(u); return pv.set(mix(s.a[0], s.b[0], e), mix(s.a[1], s.b[1], e) + s.lift * 4 * u * (1 - u) * (1 - 0.35 * u), mix(s.a[2], s.b[2], e)); }
        const A = N.air[l.kind], p = put(o, V(A[0] * l.side, A[1], A[2])), to = s5((t - s.t0) / (l.kind === 4 ? 0.022 : 0.034)), dn = s5((t - (s.t9 - 0.034)) / (s.t1 - s.t9 + 0.034)); p.set(mix(s.a[0], p.x, to), mix(s.a[1], p.y, to), mix(s.a[2], p.z, to)); return pv.set(mix(p.x, s.b[0], dn), mix(p.y, s.b[1], dn), mix(p.z, s.b[2], dn));
    }

    // ------------------------------------------------------------------------------------------------ into the joints
    const wq = {}, inv = new THREE.Quaternion(), M4 = new THREE.Matrix4(), root = get('root'), X = V(), Y = V(), Z = V(), C = V(), n_ = V(), O = {}, Qt = new THREE.Quaternion();
    const setWorld = (name, q, pq) => { rest[name].b.quaternion.copy(inv.copy(pq).invert().multiply(q)); wq[name] = q.clone(); return wq[name]; };
    const turnBy = (name, ax, ay, az, pq) => setWorld(name, new THREE.Quaternion().setFromEuler(E_.set(ax * RAD, ay * RAD, az * RAD, 'YXZ')).multiply(rest[name].q.clone().premultiply(Q0.clone().invert())).premultiply(wq.body.clone()), pq);
    function leg(l, tip, o) {
        // the hip goes a third of the way with the leg
        const a0 = Math.atan2(l.home.x - l.hip.x, l.home.z - l.hip.z), loc = tip.clone().sub(V(o.x, o.y + B0.y, o.z)).applyQuaternion(inv.copy(o.Q).invert()).add(B0), a1 = Math.atan2(loc.x - l.hip.x, loc.z - l.hip.z), yaw = clamp(wrap(a1 - a0) * 0.34, -0.30, 0.30);
        Qt.setFromAxisAngle(V(0, 1, 0), yaw); const cx = l.C.clone().sub(l.hip).applyQuaternion(Qt).add(l.hip); put(o, cx, C);
        const hipQ = o.Q.clone().multiply(Qt), pq = setWorld(l.J[0], hipQ.clone().multiply(rest[l.J[0]].q), wq.body); let up = setWorld(l.J[1], hipQ.clone().multiply(rest[l.J[1]].q), pq);
        X.copy(tip).sub(C); const d = X.length(); X.divideScalar(d || 1);
        // the leg's plane: the rest one carried over by the least turn, the knee kept up
        const x0 = l.ex.clone().applyQuaternion(hipQ), y0 = l.ey.clone().applyQuaternion(hipQ).applyQuaternion(Qt.setFromUnitVectors(x0, X)), high = V(0, 1, 0).applyQuaternion(o.Q); high.addScaledVector(X, -high.dot(X)); const s0 = Math.sign(l.ey.y) || 1;
        Y.copy(y0).addScaledVector(high, 0.45 * s0).normalize(); Y.addScaledVector(X, -Y.dot(X)).normalize(); n_.crossVectors(X, Y).normalize();
        const T = l.T; let i = 0; if (d >= T[0][1]) i = 0; else { let lo = 0, hi = T.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (T[m][1] >= d) lo = m; else hi = m; } i = lo; }
        const g = d >= T[0][1] ? 0 : clamp((T[i][1] - d) / Math.max(T[i][1] - T[i + 1][1], 1e-6)), f = mix(T[i][0], T[i + 1][0], g), phi = mix(T[i][2], T[i + 1][2], g); let a = -phi;
        const bd = l.bends(f); for (let j = 0; j < 5; j++) { if (j) a += bd[j - 1]; const x = X.clone().multiplyScalar(Math.cos(a)).addScaledVector(Y, Math.sin(a)), y = n_.clone().cross(x); up = setWorld(l.J[j + 2], new THREE.Quaternion().setFromRotationMatrix(M4.makeBasis(x, y, n_)).multiply(l.back[j]), up); }
        return d - l.far;
    }
    let most = 0, held = null, jaws = null, more = null;
    function pose(t) {
        runTo(t + AHEAD); feetTo(t + 0.001); const o = body(t, O);
        if (held) { o.x = 0; o.z = 0; o.y = held.up ?? 0; o.a = 0; o.p = held.pitch ?? 0; o.Q.setFromEuler(E_.set(-o.p * RAD, 0, 0)); o.low = o.air = o.raise = o.clean = o.tail = 0; }
        root.position.set(o.x * mm, 0, o.z * mm); root.quaternion.identity();
        const bq = o.Q.clone().multiply(Q0); wq.root = new THREE.Quaternion(); rest.body.b.position.set(0, (o.y + B0.y) * mm, 0).add(V(B0.x, 0, B0.z).applyQuaternion(o.Q).multiplyScalar(mm)); setWorld('body', bq, wq.root);
        // the tail follows the turns a little late, dips to fix a thread, bobs while she stands
        let o1 = 0; for (let i = 1; i <= 6; i++) o1 += wrap(row(Math.max(0, t - 0.045 * i), new Float64Array(NF))[F.a] - o.a) * [0.30, 0.26, 0.19, 0.13, 0.08, 0.04][i - 1]; const lag = clamp(o1, -0.6, 0.6) / RAD * 0.85, bob = 1.1 * w1(t, 0.33) + (o.air > 0.01 ? 7 * Math.sin(o.air * 3) : 0);
        const wy = held?.waist?.[0] ?? 0, wp = held?.waist?.[1] ?? 0, pd = turnBy('pedicel', -(o.tail * N.tail.thread * 0.45 + bob * 0.4 - o.p * 0.25) + wp * 0.5, lag * 0.5 + wy * 0.5, 0, wq.body); turnBy('opisthosoma', -(o.tail * N.tail.thread + bob - o.p * 0.45) + wp, lag + wy, 0, pd);
        for (const s of ['pm', 'pl_0']) for (const e of ['L', 'R']) { const n = `spinneret_${s}_${e}`; if (rest[n]) rest[n].b.quaternion.copy(rest[n].lq).multiply(Qt.setFromEuler(E_.set(0, 0, (4 * w2(t * 1.7 + (e === 'L' ? 0 : 0.4), 0.7) + 14 * o.tail) * RAD))); }
        // legs: where each foot is, the first pair raised when she threatens or feels ahead
        most = -99;
        for (const l of legs) {
            const f = held?.feet?.[l.k] ? V(...held.feet[l.k]) : foot(l, t, o).clone();
            if (l.kind === 1 && o.raise > 0.002) { const w = o.raise, q = N.raise, u = put(o, V(l.home.x * q.out + 0.5 * l.side * w3(t, 0.9), q.up * (1 + 0.12 * Math.sin(TAU * 1.9 * t + l.side)), l.home.z + q.ahead)); f.lerp(u, w); }
            l.now = [f.x, f.y, f.z]; most = Math.max(most, leg(l, f, o));
        }
        const wide = jaws ?? o.bite;                                             // (how far she opens her jaws: the palps swing up and aside to clear them)
        // the palps: they tap ahead by turns, faster while she walks; and wipe down over the eyes
        for (const p of palps) {
            const ph = p.side > 0 ? 0 : Math.PI, burst = sm(w4(t * 0.9 + p.side, 0.45) * 1.6 + 0.55), tap = N.palps.deg * burst * Math.sin(TAU * N.palps.hz * t + ph), cl = o.clean, wipe = Math.sin(TAU * 1.35 * t + ph) * 0.5 + 0.5;
            const [fe, pa, ti, ta] = p.J; let q = wq.body; for (const c of ['coxa', 'trochanter']) { const n = `palp_${c}_${p.s}`; q = setWorld(n, o.Q.clone().multiply(rest[n].q), q); }
            const bend = (n, ax, ay, pq) => setWorld(n, o.Q.clone().multiply(new THREE.Quaternion().setFromEuler(E_.set(ax * RAD, ay * RAD, 0, 'YXZ'))).multiply(rest[n].q), pq);
            const x0 = -tap * 0.55 - cl * (46 + 20 * wipe) - 24 * wide, y0 = -p.side * (cl * 26 + 2.5 * w3(t, 0.6)) + p.side * 34 * wide; q = bend(fe, x0, y0, q); q = bend(pa, x0 - tap * 0.35 - cl * 34 * (0.4 + wipe * 0.6), y0 * 1.05, q); q = bend(ti, x0 - tap * 0.5 - cl * 42 * (0.3 + wipe * 0.7), y0 * 1.1, q); bend(ta, x0 - tap * 0.6 - cl * 48 * (0.2 + wipe * 0.8), y0 * 1.15, q);
        }
        // the jaws give a little; when she bites (or jaws(0..1)) they swing up and apart, and the fangs unfold from under them
        const J = N.jaws;
        for (const e of ['L', 'R']) {
            const s = e === 'L' ? 1 : -1, n = `chelicera_${e}`, f = `fang_${e}`, turn = new THREE.Quaternion().setFromEuler(E_.set((1.2 * w2(t, 0.4) - J.up * wide) * RAD, 0, s * (0.8 + 0.8 * w1(t + s, 0.3) + J.apart * wide) * RAD)), q = setWorld(n, o.Q.clone().multiply(turn).multiply(rest[n].q), wq.body);
            if (rest[f]) { const a = V(J.fold[0] * s, J.fold[1], J.fold[2]).normalize(), b = V(J.open[0] * s, J.open[1], J.open[2]).normalize(), u = new THREE.Quaternion().slerp(Qt.setFromUnitVectors(a, b), clamp(wide * 1.15)); setWorld(f, o.Q.clone().multiply(turn).multiply(u).multiply(rest[f].q), q); }
        }
        return o;
    }
    // where the tubes behind the great eyes look: still for a while, then a jerk
    function gaze(t) { const k = Math.floor(t * 1.35 + 0.3 * Math.sin(t * 0.7)), h = (n) => { const x = Math.sin(n * 127.1 + seed * 31.7) * 43758.5453; return x - Math.floor(x); }, f = s5((t * 1.35 + 0.3 * Math.sin(t * 0.7) - k) / 0.12), at = (n) => [(h(n) - 0.5) * 1.5, (h(n + 0.37) - 0.5) * 0.9], a = at(k - 1), b = at(k), x = mix(a[0], b[0], f), y = mix(a[1], b[1], f); return [x, y, x * 0.9 + 0.12 * w2(t, 0.8), y]; }
    const life = {
        land(f) { ground = f || null; steps = null; return life; },
        programme(acts) { const a = acts.map((q) => ({ ...q })), q = a[0]?.at ? a.shift() : {}; list = a; marks = []; jumps = []; cur = null; ended = 0; len = 0; first = 0; forget = 0; more = null; steps = null; r = dice(seed); st.fill(0); st[F.x] = (q.at ?? [0, 0])[0]; st[F.z] = (q.at ?? [0, 0])[1]; st[F.a] = (q.heading ?? 0) * RAD; st[F.y] = gy(st[F.x], st[F.z]); keep(); return life; },
        do(act, t) { const k = Math.max(1, Math.ceil(t / DT) + 1); runTo((k - 1) * DT); if (k < len && k > first) { len = k; st.set(track.subarray((k - 1 - first) * NF, (k - first) * NF)); marks = marks.filter((m) => m <= t); jumps = jumps.filter((j) => j.t0 <= t); if (steps) { for (const l of legs) { const D = steps[l.k].done; while (D.length > 1 && D.at(-1).t0 > t) D.pop(); steps[l.k].stand = D.at(-1).b; } steps.t = Math.min(steps.t, t); } } cur = null; list = Array.isArray(act) ? act.map((q) => ({ ...q })) : [{ ...act }]; },
        update(t) { pose(Math.max(0, t)); }, gaze,
        /** a stance held still: { feet: { '1_L': [x, y, z], ... }, up, pitch, waist: [yaw, pitch] }; null: she lives on */
        hold(h) { held = h; return life; },
        /** she lives by herself round a place: looks about, darts here and there, cleans her palps, leaps now and then; { at: [x, z], radius: mm, leaps: share } */
        roam({ at = [0, 0], radius = 70, leaps = 0.10 } = {}) {
            const q = dice(seed + 91); life.programme([{ at, heading: 360 * q() }, { stand: 0.5 }]); forget = 12;
            more = () => {                                                        // the next few acts from wherever she is now; { do } comes between, then she goes on
                let x = st[F.x], z = st[F.z]; const out = [], spot = (a, b) => { for (let i = 0; i < 12; i++) { const w = TAU * q(), d = mix(a, b, q()), X = x + Math.sin(w) * d, Z = z + Math.cos(w) * d; if (Math.hypot(X - at[0], Z - at[1]) < radius && Math.abs(gy(X, Z) - gy(x, z)) < 25) return [X, Z]; } return at; };
                for (let i = 0; i < 8; i++) { const k = q(); out.push({ stand: 0.4 + 3.2 * q() * q() }); if (k < 0.50) { const p = spot(8, 34); out.push({ face: p }, { walk: { to: p } }); [x, z] = p; } else if (k < 0.50 + leaps) { const p = spot(24, 46); out.push({ face: p }, { raise: 0.7 }, { crouch: 0.4 }, { thread: 1 }, { jump: { to: p } }); [x, z] = p; } else if (k < 0.85) out.push({ face: spot(20, 60) }); else if (k < 0.94) out.push({ clean: 1.4 + 2.4 * q() }); else out.push({ raise: 0.9 }); }
                return out;
            };
            return life;
        },
        /** her jaws held open, 0..1; null: as she lives */
        jaws(v) { jaws = v ?? null; return life; },
        where(t) { const o = body(Math.max(0, t), {}); return { x: o.x, y: o.y + B0.y, z: o.z, heading: o.a / RAD, floor: o.floor, air: o.air }; },
        foot: (k, t) => { feetTo(t + 0.001); const p = foot(byName[k], t, body(t, {})); return [p.x, p.y, p.z]; },
        asked: (k) => byName[k].now, silk() { const n = get('opisthosoma'); let q = null; n.traverse((x) => { if (x.name === 'socket_fx_silk') q = x; }); return q ? q.getWorldPosition(V()) : null; },
        get stretched() { return most; }, get jumps() { return jumps.map((j) => ({ ...j })); }, get marks() { return marks.slice(); }, get ended() { return ended; }, legs, record: N,
    };
    life.programme(programme ?? [{ at: [0, 0], heading: 0 }, { stand: 1e9 }]);
    return life;
}

/** for bestiary.js: her life as a creature's motion */
export function jumperMotion(bones, seed, group, sp, opts = {}) {
    const record = sp.motionRecord || {}, life = jumperLife({ bones, group }, { record, seed: opts.seed ?? seed ?? 7, programme: opts.programme }); let last = 0, U = null; if (!opts.programme && opts.auto !== false) life.roam(typeof opts.roam === 'object' ? opts.roam : {});
    const size = () => (group.scale.x || 1) * (record.mm ?? 0.05), local = (x, z) => { group.updateMatrix(); const p = new THREE.Vector3(x, 0, z).applyMatrix4(group.matrix.clone().invert()).divideScalar(record.mm ?? 0.05); return [p.x, p.z]; };
    return {
        case: 'jumper', life, probe: (t) => life.where(t), motion(t) { last = t; life.update(t); if (U?.gaze) { const g = life.gaze(t); U.gaze.value.set(g[0], g[1], g[2], g[3]); } },
        controls: { speed(v) { life.do(v > 0 ? { walk: { ahead: 4000, speed: v / size() } } : { stand: 1e9 }, last); }, turn(d) { life.do({ turn: d }, last); }, walkTo(x, z, o = {}) { life.do({ walk: { to: local(x, z), speed: o.speed ? o.speed / size() : undefined } }, last); }, moving: () => false },
        extend(api, uniforms) { U = uniforms?.jumper ?? null; combsEdgeOn(group); api.life = life; api.jump = (x, z, o = {}) => { const [a, b] = local(x, z); life.do([{ face: [a, b] }, { thread: 1 }, { jump: { to: [a, b], ...o } }], last); }; api.look = (x, z) => life.do({ face: local(x, z) }, last); },
    };
}

/** A COMB OF HAIRS SEEN ALONG ITS OWN SHEET shows no hairs, only a grey smear (its picture squeezed to nothing): such a sheet goes, softly, before it lies edge on. For the cards that wear the insects' bristles (runtime/insect_shell.js); single hairs, which turn to the eye by themselves, stay */
function combsEdgeOn(group) {
    group.traverse((o) => {
        const m = o.material; if (!m?.colorNode || !/_bristles$/.test(m.name || '') || m.userData.edgeOn) return; m.userData.edgeOn = true;
        const { Fn, attribute, varying, vec4, float, fract, screenCoordinate, positionViewDirection } = THREE, face = THREE.normalViewGeometry ?? THREE.normalView, was = m.colorNode, comb = varying(attribute('tangent', 'vec4').w.abs().lessThan(1e-7).select(float(1.0), float(0.0)));
        m.colorNode = Fn(() => { const g = face.dot(positionViewDirection).abs(), n = fract(fract(screenCoordinate.x.mul(0.06711056).add(screenCoordinate.y.mul(0.00583715))).mul(52.9829189)); comb.greaterThan(0.5).and(g.lessThan(n.mul(0.14).add(0.10))).discard(); return vec4(was); })();
        m.needsUpdate = true;
    });
}
