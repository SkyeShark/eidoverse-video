// sprawl.js: HOW A SPRAWLING LIZARD MOVES, from numbers in its own glb (extras.bestiary.motion = { case: 'sprawl', sprawl: {...} }). The way and the orders are locomotion.js's scheduler, the clock that
// plants the feet and the skeleton are quadruped.js's; new here is what a lizard does with them: legs that stand out sideways and swing in a wide arc, a trunk that bends like one standing wave, feet that roll over their toes, a tail
// that trails, a tongue that tastes the air, and stances he goes into and out of (lying in the sun, resting) with his feet stepping there one after another.
//
//   const c = await Bestiary.create({ species: 'komodo_dragon' });
//   c.speed(0.31); c.turn(0.2); c.walkTo(x, z);           // m/s, rad/s. Below .05 he stands; a slow walk, his tail on the ground; from about .55 a high walk; from about 1.35 he runs (2.4 is a good run)
//   c.animal.gait('high');                                  // the high walk at any speed; null: by the speed again
//   c.animal.pose('bask', { in: 3 });                      // stand | bask | rest | raised (hips on the ground, up on his forelegs) | upright (on hind legs and tail); null: up again
//   c.animal.look(yaw, pitch, { in: .6 });                 // degrees from straight ahead: + to his left, + up
//   c.animal.mouth(30); c.animal.bite(); c.animal.lids(1); c.animal.tongue(true | false | 'now' | 'lick');      // the flicking goes on by itself, oftener when he walks: short tastes, now and then a long lick to one side
//   create({ walk: { schedule: [[0, .31, 0]] }, life: { schedule: [[6, { pose: 'bask', in: 3 }], [10, { look: [25, 4] }]] } })      // a film's plan
//   create({ ground: (x, z) => height })                   // uneven ground, in the frame he walks in (x, z as c.controls.pose gives them): every foot stands on it, the trunk leans with it, the tail lies along it
//
// EVERYTHING IS A FUNCTION OF TIME: a picture reached by a jump is the picture reached step by step.
// THE FRAME: x his left, y up, z forward; metres of the file, angles in the tables in degrees. yaw + turns the nose to his left, pitch + lifts it, roll + drops his left side.
//
// THE NUMBERS (sprawl): walkSpeed, turnRate
//   joints     spine, neck, tail: [names from the pelvis on ...]; pelvis, head, jaw, throat, belly (joints of the slack skin), tongue: [three], tines: [left, right point], eye, lids: names without their side
//   breath     breaths a second; ribs: [the spine joint where the ribs begin, the one where they end]: between them he widens by `swell` (a share of his width)
//   legs       f, h: { up, twist, low, lowTwist, end, mid, digit: 'f_digit', blade (fore: the shoulder that slides), ball: [x, y, z] the middle toe's knuckle at rest, the point the foot rolls over, out: how far its toes point outward at rest, home: [x, z] where it stands under him walking }
//   gaits      as quadruped.js (name, up, stride, slow, duty, td, mid, ahead, behind), and: arc { f, h } how far it swings out, roll { f, h } how far the heel comes up, turnOut { f, h }, pivot { f, h } how far the heel turns inward over the standing toes as he pushes,
//              in the air: lift (how far the toes' tips clear the ground), droop, curl, gather: how limp the hand hangs and how close its fingers lie (it is thrown forward open and lands flat),
//              swing { f, h: [as it lands, as it leaves, more in the air] } the turn of elbow or knee about the line shoulder - wrist (0 straight up, + back, - forward), bend (the trunk's wave, degrees from end to end),
//              hips (lower than at rest), pitch, tilt, sway, bob [m, where in the cycle he is highest], head, nose (how much of the bend the neck and the head take back), seek (degrees: his head goes from side to side, searching),
//              low (degrees a neck joint and the head's own: how he carries the nose), tail (degrees a joint),
//              drag { touch, end, root, out } the tail's line: it reaches the ground after this share of its length, its end is carried so high, it leaves the hips and ends at these slopes; stand: the same while he stands
//   tailUnder  how deep the tail's underside lies below each of its joints; slide: how far the shoulder runs along the breastbone; gular: how far the throat goes down as it pumps [at rest, after an effort]
//   poses      { name: { at, turn, spine, neck, head, tail, lid, jaw, look, legs: { fL: { at, turn, swing }, ... } } } the whole stance, solved in the forge (belly, chin and tail truly on the ground); a leg with air: 1 hangs from its shoulder
//              (hang: the wrist's place from it, sideways out, up, forward; loose: the foot hangs from its shank however that is turned); slump: his tail sinks to the ground whichever way his hips lie; kick: his limbs in the air strike out; heave: he is out of breath, his flanks go; sweep: his tail works from side to side (degrees a joint); trail: a tail that is laid down whole: it goes with the hips, its bend to the side arrives later toward the tip, by this share of the time, and its thin end lies on the ground; knead: hands and claws seek a better hold; when, leave: { fL: [a, b], .. } when each foot goes on the way in and out (shares of the time), trunk, back: the same for the trunk;
//              flat: how the belly spreads as he lies [wider, flatter, up]; bag: how the throat's skin hangs [m down, wider, deeper]; calm: how much of his weight the ground carries; sway: how much he rocks
import { gaitScheduler, hash01 } from './locomotion.js';
import { skeletonOf, clockOf, drift } from './quadruped.js';

const THREE = globalThis.THREE;
const V3 = THREE.Vector3, Q = THREE.Quaternion;
const R = Math.PI / 180, TAU = 2 * Math.PI, UP = new V3(0, 1, 0);
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a + (b - a) * t;
const smoother = (x) => { x = clamp(x, 0, 1); return x * x * x * (x * (6 * x - 15) + 10); };
const even = (x, w = 0.12) => { x = clamp(x, 0, 1); const e = (q) => q * q / (2 * w * (1 - w)); return x < w ? e(x) : x > 1 - w ? 1 - e(1 - x) : (x - w / 2) / (1 - w); };       // 0..1 at one speed, its first and last eighth eased
const axis = (x, y, z, deg) => new Q().setFromAxisAngle(new V3(x, y, z), deg * R);
const ypr = (yaw, pitch, roll = 0) => axis(0, 1, 0, yaw).multiply(axis(1, 0, 0, -pitch)).multiply(axis(0, 0, 1, -roll));
const deep = (a, b, k) => (typeof a === 'number' ? mix(a, b, k) : a.map((v, i) => deep(v, b[i], k)));

export function sprawlMotion(bones, seed, group, sp, opts = {}, chains = [], record = null) {
    const root = bones.get('root'), rec = record || sp?.sprawl;
    if (!root || !rec) return null;
    const P = root.parent, K = skeletonOf(bones, P), J = (n) => K.get(n), at0 = (n) => J(n).p0.clone();
    const root0 = { p: J('root').p0.clone(), q: J('root').q0.clone() };
    const path = gaitScheduler(group, root0, [], { duty: 0.7, stride: 1, fMin: 0, fMax: 9, lift: 0, walkSpeed: rec.walkSpeed ?? 0.3, turnRate: rec.turnRate ?? 0.4 }, opts);
    path.setFrameNode(P);
    const ctl = path.controls, JT = rec.joints, GA = rec.gaits;
    const pel0 = at0(JT.pelvis);

    // ------------------------------------------------------------------------------------------------ the legs
    const legs = [];
    for (const [k, sd] of [['h', 'L'], ['f', 'L'], ['h', 'R'], ['f', 'R']]) {
        const T = rec.legs[k], side = sd === 'L' ? 1 : -1, n = (q) => (q ? `${q}_${sd}` : null), hind = k === 'h';
        const L = { i: legs.length, k, key: (hind ? 'H' : 'F') + sd, name: k + sd, side, hind, T, up: n(T.up), tw: n(T.twist), low: n(T.low), lt: n(T.lowTwist), end: n(T.end), mid: n(T.mid), blade: n(T.blade), toes: [] };
        L.a0 = at0(L.up); L.b0 = at0(L.low); L.c0 = at0(L.end);
        L.l1 = L.b0.distanceTo(L.a0); L.l2 = L.c0.distanceTo(L.b0);
        const d1 = L.b0.clone().sub(L.a0).normalize(), d2 = L.c0.clone().sub(L.b0).normalize(), h = new V3().crossVectors(d1, d2).normalize();
        L.r1 = basis(d1, h); L.r2 = basis(d2, h);
        for (let i = 1; i <= 5; i++) {
            const js = [0, 1, 2].map((q) => `${T.digit}${i}_${q}_${sd}`).filter((q) => K.has(q));
            if (js.length < 2) continue;
            const d = at0(js[1]).sub(at0(js[0])).setY(0).normalize();
            L.toes.push({ js, ax: new V3().crossVectors(UP, d).normalize(), az: Math.atan2(d.x, d.z) / R });
        }
        // (how far each toe stands away from the middle one: gathered in the air they come closer; and the middle toe's own three pieces, down to the claw's point)
        for (const T_ of L.toes) T_.fan = clamp(T_.az - L.toes[2].az, -40, 40);
        // (the longest toe says how high a hanging foot must be carried: in front the third, behind the fourth)
        const long = (T) => T.js.slice(1).reduce((s, n, i) => s + at0(n).distanceTo(at0(T.js[i])), 0), tj = L.toes.reduce((a, b) => (long(b) > long(a) ? b : a)).js;
        L.toe3 = [at0(tj[1]).distanceTo(at0(tj[0])), tj[2] ? at0(tj[2]).distanceTo(at0(tj[1])) : 0, T.tip ?? 0.05];
        // the foot seen from the point it rolls over: how far the wrist lies behind it along the toes, beside it, above it
        const ball = new V3(side * T.ball[0], T.ball[1], T.ball[2]), o = side * T.out * R, f = new V3(Math.sin(o), 0, Math.cos(o)), s = new V3(Math.cos(o), 0, -Math.sin(o)), w = L.c0.clone().sub(ball);
        L.by = T.ball[1];
        L.ws = [w.dot(f), w.dot(s), w.y];
        L.home = new V3(side * T.home[0], 0, T.home[1]);
        L.stand = new V3(side * (T.stand?.[0] ?? T.home[0]), 0, T.stand?.[1] ?? T.home[1]);
        legs.push(L);
    }
    const lists = { pose: [], look: [], lids: [], mouth: [], tongue: [] };
    const NONE = legs.map(() => [0, 0]);
    // (window: the clock keeps his last seconds only and finds any other moment again, quadruped.js 3; everything since his birth was a quarter of a gigabyte an hour)
    const clock = clockOf({ way: path.way, integrate: path.integrate, DT: path.DT }, legs, rec, { seed, window: true, passed: (t) => { if (t > 0) flick(t); }, feet: () => NONE });          // (passed: when his tongue came out hangs on how he went then: it is found out before those steps are gone, or his past is worked out twice)
    const add = (ch, t, v, o = {}) => { const a = lists[ch]; while (a.length && a.at(-1).t > t) a.pop(); a.push({ t, v, d: o.in ?? 0.6, ease: o.ease, shift: o.shift, when: o.when, trunk: o.trunk }); };
    const tell = (t, o) => {
        if (o.pose !== undefined) add('pose', t, o.pose, { in: 2.6, ...o });
        if (o.look != null) add('look', t, o.look, o);
        if (o.lids != null) add('lids', t, o.lids, { in: 0.25, ...o });
        if (o.mouth != null) add('mouth', t, o.mouth, { in: 0.35, ...o });
        if (o.tongue != null) add('tongue', t, o.tongue, o);
        if (o.gait !== undefined) clock.force(t, o.gait == null ? null : clock.names.indexOf(o.gait));
    };
    const told = (ch, t) => { let v = 0; for (const e of lists[ch]) { if (e.t > t) break; v += (e.v - v) * smoother((t - e.t) / Math.max(e.d, 1e-3)); } return v; };
    const told2 = (ch, t) => { let a = 0, b = 0; for (const e of lists[ch]) { if (e.t > t) break; const k = smoother((t - e.t) / Math.max(e.d, 1e-3)); a += (e.v[0] - a) * k; b += (e.v[1] - b) * k; } return [a, b]; };
    // how full his lungs are, 0..1: a lizard breathes out and in again in one go and then holds it
    const lungs = (t) => { const x = t * (rec.breath ?? 0.16) + hash01(17, seed), p = x - Math.floor(x); return p < 0.15 ? 1 - ss(0, 0.15, p) : p < 0.42 ? ss(0.15, 0.42, p) : 1; };
    const D_ = Array.from({ length: 6 }, (_, k) => drift(seed, 60 + k, [0.07, 0.05, 0.09, 0.06, 0.11, 0.08][k]));
    const event = (t, key, lo, hi, long) => {                                                      // something that happens at uneven intervals: how far into it he is at t (0..1), or -1
        let te = lo * 0.5 + (hi - lo) * hash01(key, seed);
        for (let k = 0; k < 4096 && te <= t; k++) {
            const d = long * (0.75 + 0.6 * hash01(key * 31 + k, seed));
            if (t < te + d) return { x: (t - te) / d, k, d };
            te += lo + (hi - lo) * hash01(key * 7919 + k, seed);
        }
        return { x: -1, k: 0, d: 1 };
    };

    // when the tongue comes out: a list that grows with the clock (quicker when he walks, seldom when he lies), so that nothing jumps when he starts or stops
    //   (long: seconds of a short taste, lick: of a long one; licks: how many of a hundred are long; out: how far it comes, grow: how much longer it is then; lips: from its first joint, shut away, to the lips; spread: how far its points stand apart)
    const FL = { still: [3, 8], walk: [0.9, 1.9], lying: [7, 18], long: 0.46, lick: 1.25, licks: 0.3, out: 0.115, grow: 0, lips: 0.12, spread: 20, ...(rec.flick || {}) }, flicks = [];
    const lies = (t) => { let c = 0; for (const e of lists.pose) { if (e.t > t) break; c = mix(c, e.v == null || e.v === 'stand' ? 0 : poseOf(e.v)?.calm ?? 1, clamp((t - e.t) / Math.max(e.d, 1e-3), 0, 1)); } return c; };
    const flickOf = (kind, k) => { const h = (q) => hash01(q + k, seed); return { k, kind, d: { taste: FL.long, wave: 1.7 * FL.long, lick: FL.lick }[kind] * (0.85 + 0.35 * h(155)), side: (k % 2 ? 1 : -1) * (h(811) < 0.8 ? 1 : -1), far: kind === 'taste' ? 0.66 + 0.34 * h(463) : 0.88 + 0.12 * h(463), hang: 50 + 36 * h(977) }; };
    function flick(t) {
        while (!flicks.length || flicks.at(-1).next <= t) {
            const k = flicks.length, te = k ? flicks.at(-1).next : 0.3 + 1.2 * hash01(5, seed), h = hash01(7211 + k, seed), f = flickOf(h < FL.licks ? 'lick' : h < FL.licks + 0.3 ? 'wave' : 'taste', k), om = clock.at('om', te), ly = lies(te);
            const gap = [0, 1].map((i) => mix(mix(FL.still[i], FL.walk[i], om), FL.lying[i], ly));
            flicks.push({ ...f, t: te, next: te + f.d + mix(gap[0], gap[1], hash01(39595 + k, seed)) });
        }
        let i = flicks.length - 1;
        while (i > 0 && flicks[i].t > t) i--;
        const f = flicks[i], x = (t - f.t) / f.d;
        return { ...f, x: x >= 0 && x < 1 ? x : -1 };
    }
    // the tongue x (0..1) into a flick, his head looking up by `pitch`: out (a share), side and up (degrees it turns from the head's line, + his left, + up), wide (how far its points stand apart, a share), jaw (degrees his mouth opens for it).
    // The points come first and stand wide; then it hangs straight down. A wave: out and up, down to the ground, in. A lick: down, round to one side, up past the corner of the mouth, and in along the lip
    function tongueAt(e, pitch) {
        const x = e.x;
        if (!(x >= 0)) return { out: 0, side: 0, up: 0, wide: 0, jaw: 0, pitch };
        const hang = -e.hang - pitch, first = 1 - 0.7 * ss(0.10, 0.34, x);
        if (e.kind === 'lick') {
            const round = ss(0.22, 0.50, x);
            return { out: e.far * smoother(x / 0.24) * (1 - smoother((x - 0.76) / 0.24)), side: e.side * (106 * round - 24 * ss(0.62, 0.95, x)), up: mix(hang, 20 + 12 * Math.sin(TAU * 1.3 * x), round), wide: first, jaw: 7 * ss(0.40, 0.62, x) * (1 - ss(0.90, 1, x)), pitch };
        }
        if (e.kind === 'wave') return { out: e.far * smoother(x / 0.28) * (1 - smoother((x - 0.70) / 0.30)), side: e.side * 9 * Math.sin(TAU * x), up: mix(mix(-22 - pitch, 24 - 0.5 * pitch, ss(0.05, 0.38, x)), hang, ss(0.40, 0.70, x)), wide: first, jaw: 0, pitch };
        return { out: e.far * smoother(x / 0.50) * (1 - smoother((x - 0.60) / 0.40)), side: e.side * 7 * Math.sin(Math.PI * x), up: hang + 14 * (1 - ss(0.1, 0.5, x)), wide: first, jaw: 0, pitch };
    }
    // how hard he has gone lately, 0..1: his throat pumps for it (at a slow walk hardly, after a run for a good while)
    const effort = (t) => { let s = 0; for (let i = 0; i < 10; i++) s += clock.at('v', Math.max(0, t - 0.9 * i)) * (1 - i / 12); return clamp(s / 6.25 / 1.1, 0, 1); };
    const cutAt = (t) => { clock.cut(t); while (flicks.length && flicks.at(-1).t > t) flicks.pop(); };

    // ------------------------------------------------------------------------------------------------ the ground under him (opts.ground: height at a place of the frame he walks in; without it everything is level)
    const NS = JT.spine.length, NN = JT.neck.length, NT = JT.tail.length, HF = legs[1].home.z, HH = legs[0].home.z;
    let GY = opts.ground ?? null;
    const FLAT = { y: 0, pitch: 0, roll: 0, q: new Q(), inv: new Q() };
    // a place of his own frame (x his left, z ahead, seen from above) on the ground: its height over the frame's zero
    const gy = (b, x, z) => (GY ? GY(b.x + x * Math.cos(b.th) + z * Math.sin(b.th), b.z - x * Math.sin(b.th) + z * Math.cos(b.th)) : 0);
    // the plane he stands on: its height under his hips' middle, how it rises toward his head and to his right (degrees)
    function lieOf(b) {
        if (!GY) return FLAT;
        const mean = (z) => { let q = 0; for (const x of [-0.24, 0, 0.24]) for (const d of [-0.14, 0, 0.14]) q += gy(b, x, z + d); return q / 9; };
        const F = mean(HF), H = mean(HH);
        let side = 0;
        for (const z of [HH, 0.5 * (HH + HF), HF]) side += gy(b, 0.26, z) - gy(b, -0.26, z);
        const up = (F - H) / (HF - HH), o = { y: H - HH * up, pitch: Math.atan(up) / R, roll: -Math.atan(side / 3 / 0.52) / R };
        o.q = ypr(0, o.pitch, o.roll);
        o.inv = o.q.clone().invert();
        return o;
    }
    // which way the ground leans under a foot, as a turn of the foot
    const leanAt = (b, x, z) => { if (!GY) return null; const e = 0.05; return new Q().setFromUnitVectors(UP, new V3((gy(b, x - e, z) - gy(b, x + e, z)) / (2 * e), 1, (gy(b, x, z - e) - gy(b, x, z + e)) / (2 * e)).normalize()); };

    // ------------------------------------------------------------------------------------------------ the tail's line: from the hips down in one bend to the ground (or to the height it is carried at) and on along it
    const TJ = JT.tail.map(at0), TL = TJ.slice(1).map((p, i) => p.distanceTo(TJ[i])), TR = TL.map((l, i) => TJ[i + 1].clone().sub(TJ[i]).divideScalar(l)), TS = [0];
    TL.forEach((l) => TS.push(TS.at(-1) + l));
    const under = (s) => { const U = rec.tailUnder; let i = 0; while (i < NT - 2 && TS[i + 1] < s) i++; return mix(U[i], U[i + 1], clamp((s - TS[i]) / TL[i], 0, 1)); };
    // each joint's bend up (degrees) for a pelvis `at`, `turn`, and each joint's bend sideways
    function tailLine(at, turn, side, d, b, lie) {
        const P = turn[1] * R, dz = TJ[0].z - pel0.z, y0 = at[1] + (TJ[0].y - pel0.y) * Math.cos(P) + dz * Math.sin(P), T = clamp(d.touch, 0.05, 1) * TS[NT - 1], e = 0.02;
        let gr = () => 0;
        if (GY) {
            // (where each joint stands, seen from above; the ground there, over the plane he stands on)
            let psi = turn[0] * R, x = at[0] + dz * Math.sin(psi), z = at[2] + dz * Math.cos(psi);
            const G = [];
            for (let i = 0; i < NT; i++) {
                G.push(gy(b, x, z) - lie.y - Math.tan(lie.pitch * R) * z + Math.tan(lie.roll * R) * x);
                psi -= side[i] * R;
                if (i < NT - 1) { x -= TL[i] * Math.sin(psi); z -= TL[i] * Math.cos(psi); }
            }
            gr = (s) => { let i = 0; while (i < NT - 2 && TS[i + 1] < s) i++; return mix(G[i], G[i + 1], clamp((s - TS[i]) / TL[i], 0, 1)); };
        }
        const line = (s) => under(s) + gr(s) + d.end + Math.tan(d.out * R) * (s - T), m0 = Math.tan(d.root * R), m1 = (line(T) - line(T - e)) / e, yT = line(T);
        const want = (s) => {
            if (s >= T) return line(Math.min(s, TS[NT - 1]));
            const u = s / T, u2 = u * u, u3 = u2 * u;
            return (2 * u3 - 3 * u2 + 1) * y0 + (u3 - 2 * u2 + u) * T * m0 + (3 * u2 - 2 * u3) * yT + (u3 - u2) * T * m1;
        };
        // (from joint to joint: each aims at the line a little way ahead and bends no more than a tail bends; what one could not do the next ones do: so it lies down also behind a pelvis that stands steep)
        // (its true direction is carried along, or a tail that lies in a bow behind a tilted pelvis would end in the air or in the ground)
        const ups = [], slope = (D, i) => Math.asin(clamp(TR[i].clone().applyQuaternion(D).y, -1, 1)) / R;
        let y = y0, D = ypr(turn[0], turn[1], turn[2]);
        for (let i = 0; i < NT - 1; i++) {
            const reach = Math.min(1.35 * TL[i], TS[NT - 1] - TS[i]), most = i < 7 ? 17 : 11, e = Math.asin(clamp((want(TS[i] + reach) - y) / reach, -0.97, 0.97)) / R;
            D = D.multiply(ypr(-side[i], 0));
            const e0 = slope(D, i), k = Math.max(0.3, slope(D.clone().multiply(ypr(0, -1)), i) - e0), up = clamp((e - e0) / k, -most, most);
            D = D.multiply(ypr(0, -up));
            ups.push(up);
            y += TL[i] * TR[i].clone().applyQuaternion(D).y;
        }
        ups.push(0);
        return ups;
    }

    // ------------------------------------------------------------------------------------------------ the whole stance as plain numbers, in his own frame (the ground under his hips, he looks along z)
    function walking(t) {
        // (w goes from 0 to 1 while he changes from one gait to the next and starts again at 0 with the next change: between that last 1 and that first 0 nothing may be read half way)
        const c = clock.at('c', t), om = clock.at('om', t), w = ss(0, 1, clock.near('w', t + path.DT) < clock.near('w', t) ? clock.near('w', t) : clock.at('w', t)), g0 = GA[clock.near('g0', t)], g1 = GA[clock.near('g', t)], b = clock.body(t);
        const g = (n) => mix(g0[n], g1[n], w), gk = (n, k) => mix(g0[n][k], g1[n][k], w), gs = (k, i) => mix(g0.swing[k][i], g1.swing[k][i], w);
        const tl = mix(g0.td.FL, g1.td.FL, w), th0 = b.th, ah = clock.body(t + 0.6), bh = clock.body(Math.max(0, t - 0.5));
        const turn = (a, q) => Math.atan2(Math.sin(a - q), Math.cos(a - q)) / R, curve = clamp(turn(ah.th, th0), -30, 30), past = clamp(turn(bh.th, th0), -40, 40);
        const W = (late = 0) => Math.cos(TAU * (c - tl - late)) * om, B = g('bend');
        const br = 2 * lungs(t) - 1;
        // (he walks with his nose near the ground, and now and then lifts it to look)
        const lift = ss(0.25, 0.75, D_[2](0.7 * t + 31)), low = [0, 1].map((i) => mix(g0.low[i], g1.low[i], w) * (1 - 0.8 * lift));
        // (searching: his head goes slowly from side to side, never twice alike)
        const look = g('seek') * D_[1](1.3 * t + 9) * om;
        const S = {
            at: [g('sway') * Math.sin(TAU * (c - tl)) * om, pel0.y - g('hips') * (0.55 + 0.45 * om) + gk('bob', 0) * Math.cos(TAU * 2 * (c - gk('bob', 1))) * om, 0],
            // (in a turn the trunk lies along the bend of his way, hips and shoulders both on it: the pelvis turned back by half of what the spine turns in)
            turn: [B / 2 * W() - 0.5 * 0.55 * curve, g('pitch') * (0.5 + 0.5 * om) + 0.25 * br * (1 - om), g('tilt') * Math.cos(TAU * (c - 0.40)) * om],
            spine: JT.spine.map(() => [-B / NS * W() + 0.55 * curve / NS + (1 - om) * 0.5 * D_[0](t), 0.25 - 0.5 * g('pitch') / NS * (0.5 + 0.5 * om)]),
            neck: JT.neck.map(() => [g('head') * B / (2 * NN) * W(0.03) + 0.55 * curve / NN + 0.7 * look / NN + (1 - om) * 1.2 * D_[1](t), low[0] * om + (1 - om) * (1.6 + 0.8 * D_[2](t)) - 0.12 * br]),
            head: [g('nose') * B * W(0.06) + 0.25 * curve + 0.5 * look + (1 - om) * 2.0 * D_[3](t), low[1] * om + 1.2 * Math.cos(TAU * 2 * (c - 0.30)) * om - (1 - om) * (5 + 1.5 * D_[4](t)), -0.5 * g('tilt') * Math.cos(TAU * (c - 0.40)) * om],
            jaw: 0, lid: 0, look: [0, 0], flat: [1, 1, 0], bag: [0, 1, 1], thick: 1, press: [0, 0, 0], slump: 0, kick: 0, heave: 0, sweep: 0, knead: 0, legs: {},
        };
        // ---- the tail swings against the hips, each joint a little later than the one before; how it comes down to the ground is the gait's own line
        const lie = lieOf(b), dg = (n) => mix(rec.stand[n], mix(g0.drag[n], g1.drag[n], w), om), sides = JT.tail.map((_, i) => -g('tail') * (0.35 + 0.9 * i / (NT - 1)) * (i < 3 ? 0.7 : 1) * Math.cos(TAU * (c - tl - 0.06 - 0.030 * i)) * om - past * 1.1 / NT + (1 - om) * 0.7 * D_[5](t - 0.12 * i));
        const ups = tailLine(S.at, S.turn, sides, { touch: dg('touch'), end: dg('end'), root: dg('root'), out: dg('out') }, b, lie);
        S.tail = sides.map((q, i) => [q, ups[i]]);
        const cb = Math.cos(th0), sb = Math.sin(th0), mine = (p) => new V3((p.x - b.x) * cb - (p.z - b.z) * sb, 0, (p.x - b.x) * sb + (p.z - b.z) * cb);       // a place on the ground in his own frame
        const feet = [];
        for (const L of legs) {
            const F = clock.foot(L, t), k = L.k, roll = gk('roll', k), out = gk('turnOut', k), s = clamp(F.x, 0, 1), from = g('rollFrom'), th1 = roll * ss(from, 1.03, 1.0), full = om;                       // (a foot that only steps into place does not roll; the faster he goes the sooner the heel comes up, or it would jump)
            let ball, th, toe, curl = 0, gather = 0, yaw = out, pv, sw, y = 0;
            if (F.down) {
                ball = mine(F.p);
                th = roll * ss(from, 1.03, s) * full; toe = th * 0.96;
                pv = gk('pivot', k) * ss(0.45, 1.0, s) * full;
                sw = mix(gs(k, 0), gs(k, 1), mix(0.5, s, om));
            } else {
                const u = F.u, big = Math.min(1, F.far / 0.30), a = mine(F.p), z = mine(F.to), wave = (p, q, e) => Math.pow(Math.sin(Math.PI * clamp((u - p) / (q - p), 0, 1)), e);
                // (while it flies the body goes on: so much of the way the foot goes at the body's own speed, only eased at both ends, and the rest in one swing; or the leg would be too short behind and before)
                const share = (1 - gk('duty', k)) * full;
                ball = a.lerp(z, share * even(u) + (1 - share) * smoother(Math.pow(u, 0.94)));
                ball.x += L.side * gk('arc', k) * big * (1 - 0.75 * clamp(L.side * curve / 7, 0, 1)) * Math.pow(Math.sin(Math.PI * Math.pow(u, 1.3)), 1.2);       // (first up and forward, then out: a leg stretched far behind him has no length to spare)
                // (the hand comes up on its finger tips, hangs limp while the arm carries it round, is thrown forward open and lands flat)
                const limp = mix(th1, gk('droop', k), big);
                th = (mix(th1, limp, ss(0, 0.36, u)) * (1 - ss(0.36, 0.82, u)) - 11 * wave(0.60, 1, 1.3)) * full;
                toe = (th1 * 0.96 * (1 - ss(0, 0.34, u)) + 9 * wave(0.64, 1, 1)) * full;
                curl = gk('curl', k) * wave(0, 0.78, 1.4) * full;
                gather = gk('gather', k) * wave(0, 0.94, 1.5) * full;
                pv = gk('pivot', k) * (1 - ss(0, 0.45, u)) * full;
                y = drop(L, th, toe, curl) * ss(0, 0.12, u) * (1 - ss(0.70, 1, u)) * full + mix(0.045, gk('lift', k), full) * (0.35 + 0.65 * big) * Math.pow(Math.sin(Math.PI * Math.pow(u, 0.86)), 1.25);
                yaw = out + (L.hind ? 11 : 16) * wave(0, 1, 2);
                sw = mix(gs(k, 0), gs(k, 1), mix(0.5, 1 - ss(0, 1, u), om)) + 1.15 * gs(k, 2) * wave(0, 1, 2) * om;
            }
            // (the foot was planted when he looked where he looked then: its own heading against his now)
            const head_ = Math.atan2(Math.sin(F.th - th0), Math.cos(F.th - th0)) / R;
            S.legs[L.name] = { ball: [ball.x, y, ball.z], yaw: L.side * yaw + head_, pv: L.side * pv, th, toe, curl, gather, swing: sw, air: 0, loose: 0, fly: F.down ? 0 : Math.pow(Math.sin(Math.PI * F.u), 2) };
            feet.push({ name: L.key, down: F.down, x: F.x });
        }
        return [S, { c, om, v: clock.at('v', t), g0, g1, w }, feet, b, lie];
    }
    // how far the middle toe's point hangs below its knuckle when the heel is up by th, the toe bent back up by `toe` and curled
    function drop(L, th, toe, curl) {
        let a = th - toe + 0.3 * curl, s = 0;
        L.toe3.forEach((l, i) => { if (i) a += curl; const q = Math.sin(clamp(a, -60, 90) * R); s += 0.5 * l * (q + Math.sqrt(q * q + 0.05)); });                  // (never negative, and no corner where the toe comes level)
        return s;
    }
    // where the wrist is, seen from the ball of the foot on the ground: its heel lifted by th, turned by yaw
    function over(L, th, yaw) {
        const o = (L.side * L.T.out + yaw) * R, f = new V3(Math.sin(o), 0, Math.cos(o)), s = new V3(Math.cos(o), 0, -Math.sin(o)), [a, b, h] = L.ws, c = Math.cos(th * R), q = Math.sin(th * R);
        const p = f.multiplyScalar(a * c + h * q).addScaledVector(s, b);
        p.y = L.by + h * c - a * q;
        return p;
    }
    // (a stance of the file gives the wrist's place; here every foot is known by the ball it stands on)
    const POSE = {};
    for (const [n, q] of Object.entries(rec.poses || {})) {
        POSE[n] = { ...q, flat: q.flat ?? [1.14, 0.95, 0], bag: q.bag ?? [0, 1, 1], thick: q.thick ?? 1, press: q.press ?? [0, 0, 0], slump: q.slump ?? 0, kick: q.kick ?? 0, heave: q.heave ?? 0, sweep: q.sweep ?? 0, knead: q.knead ?? 0, legs: {} };
        for (const L of legs) {
            const v = q.legs[L.name], o = over(L, v.th || 0, v.yaw);
            POSE[n].legs[L.name] = { pv: 0, toe: 0, curl: 0, gather: 0, air: 0, fly: 0, loose: 0, ...v, ball: [v.at[0] - o.x, v.at[1] - o.y, v.at[2] - o.z] };
        }
        if (q.drag) { const s = q.tail.map((a) => (Array.isArray(a) ? a[0] : a)), u = tailLine(q.at, q.turn, s, q.drag, { x: 0, z: 0, th: 0 }, FLAT); POSE[n].tail = s.map((a, i) => [a, u[i]]); }
    }
    const poseOf = (n) => POSE[n] ?? null;
    // (a tail that is laid down whole lies along the ground as it is, hills and hollows)
    const laidOn = (q, b, lie) => { if (!GY || !q?.trail) return q; const s = q.tail.map((a) => a[0]), u = tailLine(q.at, q.turn, s, q.drag, b, lie); return { ...q, tail: s.map((a, i) => [a, u[i]]) }; };
    // (the same stance a little farther on: animal.pose('wrestle', { shift: [to his left, ahead] }) in metres: he steps there)
    const moved = new Map();
    function shifted(n, d) {
        const P0 = poseOf(n);
        if (!P0 || !d || !(d[0] || d[1])) return P0;
        const key = `${n} ${d[0]} ${d[1]}`;
        if (!moved.has(key)) moved.set(key, { ...P0, at: [P0.at[0] + d[0], P0.at[1], P0.at[2] + d[1]], legs: Object.fromEntries(Object.entries(P0.legs).map(([k, q]) => [k, { ...q, ball: [q.ball[0] + d[0], q.ball[1], q.ball[2] + d[1]] }])) });
        return moved.get(key);
    }
    // from one stance into another: the trunk goes over smoothly, the feet step one after another
    const ORDER = { hL: 0, fR: 1, hR: 2, fL: 3 };
    // (when: { fL: [a, b], .. } each foot's share of the time; trunk: [a, b] the trunk's)
    // (ease 'fall': a body that loses its footing goes faster and faster, strikes the ground at nine tenths of the time and gives once)
    const HIT = 0.88, falling = (x) => (x < HIT ? Math.pow(x / HIT, 2.1) : 1 - 0.035 * Math.sin(Math.PI * (x - HIT) / (1 - HIT)));
    // (trail: his tail goes down and up with his hips, but its bend to the side runs along it like a wave: the tip begins, and arrives, later by this share of the time)
    function between(A, B, k, when, trunk, ease, trail = 0) {
        if (k <= 0) return A;
        const x_ = clamp(trunk ? (k - trunk[0]) / (trunk[1] - trunk[0]) : k, 0, 1), e = ease === 'fall' ? falling(x_) : smoother(x_), o = {};
        for (const q of ['at', 'turn', 'spine', 'neck', 'head', 'tail', 'jaw', 'lid', 'look', 'flat', 'bag', 'thick', 'press', 'slump', 'kick', 'heave', 'sweep', 'knead']) o[q] = deep(A[q], B[q] ?? A[q], e);
        if (trail > 0) { o.laid = true; o.tail = o.tail.map(([, up], i) => [mix(A.tail[i][0], B.tail[i][0], smoother((k - trail * i / (NT - 1)) / (1 - trail))), up]); }
        o.legs = {};
        for (const L of legs) {
            const a = A.legs[L.name], b = B.legs[L.name], f = 0.12 + 0.17 * ORDER[L.name], [f0, f1] = when?.[L.name] ?? [f, f + 0.30], u = clamp((k - f0) / (f1 - f0), 0, 1), s = ease === 'fall' ? e : smoother(u);
            // (a hand that leaves the ground, or comes back to it, does so over the place where it stood or will stand)
            const from = a.air > 0.5 && !b.air ? b.ball : a.ball, to = b.air && !(a.air > 0.5) ? a.ball : b.ball, p = deep(from, to, s), far = Math.hypot(from[0] - to[0], from[2] - to[2]);
            p[1] += Math.min(0.05, 0.4 * far) * Math.pow(Math.sin(Math.PI * u), 1.3);
            const x = { ball: p, swing: mix(a.swing, b.swing, trunk || when ? s : e), air: mix(a.air, b.air, s), hang: b.hang && a.hang ? deep(a.hang, b.hang, s) : b.hang ?? a.hang };
            for (const q of ['yaw', 'pv', 'th', 'toe', 'curl', 'gather', 'fly', 'loose']) x[q] = mix(a[q], b[q], s);
            o.legs[L.name] = x;
        }
        return o;
    }

    // ------------------------------------------------------------------------------------------------ from the numbers to the joints
    function basis(d, h) { return new Q().setFromRotationMatrix(new THREE.Matrix4().makeBasis(d, h, new V3().crossVectors(d, h))); }
    // how far D is turned about `ax` against E (radians), and D with a share of that taken back
    function twistOf(D, E, ax) {
        const a = D.clone().multiply(E.clone().invert());
        if (a.w < 0) a.set(-a.x, -a.y, -a.z, -a.w);
        return 2 * Math.atan2(a.x * ax.x + a.y * ax.y + a.z * ax.z, a.w);
    }
    const untwist = (D, E, ax, share) => new Q().setFromAxisAngle(ax, -share * twistOf(D, E, ax)).multiply(D);
    let last = null;
    function solve(t) {
        K.clear();
        const [S0, C, feet, b, lie] = walking(t);
        // ---- the stance he is in or going into (calm: how much of his weight the ground carries; sway: how much he rocks in it)
        let S = S0, calm = 0, sway = 0, was = null;
        for (const e of lists.pose) {
            if (e.t > t) break;
            const k = clamp((t - e.t) / Math.max(e.d, 1e-3), 0, 1), to = e.v == null || e.v === 'stand' ? null : laidOn(shifted(e.v, e.shift), b, lie);
            S = to ? between(S, to, k, e.when ?? to.when, e.when ? e.trunk ?? to.trunk : to.trunk, e.ease, to.trail) : between(S, S0, k, was?.leave, was?.back, undefined, was?.trail);
            calm = mix(calm, to ? to.calm ?? 1 : 0, smoother(k));
            sway = mix(sway, to?.sway ?? 0, smoother(k));
            was = to ?? was;
        }
        if (sway > 0) S = { ...S, at: [S.at[0] + 0.004 * sway * D_[2](1.7 * t), S.at[1] + 0.0015 * sway * D_[4](1.3 * t), S.at[2]], turn: [S.turn[0] + 0.8 * sway * D_[0](2.1 * t), S.turn[1] + 0.6 * sway * D_[1](1.9 * t), S.turn[2] + 0.5 * sway * D_[3](1.6 * t)] };
        const Dth = axis(0, 1, 0, b.th / R).multiply(lie.q), W = (D) => Dth.clone().multiply(D), here = new V3(b.x, lie.y, b.z);
        const local = (name) => { const j = J(name); return j.p.clone().sub(here).applyQuaternion(Dth.clone().invert()); };
        K.set('root', Dth.clone(), here.clone());
        // ---- trunk
        const br = (2 * lungs(t) - 1) * calm, hv = S.heave > 0 ? S.heave * Math.sin(TAU * 1.15 * t + 6 * hash01(401, seed)) : 0;
        let D = ypr(S.turn[0], S.turn[1] + 0.20 * br + 0.35 * hv, S.turn[2]);
        K.set(JT.pelvis, W(D), new V3(S.at[0], S.at[1] - pel0.y, S.at[2]).applyQuaternion(Dth));
        JT.spine.forEach((n, i) => { D = D.clone().multiply(ypr(S.spine[i][0], S.spine[i][1] + (i > 3 ? 0.10 : -0.05) * br + (i > 3 ? 0.24 : -0.12) * hv)); K.set(n, W(D)); });
        const Dc = D.clone();
        // ---- the slack skin of the belly: when the trunk bends to one side it swings on past it, and falls a little at every step
        if (JT.belly) {
            const c = C.c - mix(C.g0.td.FL, C.g1.td.FL, C.w), k = C.om * (1 - calm), a = rec.slack ?? 0.013;
            const j = J(JT.belly), pa = K.list[j.parent];
            j.b.scale.set(S.flat[0] * (1 + 0.032 * hv), S.flat[1] * (1 + 0.050 * hv), 1);                                               // (lying, it spreads on the ground: so much wider, so much flatter, so far up into him)
            K.set(JT.belly, pa.D.clone(), new V3(a * Math.cos(TAU * (c - 0.09)) * k, S.flat[2] - 0.4 * a * (0.5 - 0.5 * Math.cos(TAU * 2 * (c - 0.03))) * k - 0.10 * a * (2 * lungs(t) - 1), 0).applyQuaternion(pa.D));
        }
        const [ly, lp] = told2('look', t), look = [S.look[0] + ly, S.look[1] + lp];
        const jaw = Math.max(S.jaw, told('mouth', t));                                          // (a mouth opens upward too: neck and skull lift, or his chin would meet the ground)
        JT.neck.forEach((n, i) => { D = D.clone().multiply(ypr(S.neck[i][0] + 0.60 * ly / NN, S.neck[i][1] + (0.45 * lp + 0.18 * jaw + 1.0 * hv) / NN)); K.set(n, W(D)); });
        D = D.clone().multiply(ypr(S.head[0] + 0.28 * ly, S.head[1] + 0.40 * lp + 0.30 * jaw, S.head[2]));
        K.set(JT.head, W(D));
        // ---- a neck that strains swells (thick), and on the side to which it bends or is pressed its skin lies in folds: the hide draws them (scaled_skin.js, uniform fold; press: [toward his left, up, how much])
        J(JT.neck[0]).b.scale.set(S.thick, S.thick, 1);
        J(JT.head).b.scale.set(1 / S.thick, 1 / S.thick, 1);
        {
            const y = S.neck.reduce((p, q) => p + q[0], 0.6 * ly) + 0.5 * S.head[0], p = S.neck.reduce((q, r) => q + r[1], 0.45 * lp) + 0.5 * S.head[1], x = y / 46 + S.press[0] * S.press[2], z = p / 46 + S.press[1] * S.press[2], l = Math.hypot(x, z);
            group.userData.fold = [x / Math.max(l, 1e-6), z / Math.max(l, 1e-6), ss(0.18, 1.0, l)];
        }
        // ---- mouth and tongue: it slides over the lower lip, spreads, waves once or twice and is gone
        let Dj = D.clone().multiply(axis(1, 0, 0, jaw));
        const on = lists.tongue.filter((e) => e.t <= t).at(-1);
        let e = on?.v === false ? { x: -1 } : flick(t);
        if (typeof on?.v === 'string') { const f = flickOf(on.v === 'now' ? 'wave' : on.v, Math.round(on.t * 10)), x = (t - on.t) / f.d; if (x < 1) e = { ...f, x }; }
        const G = tongueAt(e, Math.asin(clamp(new V3(0, 0, 1).applyQuaternion(D).y, -1, 1)) / R), out = FL.out * G.out;
        Dj = D.clone().multiply(axis(1, 0, 0, Math.max(jaw, 1.3 * Math.min(1, out / 0.03), G.jaw)));
        K.set(JT.jaw, W(Dj));
        // ---- the throat's loose skin goes half with the neck, half with the head; in a yawn it swings down with the jaw, not quite half as far, and sinks to a deep bag, and pumps a few times now and then: he helps his breath with it
        if (JT.throat) {
            const T = J(JT.throat), nk = J(JT.neck[NN - 1]), hd = J(JT.head), g = Math.max(jaw, 0), pump = event(t, 23, 3, 8, 3.4), eff = effort(t), GU = rec.gular ?? [0.0085, 0.0085];
            const beat = Math.max(pump.x < 0 ? 0 : Math.pow(Math.sin(Math.PI * pump.x), 0.6), ss(0.22, 0.6, eff)) * Math.pow(0.5 - 0.5 * Math.cos(TAU * 1.15 * t), 1.3);
            const sink = 0.008 * ss(4, 24, g) + 0.030 * ss(20, 60, g) + mix(GU[0], GU[1], eff) * beat + S.bag[0] + 0.007 * Math.max(hv, 0);
            T.b.scale.set(S.bag[1], S.bag[2], 1);                                                   // (when he lifts his head the loose skin of the throat hangs in a bag)
            const Dt = nk.D.clone().slerp(hd.D, 0.5).slerp(J(JT.jaw).D, 0.46 * ss(6, 40, g)), by = (j) => T.p0.clone().sub(j.p0).applyQuaternion(j.D).add(j.p), at_ = by(nk).lerp(by(hd), 0.5).add(new V3(0, -sink, 0.45 * Math.max(sink - 0.008, 0)).applyQuaternion(Dt));
            K.set(JT.throat, Dt);
            T.shift = at_.sub(T.p); K.place(K.at.get(JT.throat));
        }
        if (JT.tongue) {
            const way = ss(0, 0.040, out), hid = rec.tongueHid || [0, 0], long = 1 + FL.grow * ss(0.02, 0.10, out);                               // (shut away it lies back in its sheath under the floor of the mouth, drawn up to nothing; stretched it grows)
            J(JT.tongue[0]).b.scale.setScalar((0.02 + 0.98 * ss(0, 0.020, out)) * long);
            // only what has left the lips can bend: each joint takes its share of the turn as soon as it is outside
            const N = [...JT.tongue, ...(JT.tines || []).slice(0, 1)], z0 = J(N[0]).p0.z, free = N.map((n, i) => [0.36, 0.34, 0.20, 0.10][i] * ss(-0.016, 0.010, (J(n).p0.z - z0) * long + out - FL.lips)), all = free.reduce((p, q) => p + q, 0), part = (i) => (all > 1e-6 ? free[i] / all * Math.min(1, all / 0.30) : 0);
            // (its points come down to the ground and no farther)
            const far = (J(N.at(-1)).p0.z - z0 + 0.045) * long + out - FL.lips, lip = J(JT.jaw).p.clone().sub(here).applyQuaternion(Dth.clone().invert()).add(new V3(0, 0, FL.lips + z0 - J(JT.jaw).p0.z).applyQuaternion(Dj)).y, most = -Math.asin(clamp((lip - 0.004) / Math.max(far, 0.02), 0, 1)) / R - G.pitch;
            const up = Math.max(G.up, most), touch = G.up < most ? 1 : 0;
            let Dt = Dj.clone().multiply(ypr(G.side * part(0), up * part(0)));
            K.set(N[0], W(Dt), new V3(0, mix(hid[0], rec.tongueUp ?? 0.0155, way) + 0.015 * out, mix(hid[1], 0, way) + out).applyQuaternion(W(Dj)));
            [1, 2].forEach((i) => { Dt = Dt.clone().multiply(ypr(G.side * part(i), up * part(i))); K.set(JT.tongue[i], W(Dt)); });
            (JT.tines || []).forEach((n, i) => K.set(n, W(Dt.clone().multiply(ypr(G.side * part(3) + (i ? -1 : 1) * FL.spread * (G.wide + 0.3 * touch) * ss(0.02, 0.06, out), up * part(3) + (i ? -4 : 4) * Math.sin(TAU * 2.2 * Math.max(e.x, 0)))))));
        }
        // ---- eyes and lids: the lower lid rises to meet the upper one; when he moves his head the eyes stay on what they saw
        const blink = event(t, 11, 5.0, 14.0, 0.34), shut = clamp(Math.max(S.lid, told('lids', t), blink.x < 0 ? 0 : Math.pow(Math.sin(Math.PI * blink.x), 0.7)), 0, 1);
        if (JT.eye) for (const [sd, sx] of [['_L', 1], ['_R', -1]]) {
            if (K.has(JT.eye + sd)) K.set(JT.eye + sd, W(D.clone().multiply(ypr(clamp(0.12 * look[0] - 0.6 * (S.head[0] - 0.8 * S0.head[0]) * 0.2, -9, 9), clamp(0.15 * look[1], -7, 7)))));
            const LD = rec.lids;
            if (!LD || !K.has(JT.lids[0] + sd)) continue;
            // (about the line from the front to the rear corner of the eye; the right side is the left one's mirror image)
            JT.lids.forEach((n, i) => K.set(n + sd, W(D.clone().multiply(new Q().setFromAxisAngle(new V3(LD.axis[0], sx * LD.axis[1], sx * LD.axis[2]), LD.shut[i] * shut * R)))));
        }
        // ---- tail
        D = ypr(S.turn[0], S.turn[1], S.turn[2]);
        // (slump: thrown on his side his tail knows no up of its own: each joint simply sinks to the ground, however the hips are turned. And on the way from any stance into another it never goes through the ground)
        const tp = new V3(...S.at).add(TJ[0].clone().sub(pel0).applyQuaternion(D)), rise = (x, z) => (GY ? gy(b, x, z) - lie.y - Math.tan(lie.pitch * R) * z + Math.tan(lie.roll * R) * x : 0);
        JT.tail.forEach((n, i) => {
            const sw = S.sweep ? S.sweep * (0.30 + 1.1 * i / NT) * Math.sin(TAU * 0.62 * t - 0.30 * i + 5 * hash01(403, seed)) * (0.75 + 0.4 * D_[5](0.9 * t)) : 0, lies = S.turn[2] * R;                 // (to his sides on his feet; along the ground, too, when he lies on one)
            D = D.clone().multiply(ypr(-(S.tail[i][0] + sw * Math.cos(lies)), -(S.tail[i][1] + sw * Math.sin(lies))));
            if (S !== S0 && i < NT - 1) {
                const d = TR[i].clone().applyQuaternion(D), low = (S.laid ? Math.min(rec.tailUnder[i + 1] - 0.002, 0.004 + rec.tailUnder[i + 1] * 0.8) : 0.004 + rec.tailUnder[i + 1] * 0.8) + rise(tp.x + TL[i] * d.x, tp.z + TL[i] * d.z), most = (i < 7 ? 19 : 13) * R, to = Math.asin(clamp((low - tp.y) / (1.7 * TL[i]), -0.97, 0.97)) - Math.asin(clamp(d.y, -1, 1)), under_ = tp.y + TL[i] * d.y < low;
                const a = clamp(under_ ? Math.max(to, 0) * (S.laid ? ss(0, 0.012, low - tp.y - TL[i] * d.y) : 1) : to * S.slump, -most, most), ax = new V3().crossVectors(d, UP);
                if (a && ax.lengthSq() > 1e-6) D = new Q().setFromAxisAngle(ax.normalize(), a).multiply(D);
                tp.addScaledVector(TR[i].clone().applyQuaternion(D), TL[i]);
            }
            K.set(n, W(D));
        });
        // ---- legs: the wrist is where it stands, the elbow or knee turned about the line to it by `swing`
        const Dp = ypr(S.turn[0], S.turn[1], S.turn[2]);
        for (const L of legs) {
            // (the ball of the foot stands on the ground where the ground is; the wrist over it, leaning as the ground leans)
            const q = S.legs[L.name], base = L.hind ? Dp : Dc, lean = leanAt(b, q.ball[0], q.ball[2]), off = over(L, q.th, q.yaw + q.pv), c = new V3(q.ball[0], q.ball[1] + gy(b, q.ball[0], q.ball[2]) - lie.y, q.ball[2]).add(lean ? off.applyQuaternion(lean) : off);
            if (GY) c.applyQuaternion(lie.inv);
            if (L.blade) {
                const sl = (rec.slide ?? 0) * Math.sin(Math.atan2(c.z - L.a0.z, 0.19)) * (1 - 0.6 * calm) * (1 - q.air);
                K.set(L.blade, W(base), new V3(0, 0, sl).applyQuaternion(Dth));
            }
            K.set(L.up, W(base));
            const a = local(L.up);
            let hang = q.hang, th = q.th;
            if (S.kick > 0 && q.loose > 0 && hang) {                                                                          // (kick: limbs in the air strike out, each in its own time, hind legs harder: along his belly's direction and along his body)
                const w = 1.9 + 0.5 * hash01(L.i + 301, seed), ph = L.i * 1.9 + 0.8 * D_[L.i % 6](1.1 * t), s1 = Math.sin(TAU * w * t + ph), s2 = Math.sin(TAU * w * t + ph + 1.3), k = S.kick * q.loose * (L.hind ? 1 : 0.7), d = new V3(0, -0.055 * s1, 0.050 * s2).applyQuaternion(base);
                hang = [hang[0] + L.side * k * d.x, hang[1] + k * d.y, hang[2] + k * d.z];
                th += 15 * k * s2;
            }
            let curl = q.curl;
            if (S.knead > 0) {
                const s1 = Math.sin(TAU * 0.85 * t + 2.3 * L.i + 3 * hash01(405, seed)), k = S.knead * (q.air > 0 && hang ? 1 : 0.35);
                curl += 15 * k * (0.5 + 0.5 * s1);
                if (q.air > 0 && hang) hang = [hang[0] + 0.006 * k * L.side * s1, hang[1] + 0.009 * k * Math.sin(TAU * 0.85 * t + 2.3 * L.i + 1.4), hang[2] + 0.018 * k * s1];
            }
            if (q.air > 0 && hang) c.lerp(a.clone().add(new V3(L.side * hang[0], hang[1], hang[2])), q.air);                        // (off the ground it hangs from its shoulder)
            const v = c.clone().sub(a);
            let d = v.length();
            // (a leg opens softly toward its full length and never quite reaches it, in the air sooner than on the ground: an elbow does not snap straight in its last hair's breadth)
            const all = L.l1 + L.l2, soft = (0.980 - 0.045 * Math.sqrt(q.fly ?? 0)) * all, rest_ = 0.998 * all - soft, miss = Math.max(0, d - 0.9995 * all);
            if (d > soft) { const q_ = soft + rest_ * (1 - Math.exp(-(d - soft) / rest_)); v.multiplyScalar(q_ / d); c.copy(a).add(v); d = q_; }
            const e1 = v.clone().divideScalar(d), xx = (L.l1 * L.l1 - L.l2 * L.l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(L.l1 * L.l1 - xx * xx, 1e-9));
            // (0 of the swing is straight up over the line; when the hand stands right under the shoulder there is no up, and the elbow goes out to its side)
            const ref = new V3(0.6 * L.side * ss(0.72, 0.96, Math.abs(e1.y)), 1, 0);
            if (q.loose > 0) ref.lerp(new V3(-0.22 * L.side, 0.40, L.hind ? 1 : -1).applyQuaternion(base), q.loose);     // (a leg in the air bends as its own body bends it: the knee forward, the elbow back, also when that body lies on its side)
            const up = ref.addScaledVector(e1, -ref.dot(e1)).normalize(), bk = new V3().crossVectors(e1, up).multiplyScalar(-L.side);
            const m = a.clone().addScaledVector(e1, xx).addScaledVector(up, h * Math.cos(q.swing * R)).addScaledVector(bk, h * Math.sin(q.swing * R));
            const p1 = m.clone().sub(a).normalize(), p2 = c.clone().sub(m).normalize(), ph = new V3().crossVectors(p1, p2).normalize();
            const DU = basis(p1, ph).multiply(L.r1.clone().invert()), DL = basis(p2, ph).multiply(L.r2.clone().invert());
            // the foot: turned out, its heel lifted about the line across its toes; while he pushes, the heel turns inward and the toes stay as they stand
            const tilt = lean ? lie.inv.clone().multiply(lean) : null, rolled = (deg, yaw) => { const o = (L.side * L.T.out + yaw) * R, q_ = new Q().setFromAxisAngle(new V3(Math.cos(o), 0, -Math.sin(o)), deg * R).multiply(axis(0, 1, 0, yaw)); return tilt ? tilt.clone().multiply(q_) : q_; }, DH = rolled(q.th, q.yaw + q.pv);
            if (q.loose > 0) DH.slerp(DL.clone().multiply(axis(1, 0, 0, th)), q.loose);                                    // (loose: the foot hangs from its own shank, whichever way that points)
            // (in the air the hand is limp: it goes most of the way with the forearm's own turning and does not stay pointed ahead on a twisted wrist)
            let limp = null;
            if (q.fly > 0) { limp = new Q().setFromAxisAngle(p2, -(rec.limp?.[L.k] ?? rec.limp ?? 0.6) * q.fly * twistOf(DH, DL, p2)); DH.premultiply(limp); }
            K.set(L.up, W(untwist(DU, base, p1, 0.55)));
            if (L.tw && K.has(L.tw)) K.set(L.tw, W(DU));
            K.set(L.low, W(DL));
            const DT = untwist(DL, DH, p2, 0.5);
            if (L.lt && K.has(L.lt)) K.set(L.lt, W(DT));
            // (the bend of wrist or ankle is shared: the ring between forearm and palm goes half way, the palm the whole, and stays where it stood; all of it in one ring and the forearm would end like a sleeve)
            if (L.mid && K.has(L.mid)) {
                const DE = DT.clone().slerp(DH, rec.wristShare ?? 0.5), o_ = J(L.mid).off.clone();
                K.set(L.end, W(DE));
                K.set(L.mid, W(DH), o_.clone().applyQuaternion(DH).sub(o_.applyQuaternion(DE)).applyQuaternion(Dth));
            } else K.set(L.end, W(DH));
            for (const T of L.toes) {
                let Dg = rolled(q.th - q.toe, q.yaw);
                if (q.loose > 0) Dg.slerp(DH.clone().multiply(axis(1, 0, 0, -q.toe)), q.loose);
                Dg.multiply(axis(0, 1, 0, -q.gather * T.fan));
                if (limp) Dg.premultiply(limp);                                       // (the heel rises, the toes stay flat on the ground)
                T.js.forEach((n, i) => { Dg = Dg.clone().multiply(new Q().setFromAxisAngle(T.ax, curl * [0.3, 1, 1][i] * R)); K.set(n, W(Dg)); });
            }
            const f = feet[L.i];
            f.miss = miss; f.toe = J(L.toes[2].js[1]).p.clone();
        }
        last = { feet, C, b, S, full: lungs(t), hv };
        return last;
    }

    // ------------------------------------------------------------------------------------------------ the calls
    const now = (o) => o?.at ?? ctl.now ?? 0;
    ['speed', 'turn', 'walkTo', 'setHeading'].forEach((n) => {
        const f = ctl[n];
        if (!f) return;
        ctl[n] = (...a) => {
            // (an order to walk while he lies: he gets up first, and goes when he stands)
            const t = ctl.now ?? 0, e = lists.pose.filter((q) => q.t <= t).at(-1), down = e && e.v != null && e.v !== 'stand', up = rec.rise ?? 2.0;
            if (down && !(n === 'speed' && !(a[0] > 0))) { tell(t, { pose: null, in: up }); ctl.now = t + 0.8 * up; }
            const r = f(...a);
            ctl.now = t;
            cutAt(t);
            return r;
        };
    });
    const animal = {
        pose: (n, o = {}) => tell(now(o), { pose: n, ...o }), look: (y, p = 0, o = {}) => tell(now(o), { look: [y, p], in: 0.7, ...o }), lids: (v, o = {}) => tell(now(o), { lids: v, ...o }),
        mouth: (v, o = {}) => tell(now(o), { mouth: v, ...o }), tongue: (v = 'now', o = {}) => tell(now(o), { tongue: v, ...o }), gait: (n, o = {}) => tell(now(o), { gait: n }),
        bite: (o = {}) => { const a = now(o); tell(a, { mouth: o.wide ?? 30, in: 0.24 }); tell(a + 0.34, { mouth: 0, in: 0.09 }); },
        yawn: (o = {}) => { const a = now(o); tell(a, { mouth: o.wide ?? 60, in: 1.1, lids: 0.7 }); tell(a + 1.9, { mouth: 0, in: 0.8 }); tell(a + 2.2, { lids: 0, in: 0.4 }); },
        poses: Object.keys(rec.poses || {}), gaits: clock.names, record: rec, ground: (f) => { GY = f; },
        // his footfalls of the last `back` seconds, for dust, prints and sounds: a foot lands, or (push) leaves the ground; where, in the frame he walks in; how fast he went
        steps: (t, back = 1.2) => {
            const o = [];
            for (const L of legs) for (const E of L.ev || []) for (const [when, push] of [[E.td, false], [E.lo, true]]) if (E.p && when >= 0 && when <= t && when > t - back) o.push({ when, push, x: E.p.x, z: E.p.z, th: E.p.th, v: clock.at('v', when), leg: L.name, hind: L.hind });
            return o;
        },
    };
    for (const [t, o] of opts.life?.schedule || []) tell(t, o);
    group.userData.fold = [0, 0, 0];
    const rest = new Map(K.list.map((j) => [j.name, { q: j.b.quaternion.clone(), p: j.b.position.clone() }]));
    function motion(t) {
        ctl.now = t;
        clock.upTo(t);
        const r = solve(t);
        K.write();
        // his ribs: the joints between carry a little more width, what hangs on them behind and before does not
        if (rec.ribs) {
            const e = (rec.swell ?? 0.022) * (r.full - 0.5) + 0.030 * r.hv, a = J(rec.ribs[0]).b, z = J(rec.ribs[1]).b;
            a.scale.set(1 + e, 1 + 0.6 * e, 1);
            z.scale.set(1 / (1 + e), 1 / (1 + 0.6 * e), 1);
        }
        group.updateMatrixWorld(true);
        return r;
    }
    const probe = () => (last?.feet || []).map((f) => ({ ...f, toe: f.toe.toArray() }));
    return { motion, controls: ctl, animal, legs, probe, legBones: legs.flatMap((L) => [L.up, L.low, L.end]).map((n) => bones.get(n)), rest, root, P, case: 'sprawl', G: rec, clock, skeleton: K };
}
