// machine_cuff.js: WHERE A BARE SOFT ARM ENDS IN A MACHINE'S RUBBER RING.
//   seatArm   his flesh ends on a plane inside the ring: what lies past it goes, what stays rides the ring's joint over its last centimetres, so nothing of it comes out through the collar in any bend; a sucker is there whole or not at all
//   skinHem   his own skin swells over the ring's edge all round and lies on it in a soft, uneven hem. It is HIS SKIN: his surface, his page, his own material, so whatever his skin does (its colours, its wetness) runs on over the rubber
// Both are done once, when the part is put on, on his body as it is then; the part's record says where (extras.bestiary.cuff, metres along the arm from the joint the collar rides):
//     { seat: where the flesh ends, cups: where his suckers end (those the rising skin would bury go), hold: how much of it before that rides the collar alone, ring: { x, rho, r: [...] } the rubber ring: its middle, half its thickness, its crown's distance from the arm's middle in as many directions as there are
//       numbers (the first toward +z, then toward +y), hem: { root: where the skin begins to rise, shoulder: how far before the ring's middle it is highest (in half thicknesses), end: where it lies down on average, wave: how far that wanders, thick, plump: how much higher
//       it swells, here more, there less } }
const THREE = globalThis.THREE;
const { Vector3: V3, Matrix4: M4 } = THREE;
const TAU = 2 * Math.PI, clamp = (x, a, b) => (x < a ? a : x > b ? b : x), soft = (x) => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };

function chainShare(mesh, names) {
    const on = mesh.skeleton.bones.map((b) => names.has(b.name)), si = mesh.geometry.attributes.skinIndex, sw = mesh.geometry.attributes.skinWeight;
    return (i) => { let w = 0; for (let k = 0; k < 4; k++) if (on[si.getComponent(i, k)]) w += sw.getComponent(i, k); return w; };
}
const crownOf = (ring) => (a) => { const x = ((a / TAU) % 1 + 1) % 1 * ring.r.length, i = Math.floor(x), f = x - i; return ring.r[i % ring.r.length] * (1 - f) + ring.r[(i + 1) % ring.r.length] * f; };
const toPart = (mesh, bone, frame) => { const at = mesh.skeleton.bones.indexOf(bone); return at < 0 ? null : frame.clone().multiply(mesh.skeleton.boneInverses[at]).multiply(mesh.bindMatrix); };

// which points hang together: a number for each point (the least of its piece), by the triangles and by points at one place
function pieces(g) {
    const P = g.attributes.position, n = P.count, up = new Int32Array(n).map((_, i) => i), find = (i) => { while (up[i] !== i) { up[i] = up[up[i]]; i = up[i]; } return i; }, join = (a, b) => { a = find(a); b = find(b); if (a < b) up[b] = a; else up[a] = b; };
    const I = g.index.array, at = new Map();
    for (let t = 0; t < I.length; t += 3) { join(I[t], I[t + 1]); join(I[t], I[t + 2]); }
    for (const i of new Set(I)) { const k = `${Math.round(P.getX(i) * 1e6)},${Math.round(P.getY(i) * 1e6)},${Math.round(P.getZ(i) * 1e6)}`; if (at.has(k)) join(i, at.get(k)); else at.set(k, i); }
    return (i) => find(i);
}

export function seatArm(hosts, chain, k0, frame, spec, isCup) {
    // hosts: his skinned meshes; chain: the arm's bones; k0: which of them the collar rides; frame: from that joint's own axes to the part's (x along the arm); -> Map(mesh -> one byte a point: gone)
    const bone = chain[k0], names = new Set(chain.map((b) => b.name)), past = new Set(chain.slice(k0 + 1).map((b) => b.name)), seen = new Map(), out = new Map(), v = new V3(), { seat, hold = 0.022, ring } = spec, crown = ring ? crownOf(ring) : null;
    for (const mesh of hosts) {
        const g = mesh.geometry, P = g.attributes.position, si = g.attributes.skinIndex, sw = g.attributes.skinWeight, to = si && sw && g.index ? toPart(mesh, bone, frame) : null;
        if (!to) continue;
        if (seen.has(P)) { if (seen.get(P)) out.set(mesh, seen.get(P)); continue; }
        const back = to.clone().invert(), mine = chainShare(mesh, names), gone_ = chainShare(mesh, past), cup = isCup(mesh), gone = new Uint8Array(P.count), at = mesh.skeleton.bones.indexOf(bone), on = mesh.skeleton.bones.map((b) => past.has(b.name)), near = new Uint8Array(P.count);
        let n = 0;
        for (let i = 0; i < P.count; i++) {
            const w = mine(i);
            if (w <= 0.5) continue;
            v.fromBufferAttribute(P, i).applyMatrix4(to);
            if (gone_(i) <= 0.5 && v.length() > 0.09) continue;
            near[i] = 1;
            if (v.x > (cup ? spec.cups ?? seat - 0.0005 : seat)) { gone[i] = 1; n++; }
        }
        if (!n) { seen.set(P, null); continue; }
        if (cup) { const of = pieces(g), bad = new Set(); for (let i = 0; i < P.count; i++) if (gone[i]) bad.add(of(i)); for (let i = 0; i < P.count; i++) if (!gone[i] && bad.has(of(i))) gone[i] = 1; }
        for (let i = 0; i < P.count; i++) {
            if (!near[i]) continue;
            v.fromBufferAttribute(P, i).applyMatrix4(to);
            const u = soft((v.x - (seat - hold)) / (0.7 * hold));
            if (!cup && ring && v.x > seat - 0.008) {
                // (inside the ring it is drawn in, so that it never comes out between ring and collar: there one looks at flesh, through the slit, not through him)
                const r = Math.hypot(v.y, v.z), most = crown(Math.atan2(v.y, v.z)) - 1.5 * ring.rho, k = soft((v.x - (seat - 0.008)) / 0.005);
                if (r > most) { const f = (r + (most - r) * k) / r; v.y *= f; v.z *= f; if (!gone[i]) { const q = v.clone().applyMatrix4(back); P.setXYZ(i, q.x, q.y, q.z); v.fromBufferAttribute(P, i).applyMatrix4(to); } }
            }
            if (gone[i] && !cup) { v.x = seat; v.applyMatrix4(back); P.setXYZ(i, v.x, v.y, v.z); }
            let own = -1, least = 0;
            for (let k = 0; k < 4; k++) {
                if (on[si.getComponent(i, k)]) si.setComponent(i, k, at);
                if (si.getComponent(i, k) === at && own < 0) own = k;
                if (sw.getComponent(i, k) < sw.getComponent(i, least)) least = k;
            }
            if (u <= 0) continue;
            if (own < 0) { own = least; si.setComponent(i, own, at); sw.setComponent(i, own, 0); }
            let sum = 0; const w = [0, 1, 2, 3].map((k) => { const x = sw.getComponent(i, k) * (1 - u) + (k === own ? u : 0); sum += x; return x; });
            for (let k = 0; k < 4; k++) sw.setComponent(i, k, w[k] / sum);
        }
        P.needsUpdate = si.needsUpdate = sw.needsUpdate = true;
        seen.set(P, gone); out.set(mesh, gone);
    }
    return out;
}

export function skinHem(mesh, chain, k0, frame, spec, seed = 1) {
    // mesh: his skin's own primitive (called before seatArm: its triangles still whole). One draw call, some 500 triangles; null where there is no skin to draw over
    const g = mesh.geometry, A = g.attributes, bone = chain[k0], to = A.normal && A.uv && g.index ? toPart(mesh, bone, frame) : null;
    if (!to) return null;
    const { ring, hem, hold = 0.022 } = spec, past_ = new Set(chain.slice(k0 + 1).map((b) => b.name)), past = mesh.skeleton.bones.map((b) => past_.has(b.name)), N = 34, UP = [0, 0.13, 0.30, 0.52, 0.76, 1], DOWN = [0.50, 0.80, 0.95, 1], ROWS = UP.length + DOWN.length, H = Array.from({ length: ROWS }), top = ring.x - hem.shoulder * ring.rho, back = to.clone().invert(), at = mesh.skeleton.bones.indexOf(bone), mine = chainShare(mesh, new Set(chain.map((b) => b.name)));
    const hash = (i) => { const x = Math.sin((i + 1) * 12.9898 + seed * 78.233) * 43758.5453; return x - Math.floor(x); }, wander = (a, q) => 0.46 * Math.sin(3 * a + TAU * hash(q)) + 0.34 * Math.sin(5 * a + TAU * hash(q + 1)) + 0.30 * Math.sin(8 * a + TAU * hash(q + 2));
    const crown = crownOf(ring);
    const col = Array.from({ length: N }, (_, c) => { const a = TAU * c / N, e = hem.end + hem.wave * wander(a, 3); return { a, sy: Math.sin(a), sz: Math.cos(a), e, X: [...UP.map((h) => hem.root + (top - hem.root) * h), ...DOWN.map((h) => top + (e - top) * h)] }; });
    // where a line from the arm's middle outward leaves his skin: the triangle, the shares of its corners, how far out
    const I = g.index.array, P = A.position, v = [new V3(), new V3(), new V3()], hit = col.map(() => H.map(() => null)), lo_ = hem.root - 1e-4, hi_ = hem.end + 1.3 * hem.wave + 1e-3;
    for (let t = g.drawRange.start, end = Math.min(I.length, t + g.drawRange.count); t + 2 < end; t += 3) {
        if (mine(I[t]) <= 0.5 || mine(I[t + 1]) <= 0.5 || mine(I[t + 2]) <= 0.5) continue;
        for (let k = 0; k < 3; k++) v[k].fromBufferAttribute(P, I[t + k]).applyMatrix4(to);
        const lo = Math.min(v[0].x, v[1].x, v[2].x), hi = Math.max(v[0].x, v[1].x, v[2].x);
        if (hi < lo_ || lo > hi_ || v[0].y * v[0].y + v[0].z * v[0].z > 0.0036) continue;
        for (let c = 0; c < N; c++) {
            const { sy, sz, X } = col[c], h = v.map((q) => q.y * sy + q.z * sz);
            if (h[0] <= 0 && h[1] <= 0 && h[2] <= 0) continue;
            const s = v.map((q) => q.y * sz - q.z * sy);
            if ((s[0] > 0 && s[1] > 0 && s[2] > 0) || (s[0] < 0 && s[1] < 0 && s[2] < 0)) continue;
            const D = (v[1].x - v[0].x) * (s[2] - s[0]) - (v[2].x - v[0].x) * (s[1] - s[0]);
            if (Math.abs(D) < 1e-14) continue;
            for (let r = 0; r < ROWS; r++) {
                const x = X[r], w1 = ((x - v[0].x) * (s[2] - s[0]) + (v[2].x - v[0].x) * s[0]) / D, w2 = (-(v[1].x - v[0].x) * s[0] - (x - v[0].x) * (s[1] - s[0])) / D, w0 = 1 - w1 - w2;
                if (Math.min(w0, w1, w2) < -1e-4) continue;
                const R = w0 * h[0] + w1 * h[1] + w2 * h[2];
                if (R > 0 && R > (hit[c][r]?.R ?? 0)) hit[c][r] = { R, t, w: [w0, w1, w2] };
            }
        }
    }
    if (hit.some((h) => !h[0])) return null;
    const at3 = [], src = [];
    for (let c = 0; c < N; c++) {
        const { a, sy, sz, e, X } = col[c], Rc = crown(a), rub = (x) => { const d = Math.min(Math.abs(x - ring.x), ring.rho); return Rc - ring.rho + Math.sqrt(ring.rho * ring.rho - d * d); };
        let last = hit[c][0];
        const skin0 = last.R, high = Math.max(rub(top) + hem.thick, Rc + 0.45 * hem.thick) + hem.plump * (0.55 + 0.75 * wander(a, 9)), foot = rub(e) - 0.0002;
        for (let r = 0; r < ROWS; r++) {
            const x = X[r], s = hit[c][r] ?? last; last = s;
            // up from the skin in one soft swelling to just before the rubber's crown, then round and down onto it, like the lip of a scar that has closed on a ring
            let R;
            if (r === 0) R = skin0 - 0.0006;                                    // (it begins inside his skin: no line shows where)
            else if (r < UP.length) { const u = UP[r], k = Math.sin(0.5 * Math.PI * soft(u) ** 0.9); R = Math.max(s.R, skin0) * (1 - k) + high * k; }
            else { const u = DOWN[r - UP.length]; R = foot + (high - foot) * Math.sqrt(Math.max(0, 1 - u * u)); }
            at3.push(new V3(x, R * sy, R * sz)); src.push(s);
        }
    }
    const names = Object.keys(A).filter((k) => !/^(position|normal|tangent|skinIndex|skinWeight)$/.test(k)), pos = [], nor = [], tan = [], more = Object.fromEntries(names.map((k) => [k, []])), idx = [], sj = [], swt = [], u = new V3(), w = new V3(), nv = new V3(), tv = new V3(), nm = new THREE.Matrix3().getNormalMatrix(back), tm = new THREE.Matrix3().setFromMatrix4(back);
    const get = (r, c) => at3[((c % N) + N) % N * ROWS + clamp(r, 0, ROWS - 1)], uvOf = (s) => { let x = 0, y = 0; for (let k = 0; k < 3; k++) { x += s.w[k] * A.uv.getX(I[s.t + k]); y += s.w[k] * A.uv.getY(I[s.t + k]); } return [x, y]; };
    const UV = src.map(uvOf), turned = Math.sign(to.determinant()) || 1;
    function push(r, c, uv) {
        const q = at3[c % N * ROWS + r], s = src[c % N * ROWS + r], k3 = [I[s.t], I[s.t + 1], I[s.t + 2]], n = pos.length / 3;
        u.copy(q).applyMatrix4(back); pos.push(u.x, u.y, u.z);
        u.subVectors(get(r + 1, c), get(r - 1, c)); w.subVectors(get(r, c + 1), get(r, c - 1)); nv.crossVectors(w, u); if (nv.y * q.y + nv.z * q.z < 0) nv.negate();
        nv.applyMatrix3(nm).normalize();
        if (r < 2) { tv.set(0, 0, 0); for (let k = 0; k < 3; k++) tv.addScaledVector(w.fromBufferAttribute(A.normal, k3[k]), s.w[k]); nv.lerp(tv.normalize(), r ? 0.4 : 1).normalize(); }
        nor.push(nv.x, nv.y, nv.z);
        if (A.tangent) { tv.set(0, 0, 0); for (let k = 0; k < 3; k++) tv.addScaledVector(w.fromBufferAttribute(A.tangent, k3[k]), s.w[k]); tv.addScaledVector(nv, -tv.dot(nv)).normalize(); tan.push(tv.x, tv.y, tv.z, A.tangent.getW(k3[0])); }
        for (const k of names) { if (k === 'uv') { more.uv.push(uv[0], uv[1]); continue; } for (let e = 0; e < A[k].itemSize; e++) more[k].push(s.w[0] * A[k].getComponent(k3[0], e) + s.w[1] * A[k].getComponent(k3[1], e) + s.w[2] * A[k].getComponent(k3[2], e)); }
        // (it goes where the skin under it goes: the same shares of the same joints, given over to the collar as seatArm gives his flesh over. Tied to the collar alone it stood off like a flap on the outside of every sharper bend, and his flesh swelled over it on the inside)
        const S = new Map(), on = soft((q.x - (spec.seat - hold)) / (0.7 * hold)); S.set(at, on);
        for (let k = 0; k < 3; k++) for (let e = 0; e < 4; e++) { const j = A.skinIndex.getComponent(k3[k], e), i = past[j] ? at : j; S.set(i, (S.get(i) ?? 0) + (1 - on) * Math.max(s.w[k], 0) * A.skinWeight.getComponent(k3[k], e)); }
        const best = [...S].sort((a, b) => b[1] - a[1]).slice(0, 4), all = best.reduce((x, b) => x + b[1], 0);
        for (let k = 0; k < 4; k++) { sj.push(best[k]?.[0] ?? 0); swt.push((best[k]?.[1] ?? 0) / all); }
        return n;
    }
    // a net of points. Where his page has its seam (it may run slantwise) a field gets four points of its own that all stay on one side of it, else a strip of the whole page would be squeezed into it
    const far = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]), steps = []; for (let c = 0; c < N; c++) steps.push(far(UV[c * ROWS + 1], UV[((c + 1) % N) * ROWS + 1]));
    const wide = 4 * steps.sort((x, y) => x - y)[N >> 1] + 0.004, net = Array.from({ length: N * ROWS }, (_, i) => push(i % ROWS, Math.floor(i / ROWS), UV[i]));
    // (beyond the seam the pattern runs back the way it came, mirrored: a line of it drawn out over the field would be a smear)
    const again = ([i, k], c) => { const o = UV[(k === c ? (k + N - 1) % N : (k + 1) % N) * ROWS + i], p = UV[k * ROWS + i]; return far(o, p) < wide ? o : p; };
    for (let c = 0; c < N; c++) for (let r = 1; r < ROWS; r++) {
        const n = (c + 1) % N, C = [[r - 1, c], [r, c], [r, n], [r - 1, n]], uv = C.map(([i, k]) => UV[k * ROWS + i]), same = uv.map((p) => uv.filter((q) => far(p, q) < wide).length), lead = same.indexOf(Math.max(...same));
        let I4 = C.map(([i, k]) => net[k * ROWS + i]);
        if (same[lead] < 4) { const on = uv.map((p) => far(p, uv[lead]) < wide); I4 = C.map(([i, k], q) => push(i, k, on[q] ? uv[q] : on[3 - q] ? again(C[3 - q], c) : on[q ^ 1] ? uv[q ^ 1] : uv[lead])); }
        idx.push(I4[0], I4[1], I4[2], I4[0], I4[2], I4[3]);
    }
    // (which way round: outward)
    u.subVectors(at3[1], at3[0]); w.subVectors(at3[ROWS + 1], at3[0]);
    if (u.cross(w).dot(new V3(0, at3[0].y, at3[0].z)) * turned < 0) for (let k = 0; k < idx.length; k += 3) [idx[k + 1], idx[k + 2]] = [idx[k + 2], idx[k + 1]];
    const G = new THREE.BufferGeometry();
    for (const [k, a, z] of [['position', pos, 3], ['normal', nor, 3], ...(A.tangent ? [['tangent', tan, 4]] : []), ['skinWeight', swt, 4], ...names.map((k) => [k, more[k], A[k].itemSize])]) G.setAttribute(k, new THREE.Float32BufferAttribute(a, z));
    G.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(sj, 4));
    G.setIndex(idx);
    const out = new THREE.SkinnedMesh(G, mesh.material);
    Object.defineProperty(out, 'material', { get: () => mesh.material, set: () => {}, configurable: true });      // (always what his skin wears, whoever changes it later)
    out.name = 'cuff_skin';
    out.bind(mesh.skeleton, mesh.bindMatrix);
    out.castShadow = false; out.receiveShadow = true; out.frustumCulled = false;
    out.userData.cuff = { skin: true, triangles: idx.length / 3 };
    // (far away, where his skin is drawn with a seventh of its triangles or fewer, a lip is less than a pixel: it is left out)
    const near = Math.min(g.drawRange.count, I.length);
    out.onBeforeRender = () => G.setDrawRange(0, Math.min(g.drawRange.count, I.length) < 0.15 * near ? 0 : Infinity);
    void tm;
    return out;
}
