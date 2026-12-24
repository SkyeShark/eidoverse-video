// twig_hold.js: HOW A LONG LOW LIZARD HOLDS ON IN TWIGS. Called by squamate.js for any lizard whose numbers bring `hold`.
//
//   c.perch({ path: [[x, y, z], ...], radius: 0.006, at: 0.62, wind: { from: 176, to: 322, turns: 1.6, side: 1 }, speed: 0 });     c.perch(null);
//
//   path     the twig's middle line in the scene, from behind her to before her; radius: its thickness in metres, one number or one for every mark
//   at       where on it her middle lies (0 its beginning .. 1 its end)
//   wind     which piece of her tail goes round the twig (millimetres of life behind the snout), how often, which way round; false: the tail lies along it
//   speed    metres a second she creeps along it (0: she holds still, breathes, looks about); hand after foot, each holds its place on the bark until it is its turn
// Her axis is laid along the twig joint by joint: each piece is turned toward the place where the next joint belongs, so lengths stay hers whatever the twig does. The tail's winding stays where it is on the twig and she draws her tail through it.
// Hands and feet grip from her two sides: palm on the bark, toes slanting forward and down round it, bent as the twig is round.
const THREE = globalThis.THREE;
const TAU = Math.PI * 2, RAD = Math.PI / 180, clamp = (x, a, b) => Math.max(a, Math.min(b, x)), mix = (a, b, k) => a + (b - a) * k, soft = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

export function twigHold(life) {
    const { R, P0, S, tip, N, NF, extra, controls } = life, H = R.hold, V3 = THREE.Vector3, Qt = THREE.Quaternion, told = [], UP = new V3(0, 1, 0);

    /** the turn that brings z to d and y as near to up as it can */
    const m4 = new THREE.Matrix4(), ex = new V3(), ey = new V3(), ez = new V3();
    const facing = (d, up, out) => { ez.copy(d).normalize(); ex.crossVectors(up, ez).normalize(); ey.crossVectors(ez, ex); return out.setFromRotationMatrix(m4.makeBasis(ex, ey, ez)); };

    function prepare(o) {
        const pts = o.path.map((p) => life.local(p)), M = life.M(), rad = (Array.isArray(o.radius) ? o.radius : pts.map(() => o.radius ?? 0.006)).map((r) => r / M);
        const n = 1200, cv = new THREE.CatmullRomCurve3(pts, false, 'centripetal'), P = [], T = [], Nn = [], r = [], raw = cv.getPoints(n);
        let next = 0, gone = 0;
        for (let i = 0; i < n; i++) {                                                    // a mark every millimetre
            const a = raw[i], b = raw[i + 1], l = a.distanceTo(b);
            while (next <= gone + l) { const f = l ? (next - gone) / l : 0, q = (i + f) / n * (rad.length - 1), k = Math.min(rad.length - 2, Math.floor(q)); P.push(a.clone().lerp(b, f)); r.push(rad.length > 1 ? mix(rad[k], rad[k + 1], q - k) : rad[0]); next += 1; }
            gone += l;
        }
        for (let i = 0; i < P.length; i++) T.push(P[Math.min(P.length - 1, i + 2)].clone().sub(P[Math.max(0, i - 2)]).normalize());
        let up = UP.clone();
        for (let i = 0; i < P.length; i++) { up.lerp(UP, 0.04); up.addScaledVector(T[i], -up.dot(T[i])).normalize(); Nn.push(up.clone()); }              // her back looks up as far as the twig lets it
        return { P, T, N: Nn, r, last: P.length - 1, middle: (o.at ?? 0.6) * (P.length - 1), wind: o.wind === false ? null : { ...H.wind, ...(o.wind || {}) }, v: (o.speed ?? 0) / M, t0: life.at(), feet: { ...H.feet, ...(o.feet || {}) } };
    }
    const at = (list, u, last) => { const i = clamp(Math.floor(u), 0, last - 1), f = clamp(u - i, 0, 1); return typeof list[0] === 'number' ? mix(list[i], list[i + 1], f) : list[i].clone().lerp(list[i + 1], f); };
    const tall = (s) => { let y = P0[NF - 1].y; if (s <= S[0]) { for (let j = NF - 1; j > 0; j--) if (s <= S[j - 1]) { y = mix(P0[j].y, P0[j - 1].y, clamp((s - S[j]) / (S[j - 1] - S[j]), 0, 1)); break; } return Math.max(1, y - H.belly); } y = P0[N - 1].y; let a = 0; for (let j = NF; j < N; j++) { if (s <= S[j]) { y = mix(P0[a].y, P0[j].y, clamp((s - S[a]) / (S[j] - S[a]), 0, 1)); break; } a = j; } return Math.max(0.6, y - 0.3 - H.belly * soft(150, 116, s)); };        // how high the middle of her stands over what she lies on

    extra.push((c) => {
        const now = told.filter((q) => q.t <= c.t).at(-1)?.v;
        if (!now) return;
        const D = now, gone = D.v * (c.t - D.t0), u0 = D.middle + gone, W = D.wind, lay = [];
        // ---- where every place of her lies along the twig and round it: straight on before the hips, winding behind them. The winding is a thing of the twig: it stays where it is while she goes
        const winding = (u) => { if (!W) return 0; const a = D.middle - (W.from - R.middle), b = D.middle - (W.to - R.middle) * 0.86, x = clamp((a - u) / (a - b), -0.2, 1.4), k = x < 0 ? 0 : x < 0.34 ? x * x / 0.68 : x - 0.17; return (W.side ?? 1) * TAU * W.turns * k / 0.83; };
        const spot = (s, u, f) => { const T = at(D.T, u, D.last), Nu = at(D.N, u, D.last).normalize(), L = new V3().crossVectors(Nu, T).normalize(), o = Nu.multiplyScalar(Math.cos(f)).addScaledVector(L, Math.sin(f)); return { p: at(D.P, u, D.last).addScaledVector(o, at(D.r, u, D.last) + tall(s)), out: o }; };
        const sway = (s) => (D.v ? 1 : 0.35) * H.sway * RAD * Math.sin(TAU * (gone / H.stride) + (s - 40) / 26) * soft(30, 50, s) * soft(130, 112, s);
        const marks = [...Array.from({ length: NF }, (_, j) => S[j]), 0], back = [...Array.from({ length: N - NF }, (_, i) => S[NF + i]), tip.s];
        for (const s of marks) lay.push(spot(s, u0 + (R.middle - s), sway(s)));
        const rear = []; let u = u0 + (R.middle - S[0]), s = S[0];
        for (const e of back) { while (s < e - 1e-6) { const d = Math.min(1, e - s), f0 = winding(u), f1 = winding(u - 0.5), q = (at(D.r, u, D.last) + tall(s)) * Math.abs(f1 - f0) / 0.5; u -= d / Math.sqrt(1 + q * q); s += d; } rear.push(spot(e, u, winding(u))); }
        // ---- the joints, one after the other, each piece turned toward where the next one belongs
        const { O, Q } = c, q0 = new Qt(), q1 = new Qt(), d = new V3(), z = new V3(), [yaw, pitch, roll] = c.look;
        O[0].copy(lay[0].p);
        for (let j = 0; j < NF; j++) {
            if (j) O[j].copy(P0[j]).sub(P0[j - 1]).applyQuaternion(Q[j - 1]).add(O[j - 1]);
            const e = j + 1 < NF ? P0[j + 1] : new V3(0, P0[j].y, R.snout); d.copy(lay[j + 1].p).sub(O[j]); z.copy(e).sub(P0[j]);
            Q[j].copy(facing(d, lay[j].out.clone().add(lay[j + 1].out), q0)).multiply(facing(z, UP, q1).invert());
            const w = [0.18, 0.45, 1][j - NF + 3] ?? 0, lift = H.raise[j - NF + 3] ?? 0;
            if (w) Q[j].multiply(q0.setFromAxisAngle(UP, yaw * w)).multiply(q1.setFromAxisAngle(d.set(1, 0, 0), -(pitch * w + lift * RAD))).multiply(q0.setFromAxisAngle(d.set(0, 0, 1), roll * w));
        }
        for (let j = NF; j < N; j++) {
            const p = j === NF ? 0 : j - 1; O[j].copy(P0[j]).sub(P0[p]).applyQuaternion(Q[p]).add(O[p]);
            const e = j + 1 < N ? P0[j + 1] : new V3(0, P0[j].y, R.snout - tip.s), nx = rear[j - NF + 1], here = rear[j - NF]; d.copy(O[j]).sub(nx.p); z.copy(P0[j]).sub(e);
            Q[j].copy(facing(d, here.out.clone().add(nx.out), q0)).multiply(facing(z, UP, q1).invert());
        }
        // ---- hands and feet
        c.legs.forEach((l, i) => {
            const s_ = R.snout - l.p0.z, half = H.stride * l.duty / 2, base = D.middle + (R.middle - s_), home = D.feet[l.name] ?? 0;
            let uf = base + home, lift = 0;
            if (D.v) { const p = gone / H.stride - l.phase, n = Math.floor(p), f = p - n, a = base + H.ahead[l.a] + H.stride * (n + l.phase) + half; uf = a; if (f > l.duty) { const w = (f - l.duty) / (1 - l.duty), e_ = w * w * (3 - 2 * w); uf = a + H.stride * e_; lift = Math.sin(Math.PI * w); } }
            const psi = H.grip[l.a] * RAD, be = H.slant[l.a] * RAD, T = at(D.T, uf, D.last), Nu = at(D.N, uf, D.last).normalize(), L = new V3().crossVectors(Nu, T).normalize(), r = at(D.r, uf, D.last);
            const n = Nu.clone().multiplyScalar(Math.cos(psi)).addScaledVector(L, l.k * Math.sin(psi)), round = Nu.clone().multiplyScalar(-Math.sin(psi)).addScaledVector(L, l.k * Math.cos(psi)), e = T.clone().multiplyScalar(Math.cos(be)).addScaledVector(round, Math.sin(be));
            const F = c.F[i]; F.p.copy(at(D.P, uf, D.last)).addScaledVector(n, r + l.y * 0.80 + 3.2 * lift).addScaledVector(e, -H.palm[l.a]); F.fold = 0; F.up = lift > 0 ? 1 : 0;
            F.Q = facing(e, n, new Qt()).multiply(facing(l.toe, UP, new Qt()).invert());
            F.curl = -mix(clamp(H.toes * 6 / Math.max(r, 2), 8, 46), 6, lift) / 0.6;
        });
        c.free = true;
    });
    controls.perch = (o) => { while (told.length && told[told.length - 1].t > life.at()) told.pop(); told.push({ t: life.at(), v: o ? prepare(o) : null }); if (o) controls.stop(); life.forget(life.at()); };
}
