// insect_flight.js: HOW AN INSECT WITH TWO PAIRS OF CLEAR WINGS FLIES: bees, wasps, flies. Any creature whose glb carries extras.bestiary.motion.fly (the bee's
// has it) gets it by itself; everything else is left alone.
//
//   c.fly(alt); c.land();                 wings open, beat, the feet leave the ground, she climbs to alt metres over her place; land(): back down, the wings beat out and fold
//   c.flight.path((t) => ({ p: [x, y, z], yaw }))    she flies along a line of the host's: p = her middle, in the frame of the creature's group; her attitude comes out of the line itself
//                                         (nose down into speed, up into a stop, banked into a turn); null: she hovers
//   c.flight.rate = 0.02;                 the wings' clock: 1 = life (230 strokes a second), 0.02 = a high-speed film. c.update(t) stays pure in t for one rate
//   c.flight.air                          0 on the ground .. 1 flying
//
// THE STROKE. The two wings of a side are hooked together and move as one sheet. The tip runs a flat eight: `sweep` degrees to and fro in a plane that lies nearly level while the body hangs under
// it; at both ends the sheet flips, so its FRONT EDGE ALWAYS LEADS and its lower face pushes down on the way forth and on the way back. A wing is a thin springy sheet: its outer part comes a
// twelfth of a beat later and twists further, which bends it both ways (never a board on a hinge).
//
// WHAT THE EYE SEES AT LIFE'S SPEED is no wing: 230 strokes a second are four to eight strokes in one picture. So above some twenty visible strokes a second the wings themselves fade to ghosts and a
// BLUR takes their place: sixteen moments of the stroke at once, as opaque at every spot as a wing is there on the average (denser at the two turning points, where it lingers), with a sheen of its own.
//
// The body: the abdomen hangs back and follows late, the hind legs hang plumb, the middle and the fore ones are folded against breast and chin; feelers forward. Nothing is posed by hand in between: every
// number is a smooth function of the time and of the path.
import { sheetWings } from './insect_sheet.js';          // wings that carry a net of joints: one bent sheet
import { sheetBlur } from './insect_blur.js';            //         and what is seen of it at life's speed
import { attachWay } from './insect_way.js';             //         her way through the air as a programme: hover, dart, round a flower, land, sit, walk, comb, leave
const THREE = globalThis.THREE;
const V3 = THREE.Vector3, Q = THREE.Quaternion, M4 = THREE.Matrix4;
const RAD = Math.PI / 180, TAU = Math.PI * 2;
const S = (x) => { const u = Math.min(1, Math.max(0, x)); return u * u * (3 - 2 * u); };
const v3 = (a) => new V3(a[0], a[1], a[2]);

export function attachInsectFlight(api, { record, bones, group } = {}) {
    if (!record || !bones) return null;
    const R = { hz: 230, ghost: 0.20, sweep: 94, middle: 6, plane: 50, attack: 46, hover: 24, cruise: 12, hind_out: 10.6, late: 0.030, twist: 7, snap: 2.6, droop: -0.20, gravity: 4.2, open: 0.16, spin: 0.14, fold: 0.34, ...record };
    // (each may be left out) late, twist: how much later and further turned the outer half of a wing comes; snap: how quickly it flips; droop: how far the abdomen hangs under the breast's line (radians);
    // flat: [[joint without its side, degrees left, right], ...] wings that lie folded along a crease: turned back flat about the joint's own x while they are open; hang, loose: the table of the legs in the air (below);
    // veil: { at, colour, strength, chord }: what is seen of coloured wings at life's speed, from the root to the tip
    const root = bones.get('root'), body = bones.get('body') || root;
    if (!root || !bones.get(`${R.wings?.[0]?.joints?.[0]}_L`)) return null;
    const P = root.parent;
    // ---- the rest: every joint's own turn and place, and its turn in the frame the glb was made in (P)
    const rest = new Map(), restW = new Map();
    const walk = (b, q) => {
        const w = q.clone().multiply(b.quaternion);
        rest.set(b.name, { q: b.quaternion.clone(), p: b.position.clone() });
        restW.set(b.name, w);
        for (const c of b.children) if (c.isBone) walk(c, w);
    };
    // (the pose of the moment is the walk's: read the bind instead)
    const skinned = [];
    group.traverse((o) => { if (o.isSkinnedMesh && !skinned.some((s) => s.skeleton === o.skeleton)) skinned.push(o); });
    const bind = new Map();
    for (const s of skinned) s.skeleton.bones.forEach((b, i) => { if (!bind.has(b)) bind.set(b, s.skeleton.boneInverses[i].clone().invert()); });
    const keep = new Map([...bones.values()].map((b) => [b, [b.position.clone(), b.quaternion.clone()]]));
    for (const [b, m] of bind) {                                                 // local = parent's bind^-1 x own bind
        const l = (bind.get(b.parent) ? bind.get(b.parent).clone().invert() : new M4()).multiply(m);
        l.decompose(b.position, b.quaternion, new V3());
    }
    walk(root, new Q());
    for (const [b, [p, q]] of keep) { b.position.copy(p); b.quaternion.copy(q); }
    const where = (n) => { const m = bind.get(bones.get(n)); return m ? new V3().setFromMatrixPosition(m) : null; };
    const centre = v3(R.centre), rootP = where('root') || new V3(), bodyW = restW.get(body.name) || new Q();
    const span = v3(R.span).normalize(), chord = v3(R.chord).normalize(), up = v3(R.up).normalize();
    const mirror = (v) => new V3(-v.x, v.y, v.z);

    // ---- the stroke, in the body's own directions (x her left, y up, z forward), for the left side; the right one is its mirror
    const beta = (R.plane) * RAD;                                               // the stroke plane leans back over the body by this much: level while she hangs at it
    const fore = new V3(0, -Math.sin(beta), Math.cos(beta)).normalize();            // forward within the plane
    const top = new V3(0, Math.cos(beta), Math.sin(beta)).normalize();              // the plane's upper side
    const out = new V3(1, 0, 0);
    /** the sheet at the beat's phase (0 .. 1), how wide it beats (0 .. 1): its three directions */
    let high0 = 0;                                                               // degrees the stroke is raised just now: record.over while she stands, nothing in the air
    const sheet = (ph, k, late = 0, more = 0) => {
        const a = TAU * (ph - late), c = Math.cos(a), s = Math.sin(a);
        const phi = (R.middle + 0.5 * R.sweep * k * c) * RAD;
        const lift = 5.0 * RAD * Math.cos(2 * a) * k + high0 * RAD;                              // the flat eight: a little up at both ends
        const sp = out.clone().multiplyScalar(Math.cos(phi)).addScaledVector(fore, Math.sin(phi)).multiplyScalar(Math.cos(lift)).addScaledVector(top, Math.sin(lift)).normalize();
        const along = out.clone().multiplyScalar(-Math.sin(phi)).addScaledVector(fore, Math.cos(phi));      // the way it goes while phi grows
        // the flip: from -attack to +attack within a third of the beat round each turning point, a little ahead of it
        const flip = Math.tanh(R.snap * Math.sin(a + 0.30)) / Math.tanh(R.snap);
        // (while she opens or folds them they do not beat yet, k = 0: the blade then lies FLAT, its hind edge behind; on edge, as at a stroke's turning point, it dipped through the ground like a paddle)
        const K = S(k * 1.6), g = -(90 - 8) * RAD * (1 - K) + (90 - R.attack + more) * RAD * flip * K;
        // the chord runs from the front edge to the hind edge: against the way it goes, and down
        const ch = along.clone().multiplyScalar(Math.sin(g)).addScaledVector(top, -Math.cos(g)).addScaledVector(sp, 0);
        ch.addScaledVector(sp, -ch.dot(sp)).normalize();
        return { sp, ch, s };
    };
    const basis = (a, c) => new M4().makeBasis(a, c, new V3().crossVectors(a, c).normalize());
    const rest0 = { L: basis(span, chord), R: basis(mirror(span), mirror(chord)) };
    const invRest = { L: rest0.L.clone().invert(), R: rest0.R.clone().invert() };
    // hook: { at: [along, across] the point near the fore wing's hind edge where they hold each other, edge: how far before its own axis the hind wing's front edge lies, under: how far beneath the fore wing's skin }, hind_span, hind_chord: its own lie at rest
    const HK = R.hook && where(`${R.wings[0].hind?.[0]}_L`) ? { root: v3(R.root), hinge: where(`${R.wings[0].hind[0]}_L`), L: basis(v3(R.hind_span).normalize(), v3(R.hind_chord).normalize()).invert(), R: basis(mirror(v3(R.hind_span).normalize()), mirror(v3(R.hind_chord).normalize())).invert() } : null;
    const hooked = (h) => {
        const w = HK.root.clone().addScaledVector(h.sp, R.hook.at[0]).addScaledVector(h.ch, R.hook.at[1]).addScaledVector(new V3().crossVectors(h.sp, h.ch), -(R.hook.under || 0)).sub(HK.hinge), D = w.length(), e = Math.asin(Math.min(0.9, R.hook.edge / D));
        w.divideScalar(D);
        const n = new V3().crossVectors(h.sp, h.ch), back = h.ch.clone().addScaledVector(w, -h.ch.dot(w)).addScaledVector(n, 0).normalize();      // (its plane: through the hook, its width along the fore wing's)
        return { sp: w.clone().multiplyScalar(Math.cos(e)).addScaledVector(back, Math.sin(e)), ch: back.clone().multiplyScalar(Math.cos(e)).addScaledVector(w, -Math.sin(e)) };
    };
    const m0 = new M4(), q0 = new Q(), q1 = new Q(), q2 = new Q(), t0 = new V3(), t1 = new V3();
    const bodyInv = bodyW.clone().invert();
    /** the turn, in the body joint's frame, that carries the rest wing into the directions a (span) and c (chord) */
    const turnTo = (side, a, c, inv = invRest) => {
        q0.setFromRotationMatrix(m0.multiplyMatrices(basis(a, c), inv[side]));
        return q0.clone().premultiply(bodyInv).multiply(bodyW);
    };
    const wingJ = R.wings[0];
    const SH = R.sheet && bones.get(`${R.sheet.back_joints?.[0]}_L`) ? sheetWings({ R, bones, rest, restW, bodyW }) : null;      //
    const poseWings = (ph, k, open, o) => {
        if (SH) return SH.pose(ph, k, open, o);
        // open 0: folded as the glb has them; 1: beating. k: how wide the beat is
        for (const side of ['L', 'R']) {
            const M = side === 'L' ? (v) => v : mirror;
            const h = sheet(ph, k);
            const T = turnTo(side, M(h.sp), M(h.ch));
            const lead = new V3().crossVectors(h.sp, h.ch).normalize();
            // the hind wing: the same sheet, swung out in its own plane until its front edge lies on the fore wing's hind edge
            const hs = h.sp.clone().applyAxisAngle(lead, R.hind_out * RAD), hc = h.ch.clone().applyAxisAngle(lead, R.hind_out * RAD);
            const hk = HK && hooked(h), TH = hk ? turnTo(side, M(hk.sp), M(hk.ch), HK) : turnTo(side, M(hs), M(hc));
            for (const [list, turn] of [[wingJ.joints, T], [wingJ.hind || [], TH]]) {
                const b = bones.get(`${list[0]}_${side}`), r = b && rest.get(b.name);
                if (!b) continue;
                b.quaternion.slerp(q1.copy(turn).multiply(r.q), open);          // (from where the wing is now: folded, or in the middle of a flick)
                if (R.over && open < 1) b.quaternion.premultiply(q1.setFromAxisAngle(t0.set(1, 0, 0), R.over * 5.2 * open * (1 - open) * RAD).premultiply(bodyInv).multiply(bodyW));      // (opening and folding they go up and over her high hind knees)
                const give = turn === TH && HK ? 0.4 : 1;                      // (a hooked hind wing gives less: the fore one holds it)
                // the outer joints: later and twisted further (a turn about the wing's own line and a bend across it)
                for (let i = 1; i < list.length; i++) {
                    const j = bones.get(`${list[i]}_${side}`), rj = j && rest.get(j.name);
                    if (!j) continue;
                    const l = sheet(ph, k, R.late * i * give, R.twist * i * give), base = sheet(ph, k, R.late * (i - 1) * give, R.twist * (i - 1) * give);
                    const Ta = turnTo(side, M(base.sp), M(base.ch)), Tb = turnTo(side, M(l.sp), M(l.ch));
                    // (what the outer part turns more than the part it hangs on, brought into its parent's own frame)
                    const pw = q2.copy(restW.get(j.parent.name));
                    const parentNow = Ta.clone().premultiply(bodyW).multiply(bodyInv);
                    const more = Tb.clone().premultiply(bodyW).multiply(bodyInv).multiply(parentNow.clone().invert());      // in the body's directions
                    const inParent = parentNow.clone().multiply(pw).invert().multiply(more).multiply(parentNow.clone().multiply(pw));
                    j.quaternion.copy(rj.q).slerp(inParent.multiply(rj.q), open * 0.9);
                }
            }
        }
    };

    const flatten = (open) => { for (const [n, l, r] of R.flat || []) for (const [side, d] of [['L', l], ['R', r]]) { const b = bones.get(`${n}_${side}`), q = b && rest.get(b.name); if (b) b.quaternion.slerp(q1.setFromAxisAngle(t0.set(1, 0, 0), d * RAD).premultiply(q.q), open); } };

    // ---- the legs in the air: where every limb points (the left side, the body's directions), smoothed in by the air. As a bee holds them in flight: the fore knee folded behind the eye and
    // the foot curled under the chin, the middle knee drawn up on the side of the breast, its shin folded forward; only the hind pair hangs: thigh straight back, shin down and a little forward, foot trailing
    const HANG = R.hang || {
        f: { femur: [0.62, 0.62, 0.30], tibia: [-0.45, -0.78, 0.40], tarsus_1: [-0.35, -0.30, -0.88], tarsus_2: [-0.15, -0.55, -0.80], tarsus_3: [-0.10, -0.70, -0.68], tarsus_4: [-0.08, -0.80, -0.55], tarsus_5: [-0.05, -0.90, -0.30] },
        m: { femur: [0.46, 0.50, -0.73], tibia: [-0.24, -0.62, 0.75], tarsus_1: [-0.35, -0.85, 0.38], tarsus_2: [-0.12, -0.95, 0.05], tarsus_3: [-0.06, -0.92, -0.25], tarsus_4: [-0.05, -0.85, -0.45], tarsus_5: [-0.05, -0.80, -0.60] },
        h: { femur: [0.25, -0.42, -0.87], tibia: [-0.02, -0.95, 0.28], tarsus_1: [-0.04, -0.99, 0.12], tarsus_2: [0.00, -0.98, -0.12], tarsus_3: [0.00, -0.93, -0.34], tarsus_4: [0.00, -0.86, -0.50], tarsus_5: [0.00, -0.78, -0.62] },
    };
    const LOOSE = R.loose || { f: 0.25, m: 0.35, h: 1.0 };                                  // how freely each pair swings: folded legs are held
    const dirOf = new Map();                                                    // each joint's own line at rest: toward its child
    for (const [n, b] of bones) {
        const c = b.children.find((x) => x.isBone && !/^socket|^ik/.test(x.name)), a = where(n), z = c && where(c.name);
        if (a && z && a.distanceTo(z) > 1e-6) dirOf.set(n, z.sub(a).normalize());
    }
    let dash = 0;                                                                // how fast she goes, 0 .. 1: legs stream after record.trail
    let still = 0, stretch = 0;                                                  // 0 .. 1: legs still hanging after the start (record.loosely), stretched for the flower (record.reach)
    const own = (k, side, i) => { const v = Math.sin(((k === 'f' ? 1 : k === 'm' ? 2 : 3) * 7.3 + (side === 'L' ? 0 : 3.1) + i * 1.9 + (R.one ?? 0) * 5.7)) * 43758.5; return 2 * (v - Math.floor(v)) - 1; };      // (no two legs, and no two bees, hold quite the same way)
    const poseLegs = (air, sway, swing, tilt = 0) => {                          // tilt: how far her body is tipped up: the hind pair hangs plumb all the same
        if (air <= 0) return;
        const share = typeof air === 'function' ? air : () => air;
        for (const k of ['f', 'm', 'h']) for (const side of ['L', 'R']) {
            const loose_ = share(k);
            if (loose_ <= 0) continue;
            if (SH) for (const j of ['coxa', 'trochanter']) { const b = bones.get(`${j}_${k}_${side}`); b?.quaternion.slerp(rest.get(b.name).q, loose_); }      // (the hip too comes from where the walk had turned it: left there, the whole leg jumped when the foot let go)
            const M = side === 'L' ? (v) => v : mirror;
            let parentTurn = new Q();                                               // how far the joint above has turned, in the body's directions
            for (const j of ['femur', 'tibia', 'tarsus_1', 'tarsus_2', 'tarsus_3', 'tarsus_4', 'tarsus_5', 'claw']) {
                const n = `${j}_${k}_${side}`, b = bones.get(n), d0 = dirOf.get(n) || dirOf.get(b?.parent?.name);
                if (!b || !d0 || !HANG[k][j]) continue;
                const far = ({ femur: 0.25, tibia: 0.6, tarsus_1: 0.85 }[j] ?? 1.0) * LOOSE[k];
                const dir = R.trail?.[k]?.[j] ? v3(HANG[k][j]).lerp(v3(R.trail[k][j]), dash) : v3(HANG[k][j]);
                if (still > 0 && R.loosely?.[k]?.[j]) dir.lerp(v3(R.loosely[k][j]), still);
                if (stretch > 0 && R.reach?.[k]?.[j]) dir.lerp(v3(R.reach[k][j]), stretch);
                if (SH) dir.x += 0.09 * own(k, side, 0), dir.y += 0.07 * own(k, side, 1), dir.z += 0.09 * own(k, side, 2);
                const to = M(dir).add(t1.copy(swing).multiplyScalar(far * (1 - 0.7 * stretch))).normalize();
                to.applyAxisAngle(t0.set(1, 0, 0), sway(k, side) * far + (k === 'h' ? tilt * (j === 'femur' ? 0.3 : 1.25) : 0));
                const turn = new Q().setFromUnitVectors(d0, to);                      // the whole turn of this joint in the body's directions
                const pw = restW.get(b.parent.name), rj = rest.get(n);
                // local = (parentTurn x parent's rest)^-1 x turn x own rest
                const want = parentTurn.clone().multiply(pw).invert().multiply(turn).multiply(restW.get(n));
                b.quaternion.slerp(want, loose_);
                parentTurn = turn;
            }
        }
    };

    // ---- the blur: what is seen of the wings at life's speed. Sixteen moments of the real stroke, evenly in TIME, each a thin smoke-brown blade with soft edges: so it is dense where the wing lingers (the two
    // turning points), thin where it rushes, and right from every side (level sheets, the first form of this, shrank to a dark line when seen from beside her: a third feeler)
    let fans = null, veil = null, wings = [];                                    // (veil: the blur of a wing that is a sheet, insect_blur.js)
    group.traverse((o) => { if (o.isMesh && (o.userData.bestiaryWing || /wing/.test(o.material?.name || ''))) wings.push(o); });
    const makeFans = () => {
        const L = R.length, NG = R.veil?.samples ?? 16, NU = 6, E = [[-0.05, 0], [0.10, 1.35], [0.45, 0.85], [0.85, 0.75], [1.06, 0]], pos = [], nor = [], tint = [], idx = [];
        const VL = R.veil || { at: [0, 1], colour: [[0.115, 0.078, 0.045], [0.115, 0.078, 0.045]] }, hue = [], hueAt = (u) => { let i = 0; while (i < VL.at.length - 2 && u > VL.at[i + 1]) i++; const f = Math.min(1, Math.max(0, (u - VL.at[i]) / (VL.at[i + 1] - VL.at[i]))); return VL.colour[i].map((c, q) => c + (VL.colour[i + 1][q] - c) * f); };
        const chordAt = (u) => (VL.chord ?? 0.34) * Math.pow(Math.sin(Math.PI * Math.min(1, 0.10 + 0.87 * u)), 0.62);        // both wings' breadth over the length, as a share of it
        for (const side of [1, -1]) for (let q = 0; q < NG; q++) {
            const h = sheet((q + 0.5) / NG, 1), n = new V3().crossVectors(h.sp, h.ch).normalize(), v0 = pos.length / 3;
            for (let j = 0; j <= NU; j++) for (const [e, w] of E) {
                const u = 0.04 + 0.97 * j / NU, p = h.sp.clone().multiplyScalar(u * L).addScaledVector(h.ch, e * chordAt(u) * L);
                pos.push(p.x * side, p.y, p.z);
                nor.push(n.x * side, n.y, n.z);
                hue.push(...hueAt(u));
                tint.push((R.veil ? 1.2 / NG * (VL.strength ?? 1) : 0.100) * w * S((1.01 - u) / 0.12) * S((u - 0.02) / 0.16));
            }
            for (let j = 0; j < NU; j++) for (let i = 0; i < E.length - 1; i++) { const a = v0 + j * E.length + i; idx.push(a, a + 1, a + E.length + 1, a, a + E.length + 1, a + E.length); }
        }
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
        g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
        g.setAttribute('veil', new THREE.Float32BufferAttribute(tint, 1));
        g.setAttribute('hue', new THREE.Float32BufferAttribute(hue, 3));
        g.setIndex(idx);
        const m = new THREE.MeshStandardNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, roughness: 0.42, metalness: 0 });
        const W = THREE.uniform(0);
        m.colorNode = THREE.attribute('hue', 'vec3');
        m.opacityNode = THREE.attribute('veil', 'float').mul(W).clamp(0.0, 1.0);
    // the blur of a dyed wing glows with the lamp behind it, as the wing does: light from either side, most of it straight on toward the eye
        if (R.veil) {
            const base = m.setupLightingModel.bind(m), T = THREE.TSL || THREE;
            m.setupLightingModel = (builder) => {
                const model = base(builder);
                model.direct = ({ lightDirection: L, lightColor, reflectedLight }) => {
                    const dl = THREE.normalView.dot(L).abs(), toward = THREE.positionViewDirection.negate().dot(L).clamp(0.0, 1.0);
                    reflectedLight.directDiffuse.addAssign(lightColor.mul(T.diffuseColor.rgb).mul(1.0 / Math.PI).mul(dl.mul(0.45).add(0.18).add(toward.pow(4.0).mul(0.70))));
                };
                return model;
            };
        }
        const mesh = new THREE.Mesh(g, m);
        mesh.name = 'insect_flight_fans';
        mesh.castShadow = false;
        mesh.frustumCulled = false;
        mesh.renderOrder = 3;
        // on the body's joint: the wings' root there, the body's directions
        const inv = bodyInv.clone(), bp = where(body.name);
        const hold = new THREE.Group();
        hold.quaternion.copy(inv);
        hold.position.copy(v3([0, R.root[1], R.root[2]]).sub(bp).applyQuaternion(inv));
        hold.add(mesh);
        body.add(hold);
        // (each side's fan starts at its own root)
        const x0 = Math.abs(R.root[0]), a = g.attributes.position;
        for (let i = 0; i < a.count; i++) a.setX(i, a.getX(i) + (i < a.count / 2 ? x0 : -x0));
        fans = { mesh, W };
    };

    // ---- in the air: when, how high, along what
    const cmds = [];                                                            // { t, alt, from, dur }: a schedule, so that the pose is a function of the time alone
    const OPEN = R.open, SPIN = R.spin, FOLD = R.fold;
    let line = null, lineT0 = 0, now = 0;
    const ctl = {
        rate: 1, get air() { return airAt(now); }, get open() { return openAt(now); }, record: R,
        path(fn, from = now) { line = fn; lineT0 = from; return ctl; },
        get fans() { if (SH && !fans) { makeFans(); fans.mesh.visible = false; group.updateMatrixWorld(true); } return fans; },      // (the old blades: a swarm's far bees still wear them, swarm.js)
        get blur() { return veil; },
        sheet: SH,
        over(t) { const q = over(t); return { p: q.p.toArray(), yaw: q.yaw }; },      // where she hovers over her place at the time t: a path that ends in it (path(null) then) comes in without a jerk
    };
    const altAt = (t) => { let a = 0; for (const c of cmds) { if (c.t > t) break; a = c.from + (c.alt - c.from) * S((t - c.t - c.wait) / c.dur); } return a; };
    // 0 on the ground, wings folded; opening before she leaves it; folding after she is down
    const openAt = (t) => {
        let o = 0;
        for (const c of cmds) { if (c.t > t) break; o = c.alt > 0 ? Math.max(o, S((t - c.t) / OPEN)) : 1 - S((t - c.t - c.wait - c.dur - 0.12) / FOLD); }
        return line && t >= lineT0 && !cmds.length ? line(t).open ?? 1 : o;
    };
    const beatAt = (t) => {
        let o = 0;
        for (const c of cmds) { if (c.t > t) break; o = c.alt > 0 ? Math.max(o, S((t - c.t - OPEN * 0.6) / SPIN)) : 1 - S((t - c.t - c.wait - c.dur) / 0.16); }
        return line && t >= lineT0 && !cmds.length ? line(t).beat ?? 1 : o;
    };
    const airAt = (t) => (line && t >= lineT0 ? line(t).air ?? 1 : S(altAt(t) / (0.10 * (R.length / 0.47))));
    api.fly = (alt = 0.6, speed) => {
        const from = altAt(now);
        cmds.push({ t: now, from, alt, wait: from > 0 ? 0 : OPEN + SPIN * 0.7, dur: Math.max(0.55, Math.abs(alt - from) / 0.9) });
        if (speed != null) api.speed?.(speed);
        return api;
    };
    api.land = () => { const from = altAt(now); cmds.push({ t: now, from, alt: 0, wait: 0, dur: Math.max(0.5, from / 0.7) }); return api; };
    const at = (t) => { if (!line || t < lineT0) return over(t); const q = line(t); return { p: q.p.isVector3 ? q.p : v3(q.p), yaw: q.yaw }; };
    const over = (t) => {
        const a = S(altAt(t) / (0.64 * R.length));                                    // (the sway fades out well above the ground: dying in the last two millimetres it threw her over sideways as she touched down)
        // hovering is never still: slow to-and-fro, a hand's breadth of her own size
        const w = R.length;
        return { p: new V3(a * w * (0.10 * Math.sin(1.9 * t) + 0.05 * Math.sin(3.7 * t + 1)), centre.y + altAt(t) + a * w * (0.07 * Math.sin(2.6 * t + 0.6) + 0.03 * Math.sin(5.1 * t)),
            centre.z + a * w * (0.08 * Math.sin(1.5 * t + 2.1))), yaw: a * (0.16 * Math.sin(0.8 * t + 0.4)) };
    };
    const inner = api.update;
    // ================================================================ A BODY WHOSE WINGS ARE A SHEET
    const feelers = ['L', 'R'].map((sd) => [0, 1, 2, 3].map((i) => bones.get(`antenna_${i}_${sd}`)).filter(Boolean)), calmed = ['head', 'abdomen_0', 'abdomen_1', 'abdomen_2', 'mandible_L', 'mandible_R'].map((n) => bones.get(n)).filter(Boolean);
    const invG = new M4(), qG = new Q(), Yv = new V3(0, 1, 0), Zv = new V3(0, 0, 1);
    const standing = (t) => { inner(t); const p = root.position.clone().add(centre.clone().sub(rootP).applyQuaternion(root.quaternion.clone().multiply(rest.get('root').q.clone().invert()))), f = new V3(0, 0, 1).applyQuaternion(root.quaternion.clone().multiply(rest.get('root').q.clone().invert())); return { p, yaw: Math.atan2(f.x, f.z), root: root.position.clone() }; };
    const WAY = SH ? attachWay(api, { ctl, record: R, group, middle: centre, standing }) : null;
    if (WAY) { ctl.programme = (list, o) => { const p = WAY.programme(list, o); line = p.state; lineT0 = -Infinity; cmds.length = 0; return p; }; Object.defineProperty(ctl, 'plan', { get: () => WAY.plan }); }
    // SETTING DOWN AND LEAVING ON HER OWN FEET: while she is near the flower the walk (insect_life.js) is told where her body is and keeps every foot on its hold; the hind feet touch first and leave last. (a file without
    // such a life: the feet come down with her)
    const near = { on: false, m: new M4(), p: new V3(), q: new Q() }, one3 = new V3(1, 1, 1);
    if (SH && api.life?.acts) api.life.acts.push({ t: -Infinity, t1: Infinity, late(T) { if (!near.on) return; T.m.copy(near.m); T.inv.copy(T.m).invert(); T.q.setFromRotationMatrix(T.m); T.qi.copy(T.q).invert(); if (T.D) T.D.hush = Math.max(T.D.hush, near.calm); } });
    const HOLD = { f: [1.8, 4.4], m: [3.4, 7.2], h: [4.2, 8.4], ...(R.hold || {}) };      // mm over the height she stands at: under the first the foot is on its hold, over the second it is in the air
    const lively = (t) => {
        if (WAY.plan && line === WAY.plan.state) WAY.ready(t);
        near.on = false;
        inner(t);
        now = t;
        const lined = line && t >= lineT0, q = lined ? line(t) : null, W = !!q?.world;
        const open = q ? q.open ?? 1 : openAt(t), beat = q ? q.beat ?? 1 : beatAt(t), air = q ? q.air ?? 1 : airAt(t);
        if (open <= 0 && air <= 0) { for (const n of [wingJ.joints[0], (wingJ.hind || [])[0]]) for (const s of ['L', 'R']) bones.get(`${n}_${s}`)?.scale.setScalar(1); veil?.show(0); for (const w of wings) { w.visible = w.castShadow = true; const u = w.material?.userData?.wingUniforms?.there; if (u) u.value = 1; } return; }
        // ---- how she lies in the air comes out of the line itself: its speed, its push, its turns
        const one = W ? group.scale.x : 1, metre = 1000 * R.sheet.mm * one, e = 0.045, A = at(t - e), D = at(t), C = at(t + e);
        const vel = C.p.clone().sub(A.p).multiplyScalar(1 / (2 * e)), acc = C.p.clone().add(A.p).addScaledVector(D.p, -2).multiplyScalar(1 / (e * e));
        const yaw = D.yaw ?? (Math.hypot(vel.x, vel.z) > 0.05 ? Math.atan2(vel.x, vel.z) : 0), L = R.length / 0.47, g = W ? 9.81 * metre : R.gravity * L;      // (a programme is flown in life's own measures; a line of the host's may be slower than life: her tilt is shown as if it were not)
        const f = new V3(Math.sin(yaw), 0, Math.cos(yaw)), r = new V3(Math.cos(yaw), 0, -Math.sin(yaw)), quick = W ? 0.55 * metre : 2.2 * L;
        const speed = vel.dot(f), push = acc.dot(f), side = acc.dot(r);
        const high = q ? air : S((altAt(t) - 0.08 * L) / (0.42 * L)), over_ = q?.over ?? 99, feet = W && api.life?.acts && over_ < 99;
        let pitch = (R.hover + (R.cruise - R.hover) * S(speed / quick)) * RAD - Math.atan2(push, g + Math.max(-0.5 * g, acc.y)) * 0.60 + (q?.tip || 0) * RAD, bank = Math.max(-0.9, Math.min(0.9, Math.atan2(side, g) * 0.85));
        if (q?.pitch != null) pitch = q.pitch * RAD; if (q?.bank != null) bank = q.bank * RAD;
        pitch = Math.max(-0.35, Math.min(1.15, pitch));
        if (!q) { pitch *= high; bank *= high; }
        const qb = new Q().setFromAxisAngle(Yv, yaw).multiply(q0.setFromAxisAngle(t0.set(1, 0, 0), -pitch)).multiply(q1.setFromAxisAngle(Zv, -bank)).clone(), rr = rest.get('root');
        if (air > 0) {
            const p = D.p.clone().sub(centre.clone().sub(rootP).multiplyScalar(one).applyQuaternion(qb));
            if (W) { group.updateMatrix(); invG.copy(group.matrix).invert(); p.applyMatrix4(invG); qG.copy(group.quaternion).invert(); qb.premultiply(qG); }
            root.quaternion.slerp(qb.clone().multiply(rr.q), air);
            root.position.lerp(p, line && q?.air == null ? 1 : air);
            if (!q) root.position.y += (p.y - root.position.y) * (altAt(t) > 0 ? 1 : 0);
            if (feet && over_ < HOLD.h[1]) {                                     // (once more, now with her feet on their holds under the body where it is)
                near.p.copy(root.position); near.q.copy(root.quaternion); near.m.compose(near.p, near.q, one3); near.calm = S(over_ / 2.0); near.on = true; inner(t); near.on = false;
                root.position.copy(near.p); root.quaternion.copy(near.q);
            }
        }
        // ---- what she did with head, feelers and tail on the ground is let go in the air
        for (const b of calmed) b.quaternion.slerp(rest.get(b.name).q, high);
        const lag = Math.atan2(acc.dot(f), g) * 0.40 + 0.07 * Math.sin(2.1 * t) + 0.04 * Math.sin(5.3 * t + 1), late = W ? (at(t).yaw - at(t - 0.035).yaw) : 0;
        for (const [n, k] of [['abdomen_0', 0.45], ['abdomen_1', 0.35], ['abdomen_2', 0.25]]) bones.get(n)?.quaternion.multiply(q0.setFromAxisAngle(Zv, high * k * (lag + R.droop - 0.10 * stretch))).multiply(q1.setFromAxisAngle(Yv, high * k * Math.max(-0.35, Math.min(0.35, 0.7 * late))));
        const h = bones.get('head'), first = W ? Math.max(-0.30, Math.min(0.30, at(t + 0.022).yaw - yaw)) : 0;      // (the head turns before the body does)
        if (h) h.quaternion.multiply(q0.setFromAxisAngle(Yv, -high * first)).multiply(q1.setFromAxisAngle(Zv, high * Math.min(0.17, Math.max(-0.1, pitch * 0.34))));
        // the feelers: a wide V ahead of her, pressed back a little by the wind of her going, never quite still, each for itself
        feelers.forEach((J, i) => { const sg = i ? -1 : 1, wind = S(speed / quick), a = 0.05 * Math.sin(3.1 * t + i * 2.2) + 0.03 * Math.sin(7.7 * t + i), b_ = 0.05 * Math.sin(2.3 * t + i * 1.3);
            J.forEach((b, k) => { b.quaternion.slerp(rest.get(b.name).q, high); const F_ = R.feelers || [[-10, 6], [8, 0], [4, 0], [3, 0]], c = F_[k] || [0, 0]; b.quaternion.multiply(q0.setFromAxisAngle(Zv, high * (c[0] * RAD + (k ? 0.5 : 1) * a + 0.10 * k * wind - (k ? 0.16 : 0.46) * stretch))).multiply(q1.setFromAxisAngle(Yv, high * sg * (c[1] * RAD + (k ? 0 : b_)))); }); });
        // ---- the legs
        dash = S(speed / quick); still = q?.hang || 0; stretch = q?.reach || 0;
        const swing = r.clone().multiplyScalar(-side / g * 0.35).add(new V3(0, 0, -Math.min(0.9, speed / quick) * 0.45 - push / g * 0.35));
        swing.clampLength(0, 0.6);
        const held = (k) => (feet ? S((over_ - HOLD[k][0]) / (HOLD[k][1] - HOLD[k][0])) : high);
        poseLegs(held, (k, s) => 0.06 * Math.sin((k === 'h' ? 5.3 : 6.7) * t + (s === 'L' ? 0 : 2.0) + (k === 'm' ? 1.1 : 0)) + 0.04 * Math.sin(2.1 * t + (s === 'L' ? 1.3 : 0)), swing, pitch);
        // ---- the wings: the plane they beat in stands square to the push she wants, whatever her body does; wider when she climbs, the outer one wider in a turn
        const gathers = R.hz * (ctl.exposure ?? ctl.rate / 60), phase = R.hz * ctl.rate * t, ph = phase - Math.floor(phase);
        const free = q ? air : S(altAt(t) / (0.20 * L)), low = 1 - free, climb = q?.climb || 0;
        const plane = Math.max(20, Math.min(62, (pitch * (q ? 1 : high ? 1 / Math.max(high, 1e-3) : 0) + Math.atan2(push, g) * 0.75) / RAD + 6)) * free + 40 * low;
        const k = beat * (0.62 + 0.38 * free), o = { plane, high: 13 * low, mid: -13 * climb, left: 1 + 0.30 * climb + 0.10 * bank, right: 1 + 0.30 * climb - 0.10 * bank };      // (climbing: 30 to 45 per cent wider)
        SH.pose(ph, k, open, o);
        const blur = S((gathers - 0.05) / 0.05) * beat * S((open - 0.6) / 0.4);
        if (blur > 0 && !veil && ctl.gather !== false) { const page = wings.map((w) => w.material?.userData?.wingPage || (w.material?.thicknessMap && { pack: w.material.thicknessMap })).find(Boolean); veil = sheetBlur({ sheet: SH, record: R, body, bodyW, where, page }); }
        veil?.show(ctl.gather === false ? 0 : blur * (ctl.veil ?? 1.0), ph, gathers, k, { ...o, left: 0.5 * (o.left + o.right) });
        // (the wing itself goes as its blur comes; its front rib is a tube in the body's skin, so when it is gone it is folded into its own joint)
        const seen = blur > 0.97 ? 1e-4 : 1;
        for (const n of [wingJ.joints[0], (wingJ.hind || [])[0]]) for (const s of ['L', 'R']) bones.get(`${n}_${s}`)?.scale.setScalar(seen);
        for (const w of wings) { const u = w.material?.userData?.wingUniforms?.there; if (u) { u.value = 1 - blur; w.visible = true; } else w.visible = blur < 0.98; w.castShadow = blur < 0.5; }
        group.updateMatrixWorld(true);
    };
    api.update = SH ? lively : (t) => {
        inner(t);
        now = t;
        const open = openAt(t), air = airAt(t);
        if (open <= 0 && air <= 0) { for (const n of [wingJ.joints[0], (wingJ.hind || [])[0]]) for (const s of ['L', 'R']) bones.get(`${n}_${s}`)?.scale.setScalar(1); if (fans) fans.W.value = 0; for (const w of wings) { w.visible = w.castShadow = true; const W = w.material?.userData?.wingUniforms?.there; if (W) W.value = 1; } return; }
        const beat = beatAt(t);
        // ---- the line's own first and second differences: speed, push, turn (in the frame she flies in)
        const e = 0.05, A = at(t - e), B = at(t), C = at(t + e);
        const vel = C.p.clone().sub(A.p).multiplyScalar(1 / (2 * e)), acc = C.p.clone().add(A.p).addScaledVector(B.p, -2).multiplyScalar(1 / (e * e));
        const lineYaw = Math.hypot(vel.x, vel.z) > 0.05 ? Math.atan2(vel.x, vel.z) : 0;
        const yaw = B.yaw ?? lineYaw;
        const L = R.length / 0.47, g = R.gravity * L;                                          // (her size's own gravity: how steeply a push tips her)
        const f = new V3(Math.sin(yaw), 0, Math.cos(yaw)), r = new V3(Math.cos(yaw), 0, -Math.sin(yaw));
        const speed = vel.dot(f), push = acc.dot(f), side = acc.dot(r);
        // (how much height there is for hanging legs and a tilted body: nothing in the first millimetre and a half of life, all of it at ten; else feet and tail swept through the ground)
        const high = line && t >= lineT0 ? line(t).air ?? 1 : S((altAt(t) - 0.08 * L) / (0.42 * L));
        const hang = R.hover + (R.cruise - R.hover) * S(speed / (2.2 * L));               // the body hangs steep while she hovers and lies level in a dash
        const pitch = (hang * RAD - Math.atan2(push, g) * 0.55) * high, bank = Math.max(-0.9, Math.min(0.9, Math.atan2(side, g) * 0.9)) * high;
        const qb = new Q().setFromAxisAngle(new V3(0, 1, 0), yaw).multiply(q0.setFromAxisAngle(new V3(1, 0, 0), -pitch)).multiply(q1.setFromAxisAngle(new V3(0, 0, 1), -bank)).clone();
        if (air > 0 && root) {
            const rr = rest.get('root');
            const p = B.p.clone().sub(centre.clone().sub(rootP).applyQuaternion(qb));
            root.quaternion.slerp(qb.clone().multiply(rr.q), air);
            root.position.lerp(p, line && line(t).air == null ? 1 : air);
            if (!line) root.position.y += (p.y - root.position.y) * (altAt(t) > 0 ? 1 : 0);
        }
        // ---- the abdomen hangs back and comes late; the feelers point ahead
        const lag = Math.atan2(acc.dot(f), g) * 0.35 + 0.10 * Math.sin(2.1 * t);
        for (const [n, k] of [['abdomen_0', 0.45], ['abdomen_1', 0.35], ['abdomen_2', 0.25]]) {
            const b = bones.get(n);
            if (b) b.quaternion.multiply(q0.setFromAxisAngle(t0.set(0, 0, 1), high * k * (lag + R.droop)));      // (in the air it goes on in the breast's own line)
        }
        const h = bones.get('head');
        if (h) h.quaternion.multiply(q0.setFromAxisAngle(t0.set(0, 0, 1), air * Math.min(0.15, pitch * 0.34)));          // (she keeps her face to where she goes; more, and the tongue folded under her chin went into her breast)
        dash = S(speed / (2.2 * L));
        const swing = r.clone().multiplyScalar(-side / g * 0.35).add(new V3(0, 0, -Math.min(0.9, speed / (2.2 * L)) * 0.55 - push / g * 0.35));
        swing.clampLength(0, 0.6);                                                       // (a jump in her speed throws no leg through another)
        poseLegs(high, (k, s) => 0.07 * Math.sin((k === 'h' ? 5.3 : 6.7) * t + (s === 'L' ? 0 : 2.0) + (k === 'm' ? 1.1 : 0)), swing, pitch);
        // ---- the wings
        const seen = R.hz * ctl.rate, blur = S((seen - 16) / 10) * beat, phase = R.hz * ctl.rate * t;
        // (while she stands the stroke is less than half as wide and its veil faint: at its full width the tips went through the ground; it opens as she lifts)
        const free = line && t >= lineT0 ? line(t).air ?? 1 : S(altAt(t) / (0.20 * L));
        high0 = (R.over || 0) * (1 - high);
        poseWings(phase - Math.floor(phase), beat * (0.42 + 0.58 * (R.over ? high : free)), open);
        if (R.flat) flatten(open);
        const gone = blur * free;
        if (blur > 0 && !fans) makeFans();
        if (fans) { fans.W.value = gone * (ctl.veil ?? 1.0); fans.mesh.visible = gone > 0; }
        // (the wing of the instant fades as the blur comes, throws no shadow, and is gone when it is there: folded into its own joints, for its front rib is a tube in the body's skin and would stay as a
        // hard line; in a high-speed film, rate small, there is no blur and the wing is whole)
        const size = gone > 0.9 ? 1e-4 : 1;
        for (const n of [wingJ.joints[0], (wingJ.hind || [])[0]]) for (const s of ['L', 'R']) { const b = n && bones.get(`${n}_${s}`); if (b) b.scale.setScalar(size); }
        for (const w of wings) { const W = w.material?.userData?.wingUniforms?.there; if (W) { W.value = 1 - (record.ghost == null ? 0.80 : 1 - R.ghost) * gone; w.visible = true; } else w.visible = gone < 0.98; w.castShadow = gone < 0.5; }
        group.updateMatrixWorld(true);
    };
    api.flight = ctl;
    return ctl;
}
