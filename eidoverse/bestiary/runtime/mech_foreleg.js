// mech_foreleg.js: WHAT FOLLOWS IN A CYBORG FORELEG (the light four-legged foreleg).
//
//     const follow = mechForeleg(mesh, record);      mesh: the leg's SkinnedMesh, already on its bones; record: the glb's extras.bestiary.follow
//     follow.update();                               after whatever solver has turned the leg's own joints (true when something moved)
//
// bestiary.js calls it by itself for a leg mounted on an animal (create({ cyborg: { parts: [{ kind: 'mech_leg', chain, path }] } })) and for a file that carries one (followersOf).
//
// A solver turns only the pins the animal has too: carpus, metacarpus, two joints a toe. Everything soft or sprung hangs on helper joints (m_*), and this module sets them from those turns alone:
//   the heel          turns by the mean of its two long toes
//   the black sheet   lies on helpers that turn half as far as each knuckle
//   the leaf          keeps its length: four joints along it, read from a table over the toes' turn (made by the drawing's own law)
//   the tendons       crimp, round the roller, over the clip, to the heel's hook: three straight runs, one joint each, stretched along itself. A cord does not stretch in life, it SLIDES through the bell mouth of its
//                     muscle: so its braid is slid on the page by exactly what the cord slides (a few hundred texture places a leg, only while something moves)
//   the front cords   lie on the condyle: an arc that grows with the wrist's fold, a joint that turns half as far, the same sliding braid
//   the muscles       draw a cord in: they swell, their end fitting comes up a little and turns toward its cord
//   the kneecap       tilts on its two ear screws (record.knee)
// No simulation, no memory: the same turns give the same leg, in any order of frames. Nothing runs while no pin moves. All sizes are the record's, in metres of the bind.
const THREE = globalThis.THREE;
const EPS = 2e-5;                                     // radians: a smaller turn moves nothing one can see

const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

function twist(m, ax) {
    // the turn (radians) of a rotation matrix about an axis it (nearly) turns about
    const e = m.elements;
    const s = 0.5 * ((e[6] - e[9]) * ax.x + (e[8] - e[2]) * ax.y + (e[1] - e[4]) * ax.z);
    return Math.atan2(s, 0.5 * (e[0] + e[5] + e[10] - 1));
}

export function followersOf(gltf, group) {
    // a file that carries such a leg itself (a creature it was written into, or the leg alone): its record's follow (one leg) or follows (several, each naming its mesh)
    const x = gltf.userData?.bestiary || {}, rows = x.follows || (x.follow ? [{ follow: x.follow }] : []), out = [];
    for (const r of rows) {
        let mesh = null;
        const pad = 'm_pad' + (r.follow.side === 'R' ? '_R' : '_L');
        group.traverse((o) => { if (!mesh && o.isSkinnedMesh && (!r.mesh || o.name === r.mesh) && o.skeleton.bones.some((b) => b.name === pad)) mesh = o; });
        if (mesh) out.push(mechForeleg(mesh, r.follow));
    }
    return out;
}

export function mechForeleg(mesh, rec) {
    const V = THREE.Vector3, M = THREE.Matrix4;
    const sk = mesh.skeleton, sfx = rec.side === 'R' ? '_R' : '_L';
    const at = new Map(sk.bones.map((b, i) => [b.name, i]));
    const need = (n0) => {
        const n = rec.names?.[n0] ?? n0;              // (an animal without four toes: the machine brings its own joints, named by the slot's rule)
        const i = at.get(n + sfx);
        if (i === undefined) throw new Error(`[mech_foreleg] the leg's skin has no joint ${n + sfx}`);
        return { bone: sk.bones[i], inv: sk.boneInverses[i], bind: sk.boneInverses[i].clone().invert() };
    };
    const v3 = (a) => new V(a[0], a[1], a[2]);
    const pin = (n) => { const p = rec.pins[n + sfx]; return { p: v3(p.p), ax: v3(p.axis).normalize() }; };

    // ------------------------------------------------------------------------------------------------ joints
    const radius = need('radius'), carpus = need('carpus'), meta = need('metacarpus');
    const own = { radius, carpus, meta };
    const helper = (n, par) => {
        const h = need(n);
        h.par = own[par];
        h.pre = h.par.inv;                            // bind-space turn (about the parent's own) -> the bone's place under its parent
        h.bone.matrixAutoUpdate = false;
        return h;
    };
    const set = (h, rel) => {
        if (Y) h.bone.matrix.multiplyMatrices(h.pre, Y).multiply(rel).multiply(Yi).multiply(h.bind);
        else h.bone.matrix.multiplyMatrices(h.pre, rel).multiply(h.bind);
        h.bone.matrixWorld.multiplyMatrices(h.par.bone.matrixWorld, h.bone.matrix);
        h.bone.matrixWorldNeedsUpdate = true;         // (whatever hangs on it, and the next full pass)
    };
    const toes = rec.digits.map((d) => ({ d, j: need(`f_digit${d}_0`), pin: pin(`f_digit${d}_0`), half: helper(`m_half${d}`, 'meta'), hp: pin(`m_half${d}`), m: 0 }));
    const wrist = helper('m_wrist', 'radius'), knee = helper('m_knee', 'carpus'), pad = helper('m_pad', 'meta');
    const pC1 = pin('carpus'), pKnee = pin('m_knee'), pPad = pin('m_pad');
    const leaf = [1, 2, 3, 4].map((i) => helper(`m_leaf${i}`, 'meta'));
    const lf = rec.leaf, lo = v3(lf.o), ld = v3(lf.down), lw = v3(lf.fwd), lx = v3(lf.out);
    const row0 = Math.round(-lf.d0 / lf.step);
    const mus = {};
    for (const [q, r] of Object.entries(rec.muscles)) {
        const w = rec.work[q[0]], ax = v3(r.axis);
        mus[q] = { belly: helper(`m_belly_${q}`, 'radius'), crimp: helper(`m_crimp_${q}`, 'radius'), p: v3(r.p), d: v3(r.d), mouth: v3(r.mouth), b: v3(r.belly), ax, w, at: new V(), a: 0 };
    }
    const ten = Object.entries(rec.tendons).map(([q, r]) => ({
        q, runs: [1, 2, 3].map((i) => helper(`m_tendon_${q}${i}`, 'radius')), roller: v3(r.roller), r: r.r, saddle: v3(r.saddle), hook: v3(r.hook), x: r.x, L0: r.rest, L: r.rest.slice(), m: mus[r.muscle],
        A: new V(), C: new V(), E0: new V(), E1: new V(), S: new V(), H: new V(), base: null }));
    const front = { r: rec.front.r, arc0: rec.front.r * rec.front.arc * Math.PI / 180, L0: 0, L: 0, m: Object.values(rec.front.muscles).map((q) => mus[q]) };
    front.L0 = front.L = front.arc0;

    // ------------------------------------------------------------------------------------------------ the braid's place on the page: the points' (u, v) of this leg alone (every file read gives its own points)
    let uv = null, uv0 = null;
    const rings = [];
    if (rec.rings?.length && mesh.geometry.attributes.uv) {
        const src = mesh.geometry.attributes.uv;
        uv0 = new Float32Array(src.count * 2);
        for (let i = 0; i < src.count; i++) { uv0[2 * i] = src.getX(i); uv0[2 * i + 1] = src.getY(i); }
        uv = new THREE.BufferAttribute(uv0.slice(), 2).setUsage(THREE.DynamicDrawUsage);
        mesh.geometry.setAttribute('uv', uv);
        for (const r of rec.rings) rings.push({ i: r.first, n: r.n, c: r.c, du: r.dir[0], dv: r.dir[1], cord: r.cord, s: 0 });
    }
    // (runs of points that lie side by side go up together)
    const spans = [];
    for (const r of [...rings].sort((a, b) => a.i - b.i)) {
        const l = spans[spans.length - 1];
        if (l && r.i <= l[0] + l[1] + 64) l[1] = r.i + r.n - l[0];
        else spans.push([r.i, r.n]);
    }

    // ------------------------------------------------------------------------------------------------ one pose
    const W = new M(), Wi = new M(), Mc = new M(), Mm = new M(), Mt = new M(), Mi = new M(), K = new M(), R = new M(), T = new M(), B = new M();
    const a = new V(), b = new V(), c = new V(), z = new V(), y = new V(), tmp = new V();
    const quat = new THREE.Quaternion();
    const about = (out, p, ax, ang) => {              // the turn about a line in the bind's space
        out.makeRotationAxis(ax, ang);
        a.copy(p).applyMatrix4(out);
        const e = out.elements;
        e[12] = p.x - a.x; e[13] = p.y - a.y; e[14] = p.z - a.z;
        return out;
    };
    // (a flat hand that points outward was DRAWN pointing straight ahead and the finished leg turned back about the upright through its wrist: rec.turn. This module counts in the drawing, so every turn goes there and back)
    const Y = rec.turn ? about(new M(), v3(rec.turn.p), new V(0, 1, 0), rec.turn.a) : null, Yi = Y ? Y.clone().invert() : null;
    const rel = (out, j) => {                         // a joint's turn seen from the still radius
        out.multiplyMatrices(j.bone.matrixWorld, j.inv).premultiply(Wi);
        return Y ? out.premultiply(Yi).multiply(Y) : out;
    };
    const PIN = new V(1, 0, 0);
    const basis = (out, x, p) => {                    // a frame at p that looks along x (unit), its third axis near the pins'
        z.copy(PIN).addScaledVector(x, -x.x).normalize();
        y.crossVectors(z, x);
        return out.makeBasis(x, y, z).setPosition(p);
    };
    // the bind's frames of the runs, made by the same rule (so a leg at rest is the bind)
    const runBase = (p, q) => { c.copy(q).sub(p); const l = c.length(); basis(B, c.divideScalar(l), p); return { inv: B.clone().invert(), L: l }; };

    function touch(t) {
        // where the tendon meets and leaves the roller, looking along the pin: t.A, t.C, t.S -> t.E0, t.E1 and the runs' lengths
        const side = 1, r = t.r;
        const tan = (P, sg) => {
            const f = P.z - t.C.z, u = P.y - t.C.y, L = Math.hypot(f, u);
            return Math.atan2(u, f) + sg * Math.acos(Math.min(1, Math.max(-1, r / L)));
        };
        const a0 = tan(t.A, side), a1 = tan(t.S, -side);
        let da = (a1 - a0) % (2 * Math.PI);
        if (da < 0) da += 2 * Math.PI;
        const on = da <= Math.PI;
        if (on) {
            t.E0.set(t.x, t.C.y + r * Math.sin(a0), t.C.z + r * Math.cos(a0));
            t.E1.set(t.x, t.C.y + r * Math.sin(a0 + da), t.C.z + r * Math.cos(a0 + da));
        } else {
            // it has lifted off: the place of the straight line nearest to the roller
            const vy = t.S.y - t.A.y, vz = t.S.z - t.A.z;
            const f = Math.min(0.95, Math.max(0.05, ((t.C.y - t.A.y) * vy + (t.C.z - t.A.z) * vz) / (vy * vy + vz * vz)));
            t.E0.lerpVectors(t.A, t.S, f);
            t.E1.copy(t.E0);
        }
        t.L[0] = t.E0.distanceTo(t.A);
        t.L[1] = on ? r * da : 0;
        t.L[2] = t.S.distanceTo(t.E1);
        t.L[3] = t.H.distanceTo(t.S);
    }
    const len = (l) => l[0] + l[1] + l[2] + l[3];

    function muscle(m, drawn, toward) {
        // drawn: metres of cord drawn in (+) or out (-); toward: where its cord goes next
        const w = m.w, s = drawn >= 0 ? ss(0, w.full, drawn) : -0.6 * ss(0, w.full, -drawn);
        m.a = s;
        m.at.copy(m.d).multiplyScalar(-w.rise * s);
        T.makeTranslation(m.at.x, m.at.y, m.at.z);
        if (w.turn > 0 && toward) {
            b.copy(m.p).add(m.at);
            c.copy(toward).sub(b).normalize();
            quat.setFromUnitVectors(m.rest ?? (m.rest = c.clone()), c);       // (at rest it already stands so many degrees off its cord: only the change counts)
            const ang = 2 * Math.acos(Math.min(1, Math.abs(quat.w))), sg = quat.w < 0 ? -1 : 1;
            if (ang > 1e-6) {
                const n = Math.sin(ang / 2);
                y.set(sg * quat.x / n, sg * quat.y / n, sg * quat.z / n);
                R.makeRotationAxis(y.normalize(), ang * w.turn);
            } else R.identity();
            // about the fitting's root, then up
            K.makeTranslation(b.x, b.y, b.z).multiply(R);
            K.multiply(B.makeTranslation(-m.p.x, -m.p.y, -m.p.z));
        } else K.copy(T);
        set(m.crimp, K);
        m.now = m.now || new V();
        m.now.copy(m.mouth).applyMatrix4(K);
        // the belly: fuller across its own line
        const f = 1 + w.swell * s;
        basis(B, a.copy(m.ax), m.b);
        R.copy(B).invert();
        B.scale(tmp.set(1 / Math.sqrt(f), f, f)).multiply(R);
        T.makeTranslation(m.at.x * 0.5, m.at.y * 0.5, m.at.z * 0.5);
        set(m.belly, T.multiply(B));
    }

    const angles = { c1: 0, c2: 0, m: toes.map(() => 0), heel: 0 };
    let last = null, first = true;
    function update(force = false) {
        W.multiplyMatrices(radius.bone.matrixWorld, radius.inv);
        Wi.copy(W).invert();
        rel(Mc, carpus);
        rel(Mm, meta);
        const c1 = twist(Mc, pC1.ax);
        Mi.copy(Mm).invert();
        K.copy(Mc).invert().multiply(Mm);
        const c2 = twist(K, pC1.ax);
        let h = 0, moved = force || first || !last || Math.abs(c1 - last[0]) > EPS || Math.abs(c2 - last[1]) > EPS;
        toes.forEach((t, i) => {
            rel(Mt, t.j).premultiply(Mi);
            t.m = twist(Mt, t.pin.ax);
            if (last && Math.abs(t.m - last[2 + i]) > EPS) moved = true;
            if (rec.pad.includes(t.d)) h += t.m / rec.pad.length;
        });
        // (a wrist that is also turned aside has no angle of its own: its matrix is part of what is looked at)
        const e = Mm.elements, sum = e[0] + 3 * e[4] + 5 * e[8] + 7 * e[1] + 11 * e[12] * 100 + 13 * e[13] * 100 + 17 * e[14] * 100;
        if (last && Math.abs(sum - last[last.length - 1]) > EPS) moved = true;
        if (!moved) return false;
        last = [c1, c2, ...toes.map((t) => t.m), sum];
        angles.c1 = c1; angles.c2 = c2; angles.heel = h; toes.forEach((t, i) => { angles.m[i] = t.m; });

        set(wrist, about(K, pC1.p, pC1.ax, 0.5 * c1));
        const kn = rec.knee;
        set(knee, about(K, pKnee.p, pKnee.ax, (kn.c1 ?? 0) * Math.max(0, c1) + (kn.c2 ?? 0) * Math.max(0, c2)));
        const padM = new M();
        set(pad, about(padM, pPad.p, pPad.ax, h));
        for (const t of toes) set(t.half, about(K, t.hp.p, t.hp.ax, 0.5 * t.m));

        // the leaf: the toes' turn back bends it straighter
        const q = Math.min(lf.table.length - 1.0001, Math.max(0, (-h * 180 / Math.PI - lf.d0) / lf.step)), i0 = Math.floor(q), f = q - i0;
        const r0 = lf.table[i0], r1 = lf.table[i0 + 1], rr = lf.table[row0];
        let clip = null;
        leaf.forEach((l, k) => {
            const j = 3 * k, x = r0[j] + (r1[j] - r0[j]) * f, w = r0[j + 1] + (r1[j + 1] - r0[j + 1]) * f, g = r0[j + 2] + (r1[j + 2] - r0[j + 2]) * f;
            const m = k === 1 ? (clip = new M()) : K;
            m.makeRotationAxis(lx, g);
            b.copy(lo).addScaledVector(ld, rr[j]).addScaledVector(lw, rr[j + 1]).applyMatrix4(m);
            c.copy(lo).addScaledVector(ld, x).addScaledVector(lw, w).sub(b);
            m.elements[12] = c.x; m.elements[13] = c.y; m.elements[14] = c.z;
            set(l, m);
        });
        clip.premultiply(Mm);
        padM.premultiply(Mm);

        // the tendons
        for (const t of ten) {
            t.C.copy(t.roller).applyMatrix4(Mc);
            t.S.copy(t.saddle).applyMatrix4(clip);
            t.H.copy(t.hook).applyMatrix4(padM);
            t.A.copy(t.m.mouth);
            touch(t);
            const L0 = t.L0[0] + t.L0[1] + t.L0[2] + t.L0[3];
            if (!t.base) {
                // the bind's own runs (from the record's places, the leg at rest)
                const s = { ...t, A: t.m.mouth.clone(), C: t.roller.clone(), S: t.saddle.clone(), H: t.hook.clone(), E0: new V(), E1: new V(), L: [0, 0, 0, 0] };
                touch(s);
                t.base = [runBase(s.A, s.E0), runBase(s.E1, s.S), runBase(s.S, s.H)];
                t.m.rest = s.E0.clone().sub(t.m.p).normalize();
            }
            muscle(t.m, L0 - len(t.L), t.E0);
            t.A.copy(t.m.now);
            touch(t);
            const P = [t.A, t.E1, t.S], Q = [t.E0, t.S, t.H];
            t.runs.forEach((r, k) => {
                c.copy(Q[k]).sub(P[k]);
                const l = Math.max(c.length(), 1e-6);
                basis(B, c.divideScalar(l), P[k]);
                B.scale(tmp.set(Math.min(4, Math.max(0.05, l / t.base[k].L)), 1, 1)).multiply(t.base[k].inv);
                set(r, B);
            });
        }
        front.L = front.arc0 + front.r * c1;
        for (const m of front.m) muscle(m, -front.r * c1, null);

        // the braid slides by what each cord slides
        if (uv) {
            let any = false;
            for (const r of rings) {
                let s = 0;
                const t = r.cord === 'o' ? ten[0] : r.cord === 'i' ? ten[1] : null;
                if (t) for (let k = 0; k < 4; k++) s += r.c[k] * (t.L[k] - t.L0[k]);
                else s = r.c[0] * (front.L - front.L0);
                if (Math.abs(s - r.s) < 2e-5) continue;                 // (a fiftieth of a millimetre)
                r.s = s;
                any = true;
                for (let i = r.i; i < r.i + r.n; i++) {
                    uv.array[2 * i] = uv0[2 * i] + r.du * s;
                    uv.array[2 * i + 1] = uv0[2 * i + 1] + r.dv * s;
                }
            }
            if (any) {
                uv.clearUpdateRanges?.();
                for (const [i, n] of spans) uv.addUpdateRange?.(2 * i, 2 * n);
                uv.needsUpdate = true;
            }
        }
        first = false;
        return true;
    }
    return {
        update, angles, record: rec, mesh,
        // what a check or a sound wants to know: degrees and metres
        state: () => ({ c1: angles.c1 * 180 / Math.PI, c2: angles.c2 * 180 / Math.PI, toes: angles.m.map((x) => x * 180 / Math.PI), heel: angles.heel * 180 / Math.PI,
            drawn_in: ten.map((t) => len(t.L0) - len(t.L)), front_out: front.L - front.L0, work: Object.fromEntries(Object.entries(mus).map(([k, m]) => [k, m.a])) }),
    };
}
