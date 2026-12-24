// wing_life.js: THE LIFE OF A WINGED ANIMAL: how it flies, glides, takes off, lands, sits, opens its wings, drinks, cleans itself, trembles itself warm. For any creature whose glb carries
// extras.bestiary.motion = { case: 'winged', ... }: nothing below knows a species, every number stands in that record.
//
//     const c = await create({ species: 'monarch' }), life = c.life;       // create() makes it; for a body of your own: wingLife({ bones: Map(name -> Bone), group, record }, { seed: 7 }), record: that motion
//     life.programme([ { sit: 3, at: perch, do: [{ open: [[0, 0], [0.8, 0.9], [1.9, 0]] }] }, { fly: [[x, y, z], ...], land: perch2 }, { sit: 4 } ]);
//     life.update(t);                                                // seconds; any t in any order: the flight is flown once, when the programme is made, and then only read
//   live: life.fly([p, ...], { land: perch }), life.sit(seconds), life.do({ sip: 2 }): the same from now on. Without `land` it comes back to the perch it left; land: null = out and away, it does not land.
//
// FIVE IDEAS
//   1. ONE SHEET, TWO WINGS (sheetAt): fore and hind wing read their place in the air from one curved surface: the front edge leads, what lies behind follows later, the tip follows the root, the twist grows from nothing
//      at the chest. So no wing is a board on a hinge, and the two can neither part nor cut through each other. The lattice joints of the wings (life/l1_joints.py) are laid on it.
//   2. THE BEAT IS THE LIVING ANIMAL'S: lift, twist, the body's nodding and its rise and fall in every beat are series read from motion capture and from the wind tunnel (life/measured.py).
//   3. A PILOT, NOT A CURVE: a point that steers toward its goal the way they do: it wavers, banks into its turns, decides at the top of every beat how hard the next one is, and (a butterfly) stops beating now and then
//      and sails. The path bobs because the beats lift it.
//   4. WHAT HANGS BEHIND COMES LATER: abdomen against the wings, legs after the body, tails as ribbons in the wind (small masses on a line, air on their sides).
//   5. FEET STAND WHERE THEY STAND: a foot is a place on the perch; the leg is solved to it whatever the body does, until it lets go.
const THREE = globalThis.THREE;
const TAU = Math.PI * 2, RAD = Math.PI / 180, G = 9.81;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const smooth = (x) => { const u = clamp(x, 0, 1); return u * u * (3 - 2 * u); };
const mix = (a, b, t) => a + (b - a) * t;
const soft5 = (x) => { const u = clamp(x, 0, 1); return u * u * u * (u * (u * 6 - 15) + 10); };   // (no jump in speed nor in acceleration at either end)
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
// a value that goes after its goal and arrives without a jerk (three soft steps in a row, so that neither its speed nor its acceleration ever jumps; T: about how long that takes, s)
class After { constructor(x = 0) { this.x = this.g = x; this.v = 0; } to(goal, T, dt) { const k = 5.2 / T; this.g += (goal - this.g) * k * dt; this.v += (k * k * (this.g - this.x) - 2 * k * this.v) * dt; this.x += this.v * dt; return this.x; } }
// the area under a bell from 0 to x (0 .. 1): a beat that runs out with no corner at its start
const bell = (x) => 1 - 1 / (1 + 0.278393 * x + 0.230389 * x * x + 0.000972 * x ** 3 + 0.078108 * x ** 4) ** 4;
const V3 = THREE.Vector3, Q4 = THREE.Quaternion;
const hash = (i, s) => { let x = (Math.imul(i | 0, 0x9E3779B1) ^ Math.imul(s | 0, 0x85EBCA77)) >>> 0; x ^= x >>> 16; x = Math.imul(x, 0x7FEB352D) >>> 0; x ^= x >>> 15; x = Math.imul(x, 0x846CA68B) >>> 0; x ^= x >>> 16; return (x >>> 8) / 16777216; };
// a soft wavering between -1 and 1 (value noise with quintic steps: no jump in speed or acceleration)
const waver = (x, s) => { const i = Math.floor(x), f = x - i, u = f * f * f * (f * (f * 6 - 15) + 10); return mix(hash(i, s), hash(i + 1, s), u) * 2 - 1; };
// a series over one beat: [mean, [cosines], [sines]]
const series = (c, u) => { let v = c[0]; for (let k = 0; k < c[1].length; k++) { const a = TAU * (k + 1) * u; v += c[1][k] * Math.cos(a) + c[2][k] * Math.sin(a); } return v; };
// points [[t, v], ...] joined without corners
const keys = (K, t) => {
    if (t <= K[0][0]) return K[0][1];
    for (let i = 1; i < K.length; i++) if (t < K[i][0]) { const u = (t - K[i - 1][0]) / (K[i][0] - K[i - 1][0]); return mix(K[i - 1][1], K[i][1], u * u * u * (u * (u * 6 - 15) + 10)); }
    return K[K.length - 1][1];
};

// ------------------------------------------------------------------------------------------------ the sheet (left side, the body's bind axes: x her left, y up, z forward; life mm; its Python twin: life/sheet.py)
const GX = [0.04691007703066802, 0.23076534494715845, 0.5, 0.7692346550528415, 0.953089922969332], GW = [0.11846344252809454, 0.23931433524968324, 0.28444444444444444, 0.23931433524968324, 0.11846344252809454];
const ex = new V3(), ez = new V3(), e1 = new V3(), e2 = new V3(), n1 = new V3(), basis = new THREE.Matrix4(), qa = new Q4(), qb = new Q4(), qc = new Q4(), va = new V3(), vb = new V3(), vc = new V3();
const XA = new V3(1, 0, 0), YA = new V3(0, 1, 0), ZA = new V3(0, 0, 1);
export function sheetAt(S, r, s, st, outP, outQ) {
    const hf = S.fore, hh = S.hind, ca = Math.cos(st.axis * RAD), sa = Math.sin(st.axis * RAD), sh = hh[2] - hf[2];
    const m = (hf[1] - hh[1]) / (hf[2] - hh[2]), m2 = Math.tan(S.rear * RAD), xc = hf[0] + (hh[0] - hf[0]) * clamp(s / sh, 0, 1);
    let cy, dy = m;
    if (s >= sh) cy = hf[1] + m * s;
    else { const g = S.join ?? 6, e = Math.exp((s - sh) / g); cy = hh[1] + m2 * (s - sh) + (m - m2) * g * (e - 1); dy = m2 + (m - m2) * e; }          // (join: how softly the hinge line bends behind the hind hinge, mm)
    if (S.even) { const k = smooth(r / S.even), a = S.slope ?? 0.5 * (m + m2); cy = mix(cy, hf[1] + a * s, k); dy = mix(dy, a, k); }           // (the step between the two hinges belongs to the chest: carried out along the wing it stood there as a pleat; `even` mm out the sheet is one smooth face)
    const t = Math.tanh(s / S.soft), L = S.soft * t, dL = 1 - t * t;
    // (no place of a wing goes beyond S.meet: there the left and the right pair touch over the back; the last degrees come to a stop softly)
    const raw = (v) => (S.meet - (st.lift + st.bend * (v / S.R) * Math.abs(v / S.R) + st.lag * L)) / S.ease, stop = (z) => (S.meet - S.ease * (z > 40 ? z: Math.log(1 + Math.exp(z)))) * RAD;
    let c = 0, d = 0, cy1 = 0, dy1 = 0;
    for (let i = 0; i < 5; i++) { const z = raw(r * GX[i]), a = stop(z), y = 1 / (1 + Math.exp(-z)), ca1 = Math.cos(a) * GW[i], sa1 = Math.sin(a) * GW[i]; c += ca1; d += sa1; cy1 += ca1 * y; dy1 += sa1 * y; }
    c *= r; d *= r; cy1 *= r; dy1 *= r;
    const ds = st.lag * RAD * dL, a1 = stop(raw(r)), c1 = Math.cos(a1), s1 = Math.sin(a1);
    outP.set(xc + c, cy + d * ca, hf[2] + s - d * sa);
    ex.set(c1, s1 * ca, -s1 * sa);
    ez.set(-dy1 * ds, dy + cy1 * ca * ds, 1 - cy1 * sa * ds).normalize();
    e1.copy(ex).add(ez).normalize(); e2.copy(ex).sub(ez).normalize();
    ex.copy(e1).add(e2).multiplyScalar(Math.SQRT1_2); ez.copy(e1).sub(e2).multiplyScalar(Math.SQRT1_2);
    n1.crossVectors(ez, ex);
    outQ.setFromRotationMatrix(basis.makeBasis(ex, n1, ez));
    return n1;
}

// ------------------------------------------------------------------------------------------------ the skeleton as it was bound; turns asked in the body's own axes
class Rig {
    constructor(bones, U) {
        this.U = U;
        const list = [], top = bones.get('root');
        const walk = (b, p) => { if (b.isBone || bones.get(b.name) === b) { const i = list.length; list.push({ name: b.name, bone: b, p }); for (const c of b.children) walk(c, i); } else for (const c of b.children) walk(c, p); };
        walk(top, -1);
        this.list = list; this.id = new Map(list.map((j, i) => [j.name, i]));
        for (const j of list) {                                                              // bind: place (mm) and turn against the root's own frame (kept on the bone by the first life made on it: a second one finds the bones already posed,
            const l = (j.bone.userData.bound ||= { p: j.bone.position.clone(), q: j.bone.quaternion.clone() }), P = j.p < 0 ? null : list[j.p];      //  and took that pose for the bind: wings folded under the body)
            j.l = l;
            j.qB = P ? P.qB.clone().multiply(l.q) : new Q4();
            j.b = P ? l.p.clone().divideScalar(U).applyQuaternion(P.qB).add(P.b) : l.p.clone().divideScalar(U);
            j.D = new Q4(); j.P = new V3(); j.own = null; j.whole = null; j.at = null;
        }
        this.root = list[0]; this.root.P.copy(this.root.b);
    }
    get(n) { return this.list[this.id.get(n)]; }
    clear() { for (const j of this.list) { j.own = j.whole = j.at = null; } }
    turn(n, q) { const j = this.get(n); if (j) j.own = q; }
    set(n, q, p = null) { const j = this.get(n); if (j) { j.whole = q; j.at = p; } }
    // every joint's turn and place in the root's frame, and the bones' own numbers
    write() {
        const L = this.list, U = this.U;
        for (let i = 1; i < L.length; i++) {
            const j = L[i], P = L[j.p];
            if (j.whole) j.D.copy(j.whole); else { j.D.copy(P.D); if (j.own) j.D.multiply(j.own); }
            if (j.at) j.P.copy(j.at); else j.P.copy(j.b).sub(P.b).applyQuaternion(P.D).add(P.P);
            qa.copy(P.D).multiply(P.qB).invert();
            if (j.whole || j.own) j.bone.quaternion.copy(qa).multiply(qb.copy(j.D).multiply(j.qB)); else j.bone.quaternion.copy(j.l.q);
            if (j.at) j.bone.position.copy(va.copy(j.P).sub(P.P).applyQuaternion(qa)).multiplyScalar(U); else j.bone.position.copy(j.l.p);
        }
    }
}

// ------------------------------------------------------------------------------------------------ a leg: the foot on its place, two circles for thigh and shin, the foot's five pieces lying down on the ground (forge_body/animal.py)
const rotTo = (a, b, out) => out.setFromUnitVectors(a, b);
const mFrame = (d, n) => { const D = d.clone().normalize(), N = n.clone().addScaledVector(D, -n.dot(D)).normalize(); return new Q4().setFromRotationMatrix(new THREE.Matrix4().makeBasis(D, new V3().crossVectors(N, D), N)); };
class Leg {
    constructor(rig, rec) {
        Object.assign(this, rec);                                                            // name, side, femur, tibia, tarsus (mm), lift, knee [x y z], foot [x y z] (as bound), stands (it walks on it)
        this.k = rec.side === 'L' ? 1 : -1;
        const n = (q) => `${q}_${rec.leg}_${rec.side}`;
        this.J = { coxa: n('coxa'), hip: n('femur'), knee: n('tibia'), toe: [1, 2, 3, 4, 5].map((i) => n(`tarsus_${i}`)), claw: n('claw') };
        this.hip = rig.get(this.J.hip).b.clone();
        this.foot0 = new V3(...rec.foot); this.kd = new V3(...rec.knee); this.full = (rec.femur + rec.tibia) * 0.985 + rec.tarsus * 0.80;
        const toes = [...this.J.toe, this.J.claw].map((q) => rig.get(q)?.b); this.toeL = [0, 1, 2, 3, 4].map((i) => (toes[i] && toes[i + 1] ? toes[i].distanceTo(toes[i + 1]) : 0));
        this.rest = this.solve(this.foot0, new V3(0, 1, 0), this.kd, null);
    }
    path(a, f, kn, up) {                                                                     // the foot's own line, ankle to claws
        const t0 = a.clone().sub(kn).normalize(), d = f.clone().sub(a), la = this.tarsus;
        const g = this.size ?? 1;                                                            // (size, in the record's leg: how large she is against the monarch, whose claws these lengths were measured on)
        const m = a.clone().addScaledVector(t0, 0.35 * la * 0.34).addScaledVector(d.clone().normalize(), 0.65 * la * 0.34), e = f.clone().addScaledVector(up, 0.13 * g);
        const c = new THREE.CatmullRomCurve3([a, m, m.clone().multiplyScalar(0.45).addScaledVector(e, 0.55).addScaledVector(up, 0.05 * g), e], false, 'centripetal');
        return c;
    }
    // way: which way the foot points from its heel to its claws (a stalk it clasps, a ball it strokes); left out: away from the hip
    // flank: how far out beside the breast the knee stays, mm (in the record's leg; sunk low over a flower the thigh went into the breast); it turns round the line from hip to heel by just as much as that takes
    solve(foot, up, knee, rig, way = null, flank = null) {
        const T = this.hip, lf = this.femur, lt = this.tibia, la = this.tarsus;
        const away = way ? way.clone() : foot.clone().sub(T); away.addScaledVector(up, -away.dot(up));
        if (away.lengthSq() < 1e-6) away.set(this.k, 0, 0); away.normalize();
        const ankle = foot.clone().addScaledVector(away, -Math.sqrt(1 - this.lift ** 2) * la * 0.93).addScaledVector(up, this.lift * la * 0.93);
        let far = false, kn = null, f = null;
        for (let turn = 0; ; turn++) {
            const d = ankle.clone().sub(T); let D = d.length();
            far = D > (lf + lt) * 0.995;
            if (far) { D = (lf + lt) * 0.995; ankle.copy(T).addScaledVector(d.normalize(), D); }
            const near = Math.abs(lf - lt) + 0.25 * (this.size ?? 1); if (D < near) { ankle.copy(T).addScaledVector(d.normalize(), near); D = near; }
            const e = ankle.clone().sub(T).divideScalar(D), a = (lf * lf - lt * lt + D * D) / (2 * D), h = Math.sqrt(Math.max(lf * lf - a * a, 0));
            const q = knee.clone().addScaledVector(e, -knee.dot(e)).normalize();
            if (flank !== null && h > 1e-6) {
                const b = new V3().crossVectors(e, q), A = q.x * this.k * h, B = b.x * this.k * h, R = Math.hypot(A, B), need = flank - (T.x + e.x * a) * this.k;
                if (A < need && R > 1e-6) { const m = Math.atan2(B, A), w = Math.acos(Math.min(1, Math.max(-1, need / R))); q.applyAxisAngle(e, m - Math.sign(m || 1) * w); }
            }
            kn = T.clone().addScaledVector(e, a).addScaledVector(q, h);
            const c = this.path(ankle, foot, kn, up); f = [0, 0.465, 0.655, 0.793, 0.902, 1].map((v) => c.getPointAt(v));
            if (turn >= (rig ? this.touch ?? 0 : 0)) break;                                   // (the bound foot was drawn without it)
            // touch (in the record's leg: how many times it feels again): the foot's five pieces have lengths of their own, so its claws come to lie beside the place; the heel moves by what is missing until they touch
            const real = ankle.clone(); for (let i = 0; i < 5; i++) real.addScaledVector(f[i + 1].clone().sub(f[i]).normalize(), this.toeL[i]);
            const miss = f[5].clone().sub(real); if (miss.lengthSq() < 1e-5) break;
            ankle.add(miss);
        }
        const n = new V3().crossVectors(kn.clone().sub(T), ankle.clone().sub(kn));
        const S = { femur: mFrame(kn.clone().sub(T), n), tibia: mFrame(ankle.clone().sub(kn), n), toe: [], far, up: up.clone() };
        for (let i = 0; i < 5; i++) { const x = f[i + 1].clone().sub(f[i]); S.toe.push(mFrame(x, new V3().crossVectors(up, x))); }
        const last = f[5].clone().sub(f[4]); last.addScaledVector(up, -last.dot(up)).normalize();
        S.claw = mFrame(last, new V3().crossVectors(up, last));
        S.reach = foot.distanceTo(T);
        if (!rig) return S;
        const R0 = this.rest, put = (name, now, was) => rig.set(name, now.clone().multiply(qc.copy(was).invert()));
        // (these turns stand in the body's bind axes: the body's own turn is laid over them by pose())
        put(this.J.hip, S.femur, R0.femur); put(this.J.knee, S.tibia, R0.tibia);
        this.J.toe.forEach((t, i) => put(t, S.toe[i], R0.toe[i])); put(this.J.claw, S.claw, R0.claw);
        return S;
    }
}

// ------------------------------------------------------------------------------------------------ the pilot: flies the whole way once, a table of 240 lines a second
const HZ = 240, COL = { x: 0, y: 1, z: 2, speed: 3, rise: 4, head: 5, bank: 6, nod: 7, phase: 8, force: 9, sail: 10, hz: 11, turn: 12, tuck: 13, air: 14, reach: 15 }, NC = 16;

export function wingLife(creature, opts = {}) {
    const bones = creature.bones, group = creature.group || bones.get('root').parent;
    const rec = opts.record || creature.motionRecord || creature.record, life = rec.life ?? 0.05;              // life: metres of the living animal a metre of the file (1 / author scale)
    const seed = opts.seed ?? 7, F = rec.flight, S = rec.sheet, REST = rec.rest, U = 1e-3 / life;               // U: the file's metres a life mm
    const rig = new Rig(bones, U), body = rig.get('body'), legs = rec.legs.map((l) => new Leg(rig, l));
    const mm = 1e3;                                                                        // (life metres -> mm)

    // ---- the wings' joints on the sheet
    const wings = [];
    for (const side of ['L', 'R']) for (const w of ['fore', 'hind']) {
        const h = S[w];
        for (const n of S.joints[w]) {
            const j = rig.get(`${n}_L`);
            const f = S.flat?.[n];                                                              // (the pinned wing's own slope and height at this joint: taken out, so that the wing lies on the sheet)
            if (j && rig.get(`${n}_${side}`)) wings.push({ side, w, n: `${n}_${side}`, base: n, b: j.b, h: new V3(...h), off: S.off?.[n] ?? 0, up: f ? f[0] : 0, T: f ? new Q4(f[1], f[2], f[3], f[4]).invert() : null, hinge: n === S.joints[w][0] ? `${S.hinges[w]}_${side}` : null });
        }
    }
    const tails = (S.tail || []).length ? ['L', 'R'].map((side) => ({ side, k: side === 'L' ? 1 : -1, names: S.tail.map((n) => `${n}_${side}`) })) : [];
    const Q1 = new Q4(), Q2 = new Q4(), mid = S.fold ? rig.get(`${S.fold}_L`).b : null;
    // one wing joint's turn and place for a state (the right ones mirrored)
    function wingJoint(j, st, outQ, outP) {
        const sw = j.w === 'fore' ? st.sweepF : st.sweepH;
        Q1.setFromAxisAngle(YA, sw * RAD);
        if (st.out && mid && j.w === 'hind' && !j.hinge) {                                    // (flat at rest a moth's hind wing folds a little: its root lies in over the back, the rest of it stays out)
            Q2.setFromAxisAngle(YA, (sw - st.out) * RAD);
            va.copy(mid).sub(j.h).applyQuaternion(Q1).add(j.h).add(vb.copy(j.b).sub(mid).applyQuaternion(Q2)); Q1.copy(Q2);
        } else va.copy(j.b).sub(j.h).applyQuaternion(Q1).add(j.h);
        const hf = S.fore, hh = S.hind, s = va.z - hf[2], xc = hf[0] + (hh[0] - hf[0]) * clamp(s / (hh[2] - hf[2]), 0, 1), r = va.x - xc;
        const n = sheetAt(S, r, s, st, outP, outQ), lo = j.w === 'hind' ? S.under * smooth(r / (S.root ?? 9)) + S.press * Math.abs(st.lag) * smooth(r / (0.55 * S.R)) + (S.room?.[j.base] ?? 0) * smooth((st.lift - 34) / 36) : 0;       // (room: shut, the hind wings leave room for the abdomen between them)
        outQ.multiply(Q1);
        if (j.T) { outP.addScaledVector(n, j.off - lo); outQ.multiply(j.T); outP.sub(vb.set(0, j.up, 0).applyQuaternion(outQ)); } else outP.addScaledVector(n, j.b.y - j.h.y - lo);
        if (j.side === 'R') { outP.x = -outP.x; outQ.set(outQ.x, -outQ.y, -outQ.z, outQ.w); }
    }

    // ---- the wings' state in the air at a place of the beat; f how hard, a turn makes the outer wing beat wider; up: the whole stroke held higher (coming down on a perch: clear of it), degrees
    const flight = (u, f, sail, turn, k, out = {}, up = 0) => {
        const B = F.beat, m = (c) => c[0] + f * (series(c, u) - c[0]);
        const wide = 1 - 0.10 * clamp(turn, -1, 1) * k;                                     // (turning to her left, the right wing is the outer one)
        out.axis = mix(F.axis, F.sail.axis ?? 0, sail); out.out = F.out ?? 0;
        out.lift = mix((F.lift0 ?? 0) + B.lift[0] + f * wide * (series(B.lift, u) - B.lift[0]), F.sail.lift, sail) + up;
        if (F.meet) out.lift = F.meet - F.meetSoft * Math.log(1 + Math.exp((F.meet - out.lift) / F.meetSoft));                   // (over the back the two pairs meet: they stay there a moment, they do not pass through each other)
        out.lag = mix(m(B.lag), F.sail.lag, sail); out.bend = mix(m(B.bend), F.sail.bend, sail);
        out.sweepF = mix(m(B.sweepF), F.sail.sweepF, sail); out.sweepH = mix(m(B.sweepH), F.sail.sweepH, sail);
        return out;
    };
    const blend = (a, b, t) => ({ axis: mix(a.axis, b.axis, t), lift: mix(a.lift, b.lift, t), lag: mix(a.lag, b.lag, t), bend: mix(a.bend, b.bend, t), sweepF: mix(a.sweepF, b.sweepF, t), sweepH: mix(a.sweepH, b.sweepH, t), out: mix(a.out ?? 0, b.out ?? 0, t) });
    // at rest: 0 shut over the back .. 1 open, through the knots of the record, without a corner at any of them and never beyond them
    const still = (o, side = 'L') => {
        const K = REST.open, n = K.length, x = clamp(o, K[0].at, K[n - 1].at), out = {}, at = (i, k) => (K[i][side] || K[i])[k] ?? 0;
        let i = 1; while (i < n - 1 && x > K[i].at) i++;
        const h = K[i].at - K[i - 1].at, u = (x - K[i - 1].at) / h, slope = (j, k) => (at(j, k) - at(j - 1, k)) / (K[j].at - K[j - 1].at);
        const lean = (j, k) => { if (j === 0) return slope(1, k); if (j === n - 1) return slope(n - 1, k); const a = slope(j, k), b = slope(j + 1, k); return a * b <= 0 ? 0 : 2 * a * b / (a + b); };
        for (const k of ['axis', 'lift', 'lag', 'bend', 'sweepF', 'sweepH', 'out']) out[k] = at(i - 1, k) * (1 + 2 * u) * (1 - u) ** 2 + h * lean(i - 1, k) * u * (1 - u) ** 2 + at(i, k) * u * u * (3 - 2 * u) + h * lean(i, k) * u * u * (u - 1);
        return out;
    };

    // ---- a perch: { at: [x y z] scene units of the group's parent, up: [x y z] away from its surface, heading (radians, 0 faces +z) or forward: [x y z] (on a trunk: [0, 1, 0], head up), surface?: (V3 in scene units) -> { p, n }, cups?: where a tongue goes in }
    const perchFrame = (p) => {
        const up = new V3(...(p.up || [0, 1, 0])).normalize(), f = p.forward ? new V3(...p.forward) : new V3(Math.sin(p.heading || 0), 0, Math.cos(p.heading || 0));
        f.addScaledVector(up, -f.dot(up)).normalize();
        const x = new V3().crossVectors(up, f);
        const q = new Q4().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, up, f)), e = new THREE.Euler().setFromQuaternion(q, 'YXZ');
        return { p: new V3(...p.at), q, src: p, head: e.y, nod: -e.x / RAD, bank: -e.z };              // (heading, nose up in degrees, bank: how an animal lies that sits there)
    };
    // where each foot stands: its bound place carried to the perch, laid on the surface when there is one
    const footholds = (fr) => legs.map((l) => {
        const w = l.foot0.clone().sub(rig.root.b).multiplyScalar(U).applyQuaternion(fr.q).add(fr.p), n = new V3(0, 1, 0).applyQuaternion(fr.q);
        const s = fr.src.surface?.(w.clone(), n.clone(), l);
        return s ? { p: new V3().copy(s.p), n: new V3().copy(s.n).normalize(), way: s.way || null } : { p: w, n };            // (way: which way the foot lies on a stalk it clasps)
    });

    // WHERE IT DRINKS: the flower's own cups that the tongue can reach from where the animal sits (perch.cups: [{ p: the middle of a cup's mouth, n: the way out of it, deep: mm }], scene units), the best placed one first, then one
    // neighbour after the other; on a perch without cups: places on its real surface before the mouth
    const TG = rec.tongue ? (() => {
        const B = rec.tongue.joints.map((n) => rig.get(n).b.clone()); if (rec.tongue.tip) B.push(new V3(...rec.tongue.tip)); else B.push(B[B.length - 1].clone().multiplyScalar(2).sub(B[B.length - 2]));
        const len = B.slice(1).map((p, i) => p.distanceTo(B[i])), d = B[1].clone().sub(B[0]), line = rec.tongue.line || len.map((_, i) => 74 - 82 * smooth(((i + 0.5) / len.length - 0.24) / 0.30)), mean = line.reduce((a, b) => a + b) / line.length;
        return { mouth: B[0], len, long: len.reduce((a, b) => a + b), first: Math.atan2(d.z, -d.y), shape: line.map((v) => (v - mean) * RAD) };
    })() : null;
    function cupsOf(act) {
        if (act.cups) return act.cups;
        const fr = act.fr, inv = fr.q.clone().invert(), vec = (v) => Array.isArray(v) ? new V3(...v) : new V3().copy(v), own = (p) => p.clone().sub(fr.p).applyQuaternion(inv).divideScalar(U).add(rig.root.b), n0 = new V3(0, 1, 0).applyQuaternion(fr.q);
        let C = (fr.src.cups || []).map((c) => ({ p: vec(c.p), n: vec(c.n).normalize(), deep: c.deep ?? 1.5 }));
        if (!C.length) C = [[0, 5.0], [15, 5.6], [-14, 4.6], [24, 5.2]].map(([a, f]) => {
            const w = new V3(TG.mouth.x + f * Math.sin(a * RAD), rec.legs[0].foot[1], TG.mouth.z + f * Math.cos(a * RAD)).sub(rig.root.b).multiplyScalar(U).applyQuaternion(fr.q).add(fr.p), s = fr.src.surface?.(w.clone(), n0.clone());
            return { p: s ? vec(s.p) : w, n: s ? vec(s.n).normalize() : n0.clone(), deep: 0.15 };
        });
        const M = TG.mouth.clone().sub(body.b).applyAxisAngle(XA, -(REST.sipNod ?? -5) * RAD).add(body.b); M.y -= REST.sipLow ?? 0;                     // (the mouth as it drinks: the body lower, nose down)
        for (const c of C) {
            const v = own(c.p.clone().addScaledVector(c.n, -c.deep * U)).sub(M), far = v.length() / TG.long, yaw = Math.abs(Math.atan2(v.x, v.z)) / RAD, open = c.n.clone().applyQuaternion(inv).y;
            c.ok = v.z > 1.2 && yaw < 50 && far > 0.40 && far < 0.93 && open > 0.35; c.cost = yaw / 25 + 2.2 * Math.abs(far - 0.70) + 0.8 * (1 - open);
        }
        const left = C.filter((c) => c.ok), out = [];
        while (left.length && out.length < 8) {
            const e = out[out.length - 1], cost = (c) => c.cost + (e ? 0.30 * c.p.distanceTo(e.p) / U : 0);
            left.sort((a, b) => cost(a) - cost(b)); const c = left.shift();
            if (!e || c.p.distanceTo(e.p) > 1.0 * U) out.push(c);
        }
        return act.cups = out;
    }
    // where the tongue's tip shall be at a moment of a sip (scene units), and how firmly it is led there: in from above, a while in one cup, up over the rim and down into the next, out again
    function sipAt(C, sip, t) {
        const s = sip.s, a = 1.15, b = sip.len - 0.30, N = Math.min(C.length, Math.max(1, Math.round((b - a) / (rec.tongue.each ?? 1.7)))), dur = (b - a) / N, i = clamp(Math.floor((s - a) / dur), 0, N - 1), u = s - a - i * dur;
        const m = i < N - 1 ? clamp((u - dur + 0.62) / 0.62, 0, 1) : 0, c = C[i], e = C[Math.min(i + 1, N - 1)], side = soft5((m - 0.22) / 0.56);
        const down = smooth((s - 0.78) / 0.37) * (1 - smooth((s - b) / 0.26)) * (1 - smooth(m / 0.32) * (1 - smooth((m - 0.68) / 0.32)));
        const n = c.n.clone().lerp(e.n, side).normalize(), deep = mix(c.deep, e.deep, side) * (0.82 + 0.13 * waver(t * 1.1, seed + 64));
        return { p: c.p.clone().lerp(e.p, side).addScaledVector(n, (1.1 - (1.1 + deep) * down) * U), w: smooth((s - 0.22) / 0.62) * (1 - smooth((s - sip.len + 0.04) / 0.36)) };
    }
    // the tongue's shape that ends in a place given from the mouth (mm, the head's own axes): its drinking line bent more or less until its span is right, then turned: -> { yaw, bow: what each joint bends (degrees, on top of its uncoiling) }
    function reachWith(d) {
        const far = Math.min(d.length(), 0.985 * TG.long), yaw = Math.atan2(d.x, d.z), down = Math.atan2(Math.hypot(d.x, d.z), -d.y), end = (k) => { let x = 0, y = 0; TG.len.forEach((l, i) => { x += l * Math.sin(k * TG.shape[i]); y += l * Math.cos(k * TG.shape[i]); }); return [x, y]; };
        let a = 0, b = 2.15; for (let i = 0; i < 26; i++) { const k = 0.5 * (a + b), [x, y] = end(k); if (Math.hypot(x, y) > far) a = k; else b = k; }
        const k = 0.5 * (a + b), [x, y] = end(k), lean = down - Math.atan2(x, y), way = TG.shape.map((v) => lean + k * v);
        return { yaw, bow: way.map((v, i) => ((i ? way[i - 1]: TG.first) - v) / RAD) };
    }

    // ================================================================================================ THE TIMELINE
    const lines = [];                                                                        // the acts, one after the other: { kind: 'sit' | 'fly', t0, t1, ... }
    let end = 0, last = null, clock = 0;

    function addSit(a) {
        const fr = a.at ? perchFrame(a.at) : last?.fr;
        if (!fr) throw new Error('[wing_life] the first act needs a perch: { sit: seconds, at: { at: [x, y, z] } }');
        const act = { kind: 'sit', t0: end, t1: end + a.sit, fr, feet: last?.fr === fr && last.feet ? last.feet : footholds(fr), do: (a.do || []).slice(), after: last?.kind === 'fly' ? last : null, before: null };
        lines.push(act); end = act.t1; last = act;
        return act;
    }

    // the way through the air, flown at 240 steps a second in life metres; from the perch it leaves (or a place in the air) through the places asked for, to a perch or out
    function addFly(a) {
        const from = last, dt = 1 / HZ, W = life;                                              // (scene units x life = life metres; the group's own scale is the caller's)
        const toLife = (p) => new V3(...(p.isVector3 ? p.toArray() : p)).multiplyScalar(W);
        const goals = a.fly.map((g) => ({ p: toLife(Array.isArray(g) || g.isVector3 ? g : g.at), speed: g.speed, r: g.near ?? F.near, sail: g.sail }));
        const land = a.land ? perchFrame(a.land === 'same' ? from.fr?.src : a.land) : null;
        const off0 = body.b.clone().sub(rig.root.b).multiplyScalar(U);                         // the body's middle over the perch
        const start = from?.kind === 'fly' ? null : from.fr, rows = [];
        const x = new V3(), v0 = a.speed ?? F.speed, rnd = (i) => hash(i + lines.length * 97, seed + 11);
        let head, U_ = 0, w = 0, om = 0, th = 0, force = 1, forceT = 1, sail = 0, sailing = 0, sailEnd = 0, hz = F.hz, bank = 0, nod = 0, beats = 0, burst = 0, tuck = 0, reach = 0;
        const endBody = land ? off0.clone().applyQuaternion(land.q).add(land.p).multiplyScalar(W) : null;
        if (start) {
            x.copy(off0).applyQuaternion(start.q).add(start.p).multiplyScalar(W);
            head = start.head; nod = start.nod; bank = start.bank;
        } else { const r = from.rows, k = (from.n - 1) * NC; x.set(r[k], r[k + 1], r[k + 2]); U_ = r[k + 3]; w = r[k + 4]; head = r[k + 5]; bank = r[k + 6]; nod = r[k + 7]; th = r[k + 8]; force = forceT = r[k + 9]; tuck = r[k + 13]; }
        const wait = start ? (1 - (F.jump.from ?? 1)) / F.hz : 0;                             // (an animal whose wings lie open lifts them first: the push comes with the first stroke down)
        if (start) th = wait > 0 ? F.jump.from : 0;
        const sailA = new After(from?.kind === 'fly' ? sail : 0), forceA = new After(force), tuckA = new After(tuck), bankA = new After(bank), nodA = new After(nod), hzA = new After(F.hz); let hzT = F.hz;
        burst = Math.round(mix(F.burst[0], F.burst[1], rnd(0)));
        let gi = 0, landing = null, t = 0;
        const appr = land ? endBody.clone().addScaledVector(new V3(0, 1, 0).applyQuaternion(land.q), F.landing.above).addScaledVector(new V3(Math.sin(land.head), 0, Math.cos(land.head)), -F.landing.before) : null;
        if (land) goals.push({ p: appr, r: F.landing.near, last: true, speed: F.landing.speed });
        const V = new V3(), jump = start ? { ...F.jump, time: F.jump.time + wait } : null, n0 = start ? new V3(0, 1, 0).applyQuaternion(start.q) : null;
        const wall = n0 ? smooth((Math.hypot(n0.x, n0.z) - 0.4) / 0.4) : 0, drift = new V3();       // (leaving a trunk it pushes itself off backwards, falls a little, and turns before it flies anywhere)
        const limit = (a.max ?? 40) * HZ;
        for (let i = 0; i < limit; i++, t += dt) {
            // -- the last piece: a curve of the fifth order from here into the footholds
            if (landing) {
                const u = (t - landing.t0) / landing.T, k = clamp(u, 0, 1);
                const [p0, vv0, p1, v1, T] = [landing.p0, landing.v0, landing.p1, landing.v1, landing.T];
                const h = k * k * k * (10 - 15 * k + 6 * k * k), h1 = k - 6 * k ** 3 + 8 * k ** 4 - 3 * k ** 5, h2 = -4 * k ** 3 + 7 * k ** 4 - 3 * k ** 5;
                x.set(0, 0, 0).addScaledVector(p0, 1 - h).addScaledVector(p1, h).addScaledVector(vv0, h1 * T).addScaledVector(v1, h2 * T);
                const e = 1e-3, kk = Math.min(1, k + e), H = (q) => q * q * q * (10 - 15 * q + 6 * q * q), H1 = (q) => q - 6 * q ** 3 + 8 * q ** 4 - 3 * q ** 5, H2 = (q) => -4 * q ** 3 + 7 * q ** 4 - 3 * q ** 5;
                V.set(0, 0, 0).addScaledVector(p0, 1 - H(kk)).addScaledVector(p1, H(kk)).addScaledVector(vv0, H1(kk) * T).addScaledVector(v1, H2(kk) * T).sub(x).divideScalar(Math.max(kk - k, 1e-6) * T);
                U_ = Math.hypot(V.x, V.z); w = V.y;
                head = landing.h0 + (landing.h1 - landing.h0) * h + landing.om * T * h1; om *= 0.9; bank = mix(landing.b0, landing.b1, soft5(k * 1.3));      // (its turning runs out softly: no jump in the yaw)
                nod = mix(mix(landing.n0, landing.n1, soft5(k * 1.5)), landing.nEnd, soft5((k - 0.55) / 0.45));
                reach = smooth((k - F.landing.legs) / 0.30); forceT = mix(1.05, F.landing.force, smooth(k)); sailing = 0;
                if (u >= 1) { th += hz * dt * (1 - smooth(sail * 1.15)); rows.push([x.x, x.y, x.z, U_, w, head, bank, nod, th, force, sail, hz, om, tuck, 1, 1]); break; }
            } else {
                const g = goals[Math.min(gi, goals.length - 1)], dx = g.p.x - x.x, dy = g.p.y - x.y, dz = g.p.z - x.z, dist = Math.hypot(dx, dz), fade = smooth(dist / (F.far ?? 0.35));          // (far: how near a goal the wavering ends, m; look: how far ahead it plans, s; slow: the least speed it plans with)
                if (Math.hypot(dist, dy * 0.6) < g.r || (dist < g.r * (g.last ? 3 : 2.4) && dx * Math.sin(head) + dz * Math.cos(head) < 0)) {
                    if (g.last) {
                        const vv = new V3(Math.sin(head) * U_, w, Math.cos(head) * U_), D = endBody.distanceTo(x), n = new V3(0, 1, 0).applyQuaternion(land.q);
                        landing = { t0: t - dt, T: clamp(2.1 * D / Math.max(vv.length(), 0.25), F.landing.time[0], F.landing.time[1]), p0: x.clone(), v0: vv, p1: endBody.clone(), v1: n.multiplyScalar(-F.landing.touch), h0: head, h1: head + wrap(land.head - head), b0: bank, b1: land.bank,
                            n0: nod, n1: F.landing.nod, nEnd: land.nod, om };
                        i--; t -= dt; continue;
                    }
                    if (gi < goals.length - 1) { gi++; continue; }
                    if (t >= 0.6) break;                                                     // (places so near that they are reached before it has left the perch: it flies toward the last one for a moment all the same)
                }
                const off = jump && t < jump.time ? 1 : 0;                                       // (still pushing off with the legs)
                const wantH = Math.atan2(dx, dz) + fade * F.waver.head * RAD * (waver(t * F.waver.hz, seed) + 0.5 * waver(t * F.waver.hz * 2.3, seed + 3));
                const err = wrap(wantH - head), wantOm = off ? 0 : clamp(err * F.steer.gain, -F.steer.turn, F.steer.turn);
                om += (wantOm - om) * dt / F.steer.ease; head += om * dt;
                const cruise = (g.speed ?? v0) * (1 - 0.30 * Math.abs(om) / F.steer.turn) * (1 + F.waver.speed * waver(t * F.waver.hz * 0.7, seed + 5));
                const T = Math.max(F.look ?? 0.35, dist / Math.max(U_, F.slow ?? 0.4)), climb = clamp(dy / T + fade * F.waver.rise * (waver(t * F.waver.hz * 1.7, seed + 7) + 0.4 * waver(t * F.waver.hz * 4.1, seed + 8)), -F.climb, F.climb);
                if (off) { const T0 = jump.time - wait, q = t < wait ? 0: Math.sin(Math.PI * Math.min(1, (t - wait) / T0)) ** 2 * 2 / T0; w += n0.y * jump.speed * q * dt; U_ += (1 - wall) * jump.speed * jump.forward * q * dt; drift.x += wall * n0.x * jump.speed * q * dt; drift.z += wall * n0.z * jump.speed * q * dt; }
                else {
                    const facing = wall ? mix(1, smooth((Math.cos(wrap(wantH - head)) + 0.3) / 1.1), wall) : 1;
                    U_ += (cruise * facing * (sail > 0.5 ? 1.06 : 1) - U_) * dt / F.ease.speed;
                    const wantW = mix(climb + 0.10 * (1 - sail), -U_ / F.sail.ratio, sail) - wall * 0.55 * Math.exp(-(t - jump.time) / 0.22);
                    w += (wantW - w) * dt / mix(F.ease.rise, F.ease.sink, sail);
                }
                if (wall) drift.multiplyScalar(Math.exp(-dt / 0.42));
                x.x += (Math.sin(head) * U_ + drift.x) * dt; x.y += w * dt; x.z += (Math.cos(head) * U_ + drift.z) * dt;
                const slow = smooth((1.5 * F.speed - 1.0 - U_) / (0.9 * F.speed)), wantNod = mix(F.nod.level + F.nod.climb * Math.atan2(w, Math.max(U_, 0.5)) + F.nod.slow * slow, F.sail.nod, sail);
                nod = nodA.to(wantNod, wall ? mix(0.26, 0.50, wall * Math.exp(-t / 0.8)) : 0.26, dt);
                const wantBank = Math.atan(U_ * om / G) * F.steer.bank; bank = bankA.to(wantBank, 0.20, dt);
                // -- the beats: how hard the next one is is decided at the top; after a few a butterfly stops with its wings in a V and sails
                if (sailing && (t > sailEnd || climb > w + F.sail.lose)) sailing = 0;
            }
            sail = clamp(sailA.to(sailing ? 1 : 0, 0.115, dt), 0, 1);
            const before = th;
            th += hz * dt * (1 - smooth(sail * 1.15));
            if (Math.floor(th) > Math.floor(before)) {
                beats++; burst--;
                const need = landing ? 1 : clamp(1 + climbNeed(w, goals, gi, x, U_, t) * F.push, 0.35, 1.9);
                forceT = clamp(Math.sqrt(need) * (0.95 + 0.10 * rnd(beats)), F.force[0], F.force[1]);
                hzT = F.hz * (0.94 + 0.12 * rnd(beats + 500)) * mix(1, F.hard ?? 1.08, smooth((forceT - 1) / 0.3));
                if (jump && beats === 1) forceT = Math.max(forceT, F.jump.force);
            }
            force = forceA.to(forceT, 0.13, dt); hz = hzA.to(hzT, 0.09, dt);
            const u = th - Math.floor(th);
            if (!landing && F.sail.often && burst <= 0 && !sailing && u > F.sail.from && u < F.sail.from + 0.08 && t > 0.45) {
                const room = goals[gi].last ? Math.hypot(goals[gi].p.x - x.x, goals[gi].p.z - x.z) : 9;
                const dur = mix(F.sail.time[0], F.sail.time[1], rnd(beats + 900));
                if (room > U_ * (dur + 0.35) + 0.10 && (goals[gi].p.y - x.y) < 0.35) { sailing = 1; sailEnd = t + dur; }
                burst = Math.round(mix(F.burst[0], F.burst[1], rnd(beats + 40)));
            }
            tuck = clamp(tuckA.to(t > (jump ? jump.time * 1.4 : 0) ? 1 : 0, F.tuck * 2, dt), 0, 1);
            rows.push([x.x, x.y, x.z, U_, w, head, bank, nod, th, force, sail, hz, om, tuck, 1, reach]);
        }
        const n = rows.length, T = new Float64Array(n * NC); rows.forEach((r, i) => T.set(r, i * NC));
        const act = { kind: 'fly', t0: end, t1: end + (n - 1) / HZ, rows: T, n, start, feet0: from?.feet || null, land, feet1: land ? footholds(land) : null, from, jump };
        // (what the pilot flew ends exactly in the footholds; its height over a beat is laid on top when it is read)
        lines.push(act); end = act.t1;
        last = act; last.fr = land; last.feet = act.feet1;
        // when each foot lets go (the leg nearly stretched) and when it takes hold
        const P = new V3(), Q = new Q4(), qi = new Q4(), inBody = (w, tt) => { place(act, tt, P, Q); return w.clone().sub(P).applyQuaternion(qi.copy(Q).invert()).divideScalar(U).add(body.b); };
        if (act.feet0) act.free = legs.map((l, i) => { for (let q = 1; q < 120; q++) { const f = inBody(act.feet0[i].p, act.t0 + q / HZ); if (f.distanceTo(l.hip) > 0.82 * l.full) return { t: q / HZ, p: f, v: f.clone().sub(inBody(act.feet0[i].p, act.t0 + (q - 1) / HZ)).multiplyScalar(HZ) }; } return { t: 0.5, p: inBody(act.feet0[i].p, act.t0 + 0.5), v: new V3() }; });
        if (act.feet1) act.touch = legs.map((l, i) => { for (let q = n - 1; q > 0; q--) if (inBody(act.feet1[i].p, act.t0 + q / HZ).distanceTo(l.hip) > 0.93 * l.full) return (q + 1) / HZ; return n / HZ; });
        if (tails.length) ribbons(act);
        return act;
    }
    function climbNeed(w, goals, gi, x, U_, t) {                                                // how much harder than level flight the next beat must lift
        const g = goals[Math.min(gi, goals.length - 1)], T = Math.max(F.look ?? 0.35, Math.hypot(g.p.x - x.x, g.p.z - x.z) / Math.max(U_, F.slow ?? 0.4));
        return clamp((g.p.y - x.y) / T, -F.climb, F.climb) + F.waver.rise * waver(t * F.waver.hz * 1.7, seed + 7) - w * 0.6;
    }

    // one moment of a flight: its line of the table between two steps
    const row = (act, t) => {
        const f = clamp((t - act.t0) * HZ, 0, act.n - 1.0001), i = Math.floor(f), k = f - i, A = act.rows, a = i * NC, b = a + NC, o = {};
        for (const c in COL) o[c] = mix(A[a + COL[c]], A[b + COL[c]], k);
        return o;
    };
    // where the body is and how it lies in the air, the rise and fall of the beat on top
    function flightBody(act, t, outP, outQ) {
        const r = row(act, t), u = r.phase - Math.floor(r.phase), B = F.beat, on = r.force * (1 - r.sail) * smooth((t - act.t0) / 0.09) * (act.land ? smooth((act.t1 - t) / 0.12) : 1), k = (F.hz / r.hz) ** 2;
        const bob = on * k * (series(B.bob, u) - B.bob[0]) * 1e-3, surge = on * k * (series(B.surge, u) - B.surge[0]) * 1e-3;
        outP.set(r.x + Math.sin(r.head) * surge, r.y + bob, r.z + Math.cos(r.head) * surge).divideScalar(life);
        const nod = r.nod + on * (series(B.nod, u) - B.nod[0]);
        outQ.setFromAxisAngle(YA, r.head).multiply(qa.setFromAxisAngle(XA, -nod * RAD)).multiply(qb.setFromAxisAngle(ZA, -r.bank));
        r.u = u; r.on = on; r.nodNow = nod;
        return r;
    }

    // the same with what is left of the crouch it leaves from: the legs push it out as they stretch
    function place(act, t, outP, outQ) {
        const r = flightBody(act, t, outP, outQ), k = act.start ? 1 - soft5((t - act.t0) / 0.075) : 0;
        if (k > 0 && act.from?.kind === 'sit') {
            const q = posture(act.from, act.t0);
            outP.add(vb.set(q.x, q.y, q.z).multiplyScalar(k * U).applyQuaternion(act.start.q));
            outQ.multiply(qa.setFromAxisAngle(XA, -q.nod * k * RAD)).multiply(qb.setFromAxisAngle(ZA, q.sway * k * RAD));
        }
        return r;
    }

    // ---- the tails: A LIMP RIBBON DRAWN THROUGH STILL AIR LIES ON THE WAY ITS ROOT HAS GONE (the air holds it sideways and lets it slip along), so each tail is read off the past of its own root, no springs, no steps to
    // run away; near the wing its vein still holds it (hold: how much each piece obeys the wing), and its cupped end turns about itself in the wind
    function ribbons(act) {
        const R = S.ribbon, st = {}, D = new Q4(), P = new V3(), bp = new V3(), bq = new Q4(), wq = new Q4(), nT = S.tail.length;
        const pts0 = S.tail.map((n) => rig.get(`${n}_L`).b.clone()); pts0.push(new V3(...S.tailEnd));
        const len = pts0.slice(1).map((p, i) => p.distanceTo(pts0[i]) * U);
        act.tail = new Float32Array(act.n * tails.length * nT * 4); act.tailN = nT + 1;
        tails.forEach((tl, ti) => {
            const j = wings.find((q) => q.base === S.tail[0] && q.side === tl.side), m = (p) => new V3(tl.k * p.x, p.y, p.z);
            const dir = pts0.slice(1).map((p, i) => m(p.clone().sub(pts0[i])).normalize());                // the ribbon's pieces as bound
            const lie = dir.map((d, i) => d.clone().lerp(dir[0], R.stretch ?? 0.55).normalize());          // (in the air it stretches out: half its bound curl)
            const way = new Float64Array(act.n * 3), turnQ = new Float64Array(act.n * 4), rows = [];
            for (let q = 0; q < act.n; q++) {
                const t = act.t0 + q / HZ, r = place(act, t, bp, bq);
                flight(r.u, r.force, r.sail, r.turn / F.steer.turn, tl.k, st, (F.landing.raise ?? 0) * r.reach);
                const s2 = act.start && t - act.t0 < F.jump.wings ? blend(restState(act.t0, tl.side), st, smooth((t - act.t0) / F.jump.wings)) : st;
                wingJoint(j, s2, D, P);
                wq.copy(bq).multiply(D); P.sub(body.b).multiplyScalar(U).applyQuaternion(bq).add(bp);
                way.set([P.x, P.y, P.z], q * 3); turnQ.set([wq.x, wq.y, wq.z, wq.w], q * 4); rows.push([r.phase, r.force, r.sail, 1 - smooth(Math.hypot(r.speed, r.rise) / 0.55)]);
            }
            const w0 = new Q4().fromArray(turnQ, 0), back = lie[0].clone().applyQuaternion(w0);
            // (the way without its corners: it comes in along the ribbon as it hung, and every place is the mean of a fortieth of a second round it)
            const raw = way.slice(), M = 6, seen = (q, c) => q >= 0 ? raw[Math.min(q, act.n - 1) * 3 + c] : raw[c] - [back.x, back.y, back.z][c] * q / HZ * 0.5 / life;
            for (let q = 0; q < act.n; q++) for (let c = 0; c < 3; c++) { let v = 0, g = 0; for (let i = -M; i <= M; i++) { const e = 1 + Math.cos(Math.PI * i / (M + 1)); v += e * seen(q + i, c); g += e; } way[q * 3 + c] = v / g; }
            const a = new V3(), b = new V3(), c = new V3(), d = new V3(), inv = new Q4(), before = new Q4(), whole = new Q4(), own = new Q4(), tw = new Q4();
            for (let q = 0; q < act.n; q++) {
                const t = act.t0 + q / HZ, [phase, force, sail, slow] = rows[q];
                wq.fromArray(turnQ, q * 4); inv.copy(wq).invert(); before.identity();
                let k = q; a.fromArray(way, q * 3); c.copy(a);                                       // c: where on its way the last piece ended
                for (let i = 0; i < nT; i++) {
                    let left = len[i]; b.copy(c);
                    while (left > 0) {                                                               // go back along the way by the piece's length
                        if (k <= 0) { b.addScaledVector(back, left); break; }
                        d.fromArray(way, (k - 1) * 3); const g = b.distanceTo(d);
                        if (g > left) { b.lerp(d, left / g); left = 0; } else { b.copy(d); left -= g; k--; }
                    }
                    d.copy(b).sub(c); if (d.lengthSq() < 1e-12) d.copy(back); d.normalize(); c.copy(b);
                    d.applyQuaternion(inv).lerp(lie[i], mix(R.hold[i], 0.90, slow)).normalize();        // seen from the wing, the vein's own way mixed in; hardly moving, the ribbon hangs as it is made
                    whole.setFromUnitVectors(dir[i], d);
                    const e = (i + 1) / nT, spin = R.spin * RAD * e * (0.68 * Math.sin(TAU * (phase - 0.10 * (i + 1)) + tl.k * 0.7) * Math.min(1, 0.35 + 0.65 * force) * (1 - 0.75 * sail) + 0.32 * waver(t * 2.1 + ti * 7 - 0.12 * i, seed + 21));       // (one slow twist from the root to the end: no piece turns against its neighbour)
                    whole.premultiply(tw.setFromAxisAngle(d, spin * tl.k));
                    own.copy(before).invert().multiply(whole);
                    if (i === nT - 1) own.slerp(before.identity(), 1 - (R.last ?? 1));                   // (the cupped end is stiff: it follows the ribbon only part of the way, or it folds over like a dog's ear)
                    before.copy(whole);
                    act.tail.set([own.x, own.y, own.z, own.w], (q * tails.length + ti) * nT * 4 + i * 4);
                }
            }
        });
    }

    // ================================================================================================ AT REST
    // what the acts of a sit ask for at a moment: how far the wings are open, the tongue, a foot lifted, a trembling
    function doing(act, t) {
        const s = t - act.t0, o = { open: REST.idle?.open ?? 0, tongue: 0, dip: 0, probe: 0, clean: null, tremble: 0, trembleHz: 0, turnHead: 0, set: false };
        for (const d of act.do) {
            const from = d.at ?? 0;
            if (d.open) { o.open = keys(d.open.map(([a, b]) => [a + from, b]), s); o.set = true; }
            if (d.sip) { const [a, b] = Array.isArray(d.sip) ? d.sip : [from, from + d.sip]; const out = smooth((s - a) / 0.9) * (1 - smooth((s - b) / 0.6)); if (out > 0) { o.tongue = out; o.sip = { s: s - a, len: b - a }; o.dip = smooth((s - a - 0.45) / 0.8) * (1 - smooth((s - b + 0.15) / 0.5)); o.probe = o.dip * smooth((s - a - 1.0) / 0.4); } }
            if (d.clean) { const T = (d.strokes ?? 2) * REST.clean.stroke + (REST.clean.raise ?? 0.42) + 0.48, k = s - from; if (k > 0 && k < T) o.clean = { side: d.clean, k, T, strokes: d.strokes ?? 2 }; }
            if (d.warm) { const T = d.warm, k = s - from; if (k > 0) { o.warm = smooth(k / 0.9); o.tremble = soft5((k - 0.35) / (0.6 * T)) * (1 - soft5((k - T + 0.30) / 0.32)); } }
        }
        return o;
    }
    // how it stands on its legs at a moment of a sit, against the perch: breathing, small shifts of weight, opening the wings leans it a little, the crouch before it leaves, the sinking in after it has landed
    function posture(act, t) {
        const d = doing(act, t), s = t - act.t0, A = REST.landed, in_ = act.after ? soft5(s / 0.55) : 1, breathe = Math.sin(TAU * 0.55 * t + 1.0) * in_;
        const go = act.before ? soft5((s - (act.t1 - act.t0 - 0.24)) / 0.22) : 0, sink = act.after ? Math.exp(-s / 0.13) * Math.sin(TAU * s / 0.30) * A.sink : 0;
        const nod = in_ * (0.8 * waver(t * 0.43, seed + 42) + 1.4 * (d.open - 0.5)) + go * REST.crouchNod + d.dip * (REST.sipNod ?? -5) - sink * 3;
        return { d, s, x: in_ * 0.10 * waver(t * 0.41, seed + 44), y: -0.05 * breathe + in_ * 0.10 * waver(t * 0.5, seed + 41) - go * REST.crouch - d.dip * (REST.sipLow ?? 0) - sink, z: in_ * 0.12 * waver(t * 0.47, seed + 45), nod, sway: in_ * 0.7 * waver(t * 0.37, seed + 43),
            abd: (REST.abdomen ?? 0) * (1 - soft5(d.open * 2 + (d.warm ?? 0)) * 0.7) * (act.after ? soft5(s / 1.4) : 1) + 1.0 * breathe + in_ * 1.5 * waver(t * 0.3, seed + 46), ant: in_ * (1.8 * waver(t * 1.3, seed + 47) + 5 * Math.max(0, waver(t * 0.8, seed + 48) - 0.55)), head: -nod * 0.5 };
    }
    // the wings' state while it sits (both sides alike unless the record's own flat rest says otherwise)
    function restState(t, side) {
        const act = lines.find((a) => a.kind === 'sit' && t >= a.t0 - 1e-6 && t <= a.t1 + 1e-6) || lines[0];
        const d = doing(act, t), W = REST.warm, k = side === 'L' ? 1 : -1;
        let o = d.open + 0.012 * waver(t * 0.7, seed + 31) + 0.006 * waver(t * 2.9, seed + 32 + k);
        const st = still(o, side);
        if (d.warm && W) {
            const q = blend(st, { ...st, ...W.state }, d.warm), a = d.tremble * W.swing, ph = TAU * (W.hz * (t - act.t0) + 0.9 * (d.tremble) * (t - act.t0));
            q.lift += a * Math.sin(ph); q.lag += -a * W.lag * Math.cos(ph); q.bend += -a * 0.35 * Math.cos(ph - 0.5); return q;
        }
        return st;
    }

    // ================================================================================================ ONE MOMENT
    const out = { p: new V3(), q: new Q4() };
    function pose(t) {
        const act = lines.find((a) => t < a.t1) || lines[lines.length - 1];
        if (!act) return null;
        rig.clear();
        const now = { act: act.kind };
        let L, R, abd = 0, ant = 0, headNod = 0, air = 0, tongue = 0, dip = 0, probe = 0, sip = null, clean = null, r = null;
        const Pw = out.p, Qw = out.q;
        if (act.kind === 'fly') {
            r = place(act, t, Pw, Qw);
            const since = t - act.t0, tn = r.turn / F.steer.turn, up = (F.landing.raise ?? 0) * r.reach;
            L = flight(r.u, r.force, r.sail, tn, 1, {}, up); R = flight(r.u, r.force, r.sail, tn, -1, {}, up);
            if (act.start && since < F.jump.wings) { const k = smooth(since / F.jump.wings); L = blend(restState(act.t0, 'L'), L, k); R = blend(restState(act.t0, 'R'), R, k); }
            abd = mix(F.abdomen.level, F.abdomen.sail, r.sail) + r.on * (series(F.beat.abdomen, r.u) - F.beat.abdomen[0]);
            headNod = -F.headHold * r.on * (series(F.beat.nod, r.u) - F.beat.nod[0]) - 0.25 * (r.nod - F.nod.level);
            ant = 0.5 * r.on * Math.sin(TAU * (r.u - 0.2)); now.row = r; air = 1;
            if (act.start && since < 0.16) { const q = posture(act.from, act.t0), k = soft5(since / 0.16); abd = mix(q.abd, abd, k); ant = mix(q.ant, ant, k); headNod = mix(q.head, headNod, k); air = k; }
        } else {
            const q = posture(act, t), d = q.d, fr = act.fr, s = q.s;
            const off = va.copy(body.b).sub(rig.root.b).multiplyScalar(U);
            Pw.copy(off).applyQuaternion(fr.q).add(fr.p); Qw.copy(fr.q);
            L = restState(t, 'L'); R = restState(t, 'R');
            // just landed: the wings finish their beat and come to rest, the body sinks into its legs and swings out
            if (act.after) {
                const a = act.after, A = REST.landed, e = a.rows.subarray((a.n - 1) * NC), u0 = e[COL.phase] - Math.floor(e[COL.phase]), k = soft5(s / A.time), w = A.fade * 1.25;
                const u = u0 + e[COL.hz] * A.slow * w * 1.2533 * bell(s / w * Math.SQRT1_2), f = e[COL.force] * Math.exp(-0.5 * (s / w) ** 2);
                const up = mix(F.landing.raise ?? 0, A.raise, smooth(s / 0.25));
                L = blend(flight(u - Math.floor(u), f, 0, 0, 1, {}, up), L, k); R = blend(flight(u - Math.floor(u), f, 0, 0, -1, {}, up), R, k);
            }
            Pw.add(vb.set(q.x, q.y, q.z).multiplyScalar(U).applyQuaternion(fr.q));
            Qw.multiply(qa.setFromAxisAngle(XA, -q.nod * RAD)).multiply(qb.setFromAxisAngle(ZA, q.sway * RAD));
            abd = q.abd; ant = q.ant; headNod = q.head;
            if (act.after && s < 0.30) { const e = act.after, k = soft5(s / 0.30), z = row(e, e.t1); abd = mix(mix(F.abdomen.level, F.abdomen.sail, z.sail), abd, k); headNod = mix(-0.25 * (z.nod - F.nod.level), headNod, k); air = 1 - k; }
            tongue = d.tongue; dip = d.dip; probe = d.probe; sip = d.sip; clean = d.clean;
        }
        // ---- the root carries the whole animal; the body joint stands in it as bound
        const root = rig.root, off = va.copy(body.b).sub(root.b).multiplyScalar(U).applyQuaternion(Qw);
        root.bone.quaternion.copy(Qw); root.bone.position.copy(Pw).sub(off);
        // ---- wings
        for (const j of wings) {
            const st = j.side === 'L' ? L: R, q = new Q4(), p = new V3();
            wingJoint(j, st, q, p);
            if (S.tail?.length && j.base === S.tail[0] && !(act.kind === 'fly')) { rig.set(j.n, q, p); continue; }
            rig.set(j.n, q, p);
            if (j.hinge) rig.set(j.hinge, q.clone());
        }
        if (tails.length) ribbonPose(act, t);
        // ---- abdomen (against the wings, its shares along the rings), head, feelers
        rec.abdomen.joints.forEach((n, i) => rig.turn(n, new Q4().setFromAxisAngle(XA, -abd * rec.abdomen.share[i] * RAD)));
        rig.turn('head', new Q4().setFromAxisAngle(XA, -clamp(headNod, -14, 14) * RAD));
        for (const [s, k] of [['L', 1], ['R', -1]]) rig.turn(`${rec.feeler.joint}_${s}`, new Q4().setFromAxisAngle(YA, k * (rec.feeler.apart + air * rec.feeler.airApart + 0.6 * ant * k) * RAD).multiply(qa.setFromAxisAngle(XA, -(ant + air * rec.feeler.airUp) * RAD)));
        // ---- the tongue: a spring that uncoils from the root on; its tip goes into the cups of the flower that is really there, one after the other; where there is nothing to drink from it only feels about
        const inv = new Q4().copy(Qw).invert(), toBody = (w) => w.clone().sub(Pw).applyQuaternion(inv).divideScalar(U).add(body.b);
        if (rec.tongue && tongue > 0) {
            const T = rec.tongue, n = T.joints.length, C = sip && act.kind === 'sit' ? cupsOf(act) : [], at = C.length ? sipAt(C, sip, t) : null;
            let hit = null;
            if (at) {
                const c = toBody(at.p), H = rig.get('head').b, qh = qa.setFromAxisAngle(YA, 0.22 * at.w * Math.atan2(c.x - H.x, c.z - H.z)).multiply(qb.copy(rig.get('head').own)).clone();
                rig.turn('head', qh);                                                        // (the head turns a little with it)
                hit = reachWith(c.sub(TG.mouth.clone().sub(H).applyQuaternion(qh).add(H)).applyQuaternion(qh.clone().invert())); hit.w = at.w; now.tip = at;
            }
            T.joints.forEach((nm, i) => {
                const k = clamp(tongue * T.out * 1.6 - 0.6 * i / n, 0, 1), feel = i > n * 0.5 ? probe * 14 / n * (2.2 * waver(t * 1.9, seed + 61) + 1.2 * waver(t * 4.3, seed + 62)) : 0;
                const free = feel + (T.bow ? T.bow[i] * k + (i ? 0: T.lift * k * (1 - dip) + 3 * probe * waver(t * 0.9, seed + 63)) : i ? 0: T.dip * dip);      // (out of the mouth forward, the knee, then down; before it dips it is held higher)
                const q = new Q4().setFromAxisAngle(XA, (T.curl[i] * k + (hit ? mix(free, hit.bow[i], hit.w) : free)) * RAD);
                rig.turn(nm, hit && !i ? new Q4().setFromAxisAngle(YA, hit.yaw * hit.w).multiply(q) : q);
            });
        }
        // ---- legs: on their places, or drawn up; a foot lets go when the leg is stretched, and reaches for the perch before it lands
        now.feet = [];
        legs.forEach((l, i) => {
            const hang = new V3(...l.air), kn = new V3(...l.airKnee), since = t - act.t0;
            if (r) { hang.y += 0.35 * r.on * Math.sin(TAU * (r.u - 0.35)); hang.z -= 0.15 * clamp(r.speed, 0, 3); }
            let foot = hang, up = new V3(0, 1, 0), w = 0, hold = null;
            const on = (h) => { hold = h; return toBody(h.p); };
            if (act.kind === 'sit') {
                foot = on(act.feet[i]); w = 1;
                if (clean && l.leg === REST.clean.leg && l.side === clean.side) { cleaning(l, clean, foot, hold.n.clone().applyQuaternion(inv), t); return; }
            } else {
                const f0 = act.free?.[i], t1 = act.touch?.[i];
                if (f0 && since < f0.t) { foot = on(act.feet0[i]); w = 1; }
                else if (f0 && since < f0.t + F.tuck * 1.6) { const e = since - f0.t; hold = act.feet0[i]; w = 1 - soft5(e / (F.tuck * 1.6)); foot = f0.p.clone().addScaledVector(f0.v, 0.006 * (1 - Math.exp(-e / 0.006))).lerp(hang, 1 - w); }
                if (t1 != null && since >= t1) { foot = on(act.feet1[i]); w = 1; }
                else if (t1 != null && since > t1 - 0.36) { const a = soft5((since - t1 + 0.36) / 0.22), b = soft5((since - t1 + 0.12) / 0.12); foot = hang.clone().lerp(new V3(...l.reach), a); if (b > 0) foot.lerp(on(act.feet1[i]), b); w = Math.max(b, 0.5 * a); hold = act.feet1[i]; }
            }
            if (hold) up.lerp(hold.n.clone().applyQuaternion(inv), w).normalize();
            let way = null;
            if (l.airWay || (hold?.way && w > 0)) {                                          // (airWay, in the record's leg: which way the drawn up foot points in the air)
                way = foot.clone().sub(l.hip); way.addScaledVector(up, -way.dot(up)).normalize();
                if (hold?.way && w > 0) way.lerp(hold.way.clone().applyQuaternion(inv), w);
                if (l.airWay) way = new V3(...l.airWay).lerp(way, w);
            }
            l.solve(foot, up, kn.lerp(l.kd, w), rig, way, l.flank ? mix(-l.flank, l.flank, w) : null);
            now.feet.push(w);
        });
        // ---- the folded fore legs of a brush-footed butterfly stay folded
        // (legs were solved in the body's bind axes: everything hangs under the root, which carries the turn)
        rig.write();
        now.p = Pw; now.q = Qw; now.L = L; now.R = R;
        return now;
    }

    // cleaning a feeler: the leg comes up over it, the feeler is bent down to the side under the foot, and the foot draws along it from near the root toward the tip, lifts and starts again; then back to the very place it left
    function cleaning(l, c, f, n, t) {
        const C = REST.clean, raise = C.raise ?? 0.42, up = soft5(c.k / raise) * (1 - soft5((c.k - c.T + 0.46) / 0.45)), q = clamp((c.k - raise + 0.02) / C.stroke, 0, c.strokes), i = Math.min(Math.floor(q), c.strokes - 1), u = q - i;
        const along = soft5(u / 0.70), back = soft5((u - 0.70) / 0.30), way = along * (1 - back), k = l.k, s = l.side, bow = up * mix(0.72, 1, way);
        const was = (nm) => new Q4().copy(rig.get(nm).own ?? new Q4()).slerp(new Q4(), up);                       // (what head and feeler were doing gives way softly: replaced at once they jumped by a degree)
        const qh = new Q4().setFromAxisAngle(XA, C.nod * up * RAD).multiply(new Q4().setFromAxisAngle(ZA, -k * C.tilt * up * RAD)).multiply(was('head'));
        const q0 = new Q4().setFromAxisAngle(YA, k * C.aside * bow * RAD).multiply(new Q4().setFromAxisAngle(XA, C.down * bow * RAD)).multiply(was(`${rec.feeler.joint}_${s}`)), q1 = new Q4().setFromAxisAngle(XA, C.curl * up * (0.25 + 0.75 * way) * RAD);
        rig.turn('head', qh); rig.turn(`${rec.feeler.joint}_${s}`, q0); rig.turn(`${rec.feeler.next}_${s}`, q1);
        // where the feeler lies now: its root on the turned head, its two bends, its tip
        const H = rig.get('head').b, [b0, b1, b2] = [rec.feeler.joint, rec.feeler.next, rec.feeler.last].map((nm) => rig.get(`${nm}_${s}`).b), tip = new V3(k * rec.feeler.tip[0], rec.feeler.tip[1], rec.feeler.tip[2]);
        const p0 = b0.clone().sub(H).applyQuaternion(qh).add(H), d0 = qh.clone().multiply(q0), p1 = b1.clone().sub(b0).applyQuaternion(d0).add(p0), d1 = d0.clone().multiply(q1), p2 = b2.clone().sub(b1).applyQuaternion(d1).add(p1), p3 = tip.sub(b2).applyQuaternion(d1).add(p2);
        const L = [p0.distanceTo(p1), p1.distanceTo(p2), p2.distanceTo(p3)], all = L[0] + L[1] + L[2];
        let e = mix(C.reach[0], C.reach[1], way) * all; const P = [p0, p1, p2, p3], at = new V3();
        for (let z = 0; z < 3; z++) { if (e <= L[z] || z === 2) { at.copy(P[z]).lerp(P[z + 1], Math.min(1, e / L[z])); break; } e -= L[z]; }
        at.add(new V3(0.20 * k, 0.28 + 1.3 * Math.sin(Math.PI * back) * up, 0.05));
        const foot = f.clone().lerp(at, up); foot.y += 1.8 * Math.sin(Math.PI * clamp(up, 0, 1)) * (1 - up); foot.x += k * (C.round ?? 1.5) * Math.sin(Math.PI * clamp(up, 0, 1)); foot.z += (C.ahead ?? 0) * Math.sin(Math.PI * clamp(up, 0, 1));      // (raise: how long the leg takes to get there, s; round, ahead: how far out and forward it goes round the hip, mm: straight past it the knee turns over in a flash)
        l.solve(foot, n.clone().lerp(new V3(0.55 * k, 0.75, 0.1), up).normalize(), l.kd.clone().lerp(new V3(C.knee[0] * k, C.knee[1], C.knee[2]), up), rig, null, l.flank ?? null);
    }

    function ribbonPose(act, t) {
        // at rest [[bend, twist], ...] a side; the wings lifted, the tails hang free of the ground and lose it
        const at = act.kind === 'sit' ? act : act.from?.kind === 'sit' ? act.from : null, now_ = at ? doing(at, act.kind === 'sit' ? t : act.t0) : null, open = now_ ? clamp(now_.open * 2 + (now_.warm ?? 0) * 1.4, 0, 1) : 0;
        const restQ = (i, k) => { const j = rig.get(`${S.tail[i]}_L`), f = REST.tail?.[k > 0 ? 'L' : 'R']?.[i] || [0, 0], z = 1 - open, q = new Q4().setFromAxisAngle(ZA, f[0] * z * RAD).multiply(new Q4().setFromAxisAngle(XA, f[1] * z * RAD)); const w = j.qB.clone().multiply(q).multiply(j.qB.clone().invert()); return k < 0 ? new Q4(w.x, -w.y, -w.z, w.w) : w; };
        const fly = act.kind === 'fly' ? act : act.after, s = act.kind === 'fly' ? t : fly ? fly.t1 - 1e-4 : 0, w = act.kind === 'fly' ? (act.start ? smooth((t - act.t0) / 0.10) : 1) : fly ? 1 - smooth((t - act.t0) / 0.9) : 0;
        tails.forEach((tl, ti) => {
            for (let i = 0; i < S.tail.length; i++) {
                const q0 = restQ(i, tl.k);
                if (fly && w > 0) {
                    const f = clamp((s - fly.t0) * HZ, 0, fly.n - 1.0001), a = Math.floor(f), o = (x) => new Q4().fromArray(fly.tail, (x * tails.length + ti) * (fly.tailN - 1) * 4 + i * 4);
                    q0.slerp(o(a).slerp(o(a + 1), f - a), w);
                }
                const j = rig.get(tl.names[i]);
                if (i === 0) { if (j.whole) j.whole.multiply(q0); } else rig.turn(tl.names[i], q0);
            }
        });
    }

    const api = {
        rig, legs, lines, record: rec,
        programme(list) { lines.length = 0; end = 0; last = null; for (const a of list) { if (a.sit != null) addSit(a); else addFly(a); } for (let i = 0; i < lines.length - 1; i++) if (lines[i].kind === 'sit' && lines[i + 1].kind === 'fly') lines[i].before = lines[i + 1]; return api; },
        get length() { return end; },
        update(t) { clock = t; return pose(t); },
        // live: from now on
        cut() { while (lines.length && lines[lines.length - 1].t0 > clock) lines.pop(); const a = lines[lines.length - 1]; if (a && a.kind === 'sit') { a.t1 = clock; end = clock; } last = a || null; if (last?.kind === 'fly') end = last.t1; },
        fly(places, o = {}) { api.cut(); if (o.land === undefined && last?.fr?.src) o = { ...o, land: 'same' }; const a = addFly({ fly: places, ...o }); const b = lines[lines.length - 2]; if (b?.kind === 'sit') b.before = a; if (o.land) addSit({ sit: 1e6 }); return a.t1; },
        sit(seconds = 1e6, o = {}) { return addSit({ sit: seconds, ...o }); },
        do(d) { const a = lines.find((q) => q.kind === 'sit' && clock < q.t1); if (a) a.do.push({ ...d, at: clock - a.t0 + (d.at ?? 0) }); },
        // where it is at a moment, without posing anything: the mean way (its bobbing left out), scene units; for cameras and for whoever wants to follow it
        where(t, o = new V3()) {
            const act = lines.find((a) => t < a.t1) || lines[lines.length - 1];
            if (act.kind === 'fly') { const r = row(act, t); return o.set(r.x, r.y, r.z).divideScalar(life); }
            return o.copy(body.b).sub(rig.root.b).multiplyScalar(U).applyQuaternion(act.fr.q).add(act.fr.p);
        },
        // the wings alone at a moment of a flight, nothing posed: for every wing joint the matrix that carries a bound point (file metres) to its place in the scene: call(name, Matrix4). For whoever needs many moments
        // of one picture (wing_blur.js: a small moth's wings go through half a beat while the shutter is open)
        wingsAt(t, call) {
            const act = lines.find((a) => t < a.t1) || lines[lines.length - 1];
            if (act?.kind !== 'fly') return false;
            const up = (r) => (F.landing.raise ?? 0) * (r.reach ?? 0);
            const P = new V3(), Q = new Q4(), r = place(act, clamp(t, act.t0, act.t1 - 1e-5), P, Q), tn = r.turn / F.steer.turn, L = flight(r.u, r.force, r.sail, tn, 1, {}, up(r)), R = flight(r.u, r.force, r.sail, tn, -1, {}, up(r)), q = new Q4(), p = new V3(), M = new THREE.Matrix4(), one = new V3(1, 1, 1);
            for (const j of wings) {
                wingJoint(j, j.side === 'L' ? L: R, q, p);
                const jt = rig.get(j.n), D = Q.clone().multiply(q);
                p.sub(body.b).multiplyScalar(U).applyQuaternion(Q).add(P).sub(jt.b.clone().multiplyScalar(U).applyQuaternion(D));
                call(j.n, M.compose(p, D, one)); if (j.hinge) call(j.hinge, M);
            }
            return r;
        },
        state: (t) => pose(t),
        wingState: (u, f = 1, sail = 0, turn = 0) => flight(u, f, sail, turn, 1, {}),
    };
    return api;
}
