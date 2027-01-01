export const BODY = 0b100111, LEGS = 0b100010, ARMS = [0b1000, 0b10000];
const LIMB = [0, 0, 0, 1, 1, 0], CELL = 0.018, TRUNK = /^(pelvis|spine|clavicle|neck_01|breast|helper_(belly|waist|glute|armpit|scap|pec|lat|blade|neck|chest|bust))/, LEG = /^(thigh|calf|helper_(knee|hip|thigh|calf))/, HEAD = /^(head|neck_02|jaw|eye|brow|cheek|lip)/, ARM = /^(upperarm|lowerarm|helper_(shoulder|elbow|wrist))/;

export function* touchSteps(THREE, meshes, due = () => false) {
    const bones = [], no = new Map(), B = [], W = [], L = [], N = [], K = [], VX = [], MX = [], v = new THREE.Vector3(), w = new THREE.Vector3(), s = [[0, 0], [0, 0], [0, 0], [0, 0]];

    const go = function* (n, f, by = 768) { for (let a = 0; a < n; a += by) { f(a, Math.min(n, a + by)); if (due()) yield; } }, raw = (a) => (a.isInterleavedBufferAttribute ? Float32Array.from({ length: 4 * a.count }, (_, i) => a.getComponent(i >> 2, i & 3)) : a.array), top4 = (SI, SW, i) => { const o = 4 * i; let t = 0; for (let k = 1; k < 4; k++) if (SW[o + k] > SW[o + t]) t = k; return SI[o + t]; };

    const SEEN = new Uint8Array(1 << 21), key = (x, y, z) => (((Math.floor(x / CELL) + 64) & 127) << 14) | (((Math.floor(y / CELL) + 4) & 127) << 7) | ((Math.floor(z / CELL) + 64) & 127), wide = (x, y, z) => ((Math.floor(x / CELL) + 512) * 1024 + Math.floor(y / CELL) + 512) * 1024 + Math.floor(z / CELL) + 512;

    const TRIM = new Map(); for (const o of meshes) {
        if (!/^garment_/.test(o.name)) continue; const g = o.geometry, P = g.attributes.position.array, I = g.index.array, n = g.attributes.position.count, mask = (1 << Math.ceil(Math.log2(2 * n + 2))) - 1, table = new Int32Array(mask + 1).fill(-1), id = new Int32Array(n).fill(-1), up = new Int32Array(n), area = new Float64Array(n), small = new Uint8Array(n), cut = (x) => Math.round(x * 1e4), find = (a) => { while (up[a] !== a) a = up[a] = up[up[a]]; return a; };
        yield* go(I.length, (a, b) => { for (let t = a; t < b; t++) { const i = I[t]; if (id[i] >= 0) continue; const x = cut(P[3 * i]), y = cut(P[3 * i + 1]), z = cut(P[3 * i + 2]); let h = (Math.imul(x, 73856093) ^ Math.imul(y, 19349663) ^ Math.imul(z, 83492791)) & mask; for (;;) { const q = table[h]; if (q < 0) { table[h] = id[i] = up[i] = i; break; } if (cut(P[3 * q]) === x && cut(P[3 * q + 1]) === y && cut(P[3 * q + 2]) === z) { id[i] = q; break; } h = (h + 1) & mask; } } }, 1536);
        yield* go(I.length, (a, b) => { for (let t = a; t < b; t += 3) { const p = find(id[I[t]]), q = find(id[I[t + 1]]); if (p !== q) up[q] = p; const c = find(id[I[t + 2]]), d = find(p); if (c !== d) up[c] = d; } }, 1536);
        yield* go(I.length, (e, f) => { for (let t = e; t < f; t += 3) { const a = 3 * I[t], b = 3 * I[t + 1], c = 3 * I[t + 2], ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; area[find(id[I[t]])] += 5e3 * Math.sqrt(x * x + y * y + z * z); } }, 1536);
        yield* go(n, (a, b) => { for (let i = a; i < b; i++) { const e = id[i] < 0 ? 0 : area[find(id[i])]; small[i] = (e < 500 ? 1 : 0) | (e < 120 ? 2 : 0); } }, 2048); TRIM.set(o, small);
    }

    const LEVEL = 0.004, SHELL = new Float32Array(100 * 36), H = new Float32Array(100 * 36 * 90), full = new Uint8Array(100), row = (y) => Math.max(2, Math.min(97, Math.floor(y / 0.02))), col = (x, z) => (Math.floor((Math.atan2(x, z) / Math.PI + 1) * 18) + 36) % 36, lastOf = (g) => Math.min(g.index.count, g.drawRange?.count > 0 && Number.isFinite(g.drawRange.count) ? g.drawRange.start + g.drawRange.count : g.index.count); let axis = null;
    for (const o of meshes) {
        if (!/^garment_/.test(o.name)) continue; const g = o.geometry, P = g.attributes.position.array, I = g.index.array, SI = raw(g.attributes.skinIndex), SW = raw(g.attributes.skinWeight), small = TRIM.get(o), trunk = Uint8Array.from(o.skeleton.bones, (b) => (TRUNK.test(b.name) ? 1 : 0)), last = lastOf(g), at = new Int32Array(Math.ceil(last / 3)); let m = 0;
        yield* go(last, (a, b) => { for (let t = a; t < b; t += 3) if (trunk[top4(SI, SW, I[t])] && !(small[I[t]] & 1)) at[m++] = t; }, 1536); if (!m) continue;
        if (axis === null) { let a = 9, b = -9; for (let k = 0; k < m; k++) { const z = P[3 * I[at[k]] + 2]; a = Math.min(a, z); b = Math.max(b, z); } axis = (a + b) / 2; }
        yield* go(m, (e, f) => { for (let k = e; k < f; k++) { const t = at[k], a = 3 * I[t], b = 3 * I[t + 1], c = 3 * I[t + 2], ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2], x = (P[a] + P[b] + P[c]) / 3, y = (P[a + 1] + P[b + 1] + P[c + 1]) / 3, z = (P[a + 2] + P[b + 2] + P[c + 2]) / 3 - axis, p = uy * vz - uz * vy, q = uz * vx - ux * vz, r = ux * vy - uy * vx, R = row(y); full[R] = 1; H[90 * (36 * R + col(x, z)) + Math.min(89, Math.floor(Math.sqrt(x * x + z * z) / LEVEL))] += 0.5 * Math.sqrt(p * p + q * q + r * r); } }, 512);
    }
    if (axis !== null) { const h = new Float32Array(90); yield* go(96, (e, f) => { for (let r = 2 + e; r < 2 + f; r++) { if (!(full[r - 2] | full[r - 1] | full[r] | full[r + 1] | full[r + 2])) continue; for (let c = 0; c < 36; c++) { h.fill(0); let any = 0; for (let a = -2; a < 3; a++) { if (!full[r + a]) continue; for (let b = 35; b < 38; b++) { const k = 90 * (36 * (r + a) + (c + b) % 36); for (let l = 0; l < 90; l++) { const x = H[k + l]; if (x > 0) { h[l] += x; any = 1; } } } } if (any) for (let l = 89; l > 9; l--) if (h[l] + h[l - 1] + h[l - 2] + h[l - 3] > 0.45 * 0.10 * 0.5236 * l * LEVEL) { while (h[l] <= 0) l--; SHELL[36 * r + c] = (l + 1) * LEVEL; break; } } } }, 4); }
    for (let no1 = 0; no1 < meshes.length; no1++) {
        const o = meshes[no1], g = o.geometry, P = g.attributes.position.array, I = g.index.array, SI = raw(g.attributes.skinIndex), SW = raw(g.attributes.skinWeight), S = o.skeleton, last = lastOf(g), n = g.attributes.position.count, Q = new Float32Array(3 * n), kind = Uint8Array.from(S.bones, (b) => (HEAD.test(b.name) ? 2 : LEG.test(b.name) ? (b.name.endsWith('_R') ? 5 : 1) : TRUNK.test(b.name) ? 0 : ARM.test(b.name) ? (b.name.endsWith('_L') ? 3 : 4) : 9)), small = TRIM.get(o) ?? null, e2 = 0.5 * CELL, e6 = 0.6 * CELL;
        const has = (x, y, z) => { const q = SEEN[key(x, y, z)]; return q > 0 && q <= no1; }, covered = (x, y, z, a, b, c) => { for (let s = 0.008; s < 0.05; s += 0.7 * CELL) { const X = x + s * a, Y = y + s * b, Z = z + s * c; if (has(X, Y, Z) || has(X + e2, Y, Z) || has(X - e2, Y, Z) || has(X, Y + e2, Z) || has(X, Y - e2, Z) || has(X, Y, Z + e2) || has(X, Y, Z - e2)) return true; } return false; };
        yield* go(last, (e, f) => { for (let t = e; t < f; t += 3) { const a = 3 * I[t], b = 3 * I[t + 1], c = 3 * I[t + 2], ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; Q[a] += x; Q[a + 1] += y; Q[a + 2] += z; Q[b] += x; Q[b + 1] += y; Q[b + 2] += z; Q[c] += x; Q[c + 1] += y; Q[c + 2] += z; } }, 1536);

        const jointAt = (n) => { const j = S.bones.findIndex((b) => b.name === n); if (j < 0) return null; const e = new THREE.Matrix4().copy(S.boneInverses[j]).invert().elements; return [e[12], e[13], e[14]]; }, LINES = small ? [null, ['thigh_L', 'calf_L', 'foot_L'], null, ['upperarm_L', 'lowerarm_L', 'hand_L'], ['upperarm_R', 'lowerarm_R', 'hand_R'], ['thigh_R', 'calf_R', 'foot_R']].map((l) => { const q = l?.map(jointAt); return q?.every(Boolean) ? q : null; }) : [];
        const inwards = (kd, x, y, z, a, b, c) => {
            let ux = x, uy = 0, uz = z - axis; if (kd) { const l = LINES[kd]; if (!l) return false; let d0 = 9; for (let k = 0; k < 2; k++) { const p = l[k], q = l[k + 1], dx = q[0] - p[0], dy = q[1] - p[1], dz = q[2] - p[2], t = Math.max(0, Math.min(1, ((x - p[0]) * dx + (y - p[1]) * dy + (z - p[2]) * dz) / (dx * dx + dy * dy + dz * dz))), ex = x - p[0] - t * dx, ey = y - p[1] - t * dy, ez = z - p[2] - t * dz, d = ex * ex + ey * ey + ez * ez; if (d < d0) { d0 = d; ux = ex; uy = ey; uz = ez; } } }
            return a * ux + b * uy + c * uz < -0.25 * Math.sqrt(ux * ux + uy * uy + uz * uz);
        };

        const under = new Map(), l1 = (i) => Math.sqrt(Q[3 * i] * Q[3 * i] + Q[3 * i + 1] * Q[3 * i + 1] + Q[3 * i + 2] * Q[3 * i + 2]); let any = false; if (small) yield* go(n, (a, b) => { for (let i = a; i < b; i++) { if (l1(i) < 1e-12) continue; if (small[i] & 1) { any = true; continue; } const k = key(P[3 * i], P[3 * i + 1], P[3 * i + 2]); if (!under.has(k)) under.set(k, i); } });
        const ok = (x, y, z, a, b, c) => { const i = under.get(key(x, y, z)); return i !== undefined && Q[3 * i] * a + Q[3 * i + 1] * b + Q[3 * i + 2] * c > 0.6 * l1(i); }, onTop = (x, y, z, a, b, c) => { for (let s = 0.002; s < 0.046; s += 0.008) { const X = x - s * a, Y = y - s * b, Z = z - s * c; if (ok(X, Y, Z, a, b, c) || ok(X + e6, Y, Z, a, b, c) || ok(X - e6, Y, Z, a, b, c) || ok(X, Y + e6, Z, a, b, c) || ok(X, Y - e6, Z, a, b, c) || ok(X, Y, Z + e6, a, b, c) || ok(X, Y, Z - e6, a, b, c)) return true; } return false; };

        const folds = small && (o.userData.layer ?? 0) >= 4 && g.morphAttributes.position?.length ? g.morphAttributes.position.map((m) => (m.isInterleavedBufferAttribute || m.normalized || !(m.array instanceof Float32Array) ? Float32Array.from({ length: 3 * m.count }, (_, i) => m.getComponent(Math.floor(i / 3), i % 3)) : m.array)) : null, more = [];
        const next = new Int32Array(n); for (let sewn = any ? 1 : 0; sewn >= 0; sewn--) {
            const cells = new Map(), first = [], tail = [], A = [];
            yield* go(n, (e, f) => { for (let i = e; i < f; i++) {
                const kd = kind[top4(SI, SW, i)]; if (kd > 5) continue; const t = small !== null && (small[i] & (kd === 3 || kd === 4 ? 2 : 1)) > 0; if (sewn !== (t && any ? 1 : 0)) continue; const x = P[3 * i], y = P[3 * i + 1], z = P[3 * i + 2]; if (!sewn && SEEN[key(x, y, z)]) continue; const l = l1(i); if (l < 1e-12) continue;
                if (!kd && axis !== null) { const r0 = SHELL[36 * row(y) + col(x, z - axis)]; if (r0 > 0) { const r = Math.sqrt(x * x + (z - axis) * (z - axis)) - r0 + 0.004; if (r < (folds ? -0.07 : -0.014) || r > (t || folds ? 0.04 : 0.014)) continue; } } const a = Q[3 * i] / l, b = Q[3 * i + 1] / l, c = Q[3 * i + 2] / l; if (((small !== null || !kd) && (kd || axis !== null) && inwards(kd, x, y, z, a, b, c)) || (t && !onTop(x, y, z, a, b, c)) || (no1 && covered(x, y, z, a, b, c))) continue;
                const at = sewn ? wide(2 * x, 2 * y, 2 * z) : key(x, y, z), k = cells.get(at); next[i] = -1; if (k === undefined) { cells.set(at, first.length); first.push(i); tail.push(i); A.push(Q[3 * i], Q[3 * i + 1], Q[3 * i + 2]); } else { next[tail[k]] = i; tail[k] = i; A[3 * k] += Q[3 * i]; A[3 * k + 1] += Q[3 * i + 1]; A[3 * k + 2] += Q[3 * i + 2]; }
            } }, 512);
            yield* go(first.length, (e, f) => { for (let k = e; k < f; k++) {
                const a = A[3 * k], b = A[3 * k + 1], c = A[3 * k + 2]; let i = first[k], far = -Infinity; for (let q = i; q >= 0; q = next[q]) { const h = a * P[3 * q] + b * P[3 * q + 1] + c * P[3 * q + 2]; if (h > far) { far = h; i = q; } const at = key(P[3 * q], P[3 * q + 1], P[3 * q + 2]); if (!SEEN[at]) SEEN[at] = no1 + 1; } place(i);

                if (folds) { more.length = 0; for (const m of folds) { let top = i, up = -Infinity, was = 0; for (let q = first[k]; q >= 0; q = next[q]) { const o = 3 * q, h = a * (P[o] + m[o]) + b * (P[o + 1] + m[o + 1]) + c * (P[o + 2] + m[o + 2]); if (q === i) was = h; if (h > up) { up = h; top = q; } } if (top !== i && up - was > 0.003 * Math.sqrt(a * a + b * b + c * c) && !more.includes(top)) { more.push(top); place(top); } } }
            } }, 96);
        }

        function place(i) {
            const x = P[3 * i], y = P[3 * i + 1], z = P[3 * i + 2], l = l1(i); let all = 0, top = 0; for (let k = 0; k < 4; k++) { s[k][0] = SW[4 * i + k]; s[k][1] = SI[4 * i + k]; all += s[k][0]; if (s[k][0] > s[top][0]) top = k; } K.push(kind[s[top][1]]); VX.push(i); MX.push(no1);
            if (top) [s[0], s[top]] = [s[top], s[0]]; for (const [e, j] of s) { let id = no.get(S.bones[j]); if (id === undefined) { id = bones.length; bones.push(S.bones[j]); no.set(S.bones[j], id); } B.push(id); W.push(e / all); v.set(x, y, z).applyMatrix4(S.boneInverses[j]); L.push(v.x, v.y, v.z); }
            w.set(Q[3 * i] / l, Q[3 * i + 1] / l, Q[3 * i + 2] / l).transformDirection(S.boneInverses[s[0][1]]); N.push(w.x, w.y, w.z);
        }
    }

    const own = (meshes.find((o) => o.name === 'skin_BODY') ?? meshes.at(-1)).skeleton.bones; for (const k of ['upperarm', 'lowerarm', 'lowerarm_twist_01', 'lowerarm_twist_02']) for (const e of 'LR') { const b = own.find((q) => q.name === `${k}_${e}`); if (b && !no.has(b)) { no.set(b, bones.length); bones.push(b); } }
    return { n: K.length, bones, B: Uint16Array.from(B), W: Float32Array.from(W), L: Float32Array.from(L), N: Float32Array.from(N), K: Uint8Array.from(K), V: Uint32Array.from(VX), M: Uint8Array.from(MX), meshes: [...meshes], thick: Uint8Array.from(meshes, (o) => (!/^garment_/.test(o.name) ? 0 : (o.userData.layer ?? 0) >= 4 ? 2 : 1)), turned: bones.map((b) => { const o = meshes.find((q) => q.skeleton.bones.includes(b)); return Array.from(new THREE.Matrix3().setFromMatrix4(o.skeleton.boneInverses[o.skeleton.bones.indexOf(b)]).elements); }) };
}

export function installTouch(THREE, scene) {
    const MOST = 3200, M = [], inv = new THREE.Matrix4(), m = new THREE.Matrix4(), D2 = new Float64Array(4), I4 = new Int32Array(4), goes = [], tv = new THREE.Vector3(), at = [], lists = []; let P = null, Q = null, G0 = null, F = new Uint16Array(MOST), nf = 0, n = 0, all = new Uint16Array(MOST), T0 = null, want = 0, stale = true, now = 0, wool = 0, worn = 0;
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
            const p = (P = G.P), r2 = r * r; Q = G.Q; G0 = G; n = wool = worn = 0; for (let g = 0; g < G.n; g++) { if (kinds !== G.kinds && !(kinds & (1 << T.K[G.ids[g]]))) continue; const o = 3 * g, x = p[o] - c.x, y = p[o + 1] - c.y, z = p[o + 2] - c.z; if (x * x + y * y + z * z <= r2) { const w = T.thick[T.M[G.ids[g]]]; all[n++] = g; if (w > 0) worn++; if (w > 1) wool++; } } nf = n; F = all; return n;
        },

        soon() { want = Math.max(want, 2); },

        moved(kind, q, from, to) { const g = (goes[kind] ??= { q: new THREE.Quaternion(), a: new THREE.Vector3(), b: new THREE.Vector3(), on: false }); g.on = q.w < 0.99999995 || from.distanceToSquared(to) > 1e-8; g.q.copy(q); g.a.copy(from); g.b.copy(to); },

        joint(T, name, to) { const b = (T.no ??= new Map(T.bones.map((q, k) => [q.name, k]))).get(name), e = b === undefined ? null : at[b]; return e ? to.set(e[9], e[10], e[11]) : null; },

        place(T, i) { const G = { T, n: 1, ids: [i], P: [0, 0, 0], Q: [0, 0, 0], O: [0, 0, 0], turn: 0 }; work(G); return G.P; },

        focus(c, r) { nf = 0; const r2 = r * r; for (let u = 0; u < n; u++) { const g = all[u], o = 3 * g; if ((P[o] - c.x) ** 2 + (P[o + 1] - c.y) ** 2 + (P[o + 2] - c.z) ** 2 < r2) some[nf++] = g; } F = some; return nf; },

        gap(p, to, plain = false) {
            if (!nf) return 9; let d0 = 1e9, d1 = 1e9, d2 = 1e9, d3 = 1e9, i0 = -1, i1 = -1, i2 = -1, i3 = -1; const px = p.x, py = p.y, pz = p.z;
            for (let u = 0; u < nf; u++) { const i = 3 * F[u], ax = P[i] - px, ay = P[i + 1] - py, az = P[i + 2] - pz, d = ax * ax + ay * ay + az * az; if (d >= d3) continue; if (d < d1) { d3 = d2; i3 = i2; d2 = d1; i2 = i1; if (d < d0) { d1 = d0; i1 = i0; d0 = d; i0 = i; } else { d1 = d; i1 = i; } } else if (d < d2) { d3 = d2; i3 = i2; d2 = d; i2 = i; } else { d3 = d; i3 = i; } }
            D2[0] = d0; D2[1] = d1; D2[2] = d2; D2[3] = d3; I4[0] = i0; I4[1] = i1; I4[2] = i2; I4[3] = i3; let g = 0, sum = 0, x = 0, y = 0, z = 0, ins = 0, m = 0, ex = 0, ey = 0, ez = 0; for (let k = 0; k < 4; k++) { const i = I4[k]; if (i < 0) break; const w = 1 / (D2[k] + 2e-5), e = (px - P[i]) * Q[i] + (py - P[i + 1]) * Q[i + 1] + (pz - P[i + 2]) * Q[i + 2]; m++; if (e < 0) ins++; g += w * e; x += w * Q[i]; y += w * Q[i + 1]; z += w * Q[i + 2]; ex += w * (px - P[i]); ey += w * (py - P[i + 1]); ez += w * (pz - P[i + 2]); sum += w; }
            to?.set(x, y, z).normalize(); g /= sum; if (plain) return g; const d = Math.sqrt(d0);

            if (g > 0) { const l = Math.hypot(x, y, z) || 1, u = (ex * x + ey * y + ez * z) / (l * sum), side = Math.sqrt(Math.max(0, (ex * ex + ey * ey + ez * ez) / (sum * sum) - u * u)) - 0.005; return Math.max(side > 0 ? Math.sqrt(g * g + side * side) : g, d > 0.03 ? 0.7 * d : 0); }
            return d < 0.03 ? g : ins === m && !(d > 0.05 && LIMB[G0.T.K[G0.ids[i0 / 3]]]) ? Math.min(g, -0.7 * d) : 0.7 * d;
        },

        way(c, r, to) { let x = 0, y = 0, z = 0; for (let u = 0; u < n; u++) { const o = 3 * all[u], d = Math.hypot(P[o] - c.x, P[o + 1] - c.y, P[o + 2] - c.z); if (d >= r) continue; const w = 1 - d / r; x += w * Q[o]; y += w * Q[o + 1]; z += w * Q[o + 2]; } const l = Math.hypot(x, y, z); if (l < 1e-6) return false; to.set(x / l, y / l, z / l); return true; },

        rise(c, a, b, q, x0, x1, half) { let top = -9; for (let u = 0; u < n; u++) { const o = 3 * all[u], x = P[o] - c.x, y = P[o + 1] - c.y, z = P[o + 2] - c.z, t = x * a.x + y * a.y + z * a.z; if (t < x0 || t > x1) continue; const s = x * b.x + y * b.y + z * b.z; if (s > half || s < -half) continue; const h = x * q.x + y * q.y + z * q.z; if (h > top && h < 0.09) top = h; } return top; },
        get count() { return n; },

        get thick() { return n ? wool / n : 0; },

        get cloth() { return n ? worn / n : 0; },
    }, some = new Uint16Array(MOST);
    return api;
}
