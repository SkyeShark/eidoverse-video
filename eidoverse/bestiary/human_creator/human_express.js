const S = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, bump = (t) => (t < 1 ? (1 - t * t) ** 2 : 0), mix = (a, b, t) => a + (b - a) * t;
export const EXPRESS_NAMES = ['mouthSmileLeft', 'mouthSmileRight', 'mouthFrownLeft', 'mouthFrownRight', 'mouthStretchLeft', 'mouthStretchRight', 'mouthPucker', 'jawOpen', 'browInnerUp', 'browOuterUpLeft', 'browOuterUpRight', 'browDownLeft', 'browDownRight'];
const LIPS = ['lip_corner_L', 'lip_corner_R', 'lip_upper_L', 'lip_upper_R', 'lip_upper_C', 'lip_lower_L', 'lip_lower_R', 'lip_lower_C'], BROWS = ['brow_inner_L', 'brow_inner_R', 'brow_mid_L', 'brow_mid_R', 'brow_outer_L', 'brow_outer_R'];
const OWN = (n) => (n === 'jawOpen' ? [] : n.startsWith('brow') ? BROWS : LIPS);

function marksOf(st) {
    const J = (n) => { const j = 3 * st.jointAt.get(n); return [1e3 * st.J[j], 1e3 * st.J[j + 1], 1e3 * st.J[j + 2]]; }, m = { L: {}, R: {} };
    for (const s of ['L', 'R']) { const k = m[s]; k.c = J(`lip_corner_${s}`); k.n = J(`nostril_${s}`); k.bi = J(`brow_inner_${s}`); k.bm = J(`brow_mid_${s}`); k.bo = J(`brow_outer_${s}`); k.e = J(`eye_${s}`); for (const p of Object.values(k)) p[0] = Math.abs(p[0]); }
    m.size = Math.min(1.2, Math.max(0.5, (m.L.e[0] + m.R.e[0]) / 63)); m.J = J;
    return m;
}

const FIELD = {
    smile(m, k, X, y) {
        const z = m.size, u = (X - k.c[0]) / z, v = (y - k.c[1]) / z, q = Math.min(1, Math.max(0, X / k.c[0])), wing = k.n[0] + 4.2 * z, nose = 1 - S(wing + 2 * z, wing + 16 * z, X), side = bump(Math.max(0, u) / 38);

        const vo = v >= 0 ? mix(1 - S(4, 50, v), (1 - 0.63 * S(0, 30, v)) * (1 - S(28, 46, v)), nose) : 1 - S(3, 30, -v), vu = v >= 0 ? mix(1 - S(4, 50, v), 1 - S(0, 28, v), nose) : 1 - S(3, 28, -v);

        const fy = Math.min(1, Math.max(0, (k.n[1] - y) / Math.max(1, k.n[1] - k.c[1] + 8 * z))), d = (X - mix(wing + 3 * z, k.c[0] + 12 * z, fy)) / z, fold = S(-3, 10, d) * (1 - S(-6, 10, (y - k.n[1]) / z)), keep = 1 - 0.22 * fold;
        const o = u <= 0 ? q ** 1.3 : side, up = X < 0 ? 0.14 * Math.max(0, 1 + X / k.c[0]) : u <= 0 ? 0.14 + 0.86 * q ** 1.8 : side, b = X < 0 ? 0 : u <= 0 ? 0.1 + 0.9 * q * q : side;
        const apple = 1.9 * bump(Math.hypot((u - 13) / 22, (v - 27) / 19)) + 0.7 * bump(Math.hypot((u - 16) / 10, (v - 5) / 15));
        return [4.75 * o * vo * keep, 5.4 * up * vu * keep, -2.3 * b * bump(Math.hypot(Math.max(0, u) / 20, v / (v > 0 ? 17 : 24))), apple];
    },
    frown(m, k, X, y) {
        const z = m.size, u = (X - k.c[0]) / z, v = (y - k.c[1]) / z, q = Math.min(1, Math.max(0, X / k.c[0])), side = bump(Math.max(0, u) / 30), f = v >= 0 ? 1 - S(0, 30, v) : 1 - S(6, 36, -v), g = X < 0 ? 0 : u <= 0 ? q ** 1.8 : side;
        return [0.7 * g * f, -5.0 * g * f, -0.5 * g * f, 0.8 * bump(Math.hypot((u - 3) / 9, (v + 13) / 9))];
    },
    stretch(m, k, X, y) {
        const z = m.size, u = (X - k.c[0]) / z, v = (y - k.c[1]) / z, q = Math.min(1, Math.max(0, X / k.c[0])), f = v >= 0 ? 1 - S(0, 34, v) : 1 - S(4, 40, -v);
        return [6.0 * (u <= 0 ? q ** 1.2 : bump(u / 42)) * f, -1.8 * (X < 0 ? 0 : u <= 0 ? q ** 1.5 : bump(u / 36)) * f, -1.2 * (u <= 0 ? q * q : bump(u / 36)) * f, 0];
    },
    pucker(m, k, X, y) {
        const z = m.size, A = Math.abs(X), u = (A - k.c[0]) / z, v = (y - k.c[1]) / z, q = Math.min(1, A / k.c[0]), side = Math.sign(X), far = Math.max(0, u);
        const vi = v >= 0 ? (1 - 0.92 * S(3, 30, v)) * (1 - S(28, 42, v)) : 1 - S(8, 34, -v), vf = v >= 0 ? (1 - 0.9 * S(5, 30, v)) * (1 - S(28, 42, v)) : 1 - S(8, 30, -v);
        const up = v >= 0 ? 3.0 * S(0, 4, v) * (1 - 0.75 * S(8, 30, v)) * (1 - S(28, 42, v)) : -0.6 * S(0, 4, -v) * (1 - S(8, 26, -v));
        return [-7.5 * side * (u <= 0 ? q : bump(far / 42)) * vi, up * bump(far / 24), (u <= 0 ? 7.5 + 2.5 * q * q : 10 * bump(far / 32)) * vf, 0];
    },

    drop(m, k, X, y) {
        const z = m.size, A = Math.abs(X), u = (A - k.c[0]) / z, v = (y - k.c[1]) / z, side = S(-2, 21, u) * (1 - S(24, 54, u)), f = v >= 0 ? 1 - S(4, 50, v) : 1 - S(0, 30, -v);
        return [0, -4.6 * side * f, 0, -1.3 * bump(Math.hypot((u - 22) / 30, (v - 8) / 32))];
    },

    line(k, X) { return X <= k.bi[0] ? k.bi[1] : X <= k.bm[0] ? mix(k.bi[1], k.bm[1], (X - k.bi[0]) / (k.bm[0] - k.bi[0])) : X <= k.bo[0] ? mix(k.bm[1], k.bo[1], (X - k.bm[0]) / (k.bo[0] - k.bm[0])) : k.bo[1] - 0.6 * (X - k.bo[0]); },
    share(m, k, X, y, reach) { const h = (y - FIELD.line(k, X)) / m.size, gap = Math.max(5, (FIELD.line(k, X) - k.e[1]) / m.size - 5.3) + 6 * (1 - S(8, 18, X / m.size)); return h >= 0 ? 1 - S(3, reach, h) : 1 - S(0, gap, -h); },
    innerUp(m, k, X, y) { const a = Math.abs(X) / m.size; return [0, 5.5 * (1 - S(14, 36, a)) * (0.82 + 0.18 * S(0, 10, a)) * FIELD.share(m, k, Math.abs(X), y, 58), 0, 0]; },
    outerUp(m, k, X, y) { const a = X / m.size, t = k.bo[0] / m.size; return X <= 0 ? [0, 0, 0, 0] : [0, (6.2 - 2.7 * S(k.bm[0] / m.size, t + 2, a)) * S(14, 36, a) * (1 - S(t - 2, t + 16, a)) * FIELD.share(m, k, X, y, 58), 0, 0]; },
    down(m, k, X, y) {
        const a = X / m.size, t = k.bo[0] / m.size, b = k.bm[0] / m.size, q = FIELD.share(m, k, Math.max(0, X), y, 44);
        const d = a < 0 ? 1.2 * Math.max(0, 1 + a / 9) : a < 12 ? 1.2 + 1.6 * S(0, 12, a) : a < b ? 2.8 + 1.8 * S(12, b, a) : a < t ? 4.6 - 2.4 * S(b, t, a) : 2.2 * (1 - S(t, t + 16, a));
        return [a <= 0 ? 0 : -2.9 * S(0, 9, a) * (1 - S(16, 44, a)) * q, -d * q, 0.5 * q * S(0, 6, a) * (1 - S(40, 56, a)), 1.1 * bump(Math.hypot(a - 12.5, 0.9 * (y - FIELD.line(k, X)) / m.size) / 11)];
    },
};

export const cheekPull = (jaw, smile = 0) => (1 - Math.exp(-Math.max(0, jaw) / 0.3)) * (1 - 0.7 * Math.min(1, Math.max(0, smile)));
const KIND = { mouthSmile: ['smile', true], mouthFrown: ['frown', true], mouthStretch: ['stretch', true], mouthPucker: ['pucker', false], jawOpen: ['drop', true], browInnerUp: ['innerUp', true], browOuterUp: ['outerUp', true], browDown: ['down', true] };

function frontOf(P, N, n, m) {
    const C = 3, x0 = -78, y0 = m.L.c[1] - 60, W = 53, H = 64, Z = new Float64Array(W * H), A = new Float64Array(W * H);
    for (let v = 0; v < n; v++) { if (N[3 * v + 2] < 0.05 || P[3 * v + 2] < m.L.c[2] - 70) continue; const i = Math.round((P[3 * v] - x0) / C), j = Math.round((P[3 * v + 1] - y0) / C); if (i < 0 || j < 0 || i >= W || j >= H) continue; Z[j * W + i] += P[3 * v + 2]; A[j * W + i] += 1; }
    const G = [1, 0.88, 0.61, 0.32, 0.14, 0.04], soft = (a) => { const b = new Float64Array(W * H), c = new Float64Array(W * H);
        for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { let s = 0; for (let d = -5; d <= 5; d++) if (i + d >= 0 && i + d < W) s += G[Math.abs(d)] * a[j * W + i + d]; b[j * W + i] = s; }
        for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { let s = 0; for (let d = -5; d <= 5; d++) if (j + d >= 0 && j + d < H) s += G[Math.abs(d)] * b[(j + d) * W + i]; c[j * W + i] = s; }
        return c; }, z = soft(Z), a = soft(A);
    for (let i = 0; i < W * H; i++) z[i] = a[i] > 1e-6 ? z[i] / a[i] : NaN;
    return (x, y) => { const f = Math.min(W - 1.001, Math.max(0, (x - x0) / C)), g = Math.min(H - 1.001, Math.max(0, (y - y0) / C)), i = Math.floor(f), j = Math.floor(g), p = f - i, q = g - j, k = j * W + i;
        return (z[k] * (1 - p) + z[k + 1] * p) * (1 - q) + (z[k + W] * (1 - p) + z[k + W + 1] * p) * q; };
}

function mover(st, m, front, name) {
    const key = name.replace(/(Left|Right)$/, ''), [kind, slides] = KIND[key], s = /Right$/.test(name) ? -1 : 1, k = s > 0 ? m.L : m.R, z = m.size, f = FIELD[kind];
    return (x, y, out) => { const [a, b, c, e] = f(m, k, s * x, y), dx = s * a * z, dy = b * z; let dz = c * z; if (slides && (dx || dy)) { const h = front(x + dx, y + dy) - front(x, y); if (h === h) dz += h; } out[0] = dx; out[1] = dy; out[2] = dz; out[3] = e * z; return out; };
}

export function fitExpressions(st, rec, { surfaceNormals, turnInto, wid, nw } = {}) {
    const g = rec.geo, dict = rec.mesh.morphTargetDictionary, n = rec.n, head = st.recOf('skin_HEAD'), table = st.ctx.human?.face?.controls; if (dict[EXPRESS_NAMES[0]] == null || !table) return;
    const m = marksOf(st), P = g.attributes.position, N = g.attributes.normal, si = g.attributes.skinIndex, sw = g.attributes.skinWeight, bones = rec.mesh.skeleton.bones, base = new Float64Array(3 * n), nor = new Float64Array(3 * n), isHead = rec === head;
    for (let v = 0; v < n; v++) { base[3 * v] = 1e3 * P.getX(v); base[3 * v + 1] = 1e3 * P.getY(v); base[3 * v + 2] = 1e3 * P.getZ(v); nor[3 * v] = N.getX(v); nor[3 * v + 1] = N.getY(v); nor[3 * v + 2] = N.getZ(v); }
    const front = isHead ? (st.expressFront = frontOf(base, nor, n, m)) : st.expressFront; if (!front) return;
    const acc = wid ? new Float64Array(3 * nw) : null, F = g.index?.array, n0 = wid ? surfaceNormals(base, F, wid, nw, new Float64Array(3 * n), acc) : null, n1 = wid ? new Float64Array(3 * n) : null, full = new Float64Array(3 * n), d = [0, 0, 0, 0], t = [0, 0, 0], back = m.L.c[2] - 66 * m.size;
    for (const name of EXPRESS_NAMES) {
        const go = mover(st, m, front, name), own = new Map(), dp = g.morphAttributes.position[dict[name]].array, dn = g.morphAttributes.normal[dict[name]].array; dp.fill(0); dn.fill(0); full.set(base);

        const line = (j, p) => { const o = /^lip_upper/.test(j) ? j.replace('upper', 'lower') : /^lip_lower/.test(j) ? j.replace('lower', 'upper') : null; if (!o) return p; const q = m.J(o); return [0.5 * (p[0] + q[0]), 0.5 * (p[1] + q[1])]; };
        const keys = []; for (const j of OWN(name)) { const p = line(j, m.J(j)); go(p[0], p[1], d); const e = [d[0], d[1], d[2]]; own.set(bones.findIndex((b) => b.name === j), e); if (Math.hypot(...e) > 0.02) keys.push([j, 'trans', e]); }
        if (isHead) table[name] = [...(table[name] || []).filter((k) => !(k[1] === 'trans' && OWN(name).includes(k[0]))), ...keys];
        let any = false;
        for (let v = 0; v < n; v++) {
            const k = 3 * v; if (base[k + 2] < back) continue;
            let a = 0, b = 0, c = 0, all = 0;
            for (let i = 0; i < 4; i++) { const w = sw.getComponent(v, i); all += w; const q = own.get(si.getComponent(v, i)); if (q && w) { a += w * q[0]; b += w * q[1]; c += w * q[2]; } }

            go(base[k], base[k + 1], d); if (!(Math.abs(d[0]) + Math.abs(d[1]) + Math.abs(d[2]) + d[3] + Math.abs(a) + Math.abs(b) + Math.abs(c) > 1e-3)) continue;

            const e = d[3] * S(0.1, 0.5, nor[k + 2]), x = d[0] + e * nor[k], y = d[1] + e * nor[k + 1], z = d[2] + e * nor[k + 2];
            if (all > 0) { a /= all; b /= all; c /= all; }
            full[k] += x; full[k + 1] += y; full[k + 2] += z; dp[k] = 1e-3 * (x - a); dp[k + 1] = 1e-3 * (y - b); dp[k + 2] = 1e-3 * (z - c); any = true;
        }
        if (!any || !wid) continue;
        surfaceNormals(full, F, wid, nw, n1, acc);
        for (let v = 0; v < n; v++) {
            const k = 3 * v; if (n0[k] * n1[k] + n0[k + 1] * n1[k + 1] + n0[k + 2] * n1[k + 2] > 0.999995) continue;
            const a = nor[k], b = nor[k + 1], c = nor[k + 2], l = Math.hypot(a, b, c) || 1; turnInto(t, 0, n0[k], n0[k + 1], n0[k + 2], n1[k], n1[k + 1], n1[k + 2], a / l, b / l, c / l);
            dn[k] = t[0] - a / l; dn[k + 1] = t[1] - b / l; dn[k + 2] = t[2] - c / l;
        }
    }
}

export function carryHairs(st, meshes, textures) {
    const head = st.recOf('skin_HEAD'), table = st.ctx.human?.face?.controls, mesh = meshes?.[0], THREE = globalThis.THREE, names = EXPRESS_NAMES.filter((n) => n.startsWith('brow')), dict = head?.mesh.morphTargetDictionary; if (!mesh || !table || dict?.[names[0]] == null) return null;
    const hg = head.geo, HP = hg.attributes.position, hi = hg.attributes.skinIndex, hw = hg.attributes.skinWeight, hb = head.mesh.skeleton.bones, F = (hg.userData?.whole || hg.index).array, g = mesh.geometry, P = g.attributes.position, n = P.count, C = 6, G = new Map(), key = (x, y, z) => (x + 64) * 65536 + (y + 1024) * 128 + z + 64;
    let y0 = 1e9, y1 = -1e9, z0 = 1e9; for (let v = 0; v < n; v++) { const y = 1e3 * P.getY(v), z = 1e3 * P.getZ(v); y0 = Math.min(y0, y); y1 = Math.max(y1, y); z0 = Math.min(z0, z); }
    const at = (v) => [1e3 * HP.getX(v), 1e3 * HP.getY(v), 1e3 * HP.getZ(v)];
    for (let t = 0; t < F.length; t += 3) { const a = at(F[t]); if (a[1] < y0 - 8 || a[1] > y1 + 8 || a[2] < z0 - 8) continue; const b = at(F[t + 1]), c = at(F[t + 2]), k = key(...[0, 1, 2].map((i) => Math.floor((a[i] + b[i] + c[i]) / 3 / C))); (G.get(k) || G.set(k, []).get(k)).push([F[t], F[t + 1], F[t + 2], a, b, c]); }

    const foot = new Int32Array(3 * n), bary = new Float32Array(3 * n);
    for (let v = 0; v < n; v++) {
        const p = [1e3 * P.getX(v), 1e3 * P.getY(v), 1e3 * P.getZ(v)], c0 = p.map((x) => Math.floor(x / C)); let best = null, far = 1e9;
        for (let x = -1; x <= 1; x++) for (let y = -1; y <= 1; y++) for (let z = -1; z <= 1; z++) for (const T of G.get(key(c0[0] + x, c0[1] + y, c0[2] + z)) || []) {
            const [, , , a, b, c] = T, ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2], dx = p[0] - a[0], dy = p[1] - a[1], dz = p[2] - a[2], uu = ux * ux + uy * uy + uz * uz, uv = ux * vx + uy * vy + uz * vz, vv = vx * vx + vy * vy + vz * vz, du = dx * ux + dy * uy + dz * uz, dv = dx * vx + dy * vy + dz * vz, den = uu * vv - uv * uv; if (den < 1e-9) continue;
            let s = Math.max(0, (vv * du - uv * dv) / den), q = Math.max(0, (uu * dv - uv * du) / den); const all = s + q; if (all > 1) { s /= all; q /= all; }
            const f = (dx - s * ux - q * vx) ** 2 + (dy - s * uy - q * vy) ** 2 + (dz - s * uz - q * vz) ** 2; if (f < far) { far = f; best = [T, 1 - s - q, s, q]; }
        }
        for (let i = 0; i < 3; i++) { foot[3 * v + i] = best ? best[0][i] : 0; bary[3 * v + i] = best ? best[i + 1] : 0; }
    }

    const pull = (I, W, bones, keys) => { const own = new Map(keys.filter((k) => k[1] === 'trans' && BROWS.includes(k[0])).map((k) => [bones.findIndex((b) => b.name === k[0]), k[2]])); return (v, o) => { let all = 0; o[0] = o[1] = o[2] = 0; for (let i = 0; i < 4; i++) { const w = W.getComponent(v, i), q = own.get(I.getComponent(v, i)); all += w; if (q && w) { o[0] += w * q[0]; o[1] += w * q[1]; o[2] += w * q[2]; } } if (all > 0) { o[0] /= all; o[1] /= all; o[2] /= all; } return o; }; };
    const out = names.map((name) => {
        const skin = pull(hi, hw, hb, table[name]), hair = pull(g.attributes.skinIndex, g.attributes.skinWeight, mesh.skeleton.bones, table[name]), dp = hg.morphAttributes.position[dict[name]].array, a = new Float32Array(3 * n), o = [0, 0, 0];
        for (let v = 0; v < n; v++) { let x = 0, y = 0, z = 0; for (let i = 0; i < 3; i++) { const w = bary[3 * v + i], f = foot[3 * v + i]; if (!w) continue; skin(f, o); x += w * (1e3 * dp[3 * f] + o[0]); y += w * (1e3 * dp[3 * f + 1] + o[1]); z += w * (1e3 * dp[3 * f + 2] + o[2]); } hair(v, o); a[3 * v] = 1e-3 * (x - o[0]); a[3 * v + 1] = 1e-3 * (y - o[1]); a[3 * v + 2] = 1e-3 * (z - o[2]); }
        const b = new THREE.BufferAttribute(a, 3); b.name = name; return b;
    });
    const was = g.morphAttributes.position;
    if (was?.length === out.length) {
        was.forEach((w, i) => { w.array.set(out[i].array); w.needsUpdate = true; });

        for (const tex of textures ? textures(mesh.userData.express || (mesh.userData.express = {}), g) : []) { const im = tex.image, per = im.width * im.height * 4; out.forEach((w, i) => { for (let v = 0; v < n; v++) for (let q = 0; q < 3; q++) im.data[i * per + 4 * v + q] = w.array[3 * v + q]; }); tex.needsUpdate = true; }
    } else {
        g.morphAttributes.position = out; g.morphTargetsRelative = true; mesh.updateMorphTargets();
        const twin = mesh.userData.coatPrepass; if (twin?.isMesh) { twin.morphTargetDictionary = mesh.morphTargetDictionary; twin.morphTargetInfluences = mesh.morphTargetInfluences; }
    }
    return { points: n };
}
