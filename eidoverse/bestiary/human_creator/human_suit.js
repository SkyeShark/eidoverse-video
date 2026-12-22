export const FIELDS = {
    F: [[120.5, 1181, 198.5, 17, 0.08], [-120.5, 1181, 198.5, 17, 0.08], [0, 992, 165, 18]],
    M: [[0, 1052, 149, 18]],
};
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
    const out = { discs, twins, turn: [...turn], tris: I.filter((t) => t.some((w) => turn.has(w))) };
    plans.set(key, out);
    return out;
}

export function underCloth(body, sex) {
    const geo = body.geometry, P = geo.attributes.position, N = geo.attributes.normal, rb = geo.attributes._restbase || P, rest = new Float32Array(3 * rb.count);
    for (let i = 0; i < rb.count; i++) { rest[3 * i] = rb.getX(i); rest[3 * i + 1] = rb.getY(i); rest[3 * i + 2] = rb.getZ(i); }
    const p = planOf(sex, geo, rest);
    let on = false, own = null;
    const touched = [...new Set([...p.turn, ...p.discs.flatMap((d) => d.inside)])].flatMap((w) => p.twins.get(w));
    const flag = () => { P.needsUpdate = true; N.needsUpdate = true; };
    const keep = () => { own = { P: touched.map((i) => [P.getX(i), P.getY(i), P.getZ(i)]), N: touched.map((i) => [N.getX(i), N.getY(i), N.getZ(i)]) }; };
    const lay = () => {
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
        flag();
    };
    return {
        get on() { return on; },
        set(v) {
            if (!!v === on) return;
            on = !!v;
            if (on) { keep(); lay(); return; }
            touched.forEach((i, k) => { P.setXYZ(i, ...own.P[k]); N.setXYZ(i, ...own.N[k]); });
            flag();
        },
        again() { if (on) { keep(); lay(); } },
        points: touched.length,
    };
}
