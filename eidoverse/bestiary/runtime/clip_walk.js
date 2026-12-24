// clip_walk.js: HOW ANYTHING GOES ABOUT THAT BRINGS ITS OWN LOOPS IN ITS FILE. For a glb whose record says motion: { case: 'clips', loops: { stand, walk, threat }, lean }:
//   stand   the loop of a quiet stand (breath, blink)          walk    a loop in place; the animation's extras say how far one round carries it: travels_m (metres of the file), and when each foot stands: feet { duty, phase }
//   threat  a motion played once when it is asked for          lean    { joints: [...], tail: [...], degrees }: which joints bend into a turn, and the tail that swings out behind it
//
//   const c = await Bestiary.create({ species: 'alligator_lizard' });
//   c.speed(0.04);  c.turn(0.4);  c.walkTo(x, z);  c.gape();          speeds in metres a second at the size it is shown, turns in radians a second
//
// The loop runs exactly as fast as the animal gets on, and EVERY FOOT STAYS WHERE IT CAME DOWN until it lifts, also in a turn, at a start and at a stop: chains of kind 'leg' (three joints: shoulder, elbow, wrist) are bent to their
// place after the loop has spoken. All of it is a function of time and of the orders given: a moment can be asked for again (an order changes only what comes after it).
const THREE = globalThis.THREE;
const DT = 1 / 60, TAU = Math.PI * 2, KEEP = 3600;                               // steps kept to look back on: a minute; what lies farther back is worked out anew from the start
const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), wrap = (a) => a - TAU * Math.round(a / TAU), soft = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, frac = (x) => x - Math.floor(x);
const ease = (u) => u * u * u * (u * (6 * u - 15) + 10);

export function clipMotion(gltf, bones, group, sp, opts = {}) {
    const J = gltf.parser?.json || {}, B = J.extras?.bestiary || gltf.userData?.bestiary || {}, R = B.motion || {}, size = group.scale.x || 1, V3 = THREE.Vector3, Qt = THREE.Quaternion;
    const loops = {};
    (gltf.animations || []).forEach((c, i) => {
        const tracks = c.tracks.map((k) => { const d = k.name.lastIndexOf('.'), b = bones.get(k.name.slice(0, d)); return b ? { b, prop: k.name.slice(d + 1), it: k.createInterpolant() } : null; }).filter(Boolean);
        const x = J.animations?.[i]?.extras || {};
        loops[c.name] = { dur: c.duration, tracks, far: x.travels_m || 0, feet: x.feet };
    });
    const N = R.loops || {}, stand = loops[N.stand], walk = loops[N.walk], threat = loops[N.threat];
    if (!stand || !walk?.far) throw new Error('[clip_walk] the glb names no stand and no walk with its length (extras.bestiary.motion, animation extras travels_m)');
    const pace = walk.far / walk.dur, lean = R.lean || { joints: [], tail: [], degrees: 0 }, carry = bones.get('root'), L = B.length_m || 1;
    const rest = new Map([...bones].map(([n, b]) => [n, [b.quaternion.clone(), b.position.clone(), b.scale.clone()]]));

    // ------------------------------------------------------------------------------------------- the loops laid over one another
    const pose = new Map(), q = new Qt(), v = new V3(), Y = new V3(0, 1, 0);
    const posed = [...bones].filter(([n]) => n !== 'root');
    for (const [n] of posed) pose.set(n, { quaternion: new Qt(), position: new V3(), scale: new V3(1, 1, 1) });
    function lay(loop, time, k) {
        if (k <= 0) return;
        const u = ((time % loop.dur) + loop.dur) % loop.dur, seen = new Set();
        for (const { b, prop, it } of loop.tracks) {
            const val = it.evaluate(u), p = pose.get(b.name);
            seen.add(b.name + prop);
            if (prop === 'quaternion') p.quaternion.slerp(q.fromArray(val), k); else p[prop].lerp(v.fromArray(val), k);
        }
        // what this loop leaves alone goes back to rest by the same share
        for (const [n, p] of pose) { const r = rest.get(n); if (!seen.has(n + 'quaternion')) p.quaternion.slerp(r[0], k); if (!seen.has(n + 'position')) p.position.lerp(r[1], k); if (!seen.has(n + 'scale')) p.scale.lerp(r[2], k); }
    }
    const each = (names, deg) => { for (const n of names) { const p = pose.get(n); if (p) p.quaternion.premultiply(q.setFromAxisAngle(Y, deg / names.length * Math.PI / 180)); } };
    const bent = (v_, w) => clamp(w * 0.16 * L / Math.max(v_, 0.3 * pace), -1, 1);       // how far he leans into a turn, -1 .. 1
    const clear = () => { for (const [n, p] of pose) { const r = rest.get(n); p.quaternion.copy(r[0]); p.position.copy(r[1]); p.scale.copy(r[2]); } };
    const put = (x, z, H) => { for (const [n, bone] of posed) { const p = pose.get(n); bone.quaternion.copy(p.quaternion); bone.position.copy(p.position); bone.scale.copy(p.scale); } if (carry) { const r = rest.get('root'); carry.position.copy(r[1]).add(v.set(x, 0, z)); carry.quaternion.setFromAxisAngle(Y, H).multiply(r[0]); } };

    // ------------------------------------------------------------------------------------------- the feet: where each stands under him in both loops, read once from the loops themselves (metres of the file, he at the origin looking along +z)
    const FT = walk.feet, feet = carry && FT ? (B.chains || []).filter((c) => c.kind === 'leg' && c.joints.length >= 3 && FT.phase?.[c.name] != null).map((c) => ({ name: c.name, j: c.joints.slice(0, 3).map((n) => bones.get(n)), phase: FT.phase[c.name], duty: FT.duty?.[c.name.split('_')[0]] ?? FT.duty ?? 0.7 })) : [];
    if (feet.length) {
        const inv = new THREE.Matrix4(), read = () => { carry.updateWorldMatrix(true, true); inv.copy(group.matrixWorld).invert(); return feet.map((f) => new V3().setFromMatrixPosition(f.j[2].matrixWorld).applyMatrix4(inv)); };
        clear(); lay(stand, 0, 1); put(0, 0, 0);
        read().forEach((p, i) => { feet[i].home = p; });
        const n = 48, path = [];
        for (let i = 0; i < n; i++) { clear(); lay(walk, i / n * walk.dur, 1); put(0, 0, 0); path.push(read()); }
        feet.forEach((f, i) => {
            const at = (u) => { const x = frac(u) * n, a = Math.floor(x) % n; return path[a][i].clone().lerp(path[(a + 1) % n][i], x - Math.floor(x)); };
            f.at = at;
            f.mid = at(f.phase + 0.45 * f.duty);
            f.mid.z += walk.far * (0.45 * f.duty - 0.5 * f.duty);                     // where it stands in the middle of its stand
            f.y = f.mid.y;
            f.high = Math.max(...path.map((p) => p[i].y)) - f.y;
            f.long = rest.get(f.j[1].name)[1].length() + rest.get(f.j[2].name)[1].length();
        });
        // and how far the lean of a full turn takes each foot's place along
        const side = [1, -1].map((k) => { clear(); lay(stand, 0, 1); each(lean.joints, k * lean.degrees); put(0, 0, 0); const p = read(); return p.map((a, i) => ({ p: a, h: new V3(1, 0, 0).transformDirection(feet[i].j[2].matrixWorld) })); });
        feet.forEach((f, i) => { f.lean = side[0][i].p.clone().sub(side[1][i].p).multiplyScalar(0.5); f.lean.y = 0; f.leanH = 0.5 * wrap(Math.atan2(-side[0][i].h.z, side[0][i].h.x) - Math.atan2(-side[1][i].h.z, side[1][i].h.x)); });
        clear(); put(0, 0, 0);
    }

    // ------------------------------------------------------------------------------------------- orders and the state they lead to, sixty steps a second
    const cmds = [{ t: -1e9, v: 0, w: 0, to: null }], threats = [];
    let lastT = 0, C = null, first = 0;
    const local = (p) => { group.updateMatrix(); return new V3(p.x ?? p[0], 0, p.z ?? p[2] ?? p[1]).applyMatrix4(group.matrix.clone().invert()); };
    const at = (t) => { let i = cmds.length - 1; while (i > 0 && cmds[i].t > t) i--; return cmds[i]; };
    function order(o) {
        const t = lastT, c = { ...at(t), t };
        if (o.speed != null) c.v = o.speed / size;
        if (o.turn != null) { c.w = o.turn; c.to = null; }
        if (o.to) { const p = local(o.to); c.to = { x: p.x, z: p.z, near: (o.near ?? 0.12 * L * size) / size }; if (o.speed == null && !c.v) c.v = pace; }
        if (cmds[cmds.length - 1].t === t) cmds.pop();
        cmds.push(c);
        if (C) C.length = Math.min(C.length, Math.max(1, Math.floor(t / DT) + 1 - first));
    }
    const out = (s, p) => { const c = Math.cos(s.H), n = Math.sin(s.H); return { x: s.x + p.x * c + p.z * n, z: s.z - p.x * n + p.z * c }; };
    const start = () => {
        const s = { x: opts.start?.x ?? 0, z: opts.start?.z ?? 0, H: opts.start?.heading ?? 0, v: 0, w: 0, F: 0, d: 0 };
        // each foot keeps its own place in the stride: u 0 .. duty it stands, then it swings; up: 0 stands, else how far through its swing; to: where it is going. It begins where the quiet stand has it
        s.f = feet.map((f) => ({ ...out(s, f.home), h: s.H, up: 0, u: clamp(0.5 * f.duty - (f.home.z - f.mid.z) / walk.far, 0.02, f.duty - 0.02) }));
        return s;
    };
    function step(s, t) {
        const c = at(t), most = Math.max(s.v, 0.15 * pace) / (0.16 * L);
        let v_ = c.v, w = clamp(c.w, -most, most), done = s.d;
        if (c.to) {
            const dx = c.to.x - s.x, dz = c.to.z - s.z, far = Math.hypot(dx, dz), e = wrap(Math.atan2(dx, dz) - s.H);
            if (far < c.to.near || done === c.t) { v_ = 0; w = 0; done = c.t; }                                 // it has come there: it stays
            else { w = clamp(e / 0.45, -most, most); v_ *= Math.max(0.35, Math.cos(clamp(e, -1.4, 1.4))); }
        }
        if (s.v < 0.1 * pace) w *= s.v / (0.1 * pace);                                                             // it does not turn on the spot
        const v1 = s.v + (v_ - s.v) * DT / 0.22, w1 = s.w + (w - s.w) * DT / 0.28, H = s.H + w1 * DT, bl = bent(v1, w1), often = 1 + 0.60 * Math.abs(bl), dF = v1 * DT / walk.far * often;      // (in a turn the outer feet have farther to go: shorter steps, more of them)
        const n = { x: s.x + Math.sin(H) * v1 * DT, z: s.z + Math.cos(H) * v1 * DT, H, v: v1, w: w1, F: s.F + dF, d: done };
        const go = soft(0.04, 0.55, v1 / pace), goes = v1 > 0.06 * pace;
        const under = (p, f, g) => out(p, { x: f.home.x + (f.mid.x - f.home.x) * g + f.lean.x * bl, z: f.home.z + (f.mid.z - f.home.z) * g + f.lean.z * bl });
        n.f = feet.map((f, i) => {
            const o = s.f[i], off = frac(n.F - f.phase) - o.u;                                                    // (a foot that had to step out of its turn finds back to it over a few strides)
            let u = o.u + dF * (1 + clamp(2 * (off - Math.round(off)), -0.35, 0.35));
            if (!o.up) {
                const m = under(n, f, go), dx = o.x - m.x, dz = o.z - m.z;
                // it stands until its turn comes, or until he has gone so far that the limb would be drawn out
                if (Math.hypot((dx * Math.sin(H) + dz * Math.cos(H)) / (0.60 * walk.far * f.duty), (dx * Math.cos(H) - dz * Math.sin(H)) / (0.22 * walk.far)) > 1) u = Math.max(u, f.duty);
                if (u < f.duty || !goes) return { ...o, u: Math.min(u, f.duty) };
            } else if (v1 < 0.6 * pace) u = Math.max(u, o.u + (1 - f.duty) * DT / 0.28);                           // in the air it does not wait for him
            if (u >= 1) return { x: o.to.x, z: o.to.z, h: o.to.h, up: 0, u: u - 1 };
            // where it comes down: under him as he will be in the middle of its next stand, if he goes on like this
            const wait = Math.min(1.2 * walk.dur, (1 - u + 0.5 * f.duty) * walk.far / (Math.max(v1, 0.05 * pace) * often)), a = H + 0.5 * w1 * wait;
            const A = under({ x: n.x + Math.sin(a) * v1 * wait, z: n.z + Math.cos(a) * v1 * wait, H: H + w1 * wait }, f, 1), D = under(n, f, 0);
            const to = { x: D.x + (A.x - D.x) * go, z: D.z + (A.z - D.z) * go, h: H + w1 * wait * go + f.leanH * bl }, up = Math.max(1e-6, (u - f.duty) / (1 - f.duty));
            // (what it aims at may still move in the first half of the swing, less and less in the second)
            const k = o.up ? clamp(1.6 - 1.8 * up, 0, 1) : 1;
            return { x: o.x, z: o.z, h: o.h, u, up, to: o.up ? { x: o.to.x + (to.x - o.to.x) * k, z: o.to.z + (to.z - o.to.z) * k, h: o.to.h + (to.h - o.to.h) * k } : to };
        });
        return n;
    }
    function state(t) {
        const n = Math.max(0, t) / DT, i = Math.floor(n), f = n - i;
        if (!C || i < first) { C = [start()]; first = 0; }
        while (C.length + first < i + 2) { C.push(step(C[C.length - 1], (C.length - 1 + first) * DT)); if (C.length > 1.3 * KEEP) { C.splice(0, C.length - KEEP); first = Math.max(0, i + 2 - KEEP > first ? first + Math.round(0.3 * KEEP) + 1 : first); } }
        const a = C[i - first], b = C[i + 1 - first], o = { a, b, k: f };
        for (const k of ['x', 'z', 'H', 'v', 'w', 'F']) o[k] = a[k] + (b[k] - a[k]) * f;
        return o;
    }

    // ------------------------------------------------------------------------------------------- a limb bent to its place: the elbow opens or shuts in its own plane, then the whole limb turns from the shoulder; the hand keeps the way it lay
    const p0 = new V3(), p1 = new V3(), p2 = new V3(), goal = new V3(), d1 = new V3(), d2 = new V3(), ax = new V3(), Q0 = new Qt(), Q1 = new Qt(), Q2 = new Qt(), Qp = new Qt(), r1 = new Qt(), r2 = new Qt(), yaw = new Qt(), up = new V3();
    function reach([A, E, W], target, turn) {
        p0.setFromMatrixPosition(A.matrixWorld); p1.setFromMatrixPosition(E.matrixWorld); p2.setFromMatrixPosition(W.matrixWorld);
        A.parent.getWorldQuaternion(Qp); A.getWorldQuaternion(Q0); E.getWorldQuaternion(Q1); W.getWorldQuaternion(Q2);
        const a = p0.distanceTo(p1), b = p1.distanceTo(p2), d = clamp(target.distanceTo(p0), Math.abs(a - b) * 1.02 + 1e-9, (a + b) * 0.998);
        d1.subVectors(p0, p1).normalize(); d2.subVectors(p2, p1).normalize();
        ax.crossVectors(d1, d2);
        if (ax.lengthSq() < 1e-12) return;
        r1.setFromAxisAngle(ax.normalize(), Math.acos(clamp((a * a + b * b - d * d) / (2 * a * b), -1, 1)) - Math.acos(clamp(d1.dot(d2), -1, 1)));
        d2.multiplyScalar(b).applyQuaternion(r1).add(p1).sub(p0).normalize();
        r2.setFromUnitVectors(d2, d1.subVectors(target, p0).normalize());
        Q0.premultiply(r2); Q1.premultiply(r1).premultiply(r2); Q2.premultiply(yaw.setFromAxisAngle(up.set(0, 1, 0), turn));
        A.quaternion.copy(Qp.invert()).multiply(Q0); E.quaternion.copy(Q0.invert()).multiply(Q1); W.quaternion.copy(Q1.invert()).multiply(Q2);
        A.updateMatrixWorld(true);
    }
    const probe = { feet: feet.map((f) => ({ name: f.name })) };
    function motion(t) {
        lastT = t;
        const s = state(t), go = soft(0.04, 0.55, s.v / pace);
        clear();
        lay(stand, t, 1);
        lay(walk, s.F * walk.dur, go);
        for (const t0 of threats) { const u = t - t0; if (threat && u > 0 && u < threat.dur) lay(threat, u, soft(0, 0.18, u) * soft(threat.dur, threat.dur - 0.25, u) * (1 - 0.7 * go)); }
        // into the turn: trunk, neck and head bend, the tail follows later and swings out
        const b = bent(s.v, s.w), late = state(Math.max(0, t - 0.35)), b2 = bent(late.v, late.w);
        each(lean.joints, lean.degrees * b);
        each(lean.tail, -0.8 * lean.degrees * b2);
        put(s.x, s.z, s.H);
        if (feet.length) {
            carry.updateWorldMatrix(true, true);
            const to = feet.map((f, i) => {
                const m = s.b.f[i], l = s.a.f[i], u = l.u + (m.u - l.u) * s.k, g = new V3();
                if (!m.up) g.set(m.x, f.y + go * (u < f.duty ? Math.max(0, f.at(f.phase + u).y - f.y) : 0), m.z);
                else {
                    const w = Math.min(l.up, m.up) * (1 - s.k) + m.up * s.k, e = ease(w), out_ = 0.09 * f.high * Math.sign(f.mid.x || 1) * Math.sin(Math.PI * w) * 4;
                    g.set(m.x + (m.to.x - m.x) * e + Math.cos(s.H) * out_, f.y + (0.35 + 0.65 * go) * f.high * Math.sin(Math.PI * Math.min(1, 1.04 * w)) ** 1.3 * (1 - 0.25 * w), m.z + (m.to.z - m.z) * e - Math.sin(s.H) * out_);
                }
                return g;
            });
            // where a limb would have to be longer than it is, he leans over that foot, a few millimetres, until all of them can reach (his shoulders and hips go along as they are: sums, no matrices)
            const back = new THREE.Matrix4().copy(group.matrixWorld).invert(), from = feet.map((f) => new V3().setFromMatrixPosition(f.j[0].matrixWorld).applyMatrix4(back));
            let sx = 0, sz = 0;
            for (let r = 0; r < 12; r++) {
                let ax_ = 0, az_ = 0;
                feet.forEach((f, i) => {
                    const dx = to[i].x - from[i].x - sx, dy = to[i].y - from[i].y, dz = to[i].z - from[i].z - sz, flat = Math.hypot(dx, dz), most = Math.sqrt(Math.max(1e-12, (0.975 * f.long) ** 2 - dy * dy));
                    if (flat > most) { const k = (flat - most) / flat * (s.b.f[i].up ? 0.45 : 1); ax_ += dx * k; az_ += dz * k; }
                });
                sx += 0.55 * ax_; sz += 0.55 * az_;
                if (Math.abs(ax_) + Math.abs(az_) < 1e-7) break;
            }
            if (sx || sz) { carry.position.x += sx; carry.position.z += sz; carry.updateWorldMatrix(true, true); }
            feet.forEach((f, i) => {
                const m = s.b.f[i], h = m.up ? m.h + wrap(m.to.h - m.h) * ease(m.up) : m.h;                     // (his own turn and lean are taken off it again: the hand lies as it came down)
                goal.copy(to[i]).applyMatrix4(group.matrixWorld);
                reach(f.j, goal, wrap(h - s.H - f.leanH * b));
                probe.feet[i].up = m.up; probe.feet[i].short = goal.distanceTo(p2.setFromMatrixPosition(f.j[2].matrixWorld));
            });
            probe.lean = Math.hypot(sx, sz) * size;
        }
        Object.assign(probe, { x: s.x * size, z: s.z * size, heading: s.H, speed: s.v * size, stride: s.F, walking: go });
    }
    const controls = {
        speed: (x) => order({ speed: x }),
        turn: (w) => order({ turn: w }),
        walkTo: (x, z, o = {}) => order({ to: typeof x === 'object' ? x : { x, z }, ...(typeof x === 'object' ? z : o) }),
        gape: () => { threats.push(lastT); },
    };
    return { case: 'clips', motion, controls, pace: pace * size, probe: () => ({ ...probe }), extend(api) { api.gape = controls.gape; api.pace = pace * size; } };
}
