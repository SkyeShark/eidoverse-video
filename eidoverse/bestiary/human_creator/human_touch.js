export const BODY = 0b100111, LEGS = 0b100010, ARMS = [0b1000, 0b10000];
const LIMB = [0, 0, 0, 1, 1, 0], CELL = 0.018, TRUNK = /^(pelvis|spine|clavicle|neck_01|breast|helper_(belly|waist|glute|armpit|scap|pec|lat|blade|neck|chest|bust))/, LEG = /^(thigh|calf|helper_(knee|hip|thigh|calf))/, HEAD = /^(head|neck_02|jaw|eye|brow|cheek|lip)/, ARM = /^(upperarm|lowerarm|helper_(shoulder|elbow|wrist))/;

export function* touchSteps(THREE, meshes, due = () => false) {
    const bones = [], no = new Map(), B = [], W = [], L = [], N = [], K = [], VX = [], MX = [], seen = new Set(), key = (x, y, z) => ((Math.floor(x / CELL) + 512) * 1024 + Math.floor(y / CELL) + 512) * 1024 + Math.floor(z / CELL) + 512, v = new THREE.Vector3(), w = new THREE.Vector3(), s = [[0, 0], [0, 0], [0, 0], [0, 0]];

    const SHELL = new Float32Array(100 * 36), row = (y) => Math.max(1, Math.min(98, Math.floor(y / 0.02))), col = (x, z) => (Math.floor((Math.atan2(x, z) / Math.PI + 1) * 18) + 36) % 36; let axis = null;
    const top4 = (SI, SW, i) => { let t = 0; for (let k = 1; k < 4; k++) if (SW.getComponent(i, k) > SW.getComponent(i, t)) t = k; return SI.getComponent(i, t); }, shell = (x, y, z) => { const r = row(y), c = col(x, z - axis); let m = 0; for (let a = -1; a < 2; a++) for (let b = 35; b < 38; b++) m = Math.max(m, SHELL[36 * (r + a) + (c + b) % 36]); return m; };
    for (const o of meshes) {
        if (!/^garment_/.test(o.name)) continue; const g = o.geometry, P = g.attributes.position.array, trunk = o.skeleton.bones.map((b) => TRUNK.test(b.name)), used = new Set(g.index.array), at = []; let c = 0; for (const i of used) { if (!(++c & 1023) && due()) yield; if (trunk[top4(g.attributes.skinIndex, g.attributes.skinWeight, i)]) at.push(3 * i); }
        if (!at.length) continue; if (axis === null) { let a = 9, b = -9; for (const i of at) { a = Math.min(a, P[i + 2]); b = Math.max(b, P[i + 2]); } axis = (a + b) / 2; } for (const i of at) { const k = 36 * row(P[i + 1]) + col(P[i], P[i + 2] - axis); SHELL[k] = Math.max(SHELL[k], Math.hypot(P[i], P[i + 2] - axis)); }
    }
    for (const o of meshes) {
        const over = seen.size ? new Set(seen) : null, covered = (x, y, z, a, b, c) => { for (let s = 0.008; s < 0.05; s += 0.7 * CELL) { const X = x + s * a, Y = y + s * b, Z = z + s * c, e = 0.5 * CELL; if (over.has(key(X, Y, Z)) || over.has(key(X + e, Y, Z)) || over.has(key(X - e, Y, Z)) || over.has(key(X, Y + e, Z)) || over.has(key(X, Y - e, Z)) || over.has(key(X, Y, Z + e)) || over.has(key(X, Y, Z - e))) return true; } return false; };
        const g = o.geometry, P = g.attributes.position.array, I = g.index.array, SI = g.attributes.skinIndex, SW = g.attributes.skinWeight, S = o.skeleton, last = Math.min(I.length, g.drawRange?.count > 0 && Number.isFinite(g.drawRange.count) ? g.drawRange.start + g.drawRange.count : I.length), n = g.attributes.position.count, Q = new Float32Array(3 * n), kind = S.bones.map((b) => (HEAD.test(b.name) ? 2 : LEG.test(b.name) ? (b.name.endsWith('_R') ? 5 : 1) : TRUNK.test(b.name) ? 0 : ARM.test(b.name) ? (b.name.endsWith('_L') ? 3 : 4) : 9));
        for (let t = 0; t < last; t += 3) { if (!(t & 1023) && due()) yield; const a = 3 * I[t], b = 3 * I[t + 1], c = 3 * I[t + 2], ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; Q[a] += x; Q[a + 1] += y; Q[a + 2] += z; Q[b] += x; Q[b + 1] += y; Q[b + 2] += z; Q[c] += x; Q[c + 1] += y; Q[c + 2] += z; }
        for (let i = 0; i < n; i++) {
            if (!(i & 255) && due()) yield; const a = Q[3 * i], b = Q[3 * i + 1], c = Q[3 * i + 2], l = Math.sqrt(a * a + b * b + c * c); if (l < 1e-12) continue; const x = P[3 * i], y = P[3 * i + 1], z = P[3 * i + 2], cell = key(x, y, z); if (seen.has(cell)) continue; let all = 0, top = 0; for (let k = 0; k < 4; k++) { s[k][0] = SW.getComponent(i, k); s[k][1] = SI.getComponent(i, k); all += s[k][0]; if (s[k][0] > s[top][0]) top = k; } const kd = kind[s[top][1]]; if (kd > 5 || (!kd && axis !== null && Math.hypot(x, z - axis) < shell(x, y, z) - 0.014) || (over && covered(x, y, z, a / l, b / l, c / l))) continue; seen.add(cell); K.push(kd); VX.push(i); MX.push(meshes.indexOf(o));
            if (top) [s[0], s[top]] = [s[top], s[0]]; for (const [e, j] of s) { let id = no.get(S.bones[j]); if (id === undefined) { id = bones.length; bones.push(S.bones[j]); no.set(S.bones[j], id); } B.push(id); W.push(e / all); v.set(x, y, z).applyMatrix4(S.boneInverses[j]); L.push(v.x, v.y, v.z); }
            w.set(a / l, b / l, c / l).transformDirection(S.boneInverses[s[0][1]]); N.push(w.x, w.y, w.z);
        }
    }

    const own = (meshes.find((o) => o.name === 'skin_BODY') ?? meshes.at(-1)).skeleton.bones; for (const k of ['upperarm', 'lowerarm', 'lowerarm_twist_01', 'lowerarm_twist_02']) for (const e of 'LR') { const b = own.find((q) => q.name === `${k}_${e}`); if (b && !no.has(b)) { no.set(b, bones.length); bones.push(b); } }
    return { n: K.length, bones, B: Uint16Array.from(B), W: Float32Array.from(W), L: Float32Array.from(L), N: Float32Array.from(N), K: Uint8Array.from(K), V: Uint32Array.from(VX), M: Uint8Array.from(MX), meshes: [...meshes], turned: bones.map((b) => { const o = meshes.find((q) => q.skeleton.bones.includes(b)); return Array.from(new THREE.Matrix3().setFromMatrix4(o.skeleton.boneInverses[o.skeleton.bones.indexOf(b)]).elements); }) };
}

export function installTouch(THREE, scene) {
    const MOST = 2200, M = [], inv = new THREE.Matrix4(), m = new THREE.Matrix4(), D2 = new Float64Array(4), I4 = new Int32Array(4), goes = [], tv = new THREE.Vector3(), at = [], lists = []; let P = null, Q = null, G0 = null, F = new Uint16Array(MOST), nf = 0, n = 0, all = new Uint16Array(MOST), T0 = null, want = 0, stale = true, now = 0;
    const mat = (b) => { const r = (M[b] ??= new Float64Array(12)), e = m.multiplyMatrices(inv, T0.bones[b].matrixWorld).elements; for (let c = 0; c < 4; c++) { r[3 * c] = e[4 * c]; r[3 * c + 1] = e[4 * c + 1]; r[3 * c + 2] = e[4 * c + 2]; } return (at[b] = r); };

    const gather = (G, T, c, r, kinds) => {
        const far = (r + (T.on?.some((q) => q.length) ? 0.08 : 0.04)) ** 2, { K, B, L } = T; let g = 0; for (let i = 0; i < T.n && g < MOST; i++) { if (!(kinds & (1 << K[i]))) continue; const o = 12 * i, a = at[B[4 * i]], x = a[0] * L[o] + a[3] * L[o + 1] + a[6] * L[o + 2] + a[9] - c.x, y = a[1] * L[o] + a[4] * L[o + 1] + a[7] * L[o + 2] + a[10] - c.y, z = a[2] * L[o] + a[5] * L[o + 1] + a[8] * L[o + 2] + a[11] - c.z; if (x * x + y * y + z * z < far) G.ids[g++] = i; }
        G.T = T; G.n = g; G.c.copy(c); G.r = r; G.kinds = kinds; G.born = now; G.done = -1; G.turn = 0;
    };

    const changed = (T) => !T.was || T.meshes.some((o, k) => { const w = o.morphTargetInfluences, A = o.geometry.morphAttributes.position, K = T.was[k]; if (!w || !A) return !!K; if (!K || K.A !== A || K.w.length !== w.length) return true; for (let j = 0; j < w.length; j++) if (Math.abs((Math.abs(w[j]) > 0.02 ? w[j] : 0) - K.w[j]) > 0.01) return true; return false; });
    const shapesNow = (T) => { if (!changed(T)) return; T.was = T.meshes.map((o) => { const w = o.morphTargetInfluences, A = o.geometry.morphAttributes.position; return w && A ? { A, w: Float32Array.from(w, (x) => (Math.abs(x) > 0.02 ? x : 0)) } : null; }); T.on = T.was.map((q) => (q ? [...q.w].flatMap((w, j) => (w && q.A[j] ? [[w, q.A[j]]] : [])) : [])); T.off ??= new Float32Array(3 * T.n); T.when ??= new Uint32Array(T.n); T.turn = (T.turn ?? 0) + 1; };
    const shapes = (G, T) => {
        if (G.turn === T.turn) return; G.turn = T.turn; G.any = false; const { off, when, turn, on } = T;
        for (let g = 0; g < G.n; g++) { const i = G.ids[g], e = 3 * i, o = 3 * g; if (when[i] !== turn) { when[i] = turn; const q = on[T.M[i]], j = T.V[i]; let x = 0, y = 0, z = 0; for (let k = 0; k < q.length; k++) { const f = q[k][0], A = q[k][1]; x += f * A.getX(j); y += f * A.getY(j); z += f * A.getZ(j); } off[e] = x; off[e + 1] = y; off[e + 2] = z; } const x = (G.O[o] = off[e]), y = (G.O[o + 1] = off[e + 1]), z = (G.O[o + 2] = off[e + 2]); if (x * x + y * y + z * z > 1e-7) G.any = true; }
    };

    const work = (G) => {
        const T = G.T, { B, W, L, N, K, turned } = T, O = G.O; shapes(G, T); G.done = now;
        for (let g = 0; g < G.n; g++) {
            const i = G.ids[g], ox = O[3 * g], oy = O[3 * g + 1], oz = O[3 * g + 2], more = G.any && ox * ox + oy * oy + oz * oz > 1e-7; let x = 0, y = 0, z = 0;
            for (let k = 0; k < 4; k++) { const w = W[4 * i + k]; if (w < 1e-3) continue; const b = B[4 * i + k], e = at[b], l = 12 * i + 3 * k; let p = L[l], q = L[l + 1], s = L[l + 2]; if (more) { const I = turned[b]; p += I[0] * ox + I[3] * oy + I[6] * oz; q += I[1] * ox + I[4] * oy + I[7] * oz; s += I[2] * ox + I[5] * oy + I[8] * oz; } x += w * (e[0] * p + e[3] * q + e[6] * s + e[9]); y += w * (e[1] * p + e[4] * q + e[7] * s + e[10]); z += w * (e[2] * p + e[5] * q + e[8] * s + e[11]); }
            const a = at[B[4 * i]], u = N[3 * i], v = N[3 * i + 1], h = N[3 * i + 2], o = 3 * g; let nx = a[0] * u + a[3] * v + a[6] * h, ny = a[1] * u + a[4] * v + a[7] * h, nz = a[2] * u + a[5] * v + a[8] * h; const go = goes[K[i]]; if (go?.on) { tv.set(x, y, z).sub(go.a).applyQuaternion(go.q).add(go.b); x = tv.x; y = tv.y; z = tv.z; tv.set(nx, ny, nz).applyQuaternion(go.q); nx = tv.x; ny = tv.y; nz = tv.z; }
            G.P[o] = x; G.P[o + 1] = y; G.P[o + 2] = z; G.Q[o] = nx; G.Q[o + 1] = ny; G.Q[o + 2] = nz;
        }
    };
    const serves = (G, T, c, r, kinds) => G && G.T === T && !(kinds & ~G.kinds) && now - G.born < 5 && G.c.distanceTo(c) + r <= G.r;
    const api = {

        begin(T = T0) { now++; if (!T) return; if (want-- <= 0) { want = 0; stale = true; return; } stale = false; T0 = T; const b0 = T.root ??= T.bones.find((b) => b.name === 'pelvis') ?? T.bones[0]; inv.identity(); for (let o = b0; o && o !== scene; o = o.parent) inv.premultiply(o.matrix); inv.multiply(m.copy(b0.matrixWorld).invert()); at.length = T.bones.length; for (let b = 0; b < at.length; b++) mat(b); shapesNow(T); },
        near(T, c, r, kinds = BODY, slot = 0) {
            if (T !== T0 || stale) { want = 2; api.begin(T); } want = Math.max(want, 2); let G = lists[slot]; if (!serves(G, T, c, r, kinds)) { G = lists.find((q) => q && q.done === now && serves(q, T, c, r, kinds)); if (!G) { G = lists[slot] ??= { ids: new Uint16Array(MOST), P: new Float32Array(3 * MOST), Q: new Float32Array(3 * MOST), O: new Float32Array(3 * MOST), c: new THREE.Vector3(), n: 0 }; gather(G, T, c, r + 0.05, kinds); } } if (G.done !== now) work(G);
            const p = (P = G.P), r2 = r * r; Q = G.Q; G0 = G; n = 0; for (let g = 0; g < G.n; g++) { if (kinds !== G.kinds && !(kinds & (1 << T.K[G.ids[g]]))) continue; const o = 3 * g, x = p[o] - c.x, y = p[o + 1] - c.y, z = p[o + 2] - c.z; if (x * x + y * y + z * z <= r2) all[n++] = g; } nf = n; F = all; return n;
        },

        soon() { want = Math.max(want, 2); },

        moved(kind, q, from, to) { const g = (goes[kind] ??= { q: new THREE.Quaternion(), a: new THREE.Vector3(), b: new THREE.Vector3(), on: false }); g.on = q.w < 0.99999995 || from.distanceToSquared(to) > 1e-8; g.q.copy(q); g.a.copy(from); g.b.copy(to); },

        joint(T, name, to) { const b = (T.no ??= new Map(T.bones.map((q, k) => [q.name, k]))).get(name), e = b === undefined ? null : at[b]; return e ? to.set(e[9], e[10], e[11]) : null; },

        place(T, i) { const G = { T, n: 1, ids: [i], P: [0, 0, 0], Q: [0, 0, 0], O: [0, 0, 0], turn: 0 }; work(G); return G.P; },

        focus(c, r) { nf = 0; const r2 = r * r; for (let u = 0; u < n; u++) { const g = all[u], o = 3 * g; if ((P[o] - c.x) ** 2 + (P[o + 1] - c.y) ** 2 + (P[o + 2] - c.z) ** 2 < r2) some[nf++] = g; } F = some; return nf; },

        gap(p, to, plain = false) {
            if (!nf) return 9; let d0 = 1e9, d1 = 1e9, d2 = 1e9, d3 = 1e9, i0 = -1, i1 = -1, i2 = -1, i3 = -1; const px = p.x, py = p.y, pz = p.z;
            for (let u = 0; u < nf; u++) { const i = 3 * F[u], ax = P[i] - px, ay = P[i + 1] - py, az = P[i + 2] - pz, d = ax * ax + ay * ay + az * az; if (d >= d3) continue; if (d < d1) { d3 = d2; i3 = i2; d2 = d1; i2 = i1; if (d < d0) { d1 = d0; i1 = i0; d0 = d; i0 = i; } else { d1 = d; i1 = i; } } else if (d < d2) { d3 = d2; i3 = i2; d2 = d; i2 = i; } else { d3 = d; i3 = i; } }
            D2[0] = d0; D2[1] = d1; D2[2] = d2; D2[3] = d3; I4[0] = i0; I4[1] = i1; I4[2] = i2; I4[3] = i3; let g = 0, sum = 0, x = 0, y = 0, z = 0, ins = 0, m = 0; for (let k = 0; k < 4; k++) { const i = I4[k]; if (i < 0) break; const w = 1 / (D2[k] + 2e-5), e = (px - P[i]) * Q[i] + (py - P[i + 1]) * Q[i + 1] + (pz - P[i + 2]) * Q[i + 2]; m++; if (e < 0) ins++; g += w * e; x += w * Q[i]; y += w * Q[i + 1]; z += w * Q[i + 2]; sum += w; }
            to?.set(x, y, z).normalize(); g /= sum; if (plain) return g; const d = Math.sqrt(d0); return g > 0 ? Math.max(g, 0.7 * d) : d < 0.03 ? g : ins === m && !(d > 0.05 && LIMB[G0.T.K[G0.ids[i0 / 3]]]) ? Math.min(g, -0.7 * d) : 0.7 * d;
        },
        get count() { return n; },
    }, some = new Uint16Array(MOST);
    return api;
}
