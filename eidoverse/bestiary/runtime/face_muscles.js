// face_muscles.js: WHAT A FACE DOES BESIDES THE JAW: a snarl lifts the upper lip off the fangs, draws up the nose and wrinkles its bridge, lowers the brows; a howl draws the lips forward into a round mouth.
// quadruped.js calls it when his table has `face`; joints that are not in his file are left out, so another animal needs only his own rows.
//   rec.face = { snarl: { lip_up: [degrees, aside, up, ahead], nose: [...], ... }, purse: { ... } }      a row a joint, both sides from one (aside: + away from the middle); degrees about the head's side axis (+ the front goes down), metres in the rest frame
//   rec.face.folds = { material: a part of its name, head: [its joint's place at rest], axes: [side, up, ahead as columns of three], wide: metres from fold to fold, high: metres }    THE FOLDS OF A SNARL: ridges across the bridge of the nose and down its sides, square
//              to the way the lip is drawn, in the shading of the skin alone (no map, no triangle); they come and go with the lip
//   rec.face.lift = { hair_throat: [aside, up, ahead], ... }     metres: how far the hair of a stretched throat comes off it in a howl (as much of it as the mouth is pursed): joints of the long hair (rec.wool), which quadruped.js sets last: it asks lifts() there
//   poses.<name> = { snarl: 0..1, purse: 0..1 }; animal.snarl(1) at any time: the stronger of the two counts
const THREE = globalThis.THREE, V3 = THREE.Vector3, Q = THREE.Quaternion, R = Math.PI / 180, X = new V3(1, 0, 0);

// a normal bent by a height (metres), from the picture's own derivatives
const bent = (n, h) => {
    const { dFdx, dFdy, positionView: p, cross, dot, faceDirection } = THREE, X_ = dFdx(p), Y_ = dFdy(p), a = cross(Y_, n), b = cross(n, X_), d = dot(X_, a).mul(faceDirection);
    return d.abs().mul(n).sub(d.sign().mul(dFdx(h).mul(a).add(dFdy(h).mul(b)))).normalize();
};
function dressFolds(group, F, amount) {
    const { attribute, vec3, vec2, float, smoothstep, sin, abs, dot, mx_noise_float: noise, texture, uv, normalMap, normalView, positionView, fwidth } = THREE;
    group.traverse((o) => {
        for (const m of o.isMesh ? [].concat(o.material) : []) {
            if (!m.isNodeMaterial || !m.name?.includes(F.material) || m.userData.folds) continue;
            m.userData.folds = true;
            const p = attribute('position', 'vec3').sub(vec3(...F.head)), ax = F.axes, q = [0, 1, 2].map((i) => dot(p, vec3(ax[0][i], ax[1][i], ax[2][i])).mul(1000)), [x, y, z] = [abs(q[0]), q[1], q[2]];
            // (on top of the bridge they lie across it, down its sides they lean forward; none on the leather, none at the eye, none at the lip's own edge)
            const way = z.negate().mul(0.86).add(y.mul(0.50)).add(x.mul(0.18)).add(noise(vec3(x.mul(0.05), y.mul(0.05), z.mul(0.05))).mul(3.4));
            const u = way.div(F.wide * 1000), s = abs(sin(u.mul(Math.PI))), ridge = s.mul(s.oneMinus().mul(0.6).add(1));
            const on = smoothstep(128, 146, z).mul(smoothstep(212, 194, z)).mul(smoothstep(-20, -9, y)).mul(smoothstep(4, 13, x).mul(0.55).add(0.45)).mul(noise(vec3(z.mul(0.035), y.mul(0.06), 3.0)).mul(0.5).add(0.85));
            const fine = smoothstep(0.55, 0.20, fwidth(u));                                       // (too small to be seen: gone, not a shimmer)
            const h = ridge.mul(on).mul(fine).mul(F.high).mul(amount);
            const own = m.normalNode ?? (m.normalMap ? normalMap(texture(m.normalMap, uv()), vec2(m.normalScale.x, m.normalScale.y)) : normalView);
            m.normalNode = bent(own, h);
            // (the furrows between them lie in their own shade)
            if (m.colorNode) m.colorNode = m.colorNode.mul(float(1).sub(s.oneMinus().pow(3).mul(on).mul(fine).mul(amount).mul(0.42)));
            m.needsUpdate = true;
        }
    });
}

export function faceMuscles(K, J, rec, group = null) {
    const rows = {}, amount = rec.face.folds && group && THREE.uniform ? THREE.uniform(0) : null;
    let dressed = false, pursed = 0;
    for (const [what, row] of Object.entries(rec.face)) if (!['throat', 'folds', 'lift'].includes(what)) rows[what] = Object.entries(row).flatMap(([n, v]) => (K.has(n) ? [[n, v, 0]] : [[n + '_L', v, 1], [n + '_R', v, -1]].filter(([m]) => K.has(m))));
    return {
        // how: { snarl, purse, ... } 0 to 1; Dhead: the head's turn
        move(how, Dhead) {
            pursed = how.purse ?? 0;
            // (at his first picture, when skin and coat have their materials and nothing is compiled yet)
            if (amount) { if (!dressed) { dressed = true; dressFolds(group, rec.face.folds, amount); } amount.value = how.snarl ?? 0; }
            // THE THROAT GOES WITH A LIFTED FACE. rec.face.throat = { joint, share: of the skull's turn upward against the neck, from: degrees from which on, slip: [up, ahead] metres at 80 degrees }
            const T = rec.face.throat;
            if (T && K.has(T.joint)) {
                const up = K.list[J(T.joint).parent].D, q = up.clone().invert().multiply(Dhead), a = -2 * Math.atan2(q.x, Math.abs(q.w)) * Math.sign(q.w || 1) / R - (T.from ?? 8), w = a <= 0 ? 0 : a * a / (a + 14);
                K.set(T.joint, up.clone().multiply(new Q().setFromAxisAngle(X, -(T.share ?? 0.5) * w * R)), w ? new V3(0, (T.slip?.[0] ?? 0) * w / 80, (T.slip?.[1] ?? 0) * w / 80).applyQuaternion(up) : null);
            }
            for (const [what, w] of Object.entries(how)) {
                if (!(w > 1e-3) || !rows[what]) continue;
                for (const [n, [deg, x, y, z], s] of rows[what]) {
                    const j = J(n), pa = K.list[j.parent].D, v = new V3(x * (s || 1), y, z).multiplyScalar(w).applyQuaternion(pa), D = (j.own || pa).clone().multiply(new Q().setFromAxisAngle(X, deg * R * w));
                    K.set(n, D, j.shift ? j.shift.clone().add(v) : v);
                }
            }
        },
        // where a joint of the long hair goes besides its swing (s: that one's own shift, D: its parent's turn); null: nowhere
        lifts(n, s, D) {
            const r = rec.face.lift?.[n];
            return r && pursed > 1e-3 ? (s ? s.clone() : new V3()).add(new V3(r[0], r[1], r[2]).multiplyScalar(pursed)).applyQuaternion(D) : null;
        },
    };
}
