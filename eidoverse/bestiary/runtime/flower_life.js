// flower_life.js: A SMALL INSECT'S LIFE ON A FLOWER: she sleeps on a stamen, wakes, walks along it, bends over the anther, scrapes the pollen out with the tentacles of her jaws, kneads it into a
// ball with her fore legs, carries it under her chin and flies away with it. The flight is wing_life.js's own (pilot, beat, springy wings); this file adds what a butterfly does not do. No species in the code: every
// number stands in the record (extras.bestiary.motion).
//
//     const life = flowerLife(creature, { record, load });              // load: the thing she carries (a node under socket_pollen), grown from nothing by its scale
//     life.programme([ { stay: 3, on: stalkA, facing: -1, d: [[0, 9]], sleep: [[0, 1]] }, { stay: 8, on: stalkB, ...gathering(record) }, { fly: [[x, y, z], ...] } ]);
//     life.update(t);                                                   // any t in any order: every pose is a function of the time
//
// WHAT SHE DOES. She walks to the end of a stamen and leans over the anther; the jaw tentacles stretch out and scrape, the tongue holds on at the far side, the head rocks. Then she lifts the head, and her fore
// legs, one or both, roll what was scraped into a pellet while the tentacles turn it. So she goes from anther to anther and holds the load under her neck. At rest the tentacles still move a little. Times and
// angles are set by hand.
import { wingLife } from './wing_life.js';
const THREE = globalThis.THREE;
const TAU = Math.PI * 2, RAD = Math.PI / 180;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t;
const s3 = (x) => { const u = clamp(x, 0, 1); return u * u * (3 - 2 * u); }, s5 = (x) => { const u = clamp(x, 0, 1); return u * u * u * (u * (u * 6 - 15) + 10); };
const V3 = THREE.Vector3, Q4 = THREE.Quaternion, XA = new V3(1, 0, 0), YA = new V3(0, 1, 0), ZA = new V3(0, 0, 1);
const rot = (a, d) => new Q4().setFromAxisAngle(a, d * RAD);
const hash = (i, s) => { let x = (Math.imul(i | 0, 0x9E3779B1) ^ Math.imul(s | 0, 0x85EBCA77)) >>> 0; x ^= x >>> 16; x = Math.imul(x, 0x7FEB352D) >>> 0; x ^= x >>> 15; x = Math.imul(x, 0x846CA68B) >>> 0; x ^= x >>> 16; return (x >>> 8) / 16777216; };
const waver = (x, s) => { const i = Math.floor(x), f = x - i; return mix(hash(i, s), hash(i + 1, s), s5(f)) * 2 - 1; };
// points [[t, v], ...] joined without a corner in speed or acceleration
export const keys = (K, t) => {
    if (typeof K === 'number') return K;
    if (t <= K[0][0]) return K[0][1];
    for (let i = 1; i < K.length; i++) if (t < K[i][0]) return mix(K[i - 1][1], K[i][1], s5((t - K[i - 1][0]) / (K[i][0] - K[i - 1][0])));
    return K[K.length - 1][1];
};
// a smooth closed curve through rows of numbers spread evenly over one turn (periodic cubic)
const round = (rows, u) => { const n = rows.length, x = (u - Math.floor(u)) * n, i = Math.floor(x), f = x - i, a = rows[(i + n - 1) % n], b = rows[i % n], c = rows[(i + 1) % n], d = rows[(i + 2) % n]; return b.map((v, k) => v + 0.5 * f * (c[k] - a[k] + f * (2 * a[k] - 5 * v + 4 * c[k] - d[k] + f * (3 * (v - c[k]) + d[k] - a[k])))); };

// ------------------------------------------------------------------------------------------------ WHERE FEET CAN STAND: a stalk of the flower's record (its middle line, the way across it, its half widths), set in the scene
// at(d, a): d life mm back from its end, a degrees round it from its outer side -> { p, n, t }: place and normal in the scene, t the way toward the end
export function stalk(rec, matrix, unit) {
    const m = matrix, q = new Q4().setFromRotationMatrix(new THREE.Matrix4().extractRotation(m)), P = rec.path.map((p) => new V3(...p)), n = P.length;
    const S = [0]; for (let i = 1; i < n; i++) S.push(S[i - 1] + P[i].distanceTo(P[i - 1]));
    const all = S[n - 1], tan = (A, i) => (i === 0 ? A[1].clone().sub(A[0]).divideScalar(S[1]) : i === n - 1 ? A[i].clone().sub(A[i - 1]).divideScalar(S[i] - S[i - 1]) : A[i + 1].clone().sub(A[i - 1]).divideScalar(S[i + 1] - S[i - 1]));
    const T = P.map((_, i) => tan(P, i)), B = rec.across.map((p) => new V3(...p)), O = rec.out.map((p) => new V3(...p)), W = rec.wide.map((w, i) => new V3(w, rec.deep[i], 0)), TB = B.map((_, i) => tan(B, i)), TO = O.map((_, i) => tan(O, i)), TW = W.map((_, i) => tan(W, i));
    const herm = (A, D, i, h, u) => { const u2 = u * u, u3 = u2 * u; return new V3().addScaledVector(A[i], 2 * u3 - 3 * u2 + 1).addScaledVector(D[i], h * (u3 - 2 * u2 + u)).addScaledVector(A[i + 1], 3 * u2 - 2 * u3).addScaledVector(D[i + 1], h * (u3 - u2)); };
    // a skin that is not round (the pistil: ribs, three clefts between the lobes of its end): how far out it lies against the round one, rows along the line, columns once round from the outer side
    const K = rec.skin, nk = K ? K[0].length : 0, skin = (i, u, a) => { if (!K) return 1; const x = ((a / 360) % 1 + 1) % 1 * nk, c = Math.floor(x), f = x - c, r = (j) => mix(K[j][c % nk], K[j][(c + 1) % nk], f); return mix(r(i), r(i + 1), u); };
    const hand = Math.sign(B[0].dot(O[0].clone().cross(T[0]))) || 1;                        // (a grows toward the left of whoever walks to the end)
    // past the line's end some stalks go on (the pistil's lobes): rows of the same skin `e` mm past it; each side ends where its wall ends (top): a foot asked for beyond holds the rim
    const Z = rec.past, round1 = (R, a) => { const x = ((a / 360) % 1 + 1) % 1 * R.length, c = Math.floor(x); return mix(R[c % R.length], R[(c + 1) % R.length], x - c); };
    const beyond = (e, a) => { const h = Z.e[1] - Z.e[0], y = clamp(e / h, 0, Z.e.length - 1.001), j = Math.floor(y); return mix(round1(Z.skin[j], a), round1(Z.skin[j + 1], a), y - j); };
    const local = (d, a) => {
        const s0 = all - d, s = Z ? Math.min(s0, all + Math.max(0, round1(Z.top, a) - 0.05)) : s0, x = clamp(s, 0, all); let i = 0; while (i < n - 2 && x > S[i + 1]) i++;
        const h = S[i + 1] - S[i], u = (x - S[i]) / h, c = herm(P, T, i, h, u), t = T[i].clone().lerp(T[i + 1], u).normalize();
        c.addScaledVector(t, s - x);                                                        // (past its end: straight on)
        const b = herm(B, TB, i, h, u).normalize(), o = herm(O, TO, i, h, u).normalize(), w = herm(W, TW, i, h, u).multiplyScalar(Z && s > all ? beyond(s - all, a) : skin(i, u, a)), r = a * RAD * hand, si = Math.sin(r), co = Math.cos(r);
        return { p: c.clone().addScaledVector(b, si * w.x).addScaledVector(o, co * w.y), n: b.clone().multiplyScalar(si / w.x).addScaledVector(o, co / w.y).normalize(), t };
    };
    return { length: all, unit, at(d, a = 0) { const l = local(d, a); return { p: l.p.multiplyScalar(unit).applyMatrix4(m), n: l.n.applyQuaternion(q), t: l.t.applyQuaternion(q) }; } };
}
// or a plain place, a table, a leaf, a wall: at: a place in the scene, up: away from it, heading (radians, 0 faces +z) or forward: [x, y, z]; wide: how far out her feet stand, life mm. d counts back from `at` against her way:
//     life.programme([{ stay: 1e6, at: [0, 0, 0], d: 0 }])         she sits there and lives: a stay without `on` makes its own ground from at, up, heading or forward (what a scene gets that asks for nothing else)
export function ground({ at = [0, 0, 0], up = [0, 1, 0], heading = 0, forward = null, wide = 2.3, unit = 0.05 } = {}) {
    const n = new V3(...up).normalize(), f = forward ? new V3(...forward) : new V3(Math.sin(heading), 0, Math.cos(heading)); f.addScaledVector(n, -f.dot(n)).normalize();
    const left = new V3().crossVectors(n, f), o = new V3(...at);
    return { length: 1e3, unit, at(d, a = 0) { return { p: o.clone().addScaledVector(f, -d * unit).addScaledVector(left, Math.sin(a * RAD) * wide * unit), n: n.clone(), t: f.clone() }; } };
}

// ------------------------------------------------------------------------------------------------ THE WORK AS A SCORE: tracks over the seconds of a stay (a time line one can stretch)
export function gathering(rec, o = {}) {
    const W = rec.work, t0 = o.at ?? 0.3, n = o.strokes ?? 4, S = W.stroke * (o.slow ?? 1), k0 = t0 + 1.0 + n * S, K = W.knead * (o.slow ?? 1), m = o.kneads ?? 3, k1 = k0 + 0.45 + m * K, e = k1 + 0.7;
    const step = (i) => t0 + 1.0 + (i + 0.62) * S;
    return {
        sleep: [[0, 0]], bow: [[t0 - 0.2, 4], [t0 + 0.75, W.bow], [k0 - 0.1, W.bow], [k0 + 0.55, W.raise], [k1, W.raise], [e, W.carry]],
        reach: [[t0, 0], [t0 + 1.0, 1], [k0 - 0.25, 1], [k0 + 0.45, 0.0]], hold: [[k0 - 0.35, 0], [k0 + 0.45, 0.82], [k1 - 0.2, 0.86], [e, 1]], saw: [[t0 + 0.7, 0], [t0 + 1.25, 1], [k0 - 0.3, 1], [k0 + 0.2, 0]],
        tongue: [[t0 + 0.1, 0], [t0 + 1.0, 1], [k0 - 0.3, 1], [k0 + 0.5, 0]], knead: [[k0 + 0.15, 0], [k0 + 0.6, 1], [k1 - 0.1, 1], [e - 0.05, 0]],
        // the load: a crumb after the first stroke, two fifths when the anther is empty, round and full under the fore feet (in life from up to four anthers: told in one)
        load: [[step(0) - 0.45, 0], ...Array.from({ length: n }, (_, i) => [step(i) + 0.05, W.scraped * (i + 1) / n]), [k0 + 0.6, W.scraped * 1.05], [k1, 1]],
        left: [[step(0) - 0.5, 1], ...Array.from({ length: n }, (_, i) => [step(i) - 0.05, 1 - (1 - W.crumbs) * (i + 1) / n])],          // what is left on the anther
        stroke: { from: t0 + 1.0 - 0.05 * S, every: S }, kneads: { from: k0 + 0.45, every: K }, end: e,
    };
}

// AND THE OTHER HALF OF IT: at the end of the pistil she unrolls the tentacles from her load and works what sticks to them into the hollow between the three lobes, in many short thrusts, the head going up and
// down; then she rests, only the tongue still moving. The load grows a little smaller each time. She stands over one of the three clefts (the stalk's record names them), so the tentacles go in between two lobes.
export function pressing(rec, o = {}) {
    const W = rec.work, t0 = o.at ?? 0.3, n = o.thrusts ?? 8, S = W.thrust * (o.slow ?? 1), a = t0 + 0.9, b = a + n * S, e = b + 0.9, from = o.load ?? 1, to = o.leaves ?? 0.8;
    return { sleep: [[0, 0]], bow: [[t0 - 0.1, W.carry], [a, W.pressBow], [b, W.pressBow], [e, W.carry]], hold: [[t0, 1], [a - 0.1, 0.12], [b + 0.1, 0.12], [e, 1]], press: [[t0 + 0.05, 0], [a, 1], [b, 1], [e - 0.1, 0]], thrust: [[a - 0.25, 0], [a + 0.35, 1], [b - 0.3, 0.75], [b + 0.25, 0]],
        tongue: [[t0 + 0.2, 0], [a, 0.8], [b + 0.2, 0.8], [e, 0]], load: [[a, from], [b, to]], gift: [[a + 0.2, 0], [b, 1]], down: [[t0, 0], [a, W.pressDown], [b, W.pressDown], [e, 0]], pitch: [[t0, 0], [a, W.pressPitch], [b, W.pressPitch], [e, 0]], thrusts: { from: a, every: S }, end: e };
}

export function flowerLife(creature, opts = {}) {
    const rec = opts.record || creature.motionRecord || creature.record, seed = opts.seed ?? 7, air = wingLife(creature, { record: rec, seed });
    const rig = air.rig, legs = air.legs, W = rec.work, U = 1e-3 / rec.life, body = rig.get('body'), root = rig.root, off = body.b.clone().sub(root.b).multiplyScalar(U);
    const load = opts.load || null, loadAt = load ? load.position.clone() : null, bones = creature.bones, TB = rec.poses;
    const tab = (n, k) => { const v = TB[n]?.[k], j = rig.get(k); return v ? { q: new Q4(v[0], v[1], v[2], v[3]), s: v.length > 4 ? new V3(v[4], v[5], v[6]) : new V3(1, 1, 1) } : { q: j.l.q.clone(), s: new V3(1, 1, 1) }; };
    const wingNames = rig.list.map((j) => j.name).filter((n) => /^(hinge_|wing_)/.test(n)), shut = Object.fromEntries(wingNames.map((n) => [n, tab('rest', n)]));
    const feelers = ['L', 'R'].flatMap((s) => [0, 1, 2].map((i) => `antenna_${i}_${s}`)), laid = Object.fromEntries(feelers.map((n) => [n, tab('rest', n)])), out = Object.fromEntries(feelers.map((n) => [n, tab('alert', n)]));
    const nT = W.tentacle.hold.length, kT = ['L', 'R'];
    const acts = []; let end = 0;

    // ---- her place on a stalk: she stands on the chord between her fore and her hind feet; d: how far her hinges lie behind the stalk's end (mm), facing 1: head toward the end, -1: toward its foot
    function seat(a, d) {
        const F = a.facing ?? 1, at = (z) => a.on.at(d - F * z, a.turn ?? 0), f = at(W.stand.front), b = at(W.stand.back), m = at(-1.5);
        const fw = f.p.clone().sub(b.p), len = fw.length(); fw.divideScalar(len);
        const up = m.n.clone().addScaledVector(fw, -m.n.dot(fw)).normalize(), x = new V3().crossVectors(up, fw), q = new Q4().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, up, fw));
        const p = b.p.clone().addScaledVector(fw, (root.b.z - W.stand.back) * a.on.unit).addScaledVector(up, (W.stand.clear ?? 0) * a.on.unit);
        return { p, q };                                                                    // (where the root stands, its turn)
    }
    // ---- where a foot is while the body stands at d: every foot keeps its place until the body has gone on by its share of a stride, then it is lifted over to the next; so standing and walking are one thing
    const L = W.stride, share = 0.64, home = (l, a) => (a.feet?.[l.leg] ? { ...W.feet[l.leg], ...a.feet[l.leg] } : W.feet[l.leg]);          // (a.feet: homes of its own for one stay: the fore feet on the edge of the pistil's lobes)
    function step(l, i, a, d) {
        const H = home(l, a), F = a.facing ?? 1, ps = a.phase ?? W.phase ?? 0, g = -(d - ps) * F / L, o = ((l.leg === 'm') === (l.side === 'L') ? 0 : 0.5), ph = g + o, n = Math.floor(ph), f = ph - n;
        const mid = (k) => (k - o + 0.5 * share) * L, w = f < share ? 0 : (f - share) / (1 - share), z = mix(mid(n), mid(n + 1), s5(w)) - ps * F, high = Math.sin(Math.PI * s3(w)) * (w > 0 ? 1 : 0);
        return { d: -F * z - F * H.z, a: H.a * (l.side === 'L' ? 1 : -1), high };                  // (z runs with her: the foot's home lies H.z before her hinges)
    }
    // a foot's attitude as one turn (its up, the way it points): going from the stalk to the ball both are led over together. Each led over by itself they stand against each other half way, and the heel flicks round in a hundredth of a second
    const attitude = (up, way) => { const z = way.clone().addScaledVector(up, -way.dot(up)).normalize(); return new Q4().setFromRotationMatrix(new THREE.Matrix4().makeBasis(new V3().crossVectors(up, z), up, z)); };
    function foothold(l, i, a, d, s) {
        const H = home(l, a), F = a.facing ?? 1, q = step(l, i, a, d), k = l.side === 'L' ? 1 : -1;
        let dd = q.d, da = H.da?.[l.side] ?? 0, high = q.high * W.lift;
        for (const e of a.shift || []) if (e.leg === l.leg + l.side) { const u = (s - e.at) / (e.time ?? 0.34), m = s5(u); dd -= F * (e.z ?? 0) * m; da += (e.a ?? 0) * m; high += W.lift * 0.8 * Math.sin(Math.PI * s3(u)); }
        const c = a.on.at(dd + (H.dz?.[l.side] ?? 0) * F, (a.turn ?? 0) + (q.a + da * k) * F), up = c.n, t = c.t.clone().multiplyScalar(F), around = new V3().crossVectors(up, t).multiplyScalar(-1);         // (around: down the flank on her left side, for the left)
        const way = t.clone().multiplyScalar(H.way[0]).addScaledVector(around, H.way[1] * -k).normalize();
        return { p: c.p.clone().addScaledVector(up, (high + (H.off ?? 0)) * a.on.unit), n: up, way, high: q.high };
    }

    // the closed roof laid over the pose she landed in: 0 as she landed .. 1 closed
    function closing(a, late) {
        const home = s5(late);
        for (const n of wingNames) {
            const b = bones.get(n), o = shut[n], j = rig.get(n), c = a.arrived?.[n];
            if (home >= 1 || !c) { b.quaternion.copy(o.q); b.position.copy(j.l.p); b.scale.copy(o.s); } else { b.quaternion.copy(c.q).slerp(o.q, home); b.position.copy(c.p).lerp(j.l.p, home); b.scale.set(1, 1, 1).lerp(o.s, home); }
        }
        return home;
    }

    // ---- ONE WING STAYS UNDER THE OTHER. Between two whole poses (a moment of the beat, the closed roof) every joint takes its own straight way, and half way the brown hind wing would stand up to 0.9 mm through the white fore wing (no head start of either pair cures it). So once for
    // each landing and each start the way is walked through beforehand, in steps: some places of the hind wing (record: work.under, the left side; the right one is its mirror) are asked how high they stand over the fore wing's skin, and the hind hinge gets just the turn that brings them under it. These
    // turns, spread a little over their neighbours in time, are read off while she folds or opens
    const M4 = THREE.Matrix4, ONE = new V3(1, 1, 1), bodyAt = new M4().compose(body.b, body.qB, ONE), bindOf = new Map();
    const pairs = W.under ? ['L', 'R'].map((s) => { const k = s === 'L' ? 1 : -1, one = (p, m) => ({ x: new V3(p[0] * k, p[1], p[2]), n: m === 6 ? new V3(p[3] * k, p[4], p[5]) : null, on: p.slice(m).reduce((o, v, i, A) => { if (i % 2 === 0) o.push([rig.id.has(v) ? v : `${v}_${s}`, A[i + 1]]); return o; }, []) }); return { s, over: W.under.over.map((p) => one(p, 6)), hind: W.under.hind.map((p) => one(p, 3)) }; }) : null;
    // may: how high each place may stand (left out: only the heights as they are, nothing is turned)
    function lowered(may = null) {
        const at = new Map(), skin = new Map();
        const chain = (n) => { if (n === 'body') return bodyAt; if (!at.has(n)) { const b = bones.get(n); at.set(n, chain(b.parent.name).clone().multiply(new M4().compose(b.position.clone().divideScalar(U), b.quaternion, b.scale))); } return at.get(n); };
        const carry = (n) => { if (!skin.has(n)) { if (!bindOf.has(n)) { const j = rig.get(n); bindOf.set(n, new M4().compose(j.b, j.qB, ONE).invert()); } skin.set(n, chain(n).clone().multiply(bindOf.get(n))); } return skin.get(n); };
        const place = (p) => p.on.reduce((o, [n, w]) => o.addScaledVector(p.x.clone().applyMatrix4(carry(n)), w), new V3()), way = (p) => p.on.reduce((o, [n, w]) => o.addScaledVector(p.n.clone().transformDirection(carry(n)), w), new V3()).normalize();
        const out = {};
        for (const { s, over, hind } of pairs) {
            const F = over.map((p) => ({ x: place(p), n: way(p) })), H = hind.map(place), c = new V3().setFromMatrixPosition(chain(`hinge_1_${s}`)), v = new V3(), q = new Q4(), ax = new V3();
            const high = []; out[s] = v; out[`${s}_high`] = high;
            for (let turn = 0; turn < 8; turn++) {
                let most = 0; const g = v.length(); q.setFromAxisAngle(g > 1e-9 ? v.clone().divideScalar(g) : XA, g);
                for (const [i, h0] of H.entries()) {
                    const h = h0.clone().sub(c).applyQuaternion(q), r = h.length(), e = h.clone().divideScalar(Math.max(r, 1e-6)); h.add(c);
                    const near = F.map((f) => [f.x.distanceToSquared(h), f]).sort((a, b) => a[0] - b[0]).slice(0, 4), N = new V3(); let ws = 0, up = 0;
                    for (const [d, f] of near) { const w = 1 / (d + 0.05) ** 2; ws += w; up += w * h.clone().sub(f.x).dot(f.n); N.addScaledVector(f.n, w); }
                    up /= ws; if (!may) { high[i] = up; continue; }
                    const side = Math.sqrt(Math.max(near[0][0] - up * up, 0)), need = (1 - s5((side - 0.9) / 0.8)) * (up - may[s][i]) / Math.max(r, 2.5);          // (only where the fore wing truly lies over it)
                    if (need > most) { most = need; ax.crossVectors(N.normalize(), e).normalize(); }
                }
                if (most < 0.004) break;
                v.addScaledVector(ax, Math.min(most, 0.25)); if (v.length() > 0.3) { v.setLength(0.3); break; }          // (17 degrees at most: a hundredth of a second into the start the two poses stand against each other, and a larger turn threw the wing about)
            }
        }
        return out;
    }
    function walked(pose, steps = 20) {
        // (at both ends the wings lie right: how high a place stands there it may stand in between too, going evenly from the one to the other; what rises over that comes down. Asked against a fixed gap thirty places misread the folded roof by three tenths of a millimetre, and the hind wing hung 30 degrees below)
        pose(1); const b1 = lowered(); pose(0); const b0 = lowered(), T = [];
        for (let i = 0; i <= steps; i++) { const u = i / steps, may = Object.fromEntries(['L', 'R'].map((s) => [s, b0[`${s}_high`].map((h, n) => Math.max(mix(h, b1[`${s}_high`][n], u), -(W.under.gap ?? 0.06)))])); pose(u); T.push(i === 0 || i === steps ? { L: new V3(), R: new V3() } : lowered(may)); }
        const more = (f) => T.map((_, i) => Object.fromEntries(['L', 'R'].map((s) => [s, i === 0 || i === steps ? new V3() : f(T[i - 1][s], T[i][s], T[i + 1][s])])));
        const wide = more((a, b, c) => [a, b, c].reduce((m, x) => (x.lengthSq() > m.lengthSq() ? x : m)).clone()); T.splice(0, T.length, ...wide);
        const soft = more((a, b, c) => b.clone().multiplyScalar(0.5).addScaledVector(a, 0.25).addScaledVector(c, 0.25)); return soft;
    }
    function tuck(T, u) {
        const x = clamp(u, 0, 1) * (T.length - 1), i = Math.min(Math.floor(x), T.length - 2);
        for (const s of ['L', 'R']) { const v = T[i][s].clone().lerp(T[i + 1][s], x - i), g = v.length(); if (g > 1e-5) bones.get(`hinge_1_${s}`).quaternion.premultiply(body.qB.clone().invert().multiply(new Q4().setFromAxisAngle(v.divideScalar(g), g)).multiply(body.qB)); }
    }

    // ---- the jaw tentacles: angles of their seven pieces in the plane of the head's middle, against the bind (rolled up): opening them adds up from the root on, so they roll out like a fern
    const T = W.tentacle, zero = T.hold.map(() => 0);
    function tentacles(headQ, reach, hold, saw, u, live, press = 0, jab = 0, y = 0) {
        kT.forEach((s, z) => {
            const k = z ? -1 : 1, ph = u + (z ? 0.5 : 0), cyc = round(T.cycle, ph), rest = T.reach, side = mix(T.apart[0], T.apart[1], reach) + saw * T.sway * Math.sin(TAU * (ph + 0.1));
            for (let i = 0; i < nT; i++) {
                const r = clamp(reach * 1.55 - 0.55 * i / (nT - 1), 0, 1), open = mix(rest[i], cyc[i], saw) * r, into = T.press[i] + jab * T.jab[i] + press * 5 * Math.sin(TAU * (0.5 * y + 0.25 * z)) * i / nT, a = mix(mix(open, T.hold[i], hold), into, press * clamp(1.5 - 0.5 * i / (nT - 1), 0, 1)) + live * (1.6 * waver(clock * 0.9 + i * 0.35, seed + 71 + z) + 0.8 * waver(clock * 2.3 + i * 0.5, seed + 75 + z)) * (0.3 + 0.7 * (reach + hold)) * (i + 1) / nT;
                rig.set(`tentacle_${i}_${s}`, headQ.clone().multiply(rot(YA, k * side * (1 - hold))).multiply(rot(XA, -a)));
            }
        });
    }

    let clock = 0;
    const now = { act: null };

    function stay(a, t) {
        const s = t - a.t0, K = (k, d = 0) => (a[k] == null ? d : keys(a[k], s));
        rig.clear();
        const d0 = K('d', 6), sleep = K('sleep', 0), bow = K('bow', 4), reach = K('reach', 0), hold = K('hold', a.carry ? 1 : 0), saw = K('saw', 0), kn = K('knead', 0), tongue = K('tongue', 0), press = K('press', 0), hard = K('thrust', 0), down = K('down', 0);
        const u = a.stroke ? (s - a.stroke.from) / a.stroke.every : 0, v = a.kneads ? (s - a.kneads.from) / a.kneads.every : 0, y = a.thrusts ? (s - a.thrusts.from) / a.thrusts.every : 0;
        const jab = hard * Math.sin(TAU * y), here = a.arrived ? s5(s / 0.35) : 1;              // (jab: one thrust into the stigma, down and up again; here: just landed, she takes up her own small movements by and by)
        // the body: her place, small breaths, the forward and backward rocking of the work
        const rock = saw * W.rock * Math.sin(TAU * (2 * u + 0.12)) - 0.10 * jab, d = d0 + rock, sit = seat(a, d), lively = 1 - sleep;
        const breathe = Math.sin(TAU * W.breath.hz * t + 0.8), nod = here * (K('pitch', 0) + 0.5 * waver(t * 0.43, seed + 42) * (0.4 + 0.6 * lively)) + saw * W.dip * Math.sin(TAU * (2 * u + 0.05)) - kn * 1.2 - 2.2 * jab - (a.arrived ? 3.0 * Math.exp(-s / 0.10) * Math.sin(TAU * s / 0.22) : 0);
        const Q = sit.q.clone().multiply(rot(XA, -nod)).multiply(rot(ZA, here * 0.5 * waver(t * 0.37, seed + 43)));
        const P = off.clone().applyQuaternion(Q).add(sit.p).add(new V3(here * 0.03 * waver(t * 0.41, seed + 44), here * (W.breath.rise * breathe + 0.025 * waver(t * 0.5, seed + 41)) - (W.low ?? 0) * sleep - down - (a.arrived ? 0.22 * Math.exp(-s / 0.09) * Math.sin(TAU * s / 0.24) : 0), 0).multiplyScalar(U).applyQuaternion(sit.q));
        // about to leave: into the crouch the flight starts from
        if (a.leave) { const k = s5((t - a.t1 + 0.26) / 0.24); P.lerp(a.leave.p, k); Q.slerp(a.leave.q, k); }
        root.bone.quaternion.copy(Q); root.bone.position.copy(P).sub(off.clone().applyQuaternion(Q));
        // head: bowed over the work, going to and fro like a caterpillar's; it looks about when she is awake
        const hx = bow + (W.breath.head ?? 0.3) * breathe + saw * W.nod * Math.sin(TAU * (2 * u)) + kn * W.kneadNod * Math.sin(TAU * v) + W.pressNod * jab, hy = lively * (1 - reach) * (1 - press) * (1 - hold * 0.6) * 5 * waver(t * 0.6, seed + 51) + saw * 2.2 * Math.sin(TAU * u), hz = lively * 2.5 * waver(t * 0.5, seed + 52) + saw * 2.0 * Math.sin(TAU * u + 0.8);
        const headQ = rot(YA, hy).multiply(rot(XA, hx)).multiply(rot(ZA, hz));
        rig.set('head', headQ);
        tentacles(headQ, reach, hold, saw, u, 1, press, jab, y);
        // the jaw feelers scrape (twice as quick as the tentacles), the lip feelers ride on them
        for (const [z, k] of [['L', 1], ['R', -1]]) { rig.turn(`palp_${z}`, rot(XA, press * (W.palp.down * 0.8 + 6 * jab) + saw * (W.palp.down + W.palp.scrape * Math.sin(TAU * (2 * u + (k < 0 ? 0.5 : 0)))) + 1.5 * waver(t * 1.1, seed + 55 + k)).multiply(rot(YA, k * -3 * saw))); rig.turn(`palp_tip_${z}`, rot(XA, saw * W.palp.tip)); }
        if (rec.tongue && tongue > 0) { const G = rec.tongue, m = G.joints.length; G.joints.forEach((nm, i) => { const k = clamp(tongue * G.out * 1.6 - 0.6 * i / m, 0, 1); rig.turn(nm, rot(XA, (i ? G.curl[i] * k : G.dip * tongue) + (i > 2 ? saw * 3 * Math.sin(TAU * (u * 2 + 0.3)) : 0))); }); }
        // abdomen: the breath
        rec.abdomen.joints.forEach((n, i) => rig.turn(n, rot(XA, -(W.abdomen + W.breath.abdomen * breathe + 0.8 * waver(t * 0.3, seed + 46)) * rec.abdomen.share[i])));
        // ---- legs: on their places on the stalk, the fore ones at the load while she kneads
        const inv = Q.clone().invert(), toBody = (w) => w.clone().sub(P).applyQuaternion(inv).divideScalar(U).add(body.b), H0 = rig.get('head').b;
        const vol = K('load', a.carry ? 1 : 0), size = Math.cbrt(Math.max(vol, 0)), ball = new V3(...W.load.from).lerp(new V3(...W.load.at), s3(size)), ballB = ball.clone().sub(H0).applyQuaternion(headQ).add(H0), rb = W.load.r * Math.max(size, 0.45);
        now.feet = [];
        legs.forEach((l, i) => {
            const h = foothold(l, i, a, d0, s), up = h.n.clone().applyQuaternion(inv), way = h.way.clone().applyQuaternion(inv), foot = toBody(h.p), k = l.k, knee = new V3(W.feet[l.leg].knee[0] * k, W.feet[l.leg].knee[1], W.feet[l.leg].knee[2]);
            let w = 1;
            if (l.leg === 'f' && kn > 0) {
                // like a cat that washes her face: first one leg, then both; each stroke comes from the front and the side over the ball, down and under it, lifts and starts again
                const lead = l.side === (a.first || 'L'), g = lead ? kn : kn * s5(v - 0.75), ph = v + (lead ? 0 : W.kneadLag), f = ph - Math.floor(ph), on = s5(f / 0.60) * (1 - s5((f - 0.60) / 0.40)), lift = Math.sin(Math.PI * s5((f - 0.60) / 0.40)) * (f > 0.6 ? 1 : 0);
                const e = mix(W.wash.from, W.wash.to, on) * RAD, az = mix(W.wash.side[0], W.wash.side[1], on) * RAD * k, n = new V3(Math.sin(az) * Math.cos(e * 0.55), Math.sin(e), Math.cos(e) * Math.cos(az)).normalize();
                const at = ballB.clone().addScaledVector(n, rb * 0.98 + 0.03 + 0.30 * lift), wy = new V3(-0.80 * k, -0.42 - 0.3 * on, -0.45 + 0.25 * on).normalize();
                const wup = n.clone().addScaledVector(wy, -n.dot(wy)).normalize();
                foot.lerp(at, g); foot.addScaledVector(new V3(0.5 * k, 0.55, 0.5), Math.sin(Math.PI * g) * 0.7); const att = attitude(up, way).slerp(attitude(wup, wy), g); up.set(0, 1, 0).applyQuaternion(att); way.set(0, 0, 1).applyQuaternion(att); knee.lerp(new V3(W.wash.knee[0] * k, W.wash.knee[1], W.wash.knee[2]), g); w = 1 - g;
            }
            l.solve(foot, up, knee, rig, way);
            now.feet.push(w * (1 - h.high));
        });
        rig.write();
        // ---- what the file's own poses give: the closed roof of wings, the feelers (laid back asleep, out and feeling awake, up over the work)
        const late = a.arrived ? clamp((s - 0.02) / W.close, 0, 1) : 1, home = closing(a, late);
        if (a.under && late < 1) tuck(a.under, late);
        if (home < 1) for (const [z, k] of [['L', 1], ['R', -1]]) { const b = bones.get(`tegula_${z}`), j = rig.get(`tegula_${z}`), pq = rig.list[j.p].qB; b.quaternion.copy(pq.clone().invert().multiply(rot(ZA, k * (1 - home) * 30)).multiply(pq).multiply(j.l.q)); }
        feel(sleep, Math.min(1, saw * 0.8 + kn * 0.5 + press * 0.8), t, here);
        if (load) { load.scale.setScalar(Math.max(size, 1e-4)); load.visible = size > 0.02; load.position.copy(ball).sub(new V3(...W.load.at)).multiplyScalar(U).add(loadAt); }
        Object.assign(now, { act: 'stay', p: P, q: Q, head: H0.clone().sub(body.b).multiplyScalar(U).applyQuaternion(Q).add(P), d, left: a.left ? keys(a.left, s) : a.leftOver ?? 1, gift: a.gift ? keys(a.gift, s) : a.given ?? 0, load: size, stroke: u, row: null });
        return now;
    }
    // the feelers: whole turns of the file's poses blended, a slow feeling about on top; work: lifted forward over the anther
    function feel(sleep, work, t, live, wind = 0) {
        for (const [s, k] of [['L', 1], ['R', -1]]) for (let i = 0; i < 3; i++) {
            const n = `antenna_${i}_${s}`, b = bones.get(n), j = rig.get(n), P = rig.list[j.p], A = W.feeler;
            const q = out[n].q.clone().slerp(laid[n].q, sleep);
            // a turn asked in the body's axes, carried into the joint's own
            const own = rot(YA, k * (work * A.forward[i] + wind * A.wind[i] + live * A.swing[i] * waver(t * 0.9 + 0.13 * i, seed + 81 + k) * (1 - 0.75 * sleep))).multiply(rot(XA, -(work * A.up[i] + wind * A.windUp[i] + live * A.swing[i] * 0.8 * waver(t * 1.15 + 0.2 * i, seed + 85 + k) * (1 - 0.6 * sleep))));
            const pq = P.qB.clone();
            b.quaternion.copy(pq.clone().invert().multiply(own).multiply(pq).multiply(q));
        }
    }

    // ---- in the air: wing_life.js's flight; from the closed roof the wings swing out within one beat, the shoulder plates rise under them, the load rides along
    const lq = new Q4(), lp = new V3();
    function fly(a, t) {
        const tt = t - a.t0 + a.lead;
        air.lines.length = 0; air.lines.push(...a.lines);
        const r = air.update(tt), since = t - a.t0, k = a.fromRoof ? s5(since / W.open) : 1;
        // tentacles round the load, head level
        const q = rig.get('head').own?.clone() || new Q4(), hq = q.multiply(rot(XA, W.carry * 0.6));
        rig.set('head', hq);
        const c = a.carry ? 1 : 0; clock = t; tentacles(hq, 0, c, 0, 0, 1);
        for (const [s, z] of [['L', 1], ['R', -1]]) rig.turn(`tegula_${s}`, rot(ZA, z * k * clamp(W.plate[0] + W.plate[1] * (z > 0 ? r.L : r.R).lift, 8, W.plate[2])));
        rig.write();
        if (k < 1) for (const n of wingNames) { const b = bones.get(n), o = shut[n], j = rig.get(n); lq.copy(b.quaternion); lp.copy(b.position); b.quaternion.copy(o.q).slerp(lq, k); b.position.copy(j.l.p).lerp(lp, k); b.scale.copy(o.s).lerp(new V3(1, 1, 1), k); }
        else for (const n of wingNames) bones.get(n).scale.set(1, 1, 1);
        if (k < 1 && a.under) tuck(a.under, since / W.open);
        feel(0, 0, t, 0.6, s5(since / 0.10));
        if (load) { load.scale.setScalar(c || 1e-4); load.visible = !!c; load.position.copy(loadAt); }
        Object.assign(now, { act: 'fly', p: r.p, q: r.q, row: r.row, L: r.L, R: r.R, load: c, left: a.left ?? 1, gift: a.given ?? 0, open: k });
        return now;
    }

    const api = {
        rig, legs, air, acts, now, record: rec,
        programme(list) {
            acts.length = 0; end = 0;
            for (const a of list) {
                const p = acts[acts.length - 1];
                if (a.stay != null) {
                    const act = { ...a, kind: 'stay', t0: end, t1: end + a.stay };
                    if (!act.on && !p?.land) act.on = ground({ unit: U, at: a.at, up: a.up, heading: a.heading, forward: a.forward });
                    if (p?.land) { act.arrived = p.end; act.on ??= p.land.on; act.facing ??= p.land.facing; act.turn ??= p.land.turn; act.d ??= p.land.d; if (pairs) act.under = walked((u) => closing(act, u)); }
                    acts.push(act); end = act.t1;
                } else {
                    // the flight leaves from where the stay before it ends, or comes from a place out in the air (from: { at, heading })
                    const s = p?.stay, sit = p ? seat(p, p.d == null ? 6 : keys(p.d, s)) : null, dir = (q) => new V3(0, 0, 1).applyQuaternion(q), upOf = (q) => new V3(0, 1, 0).applyQuaternion(q);
                    const perch = (w, d, t) => { const q = seat(w, d), f = dir(q.q), feet = legs.map((l, i) => foothold(l, i, w, d, t)); return { at: q.p.toArray(), up: upOf(q.q).toArray(), heading: Math.atan2(f.x, f.z), surface: (_, n, l) => { const h = feet[legs.indexOf(l)]; return { p: h.p, n: h.n, way: h.way }; } }; };
                    const lead = 0.02, land = a.land ? { d: 6, ...a.land } : null;
                    air.programme([{ sit: lead, at: p ? perch(p, p.d == null ? 6 : keys(p.d, s), s) : a.from }, { fly: a.fly, speed: a.speed, max: a.max, land: land ? perch(land, keys(land.d, 0), 0) : undefined }]);
                    const act = { ...a, kind: 'fly', lead, lines: air.lines.slice(), fromRoof: !!p, land, carry: a.carry ?? ((p?.load == null ? (p?.carry ? 1 : 0) : keys(p.load, s)) > 0.3), left: p?.left ? keys(p.left, s) : p?.leftOver, given: p?.gift ? keys(p.gift, s) : p?.given ?? a.given };
                    act.t0 = end; act.t1 = end + air.length - lead; acts.push(act); end = act.t1;
                    if (p && pairs) act.under = walked((u) => fly({ ...act, under: null }, act.t0 + u * W.open));
                    if (p) { const r = air.update(lead + 1e-5); p.leave = { p: r.p.clone(), q: r.q.clone() }; }
                    if (land) { fly(act, act.t1 - 1e-4); act.end = Object.fromEntries(wingNames.map((n) => { const b = bones.get(n); return [n, { q: b.quaternion.clone(), p: b.position.clone() }]; })); }
                }
            }
            return api;
        },
        get length() { return end; },
        airTime(t) { const a = acts.find((q) => t < q.t1) || acts[acts.length - 1]; return a.kind === 'fly' ? t - a.t0 + a.lead : t; },          // (the flight module's own clock: wing_blur.js asks it for moments round a picture)
        update(t) { clock = t; const a = acts.find((q) => t < q.t1) || acts[acts.length - 1]; now.t = t; return a.kind === 'stay' ? stay(a, t) : fly(a, Math.min(t, a.t1 - 1e-4)); },
        seat,
    };
    return api;
}
