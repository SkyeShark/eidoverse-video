// leap.js: HOW A RABBIT OR HARE MOVES, set into quadruped.js (an animal whose table has `leap`). The way, the clock, the feet that stay where they came down, looks, ears, lids and jaw are that file's own; what is
// different in an animal that hops is here: a back that folds and opens like a spring, both hind feet set down together and flat on the ground from heel to toe, a head that is carried, paws that wash a face.
//
// THE TRUNK IS SIX NUMBERS (a row of a table), against the stance the file is bound in:
//     h     how high the middle of the back is carried (mm)          pit   how the line from hips to withers slopes (degrees, + head end down)       arch  how much the back is bent between the two (+ humped)
//     neck  how the neck bends on from there (+ down)                nod   how the head points in the world (+ nose down)                            and z (stances) or surge (gaits): the middle carried forward (mm | share of a stride)
//   rec.leap = { mm: metres in one of these millimetres, arch: [who bends: spine_0 ..], necks: [neck_0 ..], reach, flat: the hind foot's angle when it lies flat, wash: { ... } }
//   rec.poses.<name>.T = [h, z, pit, arch, neck, nod]              a stance;      its `feet` say where the feet stand, as for every other animal
//   rec.gaits[i].keys = [[phase, h, pit, arch, neck, nod, surge], ...]   one cycle; phase 0: the first hind foot comes down
//   rec.spot = the number of the gait in which she turns round on the spot: { turns: the most in one hop (radians), air: { f, h } seconds her paws and hind feet are in the air, looks: how far ahead her way is looked at (0.8 s), first: 'f' }; rec.leap.leads (0.09 s), rears, kicks,
//             balls: how much sooner the head goes, how much she rears, kicks up and rounds her back in a tight curve; rec.leap.calm = { rears, kicks, balls }: the same on the spot. That gait's `keys` are what the hop ADDS to her stand: she turns as she sits
//   rec.gaits[i].foot, .paw = [[x, degrees], ...]                  the hind foot's and forepaw's own turn: x 0 .. 1 on the ground, 1 .. 2 in the air (0 = as bound, + heel up)
const THREE = globalThis.THREE;
const V3 = THREE.Vector3, Q = THREE.Quaternion;
const R = Math.PI / 180, TAU = 2 * Math.PI;
const XAX = new V3(1, 0, 0), YAX = new V3(0, 1, 0), ZAX = new V3(0, 0, 1);
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a + (b - a) * t;
// the same as d up to a, then slower and slower toward b, never there, without a corner; the same for turns to either side
const softTop = (d, a, b) => (d <= a ? d : a + (b - a) * (1 - Math.exp(-(d - a) / (b - a)))), sat = (x, m) => m * Math.tanh(x / m);
// how far one has come at u of a way that gathers speed over the share a and loses it over the share b, softly at both ends
const way = (u, a, b) => { const g = (t) => t * t * t * (1 - 0.5 * t), all = 1 - 0.5 * (a + b); return (u < a ? a * g(u / a) : u < 1 - b ? u - 0.5 * a : all - b * g((1 - u) / b)) / all; };
// from 0 to 1 without a corner in speed or its change; what is above 0 of x (degrees), softly
const smoother = (x) => { x = clamp(x, 0, 1); return x * x * x * (x * (6 * x - 15) + 10); }, above = (x) => 0.5 * (x + Math.sqrt(x * x + 9)) - 1.5 * ss(3, 0, Math.abs(x));
// the smallest m between 0 and hi that brings f down to `want`; f falls at first and may rise again (a heel that comes up over toes that lie ahead of her): then its lowest place is the most one gets
const raise = (f, want, hi) => {
    const f0 = f(0); if (!(f0 > want + 1e-6) || hi <= 0) return 0;
    let lo = 0, up = hi;
    if (f(hi) > want) { let a = 0, b = hi; for (let it = 0; it < 11; it++) { const p = a + (b - a) / 3, q = b - (b - a) / 3; if (f(p) < f(q)) b = q; else a = p; } up = 0.5 * (a + b); const g = f(up); if (g >= want) return g < f0 ? up : 0; }
    for (let it = 0; it < 14; it++) { const m = 0.5 * (lo + up); if (f(m) > want) lo = m; else up = m; } return up;
};
const qx = (a) => new Q().setFromAxisAngle(XAX, a), qy = (a) => new Q().setFromAxisAngle(YAX, a), qz = (a) => new Q().setFromAxisAngle(ZAX, a);

export function leaper({ K, J, legs, GA, rec, clock, told, told2, D_, event, cyclic, twoPieces, seg, poseAt, land = null }) {
    const L_ = rec.leap, mm = L_.mm ?? 0.001, SP = rec.spine, NN = rec.neck, NP = NN.joints.length, pel = rec.pelvis ?? 'pelvis';
    const cum = (a) => { let s = 0; return a.map((x) => (s += x)); };
    const SA = cum(L_.arch), NA = cum(L_.necks), nS = SP.length;
    const p0 = (n) => J(n).p0, off = SP.map((n, i) => p0(n).clone().sub(p0(i ? SP[i - 1] : pel)));
    const mid0 = p0(pel).clone().add(p0(SP[nS - 1])).multiplyScalar(0.5);
    // the line from hips to withers when the back is bent by `arch` degrees: how far that bend alone tips it, and the line itself (hips level)
    const bow = (arch) => { const P = new V3(), q = new Q(); off.forEach((o, i) => { P.add(o.clone().applyQuaternion(q)); q.copy(qx(SA[i] * arch * R)); }); return P; };
    const slope = (v) => Math.atan2(-v.y, v.z), a00 = slope(bow(0));
    for (const g of GA) { g.lk = [1, 2, 3, 4, 5, 6].map((k) => cyclic(g.keys.map((r) => [r[0], r[k]]), 1)); g.lf = { h: cyclic(g.foot, g.duty.h), f: cyclic(g.paw, g.duty.f) }; }
    // each leg's own numbers: the foot from the ankle to the toes' root in one piece, the toes in another
    for (const L of legs) { L.foot = L.F0.clone().sub(p0(L.j.ank)); L.back = L.F0.clone().sub(L.T0); L.len = L.r1.length() + L.ra.length(); L.root0 = p0(L.j.up).clone(); L.fold = Math.abs(L.r1.length() - L.ra.length()) + 0.16 * L.len; }

    // round: how far a foot swings outward on its way (metres; one number, or { f, h }): a rabbit's hind feet pass outside the forelegs
    const arc = (g, k) => g.round?.[k] ?? (typeof g.round === 'number' ? g.round : 0);

    function state(t, C, po) {
        const T = po.T || [0, 0, 0, 0, 0, 0], G = [0, 0, 0, 0, 0, 0], v = C.v;
        // (she turns round on the spot AS SHE SITS: his keys there are what the hop adds to a stand. Only out of a stance that is near one: from lying, grazing, sitting up she comes into her stand for it)
        const S0 = rec.poses?.stand?.T, near = S0 ? 1 - ss(0.85, 1.4, Math.max(...[13, 40, 20, 20, 30, 25].map((m, k) => Math.abs(T[k] - S0[k]) / m))) : 0;
        for (const [g, q] of [[C.g0, 1 - C.w], [C.g1, C.w]]) if (q > 0) g.lk.forEach((f, k) => { const i = [0, 2, 3, 4, 5, 1][k]; G[k] += q * (f(C.c) * (k === 5 ? (g.stride[0] + g.stride[1] * v) / mm : 1) + (g.turns && S0 ? near * (T[i] - S0[i]) + (k === 5 ? S0[1] : 0) : 0)); });
        const m = C.om; return { h: mix(T[0], G[0], m), z: mix(T[1], G[5], m), pit: mix(T[2], G[1], m), arch: mix(T[3], G[2], m), neck: mix(T[4], G[3], m), nod: mix(T[5], G[4], m) };
    }

    // one moment of trunk, neck, head and legs -> { Dp, Df, feet, noseY }
    function solve(t, { b, C, po, th, fwd, left, curve, breath, still }) {
        const S = state(t, C, po), root = J('root'), wash = Math.max(told('wash', t, 0), told('hold', t, 0)), up_ = wash; if (land?.on) land.trunk(S, b, p0(SP[nS - 1]).z, p0(pel).z, legs, t);
        const br = breath * (0.35 + 0.65 * still);
        S.h += 0.5 * br * still; S.arch += 0.9 * br * still + still * 0.8 * D_[1](t); S.pit += still * 0.5 * D_[2](t);
        // WHERE SHE TURNS, HER FEET CARRY HER ROUND (by up to 130 degrees within a third of a second: the head first, a tenth of a second later chest and forepaws, last the hips with both hind feet; before and after it she is still).
        // Over forepaws that stand the chest stands still, over hind feet that stand the hips do; each goes round while its own pair is in the air, and the back draws the two together: the chest takes the hips along before their feet leave. (A trunk that goes round evenly, as on a turntable, over feet that stand wrings the legs)
        const at_ = legs.map((L) => clock.foot(L, t)), rel = (a) => Math.atan2(Math.sin(a), Math.cos(a)), goes = (F) => (F.down ? 0 : rel(F.to.th - F.p.th)), own_ = (F) => rel(F.p.th + (F.down ? 0 : goes(F) * smoother(F.u)) - th);
        const pair = (h, q) => { let s = 0; for (const L of legs) if (L.hind === h) s += 0.5 * own_(q === t ? at_[L.i] : clock.foot(L, Math.max(0, q))); return s; }, led = (h, q) => 0.25 * pair(h, q - 0.035) + 0.5 * pair(h, q) + 0.25 * pair(h, q + 0.035);
        const yh_ = led(true, t), yf_ = led(false, t), apart = rel(yf_ - yh_), yh = yh_ + 0.24 * apart, yf = yf_ - 0.10 * apart, yn = led(false, t + (L_.leads ?? 0.09)), spin = Math.abs(curve) / 0.55 * (rec.turnArm ?? 0.3), kS = spin > 0 ? 1 - ss(0.45, 0.8, spin / (spin + C.v)) : 1, bends = curve * kS;       // (kS: on the spot the feet alone say how the back lies, on the way it bends into the curve)
        // (turning on the spot she also comes on with her feet, not evenly over them: chest and hips rest where their feet were set down for and go on while these are in the air)
        const onSpot = ((C.g0.turns ? 1 - C.w : 0) + (C.g1.turns ? C.w : 0)) * C.om, seat = (h, q) => { const s = [0, 0]; for (const L of legs) if (L.hind === h) { const F = q === t ? at_[L.i] : clock.foot(L, Math.max(0, q)), a = F.p.at ?? [b.x, b.z], c = F.down ? a : F.to.at ?? a, u = F.down ? 0 : smoother(F.u); s[0] += 0.5 * mix(a[0], c[0], u); s[1] += 0.5 * mix(a[1], c[1], u); } return s; };
        const drawn = (h) => { if (onSpot < 1e-4) return [0, 0]; const A = [seat(h, t - 0.035), seat(h, t), seat(h, t + 0.035)]; return [0, 1].map((k) => onSpot * (0.25 * A[0][k] + 0.5 * A[1][k] + 0.25 * A[2][k] - (k ? b.z : b.x))); }, dH = drawn(true), dF = drawn(false);
        // (she rears a little while her forepaws go round, her hips go up while the hind feet do: by how far they go)
        const flies = (h) => { let s = 0; for (const L of legs) if (L.hind === h && !at_[L.i].down) s += 0.5 * Math.min(2, Math.abs(goes(at_[L.i]))) * Math.pow(Math.sin(Math.PI * at_[L.i].u), 2); return s; }, turnsNow = ((C.g0.turns ? 1 - C.w : 0) + (C.g1.turns ? C.w : 0)) * (1 - ss(0.15, 1, C.v / Math.max(GA[rec.spot ?? 0].stride[0], 1e-3))), lively = (k, d, calm) => mix(L_[k] ?? d, L_.calm?.[k] ?? calm, turnsNow), rears = lively('rears', 0.14, 0.03) * flies(false), kicks = lively('kicks', 0.16, 0.05) * flies(true);
        S.arch += lively('balls', 13, 8) * (flies(false) + flies(true));                                // (and she makes herself short and round for it. On the spot all three are small: the eye stays at one height while she goes round)
        const line = bow(S.arch), hip0 = S.pit * R - (slope(line) - a00), hip = hip0 - rears + kicks, side = 0.8 * still * D_[0](t);
        const yaw = (i) => th + mix(yh, yf, i / nS) + bends * mix(-0.22, 0.46, i / nS);
        // (the chain is laid once from the hips, then the whole is carried so that the middle of the line stands where the numbers say; when she rears the hips stay where they were and the chest comes up and back, when she kicks up behind the chest stays)
        const chain = (hp) => { const P = qy(yaw(0)).multiply(qx(hp)).multiply(qz(-0.10 * bends * C.om)), D = SP.map((_, i) => qy(yaw(i + 1)).multiply(qx(hp + SA[i] * S.arch * R)).multiply(qz(-0.10 * bends * C.om))), e = new V3(), q = new Q().copy(P); off.forEach((o, i) => { e.add(o.clone().applyQuaternion(q)); q.copy(D[i]); }); return { P, D, e }; };
        const { P: Dp, D, e } = chain(hip);
        const to_ = (y) => [new V3(Math.sin(th + y), 0, Math.cos(th + y)), new V3(Math.cos(th + y), 0, -Math.sin(th + y))], [fwH, lfH] = to_(yh), [fwF, lfF] = to_(yf), zH = p0(pel).z, zF = p0(SP[nS - 1]).z;
        const want = new V3(b.x + 0.5 * (dH[0] + dF[0]), 0, b.z + 0.5 * (dH[1] + dF[1])).addScaledVector(fwH, 0.5 * (zH + S.z * mm)).addScaledVector(fwF, 0.5 * (zF + S.z * mm)).addScaledVector(left, side * mm); want.y = mid0.y + S.h * mm;
        const reared = new V3();                                                 // (how far the chest comes up and back with it)
        if (rears + kicks > 1e-6) { reared.copy(e).sub(chain(hip0).e); want.addScaledVector(reared, 0.5 * (rears - kicks) / (rears + kicks)); reared.multiplyScalar(rears / (rears + kicks)); }
        const at = want.addScaledVector(e, -0.5), j = J(pel), here = j.off.clone().applyQuaternion(root.D).add(root.p);
        K.set(pel, Dp, at.sub(here)); SP.forEach((n, i) => K.set(n, D[i]));
        const Df = D[nS - 1], chest = hip + SA[nS - 1] * S.arch * R;
        for (const [n, y, z] of [['breath_belly', -0.9, 0], ['breath_chest', -0.6, 0.2]]) if (K.has(n)) { const pa = K.list[J(n).parent]; K.set(n, pa.D.clone(), new V3(0, (y * br - (L_.sag?.[n] ?? 0) * Math.max(0, S.arch)) * mm, z * br * mm).applyQuaternion(pa.D)); }                  // (sag: a hunched back pushes the belly down)
        // ---- neck and head: the neck goes on from the back, the head points where it looks
        const lk = (i) => told2('look', t - (NP - 1 - i) * 0.018), nodAt = (extra) => {
            for (let i = 0; i < NP; i++) {
                const l = lk(i), s = NN.look?.[i] ?? (i + 1) / NP, p = NN.pitch?.[i] ?? 0, dr = (0.3 + 0.7 * still) * (i + 1) / NP, y = th + mix(yf, yn, (i + 1) / NP) + bends * mix(0.5, 0.95, i / (NP - 1)) + l[0] * R * s + dr * 1.6 * R * D_[5](t - 0.03 * (NP - 1 - i));
                const a = i < NP - 1 ? chest + (NA[i] * (S.neck + extra) + l[1] * p) * R + dr * 0.6 * R * D_[4](t) : (S.nod + l[1] + 0.35 * extra) * R + dr * 1.1 * R * D_[3](t);
                K.set(NN.joints[i], qy(y).multiply(qx(a)).multiply(qz((po.roll?.[i] || 0) * R + (NN.rollIn?.[i] ?? 0) * l[0] * R)));
            }
            const h = J(NN.joints[NP - 1]); return new V3(...NN.lips).sub(h.p0).applyQuaternion(h.D).add(h.p).y;
        };
        let noseY = nodAt(0);
        if (po.lips > 0.001) { const w = mix(noseY, NN.lipsAt ?? 0.008, po.lips); let lo = -40, hi = 70; for (let it = 0; it < 12; it++) { const m = 0.5 * (lo + hi); if (nodAt(m) > w) lo = m; else hi = m; } noseY = nodAt(0.5 * (lo + hi)); }
        const head = J(NN.joints[NP - 1]);
        // ================================================================ the legs
        // EVERY JOINT STARTS AND STOPS SOFTLY. A leg never comes to its full length and lies there: where a place would be too far, the wish is bent to what a leg reaches (softTop: unchanged
        // up to the first number, then slower and slower toward the second). In the air the foot's own way gives in, close to the ground the heel or the wrist rises over the toes. On the ground and in the air it is one and the same rule, so nothing is let loose in the moment a foot lifts.
        const feet = [], DpI = Dp.clone().invert(), DfI = Df.clone().invert(), rh = L_.reach?.h ?? [0.88, 0.97], rf = L_.reach?.f ?? [0.82, 0.945], TB = Array.isArray(L_.thighBack) ? L_.thighBack : [58, 94];
        const during = (g) => g.duty, per = (g) => 1 / Math.max(g.slow, C.v / Math.max(g.stride[0] + g.stride[1] * C.v, 1e-4));
        for (const L of legs) {
            const F = at_[L.i], hd = L.hind, k = hd ? 'h' : 'f', g0 = C.g0, g1 = C.g1;
            const fwd = hd ? fwH : fwF, left = hd ? lfH : lfF, own_a = F.down ? F.th : F.p.th + goes(F) * smoother(F.u), turned = F.down ? F.th : own_a + rel(th + (hd ? yh : yf) - own_a) * smoother(F.u / 0.28) * smoother((1 - F.u) / 0.28);          // (ahead and aside are the hips' or the chest's own, and the foot lies as they do: in the air both of a pair go round with them side by side)
            // how far through its stand: by the time that is left until it lifts, where the clock knows that already (its own share of the cycle jumps when a foot comes late or has to leave early)
            const Ts = F.down && F.lo < 1e8 ? Math.min(F.lo - F.td, mix(during(g0)[k] * per(g0), during(g1)[k] * per(g1), C.w)) : 1;
            const X = F.down ? (F.lo < 1e8 ? mix(F.x, clamp(1 - (F.lo - t) / Math.max(Ts, 1e-3), 0, 1), ss(1.25, 0.9, F.lo - t)) : F.x) : F.x;
            const x0 = (g) => { const d = g.duty[k]; return X < 1 ? X * d : d + (X - 1) * (1 - d); };
            const amp = F.down ? C.om : C.om + (1 - C.om) * Math.min(1, F.far / (60 * mm)) * Math.pow(Math.sin(Math.PI * F.u), 2);
            const rest_ = hd ? (po.foot ?? L_.flat) : (po.paw ?? 0), pf = po.feet[L.i], T = new V3(), Dh = qy(turned), H = () => K.place(K.at.get(L.j.up)).p.clone();
            let own = mix(g0.lf[k](x0(g0)), g1.lf[k](x0(g1)), C.w);
            if (hd) {
                // the sole turns up behind only a foot that was left behind: at the first small step from a stand it stays under her (its heel ran into her elbow)
                const h = H(), lag = ((h.x - F.p.x) * fwd.x + (h.z - F.p.z) * fwd.z - 0.15 * C.v * F.u) / mm;                 // (and it runs into that limit softly: cut off there, the rising heel stopped dead)
                const u_ = own - L_.flat, c_ = -8 - L_.flat; own = mix(u_ > 0 && c_ > 1 ? L_.flat + c_ * Math.tanh(u_ / c_) : Math.min(own, -8), own, ss(L_.lag?.[0] ?? 10, L_.lag?.[1] ?? 80, lag));
            }
            let turn = mix(rest_, own, amp), roll = 0;
            if (F.down) T.set(F.p.x, 0, F.p.z); else {
                // (it leaves its place and comes to the next one without a jolt: speed nothing at both ends)
                const u = F.u, far = Math.min(1, F.far / (90 * mm)), uu = Math.pow(u, mix(g0.trail ?? L_.trail ?? 1.22, g1.trail ?? L_.trail ?? 1.22, C.w)), e_ = hd ? uu - Math.sin(TAU * uu) / TAU : way(Math.pow(u, L_.paw?.[0] ?? 1.12), L_.paw?.[1] ?? 0.12, L_.paw?.[2] ?? 0.62);                                       // (a paw is quick to leave, it must keep up with her; a hind foot trails a moment; both come down gently)
                // (round her, not across under her belly: its place seen from the point she turns about, in the direction the foot itself has. Straight on that is the straight line)
                const seen = (p) => { const x = p.x - b.x, z = p.z - b.z, c = Math.cos(p.th), s = Math.sin(p.th); return [x * c - z * s, x * s + z * c]; }, p_ = seen(F.p), q_ = seen(F.to), ax = mix(p_[0], q_[0], e_), az = mix(p_[1], q_[1], e_), c_ = Math.cos(turned), s_ = Math.sin(turned);
                T.set(b.x + ax * c_ + az * s_, 0, b.z - ax * s_ + az * c_); T.addScaledVector(left, L.side * mix(arc(g0, k), arc(g1, k), C.w) * far * Math.pow(Math.sin(Math.PI * u), 2));
                T.y = 1.12 * mix(g0.lift[k], g1.lift[k], C.w) * Math.max(C.om, 0.6) * far * Math.pow(Math.sin(Math.PI * Math.pow(u, mix(g0.early?.[k] ?? 0.9, g1.early?.[k] ?? 0.9, C.w))), 2);
            }
            if (!F.down && !hd) T.addScaledVector(reared, smoother(F.u / 0.22) * smoother((1 - F.u) / 0.22));          // (paws in the air hang from the chest)
            if (pf[2]) T.y += pf[2];
            const GY = new V3(0, land?.on ? land.foot(F) : 0, 0);                    // (the ground under this foot, on its way from one height to the other)
            // WHAT A FOOT DID ON THE GROUND RUNS OUT IN THE AIR, by the time of its flight and not by its height (that is won in two pictures: toes and wrist had sprung by 20 to 50 degrees in one). from, to: how much of the stand it left and of the one it comes to
            // still counts; swing: how much of its own hanging. then(z): where a place of a foot lay to the trunk when that stood at z
            const from = F.down ? 0 : 1 - smoother(F.u / 0.52), to = F.down ? 0 : smoother((F.u - 0.50) / 0.50), swing = F.down ? 0 : (1 - from) * (1 - to);
            const dn = hd ? dH : dF, then = (p, z) => { const a = th + (hd ? yh : yf) - p.th, x = p.x - mix(z.x, p.at?.[0] ?? z.x, onSpot), y = p.z - mix(z.z, p.at?.[1] ?? z.z, onSpot); return new V3(b.x + dn[0] + x * Math.cos(a) + y * Math.sin(a), 0, b.z + dn[1] - x * Math.sin(a) + y * Math.cos(a)); };
            // the toes' root and the ankle for a foot turned by `a` degrees, its toes rolled by `r`
            const ankle = (a, r) => { const Fp = L.back.clone().applyQuaternion(Dh.clone().multiply(qx(r * R))).add(T).add(GY), Dc = Dh.clone().multiply(qx(a * R)); return { Fp, Dc, A: Fp.clone().sub(L.foot.clone().applyQuaternion(Dc)) }; };
            const air = F.down ? 0 : ss(0, hd ? 0.34 : 0.20, F.u) * (1 - ss(hd ? 0.70 : mix(0.55, 0.84, ss(0.3, 1.1, C.v)), 1, F.u)), near = F.down ? 0 : mix(ss(0, 0.30, F.u), 1, ss(0.25, 1.1, C.v)) * (1 - ss(mix(0.70, 0.92, ss(0.25, 1.1, C.v)), 1, F.u)), give = (A, S, q, c, d_) => {
                // (not farther before her than she will set it down, nor farther behind than it left the ground: the foot is carried along until its place comes within reach. Both ends lie just outside of what she stands with, so nothing jumps when it lands)
                const f = ((T.x - S.x) * fwd.x + (T.z - S.z) * fwd.z) / mm, g = ((f > 0 ? softTop(f, c[0], c[1]) : -softTop(-f, d_[0], d_[1])) - f) * mm * near; T.addScaledVector(fwd, g); A.addScaledVector(fwd, g);
                const d = A.clone().sub(S), l = d.length(), o = 1 - (hd ? 0 : 0.12) * Math.pow(Math.sin(Math.PI * Math.pow(F.u, 0.8)), 2); T.addScaledVector(d, air * (softTop(l, q[0] * o * L.len, q[1] * o * L.len) / l - 1)); };        // (o: the elbow goes on opening until the paw comes down, it does not wait in the air with a stretched leg)
            // A FOOT IN THE AIR PASSES UNDER ITS HIP OR SHOULDER, NEVER THROUGH IT: there the leg has no direction, and the knee would topple from under the belly over the back within one step (in the first
            // hop after sitting up by 160 mm). Nearer than a folded leg is long the whole foot goes lower; before and behind it may rise again (a kick behind is higher than the hip)
            const under = (z_, top) => {
                if (F.down) return 0;
                const r = (hd ? 0.30 : 0.38) * L.len, z = Math.abs((z_.A.x - top.x) * fwd.x + (z_.A.z - top.z) * fwd.z), most = z < r ? -Math.max(0.17 * r, Math.sqrt(r * r - z * z)) : -0.17 * r + 1.2 * (z - r), o = (z_.A.y - top.y - most) / (4 * mm);
                return o < -6 ? 0 : Math.min(4 * mm * (o > 6 ? o : Math.log1p(Math.exp(o))) * smoother(F.u / 0.16) * smoother((1 - F.u) / 0.16), Math.max(0, T.y - 1.5 * mm));
            };
            let W, Z;
            if (hd) {
                const h = H(), r0 = 34 * C.om * clamp(turn / 40, 0, 1), up = (m) => ankle(turn + m, roll + 0.5 * m);
                const trail = () => mix(r0 * ss(0.80, 1.0, X) * (F.down ? 1 : from), Math.max(0, turn + 6), swing); roll = trail();                        // (off the ground the toes trail with the foot; they come down flat. The place of a foot is always its toes' tip)
                const out = (L_.kneeOut ?? 10) + (still * (po.kneeOut ?? 0)), pole = L.n0.clone().applyAxisAngle(YAX, L.side * out * R), leg = (z) => twoPieces(h, z.A, L.r1, L.ra, L.n0, Dp, pole);
                const back = (z) => { const q = new V3(0, -1, 0).applyQuaternion(leg(z).D1).applyQuaternion(DpI); const a = Math.atan2(-q.z, -q.y) / R; return a < -140 ? a + 360 : a; };        // (how far the thigh points behind her, degrees from the bound stance; counted from -140 to 220, where no thigh ever points: with the turn from 180 to -180 inside its range a search for a smaller angle ended there, and the knee stood on the other side for two pictures)
                if (!F.down) {
                    give(ankle(turn, roll).A, h, rh, L_.ahead?.h ?? [96, 124], L_.behind?.h ?? [150, 188]);
                    // under her belly the knee comes up no higher than the flank's fold: a foot that would push it over her back swings through lower, its heel down
                    const y0 = T.y, a0 = turn, TF = Array.isArray(L_.thighFwd) ? L_.thighFwd : [34, 64], low = (m) => { T.y = y0 * (1 - 0.92 * m); turn = a0 - 24 * m; roll = trail(); return -back(ankle(turn, roll)); }, m = raise(low, softTop(low(0), TF[0], TF[1]), 1); low(m);
                }
                const cap = Math.max(0, 118 - turn), len_ = (m) => up(m).A.distanceTo(h), l0 = len_(0), m1 = raise(len_, mix(softTop(l0, rh[0] * L.len, rh[1] * L.len), l0, air), cap);
                // and the thigh goes back no further than a hip lets it (degrees from the bound stance): instead the heel rises. Without this the far haunch stood up behind her tail when she stretched
                // (and never so high that the ankle comes nearer to the hip than a folded leg is long: past it the thigh toppled over to her back, and stood there while she came down from sitting up)
                const gone = (m) => back(up(m1 + m)), top_ = Math.max(0, cap - m1), near_ = (m) => len_(m1 + m) - L.fold;
                let room = top_; if (near_(0) <= 0) room = 0; else for (let i = 1; i <= 6; i++) if (near_(top_ * i / 6) < 0) { let a = top_ * (i - 1) / 6, b = top_ * i / 6; for (let it = 0; it < 9; it++) { const m = 0.5 * (a + b); if (near_(m) < 0) b = m; else a = m; } room = a; break; }
                const m2 = raise(gone, softTop(gone(0), TB[0], TB[1]), room) * ss(0.05, 0.45, C.om);
                turn += m1 + m2; roll += 0.5 * (m1 + m2); Z = ankle(turn, roll); const low_ = under(Z, h); if (low_ > 0) { T.y -= low_; Z = ankle(turn, roll); } W = leg(Z);
            } else {
                // the shoulder blade swings with the leg and slides on the ribs
                const S0 = K.place(K.at.get(L.j.blade)).p.clone(), pick = (a, r) => {
                    const z = ankle(a, r);
                    if (wash > 0) {
                        face(L, z, t, head, wash);
                        const tip = z.Fp.y - L.back.clone().applyQuaternion(Dh.clone().multiply(qx(r * R)).slerp(z.Dc, wash)).y;          // (on its way up and down the paw hangs: its toes stay over the ground)
                        if (tip < 0) { z.Fp.y -= tip; z.A.y -= tip; }
                    }
                    const rel = z.Fp.clone().sub(S0).applyQuaternion(DfI), lean = Math.atan2(-rel.z, -rel.y) - L.lean0, sig = sat((rec.blade?.share ?? 0.3) * lean, 0.5) * (1 - 0.6 * wash);
                    K.set(L.j.blade, Df.clone().multiply(qx(sig)), new V3(0, 0, sat(-lean, 1) * (rec.blade?.slide ?? 6) * mm).applyQuaternion(Df)); return z;
                };
                roll = (turn + 14 * clamp(turn / 60, 0, 1)) * swing;
                if (!F.down && wash < 1) { const z = pick(turn, roll); give(z.A, H(), rf, L_.ahead?.f ?? [46, 64], L_.behind?.f ?? [54, 74]); }
                // (only a paw left behind lifts the wrist. One that lies ahead lands on a nearly straight leg: a wrist that rises there goes forward too, away from the shoulder: the distance grew at first, and the search sprang from nothing to 34 degrees for a tenth of a millimetre)
                const len_ = (m) => { const z = pick(turn + m, roll + 0.5 * m); return z.A.distanceTo(H()); }, lift_ = (a, hi) => {
                    const l = len_(0), h = H(), c = 1 - ss(-12, 28, ((T.x - h.x) * fwd.x + (T.z - h.z) * fwd.z) / mm);
                    return c > 0.001 ? c * raise(len_, mix(softTop(l, rf[0] * L.len, rf[1] * L.len), l, a), hi) : 0;
                };
                let m1 = wash < 1 ? lift_(air, 76 * (1 - wash)) : 0;
                // (stood: how high the wrist would be if the paw stood there: at the place it left, seen from the trunk as it was then, and at the one it will come to)
                const stood = (p, z) => { const keep = T.clone(); T.copy(then(p, z)).add(reared); const m = lift_(0, 76); T.copy(keep); return m; };
                if (from > 0.001 && wash <= 0) m1 += from * above(stood(F.p, clock.body(F.lo)) - m1);
                if (to > 0.001 && wash <= 0 && F.end != null) m1 += to * above(stood(F.to, clock.body(Math.max(t, F.end))) - m1);
                turn += m1; roll += 0.5 * m1; Z = pick(turn, roll); const low_ = wash > 0 ? 0 : under(Z, H()); if (low_ > 0) { T.y -= low_; Z = pick(turn, roll); }
                W = twoPieces(H(), Z.A, L.r1, L.ra, L.n0, Df, L.n0.clone().applyAxisAngle(YAX, -L.side * ((L_.elbowOut ?? 6) + (L_.elbowWash ?? 26) * wash) * R));
            }
            K.set(L.j.up, W.D1); K.set(L.j.low, W.D2); K.set(L.j.ank, Z.Dc); K.set(L.j.can, Z.Dc.clone());
            // toes: flat while they stand, spread a little under the weight, together in the air
            const load = F.down ? mix(1, Math.pow(Math.sin(Math.PI * clamp(X, 0, 1)), 0.7), C.om) : 0, Dt = Dh.clone().multiply(qx(roll * R)), D5 = wash > 0 && !hd ? Dt.clone().slerp(Z.Dc, wash) : Dt;
            K.set(L.j.pas, D5); for (const p of L.like) K.set(p[0], D5); K.set(L.j.toe, D5.clone()); for (const p of L.like) K.set(p[1], D5.clone());
            halves(L);
            feet.push({ leg: L.key, down: F.down, x: X, miss: W.miss, open: W.open / R, fold: turn, toe: T.clone().add(GY), fet: Z.Fp, load });
        }
        nose(t, head, still);
        return { Dp, Df, feet, noseY, S };
    }

    // JOINTS THAT TAKE HALF OF A BEND (the shared skeleton's helpers: gluteal at the hip, patella at the knee, hock_pt, triceps at the shoulder, elbow_pt): the skin over a joint that folds a long way keeps its thickness
    function halves(L) {
        const sd = L.side > 0 ? '_L' : '_R', j = L.j;
        for (const [n, u, l] of L.hind ? [['gluteal', pel, j.up], ['patella', j.up, j.low], ['hock_pt', j.low, j.ank]] : [['triceps', j.blade, j.up], ['elbow_pt', j.up, j.low]]) {
            const h = J(n + sd); if (!h) continue;
            const c = J(l), D = J(u).D.clone().slerp(c.D, 0.5), at = h.p0.clone().sub(c.p0).applyQuaternion(D).add(c.p), pa = K.list[h.parent];
            if (n === 'gluteal') {
                // the haunch stays round when the leg pushes off behind her: its skin fills the hollow the thigh leaves (a muscle that has shortened)
                const v = new V3(0, -1, 0).applyQuaternion(c.D).applyQuaternion(J(u).D.clone().invert()), e = ss(18, 72, Math.atan2(-v.z, -v.y) / R), G = L_.haunch ?? [5, 7, -3];
                at.add(new V3(L.side * G[0], G[1], G[2]).multiplyScalar(e * mm).applyQuaternion(J(u).D));
            }
            if (n === 'hock_pt' && L_.hockIn) { const f = J(u).D.clone().invert().multiply(c.D), e = ss(L_.hockIn[0], L_.hockIn[1], -2 * Math.atan2(f.x, f.w) / R); at.add(new V3(0, L_.hockIn[2], L_.hockIn[3]).multiplyScalar(e * mm).applyQuaternion(D)); }          // (a folded ankle: the skin over the tendon sinks in behind the joint. from, to: degrees of the fold; up, ahead: mm)
            K.set(h.name, D, at.sub(h.off.clone().applyQuaternion(pa.D).add(pa.p)));
        }
    }
    // A PAW THAT WASHES: up beside the cheek to behind the eye, then down over the cheek and the nose; at the mouth it is licked. Both go together, one a little after the other; the places are mm of the head's own frame (its left)
    const WA = L_.wash ?? { hz: 1.9, at: [[6, -36, 40], [21, -30, 27], [27, -12, 8], [22, 9, -2], [20, -2, 16], [14, -18, 34], [7, -30, 43]], lick: 0.3 };
    const wcur = [0, 1, 2].map((k) => cyclic(WA.at.map((p, i) => [i / WA.at.length, p[k]]), 1)), E0 = L_.eyes;
    function face(L, z, t, head, w) {
        const c = t * WA.hz - (L.side < 0 ? 0.06 : 0), n = Math.floor(c), u = c - n, f = u < WA.lick ? 0.07 * Math.sin(TAU * 2 * u / WA.lick) * Math.pow(Math.sin(Math.PI * u / WA.lick), 2) : way((u - WA.lick) / (1 - WA.lick), 0.22, 0.30), p = new V3(L.side * wcur[0](f), wcur[1](f), wcur[2](f)).multiplyScalar(mm).add(new V3(...E0)).sub(head.p0).applyQuaternion(head.D).add(head.p);
        // food held in both hands at the teeth: rec.rodent.hold { at, dir, palm }, brought a little nearer and farther as he bites
        const HO = rec.rodent?.hold, hw = HO ? told('hold', t, 0) / Math.max(told('hold', t, 0) + told('wash', t, 0), 1e-6) : 0;
        if (hw > 0) p.lerp(new V3(L.side * HO.at[0], HO.at[1] - 0.8 * Math.sin(TAU * 0.55 * t) - 0.5, HO.at[2] + 0.5 * Math.sin(TAU * 0.55 * t + 1)).multiplyScalar(mm).add(new V3(...E0)).sub(head.p0).applyQuaternion(head.D).add(head.p), hw);
        // the paw reaches it from below and before, its hollow toward the face
        const dir = new V3(0, 0.92, 0.38 - 0.5 * ss(0.2, 0.6, f) * (1 - ss(0.6, 0.95, f))).applyQuaternion(head.D).normalize(), palm = new V3(-L.side * 0.75, 0, -0.66).applyQuaternion(head.D); if (hw > 0) { dir.lerp(new V3(L.side * HO.dir[0], HO.dir[1], HO.dir[2]).applyQuaternion(head.D), hw).normalize(); palm.lerp(new V3(L.side * HO.palm[0], HO.palm[1], HO.palm[2]).applyQuaternion(head.D), hw); }
        const D0 = L.foot.clone().normalize(), n0 = new V3(0, -1, 0);
        const m0 = new THREE.Matrix4().makeBasis(D0, new V3().crossVectors(n0, D0).normalize(), n0.clone().addScaledVector(D0, -n0.dot(D0)).normalize()), pn = palm.addScaledVector(dir, -palm.dot(dir)).normalize(), m1 = new THREE.Matrix4().makeBasis(dir, new V3().crossVectors(pn, dir).normalize(), pn);
        const Dw = new Q().setFromRotationMatrix(m1).multiply(new Q().setFromRotationMatrix(m0).invert());
        const k = ss(0, 1, w), Fw = p.addScaledVector(pn, -4 * mm), Dc = z.Dc.clone().slerp(Dw, k), Fp = z.Fp.clone().lerp(Fw, k); Fp.y += 30 * mm * Math.sin(Math.PI * k); z.Dc = Dc; z.Fp = Fp; z.A = Fp.clone().sub(L.foot.clone().applyQuaternion(Dc));
    }
    // THE NOSE NEVER RESTS: two to eight twitches a second, in runs, up and in; the halves of the lip go with it
    let twitch = 0;
    function nose(t, head, still) {
        const run = 0.35 + 0.65 * ss(-0.35, 0.25, D_[8](t * 1.7)), hz = L_.twitch ?? 4.2;
        twitch = run * (0.5 - 0.5 * Math.cos(TAU * hz * t + 0.8 * D_[9](t * 2))) * (0.4 + 0.6 * still);
        if (K.has('nose')) K.set('nose', head.D.clone().multiply(qx(-4.5 * twitch * R)), new V3(0, 0.75 * twitch * mm, -0.35 * twitch * mm).applyQuaternion(head.D));
    }
    // the lips: the split upper one draws apart and up from the teeth as the jaw (o degrees) opens, and is pulled to the side she grinds on
    function lips(D, o, slide) {
        const k = clamp(o / 30, 0, 1);
        for (const [n, s] of [['lip_up_L', 1], ['lip_up_R', -1]]) if (K.has(n)) K.set(n, D.clone().multiply(qz(-s * 2.0 * twitch * R)), new V3(s * (0.25 * twitch + 0.55 * k) + 0.05 * slide, 0.45 * twitch + 1.3 * k, -0.7 * k).multiplyScalar(mm).applyQuaternion(D));
        const jw = J(rec.jaw ?? 'jaw'); if (jw) for (const n of ['lip_lo_L', 'lip_lo_R']) if (K.has(n)) K.set(n, jw.D.clone());
    }
    // which way his hips point at step k (k / 60 s): as far as his feet have carried them round (the same as in solve; a tail that lies on the ground is drawn after them). What the feet say of a step is kept: it is asked for three times
    const kept = [], round_ = (a) => a - TAU * Math.round(a / TAU);
    function feetAt(k) {
        const b = clock.body(k / 60), way_ = b.x + 7 * b.z + 31 * b.th, e = kept[k & 15]; if (e && e.k === k && e.way_ === way_) return e.y;
        const y = legs.map((L) => { const F = clock.foot(L, k / 60); return F.p.th + (F.down ? 0 : round_(F.to.th - F.p.th) * smoother(F.u)); }); kept[k & 15] = { k, way_, y }; return y;
    }
    function hipsAt(k) {
        const th = clock.body(k / 60).th; let yh = 0, yf = 0;
        for (const [d, w] of [[-2, 0.125], [0, 0.25], [2, 0.125]]) { const y = feetAt(Math.max(0, k + d)); for (const L of legs) if (L.hind) yh += w * round_(y[L.i] - th); else yf += w * round_(y[L.i] - th); }
        return th + yh + 0.24 * round_(yf - yh);
    }
    return { solve, lips, hipsAt };
}
