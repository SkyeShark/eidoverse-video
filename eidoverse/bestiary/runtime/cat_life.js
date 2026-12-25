// cat_life.js: WHAT A FOUR-LEGGED ANIMAL DOES WHEN IT GOES NOWHERE. She sits with her tail round her paws, lies on her forearms, tucks them in, lies on her side, stretches, washes a paw, greets with her tail up,
// springs onto a wall. Laid over the walking program (quadruped.js): that one goes on standing underneath, this one mixes its stance into others; every leg is solved anew from hip or shoulder to a paw that stays where it stands.
//
//   const quad = quadMotion(...);  catLife(quad, opts);             (bestiary.js does it for a table that has `rests`)
//   cat.animal.pose('sit');                                         // stand | sit | lie | loaf | side | stretch | wash | crouch: she finds her way there over the stances between (rests.ways); { in: seconds of the last piece, at: second }
//   cat.animal.leap([0, .30, .42], { at });                         // from a stand: she looks up, crouches, springs, lands with her forepaws first: so many metres [to her left, up, ahead]; there she stands and walks on
//   cat.animal.tail('up' | 'level' | 'low', { in: .6 });            // a greeting tail, walking or standing: straight up, its tip bent over
//   cat.animal.face('yawn' | 'hiss' | 'lick' | 'content' | null, { in: .4, share: 1 });  .yawn();  .hiss();  .blink({ slow: 1 })
//   cat.animal.look(yaw, pitch, { in: .5 }); .ears('back')          // as ever
//   cat.speed(.7)                                                   // while she rests: she gets up first
//
// A STANCE (rests.stances.<name>) is plain numbers against the stance the file is bound in: degrees [nose down, to her left, tipped to her left], millimetres [left, up, ahead]. F, H: both legs (the right one mirrored), FL .. HR: one of them
//   hip: mm; hipT: degrees        back: [6 x degrees]      neck: [4 x degrees] (the last one the head)      blade: { F: [turn, up, ahead] }       belly, chest: mm the hanging skin goes
//   F: { at: where the middle of the knuckles is, hand: how the middle hand lies in the world, toe: [at the knuckles, at the toes' end] in the world, bend: which way the elbow points from the line shoulder to wrist [out, up, ahead], in the chest's frame }
//   F: { free: { up, low, hand, toe: [a, b] } }      a leg that carries nothing: each bone's turn against the chest (the pelvis) it hangs on        carries: 0      the same for a leg whose paw's place is written
//   tailTo: [8 x [degrees from straight back, + to her left; degrees over the horizon]]      where every piece of the tail points; what would go into the ground lies on it
//   like: another stance, of which only what is written here is different        face: { blink: .5 }: what her face does in it
//
// EVERYTHING IS A FUNCTION OF TIME, as in quadruped.js: a picture reached by a jump is the picture reached step by step.
const THREE = globalThis.THREE;
const V3 = THREE.Vector3, Q = THREE.Quaternion;
const R = Math.PI / 180, TAU = 2 * Math.PI, MM = 0.001, G_ = 9.81;
const XAX = new V3(1, 0, 0), YAX = new V3(0, 1, 0), ZAX = new V3(0, 0, 1);
const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), mix = (a, b, t) => a + (b - a) * t;
const ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const smoother = (x) => { x = clamp(x, 0, 1); return Math.min(1, x * x * x * (x * (6 * x - 15) + 10)); };
const qx = (a) => new Q().setFromAxisAngle(XAX, a), qy = (a) => new Q().setFromAxisAngle(YAX, a), qz = (a) => new Q().setFromAxisAngle(ZAX, a);
// degrees [nose down, to her left, tipped to her left] -> a turn
const turnOf = (a) => (typeof a === 'number' ? qx(a * R) : qy((a[1] || 0) * R).multiply(qx((a[0] || 0) * R)).multiply(qz(-(a[2] || 0) * R)));
// and back again (for reading a stance off a pose)
export const degreesOf = (q) => { const f = new V3(0, 0, 1).applyQuaternion(q), y = Math.atan2(f.x, f.z), x = Math.atan2(-f.y, Math.hypot(f.x, f.z)), r = qy(y).multiply(qx(x)).invert().multiply(q); return [x / R, y / R, -2 * Math.atan2(r.z, r.w) / R].map((v) => Math.round(((v + 540) % 360 - 180) * 10) / 10); };
const between = (a, b) => new Q().setFromUnitVectors(a.clone().normalize(), b.clone().normalize());
// the share k of a bend that may go beyond half a circle (a wrist folded under her breast, 170 degrees and more): it goes the way the joint folds (sg: about her own cross axis, + the lower end back), never the shorter one. Only for such a fold: a paw
// that turns on its own length (she wipes over her ear) goes the short way, else its wrist jumped by 159 degrees at the hundredth degree, twice in every round of washing
const partOf = (q, k, sg) => { let w = clamp(q.w, -1, 1), a = 2 * Math.acos(w); const n = Math.sqrt(Math.max(0, 1 - w * w)); if (n < 1e-5) return new Q(); const ax = new V3(q.x / n, q.y / n, q.z / n); if (ax.x * sg < 0 && (ax.x * sg < -0.75 || a > 2.6)) { ax.negate(); a = TAU - a; } if (a > 1.45 * Math.PI) a -= TAU; return new Q().setFromAxisAngle(ax, a * k); };
const s_ = (x, y, k) => (k <= 0 ? x : k >= 1 ? y : x.clone().slerp(y, k)), l_ = (x, y, k) => (k <= 0 ? x : k >= 1 ? y : x.clone().lerp(y, k));

export function catLife(quad, opts = {}) {
    const K = quad.skeleton, rec = quad.G, L_ = rec.rests || {}, J = (n) => K.get(n), p0 = (n) => J(n).p0;
    const PEL = rec.pelvis ?? 'pelvis', SP = rec.spine, NN = rec.neck.joints, TAIL = rec.tail, TRUNK = [PEL, ...SP], CHEST = 'spine_4', HEAD = NN.at(-1);
    const legs = quad.legs.map((L) => {
        const s = L.side > 0 ? '_L' : '_R', f = L.hind ? 'h' : 'f', d = (k) => [2, 3, 4, 5].map((i) => `${f}_digit${i}_${k}${s}`).filter((n) => K.has(n));
        const o = { key: L.key, hind: L.hind, side: L.side, i: L.i, blade: L.j.blade, up: L.j.up, low: L.j.low, ank: L.j.ank, can: L.j.can, toes0: d(0), toes1: d(1), of: L.hind ? 0.92 : 0.56, frame: L.hind ? PEL : CHEST };
        o.ball0 = [1, 2].reduce((v, i) => v.add(p0(o.toes0[i])), new V3()).multiplyScalar(0.5);                       // the middle of the knuckles
        o.r5 = [1, 2].reduce((v, i) => v.add(p0(o.toes1[i])), new V3()).multiplyScalar(0.5).sub(o.ball0).multiplyScalar(1.5);       // from there to the tips of the toes
        o.r1 = p0(o.low).clone().sub(p0(o.up)); o.r2 = p0(o.ank).clone().sub(p0(o.low)); o.r3 = p0(o.can).clone().sub(p0(o.ank)); o.r4 = o.ball0.clone().sub(p0(o.can));
        o.n0 = new V3().crossVectors(o.r1, o.r2); o.n0.set(Math.sign(o.n0.x) || 1, 0, 0);
        return o;
    });
    const under = new Set(); { const h = K.at.get(HEAD); K.list.forEach((j, i) => { let k = j.parent; while (k >= 0) { if (k === h) { under.add(i); break; } k = K.list[k].parent; } }); }
    const basis = (x, n) => { const xx = x.clone().normalize(), nn = n.clone().addScaledVector(xx, -n.dot(xx)).normalize(); return new Q().setFromRotationMatrix(new THREE.Matrix4().makeBasis(xx, new V3().crossVectors(nn, xx), nn)); };
    for (const L of legs) { L.b1 = basis(L.r1, L.n0).invert(); L.b2 = basis(L.r2, L.n0).invert(); }
    const par = (n) => K.list[J(n).parent];
    // the two long bones of a leg from hip or shoulder H to the middle hand's upper end `can` (turned by Dc), its knee or elbow toward `pole`: their turns, the ankle's (it takes the share L.of of the bend), and how far the leg is too short
    function bent(L, H, can, Dc, pole) {
        let Da = Dc, D1, D2, far = 0; const l1 = L.r1.length(), l2 = L.r2.length();
        for (let it = 0; it < 3; it++) {
            const v = can.clone().sub(L.r3.clone().applyQuaternion(Da)).sub(H), d0 = v.length(), d = clamp(d0, Math.abs(l1 - l2) + 1e-4, 0.9995 * (l1 + l2)); far = d0 - d; v.normalize();
            const q = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - q * q)), side = pole.clone().addScaledVector(v, -pole.dot(v)).normalize(), k = v.clone().multiplyScalar(q).addScaledVector(side, h), n1 = new V3().crossVectors(side, v).normalize();
            D1 = basis(k, n1).multiply(L.b1); D2 = basis(v.clone().multiplyScalar(d).sub(k), n1).multiply(L.b2);
            Da = D2.clone().multiply(partOf(D2.clone().invert().multiply(Dc), L.of, L.hind ? -1 : 1));
        }
        return { D1, D2, Da, far };
    }

    // the pieces of the tail, root to tip, as they lie at rest, and how thick it is with its fur
    const tip = K.at.has('socket_tail_tip') ? p0('socket_tail_tip').clone().sub(p0(TAIL.at(-1))) : p0(TAIL.at(-1)).clone().sub(p0(TAIL.at(-2))), TL = TAIL.map((n, i) => (i + 1 < TAIL.length ? p0(TAIL[i + 1]).clone().sub(p0(n)) : tip));
    const THICK = L_.tailThick ?? [0.011, 0.011, 0.011, 0.011, 0.0105, 0.010, 0.0095, 0.009];
    // turns of the tail, each against the one before, from where its pieces point; D: how her pelvis is turned against the way she faces
    const tailFrom = (to, D) => { D = D.clone(); return TAIL.map((_, i) => { const [h, e] = to[i], u = new V3(Math.sin(h * R) * Math.cos(e * R), Math.sin(e * R), -Math.cos(h * R) * Math.cos(e * R)), N = between(TL[i].clone().applyQuaternion(D), u).multiply(D), q = D.clone().invert().multiply(N); D = N; return q; }); };

    // ------------------------------------------------------------------------------------------------ a state: what a stance is while it is mixed
    //   hip: a vector, metres against rest, in her place's frame; T: turns of pelvis (against the way she faces), spine, neck, head, each against the one before; S: how far a joint of the trunk is moved off its place, in the frame of the one before
    //   blade: [{ q, s }], foot: [{ at, can, t0, t1, pole, spread, free (1: it goes with the hips, 0: it stands) }], tail: [turns], belly, chest: vectors
    const chain = [...TRUNK, ...NN], nT = TRUNK.length;
    // read off the skeleton as it stands now; B: her place { p, D }
    function measure(B) {
        const inv = B.D.clone().invert(), rel = (n) => par(n).D.clone().invert().multiply(J(n).D);
        const off = (n) => { const j = J(n), u = par(n); return j.p.clone().sub(u.p).applyQuaternion(u.D.clone().invert()).sub(j.off); };
        const o = { hip: J(PEL).p.clone().sub(B.p).applyQuaternion(inv).sub(p0(PEL)), T: chain.map((n, i) => (i ? rel(n) : inv.clone().multiply(J(n).D))), S: chain.map((n, i) => (i ? off(n) : new V3())), belly: new V3(), thigh: new V3(), wide: 0, chest: new V3() };
        o.blade = legs.map((L) => (L.hind ? null : { q: rel(L.blade), s: off(L.blade) }));
        o.foot = legs.map((L) => {
            const c = J(L.can), A = J(L.up).p, B_ = J(L.ank).p, k = J(L.low).p, v = B_.clone().sub(A).normalize(), side = k.clone().sub(A);
            side.addScaledVector(v, -side.dot(v)).normalize();
            return { at: L.r4.clone().applyQuaternion(c.D).add(c.p).sub(B.p).applyQuaternion(inv), can: inv.clone().multiply(c.D), t0: inv.clone().multiply(J(L.toes0[1]).D), t1: inv.clone().multiply(J(L.toes1[1]).D), pole: side.applyQuaternion(J(L.frame).D.clone().invert()), spread: 0, free: 0, up: J(L.frame).D.clone().invert().multiply(J(L.up).D), low: J(L.frame).D.clone().invert().multiply(J(L.low).D) };
        });
        o.tail = TAIL.map((n) => rel(n)); o.face = {};
        return o;
    }
    // the trunk of a state in her place's frame, joint by joint: { name: { p, D } }
    function trunkOf(o) {
        const G = {}; let D = o.T[0].clone(), p = p0(PEL).clone().add(o.hip); G[PEL] = { p: p.clone(), D: D.clone() };
        TRUNK.slice(1).concat(NN).forEach((n, i) => { const j = J(n), u = G[K.list[j.parent].name]; p = j.off.clone().add(o.S[i + 1] ?? new V3()).applyQuaternion(u.D).add(u.p); D = u.D.clone().multiply(o.T[i + 1]); G[n] = { p, D }; });
        return G;
    }
    const mir = (a, s) => (s > 0 || typeof a === 'number' ? a : [a[0], -(a[1] || 0), -(a[2] || 0)]);
    const v3 = (a, s = 1, k = MM) => new V3((a?.[0] ?? 0) * s, a?.[1] ?? 0, a?.[2] ?? 0).multiplyScalar(k);
    function stateOf(r) {
        const o = { hip: v3(r.hip), belly: v3(r.belly), chest: v3(r.chest), thigh: v3(r.thigh), wide: r.wide ?? 0, T: [turnOf(r.hipT ?? 0), ...SP.map((_, i) => turnOf(r.back?.[i] ?? 0)), ...NN.map((_, i) => turnOf(r.neck?.[i] ?? 0))], S: chain.map(() => new V3()) };
        o.blade = legs.map((L) => { if (L.hind) return null; const b = r.blade?.[L.key], c = b ?? r.blade?.F ?? [0, 0, 0], s = b ? 1 : L.side; return { q: turnOf(mir([c[0], c[3] ?? 0, c[4] ?? 0], s)), s: new V3((c[5] ?? 0) * s, c[1] ?? 0, c[2] ?? 0).multiplyScalar(MM) }; });
        o.foot = legs.map((L) => {
            const both = r[L.key[0]] || {}, one = r[L.key] || {}, get = (n, d) => (one[n] !== undefined ? [one[n], 1] : both[n] !== undefined ? [both[n], L.side] : [d, 1]);
            const [at, a] = get('at', null), [hand, h] = get('hand', 0), [toe, t] = get('toe', null), [bend, b] = get('bend', L.hind ? [0.10 * L.side, 0, 1] : [0.15 * L.side, 0, -1]), can = turnOf(mir(hand, h));
            const T_ = (x) => (x == null ? null : turnOf(mir(x, t)));
            return { at: at ? v3(at, a) : L.ball0.clone(), can, t0: T_(toe?.[0]) ?? new Q(), t1: T_(toe?.[1] ?? toe?.[0]) ?? new Q(), pole: new V3(bend[0] * b, bend[1], bend[2]).normalize(), spread: one.spread ?? both.spread ?? 0, free: 0 };
        });
        // (onHead: the paw's place on her own face, in millimetres of the resting animal: it goes where that stance has the head)
        for (const L of legs) { const a = r[L.key]?.onHead; if (a) { const h = trunkOf(o)[HEAD]; o.foot[L.i].at = v3(a).sub(p0(HEAD)).applyQuaternion(h.D).add(h.p); } }
        // (a free leg: hung on the trunk by its angles, each for itself against the chest or the pelvis; where its paw comes to follows from them)
        for (const L of legs) {
            const one = r[L.key]?.free, f = one ?? (r[L.key]?.at ? null : r[L.key[0]]?.free), m = (x) => turnOf(one ? x ?? 0 : mir(x ?? 0, L.side)); if (!f) continue;
            const G = trunkOf(o), F = G[L.frame], pa = L.blade ? { p: p0(L.blade).clone().sub(p0(L.frame)).add(o.blade[L.i].s).applyQuaternion(F.D).add(F.p), D: F.D.clone().multiply(o.blade[L.i].q) } : F, from = L.blade ?? L.frame;
            const H = p0(L.up).clone().sub(p0(from)).applyQuaternion(pa.D).add(pa.p), D = (x) => F.D.clone().multiply(m(x)), k = L.r1.clone().applyQuaternion(D(f.up)).add(H), Dl = D(f.low), Dh = D(f.hand), a = L.r2.clone().applyQuaternion(Dl).add(k), at = L.r3.clone().applyQuaternion(Dl.clone().slerp(Dh, L.of)).add(a).add(L.r4.clone().applyQuaternion(Dh));
            const v = a.clone().sub(H).normalize(), side = k.clone().sub(H); side.addScaledVector(v, -side.dot(v)).normalize();
            Object.assign(o.foot[L.i], { at, can: Dh, t0: D(f.toe?.[0] ?? f.hand), t1: D(f.toe?.[1] ?? f.toe?.[0] ?? f.hand), pole: side.applyQuaternion(F.D.clone().invert()), free: 1 });
        }
        // (every leg's angles against the trunk, for the way into a stance where it carries nothing. carries: 0 in a stance: such a leg, though its paw's place is written)
        { const G = trunkOf(o); for (const L of legs) { const f = o.foot[L.i], F = G[L.frame], pa = L.blade ? { p: p0(L.blade).clone().sub(p0(L.frame)).add(o.blade[L.i].s).applyQuaternion(F.D).add(F.p), D: F.D.clone().multiply(o.blade[L.i].q) } : F, H = p0(L.up).clone().sub(p0(L.blade ?? L.frame)).applyQuaternion(pa.D).add(pa.p);
            const { D1, D2 } = bent(L, H, f.at.clone().sub(L.r4.clone().applyQuaternion(f.can)), f.can, f.pole.clone().applyQuaternion(F.D)), inv = F.D.clone().invert(); f.up = inv.clone().multiply(D1); f.low = inv.multiply(D2); if ((r[L.key]?.carries ?? r[L.key[0]]?.carries) === 0) f.free = 1; } }
        o.face = { ...(r.face || {}) };
        o.tail = r.tailTo ? tailFrom(r.tailTo, o.T[0]) : TAIL.map((_, i) => turnOf(r.tail?.[i] ?? 0));
        return o;
    }
    const cache = new Map(), whole = (r) => (r.like ? { ...whole(L_.stances[r.like]), ...r } : r), stance = (n) => { if (!cache.has(n)) cache.set(n, stateOf(whole(L_.stances[n]))); return cache.get(n); };

    // from one state to another. w: how far each part has come: { hip, back, neck, blade, soft, tail: [8], foot: [4] }; high: how high a paw goes that steps; hip: where the hips are, if something else than the mixture says so
    function between_(a, b, w, high = 0.010, hip = null) {
        const h = hip ?? l_(a.hip, b.hip, w.hip);
        return {
            hip: h, belly: l_(a.belly, b.belly, w.soft), chest: l_(a.chest, b.chest, w.soft), thigh: l_(a.thigh, b.thigh, w.hip), wide: mix(a.wide, b.wide, w.soft),
            T: a.T.map((q, i) => s_(q, b.T[i], i === 0 ? w.hip : i < nT ? mix(w.hip, w.back, i / (nT - 1)) : mix(w.back, w.neck, (i - nT + 1) / NN.length))), S: a.S.map((q, i) => l_(q, b.S[i], w.hip)),
            blade: a.blade.map((q, i) => q && { q: s_(q.q, b.blade[i].q, w.blade), s: l_(q.s, b.blade[i].s, w.blade) }),
            foot: a.foot.map((f, i) => {
                const g = b.foot[i], k = w.foot[i], from = f.free ? f.at.clone().addScaledVector(h, f.free).addScaledVector(a.hip, -f.free) : f.at, to = g.free ? g.at.clone().addScaledVector(h, g.free).addScaledVector(b.hip, -g.free) : g.at;
                const far = from.distanceTo(to), hop = Math.sqrt(Math.max(0, 4 * k * (1 - k))) * Math.min(1, far / 0.03), at = from.clone().lerp(to, k); at.y += hop * high * (0.5 + 0.5 * Math.min(1, far / 0.08));
                // (the long hind foot lies down and stands up WITH THE HIPS, not when its paw takes its step: with the hips down and the foot still upright the hock stood in the hip joint, the leg folded to nothing, and for four pictures the
                // knee turned up through her back)
                const kc = legs[i].hind && Math.abs(b.hip.y - a.hip.y) > 0.03 && f.free < 0.5 && g.free < 0.5 && !hip ? w.hip : k;
                const can = s_(f.can, g.can, kc), dip = high > 0 && far > 0.004 && k > 0 && k < 1 ? qx(20 * R * hop) : null;
                return { at, can: dip ? can.clone().multiply(dip) : can, t0: s_(f.t0, g.t0, k), t1: s_(f.t1, g.t1, k), spread: mix(f.spread, g.spread, k), free: mix(f.free, g.free, k), up: s_(f.up, g.up, k), low: s_(f.low, g.low, k), pole: f.pole.clone().lerp(g.pole, mix(w.hip, k, legs[i].hind ? 0.3 : 0.5)).normalize() };
            }),
            tail: a.tail.map((q, i) => s_(q, b.tail[i], w.tail[i])), face: Object.fromEntries([...new Set([...Object.keys(a.face), ...Object.keys(b.face)])].map((n) => [n, mix(a.face[n] ?? 0, b.face[n] ?? 0, w.neck)])),
        };
    }
    const all = (k) => ({ hip: k, back: k, neck: k, blade: k, soft: k, tail: TAIL.map(() => k), foot: legs.map(() => k) });

    // ------------------------------------------------------------------------------------------------ what she is told
    const lists = { pose: [], look: [], tail: [], face: [] }, inner = quad.animal, ctl = quad.controls;
    const say = (ch, e) => { const a = lists[ch]; while (a.length && a.at(-1).t > e.t) a.pop(); a.push(e); };
    const known = (n) => !!L_.stances?.[n];
    const at_ = (t) => { let n = 'stand'; for (const e of lists.pose) { if (e.t > t + 1e-6) break; n = e.v; } return n; };
    // the way from one stance to another: over those that lie between (rests.ways: { 'stand>loaf': [['sit', 1.3], ['lie', 1.0], ['loaf', .9]] }), each piece with its seconds; pieces run into one another (rests.over of a piece's time)
    const wayTo = (from, to) => L_.ways?.[`${from}>${to}`] ?? [[to, L_.times?.[to] ?? 1.2]];
    function pose(n, o = {}) {
        const W = wayTo(at_(o.at ?? ctl.now), n);
        let q = o.at ?? ctl.now;
        W.forEach(([v, d, more], i) => { const dd = (i === W.length - 1 ? o.in ?? d : d) * (o.slow ?? 1); say('pose', { t: q, v, d: dd, ...(more || {}), ...(o.hold ? { hold: o.hold } : {}) }); q += dd * (1 - (more?.over ?? L_.over ?? 0.42)); });
        return q;
    }
    // WHERE A STANCE STANDS. Its numbers are laid round a place of its own; going into it she keeps the paws that carry her (hold: 'F' the fore ones, 'H' the hind ones, 'FH' all: as little way as can be, or [who, millimetres farther ahead]): the
    // stance is moved there. When she walks on, her place has moved with her (metres in the world, kept with every entry of the list)
    const middle = (n, k) => { const z = legs.filter((L) => k.includes(L.key[0])).map((L) => (n === 'stand' ? L.ball0.z + (rec.stand?.[L.key]?.[1] ?? 0) : stance(n).foot[L.i].at.z)); return z.reduce((a, b) => a + b, 0) / z.length; };
    const settled = (i) => {
        const e = lists.pose[i]; if (e.W) return e.W;
        const u = i ? lists.pose[i - 1] : null, was_ = u ? settled(i - 1) : new V3(), hold = e.hold ?? L_.hold?.[`${u?.v ?? 'stand'}>${e.v}`] ?? L_.hold?.[e.v] ?? 'F', [who, more] = Array.isArray(hold) ? hold : [hold, 0], d = who === 'none' ? more * MM : middle(u?.v ?? 'stand', who) - middle(e.v, who) + more * MM;
        return (e.W = was_.clone().add((e.by ? e.by.clone() : new V3(0, 0, d)).applyQuaternion(qy(quad.clock.body(e.t).th))));
    };
    const moved = (S, d) => (d.lengthSq() < 1e-12 ? S : { ...S, hip: S.hip.clone().add(d), foot: S.foot.map((f) => ({ ...f, at: f.at.clone().add(d) })) });
    const told2 = (t) => { let a = 0, b = 0; for (const e of lists.look) { if (e.t > t) break; const k = smoother((t - e.t) / Math.max(e.d, 1e-3)); a += (e.v[0] - a) * k; b += (e.v[1] - b) * k; } return [a, b]; };
    // how far one entry of the list has come, part by part: hips first, the back with them, the neck a little ahead, the tail after, the paws one after the other
    const parts = (e, t) => {
        if (e.win) { const x = ([a, b], late = 0) => smoother((t - a - late) / (b - a)), W = e.win; return { hip: x(W.body), back: x(W.body), neck: x(W.neck ?? W.body), soft: x(W.body), blade: x(W.fore), tail: TAIL.map((_, i) => x(W.tail ?? W.body, 0.018 * i)), foot: legs.map((L) => x(L.hind ? W.hind : W.fore, L.side < 0 ? (W.first ? -0.01 : 0.015) : 0)) }; }
        // (rests.steps: when each paw goes, in shares of the way; by the stance she goes into, or 'wash>sit' for one that has farther to go than usual: from her mouth to the ground the paw needs six tenths of a second, in two it was a slap)
        const x = (lag, long = 1) => smoother((t - e.t - lag * e.d) / (long * e.d)), steps = (e.S_ ??= e.steps ?? L_.steps?.[`${lists.pose[lists.pose.indexOf(e) - 1]?.v ?? 'stand'}>${e.v}`] ?? L_.steps?.[e.v] ?? { HL: [0.02, 0.42], HR: [0.22, 0.62], FL: [0.30, 0.75], FR: [0.12, 0.60] });
        return { hip: x(0.06, 0.92), back: x(0.04, 0.94), neck: x(0, 0.85), soft: x(0.2, 0.9), blade: x(0.1, 0.9), tail: TAIL.map((_, i) => x(0.10 + 0.028 * i, 0.95)), foot: legs.map((L) => { const [a, b] = steps[L.key] ?? [0.1, 0.8]; return smoother((t - e.t - a * e.d) / ((b - a) * e.d)); }) };
    };
    const D_ = Array.from({ length: 10 }, (_, k) => (t) => 0.55 * Math.sin(TAU * [0.11, 0.09, 0.13, 0.17, 0.21, 0.10, 0.15, 0.19, 0.12, 0.23][k] * t + 1.7 * k + (opts.seed ?? 0)) + 0.45 * Math.sin(TAU * [0.071, 0.053, 0.081, 0.11, 0.137, 0.066, 0.093, 0.121, 0.077, 0.149][k] * t + 2.9 * k));
    // the breath, -1 .. 1: rests.breath: [seconds in, seconds out], the same as the purr's (cat_purr.js: IN, OUT), so that both swell together
    const BR = Array.isArray(L_.breath) ? L_.breath : [0.95, 1.15];
    const breathAt = (t) => { const T = BR[0] + BR[1], u = ((t % T) + T) % T; return u < BR[0] ? -Math.cos(Math.PI * u / BR[0]) : Math.cos(Math.PI * (u - BR[0]) / BR[1]); };

    // ------------------------------------------------------------------------------------------------ A STANCE THAT MOVES IN ITSELF: washing (rests.beats.<name>: { of: seconds a round, keys: [[share of the round, stance, how long the change to it takes]], lick: { from, to, times, nod } }):
    // she licks the paw, draws it over the ear and down over the eye, licks again. (The forearm hardly moves, the head does)
    const beatAt = (n, t) => {
        const b = L_.beats?.[n]; if (!b) return { S: stance(n), lick: 0, nod: 0 };
        const u = ((t / b.of) % 1 + 1) % 1; let S = stance(b.keys.at(-1)[1]);
        for (const [at, m, long] of b.keys) { const k = smoother((u - at) / long); if (k > 0) S = between_(S, stance(m), all(k), 0); }
        const l = b.lick, x = clamp((u - l.from) / (l.to - l.from), 0, 1), on = ss(0, 0.12, x) * (1 - ss(0.88, 1, x)), c = TAU * x * l.times;
        return { S, lick: on * (0.5 - 0.5 * Math.cos(c)), nod: -on * (l.nod ?? 5) * Math.sin(c) };
    };

    // ------------------------------------------------------------------------------------------------ a state laid onto the skeleton
    function lay(S, B, t, on, look, nod = 0, floor = null) {
        const D0 = J(HEAD).D.clone(), kids = [...under].map((i) => [i, K.list[i].D.clone(), K.list[i].own ? 1 : 0, K.list[i].shift]);
        const at = p0(PEL).clone().add(S.hip).applyQuaternion(B.D).add(B.p), u = par(PEL), here = J(PEL).off.clone().applyQuaternion(u.D).add(u.p);
        // breath: the ribs rise, the belly comes out; the back follows by a hair
        const deep = (1 + 0.7 * (quad.purr?.level ?? 0)) * breathAt(t) * on;
        let D = B.D.clone().multiply(S.T[0]);
        K.set(PEL, D, at.sub(here));
        SP.forEach((n, i) => { D = D.clone().multiply(S.T[i + 1]); K.set(n, D, S.S[i + 1].clone().add(new V3(0, 0.00042 * deep, 0)).applyQuaternion(par(n).D)); });
        // neck and head: as the stance has them, then turned toward what she looks at: the whole turn at the head, less and less down the neck
        const sh = L_.look ?? [0.12, 0.36, 0.68, 1], sp = L_.pitch ?? [0.05, 0.22, 0.50, 1], ya = look[0] + 1.3 * D_[0](t) * on, pi = look[1] + 1.0 * D_[1](t) * on;
        NN.forEach((m, i) => {
            const q = par(m).D.clone().multiply(S.T[nT + i]);
            const y = (sh[i] - (i ? sh[i - 1] : 0)) * ya * R, p = (sp[i] - (i ? sp[i - 1] : 0)) * pi * R + (i === NN.length - 1 ? 0.7 : i === NN.length - 2 ? 0.3 : 0) * nod * R, lat = new V3(1, 0, 0).applyQuaternion(q);
            K.set(m, new Q().setFromAxisAngle(YAX, y).multiply(new Q().setFromAxisAngle(lat, p)).multiply(q), S.S[nT + i].clone().applyQuaternion(par(m).D));
        });
        const turn = J(HEAD).D.clone().multiply(D0.invert());
        for (const [i, Do, own, sf] of kids) { const k = K.list[i]; if (own) { k.own = turn.clone().multiply(Do); if (sf) k.shift = sf.clone().applyQuaternion(turn); } K.place(i); }
        // the legs
        const miss = [];
        for (const L of legs) {
            const f = S.foot[L.i];
            if (L.blade) { const b = S.blade[L.i], pa = par(L.blade); K.set(L.blade, pa.D.clone().multiply(b.q), b.s.clone().add(new V3(L.side * 0.0009 * deep, 0, 0)).applyQuaternion(pa.D)); }
            const Fr = J(L.frame).D, Dc = B.D.clone().multiply(f.can), ball = f.at.clone().applyQuaternion(B.D).add(B.p), H = K.place(K.at.get(L.up)).p.clone();
            if (floor !== null) ball.y += Math.max(0, floor + 0.0065 - ball.y - L.r5.clone().applyQuaternion(B.D.clone().multiply(f.t0)).y);          // (a paw that folds hangs on its toes for a moment: it is lifted by as much)
            const can = ball.clone().sub(L.r4.clone().applyQuaternion(Dc));
            // (on the way out of a tuck, wrist close to the shoulder, knee or elbow points where the leg's angles have it: by the stance's own pole her elbow flicked out by five centimetres and back)
            const pole = f.pole.clone().normalize().lerp(L.r1.clone().normalize().applyQuaternion(f.up), ss(0, 0.35, f.free)).applyQuaternion(Fr); let { D1, D2, Da, far } = bent(L, H, can, Dc, pole);
            // (getting up, breast still low and the paw already set, her elbow went a finger into the ground: it swings outward and up as far as it must)
            if (!L.hind && floor !== null) for (let it = 0; it < 5; it++) { const d = floor + 0.013 - H.y - L.r1.clone().applyQuaternion(D1).y; if (d < 3e-4) break; pole.normalize(); pole.y += 1.4 * d / L.r1.length() + 0.02; ({ D1, D2, Da, far } = bent(L, H, can, Dc, pole)); }
            // (a leg that carries nothing goes by its angles against the trunk: no point on the ground holds it, and nothing can turn over on the way)
            const e = smoother((L.hind ? 1.8 : 3.2) * f.free);
            if (e > 0) { D1 = s_(D1, Fr.clone().multiply(f.up), e); D2 = s_(D2, Fr.clone().multiply(f.low), e); Da = D2.clone().multiply(partOf(D2.clone().invert().multiply(Dc), L.of, L.hind ? -1 : 1)); }
            // (and where such a leg would go through the ground it lies on it: turned up about hip or shoulder until knee, ankle and paw are over it. A foreleg whose elbow lies lifts its forearm about the elbow: on the way under her breast the paw hangs down on its toes, and turned
            // about the shoulder the elbow went into the ground as the paw came out)
            const Wl = new Q();
            if (e > 0 && floor !== null) for (let it = 0; it < 6; it++) {
                const k = L.r1.clone().applyQuaternion(D1).add(H), a = L.r2.clone().applyQuaternion(D2).add(k), b = L.r3.clone().applyQuaternion(Da).add(a).add(L.r4.clone().applyQuaternion(Dc)); let low = 1e-4, P = null;
                const tips = L.r5.clone().applyQuaternion(Wl.clone().multiply(B.D).multiply(f.t0)).add(b);
                for (const [p, r_] of [[k, L.hind ? 0.018 : 0.014], [a, 0.013], [b, 0.0105], [tips, 0.0065]]) { const d = floor + r_ - p.y; if (d > low) { low = d; P = p; } }
                if (!P) break;
                const arm = !L.hind && P !== k, v = P.clone().sub(arm ? k : H), l = v.length(), y = clamp(v.y + low * Math.min(1, 5 * e), -0.97 * l, 0.97 * l), X = between(v, new V3(v.x, 0, v.z).multiplyScalar(Math.sqrt(l * l - y * y) / Math.max(Math.hypot(v.x, v.z), 1e-5)).setY(y));
                if (!arm) D1.premultiply(X);
                D2.premultiply(X); Da.premultiply(X); Dc.premultiply(X); Wl.premultiply(X);
            }
            K.set(L.up, D1); K.set(L.low, D2); K.set(L.ank, Da);
            // (the thigh's outer mass, on the twist joint in its middle: pressed outward where she lies or sits on her folded legs: thigh: [out, up, ahead] mm, against the pelvis)
            const mass = L.hind ? L.up.replace('femur', 'femur_twist') : null;
            if (mass && S.thigh && K.has(mass)) K.set(mass, D1, new V3(L.side * S.thigh.x, S.thigh.y, S.thigh.z).applyQuaternion(Fr));
            // (what the two bones cannot reach the ankle makes up, so that the paw stays where it is)
            const a = J(L.ank), c = J(L.can);
            K.set(L.can, Dc, can.clone().sub(c.off.clone().applyQuaternion(a.D).add(a.p)).multiplyScalar(1 - e));
            L.toes0.forEach((m, i) => { const w = qy(L.side * (i - 1.5) * f.spread * R); K.set(m, Wl.clone().multiply(B.D).multiply(f.t0).multiply(w)); K.set(L.toes1[i], Wl.clone().multiply(B.D).multiply(f.t1).multiply(w)); });
            miss.push(far);
        }
        // (its end is never quite still: the last four pieces wander a little, now and then the tip lifts)
        TAIL.forEach((m, i) => { const f = Math.max(0, i - 3) / 4; piece(i, qy(f * (3.5 * D_[6](1.3 * t - 0.1 * i) + 4 * ss(0.35, 0.9, D_[8](t)) * Math.sin(TAU * (0.7 * t - 0.12 * i))) * on * R).multiply(par(m).D).multiply(S.tail[i])); });
        return miss;
    }
    // THE TAIL LIES ON THE GROUND where it would go through it: a piece whose end is too low is turned up until it lies, softly; what comes after goes on from there
    function tailDown(floor) {
        const W = new Q();
        TAIL.forEach((m, i) => {
            const Dt = W.clone().multiply(J(m).D); piece(i, Dt);
            const a = J(m).p, v = TL[i].clone().applyQuaternion(Dt), l = v.length(), low = floor + THICK[i], d = a.y + v.y - low, y = low + 0.5 * (d + Math.sqrt(d * d + 9e-6)) - a.y;
            // (a piece high over the ground is left alone: held to 0.98 of its length in height, a tail that stood straight up was bent to 79 degrees, and jumped by 22 when a piece passed the upright)
            if (d < 0.03 && y > v.y + 1e-6) { const h = Math.hypot(v.x, v.z), y1 = clamp(y, -0.98 * l, Math.max(0.98 * l, v.y)), k = Math.sqrt(l * l - y1 * y1) / Math.max(h, 1e-5), X = between(v, new V3(v.x * k, y1, v.z * k)); W.premultiply(X); piece(i, X.multiply(Dt)); }
        });
    }
    // THE CROUP COMES UP WITH THE TAIL (rests.croup: { joints: the helpers that carry the skin before it, mm: how far they rise when it stands straight up, root: how far its first joint does }): that joint lies inside her rump; in life the back runs level into the raised tail
    function piece(i, D) {
        if (i || !L_.croup) return K.set(TAIL[i], D);
        const P = par(TAIL[0]).D, u = TL[0].clone().applyQuaternion(P.clone().invert().multiply(D)), k = MM * smoother((Math.atan2(u.y, -u.z) - Math.atan2(TL[0].y, -TL[0].z)) / (50 * R)), up = (mm) => new V3(0, mm * k, 0).applyQuaternion(P);
        for (const n of L_.croup.joints || []) if (K.has(n)) K.set(n, P, up(L_.croup.mm));
        return K.set(TAIL[0], D, up(L_.croup.root ?? L_.croup.mm));
    }

    // ------------------------------------------------------------------------------------------------ HOW THE TAIL IS CARRIED while she stands and goes (rests.tail: { level, up, low }: where each piece points): it follows late what the hips do, more the farther it is from them
    const CARRY = L_.tail ?? { level: [[0, -10], [0, -24], [0, -32], [0, -28], [0, -14], [0, 4], [0, 20], [0, 32]] };
    function carry(t, B) {
        const c = quad.clock.at('c', t), om = quad.clock.at('om', t), th = quad.clock.body(t).th;
        let to = CARRY.level.map((a) => a.slice());
        for (const e of lists.tail) { if (e.t > t) break; const w = CARRY[e.v] ?? CARRY.level; to = to.map((a, i) => { const k = smoother((t - e.t - 0.05 * i * e.d) / e.d); return [mix(a[0], w[i][0], k), mix(a[1], w[i][1], k)]; }); }
        // (heading and height of every piece; the heading trails when she turns, and swings once a step cycle, the height twice)
        const q = tailFrom(to.map(([h, e], i) => {
            const f = (i + 1) / TAIL.length, late = quad.clock.body(Math.max(0, t - 0.07 * (i + 1))).th, turnBy = Math.atan2(Math.sin(late - th), Math.cos(late - th)) / R;
            return [h + turnBy + om * (1.5 + 7.5 * f) * Math.sin(TAU * (c - 0.10 - 0.055 * i)) + (1 - om) * 3.5 * f * D_[4](1.6 * t - 0.12 * i), e + om * (0.6 + 2.6 * f) * Math.sin(TAU * (2 * c - 0.10 - 0.09 * i)) + (1 - om) * 3 * f * D_[5](1.4 * t - 0.12 * i)];
        }), B.D.clone().invert().multiply(J(PEL).D));
        TAIL.forEach((m, i) => piece(i, par(m).D.clone().multiply(q[i])));
    }

    // ------------------------------------------------------------------------------------------------ HER LINE ON FOUR FEET (rests.withers: mm): a house cat's back is level, the blades' tops its highest point; as she is bound the withers are a dip before a high rump. Back and blades go up by so much, the upper arms do not:
    // the legs stay exactly where the walking program has put them
    // and SHE GLIDES (rests.steady: { mm, at }): twice a step cycle, when her forelegs are spread, the chest sinks between the blades; back, neck and head do not go down with it (they had, by 20 mm). mm: how much is given back, at: where in the cycle the chest is highest; in the walk alone
    let lifted = 0;                                                    // (how much the back over the forelegs stands higher than the walking program has it, metres)
    function withers(t, on) {
        const h = (L_.withers ?? 0) * MM * (1 - on), B = quad.clock.blend(t), walk = (B.g0 === 0 ? 1 - smoother(B.w) : 0) + (B.g === 0 ? smoother(B.w) : 0), G = L_.steady, d = G ? -G.mm * MM * walk * quad.clock.at('om', t) * (1 - on) * Math.cos(2 * TAU * (quad.clock.at('c', t) - G.at)) : 0;
        lifted = 0.85 * (h + d); if (Math.abs(h) + Math.abs(d) < 1e-6) return;
        const up = (n, k) => { const j = J(n); j.shift = (j.shift ? j.shift.clone() : new V3()).add(new V3(0, k, 0)); };
        up('spine_2', 0.15 * (h + d)); up('spine_3', 0.35 * (h + d)); up('spine_4', 0.35 * (h + d)); up('spine_5', 0.05 * h + 0.15 * d); up(NN[0], -0.25 * h); up(NN[1], -0.25 * h);
        for (const L of legs) if (L.blade) up(L.up, -lifted);
        for (let i = 0; i < K.list.length; i++) K.place(i);
    }

    // THE BLADES RISE AND SINK IN TURN: the trunk hangs between its forelegs, so the blade of the leg that carries stands out above the back, most in the middle of its stand (rests.blades: mm). Blade up, upper arm as much down: the leg does not know of it
    function blades(t, k) {
        if (k < 1e-3 || !L_.blades) return;
        for (const L of legs) if (L.blade) {
            const F = quad.clock.foot(quad.legs[L.i], t), h = F.down ? L_.blades * MM * k * Math.sin(Math.PI * clamp(F.x, 0, 1)) ** 2 : 0;
            for (const [n, q] of [[L.blade, h], [L.up, -h]]) { const j = J(n); j.shift = (j.shift ? j.shift.clone() : new V3()).add(new V3(0, q, 0)); }
        }
        for (let i = 0; i < K.list.length; i++) K.place(i);
    }

    // ------------------------------------------------------------------------------------------------ WHAT HANGS: belly and breast on their two joints: breath, the swing that comes after every step, and what the ground does to them when she lies
    const ACROSS = (n) => { const v = new V3(1, 0, 0).applyQuaternion(J(n).q0.clone().invert()), a = [v.x, v.y, v.z].map(Math.abs); return 'xyz'[a.indexOf(Math.max(...a))]; };       // which of a joint's own axes runs across her
    function soft(t, S, on) {
        const c = quad.clock.at('c', t), om = quad.clock.at('om', t) * (1 - on), br = breathAt(t) * (1 + 0.7 * (quad.purr?.level ?? 0)), W = L_.swing ?? { side: 4.2, up: 2.6, late: 0.16 };
        for (const [n, a, b, v, k] of [['breath_belly', 'spine_1', 'spine_2', S?.belly, 1], ['breath_chest', 'spine_4', 'spine_4', S?.chest, 0.3]]) {
            if (!K.has(n)) continue;
            const A = J(a), Z = J(b), D = A.D.clone().slerp(Z.D, 0.5), o = (X) => p0(n).clone().sub(X.p0).applyQuaternion(X.D).add(X.p), at = o(A).lerp(o(Z), 0.5).add(new V3(0, n === 'breath_chest' ? -lifted : 0, 0)), pa = par(n), d = v ? v.clone().multiplyScalar(on) : new V3();
            d.x += k * om * W.side * MM * Math.sin(TAU * (c - W.late)); d.y += k * om * W.up * MM * Math.sin(TAU * (2 * c - 2 * W.late)) - (1 - 0.8 * on) * (k * 0.0016 + (1 - k) * 0.0008) * br;               // (lying on it her belly cannot sink: there back and shoulders rise instead)
            K.set(n, D, at.add(d.applyQuaternion(D)).sub(J(n).off.clone().applyQuaternion(pa.D).add(pa.p)));
            // (lying on it her belly goes wide: rests.stances.<name>.wide, a share of its width, across her)
            if (n === 'breath_belly') J(n).b.scale[ACROSS(n)] = 1 + (S?.wide ?? 0);
        }
    }

    // ------------------------------------------------------------------------------------------------ FACES (rests.faces.<name>: { joint: [fold, side, twist degrees round its own axes, and a way in mm of the resting head] }): lips, tongue, jaw, lids, brow, ears, nose together
    const FA = L_.faces || {}, JAW = rec.jaw ?? 'jaw';
    // A FACE MAY CARRY NECK AND HEAD TOO (rows with their names, on top of what the stance says): in a wide yawn she puts her neck forward and her head back, so that the chin comes free of her breast. (Sitting, the lower jaw would go 20 mm into it.) Then all that hangs on the neck goes along
    const carried = new Set(under); { const h = K.at.get(NN[0]); K.list.forEach((j, i) => { for (let k = i; k >= 0; k = K.list[k].parent) if (k === h) { carried.add(i); break; } }); }
    // degrees the jaw stands open by now
    const jawTurn = () => { if (!K.has(JAW)) return 0; const j = J(JAW), q = par(JAW).D.clone().invert().multiply(j.D), a = new V3(0, 0, 1).applyQuaternion(j.q0); return 2 * Math.atan2(Math.sign(q.w || 1) * (q.x * a.x + q.y * a.y + q.z * a.z), Math.abs(q.w)) / R; };
    function faces(t, lick = 0, own = null) {
        const w = new Map(Object.entries(own || {}));
        for (const e of lists.face) { if (e.t > t) break; const k = smoother((t - e.t) / Math.max(e.d, 1e-3)); for (const n of w.keys()) w.set(n, w.get(n) * (1 - k)); if (e.v) w.set(e.v, (w.get(e.v) ?? 0) + k * (e.share ?? 1)); }
        if (lick > 0) w.set('lick', Math.min(1, (w.get('lick') ?? 0) + lick));
        const sum = new Map(), add = (row, k, but = '') => { for (const [j, a] of Object.entries(row)) if (j !== but) { const s = sum.get(j) ?? [0, 0, 0, 0, 0, 0]; a.forEach((v, i) => { s[i] += k * v; }); sum.set(j, s); } };
        for (const [n, k] of w) if (k > 1e-3 && FA[n]) add(FA[n], k);
        // WHATEVER ELSE OPENS HER JAW (animal.mouth(24), a bite, chewing: the shared program's): lips, tongue and nose go with it by her own rows, rests.faces.half and .gape, half open and as wide as it goes. What that program gave them is taken back first: a llama's lips, they pushed the whisker pads over
        // her nose, and a tongue turned about the wrong axis
        const g = jawTurn(), h = FA.half?.jaw?.[0], wide = FA.gape?.jaw?.[0];
        if (g > 0.3 && h && wide) {
            for (const i of [...under].sort((a, b) => a - b)) { const n = K.list[i].name; if (/^(lip_|tongue_)/.test(n)) K.set(n, par(n).D.clone()); }
            const u = clamp((g - h) / (wide - h), 0, 1.1); add(FA.half, Math.min(1, g / h) * (1 - u), 'jaw'); add(FA.gape, u, 'jaw');
        }
        if (!sum.size) return;
        // (parents first: what hangs on a turned joint goes along)
        const went = new Map();
        for (const i of [...(NN.some((n) => sum.has(n)) ? carried : under)].sort((a, b) => a - b)) {
            const j = K.list[i], u = K.list[j.parent], g = went.get(j.parent), was = j.D.clone(), D = j.own ? (g ? g.clone().multiply(j.D) : j.D.clone()) : u.D.clone(), sh = j.shift ? (g ? j.shift.clone().applyQuaternion(g) : j.shift.clone()) : new V3(), a = sum.get(j.name);
            if (a) { const m = j.name.endsWith('_R') ? -1 : 1; D.multiply(j.q0.clone().multiply(qz(a[0] * R)).multiply(qy(m * a[1] * R)).multiply(qx(m * a[2] * R)).multiply(j.q0.clone().invert())); sh.add(new V3(m * (a[3] ?? 0), a[4] ?? 0, a[5] ?? 0).multiplyScalar(MM).applyQuaternion(u.D)); }
            j.own = D; j.shift = sh; K.place(i); went.set(i, D.clone().multiply(was.invert()));
        }
    }

    // HOW HER LIDS TRAVEL: they meet on an arch high up. The lower one comes first, with the cheek under it, two thirds of the way; the upper one stays round and sinks the last third at the end: half shut the eye smiles. (Upper lid first, she glared from the
    // first moment; both at one pace, the upper line was a slanting bar: a scowl.) And no farther than shut, whatever blink, sleep and smile ask for together
    // AWAKE her upper lid lies a part of its way down already (rests.lids.up, .2: a fifth): in the file her eyes are as wide as they go, and she stared
    const U0 = L_.lids?.up ?? 0, LIDS = ['_L', '_R'].flatMap((s) => [['lid_up' + s, rec.lid?.up, (x) => U0 + (1 - U0) * x ** 2.2], ['lid_lo' + s, rec.lid?.low, (x) => 1 - (1 - x) ** 2]]).filter(([n, a]) => a && K.has(n));
    // THE SLIT LIES LEVEL (rests.lids: { roll: degrees }): the eye itself is set aslant, its inner corner low; half shut along that slant she scowls. In life the upper lid comes down more at its outer end and the lower one rises more at its inner end: both lids roll a little about the
    // line of sight, most when half shut, not at all open or shut (the corners stand still, and shut the two edges must meet)
    function lidPath() {
        for (const [n, full, f] of LIDS) {
            const j = J(n), u = par(n).D, ax = new V3(0, 0, 1).applyQuaternion(j.q0), q = u.clone().invert().multiply(j.D); if (q.w < 0) q.set(-q.x, -q.y, -q.z, -q.w);
            const a = 2 * Math.atan2(q.x * ax.x + q.y * ax.y + q.z * ax.z, q.w), x = a / (full * R); if (x <= 1e-4 && f(0) === 0) continue;
            const x1 = clamp(x, 0, 1), see = new V3(1, 0, 0).applyQuaternion(j.q0), roll = (L_.lids?.roll ?? 0) * R * Math.sin(Math.PI * x1) * (n.endsWith('_R') ? 1 : -1) * (Math.sign(see.z) || 1);
            K.set(n, u.clone().multiply(new Q().setFromAxisAngle(see, roll)).multiply(new Q().setFromAxisAngle(ax, full * R * f(x1) - a)).multiply(q), j.shift);
        }
    }

    // ------------------------------------------------------------------------------------------------ A LEAP (rests.leap: seconds and the names of its stances): she looks and crouches; the forehand goes up, forelegs folded; the hind legs push till they are one line with the back; in the air
    // the forelegs reach, the hind ones are drawn up; forepaws land, the back bends, the hind paws come down close behind them; she gives, and stands. Her hips fly as a stone does
    function leap(by, o = {}) {
        const P = { crouch: 0.46, wait: 0.30, push: 0.15, over: 0.03, hind: 0.13, stand: 0.75, stances: ['crouch', 'leap_off', 'leap_air', 'leap_fore', 'leap_hind'], ...(L_.leap || {}) }, t = o.at ?? ctl.now, [C0, OFF, AIR, FORE, HIND] = P.stances, to = new V3(...by);
        const B = stance(OFF).hip.y, C = stance(FORE).hip.y + to.y, rise = C - B, top = Math.max(rise, 0) + P.over, v = Math.sqrt(2 * G_ * top), fly = v / G_ + Math.sqrt(2 * (top - rise) / G_);
        const t0 = t + P.crouch + (o.wait ?? P.wait), t1 = t0 + P.push, t2 = t1 + fly, t3 = t2 + P.hind, path = { t0, t1, t2, t3, v, i: 0 };
        say('pose', { t, v: C0, d: P.crouch, hold: 'FH' }); path.i = lists.pose.length - 1;
        say('pose', { t: t0 - 0.07, v: OFF, d: P.push, hold: 'H', high: 0, path, win: { body: [t0 - 0.05, t1 + 0.02], neck: [t0 - 0.05, t1], fore: [t0 - 0.07, t0 + 0.11], hind: [t0, t1 + 0.01] } });
        say('pose', { t: t1 - 0.03, v: AIR, d: fly, hold: ['none', 0], high: 0, path, win: { body: [t1 - 0.01, mix(t1, t2, 0.62)], fore: [t1 - 0.03, mix(t1, t2, 0.60)], hind: [t1 - 0.03, t1 + 0.07], first: 1 } });          // (they trail behind her, stretched, for half the flight)
        say('pose', { t: mix(t1, t2, 0.36), v: FORE, d: fly, by: to, high: 0, path, win: { body: [mix(t1, t2, 0.36), t2 + 0.05], fore: [mix(t1, t2, 0.40), t2], hind: [mix(t1, t2, 0.42), t2 + 0.03] } });
        say('pose', { t: t2 - 0.04, v: HIND, d: P.hind, hold: 'F', high: 0, path, win: { body: [t2 - 0.03, t3 + 0.07], fore: [t2, t2 + 0.08], hind: [t2 - 0.04, t3] } });
        say('pose', { t: t3 + 0.10, v: 'stand', d: P.stand, hold: 'H', high: 0.014, steps: { HL: [0, 0.3], HR: [0, 0.3], FL: [0.05, 0.50], FR: [0.40, 0.88] } });
        return { off: t1, fore: t2, hind: t3, done: t3 + 0.10 + P.stand };
    }
    // where the hips are between the push and the landing of the hind paws (her place's frame)
    function flown(P, t, back) {
        const h = (k) => stance(lists.pose[P.i + k].v).hip.clone().add(settled(P.i + k).clone().applyQuaternion(back)), [A, B, C, D] = [h(0), h(1), h(3), h(4)], Tf = P.t2 - P.t1, up = new V3(0, 1, 0);
        const v0 = C.clone().sub(B).multiplyScalar(1 / Tf); v0.y = (C.y - B.y) / Tf + 0.5 * G_ * Tf;
        const her = (p, v, q, w, T, u) => { const a = u * u, b = a * u; return p.clone().multiplyScalar(2 * b - 3 * a + 1).addScaledVector(v, T * (b - 2 * a + u)).addScaledVector(q, 3 * a - 2 * b).addScaledVector(w, T * (b - a)); };
        // (the push: up from the first moment, ahead a little later. A curve that also meets the flight's speed dipped 17 mm first, and her knees went down to the ground)
        if (t < P.t1) { const u = clamp((t - P.t0) / (P.t1 - P.t0), 0, 1); return new V3(mix(A.x, B.x, u), A.y + (B.y - A.y) * u ** 1.9, A.z + (B.z - A.z) * u ** 1.5); }
        if (t < P.t2) { const s = t - P.t1; return B.clone().addScaledVector(v0, s).addScaledVector(up, -0.5 * G_ * s * s); }
        const v2 = v0.clone().addScaledVector(up, -G_ * Tf);
        return her(C, v2, D, v2.clone().multiplyScalar(0.12), P.t3 - P.t2, clamp((t - P.t2) / (P.t3 - P.t2), 0, 1));
    }

    // ------------------------------------------------------------------------------------------------ one moment
    const base = quad.motion, waits = [];
    let place = { p: new V3(), D: new Q() }, last = null;
    function stateAt(t, live) {
        // (what lies before the last time she stood still on her own feet is over)
        const A = lists.pose; let i0 = 0, on = 0, nod = 0, lick = 0;
        A.forEach((e, i) => { if (e.t <= t && e.v === 'stand' && t > e.t + 1.4 * e.d) i0 = i + 1; });
        const back = place.D.clone().invert(), o0 = i0 ? settled(i0 - 1).clone().applyQuaternion(back) : new V3();
        let S = moved(live, o0), floor = o0.y;
        for (let i = i0; i < A.length && A[i].t <= t; i++) {
            const e = A[i], w = parts(e, t), d = settled(i).clone().applyQuaternion(back), Z = e.v === 'stand' ? null : beatAt(e.v, t - e.t), b = moved(Z ? Z.S : live, d);
            S = between_(S, b, w, e.high, e.path && t >= e.path.t0 && t <= e.path.t3 ? flown(e.path, t, back) : null);
            if (e.rise) S.hip.y += e.rise * MM * 4 * w.hip * (1 - w.hip);                              // (rolling over she goes over the edge of her ribs)
            on = mix(on, Z ? 1 : 0, w.hip); nod = mix(nod, Z?.nod ?? 0, w.neck); lick = mix(lick, Z?.lick ?? 0, w.neck); floor = mix(floor, d.y, w.hip);
        }
        // (in the air there is no floor: but the one she leaves counts until she is clear of it)
        const l = A.findLast((e) => e.t <= t)?.path, air = l && t >= l.t0 && t <= l.t3 + 0.1;
        return { S, on, nod, lick, floor, ground: air && t > l.t1 + 0.12 ? null : place.p.y + (air ? settled(l.i).y : floor) };
    }
    function motion(t) {
        while (waits.length && waits[0].t <= t) { const w = waits.shift(); ctl.now = w.t; w.f(); }
        const r = base(t), root = J('root');
        place = { p: root.p.clone(), D: root.D.clone() };
        carry(t, place);
        let k = -1; lists.pose.forEach((e, i) => { if (e.t <= t) k = i; });
        const e = lists.pose[k], idle = k < 0 || (e.v === 'stand' && t > e.t + 1.4 * e.d);
        let on = 0, S = null, lick = 0, floor = 0, miss = null;
        if (idle) {
            // (on her own feet: only her place may have moved)
            const W = k < 0 ? null : settled(k);
            if (W && W.lengthSq() > 1e-12) { root.shift = (root.shift ? root.shift.clone() : new V3()).add(W); floor = W.y; for (let i = 0; i < K.list.length; i++) K.place(i); }
        } else {
            const live = measure(place), Z = stateAt(t, live), lk = told2(t);
            ({ S, on, lick, floor } = Z);
            miss = lay(S, place, t, on, [lk[0] * on, lk[1] * on], Z.nod, Z.ground);
        }
        withers(t, on);
        blades(t, quad.clock.at('om', t) * (1 - on));
        tailDown(floor);
        soft(t, S, on);
        faces(t, lick, S?.face);
        lidPath();
        K.write(); quad.root.parent && quad.root.parent.updateWorldMatrix(false, true);
        last = { S, on, miss, floor };
        return r;
    }

    // ------------------------------------------------------------------------------------------------ the calls
    const api = quad.animal, was = { pose: inner.pose, look: inner.look, tail: inner.tail, yawn: inner.yawn };
    api.pose = (n, o = {}) => { if (known(n) || n === 'stand') { pose(n, o); if (n === 'stand') was.pose(n, o); } else was.pose(n, o); return api; };
    api.look = (y, p = 0, o = {}) => { say('look', { t: o.at ?? ctl.now, v: [y, p], d: o.in ?? 0.5 }); was.look(y, p, o); return api; };
    api.tail = (n, o = {}) => { if (typeof n === 'string') say('tail', { t: o.at ?? ctl.now, v: n, d: o.in ?? 0.7 }); else was.tail(n, o); return api; };
    api.face = (n, o = {}) => { say('face', { t: o.at ?? ctl.now, v: n, d: o.in ?? 0.4, share: o.share }); return api; };
    // (a yawn: the jaw goes first, half way; then it opens to its end while the skull tips back, the eyes close, the ears turn out; it stays a moment and falls shut faster than it came. yawn({ slow: 1.3, look: [yaw, pitch] }))
    if (FA.yawn) api.yawn = (o = {}) => { const t = o.at ?? ctl.now, k = o.slow ?? 1, l = o.look ?? [0, -24]; if (FA.half) api.face('half', { at: t, in: 0.55 * k }); api.face('yawn', { at: t + 0.34 * k, in: 0.86 * k }); api.look(l[0], l[1], { at: t + 0.24 * k, in: 1.05 * k }); api.face(null, { at: t + 1.72 * k, in: 0.52 * k }); api.look(0, 0, { at: t + 1.62 * k, in: 0.8 * k }); return api; };
    api.hiss = (o = {}) => { const t = o.at ?? ctl.now; api.face('hiss', { at: t, in: 0.14 }); api.face(null, { at: t + (o.long ?? 0.9), in: 0.35 }); return api; };
    api.blink = (o = {}) => { const t = o.at ?? ctl.now, k = o.slow ?? 0; if (!k) { inner.lids(1, { at: t, in: 0.07 }); inner.lids(0, { at: t + 0.1, in: 0.14 }); return api; } inner.lids(0.55, { at: t, in: 0.35 }); inner.lids(1, { at: t + 0.35, in: 0.35 }); inner.lids(0.5, { at: t + 0.95 + 0.25 * k, in: 0.45 }); if (!o.half) inner.lids(0, { at: t + 1.9 + 0.25 * k, in: 0.5 }); return api; };
    api.leap = (by, o = {}) => leap(by, o);                          // (jump is the shared program's own, from rock to rock)
    api.rests = Object.keys(L_.stances || {});
    // (told to go while she rests: she gets up first)
    for (const n of ['speed', 'turn', 'walkTo', 'setHeading']) { const f = ctl[n]; if (!f) continue; ctl[n] = (...a) => { const now = at_(ctl.now); if (now === 'stand' || !(n === 'speed' ? a[0] : true)) return f(...a); const q = pose('stand', { at: ctl.now }); waits.push({ t: q, f: () => f(...a) }); return undefined; }; }
    for (const [t, o] of opts.life?.schedule || []) {
        if (o.pose != null && (known(o.pose) || (o.pose === 'stand' && lists.pose.length))) pose(o.pose, { at: t, in: o.in, slow: o.slow, hold: o.hold });
        if (o.look != null) say('look', { t, v: o.look, d: o.in ?? 0.5 });
        if (typeof o.tail === 'string') api.tail(o.tail, { at: t, in: o.in });
        if (o.face !== undefined) api.face(o.face, { at: t, in: o.in, share: o.share });
        for (const n of ['blink', 'yawn', 'hiss']) if (o[n]) api[n]({ at: t, ...(typeof o[n] === 'object' ? o[n] : n === 'blink' ? { slow: o[n] === true ? 0 : o[n] } : {}) });
        if (o.lids != null) inner.lids(o.lids, { at: t, in: o.in ?? 0.2 });                              // (said again in its turn: a blink before it takes back what the shared program had heard of later seconds)
        if (o.leap) leap(o.leap, { at: t, wait: o.wait });
    }
    quad.motion = motion;
    quad.rests = { measure, stateOf, lay, stateAt, trunkOf, legs, lists, degreesOf, chain, stance, get last() { return last; }, get place() { return place; } };
    return quad;
}
