// tail_off.js: A TAIL THAT COMES OFF, as lizards do it: along a plane that was always there, at one of its rings, without blood; it goes on by itself for a while; and a new one grows: shorter, plain, without bands.
// Called by squamate.js for any lizard whose numbers bring a tail: { rings, face, first, last }.
//
//   const tail = c.dropTail({ at: 0.15 });          at: 0 the root .. 1 the tip; or { near: [x, y, z] }: the ring just before that place
//   const tail = c.grab([x, y, z], { by });         somebody grabs for her: if there is tail within reach, it breaks before that place, she is gone, and `by` (any object of the scene) has the tail in its hand; else null
//   tail.hold(object, { at: [x, y, z] }); tail.letGo();   into a hand (at: in the object's own frame), and out of it
//   c.regrowTail({ at: 0.03, length: 0.50 });       as if it had grown again long ago (the default: broken right behind the legs, half as long, an even cone); or create({ tail: { regrown: { at, length } } }), create({ tail: 'stump' })
//   c.wholeTail();
//
// NOTHING NEW IS LOADED: her points stay where they are; her triangles are sorted anew at that ring (every level of detail), points that waited in the file close the stump. The shed tail is a small mesh of its own (its share of her points, a face of muscle cones)
// in the same material: one more draw call while there is one. The new tail is her own, drawn in (shorter, quicker to a point), and the skin's program lets the plain grey begin at the break (lizard_skin.js: regrown).
// WHAT IT DOES THEN: it bends as its own nerves tell it: from one full curl to the other, the tip leading, a rest in each curl, quick at first, slower and weaker, with pauses; where that throws it on the ground is found by
// squamate.js settle(): it comes to lie where it rubs least.
import { settle, soft, ease, chance } from './squamate.js';
const THREE = globalThis.THREE;
const TAU = Math.PI * 2, DT = 1 / 60, clamp = (x, a, b) => Math.max(a, Math.min(b, x)), mix = (a, b, k) => a + (b - a) * k;

export function tailCraft(life, opts = {}) {
    const { R, U, P0, S, SM, LEN, N, NF, names, bones, group, seed, controls, extra, forget, measure, tip, thick, placed } = life, Tl = R.tail, V3 = THREE.Vector3, Qt = THREE.Quaternion;
    let mesh = null; group.traverse((o) => { if (o.isSkinnedMesh && !mesh) mesh = o; });
    if (!mesh) return;
    const G = mesh.geometry, A = G.attributes, rings = [];
    // every ring of the tail in order: which piece, which row, its first point, how many points round, how far behind the snout
    Tl.rings.forEach((p, i) => { for (let r = 0; r < p.rows; r++) rings.push({ p: i, r, at: p.at + r * p.cols, n: p.cols, s: p.s[r], edge: !p.steps || r % 2 === 0 }); });
    const pieceOf = (v) => Tl.rings.findIndex((p) => v >= p.at && v < p.at + p.rows * p.cols), first0 = Math.min(...Tl.rings.map((p) => p.at)), face = Tl.face;
    const S_ = (o) => { if (o.s != null) return o.s; const u = clamp(o.at ?? 0.16, 0, 1); return mix(Tl.first, Tl.last, u); };
    /** the ring where it breaks for a place s: the last one in front of it whose plate ends there */
    const ringAt = (s) => rings.filter((q) => q.edge && q.s <= s && q.s >= Tl.first - 1 && q.r > 0 && q.r < Tl.rings[q.p].rows - 1).at(-1) ?? rings.find((q) => q.edge && q.s >= Tl.first);
    let kept = null, now = { state: 'whole' };                                             // the lists as they were before the break; what she wears

    // ------------------------------------------------------------------------------------------- her triangles, level by level
    function levels() {
        const js = life.gltf.parser?.json, L = G.userData?.bestiary_levels ?? [], prim = js?.meshes?.flatMap((m) => m.primitives).find((q) => q.attributes.JOINTS_0 != null && js.accessors[q.attributes.POSITION].count === A.position.count);
        const n0 = prim ? js.accessors[prim.indices].count : G.index.count, count = [[0, n0]];
        let n = n0; for (const l of L) { if (n + 3 * l.triangles > G.index.count) break; count.push([n, 3 * l.triangles]); n += 3 * l.triangles; }                    // (body_lod.js lays all levels into one list, one behind the other)
        return { all: G.index.array, count };
    }
    const rowOf = (v, i) => Math.floor((v - Tl.rings[i].at) / Tl.rings[i].cols);
    /** which side of the ring a triangle lies on: -1 hers, 1 the tail's, 0 across it. pre: the ring's row counts as hers; post: the row the tail begins with */
    function side(t, ring, pre, post) {
        let lo = 1e9, hi = -1e9;
        for (const v of t) { const i = v < first0 ? -1 : pieceOf(v); if (i < 0) return -1; const k = i * 10000 + rowOf(v, i); lo = Math.min(lo, k); hi = Math.max(hi, k); }
        const a = ring.p * 10000 + pre, b = ring.p * 10000 + post;
        return hi <= a ? -1 : lo >= b ? 1 : 0;
    }
    const post = (ring) => (Tl.rings[ring.p].steps ? ring.r + 1 : ring.r);

    /** the break's face over a ring: out = +1 the shed tail's (cones stand out), -1 her stump's (hollows); written into the points from `to` on. get(v): a point of hers at rest */
    function close(ring, row, out, to, P, Nn, T, uvFrom) {
        const p = Tl.rings[ring.p], n = p.cols, F = face.cols, q = new V3(), c = new V3(), pts = [];
        for (let k = 0; k < F; k++) { const x = k / (F - 1) * (n - 1), a = Math.min(n - 2, Math.floor(x)), f = x - a, i = p.at + row * n + a; pts.push(new V3(mix(A.position.getX(i), A.position.getX(i + 1), f), mix(A.position.getY(i), A.position.getY(i + 1), f), mix(A.position.getZ(i), A.position.getZ(i + 1), f)).divideScalar(U)); }
        for (let k = 0; k < F - 1; k++) c.add(pts[k]); c.divideScalar(F - 1);
        const r = pts.reduce((m, v) => m + v.distanceTo(c), 0) / F, big = r / 4.4, X = [];
        // how far a place of the face stands out along the tail: toward her for the cones, into her for the hollows
        const stand = (j, k) => { const f = face.share[j], cone = k % 2 ? 0 : 1, lump = 0.72 + 0.56 * chance(Math.floor(k / 2) % 10, 7 + seed); return big * lump * (out > 0 ? (f > 0.95 ? 0 : f > 0.8 ? -0.18 + 0.10 * cone : f > 0.5 ? (0.10 + Tl.cone * cone) : f > 0.3 ? 0.55 + 0.45 * Tl.cone * cone : f > 0.1 ? 0.50 : 0.62) : (f > 0.95 ? 0 : f > 0.8 ? -0.32 : f > 0.5 ? -(0.40 + Tl.hollow * cone) : f > 0.3 ? -(0.75 + 0.5 * Tl.hollow * cone) : f > 0.1 ? -0.70 : -0.45)); };
        for (let j = 0; j < face.rows; j++) for (let k = 0; k < F; k++) { const kk = k === F - 1 ? 0 : k; X.push(q.copy(pts[kk]).sub(c).multiplyScalar(face.share[j]).add(c).clone().add(new V3(0, 0, out * stand(j, kk)))); }                      // (z runs forward: the tail's face looks at her, hers looks back)
        const Nv = X.map(() => new V3()), e1 = new V3(), e2 = new V3(), tri = [];
        for (let j = 0; j < face.rows - 1; j++) for (let k = 0; k < F - 1; k++) { const a = j * F + k, b = a + 1, d = a + F, e = d + 1; tri.push([a, b, d]); if (face.share[j + 1] > 0) tri.push([b, e, d]); }
        const want = out, fixed = tri.map((t) => { e1.subVectors(X[t[1]], X[t[0]]); e2.subVectors(X[t[2]], X[t[0]]); const nz = e1.cross(e2); const o = nz.z * want < 0 ? [t[0], t[2], t[1]] : t; const s = nz.z * want < 0 ? -1 : 1; for (const v of t) Nv[v].addScaledVector(nz, s); return o; });
        for (let j = 0; j < face.rows; j++) Nv[j * F + F - 1].copy(Nv[j * F].add(Nv[j * F + F - 1]));
        X.forEach((x, i) => { const nn = Nv[i].normalize(); if (!Number.isFinite(nn.x) || nn.lengthSq() < 0.5) nn.set(0, 0, want); P(to + i, x.multiplyScalar(U)); Nn(to + i, nn); T(to + i, nn); });
        return fixed.map((t) => t.map((v) => v + to));
    }
    /** joints and shares of a ring's points for the face's points */
    const sharesOf = (ring, row) => { const p = Tl.rings[ring.p], i = p.at + row * p.cols + (p.cols >> 1); return [0, 1, 2, 3].map((c) => [A.skinIndex.getComponent(i, c), A.skinWeight.getComponent(i, c)]); };

    function take(ring) {
        const { all, count } = levels();
        kept = { index: all.slice() };
        const src = kept.index, tail = [], sh = sharesOf(ring, ring.r), t3 = (a, v, x) => a.setXYZ(v, x.x, x.y, x.z);
        for (let v = 0; v < face.rows * face.cols; v++) for (let c = 0; c < 4; c++) { A.skinIndex.setComponent(face.at + v, c, sh[c][0]); A.skinWeight.setComponent(face.at + v, c, sh[c][1]); }
        const cap = close(ring, ring.r, -1, face.at, (v, x) => t3(A.position, v, x), (v, x) => t3(A.normal, v, x), (v, n) => A.tangent && A.tangent.setXYZW(v, 1, 0, 0, 1));
        count.forEach(([at, n], lv) => {
            const keep = [];
            // a lighter level has fewer rings: it ends at the next one behind the break, with the face inside it
            let pre = ring.r, po = post(ring);
            if (lv) { const rows = new Set(); for (let i = at; i < at + n; i++) { const v = src[i]; if (v >= Tl.rings[ring.p].at && v < Tl.rings[ring.p].at + Tl.rings[ring.p].rows * Tl.rings[ring.p].cols) rows.add(rowOf(v, ring.p)); } pre = po = Math.min(...[...rows].filter((r) => r >= ring.r)); }
            for (let i = at; i < at + n; i += 3) { const t = [src[i], src[i + 1], src[i + 2]], k = side(t, ring, pre, po); if (k < 0) keep.push(...t); else if (!lv && k > 0) tail.push(...t); }
            for (const t of cap) { if (keep.length + 3 > n) break; keep.push(...t); }
            all.set(keep, at); all.fill(0, at + keep.length, at + n);
        });
        for (const k of ['position', 'normal', 'skinIndex', 'skinWeight']) A[k].needsUpdate = true;
        if (A.tangent) A.tangent.needsUpdate = true;
        G.index.needsUpdate = true;
        return tail;
    }

    // ------------------------------------------------------------------------------------------- the shed tail
    class ShedTail {
        constructor(ring, triangles, t) {
            // its own points: hers behind the ring, and a face of cones
            const ids = [...new Set(triangles)].sort((a, b) => a - b), at = new Map(ids.map((v, i) => [v, i])), n = ids.length, nf = face.rows * face.cols, g = new THREE.BufferGeometry(), own = {};
            for (const k in A) { const a = A[k], Ar = a.array.constructor, o = new Ar((n + nf) * a.itemSize); ids.forEach((v, i) => { for (let c = 0; c < a.itemSize; c++) o[i * a.itemSize + c] = a.array[v * a.itemSize + c]; }); own[k] = new THREE.BufferAttribute(o, a.itemSize, a.normalized); }
            const r1 = post(ring), sh = sharesOf(ring, r1), t3 = (a, v, x) => a.setXYZ(v, x.x, x.y, x.z);
            for (let v = 0; v < nf; v++) { for (let c = 0; c < 4; c++) { own.skinIndex.setComponent(n + v, c, sh[c][0]); own.skinWeight.setComponent(n + v, c, sh[c][1]); } for (const k of ['uv', 'uv1']) if (own[k]) for (let c = 0; c < own[k].itemSize; c++) own[k].setComponent(n + v, c, A[k].getComponent(face.at + v, c)); }
            const cap = close(ring, r1, 1, n, (v, x) => t3(own.position, v, x), (v, x) => t3(own.normal, v, x), (v) => own.tangent && own.tangent.setXYZW(v, 1, 0, 0, 1));
            for (const k in own) g.setAttribute(k, own[k]);
            g.setIndex([...triangles.map((v) => at.get(v)), ...cap.flat()]);
            // the same number of joints as she has, so that nothing is made ready anew when it breaks; only its own ones move
            this.j0 = names.findIndex((q, j) => j >= NF && S[j] + LEN[j] > ring.s) ; const bs = mesh.skeleton.bones, mine = new Map();
            const list = bs.map((b) => { const o = new THREE.Bone(); o.name = b.name; o.matrixAutoUpdate = false; mine.set(b.name, o); return o; });
            this.bones = names.slice(this.j0).map((q) => mine.get(q)); this.front = mine.get(names[this.j0 === NF ? 0 : this.j0 - 1]);
            const root = new THREE.Group(); root.name = 'shed_tail'; for (const b of list) root.add(b);
            this.mesh = new THREE.SkinnedMesh(g, mesh.material); this.mesh.name = 'shed_tail_skin'; this.mesh.bind(new THREE.Skeleton(list, mesh.skeleton.boneInverses.map((m) => m.clone())), mesh.bindMatrix);
            this.mesh.castShadow = mesh.castShadow; this.mesh.receiveShadow = mesh.receiveShadow; this.mesh.frustumCulled = false; this.mesh.userData = { ...mesh.userData };
            root.add(this.mesh);
            root.position.copy(group.position); root.quaternion.copy(group.quaternion); root.scale.copy(group.scale);
            this.object = root; this.ring = ring; this.t0 = t; this.held = null; this.triangles = g.index.count / 3;
            // where it lies as it breaks: her own places at that moment
            this.s0 = S[this.j0]; this.K = names.length - this.j0; this.len = LEN.slice(this.j0); this.len[0] = S[this.j0] + LEN[this.j0] - ring.s; this.w = Float64Array.from(thick.slice(this.j0), (r, i) => r * r * this.len[i]); this.r = thick.slice(this.j0);
            this.total = this.len.reduce((a, b) => a + b, 0); this.u = new Float64Array(this.K); let q = 0; for (let i = 0; i < this.K; i++) { this.u[i] = (q + this.len[i] / 2) / this.total; q += this.len[i]; }
            this.states = [this.begin()];
        }
        begin() {
            const p = life.pose, j0 = this.j0, s = p.s, th = new Float64Array(this.K); for (let i = 0; i < this.K; i++) th[i] = p.th[j0 + i] + s.H;
            const f = (S[j0] - this.ring.s), o = new V3(0, 0, f).applyQuaternion(p.Q[j0]).add(p.O[j0]), c = Math.cos(s.H), n = Math.sin(s.H), dz = o.z - (R.snout - R.middle);                           // the break's own place on the ground
            return { x: s.x + o.x * c + dz * n, z: s.z - o.x * n + dz * c, th, th0: th, ph: 0.13, amp: 1 };
        }
        /** how strongly and how fast it still moves, `t` seconds after the break: bursts that grow rarer */
        vigour(t) { const on = t < 7 ? 1 : soft(0.55, 0.42, ((t - 7) / 5.5) % 1) * (0.55 + 0.45 * chance(Math.floor((t - 7) / 5.5), 91 + seed)); return { every: mix(0.46, 1.9, 1 - Math.exp(-t / 9)), k: on * Math.exp(-Math.max(0, t - 5) / 38) }; }
        want(q, t, out) {
            // from one curl to the other: the tip leads by a sixth of the way, a rest in each curl; no two swings alike
            const v = this.vigour(t), half = Math.floor(2 * q.ph), big = 0.78 + 0.38 * chance(half, 71 + seed);
            let a = 0, last = 0;
            for (let i = 0; i < this.K; i++) { const x = Math.sin(TAU * (q.ph + 0.17 * this.u[i])), sq = x / Math.sqrt(x * x + 0.10), k = (0.62 + 0.76 * this.u[i]) * this.len[i] / this.total; a += 4.7 * big * v.k * mix(0.86, 1.04, soft(0, 8, t)) * sq * k; out[i] = (a + last) / 2; last = a; }
            return v;
        }
        lay(th, out) { let x = 0, z = 0; for (let i = 0; i < this.K; i++) { const s = Math.sin(th[i]) * this.len[i], c = Math.cos(th[i]) * this.len[i]; out[2 * i] = x - s / 2; out[2 * i + 1] = z - c / 2; x -= s; z -= c; } return out; }
        step(a, t) {
            const n = { ph: a.ph + DT / this.vigour(t).every, amp: 1 }, c = new Float64Array(this.K), was = this.lay(a.th, new Float64Array(2 * this.K));
            this.want(n, t, c);
            // it bends from the curve it lay in when it broke into its own swings, within a fifth of a second; every joint is slow to follow, as muscle is
            const k = soft(0, 0.20, t), base = a.th[0], th = Float64Array.from(c, (v, i) => { const goal = mix(this.states[0].th0[i] - this.states[0].th0[0], v - c[0], k), old = a.th[i] - base; return base + old + (goal - old) * (1 - Math.exp(-DT / 0.045)); });
            const now = this.lay(th, new Float64Array(2 * this.K)), r = settle(was, now, th, this.w, 2.2);
            n.th = th.map((v) => v + r[2]); n.th0 = a.th0; n.x = a.x + r[0]; n.z = a.z + r[1];
            return n;
        }
        state(t) {
            const x = Math.max(0, t) / DT, i = Math.floor(x); while (this.states.length < i + 2) this.states.push(this.step(this.states[this.states.length - 1], this.states.length * DT));
            const a = this.states[i], b = this.states[i + 1], k = x - i; return { x: mix(a.x, b.x, k), z: mix(a.z, b.z, k), th: a.th.map((v, j) => mix(v, b.th[j], k)), quick: Math.abs(b.th[this.K - 1] - a.th[this.K - 1]) / DT };
        }
        /** into a hand: the break's end hangs on `object` (at: in its frame, metres of the scene), the rest hangs and writhes under it */
        hold(object, o = {}) { this.held = { object, at: new V3(...(o.at ?? [0, 0, 0])), t: this.now ?? this.t0, share: o.share ?? 0.0 }; return this; }
        letGo() { this.held = null; return this; }
        update(t) {
            this.now = t;
            const d = t - this.t0; this.object.visible = d >= 0; if (d < 0) return;
            const s = this.state(d), v = this.vigour(d), q = new Qt(), q2 = new Qt(), Q = new Qt(), p = new V3(), o = new V3(), sc = new V3(1, 1, 1), Y = new V3(0, 1, 0), X = new V3(1, 0, 0), ph = this.states[Math.min(this.states.length - 1, Math.floor(d / DT))].ph;
            // it is thrown up a little where it whips round, most at the tip and at the break, and always lies on the ground with its lowest place
            const lift = this.held ? null : Float64Array.from(this.u, (u) => { const w = clamp(s.quick / 16, 0, 1) * (0.35 + 0.65 * v.k); return w * (5.5 * soft(0.45, 1, u) * (0.6 + 0.4 * Math.sin(TAU * (2 * ph + 0.1))) + 3.0 * soft(0.30, 0, u) * (0.5 + 0.5 * Math.sin(TAU * ph + 1.0))); });
            if (this.held) { this.object.updateWorldMatrix(true, false); const h = this.held, m = h.object.matrixWorld; p.copy(h.at).applyMatrix4(m).applyMatrix4(new THREE.Matrix4().copy(this.object.matrixWorld).invert()).divideScalar(U); } else p.set(s.x, 0, s.z);
            const hang = this.held ? soft(0, 0.35, t - this.held.t) : 0;
            const y0 = (i) => this.r[i] + 0.3;                                              // the height of its middle line where it lies
            for (let i = 0; i < this.K; i++) {
                const j = this.j0 + i, a = s.th[i], next = Math.min(this.K - 1, i + 1);
                if (this.held) {                                                            // gravity draws it down; it swings its curls about the line it hangs in
                    const c = s.th[i] - s.th[0], free = -mix(0.15, 1.36, soft(-0.05, 0.34, this.u[i])) * hang, room = p.y - this.r[next] - 0.3, droop = Math.max(free, -Math.asin(clamp(room / Math.max(this.len[i], 0.5), -0.5, 1))), side_ = c * mix(1, 0.62, hang);
                    Q.setFromAxisAngle(Y, s.th[0]).multiply(q.setFromAxisAngle(X, droop)).multiply(q2.setFromAxisAngle(Y, side_ * Math.cos(droop) + 0.0)); Q.multiply(q.setFromAxisAngle(X, 0.45 * Math.sin(c) * Math.sin(droop)));
                    if (!i) p.addScaledVector(o.set(0, 0, 0), 0);
                } else { const h0 = y0(i) + lift[i], h1 = y0(next) + lift[next]; Q.setFromAxisAngle(Y, a).multiply(q.setFromAxisAngle(X, -Math.atan2(h0 - h1, Math.max(this.len[i], 1)))); p.y = h0; }
                // p is where this piece begins (its front end); the joint itself may lie before the break
                const back = i ? 0 : this.ring.s - this.s0, b = this.bones[i];
                o.set(0, 0, back).applyQuaternion(Q).add(p); const y = this.held ? o.y : p.y + (o.y - p.y);
                b.matrix.compose(new V3(o.x, y, o.z).multiplyScalar(U), Q, sc);
                if (!i) { const f = this.front; const jf = this.j0 === NF ? 0 : this.j0 - 1; f.matrix.compose(new V3(0, 0, P0[jf].z - P0[j].z).add(new V3(0, P0[jf].y - P0[j].y, 0)).applyQuaternion(Q).add(o).multiplyScalar(U), Q, sc); }
                p.addScaledVector(o.set(0, 0, -1).applyQuaternion(Q), this.len[i]);
            }
            this.object.updateMatrixWorld(true);
        }
        dispose() { this.object.removeFromParent(); this.mesh.geometry.dispose(); }
    }

    // ------------------------------------------------------------------------------------------- a tail that grew again: her own points behind the break drawn in, quicker to a point, the joints with them
    function regrow({ at = 0.03, s, length = 0.50 } = {}) {
        whole();
        const ring = ringAt(S_({ at, s })), sc = ring.s, k = length, p = A.position, cz = R.snout - sc, was = { P: A.position.array.slice(), rest: P0.map((v) => v.clone()), inv: mesh.skeleton.boneInverses.map((m) => m.clone()), tip: tip.s };
        // each ring's middle and thickness, then its new place and size
        const L = (R.length - sc) * k, prof = (u) => 0.985 * Math.pow(Math.max(0, 1 - u), 0.74) * mix(1, 0.95, soft(0, 0.05, u)), mid = (r) => { let y = 0, x = 0; const n = r.n - 1; for (let i = 0; i < n; i++) { x += p.getX(r.at + i); y += p.getY(r.at + i); } return [x / n, y / n]; }, size = (r, m) => { let d = 0; const n = r.n - 1; for (let i = 0; i < n; i++) d += Math.hypot(p.getX(r.at + i) - m[0], p.getY(r.at + i) - m[1]); return d / n; };
        const m0 = mid(ring), r0 = size(ring, m0), todo = rings.filter((r) => r.p > ring.p || (r.p === ring.p && r.r >= post(ring))).map((r) => { const m = mid(r); return { r, m, d: size(r, m) }; });
        for (const { r, m, d } of todo) { const u = clamp((r.s - sc) / (R.length - sc), 0, 1), want = r0 * prof(u), f = d > 1e-9 ? want / d : 1, y = want + 0.30 * U; for (let i = 0; i < r.n; i++) { const v = r.at + i; p.setXYZ(v, m[0] + (p.getX(v) - m[0]) * f, mix(m[1], y, soft(0, 0.2, u)) + (p.getY(v) - m[1]) * f, (cz - (cz - p.getZ(v) / U) * k) * U); } }
        p.needsUpdate = true;
        for (let j = NF; j < N; j++) { const q = P0[j], sj = R.snout - q.z; if (sj > sc) { const u = (sj - sc) / (R.length - sc); q.z = cz - (cz - q.z) * k; q.y = mix(q.y, r0 / U * prof(u) + 0.3, soft(0, 0.2, u)); const i = mesh.skeleton.bones.indexOf(bones.get(names[j])); mesh.skeleton.boneInverses[i].makeTranslation(-q.x * U, -q.y * U, -q.z * U); } }
        tip.s = sc + L; measure(); forget(life.at());
        const mat = mesh.material.userData?.lizard; if (mat?.regrown) mat.regrown.value = sc / 10;
        now = { state: 'regrown', s: sc, length, was };
        return now;
    }
    function whole() {
        if (now.was) { A.position.array.set(now.was.P); A.position.needsUpdate = true; now.was.rest.forEach((v, j) => P0[j].copy(v)); now.was.inv.forEach((m, i) => mesh.skeleton.boneInverses[i].copy(m)); tip.s = now.was.tip; const mat = mesh.material.userData?.lizard; if (mat?.regrown) mat.regrown.value = 1e3; }
        if (now.state === 'stump') { G.index.array.set(kept.index); G.index.needsUpdate = true; }
        measure(); forget(life.at()); now = { state: 'whole' };
    }

    // ------------------------------------------------------------------------------------------- what she is told
    extra.push((c) => { life.pose = c; });
    function drop(o = {}) {
        if (now.state === 'stump') return null;
        const t = life.at(); life.update(t);
        const ring = ringAt(o.near ?? S_(o)), lost = take(ring), T = new ShedTail(ring, lost, t);
        (group.parent ?? group).add(T.object); if (!group.parent) { T.object.position.set(0, 0, 0); T.object.quaternion.identity(); T.object.scale.set(1, 1, 1); }
        life.tails.push(T); T.update(t);
        measure(names.findIndex((n, j) => j >= NF && S[j] > ring.s)); now = { state: 'stump', s: ring.s };
        return T;
    }
    /** the place of her tail that lies nearest to a point of the scene: { s: mm behind the snout, far: metres } */
    function nearest(p) {
        life.update(life.at()); group.updateMatrixWorld(true);
        const q = new V3(...(Array.isArray(p) ? p : [p.x, p.y, p.z])), a = new V3(), b = new V3(); let best = { far: 1e9 };
        const end = now.s ?? tip.s;
        for (let j = NF; j < N; j++) { if (S[j] > end) break; bones.get(names[j]).getWorldPosition(a); (j + 1 < N ? bones.get(names[j + 1]).getWorldPosition(b) : b.copy(a)); const ab = b.clone().sub(a), k = clamp(q.clone().sub(a).dot(ab) / Math.max(ab.lengthSq(), 1e-12), 0, 1), d = a.clone().addScaledVector(ab, k).distanceTo(q); if (d < best.far) best = { far: d, s: S[j] + k * LEN[j] }; }
        return best;
    }
    controls.dropTail = (o = {}) => drop(o.near ? { near: nearest(o.near).s - 4 } : o);
    controls.grab = (p, o = {}) => {
        const n = nearest(p), reach = o.reach ?? 0.012 * (life.M() * 1000);
        if (n.far > reach || n.s < Tl.first + 3 || now.state === 'stump') { controls.flee({ from: p }); return null; }
        const T = drop({ near: n.s - (o.before ?? 7) });
        if (T && o.by) T.hold(o.by, o);
        if (o.flee !== false) controls.flee({ from: p, swerve: o.swerve });
        return T;
    };
    controls.regrowTail = (o) => regrow(o); controls.wholeTail = () => whole();
    life.tail = { ringAt, rings, nearest, state: () => now };
    const w = opts.tail;                                                                   // (once everything stands: at the first moment she is asked for)
    if (w === 'stump' || w?.stump) life.first.push(() => { const T = drop(typeof w === 'object' ? w.stump : {}); if (T) { T.dispose(); life.tails.pop(); } });
    else if (w?.regrown) life.first.push(() => regrow(w.regrown === true ? {} : w.regrown));
}
