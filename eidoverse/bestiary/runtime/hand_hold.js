// hand_hold.js: HOW A PERSON'S HAND CLOSES ON SOMETHING, living hand or cyborg hand alike.
//
// Grips are DATA (an object of your own, no file comes with the kit yet): each is solved once against the real shape of the real thing (pads on the surface, nothing inside, nothing floating) for one kind of hand:
//     grips.things[thing][<sex>_<flesh | braided>] = { words, open, order, thing: { L: 16 numbers, R: 16 numbers }: where the thing lies in that hand's own frame (rows, metres), tense }     grips.shapes[fist | pinch | flat | point][..] = words
// WORDS are degrees at a hand's own joints, the same for every hand:  index | middle | ring | pinky: [spread toward the thumb, knuckle, middle joint, end joint],  thumb: [toward the index, forward over the palm, about itself,
// knuckle, end joint]. They are laid on the person's NORMALIZED bones before the kit's own drivers run, so limits, the seat of the fingers and the palm's cup stay the kit's, and a cyborg hand follows as it follows any clip.
//
//     const H = handHold(person, axes);                      person: { vrm, controller }; axes: the arm file's extras.bestiary.follow of that side, or { L, R }
//     H.words('R', grips.shapes.flat.F_flesh, 1);            a hand shape, blended over what the clip gives (0..1)
//     H.grip('L', grips.things.mug.F_braided, k);            k: 0 open round the thing, 1 closed on it; every joint in its own time (order), or the little finger first and the thumb last
//     H.arm('L', { hand: Matrix4 (world), elbow: Vector3 toward which the elbow points, weight });     two bones to a hand's place
//     H.carry('L', thing, grips.things.mug.F_braided);       the thing rides in the hand from now on;  H.drop('L', parent)
const THREE = globalThis.THREE;
const DEG = Math.PI / 180;
export const FINGERS = ['index', 'middle', 'ring', 'pinky', 'thumb'];
const VRM = { index: 'Index', middle: 'Middle', ring: 'Ring', pinky: 'Little' }, SEG = ['Proximal', 'Intermediate', 'Distal'], TSEG = ['Metacarpal', 'Proximal', 'Distal'];
export const boneOf = (side, f, k) => (side === 'L' ? 'left' : 'right') + (f === 'thumb' ? 'Thumb' + TSEG[k] : VRM[f] + SEG[k]);
const vec = (a) => new THREE.Vector3(a[0], a[1], a[2]);

export function handTurns(ax) {
    // ax: the pins' axes of one side (an arm file's follow record). -> turns(words, out): each joint's turn from the T rest, as [fifteen quaternions] in the order FINGERS x three joints
    const F = FINGERS.slice(0, 4).map((f) => ({ s: vec(ax.fingers[f].spread), h: ax.fingers[f].bend.map(vec) }));
    const T = { c: vec(ax.thumb.close), f: vec(ax.thumb.fore), t: vec(ax.thumb.turn), h: ax.thumb.bend.map(vec) }, q = new THREE.Quaternion();
    return (w, out = Array.from({ length: 15 }, () => new THREE.Quaternion())) => {
        F.forEach((d, i) => {
            const a = w[FINGERS[i]] ?? [0, 0, 0, 0];
            out[3 * i].setFromAxisAngle(d.s, a[0] * DEG).multiply(q.setFromAxisAngle(d.h[0], a[1] * DEG));
            out[3 * i + 1].setFromAxisAngle(d.h[1], a[2] * DEG);
            out[3 * i + 2].setFromAxisAngle(d.h[2], a[3] * DEG);
        });
        const a = w.thumb ?? [0, 0, 0, 0, 0];
        out[12].setFromAxisAngle(T.c, a[0] * DEG).multiply(q.setFromAxisAngle(T.f, a[1] * DEG)).multiply(q.setFromAxisAngle(T.t, a[2] * DEG));
        out[13].setFromAxisAngle(T.h[0], a[3] * DEG);
        out[14].setFromAxisAngle(T.h[1], a[4] * DEG);
        return out;
    };
}

const ease = (x) => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); }, ease5 = (x) => { x = Math.min(1, Math.max(0, x)); return x * x * x * (x * (6 * x - 15) + 10); };
export function closing(grip, k, out = {}) {
    // k 0..1 from `open` to `words`: the little finger first, the others after it, the thumb last (a hand that closes on a thing), every joint without a jump in speed.
    // grip.order: { all | <finger>: [[begin, end] of every joint, as shares of the closing] }: the way that was looked for on this very thing, so that no finger goes through it
    const start = { pinky: 0.0, ring: 0.06, middle: 0.12, index: 0.20, thumb: 0.30 }, A = grip.open ?? grip.words, B = grip.words, O = grip.order;
    for (const f of FINGERS) {
        const x = ease((k - start[f]) / (1 - 0.30)), a = A[f] ?? B[f], b = B[f], o = O && (O[f] ?? O.all);
        out[f] = b.map((v, i) => { if (!o) return a[i] + (v - a[i]) * x; const [s, e] = o[Math.min(i, o.length - 1)]; return a[i] + (v - a[i]) * ease5((k - s) / (e - s)); });
    }
    return out;
}

export function handHold(person, axes) {
    const vrm = person.vrm, hum = vrm.humanoid, AX = axes.L || axes.R ? axes : { [axes.side]: axes };
    const S = {}, V = THREE.Vector3, Q = THREE.Quaternion, M = THREE.Matrix4;
    for (const side of ['L', 'R']) {
        const ax = AX[side];
        if (!ax) continue;
        const s = side === 'L' ? 'left' : 'right', nb = (n) => hum.getNormalizedBoneNode(s + n);
        S[side] = { side, turns: handTurns(ax), q: Array.from({ length: 15 }, () => new Q()), joints: FINGERS.flatMap((f) => [0, 1, 2].map((k) => hum.getNormalizedBoneNode(boneOf(side, f, k)))), words: null, w: 0,
            up: nb('UpperArm'), low: nb('LowerArm'), hand: nb('Hand'), shoulder: nb('Shoulder'), arm: null, raw: hum.getRawBoneNode(s + 'Hand') };
    }
    // THE ARM: two bones to a hand's place. The normalized rig's bones lie along x at the T rest (left +x, right -x), every rest frame along the world's axes
    const P = new V(), W = new V(), E = new V(), X = new V(), Y = new V(), Z = new V(), T = new V(), m = new M(), pq = new Q(), a = new V(), b = new V();
    function reach(s) {
        const A = s.arm, w = A.weight ?? 1;
        if (!(w > 0)) return;
        s.up.parent.updateWorldMatrix(true, false);
        s.up.updateWorldMatrix(false, true);
        s.up.getWorldPosition(P);
        s.low.getWorldPosition(a); s.hand.getWorldPosition(b);
        const l1 = a.distanceTo(P), l2 = b.distanceTo(a), sg = s.side === 'L' ? 1 : -1;
        W.setFromMatrixPosition(A.hand);
        T.subVectors(W, P);
        const d = Math.min(Math.max(T.length(), Math.abs(l1 - l2) + 1e-4), (l1 + l2) * 0.9995);
        T.normalize();
        E.copy(A.elbow).addScaledVector(T, -A.elbow.dot(T)).normalize();                      // which way the elbow points, square to the line shoulder to wrist
        const c = (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), si = Math.sqrt(Math.max(0, 1 - c * c));
        const frame = (dir, out) => {                                                         // x along the bone, y the hinge's own axis (at the T rest an elbow bends forward about the upright)
            X.copy(dir).multiplyScalar(sg);
            Z.copy(T).cross(E).normalize();                                                   // the plane's normal
            Y.copy(Z).multiplyScalar(sg);
            Y.addScaledVector(X, -Y.dot(X)).normalize();
            Z.crossVectors(X, Y);
            return out.setFromRotationMatrix(m.makeBasis(X, Y, Z));
        };
        const up = a.copy(T).multiplyScalar(c).addScaledVector(E, si).clone();
        const lo = b.copy(T).multiplyScalar(d).addScaledVector(up, -l1).normalize().clone();
        // (the whole reach first, then each joint its own share of the way: blended one by one, the hand would make up for a forearm that is only half there, and the wrist would bend to its stop on the way)
        const nodes = [s.up, s.low, s.hand], was = w < 1 ? nodes.map((n) => n.quaternion.clone()) : null;
        const set = (n, q) => { n.parent.getWorldQuaternion(pq).invert(); n.quaternion.copy(pq.multiply(q)); n.updateWorldMatrix(false, true); };
        set(s.up, frame(up, new Q()));
        set(s.low, frame(lo, new Q()));
        set(s.hand, new Q().setFromRotationMatrix(A.hand));
        if (was) { nodes.forEach((n, i) => n.quaternion.copy(was[i].slerp(n.quaternion, w))); s.up.updateWorldMatrix(false, true); }
    }
    const api = {
        sides: S,
        words(side, w, weight = 1) { S[side].words = w; S[side].w = weight; return api; },
        grip(side, g, k = 1, weight = 1) { return api.words(side, closing(g, k), weight); },
        arm(side, A) { S[side].arm = A; return api; },
        // the bones of this frame: after the clip, before the kit's drivers
        apply() {
            for (const s of Object.values(S)) {
                if (s.arm) reach(s);
                if (!s.words || !(s.w > 0)) continue;
                s.turns(s.words, s.q);
                s.joints.forEach((n, i) => { if (!n) return; if (s.w >= 1) n.quaternion.copy(s.q[i]); else n.quaternion.slerp(s.q[i], s.w); });
            }
        },
        // where a thing lies when this hand holds it: a node under the person's own hand joint (the cyborg hand stands on the same joint)
        carry(side, thing, g) {
            const h = S[side].raw;
            h.add(thing);
            thing.matrixAutoUpdate = true;
            m.set(...(g.thing[side] ?? g.thing)).decompose(thing.position, thing.quaternion, thing.scale);
            return thing;
        },
        drop(side, parent) { return (thing) => parent.attach(thing); },
        install(ctrl = person.controller) {
            const prev = ctrl.onPreVrmUpdate;
            ctrl.onPreVrmUpdate = (dt) => { api.apply(); if (prev) prev(dt); };
            return api;
        },
    };
    return api;
}
