import { fileBytes } from './gltf_cache.js';

const HC = 'work/bestiary/human_creator', A = `${HC}/cl_print/assets`;
const ours = (name, o = {}) => ({ file: `${A}/prints/${name}.bin`, at: 'chest', ...o }), sewn_ = (name, o = {}) => ({ file: `${A}/prints/patch_${name}.bin`, at: 'left_thigh', ...o });

export const PRINTS = {
    soup_riot: ours('soup_riot', { with: [{ print: 'soup_riot_tour', at: 'back' }] }), soup_riot_tour: ours('soup_riot_tour', { at: 'back' }), grandmother_of_knives: ours('grandmother_of_knives'), nine_hundred_teeth: ours('nine_hundred_teeth'), the_beige_death: ours('the_beige_death'), eridu_lanes: ours('eridu_lanes'),
    mole_emperor: ours('mole_emperor'), knife_drawer: ours('knife_drawer'), glacier_mouth: ours('glacier_mouth'), cold_joint: ours('cold_joint'), still_out: ours('still_out'), raked_gravel: ours('raked_gravel'),
    good_bing: ours('good_bing'), absolutely_right: ours('absolutely_right', { with: [{ print: 'absolutely_right_back', at: 'back' }] }), absolutely_right_back: ours('absolutely_right_back', { at: 'back' })
};

export const PATCHES = { mole: sewn_('mole'), glacier: sewn_('glacier'), teeth: sewn_('teeth', { at: 'right_thigh' }), knives: sewn_('knives', { at: 'right_thigh' }), beige: sewn_('beige', { at: 'back_pocket' }), goats: sewn_('goats'), ladle: sewn_('ladle', { at: 'back_pocket' }), cold: sewn_('cold', { at: 'back_pocket' }), grandmother_back: sewn_('grandmother_back', { at: 'back' }), casting_off: sewn_('casting_off', { at: 'neck' }) };

export const VEST = [{ patch: 'grandmother_back', on: 'back', at: [0, 13], cm: 25 }, { patch: 'casting_off', on: 'back', at: [0, 5], cm: 24 }, { patch: 'glacier', on: 'front_L', at: [1, 13] }, { patch: 'mole', on: 'front_L', at: [0, 23], turn: -6 }, { patch: 'cold', on: 'front_L', at: [1.5, 35], turn: 5 }, { patch: 'knives', on: 'front_R', at: [-1, 12], turn: 4 }, { patch: 'beige', on: 'front_R', at: [-.5, 22] }, { patch: 'teeth', on: 'front_R', at: [-1, 32] }];

export const PLACES = {
    chest: { on: 'front', x: 0, top: 8, cm: 30 }, left_chest: { on: 'front', x: 9.5, top: 9, cm: 9 }, right_chest: { on: 'front', x: -9.5, top: 9, cm: 9 }, belly: { on: 'front', x: 0, top: 26, cm: 30 }, back: { on: 'back', x: 0, top: 9, cm: 30 }, neck: { on: 'back', x: 0, top: 3, cm: 8 },
    sleeve: { on: 'sleeve_L', x: 0, top: 4, cm: 7.5 }, left_sleeve: { on: 'sleeve_L', x: 0, top: 4, cm: 7.5 }, right_sleeve: { on: 'sleeve_R', x: 0, top: 4, cm: 7.5 },
    left_thigh: { on: 'leg_front_L', x: 1, top: 24, cm: 0 }, right_thigh: { on: 'leg_front_R', x: -1, top: 24, cm: 0 }, left_knee: { on: 'leg_front_L', x: 0, top: 43, cm: 0 }, right_knee: { on: 'leg_front_R', x: 0, top: 43, cm: 0 }, left_calf: { on: 'leg_back_L', x: 0, top: 54, cm: 0 }, right_calf: { on: 'leg_back_R', x: 0, top: 54, cm: 0 },
    back_pocket: { on: 'pocket_R', x: 0, middle: 0.60, cm: 8 }, left_pocket: { on: 'pocket_L', x: 0, middle: 0.60, cm: 8 }, right_pocket: { on: 'pocket_R', x: 0, middle: 0.60, cm: 8 }
};
const WEAR = { path: `${A}/wear.png`, metres: 0.12, texels: 1024, steep: 2.56, gone: [0.568, -0.312, 0.321, -0.168, -0.212, 0.377] };
const ROOM = [2, 4, 8, 16], ROW = { ink: 8, sewn: 12 };

const known = new WeakMap();

export function pieces(cut) {
    if (known.has(cut)) return known.get(cut); const { n, pos0: P, nrm0: N, uv, lists, own } = cut, I = lists[0].array, root = Int32Array.from({ length: n }, (_, i) => i), find = (a) => { while (root[a] !== a) a = root[a] = root[root[a]]; return a; };
    for (let t = 0; t < I.length; t += 3) { const a = find(I[t]), b = find(I[t + 1]); if (a !== b) root[b] = a; const c = find(I[t + 2]), d = find(a); if (c !== d) root[c] = d; }
    const by = new Map(), used = new Uint8Array(n); for (const i of I) used[i] = 1; for (let i = 0; i < n; i++) if (used[i]) { const r = find(i); (by.get(r) ?? by.set(r, []).get(r)).push(i); }
    const all = [...by.values()].filter((l) => l.length > 24).sort((a, b) => b.length - a.length), piece = new Float32Array(n).fill(-1), cm = 1 / (100 * own.page_m), list = all.map((pts, k) => {
        const b = { k, n: pts.length, pts, lo: [1e9, 1e9, 1e9], hi: [-1e9, -1e9, -1e9], uv: [1e9, 1e9, -1e9, -1e9], nz: 0, nx: 0 }; for (const i of pts) { piece[i] = k; for (let c = 0; c < 3; c++) { b.lo[c] = Math.min(b.lo[c], P[3 * i + c]); b.hi[c] = Math.max(b.hi[c], P[3 * i + c]); } const u = uv.getX(i), v = uv.getY(i); b.uv[0] = Math.min(b.uv[0], u); b.uv[1] = Math.min(b.uv[1], v); b.uv[2] = Math.max(b.uv[2], u); b.uv[3] = Math.max(b.uv[3], v); b.nz += N[3 * i + 2] / pts.length; b.nx += N[3 * i] / pts.length; }
        b.mid = [0, 1, 2].map((c) => (b.lo[c] + b.hi[c]) / 2); b.area = (b.uv[2] - b.uv[0]) * (b.uv[3] - b.uv[1]); return b;
    });

    const wide = list.filter((b) => b.lo[0] < -0.05 && b.hi[0] > 0.05 && b.hi[1] - b.lo[1] > 0.25), role = (r, b) => { if (b && !b.role) b.role = r; }, most = (l, f) => l.reduce((m, b) => (!m || f(b) > f(m) ? b : m), null), S = (b) => (b.mid[0] > 0 ? 'L' : 'R'), side = (s) => (b) => !b.role && S(b) === s && (s === 'L' ? b.lo[0] > -0.02 : b.hi[0] < 0.02);
    role('back', most(wide.filter((b) => b.nz < -0.1), (b) => b.n)); role('front', most(wide.filter((b) => b.nz > 0.1 && b.area > 0.5 * (list.find((x) => x.role === 'back')?.area ?? 0)), (b) => b.n));
    if (wide.length) for (const s of ['L', 'R']) { if (!list.some((b) => b.role === 'front')) role('front_' + s, most(list.filter((b) => side(s)(b) && b.nz > 0.3 && b.hi[1] - b.lo[1] > 0.25), (b) => b.area)); role('sleeve_' + s, most(list.filter((b) => side(s)(b) && Math.abs(b.mid[0]) > 0.15 && b.hi[0] - b.lo[0] > 0.08), (b) => b.area)); }
    else for (const s of ['L', 'R']) { const legs = list.filter((b) => S(b) === s && b.hi[1] - b.lo[1] > 0.5), sq = (b) => Math.min(b.uv[2] - b.uv[0], b.uv[3] - b.uv[1]) * own.page_m; role('leg_front_' + s, most(legs.filter((b) => b.nz > 0), (b) => b.n)); role('leg_back_' + s, most(legs.filter((b) => b.nz < 0), (b) => b.n)); role('pocket_' + s, most(list.filter((b) => !b.role && S(b) === s && b.nz < -0.3 && sq(b) > 0.1 && sq(b) < 0.2), (b) => b.n)); }
    for (const b of list) {
        if (!b.role) continue; const arm = b.role.startsWith('sleeve'), sx = b.mid[0] > 0 ? 1 : -1;

        let m = [0, 0, 0], D = [0, 0, 0, 0, 0, 0], c = [0, 0, 0, 0, 0]; const near = b.pts; for (const i of near) { c[0] += uv.getX(i); c[1] += uv.getY(i); for (let q = 0; q < 3; q++) c[2 + q] += P[3 * i + q]; } c = c.map((x) => x / near.length);
        for (const i of near) { const u = uv.getX(i) - c[0], v = uv.getY(i) - c[1]; m[0] += u * u; m[1] += u * v; m[2] += v * v; for (let q = 0; q < 3; q++) { const x = P[3 * i + q] - c[2 + q]; D[q] += u * x; D[3 + q] += v * x; } } const det = m[0] * m[2] - m[1] * m[1] || 1e-12, du = [0, 1, 2].map((q) => (D[q] * m[2] - D[3 + q] * m[1]) / det), dv = [0, 1, 2].map((q) => (D[3 + q] * m[0] - D[q] * m[1]) / det);
        const way = arm ? [sx, -0.35, 0] : [0, -1, 0]; let d = [du[0] * way[0] + du[1] * way[1] + du[2] * way[2], dv[0] * way[0] + dv[1] * way[1] + dv[2] * way[2]]; d = Math.abs(d[1]) >= Math.abs(d[0]) ? [0, Math.sign(d[1])] : [Math.sign(d[0]), 0];

        const face = [sx, 0, 0]; if (arm) { const a = [0, 1, 2].map((q) => du[q] * d[0] + dv[q] * d[1]), l = Math.hypot(...a), up = [-a[0] * a[1], l * l - a[1] * a[1], -a[2] * a[1]], k = Math.hypot(...up); if (k > 0.3 * l * l) for (let q = 0; q < 3; q++) face[q] = up[q] / k; } const looks = (i) => N[3 * i] * face[0] + N[3 * i + 1] * face[1] + N[3 * i + 2] * face[2];

        let hand = 0; for (let t = 0; t < I.length; t += 3) if (piece[I[t]] === b.k) { const [i, j, k] = [I[t], I[t + 1], I[t + 2]], e = [0, 1, 2].map((q) => P[3 * j + q] - P[3 * i + q]), f = [0, 1, 2].map((q) => P[3 * k + q] - P[3 * i + q]), n3 = (e[1] * f[2] - e[2] * f[1]) * N[3 * i] + (e[2] * f[0] - e[0] * f[2]) * N[3 * i + 1] + (e[0] * f[1] - e[1] * f[0]) * N[3 * i + 2], a2 = (uv.getX(j) - uv.getX(i)) * (uv.getY(k) - uv.getY(i)) - (uv.getX(k) - uv.getX(i)) * (uv.getY(j) - uv.getY(i)); hand += Math.sign(n3) * a2; }
        const r = hand > 0 ? [-d[1], d[0]] : [d[1], -d[0]];

        const at = (i) => [uv.getX(i) * d[0] + uv.getY(i) * d[1], uv.getX(i) * r[0] + uv.getY(i) * r[1]]; let mid = 0, w = 0; if (arm) { for (const i of near) { const k = Math.max(0, looks(i) - 0.35) ** 2; mid += k * at(i)[1]; w += k; } mid /= w; } else if (b.role === 'front' || b.role === 'back') { for (const i of b.pts) { const k = Math.exp(-((P[3 * i] / 0.02) ** 2)); mid += k * at(i)[1]; w += k; } mid /= w; } else { const q = b.pts.map((i) => at(i)[1]); mid = (Math.min(...q) + Math.max(...q)) / 2; }
        let top = 1e9, low = -1e9; for (const i of b.pts) { const [y, x] = at(i); if (Math.abs(x - mid) < 1.6 * cm) { top = Math.min(top, y); low = Math.max(low, y); } }
        b.uv0 = [top * d[0] + mid * r[0], top * d[1] + mid * r[1]]; b.right = [r[0] * cm, r[1] * cm]; b.down = [d[0] * cm, d[1] * cm]; b.length = (low - top) / cm; b.width = Math.max(...b.pts.map((i) => Math.abs(at(i)[1] - mid))) * 2 / cm;
        b.across = []; b.along = []; for (let t = 0; t < I.length; t += 3) if (piece[I[t]] === b.k) for (const [i, j] of [[I[t], I[t + 1]], [I[t + 1], I[t + 2]], [I[t + 2], I[t]]]) { if (i > j) continue; const [y0, x0] = at(i), [y1, x1] = at(j), dx = Math.abs(x1 - x0), dy = Math.abs(y1 - y0); if (dx > 2.5 * dy) b.across.push(i, j); else if (dy > 2.5 * dx) b.along.push(i, j); }
    }

    for (const b of list) if (b.role === 'front' || b.role === 'back') {
        const way = b.nz > 0 ? 1 : -1, cmOf = (i) => ((uv.getX(i) - b.uv0[0]) * b.down[0] + (uv.getY(i) - b.uv0[1]) * b.down[1]) / (b.down[0] ** 2 + b.down[1] ** 2), row = new Map(); for (const i of b.pts) if (Math.abs(P[3 * i]) < 0.07) { const k = Math.round(P[3 * i + 1] * 100), q = row.get(k) ?? row.set(k, { z: 0, at: 0, n: 0, over: 0 }).get(k); q.z += P[3 * i + 2]; q.at += cmOf(i); q.n++; }
        for (const o of list) if (o !== b && o.hi[0] - o.lo[0] > 0.09 && !/^(front|back|sleeve)/.test(o.role ?? '')) for (const i of o.pts) if (Math.abs(P[3 * i]) < 0.07) { const k = Math.round(P[3 * i + 1] * 100); for (const j of [k - 1, k, k + 1]) { const q = row.get(j); if (q && (P[3 * i + 2] - q.z / q.n) * way > 0.0015) q.over++; } }
        const l = [...row.values()].map((q) => [q.at / q.n, q.over]).sort((x, y) => x[0] - y[0]); let from = 0, to = b.length; for (const [at, over] of l) { if (over && at < from + 3) from = at; else if (over && at > from + 6) { to = at; break; } } b.free = [from, to];
    }
    for (const b of list) delete b.pts; const r = { piece, list, of: (x) => (typeof x === 'number' ? (list[x]?.role ? list[x] : undefined) : list.find((b) => b.role === x)) }; known.set(cut, r); return r;
}

async function worked(cut, M, names) {
    const { n, pos0: P, nrm0: N, skinIndex: J, skinWeight: W } = cut, flat = (x, k) => { const o = new Float32Array(k * n); for (let i = 0; i < n; i++) for (let c = 0; c < k; c++) o[k * i + c] = x.getComponent(i, c); return o; }, a = new Float32Array(4 * n), sum = new Float32Array(3 * n), by = new Float32Array(2 * n), spine = names.map((x) => /^(spine|pelvis)/.test(x)), ji = flat(J, 4), wi = flat(W, 4), S = [];
    let t0 = performance.now(); const rest = async () => { if (performance.now() - t0 > 5) { await turn(); t0 = performance.now(); } }; for (const x of cut.morph.position ?? []) { S.push(flat(x, 3)); await rest(); }
    const kept = new Float32Array(names.length); for (let i = 0; i < n; i++) a[4 * i] = M.piece[i];
    for (const b of M.list) { if (!b.role) continue; for (const [L, c] of [[b.along, 0], [b.across, 1]]) for (let e = 0; e < L.length; e += 2) {
        if (!(e & 127)) await rest(); const i = 3 * L[e], j = 3 * L[e + 1], x = P[j] - P[i], y = P[j + 1] - P[i + 1], z = P[j + 2] - P[i + 2], l = Math.hypot(x, y, z) || 1e-6, turned = ((N[j] - N[i]) * x + (N[j + 1] - N[i + 1]) * y + (N[j + 2] - N[i + 2]) * z) / (l * l); let pull = 0;
        for (const D of S) { const k = Math.hypot(x + D[j] - D[i], y + D[j + 1] - D[i + 1], z + D[j + 2] - D[i + 2]) / l - 1; pull += k > 0.3 || k < -0.3 ? 0.09 : k * k; } pull = S.length ? Math.sqrt(pull / S.length) : 0;
        let bow = 0; if (!c) { const u = 4 * L[e], v = 4 * L[e + 1]; for (let q = 0; q < 4; q++) kept[ji[v + q]] = 0; for (let q = 0; q < 4; q++) kept[ji[u + q]] = 0; for (let q = 0; q < 4; q++) { kept[ji[u + q]] += wi[u + q]; kept[ji[v + q]] -= wi[v + q]; } for (const o of [u, v]) for (let q = 0; q < 4; q++) { const k = ji[o + q]; if (spine[k]) bow += Math.abs(kept[k]); kept[k] = 0; } bow /= l; }
        const v = (Math.min(60, Math.abs(turned)) / 22 + pull / 0.07 + bow / 9) * l, out = Math.max(-40, Math.min(40, turned)) * l; for (const q of [L[e], L[e + 1]]) { sum[3 * q + c] += v; by[2 * q + c] += l; sum[3 * q + 2] += out; }
    } }
    for (let i = 0; i < n; i++) { a[4 * i + 1] = sum[3 * i] / (by[2 * i] || 1); a[4 * i + 2] = sum[3 * i + 1] / (by[2 * i + 1] || 1); a[4 * i + 3] = sum[3 * i + 2] / (by[2 * i] + by[2 * i + 1] || 1); }
    for (let r = 0; r < 3; r++) { await rest(); sum.fill(0); const c = new Float32Array(n); for (const b of M.list) if (b.role) for (const L of [b.along, b.across]) for (let e = 0; e < L.length; e += 2) { const x = L[e], y = L[e + 1]; for (let q = 0; q < 3; q++) { sum[3 * x + q] += a[4 * y + 1 + q]; sum[3 * y + q] += a[4 * x + 1 + q]; } c[x]++; c[y]++; } for (let i = 0; i < n; i++) if (c[i]) for (let q = 0; q < 3; q++) a[4 * i + 1 + q] = (a[4 * i + 1 + q] + sum[3 * i + q] / c[i]) / 2; }
    const some = []; for (let i = 0; i < n; i++) if (M.list[M.piece[i]]?.role) some.push(i); for (let q = 1; q < 4; q++) { await rest(); const v = Float32Array.from(some, (i) => a[4 * i + q]).sort(), lo = v[Math.floor(0.12 * v.length)], hi = v[Math.floor(0.93 * v.length)]; for (let i = 0; i < n; i++) a[4 * i + q] = Math.min(1.4, Math.max(0, (a[4 * i + q] - lo) / (hi - lo || 1))); } return a;
}

function sizeOn(g, b) { const P = g.r.pos.array, P0 = g.r.pos0, f = (L) => { let a = 0, c = 0; for (let e = 0; e < L.length; e += 2) { const i = 3 * L[e], j = 3 * L[e + 1]; a += Math.hypot(P[j] - P[i], P[j + 1] - P[i + 1], P[j + 2] - P[i + 2]); c += Math.hypot(P0[j] - P0[i], P0[j + 1] - P0[i + 1], P0[j + 2] - P0[i + 2]); } return c ? a / c : 1; }; let lo = 1e9, hi = -1e9; for (const i of b.across) { lo = Math.min(lo, P[3 * i]); hi = Math.max(hi, P[3 * i]); } return { across: f(b.across), along: f(b.along), wide: 100 * (hi - lo) }; }

const files = new Map(), LEVELS = 7, ALIGN = 64;

const turn = () => new Promise((r) => setTimeout(r));
const inflate = async (u8) => new Uint8Array(await new Response(new Blob([u8]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer());

async function inkOf(path) {
    const b = fileBytes(path), n = new DataView(b.buffer, b.byteOffset, 4).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(b.subarray(4, 4 + n))), d = await inflate(b.subarray(4 + n)), L = []; let o = 0, [w, h] = head.size;
    for (let l = 0; l < head.levels; l++) { const s = w * h, q = new Uint8Array(4 * s); for (let c = 0; c < 4; c++, o += s) { for (let i = 0, k = c; i < s; i++, k += 4) q[k] = d[o + i]; if (l < 2) await turn(); } L.push({ w, h, d: q }); w >>= 1; h >>= 1; }
    return { head, levels: L };
}
const load = (p) => { if (!files.has(p)) files.set(p, inkOf(p).catch((e) => { files.delete(p); throw e; })); return files.get(p); };

async function pixelsOf(src) {
    const whole = (d, w, h) => ({ w, h, at: (j) => [d, 4 * w * j] }); if (src?.data && src.width && src.height) return whole(src.data, src.width, src.height);
    if (typeof src === 'string' || src instanceof URL) { const a = String(src); let b = null; if (!/^(https?|data|blob|file):/.test(a)) try { b = fileBytes(a); } catch { b = null; } if (!b) { const r = await fetch(a); if (!r.ok) throw new Error(`[Bestiary] human: no picture at ${a.slice(0, 120)} (${r.status})`); b = await r.blob(); } src = b; }
    if (src instanceof ArrayBuffer || ArrayBuffer.isView(src)) src = new Blob([src]); if (src instanceof Blob) src = await createImageBitmap(src);
    const w = src?.naturalWidth || src?.videoWidth || src?.width, h = src?.naturalHeight || src?.videoHeight || src?.height; if (!w || !h) throw new Error('[Bestiary] human: a print\'s picture is an address, a file, a canvas, a bitmap or { data, width, height }');
    const raw = src[Symbol.for('Deno_bitmapData')]?.(); if (raw) { const n = raw.length / (w * h); if (n === 4) return whole(raw, w, h); const d = new Uint8Array(4 * w * h); for (let i = 0, j = 0, k = 0; i < w * h; i++, j += n, k += 4) { d[k] = raw[j]; d[k + 1] = raw[n >= 3 ? j + 1 : j]; d[k + 2] = raw[n >= 3 ? j + 2 : j]; d[k + 3] = n === 2 ? raw[j + 1] : 255; } return whole(d, w, h); }
    const N = Math.min(h, 256), c = typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(w, N) : Object.assign(document.createElement('canvas'), { width: w, height: N }), x = c.getContext('2d', { willReadFrequently: true }); x.globalCompositeOperation = 'copy'; let d = null, from = 0;
    return { w, h, at(j) { if (!d || j < from || j >= from + N) { from = Math.min(j, h - N); x.drawImage(src, 0, -from); d = x.getImageData(0, 0, w, N).data; } return [d, 4 * w * (j - from)]; } };
}
const LIN = Float32Array.from({ length: 256 }, (_, i) => { const c = i / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; });

async function pictureOf(src, cm, texel = 0.025) {
    const { w, h, at } = await pixelsOf(src), W = Math.max(8, Math.min(w, 2048 - 24, Math.round(cm / texel))), H = Math.max(8, Math.min(4096, Math.round((h * W) / w))), R = 12, tw = Math.ceil((W + 2 * R) / ALIGN) * ALIGN, th = Math.ceil((H + 2 * R) / ALIGN) * ALIGN, x0 = (tw - W) >> 1, y0 = (th - H) >> 1, f = new Float32Array(4 * tw * th), A = h / H, B = w / W; let t0 = performance.now(); const long = () => performance.now() - t0 > 5, rest = async () => { await turn(); t0 = performance.now(); };
    for (let y = 0; y < H; y++) { const a = y * A, b = Math.min(h, (y + 1) * A), o0 = 4 * ((y + y0) * tw + x0);
        for (let j = Math.floor(a); j < Math.ceil(b); j++) { if (long()) await rest(); const wy = Math.min(b, j + 1) - Math.max(a, j), [d, r] = at(j); for (let x = 0, o = o0; x < W; x++, o += 4) { const c = x * B, e = Math.min(w, (x + 1) * B), last = Math.ceil(e); for (let i = Math.floor(c); i < last; i++) { const k = r + 4 * i, m = (wy * (Math.min(e, i + 1) - Math.max(c, i)) * d[k + 3]) / 255; f[o] += m * LIN[d[k]]; f[o + 1] += m * LIN[d[k + 1]]; f[o + 2] += m * LIN[d[k + 2]]; f[o + 3] += m; } } }
        for (let k = o0; k < o0 + 4 * W; k++) f[k] /= A * B; }
    const L = []; let m = f, lw = tw, lh = th; for (let l = 0; l < LEVELS; l++) {
        const u = new Uint8Array(4 * lw * lh); for (let i = 0; i < u.length; i += 4) { if (!(i & 65535) && long()) await rest(); const q = m[i + 3]; if (q > 1e-4) for (let k = 0; k < 3; k++) u[i + k] = Math.round(255 * Math.sqrt(Math.min(1, m[i + k] / q))); u[i + 3] = Math.round(255 * Math.min(1, q)); } if (!l) for (let r = 0; r < 2; r++) { const was = u.slice(); for (let y = 1; y < lh - 1; y++) { if (long()) await rest(); spill(was, u, lw, y); } } L.push({ w: lw, h: lh, d: u });
        const nw = lw >> 1, nh = lh >> 1, t = new Float32Array(4 * nw * nh); for (let y = 0; y < nh; y++) { if (long()) await rest(); for (let x = 0; x < nw; x++) for (let k = 0; k < 4; k++) { const p = 4 * (2 * y * lw + 2 * x) + k; t[4 * (y * nw + x) + k] = (m[p] + m[p + 4] + m[p + 4 * lw] + m[p + 4 * lw + 4]) / 4; } } m = t; lw = nw; lh = nh; }
    const s = cm / W; return { head: { name: 'a picture', photo: true, soft: 0.5, cm: [tw * s, th * s], at: [-x0 * s, -y0 * s], art: [cm, H * s], ink: 'plastisol', size: [tw, th] }, levels: L };
}

function spill(o, u, w, y) { for (let x = 1; x < w - 1; x++) { const i = 4 * (y * w + x); if (o[i + 3] || o[i] || o[i + 1] || o[i + 2]) continue; let n = 0, a = 0, b = 0, c = 0; for (const k of [i - 4, i + 4, i - 4 * w, i + 4 * w]) if (o[k] || o[k + 1] || o[k + 2] || o[k + 3]) { n++; a += o[k]; b += o[k + 1]; c += o[k + 2]; } if (n) { u[i] = a / n; u[i + 1] = b / n; u[i + 2] = c / n; } } }

const EMPTY = 64;
export function sheet() {
    const T = globalThis.THREE, on = new Map(), nodes = new Set(), size = new T.Vector2(EMPTY, EMPTY); let tex = blank(EMPTY, EMPTY), dirty = false;
    function blank(w, h) { const L = []; for (let l = 0, a = w, b = h; l < LEVELS; l++, a >>= 1, b >>= 1) L.push({ data: new Uint8Array(4 * a * b), width: a, height: b }); const t = new T.DataTexture(L[0].data, w, h, T.RGBAFormat, T.UnsignedByteType); t.mipmaps = L; t.generateMipmaps = false; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.wrapS = t.wrapT = T.ClampToEdgeWrapping; t.colorSpace = T.NoColorSpace; t.anisotropy = 8; t.name = 'prints'; t.needsUpdate = true; return t; }
    return {
        size, get texture() { return tex; }, bytes: () => tex.mipmaps.reduce((s, m) => s + m.data.length, 0),
        node() { const t = globalThis.THREE.texture(tex); nodes.add(t); return t; }, drop(t) { nodes.delete(t); },
        hold(key, pic) { if (!on.has(key)) { on.set(key, { pic, x: 0, y: 0 }); dirty = true; } return on.get(key); },

        commit(keys) {
            for (const k of [...on.keys()]) if (!keys.has(k)) { on.delete(k); dirty = true; } if (!dirty) return false; dirty = false; const l = [...on.values()].sort((a, b) => b.pic.levels[0].h - a.pic.levels[0].h), wide = Math.max(EMPTY, ...l.map((o) => o.pic.levels[0].w)), sum = l.reduce((s, o) => s + o.pic.levels[0].w * o.pic.levels[0].h, 0);
            let best = null; for (let W = wide; W <= Math.max(wide, 4096); W += ALIGN) { let x = 0, y = 0, row = 0; const at = l.map((o) => { const { w, h } = o.pic.levels[0]; if (x + w > W) { x = 0; y += row; row = 0; } const p = [x, y]; x += w; row = Math.max(row, h); return p; }), H = Math.max(EMPTY, y + row); if (H <= 8192 && (!best || W * H < best.W * best.H || (W * H === best.W * best.H && Math.abs(W - H) < Math.abs(best.W - best.H)))) best = { W, H, at }; if (best && best.W * best.H <= sum) break; }
            const was = tex; tex = blank(best.W, best.H); size.set(best.W, best.H); l.forEach((o, i) => { [o.x, o.y] = best.at[i]; o.pic.levels.forEach((m, q) => { const t = tex.mipmaps[q], X = o.x >> q, Y = o.y >> q; for (let y = 0; y < m.h; y++) t.data.set(m.d.subarray(4 * m.w * y, 4 * m.w * (y + 1)), 4 * (t.width * (Y + y) + X)); }); });
            for (const t of nodes) t.value = tex; was.dispose(); return true;
        },
        dispose() { tex.dispose(); nodes.clear(); on.clear(); }
    };
}

const TOLD = new WeakSet(); let told = false;
function keepsHistory(mesh) {
    if (mesh.userData.keepsHistory) return; mesh.userData.keepsHistory = true; TOLD.add(mesh); const T = globalThis.THREE; if (told || !T.MorphNode) return; told = true; const setup = T.MorphNode.prototype.setup;
    T.MorphNode.prototype.setup = function (builder) { const out = setup.call(this, builder); if (TOLD.has(this.mesh) && builder.geometry?.morphAttributes?.position && builder.needsPreviousData?.()) T.positionPrevious.assign(T.positionPrevious.add(T.positionLocal.sub(T.positionGeometry))); return out; };
}

const YARNS = { jersey: ['z', 0.15, 0.69], fleece: ['z', 0.42, 0.75], denim: ['w', 0.31, 0.66], shirting: ['w', 0.40, 0.60] };
async function yarnOf(name, tile, U) { const [up, lo, hi] = YARNS[name] ?? ['w', 0.3, 0.7]; if (name === 'jersey') return { tile, metres: 0.060, knit: U.knit, up, lo, hi }; const t = (await import(`./human_cloth_${name}.js`)).TILE; return t?.path ? { tile, metres: t.metres, knit: U.knit ?? U.weave ?? null, up, lo, hi } : { tile: null }; }
let wears = null; const wearTile = () => (wears ??= globalThis.loadImageTexture(fileBytes(WEAR.path), { flipY: false, wrap: globalThis.THREE.RepeatWrapping }).then((t) => { const T = globalThis.THREE; t.wrapS = t.wrapT = T.RepeatWrapping; t.colorSpace = T.NoColorSpace; t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter; t.anisotropy = 8; t.name = 'wear of prints'; t.needsUpdate = true; return t; }).catch((e) => { wears = null; throw e; }));

export const printFiles = (w) => [...new Set([WEAR.path, ...list(w).map((o) => o.P?.file).filter(Boolean)])];

export const filesFor = (o) => [...new Set(['print', 'patch'].flatMap((w) => (o?.[w] && typeof o[w] === 'object' ? Object.values(o[w]) : []).flatMap((x) => { try { return x ? printFiles({ [w]: x }) : []; } catch { return []; } })))];

function inked(mat, { page_m, yarn, map, wear, size, V, N, row, sewn, double }) {
    const T = globalThis.THREE, { texture, uv, vec2, vec3, vec4, float, mix, step, uniform, uniformArray, attribute, dFdx, dFdy, frontFacing, select, smoothstep, normalize, normalMap } = T, TAU = 2 * Math.PI;
    const st = uv(), dx = dFdx(st).toVar(), dy = dFdy(st).toVar(), arr = uniformArray(V, 'vec4'), mine = attribute('_ink', 'vec4').toVarying(), of = (i, k) => arr.element(i.mul(row).add(k));
    let best = float(-1), q = vec2(0), low = float(-1), ql = vec2(0);
    for (let j = 0; j < N; j++) { const a = arr.element(row * j), b = arr.element(row * j + 1), r = vec2(a.xy.dot(st), a.zw.dot(st)).add(b.xy).toVar(), has = step(0, r.x).mul(step(r.x, 1)).mul(step(0, r.y)).mul(step(r.y, 1)).mul(step(mine.x.sub(b.z).abs(), 0.5)).mul(b.w).toVar(); if (double) { low = mix(low, best, has).toVar(); ql = mix(ql, q, has).toVar(); } best = mix(best, float(j), has).toVar(); q = mix(q, r, has).toVar(); }

    const S = uniform(size), facing = select(frontFacing, float(1), float(0)).toVar(); let two = null;
    if (double) {
        const look = (j, at) => { const a = of(j, 0).toVar(), r = of(j, 2).toVar(), x = vec2(a.xy.dot(dx), a.zw.dot(dx)).mul(r.zw).toVar(), y = vec2(a.xy.dot(dy), a.zw.dot(dy)).mul(r.zw).toVar(); return { t: map.sample(r.xy.add(at.mul(r.zw))).grad(x, y).toVar(), fw: x.mul(S).length().max(y.mul(S).length()).max(1e-4) }; };
        const i1 = T.int(best.max(0)).toVar(), i2 = T.int(low.max(0)).toVar(), A1 = look(i1, q), A2 = look(i2, ql), h1 = of(i1, 3); let full = step(0.5, mix(A1.t.dot(vec4(1)), A1.t.w, h1.z));
        if (sewn) { const s8 = of(i1, 8).toVar(), s9 = of(i1, 9), c1 = q.sub(0.5).mul(s8.xy).abs().sub(s8.zw).add(s9.x).toVar(), d1 = vec2(c1.x.max(0), c1.y.max(0)).length().add(c1.x.max(c1.y).min(0)).sub(s9.x); full = mix(full, step(d1, 0.02), of(i1, 11).w); }
        const keep = full.max(step(low, -0.5)).toVar(), io = T.int(mix(float(i1), float(i2), keep).add(0.5)).toVar(), ho = of(io, 3).toVar(), to = mix(A1.t, A2.t, keep).toVar(), fo = mix(A1.fw, A2.fw, keep).toVar(), co = mix(to.sub(0.5).mul(ho.w.mul(2).div(fo)).add(0.5).clamp(0, 1), to, smoothstep(1.0, 2.0, fo)).toVar();
        two = { t: mix(A2.t, A1.t, keep).toVar(), above: keep.oneMinus(), all: mix(co.dot(vec4(1)), co.w, ho.z).clamp(0, 1).mul(step(0, low)).mul(facing).mul(sewn ? of(io, 11).w.oneMinus() : float(1)),
            hue: mix(of(io, 4).xyz.mul(co.x).add(of(io, 5).xyz.mul(co.y)).add(of(io, 6).xyz.mul(co.z)).add(of(io, 7).xyz.mul(co.w)).div(co.dot(vec4(1)).max(1e-4)), to.xyz.mul(to.xyz), ho.z) };
        best = mix(low, best, keep).toVar(); q = mix(ql, q, keep).toVar();
    }

    const on = step(0, best).mul(facing).toVar(), i = T.int(best.max(0)).toVar(), safe = (k, v, w) => (sewn ? mix(v, of(i, k), w) : of(i, k)).toVar(), a = safe(0, vec4(1, 0, 0, 1), of(i, 1).w), rect = safe(2, vec4(0, 0, 1, 1), of(i, 1).w), how = of(i, 3).toVar(), gx = vec2(a.xy.dot(dx), a.zw.dot(dx)).mul(rect.zw).toVar(), gy = vec2(a.xy.dot(dy), a.zw.dot(dy)).mul(rect.zw).toVar();

    const sew = sewn && (() => {
        const k8 = safe(8, vec4(1), of(i, 11).w), k9 = of(i, 9).toVar(), is = of(i, 11).w.mul(on).toVar(), pc = q.sub(0.5).mul(k8.xy).toVar(), px = gx.div(rect.zw).mul(k8.xy).length().max(gy.div(rect.zw).mul(k8.xy).length()).max(1e-5).toVar(), fine = smoothstep(0.014, 0.034, px).oneMinus().toVar(), cell = vec2(0.050, 0.040), snap = pc.div(cell).floor().add(0.5).mul(cell);
        return { k8, k9, is, pc, px, fine, q: mix(q, snap.div(k8.xy).add(0.5), is.mul(k9.z.oneMinus()).mul(fine)).toVar() };
    })();
    const t = two && !sew ? two.t : map.sample(rect.xy.add((sew ? sew.q : q).mul(rect.zw))).grad(gx, gy).toVar(), fw = gx.mul(S).length().max(gy.mul(S).length()).max(1e-4).toVar();

    const at = yarn.tile ? st.mul(page_m / yarn.metres) : null, k = at ? texture(yarn.tile, at) : vec4(0.5), px = at ? dx.length().max(dy.length()).mul((1024 * page_m) / yarn.metres) : float(99), near = smoothstep(1.3, 8.0, px).oneMinus().toVar(), knit = yarn.knit ? k.xy.mul(2).sub(1).mul(yarn.knit) : vec2(0), high = at ? k[yarn.up].sub(yarn.lo).div(yarn.hi - yarn.lo).clamp(0, 1).toVar() : float(0.62), flatly = sew ? sew.is.oneMinus() : float(1), open = high.sub(0.62).mul(flatly).toVar();

    const sharp = t.sub(0.5).add(open.mul(mix(float(0.055), float(0.15), how.y)).add(k.w.sub(0.5).mul(how.y).mul(flatly).mul(0.9)).mul(near)).mul(how.w.mul(2).div(fw)).add(0.5).clamp(0, 1),
        c4 = mix(sharp, t, smoothstep(1.0, 2.0, fw)).mul(on).toVar(), photo = how.z, all = mix(c4.dot(vec4(1)), c4.w, photo).clamp(0, 1).toVar(), water = how.y, skin = water.oneMinus().toVar();
    const mixed = of(i, 4).xyz.mul(c4.x).add(of(i, 5).xyz.mul(c4.y)).add(of(i, 6).xyz.mul(c4.z)).add(of(i, 7).xyz.mul(c4.w)).div(c4.dot(vec4(1)).max(1e-4)), hue = mix(mixed, t.xyz.mul(t.xyz), photo).toVar(), rim = mix(t.dot(vec4(1)), t.w, photo).clamp(0, 1).toVar();

    const old = how.x.toVar(), onTile = st.mul(page_m / WEAR.metres), u = texture(wear, onTile).toVar(), wx = dx.length().max(dy.length()).mul((WEAR.texels * page_m) / WEAR.metres).toVar(), soft = wx.mul(0.5 / WEAR.steep).clamp(0.05, 0.5).toVar(), edge = smoothstep(0.55, 0.95, rim).oneMinus().mul(0.16), H = mine.y.mul(0.80).add(0.30).add(edge).mul(old).toVar(), L = mine.z.mul(0.80).add(0.28).add(edge).mul(old).toVar(), most = H.max(L).toVar(), F = WEAR.gone;
    const gone1 = smoothstep(soft.negate(), soft, H.sub(u.x)).max(smoothstep(soft.negate(), soft, L.sub(u.y))).max(smoothstep(-0.01, 0.01, most.sub(u.w.mul(2)))), gone2 = H.mul(H).mul(H.mul(F[1]).add(F[0])).add(L.mul(L).mul(L.mul(F[3]).add(F[2]))).add(most.mul(most).mul(most.mul(F[5]).add(F[4])).max(0)), gone = mix(gone1, gone2, smoothstep(1.6, 5.0, wx)).clamp(0, 1).mul(skin).mul(smoothstep(0, 0.04, old)).toVar();

    const thick = texture(wear, onTile.mul(3.7).add(0.37)).z.sub(0.5).mul(0.66).add(k.w.sub(0.5).mul(at && yarn.up === 'z' ? 1.1 : 0)).mul(near), thin = mine.w.mul(0.75).add(mix(float(0.38), float(0.85), water)).mul(old).sub(u.z.mul(mix(float(0.95), float(0.55), water))).mul(1.5).clamp(0, 0.92).toVar(), tops = smoothstep(-0.14, 0.14, mix(high, high.oneMinus().mul(0.6).add(0.2), water).add(thick).sub(thin.mul(-1.15).add(1.14))).mul(smoothstep(0, 0.10, thin)), rubbed = mix(thin.mul(0.92), tops, near).toVar();
    const left = gone.oneMinus().mul(rubbed.oneMinus()).mul(old.mul(old).mul(mix(float(0.26), float(0.50), water)).oneMinus()).toVar();

    const e = smoothstep(0.38, 0.72, rim).mul(gone.oneMinus()).mul(on).mul(flatly).toVar(), ex = dFdx(e), ey = dFdy(e), det = dx.x.mul(dy.y).sub(dx.y.mul(dy.x)).toVar(), flat = step(1e-14, det.abs()), rise = vec2(ex.mul(dy.y).sub(ey.mul(dx.y)), ey.mul(dx.x).sub(ex.mul(dy.x))).div(det.add(flat.oneMinus())).mul(flat).mul(0.00030 / page_m).mul(smoothstep(0.7, 1.6, fw).oneMinus()).mul(skin);
    const stays = left.mul(mix(float(1), high.mul(0.42).add(0.66).clamp(0, 1), water.mul(near).mul(flatly))).mul(mix(float(1), float(0.92), water)).toVar(), cover = all.mul(stays).toVar(), cover2 = two && two.all.mul(stays).toVar(), filled = two ? cover.max(cover2).toVar() : cover;
    const was = mat.colorNode, body = T.vec4(was).xyz.toVar(), lum = body.dot(vec3(0.2126, 0.7152, 0.0722)), shade = mix(open.mul(0.22), open.mul(0.42), water).mul(near).add(1), tint = (c) => { const dull = c.dot(vec3(0.2126, 0.7152, 0.0722)).mul(0.9).add(0.02), aged = mix(c, vec3(dull), old.mul(0.22)); return mix(aged, aged.mul(lum.mul(0.35).add(0.80)), water).mul(shade).toVar(); }, inkc = tint(hue), ink2 = two && tint(two.hue.toVar());

    let colour = body.mul(all.mul(gone).mul(near).mul(flatly).mul(0.22).oneMinus()); if (two) colour = mix(colour, ink2, cover2.mul(two.above.oneMinus())); colour = mix(colour, inkc, cover); if (two) colour = mix(colour, ink2, cover2.mul(two.above)); let sheen = filled.mul(skin).toVar(), rough = mix(mat.roughnessNode, float(0.58).add(old.mul(0.14)), sheen), dim = null;
    const enc = mat.normalNode.node, n = enc.mul(2).sub(1).toVar(), s = n.xy.div(n.z.max(0.05)).toVar(); let slope = s.sub(knit.mul(filled).mul(skin).mul(0.55)).sub(rise.clamp(-0.9, 0.9));
    if (sew) {

        const { k8, k9, is, pc, px, fine } = sew, ab = k8.zw, r = k9.x, c = pc.abs().sub(ab).add(r).toVar(), d = vec2(c.x.max(0), c.y.max(0)).length().add(c.x.max(c.y).min(0)).sub(r).toVar(), high_ = step(c.x, c.y).toVar(), sg = pc.sign(), bend = T.atan(c.y.max(0), c.x.max(1e-4)), Q = ab.x.add(ab.y).sub(r.mul(2)).add(r.mul(Math.PI / 2)).toVar(), quarter = pc.y.abs().min(ab.y.sub(r)).add(r.mul(bend)).add(high_.mul(ab.x.sub(r).sub(pc.x.abs().min(ab.x.sub(r))))), lefts = step(pc.x, 0), ups = step(pc.y, 0), way = Q.mul(lefts.mul(2).add(lefts.oneMinus().mul(ups).mul(4))).add(quarter.mul(lefts.sub(ups).abs().mul(-2).add(1))).toVar();
        const g0 = mix(vec2(high_.oneMinus(), high_), vec2(c.x.max(0), c.y.max(0)), step(1e-5, c.x.max(c.y))), across = g0.div(g0.length().max(1e-5)).mul(sg).toVar(), rimwards = vec2(across.y.negate(), across.x), turnX = normalize(a.xy), turnY = normalize(a.zw), onPage = (v) => turnX.mul(v.x).add(turnY.mul(v.y));
        const hand = k9.y, cotton = k9.z, sharpen = (x) => float(0.5).sub(x.div(px)).clamp(0, 1), ground = of(i, 10).xyz, thread = of(i, 11).xyz;

        const M = 0.36, x = d.negate().div(M).clamp(0, 1), turns = Q.mul(4).div(0.088).round(), ph = way.div(Q.mul(4)).mul(turns).add(x.mul(0.45)).mul(TAU).toVar(), sharpT = smoothstep(0.020, 0.050, px).oneMinus().toVar(), ridge = ph.cos().mul(0.5).add(0.5), roll = step(d.negate(), M).mul(hand.oneMinus()).toVar(), rolled = across.mul(x.mul(Math.PI).cos()).add(rimwards.mul(ph.sin().mul(0.55).mul(sharpT)));

        const many_ = Q.mul(4).div(0.74).round().max(4), cellAt = way.div(Q.mul(4)).mul(many_).toVar(), ci = cellAt.floor().min(many_.sub(1)), sl = cellAt.sub(ci).sub(0.5).mul(Q.mul(4).div(many_)).toVar(), h4 = vec4(12.9898, 78.233, 37.719, 93.989).mul(ci.add(k9.w.mul(7)).add(1)).sin().mul(43758.5453).fract().toVar();
        const A2 = vec2(h4.x.sub(0.5).mul(0.20).sub(0.12), h4.y.mul(-0.14).sub(0.27)).toVar(), B2 = vec2(h4.z.sub(0.5).mul(0.20).add(0.12), h4.w.mul(0.08).add(0.08)).sub(A2).toVar(), B1 = B2.length().toVar(), p2 = vec2(sl, d).sub(A2).toVar(), tt = p2.dot(B2).div(B1.mul(B1)).clamp(0, 1).toVar(), v2 = p2.sub(B2.mul(tt)).toVar(), ends = smoothstep(0, 0.14, tt).mul(smoothstep(0.86, 1, tt).oneMinus()), R0 = h4.y.mul(0.009).add(0.030).mul(ends.mul(0.34).add(0.66)).toVar(), dist = v2.length().toVar(), stitch = sharpen(dist.sub(R0)).mul(hand).toVar();

        const beside = p2.x.mul(B2.y).sub(p2.y.mul(B2.x)).div(B1), twist = tt.mul(B1).div(0.082).add(beside.div(R0).mul(0.24)).mul(TAU).toVar(), ply = twist.cos().mul(0.5).add(0.5), plies = B2.div(B1).mul(twist.sin().mul(0.55).mul(sharpT)), sunk = ends.oneMinus().mul(0.55);

        const tight = ci.mul(0.5).fract().mul(2).step(0.5).oneMinus().mul(h4.w.mul(0.5).add(0.75)), dent = sl.mul(sl).mul(-52).add(d.add(0.06).mul(d.add(0.06)).mul(-15)).exp().mul(tight).mul(hand).mul(is).toVar(), pulled = rimwards.mul(sl.mul(-104)).add(across.mul(d.add(0.06).mul(-30))).mul(dent).mul(0.030);
        const ragged = d.add(u.z.sub(0.5).mul(0.075)).add(sl.mul(sl).mul(-70).exp().mul(0.035)), fray = way.div(0.046).mul(TAU).cos().mul(0.5).add(0.5), lies = mix(sharpen(d), sharpen(ragged).max(sharpen(ragged.sub(0.07)).mul(smoothstep(0.5, 0.9, fray)).mul(0.75)), hand).mul(is).toVar();

        const wy = pc.y.div(0.040).mul(TAU), wx2 = pc.x.div(0.100).add(pc.y.div(0.040).floor().mul(0.5)).mul(TAU), cx2 = pc.x.div(0.062).mul(TAU), cy2 = pc.y.div(0.062).mul(TAU), weave = mix(vec2(wx2.sin().mul(0.16), wy.sin().mul(0.42)), vec2(cx2.cos().mul(cy2.sin()), cx2.sin().mul(cy2.cos())).mul(0.34), cotton).mul(fine), bright = mix(wy.cos().mul(0.10).add(wx2.cos().mul(0.05)), cx2.sin().mul(cy2.sin()).mul(0.10), cotton).mul(fine).add(1);
        const face = mix(ground, inkc, cover).mul(bright), rimc = thread.mul(mix(float(0.80), ridge.mul(0.50).add(0.56), sharpT)).mul(x.mul(Math.PI).sin().mul(0.40).add(0.66)), lip = smoothstep(-0.10, 0.0, d).mul(hand), under = d.max(0).div(0.15).negate().exp().mul(0.62).add(d.max(0).div(0.028).negate().exp().mul(0.26)).mul(is).mul(lies.oneMinus()).toVar(), press = dist.sub(R0).max(0).div(0.034).negate().exp().mul(0.46).mul(hand).mul(is).toVar();
        colour = mix(colour.mul(under.oneMinus()).mul(press.oneMinus()), mix(face, rimc, roll).mul(press.oneMinus()), lies); colour = mix(colour, thread.mul(mix(float(1), ply.mul(0.95).add(0.50), sharpT)).mul(mix(float(1.15), float(0.50), dist.div(R0).clamp(0, 1))).mul(sunk.oneMinus()), stitch.mul(is));

        const own = mix(weave.add(across.mul(lip.mul(0.75))), rolled, roll), stiff = s.sub(knit).mul(0.80).toVar(); slope = mix(slope, stiff.add(onPage(own)), lies); slope = mix(slope, stiff.add(onPage(rimwards.mul(v2.x.div(R0).mul(1.1).add(plies.x)).add(across.mul(v2.y.div(R0).mul(1.1).add(plies.y))))), stitch.mul(is));
        slope = slope.add(onPage(pulled).mul(stitch.oneMinus())); colour = colour.mul(dent.mul(-0.20).add(1));
        const silk = lies.mul(mix(cotton.oneMinus(), float(1), roll)).mul(stitch.oneMinus()).toVar(); rough = mix(mix(rough, mix(float(0.62), float(0.90), cotton), lies), mix(float(0.50), float(0.72), hand), roll.mul(lies).max(stitch.mul(is))); sheen = mix(sheen, silk.mul(0.9), is).toVar(); dim = under.mul(0.7).max(press).oneMinus();
    }
    mat.colorNode = vec4(colour, 1); mat.normalNode = normalMap(normalize(vec3(slope, 1)).mul(0.5).add(0.5)); mat.roughnessNode = rough; if (dim && mat.aoNode) mat.aoNode = float(mat.aoNode).mul(dim);

    const setup = mat.setupLightingModel.bind(mat); mat.setupLightingModel = (b) => { const m = setup(b), direct = m.direct.bind(m); m.direct = (o, c) => { const r = o.reflectedLight, w = r.directSpecular.toVar(); direct(o, c); r.directSpecular.assign(w.add(r.directSpecular.sub(w).mul(sheen.mul(1.1).add(1)))); }; return m; };
    return mat;
}

const hex = (c) => (typeof c === 'string' ? parseInt(c.replace('#', ''), 16) : c), one = (w, word) => (typeof w === 'string' ? { [word]: w } : w), many = (w) => (w == null || w === false ? [] : Array.isArray(w) ? w : [w]);

export function list(w) {
    const out = []; for (const [word, ALL] of [['print', PRINTS], ['patch', PATCHES]]) for (const x of many(w?.[word])) {
        const o = one(x, word), name = o[word] ?? o.print ?? o.patch, P = ALL[name] ?? null; if (name != null && !P) throw new Error(`[Bestiary] human: no ${word} '${name}' (have: ${Object.keys(ALL).join(', ')})`);
        if (!P && o.picture == null) throw new Error(`[Bestiary] human: a ${word} needs a name or a picture of its own: '${Object.keys(ALL)[0]}' or { picture: <address, canvas or bitmap>, at: '${word === 'print' ? 'chest' : 'left_thigh'}' } (names: ${Object.keys(ALL).join(', ')})`);
        const at = o.at ?? P?.at ?? (word === 'print' ? 'chest' : 'left_thigh'); if (typeof at === 'string' && !PLACES[at]) throw new Error(`[Bestiary] human: no place '${at}' for a ${word} (have: ${Object.keys(PLACES).join(', ')}, or [cm to the right of the piece's middle, cm below its upper seam] with on: 'front' | 'back' | ..)`);
        out.push({ ...o, word, P, name, at, from: x }); if (o.at === undefined) for (const y of P?.with ?? []) out.push({ worn: o.worn, ink: o.ink, ...y, word, P: ALL[y[word]], name: y[word], from: x });
    } return out;
}

const shared = (l) => { const on = l.map((o) => String(o.on ?? (typeof o.at === 'string' ? PLACES[o.at].on : 'front'))); return new Set(on).size < on.length; };
const ids = new WeakMap(); let idN = 0; const idOf = (x) => (typeof x === 'string' ? x : x instanceof URL ? x.href : ids.get(x) ?? ids.set(x, `picture ${++idN}`).get(x));

export function printing() {
    const T = globalThis.THREE; let S = null; const lie = new Map(), pics = new Map();
    const wideOf = (o) => o.cm ?? (typeof o.at === 'string' ? PLACES[o.at].cm || 8 : o.word === 'patch' ? 8 : 30), keyOf = (o) => (o.P ? o.P.file : `${idOf(o.picture)} ${Math.round(wideOf(o))}`), picOf = async (o) => { const k = keyOf(o); if (!pics.has(k)) pics.set(k, o.P ? await load(o.P.file) : await pictureOf(o.picture, wideOf(o))); return pics.get(k); };

    const gone = new Set(), have = (l) => l.filter((o) => !gone.has(keyOf(o))), worn = (w, l) => Object.fromEntries(['print', 'patch'].map((word) => { const x = w?.[word], k = many(x).filter((y) => l.some((o) => o.word === word && o.from === y)); return [word, k.length === many(x).length ? x : k.length ? k : null]; }));
    const P = {
        get sheet() { return S; },

        has(g, w) { const p = g.mesh.material.userData.garment.print, l = have(list(w)); if (!l.length) return true; if (!p) return false; return Math.min(l.length, ROOM.at(-1)) <= p.N && (p.sewn || !l.some((o) => o.word === 'patch')) && (p.double || !shared(l)); },

        worn(on, pattern = null, whose = []) { const r = {}; for (const g of on) for (const word of ['print', 'patch']) { const w = lie.get(g)?.asked?.[word]; if (w != null && many(w).length) (r[word] ??= {})[g.kind] = w; } if (pattern && r.print) r.print = { ...Object.fromEntries(on.filter((g) => whose.includes(g.kind)).map((g) => [g.kind, pattern])), ...r.print }; return r; },

        say(had, o, word) { const out = { ...had, ...o }; for (const [k, w] of Object.entries(o)) if (w && typeof w === 'object' && !Array.isArray(w) && w.print == null && w.patch == null && w.picture == null && had[k] != null) { const l = many(had[k]).map((y) => ({ ...one(y, word), ...w })); out[k] = Array.isArray(had[k]) ? l : l[0]; } return out; },
        async ready(g, w) {
            const all = list(w); for (const o of all) if (!gone.has(keyOf(o))) try { await picOf(o); } catch (e) { if (o.P) throw e; gone.add(keyOf(o)); console.warn(`[Bestiary] human: '${g.kind}' is worn without a picture that is not to be had: ${String(e?.message ?? e).split('\n')[0].slice(0, 200)}`); }
            const l = have(all); if (!l.length || P.has(g, w)) return g; if (l.length > ROOM.at(-1)) console.warn(`[Bestiary] human: '${g.kind}' carries ${ROOM.at(-1)} pictures at most: the last ${l.length - ROOM.at(-1)} are left out`); S ??= sheet(); await turn(); const { mesh, cut } = g, M = pieces(cut), mat = mesh.material, wear = await wearTile(), sewn = l.some((o) => o.word === 'patch'), double = shared(l), N = ROOM.find((x) => x >= l.length) ?? ROOM.at(-1), row = sewn ? ROW.sewn : ROW.ink; mesh.geometry.setAttribute('_ink', await (cut.ink ??= worked(cut, M, mesh.skeleton.bones.map((b) => b.name)).then((a) => new T.BufferAttribute(a, 4))));
            const V = Array.from({ length: N * row }, () => new T.Vector4()), map = S.node(), yarn = await yarnOf(cut.own.fabric ?? 'jersey', cut.fabric.tile, mat.userData.garment.uniforms); inked(mat, { page_m: cut.own.page_m, yarn, map, wear, size: S.size, V, N, row, sewn, double }); mat.userData.garment.print = { V, map, N, row, sewn, double }; keepsHistory(mesh); return g;
        },

        set(all) {
            lie.clear(); for (const [g, w] of all) { const pr = g.mesh.material.userData.garment.print; if (!pr) continue; for (const v of pr.V) v.set(0, 0, 0, 0); const l = have(list(w)).slice(0, pr.N); lie.set(g, { asked: worn(w, l), list: l }); } const asked = new Set(all.flatMap(([, w]) => list(w).map(keyOf))); for (const k of gone) if (!asked.has(k)) gone.delete(k); if (!S) return;
            const keys = new Set(); for (const x of lie.values()) for (const o of x.list) { S.hold(keyOf(o), pics.get(keyOf(o))); keys.add(keyOf(o)); } S.commit(keys); for (const k of pics.keys()) if (!keys.has(k)) pics.delete(k); for (const [x, y] of lie) P.write(x, y.list);
        },

        write(x, L) {
            const { V, row } = x.mesh.material.userData.garment.print, Q = pieces(x.cut); L.forEach((o, j) => {
                const pic = pics.get(keyOf(o)), { head } = pic, tile = S.hold(keyOf(o), pic), named = typeof o.at === 'string', place = named ? PLACES[o.at] : { on: 'front', x: o.at[0], top: o.at[1], cm: 0 }, on_ = o.on ?? place.on; let b = Q.of(on_), px = place.x; if (!b && on_ === 'front') { b = Q.of(px >= 0 ? 'front_L' : 'front_R'); if (named) px = 0; }
                if (!b) { console.warn(`[Bestiary] human: '${x.kind}' has no ${on_} to put '${o.name ?? 'a picture'}' on (has: ${Q.list.map((p) => p.role).filter(Boolean).join(', ')})`); return; }

                const on = sizeOn(x, b), made = head.patch ? head.art[0] : null, big = place.cm === 30 && b.free && b.free[1] - b.free[0] > 16, pouch = big && b.free[1] < b.length - 8, first = big ? Math.max(place.top - (pouch ? 2 : 0), b.free[0] * on.along + 1.5) : 0, room = big ? b.free[1] * on.along - (pouch ? 1.5 : 0) - first : 1e9, full = (Math.min(34, Math.max(24, 0.635 * on.wide)) * (head.photo ? 30 : head.art[0])) / 30,
                    cm = o.cm ?? (place.cm === 30 ? Math.min(full, (room * head.art[0]) / head.art[1]) : place.cm ? Math.min(place.cm, made ?? 99) : made ?? (o.word === 'patch' ? 8 : 30)), scale = cm / head.art[0], w = head.cm[0] * scale, h = head.cm[1] * scale, cx = px + (o.x ?? 0), top = (place.middle ? place.middle * b.length * on.along - (head.art[1] * scale) / 2 : big && place.top < 12 ? first : place.top) + (o.y ?? 0) + head.at[1] * scale, t = ((o.turn ?? 0) * Math.PI) / 180, c = Math.cos(t), s = Math.sin(t), my = top + h / 2;

                const R = b.right.map((v) => v / on.across), D = b.down.map((v) => v / on.along), rr = R[0] ** 2 + R[1] ** 2, dd = D[0] ** 2 + D[1] ** 2, X = [R[0] / rr, R[1] / rr], Y = [D[0] / dd, D[1] / dd], x0 = -(X[0] * b.uv0[0] + X[1] * b.uv0[1]) - cx, y0 = -(Y[0] * b.uv0[0] + Y[1] * b.uv0[1]) - my, r = row * j, hue = (k, col, last) => { const z = new T.Color(hex(col)); V[r + k].set(z.r, z.g, z.b, last); };
                V[r].set((X[0] * c + Y[0] * s) / w, (X[1] * c + Y[1] * s) / w, (Y[0] * c - X[0] * s) / h, (Y[1] * c - X[1] * s) / h); V[r + 1].set((x0 * c + y0 * s) / w + 0.5, (y0 * c - x0 * s) / h + 0.5, b.k, 1);
                const { w: pw, h: ph } = pic.levels[0]; V[r + 2].set(tile.x / S.size.x, tile.y / S.size.y, pw / S.size.x, ph / S.size.y); V[r + 3].set(Math.min(1, Math.max(0, o.worn ?? 0)), (o.ink ?? head.ink) === 'water' ? 1 : 0, head.photo ? 1 : 0, head.soft); (o.inks ?? head.inks ?? []).slice(0, 4).forEach((col, q) => hue(4 + q, col, 1));
                if (o.word === 'patch') { const p = head.patch ?? { size: head.art, r: 0.3, edge: 'hand', cloth: 'cotton', ground: '#e8e0cc', thread: '#17161a' }, half = [(p.size[0] * scale) / 2, (p.size[1] * scale) / 2], edge = o.edge ?? p.edge; V[r + 8].set(w, h, ...half); V[r + 9].set(Math.min(p.r * scale, ...half), edge === 'hand' ? 1 : 0, (o.cloth ?? p.cloth) === 'cotton' ? 1 : 0, j + 1); hue(10, o.ground ?? p.ground, 1); hue(11, o.thread ?? (edge === p.edge ? p.thread : edge === 'hand' ? '#17161a' : p.thread), 1); }
            });
        },
        fit(on) { for (const g of on) if (lie.get(g)?.list.length) P.write(g, lie.get(g).list); },
        free(g) { const pr = g.mesh.material.userData.garment.print; if (pr) S?.drop(pr.map); lie.delete(g); }, dispose() { S?.dispose(); lie.clear(); pics.clear(); }
    }; return P;
}
