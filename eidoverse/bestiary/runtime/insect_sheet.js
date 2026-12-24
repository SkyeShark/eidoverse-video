// insect_sheet.js: THE WINGS OF AN INSECT IN THE AIR AS ONE BENT SHEET. For any creature whose record of flight (extras.bestiary.motion.fly) has a `sheet` block: its wings carry a NET of joints,
// a stiff front row, a soft back row hanging on it, and the hind wing's own row; insect_flight.js asks this file to lay the net on the sheet.
//
// THE SHEET (at): fore and hind wing of a side are hooked together and move as one skin. For a moment of the beat (ph 0 .. 1; 0: farthest forward, a half: farthest back) it says where every place of it is:
//   * it swings to and fro in a plane (`amp` degrees wide), the outer part a little LATER than the root;
//   * it TURNS OVER at both ends, quickly and a little before the turn, so that the front edge always leads and the lower face pushes down both ways; nearer the tip it lies flatter;
//   * its hind half is SOFT: the air pushes it hollow on the way, and where the sheet turns over it stays behind: for a moment fore and hind wing stand in a V;
//   * the hind wing hangs with its front edge in the fore wing's hind edge and gives way still more.
// Every number is a smooth function of the moment: nothing here remembers anything.
const THREE = globalThis.THREE;
const V3 = THREE.Vector3, Q = THREE.Quaternion, M4 = THREE.Matrix4;
const RAD = Math.PI / 180, TAU = Math.PI * 2;
const S = (x) => { const u = Math.min(1, Math.max(0, x)); return u * u * (3 - 2 * u); };
const v3 = (a) => new V3(a[0], a[1], a[2]);
const basis = (a, c) => new M4().makeBasis(a, c, new V3().crossVectors(a, c));

export const BEAT = {
    amp: 88, mid: -14,                     // how far to and fro (degrees), where the middle of it lies against straight out (forward +: from a little ahead of the shoulder to far back beside the abdomen)
    lift: [1.0, 4.5, 0.0],                 // out of the plane (degrees): always, twice a beat, that one's phase (beats)
    attack: [52, 38],                      // the sheet against its way in the middle of a stroke (degrees): at the root, at the tip
    snap: 2.4, early: 0.045,               // how quickly it turns over; how long before the end of the stroke (beats)
    late: 0.034, tip: 0.012,               // the tip comes so much later than the root; and turns over so much earlier (beats)
    hollow: [15, 26], flap: [12, 50],      // the soft half, and the hind wing against it: pushed by the air, left behind in the turn (degrees)
    after: [0.030, 0.085],                 // they follow so much later (beats): the V of fore and hind wing stands just AFTER each end of the stroke, for about a quarter of a beat
    arch: 5.0,                             // the tip gives way upward under the load (degrees)
};

export function sheetWings({ R, bones, rest, restW, bodyW }) {
    const H = R.sheet, B = { ...BEAT, ...(H.beat || {}) }, U = H.mm, W0 = R.wings[0];
    const span = v3(R.span).normalize(), chord = v3(R.chord).normalize(), root = v3(R.root), hroot = v3(H.hind_root), hspan = v3(H.hind_span).normalize(), hchord = v3(H.hind_chord).normalize();
    const mirror = (v) => new V3(-v.x, v.y, v.z), L = R.length / U, len = H.front.length;
    const inv0 = { L: basis(span, chord).invert(), R: basis(mirror(span), mirror(chord)).multiply(new M4().makeScale(1, 1, 1)).invert() };
    const invH = { L: basis(hspan, hchord).invert(), R: basis(mirror(hspan), mirror(hchord)).invert() };
    const lerp = (X, Y, x) => { let i = 0; while (i < X.length - 2 && x > X[i + 1]) i++; const f = Math.min(1, Math.max(0, (x - X[i]) / (X[i + 1] - X[i]))); return Y[i] + (Y[i + 1] - Y[i]) * f; };
    const foldAt = (u) => lerp(H.back, H.fold, u);

    // ---- the plane she beats in, in the body's own directions (x her left, y up, z ahead), for the left side; the right one is its mirror
    const out = new V3(1, 0, 0), fore = new V3(), top = new V3();
    const plane = (deg) => { const b = deg * RAD; fore.set(0, -Math.sin(b), Math.cos(b)); top.set(0, Math.cos(b), Math.sin(b)); };
    plane(R.plane);
    /** the sheet at the moment ph, u mm out from the hinge: its line outward (sp), its breadth toward the hind edge in the stiff half (ch), in the soft half (cb), in the hind wing (cw). k: how wide she beats (0: spread out, still) */
    const at = (ph, u, k = 1, o = {}) => {
        const r = Math.min(1.05, u / L), a = TAU * (ph - B.late * r * r), c = Math.cos(a);
        const load = 0.5 - 0.5 * Math.cos(2 * a);                                          // (0 at the ends of the stroke, 1 in its middle)
        const phi = (B.mid + (o.mid || 0) + 0.5 * B.amp * k * (o.wide || 1) * c) * RAD;
        const up = ((B.lift[0] + B.lift[1] * Math.cos(2 * (a - TAU * B.lift[2]))) * k + B.arch * k * load * r * r + (o.high || 0)) * RAD;
        const sp = out.clone().multiplyScalar(Math.cos(phi)).addScaledVector(fore, Math.sin(phi)).multiplyScalar(Math.cos(up)).addScaledVector(top, Math.sin(up)).normalize();
        const along = out.clone().multiplyScalar(-Math.sin(phi)).addScaledVector(fore, Math.cos(phi));      // the way it goes while phi grows
        const e = TAU * (ph + B.early + B.tip * r), sn = Math.sin(e), th = Math.tanh(B.snap), flip = Math.tanh(B.snap * sn) / th;
        const K = S(k * 1.6), open = 90 - (B.attack[0] + (B.attack[1] - B.attack[0]) * r);
        const g = -(90 - 8) * (1 - K) + open * flip * K;                                   // (while she only spreads them they lie flat, the hind edge behind)
        // the soft half: hollow under the air, left behind in the turn
        const q = K * Math.min(1, 0.35 + 0.9 * r), v = Math.sin(TAU * (ph - B.after[0])), air = v * Math.abs(v);
        const behind = (late) => { const f = TAU * (ph + B.early + B.tip * r - late), cs = Math.cosh(B.snap * Math.sin(f)); return Math.cos(f) / (cs * cs); };      // (a bell round each turning over: +1 at the front end, -1 at the back)
        const gb = g + q * (B.hollow[0] * air - B.hollow[1] * behind(B.after[0])), gw = gb + K * (B.flap[0] * air - B.flap[1] * behind(B.after[1]));
        const dir = (d) => { const x = along.clone().multiplyScalar(Math.sin(d * RAD)).addScaledVector(top, -Math.cos(d * RAD)); return x.addScaledVector(sp, -x.dot(sp)).normalize(); };
        return { sp, ch: dir(g), cb: dir(gb), cw: dir(gw), g, gb, gw, phi };
    };
    /** where the place (u, v) of the fore wing is (v 0: the line through the hinge, + toward the hind edge), from the hinge, metres of the file: the net's own way of carrying it */
    const place = (ph, u, v, k = 1, o = {}, out_ = new V3()) => {
        out_.set(0, 0, 0);
        let i = 0;
        for (; i < len - 1 && u > H.front[i + 1]; i++) out_.addScaledVector(at(ph, H.front[i], k, o).sp, H.front[i + 1] - H.front[i]);
        const f = at(ph, H.front[i], k, o), w = foldAt(u);
        out_.addScaledVector(f.sp, u - H.front[i]).addScaledVector(f.ch, Math.min(v, w)).addScaledVector(i ? f.cb : f.ch, Math.max(0, v - w));
        return out_.multiplyScalar(U);
    };

    // ---- laying the net on it. A joint's turn is asked in the body's own directions; its number is what is left when the turn of the joint it hangs on is taken away
    const bodyInv = bodyW.clone().invert(), m0 = new M4(), q0 = new Q();
    const turn = (side, a, c, inv) => new Q().setFromRotationMatrix(m0.multiplyMatrices(basis(a, c), inv[side]));
    const lay = (name, side, T, up, open) => {                                              // T: this joint's turn, up: the one of the joint above it (none: the body's, which does not turn)
        const b = bones.get(`${name}_${side}`), r = b && rest.get(b.name);
        if (!b) return;
        const pw = restW.get(b.parent.name), own = restW.get(b.name);
        // local = (up x parent's rest)^-1 x T x own rest
        q0.copy(up || ID).multiply(pw).invert().multiply(T).multiply(own);
        b.quaternion.copy(r.q).slerp(q0, open);
    };
    const ID = new Q();
    const pose = (ph, k, open, o = {}) => {
        if (o.plane != null) plane(o.plane);
        for (const side of ['L', 'R']) {
            const M = side === 'L' ? (v) => v : mirror, os = { mid: o.mid, high: o.high, wide: side === 'L' ? o.left : o.right };
            const T = [];
            H.front.forEach((u, i) => {
                const f = at(ph, u + (i ? 0 : 0.6), k, os);
                T[i] = turn(side, M(f.sp), M(f.ch), inv0);
                lay(W0.joints[i], side, T[i], i ? T[i - 1] : null, open);
                const j = H.back.indexOf(u);
                if (j >= 0) lay(H.back_joints[j], side, turn(side, M(f.sp), M(f.cb), inv0), T[i], open);
            });
            // the hind wing: from its own hinge to the place where the fore wing's hind edge holds it; turned about that line by what the soft half and it itself give way
            const hu = H.hook.u, p = place(ph, hu, lerp(H.edges.u, H.edges.hind, hu), k, os).add(root), f = at(ph, hu, k, os);
            const n = new V3().crossVectors(f.sp, f.cb);
            const w = p.addScaledVector(n, -H.hook.under * U).sub(hroot), D = w.length(), e = Math.asin(Math.min(0.9, H.hook.edge * U / D));
            w.divideScalar(D);
            const c1 = f.cw.clone().addScaledVector(w, -f.cw.dot(w)).normalize();
            const hs = w.clone().multiplyScalar(Math.cos(e)).addScaledVector(c1, Math.sin(e)), hc = c1.clone().multiplyScalar(Math.cos(e)).addScaledVector(w, -Math.sin(e));
            let up = null;
            H.hind.forEach((u, i) => {
                // (its outer pieces follow a little later: by as much as the sheet beside them does)
                const g = i ? at(ph - B.late * 0.5 * i, hu, k, os) : f, d = (g.gw - f.gw) * RAD * 0.35 * i;
                const X = turn(side, M(hs), M(hc.clone().applyAxisAngle(hs, 0).multiplyScalar(Math.cos(d)).addScaledVector(new V3().crossVectors(hs, hc), Math.sin(d))), invH);
                lay(W0.hind[i], side, X, up, open);
                up = X;
            });
        }
    };
    return { at, place, pose, plane, beat: B, fore, top, length: L };
}
