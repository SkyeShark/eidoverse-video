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
//   toes of its own   where the wearer has not got four of his own in their places: they take the turns of his foot's joints (record.lead)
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
        const pad = (r.follow.kind === 'hoof' ? r.follow.names?.m_band ?? (r.follow.claws?.toe ? 'm_band_o' : 'm_band') : 'm_pad') + (r.follow.side === 'R' ? '_R' : '_L');      // (a hind leg's helpers have names of their own: one animal may wear both)
        group.traverse((o) => { if (!mesh && o.isSkinnedMesh && (!r.mesh || o.name === r.mesh) && o.skeleton.bones.some((b) => b.name === pad)) mesh = o; });
        if (mesh) out.push(mechForeleg(mesh, r.follow));
    }
    return out;
}

export function mechForeleg(mesh, rec) {
    if (rec.kind === 'hoof') return sprungHoof(mesh, rec);        // a hoof on the same forearm: a record of another kind, a law of its own (below)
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

    // TOES THAT THE MACHINE BRINGS TAKE THEIR TURNS FROM THE LIVING FOOT (rec.lead: { a toe's joint: [the wearer's joints whose turns it adds up] }). An animal whose own toes stand elsewhere (a llama's two, a bear's row of five drawn as one,
    // an axolotl's splayed fingers) has nobody who turns these: the paw would stand stiff like a board when the hand rolls over it. Each of his joints is read as how far it has turned against the one above it about this toe's own pin. A hoof has two joints
    // below the cannon, a paw's toe bends in the first: there the first one takes both turns, so the toes lie flat while his hoof does
    const lead = [], his = new Map();                                    // his own joints below the wrist: { bone, bind, what is above it }
    if (rec.lead) {
        (function down(o, up) {
            for (const k of o.children) if (k.isBone && !at.has(k.name)) { const h = { bone: k, up, bind: up.bind.clone().multiply(new M().compose(k.position, k.quaternion, k.scale)) }; h.inv = h.bind.clone().invert(); his.set(k.name, h); down(k, h); }
        })(rec.hand ? carpus.bone : meta.bone, rec.hand ? carpus : meta);
        const made = new Map();
        for (const [n, own_] of Object.entries(rec.lead)) {
            const h = need(n), q = pin(n);
            h.par = made.get(n.replace(/_1$/, '_0')) ?? meta;
            h.pre = h.par.inv;
            h.bone.matrixAutoUpdate = false;
            made.set(n, h);
            lead.push({ h, p: q.p, ax: q.ax, by: own_.map((m) => his.get(m + sfx)).filter(Boolean) });
        }
    }
    const Ml = new M(), Mk = new M();
    const turned_by = (h, ax) => {                                       // how far one of his joints has turned against the one above it, about a pin of the drawing (radians)
        Ml.multiplyMatrices(h.up.bone.matrixWorld, h.up.inv).invert().multiply(Mk.multiplyMatrices(h.bone.matrixWorld, h.inv));
        if (Y) Ml.premultiply(Yi).multiply(Y);
        return twist(Ml, ax);
    };
    // THE MACHINE'S HAND STANDS WHERE HIS FOOT STANDS (rec.hand). Its knuckles lie lower and farther forward than his fetlock, so a hand that simply goes with his cannon sinks with every step, 6 cm on a llama, 12 on a horse. It is a joint of its
    // own (m_hand): it hangs on the wrist and looks at the place its knuckles have on his foot (`on`: his joint that lies flat on the ground), a few hundredths longer or shorter as his fetlock gives. Then no toe goes deeper than the lowest place of his own
    // foot (sole): a toe that would is bent up about its knuckle until it lies on the ground, as a paw's toes do while the hand rolls over them
    const hn = rec.hand, hand = hn ? { h: meta, his: his.get('metacarpus' + sfx), on: his.get(hn.on + sfx), c: pin('metacarpus').p, k: v3(hn.k),
        sole: Object.entries(hn.sole).map(([n, p]) => ({ j: his.get(n + sfx), p: p.map(v3) })).filter((s) => s.j), floor: null, on_it: 1, ground: 0, toes: new Map(Object.entries(hn.toes).map(([d, p]) => [`f_digit${d}`, p.map((q) => [v3(q), q[3]])])) } : null;
    if (hand) { meta.par = own.carpus; meta.pre = carpus.inv; meta.bone.matrixAutoUpdate = false; }
    const Mh = new M(), Mf = new M(), Mq = new M(), Hd = new M(), Up = new V(), d0 = new V(), d1 = new V(), cw = new V(), kw = new V(), q1 = new THREE.Quaternion(), R0 = new M(), R1 = new M();
    const see = (out, h) => { out.multiplyMatrices(h.bone.matrixWorld, h.inv).premultiply(Wi); return Y ? out.premultiply(Yi).multiply(Y) : out; };      // (how a joint has moved since the bind, seen from the still radius)
    function stand_on_his_foot() {
        see(Mh, hand.his); see(Mf, hand.on);
        cw.copy(hand.c).applyMatrix4(Mh);
        d0.copy(hand.k).applyMatrix4(Mh).sub(cw); d1.copy(hand.k).applyMatrix4(Mf).sub(cw);
        const l0 = d0.length(), l1 = d1.length(), s = Math.min(1.10, Math.max(0.90, l1 / l0));
        q1.setFromUnitVectors(d0.divideScalar(l0), d1.divideScalar(l1));
        const g = 2 * Math.acos(Math.min(1, Math.abs(q1.w)));
        if (g > 0.30) q1.slerp(new THREE.Quaternion(), 1 - 0.30 / g);      // (17 degrees at most against his cannon: a folded foot in the air is not chased)
        // stretched along itself, turned, about the lower wrist pin
        const e = d0, k = s - 1;
        Hd.set(1 + k * e.x * e.x, k * e.x * e.y, k * e.x * e.z, 0, k * e.y * e.x, 1 + k * e.y * e.y, k * e.y * e.z, 0, k * e.z * e.x, k * e.z * e.y, 1 + k * e.z * e.z, 0, 0, 0, 0, 1);
        Hd.premultiply(Mq.makeRotationFromQuaternion(q1));
        kw.copy(cw).applyMatrix4(Hd);
        Hd.setPosition(cw.x - kw.x, cw.y - kw.y, cw.z - kw.z).multiply(Mh);
        set(hand.h, Mq.copy(rel(Mc, carpus)).invert().multiply(Hd));
        // the ground under his foot, as high as the lowest place of it (up: the world's, seen from the radius)
        Up.set(0, 1, 0).transformDirection(Wi);
        let g0 = Infinity;
        for (const x of hand.sole) { see(Mq, x.j); for (const p of x.p) g0 = Math.min(g0, kw.copy(p).applyMatrix4(Mq).dot(Up)); }
        // a foot that has left the ground turns its sole back, and the ground stays where it was: how high it lay is kept from the last moment his foot was flat, and as he tilts it (20 to 40 degrees) the toes are held up by THAT height, not by his sole
        // that is on its way (else they are pressed up ever harder against a ground no longer there, and snap back). In a single picture nobody knows the last step: there they are let go between 30 and 60 degrees
        const e2 = Mf.elements, up = (e2[4] * Up.x + e2[5] * Up.y + e2[6] * Up.z) / Math.hypot(e2[4], e2[5], e2[6]), tilt = Math.acos(Math.min(1, Math.max(-1, up))), w = W.elements, S = Math.hypot(w[1], w[5], w[9]);
        const soft = (x0, x1) => { const x = Math.min(1, Math.max(0, (tilt - x0) / (x1 - x0))); return x * x * (3 - 2 * x); };
        if (tilt < 0.35) hand.floor = S * g0 + w[13];
        hand.ground = hand.floor != null ? g0 + soft(0.35, 0.70) * (Math.min(g0, (hand.floor - w[13]) / S) - g0) : g0;
        hand.on_it = hand.floor != null ? 1 : 1 - soft(0.52, 1.05);
    }
    // HOW HIGH A TOE'S LOWEST PLACE STANDS WHEN IT IS BENT UP BY x (x 0: as it lies now). Every place of it goes round the pin on a circle: height = A + B cos x + C sin x, so the three numbers are taken once and any bend costs a line. The heights are
    // not one slope: the tip comes up, what lies behind the pin goes down. So the SMALLEST bend that is enough is taken; where none is enough, the one that brings it highest. Both hang together: nothing leaps when the ground comes nearer
    // (halving between "now" and "72 degrees" finds the one or the other of two places by turns, and the toe leaps)
    const U1 = new V();
    const circles = (pts, frame, c, ax) => {                             // pts: places as they stand now; frame: where they stand on the way to the radius; c, ax: the pin
        const e = frame.elements, u = U1.set(e[0] * Up.x + e[1] * Up.y + e[2] * Up.z, e[4] * Up.x + e[5] * Up.y + e[6] * Up.z, e[8] * Up.x + e[9] * Up.y + e[10] * Up.z);      // (which way is up, seen from there; the hand may be stretched a little)
        const y0 = kw.setFromMatrixPosition(frame).dot(Up);
        return pts.map((p) => {
            const vx = p.x - c.x, vy = p.y - c.y, vz = p.z - c.z, h = vx * ax.x + vy * ax.y + vz * ax.z, wx = vx - h * ax.x, wy = vy - h * ax.y, wz = vz - h * ax.z;
            return [y0 + (c.x + h * ax.x) * u.x + (c.y + h * ax.y) * u.y + (c.z + h * ax.z) * u.z, wx * u.x + wy * u.y + wz * u.z, -((ax.y * wz - ax.z * wy) * u.x + (ax.z * wx - ax.x * wz) * u.y + (ax.x * wy - ax.y * wx) * u.z)];
        });
    };
    const height = (Q, x) => { const c = Math.cos(x), s = Math.sin(x); let y = Infinity; for (const q of Q) y = Math.min(y, q[0] + q[1] * c + q[2] * s); return y; };
    const enough = (Q, g, most) => {                                     // the smallest bend (0 .. most) at which nothing stands lower than g, else the best one
        const n = 20;
        let y0 = height(Q, 0), top = y0, at = 0;
        if (y0 >= g) return 0;
        for (let i = 1; i <= n; i++) {
            const x = most * i / n, y = height(Q, x);
            if (y >= g) { let lo = most * (i - 1) / n, hi = x; for (let k = 0; k < 9; k++) { const m = 0.5 * (lo + hi); if (height(Q, m) >= g) hi = m; else lo = m; } return hi; }
            if (y > top) { top = y; at = i; }
        }
        let lo = most * Math.max(0, at - 1) / n, hi = most * Math.min(n, at + 1) / n;
        for (let k = 0; k < 16; k++) { const p = lo + (hi - lo) / 3, q = hi - (hi - lo) / 3; if (height(Q, p) < height(Q, q)) lo = p; else hi = q; }
        return 0.5 * (lo + hi);
    };
    if (hand) for (const l of lead) { const n = Object.keys(rec.lead)[lead.indexOf(l)]; l.under = n.endsWith('_0') ? hand.toes.get(n.slice(0, -2)) : null; l.tip = l.under ? lead[Object.keys(rec.lead).indexOf(n.slice(0, -1) + '1')] : null; }
    const follow_the_foot = () => {
        if (!hand) { for (const l of lead) set(l.h, about(Ml, l.p, l.ax, l.by.reduce((s, h) => s + turned_by(h, l.ax), 0))); return; }
        stand_on_his_foot();
        for (const l of lead) if (!l.under) l.a = l.by.reduce((s, h) => s + turned_by(h, l.ax), 0);
        for (const l of lead) if (l.under) {
            // it lies as his foot lies, seen from the machine's own hand ...
            l.a = twist(Mq.copy(Hd).invert().multiply(Mf), l.ax);
            // ... and never under the ground
            if (hand.on_it <= 0) continue;
            const tip = about(Ml, l.tip.p, l.tip.ax, l.tip.a), flat = l.under.map(([p, j]) => (j ? p.clone().applyMatrix4(tip) : p));
            R0.multiplyMatrices(Hd, about(Mq, l.p, l.ax, l.a));
            const x = hand.on_it * enough(circles(flat, R0, l.p, l.ax), hand.ground, Math.max(0, l.a + 1.25));      // (bent up by 72 degrees at most)
            l.a -= x;
            // (a foot that folds as it leaves the ground: the knuckle is at its end, the toe's own middle joint opens too)
            if (x > 0) {
                R0.multiplyMatrices(Hd, about(Mq, l.p, l.ax, l.a));
                const rides = flat.filter((_, i) => l.under[i][1]), rest = flat.filter((_, i) => !l.under[i][1]);
                if (rides.length) { const Q = circles(rides, R0, l.tip.p, l.tip.ax), still = rest.length ? Math.min(...rest.map((p) => kw.copy(p).applyMatrix4(R0).dot(Up))) : Infinity; l.tip.a -= hand.on_it * enough(Q, Math.min(hand.ground, still), 0.9); }
            }
        }
        // A TOE IS A MASS ON A PIN: where the ground lets it go (or meets it) its place changes at once, and it needs a moment to get there: 1100 degrees a second at most, up to speed and to rest again within a twentieth of a second. What goes slower is
        // followed to the hair. Without a clock (a still, a pose laid on him) it stands where it belongs
        const dt = clock.t == null || clock.was == null ? 0 : clock.t - clock.was, live = dt > 1e-4 && dt < 0.12;
        for (const l of lead) {
            if (!live || l.now == null) { l.now = l.a; l.v = 0; } else for (let n = Math.max(1, Math.round(dt * 120)), h = dt / n; n > 0; n--) {
                const d = l.a - l.now, V = 19.2, A = 380, want = Math.sign(d) * Math.min(Math.abs(d) / h, V, Math.sqrt(2 * A * Math.abs(d)));
                l.v += Math.min(A * h, Math.max(-A * h, want - l.v));
                l.now += l.v * h;
                if ((l.a - l.now) * d <= 0) { l.now = l.a; l.v = 0; }
            }
            set(l.h, about(Ml, l.p, l.ax, l.now));
        }
        clock.was = clock.t;
    };
    const clock = { t: null, was: null };

    const angles = { c1: 0, c2: 0, m: toes.map(() => 0), heel: 0 };
    let last = null, first = true;
    function update(force = false, t = null) {                           // (t: the scene's time in seconds, when there is one)
        clock.t = force ? null : t;
        W.multiplyMatrices(radius.bone.matrixWorld, radius.inv);
        Wi.copy(W).invert();
        if (lead.length) follow_the_foot();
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

// ====================================================================================================================================================================================
// A HOOF ON THE SAME FOREARM (record kind 'hoof'). A horse's foreleg is a chain of four pins that all lie across: two in the knee, the fetlock, the joint inside the
// hoof. A solver turns those; this sets the rest, all of it in the leg's middle plane, from the four angles alone (+ = what hangs below goes backward: a knee folds with +, a fetlock that takes weight sinks with -):
//   the kneecap       stands half way between forearm and cannon
//   the guide         the hook behind the knee that holds the cords; it floats: it turns a share of the upper pin's turn
//   the cords         ferrule, over the guide (which lies behind them), round the grooved wheel behind the fetlock, to their hooks on pastern and hoof: a belt over any number of rollers in closed form (a hind leg's run over the tip of
//                     the hock's lever, or end on it). A straight run is one joint, stretched along itself; the piece on a roller one joint more. A cord does not stretch in life, it slides up into its muscle: the braid is slid on the page by exactly that
//   the leaf          clamped behind the cannon, round the back of the joint into a prong of the pastern, where it slides. The pastern is a rocker: when the fetlock sinks its ears press the leaf back; in the air they leave it.
//                     A table over the fetlock's angle, made by the drawing's law; its end rides the pastern
//   the muscles       draw a cord in: they swell, their ferrule rises a little and turns toward its cord
//   the band          at the coronet, on a joint that turns half as far as the hoof
//   a split foot      (a deer's, a mountain ram's, a llama's: record claws.toe) two slim pasterns that hang in the joint's bridge: as the fetlock sinks each swings outward in its own plane, with the square of the sinking (17 to 19 per cent of the foot's breadth between the tips at a walk on soft ground, 45 where the dew claws touch); its claw goes along with its pin, stays flat and turns its tip out; the pair of cords goes with the claws
// Places are [ahead, up] in metres from rec.o, a point of the plane at rest. No memory: the same angles give the same leg.
function sprungHoof(mesh, rec) {
    const M4 = THREE.Matrix4, sk = mesh.skeleton, sfx = rec.side === 'R' ? '_R' : '_L', X = new THREE.Vector3(1, 0, 0);
    const at = new Map(sk.bones.map((b, i) => [b.name, i]));
    const need = (n) => {
        const i = at.get((rec.names?.[n] ?? n) + sfx);
        if (i === undefined) throw new Error(`[mech_foreleg] the leg's skin has no joint ${n + sfx}`);
        return { bone: sk.bones[i], inv: sk.boneInverses[i], bind: sk.boneInverses[i].clone().invert() };
    };
    const own = Object.fromEntries(['radius', 'carpus', 'metacarpus', 'f_digit3_0', 'f_digit3_1'].map((n) => [n, need(n)]));
    const under = (n, par) => { const h = need(n); h.par = own[par]; h.pre = h.par.inv; h.bone.matrixAutoUpdate = false; return h; };
    const [ox, oy, oz] = rec.o;

    // ------------------------------------------------------------------------------------------------ moves of the plane: [a, b, c, d, e, f]: ahead' = a ahead + b up + e, up' = c ahead + d up + f
    const about = (p, t) => { const c = Math.cos(t), s = Math.sin(t); return [c, s, -s, c, p[0] - c * p[0] - s * p[1], p[1] + s * p[0] - c * p[1]]; };
    const mul = (A, B) => [A[0] * B[0] + A[1] * B[2], A[0] * B[1] + A[1] * B[3], A[2] * B[0] + A[3] * B[2], A[2] * B[1] + A[3] * B[3], A[0] * B[4] + A[1] * B[5] + A[4], A[2] * B[4] + A[3] * B[5] + A[5]];
    const put = (A, p) => [A[0] * p[0] + A[1] * p[1] + A[4], A[2] * p[0] + A[3] * p[1] + A[5]];
    const back = (A) => [A[0], A[2], A[1], A[3], -A[0] * A[4] - A[2] * A[5], -A[1] * A[4] - A[3] * A[5]];      // (of a stiff move)
    const frame = (p, t) => [t[0], -t[1], t[1], t[0], p[0], p[1]];                  // takes (0, 0) and the way (1, 0) to p and t
    const run = (p0, t0, p1, t1, k) => { const B = frame(p1, t1); return mul([B[0] * k, B[1], B[2] * k, B[3], B[4], B[5]], back(frame(p0, t0))); };
    const len = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
    const turn = (u, v) => Math.atan2(u[0] * v[1] - u[1] * v[0], u[0] * v[0] + u[1] * v[1]);
    const I = [1, 0, 0, 1, 0, 0];
    const T = new M4();
    const flat = (m, wide = 1) => T.set(wide, 0, 0, ox - wide * ox, 0, m[3], m[2], oy + m[5] - m[3] * oy - m[2] * oz, 0, m[1], m[0], oz + m[4] - m[1] * oy - m[0] * oz, 0, 0, 0, 1);      // a move of the plane in space
    const set = (h, m, wide = 1) => {                 // a move of the plane as the bone's place under its parent; wide: also across the leg (a muscle's belly)
        flat(m, wide);
        h.bone.matrix.multiplyMatrices(h.pre, T).multiply(h.bind);
        h.bone.matrixWorld.multiplyMatrices(h.par.bone.matrixWorld, h.bone.matrix);
        h.bone.matrixWorldNeedsUpdate = true;
    };

    // ------------------------------------------------------------------------------------------------ the belt over two rollers
    const tangent = (c1, r1, c2, r2) => {             // the straight line from one roller to the next, radii with a sign (+ it passes on the left, seen along the way): both touches and the way
        const dx = c2[0] - c1[0], dy = c2[1] - c1[1], a = Math.atan2(dy, dx) - Math.asin(Math.max(-1, Math.min(1, (r1 - r2) / Math.hypot(dx, dy)))), t = [Math.cos(a), Math.sin(a)];
        return [[c1[0] - r1 * t[1], c1[1] + r1 * t[0]], [c2[0] - r2 * t[1], c2[1] + r2 * t[0]], t];
    };
    const lie = (x) => (x > -1.2 ? x : x + 2 * Math.PI);
    // a cord as the record says it: its ferrule's end, the rollers it lies on ([which part carries it, centre, radius of the cord's middle line: + the roller stands behind the cord, - before it]), where it ends ([part, place]); at: the
    // moves of those parts. runs[i] = [where it begins, where it ends, its way]; on: how far it lies round each roller (radians); L: lengths of run, arc, run, ..
    const belt = (c, at) => {
        const n = [[c.ferrule, 0], ...c.rolls.map(([j, p, r]) => [put(at[j], p), r]), [put(at[c.end[0]], c.end[1]), 0]], runs = [], on = [], L = [];
        for (let i = 0; i + 1 < n.length; i++) runs.push(tangent(n[i][0], n[i][1], n[i + 1][0], n[i + 1][1]));
        runs.forEach((r, i) => {
            L.push(len(r[0], r[1]));
            if (i + 1 < runs.length) { on.push(lie(-Math.sign(n[i + 1][1]) * turn(r[2], runs[i + 1][2]))); L.push(Math.abs(n[i + 1][1]) * on[i]); }
        });
        return { n, runs, on, L };
    };
    const mid = (b, i) => {                            // the middle of the piece on roller i: its place and its way
        const [ce, r] = b.n[i + 1], p0 = b.runs[i][1], p1 = b.runs[i + 1][0], a = b.runs[i][2], c = b.runs[i + 1][2], u = [a[0] + c[0], a[1] + c[1]], n = Math.hypot(u[0], u[1]);
        const t = n > 1e-6 ? [u[0] / n, u[1] / n] : a;
        if (b.on[i] <= 0) return [[0.5 * (p0[0] + p1[0]), 0.5 * (p0[1] + p1[1])], t];
        const k = len(ce, p0) * Math.sign(r);
        return [[ce[0] - k * t[1], ce[1] + k * t[0]], t];
    };
    const REST = { radius: I, guide: I, hock: I, cannon: I, pastern: I, hoof: I };
    const cords = Object.entries(rec.cords).map(([q, c]) => {
        const b0 = belt(c, REST), h = (n) => under(`m_${n}`, 'radius'), t = b0.runs[0][2];
        return { q, c, b0, m0: c.rolls.map((_, i) => mid(b0, i)), L0: b0.L.reduce((x, y) => x + y, 0), up: [-t[0], -t[1]], L: b0.L.slice(), drawn: 0, crimp: h(`crimp_${q}`), belly: h(`belly_${q}`), j: [...c.names].map((n) => h(`cord_${q}${n}`)) };
    });
    const knee = rec.knee ? under('m_knee', 'carpus') : null, guide = rec.float != null ? under('m_guide', 'radius') : null, band = rec.claws?.toe ? null : under('m_band', 'f_digit3_0');      // (a hind leg has neither kneecap nor floating guide)
    const lf = rec.leaf, leaf = lf.knots.map((_, i) => under(`m_leaf${i + 1}`, 'metacarpus'));
    // a split hoof (a deer's, a goat's): two claws, each on an upright line through the hoof's pin; they part as the fetlock sinks
    const cl = rec.claws, claws = !cl ? [] : [['m_claw_o', 1], ['m_claw_i', -1]].map(([n, k]) => ({ j: under(n, 'f_digit3_1'), way: k * (rec.side === 'R' ? -1 : 1), p: [k > 0 ? cl.p[0] : 2 * ox - cl.p[0], cl.p[1], cl.p[2]] }));
    const toe = cl?.toe, Y = new THREE.Vector3(0, 1, 0), D = new M4(), E = new M4(), q3 = new THREE.Vector3();
    const axis = toe ? new THREE.Vector3(0, toe.up[1], toe.up[0]).normalize() : null;      // (across a pastern, in the leg's plane: about it a pastern swings aside)
    if (toe) claws.forEach((c, i) => { const s = i ? '_i' : '_o'; Object.assign(c, { toe: under('m_toe' + s, 'f_digit3_0'), band: under('m_band' + s, 'f_digit3_0'), hang: [i ? 2 * ox - toe.p[0] : toe.p[0], toe.p[1], toe.p[2]] }); });
    const spin = (out, ax, t, p) => { out.makeRotationAxis(ax, t); q3.set(p[0], p[1], p[2]).applyMatrix4(out); return out.setPosition(p[0] - q3.x, p[1] - q3.y, p[2] - q3.z); };      // the turn about a line in space
    const lay = (h, m) => { const b = h.bone; b.matrix.multiplyMatrices(h.pre, m).multiply(h.bind); b.matrixWorld.multiplyMatrices(h.par.bone.matrixWorld, b.matrix); b.matrixWorldNeedsUpdate = true; };
    // EACH HALF FINDS ITS OWN FOOTING, as a climbing animal's does. Where somebody says how high the ground lies (follow.ground = (x, z) => y, the scene's metres) a claw that is down turns about its pin until its toe and both corners of its heel
    // rest on what is under them, 17 degrees at most, and gives up to 12 mm up or down. cl.sole: those three places of the outer claw at rest. On level ground, or where nobody says anything, nothing of this runs
    const V = () => new THREE.Vector3(), A3 = [V(), V(), V()], G3 = [V(), V(), V()], e1 = V(), e2 = V(), n0 = V(), n1 = V(), pin = V(), turnTo = new THREE.Quaternion(), none = new THREE.Quaternion(), most = 0.30;
    if (toe && cl.sole) for (const c of claws) c.sole = cl.sole.map((p) => new THREE.Vector3(c === claws[0] ? p[0] : 2 * ox - p[0], p[1], p[2]));
    const upward = (out, P) => { out.crossVectors(e1.subVectors(P[1], P[0]), e2.subVectors(P[2], P[0])).normalize(); return out.y < 0 ? out.negate() : out; };
    function footing(c, ground) {
        const b = c.j.bone, W = D.multiplyMatrices(b.matrixWorld, c.j.inv);
        let gap = 0;
        c.sole.forEach((p, i) => { A3[i].copy(p).applyMatrix4(W); G3[i].set(A3[i].x, ground(A3[i].x, A3[i].z), A3[i].z); gap += (A3[i].y - G3[i].y) / 3; });
        const on = 1 - ss(0.010, 0.035, Math.abs(gap));                             // (a claw in the air hangs as it hung)
        if (on <= 0) return;
        turnTo.setFromUnitVectors(upward(n0, A3), upward(n1, G3));
        const a = 2 * Math.acos(Math.min(1, Math.abs(turnTo.w)));
        turnTo.slerp(none, 1 - on * Math.min(1, most / Math.max(a, 1e-6)));
        pin.set(c.p[0], c.p[1], c.p[2]).applyMatrix4(W);
        let up = 0;
        for (const q of A3) { q.sub(pin).applyQuaternion(turnTo).add(pin); up += (ground(q.x, q.z) - q.y) / 3; }
        up = on * Math.max(-0.012, Math.min(0.012, up));
        E.makeRotationFromQuaternion(turnTo); e1.copy(pin).applyQuaternion(turnTo); E.setPosition(pin.x - e1.x, pin.y - e1.y + up, pin.z - e1.z);
        b.matrixWorld.premultiply(E);
        b.matrix.copy(c.j.par.bone.matrixWorld).invert().multiply(b.matrixWorld);
    }

    // A CORD ENDS WHERE IT IS FIXED, WHEREVER THAT STANDS. Every cord is reckoned in the leg's own plane; but a leg tilts to the side at the fetlock (8 degrees in a walk) and lays its foot flat, a claw turns its tip out or finds its own footing. So the last
    // stretch of each cord that ends below that joint gets an end of its own, a joint made here (m_hook..: one on the pastern, a pair on the hoof or its two claws): it goes along with the stretch and is carried to the very place it is fixed to; between the last
    // roller and that end every point takes its share of the way. (Without it the deep cords' ends leave a walking horse's hoof by 6 mm while it carries him and by 18 in the air, a ram's claws by 7 and 10)
    const hooks = [], size = len(rec.pins.fetlock, rec.pins.hoof);
    for (const c of cords) {
        const [part, e] = c.c.end, r = c.j[c.j.length - 1], from = sk.bones.indexOf(r.bone), [S, F] = c.b0.runs[c.b0.runs.length - 1], dz = F[0] - S[0], dy = F[1] - S[1], l2 = dz * dz + dy * dy;
        if (part !== 'pastern' && part !== 'hoof') continue;
        const g = mesh.geometry, si = g.attributes.skinIndex, sw = g.attributes.skinWeight, ps = g.attributes.position, on = [];
        for (let i = 0; i < ps.count; i++) for (let k = 0; k < 4; k++) {
            if (!(sw.getComponent(i, k) > 0) || si.getComponent(i, k) !== from) continue;
            on.push([i, k, Math.min(1, Math.max(0, ((ps.getZ(i) - oz - S[0]) * dz + (ps.getY(i) - oy - S[1]) * dy) / l2)), ps.getX(i) - ox]);      // (how far down it hangs, 0 at the roller, 1 at the end; how far to the side)
            break;
        }
        const low = on.filter((x) => x[2] > 0.9), half = c.c.beside ?? low.reduce((x, y) => x + Math.abs(y[3]), 0) / Math.max(low.length, 1), first = sk.bones.length + hooks.length, two = half > 0.06 * size, out = Math.sign(cl ? cl.p[0] - ox : ox);
        for (const k of two ? [out, -out] : [0]) {
            const bone = new THREE.Bone(), holder = part === 'pastern' ? own.f_digit3_0 : toe ? claws[k === out ? 0 : 1].j : own.f_digit3_1;
            bone.name = `${(rec.names?.m_band ?? 'm_band').replace('band', 'hook')}_${c.q}${k ? (k === out ? 'o' : 'i') : ''}${sfx}`;
            bone.matrixAutoUpdate = false;
            own.radius.bone.add(bone);
            hooks.push({ bone, r, holder, at: new THREE.Vector3(ox + k * half, oy + e[1], oz + e[0]) });
        }
        if ((g.userData.cordEnds ??= {})[c.q]) continue;      // (a mesh shares its weights out once)
        g.userData.cordEnds[c.q] = true;
        for (const [i, k, t, x] of on) {
            const w = sw.getComponent(i, k), free = [0, 1, 2, 3].find((z) => !(sw.getComponent(i, z) > 0));
            if (!(t > 0) || free === undefined) continue;
            sw.setComponent(i, k, w * (1 - t));
            sw.setComponent(i, free, w * t);
            si.setComponent(i, free, first + (two && x * out < 0 ? 1 : 0));
        }
        si.needsUpdate = sw.needsUpdate = true;
    }
    if (hooks.length) mesh.bind(new THREE.Skeleton([...sk.bones, ...hooks.map((h) => h.bone)], [...sk.boneInverses, ...hooks.map((h) => h.r.inv.clone())]), mesh.bindMatrix);

    // ------------------------------------------------------------------------------------------------ the braid's place on the page (this leg's own points; as above)
    let uv = null, uv0 = null;
    const rings = [], spans = [];
    if (rec.rings?.length && mesh.geometry.attributes.uv) {
        const src = mesh.geometry.attributes.uv;
        uv0 = new Float32Array(src.count * 2);
        for (let i = 0; i < src.count; i++) { uv0[2 * i] = src.getX(i); uv0[2 * i + 1] = src.getY(i); }
        uv = new THREE.BufferAttribute(uv0.slice(), 2).setUsage(THREE.DynamicDrawUsage);
        mesh.geometry.setAttribute('uv', uv);
        const by = new Map(cords.map((c) => [c.q, c]));
        for (const r of rec.rings) rings.push({ i: r.first, n: r.n, below: r.below, du: r.dir[0], dv: r.dir[1], cord: by.get(r.cord), s: 0 });
        for (const r of [...rings].sort((a, b) => a.i - b.i)) {
            const l = spans[spans.length - 1];
            if (l && r.i <= l[0] + l[1] + 64) l[1] = r.i + r.n - l[0];
            else spans.push([r.i, r.n]);
        }
    }

    // ------------------------------------------------------------------------------------------------ one pose
    const angles = { k1: 0, k2: 0, f: 0, h: 0 }, A = new M4(), B = new M4(), chain = ['radius', 'carpus', 'metacarpus', 'f_digit3_0', 'f_digit3_1'], keys = ['k1', 'k2', 'f', 'h'];
    let last = null;
    function update(force = false) {
        const now = [];
        for (let i = 0; i < 4; i++) {                  // each joint's turn seen from the one above it
            const p = own[chain[i]], j = own[chain[i + 1]];
            A.multiplyMatrices(p.bone.matrixWorld, p.inv).invert();
            B.multiplyMatrices(j.bone.matrixWorld, j.inv).premultiply(A);
            now.push(twist(B, X));
        }
        A.multiplyMatrices(own.radius.bone.matrixWorld, own.radius.inv).invert();
        for (const j of [own.f_digit3_0, own.f_digit3_1]) { B.multiplyMatrices(j.bone.matrixWorld, j.inv).premultiply(A); now.push(B.elements[1], B.elements[2]); }      // (a tilt to the side alone moves the cords' ends as well)
        if (last && !force && !self.ground && now.every((a, i) => Math.abs(a - last[i]) <= EPS)) return false;
        last = now;
        keys.forEach((k, i) => { angles[k] = now[i]; });
        const [k1, k2, f, h] = now, p = rec.pins;
        const C = about(p.carpus, k1), M = mul(C, about(p.metacarpus, k2)), P = mul(M, about(p.fetlock, f)), H = mul(P, about(p.hoof, h)), G = guide ? about(p.carpus, rec.float * k1) : I;
        const at = { radius: I, guide: G, hock: C, cannon: M, pastern: P, hoof: H };
        if (knee) set(knee, about(rec.knee, 0.5 * (k2 - k1)));
        if (guide) set(guide, G);
        if (band) set(band, about(p.hoof, 0.5 * h));
        let aside = 0;                                 // how far each claw has gone sideways (metres)
        if (toe) {
            const x = Math.min(1, Math.max(0, f * 180 / Math.PI / cl.at)), open = x * x * Math.PI / 180, a = toe.deg * open, t = cl.deg * open;
            aside = toe.reach * Math.sin(a);
            for (const c of claws) {
                lay(c.toe, spin(D, axis, c.way * a, c.hang));
                E.makeTranslation(c.way * aside, 0, 0);
                D.copy(flat(about(p.hoof, 0.5 * h)));
                lay(c.band, D.premultiply(E).multiply(spin(T, Y, 0.5 * c.way * t, c.p)));
                lay(c.j, spin(T, Y, c.way * t, c.p).premultiply(E));
                if (self.ground && c.sole) footing(c, self.ground);
            }
        } else if (cl) {
            const x = Math.min(1.25, Math.max(0, f * 180 / Math.PI / cl.at)), t = cl.deg * x * (1.5 - 0.5 * Math.min(x, 1)) * Math.PI / 180;
            for (const { j, way, p: [px, , pz] } of claws) {
                const c = Math.cos(t), s = way * Math.sin(t), b = j.bone;
                T.set(c, 0, s, px - c * px - s * pz, 0, 1, 0, 0, -s, 0, c, pz + s * px - c * pz, 0, 0, 0, 1);
                b.matrix.multiplyMatrices(j.pre, T).multiply(j.bind);
                b.matrixWorld.multiplyMatrices(j.par.bone.matrixWorld, b.matrix);
                b.matrixWorldNeedsUpdate = true;
            }
        }
        // the leaf
        const q = Math.min(lf.table.length - 1.0001, Math.max(0, (f * 180 / Math.PI - lf.d0) / lf.step)), i0 = Math.floor(q), u = q - i0, r0 = lf.table[i0], r1 = lf.table[i0 + 1];
        leaf.forEach((l, k) => {
            const j = 3 * k, a = r0[j] + (r1[j] - r0[j]) * u, c = Math.cos(a), s = Math.sin(a), g = lf.knots[k];
            set(l, [c, -s, s, c, g[0] - c * g[0] + s * g[1] + r0[j + 1] + (r1[j + 1] - r0[j + 1]) * u, g[1] - s * g[0] - c * g[1] + r0[j + 2] + (r1[j + 2] - r0[j + 2]) * u]);
        });
        // the cords and what pulls them
        const w = rec.work;
        for (const c of cords) {
            const b = belt(c.c, at), b0 = c.b0, t0 = b0.runs[0][2];
            c.drawn = c.L0 - b.L.reduce((x, y) => x + y, 0);
            let a = Math.max(-0.5, Math.min(1, c.drawn / w.full));
            a = a > 0 ? a * a * (3 - 2 * a) : -0.6 * a * a * (3 + 2 * a);
            const lift = [c.up[0] * w.rise * a, c.up[1] * w.rise * a], fer = c.c.ferrule, top = [fer[0] + lift[0], fer[1] + lift[1]];
            const t = tangent(top, 0, b.n[1][0], b.n[1][1])[2], F = about(fer, -rec.looks * turn(t0, t));
            F[4] += lift[0]; F[5] += lift[1];
            set(c.crimp, F);
            const s = 1 + w.swell * a, m = c.c.belly;
            set(c.belly, [s, 0, 0, 1, m[0] - s * m[0] + 0.5 * lift[0], 0.5 * lift[1]], s);
            const a0 = put(F, fer), g0 = b.runs[0][1], l0 = len(a0, g0), v = [(g0[0] - a0[0]) / l0, (g0[1] - a0[1]) / l0];
            set(c.j[0], run(b0.runs[0][0], t0, a0, v, l0 / b0.L[0]));
            for (let i = 1; i < b.runs.length; i++) {
                set(c.j[2 * i], run(b0.runs[i][0], b0.runs[i][2], b.runs[i][0], b.runs[i][2], b.L[2 * i] / b0.L[2 * i]), aside && c.c.beside && i === b.runs.length - 1 ? 1 + aside / c.c.beside : 1);      // (a cord that ends in a claw goes along with it)
                set(c.j[2 * i - 1], mul(frame(...mid(b, i - 1)), back(frame(...c.m0[i - 1]))));
            }
            c.L = b.L; c.L[0] = l0;
        }
        for (const h of hooks) {                       // from where the plane has the cord's end to where the leg has taken what holds it
            const m = h.bone.matrixWorld.copy(h.r.bone.matrixWorld);
            e1.copy(h.at).applyMatrix4(D.multiplyMatrices(h.holder.bone.matrixWorld, h.holder.inv));
            e1.sub(e2.copy(h.at).applyMatrix4(D.multiplyMatrices(m, h.r.inv)));
            m.elements[12] += e1.x; m.elements[13] += e1.y; m.elements[14] += e1.z;
            h.bone.matrix.copy(own.radius.bone.matrixWorld).invert().multiply(m);
            h.bone.matrixWorldNeedsUpdate = true;
        }
        if (uv) {
            let any = false;
            for (const r of rings) {
                let s = 0;
                for (let k = 0; k < r.below.length; k++) s += Math.min(1, r.below[k]) * (r.cord.L[k] - r.cord.b0.L[k]);
                if (Math.abs(s - r.s) < 2e-5) continue;
                r.s = s;
                any = true;
                for (let i = r.i; i < r.i + r.n; i++) { uv.array[2 * i] = uv0[2 * i] + r.du * s; uv.array[2 * i + 1] = uv0[2 * i + 1] + r.dv * s; }
            }
            if (any) {
                uv.clearUpdateRanges?.();
                for (const [i, n] of spans) uv.addUpdateRange?.(2 * i, 2 * n);
                uv.needsUpdate = true;
            }
        }
        return true;
    }
    const self = {
        update, angles, record: rec, mesh,
        ground: null,                                  // (x, z) => y: how high the ground lies, for a split foot on rough ground (footing, above)
        // degrees and metres
        state: () => ({ k1: angles.k1 * 180 / Math.PI, k2: angles.k2 * 180 / Math.PI, f: angles.f * 180 / Math.PI, h: angles.h * 180 / Math.PI, drawn_in: Object.fromEntries(cords.map((c) => [c.q, c.drawn])) }),
    };
    return self;
}
