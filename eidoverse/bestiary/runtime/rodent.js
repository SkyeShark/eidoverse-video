// rodent.js: WHAT A SMALL GNAWER HAS BESIDES LEGS, set into quadruped.js for an animal whose table has `rodent`:
//   a TAIL of many joints that follows the way its root has gone, is carried while he runs, comes down and lies on the ground when he stands, falls over an edge, curls round a twig;
//   WHISKERS that sweep forward and back about one joint a side, faster and wider while he sniffs;
//   HANDS that hold food at the teeth: fingers closed round it (leap.js brings the wrists there);
//   an EDGE he climbs: ground that rises by a step; feet come down on it or before it, never in its face, and the trunk goes up with them.
// rec.rodent = { mm, tail: { joints, radius: [[share, mm], ...], carry: [[share, mm over the ground], ...], root (degrees its first joints may stand off the pelvis' line), bend (degrees a joint) },
//                whisk: { joints: [left, right], hz, wide: [at rest, sniffing], fore: [at rest, walking] }, hold: { at, dir, palm, curl: [root, end] } }
// opts.life.edge = { x, z, th, h }: a point on the edge, which way is up onto it, how high.      poses may say tailCurl (degrees over the whole tail), tailLift (0 lies .. 1 carried), tailRoot (degrees up), tailGrip (0 .. 1: its end curled round a twig: tail.grip = { from, radius (m), side, up, ease (m until the bend is full), pitch (m a turn) })
const THREE = globalThis.THREE;
const V3 = THREE.Vector3, Q = THREE.Quaternion;
const R = Math.PI / 180, TAU = 2 * Math.PI;
const XAX = new V3(1, 0, 0), YAX = new V3(0, 1, 0), ZAX = new V3(0, 0, 1);
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a + (b - a) * t;
const qx = (a) => new Q().setFromAxisAngle(XAX, a), qy = (a) => new Q().setFromAxisAngle(YAX, a), qz = (a) => new Q().setFromAxisAngle(ZAX, a);
const row = (rows, x) => { let i = 0; while (i < rows.length - 2 && x > rows[i + 1][0]) i++; const a = rows[i], b = rows[i + 1]; return mix(a[1], b[1], clamp((x - a[0]) / (b[0] - a[0]), 0, 1)); };

export function rodent({ K, J, rec, clock, told, D_, edge }) {
    const Z = rec.rodent, mm = Z.mm ?? 0.001;
    // ================================================================ the ground
    const E = edge ? { h: edge.h, sx: Math.sin(edge.th ?? 0), cz: Math.cos(edge.th ?? 0), x: edge.x ?? 0, z: edge.z ?? 0 } : null;
    const BELL = [-0.10, -0.05, 0, 0.05, 0.10, 0.15, 0.20].map((d, i) => [d, [0.04, 0.10, 0.18, 0.24, 0.22, 0.15, 0.07][i]]);
    const past = (x, z) => (x - E.x) * E.sx + (z - E.z) * E.cz;                                       // metres beyond the edge
    const ground = (x, z) => (E && past(x, z) >= 0 ? E.h : 0);
    const G = {
        on: !!E,
        // a foot never comes down in the edge's face: on it, or far enough before it
        snap(q, L) { if (!E) return; const d = past(q.x, q.z), lo = L.hind ? -0.012 : -0.030, hi = L.hind ? 0.016 : 0.010; if (d > lo && d < hi) { q.x += (hi - d) * E.sx; q.z += (hi - d) * E.cz; } else if (d <= lo && d > lo - 0.022) { const m = (lo - 0.022 - d); q.x += m * E.sx; q.z += m * E.cz; } },
        foot(F) { if (!E) return 0; const a = ground(F.p.x, F.p.z); if (F.down) return a; const b = ground(F.to.x, F.to.z); return b > a ? mix(a, b, ss(0, 0.56, F.u)) : mix(a, b, ss(0.5, 0.96, F.u)); },
        // THE TRUNK GOES UP WITH ITS FEET: the chest by where the two hands are, the hips by the two hind feet (one of two up: a little less than half, the other leg must still reach the ground); before the edge he lifts neck and nose over it
        trunk(S, b, chest, hip, legs, t) {
            if (!E) return; let hf = 0, hh = 0;
            // spread over a quarter of a second and a little ahead of the feet: chest and rump rise first, by the legs that still stand, then the foot goes up. Tied to the moment alone the ankle overtakes the hip and the knee is thrown
            for (const [d, w] of BELL) for (const L of legs) { const g = w * G.foot(clock.foot(L, Math.max(0, t + d))); if (L.hind) hh += 0.5 * g; else hf += 0.5 * g; }
            const one = (x, k) => { const u = x / E.h; return E.h * u * (k + (1 - k) * u); }, f = (d) => past(b.x + Math.sin(b.th) * d, b.z + Math.cos(b.th) * d);
            hf = one(hf, Z.climb?.chest ?? 0.72); hh = one(hh, Z.climb?.rump ?? 1.40); const a = Math.asin(clamp((hf - hh) / (chest - hip), -0.95, 0.95)) / R, up = ss(-0.085, -0.020, f(chest + 0.066)) * (1 - hf / E.h);
            S.h += 0.5 * (hf + hh) / mm; S.pit -= a + 9 * up; S.nod -= 0.55 * a + 30 * up; S.neck -= 0.30 * a + 44 * up;
        },
    };
    // ================================================================ the tail
    const T = Z.tail, TJ = T.joints.map((n) => J(n)), n = TJ.length, len = TJ.map((j, i) => (i + 1 < n ? TJ[i + 1].p0.distanceTo(j.p0) : T.last ?? 0.009)), all = len.reduce((a, b) => a + b, 0);
    const d0 = TJ[n - 1].p0.clone().sub(TJ[0].p0).normalize(), a0 = Math.asin(-d0.y), sh = []; { let s = 0; for (const l of len) { sh.push(s / all); s += l; } }
    const RT = sh.map((s) => row(T.radius, s) * mm), root0 = TJ[0].p0;
    // HOW IT LIES: IT IS DRAWN AFTER HIM. Each joint gets the movement of the one before it at its front end: what goes along it passes on to the next, what goes across it swings it round, and when he backs into his tail it slides along as it lies. None bends by more than
    // `bend`. Reckoned in steps of 1/60 s from the beginning on, with a mark every two seconds, so it is the same whether a film goes step by step or jumps. (A joint that looks for its place on the way he has come leaps: where he turns back that way folds over on itself, and the
    // tail's end jumps by 7 to 17 cm in one step)
    // (by his hips, which his feet carry round, not by the way he goes: he turns on the spot in hops, and between them the tail lies still. A thirtieth of a second late, so that nothing is asked of steps not yet taken)
    let hipsAt = null;
    const STEP = 1 / 60, MARK = 120, marks = [], late = (k) => Math.max(0, k - 2), root = (k) => { const b = clock.body(late(k) * STEP), h = hipsAt ? hipsAt(late(k)) : b.th; return [b.x + root0.z * Math.sin(h), b.z + root0.z * Math.cos(h), h, b.x, b.z, b.th]; };
    const holds = (q) => { const b = clock.body(late(q.k) * STEP); return Math.abs(q.r[3] - b.x) + Math.abs(q.r[4] - b.z) + Math.abs(q.r[5] - b.th) < 1e-9; }, turned = (d) => d - TAU * Math.round(d / TAU), give = (a) => (a < 0.7 ? a : 0.7 + 0.3 * Math.tanh((a - 0.7) / 0.3));
    // y: which way each joint pointed when the root was at a; the root is at b now ([x, z, which way he points])
    function drawn(y, a, b, most) {
        const O = new Float64Array(n + 1); let dx = b[0] - a[0], dz = b[1] - a[1], before = O[n] = b[2];          // (the last of them: the root itself)
        for (let i = 0; i < n; i++) {
            const s = Math.sin(y[i]), c = Math.cos(y[i]), l = len[i], along = dx * s + dz * c, across = dx * c - dz * s, pulls = ss(-0.7, 0.4, along / (Math.hypot(dx, dz) + 1e-7));
            const d = turned(y[i] + pulls * Math.atan2(across, Math.max(l + along, 0.35 * l)) - before), q = before + Math.sign(d) * most * give(Math.abs(d) / most);
            dx -= l * (Math.sin(q) - s); dz -= l * (Math.cos(q) - c); O[i] = before = q;
        }
        return O;
    }
    let lies = null;                                                         // { k, r, was, is }: the last step reckoned, the root there, which way the joints pointed one step before and there
    function laid(t, most) {
        const x = t / STEP, k = Math.max(0, Math.floor(x + 1e-6));
        if (!lies || lies.k > k || !holds(lies)) {                               // (back in time, or he has been told to go another way since)
            while (marks.length && (marks.at(-1).k >= k || !holds(marks.at(-1)))) marks.pop();
            const m = marks.at(-1), r = m ? m.r : root(0), is = m ? m.is : new Float64Array(n + 1).fill(r[2]); lies = { k: m ? m.k : 0, r, was: is, is };
        }
        while (lies.k < k) {
            const j = lies.k + 1, r = root(j), is = drawn(lies.is, lies.r, r, most); lies = { k: j, r, was: lies.is, is };
            if (j % MARK === 0 && !(marks.at(-1)?.k >= j)) marks.push({ k: j, r, is });
        }
        const f = clamp(x - k, 0, 1); return lies.was.map((a, i) => a + f * turned(lies.is[i] - a));          // (one step behind him: always between two that are known)
    }
    function tail(t, { C, po, still, Dp }) {
        const run = C.om, lift = Math.max(run, po.tailLift ?? 0), curl = (po.tailCurl ?? 0) * (1 - run), bend = (T.bend ?? 13) * R, lay = laid(t, bend);
        K.place(K.at.get(T.joints[0]));
        const p = TJ[0].p.clone(), down = new V3(0, 0, -1).applyQuaternion(Dp), lean = Math.asin(clamp(down.y, -1, 1));                  // (how the pelvis points behind him: the tail leaves it in that line and bends from there)
        const over = XAX.clone().applyQuaternion(Dp), hips = turned(Math.atan2(-over.z, over.x) - lay[n]);                                // (what his hips are ahead of the tail by now: its front half makes up for it)
        let slope = lean - (T.root ?? 20) * R * (1 - 0.6 * lift) + (po.tailRoot ?? 0) * R, extra = 0, more = 0, s = 0;
        const grip = T.grip && (po.tailGrip ?? 0) > 0 ? T.grip : null;
        for (let i = 0; i < n; i++) {
            const u = (i + 0.5) / n, l = len[i];
            const sway = R * (2.6 * run * u * Math.sin(TAU * (C.c - 0.9 * u)) * 2.0 + still * 5 * u * D_[9](t - 0.5 * u) + 3 * u * D_[1](t * 0.6 - 0.3 * u)), own = curl * R * u ** 1.3 + sway;
            extra += clamp(own - more, -bend, bend); more = own; const yaw = lay[i] + hips * (1 - ss(0, 0.5 * n, i + 1)) + extra;
            const nx = p.x - Math.sin(yaw) * l, nz = p.z - Math.cos(yaw) * l, fl = Math.max(ground(p.x, p.z), ground(nx, nz)) + RT[i], hi = fl + lift * row(T.carry, u) * mm + (still * 0.5 + 0.5) * run * 0.002 * Math.sin(TAU * (2 * C.c - u));
            // down to where it is carried, without a corner, never into the ground
            let q = Math.atan2(hi - p.y, 0.040 + 0.35 * Math.abs(hi - p.y)); q = clamp(q, -68 * R, 40 * R); slope += clamp(q - slope, -bend, bend);
            if (p.y + Math.sin(slope) * l < fl && p.y >= fl - 0.004) slope = Math.asin(clamp((fl - p.y) / l, -0.9, 0.9));
            let D = qy(yaw).multiply(qx(slope + a0));
            if (grip && sh[i] >= grip.from) {                                            // round the twig: the bend begins softly, and every turn lies beside the one before it
                const x = (sh[i] - grip.from) * all, L0 = grip.ease ?? 0.020, g = (x < L0 ? x * x / (2 * L0) : x - 0.5 * L0) / grip.radius * po.tailGrip, al = Math.atan2(grip.pitch ?? 0.0045, TAU * grip.radius) * ss(0, L0, x) * po.tailGrip;
                D = qy(yaw).multiply(qx(slope + a0)).multiply(new Q().setFromAxisAngle(grip.up ? XAX : YAX, (grip.side ?? 1) * g)).multiply(new Q().setFromAxisAngle(grip.up ? YAX : XAX, al));
            }
            K.set(T.joints[i], D);
            p.addScaledVector(d0.clone().applyQuaternion(D), l); s += l;
        }
    }
    // ================================================================ the whiskers: seven sweeps a second, in runs; both sides nearly together, the side he turns to a little ahead
    const W = Z.whisk;
    function whiskers(t, { C, still, Dhead }) {
        const sn = told('sniff', t, 0), run = 0.30 + 0.70 * ss(-0.30, 0.30, D_[8](t * 1.3)), hz = W.hz ?? 7, wide = mix(W.wide[0], W.wide[1], Math.max(sn, 0.35 * C.om)) * mix(run, 1, sn), fore = mix(W.fore[0], W.fore[1], Math.max(C.om, 0.6 * sn)), f = TAU * hz * t + 0.6 * D_[6](t);
        W.joints.forEach((nm, i) => {
            if (!K.has(nm)) return; const s = i ? -1 : 1, x = 0.5 - 0.5 * Math.cos(f - 0.35 * i), a = fore + wide * (x ** 0.85 - 0.45);
            K.set(nm, Dhead.clone().multiply(qy(-s * a * R)).multiply(qz(s * (1.5 + 0.12 * a) * R)));
        });
    }
    // ================================================================ the hands round the food: the fingers' two rows of joints closed
    const H = Z.hold;
    function hands(t) {
        const w = told('hold', t, 0); if (w <= 0 || !H) return; const nib = Math.sin(TAU * 1.1 * t) * 4;
        for (const sd of ['L', 'R']) for (const k of [2, 3, 4, 5]) {
            const c = J('metacarpus_' + sd), a = J(`f_digit${k}_0_${sd}`), z = J(`f_digit${k}_1_${sd}`); if (!c || !a) continue; const e = (k - 3.5) * 5, D = c.D.clone();
            const A = D.clone().multiply(K.local(a, XAX, 0)).multiply(qx((H.curl[0] + e + nib) * R)), B = D.clone().multiply(qx((H.curl[0] + H.curl[1] + e + nib) * R));
            K.set(a.name, a.D.clone().slerp(A, w)); if (z) K.set(z.name, z.D.clone().slerp(B, w));
        }
    }
    return { G, follows(f) { hipsAt = f; }, after(t, o) { tail(t, o); whiskers(t, o); hands(t); }, tailLength: all };
}
