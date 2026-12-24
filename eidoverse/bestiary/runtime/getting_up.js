// getting_up.js: HOW A HOOFED ANIMAL LIES DOWN ON FOLDED LEGS AND GETS UP AGAIN. A cow comes up onto her wrists with a lunge ahead; the hind hooves are gathered under the belly and stay
// where they are; the rump goes up to its full height, the back slopes by thirty degrees, THE WRISTS DO NOT MOVE; then one foreleg: wrist up and far ahead, the cannon hangs, the hoof is set down before her; the breast begins to rise; the other
// foreleg; last the back is level and the head comes up. Lying down is the same way back. A pig gets up the other way round: both forehooves first, sits like a dog, then the rump (lying down it kneels like all the others);
// a horse stretches one foreleg out and then the other, the knee going round the breast, and heaves himself up in one go on straight knees.
// EVERYTHING STANDS ON SOMETHING: a wrist, a hock or a hoof has its place on the ground and keeps it, the joints above follow from it and from where the trunk is. A trunk that looks for its height on legs that fold by angles
// throws the breast up by half a metre in a sixth of a second.
// THE TIME BELONGS TO THE BODY: nobody of a hundred kilograms is up in half a second. const s = c.animal.pose('lie', { in: 1.2 }) gives back the seconds he will need (never less than his size allows; more when told so); c.animal.takes('stand') says it without telling him.
// quadruped.js calls it for whoever has `lying` in his table and a stance with `lie`; nobody else ever comes here.
//   rec.lying.way = { first: 'hind' (default) | 'fore', sits: 0..1 with 'fore': how far he sits up like a dog before the rump follows (1: a pig), up: seconds he needs at least to get up, down: to lie down, ahead: how far behind his standing place the breast is while he kneels (metres), slide: 0..1 how much of the lunge the wrists slide instead of the trunk going ahead,
//                     elbow: degrees the upper arm is folded while he kneels, lean: degrees the forearm leans ahead then, bow: how much of the back's slope the loin takes, around: degrees the knee swings out round the breast when he stretches a foreleg out, swing: { up, low, can, pas, toe } the foreleg in the middle of its way, degrees from how it stands }
//   rec.lying.belly = [breast, hips]: how high their joints stand over the ground, metres, when he lies ON HIS BELLY (a pig): that decides how low he lies, and his legs reach down from there; without it he is set down on his folded legs.   rec.lying.toe = { f, h }: how thick a hoof is under its joint while he lies
const THREE = globalThis.THREE, V3 = THREE.Vector3, Q = THREE.Quaternion, R = Math.PI / 180;
const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), mix = (a, b, k) => a + (b - a) * k;
const ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const soft = (x) => { const t = clamp(x, 0, 1); return t * t * t * (t * (6 * t - 15) + 10); }, over = ([a, b], v) => soft((v - a) / (b - a));
const qx = (a) => new Q().setFromAxisAngle(new V3(1, 0, 0), a), qz = (a) => new Q().setFromAxisAngle(new V3(0, 0, 1), a);
const ZERO = new V3();

export function gettingUp({ K, J, rec, legs, long, twoPieces, ground }) {
    const N = rec.lying, W = N.way ?? {}, chest0 = J(rec.spine.at(-1)).p0, T = Math.sqrt(chest0.y), takes = { up: W.up ?? 2.35 * T, down: W.down ?? 2.8 * T };
    const M = { up: -14, low: -82, can: 38, pas: 44, toe: 56, ...(W.swing ?? {}) }, fores = legs.filter((L) => !L.hind), tail0 = rec.tail?.length ? J(rec.tail[0]).p0 : null, pel0 = J(rec.pelvis ?? 'pelvis').p0;
    // when what happens, as shares of the way up (0 he lies, 1 he stands; the time runs evenly over it)
    const HIND = { kneel: [0, 0.18], gather: [0.09, 0.36], hips: [0.02, 0.54], first: [0.47, 0.67], second: [0.62, 0.81], chest: [0.42, 0.96], ahead: [0.50, 0.97] };
    // (sits: how far he sits up like a dog before the rump follows: 1 a pig; a horse hardly: the rump heaves up while the breast still rises)
    const sits = W.sits ?? 1, to_ = (a, b) => a.map((x, i) => mix(x, b[i], sits)), FORE = { kneel: [2, 3], gather: to_([0.34, 0.60], [0.46, 0.72]), hips: to_([0.32, 0.88], [0.42, 0.94]), first: to_([0.02, 0.28], [0.02, 0.23]), second: to_([0.15, 0.42], [0.15, 0.37]), chest: to_([0.20, 0.86], [0.12, 0.52]), ahead: [0.30, 0.92] };
    // ---- kneeling: the forearm upright on the wrist, the upper arm folded a little: that gives the height of the breast and the wrists' place under it
    const armAt = (L, blade, up, low, lower = L.ra) => { const H = L.s0.clone().applyQuaternion(qx(blade * R)).add(L.B0), E = L.r1.clone().applyQuaternion(qx(up * R)).add(H); return { H, E, A: lower.clone().applyQuaternion(qx(low * R)).add(E) }; };
    const lean = W.lean ?? 5, L0 = fores[0], on = armAt(L0, N.fKneel?.blade ?? 8, W.elbow ?? 20, 0), arm = L0.ra.length(), low = on.E.y - N.thick.f[0] - arm * Math.cos(lean * R);
    const ahead = -(W.ahead ?? 0.36 * L0.line), wrist = ahead + on.E.z + arm * Math.sin(lean * R), down = armAt(L0, N.f.blade, N.f.up, N.f.low).A.z, lain = mix(wrist - down, ahead, W.slide ?? 0.45);
    // the way as it runs in time: `lie` comes softened at both ends (smoother()); here its even share again
    const even = (y) => { if (y <= 0) return 0; if (y >= 1) return 1; let a = 0, b = 1; for (let i = 0; i < 40; i++) { const m = 0.5 * (a + b); if (soft(m) < y) a = m; else b = m; } return 0.5 * (a + b); };
    // a foreleg that stands on its hoof under a low breast: elbow and knee fold together. How far the knee, for a hoof d from the shoulder (much: how much of it the knee takes: a horse pushes himself up on straight knees)
    const kneeOf = (L, d, much = 1.25) => {
        const l1 = L.r1.length(), far = (f) => L.ra.clone().add(L.rb.clone().applyQuaternion(qx(0.56 * f))).add(L.rc.clone().applyQuaternion(qx(f))).length();
        const h = (f) => { const l2 = far(f), k = clamp((l1 * l1 + l2 * l2 - d * d) / (2 * l1 * l2), -1, 1); return f - much * Math.max(0, L.open0 - Math.acos(k)); };
        let a = 0, b = 2.5; if (h(0) >= 0) return 0;
        for (let i = 0; i < 26; i++) { const m = 0.5 * (a + b); if (h(m) < 0) a = m; else b = m; }
        return 0.5 * (a + b);
    };
    const line_ = (L, f) => L.ra.clone().add(L.rb.clone().applyQuaternion(qx(0.56 * f))).add(L.rc.clone().applyQuaternion(qx(f)));
    // (how far the knee is folded when the fetlock is just so far from the elbow: exactly; straight is straight)
    const foldFor = (L, d) => { if (line_(L, 0).length() <= d) return 0; let a = 0, b = 2.75; for (let i = 0; i < 24; i++) { const m = 0.5 * (a + b); if (line_(L, m).length() > d) a = m; else b = m; } return 0.5 * (a + b); };
    // (floor: how high its elbow lay: under a trunk that lies nearly on the ground it does not go lower than that; the wrist opens instead)
    const onHoof = (L, H, G, body, D5, D6, floor, much) => {
        let f = kneeOf(L, H.distanceTo(G), much); const V = twoPieces(H, G, L.r1, line_(L, f), L.n0, body, L.n0); let A = V.D1, B = V.D2;
        if (floor != null) {
            const s = L.r1.clone().applyQuaternion(A), l = s.length(), E = s.clone().add(H), e = floor - E.y + ground(E.x, E.z), up = 0.5 * (e + Math.sqrt(e * e + 4e-5)), back = new V3(0, 0, -1).applyQuaternion(body).setY(0).normalize(), side = new V3(-back.z, 0, back.x), x = s.dot(side), y = Math.min(s.y + up, 0.5 * l);
            const s1 = side.multiplyScalar(x).addScaledVector(back, Math.sqrt(Math.max(1e-9, l * l - y * y - x * x))); s1.y = y;
            const to = G.clone().sub(s1).sub(H); f = foldFor(L, to.length()); A = new Q().setFromUnitVectors(s.normalize(), s1.normalize()).multiply(A); B = new Q().setFromUnitVectors(line_(L, f).applyQuaternion(B).normalize(), to.normalize()).multiply(B);
        }
        const lat = new V3(1, 0, 0).applyQuaternion(B), o = (a) => new Q().setFromAxisAngle(lat, a).multiply(B);
        return [A, B, o(0.56 * f), o(f), D5, D6];
    };
    // a leg on its way keeps clear of the ground: where one of its joints would lie lower than its flesh is thick, wrist (hock) goes straight up by what is missing, elbow (stifle) folds on its own side, the foot keeps the way it is turned
    const flesh = (L) => { const r = N.thick[L.hind ? 'h' : 'f']; return [r[0], r[0], r[1], (N.toe?.[L.hind ? 'h' : 'f'] ?? 0.9 * L.D0.y) + 0.008, 0.012]; }, toeOf = (L) => L.D0.clone().sub(L.F0), tipOf = (L) => L.T0.clone().sub(L.D0);
    // (hinge: with the trunk still low the stifle has no room to give way downward: it stays where it lies and the shin turns up about it)
    const lifted = (L, H, D, w, body, hinge = false) => {
        if (w <= 0) return D;
        const E = L.r1.clone().applyQuaternion(D[0]).add(H), A = L.ra.clone().applyQuaternion(D[1]).add(E), P = [A]; for (const [v, q] of [[L.rb, D[2]], [L.rc, D[3]], [toeOf(L), D[4]], [tipOf(L), D[5]]]) P.push(v.clone().applyQuaternion(q).add(P.at(-1)));
        const r = flesh(L); let d = -1; P.forEach((q, i) => { d = Math.max(d, r[i] - q.y + ground(q.x, q.z)); });
        const need = 0.5 * (d + Math.sqrt(d * d + 4e-5)) * w; if (need < 1e-5) return D;
        if (hinge) {
            const B = A.clone().sub(E), l = B.length(), y = clamp(B.y + need, -0.999 * l, 0.90 * l), q = Math.hypot(B.x, B.z) || 1e-9, k = Math.sqrt(l * l - y * y) / q, B1 = new V3(B.x * k, y, B.z * k);
            return [D[0], new Q().setFromUnitVectors(B.normalize(), B1.normalize()).multiply(D[1]), ...D.slice(2)];
        }
        const S = E.clone().sub(H), B = A.clone().sub(E), to = A.clone().add(new V3(0, need, 0)), l1 = S.length(), l2 = B.length(), n = to.clone().sub(H), far = clamp(n.length(), Math.abs(l1 - l2) * 1.02 + 1e-4, (l1 + l2) * 0.999); n.normalize();
        const out = n.clone().cross(S.clone().cross(B).multiplyScalar(1 / (l1 * l2)).addScaledVector(L.nf.clone().applyQuaternion(body), 0.6)).normalize(), x =          // (folded right up, thigh and shin lie on one another and their plane has no direction: there his own cross axis gives it)
            (l1 * l1 - l2 * l2 + far * far) / (2 * far), E1 = H.clone().addScaledVector(n, x).addScaledVector(out, Math.sqrt(Math.max(0, l1 * l1 - x * x))), A1 = H.clone().addScaledVector(n, far);
        return [new Q().setFromUnitVectors(S.normalize(), E1.clone().sub(H).normalize()).multiply(D[0]), new Q().setFromUnitVectors(B.normalize(), A1.clone().sub(E1).normalize()).multiply(D[1]), ...D.slice(2)];
    };
    // (lying on his belly: the leg reaches just down to the ground, by the same fold)
    const touch = (L, H, D, body) => {
        const E = L.r1.clone().applyQuaternion(D[0]).add(H), P = [L.ra.clone().applyQuaternion(D[1]).add(E)]; for (const [v, q] of [[L.rb, D[2]], [L.rc, D[3]]]) P.push(v.clone().applyQuaternion(q).add(P.at(-1)));
        const r = flesh(L); let d = -1; P.forEach((q, i) => { d = Math.max(d, r[i] - q.y + ground(q.x, q.z)); });
        const V = twoPieces(H, P[0].clone().add(new V3(0, d, 0)), L.r1, L.ra, L.nf, body, L.nf); return [V.D1, V.D2, ...D.slice(2)];
    };
    // STRETCHING A FORELEG OUT UNDER A TRUNK THAT STILL LIES (horse, pig): the hoof goes low over the ground from where it lay under the elbow to its place before him and unrolls on the way; the elbow stays where it is, and the knee rises by as much as that needs
    const reach = (L, k, lies, S, { H, G, D5, D6, turn }, s) => {
        const x = soft(s), U = lies[0].clone().slerp(S[0], soft((s - 0.15) / 0.85)), E = L.r1.clone().applyQuaternion(U).add(H);
        const roll = (a, was, end) => was.clone().slerp(turn.clone().multiply(qz(L.side * (N.f.out ?? 0) * (1 - x) * R)).multiply(qx(a * (1 - x) * R)), ss(0, 0.3, s)).slerp(end, ss(0.6, 1, s));
        const pa = roll(N.f.pas, k.D[4], D5), to = roll(N.f.toe, k.D[5], D6), d1 = toeOf(L).applyQuaternion(pa), d2 = tipOf(L).applyQuaternion(to), r = flesh(L), F = k.F.clone().lerp(G, x);
        const e = Math.max(r[2], r[3] - d1.y, r[4] - d1.y - d2.y) + ground(F.x, F.z) + 0.05 * L.line * Math.sin(Math.PI * s) ** 2 - F.y; F.y += 0.5 * (e + Math.sqrt(e * e + 4e-5)) * ss(0, 0.15, s) * (1 - ss(0.88, 1, s));
        const v = F.sub(E), f = foldFor(L, v.length()), v0 = line_(L, f), v1 = v.clone().applyQuaternion(turn.clone().invert()); let B = turn.clone().multiply(qx(Math.atan2(v0.z, -v0.y) - Math.atan2(v1.z, -v1.y)));
        B = new Q().setFromUnitVectors(v0.applyQuaternion(B).normalize(), v.normalize()).multiply(B);
        B = new Q().setFromAxisAngle(v, -L.side * (W.around ?? 38) * R * Math.sin(Math.PI * s) ** 2).multiply(B);                      // (the knee goes round the breast, not through it)
        const lat = new V3(1, 0, 0).applyQuaternion(B), o = (a) => new Q().setFromAxisAngle(lat, a).multiply(B);
        return mixD(lies, [U, B, o(0.56 * f), o(f), pa, to], soft(s / 0.3));
    };
    const mixD = (A, B, k) => A.map((q, i) => q.clone().slerp(B[i], k));

    return {
        takes, lain, ahead, low, wrist, touch, belly: N.belly ?? null, toe: (L) => N.toe?.[L.hind ? 'h' : 'f'] ?? 0.9 * L.D0.y,
        // (nobody of his weight is on his feet in the half second a stance may be told: he takes the time he needs, or longer when told so)
        time: (from, to, d) => (Math.abs(from - to) < 1e-6 ? d : Math.max(d, to < from ? takes.up : takes.down)),
        // (who puts his forehooves out first keeps it up and only nods a little when the rump heaves)
        dip: (lie, rising) => { const v = 1 - even(lie); if (rising && W.first === 'fore') return 0.3 * ss(FORE.hips[0], FORE.hips[0] + 0.25, v) * (1 - ss(0.72, 1, v)); return 1.6 * ss(0, 0.42, v) * (1 - ss(0.66, 1, v)) + 0.5 * ss(0, 0.10, v) * (1 - ss(0.1, 0.4, v)); },       // (the head: low and ahead for the lunge, lowest when the forelegs change, up last)
        // where he is on the way: lie 1 .. 0; rising: he gets up from lying (1), or lies down (0)
        at(lie, rising) {
            const v = 1 - even(lie), P = W.first === 'fore' && rising ? FORE : HIND, a = over(P.kneel, v), c = over(P.chest, v), h = over(P.hips, v), g = over(P.gather, v), z = mix(mix(lain, ahead, a), 0, over(P.ahead, v)), was = {}, base = new V3(), turn = new Q();
            const own = {
                v, z, rising, lain, bow: (W.bow ?? 0.40) * ss(0.12, 0.40, v) * (1 - ss(0.86, 1, v)), holds: 1 - ss(0.90, 1, v), blade: 1 - c, bladeAt: mix(N.f.blade, N.fKneel?.blade ?? 8, P === HIND ? a : c),
                // the trunk lies: remember where every leg touches the ground and how high the trunk is there
                lies(lieY, b, Dth) {
                    base.set(b.x, 0, b.z); turn.copy(Dth); own.y0 = { ...lieY };
                    for (const L of legs) { const j = L.j, D = [j.up, j.low, j.ank, j.can, j.pas, j.toe].map((n) => J(n).D.clone()), e = J(j.low).p; was[L.i] = { D, A: J(j.ank).p.clone(), E: e.y - ground(e.x, e.z), F: J(j.pas).p.clone() }; }
                },
                // how much lower than standing breast and hips are now
                heights() {
                    const f = mix(mix(own.y0.f, -low, a), 0, c); let y = mix(own.y0.h, 0, h);
                    // (sitting like a dog the rump's hind end would tip into the ground: by as much as the back is steeper than it was lying)
                    if (P === FORE && tail0) { const p = Math.atan2(y - f, long) - Math.atan2(own.y0.h - own.y0.f, long); if (p < 0) y += -Math.sin(p) * Math.abs(pel0.z - tail0.z) * (1 - h); }
                    return { f, h: y };
                },
                // (his rump tips down when the breast rises first: the tail does not go into the ground with it)
                tail: (pitch) => (own.y0 ? -Math.min(0, pitch - Math.atan2(own.y0.h - own.y0.f, long)) : 0),
                // a foreleg: on its wrist, on its way ahead, on its hoof
                fore(L, { H, Df, G, D5, D6, std }) {
                    const k = was[L.i], [s0, s1] = L.side < 0 ? P.first : P.second, s = clamp((v - s0) / (s1 - s0), 0, 1), to = new V3(mix(L.G0.x, L.B0.x, 0.3), k.A.y, wrist).applyQuaternion(turn).add(base), at = k.A.clone().lerp(to, a);
                    let D = null;
                    if (s < 1) {
                        const V = twoPieces(H, at, L.r1, L.ra, L.nf, Df, L.nf), w = ss(0, 0.08, v), k_ = [k.D[0].clone().slerp(V.D1, w), k.D[1].clone().slerp(V.D2, w)];
                        D = [k_[0], k_[1], k_[1].clone().slerp(k.D[3], 0.5), k.D[3], k.D[4], k.D[5]];
                        if (s > 0 && P === HIND) { const o = (n) => turn.clone().multiply(qz(L.side * 4 * R)).multiply(qx(M[n] * R)); D = mixD(D, [o('up'), o('low'), o('low').slerp(o('can'), 0.5), o('can'), o('pas'), o('toe')], soft(s / 0.72)); }
                    }
                    if (s > 0) {
                        const S = mixD(onHoof(L, H, G, Df, D5, D6, P === FORE ? k.E : null, P === FORE ? mix(1.25, 0.25, over([0.36, 0.66], v)) : 1.25), std, ss(0.84, 1, v));
                        if (P === FORE && D) return { D: reach(L, k, D, S, { H, G, D5, D6, turn }, s), stands: s };
                        D = D ? mixD(D, S, soft((s - 0.24) / 0.76)) : S;
                    }
                    return { D: lifted(L, H, D, ss(0, 0.14, s) * (1 - ss(0.88, 1, s)), Df), stands: s };
                },
                // a hind leg: lies on its hock, is gathered, stands on its hoof (std: how the walking program stands it there)
                back(L, { H, Dp, std }) {
                    if (g >= 1) return { D: std, stands: 1 };
                    const k = was[L.i], V = twoPieces(H, k.A.clone().add(new V3(0, 0, 0.8 * (z - lain)).applyQuaternion(turn)), L.r1, L.ra, L.nf, Dp, L.nf), w = ss(0, 0.08, v), D = [k.D[0].clone().slerp(V.D1, w), k.D[1].clone().slerp(V.D2, w), k.D[2], k.D[3], k.D[4], k.D[5]];
                    return { D: g > 0 ? lifted(L, H, mixD(D, std, g), ss(0, 0.14, g) * (1 - ss(0.88, 1, g)), Dp, P === FORE) : D, stands: g };
                },
            };
            return own;
        },
    };
}
