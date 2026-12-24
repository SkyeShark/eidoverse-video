// machine_links.js: A MACHINE IN THE PLACE OF A SOFT ARM'S OUTER PART. soft_arms.js moves an arm as a row of soft places. Where a machine takes over nothing stretches and nothing is soft: it is a row of links, each turning
// so far about its can, hardly at all about its cross, never about itself. So here it is nothing but its hinges: how far each has turned and how fast it turns. The muscles before it say how far each should turn; it goes there as a thing with weight does,
// it starts softly and stops softly, the tip later than the root; what it runs into bends it aside, hinge by hinge; where it lies on the ground it follows the ground. A row made of hinges alone cannot be drawn wrong: no link too long, none turned too far.
//     const m = machineLinks({ at, stops, table, first, end });            the part's own record (extras.bestiary: bind_x, stops, radius_table, end): where its joints stand along it (m; the first one is the animal's own joint the flange rides on), how far
//                                                                          each joint after it turns ({ yaw, pitch, easy }, radians: yaw about its can, pitch about its cross, easy: how far it yaws of itself), what it measures from its middle ({ joint, oral, top, side })
//     m.n, m.len[i], m.easy[i], m.pitch[i]                                 how many links, how long each; how far a muscle may ask joint i to turn and to nod
//     m.oral[i], m.top[i], m.side[i]                                       below its middle, above it (the hose on its back counted in), to either side (m)
//     m.push(i, x, y, z)                                                   place i (1 .. n, the tip) should give way by so much
//     m.step(h, q)                                                         h seconds on. q: { x, y, z: the arm's places, k0: which of them is its first, dir: where the flesh before it leads, up: its back there, th, ph: the muscles' turn and nod for each place,
//                                                                          swims: 0 .. 1, sx, sy, sz: where each place would stream, ground, beneath(more, G, x, y, z): writes into more[i] how much higher than the ground G[i] the back of
//                                                                          that is which lies under place i, whirl: how fast he turns (rad/s), held: 0 .. 1, how much it is lifted off what it lies on, tip: 0 .. 1, how much its last third curls off it }
//     m.places(x, y, z, k0)                                                its places as they are, beginning where place k0 is now
//     m.keep(), m.draw(f), m.frame(i), m.back(i, v)                        a new step begins; the links between the last two steps; link i's place and frame then (a Matrix4: x along it, y its back); where its back looks now
//     m.look(v), m.begin()                                                 where the flange looks now (null before its first step); begin anew, everything as it was the first time: its first step lays it at once as it would lie after a while
const THREE = globalThis.THREE;
const { Vector3: V3, Matrix4: M4 } = THREE;
const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);

export function machineLinks(rec, o = {}) {
    // late: how long a hinge takes to follow (s), at the root and at the tip; turn: the same for the whole row at its handle; fast: no hinge turns faster, nor the handle (rad/s: seventeen hinges together make a quick tip); trail: how long the water holds the tip back when the handle
    // turns (s); ease: how long it keeps what a push has bent (s)
    const { late = [0.14, 0.30], turn = 0.18, fast = [0.9, 1.9], trail = 0.16, ease = 0.7 } = o;
    const at = rec.at, n = at.length, len = [], S = rec.stops, first = rec.first ?? 0;
    for (let i = 0; i + 1 < n; i++) len.push(at[i + 1] - at[i]);
    len.push((rec.end ?? 2 * at[n - 1] - at[n - 2]) - at[n - 1]);
    const row = (key, or) => { const T = new Map((rec.table ?? []).map((r) => [r.joint, r[key]])), v = at.map((_, i) => T.get(first + Math.max(i, 1)) ?? or(i)); v.push(v[n - 1]); return v; };
    const oral = row('oral', () => 0.002), top = row('top', (i) => oral[i]), side = row('side', (i) => oral[i]);
    const yaw = at.map((_, i) => (i ? S[i - 1].yaw : 0.5)), pitch = at.map((_, i) => (i ? S[i - 1].pitch : 0)), easy = at.map((_, i) => (i ? S[i - 1].easy ?? 0.7 * yaw[i] : 0.3));
    const share = len.map((l, i) => l / at[n - 1]), F64 = (k = n) => new Float64Array(k);
    // now and one step ago: where it begins, where its first link looks and where that one's back, each hinge's turn (w) and nod (v)
    const pose = () => ({ p: new V3(), x: new V3(0, 0, 1), y: new V3(0, 1, 0), w: F64(), v: F64() });
    const now = pose(), was = pose(), dw = F64(), bent = F64(), flow = F64(), qx = F64(n + 1), qy = F64(n + 1), qz = F64(n + 1), G = F64(n + 1), more = F64(n + 1), lift = F64(n + 1), px = F64(n + 1), py = F64(n + 1), pz = F64(n + 1), vx = F64(n + 1), vy = F64(n + 1), vz = F64(n + 1), dx = new V3(), lean = new V3(), along = len.map((l, i) => at[i] / at[n - 1]);
    const ex = new V3(), ey = new V3(), ez = new V3(), a = new V3(), b = new V3(), c = new V3(), p = new V3(), back = new V3(0, 1, 0), F = Array.from({ length: n }, () => new M4()), Y = Array.from({ length: n }, () => new V3(0, 1, 0)), D = Array.from({ length: n }, () => new V3());
    let fresh = true, spin = 0, touched = 0, leans = 0;
    // one link on: its frame out of the one before, turned by its can (w) and its cross (v)
    function on(w, v) {
        const cv = Math.cos(v), sv = Math.sin(v);
        a.set(0, 0, 0).addScaledVector(ex, Math.cos(w)).addScaledVector(ez, -Math.sin(w));
        b.set(0, 0, 0).addScaledVector(a, -sv).addScaledVector(ey, cv); ex.set(0, 0, 0).addScaledVector(a, cv).addScaledVector(ey, sv).normalize();
        ey.copy(b).addScaledVector(ex, -b.dot(ex)).normalize(); ez.crossVectors(ex, ey);
    }
    function push(i, x, y, z) {
        // every hinge between the handle and that place turns a little, together so far that the place gives way within some steps (a hinge takes its time: asked for the whole way at once it would swing far past)
        let sum = 0;
        for (let h = 0; h < i; h++) sum += 4 * ((qx[i] - qx[h]) ** 2 + (qy[i] - qy[h]) ** 2 + (qz[i] - qz[h]) ** 2);
        if (sum < 1e-9) return;
        touched = 0.25;
        // (and the whole row about its handle: hinges alone cannot take it out of the way of an arm that crosses it near the flange)
        { const rx = qx[i] - qx[0], ry = qy[i] - qy[0], rz = qz[i] - qz[0]; lean.x += ry * z - rz * y; lean.y += rz * x - rx * z; lean.z += rx * y - ry * x; leans += rx * rx + ry * ry + rz * rz; }
        for (let h = 0; h < i; h++) {
            const rx = qx[i] - qx[h], ry = qy[i] - qy[h], rz = qz[i] - qz[h], e = Y[h];
            bent[h] = clamp(bent[h] + ((ry * z - rz * y) * e.x + (rz * x - rx * z) * e.y + (rx * y - ry * x) * e.z) / sum, -0.6 * yaw[h], 0.6 * yaw[h]);
        }
    }
    function step(h, q) {
        const { k0, ground, swims, held = 0, tip = 0, whirl = 0 } = q, quick = Math.max(fast[1], 1.3 * whirl + 0.6);
        now.p.set(q.x[k0], q.y[k0], q.z[k0]); p.copy(now.p);
        // its back looks up where it lies (whatever the flesh before it does: it lies on its belly), out of the bundle where it streams; it rolls over no faster than the handle turns
        c.copy(q.up); if (c.lengthSq() < 1e-6) c.set(0, 1, 0); c.normalize().multiplyScalar(swims); c.y += 1 - swims; c.normalize();
        if (fresh) back.copy(c); else { const far = Math.acos(clamp(back.dot(c), -1, 1)), most = quick * h; if (far > most) { b.crossVectors(back, c); const l = b.length(); if (l > 1e-6) back.addScaledVector(b.cross(back), most / l).normalize(); } else back.copy(c); }
        c.copy(back);
        if (fresh) { a.copy(q.dir).normalize(); let s = 0; for (let i = 0; i <= n; i++) { qx[i] = p.x + a.x * s; qy[i] = p.y; qz[i] = p.z + a.z * s; s += len[i] ?? 0; } }
        // WHAT LIES UNDER EACH PLACE, once a step: the sand, or the back of a soft arm that lies there: a machine comes to lie on it and does not go through it. What slides in under it lifts it evenly, not at one stroke
        for (let i = 0; i <= n; i++) { G[i] = ground(qx[i], qz[i]); more[i] = 0; }
        q.beneath?.(more, G, qx, qy, qz);
        for (let i = 0; i <= n; i++) { lift[i] = fresh ? more[i] : lift[i] + clamp(more[i] - lift[i], -0.20 * h, 0.45 * h); G[i] += lift[i]; }
        const off = (i) => Math.max(held, tip * clamp((along[i] - 0.62) / 0.22, 0, 1));      // (how far link i is free of what it lies on, held up by its own muscles)
        // THE GROUND: a slope for link i that begins at p: toward where the ground is three links on, sinking no steeper than those after it can level out again before they touch, as a braking car does; rising early where the ground rises
        const least = (i) => { let run = 0, rise = 0, climb = 0, s = -1; for (let k = i; k < n; k++) { run += len[k]; rise += len[k] * climb; s = Math.max(s, (G[k + 1] + oral[k + 1] - p.y - rise) / run); if (k + 1 < n) climb += 0.8 * pitch[k + 1]; } return s; };
        const lies = (i) => { let s = 0, g = 0, run = 0; for (let k = i; k < Math.min(n, i + 3); k++) { run += len[k]; const m = k === i ? 0.45 : k === i + 1 ? 0.33 : 0.22; s += m * clamp((G[k + 1] + oral[k + 1] - p.y) / run, -0.5, 0.5); g += m; } return s / g; };
        const free = (i) => swims * clamp((p.y - G[i] + lift[i] - oral[Math.max(i, 1)] - 0.04) / 0.08, 0, 1);
        // IN THE WATER: which way each link would stream, and how far it is turned against the one before, seen along the back of the first
        if (swims > 0) {
            for (let i = 0; i < n; i++) {
                D[i].set(q.sx[k0 + i + 1] - q.sx[k0 + i], q.sy[k0 + i + 1] - q.sy[k0 + i], q.sz[k0 + i + 1] - q.sz[k0 + i]).normalize();
                // (the water holds what is swung through it: a link trails behind the way it goes; in the steady stream that is the way of the bundle)
                const u = vx[i + 1], v = vy[i + 1], w = vz[i + 1], sp = Math.hypot(u, v, w); if (sp > 0.15) { const f = 0.75 * clamp((sp - 0.15) / 0.45, 0, 1) / sp; D[i].x -= u * f; D[i].y -= v * f; D[i].z -= w * f; if (D[i].lengthSq() > 0.02) D[i].normalize(); else D[i].copy(i ? D[i - 1] : now.x); }
            }
            ex.copy(D[0]); ey.copy(c).addScaledVector(ex, -c.dot(ex)).normalize(); ez.crossVectors(ex, ey);
            let was_ = 0;
            for (let i = 1; i < n; i++) { const t = Math.atan2(-D[i].dot(ez), D[i].dot(ex)), d = t - was_; flow[i] = clamp(Math.atan2(Math.sin(d), Math.cos(d)), -yaw[i], yaw[i]); was_ = t; }
        }
        // ---- the handle: the flange looks where the flesh leads, turned by its own muscle; the whole row hangs on it, so it comes slowly
        ex.copy(q.dir).normalize(); ey.copy(c).addScaledVector(ex, -c.dot(ex)).normalize(); ez.crossVectors(ex, ey);
        const t0 = (1 - swims) * 0.5 * q.th[k0] + bent[0];
        a.set(0, 0, 0).addScaledVector(ex, Math.cos(t0)).addScaledVector(ez, -Math.sin(t0));
        const incline = (v, s) => { const l = Math.sqrt(1 - s * s) / Math.max(Math.hypot(v.x, v.z), 1e-6); return v.set(v.x * l, s, v.z * l); };
        { const s = lies(0); incline(a, clamp(s + (a.y - s) * Math.max(free(0), held), -0.8, 0.8)); }
        if (fresh) { now.x.copy(a); dx.set(0, 0, 0); spin = 0; }
        else {
            c.copy(now.x);
            // (a turn on the ball of directions, its speed and what may be added to it bounded: a direction that is mixed with its opposite passes through nothing and leaps)
            b.crossVectors(now.x, a); const l = b.length(), far = Math.min(Math.atan2(l, now.x.dot(a)), quick * 2 * turn);
            if (l > 1e-9) dx.addScaledVector(b, far / l * h / (turn * turn) * (1 - 0.8 * swims * clamp(touched / 0.25, 0, 1)));      // (leaned on in the stream, it yields)
            if (leans > 1e-9) { b.copy(lean).multiplyScalar(0.7 / (leans * h)); const m = b.length(); if (m > 0.7) b.multiplyScalar(0.7 / m); dx.add(b); }      // (what leans on it turns it away, evenly)
            dx.multiplyScalar(1 / (1 + 2 * h / turn)); const sp = dx.length(); if (sp > quick) dx.multiplyScalar(quick / sp);
            now.x.addScaledVector(b.crossVectors(dx, now.x), h).normalize();
            const turned = Math.atan2(b.crossVectors(c, now.x).dot(ey), c.dot(now.x)); spin += (clamp(turned / h, -4, 4) - spin) * (1 - Math.exp(-h / 0.08));
        }
        lean.set(0, 0, 0); leans = 0;
        { const s = Math.min(least(0), 0.6); if (now.x.y < s) incline(now.x, s); }
        ex.copy(now.x); ey.copy(back).addScaledVector(ex, -back.dot(ex)).normalize(); ez.crossVectors(ex, ey);
        now.y.copy(ey); Y[0].copy(ey); qx[0] = p.x; qy[0] = p.y; qz[0] = p.z;
        p.addScaledVector(ex, len[0]);
        // ---- hinge after hinge
        for (let i = 1; i < n; i++) {
            const goal = clamp((1 - swims) * q.th[k0 + i] + swims * flow[i] + bent[i] - spin * trail * share[i], -0.97 * yaw[i], 0.97 * yaw[i]);
            if (fresh) { now.w[i] = goal; dw[i] = 0; }
            else {
                const T = late[0] + (late[1] - late[0]) * (i - 1) / (n - 2), most = Math.E * fast[0] * T, g = now.w[i] + clamp(goal - now.w[i], -most, most), d = now.w[i] - g, e = Math.exp(-h / T), v = (dw[i] + d / T) * h;
                now.w[i] = g + (d + v) * e; dw[i] = (dw[i] - v / T) * e;
            }
            const w = now.w[i], ay = ex.y * Math.cos(w) - ez.y * Math.sin(w), up = Math.hypot(ay, ey.y), fr = free(i), nod = (s) => Math.asin(clamp(s / Math.max(up, 1e-6), -1, 1)) - Math.atan2(ay, ey.y);
            // it nods so that it lies on the ground (and as its muscle lifts it), or streams with the others; a stop is a stop
            let v = fr < 1 ? nod(clamp(lies(i), ex.y - 0.9 * pitch[i], ex.y + 0.9 * pitch[i])) * (1 - off(i)) + q.ph[k0 + i] : 0;
            if (fr > 0) v += (Math.asin(clamp(D[i].dot(ey), -1, 1)) - v) * fr;
            v = clamp(v, -pitch[i], pitch[i]);
            now.v[i] = fresh ? v : now.v[i] + (v - now.v[i]) * (1 - Math.exp(-h / 0.06));
            if (ey.y > 0.2) { const s = least(i); if (ay * Math.cos(now.v[i]) + ey.y * Math.sin(now.v[i]) < s) now.v[i] = clamp(nod(s), now.v[i], pitch[i]); }      // (never into the ground)
            on(w, now.v[i]); Y[i].copy(ey);
            qx[i] = p.x; qy[i] = p.y; qz[i] = p.z;
            p.addScaledVector(ex, len[i]);
        }
        qx[n] = p.x; qy[n] = p.y; qz[n] = p.z;
        for (let i = 0; i <= n; i++) { if (!fresh) { const g = 1 - Math.exp(-h / 0.06); vx[i] += ((qx[i] - px[i]) / h - vx[i]) * g; vy[i] += ((qy[i] - py[i]) / h - vy[i]) * g; vz[i] += ((qz[i] - pz[i]) / h - vz[i]) * g; } px[i] = qx[i]; py[i] = qy[i]; pz[i] = qz[i]; }
        touched -= h; const e = Math.exp(-h / (touched > 0 ? 5 * ease : ease)); for (let i = 0; i < n; i++) bent[i] *= e;      // (while something still leans on it, it stays bent aside; left alone it comes back)
        if (fresh) { fresh = false; keep(); }
    }
    function places(x, y, z, k0) {
        if (fresh) return;
        const ox = x[k0] - now.p.x, oy = y[k0] - now.p.y, oz = z[k0] - now.p.z;
        if (ox || oy || oz) { now.p.set(x[k0], y[k0], z[k0]); for (let i = 0; i <= n; i++) { qx[i] += ox; qy[i] += oy; qz[i] += oz; } }
        for (let i = 1; i <= n; i++) { x[k0 + i] = qx[i]; y[k0 + i] = qy[i]; z[k0 + i] = qz[i]; }
    }
    // (every start is the first: a hinge that remembered its turn from the time before set out from another pose, and pushed all the soft arms elsewhere with it)
    function begin() {
        fresh = true; spin = touched = leans = 0; dx.set(0, 0, 0); lean.set(0, 0, 0); back.set(0, 1, 0);
        for (const o of [now, was]) { o.p.set(0, 0, 0); o.x.set(0, 0, 1); o.y.set(0, 1, 0); o.w.fill(0); o.v.fill(0); }
        for (const r of [dw, bent, flow, qx, qy, qz, lift, px, py, pz, vx, vy, vz]) r.fill(0);
        for (const v of Y) v.set(0, 1, 0);
    }
    function keep() { was.p.copy(now.p); was.x.copy(now.x); was.y.copy(now.y); was.w.set(now.w); was.v.set(now.v); }
    function draw(f) {
        p.lerpVectors(was.p, now.p, f); ex.lerpVectors(was.x, now.x, f).normalize(); ey.lerpVectors(was.y, now.y, f); ey.addScaledVector(ex, -ey.dot(ex)).normalize(); ez.crossVectors(ex, ey);
        for (let i = 0; i < n; i++) {
            if (i) on(was.w[i] + (now.w[i] - was.w[i]) * f, was.v[i] + (now.v[i] - was.v[i]) * f);
            F[i].makeBasis(ex, ey, ez).setPosition(p);
            p.addScaledVector(ex, len[i]);
        }
    }
    return { n, len, easy, pitch, oral, top, side, push, step, places, keep, draw, frame: (i) => F[i], back: (i, v) => v.copy(Y[i]), look: (v) => (fresh ? null : v.copy(now.x)), begin };
}
