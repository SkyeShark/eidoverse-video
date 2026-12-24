// cone_mantle.js: A CONE OF BRACTS THAT OPENS, for any creature whose glb carries a mesh with extras { bestiary_cone }.
//
//     const c = await coneMantle(gltf, group);        null when the glb has none
//     c.update(t);                                      once a frame, after the joints have been set (t: the scene's seconds)
//     c.hear(point, { amount, at });                    it listens: the bracts on the side of that place (world) open, slowly, as a wave that runs from the nearest one at four tenths of a metre a second (opts.wave); each opens a little too far and
//                                                       settles by itself at its own time; null: it stops listening, the wave runs back
//     c.whole(k, { at });                               0 .. 1: all round (rare: only when it is sure of you)
//     c.fright({ at });                                 all shut in a fifth of a second
//     c.breath(k);  c.settle();                         how much it breathes (1: flanks 7 mm outward, bracts two to three degrees; joints rib_L, rib_R, whose skin also shivers now and then: life); jump to where the wave ends (for a still)
//     c.life(k);                                        single bracts that lift by themselves now and then (1 as made, 0 none)
//     c.set(array);                                     each row's opening by hand (0 shut .. 1 wide open)
//     c.swing(k);                                       the cone's weight: it comes a little late after every step (1 = as heavy as it looks, 0 = none); it turns neck_1 .. neck_3 after the walking program has set them
//
// HOW IT IS DRAWN. One mesh, one page, one draw. No bones and no morphs for the bracts: a small table on the card holds one row a bract: the matrix that brings its own frame into the creature's (the skin's shares under its root, times its hinge), and how
// far it has come from its shut shape to its open one. The vertex program reads its row and mixes two shapes that both stand in the points (shut: POSITION, NORMAL; wide open with the turn taken out: _D1, _N1). 570 rows, 20 kB a frame, a tenth of a
// millisecond of arithmetic. The row of the frame before is kept beside it, so that the temporal filter knows where every leaf was.
//
// THE LIGHT. Outside dead wood: dull, no gloss. Inside a leaf: what falls on its far side comes through, green gold, stopped by its ribs and by its woody end (the pack's blue). COLOR_0.a and TEXCOORD_1.y say how open to the sky each place is, shut and
// open: deep in the cone it is dark under any light.
const THREE = globalThis.THREE;
const DEG = Math.PI / 180, WIDE = 8;
const ease = (x) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); };
const lerpTable = (x, X, Y) => { if (x <= X[0]) return Y[0]; for (let i = 1; i < X.length; i++) if (x <= X[i]) return Y[i - 1] + (Y[i] - Y[i - 1]) * (x - X[i - 1]) / (X[i] - X[i - 1]); return Y[Y.length - 1]; };
const rnd = (i, s) => { let x = (Math.imul(i | 0, 0x9E3779B1) ^ Math.imul(s | 0, 0x85EBCA77)) >>> 0; x ^= x >>> 16; x = Math.imul(x, 0x7FEB352D) >>> 0; x ^= x >>> 15; x = Math.imul(x, 0x846CA68B) >>> 0; x ^= x >>> 16; return (x >>> 8) / 16777216; };
const gauss = (i, s) => Math.sqrt(-2 * Math.log(1 - rnd(i, s) * 0.999999)) * Math.cos(2 * Math.PI * rnd(i, s + 77));

export function coneUniforms(opts = {}) {
    return {
        tint: THREE.uniform(new THREE.Color(opts.tint ?? 0xffffff)),
        through: THREE.uniform(opts.coneThrough ?? 0.85),
        throughColour: THREE.uniform(new THREE.Color().setRGB(...(opts.coneThroughColour ?? [0.52, 0.60, 0.16]))),
        deep: THREE.uniform(opts.coneDeep ?? 1.0),                       // how dark it is between the bracts (1: as measured)
    };
}

export async function coneMantle(gltf, group, opts = {}) {
    let mesh = null, skinned = null;
    group.traverse((o) => { if (o.isMesh && o.geometry?.userData?.bestiary_cone) mesh = o; if (o.isSkinnedMesh && !skinned) skinned = o; });
    if (!mesh || !skinned) return null;
    const g = mesh.geometry, X = g.userData.bestiary_cone, F = Object.fromEntries(X.fields.map((n, i) => [n, i])), W = X.fields.length, n = X.rows;
    const [ta, pa] = await Promise.all([gltf.parser.getDependency('accessor', X.table), gltf.parser.getDependency('accessor', X.pairs)]);
    const T = ta.array, pairs = pa.array, at = (i, k) => T[i * W + F[k]];
    // ---- the shut shape, too, in each row's own frame with its small turn taken out
    const P = g.attributes.position, N = g.attributes.normal, id = g.attributes.uv1, d0 = new Float32Array(P.count * 3), n0 = new Float32Array(P.count * 3);
    g.computeBoundingSphere();
    for (let v = 0; v < P.count; v++) {
        const i = Math.round(id.getX(v)) * W, c = Math.cos(T[i + F.shut]), s = Math.sin(T[i + F.shut]);
        for (const [S, O, k] of [[P, d0, 1], [N, n0, 0]]) {
            const x = S.getX(v) - k * T[i], y = S.getY(v) - k * T[i + 1], z = S.getZ(v) - k * T[i + 2];
            const a = x * T[i + 3] + y * T[i + 4] + z * T[i + 5], b = x * T[i + 6] + y * T[i + 7] + z * T[i + 8], e = x * T[i + 9] + y * T[i + 10] + z * T[i + 11];
            O[3 * v] = a; O[3 * v + 1] = b * c + e * s; O[3 * v + 2] = -b * s + e * c;
        }
    }
    g.setAttribute('position', new THREE.BufferAttribute(d0, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(n0, 3));
    const data = new Float32Array(WIDE * n * 4);
    const tex = new THREE.DataTexture(data, WIDE, n, THREE.RGBAFormat, THREE.FloatType);
    tex.name = 'eidoverse/data/cone_mantle';                             // (the film engine turns every other 32-bit table with more than one row into a 16-bit one: the bracts then lie hundreds of metres long across the picture)
    tex.minFilter = tex.magFilter = THREE.NearestFilter; tex.generateMipmaps = false; tex.colorSpace = THREE.NoColorSpace; tex.needsUpdate = true;
    const U = opts.uniforms || coneUniforms(opts);
    mesh.material = coneMaterial(mesh.material, tex, U, X.shade_power ?? 1.0);
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.frustumCulled = false;                                          // (it opens far beyond the sphere of its shut shape)
    mesh.userData.bestiaryCone = true;

    // ---- which joints carry roots
    const sk = skinned.skeleton, used = new Set();
    for (let i = 0; i < n; i++) for (let k = 0; k < 4; k++) if (at(i, 'w' + k) > 0) used.add(at(i, 'j' + k));
    const joints = [...used], J = new Float64Array(sk.bones.length * 12);
    // ---- the state of every row
    const x = new Float64Array(n), v = new Float64Array(n), tw = new Float64Array(n), twGoal = new Float64Array(n), parent = new Int32Array(n).fill(-1), goal = new Float64Array(n), hand = { on: false };
    const main = [];
    let last = -1;
    for (let i = 0; i < X.bracts; i++) { const k = at(i, 'kind'); if (k === 0 || k === 1) { main.push(i); last = i; } else if (k === 2) parent[i] = last; }
    // its own numbers: how fast, how far it overshoots, how it holds back when all is open
    const omega = Float64Array.from({ length: n }, (_, i) => 2 * Math.PI * (2.35 + 0.55 * gauss(i, 5) * 0.4) * Math.min(1.35, Math.max(0.8, 0.045 / Math.max(at(i, 'w'), 0.012)) ** 0.35));
    const zeta = Float64Array.from({ length: n }, (_, i) => 0.62 + 0.10 * rnd(i, 6));
    const own = Float64Array.from({ length: n }, (_, i) => Math.exp(0.06 * gauss(i, 7)));
    const late = Float64Array.from({ length: n }, (_, i) => 0.05 * rnd(i, 8));
    // toward the tip the blades are long and thin: each its own way, or they spread as one flat fan
    const wild = Float64Array.from({ length: n }, (_, i) => Math.exp(Math.max(-0.55, Math.min(0.35, 0.26 * gauss(i, 9))) * ease((at(i, 'a') - 170) / 130)));
    const rest = Float64Array.from({ length: n }, (_, i) => 0.5 + 3.2 * rnd(i, 10)), sag = Float64Array.from({ length: n }, (_, i) => 0.05 + 0.13 * rnd(i, 11));       // when it settles after it has opened (seconds), and by what share
    const WAVE = opts.wave ?? 0.42;                                       // metres a second
    const commands = [{ t: -1e9, whole: 0, hear: null, amount: 0, fright: false }];
    const inv = new THREE.Matrix4(), M = new THREE.Matrix4(), root = new Float64Array(n * 3), out = new Float64Array(n * 3), axis = new Float64Array(n * 3), side = new Float64Array(n * 3), ahead_ = new Float64Array(n * 3), EAR = F.px != null;
    let time = null, breath = opts.breath ?? 1.0, fresh = true, life = opts.life ?? 1.0;
    // ---- small life that never stops: at uneven times one bract lifts by itself and settles, those beside it follow a little (the same times for the same seed)
    const dice = (k) => { const x_ = Math.sin(k * 127.1 + (opts.seed ?? 3) * 311.7) * 43758.5453; return x_ - Math.floor(x_); }, SLOT = 0.62;
    function twitch(t0, t1) {
        if (!(life > 0)) return;
        for (let k = Math.floor(t0 / SLOT); k <= Math.floor(t1 / SLOT); k++) {
            const tk = (k + dice(3 * k)) * SLOT;
            const c = commands[commands.length - 1], ears = c.hear && tk > c.t + 1.2;                    // (while it listens they move twice as often, and among those that are open)
            if (!(tk > t0 && tk <= t1) || dice(3 * k + 1) > (ears ? 0.95 : 0.62)) continue;
            let i = main[Math.floor(dice(3 * k + 2) * main.length) % main.length];
            for (let q = 0; ears && q < 40 && x[i] < at(i, 'shut') + 0.35; q++) i = main[Math.floor(dice(3 * k + 2 + 0.37 * (q + 1)) * main.length) % main.length];
            const push = life * (1.6 + 2.6 * dice(5 * k + 4)) * (ears ? 1.5 : 1);
            for (const j of main) {
                const d = Math.hypot(at(i, 'qx') - at(j, 'qx'), at(i, 'qy') - at(j, 'qy'), at(i, 'qz') - at(j, 'qz'));
                if (d < 0.045 && at(j, 'open') - at(j, 'shut') > 0.2) v[j] += push * Math.exp(-((d / 0.017) ** 2));
            }
        }
    }
    // ---- the cone hangs on its neck like a heavy fruit: a pendulum that the chest drags along
    const hang = { k: opts.swing ?? 0, bones: ['neck_1', 'neck_2', 'neck_3'].map((q) => sk.bones.find((b) => b.name === q)).filter(Boolean), chest: sk.bones.find((b) => b.name === 'neck_0'), p: [], yaw: 0, vyaw: 0, pit: 0, vpit: 0 };
    const v3 = () => new THREE.Vector3(), q4 = () => new THREE.Quaternion(), pn = v3(), fw = v3(), le = v3(), qa = q4(), qb = q4(), qc = q4(), UP = new THREE.Vector3(0, 1, 0);
    // ---- WHAT IT CHANGES ON THE SKELETON after the walking program has set it: the ribs (breath), neck and ring joints (all open it draws the neck in and pushes the hide outward), the heavy cone's late swing.
    // Whatever nobody has set since is put back first, so nothing ever adds up.
    const boneOf = (q) => sk.bones.find((b) => b.name === q), opens = Object.entries(X.opening || {}).map(([k, d]) => ({ b: boneOf(k), p: new THREE.Vector3(d[0], d[1], d[2]), q: new THREE.Quaternion(d[3], d[4], d[5], d[6]) })).filter((o) => o.b);
    const ribs = ['rib_L', 'rib_R'].map(boneOf).filter(Boolean).map((b) => ({ b, p: b.position.clone(), out: new THREE.Vector3(1, 0, 0).applyQuaternion(b.quaternion) }));
    const mine = [...new Set([...hang.bones, ...opens.map((o) => o.b)])].map((b) => ({ b, p0: b.position.clone(), q0: b.quaternion.clone(), p: null, q: null }));
    // a breath: in within two fifths of it, out slower, a short rest
    const BREATH = opts.breathHz ?? 0.30, lung = (t) => { const f = t * BREATH, u = f - Math.floor(f); return u < 0.40 ? ease(u / 0.40) : 1 - ease((u - 0.40) / 0.52); };
    let wide = 0;
    function trunk(t, dt) {
        for (const m of mine) { if (m.q && m.b.quaternion.equals(m.q)) m.b.quaternion.copy(m.q0); if (m.p && m.b.position.equals(m.p)) m.b.position.copy(m.p0); }
        for (const m of mine) { m.q0.copy(m.b.quaternion); m.p0.copy(m.b.position); }
        // the flanks go out and in; and now and then the skin over the ribs shivers for a third of a second, as under a fly
        const n = Math.floor(t / 3.1), t0 = 3.1 * (n + 0.15 + 0.6 * rnd(n, 91 + (opts.seed | 0))), x = t - t0, shiver = life > 0 && rnd(n, 92 + (opts.seed | 0)) < 0.62 && x > 0 && x < 0.6 ? 0.0042 * Math.min(1, life) * Math.exp(-x / 0.13) * Math.sin(2 * Math.PI * 8.5 * x) : 0, side = rnd(n, 93 + (opts.seed | 0)) < 0.6 ? 0 : 1;
        ribs.forEach((r, k) => { r.b.position.copy(r.p).addScaledVector(r.out, 0.0072 * breath * lung(t) + (k === side ? shiver : 0)); if (k === side && shiver) r.b.position.y += 0.6 * shiver; });
        const c = commands[commands.length - 1], aim_ = opts.posed ? 0 : c.whole;                       // (posed: a still whose stance already has the neck drawn in)
        wide += (aim_ - wide) * (1 - Math.exp(-dt / (c.fright ? 0.07 : 0.45)));
        if (wide > 0.002) for (const o of opens) { o.b.position.addScaledVector(o.p, wide); o.b.quaternion.multiply(q4().slerp(o.q, wide)); }
        sway(dt);
        for (const m of mine) { (m.q ??= q4()).copy(m.b.quaternion); (m.p ??= v3()).copy(m.b.position); }
    }
    function sway(dt) {
        if (!hang.k || !hang.chest || hang.bones.length < 3) return;
        group.updateMatrixWorld(true);
        pn.setFromMatrixPosition(hang.chest.matrixWorld);
        fw.setFromMatrixPosition(hang.bones[2].matrixWorld).sub(pn).setY(0).normalize(); le.crossVectors(UP, fw);
        if (dt > 0) {
            hang.p.push([pn.clone(), dt]); if (hang.p.length > 3) hang.p.shift();
            if (hang.p.length === 3) {
                const [[a], [b, d1], [c, d2]] = hang.p, ax = c.clone().sub(b).divideScalar(d2).sub(b.clone().sub(a).divideScalar(d1)).divideScalar(0.5 * (d1 + d2)).clampLength(0, 6);
                const side = ax.dot(le), up = ax.y, ahead = ax.dot(fw), n = Math.max(1, Math.round(dt * 240)), h = dt / n, w = 2 * Math.PI * 1.15, z = 0.24;
                for (let i = 0; i < n; i++) {
                    hang.vyaw += h * (-w * w * hang.yaw - 2 * z * w * hang.vyaw - 2.6 * side); hang.yaw += h * hang.vyaw;
                    hang.vpit += h * (-w * w * hang.pit - 2 * z * w * hang.vpit + 2.1 * up - 0.8 * ahead); hang.pit += h * hang.vpit;
                }
                const cap = (x, m) => m * Math.tanh(x / m); hang.yaw = cap(hang.yaw, 0.22); hang.pit = cap(hang.pit, 0.18);
            }
        }
        for (const b of hang.bones) {                                                                 // a third of it in each joint, about the world's own axes
            b.parent.getWorldQuaternion(qa); b.getWorldQuaternion(qb);
            qc.setFromAxisAngle(UP, hang.k * hang.yaw / 3).multiply(q4().setFromAxisAngle(le, hang.k * hang.pit / 3)).multiply(qb);
            b.quaternion.copy(qa.invert().multiply(qc)); b.updateMatrixWorld(true);
        }
    }

    function skeletonNow() {
        inv.copy(mesh.matrixWorld).invert();
        for (const j of joints) {
            M.multiplyMatrices(inv, sk.bones[j].matrixWorld).multiply(sk.boneInverses[j]);
            const e = M.elements, o = j * 12;
            for (let r = 0; r < 3; r++) { J[o + 4 * r] = e[r]; J[o + 4 * r + 1] = e[4 + r]; J[o + 4 * r + 2] = e[8 + r]; J[o + 4 * r + 3] = e[12 + r]; }
        }
    }
    const B = new Float64Array(12);
    function blend(i) {
        B.fill(0);
        for (let k = 0; k < 4; k++) { const w = at(i, 'w' + k); if (!(w > 0)) continue; const o = at(i, 'j' + k) * 12; for (let q = 0; q < 12; q++) B[q] += w * J[o + q]; }
    }
    // which way is outward and which way the cone points, at every bract, in the world (for what it hears)
    function places() {
        const m = mesh.matrixWorld.elements;
        for (const i of main) {
            blend(i);
            const o = i * W, q = [T[o], T[o + 1], T[o + 2]], c = Math.cos(T[o + F.shut]), s = Math.sin(T[o + F.shut]);
            const y = [0, 1, 2].map((k) => T[o + 6 + k] * c + T[o + 9 + k] * s), z = [0, 1, 2].map((k) => T[o + 9 + k] * c - T[o + 6 + k] * s);
            const p = [0, 1, 2].map((r) => B[4 * r] * q[0] + B[4 * r + 1] * q[1] + B[4 * r + 2] * q[2] + B[4 * r + 3]);
            const yy = [0, 1, 2].map((r) => B[4 * r] * y[0] + B[4 * r + 1] * y[1] + B[4 * r + 2] * y[2]), zz = [0, 1, 2].map((r) => B[4 * r] * z[0] + B[4 * r + 1] * z[1] + B[4 * r + 2] * z[2]);
            const wd = (r, a) => m[r] * a[0] + m[4 + r] * a[1] + m[8 + r] * a[2];
            if (EAR) {                                                     // each bract hears where its woody end lies on the cone (asked at the root, on the neck, the ones that face you would open by 58 degrees instead of 85)
                const g = (k) => { const a = T[o + F[k + 'x']], b = T[o + F[k + 'y']], c = T[o + F[k + 'z']]; return [0, 1, 2].map((r) => B[4 * r] * a + B[4 * r + 1] * b + B[4 * r + 2] * c + (k === 'p' ? B[4 * r + 3] : 0)); };
                const P_ = g('p'), D_ = g('d'), R_ = g('r'), S_ = g('s'), T_ = g('t');
                for (let r = 0; r < 3; r++) { root[3 * i + r] = wd(r, P_) + m[12 + r]; out[3 * i + r] = wd(r, D_); axis[3 * i + r] = wd(r, R_); side[3 * i + r] = wd(r, S_); ahead_[3 * i + r] = wd(r, T_); }
            } else for (let r = 0; r < 3; r++) { root[3 * i + r] = wd(r, p) + m[12 + r] + 0.10 * wd(r, yy); out[3 * i + r] = wd(r, zz); axis[3 * i + r] = wd(r, yy); }
        }
    }
    // the angle each bract wants under a command
    function wants(c) {
        const al = c.want || (c.want = new Float64Array(n)), turn = c.turn || (c.turn = new Float64Array(n));
        if (c.done) return al;
        places();
        let best = -9, from = null;
        const H = c.hear;
        for (const i of main) {
            const a = at(i, 'a');
            let w = c.whole, crown = 0;
            turn[i] = 0;
            if (H) {
                const q = [H.x - root[3 * i], H.y - root[3 * i + 1], H.z - root[3 * i + 2]], l = Math.hypot(...q) || 1;
                let f = 0, e = 0;
                for (let r = 0; r < 3; r++) { q[r] /= l; f += q[r] * axis[3 * i + r]; }
                for (let r = 0; r < 3; r++) { q[r] -= 0.35 * f * axis[3 * i + r]; e += q[r] * q[r]; }
                let d = 0;
                for (let r = 0; r < 3; r++) d += q[r] / Math.sqrt(e) * out[3 * i + r];
                if (d > best) { best = d; from = i; }
                w = Math.max(w, c.amount * ease((d - 0.46) / 0.44));
                crown = opts.posed ? 0.8 * Math.min(1, Math.max(0, (a - 230) / 90)) * Math.min(1, Math.max(0, 1.25 * Math.cos(at(i, 'phi')) + 0.15)) : 0;
                if (EAR) { let sx = 0, sy = 0; for (let r = 0; r < 3; r++) { sx += q[r] / Math.sqrt(e) * side[3 * i + r]; sy += q[r] / Math.sqrt(e) * ahead_[3 * i + r]; } turn[i] = Math.min(0.75, Math.max(-0.75, Math.atan2(sx, Math.max(sy, 0.25)))) * 0.7; }
            }
            w = Math.min(1.08, w * lerpTable(a, [-80, -30, 10, 60, 120, 400], [0.12, 0.30, 0.62, 0.90, 1, 1]) * own[i]);
            const k = c.whole > 0.5 ? lerpTable(a, [0, 120, 250, 330, 400], [1.04, 0.97, 0.78, 0.63, 0.50]) : (opts.posed ? lerpTable(a, [0, 120, 250, 330, 400], [1.02, 0.98, 0.78, 0.56, 0.42]) : lerpTable(a, [0, 120, 230, 300, 360, 410], [1.02, 0.98, 0.76, 0.50, 0.27, 0.12]) * wild[i]);
            al[i] = c.whole > 0.5 ? Math.max(at(i, 'open') * c.whole * own[i], 88 * DEG * k * (H ? w : 0)) : 88 * DEG * k * w;
            if (crown > 0) al[i] += 11 * DEG * crown * w;
            al[i] = Math.min(al[i], Math.max(at(i, 'open') * 1.06, H ? 90 * DEG : 0));
        }
        for (let p = 0; p < pairs.length; p += 3) { const i = pairs[p], j = pairs[p + 1]; al[i] = Math.max(al[i], Math.min(al[j] * pairs[p + 2], Math.max(at(i, 'open'), H ? 88 * DEG : 0))); }
        for (const i of main) turn[i] *= Math.min(1.2, Math.max(0, al[i] - at(i, 'shut')));             // (it turns its face only as far as it has come away from the others)
        // the wave: from the bract that faces the sound, or from the shoulders forward
        c.delay = new Float64Array(n);
        let most = 0;
        c.from = from ?? commands[Math.max(0, commands.indexOf(c) - 1)].from ?? null;
        for (const i of main) {
            const f = c.from, d = f == null ? Math.max(0, (at(i, 'a') + 40) / 1000) : Math.hypot(root[3 * i] - root[3 * f], root[3 * i + 1] - root[3 * f + 1], root[3 * i + 2] - root[3 * f + 2]);
            c.delay[i] = c.fright ? 0.3 * late[i] : 0.06 + (d < 0.03 ? 0 : 0.22) + d / WAVE + 2.2 * late[i];                // (the one that faces the sound lifts first, alone)
            most = Math.max(most, d);
        }
        if (!c.fright && !c.hear && !c.whole) for (const i of main) c.delay[i] = 0.06 + (most - (c.delay[i] - 0.28 - 2.2 * late[i]) * WAVE) / 0.8 + 2.2 * late[i];      // it stops listening: the wave runs back, the one that faced the sound shuts last
        c.done = true;
        return al;
    }
    function aim(t) {
        for (const i of main) {
            let k = commands.length - 1;
            for (; k > 0; k--) { wants(commands[k]); if (t >= commands[k].t + commands[k].delay[i]) break; }
            const c = commands[k];
            let g = k === 0 && !c.hear && !c.whole ? 0 : wants(c)[i];
            if (g > at(i, 'shut') && !opts.posed) { const u = t - c.t - c.delay[i] - rest[i]; g = Math.min(Math.max(at(i, 'open') * 1.06, 90 * DEG), g * (1 + 0.6 * sag[i])) * (u > 0 ? 1 - sag[i] : 1); }       // a little too far at first; then, each at its own time, it settles with a small knock
            goal[i] = Math.max(g, at(i, 'shut')); twGoal[i] = c.turn ? c.turn[i] : 0;
            c.last = true;
        }
    }
    function step(t, dt, fast) {
        for (const i of main) {
            const w = omega[i] * (fast ? 2.6 : goal[i] > x[i] + 0.12 ? 0.50 : 0.85);                      // (opening is slow, settling and shutting quicker)
            const a = w * w * (goal[i] - x[i]) - 2 * (fast ? 0.9 : zeta[i]) * w * v[i];
            v[i] += a * dt; x[i] += v[i] * dt;
            tw[i] += (twGoal[i] - tw[i]) * (1 - Math.exp(-0.45 * w * dt));
            if (x[i] < at(i, 'shut')) { x[i] = at(i, 'shut'); if (v[i] < 0) v[i] *= -0.18; }              // it knocks shut
        }
    }
    function write(t) {
        data.copyWithin(16 * 0, 0, 0);
        for (let i = 0; i < n; i++) { const o = i * WIDE * 4; for (let k = 0; k < 16; k++) data[o + 16 + k] = data[o + k]; }
        skeletonNow();
        const back = F.mx == null ? 0 : opts.posed ? commands[commands.length - 1].whole : wide;         // how far the neck is drawn in
        for (let i = 0; i < n; i++) {
            const o = i * W, k = at(i, 'kind'), shut = at(i, 'shut'), open = at(i, 'open');
            let al = 0, s = 0;
            if (k < 3) {
                const m = parent[i] >= 0 ? parent[i] : i, um = Math.max(1e-3, at(m, 'open') - at(m, 'shut')), share = (x[m] - at(m, 'shut')) / um;
                al = hand.on ? shut + (open - shut) * hand.v[m] : x[m];
                s = hand.on ? hand.v[m] : share;
                if (k === 2) al = Math.max(al - at(i, 'less') * Math.min(1, 3 * Math.max(0, s)), shut);
                else al += breath * DEG * lung(t - (at(i, 'a') + 60) / 1500) * (3.0 - 0.6 * Math.min(1, Math.max(0, s))) * lerpTable(at(i, 'a'), [-60, 0, 120, 380], [0.15, 0.45, 1.0, 0.25]);
            }
            blend(i);
            const c = Math.cos(al), z = Math.sin(al), D = i * WIDE * 4;
            for (let r = 0; r < 3; r++) {
                const a = B[4 * r], b = B[4 * r + 1], e = B[4 * r + 2];
                const ax = a * T[o + 3] + b * T[o + 4] + e * T[o + 5], ay = a * T[o + 6] + b * T[o + 7] + e * T[o + 8], az = a * T[o + 9] + b * T[o + 10] + e * T[o + 11];
                data[D + 4 * r] = ax; data[D + 4 * r + 1] = ay * c + az * z; data[D + 4 * r + 2] = az * c - ay * z;
                data[D + 4 * r + 3] = a * T[o] + b * T[o + 1] + e * T[o + 2] + B[4 * r + 3] + (back ? back * (a * T[o + F.mx] + b * T[o + F.my] + e * T[o + F.mz]) : 0);
            }
            data[D + 12] = Math.min(1.08, Math.max(0, s));
            const own_ = k < 3 ? (parent[i] >= 0 ? parent[i] : i) : -1;
            data[D + 13] = own_ < 0 || !EAR ? 0 : tw[own_]; data[D + 14] = EAR && at(i, 'long') > 0.01 ? 1 / at(i, 'long') : 0;
        }
        if (fresh) { for (let i = 0; i < n; i++) { const o = i * WIDE * 4; for (let k = 0; k < 16; k++) data[o + 16 + k] = data[o + k]; } fresh = false; }
        tex.needsUpdate = true;
    }
    for (const i of main) x[i] = at(i, 'shut');
    const api = {
        mesh, uniforms: U, rows: n, table: T, fields: F, main,
        command(c, t) { commands.push({ whole: 0, hear: null, amount: 1, fright: false, ...c, t: t ?? time ?? 0 }); if (commands.length > 6) commands.splice(1, 1); },
        hear(p, q = {}) { hand.on = false; const b = commands[commands.length - 1]; api.command({ whole: q.whole ?? (b.fright ? 0 : b.whole), hear: p ? new THREE.Vector3(p.x ?? p[0], p.y ?? p[1], p.z ?? p[2]) : null, amount: q.amount ?? 1 }, q.at); },
        whole(k, q = {}) { hand.on = false; const b = commands[commands.length - 1]; api.command({ whole: k, hear: q.hear === undefined ? b.hear : q.hear, amount: q.amount ?? b.amount }, q.at); },
        fright(q = {}) { hand.on = false; api.command({ fright: true, amount: 0 }, q.at); },
        breath(k) { breath = k; },
        life(k) { life = k; },
        swing(k) { hang.k = k; hang.p = []; hang.yaw = hang.vyaw = hang.pit = hang.vpit = 0; },
        set(a) { hand.on = !!a; hand.v = a; },
        opening(i) { return x[i]; },
        drawn() { return F.mx == null ? 0 : opts.posed ? commands[commands.length - 1].whole : wide; },
        turned(i) { return data[i * WIDE * 4 + 13]; },
        share(i) { return data[i * WIDE * 4 + 12]; },                 // how far open a row is drawn, 0 .. 1
        settle() { group.updateMatrixWorld(true); skeletonNow(); const c = commands[commands.length - 1]; commands.splice(0, commands.length - 1); time = null; const w = wants(c); for (const i of main) { x[i] = Math.max(w[i], at(i, 'shut')); v[i] = 0; tw[i] = twGoal[i] = c.turn ? c.turn[i] : 0; } fresh = true; },
        jump() { fresh = true; },
        update(t) {
            if (time == null) time = t;
            const dt = Math.min(0.25, Math.max(0, t - time)), m = Math.ceil(dt * 120 - 1e-6);
            trunk(t, dt);
            group.updateMatrixWorld(true);
            if (m > 0) {
                skeletonNow();
                twitch(time, t);
                for (let k = 1; k <= m; k++) { const u = time + dt * k / m; aim(u); step(u, dt / m, commands[commands.length - 1].fright && u >= commands[commands.length - 1].t); }
            }
            time = t;
            write(t);
        },
    };
    return api;
}

function coneMaterial(src, tex, U, power = 1.0) {
    const { texture, textureLoad, uv, attribute, ivec2, vec2, vec3, vec4, float, int, mix, dot, normalMap, positionGeometry, normalGeometry, normalLocal, positionPrevious, positionViewDirection, varying, Fn, normalWorld, materialEnvIntensity, vertexColor } = THREE;
    if (src.map) src.map.colorSpace = THREE.SRGBColorSpace;
    for (const t of [src.normalMap, src.roughnessMap]) if (t) t.colorSpace = THREE.NoColorSpace;
    for (const t of [src.map, src.normalMap, src.roughnessMap]) if (t) { t.anisotropy = 16; t.needsUpdate = true; }
    const m = new THREE.MeshPhysicalNodeMaterial({ side: THREE.DoubleSide, metalness: 0, roughness: 0.85 });       // (a bite in a leaf's edge shows the inside of the wood behind it, never nothing)
    m.shadowSide = THREE.DoubleSide;
    const row = int(uv(1).x.add(0.5));
    const cell = (k) => textureLoad(tex, ivec2(int(k), row));
    const d1 = attribute('_d1', 'vec3'), n1 = attribute('_n1', 'vec3');
    m.positionNode = Fn((builder) => {
        // a row: three lines of its matrix; share, twist, one over its length
        const face = (p, t) => { const g = t.y.mul(p.y.mul(t.z).clamp(0.0, 1.2).pow(0.8)).toVar(), cg = g.cos().toVar(), sg = g.sin().toVar(); return (u) => vec3(u.x.mul(cg).add(u.z.mul(sg)), u.y, u.z.mul(cg).sub(u.x.mul(sg))); };      // each leaf turns its face to the listener, more and more toward its end
        const a = cell(0).toVar(), b = cell(1).toVar(), c = cell(2).toVar(), t3 = cell(3).toVar(), s = t3.x, k = s.mul(s).mul(float(3.0).sub(s.mul(2.0))).clamp(0.0, 1.05).toVar();
        const p_ = mix(positionGeometry, d1, k).toVar(), way = face(p_, t3), d = way(p_).toVar(), q = way(mix(normalGeometry, n1, k)).toVar();
        normalLocal.assign(vec3(dot(a.xyz, q), dot(b.xyz, q), dot(c.xyz, q)).normalize());
        if (builder.needsPreviousData?.()) {
            const a0 = cell(4), b0 = cell(5), c0 = cell(6), t0 = cell(7).toVar(), s0 = t0.x, k0 = s0.mul(s0).mul(float(3.0).sub(s0.mul(2.0))).clamp(0.0, 1.05), e_ = mix(positionGeometry, d1, k0).toVar(), e = face(e_, t0)(e_).toVar();
            positionPrevious.assign(vec3(dot(a0.xyz, e).add(a0.w), dot(b0.xyz, e).add(b0.w), dot(c0.xyz, e).add(c0.w)));
        }
        return vec3(dot(a.xyz, d).add(a.w), dot(b.xyz, d).add(b.w), dot(c.xyz, d).add(c.w));
    })();
    const vc = attribute('color', 'vec4');
    const opened = varying(cell(3).x.clamp(0.0, 1.0)), sky = varying(mix(vc.a, uv(1).y, cell(3).x.clamp(1e-4, 1.0).pow(power)));
    const st = uv();
    const map = src.map ? texture(src.map, st) : vec4(src.color.r, src.color.g, src.color.b, 1.0);
    const pk = src.roughnessMap ? texture(src.roughnessMap, st) : vec3(1.0, 0.85, 0.0);
    const deep = mix(float(1.0), sky, U.deep);
    const col = map.rgb.mul(vc.rgb).mul(U.tint).toVar('coneColour');
    m.colorNode = col.mul(deep.mul(0.35).add(0.65));                      // (what lies deep has gathered dirt, too)
    if (src.map) { m.opacityNode = map.a; m.alphaTest = 0.5; }
    let n = null;
    if (src.normalMap) {
        const n0 = normalMap(texture(src.normalMap, st).xyz);
        n = n0.add(positionViewDirection.mul(float(1e-3).sub(n0.dot(positionViewDirection)).max(0.0))).normalize();
        m.normalNode = n;
        const dx = THREE.dFdx(n), dy = THREE.dFdy(n), spread = dx.dot(dx).add(dy.dot(dy)).mul(0.3183).min(0.18), a = pk.g.mul(pk.g);
        m.roughnessNode = a.mul(a).add(spread).pow(0.25).clamp(0.05, 1.0);
    } else m.roughnessNode = pk.g;
    m.metalnessNode = float(0.0);
    m.specularIntensity = 0.42;
    m.aoNode = pk.r.mul(deep);
    const N = n || THREE.normalView, thin = pk.b.mul(opened.mul(0.9).add(0.1));
    const through = U.throughColour.mul(col.max(0.0).sqrt()).mul(thin).mul(U.through);
    const base = m.setupLightingModel.bind(m);
    m.setupLightingModel = (builder) => {
        const model = base(builder), direct = model.direct.bind(model), ind = model.indirectDiffuse.bind(model);
        model.direct = (args, b) => {
            // between the bracts the sun reaches only what its shadow map leaves: a little less yet, where the place lies deep
            args.lightColor = args.lightColor.mul(deep.mul(0.55).add(0.45));
            direct(args, b);
            const back = N.dot(args.lightDirection).negate().add(0.10).div(1.10).clamp(0.0, 1.0);
            args.reflectedLight.directDiffuse.addAssign(args.lightColor.mul(back).mul(through).mul(1.0 / Math.PI));
        };
        model.indirectDiffuse = (b) => {
            ind(b);
            const env = builder.environmentNode;
            if (env) {
                const back = normalWorld.negate();
                const irr = env.context({ getUV: () => back, getTextureLevel: () => float(1.0) }).mul(Math.PI).mul(materialEnvIntensity ?? 1.0);
                b.context.reflectedLight.indirectDiffuse.addAssign(irr.mul(through).mul(deep).mul(0.35 / Math.PI));
            }
        };
        return model;
    };
    m.name = 'cone_mantle';
    return m;
}
