"""geometry.py <level folder> <textures folder> [atlas=2048] [parts=a,b]        (system Python: numpy, xatlas)
Takes the pieces export.py wrote and makes the meshes an engine draws: corners welded, texture places for every surface (its page, its place in the world, or unrolled), y up,
and a second set of texture places (uv2) for the baked light. Long and flat pieces get room on the light sheet; small ones keep their light in their points.
Writes <level folder>/venue.npz + venue.json: M = [mesh, ...] in drawing order, each {part, name, material, how: still|copies, ...}."""
import glob, json, os, sys, time
import numpy as np
D, TEX = sys.argv[1:3]; KW = dict(a.split('=', 1) for a in sys.argv[3:]); ATLAS = int(KW.get('atlas', 2048)); T0 = time.time(); MAT = json.load(open(os.path.join(TEX, 'materials.json')))
YUP = np.array([[1, 0, 0], [0, 0, 1], [0, -1, 0]], 'f8')      # x, y, z (z up) -> x, z, -y
SKIP = {'lake', 'mist', 'cliff', 'none'}; PARTS = KW['parts'].split(',') if 'parts' in KW else [p for p in ('terrace', 'hall', 'roof', 'gate', 'stairs', 'lights', 'table', 'clock', 'traces', 'boat') if os.path.exists(os.path.join(D, p + '.json'))]
SHEET = {'board', 'roof_boards', 'moon_wall', 'slab', 'terrace_core', 'joints', 'column', 'beam', 'under', 'purlin', 'tread', 'stringer', 'panel', 'terrace_slabs', 'terrace_steps', 'terrace_band', 'table_top'}; ROUND = {'pillar_stone', 'drum', 'table', 'stool', 'lattice', 'moon_ring', 'moon_bead', 'hook', 'tail', 'chiwen', 'hip', 'ridge'}      # these always lie on the light sheet, if they are melted
out, info, sheet = {}, [], []
def boxed(co, vi, metres):
    """texture places from the place itself: every triangle looks along its main axis"""
    p = co[vi].reshape(-1, 3, 3); n = np.abs(np.cross(p[:, 1] - p[:, 0], p[:, 2] - p[:, 0])); a = n.argmax(1); q = np.empty((len(p), 3, 2), 'f8')
    for k, (i, j) in enumerate(((1, 2), (0, 2), (0, 1))): m = a == k; q[m, :, 0] = p[m][:, :, i]; q[m, :, 1] = p[m][:, :, j]
    q = q / np.array(metres); q -= np.floor(q.min(1, keepdims=True)) * 0; return q.reshape(-1, 2)
def unrolled(co, vi):
    p = co[vi].astype('f8'); mid = (co.min(0) + co.max(0)) / 2; z = (p[:, 2] - co[:, 2].min()) / max(np.ptp(co[:, 2]), 1e-9); r = np.hypot(p[:, 0] - mid[0], p[:, 1] - mid[1]); a = (np.arctan2(p[:, 1] - mid[1], p[:, 0] - mid[0]) / (2 * np.pi)).reshape(-1, 3); ref = a[np.arange(len(a)), r.reshape(-1, 3).argmax(1)][:, None]; a = a - np.round(a - ref); a = np.where(r.reshape(-1, 3) < 1e-4, ref, a); return np.stack([a.reshape(-1), z], 1)
def weld(vi, co, no, uv, tone, piece):
    k = np.round(np.concatenate([no * 90, uv * 6000], 1)).astype('i8'); h = vi.astype('u8') * np.uint64(1000003)
    for c in range(k.shape[1]): h = (h ^ (k[:, c].astype('u8') + np.uint64(0x9E3779B97F4A7C15) + (h << np.uint64(6)) + (h >> np.uint64(2))))
    _, first, inv = np.unique(h, return_index=True, return_inverse=True); I = inv.reshape(-1, 3); q = co[vi[first]]; good = (I[:, 0] != I[:, 1]) & (I[:, 1] != I[:, 2]) & (I[:, 0] != I[:, 2]); e = q[I]; ar = np.linalg.norm(np.cross(e[:, 1] - e[:, 0], e[:, 2] - e[:, 0]), axis=1); I = I[good & (ar > 1e-10)]
    weld.first = first; return q, no[first], uv[first], tone[first], piece[first], I.astype('u4')
def outward(P, Nn, PC, I):
    """closed pieces that were made inside out are turned: an engine that hides back faces would show their insides"""
    if not len(I): return P, Nn, PC, I
    n = PC.max() + 1; cnt = np.maximum(np.bincount(PC, minlength=n), 1); c = np.stack([np.bincount(PC, P[:, i], n) / cnt for i in range(3)], 1); t = P[I] - c[PC[I[:, 0]]][:, None]; cr = np.cross(t[:, 1], t[:, 2]); vol = np.bincount(PC[I[:, 0]], (t[:, 0] * cr).sum(1) / 6, n); area = np.bincount(PC[I[:, 0]], np.linalg.norm(np.cross(t[:, 1] - t[:, 0], t[:, 2] - t[:, 0]), axis=1) / 2, n); bad = vol < -1e-3 * area ** 1.5 - 1e-9
    _, pid = np.unique(np.round(P / 2e-5).astype('i8') @ np.array([1, 1 << 21, 1 << 42]), return_inverse=True); e = np.sort(np.stack([pid[I], pid[I[:, [1, 2, 0]]]], -1).reshape(-1, 2), 1); ek, ei, ec = np.unique(e[:, 0] * (pid.max() + 1) + e[:, 1], return_inverse=True, return_counts=True); rim = np.bincount(np.repeat(PC[I[:, 0]], 3), ec[ei.reshape(-1)] == 1, n) / np.maximum(np.bincount(np.repeat(PC[I[:, 0]], 3), minlength=n), 1); sheet_ = rim > .02; bad &= ~sheet_      # an open sheet has no inside
    fn = np.cross(t[:, 1] - t[:, 0], t[:, 2] - t[:, 0]); agree = np.bincount(PC[I[:, 0]], (fn * Nn[I].mean(1)).sum(1), n) >= 0      # normals that already point against the winding are left as they are
    flip = bad[PC[I[:, 0]]]; I = I.copy(); I[flip] = I[flip][:, ::-1]; v = bad[PC] & agree[PC]; Nn = np.where(v[:, None], -Nn, Nn); w = ~bad[PC] & ~agree[PC] & (vol[PC] > 1e-3 * area[PC] ** 1.5); Nn = np.where(w[:, None], -Nn, Nn); return P, Nn, PC, I
def add(part, name, mat, arrays, how='still', **more):
    P, Nn, U, T, PC, I = arrays; P, Nn, PC, I = outward(P, Nn, PC, I)
    if mat == 'roof_glaze' and how == 'still' and len(I):      # tile rows are one long sheet: they look at the sky
        t = P[I]; up = np.cross(t[:, 1] - t[:, 0], t[:, 2] - t[:, 0])[:, 2]; ar = np.linalg.norm(np.cross(t[:, 1] - t[:, 0], t[:, 2] - t[:, 0]), axis=1); n = PC.max() + 1; c = PC[I[:, 0]]; down = np.bincount(c, up, n) < -.35 * np.bincount(c, ar, n); I = I.copy(); I[down[c]] = I[down[c]][:, ::-1]; Nn = np.where(down[PC][:, None], -Nn, Nn)
    if not len(I): return
    k = f'M{len(info)}'; out[k + ':P'] = (P @ YUP.T).astype('f4'); out[k + ':N'] = (Nn @ YUP.T).astype('f4'); out[k + ':U'] = U.astype('f4'); out[k + ':T'] = T.astype('f4'); out[k + ':C'] = PC.astype('i4'); out[k + ':I'] = I; info.append(dict(key=k, part=part, name=name, material=mat, how=how, tris=len(I), points=len(P), **more))
def turned(M):      # a matrix from z up to y up
    A = np.eye(4); A[:3, :3] = YUP; return A @ M @ A.T
def places(kind, co, vi, uv, metres): return uv if kind == 'page' else boxed(co, vi, metres) if kind == 'solid' else unrolled(co, vi)
lamps, things = [], []
for part in PARTS:
    J = json.load(open(os.path.join(D, part + '.json'))); Z = np.load(os.path.join(D, part + '.npz')); g = lambda k, *q: [Z[f'{k}:{i}'] for i in q]; names = J['names']
    for q in J['merged']:
        m = MAT.get(q['material']);
        if m is None or q['material'] in SKIP: print('no picture for', part, q['material']); continue
        vi, co, no, uv, tone, pc = g(q['key'], 'vi', 'co', 'no', 'uv', 'tone', 'piece'); add(part, q['material'], q['material'], weld(vi, co, no, places(m['kind'], co, vi, uv, m['metres']), tone, pc), shadow=q['shadow'])
    for q in J['instanced']:
        m = MAT.get(q['material'])
        if m is None or q['material'] in SKIP: continue
        vi, co, no, uv, tone, pc = g(q['key'], 'vi', 'co', 'no', 'uv', 'tone', 'piece')
        if q['name'] == 'fallen' and q['tris'] > 2 and uv.max() <= 1.01:      # a fallen petal is a picture on two triangles
            c = [int(np.abs(uv - w).sum(1).argmin()) for w in ((0, 0), (1, 0), (1, 1), (0, 1))]; p4, n4, u4 = co[vi[c]], no[c], uv[c]; vi, co, no, uv, tone, pc = np.array([0, 1, 2, 0, 2, 3], 'i4'), p4, np.tile(n4.mean(0) / max(np.linalg.norm(n4.mean(0)), 1e-6), (6, 1)).astype('f4'), u4[[0, 1, 2, 0, 2, 3]], np.full(6, .5, 'f4'), np.zeros(6, 'i4')
        add(part, q['name'], q['material'], weld(vi, co, no, places(m['kind'], co, vi, uv, m['metres']), tone, pc), 'copies', count=q['count'], shadow=q['shadow']); k = info[-1]['key']; out[k + ':M'] = np.array([turned(a) for a in g(q['key'], 'M')[0].astype('f8')], 'f4'); out[k + ':O'] = g(q['key'], 'T')[0]
    groups = {}
    for i, q in enumerate(J['kept']):
        if set(q['materials']) & SKIP or abs(np.linalg.det(np.array(q['matrix'])[:3, :3])) < 1e-12: continue
        things.append(dict(part=part, name=q['full'], base=q['name'], at=(YUP @ np.array(q['matrix'])[:3, 3]).tolist(), lo=q['lo'], hi=q['hi'], props=q['props']))
        for j, mn in enumerate(q['materials']): groups.setdefault((mn, q['mesh'] if sum(o['mesh'] == q['mesh'] for o in J['kept']) >= 6 else None), []).append((f'{q["key"]}:{j}', np.array(q['matrix']), q, len(things) - 1))
    for (mn, me), L in groups.items():
        m = MAT.get(mn)
        if m is None: print('no picture for', part, mn); continue
        if me:      # the same mesh many times (petals of the clock)
            vi, co, no, uv, tone, pc = [Z[f'{L[0][0]}:{i}'] for i in ('vi', 'co', 'no', 'uv', 'tone', 'piece')]; add(part, me.split('.')[0], mn, weld(vi, co, no, places(m['kind'], co, vi, uv, m['metres']), tone, pc), 'copies', count=len(L), shadow=L[0][2]['shadow'], things=[t for *_, t in L]); k = info[-1]['key']; f'{L[0][0]}:glow' in Z.files and out.__setitem__(k + ':K', Z[f'{L[0][0]}:glow'][weld.first]); out[k + ':M'] = np.array([turned(M) for _, M, _, _ in L], 'f4'); out[k + ':O'] = np.array([(i * .61803) % 1 for i in range(len(L))], 'f4')
        else:      # melted by material; every thing keeps its number in 'tone'
            A = []; off = 0; ids = []
            for i, (key, M, q, t) in enumerate(L):
                vi, co, no, uv = [Z[f'{key}:{c}'] for c in ('vi', 'co', 'no', 'uv')]; w = places(m['kind'], co, vi, uv, m['metres']); no = no @ np.linalg.inv(M[:3, :3]); no /= np.maximum(np.linalg.norm(no, axis=1, keepdims=True), 1e-9); A.append((vi + off, co @ M[:3, :3].T + M[:3, 3], no, w, np.full(len(vi), i, 'f4'), np.full(len(vi), i, 'i4'))); off += len(co); ids.append(t)
            add(part, mn, mn, weld(*[np.concatenate(c) for c in zip(*A)]), shadow=L[0][2]['shadow'], ids=ids, pieces=[things[t]['base'] for t in ids]); all(f'{key}:glow' in Z.files for key, *_ in L) and out.__setitem__(info[-1]['key'] + ':K', np.concatenate([Z[f'{key}:glow'] for key, *_ in L])[weld.first])
    lamps += [dict(q, part=part, at=(YUP @ np.array(q['at'])).tolist()) for q in J['lamps'] if q['kind'] == 'POINT']
    for q in info:
        if q['part'] == part and q['how'] == 'still' and 'ids' not in q: q['pieces'] = names
# ---- which pieces lie on the light sheet, and where: every piece is seen from its six sides, each side becomes a rectangle, the rectangles are laid in rows
WEIGHT = dict(board=1., slab=.62, joints=.4, terrace_core=.22, roof_boards=.5, column=.9, moon_wall=1., beam=.7, under=.25, table_top=4., terrace_slabs=.8, terrace_steps=.45, terrace_band=.45); R_, back, AREA = [], [], {}
for mi, q in enumerate(info):
    k = q['key']; P, N_, C, I = out[k + ':P'], out[k + ':N'], out[k + ':C'], out[k + ':I']; n = len(P); out[k + ':S'] = np.zeros(n, 'u1')
    if q['how'] != 'still' or 'pieces' not in q: continue
    np_ = C.max() + 1; lo, hi = np.full((np_, 3), 1e9), np.full((np_, 3), -1e9); np.minimum.at(lo, C, P); np.maximum.at(hi, C, P); ext = np.sort(hi - lo, 1); used = np.zeros(np_, bool); used[C] = True; nm = q['pieces']
    want = np.array([bool(u) and nm[i] not in ROUND and (nm[i] in SHEET or ('ids' not in q and ((e[2] > .9 and e[1] > .05) or e[1] > .18))) for i, (u, e) in enumerate(zip(used, ext))])
    if q['material'].startswith(('petal', 'blossom', 'ribbon', 'cord', 'iron', 'bark')) or q['part'] in ('boat', 'cherry', 'traces', 'life'): want[:] = False
    fs = want[C[I[:, 0]]]; pc = C[I[:, 0]].copy(); tri = P[I]; fn = np.cross(tri[:, 1] - tri[:, 0], tri[:, 2] - tri[:, 0]); fn /= np.maximum(np.linalg.norm(fn, axis=1, keepdims=True), 1e-12); w = np.array([WEIGHT.get(nm[i] if i < len(nm) else '', .6) for i in range(np_)])
    if q['part'] == 'table' and 'ids' not in q:      # the table's top gets its own fine patch: the candle stands on it
        big = [i for i in range(np_) if used[i] and ext[i][2] > .6]
        for i in big: t = (pc == i) & (fn[:, 1] > .9) & (tri[..., 1].min(1) > hi[i][1] - .008); fs |= t; w[i] = WEIGHT['table_top']
    q['on_sheet'] = int(fs.sum())
    if not fs.any(): continue
    ax = np.abs(fn).argmax(1); d = ax * 2 + (np.take_along_axis(fn, ax[:, None], 1)[:, 0] < 0); f = np.nonzero(fs)[0]; key = pc[f].astype('i8') * 6 + d[f]; ck, ci = np.unique(key, return_inverse=True); corner = I[f].reshape(-1); cc = np.repeat(ci, 3); vk, vi = np.unique(cc.astype('i8') * n + corner, return_inverse=True); vc, vv = vk // n, vk % n      # one point a side of a piece
    A_ = ax[f][np.unique(ci, return_index=True)[1]]; uvw = P[vv]; e1 = np.array([2, 0, 0])[A_][vc]; e2 = np.array([1, 2, 1])[A_][vc]; g = np.arange(len(vv)); xy = np.stack([uvw[g, e1], uvw[g, e2]], 1).astype('f8'); wp = w[ck // 6].copy(); dr = ck % 6; cy = (lo[ck // 6, 1] + hi[ck // 6, 1]) / 2
    for j, p_ in enumerate(ck // 6):
        if nm[p_] == 'board': wp[j] *= 1. if dr[j] == 2 else (.10 if cy[j] < 1.9 else .7) if dr[j] == 3 else .30
        elif nm[p_] in ('slab', 'under') and dr[j] == 3: wp[j] *= .15
    xy *= wp[vc][:, None]; m0 = np.full((len(ck), 2), 1e9); np.minimum.at(m0, vc, xy); m1 = np.full((len(ck), 2), -1e9); np.maximum.at(m1, vc, xy); back.append((mi, fs, vv, vc + sum(len(r) for r in R_), vi.reshape(-1, 3), xy - m0[vc])); R_.append(m1 - m0); [AREA.__setitem__(nm[p_], AREA.get(nm[p_], 0) + float(a)) for p_, a in zip(ck // 6, (m1 - m0).prod(1))]
if R_:
    R_ = np.concatenate(R_); turn = R_[:, 1] > R_[:, 0]; R_[turn] = R_[turn][:, ::-1]; PAD = 2
    def lay(t):
        s = np.ceil(R_ * t).astype(int) + 1 + 2 * PAD; o = np.lexsort((-s[:, 0], -s[:, 1])); at = np.zeros_like(s); x, y, h = 6, 0, 0
        if s[:, 0].max() > ATLAS: return None
        for i in o:
            if x + s[i, 0] > ATLAS: y += h; x = 0; h = 0
            at[i] = x, y; x += s[i, 0]; h = max(h, s[i, 1])
            if y + h > ATLAS: return None
        return at
    print('  weighed m2:', {k: round(v) for k, v in sorted(AREA.items(), key=lambda q: -q[1])[:14]}); a0, a1 = 1., 400.
    for _ in range(18): m = (a0 + a1) / 2; a0, a1 = (m, a1) if lay(m) is not None else (a0, m)
    at = lay(a0); print(f'light sheet: {len(R_):,} sides of pieces, {R_.prod(1).sum():.0f} m2 weighed, {a0:.1f} texels a metre at weight 1, {time.time() - T0:.0f} s')
    for mi, fs, vv, ch, vi, xy in back:
        q = info[mi]; k = q['key']; t = turn[ch]; xy = np.where(t[:, None], xy[:, ::-1], xy); L = (at[ch] + PAD + .5 + xy * a0) / ATLAS; I = out[k + ':I']; rest = I[~fs]; keep = np.unique(rest).astype('i8') if len(rest) else np.zeros(0, 'i8'); rr = np.full(q['points'], -1, 'i8'); rr[keep] = np.arange(len(keep)); o = np.concatenate([keep, vv]).astype('i8')
        for c in ('P', 'N', 'U', 'T', 'C'): out[f'{k}:{c}'] = out[f'{k}:{c}'][o]
        out[k + ':S'] = np.r_[np.zeros(len(keep), 'u1'), np.ones(len(vv), 'u1')]; out[k + ':L'] = np.concatenate([np.zeros((len(keep), 2)), L]).astype('f4'); out[k + ':I'] = np.concatenate([rr[rest], vi + len(keep)]).astype('u4'); q['points'] = len(o); q['tris'] = len(out[k + ':I'])
for q in info: q.pop('pieces', None)
np.savez(os.path.join(D, 'venue.npz'), **out); json.dump(dict(meshes=info, lamps=lamps, things=things, atlas=ATLAS), open(os.path.join(D, 'venue.json'), 'w'))
by = {}
for q in info: e = by.setdefault(q['part'], [0, 0, 0]); e[0] += q['tris'] * q.get('count', 1); e[1] += 1; e[2] += q['tris']
print('GEOMETRY ' + D + ': ' + '  '.join(f'{p} {a:,}/{b}' for p, (a, b, _) in by.items()) + f'   = {sum(e[0] for e in by.values()):,} triangles drawn, {sum(e[2] for e in by.values()):,} stored, {len(info)} draws, {len(lamps)} lamps, {time.time() - T0:.0f} s')
