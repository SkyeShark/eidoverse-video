"""SNOW THAT IS PUSHED OFF A SEAT BY A HAND: a simulation of its grains.   python push.py [frames to look at ...]      (plain Python, one thread; about two minutes)

The bed of snow is filled with some thirty thousand grains of 5 to 8 mm. The outer ones carry the crust: they own the bed's real surface, and its pieces fit each other exactly. The grains are frozen together into
chunks of one to a dozen, and the chunks into plates and clods; plates and clods break when they are bent too far, chunks stay whole. Nothing moves until the pushed heap (or my hand) has reached it; from then on every grain has weight, rests on the others, rubs, rolls
and falls. My hand is its own real surface, taken from the shot frame by frame. What it cannot reach, up to the back rail, is carried along by the roll itself: a ragged edge that moves with my hand and, once
the hand has lifted off, glides on, braked by the wood.

in:  room_meets.npz (film/snow_data.py: hand, wood, spindles, ground, camera), room_bed.npz (film/snow_bed.py: the bed)      out: room_push.npz (read by snowon.pushed)"""
import os, sys, time
import numpy as np
from numba import njit
from scipy.spatial import cKDTree
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
HERE = os.path.dirname(os.path.abspath(__file__)); T0 = time.time(); say = lambda *a: print(f'{time.time() - T0:6.1f}', *a, flush=True)
MEETS, BED = (dict(np.load(os.path.join(HERE, n), allow_pickle=True)) for n in ('room_meets.npz', 'room_bed.npz')); rng = np.random.default_rng(7)
F0, F1, SUB, ITER = 5342, 5416, 24, 5                                                   # frames, steps in a frame, rounds of putting apart in a step
D_, DC = .0053, .0078                                                                   # how far grains lie from each other: in the body, in the crust
WOOD = .4446; XE, YF, YB = .748, -.216, .208                                             # the seat: its top, its far end, its front and back edge
T1, T2 = (222.76 * 24 + 1, 223.42 * 24 + 1), (223.92 * 24 + 1, 224.52 * 24 + 1)         # my two strokes, in frames
# ------------------------------------------------------------------------------------------------- the bed, filled with grains
def smooth(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def noise2(x, y, f, seed):
    """a smooth random field, -1..1, `f` waves to the metre"""
    r = np.random.default_rng(seed); s = 0.0
    for _ in range(9): a, p = r.uniform(0, 2 * np.pi, 2); k = f * r.uniform(.5, 1.4) * 2 * np.pi; s = s + np.sin(k * (x * np.cos(a) + y * np.sin(a)) + p)
    return s / 4.2
from scipy import ndimage as ND
FX, FY = -.36, -.262; fx, fy = np.arange(FX, .80, .002), np.arange(FY, .262, .002); zs = MEETS['zs'].copy(); med = ND.median_filter(np.where(zs > -1, zs, WOOD), 13); zs = np.where((np.abs(MEETS['gy'])[None] < .19) & (np.abs(MEETS['gx'])[:, None] < .72) & (zs < med - .004), med, zs)                # (the holes where legs and spindles stand are filled)
_i, _j = np.meshgrid((fx - MEETS['gx'][0]) / .004, (fy - MEETS['gy'][0]) / .004, indexing='ij'); there = ND.map_coordinates((zs > -1).astype(float), [_i, _j], order=1, mode='nearest'); ZF = np.where(there > .999, ND.map_coordinates(np.where(zs > -1, zs, .43), [_i, _j], order=1, mode='nearest'), -9.0)           # its height, 2 mm apart; -9 where there is none
_f = ND.gaussian_filter(np.where(ZF > -1, ZF, WOOD - .02), 1.0); NF = np.stack([-np.gradient(_f, .002, axis=0), -np.gradient(_f, .002, axis=1), np.ones_like(_f)], -1); NF /= np.linalg.norm(NF, axis=-1, keepdims=True); floor = lambda x, y: ZF[np.clip(np.round((np.asarray(x) - FX) / .002).astype(int), 0, len(fx) - 1), np.clip(np.round((np.asarray(y) - FY) / .002).astype(int), 0, len(fy) - 1)]
co, up = BED['co'] + BED['o'], BED['upv'][:, 2]; tv = BED['top_v'] + BED['o']; tf = BED['top_f']; free = lambda x: x > -.35                                     # the snow on my other side stays as it is
gx, gy = np.arange(-.12, .762, .002), np.arange(-.226, .222, .002); top = np.full((len(gx), len(gy)), -1.0); i, j = np.round((tv[:, 0] - gx[0]) / .002).astype(int), np.round((tv[:, 1] - gy[0]) / .002).astype(int)
ok = (i >= 0) & (i < len(gx)) & (j >= 0) & (j < len(gy)); np.maximum.at(top, (i[ok], j[ok]), tv[ok, 2])
@njit(cache=True)
def dart(P, r_min, have, top, x0, y0, c, zlo, d, margin, low):
    """points thrown one after the other; one that falls too close to another is left out"""
    h = d; nx, ny, nz = int(.92 / h) + 6, int(.49 / h) + 6, int(.10 / h) + 6; grid = np.full((nx, ny, nz, 6), -1, np.int32); cnt = np.zeros((nx, ny, nz), np.int32); out = np.zeros((len(P) + len(have), 3)); R = np.zeros(len(P) + len(have)); n = 0
    for k in range(-len(have), len(P)):
        q = have[k + len(have)] if k < 0 else P[k]; r = r_min
        if k >= 0:
            i, j = int((q[0] - x0) / c + .5), int((q[1] - y0) / c + .5)
            if i < 0 or j < 0 or i >= top.shape[0] or j >= top.shape[1] or top[i, j] < 0 or q[2] > top[i, j] - margin or q[2] < low[i, j]: continue
        a, b, e = int((q[0] - x0) / h) + 2, int((q[1] - y0) / h) + 2, int((q[2] - zlo) / h) + 2; good = True
        if k >= 0:
            for u in range(max(a - 2, 0), min(a + 3, nx)):
                for v in range(max(b - 2, 0), min(b + 3, ny)):
                    for w in range(max(e - 2, 0), min(e + 3, nz)):
                        for s in range(min(cnt[u, v, w], 6)):
                            m = grid[u, v, w, s]; lim = d if R[m] == r_min else (d + DC) / 2 * .93; dd = (out[m, 0] - q[0]) ** 2 + (out[m, 1] - q[1]) ** 2 + (out[m, 2] - q[2]) ** 2
                            if dd < lim * lim: good = False
        if good and cnt[a, b, e] < 6: out[n] = q; R[n] = r_min if k >= 0 else DC / 2; grid[a, b, e, cnt[a, b, e]] = n; cnt[a, b, e] += 1; n += 1
    return out[:n], R[:n]
@njit(cache=True)
def dart2(P, top, x0, y0, c, d):
    out = np.zeros((len(P), 2)); n = 0; h = d; nx, ny = int(.95 / h) + 6, int(.5 / h) + 6; grid = np.full((nx, ny, 4), -1, np.int32); cnt = np.zeros((nx, ny), np.int32)
    for k in range(len(P)):
        x, y = P[k]; i, j = int((x - x0) / c + .5), int((y - y0) / c + .5)
        if i < 0 or j < 0 or i >= top.shape[0] or j >= top.shape[1] or top[i, j] < WOOD + .0022: continue
        a, b = int((x - x0) / h) + 2, int((y - y0) / h) + 2; good = True
        for u in range(a - 2, a + 3):
            for v in range(b - 2, b + 3):
                for s in range(cnt[u, v]):
                    m = grid[u, v, s]
                    if (out[m, 0] - x) ** 2 + (out[m, 1] - y) ** 2 < d * d: good = False
        if good and cnt[a, b] < 4: out[n, 0] = x; out[n, 1] = y; grid[a, b, cnt[a, b]] = n; cnt[a, b] += 1; n += 1
    return out[:n]
ht = lambda x, y: top[np.clip(np.round((x - gx[0]) / .002).astype(int), 0, len(gx) - 1), np.clip(np.round((y - gy[0]) / .002).astype(int), 0, len(gy) - 1)]
tfree = tf[free(tv[tf][:, :, 0].mean(1))]; e1, e2 = tv[tfree[:, 2]] - tv[tfree[:, 0]], tv[tfree[:, 3]] - tv[tfree[:, 1]]; fn = np.cross(e1, e2) / 2; fa = np.linalg.norm(fn, axis=1); fc = tv[tfree].mean(1); fn = fn / (fa[:, None] + 1e-15)
@njit(cache=True)
def dart3(P, d, x0, y0, z0):
    """points on the surface, no two nearer than d"""
    nx, ny, nz = int(.98 / d) + 6, int(.52 / d) + 6, int(.09 / d) + 6; grid = np.full((nx, ny, nz, 4), -1, np.int32); cnt = np.zeros((nx, ny, nz), np.int32); keep = np.zeros(len(P), np.bool_)
    for k in range(len(P)):
        a, b, c = int((P[k, 0] - x0) / d) + 2, int((P[k, 1] - y0) / d) + 2, int((P[k, 2] - z0) / d) + 2; good = True
        for u in range(a - 2, a + 3):
            for v in range(b - 2, b + 3):
                for w in range(max(c - 2, 0), min(c + 3, nz)):
                    for s in range(cnt[u, v, w]):
                        m = grid[u, v, w, s]
                        if (P[m, 0] - P[k, 0]) ** 2 + (P[m, 1] - P[k, 1]) ** 2 + (P[m, 2] - P[k, 2]) ** 2 < d * d: good = False
        if good and cnt[a, b, c] < 4: grid[a, b, c, cnt[a, b, c]] = k; cnt[a, b, c] += 1; keep[k] = True
    return keep
_k = rng.choice(len(fa), 420000, p=fa / fa.sum()); _u = rng.random((420000, 2)); _q = tv[tfree[_k]]; _p = (_q[:, 0] * (1 - _u[:, :1]) + _q[:, 1] * _u[:, :1]) * (1 - _u[:, 1:]) + (_q[:, 3] * (1 - _u[:, :1]) + _q[:, 2] * _u[:, :1]) * _u[:, 1:]; _g = dart3(_p, DC, gx[0], gy[0], .40); C3, CN = _p[_g], fn[_k][_g]; NC = len(C3)
deep = np.maximum(C3[:, 2] - np.where(floor(C3[:, 0], C3[:, 1]) > -1, floor(C3[:, 0], C3[:, 1]), C3[:, 2] - .02), .0008) / np.maximum(CN[:, 2], .35); rc = np.clip(deep * .5, .0014, DC / 2 * .95); crust = C3 - CN * rc[:, None]
low = floor(*np.meshgrid(gx, gy, indexing='ij')); low = np.where(low > -1, low + .0024, WOOD - .012)
P0, R = dart(np.stack([rng.uniform(gx[0], gx[-1], 4600000), rng.uniform(gy[0], gy[-1], 4600000), rng.uniform(WOOD - .010, WOOD + .037, 4600000)], 1), D_ / 2, crust, top, gx[0], gy[0], .002, .400, D_, .0036, low); N = len(P0); R[:NC] = rc; say(N, 'grains,', NC, 'of them carry the crust')
# frozen together: plates in the crust (20 to 40 mm), clods in the body, the rest is loose
def seeds(d, seed): r = np.random.default_rng(seed); return dart2(np.stack([r.uniform(gx[0], gx[-1], 60000), r.uniform(gy[0], gy[-1], 60000)], 1), top, gx[0], gy[0], .002, d)
S1 = np.concatenate([seeds(.030, 11)]); wob = np.stack([noise2(P0[:, 0], P0[:, 1], 22, 1), noise2(P0[:, 0], P0[:, 1], 22, 2)], 1) * .006; depth = ht(P0[:, 0], P0[:, 1]) - P0[:, 2]
own = np.full(N, -1); pl = cKDTree(S1).query(P0[:, :2] + wob)[1]; thick = .0085 + .0045 * noise2(S1[:, 0], S1[:, 1], 9, 3); own = np.where(depth < thick[pl], pl, -1)
sb = rng.uniform((gx[0], gy[0], WOOD - .010), (gx[-1], gy[-1], WOOD + .036), (3300, 3)); cb = cKDTree(sb * (1, 1, 1.2)).query(P0 * (1, 1, 1.2) + rng.normal(size=P0.shape) * .0012)[1]; clod = np.random.default_rng(5).random(len(sb)) < .60; own = np.where((own < 0) & clod[cb], len(S1) + cb, own); own[:NC] = np.where(own[:NC] < 0, pl[:NC], own[:NC])
u, own = np.unique(own, return_inverse=True); own = own - (1 if u[0] == -1 else 0); NK = own.max() + 1; order = np.argsort(own, kind='stable'); cs = np.searchsorted(own[order], np.arange(NK + 1))
own2 = np.full(N, -1); r_ = np.random.default_rng(41); NK2 = 0; of = []                      # each plate, each clod is made of chunks: some of a few big ones, some of crumbs
for k in range(NK):
    i = order[cs[k]:cs[k + 1]]; m = len(i); size = r_.choice([1.6, 3, 6, 11, 18], p=[.22, .26, .24, .18, .10]); n = max(1, int(round(m / size))); q = P0[i] + r_.normal(0, .0008, (m, 3)); sd = q[r_.permutation(m)[:n]]; l = cKDTree(sd).query(q)[1]; l = np.unique(l, return_inverse=True)[1]; own2[i] = NK2 + l; of += [k] * (l.max() + 1); NK2 += l.max() + 1
of = np.array(of); order2 = np.argsort(own2, kind='stable'); cs2 = np.searchsorted(own2[order2], np.arange(NK2 + 1)); sz = np.diff(cs2); say(NK, 'plates and clods, of', round(float((own >= 0).mean()), 2), 'of the grains; made of', NK2, 'chunks,', int((sz >= 6).sum()), 'of six grains and more')
# ------------------------------------------------------------------------------------------------- my hand, the spindles, the ground
H = MEETS['hand'].astype(np.float64); names = [str(q) for q in MEETS['names']]; hf0 = int(MEETS['f0']); is_h = np.array([names[k] != 'leftLowerArm' for k in MEETS['own']]); ref = H[5355 - hf0]; idx = np.nonzero(is_h)[0]; key = np.floor(ref[idx] / .0028).astype(int); _, first = np.unique(key, axis=0, return_index=True); hid = idx[first]; H = H[:, hid]; say(len(hid), 'points of my hand')
SP = np.array([q for q, n in zip(MEETS['things'], MEETS['things_n']) if str(n).startswith('spindle') and q[0] > -.1]); r_sp = .0078
def axis(q):
    x0, y0, z0, x1, y1, z1 = q; lean = (x0 + x1) / 2 > .01; bx = x0 + r_sp if lean else (x0 + x1) / 2; tx = x1 - r_sp if lean else (x0 + x1) / 2; k = (WOOD - z0) / (z1 - z0); return bx + (tx - bx) * k, y0 + r_sp + (y1 - y0 - 2 * r_sp) * k, (tx - bx) / (z1 - z0), (y1 - y0 - 2 * r_sp) / (z1 - z0)
SP = np.array([axis(q) for q in SP]); GZ = MEETS['gr_z']; gr = (float(MEETS['gr_x'][0]), float(MEETS['gr_y'][0]), .02)
# ------------------------------------------------------------------------------------------------- how the roll goes: its ragged hind edge, and how far ahead of it the snow is stirred
yb = np.arange(-.27, .2701, .0025); hx = lambda f, k: np.interp(f, np.arange(len(H)) + hf0, k); palm = np.array([h[:, 0].min() for h in H]); tip = np.array([h[:, 0].max() for h in H])
s1 = lambda f: np.interp(f, np.arange(len(H)) + hf0, MEETS['bones'][:, names.index('leftHand'), 0])
rag = .013 * noise2(yb, 0 * yb, 9, 21) + .006 * noise2(yb, 0 * yb, 26, 22); rag2 = .012 * noise2(yb, 0 * yb, 10, 23) + .006 * noise2(yb, 0 * yb, 28, 24)
def glide(f, fe, x, v, a): t = np.clip((f - fe) / 24, 0, v / a); return x + v * t - .5 * a * t * t
def edges(f):
    """-> for each of my two strokes: hind edge and front of what is stirred, for every 2.5 mm across the seat (-9: nothing there)"""
    out = np.full((2, 2, len(yb)), -9.0); tp = tip[int(min(max(round(f), hf0), hf0 + len(H) - 1)) - hf0]
    if T1[0] - 1.5 <= f < T1[1] + 26:                                                   # the first stroke: from my hand to the back rail
        e = T1[1]; u = np.clip((f - (T1[0] - 1.2)) / (e - T1[0] + 1.2), 0, 1); w = smooth(T1[0] - 1.5, T1[0] + 9, f); k = smooth(.015, .075, yb); g = np.clip((f - e) / 14, 0, 1)
        back = -.085 + .360 * u ** 1.55 if f <= e else glide(f, e, .275, .95, .72); lane = -.080 * (1 - w) + (s1(f) - .008) * w if f <= e else glide(f, e, s1(e) - .008, .97, .72)
        x = lane * (1 - k) + back * k - (.030 * k * smooth(.08, .22, yb) - rag * np.clip(u * 3, .3, 1)) * (1 - .7 * g); on = yb > -.098; L = .050 + .235 * np.sqrt(np.clip(np.maximum(x + .06, 0), 0, .8))
        if f <= e: L = np.where(yb < .03, np.maximum(L, tp + .030 - x), L)
        out[0, 0], out[0, 1] = np.where(on, x, -9.0), np.where(on, x + L, -9.0)
    if f >= T2[0] - 1.5:                                                                # the second: the front half, and the smear beside it
        e = T2[1]; w = smooth(T2[0] - 1.5, T2[0] + 7, f); x = (-.095 * (1 - w) + (s1(f) - .008) * w if f <= e else glide(f, e, s1(e) - .008, 1.11, .95)) + rag2 * .7 * w - .03 * smooth(-.06, .05, yb) * w; on = yb < .045 + .19 * smooth(e - 1, e + 9, f); L = .055 + .235 * np.sqrt(np.clip(np.maximum(x - .02, 0), 0, .8))
        if f <= e: L = np.where(yb < -.05, np.maximum(L, tp + .030 - x), L)
        out[1, 0], out[1, 1] = np.where(on, x, -9.0), np.where(on, x + L, -9.0)
    return out
# ------------------------------------------------------------------------------------------------- the steps
BX, BY, BZ, CELL = -.36, -.75, -.12, .0084; GD = (int(1.95 / CELL), int(1.45 / CELL), int(.86 / CELL))
@njit(cache=True)
def cells(p, use, head, nxt):
    head[:] = -1
    for i in range(len(p)):
        if not use[i]: nxt[i] = -2; continue
        a, b, c = int((p[i, 0] - BX) / CELL), int((p[i, 1] - BY) / CELL), int((p[i, 2] - BZ) / CELL)
        if a < 1 or b < 1 or c < 1 or a >= GD[0] - 1 or b >= GD[1] - 1 or c >= GD[2] - 1: nxt[i] = -2; continue
        k = (a * GD[1] + b) * GD[2] + c; nxt[i] = head[k]; head[k] = i
@njit(cache=True)
def pairs_of(p, r, st, head, nxt, out, gap):
    n = 0
    for i in range(len(p)):
        if nxt[i] == -2 or st[i] != 1: continue
        a, b, c = int((p[i, 0] - BX) / CELL), int((p[i, 1] - BY) / CELL), int((p[i, 2] - BZ) / CELL)
        for u in range(a - 1, a + 2):
            for v in range(b - 1, b + 2):
                for w in range(c - 1, c + 2):
                    j = head[(u * GD[1] + v) * GD[2] + w]
                    while j >= 0:
                        if j != i and (st[j] != 1 or j > i):
                            d2 = (p[i, 0] - p[j, 0]) ** 2 + (p[i, 1] - p[j, 1]) ** 2 + (p[i, 2] - p[j, 2]) ** 2; lim = r[i] + r[j] + gap
                            if d2 < lim * lim and n < len(out): out[n, 0] = i; out[n, 1] = j; n += 1
                        j = nxt[j]
    return n
@njit(cache=True)
def turn(A, q, rounds):
    """the rotation in a 3 x 3 matrix, as a quaternion, starting from the last one"""
    for _ in range(rounds):
        w, x, y, z = q; R = np.array([[1 - 2 * (y * y + z * z), 2 * (x * y - w * z), 2 * (x * z + w * y)], [2 * (x * y + w * z), 1 - 2 * (x * x + z * z), 2 * (y * z - w * x)], [2 * (x * z - w * y), 2 * (y * z + w * x), 1 - 2 * (x * x + y * y)]])
        o0 = o1 = o2 = 0.0; dn = 1e-12
        for c in range(3):
            o0 += R[1, c] * A[2, c] - R[2, c] * A[1, c]; o1 += R[2, c] * A[0, c] - R[0, c] * A[2, c]; o2 += R[0, c] * A[1, c] - R[1, c] * A[0, c]; dn += R[0, c] * A[0, c] + R[1, c] * A[1, c] + R[2, c] * A[2, c]
        s = 1.0 / (abs(dn) + 1e-12); o0 *= s; o1 *= s; o2 *= s; m = np.sqrt(o0 * o0 + o1 * o1 + o2 * o2)
        if m < 1e-7: break
        h = min(m, .6) / 2; k = np.sin(h) / m; dw, dx, dy, dz = np.cos(h), o0 * k, o1 * k, o2 * k; q = np.array([dw * w - dx * x - dy * y - dz * z, dw * x + dx * w + dy * z - dz * y, dw * y - dx * z + dy * w + dz * x, dw * z + dx * y - dy * x + dz * w]); q /= np.sqrt((q ** 2).sum())
    return q
@njit(cache=True)
def frame(x, v, q, om, st, r, rest, own, alive, order, cs, cq, tol, own2, order2, cs2, cq2, of, ZF, NF, sticky, Ha, Hb, ea, eb, eh_a, eh_b, wob, SP, GZ, gr, dt, sub, iters, head, nxt, hh, hn, pr, slow, now, born, up_acc, hand_on):
    """one frame of the film in `sub` steps. st: 0 lies as it fell, 1 moves, 2 has come to rest"""
    N = len(x); p = x.copy(); K = len(alive); hp = np.empty_like(Ha); hv = (Hb - Ha) / (dt * sub); big = 0
    for s in range(sub):
        t = (s + 1) / sub
        for i in range(len(hp)):
            for c in range(3): hp[i, c] = Ha[i, c] * (1 - t) + Hb[i, c] * t
        for i in range(N):
            if st[i] == 1:
                v[i, 2] -= 9.81 * dt
                for c in range(3): p[i, c] = x[i, c] + v[i, c] * dt
            else:
                for c in range(3): p[i, c] = x[i, c]
        # what my hand or the front of the roll has reached is no longer frozen to the rest: a plate or a clod lets go as a whole
        for i in range(N):
            if st[i] != 0: continue
            j = int((p[i, 1] + .27) / .0025); go = False
            for g in range(2):
                if eb[g, 1, j] < -5: continue
                fr = ea[g, 1, j] * (1 - t) + eb[g, 1, j] * t if ea[g, 1, j] > -5 else eb[g, 1, j]; hd = ea[g, 0, j] * (1 - t) + eb[g, 0, j] * t if ea[g, 0, j] > -5 else eb[g, 0, j]
                if p[i, 0] < fr + wob[i] and p[i, 0] > hd - .06: go = True
            if go:
                k = own[i]
                if k >= 0:
                    for m in range(cs[k], cs[k + 1]): st[order[m]] = 1; born[order[m]] = min(born[order[m]], now + t)
                else: st[i] = 1; born[i] = min(born[i], now + t)
        cells(p, st >= 0, head, nxt); n = pairs_of(p, r, st, head, nxt, pr, .0004)
        near = hand_on
        for it in range(iters):
            for m in range(n):
                i, j = pr[m, 0], pr[m, 1]; dx, dy, dz = p[i, 0] - p[j, 0], p[i, 1] - p[j, 1], p[i, 2] - p[j, 2]; d2 = dx * dx + dy * dy + dz * dz; L = r[i] + r[j]
                if d2 >= L * L or d2 < 1e-14: continue
                if own[i] >= 0 and own[i] == own[j] and (alive[own[i]] or own2[i] == own2[j]): continue
                d = np.sqrt(d2); nx, ny, nz = dx / d, dy / d, dz / d; e = (L - d); wi, wj = 1.0, 1.0 if st[j] == 1 else 0.0; sw = wi + wj; k = e * .85 / sw
                p[i, 0] += nx * k * wi; p[i, 1] += ny * k * wi; p[i, 2] += nz * k * wi; p[j, 0] -= nx * k * wj; p[j, 1] -= ny * k * wj; p[j, 2] -= nz * k * wj
                tx, ty, tz = (p[i, 0] - x[i, 0]) - (p[j, 0] - x[j, 0]), (p[i, 1] - x[i, 1]) - (p[j, 1] - x[j, 1]), (p[i, 2] - x[i, 2]) - (p[j, 2] - x[j, 2]); tn = tx * nx + ty * ny + tz * nz; tx -= tn * nx; ty -= tn * ny; tz -= tn * nz; tl = np.sqrt(tx * tx + ty * ty + tz * tz)
                if tl > 1e-9:
                    g = min(1.0, .75 * e / tl) * .8 / sw; p[i, 0] -= tx * g * wi; p[i, 1] -= ty * g * wi; p[i, 2] -= tz * g * wi; p[j, 0] += tx * g * wj; p[j, 1] += ty * g * wj; p[j, 2] += tz * g * wj
            for i in range(N):
                if st[i] != 1: continue
                # the wood: snow slides on it, and beyond its edge there is nothing
                a, b, z = p[i, 0], p[i, 1], p[i, 2]
                fi, fj = int((a - FX) / .002 + .5), int((b - FY) / .002 + .5)
                if fi >= 0 and fj >= 0 and fi < ZF.shape[0] and fj < ZF.shape[1] and ZF[fi, fj] > -1:
                    zf = ZF[fi, fj]
                    if z > zf - .012:
                        nx, ny, nz = NF[fi, fj]; e = (zf - z) * nz + r[i]
                        if e > 0:
                            p[i, 0] += nx * e; p[i, 1] += ny * e; p[i, 2] += nz * e; tx, ty, tz = p[i, 0] - x[i, 0], p[i, 1] - x[i, 1], p[i, 2] - x[i, 2]; tn = tx * nx + ty * ny + tz * nz; tx -= tn * nx; ty -= tn * ny; tz -= tn * nz; tl = np.sqrt(tx * tx + ty * ty + tz * tz)
                            if tl > 1e-9: g = min(1.0, (.9 if sticky[i] else .14) * (e + 9.81 * dt * dt * .5) / tl); p[i, 0] -= tx * g; p[i, 1] -= ty * g; p[i, 2] -= tz * g
                    elif z > WOOD - .045:                                                            # against the edge of the seat, on its way down
                        m1, m2, m3 = XE - a, b - YF, YB - b
                        if m1 <= m2 and m1 <= m3: p[i, 0] = XE + .0005
                        elif m2 <= m3: p[i, 1] = YF - .0005
                        else: p[i, 1] = YB + .0005
                # the spindles
                if b > .13 and z > WOOD - .02:
                    for k in range(len(SP)):
                        cx, cy = SP[k, 0] + SP[k, 2] * (z - WOOD), SP[k, 1] + SP[k, 3] * (z - WOOD); dx, dy = a - cx, b - cy; d2 = dx * dx + dy * dy; L = .0078 + r[i] * .8
                        if d2 < L * L and d2 > 1e-12: d = np.sqrt(d2); p[i, 0] += dx / d * (L - d) * .8; p[i, 1] += dy / d * (L - d) * .8
                # the ground: snow falls into snow and stays there
                g_ = GZ[min(max(int((a - gr[0]) / gr[2]), 0), GZ.shape[0] - 1), min(max(int((b - gr[1]) / gr[2]), 0), GZ.shape[1] - 1)]
                if z < g_ + r[i] * .3 and z < .3: p[i, 2] = g_ + r[i] * .3; p[i, 0] = x[i, 0] + (p[i, 0] - x[i, 0]) * .25; p[i, 1] = x[i, 1] + (p[i, 1] - x[i, 1]) * .25
                # the roll: what is still behind its hind edge is taken along
                if z > WOOD - .014 and z < WOOD + .20 and a < XE + .02 and b > YF - .012 and b < YB + .012:
                    j = int((b + .27) / .0025)
                    for g in range(2):
                        if eb[g, 0, j] < -5: continue
                        xb = (eb[g, 0, j] if ea[g, 0, j] < -5 else ea[g, 0, j] * (1 - t) + eb[g, 0, j] * t) + eh_a[i]
                        if a < xb and a > xb - .060 and not (sticky[i] and b < .03 and now < 5370): p[i, 0] = min(xb, a + 1.9 * dt / iters * 2.2)
            # my hand
            if near:
                cells_h = 0
                for i in range(N):
                    if st[i] == 2 and slow[i] < 0: continue
                    if nxt[i] == -2: continue
                    a, b, c = int((p[i, 0] - BX) / CELL), int((p[i, 1] - BY) / CELL), int((p[i, 2] - BZ) / CELL)
                    if a < 1 or b < 1 or c < 1 or a >= GD[0] - 1 or b >= GD[1] - 1 or c >= GD[2] - 1: continue
                    if it == 0: pass
                    for u in range(a - 1, a + 2):
                        for w in range(b - 1, b + 2):
                            for y in range(c - 1, c + 2):
                                j = hh[(u * GD[1] + w) * GD[2] + y]
                                while j >= 0:
                                    dx, dy, dz = p[i, 0] - hp[j, 0], p[i, 1] - hp[j, 1], p[i, 2] - hp[j, 2]; L = r[i] + .0020; d2 = dx * dx + dy * dy + dz * dz
                                    if d2 < L * L and d2 > 1e-12:
                                        if st[i] == 0:
                                            k = own[i]
                                            if k >= 0:
                                                for m in range(cs[k], cs[k + 1]): st[order[m]] = 1; born[order[m]] = min(born[order[m]], now + t)
                                            else: st[i] = 1; born[i] = min(born[i], now + t)
                                        st[i] = 1; d = np.sqrt(d2); e = L - d; nx, ny, nz = dx / d, dy / d, dz / d; p[i, 0] += nx * e; p[i, 1] += ny * e; p[i, 2] += nz * e
                                        tx, ty, tz = p[i, 0] - x[i, 0] - hv[j, 0] * dt, p[i, 1] - x[i, 1] - hv[j, 1] * dt, p[i, 2] - x[i, 2] - hv[j, 2] * dt; tn = tx * nx + ty * ny + tz * nz; tx -= tn * nx; ty -= tn * ny; tz -= tn * nz; tl = np.sqrt(tx * tx + ty * ty + tz * tz)
                                        if tl > 1e-9: g = min(1.0, .5 * e / tl); p[i, 0] -= tx * g; p[i, 1] -= ty * g; p[i, 2] -= tz * g
                                    j = hn[j]
        # plates and clods keep their shape until they are bent too far
        for k in range(K):
            if not alive[k]: continue
            a, b = cs[k], cs[k + 1]
            if st[order[a]] != 1: continue
            m = b - a; cx = cy = cz = 0.0; rx = ry = rz = 0.0
            for e_ in range(a, b): i = order[e_]; cx += p[i, 0]; cy += p[i, 1]; cz += p[i, 2]; rx += rest[i, 0]; ry += rest[i, 1]; rz += rest[i, 2]
            cx /= m; cy /= m; cz /= m; rx /= m; ry /= m; rz /= m; A = np.zeros((3, 3))
            for e_ in range(a, b):
                i = order[e_]; u0, u1, u2 = p[i, 0] - cx, p[i, 1] - cy, p[i, 2] - cz; w0, w1, w2 = rest[i, 0] - rx, rest[i, 1] - ry, rest[i, 2] - rz
                A[0, 0] += u0 * w0; A[0, 1] += u0 * w1; A[0, 2] += u0 * w2; A[1, 0] += u1 * w0; A[1, 1] += u1 * w1; A[1, 2] += u1 * w2; A[2, 0] += u2 * w0; A[2, 1] += u2 * w1; A[2, 2] += u2 * w2
            cq[k] = turn(A, cq[k], 3); w, X, Y, Z = cq[k]; worst = 0.0
            r00, r01, r02, r10, r11, r12, r20, r21, r22 = 1 - 2 * (Y * Y + Z * Z), 2 * (X * Y - w * Z), 2 * (X * Z + w * Y), 2 * (X * Y + w * Z), 1 - 2 * (X * X + Z * Z), 2 * (Y * Z - w * X), 2 * (X * Z - w * Y), 2 * (Y * Z + w * X), 1 - 2 * (X * X + Y * Y)
            for e_ in range(a, b):
                i = order[e_]; w0, w1, w2 = rest[i, 0] - rx, rest[i, 1] - ry, rest[i, 2] - rz; g0, g1, g2 = cx + r00 * w0 + r01 * w1 + r02 * w2, cy + r10 * w0 + r11 * w1 + r12 * w2, cz + r20 * w0 + r21 * w1 + r22 * w2; d = np.sqrt((g0 - p[i, 0]) ** 2 + (g1 - p[i, 1]) ** 2 + (g2 - p[i, 2]) ** 2); worst = max(worst, d)
                if m > 2: p[i, 0] += (g0 - p[i, 0]) * .92; p[i, 1] += (g1 - p[i, 1]) * .92; p[i, 2] += (g2 - p[i, 2]) * .92
            if worst > tol[k] or m <= 2: alive[k] = False
            for e_ in range(a, b):
                i = order[e_]
                for c in range(4): q[i, c] = cq[k, c]; cq2[own2[i], c] = cq[k, c]
        # and what they are made of keeps its shape for good
        for k in range(len(of)):
            a, b = cs2[k], cs2[k + 1]; m = b - a
            if m < 2 or alive[of[k]] or st[order2[a]] != 1: continue
            cx = cy = cz = 0.0; rx = ry = rz = 0.0
            for e_ in range(a, b): i = order2[e_]; cx += p[i, 0]; cy += p[i, 1]; cz += p[i, 2]; rx += rest[i, 0]; ry += rest[i, 1]; rz += rest[i, 2]
            cx /= m; cy /= m; cz /= m; rx /= m; ry /= m; rz /= m; A = np.zeros((3, 3))
            for e_ in range(a, b):
                i = order2[e_]; u0, u1, u2 = p[i, 0] - cx, p[i, 1] - cy, p[i, 2] - cz; w0, w1, w2 = rest[i, 0] - rx, rest[i, 1] - ry, rest[i, 2] - rz
                A[0, 0] += u0 * w0; A[0, 1] += u0 * w1; A[0, 2] += u0 * w2; A[1, 0] += u1 * w0; A[1, 1] += u1 * w1; A[1, 2] += u1 * w2; A[2, 0] += u2 * w0; A[2, 1] += u2 * w1; A[2, 2] += u2 * w2
            cq2[k] = turn(A, cq2[k], 3); w, X, Y, Z = cq2[k]; r00, r01, r02, r10, r11, r12, r20, r21, r22 = 1 - 2 * (Y * Y + Z * Z), 2 * (X * Y - w * Z), 2 * (X * Z + w * Y), 2 * (X * Y + w * Z), 1 - 2 * (X * X + Z * Z), 2 * (Y * Z - w * X), 2 * (X * Z - w * Y), 2 * (Y * Z + w * X), 1 - 2 * (X * X + Y * Y)
            for e_ in range(a, b):
                i = order2[e_]; w0, w1, w2 = rest[i, 0] - rx, rest[i, 1] - ry, rest[i, 2] - rz; p[i, 0] = cx + r00 * w0 + r01 * w1 + r02 * w2; p[i, 1] = cy + r10 * w0 + r11 * w1 + r12 * w2; p[i, 2] = cz + r20 * w0 + r21 * w1 + r22 * w2
                for c in range(4): q[i, c] = cq2[k, c]
        # speeds; rolling
        for i in range(N):
            if st[i] != 1: om[i, 0] = om[i, 1] = om[i, 2] = 0.0; continue
            for c in range(3): v[i, c] = (p[i, c] - x[i, c]) / dt
            sp = np.sqrt(v[i, 0] ** 2 + v[i, 1] ** 2 + v[i, 2] ** 2); cap = 1.9 if p[i, 2] > WOOD else 3.6
            if sp > cap:
                for c in range(3): v[i, c] *= cap / sp
                for c in range(3): p[i, c] = x[i, c] + v[i, c] * dt
                sp = cap
            slow[i] = slow[i] + dt if sp < .035 else 0.0
        for m in range(n):
            i, j = pr[m, 0], pr[m, 1]; dx, dy, dz = p[j, 0] - p[i, 0], p[j, 1] - p[i, 1], p[j, 2] - p[i, 2]; d = np.sqrt(dx * dx + dy * dy + dz * dz) + 1e-9
            if d > r[i] + r[j]: continue
            nx, ny, nz = dx / d, dy / d, dz / d; ax, ay, az = v[j, 0] - v[i, 0], v[j, 1] - v[i, 1], v[j, 2] - v[i, 2]; tx, ty, tz = ny * az - nz * ay, nz * ax - nx * az, nx * ay - ny * ax
            for w_, k in ((.10, i), (.10, j)):
                if st[k] == 1: om[k, 0] += (tx / (2 * r[k]) - om[k, 0]) * w_; om[k, 1] += (ty / (2 * r[k]) - om[k, 1]) * w_; om[k, 2] += (tz / (2 * r[k]) - om[k, 2]) * w_
        for i in range(N):
            if st[i] == 1 and not (own[i] >= 0 and (alive[own[i]] or cs2[own2[i] + 1] - cs2[own2[i]] > 1)):
                w0, w1, w2 = om[i, 0], om[i, 1], om[i, 2]; m = np.sqrt(w0 * w0 + w1 * w1 + w2 * w2)
                if m > 45: w0 *= 45 / m; w1 *= 45 / m; w2 *= 45 / m; m = 45.0
                if m > 1e-4:
                    h = m * dt / 2; k = np.sin(h) / m; dw, dx, dy, dz = np.cos(h), w0 * k, w1 * k, w2 * k; w, X, Y, Z = q[i]; q[i, 0] = dw * w - dx * X - dy * Y - dz * Z; q[i, 1] = dw * X + dx * w + dy * Z - dz * Y; q[i, 2] = dw * Y - dx * Z + dy * w + dz * X; q[i, 3] = dw * Z + dx * Y - dy * X + dz * w
            for c in range(3): x[i, c] = p[i, c]
        # what is frozen together rests as a whole and wakes as a whole; and it rests only on the wood, on snow that lies on the wood, or on the ground
        for lay in range(2):
            for k in range(K if lay == 0 else len(of)):
                if lay == 0 and not alive[k] or lay == 1 and alive[of[k]]: continue
                a, b = (cs[k], cs[k + 1]) if lay == 0 else (cs2[k], cs2[k + 1]); up1 = False; sl = 1e9
                for e_ in range(a, b): i = order[e_] if lay == 0 else order2[e_]; up1 = up1 or st[i] == 1; sl = min(sl, slow[i]) if st[i] == 1 else sl
                if up1:
                    for e_ in range(a, b): i = order[e_] if lay == 0 else order2[e_]; st[i] = 1; slow[i] = sl; born[i] = min(born[i], now + t)
        for i in range(N):
            if st[i] == 1 and slow[i] > .12:
                fi, fj = int((x[i, 0] - FX) / .002 + .5), int((x[i, 1] - FY) / .002 + .5); on_wood = fi >= 0 and fj >= 0 and fi < ZF.shape[0] and fj < ZF.shape[1] and ZF[fi, fj] > WOOD - .012 and x[i, 2] > ZF[fi, fj] - .002
                g_ = GZ[min(max(int((x[i, 0] - gr[0]) / gr[2]), 0), GZ.shape[0] - 1), min(max(int((x[i, 1] - gr[1]) / gr[2]), 0), GZ.shape[1] - 1)]
                if on_wood or x[i, 2] < g_ + .12: st[i] = 2
        # a grain that lies still is stirred again when the roll or my hand comes back
        for i in range(N):
            if st[i] == 2 and x[i, 2] > WOOD - .01:
                j = int((x[i, 1] + .27) / .0025)
                for g in range(2):
                    if eb[g, 1, j] < -5: continue
                    fr = ea[g, 1, j] * (1 - t) + eb[g, 1, j] * t if ea[g, 1, j] > -5 else eb[g, 1, j]; hd = ea[g, 0, j] * (1 - t) + eb[g, 0, j] * t if ea[g, 0, j] > -5 else eb[g, 0, j]; mv = eb[g, 0, j] - ea[g, 0, j] if ea[g, 0, j] > -5 else 0.0
                    if x[i, 0] < fr and x[i, 0] > hd - .05 and mv > .0008: st[i] = 1; slow[i] = 0.0
        if near:                                                                                    # (the hand's cells for the next step)
            hh[:] = -1
            for j in range(len(hp)):
                a, b, c = int((hp[j, 0] - BX) / CELL), int((hp[j, 1] - BY) / CELL), int((hp[j, 2] - BZ) / CELL)
                if a < 1 or b < 1 or c < 1 or a >= GD[0] - 1 or b >= GD[1] - 1 or c >= GD[2] - 1: hn[j] = -1; continue
                k = (a * GD[1] + b) * GD[2] + c; hn[j] = hh[k]; hh[k] = j
    return n
def run():
    x = P0.copy(); v = np.zeros_like(x); q = np.zeros((N, 4)); q[:, 0] = 1; om = np.zeros_like(x); st = np.zeros(N, np.int32); alive = np.ones(NK, np.bool_); cq = np.zeros((NK, 4)); cq[:, 0] = 1; cq2 = np.zeros((NK2, 4)); cq2[:, 0] = 1; r2 = np.random.default_rng(3); tol = r2.uniform(.0010, .0034, NK); big = np.diff(cs) > 40; tol[big] *= .8; slow = np.zeros(N); born = np.full(N, 1e9)
    sticky = (x[:, 2] < floor(x[:, 0], x[:, 1]) + .0048) & (r2.random(N) < .06); eh = r2.normal(0, .0045, N) + .0; kw = r2.normal(0, .0085, NK + 1); wob = np.where(own >= 0, kw[own], r2.normal(0, .006, N)); kc = np.zeros((NK, 3)); np.add.at(kc, own[own >= 0], x[own >= 0]); kc /= np.maximum(np.diff(cs), 1)[:, None]; wob = np.where(own >= 0, wob + x[:, 0] - kc[own, 0], wob)            # a plate goes when its middle is reached
    head, nxt = np.empty(GD[0] * GD[1] * GD[2], np.int32), np.empty(N, np.int32); hh, hn = np.full(GD[0] * GD[1] * GD[2], -1, np.int32), np.full(H.shape[1], -1, np.int32); pr = np.empty((1200000, 2), np.int32); X, Q_, ST, AL = [x.copy()], [q.copy()], [st.copy()], [alive.copy()]
    for f in range(F0 + 1, F1 + 1):
        ea, eb = edges(f - 1), edges(f); low = H[f - hf0][:, 2].min() < WOOD + .075 or H[f - 1 - hf0][:, 2].min() < WOOD + .075
        n = frame(x, v, q, om, st, R, P0, own, alive, order, cs, cq, tol, own2, order2, cs2, cq2, of, ZF, NF, sticky, H[f - 1 - hf0], H[f - hf0], ea, eb, eh, eh, wob, SP, GZ, np.array(gr), 1 / 24 / SUB, SUB, ITER, head, nxt, hh, hn, pr, slow, float(f - 1), born, 0.0, bool(low)); X.append(x.copy()); Q_.append(q.copy()); ST.append(st.copy()); AL.append(alive.copy())
        on = (x[:, 2] > WOOD - .012) & (x[:, 0] < XE) & (x[:, 1] > YF) & (x[:, 1] < YB); say(f, 'moving', int((st == 1).sum()), 'touching', n, 'plates whole', int(alive.sum()), 'on the seat', int(on.sum()), 'heap up to', round(float((np.percentile(x[on & (st == 1), 2], 99.5) - WOOD) * 1000)) if (on & (st == 1)).any() else 0, 'mm')
    return np.array(X, np.float32), np.array(Q_, np.float32), np.array(ST, np.int8), np.array(AL), born, sticky
# ------------------------------------------------------------------------------------------------- a quick look with the film's own camera
@njit(cache=True)
def splat(px, py, z, rad, col, pos, r3, img, zb, up, right, fwd):
    for i in range(len(px)):
        R_ = max(rad[i], .6);
        for a in range(max(int(px[i] - R_), 0), min(int(px[i] + R_) + 2, img.shape[1])):
            for b in range(max(int(py[i] - R_), 0), min(int(py[i] + R_) + 2, img.shape[0])):
                u, w = (a + .5 - px[i]) / R_, (py[i] - b - .5) / R_; d = u * u + w * w
                if d > 1: continue
                h = np.sqrt(1 - d); zz = z[i] - r3[i] * h
                if zz < zb[b, a]:
                    zb[b, a] = zz; nz = right[2] * u + up[2] * w - fwd[2] * h; s = .42 + .58 * (nz * .5 + .5)
                    for c in range(3): img[b, a, c] = col[i, c] * s
def look(f, X, ST, AL, path, box=(560, 380, 1920, 1080), sc=.72, more=None):
    M = MEETS['cam'][f - hf0]; lens = float(MEETS['lens'][f - hf0]); C = M[:3, 3]; right, up_, back = M[:3, 0], M[:3, 1], M[:3, 2]; k = lens / 36 * 1920; x = X[f - F0]; s = ST[f - F0]; whole = np.zeros(N, bool); a = AL[f - F0]; whole[own >= 0] = a[own[own >= 0]]
    col = np.where((s == 0)[:, None], (.80, .82, .95), np.where(whole[:, None], (.96, .96, 1.0), (.86, .90, 1.0))); col[:NC] *= 1.03; hp = H[f - hf0]; sx, sy = np.meshgrid(np.arange(-.75, XE, .004), np.arange(YF, YB, .004), indexing='ij'); wood = np.column_stack([sx.ravel(), sy.ravel(), np.where(sx > FX, np.maximum(floor(sx, sy), WOOD - .02), WOOD).ravel() - .0042]); g1, g2 = np.meshgrid(np.arange(-.6, 1.5, .012), np.arange(-.75, .7, .012), indexing='ij'); g3 = GZ[np.clip(((g1 - gr[0]) / .02).astype(int), 0, GZ.shape[0] - 1), np.clip(((g2 - gr[1]) / .02).astype(int), 0, GZ.shape[1] - 1)]; gnd = np.column_stack([g1.ravel(), g2.ravel(), g3.ravel() - .012]); zz = np.arange(WOOD, .82, .004); spn = np.concatenate([np.column_stack([q[0] + q[2] * (zz - WOOD), q[1] + q[3] * (zz - WOOD), zz]) for q in SP])
    A = np.concatenate([x, hp, wood, gnd, spn]); Rr = np.concatenate([R * 1.12, np.full(len(hp), .003), np.full(len(wood), .0042), np.full(len(gnd), .012), np.full(len(spn), .008)]); Cc = np.concatenate([col, np.tile((.95, .55, .45), (len(hp), 1)), np.tile((.45, .30, .20), (len(wood), 1)), np.tile((.62, .64, .78), (len(gnd), 1)), np.tile((.55, .40, .28), (len(spn), 1))]); d = A - C; zc = -(d @ back); px, py = 960 + d @ right / zc * k, 540 - d @ up_ / zc * k
    w, h = int((box[2] - box[0]) * sc), int((box[3] - box[1]) * sc); img = np.full((h, w, 3), .35); zb = np.full((h, w), 1e9); splat((px - box[0]) * sc, (py - box[1]) * sc, zc, Rr / zc * k * sc, Cc, A, Rr, img, zb, up_, right, -back); from PIL import Image, ImageDraw; im = Image.fromarray((np.clip(img, 0, 1) * 255).astype(np.uint8)); ImageDraw.Draw(im).text((4, 4), str(f), fill=(255, 255, 0)); return im
def sheet(frames, X, ST, AL, out, cols=3, **kw):
    from PIL import Image
    T = [look(f, X, ST, AL, None, **kw) for f in frames]; w, h = T[0].size; n = -(-len(T) // cols); S = Image.new('RGB', (cols * (w + 3), n * (h + 3)))
    for i, t in enumerate(T): S.paste(t, ((i % cols) * (w + 3), (i // cols) * (h + 3)))
    S.save(out, quality=90); say('picture', out, S.size)
# ------------------------------------------------------------------------------------------------- from grains to something that can be drawn
@njit(cache=True)
def envelope(x, r, use, x0, y0, c, env, idx):
    for i in range(len(x)):
        if not use[i]: continue
        R_ = r[i]; a0, a1, b0, b1 = int((x[i, 0] - R_ - x0) / c), int((x[i, 0] + R_ - x0) / c) + 1, int((x[i, 1] - R_ - y0) / c), int((x[i, 1] + R_ - y0) / c) + 1
        for a in range(max(a0, 0), min(a1 + 1, env.shape[0])):
            for b in range(max(b0, 0), min(b1 + 1, env.shape[1])):
                d = (x0 + a * c - x[i, 0]) ** 2 + (y0 + b * c - x[i, 1]) ** 2
                if d < R_ * R_:
                    z = x[i, 2] + np.sqrt(R_ * R_ - d)
                    if z > env[a, b]: env[a, b] = z; idx[a, b] = i
def finish(X, Q_, ST, AL, born):
    F, O = len(X), BED['o']; Q_ = Q_.copy()
    for k in range(1, F): Q_[k] = np.where((Q_[k] * Q_[k - 1]).sum(-1, keepdims=True) < 0, -Q_[k], Q_[k])
    on = np.maximum.accumulate((np.linalg.norm(X - P0[None].astype(np.float32), axis=-1) > .0003) | (2 * np.arccos(np.clip(np.abs(Q_[..., 0]), 0, 1)) > .012), 0); G2 = [order2[cs2[k]:cs2[k + 1]] for k in range(NK2)]                       # from its first stir on a grain is drawn by itself, a chunk as a whole
    for i in G2: on[:, i] = on[:, i].any(1)[:, None]
    # 1. the crust: every face of the bed's real surface belongs to the chunk of the nearest grain; round each piece a broken edge and an underside, along its own inside
    ids, pc = np.unique(own2[:NC], return_inverse=True); NP = len(ids); PX, PQ, PO = np.zeros((F, NP, 3), np.float32), np.zeros((F, NP, 4), np.float32), np.zeros((F, NP), np.float32)
    for a, c in enumerate(ids): i = G2[c]; PX[:, a] = X[:, i].mean(1); PQ[:, a] = Q_[:, i[0]]; PO[:, a] = on[:, i[0]]
    way = np.cumsum(np.concatenate([np.zeros((1, NP)), np.linalg.norm(np.diff(PX, axis=0), axis=-1)]), 0); worn = np.clip((way - .003) / .035, 0, 1); jag = lambda q, s: np.stack([noise2(q[:, 0] + .7 * q[:, 2], q[:, 1] - .7 * q[:, 2], 75, s + i) * .0014 + noise2(q[:, 0] + .7 * q[:, 2], q[:, 1] - .7 * q[:, 2], 230, s + 5 + i) * .0008 for i in range(3)], 1); tree = cKDTree(C3); T = tfree; lab = pc[tree.query(fc + jag(fc, 40))[1]]
    key, inv = np.unique(lab[:, None] * len(tv) + T, return_inverse=True); inv = inv.reshape(T.shape); pid, src = key // len(tv), key % len(tv); V = tv[src]; E = np.concatenate([inv[:, [i, (i + 1) % 4]] for i in range(4)]); k = np.sort(E, 1); _, i1, c1 = np.unique(k[:, 0] * len(V) + k[:, 1], return_index=True, return_counts=True); E = E[i1[c1 == 1]]
    add = lambda i, w, n: np.stack([np.bincount(i, w[:, c], minlength=n) for c in range(w.shape[1])], 1); pn = add(lab, fn * fa[:, None], NP); pn /= np.linalg.norm(pn, axis=1, keepdims=True) + 1e-12; cen = add(pid, V, NP) / np.maximum(np.bincount(pid, minlength=NP), 1)[:, None]; vn = add(T.ravel(), np.repeat(fn * fa[:, None], 4, 0), len(tv)); vn /= np.linalg.norm(vn, axis=1, keepdims=True) + 1e-12
    bv, be = np.unique(E, return_inverse=True); be = be.reshape(E.shape); m = len(bv); r = np.random.default_rng(17); area = np.bincount(lab, fa, minlength=NP); th = np.clip(.42 * np.sqrt(area) * r.uniform(.7, 1.25, NP), .0042, .0125); b = V[bv]; bp = pid[bv]; n = pn[bp]; inn = cen[bp] - b; inn -= (inn * n).sum(1, keepdims=True) * n; inn /= np.linalg.norm(inn, axis=1, keepdims=True) + 1e-9
    lowz = lambda q: np.where(floor(q[:, 0], q[:, 1]) > -1, floor(q[:, 0], q[:, 1]), -9); t = np.minimum(th[bp], np.maximum((b[:, 2] - np.maximum(lowz(b), .41)) / np.maximum(n[:, 2], .30) - .0003, .0002)); full = np.clip(t / .004, 0, 1)[:, None]; rough = lambda a: np.stack([noise2(b[:, 0] + 3 * i + b[:, 2], b[:, 1] + a - b[:, 2], 140, 50 + i) for i in range(3)], 1) * .0010 + r.normal(0, .00030, (m, 3))
    r1 = b - n * (t * .45)[:, None] + inn * .0002 + rough(1.0) * full * .9; r2 = b - n * t[:, None] + inn * r.uniform(.0010, .0026, (m, 1)) * full + rough(2.0) * full; c3 = cen - pn * th[:, None] * 1.15
    for q in (r1, r2, c3): q[:, 2] = np.maximum(q[:, 2], lowz(q) + .0002)
    k0 = len(V); VV = np.concatenate([V, b, r1, r2, c3]); quads = np.concatenate([inv, np.stack([be[:, 1] + k0, be[:, 0] + k0, be[:, 0] + k0 + m, be[:, 1] + k0 + m], 1), np.stack([be[:, 1] + k0 + m, be[:, 0] + k0 + m, be[:, 0] + k0 + 2 * m, be[:, 1] + k0 + 2 * m], 1)]); tris = np.stack([be[:, 1] + k0 + 2 * m, be[:, 0] + k0 + 2 * m, bp[be[:, 0]] + k0 + 3 * m], 1); PID = np.concatenate([pid, bp, bp, bp, np.arange(NP)])
    near = cKDTree(np.column_stack([b, bp * 1.0])).query(np.column_stack([V, pid * 1.0]))[0]; e = np.clip(1 - near / .0036, 0, 1)[:, None] ** 2; toc = cen[pid] - V; toc /= np.linalg.norm(toc, axis=1, keepdims=True) + 1e-9; soft = np.concatenate([(-vn[src] * .0019 + toc * .0009) * e, -vn[src[bv]] * .0019 + inn * .0009, inn * .0015 - n * .0002, inn * .0012 + n * .0014, pn * .0010])                      # how its edges wear round on the way
    TEX = np.concatenate([BED['top_tex'][src], *(q - O for q in (b, r1, r2, c3))]); THK = np.concatenate([BED['top_thk'][src], *[np.full(q, .020) for q in (m, m, m, NP)]]); say('crust:', NP, 'pieces,', len(VV), 'points,', len(quads) + len(tris), 'faces, largest', round(float(np.sqrt(area.max())) * 1000), 'mm')
    # 2. the body: what lies in the heap closes to one soft surface, a height above the wood for every point of the bed; the texture goes with the snow
    c = .002; ex, ey = np.arange(-.14, .78, c), np.arange(-.24, .236, c); hv = np.clip(up, 0, None); sk = co + BED['lat'] + BED['upv']; lab2 = [pc[tree.query(sk + (*d, 0) + jag(sk + (*d, 0), 40))[1]] for d in ((0, 0), (.003, 0), (-.003, 0), (0, .003), (0, -.003))]; mine = free(co[:, 0]); rim = np.clip(hv / .008, 0, 1); f2 = lambda A: ND.map_coordinates(A, [(co[:, 0] - ex[0]) / c, (co[:, 1] - ey[0]) / c], order=1, mode='nearest'); Gn, LO, RO = [], [], []; Re = np.where(np.arange(N) < NC, .0020, .0035); base_z = co[:, 2]; top_z = base_z + up; ground = floor(*np.meshgrid(ex, ey, indexing='ij')); ground = np.where(ground > -1, ground, WOOD - .03) - .002; _d = np.hypot(*np.mgrid[-14:15, -14:15]); disc = _d <= 14; cone = -1.2 * c * _d                      # (nowhere steeper than 50 degrees: steeper faces are made of the lumps themselves)
    for k in range(F):
        x = X[k].astype(np.float64); fl_ = floor(x[:, 0], x[:, 1]); u_ = np.nonzero((fl_ > -1) & (x[:, 2] > fl_ - .001))[0]; use = np.zeros(N, bool)
        if len(u_) > 8:                                                                           # only what rests on the wood, straight or through others: under a lump that flies there is nothing
            pr_ = cKDTree(x[u_]).query_pairs(.0074, output_type='ndarray'); _, part = connected_components(coo_matrix((np.ones(len(pr_), np.int8), (pr_[:, 0], pr_[:, 1])), shape=(len(u_), len(u_))), directed=False); low_ = (ST[k][u_] == 0) | (x[u_, 2] < fl_[u_] + R[u_] + .0022); good = np.zeros(part.max() + 1, bool); good[part[low_]] = True; use[u_] = good[part]; cnt = np.bincount(pr_.ravel(), minlength=len(u_)); use[u_[(cnt < 4) & (ST[k][u_] != 0)]] = False
        env = ground.copy(); ix = np.full(env.shape, -1); envelope(x, Re, use, ex[0], ey[0], c, env, ix); has = ix >= 0; e2 = ND.grey_closing(env, size=(5, 5)); e2 = ND.gaussian_filter(e2, 1.15); e2 = ground + ND.grey_erosion(np.maximum(e2 - ground, 0), footprint=disc, structure=cone); g = np.ones(len(co), bool)
        for l in lab2: g &= PO[k][l] > 0
        g &= mine; wt = ND.gaussian_filter(has.astype(float), 2.0) + 1e-6; dsp = np.stack([ND.gaussian_filter(np.where(has, (P0[ix] - x[ix])[..., q], 0.0), 2.0) / wt for q in range(3)], -1); h = f2(e2) - .0008; near_ = f2(ND.maximum_filter((has & on[k][np.maximum(ix, 0)]).astype(float), 3)) > .05; lo = np.where(g, np.maximum(h - base_z, 0), np.maximum(h - top_z - .0004, 0) * mine * near_) * rim; lo = np.where(lo < .0010, 0, lo); dd = np.stack([f2(dsp[..., q]) for q in range(3)], 1); Gn.append(g.astype(np.float32)); LO.append(lo.astype(np.float32)); RO.append(np.where((lo > 0)[:, None], np.column_stack([dd[:, :2], base_z * 0]), 0).astype(np.float32))
    say('body: snow over', [int((q > 0).sum()) for q in LO[::8]], 'points of the bed')
    # 3. the grains themselves, each a small lump from its first stir on; every chunk gets a heart that fills the gaps between its grains
    r = np.random.default_rng(23); body = np.arange(NC, N); S = R[body] * (.70 + .80 * r.random(len(body)) ** 1.6); HX, HQ, HS = [], [], []
    for i in G2:
        j = i[i >= NC]
        if len(j) < 2: continue
        m_ = X[:, j].mean(1); e0 = np.linalg.norm(P0[j] - P0[j].mean(0), axis=1).mean(); e1 = np.linalg.norm(X[:, j] - m_[:, None], axis=-1).mean(1); HX.append(m_); HQ.append(Q_[:, j[0]]); HS.append(on[:, j[0]] * (e0 * 1.05 + .0011) * np.clip(3.0 - 2.0 * e1 / (e0 + 1e-9), 0, 1))
    LX = np.concatenate([X[:, body], np.stack(HX, 1)], 1); LQ = np.concatenate([Q_[:, body], np.stack(HQ, 1)], 1); LS = np.concatenate([S[None] * on[:, body], np.stack(HS, 1)], 1).astype(np.float32); say('lumps:', LX.shape[1], 'of them hearts of chunks', len(HX))
    # 4. powder: where snow is thrown about, where it goes over an edge, where it lands
    r = np.random.default_rng(29); D, M = [], []; Ve = np.zeros_like(X); Ve[1:] = (X[1:] - X[:-1]) * 24; sp = np.linalg.norm(Ve, axis=-1)
    for k in range(1, F):
        x, v = X[k], Ve[k]; hot = on[k] & (sp[k] > .35) & (ST[k] == 1); seat = (x[:, 2] > WOOD - .012) & (x[:, 0] < XE) & (x[:, 1] > YF) & (x[:, 1] < YB); hi = x[:, 2] > np.where(seat, WOOD + np.array(LO[k]).max() * .35, -9)
        over = ~seat & (X[k - 1][:, 2] > WOOD - .02) & on[k]; land = (ST[k] >= 1) & (sp[k] < .5 * sp[k - 1]) & (sp[k - 1] > 1.3) & (x[:, 2] < .10)
        for who, share, many, wild, name in ((hot & seat & hi, .030, 3, .16, 0), (over, .16, 4, .14, 1), (land, .20, 5, .30, 2)):
            w = np.nonzero(who)[0]; w = w[r.random(len(w)) < share]
            if len(w): w = np.repeat(w, many); D.append(np.column_stack([F0 + k - 1 + r.random(len(w)), x[w] + r.normal(0, .004, (len(w), 3)), v[w] * r.uniform(.3, 1.0, (len(w), 1)) * (.25 if name == 2 else 1) + r.normal(0, wild, (len(w), 3)) + (0, 0, .10 if name == 2 else .03)]))
            w = np.nonzero(who)[0]; q = r.poisson(len(w) * (.0010, .0030, .0020)[name]); w = r.choice(w, min(q, len(w)), replace=False) if q and len(w) else w[:0]
            if len(w): M.append(np.column_stack([np.full(len(w), F0 + k - r.random(len(w))), x[w], v[w] * (.45 if name < 2 else .05) + (0, 0, .02 if name < 2 else .10), np.full(len(w), name)]))
    D, M = np.concatenate(D), np.concatenate(M); say('powder:', len(D), 'grains,', len(M), 'small clouds')
    np.savez(os.path.join(HERE, 'room_push.npz'), f0=F0, o=O, bed_co=BED['co'].astype(np.float32), crust_v=(VV - O).astype(np.float32), crust_q=quads.astype(np.int32), crust_t=tris.astype(np.int32), crust_pid=PID.astype(np.int32), crust_tex=TEX.astype(np.float32), crust_thk=THK.astype(np.float32), crust_soft=soft.astype(np.float32), crust_x=PX, crust_r=PQ, crust_on=PO, crust_worn=worn.astype(np.float32), gone=np.array(Gn), loose=np.array(LO), roll=np.array(RO), lump_x=LX, lump_r=LQ.astype(np.float32), lump_s=LS, dust=D.astype(np.float32), mist=M.astype(np.float32)); say('written room_push.npz', round(os.path.getsize(os.path.join(HERE, 'room_push.npz')) / 1e6), 'MB')
if __name__ == '__main__':
    if '--finish' in sys.argv: D_ = np.load(os.path.join(HERE, 'tmp', 'push_raw.npz')); finish(D_['X'], D_['Q'], D_['ST'], D_['AL'], D_['born']); sys.exit()                     # the last run once more, only its last step
    X, Q_, ST, AL, born, sticky = run(); np.savez(os.path.join(HERE, 'tmp', 'push_raw.npz'), X=X, Q=Q_, ST=ST, AL=AL, born=born, sticky=sticky, P0=P0, R=R, own=own, NC=NC, F0=F0); say('written', X.shape); finish(X, Q_, ST, AL, born); f = [int(a) for a in sys.argv[1:]] or [5344, 5346, 5348, 5350, 5352, 5354, 5356, 5358, 5360, 5362, 5364, 5366]; sheet(f, X, ST, AL, os.path.join(HERE, 'tmp', 'push_look.jpg'))
