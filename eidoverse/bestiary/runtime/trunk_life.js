// trunk_life.js: WHAT AN ELEPHANT'S TRUNK, HIS EARS AND THE CUSHIONS OF HIS FEET DO, on top of quadruped.js (which walks him). Read when the motion table carries `nose`.
//
// THE TRUNK is a heavy hose hung on the head: sixteen pieces, each a damped pendulum of its own direction (forward and aside, against straight down in the frame of the way he goes). Its muscles pull it toward a wanted bend (a
// stance: a few rows [joint, fold, side], degrees a joint, + fold curls forward and up); it hears how far the piece above has strayed, and how the head it hangs on is shaken. So the end comes after the root, it swings with the
// steps and goes on when he stops, and nothing is drawn as a wave. Worked out on a grid of 60 steps a second, the last seconds kept, as quadruped.js does with its hanging wool: a picture reached by a jump is the picture
// reached step by step (to a thousandth of a millimetre: a jump begins some seconds before, he has forgotten the rest).
// THE EARS: a slow flap now and then (the root leads, the hem and the lower lobe come after), a little give at every step, wide open when he is told to.
//          And it lies ON him: when the foreleg goes forward the shoulder comes out under it, and it opens just as far as that takes (Z.touch: places on neck, shoulder, arm; places on the ear's back).
// THE CUSHION: spreads under his weight and draws in when the foot leaves the ground.
// LOOSE SKIN: what hangs on belly, breast, throat, thighs and arms comes after (Z.skin): weights on soft springs that the legs pull along and every footfall shakes; their joints are shifted, never turned.
// THE TWO FINGERS at the trunk's end open and close (Z.fingers), by themselves while he feels about.
//
//   c.animal.trunk('sniff', { in: 1.2 })     hang | probe | sniff | reach | raise_ | drink (its end in his mouth) ... (nose.poses), or rows of your own, or { rows, grip, floor, short }: how far the fingers are shut (0 .. 1),
//                                            how near the ground its end may come and how far it draws itself together
//   c.animal.ears('spread', { in: .5 })      rest | spread | half | back, or degrees
import { hash01 } from './locomotion.js';

const THREE = globalThis.THREE;
const V3 = THREE.Vector3, Q = THREE.Quaternion, R = Math.PI / 180, TAU = 2 * Math.PI, ZAX = new V3(0, 0, 1);
const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), mix = (a, b, t) => a + (b - a) * t;
const ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const smoother = (x) => { x = clamp(x, 0, 1); return x * x * x * (x * (6 * x - 15) + 10); };

// K the skeleton of quadruped.js (get, set, local), rec the motion table, x: { seed, lists, carriageAt(t), heading() }
export function trunkLife(K, rec, x) {
    const Z = rec.nose, seed = x.seed, HZ = 60, SUB = Z.sub ?? 3, names = Z.joints.filter((n) => K.has(n)), N = names.length;
    const rest = names.map((n) => K.get(n).p0.clone());                           // (the joints at rest, then the trunk's end)
    rest.push(new V3(...Z.tip));
    const len = [], dir0 = [];
    for (let i = 0; i < N; i++) { const d = rest[i + 1].clone().sub(rest[i]); len.push(d.length() * (Z.short ?? 1)); dir0.push(d.normalize()); }
    const gap = rest.slice(0, N).map((p, i) => (i ? p.clone().sub(rest[i - 1]) : null));                      // (a trunk draws itself together, Z.short: every joint nearer to the one above)
    const head = K.get(names[0]).parent, headJ = K.list[head], off0 = rest[0].clone().sub(headJ.p0);
    const LEFT = new V3(1, 0, 0);
    // a frame from a direction and a left hand
    const frame = (t, l) => { const a = l.clone().addScaledVector(t, -l.dot(t)).normalize(); return new Q().setFromRotationMatrix(new THREE.Matrix4().makeBasis(t, new V3().crossVectors(a, t), a)); };
    const F0 = dir0.map((d) => frame(d, LEFT).invert());
    // the slope of every piece at rest, against straight down (+ forward)
    const down0 = dir0.map((d) => Math.atan2(d.z, -d.y));
    const rows = (r) => Array.from({ length: N }, (_, i) => { let k = 0; while (k + 2 < r.length && r[k + 1][0] <= i) k++; const a = r[k], b = r[Math.min(k + 1, r.length - 1)], u = b[0] > a[0] ? clamp((i - a[0]) / (b[0] - a[0]), 0, 1) : 0; return [mix(a[1], b[1], u), mix(a[2] ?? 0, b[2] ?? 0, u)]; });
    const poses = Object.fromEntries(Object.entries(Z.poses).map(([n, r]) => [n, rows(r)]));
    const poseOf = (v) => (typeof v === 'string' ? poses[v] || poses.hang : typeof v.rows === 'string' ? poses[v.rows] || poses.hang : rows(v.rows ?? v));
    // (what a named stance says besides its bend stands in nose.says.<name>, not among the bends: an older copy of this file reads the same table)
    const says = (v, k) => (typeof v === 'string' ? Z.says?.[v]?.[k] : v?.[k] ?? (typeof v?.rows === 'string' ? Z.says?.[v.rows]?.[k] : null));
    const told = [];                                                              // [{ t, v, d }]
    // drifting numbers that never repeat, -1..1
    const slow = (k, hz) => { const p = [0, 1, 2].map((i) => TAU * hash01(k * 31 + i, seed)); return (t) => 0.5 * Math.sin(TAU * hz * t + p[0]) + 0.32 * Math.sin(TAU * hz * 0.618 * t + p[1]) + 0.18 * Math.sin(TAU * hz * 1.483 * t + p[2]); };
    const wF = [slow(1, 0.13), slow(2, 0.17), slow(3, 0.11)], wS = [slow(4, 0.10), slow(5, 0.15), slow(6, 0.21)];
    // now and then he feels for something beside his way: which side, how long
    const looks = [];
    const lookAt = (t) => {
        const L = Z.feel;
        if (!L) return null;
        while (!looks.length || looks.at(-1).t + looks.at(-1).d < t + 1) { const k = looks.length, a = k ? looks.at(-1).t + looks.at(-1).d : 0; looks.push({ t: a + mix(L.every[0], L.every[1], hash01(900 + k, seed)), d: mix(L.for[0], L.for[1], hash01(950 + k, seed)), s: hash01(980 + k, seed) < 0.5 ? -1 : 1, p: L.poses[Math.floor(hash01(990 + k, seed) * L.poses.length) % L.poses.length] }); }
        for (const q of looks) if (t >= q.t && t <= q.t + q.d) return { ...q, w: ss(q.t, q.t + 0.9, t) * (1 - ss(q.t + q.d - 1.1, q.t + q.d, t)) };
        return null;
    };
    // THE STANCE HE IS IN (animal.pose) may say how trunk and ears are carried: rec.poses.<name>: { trunk: 'doze', fan: 'spread' or degrees, flap: how much of the flapping is left }; what he is told besides goes before it,
    // and told 'hang' or 'rest' he is back to it. A number or a list of rows mixed over the stances he has gone through
    const carried = (t, of, blend) => { let v = of(null); for (const e of x.lists.pose || []) { if (e.t > t) break; const w = smoother((t - e.t) / Math.max(e.d, 1e-3)); if (w > 0) v = blend(v, of(rec.poses?.[e.v]), w); } return v; };
    const rowsMix = (a, b, k) => a.map((r, i) => [mix(r[0], b[i][0], k), mix(r[1], b[i][1], k)]);
    const slack = (t) => carried(t, (q) => (q?.trunk ? 0 : 1), mix);            // (1: nothing said, he may feel about)
    // what goes with a stance of the trunk besides its bend (grip, floor, short, work), mixed as the bends are
    const tale = (t, k, d) => {
        const base = carried(t, (q) => says(q?.trunk ?? 'hang', k) ?? d, mix);
        let a = base, own = 0;
        for (const e of told) { if (e.t > t) break; const w = smoother((t - e.t) / Math.max(e.d, 1e-3)); a = mix(a, e.v === 'hang' ? base : says(e.v, k) ?? d, w); own = mix(own, e.v === 'hang' ? 0 : 1, w); }
        const L = lookAt(t), w = L ? L.w * (1 - own) * slack(t) : 0;
        return w > 0 ? mix(a, says(L.p, k) ?? d, w) : a;
    };
    const wanted = (t) => {
        const base = carried(t, (q) => poses[q?.trunk] || poses.hang, rowsMix);
        let p = base, own = 0;
        for (const e of told) { if (e.t > t) break; const k = smoother((t - e.t) / Math.max(e.d, 1e-3)), b = e.v === 'hang' ? base : poseOf(e.v); p = rowsMix(p, b, k); own = mix(own, e.v === 'hang' ? 0 : 1, k); }
        const L = lookAt(t), w = L ? L.w * (1 - own) * slack(t) : 0;
        if (w > 0) { const b = poseOf(L.p); p = p.map((r, i) => [mix(r[0], b[i][0], w), mix(r[1], b[i][1] * L.s, w)]); }
        const C = x.carriageAt(t), g = Z.sway ?? [0, 0], S = Z.swing;
        // (with every step a wave runs down it, the end a good while after the root: Z.swing.side once a cycle, .fore twice, [degrees at the end, when, how much later at the end]; all of a piece it hangs like a rod)
        const wave = (q, k, u) => (q ? q[0] * C.om * Math.sin(TAU * (k * C.c - q[1] - q[2] * u)) * ss(0.02, 0.72, u) : 0);
        // summed from the root down: the wanted direction of every piece
        let f = 0, s = 0;
        return p.map((r, i) => {
            const u = i / (N - 1), low = ss(0.25, 0.9, u), a = Z.wander ?? 1;
            f += (r[0] + a * (0.5 * wF[0](t) * (1 - low) + 1.2 * wF[1](t) * low + 1.6 * wF[2](t) * ss(0.7, 1, u))) * R;
            s += (r[1] + a * (0.5 * wS[0](t) + 0.8 * wS[1](t) * low + 1.0 * wS[2](t) * ss(0.7, 1, u)) + g[0] * C.om * Math.sin(TAU * (C.c - g[1])) * (0.4 + 0.6 * low)) * R;
            return [down0[i] + f + wave(S?.fore, 2, u) * R, s + wave(S?.side, 1, u) * R];
        });
    };

    // ---------------------------------------------------------------- the pendulums
    const kept = [], quick = [], heads = [];                                       // step by step: the directions (N x 2), how fast they change, the head's place and turn
    const HZs = Z.hz ?? [1.5, 0.62, 0.85], hz = names.map((_, i) => { const u = i / (N - 1); return u < 0.5 ? mix(HZs[0], HZs[1], ss(0, 0.5, u)) : mix(HZs[1], HZs[2], ss(0.5, 1, u)); });
    const DAMP = Z.damp ?? 0.42, HEAR = Z.hear ?? 0.62, LONG = Z.long ?? 1.25, TAKE = Z.take ?? 0.8;
    const share = names.map((_, i) => mix(1, Z.follow ?? 0.22, ss(0, 0.45, i / (N - 1))));   // how much of the head's own nodding and turning a piece goes with
    const headNow = () => { const j = K.list[head]; return { D: j.D.clone(), p0: off0.clone().applyQuaternion(j.D).add(j.p), th: x.heading() }; };
    // the head's own pitch (+ the trunk's root goes forward) and lean (+ to his left) against how it stands at rest
    const nodOf = (H) => { const v = new V3(0, -1, 0).applyQuaternion(H.D).applyAxisAngle(new V3(0, 1, 0), -H.th); return [Math.atan2(v.z, -v.y), Math.atan2(v.x, -v.y)]; };
    const goal = (tt, H) => { const [a, b] = nodOf(H); return wanted(tt).map(([f, s], i) => [f + share[i] * a, s + share[i] * b]); };
    // LOOSE SKIN. Each row of Z.skin is a joint that hangs on another one, high in the flesh, and holds a share of what that one holds: a weight on a soft spring beside its place, [to his left, up, ahead] in metres.
    //   pull: [[joint, share ahead, share up], ...]   the skin between two legs goes with both: where these joints have gone against their place at rest (a row for the left side says _L, the right one takes _R)
    //   take: how much it stays behind when its place is shaken; plumb x long: how far it hangs back to the plumb when he leans; hz: how fast it swings by itself (a number or three), damp: how soon it rests
    //   thump: { f: [aside, up, ahead], h: [...] } millimetres: what a fore foot, a hind foot that comes down sets swinging (aside: toward that foot); own: only the foot of its own side
    //   breath: [aside, up, ahead] millimetres; most: never farther than so much (metres)
    const three = (v, d) => (Array.isArray(v) ? v : [0, 0, 0].fill(v ?? d));
    const SK = (Z.skin || []).filter((h) => K.has(h.joint)).map((h) => {
        const sd = h.joint.endsWith('_R') ? -1 : 1, j = K.get(h.joint);
        return { ...h, j, up: K.list[j.parent], sd, hz: three(h.hz, 2.2), pull: (h.pull || []).map(([n, a, u]) => [K.get(sd < 0 && n.endsWith('_L') ? n.slice(0, -1) + 'R' : n), a, u ?? 0]).filter((q) => q[0]), q: [], v: [], p: [] };
    });
    // KEPT ARE THE LAST SECONDS ONLY, in a ring, and who is asked for a moment far ahead, or for one no longer kept, begins `settles` steps before it and not at his birth: as with the hanging wool (quadruped.js, WHAT HANGS BEHIND). A chain of sixteen rings longer than one
    // pendulum: more time than its slowest piece alone would need. kn: the step that comes next, ka: the one this run began with (0: his birth), kz: the last one it has reached
    const settles = Math.ceil(16 * HZ / (TAU * Math.min(DAMP * Math.min(...hz), ...SK.map((h) => (h.damp ?? 0.22) * Math.min(...h.hz))))), RING = 2 ** Math.ceil(Math.log2(settles + 5 * HZ)) - 1;
    let kn = 0, ka = 0, kz = 0;
    const _c = new V3(), _d = new V3();
    // the feet that came down in the step before t: [fore or hind, side], and how hard: by the pace
    const landed = (t) => {
        const a = x.carriageAt(Math.max(0, t - 1 / HZ)), b = x.carriageAt(t), out = [], hard = b.om * clamp(0.2 + 0.8 * b.v / (rec.walkSpeed ?? 1), 0, 2.2);
        if (b.c > a.c && hard > 0.02) for (const L of ['FL', 'FR', 'HL', 'HR']) if (Math.floor(b.c - b.g1.td[L]) > Math.floor(a.c - b.g1.td[L])) out.push([L[0].toLowerCase(), L[1] === 'L' ? 1 : -1, hard]);
        return out;
    };
    function shake(k, th) {
        const c = Math.cos(th), s = Math.sin(th), dt = 1 / HZ, lim = (w, m) => m * Math.tanh(w / m), down = k > ka ? landed(k / HZ) : [], k0 = k & RING, k1 = (k - 1) & RING;
        for (const h of SK) {
            const u = h.up, p = h.j.off.clone().applyQuaternion(u.D).add(u.p), g = [0, 0, 0];
            h.p[k0] = p;
            for (const [a, z, y] of h.pull) { _c.copy(a.p0).sub(u.p0).applyQuaternion(u.D).add(u.p).sub(a.p).negate(); g[0] += (h.side ?? 0) * z * (_c.x * c - _c.z * s); g[1] += y * _c.y; g[2] += z * (_c.x * s + _c.z * c); }
            _d.set(0, -1, 0).applyQuaternion(u.D); const L = (h.plumb ?? 0.4) * (h.long ?? 0.6);
            g[0] -= L * (_d.x * c - _d.z * s); g[2] -= L * (_d.x * s + _d.z * c);
            if (k === ka) { h.q[k0] = g; h.v[k0] = [0, 0, 0]; continue; }
            const a = h.p[k1], z = h.p[Math.max(ka, k - 2) & RING], A = _c.copy(p).add(z).addScaledVector(a, -2).multiplyScalar(k > ka + 1 ? HZ * HZ : 0), T = h.take ?? 0.8;
            const push = [lim(A.x * c - A.z * s, 12) * T, lim(A.y, 12) * T, lim(A.x * s + A.z * c, 12) * T], q = h.q[k1].slice(), v = h.v[k1].slice();
            for (let d = 0; d < 3; d++) { const w = TAU * h.hz[d]; v[d] += (w * w * (g[d] - q[d]) - 2 * (h.damp ?? 0.22) * w * v[d] - push[d]) * dt; q[d] += v[d] * dt; }
            if (h.thump) for (const [f, sd, hard] of down) if (h.thump[f] && (!h.own || sd === h.sd)) h.thump[f].forEach((m, d) => { v[d] += 1e-3 * m * TAU * h.hz[d] * hard * (d ? 1 : sd); });
            h.q[k0] = q; h.v[k0] = v;
        }
    }
    function upTo(t, solve) {
        const n = Math.ceil(t * HZ) + 1, h = 1 / (HZ * SUB), i0 = Math.max(0, Math.floor(t * HZ)), old = kz - RING;
        if (n - kn > settles + 4 * HZ || i0 < Math.max(old, ka && ka + settles) || (kn <= n && kn > ka && kn - 2 < old)) kn = ka = kz = Math.max(0, n - 2 - settles - HZ);
        for (; kn <= n; kn++) {
            const k = kn, k0 = k & RING, k1 = (k - 1) & RING, tt = k / HZ;
            solve(tt);
            const H = headNow(), G = goal(tt, H);
            if (SK.length) shake(k, H.th);
            heads[k0] = H;
            if (k === ka) { kept[k0] = Float64Array.from(G.flat()); quick[k0] = new Float64Array(2 * N); continue; }
            const q = kept[k1].slice(), v = quick[k1].slice(), a = heads[k1].p0, z = heads[Math.max(ka, k - 2) & RING].p0;
            // how the head shakes it: forward and to his left
            const A = H.p0.clone().add(z).addScaledVector(a, -2).multiplyScalar(k > ka + 1 ? HZ * HZ : 0), c = Math.cos(H.th), s = Math.sin(H.th), lim = (w) => 5 * Math.tanh(w / 5);
            const push = [lim(A.x * s + A.z * c), lim(A.x * c - A.z * s)], P0 = heads[k1].G || G;
            for (let m = 1; m <= SUB; m++) {
                const u = m / SUB;
                for (let i = 0; i < N; i++) {
                    const w = TAU * hz[i];
                    for (let d = 0; d < 2; d++) {
                        const e = 2 * i + d, g = mix(P0[i][d], G[i][d], u), up = i ? q[e - 2] - mix(P0[i - 1][d], G[i - 1][d], u) : 0;       // (how far the piece above has strayed)
                        v[e] += (w * w * (g + HEAR * up - q[e]) - 2 * DAMP * w * v[e] - TAKE * push[d] / LONG * Math.cos(clamp(q[2 * i], -1.2, 1.2)) * (i ? 1 : 0.4)) * h;
                        q[e] += v[e] * h;
                    }
                }
            }
            H.G = G;
            kept[k0] = q; quick[k0] = v;
        }
        kz = Math.max(kz, kn - 1);
    }
    function cut(t) { kn = Math.max(ka, Math.min(kn, Math.max(0, Math.floor(t * HZ)))); }

    // ---------------------------------------------------------------- the ears
    const EAR = { rest: 0, half: 20, spread: Z.earsOpen ?? 44, back: -10, ...(Z.ears || {}) }, FL = Z.flap || { every: [3.5, 8], size: [15, 27], up: 0.55, down: 1.05 };
    // (FL.fan: [share of the bouts, beats at least, at most, up, down]: in the heat he fans himself: several beats one after the other, a second each)
    const flaps = [], FN = FL.fan;
    const flap = (t) => {
        while (!flaps.length || flaps.at(-1).t < t + 1) {
            const k = flaps.length, o = flaps.at(-1), a = k ? o.t + o.n * (o.up + o.down) : 0, fans = FN && hash01(790 + k, seed) < FN[0], r = hash01(730 + k, seed);
            flaps.push({ t: a + mix(FL.every[0], FL.every[1], hash01(700 + k, seed)) * (k ? 1 : 0.5), n: fans ? Math.round(mix(FN[1], FN[2], r)) : r < 0.35 ? 2 : 1, a: mix(FL.size[0], FL.size[1], hash01(760 + k, seed)), up: fans ? FN[3] : FL.up, down: fans ? FN[4] : FL.down, fans });
        }
        let s = 0;
        for (const q of flaps) {
            if (t < q.t) break;
            for (let j = 0; j < q.n; j++) { const u = t - q.t - j * (q.up + (q.fans ? 0.96 : 0.72) * q.down); if (u > 0 && u < q.up + q.down + 1.2) s += q.a * (j && !q.fans ? 0.8 : 1) * (u < q.up ? smoother(u / q.up) : Math.cos(Math.min(1, (u - q.up) / q.down) * Math.PI * 0.5) ** 2 - (q.fans && j < q.n - 1 ? 0 : 0.10) * Math.sin(clamp((u - q.up - q.down * 0.8) / 1.0, 0, 1) * Math.PI)); }
        }
        return s;
    };
    const eD = [slow(11, 0.12), slow(12, 0.14)];
    const open = (t, s) => {
        const base = carried(t, (q) => { const f = q?.fan ?? 'rest'; return typeof f === 'string' ? EAR[f] ?? 0 : f; }, mix);
        let v = base;
        for (const e of x.lists.ears) { if (e.t > t) break; const z = e.v === 'rest' ? base : typeof e.v === 'string' ? EAR[e.v] ?? 0 : typeof e.v === 'number' ? e.v : 0; v += (z - v) * smoother((t - e.t) / Math.max(e.d, 1e-3)); }
        const C = x.carriageAt(t);
        return v + carried(t, (q) => q?.flap ?? 1, mix) * flap(t - 0.05 * s) * (1 - 0.6 * ss(10, 40, v)) + (Z.earsStep ?? 2.0) * C.om * Math.sin(TAU * (2 * C.c - 0.18 - 0.03 * s)) + 2.2 * eD[s](t);
    };

    // ---------------------------------------------------------------- the ear lies on him
    // places of his skin and of the ear's back, each carried by up to three joints; how deep a place of the ear lies in him: the mean of its depths under the planes of the skin's places round it, the near ones counting most (smooth, no jump)
    const T = Z.touch, other = (n) => (n.endsWith('_L') ? n.slice(0, -1) + 'R' : n);
    const places = (list, sd, turned) => list.map((q) => { const m = sd === 'L' ? 1 : -1, w = q.at(-1).map(([n, a]) => [K.get(sd === 'L' ? n : other(n)), a]).filter((v) => v[0]); return { P: new V3(m * q[0], q[1], q[2]), N: turned ? new V3(m * q[3], q[4], q[5]) : null, w, p: new V3(), n: new V3() }; });
    const lies = T ? { L: [places(T.skin, 'L', true), places(T.ear, 'L')], R: [places(T.skin, 'R', true), places(T.ear, 'R')] } : null, _a = new V3();
    const carry = (q) => {
        q.p.set(0, 0, 0); if (q.N) q.n.set(0, 0, 0);
        for (const [j, a] of q.w) { q.p.addScaledVector(_a.copy(q.P).sub(j.p0).applyQuaternion(j.D).add(j.p), a); if (q.N) q.n.addScaledVector(_a.copy(q.N).applyQuaternion(j.D), a); }
        if (q.N) q.n.normalize();
    };
    // Four ways of giving way, degrees each, 0 or more: g[0] the ear's root opens, g[1] the sheet from its first fold outward, g[2] the lower lobe turns outward, g[3] the lobe swings forward (a soft lobe is pushed ahead by the
    // arm). The smallest mixture that keeps every place outside (EASY: how willingly each gives way), found some times over, each time from where the last one led. Worked out on the few places alone: the ear is laid once before
    // and once after
    const EASY = T?.easy ?? [1, 2.5, 4, 6], MOST = T?.most ?? [40, 45, 60, 55], _q = new Q(), _u = new V3(), _v = new V3(), _w = new V3(), _z = new V3();
    const turnOf = (a, b) => { _q.copy(a).multiply(b.clone().invert()); if (_q.w < 0) _q.set(-_q.x, -_q.y, -_q.z, -_q.w); return new V3(_q.x, _q.y, _q.z).normalize(); };
    // the smallest f (each number counted by how EASY it comes) with go . f >= r for every row
    const least = (rows, easy) => {
        const f = easy.map(() => 0);
        for (let q = 0; q < 24; q++) for (const r of rows) { let v = r.r; for (let k = 0; k < f.length; k++) v -= r.go[k] * f[k]; const y = Math.max(0, r.y + v / r.k), b = y - r.y; r.y = y; for (let k = 0; k < f.length; k++) f[k] += b * easy[k] * r.go[k]; }
        return f;
    };
    // J: root, first fold, second fold, lobe, as they hang by themselves; A: the axes of the four ways in the world
    const D_ = [0, 1, 2, 3].map(() => new V3());
    function ride(sd, J_, A) {
        const [S, E] = lies[sd], c = T.clear, h = T.soft, r2 = 2 * T.round * T.round, g = [0, 0, 0, 0], p0 = J_[0].p, p1 = J_[1].p, p3 = J_[3].p;
        for (const s of S) carry(s);
        for (const e of E) {                                                      // each place: the share that goes with the root alone, with the sheet, with the lobe
            e.a ??= new V3(); e.m ??= new V3(); e.l ??= new V3(); e.a.set(0, 0, 0); e.m.set(0, 0, 0); e.l.set(0, 0, 0); e.km = e.kl = e.ka = 0;
            for (const [j, w] of e.w) {
                _a.copy(e.P).sub(j.p0).applyQuaternion(j.D).add(j.p);
                if (j === J_[3]) { e.l.addScaledVector(_a.sub(p3), w); e.kl += w; } else if (j === J_[1] || j === J_[2]) { e.m.addScaledVector(_a.sub(p1), w); e.km += w; } else { e.a.addScaledVector(_a.sub(p0), w); e.ka += w; }
            }
            e.a.addScaledVector(_a.copy(p1).sub(p0), e.km).addScaledVector(_a.copy(p3).sub(p0), e.kl);
        }
        for (let it = 0; it < 9; it++) {                                           // (short steps: what turns by a quarter circle soon moves another way than it did at first)
            const rows = [];
            for (const e of E) {
                // where it is now, and which way each of the four would carry it
                _v.copy(e.m).applyAxisAngle(A[1], g[1] * R); D_[1].crossVectors(A[1], _v);
                _u.copy(e.l).applyAxisAngle(A[2], g[2] * R); D_[2].crossVectors(A[2], _u).applyAxisAngle(A[3], g[3] * R); _u.applyAxisAngle(A[3], g[3] * R); D_[3].crossVectors(A[3], _u);
                _w.copy(e.a).add(_v).add(_u).applyAxisAngle(A[0], g[0] * R); D_[0].crossVectors(A[0], _w);
                for (let k = 1; k < 4; k++) D_[k].applyAxisAngle(A[0], g[0] * R);
                const px = _w.x + p0.x, py = _w.y + p0.y, pz = _w.z + p0.z;
                let W = 0, d = 0, x_ = 0, y_ = 0, z_ = 0;
                for (const s of S) {
                    const x = px - s.p.x, y = py - s.p.y, z = pz - s.p.z, l = x * x + y * y + z * z;
                    if (l > 0.09) continue;
                    const w = Math.exp(-l / r2);
                    W += w; d += w * (x * s.n.x + y * s.n.y + z * s.n.z); x_ += w * s.n.x; y_ += w * s.n.y; z_ += w * s.n.z;
                }
                if (W < 0.02) continue;
                d /= W;
                const u = (c - d) / h, need = u > 30 ? c - d : h * Math.log(1 + Math.exp(u));       // (softly: it begins to give way a little before they meet)
                if (need < 1e-4) continue;
                _z.set(x_, y_, z_).normalize();
                const go = D_.map((v) => v.dot(_z) * R), k = go.reduce((s, v, i) => s + v * v * EASY[i], 0);
                if (k > (T.lever ?? 4e-6)) rows.push({ go, k, r: need + go.reduce((s, v, i) => s + v * g[i], 0), y: 0, e: E.indexOf(e), need });
            }
            if (T.tell) T.tell = rows.map((r) => [r.e, r.need, ...r.go]);
            if (!rows.length) break;
            let far = 0;
            least(rows, EASY).forEach((v, k) => { const w = clamp(g[k] + clamp(v - g[k], -11, 11), 0, MOST[k]); far = Math.max(far, Math.abs(w - g[k])); g[k] = w; });
            if (far < 0.15) break;
        }
        return g;
    }

    // THE TAIL hangs between the hind legs and may lie on them, not in them: as a whole it is turned back or aside at its root by the little that takes. The legs are round columns along their joints (Z.tail.legs: joint, radius)
    const TL = Z.tail ? { js: Z.tail.joints.filter((n) => K.has(n)), legs: ['L', 'R'].map((s) => Z.tail.legs.map(([n, r]) => [K.get(n + '_' + s), r])) } : null;
    // it swings lazily from side to side, a little with every step, and flicks at a fly now and then; its end comes after its root
    const flicks = [], tw = [slow(21, 0.23), slow(22, 0.41)];
    const swing = (t) => {
        const W = Z.tail.swing;
        while (!flicks.length || flicks.at(-1) < t + 1) { const k = flicks.length; flicks.push((k ? flicks.at(-1) : 0) + mix(W.every[0], W.every[1], hash01(1300 + k, seed))); }
        const C = x.carriageAt(t);
        let s = W.lazy * (0.7 * tw[0](t) + 0.4 * tw[1](t)) + W.step * C.om * Math.sin(TAU * (C.c - (W.phase ?? 0.12)));
        flicks.forEach((f, k) => { const u = (t - f) / W.long; if (u > 0 && u < 1) s += W.flick * (hash01(1500 + k, seed) < 0.5 ? -1 : 1) * Math.sin(TAU * (W.beats ?? 1.25) * u) * Math.sin(Math.PI * u) ** (W.beats ? 0.8 : 1.5); });
        return s;
    };
    function tailSwing(t, th) {
        const ax = new V3(Math.sin(th), 0, Math.cos(th));
        // (with every step it swings from one side to the other, its end forty degrees either way, its root hardly: Z.tail.swing.step at the end, .grow the root's share of it, .late seconds a joint)
        const W = Z.tail.swing, m = TL.js.length - 2;
        TL.js.slice(1).forEach((n, i) => { const j = K.get(n), D = new Q().setFromAxisAngle(ax, swing(t - (W.late ?? 0.085) * i) * (W.grow != null ? mix(W.grow, 1, i / m) : ss(-1, 3, i)) * R).multiply(j.D); K.set(n, D); });
    }
    function tailOff(th) {
        const root = K.get(TL.js[0]), last = K.get(TL.js.at(-1)), P = TL.js.slice(2).map((n) => K.get(n).p.clone().sub(root.p)), end = P.at(-1).clone().sub(P.at(-2)).normalize();
        for (const d of Z.tail.beyond) P.push(P[TL.js.length - 3].clone().addScaledVector(end, d));                // (its tip and the tuft)
        // WHERE A LEG IS IN ITS WAY, sideways as it hangs, it is turned back at its root until it lies on the leg's hinder side, and only back. (Turned by the least that takes, back, aside or forward, it leaps: as a leg comes back
        // under it the least changes from one side of the leg to the other, and its end jumps 1.2 metres in one step)
        const S = new V3(Math.cos(th), 0, -Math.sin(th)), F = new V3(Math.sin(th), 0, Math.cos(th)), m = Z.tail.clear;
        let sum = 0;
        for (const p of P) for (const leg of TL.legs) for (let i = 0; i + 1 < leg.length; i++) {
            const [a, ra] = leg[i], [b, rb] = leg[i + 1], f = (a.p.y - p.y - root.p.y) / Math.max(a.p.y - b.p.y, 0.02);
            if (f < 0 || f >= 1) continue;
            const x = p.x + root.p.x - mix(a.p.x, b.p.x, f), z = p.z + root.p.z - mix(a.p.z, b.p.z, f), c = mix(ra, rb, f) + m, aside = Math.abs(x * S.x + z * S.z), w = 1 - ss(0.5, 3.0, aside / c);
            if (w <= 0) continue;
            const q = (x * F.x + z * F.z + c * Math.exp(-0.8 * (aside / c) ** 2)) / 0.03, need = w * (q > 30 ? 0.03 * q : 0.03 * Math.log(1 + Math.exp(q)));                // (how far it has to go back; beside the leg it comes forward again over some width, or it would drop off the leg's edge)
            sum += Math.pow(need / Math.max(-p.y, 0.3), 6);
        }
        const back = Math.min(Math.pow(sum, 1 / 6), 0.9);
        if (back < 1e-3) return;
        const q = new Q().setFromAxisAngle(S, back);
        for (const n_ of TL.js) K.set(n_, q.clone().multiply(K.get(n_).D));
    }
    const gave = { L: [0, 0, 0], R: [0, 0, 0] };                                  // (for the measuring programs)

    // ---------------------------------------------------------------- one moment
    // THE TRUNK SLIDES OFF THE TUSKS (Z.tusks: places along the left one at rest, their radii; Z.round: how thick the trunk is at each joint and at its end): the whole of it is turned at its root, forward or aside, by the little that takes
    const give = names.map((_, i) => ss(0, 3, i + 0.8)), away = Z.tusks ? [1, -1].flatMap((m) => Z.tusks.map((q) => ({ m, o: new V3(m * q[0], q[1], q[2]).sub(headJ.p0), r: q[3], p: new V3() }))) : [];
    function tuskOff(H, A, len) {
        const f = [0, 0], L = new V3(Math.cos(H.th), 0, -Math.sin(H.th)), F = new V3(Math.sin(H.th), 0, Math.cos(H.th)), hp = K.list[head].p, m = Z.clear ?? 0.03, P = Array.from({ length: 2 * N }, () => ({ p: new V3(), r: 0, a: new V3(), b: new V3() })), n = new V3(), X_ = new V3(1, 0, 0).applyQuaternion(H.D);
        for (const q of away) q.p.copy(q.o).applyQuaternion(H.D).add(hp);
        const turned = [new V3(), new V3()];
        for (let it = 0; it < 4; it++) {
            // the middle line with what it has been turned so far, two places a joint; how each place moves when all of it is turned a degree
            const p = H.p0.clone(); turned[0].set(0, 0, 0); turned[1].set(0, 0, 0);
            for (let i = 0; i < N; i++) {
                const a = A[i][0] + f[0] * give[i], s = A[i][1] + f[1] * give[i], d = dirOf(H.th, a, s);
                const da = F.clone().multiplyScalar(Math.cos(a) * Math.cos(s)).add(new V3(0, Math.sin(a) * Math.cos(s), 0)), ds = L.clone().multiplyScalar(Math.cos(s)).addScaledVector(F, -Math.sin(a) * Math.sin(s)).add(new V3(0, Math.cos(a) * Math.sin(s), 0));
                for (let h = 0; h < 2; h++) {
                    p.addScaledVector(d, len[i] / 2); turned[0].addScaledVector(da, give[i] * len[i] / 2); turned[1].addScaledVector(ds, give[i] * len[i] / 2);
                    const q = P[2 * i + h]; q.p.copy(p); q.r = mix(Z.round[i], Z.round[i + 1], (h + 1) / 2); q.a.copy(turned[0]); q.b.copy(turned[1]);
                }
            }
            const rows = [];
            for (const q of P) for (const o of away) {
                // (it hangs between the tusks: at their height each of them is a wall, and the way off it is always toward the middle; under them it may swing as far as it likes)
                n.copy(q.p).sub(o.p);
                const s = n.dot(X_) * -o.m, w = Math.sqrt(Math.max(0, n.lengthSq() - s * s)), c = q.r + o.r + m;
                if (w >= c) continue;
                const u = (Math.sqrt(c * c - w * w) - s) / 0.012, need = u > 30 ? u * 0.012 : u < -12 ? 0 : 0.012 * Math.log(1 + Math.exp(u));
                if (need < 2e-4) continue;
                n.copy(X_).multiplyScalar(-o.m);
                const go = [q.a.dot(n), q.b.dot(n)], k = 0.35 * go[0] * go[0] + go[1] * go[1];
                if (k > 1e-3) rows.push({ go, k, r: need + go[0] * f[0] + go[1] * f[1], y: 0 });
            }
            if (!rows.length) break;
            least(rows, [0.35, 1]).forEach((v, k) => { f[k] = clamp(v, -0.7, 0.7); });
        }
        return f;
    }

    // A BROAD SOLE IN THE AIR (Z.soles: { f, h }: places round the edge of the left fore and hind sole at rest): it turns about its toes, so just after it has left the ground and just before it lies again its front edge or its heel would go into the
    // ground by a hand's thickness. The wrist (the heel) is lifted by what is missing, elbow and shoulder (knee and hip) give for it, the foot keeps its turn. Z.soles.fly: { f, h }: rows [height in metres, when in the flight 1..2, how long]: how high
    // the lowest edge flies: a forefoot skims the ground by three fingers, and goes up once more, toes raised, before it comes down heel first
    const _s = new V3(), LEG = { F: ['humerus', 'radius', 'carpus', 'metacarpus', 'f_digit3_0', 'f_digit3_1'], H: ['femur', 'tibia', 'tarsus', 'metatarsus', 'h_digit3_0', 'h_digit3_1'] };
    // (side: a step aside, as when he turns on the spot, goes flat: it does not go up once more before it lands)
    function clearGround(leg, x, side_ = 0) {
        const sd = leg[1], k = leg[0] === 'F' ? 'f' : 'h', js = LEG[leg[0]].map((q) => K.get(q + '_' + sd)), pad = js[5];
        if (!Z.soles[k] || js.some((j) => !j)) return;
        let low = 9, high = -0.003;
        for (const q of Z.soles[k]) low = Math.min(low, _s.set(sd === 'L' ? q[0] : -q[0], q[1], q[2]).sub(pad.p0).applyQuaternion(pad.D).add(pad.p).y);
        for (const [h, at, w] of Z.soles.fly?.[k] || []) high += (1 - side_) * h * Math.exp(-0.5 * ((x - at) / w) ** 2);
        const d = ss(1, 1.09, x) * (1 - ss(1.80, 2, x)) * 0.004 * Math.log(1 + Math.exp(Math.min(60, (high - low) / 0.004)));                    // (on over the first moments, off over the last: a wrist does not jump)
        if (d < 4e-4) return;
        const S = js[0].p.clone(), E = js[1].p.clone(), W = js[2].p.clone(), W1 = W.clone().setY(W.y + d), a = E.distanceTo(S), b = W.distanceTo(E);
        const r = clamp(W1.distanceTo(S), Math.abs(a - b) + 1e-4, a + b - 1e-4), u = W1.clone().sub(S).normalize(), side = E.clone().sub(S); side.addScaledVector(u, -side.dot(u)).normalize();
        const x_ = (a * a + r * r - b * b) / (2 * r), E1 = S.clone().addScaledVector(u, x_).addScaledVector(side, Math.sqrt(Math.max(0, a * a - x_ * x_))), to = (p, q) => new Q().setFromUnitVectors(p.normalize(), q.normalize());
        const D = js.map((j) => j.D.clone()), sh = js.map((j) => j.shift);
        D[0].premultiply(to(E.clone().sub(S), E1.clone().sub(S))); D[1].premultiply(to(W.clone().sub(E), W1.clone().sub(E1)));
        js.forEach((j, i) => K.set(j.name, D[i], sh[i]));
    }
    const thick = Z.thick ?? 0.05, dirOf = (th, f, s) => new V3(Math.sin(s), -Math.cos(f) * Math.cos(s), Math.sin(f) * Math.cos(s)).applyAxisAngle(new V3(0, 1, 0), th);
    function lay(t, feet) {
        if (kn - ka < 2) return;                                             // (hanging wool is worked out before the trunk: it asks for the animal without one)
        const u = Math.max(0, t * HZ), i0 = Math.min(kn - 2, Math.floor(u)), w = clamp(u - i0, 0, 1), a = kept[i0 & RING], b = kept[(i0 + 1) & RING], H = headNow();
        const A = names.map((_, i) => [mix(a[2 * i], b[2 * i], w), mix(a[2 * i + 1], b[2 * i + 1], w)]);
        if (Z.soles) for (const f_ of feet || []) if (!f_.down) clearGround(f_.leg, f_.x, f_.side || 0);
        // its end does not touch the ground by itself: the trunk's middle bows forward as much as it takes, softly
        const bow = names.map((_, i) => { const q = i / (N - 1); return ss(0.04, 0.24, q) * (1 - ss(0.40, 0.64, q)); });
        const draw = tale(t, 'short', Z.short ?? 1), len_ = draw / (Z.short ?? 1), ln = len.map((l) => l * len_);
        const low = (e) => { let y = H.p0.y, m = 9; for (let i = 0; i < N; i++) { const f = A[i][0] + e * bow[i]; y -= Math.cos(f) * Math.cos(A[i][1]) * ln[i]; if (i > N / 2) m = Math.min(m, y - thick * Math.abs(Math.sin(f))); } return m; };
        const floor = tale(t, 'floor', Z.floor ?? 0.18), l0 = low(0), to = floor + 0.03 * Math.log(1 + Math.exp(Math.min(40, (l0 - floor) / 0.03)));
        let up = 0;
        if (to - l0 > 1e-4) { let lo = 0, hi = 1.4; for (let it = 0; it < 18; it++) { const m = 0.5 * (lo + hi); if (low(m) < to) lo = m; else hi = m; } up = hi; }
        const off = Z.tusks ? tuskOff(H, A.map((a, i) => [a[0] + up * bow[i], a[1]]), ln) : [0, 0];
        let l = LEFT.clone().applyQuaternion(H.D);
        for (let i = 0; i < N; i++) {
            const d = dirOf(H.th, A[i][0] + up * bow[i] + off[0] * give[i], A[i][1] + off[1] * give[i]);
            l.addScaledVector(d, -l.dot(d)).normalize();
            K.set(names[i], frame(d, l).multiply(F0[i]), i && draw !== 1 ? gap[i].clone().multiplyScalar(draw - 1).applyQuaternion(K.get(names[i - 1]).D) : null);
        }
        const own = (n, w) => { const j = K.get(n); if (j) K.set(n, K.list[j.parent].D.clone().multiply(K.local(j, ZAX, w * R))); };
        // the two fingers at its end: grip 0 open .. 1 shut; `work`: how much they open and close by themselves
        const FG = Z.fingers;
        if (FG) { const g = clamp(tale(t, 'grip', FG.rest ?? 0.3) + tale(t, 'work', 0) * (0.7 * Math.sin(TAU * 0.62 * t) + 0.3 * Math.sin(TAU * 1.37 * t + 1)), 0, 1); FG.joints.forEach((n, i) => own(n, mix(FG.open[i], FG.shut[i], g))); }
        // loose skin
        if (SK.length) {
            const c = Math.cos(H.th), s = Math.sin(H.th), br = Math.sin(TAU * (rec.breath ?? 0.2) * t + 1.1);
            for (const h of SK) {
                const a = h.q[i0 & RING], b = h.q[(i0 + 1) & RING], m = h.most ?? 0.25, q = [0, 1, 2].map((d) => m * Math.tanh((mix(a[d], b[d], w) + 1e-3 * br * (h.breath?.[d] ?? 0) * (d ? 1 : h.sd)) / m));
                K.set(h.joint, null, new V3(q[0] * c + q[2] * s, q[1], -q[0] * s + q[2] * c));
            }
        }
        // the ears: the root leads, sheet, hem and lobe come after
        const face = new V3(0, 0, 1).applyQuaternion(H.D), dy = Math.atan2(face.x, face.z) - H.th, yaw = Math.atan2(Math.sin(dy), Math.cos(dy)) / R;
        // (Z.ears null: an animal who wears only the trunk moves his own ears; Z.mouth false: and his own mouth)
        if (Z.ears !== null) ['L', 'R'].forEach((sd, s) => {
            const e0 = K.get('ear_0_' + sd);
            if (!e0) return;
            // (he turns his head to this side: the ear stays with neck and shoulder, so it opens by about as much)
            const aside = (T?.turn ?? 0) * Math.max(0, (sd === 'L' ? 1 : -1) * yaw), o0 = open(t, s) + aside, o1 = open(t - 0.10, s) + aside, o2 = open(t - 0.19, s) + aside, o3 = open(t - 0.27, s) + aside;
            // (hanging loose the sheet goes out from its root and lays itself back over neck and shoulder: Z.ears.curl; opened it stands flat)
            const root = 'ear_0_' + sd, one = 'ear_1_' + sd, two = 'ear_2_' + sd, lobe = 'ear_lobe_' + sd, back = 1 - ss(6, 34, o0), cu = EAR.curl || [0, 0], l0 = clamp(1.05 * (o3 - o0), -34, 40), s0 = 0.55 * (o1 - o0) + 0.10 * o0 + cu[0] * back;
            // (a heavy sheet hangs: when the head nods, the ear does not go with it all the way, or its lower lobe would be carried into the shoulder: Z.ears.plumb, 0 to 1)
            const pl = Z.ears?.plumb ? new Q().setFromAxisAngle(new V3(Math.cos(H.th), 0, -Math.sin(H.th)), Z.ears.plumb * nodOf(H)[0]) : null;
            const rootAt = (a) => { own(root, a); if (pl) K.set(root, pl.clone().multiply(K.get(root).D)); };
            const ear = (a, m, b) => { rootAt(a); own(one, m); own(two, 0.75 * (o2 - o1) + 0.05 * o0 + cu[1] * back); own(lobe, b); };
            let g = [0, 0, 0, 0];
            const J_ = [root, one, two, lobe].map((n) => K.get(n));
            if (lies && J_.every(Boolean)) {
                rootAt(o0 + 1); const r1 = e0.D.clone(); ear(o0, s0 + 1, l0 + 1); const r2 = J_[1].D.clone(), r3 = J_[3].D.clone(); ear(o0, s0, l0);
                const A = [turnOf(r1, e0.D), turnOf(r2, J_[1].D), turnOf(r3, J_[3].D), new V3(-Math.cos(H.th), 0, Math.sin(H.th))];
                g = ride(sd, J_, A);
                if (g.some((v) => v > 0)) {
                    ear(o0 + g[0], s0 + g[1], l0 + g[2]);
                    if (g[3]) K.set(lobe, new Q().setFromAxisAngle(A[3].clone().applyAxisAngle(A[0], g[0] * R), g[3] * R).multiply(J_[3].D));
                }
            } else ear(o0, s0, l0);
            gave[sd] = g;
        });
        // the mouth: as the jaw goes down the pointed lower lip hangs from it, the upper lip draws up under the tusks, the tongue lifts off the floor and works
        const jw = K.get(rec.jaw ?? 'jaw');
        if (Z.mouth !== false && jw && K.has('tongue_0')) {
            const q = K.list[jw.parent].D.clone().invert().multiply(jw.D), a = 2 * Math.acos(clamp(Math.abs(q.w), 0, 1)) / R, k = ss(0, 14, a), w = Math.sin(TAU * 0.31 * t + 0.7);
            // (shut, the lower lip is pressed short behind trunk and tusks; as the jaw drops it swells out a little)
            const out = ss(0, 26, a), way = new V3(0, -0.774, 0.633).multiplyScalar(0.105 * out).add(new V3(0, -0.633, -0.774).multiplyScalar(0.050 * out));
            for (const sd of ['L', 'R']) {
                const n = 'lip_lo_' + sd, j = K.get(n);
                K.set(n, jw.D.clone().multiply(K.local(j, ZAX, 0.26 * a * R)), way.clone().applyQuaternion(jw.D));
                j.b.scale.set(1 + 0.08 * out, 1 + 0.22 * out, 1 + 0.12 * out);                    // (the joint's x runs to the lip's tip, y down from the teeth, z across)
                own('lip_up_' + sd, 0.55 * a);
            }
            own('tongue_0', 0.16 * a + 1.2 * k * w); own('tongue_1', 0.12 * a + 2.0 * k * Math.sin(TAU * 0.31 * t - 0.2)); own('tongue_2', -0.30 * a + 3.0 * k * Math.sin(TAU * 0.31 * t - 1.0));
        }
        // a lifted forefoot turns its sole a little outward
        for (const f_ of feet || []) {
            const w = f_.leg[0] === 'F' && !f_.down ? (Z.turnOut ?? 0) * R * Math.pow(Math.sin(Math.PI * clamp((f_.x - 1) / 0.92, 0, 1)), 1.6) : 0, sd = f_.leg[1];
            if (w > 1e-4) for (const [n, k] of [['metacarpus_', 0.45], ['f_digit3_0_', 0.8], ['f_digit3_1_', 1]]) { const j = K.get(n + sd); if (j) K.set(n + sd, new Q().setFromAxisAngle(new V3(0, 1, 0), (sd === 'L' ? -1 : 1) * w * k).multiply(j.D)); }
        }
        if (TL && TL.js.length > 3) { tailSwing(t, H.th); tailOff(H.th); }
        // the cushions under his weight
        for (const f_ of feet || []) {
            const j = K.get(Z.pads?.[f_.leg]);
            if (!j) continue;
            const w = (Z.spread ?? 0.045) * (f_.down ? f_.load : 0) - (Z.draw ?? 0.02) * (f_.down ? 0 : Math.sin(Math.PI * clamp(f_.x - 1, 0, 1)));
            j.b.scale.set(1 + w, 1 - 1.3 * w, 1 + w);                                // (the joint's x runs to the toes, y up, z across)
        }
    }
    return { gave, upTo, cut, lay, say: (t, v, d) => { while (told.length && told.at(-1).t > t) told.pop(); told.push({ t, v, d }); cut(t); }, names: Object.keys(Z.poses) };
}
