export const FIELDS = {
    F: [[120.5, 1181, 198.5, 17, 0.08], [-120.5, 1181, 198.5, 17, 0.08], [0, 992, 165, 18]],
    M: [[0, 1052, 149, 18]],
};

export const CHEST = { F: { y: [1035, 1085, 1275, 1345], z: [20, 80] }, M: { y: [1130, 1180, 1380, 1440], z: [20, 80] } };
export const CLOTH = { pull: 150e-6, down: 0.12, hold: 0.002, rounds: 60, near: 2e-5 };
const plans = new Map();

function plan(P, I, place, ring, at) {
    const [cx, cy, cz, r, pull = 0] = at, inside = [], seen = new Set();
    for (let i = 0; i < place.length; i++) {
        const w = place[i];
        if (seen.has(w)) continue;
        seen.add(w);
        if (Math.hypot(P[3 * w] * 1e3 - cx, P[3 * w + 1] * 1e3 - cy, P[3 * w + 2] * 1e3 - cz) < r) inside.push(w);
    }
    const n = inside.length, no = new Map(inside.map((w, k) => [w, k]));
    if (!n) return null;

    const rows = new Set(inside);
    for (const w of inside) for (const q of ring.get(w)) rows.add(q);
    const held = new Map(), hold = (w) => { if (!held.has(w)) held.set(w, held.size); return held.get(w); };
    const K = Array.from({ length: n }, () => new Float64Array(n)), B = Array.from({ length: n }, () => new Map());
    for (const w of rows) {
        const near = ring.get(w), c = near.map((q) => 1 / Math.max(1e-5, Math.hypot(P[3 * q] - P[3 * w], P[3 * q + 1] - P[3 * w + 1], P[3 * q + 2] - P[3 * w + 2]))), s = c.reduce((a, b) => a + b, 0);
        const row = [[w, 1], ...near.map((q, k) => [q, -c[k] / s])];
        for (const [a, u] of row) {
            const i = no.get(a);
            if (i === undefined) continue;
            for (const [b, v] of row) { const j = no.get(b); if (j !== undefined) K[i][j] += u * v; else { const h = hold(b); B[i].set(h, (B[i].get(h) || 0) - u * v); } }
        }
    }

    if (pull > 0) for (const w of inside) {
        const i = no.get(w);
        for (const q of ring.get(w)) { const j = no.get(q); K[i][i] += pull; if (j !== undefined) K[i][j] -= pull; else { const h = hold(q); B[i].set(h, (B[i].get(h) || 0) + pull); } }
    }

    const m = held.size, T = B.map((b) => { const t = new Float64Array(m); for (const [h, v] of b) t[h] = v; return t; });
    for (let c = 0; c < n; c++) {
        let p = c;
        for (let i = c + 1; i < n; i++) if (Math.abs(K[i][c]) > Math.abs(K[p][c])) p = i;
        [K[c], K[p]] = [K[p], K[c]]; [T[c], T[p]] = [T[p], T[c]];
        const d = K[c][c];
        for (let j = c; j < n; j++) K[c][j] /= d;
        for (let j = 0; j < m; j++) T[c][j] /= d;
        for (let i = 0; i < n; i++) {
            const f = K[i][c];
            if (i === c || f === 0) continue;
            for (let j = c; j < n; j++) K[i][j] -= f * K[c][j];
            for (let j = 0; j < m; j++) T[i][j] -= f * T[c][j];
        }
    }
    return { inside, held: [...held.keys()], T };
}

function planOf(sex, geo, rest) {
    const key = `${sex}:${rest.length}`;
    if (plans.has(key)) return plans.get(key);
    const n = rest.length / 3, place = new Int32Array(n), at = new Map(), twins = new Map();
    for (let i = 0; i < n; i++) {
        const k = `${Math.round(rest[3 * i] * 2e4)},${Math.round(rest[3 * i + 1] * 2e4)},${Math.round(rest[3 * i + 2] * 2e4)}`;
        if (!at.has(k)) at.set(k, i);
        place[i] = at.get(k);
        if (!twins.has(place[i])) twins.set(place[i], []);
        twins.get(place[i]).push(i);
    }
    const g = geo.index.array, I = [];
    const ring = new Map(), tie = (u, v) => { if (!ring.has(u)) ring.set(u, []); if (!ring.get(u).includes(v)) ring.get(u).push(v); };
    for (let t = 0; t + 2 < g.length; t += 3) {
        const [x, y, z] = [place[g[t]], place[g[t + 1]], place[g[t + 2]]];
        if (x === y || y === z || x === z) continue;
        I.push([x, y, z]); tie(x, y); tie(y, x); tie(y, z); tie(z, y); tie(x, z); tie(z, x);
    }
    const discs = (FIELDS[sex] || []).map((f) => plan(rest, I, place, ring, f)).filter(Boolean);

    const turn = new Set(); for (const d of discs) for (const w of d.inside) { turn.add(w); for (const q of ring.get(w)) turn.add(q); }
    const out = { discs, twins, turn: [...turn], tris: I.filter((t) => t.some((w) => turn.has(w))), I };
    plans.set(key, out);
    return out;
}

function chestOf(p, sex, body, rest) {
    if (p.chest !== undefined) return p.chest;
    const g = CHEST[sex], J = body.geometry.attributes.skinIndex, W = body.geometry.attributes.skinWeight, names = body.skeleton?.bones?.map((b) => b.name);
    if (!g || !J || !names) return (p.chest = null);
    const arm = names.map((n) => /arm|hand|shoulder|clav|finger|thumb|elbow|wrist/i.test(n)), step = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
    const much = new Map(), of = (w) => {
        if (much.has(w)) return much.get(w);
        let a = 0; for (let k = 0; k < 4; k++) if (arm[J.getComponent(w, k)]) a += W.getComponent(w, k);
        const y = rest[3 * w + 1] * 1e3, z = rest[3 * w + 2] * 1e3, m = step(g.y[0], g.y[1], y) * (1 - step(g.y[2], g.y[3], y)) * step(g.z[0], g.z[1], z) * (1 - step(0.1, 0.35, a));
        much.set(w, m); return m;
    };
    const tris = p.I.filter((t) => t.some((w) => of(w) > 0)), all = [...new Set(tris.flat())].sort((a, b) => of(b) - of(a) || a - b), n = all.filter((w) => of(w) > 0).length;
    if (!n) return (p.chest = null);
    const no = new Map(all.map((w, i) => [w, i])), T = new Int32Array(tris.flat().map((w) => no.get(w))), m = Float64Array.from(all, of);
    const near = Array.from({ length: n }, () => []);
    for (let t = 0; t < T.length; t += 3) for (let i = 0; i < 3; i++) { const a = T[t + i]; if (a < n) for (let j = 0; j < 3; j++) { const b = T[t + j]; if (b !== a && !near[a].includes(b)) near[a].push(b); } }
    const from = new Int32Array(n + 1); near.forEach((r, i) => { from[i + 1] = from[i] + r.length; });
    const to = new Int32Array(from[n]); near.forEach((r, i) => to.set(r, from[i]));
    const slot = new Int32Array(3 * T.length).fill(-1);
    for (let t = 0; t < T.length; t += 3) for (let i = 0; i < 3; i++) { const a = T[t + i]; if (a < n) for (let j = 0; j < 3; j++) slot[3 * t + 3 * i + j] = i === j ? -2 : from[a] + near[a].indexOf(T[t + j]); }
    const c = { all, n, T, m, from, to, slot, way: null };
    c.way = outward(c, Float64Array.from(all.flatMap((w) => [rest[3 * w], rest[3 * w + 1], rest[3 * w + 2]])));
    return (p.chest = c);
}

function sums(T, P, into) {
    for (let t = 0; t < T.length; t += 3) {
        const a = 3 * T[t], b = 3 * T[t + 1], d = 3 * T[t + 2], ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[d] - P[a], vy = P[d + 1] - P[a + 1], vz = P[d + 2] - P[a + 2];
        const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx;
        for (const q of [a, b, d]) { into[q] += x; into[q + 1] += y; into[q + 2] += z; }
    }
    return into;
}

function outward({ all, n, T }, S) {
    const N = all.length, way = sums(T, S, new Float64Array(3 * N)), one = (from, y = 1) => { for (let i = from; i < N; i++) { way[3 * i + 1] *= y; const l = Math.hypot(way[3 * i], way[3 * i + 1], way[3 * i + 2]) || 1; for (let k = 0; k < 3; k++) way[3 * i + k] /= l; } };
    one(0); one(0, 0.3);
    for (let r = 0; r < 40; r++) {
        const q = new Float64Array(3 * N);
        for (let t = 0; t < T.length; t += 3) for (let k = 0; k < 3; k++) { const s = way[3 * T[t] + k] + way[3 * T[t + 1] + k] + way[3 * T[t + 2] + k]; q[3 * T[t] + k] += s; q[3 * T[t + 1] + k] += s; q[3 * T[t + 2] + k] += s; }
        for (let i = 0; i < n; i++) { const l = Math.hypot(q[3 * i], q[3 * i + 1], q[3 * i + 2]) || 1; for (let k = 0; k < 3; k++) way[3 * i + k] = q[3 * i + k] / l; }
    }
    return way;
}

function stretch(c, S) {
    const { n, T, m, from, to, slot, way } = c, N = c.all.length, area = new Float64Array(N), was = sums(T, S, new Float64Array(3 * N)), K = new Float64Array(to.length), own = new Float64Array(n);

    const h = [0, 0, 0], v = [0, 0, 0];
    for (let t = 0; t < T.length; t += 3) {
        const a1 = 3 * T[t], b1 = 3 * T[t + 1], d1 = 3 * T[t + 2], ux = S[b1] - S[a1], uy = S[b1 + 1] - S[a1 + 1], uz = S[b1 + 2] - S[a1 + 2], wx = S[d1] - S[a1], wy = S[d1 + 1] - S[a1 + 1], wz = S[d1 + 2] - S[a1 + 2];
        let nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx; const l = Math.hypot(nx, ny, nz); if (l < 1e-14) continue;
        nx /= l; ny /= l; nz /= l; let hx = nz, hz = -nx; const g = Math.hypot(hx, hz) || 1; hx /= g; hz /= g;
        const vx = ny * hz, vy = nz * hx - nx * hz, vz = -ny * hx, a0 = 3 * T[t];
        for (let k = 0; k < 3; k++) { const a = 3 * T[t + k], x = S[a] - S[a0], y = S[a + 1] - S[a0 + 1], z = S[a + 2] - S[a0 + 2]; h[k] = x * hx + z * hz; v[k] = x * vx + y * vy + z * vz; area[T[t + k]] += l / 6; }
        const b = [v[1] - v[2], v[2] - v[0], v[0] - v[1]], d = [h[2] - h[1], h[0] - h[2], h[1] - h[0]];
        for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) { const s = slot[3 * t + 3 * i + j]; if (s === -1) continue; const w = (b[i] * b[j] + CLOTH.down * d[i] * d[j]) / (2 * l); if (s === -2) own[T[t + i]] += w; else K[s] += w; }
    }
    const X = Float64Array.from(S), u = new Float64Array(n);
    for (let r = 0; r < CLOTH.rounds; r++) {
        let far = 0;
        for (let i = 0; i < n; i++) {
            const a = 3 * i; let x = own[i] * S[a], y = own[i] * S[a + 1], z = own[i] * S[a + 2];
            for (let e = from[i]; e < from[i + 1]; e++) { const q = 3 * to[e], w = K[e]; x += w * X[q]; y += w * X[q + 1]; z += w * X[q + 2]; }
            const pull = -(x * way[a] + y * way[a + 1] + z * way[a + 2]), hold = area[i] / CLOTH.pull * ((pull < 0 ? 1 : CLOTH.hold) + 6 * (1 - m[i]) / (m[i] + 0.02));
            const to1 = pull / (own[i] + hold), next = u[i] + (r > 2 ? 1.6 : 1) * (to1 - u[i]);
            far = Math.max(far, Math.abs(next - u[i])); u[i] = next;
            for (let k = 0; k < 3; k++) X[a + k] = S[a + k] + next * way[a + k];
        }
        if (far < CLOTH.near) break;
    }
    return { X, was, now: sums(T, X, new Float64Array(3 * N)) };
}

export function underCloth(body, sex) {
    const geo = body.geometry, P = geo.attributes.position, N = geo.attributes.normal, rb = geo.attributes._restbase || P, rest = new Float32Array(3 * rb.count);
    for (let i = 0; i < rb.count; i++) { rest[3 * i] = rb.getX(i); rest[3 * i + 1] = rb.getY(i); rest[3 * i + 2] = rb.getZ(i); }
    const p = planOf(sex, geo, rest);

    let on = false, own = null, chest = null, laid = null;
    const few = [...new Set([...p.turn, ...p.discs.flatMap((d) => d.inside)])].flatMap((w) => p.twins.get(w)), more = () => (chest ? [...new Set([...few, ...chest.all.slice(0, chest.n).flatMap((w) => p.twins.get(w))])] : few);
    let touched = few;
    const flag = () => { P.needsUpdate = true; N.needsUpdate = true; };
    const keep = () => { own = { P: touched.map((i) => [P.getX(i), P.getY(i), P.getZ(i)]), N: touched.map((i) => [N.getX(i), N.getY(i), N.getZ(i)]) }; };

    const known = new Map(), numbers = () => { const had = known.get(on), ids = had?.ids ?? [...new Set([...touched, ...p.discs.flatMap((d) => d.held), ...p.tris.flat(), ...(on === 'suit' && chest ? chest.all : [])])], of = new Float32Array(6 * ids.length); ids.forEach((i, k) => { of[6 * k] = P.getX(i); of[6 * k + 1] = P.getY(i); of[6 * k + 2] = P.getZ(i); of[6 * k + 3] = N.getX(i); of[6 * k + 4] = N.getY(i); of[6 * k + 5] = N.getZ(i); }); return { ids, of }; };
    const lay = () => {
        const asked = numbers(), had = known.get(on); if (had && had.of.every((x, k) => x === asked.of[k])) { laid = had.laid; touched.forEach((i, k) => { P.setXYZ(i, ...laid.P[k]); N.setXYZ(i, ...laid.N[k]); }); flag(); return; }
        for (const d of p.discs) {
            const H = d.held.map((w) => [P.getX(w), P.getY(w), P.getZ(w)]);
            d.inside.forEach((w, i) => {
                const t = d.T[i]; let x = 0, y = 0, z = 0;
                for (let j = 0; j < H.length; j++) { x += t[j] * H[j][0]; y += t[j] * H[j][1]; z += t[j] * H[j][2]; }
                for (const q of p.twins.get(w)) P.setXYZ(q, x, y, z);
            });
        }
        const S = new Map(p.turn.map((w) => [w, [0, 0, 0]]));
        for (const [a, b, c] of p.tris) {
            const ux = P.getX(b) - P.getX(a), uy = P.getY(b) - P.getY(a), uz = P.getZ(b) - P.getZ(a), vx = P.getX(c) - P.getX(a), vy = P.getY(c) - P.getY(a), vz = P.getZ(c) - P.getZ(a);
            const n = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
            for (const w of [a, b, c]) { const s = S.get(w); if (s) for (let k = 0; k < 3; k++) s[k] += n[k]; }
        }
        for (const [w, s] of S) { const l = Math.hypot(...s) || 1; for (const q of p.twins.get(w)) N.setXYZ(q, s[0] / l, s[1] / l, s[2] / l); }
        if (on === 'suit' && chest) span();
        laid = { P: touched.map((i) => [P.getX(i), P.getY(i), P.getZ(i)]), N: touched.map((i) => [N.getX(i), N.getY(i), N.getZ(i)]) };
        known.set(on, { ...asked, laid }); flag();
    };
    const span = () => {
        const A = chest.all, S = new Float64Array(3 * A.length);
        A.forEach((w, i) => { S[3 * i] = P.getX(w); S[3 * i + 1] = P.getY(w); S[3 * i + 2] = P.getZ(w); });
        const { X, was, now } = stretch(chest, S);

        for (let i = 0; i < chest.n; i++) {
            const a = 3 * i, l = Math.hypot(was[a], was[a + 1], was[a + 2]) || 1, k = Math.hypot(now[a], now[a + 1], now[a + 2]) || 1, d = [0, 1, 2].map((j) => now[a + j] / k - was[a + j] / l);
            for (const q of p.twins.get(A[i])) {
                P.setXYZ(q, X[a], X[a + 1], X[a + 2]);
                const x = N.getX(q) + d[0], y = N.getY(q) + d[1], z = N.getZ(q) + d[2], r = Math.hypot(x, y, z) || 1; N.setXYZ(q, x / r, y / r, z / r);
            }
        }
    };
    return {
        get on() { return on; },
        set(v) {
            const next = v === 'suit' ? 'suit' : !!v;
            if (next === on) return;
            if (on) { touched.forEach((i, k) => { P.setXYZ(i, ...own.P[k]); N.setXYZ(i, ...own.N[k]); }); flag(); }
            on = next;
            if (!on) return;
            if (on === 'suit' && !chest) chest = chestOf(p, sex, body, rest);
            touched = on === 'suit' ? more() : few; keep(); lay();
        },

        again() {
            if (!on) return;
            const other = (A, was) => touched.some((i, k) => A.getX(i) !== was[k][0] || A.getY(i) !== was[k][1] || A.getZ(i) !== was[k][2]);
            if (other(P, laid.P)) keep();

            else if (other(N, laid.N)) touched.forEach((i, k) => { P.setXYZ(i, ...own.P[k]); N.setXYZ(i, ...own.N[k]); });
            else return;
            lay();
        },
        get points() { return touched.length; },
    };
}
